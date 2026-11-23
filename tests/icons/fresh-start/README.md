# A fresh start with other AIs (2026-11-22)

David's decision after round 121: no more rounds on the icons here. Two other AIs (ChatGPT, Gemini) each build their own
icons and their own method from zero. They get **only** the three files below: no history, no earlier sets, none of his
verdicts, no hint at how the app draws its icons now.

- [prompt.md](prompt.md): the text he sends. It also gives them the freedom to change an icon's shape.
- [icons-reference.svg](icons-reference.svg): the 26 icons of the left toolbar and the top bar as plain vector shapes,
  drawn fresh for this (each its own nested svg with its name and its box of 20, 18 or 16 units, shown 8 times enlarged).
  The shapes are ideal outlines, not the app's drawings: nothing in them is fitted to a pixel grid. Sharp corners on the
  angular shapes, a chain line as the pipe's centre line, a round dot on the construction line, a real arrow in the conveyor.
- [icons-reference.png](icons-reference.png): a picture of that sheet.

`make-reference.py <svg file>` writes the sheet (the shapes are in it); the picture is a screenshot of the sheet.

What comes back (per AI: its method, `icons.html`, the icons to paste) goes into a folder of its own here, for example
`astra/` and `argon/`. He judges the two pages on his screens (2K at 100 %, 4K at 150 %); the method he picks is then
brought into the app in one round.

## What came back

- [opus/](opus/icons.html): Opus 5.5 (high), 2026-11-22, started on his wish in an empty folder with only the three files
  (its log checked: it read and wrote nothing outside that folder). Its page `opus/icons.html`, its method `opus/method.md`,
  the icons `opus/icons.js`, what it changed and where it is least satisfied `opus/changes.md`. Not judged by the master chat.
