This continues your work in this folder. It is group 6 of the app's icons: the menus Arrowheads, Shapes and Conveyor. Please do it only after
the task before it is finished. I am not a programmer, so explain in plain language.

**New files in this folder**
- `icons-reference-6.svg` and `icons-reference-6.png`: 21 icons as plain vector shapes, in the same form as the
  sheets before. Each icon is its own nested `<svg>` with its name as `id`, its own box (16 units; one unit is one
  CSS pixel) and `data-roles` (the colours of its parts), shown 8 times enlarged. The shapes are ideal outlines: not
  fitted to any pixel grid, the line width of 1 only nominal.
- `app-screenshot.png` (from task 3) still shows where icons sit. The icons in it are the app's old ones: no model.

**The colours of the parts** are the roles you know from the tasks before: `ink`, `grey`, `cover`, `shade`, `red`, `pink`. New
ones are explained below.

**About this sheet**
- The icons marked (small) are 16 x 16 twins of 20 x 20 tools you have drawn already or will draw from sheet 7. Each
  has to read as the same tool; draw it for its own size.
- The three arrowheads belong together with the arrowhead icons of the style bar (sheets 2 and 3).
- Conveyor arrows: off, one way, reverse, both ways are one family: small dots on one line, filled triangles.

**What to do**
1. **Every icon you have delivered so far stays exactly as it is now.** Save the pixel values of all of them first, at
   100 %, 125 % and 150 %, and show me the before-and-after comparison at the end: all the same.
2. **Draw the 21 your way,** by your `RULES.md`. You are free to change a shape if it then looks better at all three
   scalings; it only has to stay recognisable as the same tool and fit the family. Icons that belong together (a row of
   a menu, a small twin of a tool) have to look like one set.
3. **Add them** to `drafting-icons.js` (the ids from the sheet) and to `icons.html`, as a part of their own
   ("Group 6"), at true size in a setting like the app's, light and dark, normal and active, and enlarged like the others.
4. **Extend `RULES.md`** where this sheet needed a rule it did not have yet.

**What I want back, in this folder**
- `icons.html`, `drafting-icons.js` and `RULES.md`, updated (same names).
- A short report: the comparison of the earlier icons, the icons whose shape you changed and why, and which of these
  21 you are least satisfied with.

**Before you answer, check your own work** as before: render the page at device pixel ratio 1, 1.5 and 1.25, in light
and in dark mode, normal and active, and look at the actual screen pixels of all 21. If you cannot render it, say so
clearly.
