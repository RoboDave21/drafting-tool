# Snapping

Part of the handover notes: start at [START.md](../START.md). This file holds snapping and the grid, snap points (tool S),
the extension guide, the direction guides while drawing, snapping along Shift directions and crossings.

Related: construction lines (also snap targets) in [drawing-tools.md](drawing-tools.md); middle grips in
[modify.md](modify.md); Space = repeat in [ui-bars-keys.md](ui-bars-keys.md).

## Features

- **Snapping** is on by default (the `Snap` toggle in the top bar, remembered on the PC); Alt places freely. Snaps to corners,
  edge middles, centres, line and dimension end points, open freehand ends, real corners of combined shapes, crossings of two
  outlines (a square-with-X mark), the outlines of shapes and the page frame (marks in pink); else x and y separately in line
  with such points (a dashed guide line); else to the grid if shown. Snap radius 8 screen px. The zero point is a snap point
  while the axes are shown.
- **Construction lines:** their first points, the lines themselves, and their crossings with each other and with shape
  outlines in view.
- **Snap points** (tool S): stronger than all other points (12 px instead of 8, and first); a moved object snaps by its own
  snap points too; a ring mark with the point's name.
- **Used by:** shape and line drawing, text placement, callouts, dimension points, measure, calibration, end point and handle
  dragging, Edit points, middle grips, Resize, Rotate by reference, Resize by a factor, Pick centre of arrays, moving (points
  of the moved shapes snap to points of others, then guides, then the grid via the top left corner of the selection). Not for
  freehand drawing and rotation by handle.
- **Hover** with a drawing tool shows where the first point would snap.
- **Along a held direction (Shift):** the 15° steps still snap: the point slides along the held line and stops on a target
  point lying on it, where the line crosses an outline, or level with a point (a guide shows it).
- **The extension guide:** while an end point of a line or a point in Edit points is dragged, the point locks onto the endless
  line through the piece's fixed end and where the dragged end was (the normal pink dashed guide, drawn past both ends);
  along it the same stops as with Shift; near two extensions their crossing.
