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
| `js/hatch.js` | Hatches: the patterns, `DT.canHatch`, `DT.drawHatch` (screen, PNG, PDF), the Hatch menu pictures. |
| `js/render.js` | The canvas, shadows, moving / still, plans on the screen, ghosts, `render()`, zoom, fit; `R` (below). |
| `js/render-shapes.js` | `DT.drawShape` (screen and export) and all it draws. |
| `js/render-marks.js` | Handles, selection, grid, axes, construction lines, snap marks, export frame, overlay. |
| `js/snap.js` | Snapping: each shape's snap points and outlines, targets in view, `snapPoint`, `snapMove`, `snapAlong`, grid spacing. |
| `js/tools-pointers.js` | The own mouse pointers ([design/icons.md](design/icons.md)); no state; before tools.js, trim.js, picedit.js (they use them while loading). |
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
| `js/ui-icons.js` | `svg()`, the icons `ICON` (16 px) and `TOOL_ICON` (20 px), `opacityIcon(d)`. |
| `js/ui-colours.js` | The colour rows: the palettes, Edit colour… / Reset, the own colour. |
| `js/ui-popups.js` | Click menus (`popup`, `closePops`), hover panels (`hoverPanel`), the right-click menu (`contextMenu`, `menu`). |
| `js/ui-bars.js` | The toolbar (`TOOLS`, `HINTS`), the style bar and its menus, the top bar (not the gear: settings.js). |
| `js/ui-fields.js` | The bar number fields ([design/fields.md](design/fields.md)). |
| `js/ui-panels.js` | The toolbar's hover panels, `panelTool`. |
| `js/ui-pictures.js` | The Image / PDF menus. |
| `js/ui-dialogs.js` | Dialogs (`openDialog`, Cancel and Enter), `DT.toast`. |
| `js/ui-refresh.js` | `refresh()` (`DT.ui.refresh()`): every control follows the selection and the tool; the bottom bar; `DT.ui`. |
| `js/ui-pixels.js` | Sharp at every scaling: `snapIcons`, `placeOnPixels`, `pixelIcon`, `fitToolbar`, `evenPills`. |
| `js/ui-keys.js` | `TOOL_KEYS`, keydown / keyup, Space = repeat (`REPEAT_TOOLS`), the leave question, ⌀ / ∅ → Ø. |
| `js/help.js` | The Keyboard shortcuts window: `CATS` (a new shortcut gets a row). |
| `js/settings.js` | The Settings window (gear, Ctrl+comma): the theme (`dt.theme`), the app's Updates and Advanced pages through `dtNative`, export / import / reset of the `dt.*` preferences. |
| `js/array.js` | Arrays: the Array panel, its preview (`DT.array.list()`), the copies, `Edit array…`. |
| `js/tabs.js` | One drawing per tab: the global state swapped, the tab row, joining a newer window. |
| `js/io.js` | New / open / save, import and the scale question, the export, app start at its end (select tool, first fit). |
| `js/backup.js` | Crash backup, the restore question; starts the backup timer after io.js. |
| `index.html` | Page layout (bars, toolbar, canvas, text editor, dialogs, menus, panels); loads the CSS and scripts. A `<head>` script sets `data-theme`, the screen-pixel units `--hair` / `--g2` and `data-px` before the first paint. |
| `css/style.css` | First of the four (this order; later rules win): colour and motion tokens, fonts, page base. |
| `css/bars.css` | Bars, buttons, number fields, switches `.seg`, colour squares. |
| `css/panels.css` | Colour picker, hover panels, right-click menu, Array panel. |
| `css/menus.css` | Dialogs, menus, tooltips; at its end the nudges per scaling and reduced motion. |
| `tests/pixels/`, `tests/text-menu/`, `tests/render/` | The pixel, Text menu and render tests (`cdp.js` starts the headless Edge for all three): [testing.md](testing.md). |
| `tests/budgets.js` | The size budgets: `node tests/budgets.js` lists every file over its budget ([testing.md](testing.md), "Size budgets"). |
| `Setup.cmd`, `Uninstall.cmd`, `SetupSave.cmd`, `windows/` | The Windows helper ([features/files-export.md](features/files-export.md); built `.exe` not in Git); `.cmd` files keep CRLF (`.gitattributes`); `make-icon.py` draws `drafting-tool.ico` (Python with Pillow). |
| `electron/`, `.github/` | The desktop app and its release: [testing.md](testing.md), "The desktop app". |
| `inbox/`, `.gitignore` | Hand-over files of the helper (3 minutes); what stays out of Git: [testing.md](testing.md). |
| `README.md`, `docs/`, `PROJECT.md`, `AGENTS.md`, `CLAUDE.md` | The user manual; the handover notes (start at `docs/START.md`); a pointer to it; the instructions AI tools load. |
## Data model

