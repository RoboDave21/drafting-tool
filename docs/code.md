# How the code is built

Part of the handover notes: start at [START.md](START.md). The one home of the code rules ("Rules every change must follow").
Shared systems and what each tool can do: [architecture.md](architecture.md); the code of single features: their feature
file under [features/](features/).

## General decisions

| Topic | Decision |
|---|---|
| Platform | Browser app opened from `index.html` by double-click (`file://`). No server, no build step; also a desktop app (`electron/`). |
| Browser | Edge or Chrome (the native Save / Open dialogs need them). Firefox falls back to downloads. |
| Language | English user interface. |
| Libraries | In `lib/`, unchanged (offline): Inter (interface font), Arimo (drawing font; its files: [features/style.md](features/style.md)), pdf.js 3.11.174, jsPDF 2.5.1, Clipper 6.4.2 (`clipper.js`, Boost licence), the licences. |
| Code style | Plain JavaScript in classic `<script>` files, no modules (they do not load from `file://`). Each file is an immediately invoked function adding to the one global `window.DT`. |
| Units | Display unit mm, cm or m (top bar `#btnUnit`, `DT.doc.unit`, one undo step); world units, paper mm, Auto sizes: below. |

## Files

The scripts load in the order of this table (`index.html`), after pdf.js, its worker, jsPDF and Clipper from `lib/`.

