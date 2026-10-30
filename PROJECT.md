# Drafting Tool: handover notes

Start here if you continue this project: a new chat, a chat after a summary/compact, another AI, or a
developer. This file holds everything that is not obvious from the code: who it is for, how the user
wants to work, what was decided, what exists, what is open, and how the code is built.
`README.md` is the user manual.

---

## 1. Resume in five minutes

**What it is.** A browser app for rough, scaled layout sketches of biogas plants on top of PDF plans:
import a plan, set its scale, draw shapes, lines, text, dimensions and freehand lines in real units,
save the drawing, export PNG or PDF. Later also process flow diagrams.

**Where it lives.**
- Local folder: `C:\Users\David Grbic\Coding\Programs\drafting-tool`
- GitHub (private): https://github.com/RoboDave21/drafting-tool, branch `main`

**How to run it.** Double-click `index.html` (Edge or Chrome). No installation, no build step.
For automated testing serve the folder: `python -m http.server 8765` and open `http://localhost:8765`.

**State at the end of the last session (2026-10-30).** Five rounds of work are done (see History).
The latest additions are snapping with a grid, grouping, align/distribute, resizing and turning
several shapes at once, and combining shapes (unite, minus front, intersect, exclude, divide). All
tested by the AI, not yet by the user.

**What to do first in a new session.**
1. Read this file completely, then `README.md`.
2. Ask the user how the latest version works for him, in particular whether the PDF background now
   stays sharp and fast enough when moving around a detailed A0 plan (open since round 2).
3. Continue with "Planned next" (section 5) unless the user asks for something else.

---

## 2. Working with the user

David Grbic works in the biogas plant business. He is **not a programmer**.

- **Process that works:** first agree in plain language on what a change should do (short list of
  behaviour, ask only the decisions that are really his), then build it, test it yourself in a
  browser, and hand over a version he can test. Do not explain implementation steps.
- **Reporting:** say plainly what was tested and what was not. Keep answers short and non-technical.
- **After every round of changes:** update `README.md` (manual) and this file (features, history,
  open items), commit, and push to GitHub. He asked for GitHub to be the place to continue from.
- **UI preferences he stated:**
  - Styling must be one click. His main complaint about PowerPoint: colours, line width and shape
    changes hidden in separate menus.
  - Keep the bars compact. Rarely used or tool-specific options go into a small pop-up (examples:
    the text colour menu behind the `A` button, the smoothing panel next to the freehand button)
    instead of another row in the style bar. Tool options belong next to their tool and appear on
    hover only; panels that stay open while drawing distract him.
  - One own colour instead of a growing list of custom colours (his choice after the list kept growing).
  - He especially likes **Copy style**. Keep it.
  - Align and Combine are small menus behind buttons in the style bar (rarely used, would otherwise
    add 13 buttons). Snap and Grid are toggles in the top bar.
- **How he uses it:** real biogas plans, often A0 with many lines. He moves around the plan all the
  time, so speed of panning and zooming matters a lot.
- He writes in English, sometimes quickly with typos. The interface language is English.

---

## 3. Decisions already made

| Topic | Decision |
|---|---|
| Platform | Browser app opened from `index.html` by double-click (`file://`). No server, no build step, no installation. |
| Browser | Edge or Chrome (the native Save/Open dialogs need them). Firefox falls back to downloads. |
| Language | English user interface. |
| Libraries | Stored in `lib/` so the tool works offline: pdf.js 3.11.174 (reads PDFs), jsPDF 2.5.1 (writes PDFs), Clipper 6.4.2 (`clipper.js`, Boost licence; unite/minus/intersect/exclude/divide). No drawing library; the canvas code is our own. |
| Code style | Plain JavaScript in classic `<script>` files, no modules (modules do not load from `file://`). Everything hangs off one global object `DT`. |
| Units | One world unit = one millimetre on paper. The scale (`mmPerUnit`) converts to real size. Display unit mm, cm or m. |
| File format | `.dtool` = JSON of the whole drawing including the background PDF/image (base64). |
| Collaboration | One editor at a time, files in OneDrive/SharePoint synced folders. Live co-editing postponed (needs a server). |
| Export | PNG and PDF, resolution chosen by the user. PDF contains one raster image (vector export not done). |
| Measuring tool | Temporary check only, never saved or exported. |
| Dimensions | Real objects in the drawing; the number is always computed from the current scale. |
| Privacy | `.dtool` files and exported plans are never committed to Git (customer plans). |
| Snapping | On by default (toggle remembered in the browser), Alt = place freely. Snaps to own shapes and the page frame. Grid snapping only while the grid is shown. |
| Groups | One level only: grouping shapes that are already grouped makes one new group. Click selects the group, Ctrl+click one member. Align/distribute treat a group as one unit (as in Illustrator, PowerPoint, Figma); members are arranged individually when everything selected belongs to one group (`DT.alignUnits`). The user asked for this on 2026-10-30 but only if common; picking shapes inside a group and aligning them is common, so it was added. |
| Combine | "Minus front" cuts all front shapes out of the backmost one (independent of click order). Results are a new shape type `path` (polygons; curves are flattened to 0.005 mm on paper). Result takes the style of the backmost shape; labels are lost. |

