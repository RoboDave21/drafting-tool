# Round 95: core.js, render.js and style.css: their parts and how to split them

Analysis only, no code changed (round 88's proposal (f)). Measured on commit 71ad379 with two helper scripts (each part's
private names and `DT.` names, and which other files use them; for the CSS each section's selectors and custom
properties). Sizes: lines and characters; tokens = characters / 4. "Private" = a name visible only inside its file (like
round 88's 23 tools variables); a `DT.` name is seen by every file, so it does not stop a move.

## The short answer

- **`core.js`** (1,556 lines, 98.8 KB): 22 parts that talk to each other almost only through `DT.` names. Only 8 private
  names cross parts, and they fall inside the groups below. **Split as pure moves into four files; the only preparation
  is one alias line.** The most useful and the safest of the three.
- **`style.css`** (796 lines, 69.9 KB): 20 sections. Cut into **four files of whole, consecutive sections**, linked in the
  same order: every rule keeps its place in the cascade, so the result is pixel-identical. Pure moves, near-zero risk,
  small gain.
- **`render.js`** (1,562 lines, 86.5 KB): the drawing of objects (676 lines) is **one tight system: keep it one file**, no
  split per kind of object. The screen marks (457 lines) and the screen loop with the shadows (429 lines) split off after
  a **small preparation**: 4 state variables into one shared object (about 20 places, against 461 in round 93).
- **What it saves in tokens is small**: sessions already read these files in pieces (round 88: `core.js` 2.1k and
  `style.css` 2.1k tokens per session on average; `render.js` 3 to 5k in the rounds that changed drawing). What it gains:
  every file readable whole in one step (2k to 9k tokens), fewer search steps, and after the three rounds **no file over
  budget**.

## 1. `js/core.js`

**Its parts today** ("Needs" = other parts whose names it uses; "Used by" = other `js/` files that use its `DT.` names):

| Lines | Size | Part | `DT.` names | Needs | Used by |
|---|---:|---|---:|---|---|
| 1-81 | 81 / 5.4 KB | Head: `DT`, constants (box forms, bumps, shadows, units), the Auto standard, `newDoc`, the global state (`doc`, `view`, `sel`, `tool` …) | 33 | – | 38 files |
| 82-221 | 140 / 11.1 KB | Tool memories (`STYLE_TOOLS`, `defaultStyle`, `DT.style`), the Auto sizes (`syncAuto`) | 19 | head (`inLim`) | 12 |
| 222-261 | 40 / 2.8 KB | Palettes per drawing | 5 | memories (`isObj`) | ui-colours |
| 262-338 | 77 / 5.7 KB | Tool choices, `pipeStyle` / `convStyle` / `callStyle` | 5 | memories (`isObj`, `prop`), palettes (`isHex`), text (`fixDia`) | 9 |
| 339-355 | 17 / 0.7 KB | Ids, `byId`, `selected`, `clone`, `refresh` | 6 | head | 32 |
| 356-397 | 42 / 1.9 KB | Undo: `commit`, `undo`, `redo`, histories per tab | 9 | memories, ids, construction lines | 29 |
| 398-409 | 12 / 0.5 KB | `rot`, `toLocal`, `toWorld` | 3 | – | 13 |
| 410-475 | 66 / 4.7 KB | The drawing font, `fontsLoaded`, text measuring, label places, ⌀ → Ø | 19 | head, sizes (`cloudDepth`) | 18 |
| 476-533 | 58 / 4.0 KB | `DT.migrate`, `migrateShape` | 2 | memories, palettes, choices, text | io, tools-edit-commands |
| 534-640 | 107 / 7.4 KB | Corner radius, clouds, shadow geometry, size rules, arrowheads, dimension sizes | 15 | head, text, corners | 13 |
| 641-652 | 12 / 0.9 KB | `isPointShape`, `isClosed`, `size` | 3 | text, hit | 10 |
| 653-694 | 42 / 2.7 KB | Dimensions: `dimGeom`, `dimLayout`, `dimLabel` | 5 | text, units | 5 |
| 695-729 | 35 / 2.4 KB | Bent lines: `arcOf`, `linePts`, `bendTo` | 5 | – | 11 |
| 730-797 | 68 / 4.0 KB | Moving, scaling, turning shapes | 6 | dimensions, bent lines | 8 |
| 798-879 | 82 / 5.1 KB | Free shapes' pieces and curves: `polySegs`, `bezAt`, `polyFlat`, `EDITABLE` | 10 | head | 9 |
| 880-1071 | 192 / 12.0 KB | `DT.toPoly` (any shape into a free shape with its look), `polyTidy` | 2 | sizes, bent lines, pieces, corners, hit | 4 |
| 1072-1158 | 87 / 5.1 KB | Polylines: lengths, pieces, join, reverse, ends | 11 | bent lines, pieces, hit (`distSeg`) | 6 |
| 1159-1225 | 67 / 3.5 KB | Freehand smoothing, `simplify` | 3 | hit (`distSeg`) | 6 |
| 1226-1300 | 75 / 4.7 KB | Box form corners: `localPoly`, `maxCornerR`, `roundedPoly` | 5 | head (`PENT`), sizes (`cloudPoly`) | 6 |
| 1301-1400 | 100 / 5.5 KB | `frame`, `aabb`, `distSeg`, `hit` | 4 | text, dimensions, pieces, corners | 18 |
| 1401-1443 | 43 / 2.7 KB | Snap point look, construction lines | 9 | head | 9 |
| 1444-1512 | 69 / 3.4 KB | Lengths as text: `fmt`, `parseLen`, `calc`, `parseEntry` | 7 | head | 19 |
| 1513-1556 | 44 / 2.5 KB | Coordinates (`coordOf`, `refPoint`), `boundsOf`, `contentBounds` | 6 | sizes, hit | 14 |

**What the parts share.** Private names that cross parts: `inLim` (head → memories), `isObj` (memories → palettes,
choices), `prop` (memories → choices), `isHex` (palettes → choices), `PENT` / `PENT_H` (line 21 → corners), `cloudPoly`
(sizes → corners), `distSeg` (hit → polylines, smoothing). Everything else goes through `DT.` names. Only the document
part runs code while loading (the memory accessors, lines 197-220 and 323-327, `DT.resetHistory()` at 396); the font
loading at 417 only starts a promise. Every other file loads after `core.js`, so the order of the new core files matters only among themselves.

**Split plan (pure moves).** Load order in `index.html`, where `core.js` is now: `core.js`, `core-text.js`,
`core-geom.js`, `core-poly.js`, then `pipe.js` as today.

| File | Lines of today's core.js | Size | Content |
|---|---|---|---|
| `core.js` (stays) | 1-20, 24-397, 476-533 | ~452 lines, 31.5 KB (~7.9k tokens) | `DT`, constants, Auto sizes, `newDoc`, global state, tool memories, palettes, tool choices, ids, undo, `DT.migrate` |
| `core-text.js` | 410-475, 1444-1512 | ~135, 8.0 KB (~2.0k) | The drawing font, text measuring, label places, ⌀ → Ø; `fmt`, `parseLen`, `calc`, `parseAngle`, `parseEntry` |
| `core-geom.js` | 21-23, 398-409, 534-797, 1226-1443, 1513-1556 | ~541, 33.6 KB (~8.4k) | Geometry of every kind: `rot`, sizes, clouds, shadows, arrowheads, dimensions, bent lines, move / scale / turn, box corners, `aabb`, `hit`, construction lines, coordinates, bounds |
| `core-poly.js` | 798-1225 | ~428, 25.6 KB (~6.4k) | Free shapes: pieces and curves, `toPoly`, polylines, freehand smoothing |

Preparation: none, except `const distSeg = DT.distSeg;` at the top of `core-poly.js` (its two calls; `core-geom.js`
loads before it). Lines 21-23 (`PENT`, `KIND_RATIO`, `kindRatio`) move with the box corners that use them. The memory
parts stay together in `core.js` (they share `isObj`, `prop`, `isHex`); finer files would buy nothing at 450 lines.
Afterwards the split round updates `code.md` (file table, "Important functions"), the `core.js` cells of
`architecture.md` and the feature files (34 lines name `core.js`; only names that moved change), and the code comments
that name a moved function's file.

## 2. `js/render.js`

| Lines | Size | Part | Private names it needs from other parts | Used by |
|---|---:|---|---|---|
| 1-17 | 17 / 0.9 KB | Head: `canvas`, `stage`, `ctx`, `UI_FONT`, `toScreen`, `fromScreen` | – | 18 files |
| 18-50 | 33 / 1.8 KB | `lineAlpha`, `setStroke`, the hatch helpers (`noHatch`, `hatchView`, `hatchZoom`, `hatchIn`) | `onScreen` | – |
| 51-100 | 50 / 2.5 KB | Box outlines (`boxPath`), text blocks (`drawTextBlock`) | – | – |
| 101-277 | 177 / 11.5 KB | Lines, bent lines, arrowheads and their masks, dimensions | helpers | – |
| 278-432 | 155 / 7.3 KB | Freehand, combined shapes, free shapes and polylines, pictures, crop backdrop | helpers, arrowheads | – |
| 433-629 | 197 / 10.0 KB | Pipes, conveyors, callouts, the pipe centre line | helpers, arrowheads, `stepsPath` | – |
| 630-693 | 64 / 2.9 KB | `DT.drawShape`: one branch per kind | every part above; `drawPlan` | hatch, io, pdfvector |
| 694-872 | 179 / 10.0 KB | Shadows: `DT.drawShadow` (screen and export), the screen shadow cache | `noHatch`, `ctx` | io, pdfvector |
| 873-981 | 109 / 6.5 KB | `DT.handles`, `multiHandles`, `drawBar`, `drawSquare`, the lock mark | – | tools, points |
| 982-1061 | 80 / 4.4 KB | `drawSelection` | handles | – |
| 1062-1206 | 145 / 8.5 KB | Grid, axes, construction lines, snap points and snap marks, export frame | `UI_FONT`, `canvas` | snap, ui-bars, ui-refresh |
| 1207-1329 | 123 / 7.5 KB | `drawOverlay` (marquee, sizes at the mouse, measuring, guides …) | grid part, `UI_FONT`, `canvas` | – |
| 1330-1345 | 16 / 0.9 KB | Moving / still (`DT.moving`, `noteMove`) | `canvas` | plan, tools-transform |
| 1346-1411 | 66 / 3.5 KB | Plans on the screen: `drawPlan`, picture levels | – | – |
| 1412-1450 | 39 / 1.8 KB | Copy style hover, the live preview's ghosts | `onScreen` | – |
| 1451-1562 | 112 / 6.3 KB | `render()` (the frame), `requestRender`, `zoomAt`, `fit` | 23 private names (14 functions, 9 variables) | 18 files |

**What the parts share.** The drawing of objects (18-693) shares its helpers everywhere: `setStroke` in 11 places,
`lineAlpha` 8, `hatchIn` 6, `drawTextBlock` 6, the arrowhead masks (`headCut`, `headMask`, `endMask`, `lineHead`) in
three parts. Four state variables cross the line between drawing and screen: `onScreen` (set by `render()`, read by the
pipe centre line, `drawShape` and the ghosts; 8 lines), `noHatch` (set by the shadow pictures; 6), `hatchView` and
`hatchZoom` (set by `render()`; 4). `render()` calls 14 private functions of the parts above. No part runs drawing code while
loading (only `DT.axesOn` from storage, the canvas listener and a `ResizeObserver`).

**Per kind of object (round 88's example)? No.** Pipes, conveyors, callouts and lines each need the same 8 to 10 helpers;
split per kind, every file would take them through a shared object and a session changing a pipe would still read the
helpers. 676 lines (8.8k tokens) is readable whole; it stays one file.

**Split plan.** Preparation (first step of the same round, a script that checks no bare name is left, as round 93): the
4 state variables become fields of one shared object `R` (`DT.renderShared`, made in `render.js`), about 20 places. The
functions that cross files go through `R` like `DT.toolsShared`: each file takes earlier files' names at its top and looks
up later ones when called (`render()` → `drawCropBack`, `drawPipeMarks`, `drawSelection`, `drawGrid`, `drawAxes`,
`drawXlines`, `drawSnapPts`, `drawOverlay`; `drawShape` → `drawPlan`; the marks take `UI_FONT` and `canvas`). Load order:
`hatch.js`, **`render.js`**, **`render-shapes.js`**, **`render-marks.js`**, `snap.js`.

| File | Lines of today's render.js | Size | Content |
|---|---|---|---|
| `render.js` (stays, first) | 1-17, 694-872, 1330-1562 | ~429 lines, 23.0 KB (~5.7k tokens) | The canvas, `toScreen` / `fromScreen`, shadows, moving / still, plans on the screen, ghosts, `render()`, zoom and fit |
| `render-shapes.js` | 18-693 | ~676, 35.3 KB (~8.8k) | `DT.drawShape` and everything it draws (screen, PNG, PDF) |
| `render-marks.js` | 873-1329 | ~457, 26.7 KB (~6.7k) | Handles, selection, grid, axes, construction lines, snap marks, export frame, the overlay |

Shadows stay with `render()`: they share its frame budget (`shadowEnd`, `shadowLate`), `screenShadow`, `trimShadows` and the
screen `ctx`; a fourth file would add those to `R` for 179 lines. Docs afterwards: `code.md`, `architecture.md` (6 lines), feature files and
guidelines (42 lines name `render.js`; only moved names change).

## 3. `css/style.css`

| Lines | Size | Section | Rules |
|---|---:|---|---:|
| 1-82 | 4.8 KB | Colour tokens, light (`:root`) and dark | 2 |
| 83-137 | 4.8 KB | Motion tokens and transitions, the fonts (`@font-face`), the page base | 17 |
| 138-214 | 6.4 KB | Bars: tabs, top bar, style bar, status bar; the base of `button`, `select`, `input`; focus ring | 46 |
| 215-223 | 0.9 KB | Style bar groups | 5 |
| 224-305 | 9.0 KB | Number fields; the shared `.btns` and the pill `.seg`; the Auto pill | 43 |
| 306-353 | 4.9 KB | Colour squares (`.sw`) | 17 |
| 354-442 | 7.3 KB | The colour picker; decimals | 51 |
| 443-545 | 10.4 KB | The toolbar's hover panels (construction lines, freehand, cloud, pipes, conveyors, callouts, arrowheads), shadow menu, right-click menu, Array panel | 81 |
| 546-587 | 3.1 KB | Main area: toolbar, canvas, text editor, typed boxes, toast | 19 |
| 588-637 | 4.0 KB | Dialogs, their dropdowns, the shortcuts window | 42 |
| 638-678 | 3.4 KB | The menu base `.pop`, toggles `.togs`, Text menu, lock, zero point, unit | 21 |
| 679-700 | 1.9 KB | Snap / grid / arrange buttons, the `.menu` lists | 17 |
| 701-709 | 0.6 KB | The scale question | 7 |
| 710-742 | 3.7 KB | Image / PDF menus | 22 |
| 743-754 | 1.2 KB | Hatch menu | 5 |
| 755-779 | 2.1 KB | Tooltips, the moved-drawings note, icon colours | 13 |
| 780-791 | 1.1 KB | Text nudges per scaling (`data-px`) | 7 |
| 792-796 | 0.3 KB | Reduced motion (must stay last) | 2 |

**What the sections share.** The tokens, used everywhere (`--text` in 11 sections, `--hair` 9, `--sel-bg` 8, `--pop` 7,
`--line`, `--text-2`, `--text-3` 6 each). Shared building blocks that live inside one area's section: `button` (bars),
`.btns` and `.seg` (fields), `.pop` and `.togs` (Text menu section, 639-658), `.menu` (arrange); `.pop` appears in 7
sections, `button` in 4, `.seg` in 3. Order matters: rules of equal weight that come later win, and the last two
sections must come after everything they override. Moving the building blocks to the front would change that order, so
the split cuts only between whole sections and keeps their order. `url("../lib/…")` stays right (the files stay in
`css/`); nothing in the code reads the file.

**Split plan (pure moves).** One `<link>` per file in `index.html`, in this order:

| File | Lines of today's style.css | Size | Content |
|---|---|---|---|
| `css/style.css` (stays, first) | 1-137 | 9.5 KB (~2.4k tokens) | Colour and motion tokens, fonts, page base (keeps "the tokens at the top of style.css" true) |
| `css/bars.css` | 138-353 | 21.3 KB (~5.3k) | Bars, buttons, groups, number fields, pills, colour squares |
| `css/panels.css` | 354-545 | 17.7 KB (~4.4k) | Colour picker, the hover panels, shadow and right-click menus, Array panel |
| `css/menus.css` | 546-796 | 21.4 KB (~5.3k) | Main area, dialogs, the menu base, Text menu, arrange, Image / PDF, hatch, tooltips; at its end the nudges per scaling and reduced motion |

`tests/budgets.js`: the two `css/style.css` entries become one per folder (`css`, every file; 32 KB suggested, like the
docs). The round fixes the comments and docs that say "at the end of style.css" (code.md, the comment at line 117).

**Leave it and raise the budget instead?** A real option: the file grows slowly (69.2 KB at round 88, 69.9 KB now) and
sessions search it rather than read it. The split still wins because it costs one round at near-zero risk and turns a
17.5k-token file into pieces of 2.4k to 5.3k (round 87 read it whole). If David prefers fewer rounds: a 72 KB budget
instead, nothing else.

## 4. Proposed rounds, most useful first

One file per round, each for David to agree on its own; the round number is given when agreed. Tests by the rule in
`docs/testing.md` ("Which tests to run"); each JS round also joins the new files back and compares them line by line with
the old file, as round 94 did.

| # | Title | What moves | Risk | Tests | Saving when a session reads the file afterwards |
|---|---|---|---|---|---|
| 1 | **core.js split into four files** | Text and units, geometry, free shapes into `core-text.js`, `core-geom.js`, `core-poly.js`; the document model stays (452 lines) | Low (pure moves, one alias line) | Code moved: render test, full pixel test, Text menu test unchanged; `node --check`; smoke test with real mouse and keys, `file://` and test server | A topic read whole at 2 to 8.4k tokens instead of searching a 24.7k file: about 1 to 2k tokens and 1 to 2 steps fewer per session that needs it |
| 2 | **style.css split into four files** | Bars, panels, menus into `bars.css`, `panels.css`, `menus.css`; tokens stay | Very low (whole sections, same order) | CSS moved: the full pixel test (all images the same) | One area read whole at 2.4 to 5.3k instead of up to 17.5k: about 0.5 to 1.5k fewer per UI session |
| 3 | **render.js: state object, then three files** | 4 state variables into `R`; the drawing of objects into `render-shapes.js`, the screen marks into `render-marks.js` | Medium-low (about 20 renamed places, 9 calls through `R`) | As 1, the smoke test also: zoom, pan, shadows, plans, a PDF page Object, the live preview, Copy style hover | 5.7 to 8.8k per file instead of 21.6k: about 1 to 2k fewer in each round that changes drawing |

Why this order: `core.js` is read by the most sessions (2.1k tokens each on average) and is the safest move; `style.css`
is read as often and is nearly as safe; `render.js` needs the preparation and is read less often. Not proposed: a split of
`render-shapes.js` per kind of object, or of the memory part of `core.js` (section 1 and 2 say why).

## What this round did and did not do

- Changed: this report; "Planned next" in `docs/open-items.md` (the three rounds, marked "proposed by round 95, not yet
  agreed"); one line of "Current state" in `docs/START.md`; the history entry. `code.md` and `architecture.md` were
  checked for statements about the three files and are right today; nothing in them changed. No code, CSS or `index.html`.
- Tests: none (no code changed); `node tests/budgets.js` once (the same three files over budget).
- Assumptions: tokens = characters / 4; average reads per session are round 88's (rounds 74 to 87); the savings are
  estimates, not measured.
