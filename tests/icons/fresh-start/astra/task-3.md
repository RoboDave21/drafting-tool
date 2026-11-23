This continues your work in this folder. The four changed icons look good, and the other 22 are unchanged: thank you.
Now the first group of the app's other icons, as you proposed. I am not a programmer, so explain in plain language.

**New files in this folder**
- `icons-reference-2.svg` and `icons-reference-2.png`: 18 more icons as plain vector shapes, in the same form as the
  first sheet. Each icon is its own nested `<svg>` with its name as `id`, its own box of 20, 16, 13 or 12 units (one unit
  is one CSS pixel) and `data-roles` (the colours of its parts), shown 8 times enlarged. The shapes are ideal outlines:
  not fitted to any pixel grid, the line width of 1 only nominal.
- `app-screenshot.png`: the app at 100 % in light mode with the Align menu open. It shows where icons sit and how close
  together. **The icons in that picture are the app's old ones. Do not take their look as a model.**

**Where the 18 are shown**
- 20 x 20 in the left toolbar, button 36 x 36 (Screw conveyor, Snap point).
- 16 x 16 in the style bar and in menus, buttons 24 high; some sit directly beside a number field or a small arrow.
- 13 x 13 at the left inside a number field that is 24 high (Opacity, Angle, Corner radius), beside the digits.
- 12 x 12 inside a line of help text (Middle-click).

**The colours of the parts** (`data-roles`, also written under each icon on the sheet)
- `ink`: the button's colour, as now.
- `grey`: the soft grey fill, `--icon-tone` (#b3b3b3 light, #808080 dark). It marks the selected or resulting object.
- `cover`: a part that hides what lies under it and shows the surface behind the icon (on the sheet it is white). Use a
  clear hole like your node, or the variable `--icon-fill` (#ffffff light, #3b3b3b dark): your choice, say which and why.
  It has to look right on the active background too.
- `shade`: the ink at 45 % (the shadow behind the square).
- `pink`: `--icon-pink`, #c026d3 light and #e879f9 dark (the snap-point colour).
- `ink in 7 steps` (Opacity): 16 squares that fade from the top left to the bottom right. The steps of the ink: 0.18,
  0.25, 0.34, 0.45, 0.59, 0.77, 1 in light mode and 0.14, 0.27, 0.41, 0.55, 0.70, 0.85, 1 in dark mode. Squares and gaps
  have to stay whole screen pixels and even at all three scalings; how many pixels each gets is for you to decide.

**What to do**
1. **The 26 icons stay exactly as they are now.** Save their pixel values first, at 100 %, 125 % and 150 %, and show me the
   before-and-after comparison at the end: all 26 the same.
2. **Draw the 18 your way,** by your `RULES.md`. You are free to change a shape as before, if it then looks better at all
   three scalings; it only has to stay recognisable as the same tool and fit the family.
3. **Add them** to `drafting-icons.js` (the ids from the sheet) and to `icons.html`, as a part of their own ("Group 2"),
   so that I can judge the 18 without searching: at true size in a setting like the app's (a toolbar button, a 24 high
   bar button, a number field with digits beside the 13 pixel icons, a line of text around the 12 pixel icon), light and
   dark, normal and active, and enlarged like the others.
4. **Extend `RULES.md`** where the 18 needed a rule it did not have yet (the new colours, cover, the fading squares, the
   12 and 13 pixel icons).

**What I want back, in this folder**
- `icons.html`, `drafting-icons.js` and `RULES.md`, updated (same names).
- A short report: the comparison of the 26, the icons whose shape you changed and why, which of the 18 you are least
  satisfied with, and how you would go on with the remaining icons (about 100): how many per group, and what you need.

**Before you answer, check your own work** as before: render the page at device pixel ratio 1, 1.5 and 1.25, in light
and in dark mode, normal and active, and look at the actual screen pixels of all 18. If you cannot render it, say so
clearly.
