This continues your work in this folder. It is group 3 of the app's icons: the style bar: lines, text, order, arrange, modify. Please do it only after
the task before it is finished. I am not a programmer, so explain in plain language.

**New files in this folder**
- `icons-reference-3.svg` and `icons-reference-3.png`: 20 icons as plain vector shapes, in the same form as the
  sheets before. Each icon is its own nested `<svg>` with its name as `id`, its own box (18, 16 and 14 units; one unit is one
  CSS pixel) and `data-roles` (the colours of its parts), shown 8 times enlarged. The shapes are ideal outlines: not
  fitted to any pixel grid, the line width of 1 only nominal.
- `app-screenshot.png` (from task 3) still shows where icons sit. The icons in it are the app's old ones: no model.

**The colours of the parts** are the roles you know from the tasks before: `ink`, `grey`, `cover`, `shade`, `red`, `pink`. New
ones are explained below.

**About this sheet**
- `live` (Text style): the bar under the A shows the text colour the user has chosen. The app sets it while it runs.
  Give it an ink of its own that the app sets through a CSS variable on the button (`--icon-live`); on the sheet it is
  blue only as an example. Its outline stays in the icon colour.
- The three line styles (solid, dashed, dotted) show a sample line 2 units thick. That thickness is part of the
  picture, not the pen.
- No line is the only icon of 18 x 18; it sits in the style bar beside the colour squares.
- Open a list (14 x 14) is the small arrow at the right inside a field.

**What to do**
1. **Every icon you have delivered so far stays exactly as it is now.** Save the pixel values of all of them first, at
   100 %, 125 % and 150 %, and show me the before-and-after comparison at the end: all the same.
2. **Draw the 20 your way,** by your `RULES.md`. You are free to change a shape if it then looks better at all three
   scalings; it only has to stay recognisable as the same tool and fit the family. Icons that belong together (a row of
   a menu, a small twin of a tool) have to look like one set.
3. **Add them** to `drafting-icons.js` (the ids from the sheet) and to `icons.html`, as a part of their own
   ("Group 3"), at true size in a setting like the app's, light and dark, normal and active, and enlarged like the others.
4. **Extend `RULES.md`** where this sheet needed a rule it did not have yet.

**What I want back, in this folder**
- `icons.html`, `drafting-icons.js` and `RULES.md`, updated (same names).
- A short report: the comparison of the earlier icons, the icons whose shape you changed and why, and which of these
  20 you are least satisfied with.

**Before you answer, check your own work** as before: render the page at device pixel ratio 1, 1.5 and 1.25, in light
and in dark mode, normal and active, and look at the actual screen pixels of all 20. If you cannot render it, say so
clearly.
