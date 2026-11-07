# How the code is built

Part of the handover notes: start at [START.md](START.md). This file holds the general decisions about the platform, the files, the data model, how
the scripts load, the rules every change must follow, the most important functions, mouse handling,
recipes and general pitfalls. The code of single features is described in their files under
[features/](features/) (see the map in START.md).
Text moved here verbatim from the old `PROJECT.md`. References in it such as "see Decisions", "section 5" or "this file" mean the old sections; the table "Where the old sections went" in [START.md](START.md) shows where each one is now.

## General decisions

| Topic | Decision |
|---|---|
| Platform | Browser app opened from `index.html` by double-click (`file://`). No server, no build step, no installation. |
| Browser | Edge or Chrome (the native Save/Open dialogs need them). Firefox falls back to downloads. |
| Language | English user interface. |
| Libraries | Stored in `lib/` so the tool works offline: Inter (round 27e, the interface font), Arimo (round 67, the drawing's font: the variable woff2 files for the screen, `arimo-pdf.js` with the static TTFs for the PDF), pdf.js 3.11.174 (reads PDFs), jsPDF 2.5.1 (writes PDFs), Clipper 6.4.2 (`clipper.js`, Boost licence; unite/minus/intersect/exclude/divide). No drawing library; the canvas code is our own. |
| Code style | Plain JavaScript in classic `<script>` files, no modules (modules do not load from `file://`). Everything hangs off one global object `DT`. |
| Units | One world unit = one millimetre on paper. The scale (`mmPerUnit`) converts to real size. Display unit mm, cm or m. Chosen in the top bar after `Scale` (round 29d, his report: the browser's own dropdown did not fit the design): `#btnUnit`, a `menuBtn` (the unit and the small triangle, 58 px wide like the `<select>` it replaced, so nothing moved) that opens `#unitPop`, a `.sizeList` like the text heights (unit, then its name in `--text-4`; the current one in `--sel-bg`; `popup()`, so a click elsewhere or Esc closes it); a pick sets `DT.doc.unit` and is one undo step (none when it is the same unit). **Dialog dropdowns (round 29e, his wish "match them"):** every `<select>` inside a `<dialog>` is dressed at start-up by ui.js `dressSelect`: the select stays (hidden, `select.dressed`) and holds the value, so dialogs and io.js read, set and listen to it unchanged; its own `value` / `selectedIndex` setters are wrapped so a programmatic change updates the button; a `button.menuBtn.selBtn` after it shows the chosen option (all options stacked in one grid cell, only the chosen one visible: as wide as the longest, never resizing); a click opens a `.pop.selPop` with a `.sizeList` of the options (disabled ones greyed, the chosen one `--sel-bg`), appended to the dialog itself because a modal dialog is in the top layer (a list in `<body>` would be hidden behind it); it opens above the button when there is no room below; a pick sets the value and sends `input` and `change`. Up / Down on the button step through the enabled options, Enter on it is OK (the dialogs' Enter rule now also takes `.selBtn`), Esc closes an open list before the dialog (`cancel` prevented once), a click elsewhere in the dialog or its closing closes the list. A new `<select>` in a dialog gets this look by itself. |

## 7. Files

| File | Content |
|---|---|
| `index.html` | Page layout: top bar (with Snap, Grid), style bar (with Arrange), toolbar, canvas, text editor, dialogs (scale, calibration, real size, restore backup, export, help), Picture group, pop-ups (text menu, plan fade, align, combine, freehand smoothing, cloud bumps, arrowheads (round 27), construction lines, shadow, right-click menu and its Shape submenu, the array panel, the pipe panel `#pipePop` and the pipe table window `#dlgPipes` (round 31)). Loads all scripts in order. |
| `css/style.css` | All styling. At the top the colour tokens of the interface: light on `:root`, dark on `:root[data-theme="dark"]` (round 26). Round 52: sizes in whole screen pixels (`--hair`, `--g2`, set by `index.html`), per-scaling text nudges at the end (`:root[data-px=…]`). |
| `js/pipe.js` | Round 31: pipes: the standard table and his own (`dt.pipeTable`), the next pipe (`dt.pipe`), the geometry of a pipe (bends, outlines, centre line, label, length, bounds, hit test), Make pipe, changing size / bend / one corner, the bottom bar text. |
| `js/callout.js` | Round 64: callouts (number in a circle, number on a line, note with an arrow): the layout and word wrap (`DT.callGeom`), bounds, hit test, snap points, the next free number, making them, changing their style, the bottom bar text, the style shown on the button (`DT.callStyle`, `dt.callout`). |
| `js/conveyor.js` | Round 50: conveyors (belt and screw, plan and side view): the sizes and standard heights, the choice for the next one (`DT.convStyle`), the geometry (`DT.convGeom`: outline, drums, the screw's helix and the chevrons (round 57; before: flights and filled arrowheads), motor, label), bounds, hit test, names, making and changing them, the bottom bar text. |
| `js/core.js` | Global `DT`, document model, undo history, geometry, hit testing, units, dimension geometry, migration of old files. |
| `js/hatch.js` | Round 53: hatches: the patterns (ANSI 31 / 33 / 37 by the CAD definitions, Earth, the Organic tile), which objects take one (`DT.canHatch`), drawing a hatch inside a clipped shape (`DT.drawHatch`, for the screen, PNG and PDF; on the screen a tint when too fine and repeating tiles at mid zoom), the small pictures of the Hatch menu. |
| `js/render.js` | Drawing of all shape types (`DT.drawShape`, shared by screen and export), selection handles (also around several shapes), grid, snap marks, overlays, zoom and fit. |
| `js/snap.js` | Snapping: snap points and outlines of each shape, targets in view, `snapPoint`, `snapMove`, grid spacing. |
| `js/tools.js` | Mouse handling on the canvas for all tools, text editing, which style values each shape type accepts, edit commands. |
| `js/points.js` | Edit points (round 20): the tool `node` (selecting, moving, adding and removing points, handles, its right-click menu, drawing the points). tools.js passes the mouse to it while the tool is active. |
| `js/arrange.js` | Groups, align and distribute, combining shapes with Clipper (outline conversion, divide); round 55: the order things were selected in (`DT.notePick`, `DT.styleSource`). |
| `js/preview.js` | Round 55: the live preview on hover of the Combine options, Join lines and Align / Distribute (`DT.preview`; render.js draws `DT.preview.list()`). Loaded right after arrange.js, before ui.js. |
| `js/array.js` | Arrays (round 22): the array panel, its live preview (render.js draws `DT.array.list()`), building the copies, `Edit array…`, the centre snap point of polar arrays (round 23). |
| `js/picture.js` | Pictures: image store, loading cache, white see-through, see-through colour and Fill inside (round 35: gap closing, areas, caches), free crop geometry (`clip`), adding pictures, crop geometry, copy/cut/paste events (screenshots and shapes via the system clipboard). |
| `js/trimgeom.js` | Round 39: `DT.geom`, the exact geometry of Cut, Extend and Offset: every object as its pieces (lines, arcs, elliptic arcs, cubic curves), crossings, the pieces between crossings and what stays of a cut shape, the growth of an end, parallel copies (with Clipper for combined shapes). |
| `js/trim.js` | Round 39: `DT.trim`, the tools `cut`, `extend` and `offset` (tools.js passes the mouse, ui.js the keys, render.js calls its drawing): hover, click, stroke, Shift swap, the Offset distance box `#offsetIn`, the pointers. |
| `js/picedit.js` | Round 35: the free crop tool (`fcrop`: outline of clicked and dragged points, drawing it, closing), the see-through colour picker (`keypick`) and Pick areas of Fill inside (`fillpick`); tools.js passes the mouse here while one of them is active. |
| `js/plan.js` | Plans: file store, geometry (`planMatrix`), reading PDF pages, whole-page and sharp pictures with the memory budget, export of plans, cutting pieces out, reading imported files. |
| `js/tabs.js` | Tabs: one drawing per tab, swapping the global state, the tab row, closing with the save question, joining a newer window (BroadcastChannel). |
| `js/pdfvector.js` | `DT.pdfCanvas(doc)`: a stand-in for a canvas 2D context that writes PDF vector operators into a jsPDF page, so `DT.drawShape` draws the PDF export. |
| `js/colorpick.js` | Round 48: `DT.colorPicker`, the app's own colour picker (saturation / brightness field, hue bar, eyedropper, Hex / RGB / OKLCH fields, before / now, recent colours; the colour maths incl. OKLCH into sRGB by lowering chroma). ui.js opens it from the colour wheels and `Edit colour…`. |
| `js/help.js` | Round 65: the Keyboard shortcuts window (`#dlgHelp`, the `?` button): the list of every shortcut in six categories (`CATS`), the category switch (remembered in `dt.helpCat`), the search, the two balanced columns, key caps. A new shortcut gets a row here. |
| `js/ui.js` | Builds toolbar and style bar, pop-up menus, Snap/Grid buttons, `DT.ui.refresh()`, size fields, scale and calibration dialogs, toast, keyboard shortcuts. |
| `js/io.js` | New/open/save, importing plans and the scale question, export dialog and rendering, app start. |
| `js/backup.js` | Crash backup in IndexedDB and the restore question on start. |
| `lib/` | Third-party libraries, unchanged. Round 67: `ArimoVariable.woff2`, `ArimoVariable-Italic.woff2`, `Arimo-LICENSE.txt` and `arimo-pdf.js` (the four static Arimo TTFs as base64 in `window.DT_ARIMO_PDF`, made from the official files unchanged with a few lines of Node: `fs.readFileSync(ttf).toString('base64')`; loaded only by the first PDF export). |
| `tests/pixels/` | Round 52: the pixel test (not part of the app): `node tests/pixels/audit.js` opens every screen in a headless Edge at 100 / 125 / 150 %, light and dark, and measures soft edges, centring, icon sharpness and the gaps around pills and colour squares on screen images (README there; test pattern in `docs/testing.md`). |
| `tests/text-menu/` | Round 56: the Text menu test (not part of the app): `node tests/text-menu/run.js` clicks Bold / Italic / Underline, Align, Vertical and the text colour with the mouse on every kind of object with text, alone and mixed, with Undo / Redo and save / open (uses `tests/pixels/cdp.js`; `docs/testing.md`). |
| `Setup.cmd`, `Uninstall.cmd` | One-time Windows setup and its undo, double-clicked by the user (CRLF line endings, see `.gitattributes`). |
| `SetupSave.cmd`, `windows/DraftingToolSave.cs` | Optional second setup (round 16e): builds `windows/DraftingToolSave.exe` (not in Git), which opens double-clicked drawings like the first helper and also hands over their path, for the first Save. |
| `windows/DraftingTool.cs` | Source of the Windows helper (C# 5). Built by `Setup.cmd` into `windows/DraftingTool.exe`, which is not in Git. |
| `windows/open-file.ps1` | The same helper as a PowerShell script, used where the built program may not run. Plain ASCII. |
| `windows/make-icon.py` | Round 27d: draws `drafting-tool.ico` (every size on whole pixels). Only needed to change the icon; needs Python with Pillow. |
| `windows/drafting-tool.ico` | Icon of `.dtool` files and of the helper (shown in Greenshot's menu). |
| `inbox/` | Hand-over files written by the helper, deleted after 3 minutes. Not in Git (customer plans). |
| `.gitattributes` | Keeps CRLF in `.cmd` files, also in the GitHub ZIP download. |
| `README.md` | User manual. |
| `PROJECT.md` | Until round 40 the handover notes; now only a pointer to `docs/START.md`. |
| `docs/` | The handover notes since round 40: start at `docs/START.md` (its map names the other files). |
| `AGENTS.md`, `CLAUDE.md` | Short instructions that AI tools load automatically; they point to `docs/START.md`. |
| `.claude/launch.json` | Only for testing with Claude Code: starts `python -m http.server 8765`. |
| `.gitignore` | Keeps `.dtool` drawings and PDFs/PNGs in the project root, the built helper and `inbox/` out of Git. |

## 8. Data model

A project file (`.dtool`) is `JSON.stringify(DT.doc)`:

```
{
  app: "drafting-tool", version: 3,   // 2 since round 13 (textH), 3 since round 14 (plans); DT.migrate sets it
  mmPerUnit: 100,          // real mm per paper mm; 100 means scale 1:100
  unit: "m",               // display unit: "mm" | "cm" | "m"
  shapes: [ ... ],         // drawing order, last is on top
  grid: { show, size },    // grid on/off and spacing in REAL mm (1000 = 1 m); not part of undo
  images: {                // data of the pictures, each stored once; not part of undo
    "<image id>": { data,  // data URL (PNG from screenshots and cut-outs)
                    w, h } // size in pixels
  },
  origin: { x, y },        // zero point of X and Y in world units (round 17; missing = 0,0); part of undo
  exportWin: { x, y, w, h }, // round 24: the export window in world units (missing = none); not part of undo
  exportDims: false,       // round 24: export without dimensions (missing = with them); not part of undo
  toolStyles: {            // round 61: the tool memories of this drawing (missing = the defaults); not part of undo
    version: 1, shared: { textH }, tools: { <tool>: { stroke, strokeWidth, fill, ... } }, last: <tool> }  // core.js DT.cleanToolStyles
  palettes: {              // round 62: the colour palettes of this drawing (missing = the standard); not part of undo
    version: 1, shape: { places: [12 × "#rrggbb"], own: "#rrggbb" }, text: { places, own } }  // core.js DT.cleanPalettes, DT.PALETTE_STD
  xlines: [                // construction lines (round 19; missing = none); part of undo, never exported
    { id, x, y,            // the clicked point (snap point)
      dx, dy }             // direction, length 1; round 19 lines may also hold x2, y2 (the second click, unused since round 19b)
  ],
  plans: {                 // files of the plans, each stored once; not part of undo
    "<plan file id>": { kind: "pdf" | "image", name, page,  // page only for pdf
                        data,   // pdf: base64 of the whole file; image: data URL
                        w, h }  // size in source units: paper mm of the PDF page, a picture at 96 DPI
  }
}
```
Only images and plan files used by a shape are written to the file (`DT.docForSave`). In memory, images are never
removed while editing, because undo can bring a deleted picture back. Image ids are random
(`i` + time + random) so they never clash when pasting between drawings.

**Coordinates.** One world unit is one millimetre on paper. A PDF page keeps its paper size, so an A3
plan is 420 x 297 units. Real size = world size x `mmPerUnit`. Line widths are in paper mm, text height
(`textH`, capital letter height) in paper mm, so the export looks like the screen. Screen pixels = world x `DT.view.zoom` +
offset (`DT.view.ox`, `DT.view.oy`).

**Shapes.** Colours are `"#rrggbb"` or `"none"`. Ids are `"s1"`, `"s2"`, ... Every shape can have
`group: "g<id>"`; shapes with the same value form a group (one level, no nesting).

```
box:  { id, type:"box", kind:"rect"|"round"|"ellipse"|"triangle"|"rtriangle"|"diamond"|"pentagon"|"hexagon"|"octagon"|"cloud",   // rtriangle … octagon: round 34
        radius,          // optional (round 17e), kind "round": corner radius in world units (DT.cornerR); round 34b: also the
                         // polygon kinds (DT.POLY_KINDS; missing = sharp, drawn at most DT.maxCornerR)
        bump,            // optional (round 18), kind "cloud": bump size in mm on paper (missing = DT.BUMP 6)
        x, y,            // centre
        w, h, rot,       // rot in degrees, clockwise
        stroke, strokeWidth, dash:"solid"|"dash"|"dot",
        strokeOpacity,   // optional (round 54): 0.1..1, the line opacity (missing = 1); also text, line, dim, free, path, poly, conv
        fill, fillOpacity, textH, textColor, text,   // textH: capital letter height in paper mm
        bold, italic, underline, align,  // optional: true; "left"|"center"|"right" (missing = centre, DT.alignOf)
        valign,          // optional: "top"|"middle"|"bottom" (missing = middle, DT.valignOf)
        flipY,           // optional, triangle, rtriangle, pentagon: true = mirrored top-bottom (points down)
        flipX,           // optional, rtriangle only (round 34): true = mirrored left-right (the right angle at the bottom right)
        lockAspect }     // optional, true keeps w:h fixed
                         // every shape may have locked: true (Lock); copies drop it
                         // round 23: the centre snap point of a polar array is a member with arr: -1 (never copied)
                         // every member of an array (round 22) has arr: its item number (0 = an original), and the
                         // originals array: { kind: 'rect'|'polar', cols, rows, dx, dy (world, signed, dy < 0 = up),
                         // gap (fields show the gap), count, fill (degrees, > 0 = counter-clockwise), cx, cy (centre
                         // from the middle of the originals, world), turn }; Ungroup and grouping with others drop both
                         // every shape except plans may have (round 18) shadow: ''|'soft'|'hard'|'glow',
                         // shadowColor: '#rrggbb', shadowDist: mm on paper (missing = no shadow)
                         // round 53: boxes, closed free / poly, path, pipes and conveyors may have hatch: '' | 'ansi31' |
                         // 'ansi33' | 'ansi37' | 'earth' | 'organic', hatchAngle (degrees, anti-clockwise, added to the
                         // pattern's own), hatchScale (factor, 1 = standard size in reality, round 53c: ANSI 55 mm apart, Earth 120 mm), hatchColor ('' = like the
                         // line, or '#rrggbb'), hatchOpacity (0.1..1), hatchWidth (mm on paper), hatchAuto (round 53d:
                         // true = the width follows the spacing, DT.hatchWidthOf; missing = off) (missing hatch = no hatch)
line: { id, type:"line", x1, y1, x2, y2, stroke, strokeWidth, dash, arrowStart, arrowEnd,
        arrowType,       // optional (round 27): 'filled' | 'open' | 'dot' (missing = filled), both ends
        bend }           // optional (round 16): circular arc; distance of its middle from the middle of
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
        decimals }       // optional (round 16): 0..3 fixed decimal places; missing/null = auto (DT.fmt)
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
poly: { id, type:"poly",           // free shape (round 20, Edit points); open with one contour = a polyline (round 21)
        contours:[[node, ...], ...], // node: { x, y, i:[x,y], o:[x,y], smooth } in world units; i = handle towards the
                                    // previous point, o = towards the next (missing = none); a piece is a cubic curve
                                    // when one of its ends has a handle towards it, else straight; smooth: handles in line
        closed,                     // true: closed contours (fill even-odd, label); false: one open line (arrowheads)
        rot,                        // optional: angle of its label only (the points hold the shape)
        stroke, strokeWidth, dash, fill, fillOpacity, arrowStart, arrowEnd, arrowType, text, textH, textColor, bold, italic,
        underline, align, valign, lockAspect }   // as box / line; whatever the shape had before is kept
                                    // round 31, a pipe: pipe: { dn: 'DN250', od: 273, bend: '3D', r: 381, label: false } (od, r in REAL mm),
                                    // closed false, one contour of corners (handles ignored); a node may hold pb: { bend, r } (that corner's
                                    // own bend, real mm); textH, textColor, bold, italic, underline style its label; fill, fillOpacity fill it
image: { id, type:"image", img,     // img = key in doc.images
        x, y, w, h, rot,            // centre and size of the VISIBLE (cropped) part, like a box
        crop:[l, t, r, b],          // visible part as fractions of the whole image (0..1)
        opacity,                    // 0.1..1
        whiteKey,                   // true = near-white is see-through
        colors, bwLevel,            // optional: '' | 'grey' | 'bw' | 'invert'; bwLevel 0..1 (default 0.5)
        tint,                       // optional (round 19): '#rrggbb' line colour after colors; '' / 'none' = own colours
        flip,                       // optional: true = mirrored left-right in its own x
        clip,                       // optional (round 35): free crop outline [[u, v], ...] as fractions of the whole image (its own x,
                                    // before mirroring); only inside it (and inside crop) shows; plans too
        keyColor, keyTol,           // optional (round 35): '#rrggbb' see-through colour (as in the picture itself); tolerance 0..0.6 (default 0.1)
        keyAuto,                    // optional (round 35b): true = keyColor was found by Background > Auto (only for the menu's mark)
        inFill, inFillOpacity,      // optional (round 35): Fill inside colour ('' / missing = none), 0.1..1 (default 1)
        inFillMode, inSeeds, inGap, // 'all' (default) | 'pick'; picked areas [[u, v], ...] (pick; round 42: each area's deepest point); gap in pixels (default 2)
        lockAspect }                // true by default
conv:  { id, type:"conv", x1, y1, x2, y2,   // round 50, a conveyor: start and end of its centre line (always straight)
        conv: { kind: 'belt'|'screw', view: 'plan'|'side', w,   // w: width in REAL mm (screw: diameter)
                h,                 // optional: side view height in real mm (missing = DT.convStdHeight)
                arrows: 'off'|'one'|'rev'|'both', motor: 'end'|'start', label: true|false },
        text,                      // the label ("Conveyor 1", "Screw 1"; kept when the label is off)
        stroke, strokeWidth, autoW, dash, fill, fillOpacity, textH, textColor, bold, italic, underline }  // + shadow
call:  { id, type:"call", kind: 'circle'|'line'|'note',   // round 64, a callout
        x1, y1,                    // the tip on the object (a dot; a note: the arrowhead's tip)
        x2, y2,                    // circle: its centre; line, note: the landing (the end of the line under the text nearest the tip)
        w,                         // note: the wrap width in mm on paper (missing = DT.CALL_W 40)
        text, textH, textColor, bold, italic, underline, stroke, strokeOpacity, strokeWidth,
        arrowType,                 // note: 'filled' | 'open' | 'dot' (a number always has a dot)
        fill, fillOpacity }        // + shadow, sizeRules; fill = the circle's inside or the text's background
snap:  { id, type:"snap", x, y,     // a snap point (round 23): screen only, never exported; no style, size or angle
        name }                      // optional short name (missing = none)
plan:  { id, type:"plan", src,      // src = key in doc.plans; always before all other shapes
        x, y, w, h, rot, crop, flip, opacity, colors, bwLevel, tint, lockAspect,   // like a picture (also clip, round 35; no see-through or fill)
        locked,                     // true when imported (and after converting an old background)
        lineW }                     // optional, PDF plans: thinnest line in mm on the drawing's paper
                                    // (missing = DT.PLAN_LINE, 0.10; round 15)
```
The plan's own "source units" (paper mm of the PDF page, 0,0 at its top left) map to world units by
`DT.planMatrix(s)` (a `DOMMatrix`: centre, turn, mirror, then the whole page as `DT.fullFrame`);
`DT.planClip(s)` is the shown (cropped) part in source units.
The whole image of a cropped picture is `DT.fullFrame(s)` (in the shape's own coordinates, as
shown; `DT.fullFrame(s, true)` before the mirroring of a flipped picture, which the crop code uses);
`DT.setCrop(t, o, crop)` changes the crop without moving the image. Width and height may be
stretched differently (lock off), so the pixel scale can differ in x and y.

**Compatibility.** Files saved before `textColor` existed stored the text colour of text blocks in
`stroke`. Freehand lines saved before smoothing existed have no `raw`; they get `raw = pts` and
`smooth = 0`, so they look as before. Before round 13 text had `fontSize` in points; it becomes
`textH = fontSize x PT_MM x CAP` (missing = 12 pt), exactly the same look. `DT.migrate` (core.js)
converts all of this when a file is opened or a backup restored (since round 14 also a `background`
into a locked plan shape at the start of `shapes`, keeping `opacity`, `colors`, `bwLevel`); `DT.migrateShape` also runs on
pasted shapes (they may come from a tab with an older version).
**Round 58:** every object drawn from round 58 on stores `sizeRules: 2` (tools.js `withShadow`): its arrowheads, a dimension's
heads, extension overshoot and gap, and the smallest line shadow follow the new sizes (core.js `DT.newRules`, `DT.headLen`,
`DT.dimParts`); missing = the rules before, so older drawings render pixel-identical and no file version change was needed (an
older copy of the tool ignores the key and draws such objects with the old rules). Conversions keep it (`KEEP` in core.js and
trimgeom.js, Combine, Make pipe, Offset); Copy style does not carry it (a property of the object, like `kind`).
Any future change to the format
must keep old files opening: add the conversion to `DT.migrate`.

Files saved before round 5 have no `grid`, files before round 6 no `images`;
`Object.assign(DT.newDoc(), file)` in io.js fills in the defaults.

**Not saved:** selection, tool, view, the rendered plan pictures, the measurement (the tool memories ARE saved since round 61: `toolStyles` above; before that they were in `localStorage` `dt.styles`, removed once by round 61), the
palettes and own colours (saved since round 62: `palettes` above; before that in the browser's `localStorage` `dt.palette`, `dt.custom`, `dt.paletteText`, `dt.customText`, removed once by round 62), the colour picker's recent colours and format (`dt.recentColours`, `dt.colourFormat`, round 48), the Snap toggle (`dt.snap`), the Axes
toggle (`dt.axes`, round 17), the pipe table (`dt.pipeTable`) and the choice for the next pipe (`dt.pipe`, round 31), the choice for the next conveyor (`dt.conv`, round 50), the callout style shown on its button (`dt.callout`, round 64), the forms shown on the Rectangle and Triangle buttons (`dt.shapeGroups`, round 34), the form of Crop (`dt.cropMode`, round 35b), the own hatch colour used last (`dt.lastHatchColor`, round 53, for `Own colour`).

---

## 9. How the code works

### Loading and global state
Scripts load in this order: pdf.js, pdf.js worker, jsPDF, Clipper, then `core.js`, `pipe.js` (round 31), `conveyor.js` (round 50), `callout.js` (round 64), `hatch.js` (round 53), `render.js`,
`snap.js`, `tools.js`, `points.js`, `arrange.js`, `preview.js` (round 55), `picture.js`, `plan.js`, `picedit.js` (round 35), `trimgeom.js` and `trim.js` (round 39), `pdfvector.js`, `colorpick.js` (round 48), `ui.js`, `help.js` (round 65), `array.js` (round 22), `tabs.js`, `io.js`, `backup.js`. Each file is an immediately invoked function that adds to `window.DT`. `io.js`
starts the app at its end (select tool, first fit); `backup.js` then starts the backup timer and
checks for a backup to offer.

State on `DT`: `doc` (the drawing), `sel` (Set of selected ids), `tool`, `view` {zoom, ox, oy},
`style` (style for the next shape), `draft` (shape being drawn, not yet in `doc`), `overlay`
(temporary screen marks: marquee, calib, real, cut, measure, label, snap), `editingId` (shape whose
text is being edited), `cropId` (picture or plan in crop mode), `planDetails` (sharp plan pictures), `fileName`, `fileHandle`, `dirty`, `spaceDown`.

### Rules every change must follow
- The rules for icons and for interface colours moved to [design/icons.md](design/icons.md) and
  [design/guidelines.md](design/guidelines.md).
- **After every finished change call `DT.commit()`.** It stores an undo snapshot (shapes, scale,
  unit; not the files of plans and pictures), first moves plans below everything (`DT.plansFirst`), marks the file as changed and redraws. While dragging, call
  `DT.refresh()` instead (redraw and update the bars, no undo step).
- **Styling** goes through `apply(patch)` in `ui.js`: with a selection it calls `DT.applyTo(shape, patch)` for each
  selected shape and `DT.rememberStyle` (the memory of each one's tool, round 33); with nothing selected it updates `DT.style`
  (the memory of the tool in use; a getter, never assign to `DT.style` itself). `ACCEPTS` in tools.js lists which style keys
  each shape type takes; others are skipped. A shape may lack a style key (older drawings, shapes made
  by Join or Edit points): the bars and Copy style read values through `DT.drawnStyle(s, k)` (round 21b),
  which gives the value it is drawn with, so never compare `s[k]` with `DT.style[k]` for display. A new
  default for a missing key belongs in `DRAWN` there and in the renderer together.
- `DT.setTool(t)` clears the selection for drawing tools, so that style clicks set the style of the
  next shape instead of changing an existing one.
- `DT.drawShape` is used for the screen and for the export. Never draw shapes another way.

### Important functions
- **core.js:** `newDoc`, `commit`, `undo`, `redo`, `resetHistory`, `rot`, `toLocal`, `toWorld`,
  `size`, `frame`, `aabb`, `localPoly`, `hit`, `distSeg`, `measureText`, `textExtent`, `textColorOf`,
  `fontCss` (canvas font with bold and italic), `fontMm` (font size from `textH`), `CAP`, `TEXT_MID`
  (baseline below the middle of a line, also used by pdfvector.js; round 67 fixed at Arial's 0.27578125), round 67: `FONT` (Arimo), `fontsLoaded` / `fontsReady` (the drawing's font loaded: the first frame and every export wait), `fixDia` / `DIA_RE` (⌀ ∅ → Ø), `alignOf`, `bgOpacity`,
  `dimGeom`, `dimLayout` (dimension text lines and their places), `dimLineW`, `dimLabel` (frame around
  all of it), `dimText`, `moveFrom`, `scalePts`, `mapPts`, `scaleShape`, `rotateShape`
  (several shapes at once), `isPointShape` (free and path), `isClosed`, `smoothPts`, `simplify`,
  `resmooth`, `fmt` (world length to text), `parseLen`
  (typed text to world length, accepts `12,5` and units), `boundsOf`, `contentBounds`, `migrate`,
  `migrateShape`; round 19: `xlineById`, `makeXline(a, b)` (without id), `xlineHandles(x)` (round 19d), `xlineDist`, `xlineSeg(x, rect)`
  (a long segment through a rectangle), `xlineCross(x, a, b)` (with a segment, or with another
  construction line when b is missing); round 18: `BUMPS`, `BUMP`, `cloudArcs(s)` (arcs in the shape's coordinates, `.corners`),
  `cloudPoly`, `SHADOW_DISTS`, `shadowOf`, `shadowGeom`, `shadowPad`, round 38: `shadowArea(s)` (shows a filled area: keeps the menu's distance), `shadowLineW(s)` (the width a line-only object's shadow follows); round 17e: `cornerR(s)`; round 17b: `calc(text, unitK)` (typed calculations), `parseAngle`; round 17:
  `parseEntry(text, now, parse)` (`+`/`-`/`=` typing), `originOf`,
  `coordOf(p)` (world point → X, Y from the zero point, Y up), `refPoint(shapes)` (what X/Y show),
  `firstOrigin(s)`; round 16: `fmt(len, withUnit, decimals)`, `fmtArea`, bent lines `arcOf` (centre,
  radius, angles, `ccw`/`dir`, `sweep`, `top`, `len`; null when straight), `linePts` (polyline in about
  3° steps, used by aabb, hit, snap, lock mark), `lineLen`, `lineMid`, `bendTo(s, p)`.
- **render.js:** `drawShape`, `handles` (handle positions in screen pixels, also used for clicking),
  `multiHandles` (around several shapes), `requestRender`, `zoomAt`, `fit`, `toScreen`, `fromScreen`,
  `moving`, `lastMove`, `STILL_MS`, `axesOn`, `setAxes(on)` (round 17), `drawShadow(c, s, minW, ppu, clip)`
  (exports; round 18), `shadowCacheInfo()` (tests). Private (round 18): `shadowPicture`, `vectorShadow`,
  `screenShadow`, `sigOf`, `normOf`, `trimShadows`; `render()` draws the shapes in runs (shadows first).
  Round 19: `drawXlines(c, W, H, list, pre)` (screen space, after the shapes; `DT.overlay.xline` = the
  one being placed or the cross following the mouse).
  Private: `setStroke`, `boxPath`, `drawTextBlock`, `drawLine`, `arrowHead` (filled, also dimensions), `lineHead` and `headCut` (round 27: the three looks of line heads, how far the line stops short), `drawDim`, `drawFree`,
  `drawPath`, `boxHandles`, `drawSelection`, `drawGrid` (through the zero point), `drawAxes`, `drawSnap`, `drawOverlay`, `drawPlan`,
  `drawBgPic`, `level`, `moved`.
- **tools.js:** `setTool`, `applyTo`, `startTextEdit`, `startBrush` (round 38: no selection = the pick step; `brushPicking()`, private `styleOf`, `brushHoverAt`), `startRealSize`, `startRotRef` (round 59; was `startStraighten`), `rotStep`, `startScaleFactor`, `facStep`, `facMiddle` (round 60, Resize by a factor),
  `startOrigin` (round 17), `copy`
  (returns the clip object), `paste(clip?)`, `duplicate`, `deleteSel`, `selectAll`, `nudge`, `order`
  (all the way), `orderStep` (one step, over runs of the same group), `toggleLock`; round 18: `accepts(s, key)`, round 21b: `drawnStyle(s, key)`,
  `canPaste()`, `paste(clip, at)`; the canvas `contextmenu` handler (`MENU_TOOLS`); round 19:
  `xlineKind`, `setXlineKind(k)`, `clearXlines()`, `xsel` (core.js), `xlineFirst`; private `pickX`,
  `addXlines`, `finishXline`, `xA`.
  Private: `makeShape`, `makeDim`, `makeFree`, `pick`, `snapAngle`, `snapPt` (snaps unless Snap is
  off or Alt is held), `SNAP_TOOLS`, `finishReal`, `levelTurn`, `finishStraight`, `insideFull`, `addCopies` (paste: adds missing
  images, rescales by the clip's `mmPerUnit`, moves into view).
- The function lists of single features (free shapes, polylines, snap points, export, arrays, Edit points,
  snap.js, arrange.js, picture.js, plan.js, tabs.js, ui.js, pipes, typed sizes, shape buttons, Cut / Extend /
  Offset, rounded polygons, tool styles, middle grips, circle and oval, io.js, pdfvector.js, backup.js) are
  in the matching files under [features/](features/), section "Functions of these features".

### Mouse handling (tools.js)
`pointerdown` decides what a drag does and stores it in `drag.mode`; `pointermove` and `pointerup`
act on it. Modes: `pan`, `draw`, `move`, `resize`, `rotate`, `endpoint`, `marquee`, `text`, `calib`,
`measure`, `dimpt`, `plpt` (round 21: a polyline point, a drag adds the next one), `free`, `fresize`, `frot`, `offset`, `bend` (middle of a bent line), `mresize`, `mrot` (several shapes), `real`,
`crop`, `cropmove`, `bgcut`, `rotpt` (round 59: dragged from the turning point to the reference point; was `straight` of round 17), `radius` (round 28: a corner dot of a rectangle), `seg` (round 32: a middle grip of a polyline or pipe piece), `xpt` (round 19: dragged from the first point of a
construction line), `exwin` (round 24: the export window dragged). Multi-click tools keep their own state:
`calibA` (calibration), `realA` (Resize), `rotJob` (Rotate by reference, round 59: `a` turning point, `r` reference point, `origs` the shapes before the turn, `ids`, `md` / `mq` the mouse's turn and point, `deg`; was `straA` of Straighten), `facJob` (Resize by a factor, round 60: `a` the point that stays put, `origs` the shapes before, `sp` the mouse for the box, `k`, `b0` the frame before), `xA` (construction line), `drawA` (first corner of a shape drawn with two clicks, round 19b), drag modes `xmove` and `xturn` (construction lines, round 19c), `measA` (measurement), `dimJob` (dimension: stage 1 second point, stage 2
offset), `brushStyle` (Copy style). Panning is handled first in `pointermove`, so it works in every tool. Round 44: a `pan` drag of the middle button also counts wheel clicks (`midClick`): two short ones = Fit.

Handle ids from `DT.handles`: `size` and `rot` (boxes, text), `p1` and `p2` (lines, dimensions),
`off` (middle of a dimension line), `fsize` and `frot` (freehand and combined shapes, on the
straight bounding box); from `DT.multiHandles`: `msize` and `mrot` (around several shapes).

Clicking: unfilled boxes without a label can only be clicked on their outline (so large outlines do
not block what lies inside). Click tolerance is 5 screen pixels, handles 8.

### Recipes
- **New shape type that can be point-edited:** a branch in `DT.toPoly` (core.js) and `DT.EDITABLE`.
- **New box form:** add it to `DT.KINDS` and `DT.localPoly` (core.js), `boxPath` (render.js),
  `ICON` and `TOOLS` (ui.js), the `Shape ▸` list in `shapeSub` (ui.js), `outlineRings` and `shapeArea`
  (arrange.js) if it is not a polygon. Round 34: a polygon only needs its corners in `DT.localPoly` (convex, for the round 34b rounding) and its kind in
  `DT.POLY_KINDS` (drawing, snapping, area, Edit points follow), `KIND_RATIO` for Shift, `SNAP_TOOLS`, `MENU_TOOLS`,
  `TYPE_BOX`, `KIND_NAMES` (tools.js), `REPEAT_TOOLS`, a place in `DT.SHAPE_GROUPS` / `SHAPE_PANELS` (ui.js) and `STYLE_SHARE`.
- **New shape type** (pictures, round 6, are an example of one that behaves like a box)**:** `DT.aabb`, `DT.hit`, `DT.size`, `DT.moveFrom`, `DT.scaleShape`,
  `DT.rotateShape` (core.js); `DT.drawShape`, `DT.handles`, `drawSelection` (render.js);
  `DT.snapGeom` (snap.js); `DT.isClosed` and `DT.outlineRings` if it can be combined (arrange.js);
  `ACCEPTS`, creation in `pointerdown`/`pointerup`, handle dragging (tools.js); size fields and
  `refresh` (ui.js); data model in this file.
- **New tool:** icon in `ICON` (or `TOOL_ICON`, 20 px grid), entry in `TOOLS`, hint in `HINTS`, key in `TOOL_KEYS` (ui.js), a row
  in the Keyboard shortcuts window (`CATS` in `js/help.js`, round 65), behaviour in tools.js, manual in `README.md`.
- **New style control:** HTML in the style bar (`index.html`), handler calling `apply()` and display
  in `refresh()` (ui.js), key in `ACCEPTS` (tools.js), use it in `DT.drawShape`.
- **New number field:** follow [design/fields.md](design/fields.md) (round 54: the width, the steps of its kind, Esc, the pixel test). Round 27: a `label.fld`, its id in the click-selects-all list in ui.js, an `onchange` handler that ends with `DT.commit()` (or `apply()`), and `stepper(el, { step, min, max … })`, so Up / Down and the wheel work like everywhere else. A `%` field: `{ step: 1, wheel: 5, big: 25, min, max }` (round 41: keys 1 %, wheel 5 %).

### Pitfalls
- No ES modules, no `fetch` of local files, no Web Workers: all three fail under `file://`.
- Buttons are blurred after every click, otherwise Space and Enter would press them again.
- Dialog Cancel buttons are `type="button"`; Enter in a field of a dialog clicks its `button.primary`
  (ui.js, round 17), whatever button comes first.
- `snap()` in core.js runs while core.js loads (`resetHistory`), before later helpers exist: use only
  what is defined above it (round 17: `DT.originOf` there stopped the whole app).
- The keyboard handler ignores keys while a dialog is open or a text field has focus.
- Lines on screen are drawn at least 1 pixel wide (`minW`); the export uses exact widths.
- Text is drawn at a 100 px font and scaled, which keeps very small text sizes exact.
- Round 67: canvas text in a font the page has not used yet is drawn in the fallback font once (the browser loads it only then). The drawing's font is loaded first (`DT.fontsLoaded`); a new place that draws drawing text outside `render()` / the exports must await it too. Text blocks are drawn on their alphabetic baseline (`DT.TEXT_MID`), not with `textBaseline = 'middle'`, which lies elsewhere in Arimo.

---
