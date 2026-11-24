# Pixel test: sharp and centred at 100 / 125 / 150 %

Round 52. Not part of the app (the app itself never loads these files). It checks the rule
"Sharp at every scaling" in [docs/design/sharp.md](../../docs/design/sharp.md); the step-by-step test pattern
that uses it is in [docs/testing.md](../../docs/testing.md), "Sharp at every scaling". When to run it (round 62): only when
something visible changed, and then only the changed screens; all screens when the bars or shared styling changed
([docs/testing.md](../../docs/testing.md), "Which tests to run").

## Run it

From the project folder (needs Node 22 or newer and Microsoft Edge; nothing to install):

```
node tests/pixels/audit.js
```

All screens, 100 / 125 / 150 %, light and dark: about 15 minutes. Only some:

```
node tests/pixels/audit.js 1.25,1.5 dark text,pipe,conv
```

(scalings, modes, screens). The screens are `bars`, the click menus `text shadow hatch align combine resize textH unit bg lines
fill` (the Hatch menu shows its pattern tiles; its list `hatchList` of round 53 is gone since round 63), the hover panels `free dim cloud arrow ellipse rect poly pipe conv xline`, `crop`, `ctx` (right-click menu),
`ctxSub` (its submenu), `ctxConv` / `ctxConvSub` (a conveyor's right-click menu and its `Arrows ▸` submenu, round 57), `ctxPic` (a picture's right-click menu with `Use as plan`, round 81), `pickHex pickRgb pickLch` (colour picker), `arrRect arrPolar` (array panel, round 52b), the dialogs `dlgScale dlgPlanScale dlgCalib dlgSnapName dlgPipes dlgRestore dlgPalReset dlgStyleReset dlgCloseTab dlgExport dlgHelp` (round 65: opened with the `?` button, so help.js fills it), `helpFind` (the Keyboard shortcuts window with `cut` searched, round 65), `selList` (a dialog's dropdown), `tip` / `tipLong` (a tooltip, round 83: the mouse resting on Save, one line with key caps, and on Cut, five lines; the tip's text left-aligned, so only up / down is measured, and only on the one-line tip), `notice` (round 123: a notice with a button, `Turn it anyway`). **A run of all screens checks itself** (round 52b): every menu, panel and dialog of the page (`.pop`, `dialog`) that no screen opens is a PROBLEM ("no screen of the test opens"). A new menu or panel: add it to `CLICK` or `HOVER` (a dialog to `DLG`) in
`audit.js`.

## What it does

- A new headless Edge per scaling (`--force-device-scale-factor`, its own profile in the temp folder, deleted afterwards),
  `index.html` from `file://`, a rectangle drawn with the mouse (and a test picture for the Image / PDF menus; never saved).