A project file (`.dtool`) is `JSON.stringify(DT.doc)` through `DT.docForSave` (only the images and plan files a shape
uses). "undo" = part of the undo snapshot.

```
{
  app: "drafting-tool", version: 6, // set by DT.migrate; 2 textH, 3 plans, 3-5 older hatch scales, 5 hatches sized in
    // reality, 6 hatches twice as large and Auto hatch 0.1 mm at 1:100
  mmPerUnit: 100, // real mm per paper mm; 100 = scale 1:100
  autoText: 1400, // Auto text height IN THE PLANT, real mm (missing = 1400), set in the scale dialog; undo
  autoLine: 200, // Auto line width in the plant (missing = 200); undo; a new drawing: the PC standard (dt.autoSizes)
  unit: "m", // display unit "mm" | "cm" | "m"
  shapes: [ ... ], // drawing order, last on top
  grid: { show, size }, // size in REAL mm (1000 = 1 m); not undo
  images: { "<id>": { data, w, h } }, // data URL (PNG from screenshots, cut-outs), size in px, each once; not undo
  origin: { x, y }, // zero point of X and Y, world units (missing = 0,0); undo
  exportWin: { x, y, w, h }, // the export window, world units (missing = none); not undo
  exportDims: false, // true = export without dimensions; not undo
  toolStyles: { version: 3, shared: {}, tools: { <tool>: { stroke, strokeWidth, autoW, textH, textAuto, fill, ... } },
    last: <tool> }, // tool memories; not undo; DT.cleanToolStyles: below 2 autoW / textAuto off,
    // below 3 the old shared.textH becomes every tool's textH
  palettes: { version: 1, shape: { places: [12 × "#rrggbb"], own }, text: { places, own } }, // not undo; DT.cleanPalettes
  toolChoices: { version: 1, // what each tool offers next (missing = standard); not undo; DT.cleanToolChoices
    pipe: { dn, bend, label }, conv: { kind, view, belt, screw, arrows, motor, label, h: { belt?, screw? } },
    call: { kind }, ellipse: 'circle'|'oval', xline: 'line'|'cross', helper: 'xline'|'snappt', crop: 'rect'|'free',
    shapes: { rect, poly }, offset, // Offset's last distance, real mm (0 = none)
    hatchColor, tint }, // the hatch's last own colour, a picture's last line colour ('' = none)
  xlines: [ { id, x, y, dx, dy } ], // construction lines: the clicked point, direction of length 1 (very old ones may
    // hold x2, y2, unused); undo, never exported
  plans: { "<plan file id>": { kind: "pdf"|"image", name, page, // page only for pdf
    data, // pdf: base64 of the whole file; image: data URL
    w, h } } // source units: paper mm of the PDF page, a picture at 96 DPI; not undo
}
```
Images are never removed while editing (undo can bring a deleted picture back); ids are `i` + time + random, so they never
clash when pasting between drawings.

**Coordinates.** One world unit is one millimetre on paper; a PDF page keeps its paper size (A3 = 420 x 297 units). Real
size = world size x `mmPerUnit`. Line widths and text height (`textH`, the height of a capital) are in paper mm, so the
export looks like the screen; real-size things (pipes, conveyors, hatches) follow the scale. Screen pixels = world x
`DT.view.zoom` + (`DT.view.ox`, `DT.view.oy`).

**Shapes.** Colours `"#rrggbb"` or `"none"`; ids `"s1"`, `"s2"`, … Any shape may have `group: "g<id>"` (one level; a
Plan is in none), `locked: true` (copies drop it), `shadow: ''|'soft'|'hard'|'glow'`, `shadowColor`, `shadowDist` (mm on
paper), `sizeRules: 2` (arrowheads and dimension parts follow the current size rules; missing = the older rules, so older
drawings render pixel-identical; conversions keep it, Copy style does not carry it); array members `arr` (0 = an original,
−1 = the centre snap point of a polar array), originals `array: { kind: 'rect'|'polar', cols, rows, dx, dy, gap, count,
fill, cx, cy, turn }`. **Hatch** (boxes, closed free / poly, path, pipes, conveyors): `hatch: ''|'ansi31'|'ansi33'|'ansi37'|
'earth'|'organic'`, `hatchAngle` (degrees anti-clockwise, added to the pattern's own), `hatchScale` (1 = standard size in
reality), `hatchColor` ('' = like the line), `hatchOpacity`, `hatchWidth` (paper mm), `hatchAuto` (width follows the
scale, 0.1 mm at 1:100). **Auto sizes:** `autoW: true` (box, text, line, dim, free, path, poly, call: the drawing's
`autoLine`, `DT.autoLineW`; pipes and conveyors their own real-size rule), `textAuto: true` (box, text, dim, poly, pipe
and conveyor labels, call: `autoText`, `DT.autoTextH`), each stored with the `strokeWidth` / `textH` it gives now, kept
right by `DT.syncAuto` (`DT.commit`, `DT.migrate`); missing = off, the stored mm counts. `strokeOpacity` (0.1..1,
missing = 1): box, text, line, dim, free, path, poly, conv, call.

