This continues your work in this folder. It is group 5 of the app's icons: the menus Align, Combine, Revision cloud and Shadow. Please do it only after
the task before it is finished. I am not a programmer, so explain in plain language.

**New files in this folder**
- `icons-reference-5.svg` and `icons-reference-5.png`: 20 icons as plain vector shapes, in the same form as the
  sheets before. Each icon is its own nested `<svg>` with its name as `id`, its own box (16 and 13 units; one unit is one
  CSS pixel) and `data-roles` (the colours of its parts), shown 8 times enlarged. The shapes are ideal outlines: not
  fitted to any pixel grid, the line width of 1 only nominal.
- `app-screenshot.png` (from task 3) still shows where icons sit. The icons in it are the app's old ones: no model.

**The colours of the parts** are the roles you know from the tasks before: `ink`, `grey`, `cover`, `shade`, `red`, `pink`. New
ones are explained below.

**About this sheet**
- The seven Align icons are one family, and so are the five Combine icons: the same bar and square sizes, the same
  dashes.
- `soft shade` (Shadow: soft, Shadow: glow): a blurred shade behind the square. The blur is part of the icon and must
  stay soft, with no hard edge; how you make it is your choice. It may reach a little outside the 16 x 16 box: the
  menu tile is 22 x 22.
- The three revision clouds differ only in the size of their bumps; Medium is also the small twin of the Revision
  cloud tool.
- Hatch spacing is 13 x 13 and sits inside a number field.

**What to do**
1. **Do not change any icon you have delivered so far.** You do not have to prove it: after every task I compare each
   earlier icon pixel for pixel with my own tool. No before-and-after tables, please.
2. **Draw the 20 your way,** by your `RULES.md`. You are free to change a shape if it then looks better at all three
   scalings; it only has to stay recognisable as the same tool and fit the family. Icons that belong together (a row of
   a menu, a small twin of a tool) have to look like one set.
3. **Add them** to `drafting-icons.js` (the ids from the sheet) and to `icons.html`, as a part of their own
   ("Group 5"), at true size in a setting like the app's, light and dark, normal and active, and enlarged like the others.
4. **Extend `RULES.md`** only where this sheet needed a rule it did not have yet, in a few lines.

**What I want back, in this folder**
- `icons.html`, `drafting-icons.js` and `RULES.md`, updated (same names).
- No report page. In the chat, a few lines: the icons whose shape you changed and why, and which of these 20 you
  are least satisfied with.

**Keep the checking small.** The tasks before used a large part of my usage limit, most of it for proof I do not need.
- The check that matters: look at the actual screen pixels of the 20 new icons at device pixel ratio 1, 1.25 and 1.5,
  on the light, normal button.
- Dark mode and the active button change only the colours, not the pixels: one look at 100 % is enough, and only for
  the icons with a second colour (`grey`, `shade`, `red`, `pink`, `live`).
- No checks of earlier icons, no comparison tables, no proof sheets, no embedded screenshots.
If you cannot render the page, say so clearly.