---

## 4. Current features

**Tools** (left toolbar, keyboard key in brackets)
- Select (V), Move view (H or hold Space, or middle mouse button)
- Rectangle (R), rounded rectangle, circle/ellipse (C or O), triangle, diamond
- Line (L), arrow (A), freehand line (P)
- Text (T)
- Dimension (D), measure (M)
- Internal tools without a button: `calibrate` (from the scale dialog), `brush` (Copy style)

After drawing a rectangle, ellipse, triangle, diamond, line, arrow or text, the tool switches back to
Select with the new shape selected. Freehand, dimension and measure stay active for the next one.
A single click with a shape tool places a shape of a default size. Shift: square/circle, 15° steps.

**Style bar** (always visible; applies to the selection and becomes the style for the next shape)
- Shape form switch (rectangle, rounded, circle, triangle, diamond) for selected boxes
- Line colour, fill colour (each row: none, 11 fixed colours, one own colour + picker), fill transparency
- Line width (5 presets + typed value in mm), line style (solid, dashed, dotted)
- Arrowheads for lines (none, end, both)
- Text colour (pop-up menu behind `A`), text size (typed pt value + preset list)
- Size fields W/H (or L for lines and dimensions) and angle, in real units; proportion lock
- Arrange: Front / Back, Group, Ungroup, Align menu (6 alignments, 2 distributions), Combine menu
  (unite, minus front, intersect, exclude, divide); Copy style
- Size fields for several shapes or a group show and change their common size
- Mouse pointer over handles: double arrows along the resize direction (turned with the shape), a
  round-arrow cursor (own SVG) on turning handles, crosshair on line and dimension ends

**Top bar extras:** `Snap` toggle, `Grid` toggle with spacing field (real size, saved in the drawing)

**Shapes**
- Boxes: move, 8 resize handles (also when rotated), rotate handle, label inside (double-click)
- Text blocks: multi-line, with optional background (fill) and border (line)
- Lines/arrows: drag end points
- Freehand lines: adjustable smoothing (0–10, default 5, also changeable afterwards) in a small panel
  next to the freehand button with a live example line. The panel shows only while the mouse rests
  on the button or the panel; with a freehand line selected it changes that line;
  closed when ending at the start (then fillable); resize and rotate handles
- Dimensions: two measured points + sideways offset of the dimension line; own text with `<>` for the
  length; fill = background behind the text; drag end points or the middle dot
- Combined shapes (results of Combine): any outline with holes; line, fill, width, dash; resize and
  rotate handles on the bounding box like freehand lines; no label
- Several selected shapes or a group: one frame with 8 resize handles and a rotate handle (Shift =
  keep proportions / 15° steps); text keeps its size

**Snapping and grid**
- Snaps to corners, edge middles, centres, line and dimension end points, open freehand ends, real
  corners of combined shapes, the outlines of shapes and the page frame (marks in pink); else x and y
  separately in line with such points (dashed guide line); else to the grid if shown
- Used by: shape and line drawing, text placement, dimension points, measure, calibration, end point
  and handle dragging, moving (points of the moved shapes snap to points of others, then guides, then
  the grid via the top left corner of the selection). Not for freehand drawing and rotation.
- Hover with a drawing tool shows where the first point would snap

