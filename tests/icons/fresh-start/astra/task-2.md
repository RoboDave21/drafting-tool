This continues your work in this folder: `icons.html`, `drafting-icons.js`, `icons-1px.html`, `drafting-icons-1px.js` and
the reference `icons-reference.svg`. I am not a programmer, so explain in plain language.

**My verdict.** On my 2560 x 1440 screen at 100 % your `icons.html` looks best of everything I have seen. I picked it.
I want two things changed, and then your rules in writing. I have not yet looked at the 3840 x 2160 screen at 150 %; I
will do that on the page you hand back.

**1. Everything else stays exactly as it is.** Apart from the four icons named in 2 and 3 (Snap, Axes, Construction line,
Text), no icon may change: every screen pixel of the other 22 icons must be the same as now at 100 %, 125 % and 150 %.
- Before you change anything, save the pixel values of all 26 icons at the three scalings. At the end compare them with
  the new ones and show me the result per icon.
- Do not improve anything I did not ask for. If you see something you would change, list it at the end instead.

**2. The magnet (Snap).** At 100 % it looks sharper around its bottom in `icons-1px.html`. Measured: there the bottom of
the U lies on one row of screen pixels (one dark row); in `icons.html` it falls between two rows (two half-dark rows).
Give `icons.html` a magnet with that sharp bottom at 100 %, drawn with the pen of `icons.html`, so that it matches the
family at 125 % and at 150 % (lines two screen pixels wide there).

**3. The colours come back,** as in `icons-reference.svg`:
- Axes: the horizontal axis with its arrowhead red, the vertical axis with its arrowhead green.
- Construction line: the line red, the dot in the icon colour.
- Text: the T filled soft grey, its outline in the icon colour.
- The values: red #dc2626 in light mode and #f87171 in dark mode; green #16a34a and #4ade80; grey #b3b3b3 and #808080.
  They are the same on the normal and on the active background.
- Everything else keeps following the button's colour as now.
- A coloured line has to look as sharp and as heavy as the lines beside it.
- Make it a general ability: any drawing can give a part a second colour, and the app sets the colours per mode through
  CSS variables (`--icon-red`, `--icon-green`, `--icon-tone`). The app has more icons with a red, green or grey part.

**4. Your rules in writing: a new file `RULES.md`.** Another AI will build your method into my app. It has read your
files completely and will copy your 26 icons pixel for pixel. The app shows about 160 more icons (menus, panels, number
fields; 13, 14, 16 and 20 CSS pixels), and they have to be drawn your way without guessing. Be exact. Where you decided
by eye, say so and give the rule you would follow next time.
- **Weights.** Your strokes have weights between 1 and 1.08 (Line 1.08, most curves and the rings 1.06, the zero point's
  circle 1.04, Measure 1.05 and 1.02; Select, Triangle and the gear 1). The rule as a table: kind of stroke (slope,
  radius, joined or free) to weight.
- **The `@` mark.** Which coordinates get it and which do not: the whole rule, also for the end points and control points
  of curves (Bent line has it on control points, Undo only on the heights of its bend).
- **The outermost point of a curve.** The magnet shows what happens when it falls between two pixel rows. Which other
  curves in `icons.html` have their outermost point between two rows or columns, and is that on purpose? The rule.
- **The contrast step** `a + 0.36 * a * (1 - a) * (2a - 1)`: why 0.36? Does it hold for every size, for light and dark,
  at all three scalings? Is there a case where it has to be off?
- **Smaller icons and filled parts.** Icons of 13 and 14 CSS pixels, small filled arrowheads, dots, dashed lines, soft
  grey fills: your rules for those.
- **A second colour:** how a drawing carries it (from 3).
- **A new icon, step by step,** ending in a list of checks that can be measured (not only "compare by eye").

**5. One question.** For the other 160 icons: is `RULES.md` enough for another AI to reach your quality, or would you
rather draw them yourself, in groups, if you get their vector shapes on sheets like `icons-reference.svg`? What would you
need for that?

**What I want back, in this folder**
- `icons.html` and `drafting-icons.js` with the changes (same names; the versions I picked are saved elsewhere).
  `icons.html` still holds everything inside it and opens by double-click. Leave the two 1px files as they are.
- `RULES.md`.
- A short report: the before-and-after comparison (22 icons the same, 4 changed), what you changed, your answer to 5,
  and what you would change but did not.

**Before you answer, check your own work** as you did before: render the page at device pixel ratio 1, 1.5 and 1.25, in
light and in dark mode, normal and active, and look at the actual screen pixels of the four changed icons. If you cannot
render it, say so clearly.
