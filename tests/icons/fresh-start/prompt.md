I need a set of small toolbar icons for a web app, and a method for drawing more of them later. Please work out both
from scratch, your own way. I am not a programmer, so explain in plain language.

**The app.** A 2D drafting program that runs in Microsoft Edge and Chrome, and as an Electron desktop app. It is plain
HTML, CSS and JavaScript: no build step, no libraries, no icon fonts, nothing loaded from the internet. It must also work
when its page is opened by double-click (`file://`).

**The icons.** Two files are attached. `icons-reference.svg` holds my 26 icons as plain vector shapes: each icon is its
own nested `<svg>` with its name as `id` and its own box of 20, 18 or 16 units (one unit is one CSS pixel), shown on the
sheet 8 times enlarged. `icons-reference.png` is a picture of the same sheet.
- The shapes are ideal outlines. They are not fitted to any pixel grid, and their line width of 1 is only nominal. Where
  lines sit, how wide they are and how corners and curves are drawn at the real sizes is for you to decide.
- You are free to change an icon. If other proportions, another radius, a simpler detail or a slightly different shape
  looks better at all three scalings, do it. It only has to stay recognisable as the same tool and fit the family.
- Sizes in CSS pixels: 20 x 20 in the left toolbar (button 36 x 36), 18 x 18 and 16 x 16 in the top bar (buttons 24 high).
- Light mode: icon colour #1e1e1e on a #ffffff bar. Dark mode: #f2f2f2 on #2c2c2c.
- The chosen (active) button has the background #d6e4fc in light mode and #2f4b75 in dark mode.

**The screens,** in order of importance. The browser zoom is always 100 %.
1. A 2560 x 1440 monitor at Windows scaling 100 % (device pixel ratio 1). This is the most important one.
2. A 3840 x 2160 monitor at Windows scaling 150 % (device pixel ratio 1.5).
3. Windows scaling 125 % (device pixel ratio 1.25).

**The goal.** On all three, at true size, the icons look sharp, clean and beautiful, and they look like one family:
- straight lines and curved lines have the same visible thickness and the same darkness, inside one icon and from icon
  to icon (a circle beside a rectangle);
- curves and slanted lines are smooth, not jagged or stepped;
- nothing is blurry, and no line has a grey halo or shadow beside it;
- round things look round, and every icon sits in the middle of its button.
The quality I am after is that of the toolbar icons in professional desktop software.

**What I want back**
1. Your method, at most one page: how you make the icons sharp at all three scalings, and the steps for drawing a new
   icon the same way. The technique is your choice; anything that works in a plain web page is allowed.
2. One file `icons.html` with everything inside it, which opens by double-click. It shows all 26 icons at true size, as a
   vertical toolbar and as a horizontal top bar, in light and in dark mode, normal and on the active background; and
   below that each icon enlarged, so that the single screen pixels can be seen. It must show the correct result on
   whatever screen it is opened on (100 %, 125 % or 150 %).
3. The icons in a form a developer can paste into the app (for example one JavaScript object, name to drawing), with a
   short note on how to use it.
4. A short list of the icons whose shape you changed, and why.

**Before you answer, check your own work.** Render your page at device pixel ratio 1, 1.5 and 1.25, in light and in dark
mode, look at the actual screen pixels of every icon, and fix whatever does not meet the goal. If you cannot render it,
say so clearly. Then tell me honestly which icons you are least satisfied with, and why.