**Plan and scale**
- Background: one PDF page (page choice for multi-page PDFs) or one image (placed at 96 DPI)
- Scale typed as 1:N or calibrated by clicking two points and typing the real distance
- The scale dialog opens automatically after importing a background
- Sharp background at any zoom without waiting while panning (see section 9)

**Editing and view**
- Multi-select (Shift+click, marquee; both take whole groups), copy/cut/paste (pasted groups get
  a new group id), duplicate, delete, nudge with arrow keys (Shift = 10 px), bring to front/back,
  select all, undo/redo (200 steps)
- Mouse wheel zoom at the cursor, Fit (F), zoom display in % of paper size

**Files and export**
- New, Open, Save (Ctrl+S saves again to the same file), Save as; drag and drop of `.dtool`, PDF or image
- Warning when closing the tab with unsaved changes
- Export PNG (DPI or pixel width, optional transparent background) or PDF (same size as the area =
  true scale, or A4–A0 fitted or at true scale); area = whole drawing, background page or selection

**Keyboard** (also in the `?` dialog): V, H, R, C/O, L, A, P, T, D, M tools; F fit; Esc back to Select;
Delete/Backspace; arrows nudge; PageUp/PageDown front/back; Ctrl+Z / Ctrl+Y or Ctrl+Shift+Z;
Ctrl+C/V/X/D/A; Ctrl+S, Ctrl+Shift+S, Ctrl+O, Ctrl+E; Ctrl+G group, Ctrl+Shift+G ungroup;
Ctrl+click one shape in a group; Alt while drawing/dragging = no snapping; Enter finishes text,
Shift+Enter new line.

---

## 5. Open items

### Waiting for the user's feedback
- PDF background on his real, detailed A0 plan: on 2026-10-30 he said it "does open smoothly", but he
  wants to test more before calling it good. Ask again.
- Dimension and freehand tools (round 3) and the freehand smoothing (round 4) have not been tested
  by him yet. Ask whether the default smoothing (5) feels right.
- Round 5 (snapping, grid, groups, align, combine, multi resize/rotate) is untested by him. Ask in
  particular whether snapping feels helpful or too "sticky" (radius 8 px, `RADIUS` in snap.js), and
  whether Align/Combine as menus are fine or should be visible buttons.

### Never tested by the AI
Opening by double-click (`file://`), the native Save/Open/Export dialogs, drag and drop of files,
multi-page PDFs, Firefox. The user has used the app since round 1 without reporting problems, but did
not say which of these he tried.

### Planned next (agreed with the user, in this order)
Snapping, grid, grouping, alignment and distribution are done (round 5). Next:
1. Version 2: template library for the user's machines (his own pre-drawn shapes), layers.
2. Version 3: process flow diagrams with connectors that stay attached to shapes.

The user decided on 2026-10-30 to leave the PDF import as it is for now ("tackle it another time").

### Saved tasks (the user asked on 2026-10-30 to keep these for later)
Not scheduled yet. Offer them when the planned list is done or when they fit the current work.
- [ ] PDF export with sharp vector lines instead of one picture
- [ ] Bold text and text alignment
- [x] Resize and rotate several selected shapes at once (done in round 5)
- [ ] Paste screenshots straight into the drawing (clipboard)
- [ ] Transparency slider for the background plan
- [ ] Automatic backup in case the browser crashes

### Under discussion: PDF plans as vectors (asked by the user on 2026-10-30)
The user asked whether vector content of a PDF can become vectors (pictures stay pictures), to fix
speed and sharpness. The AI's answer: possible with pdf.js (`page.getOperatorList()` gives the paths,
text and images). Sharpness and vector PDF export improve. Speed only improves together with tricks:
draw only the lines inside the view (spatial index), keep the raster picture when zoomed out. The
biggest win would be snapping to the plan's own lines and corners. Limits: scanned PDFs are one
picture (no gain); text, patterns and clipping need fallbacks; several rounds of work. Suggested: a
quick feasibility check on one of his real plans (a PDF in the project root is ignored by Git), then
combine it with the snapping work. **Postponed by the user on 2026-10-30.** When it is picked up,
the plan's lines could also become snap targets (`DT.snapTargets` in snap.js).

