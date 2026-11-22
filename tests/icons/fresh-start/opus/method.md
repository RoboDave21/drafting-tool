# Method: sharp toolbar icons at 100 %, 125 % and 150 %

**The problem.** At 125 % Windows scaling one CSS pixel is 1.25 screen pixels, and at 150 % it is 1.5. A line that is
"1 pixel" wide in a normal vector icon (SVG) then covers one and a quarter or one and a half screen pixels. The screen
cannot show part of a pixel, so the browser paints the extra bit grey. That is the blur and the grey halo you see.

**The idea.** Every icon is drawn fresh, by a small script, for the real pixels of the screen it is shown on (a
`<canvas>`, which is a little picture made of screen pixels). For each screen the icon gets its own pixel size and its
own line positions, just as professional icon designers make a separate drawing for each size.

1. **Whole pixel sizes.** A 20 px icon is 20, 25 or 30 screen pixels; 18 px is 18, 22 or 26; 16 px is 16, 20 or 24.
   When the button is an even number of screen pixels the icon is even too (odd with odd), so it sits exactly in the
   middle. The browser reports how many screen pixels the canvas really covers; if that ever differs, the icon is
   redrawn at the true size. Moving the window to another screen also triggers a redraw.
2. **Whole pixel line widths.** Lines are 1 screen pixel at 100 % and 125 %, and 2 screen pixels at 150 %.
3. **Straight lines on pixels, not between them.** Horizontal and vertical lines are placed so that they fill whole
   rows or columns of pixels, and are painted as solid pixel blocks. That is why they have no grey edge.
4. **Round things touch whole pixels.** Circles and arcs are given a centre and radius so that their top, bottom, left
   and right points land exactly on a pixel row or column. Only the parts in between are smoothed (antialiased).
5. **45 degree lines through pixel centres.** Then they become an even staircase that looks clean, not ragged.
6. **Same darkness for curves.** A smoothed curve spreads its ink over two pixels and looks lighter than a straight
   line. Every partly covered pixel is therefore made a little darker (strength 2.0 for 1 px lines, 1.6 for 2 px
   lines). Fully covered and empty pixels are not touched, so straight lines stay exactly as they are.
7. **Pixel by pixel where geometry is not enough.** Shapes that are too small to come out clean (the mouse pointers,
   the small play triangle) are drawn as a list of whole pixels, like a real mouse cursor.
8. **Hand-checked numbers per scaling.** Each icon is a short drawing recipe. Most positions are computed
   automatically; where the automatic result was not perfect, the icon holds three hand-picked numbers, one each for
   100 %, 125 % and 150 % (written `v([a, b, c])` in `icons.js`). Any other scaling (175 %, 200 %) still works with
   the automatic numbers.

**Steps to draw a new icon the same way**

1. Sketch the icon as plain shapes in a box of 20, 18 or 16 units (one unit = one CSS pixel), with lines of width 1.
   Put straight lines on half units (3.5, 10.5 ...) - those are the pixel centres at 100 %. Make round things touch
   half units at their outer points, and give slanted lines exactly 45 degrees where you can.
2. In `icons.js`, copy the icon that is most like the new one and change its numbers. Use `g.hline`, `g.vline` and
   `g.box` for straight lines, with positions from `X(...)`; use a path plus `g.stroke()` for curves and slants.
   Use the same `L(...)` length for x and y to keep 45 degree lines at 45 degrees. Pairs that should mirror each other
   (left/right, top/bottom) stay mirrored when both positions come from `X(...)`.
3. Open `icons.html`, scroll to "Enlarged" and click 100 %, 125 % and 150 % in turn. For each, look for: a straight line
   with a grey second line beside it (it sits half a pixel off), lines touching that should not, a shape that is not
   in the middle, a curve that looks lighter than the straight lines.
4. Fix each problem by giving that number a hand-picked value for that scaling with `v([100 %, 125 %, 150 %])`.
   If a very small detail still looks messy, draw it as whole pixels instead.
5. Check light mode, dark mode and the active background, then look at the true-size toolbars at the top of the page.
   The status line at the top must say that every icon is 1:1 on screen pixels and exactly in the middle.
