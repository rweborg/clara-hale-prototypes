# The Case Desk — design system

A NextSteps.llc product. This is the reuse guide for the journey prototype (`journey/`). The visual specimens live in [`journey/design-system/index.html`](journey/design-system/index.html). Open that page when you want to see a pattern. Read this file when you are adding another case.

The live game still draws itself from `journey/index.html`. This pass extracts the language those screens already use so the next case file can follow it. Portraits and person-bearing evidence are regenerated when their source in the file changes. Keep the same paths the player already loads.

## Where things live

| Path | Role |
| --- | --- |
| `journey/design-system/tokens.css` | Color, type, space, elevation, materials, photo spec. The player links this. |
| `journey/design-system/patterns.css` | Specimens (`ds-` classes). The game does not link this file, so the guide cannot restyle the desk. |
| `journey/design-system/index.html` | Style guide. Each pattern is named, shown, and paired with the markup the player uses. |
| `journey/design-system/case.contract.js` | The original sketch of the case-file shape. Superseded: the real contract is `journey/_build/README.md` plus `validate.js`, and `journey/cases/clara-hale/case.js` is the reference implementation. |
| `journey/app/player.js` | The engine: desk, board, tapes, envelopes, the report, save and resume. Case-neutral — it reads `CASE_PACK` and never mentions Clara. |
| `journey/app/player.css` | The component rules, moved out of the document so they can be reviewed. |
| `journey/cases/<id>/case.js` | One case: cast, evidence, board layout, report, transcripts, hint lines, and the state seeds for jump and preview. |
| `journey/index.html` | A case-neutral shell: the markup, the case loader, and script order. |

Serve the repo (or `journey/`) over HTTP before opening the style guide, so `assets/` portraits resolve.

## Visual language

Ordinary players should be able to read this as a case file, not as a poster and not as a dashboard. UI chrome (the side column, buttons, the top bar) is calm and rounded. Case objects (folder, prints, envelopes, pins) look like things on a desk.

### Image treatment

Characters are **generated photography, then treated**. The portraits come out of an image model, so on their own they share one look — same light, same grade, same flat rectangle — which reads as AI and is the fastest way to break the illusion. No generated image goes into the game raw.

A cast that has been approved is marked `locked: true` and shipped exactly as delivered — the treatment step leaves it alone. Locking is what stops a pipeline run from silently re-grading signed-off art.

Every portrait declares a provenance in the case file (`portraits` in `cases/<id>/case.js`), and `_build/plates.py` renders that provenance into the image: the grade, the paper, and the capture artefact a photo from that source would actually carry.

| `type` | Look the plate gets |
| --- | --- |
| `snapshot` | Warm, slightly blown out, vignette, white print border, film date stamp |
| `id` | Flat and neutral, thin border, name band along the bottom |
| `directory` | Sepia, softer, double border, serif caption |
| `school` | Warm neutral, thin white border, caption strip |
| `phone` | Saturated, faint screen glare, no border |
| `cctv` | Green monochrome, scanlines, timestamp bar |
| `scene` | A plain photographic grade |

Every plate also gets grain, a little softness and a light unsharp pass on the way out, because a generated face is too clean: that sheen is what the eye reads as fake. The finished plates are written to `assets/plates/` and the case art points at them; the raw portraits stay as source.

The taxonomy is family snapshot (`snapshot`), school picture (`school`), phone print (`phone`), workplace or directory ID (`id`, `directory`), newspaper, missing-person flyer, CCTV (`cctv`), scene still (`scene`), and a mug shot (`mugshot`) only when that person was actually booked. The validator fails a case whose portrait has no provenance, an unknown type, no `name`, or no `source`.

That provenance sets the place, the light, the framing, and the paper. Clara’s cast is not booked: Clara is a family snapshot from the Harvest Festival booth (her sister’s album), Ortiz and Deputy Dunn are county ID photos, Pastor Reed is a church-directory photo, Daniel and Marcy are phone candids, and Jesse is a yearbook picture. Do not use a seamless gray backdrop, and do not invent a second face for the same person.

