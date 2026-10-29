# Drafting Tool: project notes

This file is for whoever continues the work: a later chat, another AI, or a developer.
`README.md` is the user manual. Read both before changing anything.

## Who it is for

David Grbic works in the biogas plant business and is not a programmer. He wants to test finished
versions, not follow implementation steps. He wants a tool for rough, scaled layout sketches on top
of PDF plans, later also process flow diagrams. He finds PowerPoint cumbersome because colour, line
thickness and shape changes sit in separate menus, so one-click styling is the core requirement.

## Decisions already made

| Topic | Decision |
|---|---|
| Platform | Runs in the browser from `index.html`, opened by double-click. No server, no build step, no installation. |
| Language | English user interface. |
| Libraries | Stored in `lib/` so the tool works offline: pdf.js 3.11.174 (reads PDFs), jsPDF 2.5.1 (writes PDFs). No drawing library; the canvas code is our own. |
| Code style | Plain JavaScript in classic `<script>` files (no modules, because modules do not load from `file://`). Everything hangs off one global object `DT`. |
| Collaboration | One editor at a time. Files live in OneDrive/SharePoint synced folders. Live co-editing was postponed because it needs a server. |
| Export | PNG and PDF, resolution chosen by the user. |

## Status

Version 1, the "smaller first test", was built on 2026-10-10. Tested in a Chromium browser over a local
web server: drawing, styling, typed sizes, rotation, labels, PDF import, calibration, undo, project
load, and the export rendering (pixel sizes and PDF creation).

Not yet tested by hand: opening by double-click (`file://`), the native Save/Open dialogs, drag and
drop of files, multi-page PDFs, Firefox.

### Changes after the first user test (2026-10-10)
The user tested version 1 and reported that everything works well (he did not say which of the
untested items above he tried). Added on request:
- Separate text colour (`textColor`) in a small pop-up menu behind the `A` button.
- Text size as a typed value plus a preset list.
- Proportion lock per shape (`lockAspect`), applies to typed sizes and to handle dragging.
- Text blocks can have fill and border.
- Sharp PDF background at any zoom (see "Background sharpness" below).
- Colour rows: recent colours removed, one shared own colour instead (stored in the browser under `dt.custom`).

Second round, same day. The user tested a detailed A0 plan: redrawing after every move took one to
two seconds and was irritating. Changed:
- Background sharpness reworked (large pictures with margin, look-ahead drawing, see below).
- Measuring tool (`M`): temporary distance check, kept in `DT.overlay.measure`, not part of the file.

The speed of the new background drawing was only tested with a synthetic A0 page (40,000 lines).
It still needs the user's confirmation on his real plan.

The user especially likes the "Copy style" function. Keep it.

### Third round (2026-10-29)
- Dimension tool (`D`, shape type `dim`): two points, then the position of the dimension line.
  The text is computed from the scale; own text with `<>` as placeholder for the length.
- Freehand tool (`P`, shape type `free`): smoothed, simplified point list; closes itself when it
  ends near its start. Resize and rotate change the points directly (no `rot` value).
- Panning with Space or the middle mouse button now also works in the middle of a measurement,
  calibration or dimension.

### In version 1
- Tools: select, pan, rectangle, rounded rectangle, ellipse, triangle, diamond, line, arrow, text, measure.
- Style bar: line colour, fill colour, fill transparency, line width, solid/dashed/dotted, arrowheads,
  text size, change shape form, copy style, bring to front / send to back, recent colours.
- Size fields: width, height or length, angle, in real units.
- Background: one PDF page or one image. Scale typed (1:N) or calibrated from two points.
- Move, resize (8 handles, works on rotated shapes), rotate, multi-select, marquee, copy/paste,
  duplicate, delete, nudge, undo/redo.
- Save/open `.dtool`, export PNG/PDF.

### Planned next (agreed with the user)
1. Grouping, alignment and distribution.
2. Grid and snapping (to grid, to shape corners, edges and centres). Snapping matters most for
   dimension points, which are placed by eye today.
3. Version 2: template library for the user's machines, layers.
4. Version 3: process flow diagrams with connectors that stay attached to shapes.

### Ideas and known gaps (not yet agreed)
- Vector PDF export (today the page is one raster image).
- Text: bold, alignment.
- A saved set of own colours per drawing, if one own colour turns out to be too few.
- Resize and rotate for several selected shapes at once.
- Freehand and polygon tools, images as shapes, paste screenshots from the clipboard.
- Background transparency slider; more than one background page.
- Autosave / crash recovery.
- Per-handle resize cursors.

## Files

| File | Content |
|---|---|
| `index.html` | Page layout: top bar, style bar, toolbar, canvas, dialogs. Loads all scripts in order. |
| `css/style.css` | All styling. |
| `js/core.js` | Global `DT`, document model, undo history, geometry, hit testing, unit conversion. |
| `js/render.js` | Drawing of shapes (`DT.drawShape`, shared by screen and export), selection handles, zoom and fit. |
| `js/tools.js` | Mouse handling on the canvas, text editing, edit commands (copy, paste, delete, order). |
| `js/ui.js` | Builds toolbar and style bar, `DT.ui.refresh()`, scale and calibration dialogs, keyboard shortcuts. |
| `js/io.js` | New/open/save, background import, export dialog and rendering, app start. |
| `lib/` | Third-party libraries, unchanged. |
| `.claude/launch.json` | Only for testing with Claude: starts `python -m http.server 8765`. |