```
box:   { id, type:"box", kind:"rect"|"round"|"ellipse"|"triangle"|"rtriangle"|"diamond"|"pentagon"|"hexagon"|"octagon"|"cloud",
  radius, // "round" and DT.POLY_KINDS: corner radius, world units (DT.cornerR; missing = sharp for polygons,
    // 0.2 × the shorter side for "round"; drawn at most DT.maxCornerR)
  bump, // "cloud": bump size, mm on paper (missing = DT.BUMP 6)
  x, y, w, h, rot, // centre, size; rot in degrees clockwise
  stroke, strokeWidth, dash:"solid"|"dash"|"dot", strokeOpacity, fill, fillOpacity,
  textH, textColor, text, bold, italic, underline, // textH: capital height in paper mm
  align, valign, // "left"|"center"|"right" (missing = centre, DT.alignOf); "top"|"middle"|"bottom" (DT.valignOf)
  flipY, // triangle, rtriangle, pentagon: mirrored top-bottom (points down)
  flipX, // rtriangle: mirrored left-right (the right angle at the bottom right)
  lockAspect } // true keeps w:h
line:  { id, type:"line", x1, y1, x2, y2, stroke, strokeWidth, dash, arrowStart, arrowEnd,
  arrowType, // 'filled'|'open'|'dot' (missing = filled), both ends
  bend } // circular arc: its middle's distance from the middle of p1-p2 along the left normal; 0 = straight (DT.arcOf)
text:  { id, type:"text", x, y, rot, text, textColor, textH, // x,y = centre; size measured
  stroke, strokeWidth, dash, fill, fillOpacity, // border and background
  bold, italic, underline, align } // missing align = left
dim:   { id, type:"dim", x1, y1, x2, y2, // the two measured points
  offset, // signed sideways distance of the dimension line along the left normal
  text, // "" = length only; "<>" = the length; lines after the "<>" line go below (DT.dimLayout)
  stroke, strokeWidth, fill, fillOpacity, // fill = background behind the text
  textH, textColor, bold, italic, underline, arrowType, // both heads
  decimals } // 0..3 fixed decimals; missing/null = auto (DT.fmt)
free:  { id, type:"free", raw:[[x,y], ...], // points as drawn (lightly thinned)
  pts:[[x,y], ...], // smoothed copy that is drawn, clicked and exported
  smooth, sample, // 0..10; point spacing in world units for smoothing (1.5 px at drawing zoom)
  closed, stroke, strokeWidth, dash, fill, fillOpacity, lockAspect } // fill only when closed; no rot (in the points)
path:  { id, type:"path", rings:[[[x,y], ...], ...], // result of Combine: outlines and holes, even-odd; no rot
  stroke, strokeWidth, dash, fill, fillOpacity, lockAspect }
poly:  { id, type:"poly", // free shape (Edit points); open with one contour = a polyline
  contours:[[node, ...], ...], // node: { x, y, i:[x,y], o:[x,y], smooth }, world units; i = handle towards the previous
    // point, o = towards the next (missing = none); a piece is a cubic curve when one of its ends has a handle
    // towards it, else straight; smooth: handles in line
  closed, // true: closed contours (fill even-odd, label); false: one open line (arrowheads)
  rot, // angle of its label only
  stroke, strokeWidth, dash, fill, fillOpacity, arrowStart, arrowEnd, arrowType, text, textH, textColor, bold, italic,
  underline, align, valign, lockAspect } // as box / line; whatever the shape had before is kept
  // a pipe: pipe: { dn: 'DN250', od: 273, bend: '3D', r: 381, label: false } (od, r in REAL mm), closed false, one contour
  // of corners (handles ignored); a node may hold pb: { bend, r } (that corner's own bend, real mm); textH, textColor,
  // bold, italic, underline style its label; fill, fillOpacity fill it; autoW: the width follows the diameter (DT.pipeAutoWidth)
image: { id, type:"image", img, // img = key in doc.images
  x, y, w, h, rot, crop:[l, t, r, b], // the VISIBLE part, like a box; crop as fractions of the whole image (0..1)
  opacity, whiteKey, // 0.1..1; true = near-white is see-through
  colors, bwLevel, tint, // '' | 'grey' | 'bw' | 'invert'; 0..1 (0.5); '#rrggbb' line colour after colors ('' / 'none' = own)
  flip, // mirrored left-right in its own x
  clip, // free crop outline [[u, v], ...] as fractions of the whole image (own x, before mirroring); only inside it
    // (and crop) shows; plans too
  keyColor, keyTol, keyAuto, // see-through colour (as in the picture), 0..0.6 (0.1); found by Background > Auto (menu mark)
  inFill, inFillOpacity, // Fill inside colour ('' / missing = none); 0.1..1 (1)
  inFillMode, inSeeds, inGap, // 'all' (default) | 'pick'; picked areas [[u, v], ...] (each area's deepest point); gap px (2)
  lockAspect } // true by default
conv:  { id, type:"conv", x1, y1, x2, y2, // a conveyor: start and end of its centre line (always straight)
  conv: { kind: 'belt'|'screw', view: 'plan'|'side', w, // w in REAL mm (screw: diameter)
          h, // side view height, real mm (missing = DT.convStdHeight)
          arrows: 'off'|'one'|'rev'|'both', motor: 'end'|'start', label: true|false },
  text, // the label ("Conveyor 1", "Screw 1"; kept when the label is off)
  stroke, strokeWidth, autoW, dash, fill, fillOpacity, textH, textColor, bold, italic, underline } // + shadow, hatch
call:  { id, type:"call", kind: 'circle'|'line'|'note', // a callout
  x1, y1, // the tip on the object (a dot; a note: the arrowhead's tip)
  x2, y2, // circle: its centre; line, note: the landing (the end of the line under the text)
  w, // note: wrap width, mm on paper (missing = DT.CALL_W 40)
  text, textH, textColor, bold, italic, underline, stroke, strokeOpacity, strokeWidth,
  arrowType, // note: 'filled'|'open'|'dot' (a number always has a dot)
  fill, fillOpacity } // + shadow, sizeRules; fill = the circle's inside or the text's background
snap:  { id, type:"snap", x, y, name } // a snap point: screen only, never exported; no style, size or angle; name optional
plan:  { id, type:"plan", src, // src = key in doc.plans: a PDF page or a picture file drawn through plan.js
  role, // 'object' = a PDF page as an Object at its place in the order (a picture as an Object is an image
    // shape); missing = a Plan, always before all shapes
  x, y, w, h, rot, crop, flip, opacity, colors, bwLevel, tint, clip, lockAspect, // like a picture, no see-through or fill
    // (a picture made a plan by Use as plan keeps its image keys unused, src = its image id)
  locked, // true when it became a Plan (import, Use as plan, an old background)
  lineW } // PDF plans: thinnest line in mm on the drawing's paper (missing = DT.PLAN_LINE, 0.10)
```
A plan's source units (PDF paper mm, 0,0 top left) map to world units by `DT.planMatrix(s)` (a `DOMMatrix`: centre, turn,
mirror, then the page as `DT.fullFrame`); `DT.planClip(s)`: the shown part in source units. `DT.fullFrame(s)`: the whole
image of a cropped picture (own coordinates; `(s, true)` before mirroring, for the crop code); `DT.setCrop(t, o, crop)`
crops without moving the image. Width and height may stretch differently (lock off): the pixel scale can differ in x and y.