- Crop head and shoulders, forehead and eyes in frame. When a frame is taller than the face, use `object-position: center 16%` (`--ds-portrait-position`). Folder cards use `center 12%` on a short tile, which shows only the top of the file, so the place the photo came from (shelves, a hallway door, booth lanterns, the lake, a hymn board, the yearbook canvas) has to sit beside the head in that top band, not only under the chin.
- Radius stays at 4px (`--ds-portrait-radius`) so a print looks cut, not like an app avatar.
- On the board, tilt the print a few degrees, add the red pushpin, and a name plate.
- Physical evidence is a photograph of a real thing. The smashed lantern is a photo of torn festival paper and a bent frame, not an emoji or an icon. The same rule covers the folder, the newspaper, the dock, and the ledger. Ragged paper and uneven edges belong in the file. Do not mask them into perfect cards.
- A mild prop grade is `--ds-prop-filter` (`saturate(.88) contrast(1.04)`). It must not wash out newsprint.

The player shows a portrait as stored. It does not run a CSS filter over the face, so a finished file is not graded twice. `--ds-photo-filter` (`grayscale(.22) saturate(.7) contrast(1.05)`) and the grain overlay (`.ds-photo-frame.is-treated`, opacity `--ds-photo-grain`) are the stand-in for a file that is still being graded. Use them on the style guide and on a temporary asset. Take them off once the file itself carries the look.

### Typography

Four families, already embedded in the player. The style guide loads the same outlines from `journey/design-system/fonts/`.

| Token | Family | Use |
| --- | --- | --- |
| `--ds-font-ui` | Atkinson | Buttons, the side column, hints, transcripts, labels. |
| `--ds-font-display` | Archivo Black | Case title, folder heading, newspaper mast, breakthrough title. |
| `--ds-font-mono` | Courier Prime (`CourierP`) | Folder inventory, cold open, case number. |
| `--ds-font-hand` | Caveat | The player’s notes and pinned index cards. |

Every size is a step on the scale in `tokens.css`. `_build/lint.js` fails the build on any other px font size in `player.css`, or on a hard-coded size in an inline style.

| Token | px | Use |
| --- | --- | --- |
| `--ds-fs-micro` | 11 | Numerals in badges and step circles, the dev scrubber. Never for reading. |
| `--ds-fs-kicker` | 12 | Short UPPERCASE labels only, tracked out (`--ds-track-kicker`). |
| `--ds-fs-small` | 13 | **The floor for anything a player reads.** Captions, meta, chips. |
| `--ds-fs-meta` | 14 | Secondary text in panels. |
| `--ds-fs-body` | 15 | Body copy, the side column. |
| `--ds-fs-ui` | 16 | Buttons and controls. |
| `--ds-fs-lead` | 18 | Lead paragraphs in scenes. |
| `--ds-fs-title` | 20 | Card titles. |
| `--ds-fs-hand` | 22 | Handwritten notes and index cards. |
| `--ds-fs-h3` / `h2` / `h1` | 24 / 28 / 34 | Scene and panel headings. |
| `--ds-fs-display` | 44 | The case title. |
| `--ds-fs-hero` / `giant` | 64 / 72 | One-off big moments (the dossier card, the peek emoji). |

### Color

Every color in `player.css` is a `--ds-` token; the player has no hex values and no fallbacks, so `index.html` must load `tokens.css` first (the lint checks that too). Name new tokens by role (`--ds-bad-bg`, `--ds-tape-screen`), never by hue alone. The lint also computes contrast for the text pairs players read and fails anything under WCAG AA 4.5:1. `--ds-muted` is `#686056` for that reason (it was `#7A7268`, 3.85:1 on paper).

### Icons

