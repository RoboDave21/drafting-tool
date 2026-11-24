# The data model

Part of the handover notes: start at [START.md](START.md). What a `.dtool` holds: the file, coordinates, every shape
type, plans, compatibility (`DT.migrate`), what is not saved. The code rules and the files: [code.md](code.md); saving,
opening and export: [features/files-export.md](features/files-export.md).

A project file (`.dtool`) is `JSON.stringify(DT.doc)` through `DT.docForSave` (only the images and plan files a shape
uses). "undo" = part of the undo snapshot.

```
{
  app: "drafting-tool", version: 7, // set by DT.migrate; 2 textH, 3 plans, 3-5 older hatch scales, 5 hatches sized in
    // reality, 6 hatches twice as large and Auto hatch 0.1 mm at 1:100, 7 a number callout's arrowType counts (below 7 dropped)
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
    call: { kind, circleHead, lineHead }, // kind: a callout's or a height mark's (round 114); the end the number in a circle
      // and the number on a line remember, 'dot'|'filled'|'open', missing = 'dot' (round 135; the note's: toolStyles.tools.call.arrowType)
    ellipse: 'circle'|'oval', xline: 'line'|'cross', helper: 'xline'|'snappt', crop: 'rect'|'free',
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
call:  { id, type:"call", kind: 'circle'|'line'|'note'|'hsec'|'htop', // a callout; hsec / htop a height mark for a section
    // or a top view (round 114): x1, y1 the point, x2, y2 the mark (hsec: y2 = y1), text the height as typed, no arrowType;
    // form (round 122, height marks only): 'click' one piece | 'line' two ends joined by a line; missing (older files): the
    // form it shows (DT.heightForm), stored by DT.migrateShape
  x1, y1, // the tip on the object (the leader's end: a dot or an arrowhead's tip)
  x2, y2, // circle: its centre; line, note: the landing (the end of the line under the text)
  w, // note: wrap width, mm on paper (missing = DT.CALL_W 40)
  text, textH, textColor, bold, italic, underline, stroke, strokeOpacity, strokeWidth,
  arrowType, // the leader's end, 'filled'|'open'|'dot': a note's missing = filled, a number's missing = dot (round 135; in a
    // file before version 7 a number always drew a dot: DT.callArrowUpgrade drops its arrowType, also in an older clip)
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
3 to 5 and the Auto hatch widths of version 5 (`DT.hatchUpgrade`, the same look); a number callout's `arrowType` below version 7
(dropped: it drew a dot; `DT.callArrowUpgrade`); ⌀ and ∅ in texts, snap point names and pipe sizes (Ø);
the Auto sizes (`DT.syncAutoAll`; missing `autoText` / `autoLine` = 1400 / 200, an old `annoScale` deleted); missing
`grid`, `images`, `toolStyles`, `palettes`, `toolChoices` (`Object.assign(DT.newDoc(), file)` in io.js and the clean
functions). **A future format change must keep old files opening: its conversion goes into
`DT.migrate`.** What an older copy of the tool does with a newer file:
[features/files-export.md](features/files-export.md).

**Not saved:** the PC preferences in `localStorage` ([architecture.md](architecture.md), "Where a tool remembers
something"; also `dt.autoSizes`, `{ text, line }` in real mm, the standard for new drawings); selection, tool, view, the
rendered plan pictures, the measurement. The old keys (`dt.styles`, `dt.palette`, `dt.pipe` …: grep `removeItem` in
core.js) are removed at every start (their content lives in the drawing).