## Data model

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
  shapes: [ ... ]          // drawing order, last is on top
}
```

**Coordinates.** One world unit is one millimetre on paper. A PDF page keeps its paper size, so an A3
plan is 420 x 297 units. Real size = world size x `mmPerUnit`. Line widths are in paper mm, text size
in points on paper, so the export looks like the screen.

**Shapes.**
```
box:  { id, type:"box", kind:"rect"|"round"|"ellipse"|"triangle"|"diamond",
        x, y,            // centre
        w, h, rot,       // rot in degrees, clockwise
        stroke, strokeWidth, dash:"solid"|"dash"|"dot",
        fill, fillOpacity, fontSize, textColor, text,   // colours are "#rrggbb" or "none"
        lockAspect }     // optional, true keeps w:h fixed
line: { id, type:"line", x1, y1, x2, y2, stroke, strokeWidth, dash, arrowStart, arrowEnd }
text: { id, type:"text", x, y, rot, text, textColor, fontSize,   // x,y = centre; size is measured
        stroke, strokeWidth, dash, fill, fillOpacity }           // border and background
dim:  { id, type:"dim", x1, y1, x2, y2,   // the two measured points
        offset,          // sideways distance of the dimension line, signed, along the left normal
        text,            // "" = length only; otherwise "<>" is replaced by the length
        stroke, strokeWidth, fill, fillOpacity,   // fill = background behind the text
        fontSize, textColor }
free: { id, type:"free", pts:[[x,y], ...], closed, stroke, strokeWidth, dash,
        fill, fillOpacity, lockAspect }  // fill only shows when closed
```

Files saved before `textColor` existed stored the text colour of text blocks in `stroke`.
`DT.migrate` (core.js) converts them when a file is opened.

## How the code works

- **State** is in `DT`: `DT.doc`, `DT.sel` (Set of ids), `DT.tool`, `DT.view` (zoom, ox, oy),
  `DT.style` (style for the next shape), `DT.bgCanvas` (rendered background, not saved).
- **After every finished change call `DT.commit()`**. It stores an undo snapshot (shapes, scale, unit;
  not the background), marks the file as changed and redraws. For changes that should not create an
  undo step (while dragging), call `DT.refresh()`.
- **Styling** goes through `apply(patch)` in `ui.js`: it updates `DT.style` and calls
  `DT.applyTo(shape, patch)` for each selected shape. `DT.applyTo` skips values that do not fit the
  shape type.
- **Adding a new box form**: add it to `DT.KINDS` (core.js), `DT.localPoly` (core.js, for clicking),
  `boxPath` (render.js, for drawing), `ICON` and `TOOLS` (ui.js).
- **Adding a new shape type**: extend `DT.aabb`, `DT.hit`, `DT.size`, `DT.moveFrom` (core.js),
  `DT.drawShape`, `DT.handles` and `drawSelection` (render.js), `ACCEPTS` (which style values it
  takes), creation and handle dragging (tools.js), `refresh` and the size fields (ui.js).
- **Dimensions**: `DT.dimGeom` (core.js) gives the dimension line, `DT.dimLabel` the text position
  (kept readable, never upside down), `DT.dimText` the text. Creation runs through `dimJob` in tools.js.
- **Freehand**: points are recorded every 1.5 screen pixels (using coalesced pointer events), then
  thinned with `simplify()` and drawn as quadratic curves through the midpoints (`drawFree`).
- **Export** (`io.js`): `exportPlan()` turns the dialog settings into pixel and page sizes,
  `renderExport()` draws background and shapes into an off-screen canvas. A PDF background is rendered
  again at the export resolution. Canvas size is capped at 16000 px per side and 120 megapixels.
- **Background sharpness** (`io.js`). Drawing a detailed PDF costs about the same for a small part
  as for a large part, so the code draws few, large pictures and keeps them:
  - `DT.bgCanvas`: the whole page, at most 300 DPI and 40 megapixels (`BASE_PIXELS`).
  - `DT.bgDetails`: up to 2 sharper pictures (`DETAIL_KEEP`) of at most 48 megapixels each
    (`DETAIL_PIXELS`). Each covers the visible area plus a margin of up to one screen on every side
    and is up to 1.25 times finer than the screen needs (`DETAIL_PLANS`).
  - `ensureDetail()` runs 120 ms after the view changed (`render()` reports this through
    `DT.onViewChange`). It does nothing if a kept picture covers the view with enough spare margin.
    If the view gets close to the edge of the picture, the next one is drawn in the background while
    the old one stays on screen. A running drawing is only cancelled if it no longer covers the view.
  - `render.js` paints `DT.bgCanvas` and then the detail pictures, sharpest last.
  - If memory becomes a problem, lower the three constants. If redrawing is still too slow on real
    plans, the next step would be to load pdf.js in a real background worker.
- **pdf.js** runs on the main thread ("fake worker") because `lib/pdf.worker.min.js` is loaded as a
  normal script. This is deliberate: real workers cannot be started from `file://`.

## Testing

Start a local server in the project folder and open `http://localhost:8765`:

```bash
python -m http.server 8765
```

`DT.io.exportPlan()` and `DT.io.renderExport(plan, transparent)` are exposed so the export can be
checked from the browser console without the save dialog.