### Ideas (not agreed yet; offer, do not just build)
- A saved set of own colours per drawing, if one own colour is too few.
- Polygon tool, images as shapes.
- More than one background page.
- Dimension styles (ticks instead of arrows), chain dimensions.
- Nested groups; aligning a single shape to the page; snapping while rotating.
- Labels on combined shapes; an "outline/offset" command (Clipper can do it).
- pdf.js in a real background worker (only if redrawing is still too slow).

### Known limitations
- PDF export is one raster image at the chosen resolution.
- After a big zoom change a detailed plan looks soft for a moment until it is redrawn.
- An A0 plan can make the browser tab use around 0.5 GB of memory.
- Snapping only knows the drawn shapes and the page frame, not the lines inside the PDF.
- Resizing a rotated box together with others in one direction only keeps it a rectangle (its
  sides are stretched, not sheared), so the result is close but not exact.
- Combine drops labels; the combined shape has no angle field.

---

## 6. History

**Round 1, 2026-10-10: version 1 ("smaller first test", chosen by the user).** Tools, one-click style
bar, typed sizes, rotation, labels, PDF/image background with scale and calibration, save/open,
PNG/PDF export, undo. Documentation started.

**Round 1b, same day, after the user's first test** ("everything works amazingly well"):
- Separate text colour in a small pop-up menu (labels were invisible when line and fill had the same colour)
- Text size typed or from a list
- Proportion lock per shape
- Text blocks with fill and border
- PDF background redrawn sharply for the visible part when zoomed in
- Recent-colour list replaced by one own colour

**Round 2, same day.** The user tried a detailed A0 plan: the sharp redraw took 1–2 s after every
move. Reworked into large kept pictures with margin and look-ahead drawing; whole-page picture made
larger. Added the measuring tool. Pushed to GitHub for the first time.

**Round 3, 2026-10-29.** Dimension tool and freehand tool. Panning now also works in the middle of a
measurement, calibration or dimension. Documentation rewritten into this structure.

**Round 4, 2026-10-30.** The user found freehand lines drawn with the mouse too shaky. Added
smoothing (0–10, default 5). At the user's request the slider then moved out of the style bar into
a small panel next to the freehand button, with an example line that shows the effect live. The
panel first stayed open while the tool was active; the user found that distracting, so it now only
appears on hover. The drawn points are kept, so the smoothing can be
changed afterwards. The preview while drawing is smoothed the same way as the result. The user's
list of smaller ideas was saved as tasks (section 5).

**Round 5, 2026-10-30.** The user asked for grouping, aligning, snapping and "the typical tools like
unite, minus, exclude". Built: snapping (points, outlines, guide lines, optional grid; Alt = free),
groups (Ctrl+G), align and distribute (menu), combine (menu: unite, minus front, intersect, exclude,
divide) with the Clipper library, and resize/rotate of several shapes at once (one of the saved
tasks). The user postponed the PDF-as-vectors idea.

**Round 5b, same day.** User feedback: "most of the stuff I've tried and it works". Added resize and
rotate mouse pointers on handles (he could not tell where resizing starts). Align/distribute now
work on shapes inside a group (see Decisions).
Undo and Redo in the top bar are now icons (curved arrows) instead of words, at the user's request.

---

## 7. Files

| File | Content |
|---|---|
| `index.html` | Page layout: top bar (with Snap, Grid), style bar (with Arrange), toolbar, canvas, text editor, dialogs (scale, calibration, export, help), pop-ups (text colour, align, combine, freehand smoothing). Loads all scripts in order. |
| `css/style.css` | All styling. |
| `js/core.js` | Global `DT`, document model, undo history, geometry, hit testing, units, dimension geometry, migration of old files. |
| `js/render.js` | Drawing of all shape types (`DT.drawShape`, shared by screen and export), selection handles (also around several shapes), grid, snap marks, overlays, zoom and fit. |
| `js/snap.js` | Snapping: snap points and outlines of each shape, targets in view, `snapPoint`, `snapMove`, grid spacing. |
| `js/tools.js` | Mouse handling on the canvas for all tools, text editing, which style values each shape type accepts, edit commands. |
| `js/arrange.js` | Groups, align and distribute, combining shapes with Clipper (outline conversion, divide). |
| `js/ui.js` | Builds toolbar and style bar, pop-up menus, Snap/Grid buttons, `DT.ui.refresh()`, size fields, scale and calibration dialogs, toast, keyboard shortcuts. |
| `js/io.js` | New/open/save, background import, background sharpness, export dialog and rendering, app start. |
| `lib/` | Third-party libraries, unchanged. |
| `README.md` | User manual. |
| `PROJECT.md` | This file. |
| `AGENTS.md`, `CLAUDE.md` | Short instructions that AI tools load automatically; they point here. |
| `.claude/launch.json` | Only for testing with Claude Code: starts `python -m http.server 8765`. |
| `.gitignore` | Keeps `.dtool` drawings and PDFs/PNGs in the project root out of Git. |