**Compatibility.** `DT.migrate` (core.js) converts old files on opening and on restoring a backup; `DT.migrateShape` also
pasted shapes (from a tab with an older version). It converts: text colour of text blocks stored in `stroke`; freehand
without `raw` (`raw = pts`, `smooth = 0`); `fontSize` in points (`textH = fontSize x PT_MM x CAP`, the same look); an old `background`
(a locked plan shape first in `shapes`); a `role` other than a PDF page's `'object'` (dropped); hatch scales of versions
3 to 5 and the Auto hatch widths of version 5 (`DT.hatchUpgrade`, the same look); ⌀ and ∅ in texts, snap point names and pipe sizes (Ø);
the Auto sizes (`DT.syncAutoAll`; missing `autoText` / `autoLine` = 1400 / 200, an old `annoScale` deleted); missing
`grid`, `images`, `toolStyles`, `palettes`, `toolChoices` (`Object.assign(DT.newDoc(), file)` in io.js and the clean
functions). **A future format change must keep old files opening: its conversion goes into
`DT.migrate`.** What an older copy of the tool does with a newer file:
[features/files-export.md](features/files-export.md).

**Not saved:** the PC preferences in `localStorage` ([architecture.md](architecture.md), "Where a tool remembers
something"; also `dt.autoSizes`, `{ text, line }` in real mm, the standard for new drawings); selection, tool, view, the
rendered plan pictures, the measurement. The old keys (`dt.styles`, `dt.palette`, `dt.pipe` …: grep `removeItem` in
core.js) are removed at every start (their content lives in the drawing).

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