- **Direction guides while drawing:** polylines and pipes from the second piece on, lines, arrows, conveyors, callouts and the
  first piece of a polyline or pipe that start on a line, polyline, pipe, conveyor or construction line, and construction
  lines whose first point lies on one, get endless guides through the last point: `90°`, `straight on`, `horizontal`,
  `vertical`, each named in small pink text beyond the guide's end; a conveyor gives its own direction (`straight on` along
  it, `90°` across). Rotate by reference gets the same guides from its turning point (`straight on` = no turn). The second
  point of a callout, a dimension, a measurement and a bent line always gets `horizontal` and `vertical` from the first
  (plus `straight on` and `90°` when the first lies on one of those objects). In Edit points a dragged point gets `90°` (to
  the neighbour's other piece), `horizontal` and `vertical` from each neighbour that stays, after the neighbours' extensions. A typed length
  goes along the guide the mouse is on; Shift and Alt switch the guides off.
- **Grid:** real-size spacing (saved in the drawing), drawn through the zero point; grid snapping only while the grid is shown.

## Decisions

| Topic | Decision |
|---|---|
| What snaps (round 5; round 30d, his wish with a screenshot of AutoCAD's object snap list; his rule: only what makes sketching faster, no AutoCAD replica) | On by default, Alt = place freely; no list of snap kinds and no settings menu (everything stays on, Alt is the one way out: the AI's advice, accepted). Two additions from AutoCAD's list: (1) **along a held direction**: `DT.snapAlong(a, b, exclude, free, ext)` (snap.js) slides the point along the line from a and stops, within 8 px of the mouse, first on a target point lying on the line (within half a pixel: corners, ends, crossings, snap points), else where the line crosses an outline piece, else level with a point (horizontal or vertical through it, shown as a guide); tools.js `snapAngle(a, b, exclude)` calls it for every Shift use, points.js for Shift on points and handles; and `DT.snapPoint` takes the crossing of a guide and an outline when both are within reach (16 px), with the guide kept (his report: in Edit points the guide disappeared near an outline, so the point jumped to the nearest spot instead of straight below). (2) **crossings**: where two outline pieces cross within reach of the mouse (only the pieces near it are tested, at most 400; pieces that share an end give none), kind `cross`, in the same nearest-point test as corners, ends, midpoints and centres; mark: a square with an X. Circles and curves cross as their snap polygons (40 pieces for an ellipse). Not done (advised later at most): perpendicular, tangent, parallel; moving whole shapes with Shift does not stop on outlines. |
| Snap points (round 23, his wish: "place a point or small cross on an object, group it with that object, and get a snap point there", e.g. the entry of a tank; the look and details the AI's) | A shape type `snap` `{ x, y, name }`, so selecting, moving, copying, deleting, locking, grouping (Ctrl+G), X / Y, mirror, turning and resizing with a group, arrays, Undo, saving, tabs and backups work as for other objects. **Tool** `snappt`, key **S**, in the Helpers panel of the left toolbar since round 84 (before a button after the construction lines). One click places a point where it snapped (Alt free); the tool stays (like dimensions); the new point is selected, and Esc keeps it selected (so Shift + click the object and Ctrl+G group them; no automatic grouping with the object under it, which would be wrong on shared corners and plans). **Look** (`DT.SNAP_R` 6 px, `DT.SNAP_COLOR` `#c026d3`, fuchsia: not in his palette, not the red of construction lines or the blue of the selection): a cross in a circle with a white edge, the same size at every zoom, drawn in screen space above the shapes (render-marks.js `drawSnapPts`), its name beside it in 13 px (his wish: legible; the size of the bars' words, it was 11), its size, start and base line on whole screen pixels (13 / 16 / 20 screen px at 100 / 125 / 150 %); selected ones blue; no frame or handles. Screen only: `DT.drawShape` skips it (PNG, PDF), `contentBounds` (Fit, export areas) leaves it out. Click: within its mark, so on top of a shape it wins at that spot. **Name:** double-click or right-click → `Name…` (`dlgSnapName`, max 40 characters, empty = none, one undo step); shown beside the mark and, the same size, in a small dark box (24 px high, on whole screen pixels) while snapping to it. W, H and the angle are greyed; X / Y move it. **Snapping:** `DT.snapPoint` first looks for a snap point within `STRONG` 12 px (others 8 px), so it wins over a nearer corner; `DT.snapMove` puts the moved objects' snap points first and prefers any pair with a snap point within 12 px, so a grouped tank drops with its entry onto a pipe end. **Polar arrays:** OK makes a snap point at the centre (no name, his wish: "it's clear what it is"), a member of the array group with `arr: -1`, never copied as an item; `Edit array…` places it at the new centre; Ungroup deletes it (his wish); grouping the array with other objects keeps it as a plain snap point of the new group. Rectangular arrays get none. No switch to show / hide snap points. |
| Extension guide (round 32, AutoCAD's "extension", his wish; details the AI's) | While an end point is dragged and the mouse is within 8 px of the endless line through the piece's fixed end and where the dragged end was, the point locks onto that line: `DT.snapPoint(p, exclude, ext)` with `ext = [{ a: fixed end, b: old place }]` (snap.js `onExt`). Order: snap points and points / crossings near the mouse first, then the extension, then outlines, x / y guides, grid. Along the extension it still stops (`DT.snapAlong`) on target points, outline crossings or level with a point; near two extensions it takes their crossing (for an inner point of a polyline that is its old place). The guide (`extGuide`) runs from the new point past the old place to 24 px beyond the farther of the two. **Where:** Select's end handles of straight lines, arrows and (round 78) dimensions (not bent lines; `drag.ext` in `downSelect`); a conveyor's end (its own axis); Edit points for the grabbed point: each neighbour that stays put and is joined by a straight piece (pipes always) offers its line (`nodeDrag` `ext`). **Shift:** unchanged, plus the other neighbour's extension as a stop. Alt: off. |
| Direction guides while drawing (round 44, his wish; round 44b for construction lines; round 57 from conveyors; round 59 for Rotate by reference; round 64 for callouts; round 78 for dimensions, measuring, bent lines and Edit points) | **Polylines and pipes:** from the second piece on, the last placed point offers four endless lines: 90° to the last piece (both sides), straight on (its direction; for a curved last piece the tangent at its end), horizontal and vertical. **Lines, arrows, conveyors, callouts, the first piece of a polyline or pipe, the direction point of a construction line:** when the start point lies on a line, a polyline or pipe piece, a conveyor or a construction line (within half a pixel; a pipe counts with its outlines and centre line, a conveyor with its outline and centre line, a point where two pieces meet offers both), the same lines for each such piece through the start; a conveyor always gives its own direction (`straight on` along it, `90°` across), not the edge the point lies on; a start elsewhere gets none (the x / y guides as before). tools.js `drawGuides()` builds them as `ext` entries `{ a, b, dir: true, label }` for `DT.snapPoint` (`snapDraw`), so the order is the extension guide's: snap points and points / crossings near the mouse first, then the guides (within 8 px), then outlines, x / y guides, grid; along a guide `DT.snapAlong` stops on points lying on it, outline crossings, and level with points. Lines in the same direction appear once (the relative name wins: a horizontal last piece gives `straight on` and `90°`, not `horizontal` / `vertical`). **Look:** the normal pink dashed guide from the last point through the new point to 40 px beyond it, and its name 11 px in the guide pink with a white edge just beyond its end (render-marks.js `drawSnap`). Typed values: a typed length goes along the guide the mouse is on, a typed angle decides alone. Shift (15° steps) unchanged, Alt and Snap off: no guides. `snapAlong`'s "level with a point" uses the whole level line (`crossLines`). **Round 78 (his answers A1, A2 of 2026-11-07: "Yes, everywhere", "Yes"):** the second point of a dimension, a measurement and a bent line (`drawGuides`, `dimJob` stage 1 / `measA`) gets `guideSet(first, piecesAt(first), 'straight on')`, the callout's rule: horizontal and vertical always, straight on and 90° when the first point lies on a line, polyline, pipe, conveyor or construction line (the AI's choice: a dimension or measurement started in the open is most often wanted exactly level or upright; the line tool keeps its rule, guides only when started on an object); the bend point and the dimension line's offset unchanged. **Edit points** (points.js `nodeDrag`, `guides`): from each neighbour that stays, `guideSet(neighbour, dir, null)` (label null = no straight-on line: only `90°` to the neighbour's other piece, when that piece stays put, its tangent there for a curve; `horizontal`, `vertical`); a guide on the same line as that neighbour's extension is left out. **Priority** (snap.js `onExt`, the AI's rule): within reach of an extension and a direction guide, their crossing when it is within reach (as for two extensions), else the extension even when the direction guide is nearer; Shift keeps only the extensions as stops, Alt off. Not done: guides from other points than the last (for example back to the first point to close a rectangle), guides for other tools. |

