# Architecture: shared systems, the tool capability matrix, conventions

Part of the handover notes: start at [START.md](START.md). Read this before building a new tool, a new capability of a tool,
or anything several tools share. It says which systems the tools share (use them, do not build a second one), what each
drawing tool can do (the matrix), and the checklist a new tool or capability goes through. Built in round 71 from the code
(the findings and the reasoning: [history/rounds-68-90.md](history/rounds-68-90.md), round 71). The file layout,
data model and recipes are in [code.md](code.md); this file does not repeat them.

## The shared systems

Names are functions in the code (line numbers drift; search for the name). "Users" are confirmed in the code (round 71).

| System | What it does | Where (entry) | Users | Rule |
|---|---|---|---|---|
| Snapping | Snaps one point: snap points, points / crossings, guides, outlines, x / y guides, grid; draws the mark through `DT.overlay.snap` | snap.js `DT.snapPoint(p, exclude, ext)`; candidates of each kind `DT.snapGeom(s)`; `snapTargets`, `snapMove` (moving), `snapAlong` (along Shift or a guide) | every tool in `SNAP_TOOLS` (tools-base.js `snapPt` / `snapDraw`), handles in Select, moving (`snapMove`), Edit points and middle grips (points.js), Offset (trim.js), Pick centre (array.js), free crop (picedit.js) | Every point placed or dragged snaps through `DT.snapPoint`; Snap off or Alt = free. A new object kind lists its points and outline in `DT.snapGeom`. |
| Direction guides while drawing | Endless guides `90°`, `straight on`, `horizontal`, `vertical` through the start or last point | built in tools-guides.js `guideSet` (the guide lines through a point), `piecesAt` (the directions there), `GUIDE_TYPES` (shared with tools.js through `DT.toolsShared`); which tool gets them: tools-base.js `drawGuides` (per tool!), plus Rotate by reference and a callout's text end, and points.js `nodeDrag` (Edit points, round 78); snapped in snap.js `onExt` (an extension before a direction guide); drawn by render-marks.js `drawSnap` (the names) | line, arrow, conveyor, polyline, pipe, construction line, callout, dimension, measuring, bent line (round 78), Rotate by reference, dragging a callout's text end, Edit points (from the neighbours, round 78) | A new tool that places a second point after a first is added to `drawGuides` only after David says so (matrix column "Dir"). |
| Extension guide | A dragged end locks onto the line of its piece | the `ext` list of `DT.snapPoint`; tools.js `downSelect` (`S.drag.ext`), points.js `nodeDrag` | end handles of straight lines, arrows, conveyors, dimensions (round 78); Edit points | |
| Shift = 15° | Steps from the start point, still snapping along | tools-base.js `snapAngle` (calls `snapAlong`); own copies in points.js and picedit.js | all two-point tools, polyline / pipe pieces, Edit points | |
| Click or drag (round 101) | A press shorter than `DT.CLICK_MS` (250 ms) is a click however far the mouse moved; a longer press moved over px is a drag | tools-base.js `isDrag(d, sp, px)` (the press time from a capturing `pointerdown`) | the release of every two-click tool in tools.js: `draw` (box forms, circle, line, arrow, conveyor), `plpt`, `xpt`, `dimpt`, `measure`, `callpt`, `calib`, `real`, `rotpt`, `exwin` | A new tool placed with two clicks or a drag asks `isDrag` when the button comes up; never its own distance check. |
| Typed values at the mouse | Boxes on the shape: W / H, Ø, L / ∠, ∠, factor, length, radius (round 80); digits start typing, Tab, Enter, Backspace | tools-typein.js `DT.typeIn` (`tiKind`, `tiState`, `typedVal`, `boxEnd`, `lineEnd`), `DT.placeTypeIn` (render.js calls it every frame); values `DT.parseLen` / `parseAngle` / `calc` | box forms, circle, line, arrow, conveyor, polyline, pipe, construction line, Rotate by reference, Resize by a factor, Resize with two points (`real`, round 80), a bent line's radius (`radius`, drawing and the clicked middle dot, round 80); **own boxes** with the same look: Offset (trim.js `#offsetIn`), the middle grip (points.js `DT.segType`, `#segIn`) | A new typed value is a kind in `tiKind` and `placeTypeIn`; values always through `DT.parseLen` (units, calculations). |
| Number fields | Steps, wheel, typing, Esc | ui-fields.js `stepper(el, spec)`, `nextValue`, the click-selects-all list | every bar field, panel fields (conveyor width / height), the Array panel, dialogs; the colour picker has its own (`FIELDS`) | [design/fields.md](design/fields.md): every field follows it and is in its inventory. |
| Hover panels | Tool options next to the tool, one at a time | ui-popups.js `hoverPanel(btn, pop, set, can)`; ui-panels.js `panelTool` (a pick with nothing matching selected takes the tool) | freehand, dimension, cloud, arrow, circle / oval, rectangle, polygons, pipe, conveyor, callout, Helpers (construction line, cross, snap point); Crop | Options change the selected objects of that kind, else the next ones. Never own mouse handlers. |
| Click menus | Menus behind bar buttons | ui-popups.js `popup`, `closePops` | the style bar's menus | |
| Right-click menu | Edit entries, then entries of the clicked kind | tools.js canvas `contextmenu` (`MENU_TOOLS`, the busy checks); ui-popups.js `contextMenu`, `menu(x, y, items)`, submenus `shapeSub`, `bendSub`, `convArrowSub` | all objects; Edit points has its own (`DT.points.menu`) | Entries of a kind are shown only when such an object is selected; greyed when locked. Entries list: [features/ui-bars-keys.md](features/ui-bars-keys.md). |
| Live preview on hover | The real result while the mouse rests on an entry | preview.js `DT.preview.attach(btn, fn, arg)`, `simulate`; render.js `drawGhosts` | Align, Distribute, the Combine options, Join lines (bar and right-click); round 79: the order and Mirror buttons, right-click `Shape ▸` forms, Remove fill / hatch, Reverse direction, Make pipe, a conveyor's `Arrows ▸` and label (round 82: a pipe's label too, one shared `labelItem`), Apply this style to all (`attach(btn, run, key, touches)`) | [design/guidelines.md](design/guidelines.md): a one-step entry gets one (David, 2026-11-07, A4: "Yes, all of them"; done in round 79). |
| Pixel placing | Sharp at 100 / 125 / 150 %; the even room (round 129) | ui-pixels.js `snapIcons`, `placeOnPixels` (an icon by its picture, drawn for the scaling by js/drafting-icons.js), `fitToolbar`, `evenPills`; ui-room.js `evenRoom` (`ROOM_SEL`) | every control with the existing classes | [design/sharp.md](design/sharp.md). |
| Cut / Extend / Offset geometry | Exact pieces, crossings, growth, parallel copies | trimgeom.js `DT.geom` (`chainOf`, `cutAway`, `extendable`, `extend`, `offsettable`, `offset`, `distTo`); trim.js `cuttable` | Cut, Extend, Offset | A new kind: decide Cut / Extend / Offset with David, then add it to `chainOf` and the three tests. |
| Edit points, middle grips | Points, handles, adding, removing; a piece moved sideways | core-poly.js `DT.toPoly`, `DT.EDITABLE`, `DT.canEditPoints`; points.js `DT.points.*`, `DT.segGrips`, `DT.segStart`, `DT.segMove`, `DT.segType` | boxes, lines, freehand, combined, free shapes, pipes, a free crop outline; grips on open polylines and pipes | |
| Selection, hit testing | What is under the mouse, handles, groups, the pick order | core-geom.js `DT.hit`, `DT.aabb`; render-marks.js `DT.handles`, `DT.multiHandles`, the marks `DT.drawBar` (side handles and middle grips) and `DT.drawSquare` (corners, round 85); tools-base.js `pick` (5 px), tools.js `downSelect` (handles 8 px); arrange.js `DT.groupOf`, `expandGroups`, `notePick`, `styleSource` | Select, right-click, Copy style; Cut / Offset pick their own (trim.js `lineAt`, `offTarget`) | |
| Tool memories, the style shown | Each tool's style per drawing; with nothing selected the bars show the last tool's | core.js `DT.STYLE_TOOLS`, `STYLE_SHARE`, `styleMemoryOf`, `toolStyle(t)`, `DT.style` (getter), `lastStyleTool`, `defaultStyle`; tools-style-keys.js `rememberStyle`, `styleToolOf`, `withShadow`; ui.js `apply(patch)` | every drawing tool in `STYLE_TOOLS` | The choices for the next object are in the drawing too (round 77, the next row). The rule for new work: "Where a tool remembers something" below. |
| Tool choices (round 77) | What each tool offers next, per drawing: the pipe, the conveyor panel, the callout kind and the numbers' ends (round 135), Circle / Oval, the construction line kind, the helper the Helpers button shows (round 84), the crop form, the shape buttons' forms, Offset's distance, the hatch's own colour, a picture's line colour | core.js `DT.toolChoices()`, `newToolChoices`, `cleanToolChoices` (from `DT.migrate`), `choice(k)` / `setChoice(k, v, quiet)`; the accessor objects `DT.pipeStyle`, `convStyle`, `callStyle` | pipe, conveyor, callout, circle / oval, construction line, Helpers, rectangle and polygon buttons, Crop, Offset, Hatch, Lines of pictures | A new memory gets an entry here (standard, clean, accessor), never a `localStorage` key. |
| What an object takes | Style keys per kind, the value it is drawn with | tools-style-keys.js `ACCEPTS`, `DT.accepts`, `DT.drawnStyle`, `DRAWN`, `DT.applyTo` | the bars, Copy style, tool memories | A new style key: the recipe in [code.md](code.md). |
| Auto sizes (rounds 75, 89) | Text and lines a fixed size in the plant (the drawing's `autoText` / `autoLine`, set in the scale dialog, a new drawing the PC standard; out of the box 1.4 m, 0.2 m), on paper through the drawing scale; pipes and conveyors their own real-size Auto width | core.js `DT.autoTextReal`, `DT.autoLineReal`, `DT.autoTextH`, `DT.autoLineW`, `DT.autoStandard`, `DT.syncAuto` / `DT.syncAutoAll` (run by `DT.commit` and `DT.migrate`), `DT.autoFromStyle` (from `withShadow`); the flags `autoW`, `textAuto` in `ACCEPTS`, `BRUSH_KEYS`, `KEEP`, every tool memory | every object with a line width or a text height; the Width pill, the text list, the scale dialog | A new kind with a width or a text: its type in core.js `AUTO_W` / `AUTO_T`, its maker gives `strokeWidth` / `textH` and goes through `withShadow`; never compute an Auto size elsewhere. |
| Copy style, all of one kind | Pick, then give; a style onto all of a kind | tools-style-keys.js `BRUSH_KEYS`, `styleOf`, `KIND_NAMES`, `DT.kindOf`, `selectKind`, `styleToKind`; tools.js `DT.startBrush`, tool `brush`, `brushHoverAt` (`DT.brushHover`, the blue outline Offset reuses) | every object with a style | |
| Space = repeat | The last tool or command again | ui-keys.js `REPEAT_TOOLS`, the `DT.setTool` wrapper, `repeatable(fn, name)`, `DT.remember`; `spaceTap` waits while `DT.midAction()` (tools-pline.js) | every drawing tool, Cut / Extend / Offset, Edit points, Copy style, Rotate, Resize, Join, Group, Mirror, Combine, Align, Array | |
| Esc | Back one step or to Select | ui-keys.js keydown: the owners first (Array panel, `segType`, `typeIn`, `picEdit`, `trim`), then Esc = `DT.setTool('select')` with the keep-the-selection list; tools.js `DT.setTool` drops every tool state and puts Rotate / Resize back | every tool | A new tool says what Esc does at each step (matrix column "Esc"). |
| Undo steps | One step per finished change | core.js `DT.commit()`; `DT.refresh()` while dragging; tools that take Undo while busy: polyline, Rotate, Resize, middle grip, Array | everything | [code.md](code.md), "Rules". |
| Plan or Object (round 81) | Every picture and PDF page has a role: `DT.isPlan` (the role), `DT.isPic` (the geometry), `DT.isPdfPlan` (a PDF page in either role) | plan.js `useAsPlan`, `useAsObject`, `canBePlan`, `canBeObject`, `picName`, `plansFirst` (by role); io.js `DT.importFile` (empty drawing → Plan, else Object); render-shapes.js `DT.drawShape` → `drawPlan` for a PDF page Object; io.js exports → `DT.drawPlanExport` at its place | Import, drop, Ctrl+V, Greenshot, the right-click menu, the scissors, the exports | Ask "is it a plan?" with `DT.isPlan` (the role), "how is it drawn?" with `s.type` (`'plan'` = through plan.js, also as an Object); never `s.type === 'plan'` for the role. |
| Save, open, old files | The file, conversions | io.js; core.js `DT.migrate`, `DT.migrateShape` (also on paste) | | A format change: its conversion in `DT.migrate`. |
| PNG / PDF | One drawing function for screen and export | render-shapes.js `DT.drawShape`; pdfvector.js `DT.pdfCanvas` | every object; screen only: snap points, construction lines, the pipe centre line, measuring | |
| Pointers | Own mouse pointers, sharp at every scaling | tools-pointers.js `cursorSvg`, `cursorCss`, `rotateCursor`, `resizeCursor`; also used by trim.js, picedit.js | | [design/pointers.md](design/pointers.md). |
| Keys and the shortcuts window | Tool keys, the toolbar, the list | ui-keys.js `TOOL_KEYS`; ui-bars.js `TOOLS`, `HINTS`; help.js `CATS` | | Every new key gets a row in `CATS`. |
| Tooltips (round 83) | The tip of every control in the app's own look, its keyboard shortcut as key caps | ui-tips.js `DT.tips` (moves every `title` into `data-title`, so the browser shows none; `show`, `hide`); help.js `DT.help.keysFor(el)` (a row of `CATS` names its control, `r[4]`); `DT.tips.hide()` from ui-popups.js `popup`, `hpShow`, `placePop` and colorpick.js `open` | every control with a tip: the bars, the toolbar, menus, panels, fields, pills, dialogs, tabs | A tip is written as always (`title="…"` in index.html, `el.title = …` in the code; `el.title` reads it back). Never the browser's tip, never a second tooltip. A control with a shortcut: its selector in its row of `CATS` (no key in brackets in its text). A new kind of menu or panel calls `DT.tips.hide()` when it opens (a hover panel: `hide(btn)`, so its own button's tip waits on and then stands above or below the button, never over the panel; `hoverPanel` already does this). A control inside an open `.pop` gets its tip beside that panel by itself; no tip lies over the left toolbar (`show` moves it right of it); a new control gets a tip only by the rule in the guidelines (an empty `title` = none). Look and timing: [design/guidelines.md](design/guidelines.md), "Tooltips". |
| Motion (round 87) | Subtle, uniform animations: colours of hover and press, menus and panels fading in, the sliding pill | css/style.css, section "motion" (the tokens `--motion-fast`, `--motion-base`, `--motion-ease`, `--motion-rise`; `.pop.open`, `#tip.show`, `dialog[open]`, the colour transitions); ui-motion.js `DT.motion` (`ms`, `still`, `rect`, `pause`; the sliding pill: a `MutationObserver` on the `active` class of every `.seg` option); `.now` on a panel or tip that shows at once (ui-popups.js `hpShow`, ui-tips.js `show`) | every `.pop`, every button and field, every switch track, the tips and dialogs | Timings only from the tokens. Closing instant. Never on the canvas, never a change of size or place. Code that measures inside a menu or panel takes `DT.motion.rect(el)` (or wraps it in `DT.motion.still`), so a rising menu is measured at rest. Look: [design/guidelines.md](design/guidelines.md), "Motion". |
| Delegated tools | A tool with its own file takes the mouse and keys through one object | `DT.trim`, `DT.points`, `DT.picEdit`, `DT.array`: `owns`, `down`, `move`, `up`, `key`, `leave`, `menu`, `busy`, `reset`, `draw` | Cut / Extend / Offset, Edit points, free crop and picking, Array | The pattern for new tools and for the split of tools.js (round 73 onwards). |
| The clean drawing (round 136) | The drawing as an export shows it, on a screen: no helpers, marks or previews | render.js `DT.drawClean(c, W, H, dpr, view)`, `drawList`, `R.clean`, a shadow store per window | the presentation window (js/present.js) | A new screen-only helper drawn inside `DT.drawShape` checks `!R.clean` as well as `R.onScreen` |
| Test drawing builders | One object of every kind, by code | tests/render/drawing.js; tests/text-menu/run.js | the render test, the Text menu test | A new object kind gets an object there. |

## The capability matrix of the drawing tools

Confirmed in the code (round 71). In two halves so it fits a screen; the rows are the same.
**y** yes, **–** does not apply, **no·I** no on purpose (note), **no·G** a gap (questions A1 to A8 of round 71, all
answered by David on 2026-11-07; **→ R*nn*** the round of [open-items.md](open-items.md) "Planned next" that closes it;
A1 to A3 closed by round 78, marked **(R78)**; A5, A6, A8 closed by round 80, **(R80)**). Esc: **Sel** back to Select, nothing
selected; **Sel+** back to Select, the new object stays selected; **back** everything as before.

**While drawing** (Snp snapping, Grd grid, Ext extension guide when its end is dragged later, Dir direction guides, Typ typed
values, Sh Shift, Alt no snap, Spc Space repeats, Stay the tool stays after one, Mem per-drawing memory, Pnl own hover panel,
Key in the shortcuts window):

| Tool | Snp | Grd | Ext | Dir | Typ | Sh | Alt | Spc | Esc | Stay | Mem | Pnl | Key |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Select (V) | y (moving) | y | – | – | – | y (x or y) | y | – | clears | – | – | – | y |
| Rectangle, rounded | y | y | – | – | W H | square | y | y | Sel | no | y (shared) | y | y |
| Polygons (6 forms) | y | y | – | – | W H | equal sides | y | y | Sel | no | y (shared) | y | no key·I1 |
| Circle / oval | y | y | – | – | Ø / W H | oval / circle | y | y | Sel | no | y (Circle / Oval too, R77) | y | y |
| Cloud | y | y | – | – | W H | square | y | y | Sel | no | y | y | y |
| Line | y | y | y | y | L ∠ | 15° | y | y | Sel | no | y | – | y |
| Arrow | y | y | y | y | L ∠ | 15° | y | y | Sel | no | y | y | y |
| Polyline | y (+ own points) | y | in Edit points | y | L ∠ | 15° | y | y | Sel+ | no | y | – | y |
| Bent line | y | y | no·I2 | y (R78) | R (radius, R80) | 15° (chord) | y | y | Sel | no | y | – | y |
| Freehand | no·I4 | no·I4 | – | – | no·I3 | – | – | y | Sel | y | y | y | y |
| Free shape (closed polyline, Edit points) | – | – | in Edit points | – | – | – | – | – | – | – | the polyline's | – | – |
| Text | y | y | – | – | – | – | y | y | Sel; in the editor Esc drops the typing | no | y | Text menu | y |
| Label in a shape | – (double-click) | – | – | – | – | – | – | – | drops the typing | – | the shape's | Text menu | y |
| Dimension | y (not the line's offset) | y | y (R78) | y (R78) | no·I3 | 15° | y | y | Sel+ | y | y | y | y |
| Measure | y | y | – | y (R78) | – | 15° | y | y | Sel (gone) | y | – | – | y |
| Construction line | y | y | – | y | ∠ | 15° | y | y | Sel | y | –·I5 | y | y |
| Snap point | y | y | – | – | – | – | y | y | Sel+ | y | – | – | y |
| Pipe | y (+ own points) | y | in Edit points | y | L ∠ | 15° | y | y | Sel+ | no | y (size too, R77) | y | y |
| Conveyor | y | y | y (own axis) | y | L ∠ | 15° | y | y | Sel | no | y (type too, R77) | y | y |
| Callout | y | y | – | y (from the tip) | no·I3 | 15° | y | y | Sel+ (R78) | y | y (kind too, R77) | y | y |
| Height mark (R114, a kind of the callout) | y | y | – | y (from the point, when dragged) | no·I3 (only the height, in its text) | 15° (dragged) | y | y | Sel+ | y | y (the callout's) | the callout's | the callout's |
| Cut / Extend | own pick | – | – | – | – | swaps them | – | y | stroke, then Sel | y | – | – | y |
| Offset | y (through the mouse) | y | – | – | distance (own box) | – | y | y | other object, then Sel | y | y (distance, R77) | – | y |
| Edit points | y | y | y | y (from the neighbours, R78) | grip distance, X / Y | 15° | y | finishes | Sel+ | y | – | – | y |
| Rotate by reference | y | y | – | y | ∠ | 15° of the turn | y | y | back | no | – | – | y |
| Resize by a factor / with two points | y | y | – | – | factor box / length box (R80) | no·I6 / 15° | y | y | back | no | – | – | y |

**The object afterwards** (CS Copy style source and target, RC right-click entries of its own (every one-click one, and
Mir, with the live preview since round 79, question A4), Txt the Text menu, C/E Cut /
Extend, Off Offset, EP Edit points, MG middle grips, Grp groups, Arr arrays, Mir mirror, Lck lock, Exp PNG / PDF, RT in the
render test drawing):

| Object | CS | RC | Txt | C/E | Off | EP | MG | Grp | Arr | Mir | Lck | Exp | RT |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Rectangle, polygons, circle, cloud | y | Shape ▸, Edit points, Remove fill / hatch | y (label) | y / – | y | y | –·I7 | y | y | y | y | y | y |
| Line, arrow | y | Continue, Make pipe, Reverse, Join, Edit points | – | y / y | y | y | – | y | y | y | y | y | y |
| Polyline | y | as line | – | y / y | y | y | y | y | y | y | y | y | y |
| Bent line | y | as line | – | y / y (along its circle) | y | y | – | y | y | y | y | y | y |
| Freehand | y | Edit points, Continue, Join, Reverse (R80; greyed when closed) | – | y / y | y | y | – | y | y | y | y | y | y |
| Free shape (closed) | y | Edit points, Remove fill / hatch | y (label) | y (one outline) / – | y | y | no·I7 | y | y | y | y | y | y |
| Text | y | – | y | no·I8 (ignored) | – | no·I9 | – | y | y | y (stays readable) | y | y | y |
| Dimension | y | – | y | edge only·I8 | – | no·I9 | – | y | y | y | y | y (unless left out) | y |
| Construction line | – | Delete all (empty canvas) | – | edge only·I8 | y | – | – | no·I5 | no·I5 | no·I5 | – | no·I5 | y (not exported) |
| Snap point | – (no style) | Name… | – | – | – | – | – | y | y | y (its place) | y | no (screen only) | y |
| Pipe | y (not the size) | Continue pipe, Bend at this corner, Edit points, Hide / Show label | y (label) | y / y | y | y (corners) | y | y | y | y | y | y (centre line screen only) | y |
| Conveyor | y | Reverse, Arrows ▸, Hide / Show label | y (label) | y / y | no·I10 | no·I10 | – | y | y | y (stays readable) | y | y | y |
| Callout | y | – | y | no·I11 (ignored) | no·I11 | no·I11 | – | y | y | y (stays readable) | y | y | y |
| Height mark (R114) | y | – | y | no·I11 (ignored) | no·I11 | no·I11 | – | y | y | y (stays readable) | y | y | y |
| Picture, PDF page as an Object (R81) | y (picture: colours, see-through, fill; PDF page: colours, PDF lines) | Use as plan, Remove fill | – | – | – | free crop outline | – | y | y | y | y | y (at its place in the order) | y (both) |
| Plan (picture or PDF page, R81) | y (as a source no·I12) | Use as object | – | – | – | free crop outline (unlocked) | – | no·I12 | no·I12 | y | locked when it gets the role | y (below everything) | no (old drawings: the PDF check) |
| Measure | – | – | – | – | – | – | – | – | – | – | – | no (never saved) | – |

**Notes:** I1 the polygons have no key, R and the button bring them (round 34). I2 an arc has no straight extension
([features/snapping.md](features/snapping.md), row "Extension guide"). I3 typed sizes were built for boxes and straight lines
only; dimensions, bent lines, freehand and text left out on purpose (round 28); confirmed by David on 2026-11-07, also no
typed values for callouts, except that bent lines got a typed radius (round 80). I4 freehand never snaps
([features/snapping.md](features/snapping.md), "Used by"). I5 construction lines are not shapes: one fixed red look, never in
groups, arrays, copies or exports (round 19); their kind is kept in the drawing (round 77). I6 one point has no direction (round 60). I7 middle grips only on open
polylines and pipes; closed shapes get none, decided by David on 2026-11-08 ([features/modify.md](features/modify.md), row "Middle grips").
I8 Cut ignores texts and callouts and takes dimensions and construction lines only as edges (round 39). I9 Edit points
refuses text, dimensions and pictures (round 20). I10 Offset and Edit points on conveyors: a later option, agreed (round 50).
I11 not for callouts (round 64). I12 a Plan lies below everything and is locked: it is not a Copy style source under the mouse (tools.js), not in groups (Use as plan takes it out) or arrays (array.js refuses; as an Object it can); round 81. Not confirmed by running the app: none of the cells needed it; every cell was read in the
code (round 71).

## Conventions for new work

**The sibling question** (the master chat asks David before a round that adds a tool or a capability): "The tools most like
the new one are X and Y. They can: (the y cells of their rows). Which should the new one get, and which not?" Each answer
becomes a cell of the matrix; a "no" gets its reason (an I note) in the same round.

**A new tool:**
1. Find its siblings in the matrix and ask the sibling question; note the answers in the feature file's Decisions row.
2. Prefer the delegated-tool pattern (its own file with `owns`, `down`, `move`, `up`, `key`, `leave`, `menu`, `busy`,
   `reset`, `draw`) over new branches in tools.js; tools.js and ui-keys.js already hand the mouse and keys to such an object.
3. Use the shared systems above: points through `DT.snapPoint` (Alt and Snap off free), a second point through `snapDraw`
   if it gets the guides, Shift through `snapAngle`, typed values as a kind of `DT.typeIn`, new objects through `withShadow`
   and the tool's memory, the end of every change `DT.commit()`.
4. Register it everywhere a tool is listed (each a list in the code): the recipe "New tool" in [code.md](code.md) (icon,
   `TOOLS`, `HINTS`, `TOOL_KEYS`, `CATS`, `REPEAT_TOOLS`, `STYLE_TOOLS`), plus `SNAP_TOOLS` (hover shows the snap),
   `MENU_TOOLS` (right-click allowed), `DT.midAction` and the right-click busy check (its half-done states), `DT.setTool`
   (reset its state; keep the selection?), the Esc keep list and the Enter list in ui-keys.js, `spaceTap`'s wait list,
   `drawGuides` and `tiKind` if it gets guides or typed values, `KIND_NAMES` and `STYLE_SHARE` if it draws a kind.
5. A new kind of object also follows the recipe "New shape type" in [code.md](code.md), `DT.snapGeom`, the Cut / Extend /
   Offset decision, an object in tests/render/drawing.js, the Text menu test if it has text.
6. Add its row to the matrix here.

**Where a new tool's code goes** (David, 2026-11-08: step C of the round 88 review as a rule, not as rounds): a new tool
gets its own `tools-<name>.js` file loaded before `tools.js`; its branches in the pointer handlers call into that file;
`tools.js` itself does not grow.

**A new capability for existing tools** (a guide, a typed value, a menu entry for one kind): list the tools that would get it
from the matrix column, mark each "no" intentional or gap, ask David which get it, build it in the shared system (not per
tool), update the column.

**A new number field:** [design/fields.md](design/fields.md), "Adding a field". **A new style key:** the recipe in
[code.md](code.md). **A new hover panel:** `hoverPanel` (recipe in [code.md](code.md)), a screen in the pixel test.

**A new right-click entry:** in ui-popups.js `contextMenu`, only when an object of its kind is selected, greyed (not hidden)
when locked; one undo step; a one-step change gets `DT.preview.attach` (David, 2026-11-07: every one-click change); a
command that may be repeated goes through `repeatable` in ui-keys.js; a key gets a row in help.js `CATS`.

**Where a tool remembers something** (David, 2026-11-07, round 77: "In the drawing"): everything a tool remembers lives in
the drawing; the PC keeps preferences only. **In the drawing** (`DT.doc`, saved in the `.dtool`, the crash backup, swapped
with the tab, a new drawing the standard, never an undo step): the tool styles (`toolStyles`, round 61), the palettes and
own colours (`palettes`, round 62), the tool choices (`toolChoices`, round 77: the next pipe's size, bend and label, the
conveyor panel, the callout kind and the numbers' ends, Circle / Oval, the construction line kind, the helper the Helpers button shows (round 84), the crop form, the forms the shape buttons show,
Offset's last distance, the hatch's last own colour, a picture's last line colour). **On the PC** (`localStorage`, for every
drawing; Settings → Advanced exports, imports and resets every `dt.*` key): the theme (`dt.theme`), Snap (`dt.snap`), Axes (`dt.axes`), the shortcuts window's category (`dt.helpCat`), the
recent colours (`dt.recentColours`), Hex / RGB / OKLCH (`dt.colourFormat`), the window id (`dt.win`, `sessionStorage`) and
his pipe table (`dt.pipeTable`: a library of standard values, not a choice). A new memory goes into the drawing (a key of
`toolChoices` or a tool style); a new `localStorage` key only for a preference, named in this list.

**Keeping this file true:** a round that changes a capability updates its cell and, for a new shared system, a row above.