| File | Content |
|---|---|
| `js/core.js` | `DT`, constants, `newDoc`, global state, tool memories, Auto sizes, palettes, tool choices, undo, `DT.migrate`. |
| `js/core-text.js` | The drawing font, text measuring, ⌀ → Ø, lengths as text. |
| `js/core-geom.js` | Geometry of every kind, `aabb`, `hit`, construction lines, coordinates. |
| `js/core-poly.js` | Free shapes, `DT.toPoly`, polylines, freehand smoothing. |
| `js/pipe.js` | Pipes: the pipe tables (`dt.pipeTable`), `DT.pipeStyle`, geometry, Make pipe, size and bends, the bottom bar text. |
| `js/conveyor.js` | Conveyors: sizes and heights, `DT.convStyle`, geometry (`DT.convGeom`), names, making and changing them. |
| `js/callout.js` | Callouts: layout and wrap (`DT.callGeom`), hit test, snap points, numbering, making and styling them (`DT.callStyle`). |
| `js/height.js` | Height marks, the callout's kinds `hsec` / `htop`: the typed height (`DT.heightText`), layout (`DT.heightGeom`), hit test, snap points, placing (`DT.heightTool`; [features/annotations.md](features/annotations.md)). |
| `js/hatch.js` | Hatches: the patterns, `DT.canHatch`, `DT.drawHatch` (screen, PNG, PDF), the Hatch menu pictures. |
| `js/text-islands.js` | The hatch keeps out of text (round 133): `DT.textIslands(s)` (the rectangles round an object's texts, kept until it changes), `DT.hatchIslands` (`begin` / `end` a drawing pass, `cut` in render-shapes.js `hatchIn`); [features/style.md](features/style.md), row "Hatch keeps out of text". |
| `js/render.js` | The canvas, shadows (a store per window), moving / still, plans on the screen, ghosts, `render()`, `drawList` (the objects, both windows), `DT.drawClean` (the presentation window), zoom, fit; `R` (below). |
| `js/render-shapes.js` | `DT.drawShape` (screen and export) and all it draws. |
| `js/render-marks.js` | Handles, selection, grid, axes, construction lines, snap marks, export frame, overlay. |
| `js/snap.js` | Snapping: each shape's snap points and outlines, targets in view, `snapPoint`, `snapMove`, `snapAlong`, grid spacing. |
| `js/tools-pointers.js` | The own mouse pointers ([design/pointers.md](design/pointers.md)); no state; before tools.js, trim.js, picedit.js (they use them while loading). |
| `js/tools-style-keys.js` | No state: what each kind takes and is drawn with (`ACCEPTS`, `DRAWN`, `DT.drawnStyle`), `DT.applyTo`, `DT.rememberStyle`, `DT.styleToolOf`, the kinds (`DT.kindOf`); shared with tools.js: `withShadow` (every new object's style, sets `sizeRules`), `BRUSH_KEYS`, `styleOf` (Copy style). |
| `js/tools-guides.js` | The direction guides, shared with tools.js: `guideSet(p, dirs, label)`, `piecesAt(p)`, `GUIDE_TYPES`. |
| `js/tools-base.js` | The tool state `S` (`T.S`: `drag`, `pl`, the multi-click state) of every tools file; the shared helpers `pick`, `SNAP_TOOLS`, `snapPt`, `snapAngle`, `snapDraw`, `drawGuides`, `makeShape` and the other `make…`. |
| `js/tools-textedit.js` | Text editing in place (`DT.startTextEdit`). |
| `js/tools-typein.js` | The typed boxes while drawing: `DT.typeIn`, `DT.placeTypeIn`. |
| `js/tools-transform.js` | Setting the scale, Resize (two points, by a factor), Rotate by reference. |
| `js/tools-pline.js` | Construction lines; polylines and pipes being drawn, Continue (also freehand), Undo inside one; `DT.midAction`. |
| `js/tools-radius.js` | The bent line's radius box, the corner radius dots. |
| `js/tools.js` | Mouse handling (below), `setTool`, making each kind, callouts, Copy style, the zero point, the export window. |
| `js/tools-edit-commands.js` | Copy, paste, duplicate, delete, select all, nudge, order, lock; private `addCopies` (adds missing images, rescales by the clip's `mmPerUnit`, moves into view); state: the clipboard. |
| `js/points.js` | Edit points (tool `node`), middle grips and their typed distance; gets the mouse from tools.js. |
| `js/arrange.js` | Groups, align and distribute, Combine with Clipper, Join lines, the pick order (`DT.notePick`, `DT.styleSource`). |
| `js/preview.js` | `DT.preview`, the live preview on hover (render.js draws `DT.preview.list()`). |
| `js/picture.js` | Pictures: image store and cache, see-through, Fill inside, free crop geometry, crop, adding pictures, copy / cut / paste events (system clipboard). |
| `js/plan.js` | Plans: file store, `planMatrix`, PDF pages, whole-page and sharp pictures with the memory budget, plan export, cutting pieces out, imported files. |
| `js/picedit.js` | The tools `fcrop`, `keypick`, `fillpick`; gets the mouse from tools.js. |
| `js/trimgeom.js` | `DT.geom`, the exact geometry of Cut, Extend and Offset. |
| `js/trim.js` | `DT.trim`: the tools `cut`, `extend`, `offset` (mouse from tools.js, keys from ui-keys.js). |
| `js/pdfvector.js` | `DT.pdfCanvas(doc)`: a canvas 2D stand-in writing PDF vector operators into a jsPDF page, so `DT.drawShape` draws the PDF; Arimo embedded. |
| `js/colorpick.js` | `DT.colorPicker`, the own colour picker and the colour maths. |
| `js/ui.js` | `DT.uiShared`, `$`, `apply(patch)` (all styling), `addBtn`, `rowOff`, `mark`. |
| `js/ui-motion.js`, `js/ui-tips.js` | `DT.motion` (the sliding pill, measuring at rest) and `DT.tips` (the tooltips): [architecture.md](architecture.md). |
| `js/drafting-icons.js` | ChatGPT Astra's icons and renderer, a byte-for-byte copy of `tests/icons/fresh-start/astra/drafting-icons.js` (never edited here: [design/icons.md](design/icons.md)): `DraftIcons.drawings`, `DraftIcons.create`, the element `<draft-pixel-icon>`. |
| `js/ui-icons.js` | `svg(id, size)` (an icon's markup), `ICON` and `TOOL_ICON` (the app's icons by Astra's id), `iconOnPixels(el, dpr)`; lets Astra's element take its drawing from the markup. |
| `js/ui-colours.js` | The colour rows: the palettes, Edit colour… / Reset, the own colour. |
| `js/ui-popups.js` | Click menus (`popup`, `closePops`), hover panels (`hoverPanel`), the right-click menu (`contextMenu`, `menu`). |
| `js/ui-bars.js` | The toolbar (`TOOLS`, `HINTS`), the style bar and its menus, the top bar (not the gear: settings.js). |
| `js/ui-fields.js` | The bar number fields ([design/fields.md](design/fields.md)). |
| `js/ui-panels.js` | The toolbar's hover panels, `panelTool`. |
| `js/ui-pictures.js` | The Image / PDF menus. |
| `js/ui-dialogs.js` | Dialogs (`openDialog`, Cancel and Enter), `DT.toast` (round 123: an optional button `act`). |
| `js/ui-refresh.js` | `refresh()` (`DT.ui.refresh()`): every control follows the selection and the tool; the bottom bar; `DT.ui`. |
| `js/ui-room.js` | The even room (round 129): `U.evenRoom(dpr)` sizes every box of `ROOM_SEL` around its content (icons by their squares, words drawn on a canvas); an icon and a word: both sides the word's room; `data-room-min` (CSS px) on a box: at least that room at each side and before its arrow; `U.evenRoom.items` / `measure` for the tests. |
| `js/ui-pixels.js` | Sharp at every scaling: `snapIcons`, `placeOnPixels` (icons by their picture), `fitToolbar`, `evenPills`. |
| `js/ui-keys.js` | `TOOL_KEYS`, keydown / keyup, Space = repeat (`REPEAT_TOOLS`), the leave question, ⌀ / ∅ → Ø. |
| `js/help.js` | The Keyboard shortcuts window: `CATS` (a new shortcut gets a row). |
| `js/settings.js` | The Settings window (gear, Ctrl+comma): the theme (`dt.theme`), the app's Files, Updates and Advanced pages through `dtNative`, export / import / reset of the `dt.*` preferences. |
| `js/array.js` | Arrays: the Array panel, its preview (`DT.array.list()`), the copies, `Edit array…`. |
| `js/tabs.js` | One drawing per tab: the global state swapped, the tab row; the desktop app: the closed tabs (Ctrl+Shift+T) and the tab of a file (`withPath`); `has(t)` (a tab still open: the presentation window); the presented drawing's tab marked (`.presented`, its red fading icon `.pres`, from `DT.present.tab()`). |
| `js/present.js` | The presentation window (round 136): `DT.present` (`tab()`: the presented drawing's tab; `placeName(el)`: the bar's name by the even room), the window drawn by this page with `DT.drawClean` ([features/windows-desktop.md](features/windows-desktop.md)). |
| `js/io.js` | New / open / save (the desktop app by path through `dtNative.files`, and the files Windows hands over), import and the scale question, the export, app start at its end (select tool, first fit). |
| `js/recent.js` | The desktop app: the recent drawings in a hover panel on Open ([features/windows-desktop.md](features/windows-desktop.md)). |
| `js/backup.js` | Crash backup, the restore question, the desktop app's reopened drawings; starts the backup timer after io.js. |
| `index.html` | Page layout (bars, toolbar, canvas, text editor, dialogs, menus, panels); loads the CSS and scripts. A `<head>` script sets `data-theme`, the screen-pixel units `--hair` / `--g2` / `--g6` and `data-px` before the first paint. |
| `css/style.css` | First of the four (this order; later rules win): colour and motion tokens, fonts, page base. |
| `css/bars.css` | Bars, buttons, number fields, switches `.seg`, colour squares. |
| `css/panels.css` | Colour picker, hover panels, right-click menu, Array panel. |
| `css/menus.css` | Dialogs, menus, tooltips; at its end the nudges per scaling and reduced motion. |
| `tests/pixels/`, `tests/text-menu/`, `tests/render/`, `tests/app-icons/` | The pixel, Text menu, render and icon tests (`cdp.js` starts the headless Edge for all; the icon test opens the pixel test's screens, `audit.js` `open`): [testing.md](testing.md). |
| `tools/icon-editor/` | The icon editor, a helper page (not the app): `index.html`, `editor.js`, `editor.css`; `iconmap.js` (`iconFromMap(map)`, the renderer of his pixel maps); `app-icons.js` (every icon the app shows, made by `collect.js`). Its README. |
| `tests/budgets.js` | The size budgets: `node tests/budgets.js` lists every file over its budget ([testing.md](testing.md), "Size budgets"). |
| `tests/test-app.js` | Sets up "Drafting Tool (test)" on this PC: [testing.md](testing.md), "The test app". |
| `electron/`, `.github/` | The desktop app and its release: main.js (the window, one app at a time, the test app), preload.js (`dtNative`), prefs.js (its settings), files.js (Open, Save, recent drawings, files from Windows), greenshot.js, updater.js and toolpack.js (updates), installer.nsh (the uninstaller removes the `.dtool` link), `drafting-tool.ico` (drawn by `make-icon.py`, Python with Pillow; also the browser's tab icon). Releasing: [testing.md](testing.md), "The desktop app"; how it behaves: [features/windows-desktop.md](features/windows-desktop.md). |
| `.gitignore` | What stays out of Git: [testing.md](testing.md). |
| `README.md` (its chapters in `docs/manual/`), `docs/`, `PROJECT.md`, `AGENTS.md`, `CLAUDE.md` | The user manual; the handover notes (start at `docs/START.md`); a pointer to it; the instructions AI tools load. |
## Data model

What a `.dtool` holds, every shape type, coordinates and compatibility (`DT.migrate`): [data-model.md](data-model.md).

## How the code works

### Loading and global state
Scripts load in the order of the Files table; `io.js` starts the app. The drawing's font loads first (`DT.fontsLoaded`); render.js draws nothing before it.

**The ui files share names** through `DT.uiShared` (`U`, made by ui.js): each takes earlier files' names at its
top (`const apply = U.apply`), looks up later ones when called (`function setVal() { return U.setVal.apply(this,
arguments); }`) and adds what others use at its end (`Object.assign(U, { … })`); a name used while the page loads must come
from an earlier file. `U.cropHover` and `U.repeatNote` are getters; `DT.ui` is made at the end of ui-refresh.js. **The
tools-*.js files and tools.js** do the same through `DT.toolsShared` (`T`), **the render files** through
`DT.renderShared` (`R`, also the render state); tools-edit-commands.js needs nothing of them.

State on `DT`: `doc`, `sel` (Set of selected ids), `tool`, `view` {zoom, ox, oy}, `style` (the current tool's style
memory, a getter), `draft` (shape being drawn, not yet in `doc`), `overlay` (screen marks: marquee, calib, real, cut,
measure, label, snap, …), `editingId` (text being edited), `cropId` (picture or plan in crop mode), `planDetails` (sharp
plan pictures), `fileName`, `fileHandle`, `dirty`, `spaceDown`.

### Rules every change must follow
- **No ES modules, no `fetch` of local files, no Web Workers:** all fail under `file://`. New files are classic scripts
  added to `index.html` in load order; a new place that draws drawing text outside `render()` or the exports awaits
  `DT.fontsLoaded`.
- **After every finished change call `DT.commit()`.** It stores an undo snapshot (shapes, scale, Auto sizes, unit, zero
  point, construction lines; not the plan and picture files, tool memories, palettes or tool choices), moves Plans below
  everything (`DT.plansFirst`), puts every Auto size right (`DT.syncAutoAll`), marks the file changed and redraws. While
  dragging call `DT.refresh()` (redraw and bars, no undo step). A tool with an unapplied live preview (Rotate by reference,
  Resize by a factor) works on copies; Esc puts everything back.
- **Styling goes through `apply(patch)`** (ui.js): with a selection `DT.applyTo(shape, patch)` per shape and
  `DT.rememberStyle` (its tool memory); with none it updates `DT.style` (a getter, never assign to it). `ACCEPTS` lists the
  keys each type takes; others are skipped. A shape may lack a key (older drawings, Join, Edit points): the bars and Copy
  style read `DT.drawnStyle(s, k)`, the value it is drawn with; never compare `s[k]` with `DT.style[k]` for display. A new
  default for a missing key goes into `DRAWN` and the renderer together.
- `DT.setTool(t)` clears the selection for drawing tools, so style clicks style the next shape (kept for
  `realsize`, `rotref`, `scalef`, `crop`, `origin`, `node`, `array`, `exwin` and the picture tools).
- **`DT.drawShape` draws screen and export;** never draw shapes another way. A new canvas feature in it goes into
  `pdfvector.js` too, or it is missing in PDFs.
- **Interface colours, icons, sharp at 100 / 125 / 150 %:** tokens, `currentColor` and the existing classes
  ([design/guidelines.md](design/guidelines.md), [design/icons.md](design/icons.md)).
- **Hover panels** register with `hoverPanel(btn, pop, set, can)`, never own mouse handlers; a menu entry that changes the
  drawing in one step gets a live preview, `DT.preview.attach(btn, fn, arg)`.

### Important functions
Every `DT` name of a file: `grep -o "DT.[A-Za-z]* = " js/<file>.js` (and its `Object.assign(DT, …)`); shared systems:
[architecture.md](architecture.md); single features: their feature file, "Functions of these features". Worth knowing:
- **core.js:** `commit`, `undo`, `redo`, `resetHistory`, `migrate`, `migrateShape`, `CAP` (0.716, capital / font size).
  **core-text.js:** `fontCss` (canvas font), `fontMm` (font size from `textH`), `TEXT_MID` (Pitfalls), `FONT`
  (Arimo), `fontsLoaded` / `fontsReady`, `fixDia` / `DIA_RE` (⌀ ∅ → Ø); `fmt` (world length to text), `parseLen` (typed
  text to a length; `12,5`, units), `calc` (sums), `parseEntry` (`+`, `-`, `=`). **core-geom.js:** `hit`, `aabb`,
  `frame`, `size`, `localPoly`, `rotateShape` (several at once), `isPointShape` (free and path), `boundsOf`, `contentBounds`;
  `dimLayout` (dimension text), `dimLabel` (its frame); `coordOf(p)` (X, Y from the zero point, Y up), `refPoint(shapes)`
  (what X / Y show); `arcOf` (a bent line: centre, radius, angles, `sweep`, `len`; null when straight), `bendTo(s, p)`;
  construction lines `makeXline`, `xlineSeg`, `xlineCross`. **core-poly.js:** `toPoly`.
- **render.js:** `requestRender`, `zoomAt`, `fit`, `toScreen`, `fromScreen`, `moving`, `lastMove`, `STILL_MS`,
  `shadowCacheInfo()` (tests); private `render()` (the shapes in runs, shadows first). **render-marks.js:** `handles`
  (positions in screen pixels, also for clicking), `multiHandles`; private `drawGrid` (through the zero point).
- **tools.js:** `setTool`, the canvas `contextmenu` handler (`MENU_TOOLS`); tools-base.js `snapPt` snaps unless Snap is
  off or Alt is held.

### Mouse handling (tools.js)
`pointerdown` decides what a drag does (`S.drag.mode`); `pointermove` and `pointerup` act on it. Modes: `pan`, `draw`,
`move`, `resize`, `rotate`, `endpoint`, `marquee`, `text`, `calib`, `measure`, `dimpt`, `plpt` (a polyline point; a drag
adds the next), `free`, `fresize`, `frot`, `offset`, `bend` (middle of a bent line), `mresize`, `mrot` (several shapes),
`real`, `crop`, `cropmove`, `bgcut`, `rotpt` (turning point to reference point, Rotate by reference), `radius` (a corner
dot), `seg` (a middle grip), `xpt`, `xmove`, `xturn` (construction lines), `exwin` (export window), `crot` (a conveyor's
turning handle), `callpt`, `callpt2`, `callend`, `callw` (callouts). Multi-click state: the other fields of `S`
(each explained in tools-base.js). Panning comes first in `pointermove`, so it works in every tool; a middle-button `pan` also counts wheel
clicks (`midClick`): two short ones = Fit.

Handle ids, `DT.handles`: `size`, `rot` (boxes, text), `p1`, `p2` (lines, dimensions, conveyors, callouts), `off` (middle of
a dimension line), `fsize`, `frot` (freehand and combined shapes, on the straight bounding box), `crot` (conveyor), `cw` (a
note's width); `DT.multiHandles`: `msize`, `mrot`. Unfilled boxes without a label are clicked only on their outline (large
outlines do not block what lies inside). Click tolerance 5 screen pixels, handles 8.

### Recipes
The checklist for a new tool or capability: [architecture.md](architecture.md), "Conventions for new work". The lists:
- **Point-editable shape type:** a branch in `DT.toPoly` (core-poly.js) and `DT.EDITABLE`.
- **New box form:** a polygon needs its corners in `DT.localPoly` (convex, for the rounding) and its kind in
  `DT.POLY_KINDS` (drawing, snapping, area, Edit points follow), `KIND_RATIO` (Shift), `SNAP_TOOLS` (tools-base.js),
  `MENU_TOOLS` (tools.js), `TYPE_BOX` (tools-typein.js), `KIND_NAMES` (tools-style-keys.js), `REPEAT_TOOLS` (ui-keys.js), `DT.SHAPE_GROUPS` /
  `SHAPE_PANELS` (ui-panels.js), `STYLE_SHARE`, `shapeSub` (`Shape ▸`, ui-popups.js); a non-polygon also `boxPath`
  (render-shapes.js), `outlineRings`, `shapeArea` (arrange.js).
- **New kind of an existing type** (latest: the height marks, round 114, kinds of the callout): its branch in the type's
  geometry (`DT.callGeom` → `DT.heightGeom`), hit, box and snap functions, so everything else follows.
- **New shape type** (latest: conveyors, callouts): `DT.aabb`, `hit`, `size`, `frame`, `moveFrom`, `scaleShape`,
  `rotateShape`, `refPoint`, `shadowArea` (core-geom.js); `DT.drawShape` (render-shapes.js), `DT.handles`, `drawSelection` (render-marks.js);
  `DT.snapGeom`; `DT.isClosed`, `DT.outlineRings` if it can be combined, mirror (arrange.js); the array anchor; `ACCEPTS`,
  `KIND_NAMES`; creation and handle dragging (tools.js); size fields (ui-fields.js), `refresh`; the data model here; the
  Text menu test if it has text; `DT.migrate` if old files need a conversion.
- **New tool:** icon in `ICON` (16 px) or `TOOL_ICON` (20 px), `TOOLS` and `HINTS` (ui-bars.js), `TOOL_KEYS`, a row in
  `CATS` (help.js), `REPEAT_TOOLS`, `DT.STYLE_TOOLS` if it draws, behaviour in tools.js (guides: `guideSet` / `piecesAt`
  from `drawGuides`, tools-base.js), the manual.
- **New style control:** HTML in the style bar, a handler calling `apply()` (ui-bars.js), its display in `refresh()`, the
  key in `ACCEPTS` and `BRUSH_KEYS`, its default in `defaultStyle` (core.js), its use in `DT.drawShape` (and pdfvector.js
  for a new canvas feature).
- **New number field:** [design/fields.md](design/fields.md), "Adding a field".
- **New hover panel:** `hoverPanel` in ui-panels.js, the panel in `index.html`, a screen in the pixel test.

### Pitfalls
- **`title` is the tip text but not an attribute** (`data-title`: `[title]` selectors and `getAttribute('title')` find
  nothing), and **a menu rises for 0.18 s when it opens** (measure inside it with `DT.motion.rect` / `still`): the
  Tooltips and Motion rows of [architecture.md](architecture.md).
- Buttons are blurred after every click, or Space and Enter would press them again.
- Dialog Cancel buttons are `type="button"`; Enter in a dialog field clicks its `button.primary` (ui-dialogs.js).
- `snap()` in core.js runs while core.js loads (`resetHistory`): use only what is defined above it.
- The keyboard handler ignores keys while a dialog is open or a text field has focus; the typed boxes (`DT.typeIn.key`),
  the Array panel, the middle grip's distance and `DT.trim.key` get keys before the tool shortcuts.
- Lines on screen are at least 1 pixel wide (`minW`); the export uses exact widths.
- Text is drawn at a 100 px font and scaled (exact at tiny sizes). Canvas text in a font the page has not used yet comes out
  in the fallback once: await `DT.fontsLoaded`. Text blocks sit on their alphabetic baseline (`DT.TEXT_MID`), not
  `textBaseline = 'middle'`, which lies elsewhere in Arimo.
- pdf.js and jsPDF have their own pitfalls ("fake worker", `endClip`): [features/images-pdf.md](features/images-pdf.md),
  [features/files-export.md](features/files-export.md).