- [astra/](astra/icons.html): ChatGPT Astra, brought back by David on 2026-11-23. **His pick on the 2K screen at 100 %:**
  every icon of `astra/icons.html` looks best, but for the magnet (Snap), which is sharper around its bottom in
  `astra/icons-1px.html`. Not yet looked at on the 4K screen at 150 %.
  - The method (all of it is in `astra/drafting-icons.js`, nothing hidden): each icon is a vector drawing in its box of
    20, 18 or 16 units; a pen of whole screen pixels (1 at 100 % and 125 %, 2 at 150 %); coordinates marked `@` are moved
    onto the screen's pixel grid, mirrored about the middle; each screen pixel takes the share of ink measured on 16 x 16
    points inside it, then a small contrast step; slants and curves get a weight of up to 1.08; the result is shown as
    squares of one screen pixel each in the button's own colour, and drawn again when the scaling changes.
  - The magnet, measured at 100 %: in the 1px file the bottom of the U lies on one row of screen pixels (96 of 100), in the main
    file between two rows (45 and 54). The 1px shape drawn with the main pen gives the same picture (97; no pixel differs
    by more than 4 of 100) and a full 2 px line at 150 %.
  - Its second delivery (2026-11-23, on `astra/task-2.md`): the colours back as on the reference sheet (red and green in
    Axes, the red construction line, the grey T; his word: "I want the colors to stay"), the magnet with the sharp bottom,
    `astra/RULES.md` (its rules for drawing more icons) and `astra/REPORT.html`. He: "The icons look good". Measured by the
    master chat: the other 22 icons are the same pixel for pixel at 100 / 125 / 150 %, only those four changed; the 1px
    files are unchanged. The page he first picked is in git (84e63a8).
  - Next (`astra/task-3.md`; the files also lie in his Astra folder `coding/icons_astra`): a first group of 18 of the
    app's other icons (about 120 drawings: `tools/icon-editor/app-icons.js` lists 146), chosen as Astra asked, the smallest
    and the busiest among them: [icons-reference-2.svg](icons-reference-2.svg) and its picture (drawn fresh as ideal
    outlines, `make-reference-2.py <svg file>`; each icon names the colours of its parts), and
    [app-screenshot.png](app-screenshot.png), the app at 100 % with the Align menu open (the pixel test's picture, an
    empty test drawing).
  - The rest (2026-11-23, his wish: everything prepared so that he only sends one task number after the other): the
    app's remaining 102 icons on five sheets, `icons-reference-3.svg` to `icons-reference-7.svg` with their pictures
    (`make-reference-3.py <folder>` writes all five; numbered 45 to 146), grouped by where they belong: 3 the style bar,
    4 the Image / PDF bar, the Text menu, small menus and fields, 5 the menus Align, Combine, Revision cloud, Shadow,
    6 the menus Arrowheads, Shapes, Conveyor, 7 more toolbar tools, construction, Array and the rest. One task per
    sheet: `astra/task-4.md` (sheet 3) to `astra/task-8.md` (sheet 7), sent one after the other. New colour roles: `live`
    (the colour the user chose: text colour, fill colour) and `soft shade` (the blurred shadows). All of it also lies in
    his Astra folder. He looks over the five sheets while Astra works.
  - Group 2 delivered (2026-11-23, task 3): 44 icons in `astra/drafting-icons.js` and `astra/icons.html`, its report
    `astra/REPORT-group-2.html`, `astra/RULES.md` extended. Measured by the master chat: the 26 picked icons are the same
    pixel for pixel at 100 / 125 / 150 %. Astra is least sure of Group at 100 % (its small circle). Not yet looked at by
    him. Sheet 7 changed after his look: the construction cross with a round dot, the section height mark with the plus
    raised (round 122), the colour picker as an eyedropper.
  - Astra's task 4 (2026-11-23): group 3, the 20 of sheet 3, added (64 icons now; `astra/REPORT-group-3.html`). The
    master chat's comparison: the 44 before unchanged pixel for pixel at 100 / 125 / 150 %. Astra is least satisfied with
    Resize at 150 %. The run cost him 35 % of a 5-hour limit: Astra proved every earlier icon in both themes and button
    states (528 comparisons) and built a report page of pictures, as the tasks asked. Tasks 5 to 8 rewritten the same day:
    no proof of earlier icons (the master chat compares), a look at the new icons at the three scalings on the light
    button, dark and active once at 100 % for icons with a second colour, no report page.
  - Sheet 4 corrected (2026-11-23, his look at Astra's group 4: "the radius isn't right" on Fill areas and the three text
    frames): the sheet gave five frames (Fill areas, Text at the top / in the middle / at the bottom, Show everything
    again) a corner radius of 1, taken from the app's cut corner pixel. With a one-pixel pen that is no curve: Astra's
    corner pixel came out half grey (160 of 255 at 100 %). Now radius 2 on the sheet; he tells Astra to redraw the five.
    The lock's body on sheet 2 has the same radius 1 (not changed, he has not named it).
  - Astra finished (2026-11-23): all 146 icons are in `astra/drafting-icons.js` and on `astra/icons.html` (every id of
    sheets 2 to 7 present; the page holds the same script as the file). The master chat's comparison with the state
    saved after task 4: 61 of the 64 unchanged pixel for pixel at 100 / 125 / 150 %; Undo, Group and Resize redrawn by
    Astra at the end (`astra/icon-refinements.html` shows them before and after, with Plan scale, the small revision
    cloud, the colour picker and an alternative screw conveyor it did not take). Groups 4 to 7 (82 icons) came without
    a saved state in between, so they have no comparison. The page he first picked: commit 84e63a8.
  - Text style redrawn by Astra (2026-11-23, after round 124, on his wish): a taller `A` with one clear pixel between
    its feet and the colour bar. The master chat's comparison: `text-style` is the only icon whose pixels changed at
    100 / 125 / 150 %, the other 145 are the same; `RULES.md` unchanged. Round 125 takes it into the app.
  - Rotate by reference redrawn by Astra (2026-11-23, on his wish; round 127): the arrow's head now sits on the circle,
    turned along it. His word: "only this Icon no other", so the project's copy takes only this drawing. **The project's
    copy now differs from Astra's folder in one icon:** Astra also changed `cut-out` (the scissors), which stays out
    until he says so. The master chat's comparison: `rotate-by-reference` is the only icon whose pixels changed here.
  - Unite, Minus front, Intersect, Exclude, Divide and Text style redrawn by Astra (2026-11-23, on his wish; round
    128): the two squares of the five Combine icons one pixel bigger on every side, four clear pixels inside the shared
    square (one function, `combineShapes`, draws all five); a wider `A` for Text style. His word: "Start it, without
    Cut out", so the project's copy is Astra's file with the old `cut-out` drawing kept: still the one icon in which
    it differs from Astra's folder. The master chat's comparison: these six are the only icons whose pixels changed.