## How the code works

`DT.snapGeom(shape)` lists a shape's snap points (kind `corner`, `mid`, `center`, `end`, `snap`) and outline pieces (also
for pipes, conveyors, callouts, rounded polygons and clouds). `DT.snapTargets(excludeIds)` collects them for shapes in view
plus the page frame, the construction lines, their crossings and `DT.xlineFirst`. `DT.snapPoint(p, exclude, ext)` snaps one
point (snap points, then points and crossings, then the extension and direction guides, then outlines, then x / y guides,
then the grid) and sets `DT.overlay.snap = { mark: {x, y, k}, guides: [[x1, y1, x2, y2, label]] }`, which render-marks.js draws.
`DT.snapMove(drag, dx, dy, fixed)` snaps a moving selection; it caches targets and the moved points in the drag object.
`DT.snapAlong` is the Shift and guide stepping; `DT.snapExtra` (set by points.js) adds a shape's own staying points while
its points are dragged. Snap radius `RADIUS` = 8 screen px, `STRONG` = 12 for snap points. Targets are recomputed on every
mouse move for single points (fine for hundreds of shapes; cache them if large drawings get slow).

### Functions of these features
- **snap.js:** `snapOn`, `setSnap`, `gridShown`, `gridStep`, `snapGeom`, `snapTargets`, `snapPoint`, `snapMove`,
  `snapAlong`, private `segsNear`, `cross(a, b, c, d, seg)`, `crossings(segs, p, r)`, `crossLines`, `extGuide`, `onExt`.
- **snap points:** core-geom.js `SNAP_R`, `SNAP_COLOR`, the `snap` branches of `size`, `aabb`, `hit`, `rotateShape` (no angle),
  `contentBounds` (left out); render-marks.js `drawSnapPts` (after the construction lines, from the drawn list so array previews
  show theirs), `snapMark`, `snapName`, the `snap` mark in `drawSnap`; tools.js the tool `snappt` (pointerdown),
  `ACCEPTS.snap = []`, the double-click name; arrange.js `mirrorShape` (only the place); array.js `member`, the centre point
  in `ok`; ui-icons.js `ICON.snappt`, ui-bars.js `TOOLS`, `HINTS`, ui-keys.js `TOOL_KEYS.s`, ui-dialogs.js `nameSnap` (`DT.ui.nameSnap`,
  dialog `dlgSnapName`),
  `Name…` in the right-click menu.
- **direction guides:** tools-guides.js `GUIDE_TYPES` (line, poly, conv), `guideMemo`, `guideSet(p, dirs, label)`, `piecesAt(p)`
  (also `DT.doc.xlines`; a conveyor gives its axis direction once); tools.js `lastDir()`, `drawGuides()`, `snapDraw(e, wp)` (the
  polyline / pipe rubber band and clicks, the second point of lines, arrows, conveyors, callouts, dimensions, measurements
  and bent lines, the construction line's second point); points.js `nodeDrag` (`guides`); render-marks.js `drawSnap` (the names).