- Each screen opened as he would (click menus by their button, hover panels by moving the mouse straight onto the button),
  one screen image, then every control on it measured (`page-audit.js`):
  - **soft edges**: a line between the control's fill and the background that is neither (an edge on half a pixel);
  - **centred**: where the ink (text, icon) sits between the control's painted edges, up / down and left / right;
    a menu label against the middle of its control; the value in a field;
  - **icon sharpness**: how much of each icon's ink lies in fully drawn pixels (about the same at every scaling); the
    icons drawn by the icon rule (`data-px`, soft bends, round 117) are not in it: they must sit on whole screen pixels
    and their line be even (10th percentile of the darkest pixel next to each pixel of their ink, at least 0.55; not for icons whose fills are part of the measure: the opacity dots, the text colour A, the brush, the Shadow menu's shadows);
  - **icon colour** (round 117): every icon at 85 % of its colour over the background really behind it (a surface
    missing from `--icon-bg` in css/menus.css shows here);
  - **all four sides the same**: the gap around each chosen switch pill, the ring and white gap of the chosen colour square;
  - **pills evenly in their track** (round 52b): a second screen image with every pill of every switch track painted
    magenta (`…-pills.png`); from each pill outwards, the track's grey up to the track's edge (must be the same on all four
    sides, for every pill) and up to the next pill (the same everywhere);
  - **number fields** (round 54): every field's width and height a multiple of 4 CSS px, and its longest standard value (`data-fit`
    on the input, else `100` for % / px / counts and `20.00` for the rest) fitting without scrolling (docs/design/fields.md);
  - **the letter of a field on its own** (round 52b): W, H, X, Y, the words, and units with capitals or %, against the
    field's middle up / down;
  - **square**: icon-only buttons 1 px from square (not a box of the even room).
  - **even room** (round 129, his rule: docs/design/guidelines.md, "Even room"): in every button, field, pill and tile, the
    content found item by item (icons, words, a field's value counted as a 0, the menu arrow; `AUD.items`), each item's ink,
    then the free room from the painted edge to the thing at each side against that thing's room above and below (a word
    from the top of its capitals to its base line), and for a menu arrow the space before and after it against the left
    side's room. More than 1 screen px a PROBLEM, 1 px a check (a letter's soft edge counts in one mode and not the other).
    A square box (never narrower than high) may have more room evenly on both sides; a flat thing alone is checked by the
    left / right check instead; rows as wide as their menu only on the left (and on the right where a shortcut or a submenu's arrow stands at their
    end); a window's own field (`input.num`, kind `input`) only on the right, where its value stands; the pills of switches outside the style bar are not measured (his open question). It replaces the left / right "in the middle"
    check for the boxes it measures. `room.pred` in the report: what ui-room.js worked out.
  - **blurry lines** (round 87b): every icon of the screen, from its drawing as written, drawn 1:1 on its grid: a straight
    1 px line (horizontal or vertical, stroked) on a whole number is a PROBLEM (it is smeared over two pixels);
  - **line width samples** (round 87b): every `.wline` against its pill in screen pixels, exactly in the middle (only the
    thinnest sample, the 1 px hairline (0.25 mm since round 90), at 100 % may be half a pixel off, his choice).
  - **icon lines on their pixels** (round 121): at 125 / 150 % no icon has a straight line shared by two pixel columns (or
    rows) or with a pale line beside it, over 4 screen px or more (his report: pale "shadows" beside the hand's fingers).
  - **the tab row** (round 126, `bars` only, `AUD.tabRow`): with the mouse on the open tab's `×` (its tooltip hidden), its hover
    square as far from the tab's top as from its right edge, the bottom the same or 1 screen px more (125 %); the name's ink in
    the middle of the tab (more than 0.5 px: check, more than 1: PROBLEM); the × sign within 1 px of the `+`; the × sign's
    ink as many screen px from its square's top as from its bottom (an odd pixel below), the `+`'s ink on the tab's middle
    (within 0.5 px); with the mouse on the `+` (`AUD.plusFill`), its hover fill as far from the tab before it as from the
    row's top and bottom and the `+` evenly inside it (at most 1 screen px between opposite sides). The tab itself is
    not in the general up / down check: the open tab's fill runs on into the top bar, so its painted box reached 2 px too low.
  - **inside the window** (round 84): every opened menu, panel or dialog lies inside the window (a PROBLEM names the side it
    reaches past and by how many px; caught: the Dimension panel low in the toolbar reaching below the window).
- Writes `report.json` and one PNG per screen into the temp folder (the path is printed) and prints the summary
  (`summary.js`): **PROBLEM** = must be fixed (more than 1 screen pixel off, a soft edge, uneven sides, soft icons);
  **check** = look at the screen image (half to one pixel; often a known limit, listed in the guidelines, rule 7).
- `node tests/pixels/summary.js <report.json>` prints the summary of an earlier run again.

## Compare with an earlier version

`git archive HEAD` (or a commit) into a temp folder and set `DTURL` to its `index.html`:

```
set DTURL=file:///C:/Temp/old/index.html
node tests/pixels/audit.js
```

Motion (round 87): every test browser of `cdp.js` runs with reduced motion, so menus, pills and colours are in their end
state at once (docs/testing.md, "Motion in the tests"); `DTMOTION=1` keeps the motion. Other settings: `DTOUT` (output folder), `DTPORT` (first DevTools port, default 9633), `DTH` (window height, default 1100),
`DTEDGE` (path of msedge.exe).

## The handle test (round 85)

`node tests/pixels/handles.js [scalings] [modes]`: the handles drawn on the canvas, which `audit.js` does not see. Nine
selections drawn with the mouse (rectangle, circle, triangle, polyline, a rectangle turned 90° and 30°, text, picture, two
shapes); every corner square, side bar and middle grip checked: fully drawn pixels, a 1 screen px blue edge around white,
its size in screen pixels, centred on its point within half a pixel, a bar along its edge, the app's canvas showing exactly
that; then the side bars of the rectangle with the mouse (pointer, a 24 px drag, the bar's end grabs, 9 px beside does not).
About 2 minutes. `DTOUT` for the output folder (report.json, screen images).

## Files

- `audit.js`: the screens and the run (the one command).
- `page-audit.js`: the measuring, inside the page.
- `summary.js`: the verdict.
- `handles.js`: the handle test (round 85).
- `cdp.js`: starts and stops the headless Edge (DevTools protocol).