---

## 8. Data model

A project file (`.dtool`) is `JSON.stringify(DT.doc)`:

```
{
  app: "drafting-tool", version: 1,
  mmPerUnit: 100,          // real mm per paper mm; 100 means scale 1:100
  unit: "m",               // display unit: "mm" | "cm" | "m"
  background: null | {
    kind: "pdf" | "image", name, page,   // page only for pdf
    data,                  // pdf: base64 of the whole file; image: data URL
    w, h                   // size in paper mm; top left corner is at world 0,0
  },
  shapes: [ ... ],         // drawing order, last is on top
  grid: { show, size }     // grid on/off and spacing in REAL mm (1000 = 1 m); not part of undo
}
```

**Coordinates.** One world unit is one millimetre on paper. A PDF page keeps its paper size, so an A3
plan is 420 x 297 units. Real size = world size x `mmPerUnit`. Line widths are in paper mm, text size
in points on paper, so the export looks like the screen. Screen pixels = world x `DT.view.zoom` +
offset (`DT.view.ox`, `DT.view.oy`).

**Shapes.** Colours are `"#rrggbb"` or `"none"`. Ids are `"s1"`, `"s2"`, ... Every shape can have
`group: "g<id>"`; shapes with the same value form a group (one level, no nesting).

```
box:  { id, type:"box", kind:"rect"|"round"|"ellipse"|"triangle"|"diamond",
        x, y,            // centre
        w, h, rot,       // rot in degrees, clockwise
        stroke, strokeWidth, dash:"solid"|"dash"|"dot",
        fill, fillOpacity, fontSize, textColor, text,
        lockAspect }     // optional, true keeps w:h fixed
line: { id, type:"line", x1, y1, x2, y2, stroke, strokeWidth, dash, arrowStart, arrowEnd }
text: { id, type:"text", x, y, rot, text, textColor, fontSize,   // x,y = centre; size is measured
        stroke, strokeWidth, dash, fill, fillOpacity }           // border and background
dim:  { id, type:"dim", x1, y1, x2, y2,   // the two measured points
        offset,          // sideways distance of the dimension line, signed, along the left normal
        text,            // "" = length only; otherwise "<>" is replaced by the length
        stroke, strokeWidth, fill, fillOpacity,   // fill = background behind the text
        fontSize, textColor }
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
```

**Compatibility.** Files saved before `textColor` existed stored the text colour of text blocks in
`stroke`. Freehand lines saved before smoothing existed have no `raw`; they get `raw = pts` and
`smooth = 0`, so they look as before. `DT.migrate` (core.js) converts both when a file is opened.
Any future change to the format
must keep old files opening: add the conversion to `DT.migrate`.

Files saved before round 5 have no `grid`; `Object.assign(DT.newDoc(), file)` in io.js fills in the
default.

