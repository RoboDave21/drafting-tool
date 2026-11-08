# How the code is built

Part of the handover notes: start at [START.md](START.md). This file holds the general decisions about the platform, the
files, the data model, how the scripts load, the rules every change must follow (their one home), the most important
functions, mouse handling, recipes and general pitfalls. The code of single features is described in the feature files under
[features/](features/) ("How the code works" there).

## General decisions

| Topic | Decision |
|---|---|
| Platform | Browser app opened from `index.html` by double-click (`file://`). No server, no build step, no installation. |
| Browser | Edge or Chrome (the native Save / Open dialogs need them). Firefox falls back to downloads. |
| Language | English user interface. |
| Libraries | Stored in `lib/` so the tool works offline: Inter (the interface font), Arimo (the drawing's font: the variable woff2 files for the screen, `arimo-pdf.js` with the static TTFs for the PDF), pdf.js 3.11.174 (reads PDFs), jsPDF 2.5.1 (writes PDFs), Clipper 6.4.2 (`clipper.js`, Boost licence; unite / minus / intersect / exclude / divide). No drawing library; the canvas code is our own. |
| Code style | Plain JavaScript in classic `<script>` files, no modules (modules do not load from `file://`). Everything hangs off one global object `DT`. Each file is an immediately invoked function that adds to `window.DT`. |
| Units | One world unit = one millimetre on paper. The scale (`mmPerUnit`) converts to real size. Display unit mm, cm or m, chosen in the top bar's unit menu (`#btnUnit`; a pick sets `DT.doc.unit`, one undo step). Line widths and text heights are stored in mm on paper (the PDF prints them exactly); round 75: Auto text and lines are sized in the plant (round 89: the drawing's own `autoText` / `autoLine`, out of the box 1.4 m, 0.2 m) through the drawing scale and stored as the mm they give; real-size things (pipes, conveyors, hatches) follow the scale. |

## Files

