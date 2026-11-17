# Mouse pointers

Part of the handover notes: start at [START.md](../START.md). The one home of the pointer rule: read it before drawing or
changing a mouse pointer, and add every new pointer to the Decisions table. Icons: [icons.md](icons.md); the overall look:
[guidelines.md](guidelines.md).

## Rule for mouse pointers

Every pointer the tool draws itself is made with tools-pointers.js `cursorSvg(parts, k, turn)` / `cursorCss(parts, fallback, turn,
hotspot)`: a list of parts (rounded rectangles, polygons, thick round-ended lines, arcs, black finger gaps, hairlines `vl` / `hl` one screen pixel wide at every scaling) given in CSS
pixels on a 32 px square, drawn for each scaling in `CURSOR_SCALES` (1, 1.25, 1.5, 2, 3) with the coordinates rounded to whole
screen pixels of that scaling (a polygon part with `snap: true` gets its corners on whole pixels too), so the edge falls on
the pixel grid at 150 %; all parts first black and larger by the edge width (1 px, 2 px from 200 %), then white over them, so
they melt into one outline. CSS `image-set(url(svg) 1x, … 3x) <hot spot>, <fallback>`. **White with a black edge**, because
his Windows uses the "Windows Aero" pointers (white with a black edge); one place to change: the fills in `cursorSvg`. Size
like Windows' own (its resize arrow at 100 % is 23 × 9 px, the link hand 18 × 24). Nothing in the code may use the browser's
`grab` / `grabbing` (his Windows gave them a lime colour from its accessibility settings). Unchanged on purpose: the
browser's / Windows' own arrow, resize arrows (also the corner radius dots, the middle grips and `points.js`, which use
`DT.resizeCursor`), move, text, crosshair, pointer. A headless browser does not show the pointer: check each scaling's
picture drawn into a canvas, enlarged.

## Decisions

| Topic | Decision |
|---|---|
| Copy style pointer (round 54b, his pick "B · Flat brush"; round 113 everywhere over the drawing) | **The pointer** while Copy style gives the style (tools-pointers.js `BRUSH_CURSOR`, `BRUSH_PARTS`; everywhere over the drawing, handles included, round 113) is the same brush: handle `r` 14 / 2 to 18 / 11 (corner 2), band 9 / 12 to 23 / 16, bristles a polygon 9 / 17, 23 / 17, 23 / 24, 20 / 21, 16 / 24, 12 / 21, 9 / 24 (`snap: true`); white with a black edge, a black line between the parts; 14 × 22 px; the hot spot is the middle tuft's tip (16 24), where the brush touches. There is no "Paste style": Copy style waits for the click on the target. |
| Eyedropper pointer (round 38 for Copy style's pick step; round 49 also Background → Pick colour, his wish: the same pointer, no new one) | tools-pointers.js `PICK_CURSOR` (`DT.PICK_CURSOR`): an eyedropper drawn with `cursorCss`, hot spot its tip. Shown by Copy style while it waits for the object to copy from (everywhere over the drawing from the start, round 113, his wish; tools.js `DT.brushCursor`), and for the whole time of Background → `Pick colour…` (tool `keypick`: picedit.js `setCursor`, set when the tool starts and on every mouse move, so it comes back after moving the view with the wheel or Space). Take = eyedropper, give = brush, as in drawing programs. |
| Paint bucket pointers (round 42, Pick areas of Fill inside; round 42b, his report: the sign under the bucket looked like the point that clicks) | picedit.js `bucket(sign)`: a bucket tipped over to the left (a diamond 17 12 / 24 19 / 17 26 / 10 19, its handle an arc of radius 7 round the middle, the paint running down from the left corner into a drop, a rounded 3 × 4 rectangle round the hot spot 10 24, where a click fills); `+` (adding) or `−` (Shift: removing) at the upper right (centre 26 7), 8 × 2 px rectangles on whole pixels at every scaling. `bucket()` gives its own hot spot (the other pointers keep 16 16). The pointer switches live with Shift. |
| Own mouse pointers (round 34, his wish: like Windows' own instead of grainy; round 29c the hand, his report: "a greenish or neon green hand") | `rotateCursor(deg)` (`DT.rotateCursor`): a curved double arrow (an arc of 100° around a point below, 2 px white band, arrowheads along the arc), turned so it curves round the middle of what turns (box `rot` handle: the shape's angle; `frot` / `mrot` handles: 0; construction line turning handles: the direction from its point to the handle), in 15° steps, cached; `DT.PAN_CURSOR` an open hand and `DT.PAN_DRAG_CURSOR` a gripping hand (Move view tool, held Space, middle mouse; white inside, a dark edge, short lines between the fingers, like Figma's hand, about 20 × 22 px, a little larger than Windows' link hand because open fingers need the room); the Cut, Extend and Offset pointers in the same style (a pick box with small scissors, an arrow to a bar, two parallel lines; the side step a crosshair). Fallbacks `crosshair`, `default`, `pointer`. |
| Cross with a sign (round 113b, his choice from the pointer table: "All three") | tools-pointers.js `DT.SIGN_CURSORS` (`SIGN_PARTS`, `CROSS`), set by `DT.setTool` and again after Space and the middle mouse: while Rotate by reference, Resize (with two points or by a factor, the same sign) or Measure runs, everywhere over the drawing, handles included. The cross: hairlines through the hot spot's pixel (16 16), 9 px arms, so it is one sharp pixel wide at 100 / 125 / 150 %; the sign in the lower right square from 20 20, clear of the arms, 1 px lines on half pixels: Rotate by reference a turning arrow of straight sides with round corners and a filled head pointing back (a 9 px circle stayed grey at 100 %), Resize a slanted double arrow with filled heads on whole pixels, Measure a ruler 11 × 6 with four ticks (black gaps). Checked enlarged at each scaling. The drawing tools keep the browser's plain crosshair. |
| Pointers over handles | Double arrows along the resize direction (turned with the shape; also the corner radius dots along their diagonal and the middle grips across their piece, `DT.resizeCursor`), the round-arrow pointer on turning handles, crosshair on line and dimension ends, `pointer` over a construction line, the move pointer over a selected construction line's point. |