**Not saved:** selection, tool, view, the rendered background pictures, the measurement, the own
colour (kept in the browser's `localStorage` under `dt.custom`), the Snap toggle (`dt.snap`).

---

## 9. How the code works

### Loading and global state
Scripts load in this order: pdf.js, pdf.js worker, jsPDF, Clipper, then `core.js`, `render.js`,
`snap.js`, `tools.js`, `arrange.js`, `ui.js`, `io.js`. Each file is an immediately invoked function that adds to `window.DT`. `io.js`
starts the app at its end (select tool, first fit).

State on `DT`: `doc` (the drawing), `sel` (Set of selected ids), `tool`, `view` {zoom, ox, oy},
`style` (style for the next shape), `draft` (shape being drawn, not yet in `doc`), `overlay`
(temporary screen marks: marquee, calib, measure, label, snap), `editingId` (shape whose text is being
edited), `bgCanvas` and `bgDetails` (rendered background), `fileName`, `fileHandle`, `dirty`, `spaceDown`.

### Rules every change must follow
- **After every finished change call `DT.commit()`.** It stores an undo snapshot (shapes, scale,
  unit; not the background), marks the file as changed and redraws. While dragging, call
  `DT.refresh()` instead (redraw and update the bars, no undo step).
- **Styling** goes through `apply(patch)` in `ui.js`: it updates `DT.style` and calls
  `DT.applyTo(shape, patch)` for each selected shape. `ACCEPTS` in tools.js lists which style keys
  each shape type takes; others are skipped.
- `DT.setTool(t)` clears the selection for drawing tools, so that style clicks set the style of the
  next shape instead of changing an existing one.
- `DT.drawShape` is used for the screen and for the export. Never draw shapes another way.

### Important functions
- **core.js:** `newDoc`, `commit`, `undo`, `redo`, `resetHistory`, `rot`, `toLocal`, `toWorld`,
  `size`, `frame`, `aabb`, `localPoly`, `hit`, `distSeg`, `measureText`, `textExtent`, `textColorOf`,
  `dimGeom`, `dimLabel`, `dimText`, `moveFrom`, `scalePts`, `mapPts`, `scaleShape`, `rotateShape`
  (several shapes at once), `isPointShape` (free and path), `isClosed`, `smoothPts`, `simplify`,
  `resmooth`, `fmt` (world length to text), `parseLen`
  (typed text to world length, accepts `12,5` and units), `boundsOf`, `contentBounds`, `migrate`.
- **render.js:** `drawShape`, `handles` (handle positions in screen pixels, also used for clicking),
  `multiHandles` (around several shapes), `requestRender`, `zoomAt`, `fit`, `toScreen`, `fromScreen`.
  Private: `setStroke`, `boxPath`, `drawTextBlock`, `drawLine`, `arrowHead`, `drawDim`, `drawFree`,
  `drawPath`, `boxHandles`, `drawSelection`, `drawGrid`, `drawSnap`, `drawOverlay`.
- **snap.js:** `snapOn`, `setSnap`, `gridShown`, `gridStep`, `snapGeom`, `snapTargets`, `snapPoint`,
  `snapMove`.
- **arrange.js:** `groupOf`, `expandGroups`, `units`, `alignUnits`, `groupSel`, `ungroupSel`, `align`,
  `distribute`, `outlineRings`, `combine`.
- **tools.js:** `setTool`, `applyTo`, `startTextEdit`, `startBrush`, `copy`, `paste`, `duplicate`,
  `deleteSel`, `selectAll`, `nudge`, `order`. Private: `makeShape`, `makeDim`, `makeFree`,
  `pick`, `snapAngle`, `snapPt` (snaps unless Snap is off or Alt is held), `SNAP_TOOLS`.
- **ui.js:** `DT.ui.refresh` (also places the freehand panel via `refreshFreePop`), `DT.ui.openDialog`, `DT.ui.scaleDialog`, `DT.ui.askCalibration`, `DT.toast`.
- **io.js:** `DT.io.newDoc`, `open`, `save(saveAs)`, `importFile`, `importBackground`,
  `exportDialog`, and for tests `exportPlan`, `renderExport`.

### Mouse handling (tools.js)
`pointerdown` decides what a drag does and stores it in `drag.mode`; `pointermove` and `pointerup`
act on it. Modes: `pan`, `draw`, `move`, `resize`, `rotate`, `endpoint`, `marquee`, `text`, `calib`,
`measure`, `dimpt`, `free`, `fresize`, `frot`, `offset`, `mresize`, `mrot` (several shapes). Multi-click tools keep their own state:
`calibA` (calibration), `measA` (measurement), `dimJob` (dimension: stage 1 second point, stage 2
offset), `brushStyle` (Copy style). Panning is handled first in `pointermove`, so it works in every tool.

Handle ids from `DT.handles`: `size` and `rot` (boxes, text), `p1` and `p2` (lines, dimensions),
`off` (middle of a dimension line), `fsize` and `frot` (freehand and combined shapes, on the
straight bounding box); from `DT.multiHandles`: `msize` and `mrot` (around several shapes).

Clicking: unfilled boxes without a label can only be clicked on their outline (so large outlines do
not block what lies inside). Click tolerance is 5 screen pixels, handles 8.

### Dimensions and freehand lines
- **Dimensions:** `DT.dimGeom` (core.js) gives the dimension line, `DT.dimLabel` the text position
  (kept readable, never upside down), `DT.dimText` the text. Creation runs through `dimJob` in
  tools.js: first point, second point, then the offset follows the mouse until the next click.
- **Freehand:** points are recorded every 1.5 screen pixels (using coalesced pointer events) and kept
  as `raw`. `DT.smoothPts(raw, smooth, sample, closed)` (core.js) resamples them at equal spacing,
  applies three box blurs (together close to a gaussian blur with sigma = 1.6 x smooth points; open
  ends are mirrored so they stay put; closed lines wrap around) and thins the result with
  `DT.simplify`. The preview recomputes this at most every 30 ms. Every change of the points (move,
  resize, rotate) goes through `DT.mapPts`, which updates `pts` and `raw` together; `DT.resmooth`
  recomputes `pts` when the strength changes. Drawn as quadratic curves through the midpoints
  (`drawFree` in render.js).

### Snapping (snap.js)
`DT.snapGeom(shape)` lists a shape's snap points (kind `corner`, `mid`, `center`, `end`) and outline
pieces. `DT.snapTargets(excludeIds)` collects them for shapes in view plus the page frame.
`DT.snapPoint(p, exclude)` snaps one point (point, then outline, then x/y guides, then grid) and
sets `DT.overlay.snap = { mark: {x, y, k}, guides: [[x1, y1, x2, y2]] }`, which render.js draws.
`DT.snapMove(drag, dx, dy, fixed)` snaps a moving selection; it caches targets and the moved points
in the drag object. Snap radius `RADIUS` = 8 screen px. Targets are recomputed on every mouse move
for single points (fine for hundreds of shapes; cache them if large drawings get slow).

### Groups, align, combine (arrange.js)
- Groups are only the `group` field. Selecting expands to the group in `downSelect` and the marquee
  (tools.js); copies get new group ids (`addCopies`). Grouping moves the members next to each other
  in the drawing order, at the place of the top member.
- Align/distribute work on "units" (`DT.units`: a group or a single shape) and their `DT.boundsOf`.
- Combine: `DT.outlineRings` turns each closed shape into polygons (ellipses and rounded corners with
  enough points for 0.005 mm accuracy, freehand curves exactly as drawn), Clipper does the boolean
  operation in integer coordinates (1 = 0.1 µm on paper), the result is one `path` shape (Divide: one
  per piece and island, grouped). The result replaces the inputs at the place of the top input.

### Text editing
One `<textarea id="textedit">` is placed over the shape. Enter finishes, Shift+Enter makes a new line,
Esc cancels. An empty text block is deleted. Works for boxes (label), text blocks and dimensions.

### Recipes
- **New box form:** add it to `DT.KINDS` and `DT.localPoly` (core.js), `boxPath` (render.js),
  `ICON` and `TOOLS` (ui.js).
- **New shape type:** `DT.aabb`, `DT.hit`, `DT.size`, `DT.moveFrom`, `DT.scaleShape`,
  `DT.rotateShape` (core.js); `DT.drawShape`, `DT.handles`, `drawSelection` (render.js);
  `DT.snapGeom` (snap.js); `DT.isClosed` and `DT.outlineRings` if it can be combined (arrange.js);
  `ACCEPTS`, creation in `pointerdown`/`pointerup`, handle dragging (tools.js); size fields and
  `refresh` (ui.js); data model in this file.
- **New tool:** icon in `ICON`, entry in `TOOLS`, hint in `HINTS`, key in `TOOL_KEYS` (ui.js), help
  table in `index.html`, behaviour in tools.js, manual in `README.md`.
- **New style control:** HTML in the style bar (`index.html`), handler calling `apply()` and display
  in `refresh()` (ui.js), key in `ACCEPTS` (tools.js), use it in `DT.drawShape`.

### Background sharpness (io.js)
Drawing a detailed PDF costs about the same for a small part as for a large part, so the code draws
few, large pictures and keeps them:
- `DT.bgCanvas`: the whole page, at most 300 DPI and 40 megapixels (`BASE_PIXELS`).
- `DT.bgDetails`: up to 2 sharper pictures (`DETAIL_KEEP`) of at most 48 megapixels each
  (`DETAIL_PIXELS`). Each covers the visible area plus a margin of up to one screen on every side and
  is up to 1.25 times finer than the screen needs (`DETAIL_PLANS`).
- `ensureDetail()` runs 120 ms after the view changed (`render()` reports this through
  `DT.onViewChange`). It does nothing if a kept picture covers the view with enough spare margin. If
  the view gets close to the edge of the picture, the next one is drawn in the background while the
  old one stays on screen. A running drawing is only cancelled if it no longer covers the view.
- The opened PDF page is cached in `getPdfPage()`, so pdf.js parses the file only once.
- `render.js` paints `DT.bgCanvas`, then the detail pictures, sharpest last.
- If memory becomes a problem, lower the constants. If redrawing is still too slow on real plans,
  the next step would be pdf.js in a real background worker.
- pdf.js runs on the main thread ("fake worker") because `lib/pdf.worker.min.js` is loaded as a
  normal script. This is deliberate: real workers cannot be started from `file://`.

### Export (io.js)
`exportPlan()` turns the dialog settings into pixel and page sizes, `renderExport()` draws background
and shapes into an off-screen canvas. A PDF background is rendered again at the export resolution.
Canvas size is capped at 16000 px per side and 120 megapixels; the dialog says when the resolution
was reduced. In PDFs, images above 20 megapixels are stored as JPEG, smaller ones as PNG. "Fit to
page" leaves a 10 mm margin.

### Files and dialogs
Save/Open use the browser's File System Access API (`showSaveFilePicker`, `showOpenFilePicker`), with
a download / file input fallback. The save location is asked before slow work starts, because the
browser only allows the dialog right after a click.

### Pitfalls
- No ES modules, no `fetch` of local files, no Web Workers: all three fail under `file://`.
- Buttons are blurred after every click, otherwise Space and Enter would press them again.
- Dialog Cancel buttons are `type="button"`, so Enter in a dialog means OK.
- The keyboard handler ignores keys while a dialog is open or a text field has focus.
- Lines on screen are drawn at least 1 pixel wide (`minW`); the export uses exact widths.
- Text is drawn at a 100 px font and scaled, which keeps very small text sizes exact.

---

## 10. Testing

Serve the folder (`python -m http.server 8765`, or `.claude/launch.json` in Claude Code) and drive the
page in a browser. Lessons from earlier sessions with Claude's built-in browser pane:
- The page viewport can be larger than the screenshot frame (for example 1024 px wide page, 800 px
  frame). Convert coordinates: frame = page x (frame width / `innerWidth`).
- When the browser pane is hidden, `requestAnimationFrame` stops: pdf.js rendering and redraws then
  never finish. Bring the pane to the front before testing the background.
- Synthetic `PointerEvent`s work for drawing tests after stubbing
  `DT.canvas.setPointerCapture = () => {}`. Remember that unfilled boxes can only be grabbed on
  their outline. Pass `altKey: true` to test without snapping.
- `python -m http.server` lets the browser cache scripts: after editing, reload with
  `fetch(url, {cache: 'reload'})` for each changed file, or open `index.html` under a new URL.
- Test PDFs can be made in the page with `new window.jspdf.jsPDF(...)` and loaded with
  `DT.io.importFile(new File([doc.output('blob')], 'test.pdf', {type: 'application/pdf'}))`.
- Native file dialogs cannot be automated; test the export with `DT.io.exportPlan()` and
  `DT.io.renderExport(plan, transparent)`.
- Typing while the text editor is not open triggers tool shortcuts.
- `node --check js/<file>.js` catches syntax errors before opening the browser.

---

## 11. Git and GitHub

- Remote `origin` = https://github.com/RoboDave21/drafting-tool (private), branch `main`.
- Commit and push after each finished round, with a message that says what changed for the user.
- `.gitignore` keeps `.dtool` files and PDFs/PNGs in the project root out of Git. Never commit plans.
- Git warns about LF/CRLF line endings on Windows. This is harmless.