| File | Content |
|---|---|
| `index.html` | Page layout: tab row, top bar (with Snap, Grid, Axes, the zero point), style bar (with Arrange, Modify, Image / PDF), toolbar, canvas, text editor, dialogs, the pop-up menus and hover panels, the Array panel, the pipe table window, the Keyboard shortcuts window. Loads all scripts in order. A small script in its `<head>` sets `data-theme` and the screen-pixel units `--hair` / `--g2` and `data-px` before the first paint. |
| `css/style.css` | All styling. At the top the colour tokens of the interface: light on `:root`, dark on `:root[data-theme="dark"]`, then the motion tokens and animations (round 87, section "motion"); per-scaling text nudges and the reduced-motion switch at the end (`:root[data-px=…]`). |
| `js/core.js` | Global `DT`, the document model, undo history, geometry, hit testing, units, text measuring and the drawing font, dimension geometry, the tool style memories, palettes and tool choices of the drawing, migration of old files. |
| `js/pipe.js` | Pipes: the standard table and his own (`dt.pipeTable`), the next pipe (`DT.pipeStyle`, in the drawing), the geometry of a pipe (bends, outlines, centre line, label, length, bounds, hit test), Make pipe, changing size / bend / one corner, the bottom bar text. |
| `js/conveyor.js` | Conveyors (belt and screw, plan and side view): the sizes and standard heights, the choice for the next one (`DT.convStyle`), the geometry (`DT.convGeom`: outline, drums, the screw's helix, the chevrons, motor, label), bounds, hit test, names, making and changing them, the bottom bar text. |
| `js/callout.js` | Callouts (number in a circle, number on a line, note with an arrow): the layout and word wrap (`DT.callGeom`), bounds, hit test, snap points, the next free number, making them, changing their style, the bottom bar text, the style shown on the button (`DT.callStyle`, `dt.callout`). |
| `js/hatch.js` | Hatches: the patterns (ANSI 31 / 33 / 37 by the CAD definitions, Earth, the Organic tile), which objects take one (`DT.canHatch`), drawing a hatch inside a clipped shape (`DT.drawHatch`, for the screen, PNG and PDF; on the screen a tint when too fine and repeating tiles at mid zoom), the pictures of the Hatch menu. |
| `js/render.js` | Drawing of all shape types (`DT.drawShape`, shared by screen and export), shadows, selection handles (also around several shapes), grid, axes, snap marks, overlays, construction lines, zoom and fit. |
| `js/snap.js` | Snapping: snap points and outlines of each shape, targets in view, `snapPoint`, `snapMove`, `snapAlong`, grid spacing. |
| `js/tools-pointers.js` | The own mouse pointers (`cursorSvg`, `cursorCss`, `rotateCursor`, `resizeCursor`, the hands, the Copy style brush and eyedropper); no state; before tools.js, trim.js and picedit.js, which use them while loading. |
| `js/tools-style-keys.js` | Which style keys each kind takes (`ACCEPTS`, `DT.accepts`), the value it is drawn with (`DT.drawnStyle`, `DRAWN`), `DT.applyTo`, `withShadow`, the style Copy style takes (`BRUSH_KEYS`, `styleOf`), the kinds (`DT.kindOf`) and all of one kind, `DT.styleToolOf`, `DT.rememberStyle`; no state. |
| `js/tools-guides.js` | The direction guides while drawing: `guideSet` (the guide lines through a point), `piecesAt` (the directions of the lines a point lies on), `GUIDE_TYPES`. Which tool gets them: tools.js `drawGuides`; points.js `nodeDrag` (Edit points, round 78). |
| `js/tools.js` | Mouse handling on the canvas for all tools (one branch per tool in `pointerdown` / `pointermove` / `pointerup`), `setTool`, making each kind, text editing, typed sizes while drawing, Copy style's two steps, Rotate by reference, Resize by a factor, the export window, polylines, construction lines, corner radius dots. Round 73 moved its stateless parts into the tools-*.js files. |
| `js/tools-edit-commands.js` | The edit commands: copy, paste, duplicate, delete, select all, nudge, the drawing order, lock; its own state the window's clipboard. |
| `js/points.js` | Edit points (the tool `node`: selecting, moving, adding and removing points, handles, its right-click menu, drawing the points), middle grips and the typed distance. tools.js passes the mouse to it while the tool is active. |
| `js/arrange.js` | Groups, align and distribute, combining shapes with Clipper (outline conversion, divide), Join lines, the order things were selected in (`DT.notePick`, `DT.styleSource`). |
| `js/preview.js` | The live preview on hover of every one-click change: Combine, Join lines, Align / Distribute, order, Mirror and the right-click entries (`DT.preview`; render.js draws `DT.preview.list()`). |
| `js/array.js` | Arrays: the Array panel, its live preview (render.js draws `DT.array.list()`), building the copies, `Edit array…`, the centre snap point of polar arrays. |
| `js/picture.js` | Pictures: image store, loading cache, white see-through, see-through colour and Fill inside (gap closing, areas, caches), free crop geometry (`clip`), adding pictures, crop geometry, copy / cut / paste events (screenshots and shapes via the system clipboard). |
| `js/plan.js` | Plans: file store, geometry (`planMatrix`), reading PDF pages, whole-page and sharp pictures with the memory budget, export of plans, cutting pieces out, reading imported files. |
| `js/picedit.js` | The free crop tool (`fcrop`), the see-through colour picker (`keypick`) and Pick areas of Fill inside (`fillpick`); tools.js passes the mouse here while one of them is active. |
| `js/trimgeom.js` | `DT.geom`, the exact geometry of Cut, Extend and Offset: every object as its pieces (lines, arcs, elliptic arcs, cubic curves), crossings, the pieces between crossings and what stays of a cut shape, the growth of an end, parallel copies (with Clipper for combined shapes), pipes and conveyors. |
| `js/trim.js` | `DT.trim`, the tools `cut`, `extend` and `offset` (tools.js passes the mouse, ui-keys.js the keys, render.js calls its drawing): hover, click, stroke, Shift swap, the Offset distance box `#offsetIn`, the pointers. |
| `js/pdfvector.js` | `DT.pdfCanvas(doc)`: a stand-in for a canvas 2D context that writes PDF vector operators into a jsPDF page, so `DT.drawShape` draws the PDF export; the embedded Arimo and the kerned text. |
| `js/colorpick.js` | `DT.colorPicker`, the app's own colour picker (saturation / brightness field, hue bar, the OKLCH bars, eyedropper, Hex / RGB / OKLCH fields, before / now, recent colours; the colour maths). |
| `js/ui.js` | The core of the interface (round 70 split the old ui.js by topic into the ui files below, in load order, the code moved unchanged): `DT.uiShared` (the names they share), `$`, `apply(patch)` (all styling), `addBtn`, `rowOff`, `mark`. |
| `js/ui-motion.js` | The shared motion system (round 87, `DT.motion`): the sliding pill of every switch track (a `MutationObserver` on the `active` class, a ghost pill moved under the words), `still(fn)` / `rect(el)` (measuring a rising menu at its place at rest), `pause(fn)` (a change without transitions: light / dark), `ms(name)`. The timings are the CSS tokens. |
| `js/ui-tips.js` | Tooltips in the app's own design (round 83, `DT.tips`): every `title` kept in `data-title` (`HTMLElement.title` reads and writes that; later ones are moved by a `MutationObserver`), the tip shown after a rest, its key caps from help.js `DT.help.keysFor`, placed below or above the control. |
| `js/ui-icons.js` | `svg()`, the 16 px icons `ICON`, the toolbar's 20 px icons `TOOL_ICON`, `cloudIcon`. |
| `js/ui-colours.js` | The colour rows: the drawing's palettes (`PALETTES`, `P.cur`, `P.own`, `PAL_OF`), `paintPalette`, Edit colour… / Reset, the own colour (`ownPicker`), `buildSwatches`. |
| `js/ui-popups.js` | Click menus (`popup`, `closePops`), hover panels one at a time (`hoverPanel`), the right-click menu (`contextMenu`, `menu`). |
| `js/ui-bars.js` | Builds the toolbar (`TOOLS`, the hints `HINTS`), the style bar and its menus (widths, ends, Text with `textOwner`, Arrange, Modify, Resize, Snap / Grid, Shadow, Hatch, text heights, Copy style) and the top bar (light / dark, unit). |
| `js/ui-fields.js` | The number fields of the bars: typing (`typed`), W / H / R / X / Y / angle, the click-selects-all list, Up / Down and the wheel (`nextValue`, `stepper`, the steps of every bar field), `setVal`. |
| `js/ui-panels.js` | The hover panels of the left toolbar (freehand, dimension, cloud, arrowheads, circle / oval, the box forms, pipes with the pipe table, conveyors, callouts, construction lines), `panelTool`, `DT.noteShapeChoice`. |
| `js/ui-pictures.js` | The Image / PDF menus: Crop (its hover panel), Background, Lines, Fill inside, opacity, the thinnest line of PDF plans. |
| `js/ui-dialogs.js` | `openDialog`, Cancel and Enter in dialogs, `dressSelect`, the scale, calibration, Resize and snap point name dialogs, `DT.toast`. |
| `js/ui-refresh.js` | `refresh()` (`DT.ui.refresh()`): every control follows the selection and the tool; the bottom bar; at its end `DT.ui`. |
| `js/ui-pixels.js` | Sharp at every scaling: `snapIcons`, `placeOnPixels`, `pixelIcon`, `fitToolbar`, `evenPills`. |
| `js/ui-keys.js` | The keyboard shortcuts (`TOOL_KEYS`, keydown / keyup), Space = repeat (`REPEAT_TOOLS`, the `DT.setTool` wrapper), the leave question, ⌀ / ∅ become Ø. |
| `js/help.js` | The Keyboard shortcuts window (`#dlgHelp`, the `?` button): the list of every shortcut in six categories (`CATS`), the category switch (remembered in `dt.helpCat`), the search, the two balanced columns, key caps. A new shortcut gets a row here. |
| `js/tabs.js` | Tabs: one drawing per tab, swapping the global state, the tab row, closing with the save question, joining a newer window (BroadcastChannel). |
| `js/io.js` | New / open / save, importing plans and the scale question, the export dialog and rendering, app start. |
| `js/backup.js` | Crash backup in IndexedDB and the restore question on start. |
| `lib/` | Third-party libraries, unchanged: pdf.js, jsPDF, Clipper, `InterVariable.woff2`, `ArimoVariable.woff2`, `ArimoVariable-Italic.woff2`, `arimo-pdf.js` (the four static Arimo TTFs as base64 in `window.DT_ARIMO_PDF`, made from the official files unchanged with `fs.readFileSync(ttf).toString('base64')`; loaded only by the first PDF export), the licence files. |
| `tests/pixels/` | The pixel test (not part of the app): `node tests/pixels/audit.js` opens every screen in a headless Edge at 100 / 125 / 150 %, light and dark, and measures soft edges, centring, icon sharpness, the gaps around pills and colour squares and every number field on screen images (README there; `cdp.js` starts and stops the headless Edge, used by all three tests). |
| `tests/text-menu/` | The Text menu test (not part of the app): `node tests/text-menu/run.js` ([testing.md](testing.md)). |
| `tests/render/` | The render test (not part of the app): `node tests/render/run.js` builds a drawing with one object of every kind by code (`drawing.js`), renders, saves and reopens it and compares every pixel with `reference.json`, the PDF against the PNG (README there; [testing.md](testing.md)). |
| `Setup.cmd`, `Uninstall.cmd` | One-time Windows setup and its undo, double-clicked by the user (CRLF line endings, see `.gitattributes`). |
| `SetupSave.cmd`, `windows/DraftingToolSave.cs` | Optional second setup: builds `windows/DraftingToolSave.exe` (not in Git), which opens double-clicked drawings like the first helper and also hands over their path, for the first Save. |
| `windows/DraftingTool.cs` | Source of the Windows helper (C# 5). Built by `Setup.cmd` into `windows/DraftingTool.exe`, which is not in Git. |
| `windows/open-file.ps1` | The same helper as a PowerShell script, used where the built program may not run. Plain ASCII. |
| `windows/make-icon.py` | Draws `drafting-tool.ico` (every size on whole pixels). Only needed to change the icon; needs Python with Pillow. |
| `windows/drafting-tool.ico` | Icon of `.dtool` files and of the helper (shown in Greenshot's menu). |
| `inbox/` | Hand-over files written by the helper, deleted after 3 minutes. Not in Git (customer plans). |
| `.gitattributes` | Keeps CRLF in `.cmd` files, also in the GitHub ZIP download. |
| `README.md` | User manual. |
| `PROJECT.md` | Only a pointer to `docs/START.md` (it held all notes until round 40). |
| `docs/` | The handover notes: start at `docs/START.md` (its map names the other files). |
| `AGENTS.md`, `CLAUDE.md` | Short instructions that AI tools load automatically; they point to `docs/START.md`. |
| `.claude/launch.json` | Only for testing with Claude Code: starts `python -m http.server 8765`. |
| `.gitignore` | Keeps `.dtool` drawings and PDFs / PNGs in the project root, the built helper and `inbox/` out of Git. |

## Data model

A project file (`.dtool`) is `JSON.stringify(DT.doc)` (through `DT.docForSave`, which writes only the images and plan files a
shape uses):

```
{
  app: "drafting-tool", version: 6,   // DT.migrate sets it; 2 textH, 3 plans, 3-4 older hatch scales, 5 hatches sized in reality,
                                      // 6 hatches twice as large and Auto 0.1 mm at 1:100 (round 76)
  mmPerUnit: 100,          // real mm per paper mm; 100 means scale 1:100
  autoText: 1400,          // round 89: the Auto text height IN THE PLANT (real mm; missing = 1400), set in the scale dialog;
  autoLine: 200,           // the Auto line width in the plant (missing = 200); a new drawing takes the PC standard
                           // (localStorage dt.autoSizes); both part of undo. (annoScale of rounds 75 to 88: dropped on opening)
  unit: "m",               // display unit: "mm" | "cm" | "m"
  shapes: [ ... ],         // drawing order, last is on top
  grid: { show, size },    // grid on/off and spacing in REAL mm (1000 = 1 m); not part of undo
  images: {                // data of the pictures, each stored once; not part of undo
    "<image id>": { data,  // data URL (PNG from screenshots and cut-outs)
                    w, h } // size in pixels
  },
  origin: { x, y },        // zero point of X and Y in world units (missing = 0,0); part of undo
  exportWin: { x, y, w, h }, // the export window in world units (missing = none); not part of undo
  exportDims: false,       // export without dimensions (missing = with them); not part of undo
  toolStyles: {            // the tool memories of this drawing (missing = the defaults); not part of undo
    version: 3, shared: {}, tools: { <tool>: { stroke, strokeWidth, autoW, textH, textAuto, fill, ... } }, last: <tool> }  // core.js DT.cleanToolStyles;
                           // version 2 (round 75): autoW / textAuto per tool, on in a new drawing; below 2 they open as off;
                           // version 3 (round 89): textH per tool; below 3 the old shared.textH becomes every tool's textH
  palettes: {              // the colour palettes of this drawing (missing = the standard); not part of undo
    version: 1, shape: { places: [12 × "#rrggbb"], own: "#rrggbb" }, text: { places, own } }  // core.js DT.cleanPalettes, DT.PALETTE_STD
  toolChoices: {           // round 77: what each tool offers next in this drawing (missing = the standard); not part of undo
    version: 1, pipe: { dn, bend, label }, conv: { kind, view, belt, screw, arrows, motor, label, h: { belt?, screw? } },
    call: { kind }, ellipse: 'circle' | 'oval', xline: 'line' | 'cross', helper: 'xline' | 'snappt' (round 84),
    crop: 'rect' | 'free', shapes: { rect, poly },
    offset,                // Offset's last distance in real mm (0 = none)
    hatchColor, tint }     // the hatch's last own colour, a picture's last line colour ('' = none); core.js DT.cleanToolChoices
  xlines: [                // construction lines (missing = none); part of undo, never exported
    { id, x, y,            // the clicked point (snap point)
      dx, dy }             // direction, length 1 (very old lines may also hold x2, y2, unused)
  ],
  plans: {                 // files of the plans, each stored once; not part of undo
    "<plan file id>": { kind: "pdf" | "image", name, page,  // page only for pdf
                        data,   // pdf: base64 of the whole file; image: data URL
                        w, h }  // size in source units: paper mm of the PDF page, a picture at 96 DPI
  }
}
```
In memory, images are never removed while editing, because undo can bring a deleted picture back. Image ids are random
(`i` + time + random) so they never clash when pasting between drawings.

**Coordinates.** One world unit is one millimetre on paper. A PDF page keeps its paper size, so an A3 plan is 420 x 297
units. Real size = world size x `mmPerUnit`. Line widths are in paper mm, text height (`textH`, the height of a capital
letter) in paper mm, so the export looks like the screen. Screen pixels = world x `DT.view.zoom` + offset (`DT.view.ox`,
`DT.view.oy`).

**Shapes.** Colours are `"#rrggbb"` or `"none"`. Ids are `"s1"`, `"s2"`, ... Every shape can have `group: "g<id>"`; shapes
with the same value form a group (one level, no nesting; a Plan is in none). Every shape may have `locked: true` (copies drop it),
`shadow: ''|'soft'|'hard'|'glow'`, `shadowColor`, `shadowDist` (mm on paper), and, when it was drawn from round 58 on,
`sizeRules: 2` (its arrowheads and dimension parts follow the current size rules; missing = the rules before, so older
drawings render pixel-identical; conversions keep it, Copy style does not carry it). Every member of an array has `arr` (its
item number, 0 = an original; −1 = the centre snap point of a polar array) and the originals `array: { kind:
'rect'|'polar', cols, rows, dx, dy, gap, count, fill, cx, cy, turn }`. Boxes, closed free / poly, path, pipes and conveyors
may have a hatch: `hatch: '' | 'ansi31' | 'ansi33' | 'ansi37' | 'earth' | 'organic'`, `hatchAngle` (degrees, anti-clockwise,
added to the pattern's own), `hatchScale` (1 = the standard size in reality), `hatchColor` ('' = like the line), `hatchOpacity`,
`hatchWidth` (mm on paper), `hatchAuto` (true = the width follows the drawing scale, 0.1 mm at 1:100, round 76). **Auto sizes (round 75):** every shape with a
`strokeWidth` may have `autoW: true` (box, text, line, dim, free, path, poly, call: 0.2 m in the plant, `DT.autoLineW`; pipes
and conveyors their own real-size rule) and every shape with a `textH` `textAuto: true` (box, text, dim, poly, pipe and conveyor
labels, call: 1.4 m or the drawing's `autoText`, `DT.autoTextH`); the flag is stored together with the size it gives now (`strokeWidth`, `textH`), which
`DT.syncAuto` keeps right (`DT.commit`, `DT.migrate`); missing = off, the stored mm counts. `strokeOpacity` (0.1..1, missing = 1) on
box, text, line, dim, free, path, poly, conv, call.

```
box:  { id, type:"box", kind:"rect"|"round"|"ellipse"|"triangle"|"rtriangle"|"diamond"|"pentagon"|"hexagon"|"octagon"|"cloud",
        radius,          // optional, kind "round" and the polygon kinds (DT.POLY_KINDS): corner radius in world units (DT.cornerR;
                         // missing = sharp for polygons, 0.2 × the shorter side for "round"; drawn at most DT.maxCornerR)
        bump,            // optional, kind "cloud": bump size in mm on paper (missing = DT.BUMP 6)
        x, y,            // centre
        w, h, rot,       // rot in degrees, clockwise
        stroke, strokeWidth, dash:"solid"|"dash"|"dot", strokeOpacity,
        fill, fillOpacity, textH, textColor, text,   // textH: capital letter height in paper mm
        bold, italic, underline, align,  // optional: true; "left"|"center"|"right" (missing = centre, DT.alignOf)
        valign,          // optional: "top"|"middle"|"bottom" (missing = middle, DT.valignOf)
        flipY,           // optional, triangle, rtriangle, pentagon: true = mirrored top-bottom (points down)
        flipX,           // optional, rtriangle only: true = mirrored left-right (the right angle at the bottom right)
        lockAspect }     // optional, true keeps w:h fixed
line: { id, type:"line", x1, y1, x2, y2, stroke, strokeWidth, dash, arrowStart, arrowEnd,
        arrowType,       // optional: 'filled' | 'open' | 'dot' (missing = filled), both ends
        bend }           // optional: circular arc; distance of its middle from the middle of
                         // p1-p2 along the left normal (as dim offset); missing/0 = straight (DT.arcOf)
text: { id, type:"text", x, y, rot, text, textColor, textH,   // x,y = centre; size is measured
        stroke, strokeWidth, dash, fill, fillOpacity,         // border and background
        bold, italic, underline, align }                      // optional; missing align = left
dim:  { id, type:"dim", x1, y1, x2, y2,   // the two measured points
        offset,          // sideways distance of the dimension line, signed, along the left normal
        text,            // "" = length only; otherwise "<>" is replaced by the length; lines after
                         // the line with "<>" go below the dimension line (DT.dimLayout)
        stroke, strokeWidth, fill, fillOpacity,   // fill = background behind the text
        textH, textColor, bold, italic, underline,
        arrowType,       // optional: 'filled' | 'open' | 'dot' (missing = filled), both heads
        decimals }       // optional: 0..3 fixed decimal places; missing/null = auto (DT.fmt)
free: { id, type:"free",
        raw:[[x,y], ...],   // points as drawn (lightly thinned)
        pts:[[x,y], ...],   // smoothed copy that is drawn, clicked and exported
        smooth,             // 0..10
        sample,             // point spacing in world units used for smoothing (1.5 px at drawing zoom)
        closed, stroke, strokeWidth, dash,
        fill, fillOpacity, lockAspect }  // fill only shows when closed; no rot (baked into the points)
path: { id, type:"path",            // result of Combine
        rings:[[[x,y], ...], ...],  // outer outlines and holes, filled even-odd; no rot
        stroke, strokeWidth, dash, fill, fillOpacity, lockAspect }
poly: { id, type:"poly",           // free shape (Edit points); open with one contour = a polyline
        contours:[[node, ...], ...], // node: { x, y, i:[x,y], o:[x,y], smooth } in world units; i = handle towards the
                                    // previous point, o = towards the next (missing = none); a piece is a cubic curve
                                    // when one of its ends has a handle towards it, else straight; smooth: handles in line
        closed,                     // true: closed contours (fill even-odd, label); false: one open line (arrowheads)
        rot,                        // optional: angle of its label only (the points hold the shape)
        stroke, strokeWidth, dash, fill, fillOpacity, arrowStart, arrowEnd, arrowType, text, textH, textColor, bold, italic,
        underline, align, valign, lockAspect }   // as box / line; whatever the shape had before is kept
                                    // a pipe: pipe: { dn: 'DN250', od: 273, bend: '3D', r: 381, label: false } (od, r in REAL mm),
                                    // closed false, one contour of corners (handles ignored); a node may hold pb: { bend, r } (that corner's
                                    // own bend, real mm); textH, textColor, bold, italic, underline style its label; fill, fillOpacity fill it;
                                    // autoW: true = the line width follows the diameter (DT.pipeAutoWidth)
image: { id, type:"image", img,     // img = key in doc.images
        x, y, w, h, rot,            // centre and size of the VISIBLE (cropped) part, like a box
        crop:[l, t, r, b],          // visible part as fractions of the whole image (0..1)
        opacity,                    // 0.1..1
        whiteKey,                   // true = near-white is see-through
        colors, bwLevel,            // optional: '' | 'grey' | 'bw' | 'invert'; bwLevel 0..1 (default 0.5)
        tint,                       // optional: '#rrggbb' line colour after colors; '' / 'none' = own colours
        flip,                       // optional: true = mirrored left-right in its own x
        clip,                       // optional: free crop outline [[u, v], ...] as fractions of the whole image (its own x,
                                    // before mirroring); only inside it (and inside crop) shows; plans too
        keyColor, keyTol,           // optional: '#rrggbb' see-through colour (as in the picture itself); tolerance 0..0.6 (default 0.1)
        keyAuto,                    // optional: true = keyColor was found by Background > Auto (only for the menu's mark)
        inFill, inFillOpacity,      // optional: Fill inside colour ('' / missing = none), 0.1..1 (default 1)
        inFillMode, inSeeds, inGap, // 'all' (default) | 'pick'; picked areas [[u, v], ...] (each area's deepest point); gap in pixels (default 2)
        lockAspect }                // true by default
conv:  { id, type:"conv", x1, y1, x2, y2,   // a conveyor: start and end of its centre line (always straight)
        conv: { kind: 'belt'|'screw', view: 'plan'|'side', w,   // w: width in REAL mm (screw: diameter)
                h,                 // optional: side view height in real mm (missing = DT.convStdHeight)
                arrows: 'off'|'one'|'rev'|'both', motor: 'end'|'start', label: true|false },
        text,                      // the label ("Conveyor 1", "Screw 1"; kept when the label is off)
        stroke, strokeWidth, autoW, dash, fill, fillOpacity, textH, textColor, bold, italic, underline }  // + shadow, hatch
call:  { id, type:"call", kind: 'circle'|'line'|'note',   // a callout
        x1, y1,                    // the tip on the object (a dot; a note: the arrowhead's tip)
        x2, y2,                    // circle: its centre; line, note: the landing (the end of the line under the text nearest the tip)
        w,                         // note: the wrap width in mm on paper (missing = DT.CALL_W 40)
        text, textH, textColor, bold, italic, underline, stroke, strokeOpacity, strokeWidth,
        arrowType,                 // note: 'filled' | 'open' | 'dot' (a number always has a dot)
        fill, fillOpacity }        // + shadow, sizeRules; fill = the circle's inside or the text's background
snap:  { id, type:"snap", x, y,     // a snap point: screen only, never exported; no style, size or angle
        name }                      // optional short name (missing = none)
plan:  { id, type:"plan", src,      // src = key in doc.plans: a PDF page or a picture file drawn through plan.js
        role,                       // round 81: 'object' = a PDF page as an Object, at its place in the order (only PDF pages; a
                                    // picture as an Object is an image shape); missing = a Plan, always before all other shapes
        x, y, w, h, rot, crop, flip, opacity, colors, bwLevel, tint, lockAspect,   // like a picture (also clip; no see-through or fill;
                                    // a picture plan made with Use as plan keeps its image keys, unused, and src = its image id)
        locked,                     // true when it became a Plan (import, Use as plan, an old background)
        lineW }                     // optional, PDF plans: thinnest line in mm on the drawing's paper (missing = DT.PLAN_LINE, 0.10)
```
The plan's own "source units" (paper mm of the PDF page, 0,0 at its top left) map to world units by `DT.planMatrix(s)` (a
`DOMMatrix`: centre, turn, mirror, then the whole page as `DT.fullFrame`); `DT.planClip(s)` is the shown (cropped) part in
source units. The whole image of a cropped picture is `DT.fullFrame(s)` (in the shape's own coordinates, as shown;
`DT.fullFrame(s, true)` before the mirroring of a flipped picture, which the crop code uses); `DT.setCrop(t, o, crop)`
changes the crop without moving the image. Width and height may be stretched differently (lock off), so the pixel scale can
differ in x and y.

**Compatibility.** `DT.migrate` (core.js) converts old files when a file is opened or a backup restored; `DT.migrateShape`
also runs on pasted shapes (they may come from a tab with an older version). It handles: text colour of text blocks stored
in `stroke`; freehand lines without `raw` (get `raw = pts`, `smooth = 0`); text with `fontSize` in points (becomes `textH =
fontSize x PT_MM x CAP`, the same look); an old `background` (becomes a locked plan shape at the start of `shapes`); a `role` other than a PDF page's `'object'` is dropped (round 81: no new file version, a plan shape without it is a Plan as before); hatch
scales of versions 3 to 5 and the Auto hatch widths of version 5 (`DT.hatchUpgrade`, the same look); ⌀ and ∅ in texts, snap point names and pipe sizes (become
Ø); Auto sizes put right for the drawing's scale and Auto sizes (`DT.syncAutoAll`, round 75; round 89: missing `autoText` / `autoLine` = 1400 / 200, an old `annoScale` deleted);
missing `grid`, `images`, `toolStyles`, `palettes`, `toolChoices` (`Object.assign(DT.newDoc(), file)` in io.js and the clean
functions fill in the defaults). **Any future change to the format must keep old files opening: add the conversion to
`DT.migrate`.** An older copy of the tool ignores keys it does not know and keeps them when it saves; it cannot show shape
types it does not know (free shapes, snap points, conveyors, callouts).

**Not saved** (PC preferences in `localStorage`): the theme (`dt.theme`), Snap (`dt.snap`), Axes (`dt.axes`), the colour
picker's format and recent colours (`dt.colourFormat`, `dt.recentColours`), his pipe table (`dt.pipeTable`, a library for
every drawing), the help window's category (`dt.helpCat`), the Auto sizes standard for new drawings (`dt.autoSizes`, round 89: `{ text, line }` in real mm). Also not saved: selection, tool, view, the
rendered plan pictures, the measurement. The window id is in `sessionStorage` (`dt.win`). The old keys `dt.styles`,
`dt.palette`, `dt.paletteText`, `dt.custom`, `dt.customText` and (round 77) `dt.pipe`, `dt.conv`, `dt.callout`, `dt.ellipse`,
`dt.xkind`, `dt.offset`, `dt.shapeGroups`, `dt.cropMode`, `dt.lastHatchColor`, `dt.lastTint` are removed at every start (tool
styles, palettes and tool choices are in the drawing now).

## How the code works

### Loading and global state
Scripts load in this order: pdf.js, pdf.js worker, jsPDF, Clipper, then `core.js`, `pipe.js`, `conveyor.js`, `callout.js`,
`hatch.js`, `render.js`, `snap.js`, `tools-pointers.js`, `tools-style-keys.js`, `tools-guides.js`, `tools.js`,
`tools-edit-commands.js`, `points.js`, `arrange.js`, `preview.js`, `picture.js`, `plan.js`,
`picedit.js`, `trimgeom.js`, `trim.js`, `pdfvector.js`, `colorpick.js`, the ui files (`ui.js`, `ui-motion.js`, `ui-tips.js`, `ui-icons.js`, `ui-colours.js`,
`ui-popups.js`, `ui-bars.js`, `ui-fields.js`, `ui-panels.js`, `ui-pictures.js`, `ui-dialogs.js`, `ui-refresh.js`, `ui-pixels.js`,
`ui-keys.js`), `help.js`, `array.js`, `tabs.js`, `io.js`, `backup.js`. `io.js` starts the app at its end (select tool, first
fit); `backup.js` then starts the backup timer and checks for a backup to offer. The drawing's font is loaded first
(`DT.fontsLoaded`); render.js draws nothing before it.

**The ui files share their names** through `DT.uiShared` (`U`, made by ui.js): each file takes the names of earlier ui files
at its top (`const apply = U.apply`), looks up later ones when called (`function setVal() { return U.setVal.apply(this,
arguments); }`) and adds what the others use at its end (`Object.assign(U, { … })`); so a name used while the page loads
must come from an earlier file. Two variables are read through getters (`U.cropHover`, `U.repeatNote`). `DT.ui` is made
at the end of ui-refresh.js. **tools.js and the tools-*.js files** share theirs the same way through `DT.toolsShared` (`T`):
the three files before tools.js add what it uses (`Object.assign(T, { … })`), tools.js takes them at its top (`const
guideSet = T.guideSet`); tools-edit-commands.js needs nothing of tools.js.

State on `DT`: `doc` (the drawing), `sel` (Set of selected ids), `tool`, `view` {zoom, ox, oy}, `style` (the style memory
of the tool in use, a getter), `draft` (shape being drawn, not yet in `doc`), `overlay` (temporary screen marks: marquee,
calib, real, cut, measure, label, snap, …), `editingId` (shape whose text is being edited), `cropId` (picture or plan in crop
mode), `planDetails` (sharp plan pictures), `fileName`, `fileHandle`, `dirty`, `spaceDown`.

### Rules every change must follow
- **No ES modules, no `fetch` of local files, no Web Workers:** all three fail under `file://`. New files are classic
  scripts added to `index.html` in load order; a new place that draws drawing text outside `render()` or the exports awaits
  `DT.fontsLoaded`.
- **After every finished change call `DT.commit()`.** It stores an undo snapshot (shapes, scale, Auto sizes in the plant, unit, zero
  point, construction lines; not the files of plans and pictures, not the tool memories, palettes or tool choices), first moves Plans (the role, round 81) below
  everything (`DT.plansFirst`) and puts every Auto size right (`DT.syncAutoAll`, round 75), marks the file as changed and redraws. While dragging, call `DT.refresh()` instead (redraw
  and update the bars, no undo step). A tool with a live preview that is not yet applied (Rotate by reference, Resize by a
  factor) works on copies and puts everything back on Esc.
- **Styling goes through `apply(patch)`** in `ui.js`: with a selection it calls `DT.applyTo(shape, patch)` for each selected
  shape and `DT.rememberStyle` (the memory of each one's tool); with nothing selected it updates `DT.style` (a getter, never
  assign to `DT.style` itself). `ACCEPTS` in tools-style-keys.js lists which style keys each shape type takes; others are skipped. A
  shape may lack a style key (older drawings, shapes made by Join or Edit points): the bars and Copy style read values
  through `DT.drawnStyle(s, k)`, which gives the value it is drawn with, so never compare `s[k]` with `DT.style[k]` for
  display. A new default for a missing key belongs in `DRAWN` there and in the renderer together.
- `DT.setTool(t)` clears the selection for drawing tools, so that style clicks set the style of the next shape instead of
  changing an existing one (it keeps it for `realsize`, `rotref`, `scalef`, `crop`, `origin`, `node`, `array`, `exwin` and
  the picture tools).
- **`DT.drawShape` is used for the screen and for the export.** Never draw shapes another way. A new canvas feature used in
  `drawShape` must be added to `pdfvector.js` too, or it will be missing in PDFs.
- **Interface colours and icons:** tokens and `currentColor`, icons on the grid they are shown at ([design/guidelines.md](design/guidelines.md),
  [design/icons.md](design/icons.md)); every new control sharp at 100 / 125 / 150 % (the existing classes, so `snapIcons`,
  `pixelIcon` and `evenPills` handle it).
- **Hover panels** are registered with ui-popups.js `hoverPanel(btn, pop, set, can)`, never with their own mouse handlers; a menu
  entry that changes the drawing in one step gets a live preview with `DT.preview.attach(btn, fn, arg)`.

### Important functions
- **core.js:** `newDoc`, `commit`, `undo`, `redo`, `resetHistory`, `rot`, `toLocal`, `toWorld`, `size`, `frame`, `aabb`,
  `localPoly`, `hit`, `distSeg`, `measureText`, `textExtent`, `textColorOf`, `fontCss` (canvas font with bold and italic),
  `fontMm` (font size from `textH`), `CAP` (0.716: the height of a capital as a share of the font size), `TEXT_MID` (the
  baseline below the middle of a line, fixed at Arial's 0.27578125), `FONT` (Arimo), `fontsLoaded` / `fontsReady`,
  `fixDia` / `DIA_RE` (⌀ ∅ → Ø), `alignOf`, `valignOf`, `bgOpacity`, `dimGeom`, `dimLayout` (dimension text lines and their
  places), `dimLineW`, `dimLabel` (frame around all of it), `dimText`, `dimOver` (the extension lines' overshoot), `headLen`
  (an arrowhead's length from the line width), `newRules`, `moveFrom`, `scalePts`, `mapPts`, `scaleShape`, `rotateShape`
  (several shapes at once), `isPointShape` (free and path), `isClosed`, `smoothPts`, `simplify`, `resmooth`, `fmt` (world
  length to text), `fmtArea`, `parseLen` (typed text to world length, accepts `12,5` and units), `calc` (typed calculations),
  `parseAngle`, `parseEntry` (`+` / `-` / `=` typing), `originOf`, `coordOf(p)` (world point → X, Y from the zero point, Y up),
  `refPoint(shapes)` (what X / Y show), `firstOrigin(s)`, `boundsOf`, `contentBounds`, `migrate`, `migrateShape`; bent lines
  `arcOf` (centre, radius, angles, `ccw` / `dir`, `sweep`, `top`, `len`; null when straight), `linePts`, `lineLen`, `lineMid`,
  `bendTo(s, p)`; construction lines `xlineById`, `makeXline(a, b)`, `xlineHandles(x)`, `xlineDist`, `xlineSeg(x, rect)`,
  `xlineCross(x, a, b)`; clouds `BUMPS`, `BUMP`, `cloudArcs(s)`, `cloudPoly`, `cloudDepth`, `labelPad`; shadows
  `SHADOW_DISTS`, `shadowOf`, `shadowGeom`, `shadowPad`, `shadowArea(s)`, `shadowLineW(s)`; corners `cornerR(s)`,
  `maxCornerR`, `polyCorners`, `polyArcs`, `roundedPoly`; free shapes `toPoly`, `polyTidy`, `polySegs`, `polyFlat`,
  `polyBox`, `polyFrame`, `labelBox`; the tool memories `STYLE_TOOLS`, `toolStyle(t)`, `styleTool()`, `lastStyleTool`,
  `defaultStyle`, `cleanToolStyles`, `resetToolStyles`, `stylesAreDefault`; the palettes `PALETTE_STD`, `OWN_STD`,
  `palettes()`, `cleanPalettes`; the tool choices (round 77) `newToolChoices`, `cleanToolChoices`, `toolChoices()`, `choice(k)`,
  `setChoice(k, v, quiet)`, the accessor objects `pipeStyle`, `convStyle`, `callStyle`.
- **render.js:** `drawShape`, `handles` (handle positions in screen pixels, also used for clicking), `multiHandles` (around
  several shapes), `requestRender`, `zoomAt`, `fit`, `toScreen`, `fromScreen`, `moving`, `lastMove`, `STILL_MS`, `axesOn`,
  `setAxes(on)`, `drawShadow(c, s, minW, ppu, clip)` (exports), `drawXlines`, `drawSnapPts`, `radiusHandles`,
  `shadowCacheInfo()` (tests). Private: `setStroke`, `boxPath`, `drawTextBlock`, `drawLine`, `drawArc`, `arrowHead`,
  `lineHead` and `headCut` / `headMask` (the three looks of line heads, how far the line stops short, no darker overlaps),
  `drawDim`, `drawFree`, `drawPath`, `drawPoly`, `drawPipe`, `drawConv`, `drawCall`, `hatchIn`, `drawSelection`, `drawGrid`
  (through the zero point), `drawAxes`, `drawSnap`, `drawOverlay`, `drawPlan`, `drawPicture`, `drawGhosts` (the live
  preview), `render()` (draws the shapes in runs, shadows first).
- **tools.js:** `setTool`, `startTextEdit`, `startBrush` (Copy style; `brushPicking()`), `startRealSize`,
  `startRotRef`, `rotStep`, `startScaleFactor`, `facStep`, `facMiddle`, `startOrigin`, `drawExportWin`, `typeIn` (typed
  sizes), `placeTypeIn`, `xlineKind`, `setXlineKind(k)`, `clearXlines()`, `ellipseMode`, `setEllipseMode`, `continueLine`,
  `midAction()`; the canvas `contextmenu` handler (`MENU_TOOLS`). Private: `makeShape`, `makeDim`, `makeFree`,
  `makePline`, `pick`, `snapAngle`, `snapPt` (snaps unless Snap is off or Alt is held), `snapDraw`, `drawGuides`,
  `SNAP_TOOLS`, `finishReal`, `brushHoverAt`, `handleCursor`.
- **tools-style-keys.js:** `accepts(s, key)`, `drawnStyle(s, key)`, `applyTo`, `rememberStyle`, `styleToolOf`, `kindOf`,
  `countKind`, `selectKind`, `styleToKind`. Private, shared with tools.js: `withShadow` (the style of every new object, sets
  `sizeRules`), `styleOf` (Copy style).
- **tools-pointers.js:** `cursorSvg`, `rotateCursor`, `resizeCursor`, `PAN_CURSOR`, `PAN_DRAG_CURSOR`, `BRUSH_CURSOR`,
  `PICK_CURSOR`; private `cursorCss(parts, fallback, turn, hot)`.
- **tools-guides.js** (private, shared with tools.js): `guideSet(p, dirs, label)`, `piecesAt(p)`.
- **tools-edit-commands.js:** `copy` (returns the clip object), `paste(clip, at)`, `canPaste()`, `duplicate`, `deleteSel`,
  `selectAll`, `nudge`, `order` (all the way), `orderStep` (one step, over runs of the same group), `toggleLock`. Private:
  `addCopies` (paste: adds missing images, rescales by the clip's `mmPerUnit`, moves into view).
- The function lists of single features are in the matching files under [features/](features/), "Functions of these
  features".

### Mouse handling (tools.js)
`pointerdown` decides what a drag does and stores it in `drag.mode`; `pointermove` and `pointerup` act on it. Modes: `pan`,
`draw`, `move`, `resize`, `rotate`, `endpoint`, `marquee`, `text`, `calib`, `measure`, `dimpt`, `plpt` (a polyline point, a
drag adds the next one), `free`, `fresize`, `frot`, `offset`, `bend` (middle of a bent line), `mresize`, `mrot` (several
shapes), `real`, `crop`, `cropmove`, `bgcut`, `rotpt` (from the turning point to the reference point of Rotate by reference),
`radius` (a corner dot), `seg` (a middle grip), `xpt`, `xmove`, `xturn` (construction lines), `exwin` (the export window),
`crot` (a conveyor's turning handle), `callpt`, `callpt2`, `callend`, `callw` (callouts). Multi-click tools keep their own
state: `calibA`, `realA` (Resize), `rotJob` (Rotate by reference), `facJob` (Resize by a factor), `xA` (construction line),
`drawA` (the first corner of a shape drawn with two clicks), `callA`, `measA`, `dimJob` (dimension: stage 1 second point,
stage 2 offset), `pl` (polyline / pipe), `brushStyle` (Copy style). Panning is handled first in `pointermove`, so it works in
every tool; a `pan` drag of the middle button also counts wheel clicks (`midClick`): two short ones = Fit.

Handle ids from `DT.handles`: `size` and `rot` (boxes, text), `p1` and `p2` (lines, dimensions, conveyors, callouts), `off`
(middle of a dimension line), `fsize` and `frot` (freehand and combined shapes, on the straight bounding box), `crot`
(conveyor), `cw` (a note's width); from `DT.multiHandles`: `msize` and `mrot` (around several shapes).

Clicking: unfilled boxes without a label can only be clicked on their outline (so large outlines do not block what lies
inside). Click tolerance is 5 screen pixels, handles 8.

### Recipes
- **New shape type that can be point-edited:** a branch in `DT.toPoly` (core.js) and `DT.EDITABLE`.
- **New box form:** a polygon only needs its corners in `DT.localPoly` (convex, for the rounding) and its kind in
  `DT.POLY_KINDS` (drawing, snapping, area, Edit points follow), `KIND_RATIO` for Shift, `SNAP_TOOLS`, `MENU_TOOLS`,
  `TYPE_BOX` (tools.js), `KIND_NAMES` (tools-style-keys.js), `REPEAT_TOOLS` (ui-keys.js), a place in `DT.SHAPE_GROUPS` / `SHAPE_PANELS` (ui-panels.js), `STYLE_SHARE`,
  the `Shape ▸` list in `shapeSub` (ui-popups.js); a non-polygon form also `boxPath` (render.js), `outlineRings` and `shapeArea`
  (arrange.js).
- **New shape type** (conveyors and callouts are the latest examples): `DT.aabb`, `DT.hit`, `DT.size`, `DT.frame`,
  `DT.moveFrom`, `DT.scaleShape`, `DT.rotateShape`, `DT.refPoint`, `DT.shadowArea` (core.js); `DT.drawShape`, `DT.handles`,
  `drawSelection` (render.js); `DT.snapGeom` (snap.js); `DT.isClosed` and `DT.outlineRings` if it can be combined
  (arrange.js); mirror (arrange.js), the array anchor (array.js); `ACCEPTS`, `KIND_NAMES` (tools-style-keys.js); creation in
  `pointerdown` / `pointerup`, handle dragging (tools.js); size fields (ui-fields.js) and `refresh` (ui-refresh.js); the data model in this file; the Text menu test
  when it has text; `DT.migrate` if old files need a conversion.
- **New tool:** icon in `ICON` (16 px) or `TOOL_ICON` (20 px grid, both ui-icons.js), entry in `TOOLS`, hint in `HINTS` (ui-bars.js), key in `TOOL_KEYS`
  (ui-keys.js), a row in the Keyboard shortcuts window (`CATS` in `js/help.js`), `REPEAT_TOOLS` for Space, a style memory in
  `DT.STYLE_TOOLS` if it draws, behaviour in tools.js (direction guides: tools-guides.js `guideSet` / `piecesAt` from
  `drawGuides`), manual in `README.md`.
- **New style control:** HTML in the style bar (`index.html`), handler calling `apply()` (ui-bars.js) and display in `refresh()` (ui-refresh.js),
  key in `ACCEPTS` and `BRUSH_KEYS` (Copy style; both tools-style-keys.js), its default in `defaultStyle` (core.js), use it in
  `DT.drawShape` (and pdfvector.js if it needs a new canvas feature).
- **New number field:** [design/fields.md](design/fields.md) ("Adding a field"): a `label.fld`, its id in the
  click-selects-all list in ui-fields.js, an `onchange` handler that ends with `DT.commit()` (or `apply()`), and `stepper(el, {
  step, min, max … })` with the spec of its kind, so Up / Down and the wheel work like everywhere else.
- **New hover panel:** `hoverPanel(btn, pop, set, can)` (ui-popups.js) in ui-panels.js, the panel in `index.html`, a screen in the pixel test.

### Pitfalls
- **`title` is the tip text, but not an attribute any more** (round 83, ui-tips.js): `el.title = …` and `title="…"` work as always and `el.title` reads the text back, but the attribute is `data-title`, so `[title]` selectors and `getAttribute('title')` find nothing; never show a tip of your own.
- **A menu rises for 0.18 s when it opens** (round 87): `getBoundingClientRect` of anything inside an open `.pop` during that time includes the rise. Code that places something by it (a submenu, a picker, whole screen pixels) uses `DT.motion.rect(el)` or wraps its measuring in `DT.motion.still(fn)`; timings come from the CSS tokens (`DT.motion.ms('base')`), never a number of its own.
- Buttons are blurred after every click, otherwise Space and Enter would press them again.
- Dialog Cancel buttons are `type="button"`; Enter in a field of a dialog clicks its `button.primary` (ui-dialogs.js), whatever
  button comes first.
- `snap()` in core.js runs while core.js loads (`resetHistory`), before later helpers exist: use only what is defined above it.
- The keyboard handler ignores keys while a dialog is open or a text field has focus; the typed boxes (`DT.typeIn.key`),
  the Array panel, the middle grip's distance and `DT.trim.key` get the keys before the tool shortcuts.
- Lines on screen are drawn at least 1 pixel wide (`minW`); the export uses exact widths.
- Text is drawn at a 100 px font and scaled, which keeps very small text sizes exact. Canvas text in a font the page has not
  used yet is drawn in the fallback font once: await `DT.fontsLoaded`. Text blocks are drawn on their alphabetic baseline
  (`DT.TEXT_MID`), not with `textBaseline = 'middle'`, which lies elsewhere in Arimo.
- pdf.js runs on the main thread ("fake worker") because real workers cannot be started from `file://`.
- jsPDF skips a GState equal to the one it set last, which after `Q` is no longer true: `endClip` sets it again.
- Headless Edge sends `resize` events by itself now and then: never close a panel on resize.
