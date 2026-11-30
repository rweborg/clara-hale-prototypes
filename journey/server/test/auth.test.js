import './env.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, beforeEach, describe, it } from 'node:test';
import { cookieHeader } from '../src/http.js';
import { getPool } from '../src/db.js';
import { loadConfig } from '../src/config.js';
import { call, jar, resetDb, signIn, start, stop } from './helpers.js';

describe('auth', { concurrency: 1 }, () => {
  let started;
  before(async () => { started = await start(); });
  beforeEach(async () => { await resetDb(); });
  after(async () => { await stop(started); });

  it('rejects a bad email', async () => {
    const res = await call(started.base, jar(), 'POST', '/api/auth/request', { email: 'not-an-email' });
    assert.equal(res.status, 400);
    assert.equal(res.json.error, 'Enter the email address you want to use.');
    assert.doesNotMatch(res.json.error, /Something went wrong/);
  });

  it('signs in with a single-use link bound to this browser', async () => {
    const cookies = jar();
    const requested = await call(started.base, cookies, 'POST', '/api/auth/request', { email: 'Ada@Example.com' });
    assert.equal(requested.status, 200);
    assert.match(requested.json.devLink, /^http:\/\/127\.0\.0\.1:9\/api\/auth\/verify\?token=/);
    assert.ok(cookies.get('cd_device'));
    const setCookie = requested.headers.getSetCookie().join('\n');
    assert.match(setCookie, /HttpOnly/);
    assert.match(setCookie, /SameSite=Lax/);
    assert.doesNotMatch(setCookie, /Secure/);

    const token = new URL(requested.json.devLink).searchParams.get('token');
    const verified = await call(started.base, cookies, 'GET', '/api/auth/verify?token=' + encodeURIComponent(token));
    assert.equal(verified.status, 200);
    assert.match(verified.headers.getSetCookie().join('\n'), /cd_session=/);
    const sessionCookie = verified.headers.getSetCookie().find((line) => line.startsWith('cd_session='));
    assert.match(sessionCookie, /HttpOnly/);
    assert.match(sessionCookie, /SameSite=Lax/);

    const me = await call(started.base, cookies, 'GET', '/api/me');
    assert.equal(me.status, 200);
    assert.equal(me.json.user.email, 'ada@example.com');
    assert.equal(me.json.admin, false);

    const again = await call(started.base, cookies, 'GET', '/api/auth/verify?token=' + encodeURIComponent(token));
    assert.equal(again.status, 400);

    const out = await call(started.base, cookies, 'POST', '/api/auth/logout');
    assert.equal(out.status, 200);
    const afterOut = await call(started.base, cookies, 'GET', '/api/me');
    assert.equal(afterOut.status, 200);
    assert.equal(afterOut.json.user, null);
  });

  it('refuses the link in a different browser', async () => {
    const cookies = jar();
    const requested = await call(started.base, cookies, 'POST', '/api/auth/request', { email: 'ada@example.com' });
    const token = new URL(requested.json.devLink).searchParams.get('token');
    const other = jar();
    const verified = await call(started.base, other, 'GET', '/api/auth/verify?token=' + encodeURIComponent(token));
    assert.equal(verified.status, 400);
    assert.match(verified.json.error, /same browser/i);
  });

  it('refuses an expired link', async () => {
    const cookies = jar();
    const requested = await call(started.base, cookies, 'POST', '/api/auth/request', { email: 'ada@example.com' });
    await getPool().query(`UPDATE magic_link_tokens SET expires_at = now() - interval '1 minute'`);
    const token = new URL(requested.json.devLink).searchParams.get('token');
    const verified = await call(started.base, cookies, 'GET', '/api/auth/verify?token=' + encodeURIComponent(token));
    assert.equal(verified.status, 400);
    assert.match(verified.json.error, /expired/i);
  });

  it('rate limits sign-in requests', async () => {
    const limited = await start({ authRateLimit: 2, rateWindowMs: 60_000 });
    try {
      const cookies = jar();
      assert.equal((await call(limited.base, cookies, 'POST', '/api/auth/request', { email: 'ada@example.com' })).status, 200);
      assert.equal((await call(limited.base, cookies, 'POST', '/api/auth/request', { email: 'ada@example.com' })).status, 200);
      const blocked = await call(limited.base, cookies, 'POST', '/api/auth/request', { email: 'ada@example.com' });
      assert.equal(blocked.status, 429);
      assert.equal(blocked.json.error, 'Too many attempts. Please wait a few minutes and try again.');
      assert.doesNotMatch(blocked.json.error, /Something went wrong/);
      assert.ok(blocked.headers.get('retry-after'));
    } finally {
      await new Promise((resolve) => limited.server.close(resolve));
    }
  });

  it('does not reveal a link in production when email is not configured', async () => {
    const prod = await start({ nodeEnv: 'production', sessionSecret: 'prod-secret-value', resendApiKey: '' });
    try {
      const before = await getPool().query('SELECT count(*)::int AS n FROM magic_link_tokens');
      const res = await call(prod.base, jar(), 'POST', '/api/auth/request', { email: 'ada@example.com' });
      assert.equal(res.status, 503);
      assert.equal(
        res.json.error,
        "Sign-in by email isn't available yet. You can keep playing — your progress is saved on this device.",
      );
      assert.doesNotMatch(res.json.error, /Something went wrong/);
      assert.equal(res.json.devLink, undefined);
      assert.doesNotMatch(JSON.stringify(res.json), /token=/);
      assert.doesNotMatch(JSON.stringify(res.json), /https?:\/\//);
      assert.match(res.headers.get('strict-transport-security'), /max-age=/);
      const after = await getPool().query('SELECT count(*)::int AS n FROM magic_link_tokens');
      assert.equal(after.rows[0].n, before.rows[0].n);
    } finally {
      await new Promise((resolve) => prod.server.close(resolve));
    }
  });

  it('sends through Resend without logging the link', async () => {
    let captured;
    const config = loadConfig({ resendApiKey: 're_test_key' });
    config.fetchImpl = async (url, init) => {
      captured = { url, init };
      return { ok: true, status: 200 };
    };
    const appServer = await start();
    // The shared app from before() has no key. Hit a dedicated app.
    await new Promise((resolve) => appServer.server.close(resolve));
    const { createApp } = await import('../src/app.js');
    const app = createApp(config);
    const server = await new Promise((resolve) => {
      const listening = app.listen(0, '127.0.0.1', () => resolve(listening));
    });
    const logs = [];
    const orig = console.log;
    console.log = (...args) => logs.push(args.join(' '));
    try {
      const cookies = jar();
      const res = await call(`http://127.0.0.1:${server.address().port}`, cookies, 'POST', '/api/auth/request', { email: 'ada@example.com' });
      assert.equal(res.status, 200);
      assert.equal(res.json.devLink, undefined);
      assert.equal(captured.url, 'https://api.resend.com/emails');
      assert.match(captured.init.headers.Authorization, /^Bearer re_test_key$/);
      const payload = JSON.parse(captured.init.body);
      assert.equal(payload.to[0], 'ada@example.com');
      assert.match(payload.from, /no-reply@nextsteps\.fun/);
      assert.equal(logs.some((line) => line.includes('token=')), false);
      assert.equal(logs.some((line) => line.includes('magic link sent')), true);
    } finally {
      console.log = orig;
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('says when Resend rejects the message, without a link', async () => {
    const config = loadConfig({ resendApiKey: 're_test_key' });
    config.fetchImpl = async () => ({ ok: false, status: 422 });
    const { createApp } = await import('../src/app.js');
    const server = await new Promise((resolve) => {
      const listening = createApp(config).listen(0, '127.0.0.1', () => resolve(listening));
    });
    try {
      const res = await call(`http://127.0.0.1:${server.address().port}`, jar(), 'POST', '/api/auth/request', { email: 'ada@example.com' });
      assert.equal(res.status, 502);
      assert.equal(res.json.error, 'Could not send the sign-in email. Try again in a minute.');
      assert.equal(res.json.devLink, undefined);
      assert.doesNotMatch(JSON.stringify(res.json), /token=/);
      assert.doesNotMatch(res.json.error, /Something went wrong/);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('does not leak a parser error on a broken sign-in body', async () => {
    const res = await fetch(started.base + '/api/auth/request', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: '{',
    });
    const json = await res.json();
    assert.equal(res.status, 400);
    assert.equal(json.error, 'That request could not be read.');
  });

  it('keeps the operator page behind the allowlist', async () => {
    const player = jar();
    await signIn(started.base, player, 'player@example.com');
    const denied = await call(started.base, player, 'GET', '/api/admin/summary');
    assert.equal(denied.status, 403);
    const owner = jar();
    await signIn(started.base, owner, 'owner@nextsteps.fun');
    const allowed = await call(started.base, owner, 'GET', '/api/admin/summary');
    assert.equal(allowed.status, 200);
    assert.equal(typeof allowed.json.users, 'number');
  });

  it('keeps the preview scrubber for admins only', async () => {
    const anon = await call(started.base, jar(), 'GET', '/?preview=1&case=clara-hale#accuse', null, { accept: 'text/html' });
    assert.equal(anon.status, 302);
    assert.equal(anon.headers.get('location'), '/?case=clara-hale');
    const player = jar();
    await signIn(started.base, player, 'player@example.com');
    const denied = await call(started.base, player, 'GET', '/index.html?preview=1', null, { accept: 'text/html' });
    assert.equal(denied.status, 302);
    assert.equal(denied.headers.get('location'), '/index.html');
    const owner = jar();
    await signIn(started.base, owner, 'owner@nextsteps.fun');
    const allowed = await call(started.base, owner, 'GET', '/?preview=1', null, { accept: 'text/html' });
    assert.equal(allowed.status, 200);
    assert.ok(allowed.text.includes('id="pv"'));
    const plain = await call(started.base, jar(), 'GET', '/', null, { accept: 'text/html' });
    assert.equal(plain.status, 200);
  });

  it('library and desk panel use the same unavailable-email sentence', () => {
    const here = path.dirname(fileURLToPath(import.meta.url));
    const sentence = "Sign-in by email isn't available yet. You can keep playing — your progress is saved on this device.";
    const library = fs.readFileSync(path.join(here, '../public/library.html'), 'utf8');
    const panel = fs.readFileSync(path.join(here, '../../app/account.js'), 'utf8');
    assert.ok(library.includes(sentence));
    assert.ok(panel.includes(sentence));
    // A failed sign-in returns before any dev link is written into the page.
    const libraryEmail = library.slice(library.indexOf("$('emailform').onsubmit"), library.indexOf("$('redeemform').onsubmit"));
    const panelEmail = panel.slice(panel.indexOf('async function onEmail'), panel.indexOf('async function onRedeem'));
    for (const source of [libraryEmail, panelEmail]) {
      const failAt = source.indexOf('if (!res.ok)');
      const linkAt = source.indexOf('devLink');
      assert.ok(failAt > -1 && linkAt > failAt);
    }
  });

  it('claims an account save only after a checkpoint, and keeps the signed-out line', () => {
    const here = path.dirname(fileURLToPath(import.meta.url));
    const saved = 'Your progress is saved to your account, so it follows you to other devices. This device keeps a copy too.';
    const waiting = "You're signed in. Progress stays on this device until it is saved to your account.";
    const library = fs.readFileSync(path.join(here, '../public/library.html'), 'utf8');
    const panel = fs.readFileSync(path.join(here, '../../app/account.js'), 'utf8');
    assert.ok(library.includes(saved));
    assert.ok(panel.includes(saved));
    assert.ok(library.includes(waiting));
    assert.ok(panel.includes(waiting));
    assert.match(library, /progress stays on this device until you sign in/);
    assert.match(panel, /Your progress already stays on this device/);

    const paint = panel.slice(panel.indexOf('function paint()'), panel.indexOf('function paintStars'));
    const signedOut = paint.slice(paint.indexOf('if (!me)'), paint.indexOf('const cases'));
    assert.equal(paint.includes('saved to your account'), false);
    assert.match(signedOut, /stays on this device/);
    assert.equal(signedOut.includes('account'), false);

    const flush = panel.slice(panel.indexOf('async function flushNow'), panel.indexOf('function schedule'));
    const gate = flush.indexOf('if (!saved.ok)');
    const claim = flush.indexOf('synced = true');
    assert.ok(gate > -1 && claim > gate);
    assert.ok(flush.includes('synced = false'));

    const note = library.slice(library.indexOf('async function progressNote'), library.indexOf('async function refresh'));
    assert.ok(note.indexOf('summary.beat') !== -1 && note.indexOf('summary.beat') < note.indexOf('SAVED_LINE'));
    assert.ok(note.includes('if (!checked) return WAITING_LINE'));
  });

  it('sets the Secure flag on production cookies', () => {
    const header = cookieHeader('cd_session', 'abc', { production: true, maxAge: 60 });
    assert.match(header, /HttpOnly/);
    assert.match(header, /Secure/);
    assert.match(header, /SameSite=Lax/);
    const dev = cookieHeader('cd_session', 'abc', { production: false, maxAge: 60 });
    assert.doesNotMatch(dev, /Secure/);
  });
});
