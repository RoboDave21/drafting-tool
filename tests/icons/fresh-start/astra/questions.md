Your `icons.html` is the one I picked: on my 2560 x 1440 screen at 100 % it looks best of all. One exception: the magnet
(Snap) looks sharper around its bottom in your `icons-1px.html`.

Another AI will now build your method into the app. It has your four files and has read them completely: the pen of one
or two screen pixels, the `@` fit, the 16 x 16 samples per pixel, the contrast step, the squares with their opacity. It
will copy your 26 icons pixel for pixel. The app shows about 160 more icons (menus, panels, number fields), and they have
to be drawn your way without guessing. Please answer exactly; where you decided by eye, say so and give the rule you
would follow next time.

1. **Weights.** Your strokes have weights between 1 and 1.08 (Line 1.08, most curves and the rings 1.06, the zero point's
   circle 1.04, Measure 1.05 and 1.02; Select, Triangle and the gear 1). What is the rule? Please give it as a table:
   kind of stroke (slope, radius, joined or free) to weight.
2. **The `@` mark.** Which coordinates get it and which do not? The whole rule, also for the end points and control
   points of curves (Bent line has it on control points, Undo only on the heights of its bend).
3. **The contrast step** `a + 0.36 * a * (1 - a) * (2a - 1)`: why 0.36? Does it hold for every size, for light and dark,
   at 100, 125 and 150 %? Is there a case where it has to be off?
4. **The magnet.** Measured at 100 %: in `icons-1px.html` the bottom of the U lies on one row of screen pixels (one dark
   row); in `icons.html` it falls between two rows (two half-dark rows). Is it right to draw the magnet of
   `icons-1px.html` with the pen of `icons.html`? Which other curves in `icons.html` have their outermost point between
   two pixel rows, and is that on purpose?
5. **Smaller icons and filled parts.** The app also has icons of 13 and 14 CSS pixels, small filled arrowheads, dots,
   dashed lines and soft grey fills. Your rules for those, please.
6. **A second colour.** Some icons of the app carry one red, green or grey part beside the main ink. How should a
   drawing carry a second colour in your method?
7. **The other 160 icons.** Is your drawing guide enough for another AI to reach your quality, or would you rather draw
   them yourself in groups if you get their vector shapes like the first 26? What would you need for that?