One line-icon set for the whole app: [Lucide](https://lucide.dev) (ISC license), inlined in `journey/app/icons.js`. Icons draw in `currentColor` at a 1.75px stroke, so they take the color of the text next to them. No emoji anywhere in the UI or in a case pack. `validate.js` fails a case that uses one.

- In the engine: `icon('pin')`. In static markup: `<i data-icon="pin"></i>`, filled in at boot.
- A case names icons by Lucide name (how-it-works steps: `['headphones', 'Listen', '…']`).
- Evidence is never an icon. It is a photo or a document image (the phone ping record is a carrier printout).
- To add an icon, copy its inner SVG from `lucide-static/icons/<name>.svg` into `ICON_PATHS`.

### Desk labels

Labels are a small paper card (sheet white, hairline border, 3px corner, 13px text, line icon, name, optional detail such as "4 tapes"). Each sits centered against the bottom edge of its item, slightly overlapping so it reads as attached; it flips above only when the item is at the bottom of the desk. They appear on hover, keyboard focus, or press, never all at once, so the desk reads as a desk. The prop under the pointer lifts with a soft shadow. The next step is marked on the prop itself with a warm glow; its label shows on its own only at More help (`deskLabels: 'next'`). Board name tags use the same paper-tape style; a missing person's tag keeps a red edge.

### Folder open and close

Clicking the desk folder lifts it to the middle of the screen while the desk photo cross-fades into a manila cover with the case label, then the cover swings open on the spine (about 0.6 s) and the open folder takes over. Putting it back plays it in reverse and the folder settles into its spot on the desk. Phones get a plain grow and shrink; reduced motion gets none. A new overlay opened mid-animation always wins (`ov()` tracks which opening owns `#ov`). See `folderFly()` in `player.js`.

### Button roles

| Role | Class | Rule |
| --- | --- | --- |
| Primary | `.btn.gold` | The next step. One per screen. Gold means "the next thing" everywhere: buttons, desk labels, the current beat. |
| Confirm | `.btn` (pine) | Confirms inside a panel: Put on desk, Send report. |
| Secondary | `.btn2` | Outline. Tools and alternatives: Connect two things, Put it back on the desk. |
| Quiet | `.skip`, text links | Skip, Start over. |

A newline in `CASE.title` is a real line break on the album cover. Clara’s title is `The Vanishing of\nClara Hale`.

### Card layout

Two kinds of card, on purpose.

**Chrome cards** hold the interface: the next-step card, progress, notes. White (or `--ds-wood-card` on the kitchen desk), 14px radius, padding 16px, shadow `--ds-elev-card`. The side column is 340px (`--ds-side-w`) on a paper or wood ground. On a narrow window it becomes the bottom sheet in [Phones and tablets](#phones-and-tablets).

**Evidence cards** are paper. Inside the folder (`.it`) they are small tiles: 10px radius, a 74px thumb, the name, and desk / board buttons. A person thumb (`.th.face`) is positioned at `center 12%`, not the vertical middle, so a short wide tile keeps the eyes and forehead instead of the chin. Taller frames (a tape face, a pin, the talk portrait) still use `--ds-portrait-position` (`center 16%`). A document or prop thumb (`.th.doc`: the briefing, the newspaper, an index card, the police report, the map, the ledger, a sticky) is `center top`, so the tile shows the masthead or the heading instead of the middle of the page. The background shorthand on `.it .th` must not reset either position to `center`. The suggested-next tile (`.it.up`) gets a warm outline (`#C4A15A`) and a cream fill. On the cork (`.cardx`) a note is lined paper, a red rule on top, Caveat handwriting, tilted.

The number on a tile is its place in the review order, not a score.

### Folder and evidence

**Closed folder.** A photograph of a stuffed manila folder (`assets/evidence/folder-closed.webp` for Clara): label, a clipped print, pages sticking out. It sits on the desk, slightly askew. Clicking it opens the spread. There is no 3D open animation.

**Open folder** (`.fold`). A manila gradient (`--ds-manila-0` to `--ds-manila-1`) with a narrow spine (`--ds-spine`). Left page (`--ds-folder-left`) is the inventory: a guide sentence (`.guide` on `--ds-guide`), the ordered steps (`.order`), and a typewriter list. Right page (`--ds-folder-right`) is the tiles still inside. Taken items stay on the left, struck through, with a pine check.

**Envelopes** (`.envw`). One physical envelope. A is the photograph. B is `hue-rotate(195deg) saturate(.9)` (`--ds-env-b-filter`). C is `hue-rotate(110deg)` (`--ds-env-c-filter`). The player tears along a dashed line. A and B then open as folders with their own review order. C is the wrap-up (the paper and Ortiz’s note), not another stack of pins.

Progress chips use flat colors when the side column needs a swatch: A `--ds-env-a`, B `--ds-env-b`, C `--ds-env-c`.

### Board thread

The cork is a photograph. Do not replace it with a flat brown. The style guide uses a cork-colored stand-in only so the pin and the thread can be seen without the desk image.

A pin (`.pin`) is the print, a red pushpin (radial highlight, `--ds-alarm` body), and a name plate. A missing-person plate uses the alarm fill (`.nm.x`). Pins drag. A new pin drops in with a small rotate-and-settle.

Yarn (`#strings .yarn`) is `--ds-yarn` (`#B3141B`), 3.5px, round caps, a short drop shadow. The breakthrough thread goes hot (`--ds-yarn-hot`, thicker, drawn on). The thread under the pointer, or the one you have selected, turns gold and thickens (`--ds-gold`).

The clickable part is a wide transparent stroke (`#stringhits`, about 44px in the player). The visible line does not have to catch the click by itself. On a small screen that stroke grows so the finger still has about 48px to hit.

### Desk materials and ambience

| Desk | When | Tokens |
| --- | --- | --- |
| Clean daylight | Default (`body`, theme `b`) | `--ds-paper`, `--ds-side`, `--ds-card`, pine accent |
| Kitchen table | `body.th-d` (theme `d`) | `--ds-wood`, `--ds-wood-side`, `--ds-wood-card`, copper accent |

Buttons stay pine (`--ds-pine` / `--btn`) on both desks. The kitchen accent (`--accent`) is copper, used for progress and for Ortiz’s kicker.

Ambience follows the player’s real clock and never gates the case. It is not saved as progress. The prototype panel can preview a band without writing it.

| Clock | Look |
| --- | --- |
| 5–11 | Morning. Coffee and a cherry danish. |
| 11–5 | Daytime. Same tray. Lamp off. |
| 5–9 | Evening. Chinese takeout. Lamp on. |
| 9–5 | Night. Takeout. Lamp on. |

Sips and bites are cosmetic. They do not unlock evidence. Desk props can be dragged to a new spot on the 1280×800 surface. A short tap still opens the folder, the briefing, a tape, or anything else that was tappable. Dropping the briefing, the newspaper, the evidence bag, or the tape recorder onto the case folder puts that evidence back inside (`S.pulled` cleared, and the newspaper leaves the desk). The mug, the food, the lamp, the notes, and the envelopes stay on the desk. A drop on empty wood only moves the prop. The new spot is `S.place` and is saved with the case. Each prop is only its own pixels, so one can sit on another without either picture leaving the desk. The one you just moved stays in front (`S.stack`). If its hotspot would bury the other, it shifts a little so both can still be grabbed. Sounds are soft procedural cues under the same volume slider: a wood slide when a prop is set down, paper for the folder and the preview, a sip, a bite, and a separate quiet cue for a pin, a tear, a stamp, the drawer, a correct answer, and a wrong one.

## Interaction patterns that stay

These are locked. A new case keeps the behavior and replaces the content.

### Click outside to dismiss

Foreground items (open folder, a photograph, a tape, an envelope, the report) sit in `#ov`: a dim scrim (`--ds-scrim`, blur `--ds-scrim-blur`) over the desk, under the top bar.

- Clicking the dim desk puts the item back. The back button (“Put it back on the desk”) does the same. Escape does the same.
- The pointer-down and the click both have to land outside the item. A drag that starts on a list, a pin, or a tape control does not dismiss.
- The scrollbar of a scrolling panel is not “outside.”
- The style guide demos this on the folder specimen. Live function: `ov()` in `journey/index.html`.
- A look opened from a folder card (`#peek`) sits above that scrim. Escape closes the look first, then the folder. See [Look before you take it out](#look-before-you-take-it-out).

### Look before you take it out

The whole evidence tile (`.it`) opens a preview over the folder (`#peek`), including the thumb, the name, and “Suggested next.” A row in the left list does the same while that item is still inside. **Put on desk** and **Pin to board** (`.bt button`) stay separate, so they take the item out and do not open the preview. The press does not arm the folder’s click-outside dismiss. `#peek` sits above the folder (`z-index: 220`) until **Back to the folder**, the dim margin, or Escape. The page, photo, or note is there to read. An index card also prints its handwritten lines in type. The same two decisions sit on the preview.

- **Back to the folder**, a tap on the dim margin, or Escape closes the preview and leaves the item in the folder.
- Looking does not pull the item, does not mark a page viewed, and does not play a tape. The desk viewer (`viewImg`) is still what marks the briefing, the newspaper, and the ledger as read.
- A tape preview shows the person and says to put it on the desk to play it. The transcript stays on the recorder.
- The preview uses the larger print when the case has one (`news_big`, `ledger_big`, `report_big`). The image is the whole sheet, scrolled from the top, so the masthead is what you see first. A document thumb uses the same top edge (`.th.doc`).

### Volume

One level for interview tapes, the voicemail, and Ortiz’s lines.

- A slim control in the top bar (`.voltop`).
- The same control inside the tape player (`.volrow`).
- Mute and the slider stay in sync through `[data-vol]` and `[data-volmute]`.
- Remembered on this device as `localStorage` key `jp-vol` (`{v, m}`).
- Volume does not gate progress. A missing audio file shows the line as text.

The style guide’s sliders are a specimen. They do not write `jp-vol`.

### Thread deletion

On the board:

1. Click a red thread to select it. It turns gold. The tools say “Click Remove thread, or click the thread again to cancel.”
2. Click the same thread again, or click empty cork, to cancel.
3. **Remove thread** cuts it (`cutThread()`), with a short toast: “Thread removed.”

While nothing is selected and at least one thread is up, the tip is “Click a red thread to remove it.” Connecting two pins tells the player they can remove that thread the same way. Under 900px wide, or with a coarse pointer, those lines say Tap. The gesture is the same.

### Album-cover case opener

The case opens like a record sleeve.

- `CASE.cover` is a path or a URL, for example `assets/covers/clara-hale.jpg`.
- `intro()` builds the title scene, then `paintCaseCover()` adds `album` to `#scene`, plus `.album-bg` and `.album-scrim`.
- The photo is `background-size: cover`, focused around `center 42%`, blurred 2px and scaled up slightly. A dark gradient keeps the title readable.
- The title, kicker, and lead sit in `.sc` on top of that. **Begin** is a gold button.

Do not hard-code the next case’s cover in CSS. Set `CASE.cover`.

### Closed folder, then the review order

At the end of the handoff the folder is on the desk, closed, and the toast says to open it and start with the briefing.

Opening it (`openFolder('folder')`) shows:

- A guide sentence: the order is a suggestion, not a rule.
- `.order`: the group names. The group that holds the next item is `.now`. Finished groups are `.done`.
- Tiles for whatever is still inside. The first item not yet taken out is `.up` and carries “Suggested next.”

The groups for Clara’s folder are: read this first (the briefing), interviews, photos, then places and papers. Envelope A and Envelope B have their own lists (`REVIEW.envA`, `REVIEW.envB`). Players may take items out of order. The highlight follows `nextReviewId()`.

### Next-step hints

One voice. At the Standard help level, the side card is the only place the next step appears. The desk whisper is a More help feature. All surfaces are filled from the case's `steps(G)` for the current beat.

| Surface | Where | What it says |
| --- | --- | --- |
| `.card.next` | Side column | Kicker “Ortiz”, a short title, one sentence, a button that does the step. |
| `#whisper` | On the desk | A shorter line (`w`). Hidden during the intro and the handoff. Clicking it does the step. |
| Hint button | Top bar | Toasts the whisper line. |

Examples once the folder has landed: title “Open the case folder”, whisper “The file is closed. Open it and start with the briefing.”

Hint sentences are still written inside `nextStep()`, not stored on `CASE`. Keep the two surfaces. Write new lines for the new beats.

## Help levels

How much the game helps is a setting, not a rewrite. The engine (`LEVELS` in `player.js`) owns three presets, and a case picks one in its pack:

```js
difficulty: {preset: 'standard', overrides: {}},   // 'beginner' | 'standard' | 'advanced'
```

| Knob | More help (`beginner`) | Standard | Less help (`advanced`) |
| --- | --- | --- | --- |
| `hintStart` — where a deduction hint starts (0 where to look, 1 what to notice, 2 what it means) | 1 | 0 | -1 (only on Hint) |
| `deskLabels` — the next item's desk label shows without hovering | on | off | off |
| `whisper` — the desk whisper | on | off | off |
| `nextButton` — do-it button on the side card | on | on | off |
| `idleNudge` — seconds before Ortiz checks in | 45 | 120 | never |
| `hintLimit` — Hint presses (0 = unlimited) | 0 | 0 | 3 |
| `objHints` — Objective 1 hint ladder length | 3 | 2 | 0 |
| `reviewNext` — "Suggested next" in the folder | on | off | off |
| `boardPulse` — the breakthrough pair glows | always | after one wrong string | never |
| `reportFeedback` | which parts are wrong | how many are right | pass or fail |
| `reportTries` | 5 | 3 | 2 |
| `evidenceCount` — evidence bar in the side panel | on | off | off |

Hints for deductions come in three steps: where to look, what to notice, what it means. The level sets the starting step; every Hint press or wrong try on that objective moves one step further. Navigation hints (open the folder, play the tape) are always plain. Notes record what was heard, in quotes; a conclusion is written in ink only after the player earns it.

Build the clean Standard journey first. More help only adds to it; Less help only takes away. Override single knobs only when the story needs it (`overrides: {reportTries: 4}`); `validate.js` rejects unknown knob names. Players can turn help up any time in Settings, and down only before the case starts. The case record shows the level played.

## Dev mode

Beat jumping, the demo answers, and the ambience preview skip the case or give away the answer, so players never see them. They show in `?preview=1`, on a local host (localhost, 127.0.0.1, or opened from disk), and for a signed-in admin (`ADMIN_EMAILS`). `?dev=0` forces the player view anywhere. The smoke suite checks the player view has none of it.

## Phones and tablets

The case plays on the same 1280×800 desk and cork. A wide window still fits that whole surface. A phone does not shrink it until the pins and the folder label disappear. It shows a closer slice, and the player drags to look around.

### What changes with the window

| Window | Layout |
| --- | --- |
| Wide (the fit scale is at least 0.7) | Side column, 340px. The whole desk fits. No pan control. |
| Narrow, and tall enough (under 900px wide, over 500px tall) | Bottom sheet. Collapsed, it keeps Ortiz’s next step and the button that does it. **Notes and progress** opens the day line, the objectives, and the notes. |
| Short (under 500px tall, such as a phone on its side) | The sheet is hidden so the desk can use the height. **Case** in the top bar opens it. A tap on the desk puts it away. **Hint** comes back, because the next card is not on screen. |

**Whole desk** / **Whole board** frames the entire surface. **Look closer** returns to the slice (the folder on the desk, the middle of the cork). A pinch does the same zoom. Dragging empty desk pans while the surface is bigger than the stage. A drag that starts on a pin, a thread, or a tape control does not pan. A drag on a desk prop moves that prop and does not open it; a short tap still opens it. The offset is saved on this device in `jp-save-v3` as `place` (hotspot name to `[dx, dy]` in desk pixels). It does not change the case.

The top bar drops the case title and the beat rail. Desk, Board, volume, and Settings stay. Under 560px the words hide and the icons remain, each at least 44px.

### Reading and touching

- Open folder stacks its two pages under 680px. The list is the top page; the cards scroll underneath. Under 480px the cards are one column, with a taller thumb.
- Tapping a folder card opens the in-folder preview. **Put on desk** and **Pin to board** stay on the card and on the preview, each at least 44px. **Back to the folder** closes the preview without taking the item out.
- Evidence, the tape player, the newspaper, and the report go to one column. Body type stays at least 15px. The album title uses `clamp(30px, 8vw, 40px)`.
- Desk tags scale up so they stay near 13px on the close-up. Name plates on the cork do the same when the slice is below 0.8.
- Ambience tags (the mug, the lamp) show without a hover. Nothing the case needs is hover-only.
- Thread hits stay about 48px under the finger. **Remove thread** is a real button.
- An envelope still tears by a drag. **Or tap here to tear it in one go** is the finger path.
- Click-outside still needs the press to start and end on the dim desk, not on a scrollbar. The back button (“Put it back on the desk”) is the easy target, with scrim padding around the item.
- Volume is the same control: a 44px mute button and a slider in the top bar, and the row inside the tape player. `jp-vol` and `jp-save-v3` are unchanged.

The `?preview=1` scrubber is still a developer tool. On a narrow window it sits under the sheet, a little shorter. It is not part of the case.

## Preview timeline

`?preview=1` fixes a scrubber to the bottom of the journey so someone can walk every beat (intro through the filed record), including the closed folder and the opened folder with its review order. The bar is labeled **Preview only**.

It is a developer tool.

- It does not read or write the real playthrough (`localStorage` key `jp-save-v3`).
- It is absent on the normal player URL.
- The hash (`#accuse` and the rest) is still the old beat jumper. The scrubber uses the query so the two do not collide.

Do not copy the scrubber into a case file, and do not treat it as a player pattern. It stays in `journey/index.html`. The style guide mentions it and does not restyle the game around it. Colors in that bar that already matched the palette now read the same tokens. The bar’s layout is still its own.

## How to add a case file

### The shape

Today the player’s opener is only:

```js
const CASE = {
  title: 'The Vanishing of\nClara Hale',
  kick: 'Pine Hollow Case Files · Case 1',
  lead: 'A woman is missing from a small Montana town. …',
  cover: 'assets/covers/clara-hale.jpg'
};
```

Portraits, evidence, envelopes, the review order, and beats sit next to it as `IT`, `SRC`, `REVIEW`, `BEATS`, `BP`, `FACE`, and `CARDS`.

Write the next case as one object, in the shape of `CASE_CONTRACT_BLANK` in [`journey/design-system/case.contract.js`](journey/design-system/case.contract.js). Then map it onto those tables until the player can load a module directly. Fields:

| Field | What it drives |
| --- | --- |
| `title`, `kick`, `lead` | Album cover. A `\n` in `title` is a line break. |
| `cover` | `CASE.cover`. Path or URL under `assets/covers/`. |
| `portraits` | `id → assets/portraits/<id>.jpg`. Head-and-shoulders, graded as above. |
| `evidence[]` | `id`, `name`, `thumb`, optional `face`, `dest` (`desk`, `board`, or `both`), `source` (`folder`, `envA`, `envB`). Optional `board` (`x`, `y`, `w`, `label`) for the cork. Optional `sprite` if it also sits on the desk. Optional `rec` if it is a tape. |
| `envelopes` | A, B, C. `hue` is `null`, `blue`, or `green`. `items` lists evidence ids. C’s list stays empty. `unlock` is a sentence for authors, not a player string yet. |
| `review` | Per source, ordered groups `{ g, ids }`. The ids are the same set as the evidence in that source. First group is the one Ortiz wants opened first. |
| `beats` | `['id', 'Label']` pairs for the rail. Clara’s ids are `intro`, `handoff`, `build`, `envA`, `realize`, `accuse`, `file`. |

`thumb` may be an art-map key (what Clara uses today) or a path under `assets/evidence/`. Prefer a path for anything new. Do not add another base64 blob to the player.

### Asset folders

Paths are relative to `journey/`.

| Put the file here | Wire it to |
| --- | --- |
| `assets/covers/<case>.jpg` | `CASE.cover` |
| `assets/portraits/<id>.jpg` | `portraits`, and the player’s portrait map |
| `assets/evidence/…` | Evidence thumbs and the closed-folder prop |
| `assets/audio/<id>.mp3` | Interview tapes and the voicemail |
| `assets/audio/ortiz/<line>.mp3` | Ortiz’s lines, when you record them |

Clara’s portraits today: `clara`, `daniel`, `dunn`, `jesse`, `marcy`, `ortiz`, `reed`. Her cover is `assets/covers/clara-hale.jpg`. Her closed folder is `assets/evidence/folder-closed.webp`.

### What to copy

```bash
node _build/new-case.js my-case --title "The Lighthouse Keeper"
node _build/validate.js my-case
node _build/smoke.js
```

1. The scaffold writes `cases/my-case/case.js` already wired to the placeholders, so it loads at `?case=my-case` and passes the validator on day one. Replace the TODOs.
2. Add the cover, portraits, evidence stills, and audio, then point `case.cover` and `art` at them. Grade portraits and props to the photo spec. Do not restyle them as flat UI.
3. Fill the `case` block: `title`, `kick`, `lead`, `cover`.
4. Fill `evidence` (one row per movable item) and `sources` (which ids start in the folder, Envelope A, Envelope B).
5. Fill `review` with the handoff order. Group titles should read like a handoff ("1 · Read this first"), not a menu.
6. Fill `board` with a spot per board item: center x, top y, width, label, on the 1280×800 cork.
7. Fill `report`, `proof`, `solution`, and `objective1`. The validator checks that every answer is one of its own options.
8. Write `steps(G)` for the new beats. Keep the side card, the whisper, and the Hint button.
9. Write `seed(beat, G)` so jump-to-beat and the preview scrubber fill in sensible state.
10. Run `validate.js`, then `smoke.js`, then open the style guide and check the new cover against the album specimen and the new folder against the closed-folder specimen.

Keep click-outside dismiss, the shared volume control, and click-a-thread-to-remove. The engine already owns those.

### What to leave alone

- The `?preview=1` scrubber. It is not part of the case.
- `localStorage` keys `jp-save-v3` (the playthrough) and `jp-vol` (volume). A new case that ships inside this same page still uses them. Do not invent a second save from the style guide.
- Desk hotspot coordinates (`HOT`) and the embedded desk and cork photographs, until you are deliberately reskinning a desk.
- Image files another branch is grading.

## What is covered, and what is still one-off

**In this system**

- Tokens for ink, paper, pine, copper, gold, alarm, yarn, envelopes, manila, notes, both desks, type, space, radius, and elevation.
- The photo spec (desaturated real-photo characters, ragged props) and a stand-in CSS grade that the player does not apply.
- Specimens and live markup for the character card, evidence card, closed folder, open folder with review order, envelope, pin and thread, next-step hint, dismiss scrim, album-cover opener, desk ambience, and volume.
- The case-file shape, asset folders, and the copy steps above.
- Every color and font size in `player.css` is a token (`_build/lint.js` enforces it). Inline styles in `player.js` are token-only and on a budget that only goes down.

**Still one-off in `journey/app/player.js`**

- The component rules themselves. `patterns.css` mirrors them for the guide. It is not a stylesheet the game loads, because loading it would define a second copy of `.fold`, `.pin`, and the rest.
- Tape-player chrome (the phone and the cassette), the accusation report, the reveal, the filing drawer, the stamp, and the rank card.
- The narrative prose for the opening scenes, the reveal, the soft fail, and the rank card. It is Clara's and every case currently shares it. The case owns `steps(G)` and `seed(beat, G)`, but not those scenes yet.
- Hotspot maps and pin coordinates.
- The preview scrubber's layout and its list of stops. Those stops still use Clara's ids, so a new case previews with gaps; making the stop list case-authored is the next pass.

The font files and the desk and cork photographs are no longer embedded. They are real files under `journey/assets/`, so they cache like any other image. A later pass can move the shared CSS rules from the player into `patterns.css` once a second case is actually loading them.
