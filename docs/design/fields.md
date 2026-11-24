# Number fields: the rule for every field

Part of the handover notes: start at [START.md](../START.md). The one home of the field rule (his wish in round 54: "a field
guideline for the future", after the Array panel's fields had been forgotten in the rounds that set the steps). **Every new
or changed number field follows this file** and is added to the inventory below; a field that cannot follow it says why in
its row. The overall look is in [guidelines.md](guidelines.md) ("Sharp at every scaling", [sharp.md](sharp.md), applies to fields too); typing,
the clipboard in [features/ui-bars-keys.md](../features/ui-bars-keys.md).

## How a field looks

- **One soft box** (`label.fld`, css "number fields like in Figma"): the field fill `--field`, no frame (a faint frame on hover,
  blue while typing), 5 px corners, **24 px high**. Inside from the left: the letter, word or small icon (`.k`, 13 px, `--text-4`;
  an icon on the 13 px grid), the value (13 px, `--text`, equal-width digits), the unit (`.u`, 12 px, `--text-4`; `%` is `.u.pc`,
  13 px). Letter, value and unit on one base line (`align-items: baseline`); at the sides the letter (or the value) and the unit
  have as much room to the field's edge as above and below them (the even room, [guidelines.md](guidelines.md); ui-room.js
  sets the field's padding in whole screen pixels: about 5 px at 100 %), 5 px between the parts.
- **The unit is inside the field**, always on the right, never a word after the field (the bar, menus and panels). Lengths show the
  drawing's unit (`.unitLen`: m, cm or mm), line widths and text sizes `mm` (on paper), angles `°`, opacities `%`, factors `×`.
  Dialogs (scale, calibration, Resize, Export) keep their own row look (a label, the field `input.num`, a muted word after it): they
  are forms, not tools (their value at the right end as far from the edge as above and below it: the even room); their fields step like the others where it makes sense (inventory).
- **A fixed width, a multiple of 4 px** (his wish: narrower). The value fills what the letter and the unit leave (`flex: 1 1 0`)
  and **scrolls inside** when it is longer: the field never grows, also not when the unit changes from m to mm. The width is
  chosen so the **longest standard value** fits without scrolling:

  | Kind | Longest standard value | Width |
  |---|---|---|
  | a value and its unit (line width, grid spacing, a height in mm) | 4 digits and a point: `20.00 mm`, `99.5 mm` | 76 px |
  | the same with an icon (corner radius, the menus' mm fields: PDF lines, hatch line width) | `20.00 mm` | 96 px |
  | the same with the list button (text height) | `14.15 mm` | 96 px |
  | an angle with its icon (Position) | 3 digits, the point and one decimal: `359.9 °` (a direction, 0 to 359.9) | 80 px |
  | an angle or factor with its icon in a menu (hatch Angle, Scale; one above the other) | `359.9 °` / `12.50 ×` | 84 px |
  | `%` (all opacity fields, Tolerance, Turns black) and Close gaps (px) | `100 %` | 76 px |
| the zoom (`%`, top bar) | `9999 %` (the largest zoom, 4 digits) | 64 px |
  | a letter, a length (Size W / H, Position X / Y) | a minus, 6 digits and the point: `-12345.6 mm` | 116 px |
  | a word and a value (the Array panel: Columns, Rows, Count, Angle, X, Y) | 6 digits (lengths), `1000` (counts) | 108 px (Diameter 136, the centre's X / Y 104) |
  | a word and mm (the conveyor's `Other` width) | `1500 mm` | 112 px |

  Measured in Inter 13 px: a digit 7.6 px, the point 3.6 px, `mm` (12 px) 19.4 px. A field whose longest value is not one of these
  gives it on its input as `data-fit="…"` (for example `data-fit="-12345.6"` on W, H, X, Y, `data-fit="999."` on the corner radius; `data-fit="12"` on Close gaps); the pixel
  test reads it, a length field with `mm` (the widest unit), from the field's exact width. His rule for the longest value (round 110b):
  the digits he names and the point, never one digit more (6 digits: `-12345.6`, not `-123456.7`); every angle field shows
  3 digits, the point and one decimal in full (`359.9`, his rule of round 125); a longer value (`-123456.7`, a second decimal
  such as a construction line's `179.99` or the hatch's `359.99`) hides its last digit until the field is clicked. Measured on screen images at 100 / 125 /
  150 %: the last pixel of `-12345.6 mm` has 2 to 4 screen px free.
- **Sharp at every scaling**: the rule in [sharp.md](sharp.md); a field uses the classes `.fld`, `.k`, `.u` (so `snapIcons` handles it).
- **Auto shows greyed** (round 75): a field whose value Auto gives (Width, the text height) shows that value with the faded
  value of a disabled field (`.fld.auto`, `--fld-dis` on the value only), but takes typing and steps; while it has the cursor
  the value is plain, and a typed or stepped value turns Auto off.
- **Greyed, never hidden**: a field that does not apply now is `disabled` (the box fades, `--fld-dis`; in a menu row `rowOff` with
  the reason in its tip), so nothing moves.
- **Angles count counter-clockwise** (round 74, his rule, the Einheitskreis): 0° to the right, 90° up, in every field, typed
- **A direction is 0 to 359.9** (round 110, his rule): every field, typed box and label that shows a direction (the
  Position angle, the hatch Angle, the angle while drawing, the angle next to the mouse, the measuring tool) shows 0 up to
  under 360, never a minus (`DT.dirAngle`): `-20` gives 340; at 340, `-20` typed after the value gives 320; `380` gives 20;
  `360` gives 0. The wheel and Up / Down go round (`wrap` in the spec: 359.9 + 0.1 = 0, 0 - 0.1 = 359.9). Amounts keep their
  sign: the turn of Rotate by reference and of the rotate handles of several objects, the Array's Angle (how far to fill,
  1 to 360); construction lines show 0 to 180. The drawing keeps its numbers (a shape's `rot` -180 to 180, the hatch
  angle -180 to 180), so the file format does not change.
  box, label and toast; a field shows the drawing's clockwise `rot` with its sign turned.
- **The tip says the steps**: "Click into it, then the mouse wheel: … per notch (rough), Up / Down: … per press (fine). Shift: …".

## How a field works

- **A click selects the whole value**, so typing replaces it (the field's id in the click-selects-all list of ui-fields.js, or its own
  listener as in array.js). A second click places the cursor.
- **Typing: only what the field shows is worked out** (round 110b, his rule: "the calculation shouldn't happen with invisible
  numbers"; `DT.parseEntry`): `500` sets 500, `-500` sets -500, typed over the selected value or into an emptied field alike;
  `=-500` is -500 too. To add or take away, a second click puts the cursor after the shown value and the whole text is worked
  out (`2000+500`). Calculations in every field (`DT.calc`: lengths with units `2 m + 50 cm`, sizes in mm `DT.parseMm`, plain
  numbers and factors `DT.parsePlain`); comma or point. Dialog fields (scale, DPI, pixels, page) take a plain number.
- **Enter, Tab or a click elsewhere** take what was typed (the field's `change`). **Esc** throws away what was typed and shows the
  value from before (ui-fields.js keeps it in `data-orig` from the first key; steps already made stay). Exceptions: the Array panel (Esc
  cancels the array, Enter makes it) and the colour picker (Esc goes back to the colour from before).
- **Up / Down and the mouse wheel** step the value once the field has the cursor (`stepper(el, spec)` in ui-fields.js, `DT.ui.stepper`);
  over a field without the cursor the wheel does nothing, over the drawing it zooms. The steps work from the value the field shows.
  The drawing follows at once; a row of steps is **one Undo step** (800 ms after the last step, or when the field is left). His rule:
  **the wheel rough, the keys fine**; Shift bigger. Per kind:

  | Kind | Up / Down | Wheel | Shift | Spec |
  |---|---|---|---|---|
  | distance in the drawing's unit (W, H, R, X, Y, grid, the Array's X / Y / Diameter / centre) | 0.1 unit | 1 unit (decimals kept) | keys 1, wheel 10 units | `{ step: 0.1, big: 1, wheel: 1, wheelBig: 10, keep: true }` (ui-fields.js `FINE`, array.js `DIST`) |
  | line width in mm on paper (Width, hatch Line width) | 0.01 mm | 0.1 mm to the next 0.1 | 1 mm | `{ step: 0.01, wheel: 0.1, big: 1, grid: 0.01, min: 0.05, max: 20 }` (hatch width 0.01 to 20) |
  | % (every opacity, Turns black, Tolerance) | 1 % | 5 % to the next multiple of 5 | 25 % (Tolerance 5 %) | `{ step: 1, wheel: 5, big: 25, min: 10, max: 100 }` (Turns black 5 to 95, Tolerance 0 to 60) |
| the zoom in % (round 135) | 1 % | 10 % to the next multiple of 10 | keys 10 %, wheel 100 % | `{ step: 1, wheel: 10, big: 10, wheelBig: 100, commit: false }`, 1 to 9999 % (`DT.ZOOM_PCT`); no undo step |
  | count (Columns, Rows, Count; Close gaps in px) | 1 | 1 | 10 (Close gaps 5) | `{ step: 1, min: 1 }`: whole numbers only, a typed 2.6 becomes 3 |
  | angle (Position angle, the Array's Angle, hatch Angle; round 74, his wish, was 1° / 15°) | 0.1° | 1° (decimals kept) | keys 1°, wheel 10° | `{ step: 0.1, big: 1, wheel: 1, wheelBig: 10, keep: true }` (ui-fields.js `ANGLE` with `wrap: true`: a direction goes round at 360; array.js `ANGLE`, an amount, without) |
  | scale factor (hatch Scale) | 0.1 | 0.5 to the next 0.5 | 1 | `{ step: 0.1, wheel: 0.5, big: 1, grid: 0.01 }` |
  | a value with standard sizes (PDF lines) | the next size of its list | the same | the same | `{ list: [...] }` |
  | text height (his wish) | 0.1 mm (a value between goes to the next 0.1 first) | the next size of its list | keys 1 mm, wheel the list | `{ list: TEXT_HEIGHTS, step: 0.1, big: 1, grid: 0.1, min: 0.3, max: 150 }`: the list only on the wheel (ui-fields.js `nextValue`: a list with its own `step`) |
  | a size in real mm with a standard grid (the conveyor's width and height) | 10 mm | 50 mm | 100 mm | `{ step: 10, wheel: 50, big: 100 }` |
  | colour values (the colour picker) | 1 (C 0.005) | 5 to the next multiple of 5 (C 0.01) | 10 (C 0.05) | colorpick.js `FIELDS` |
  | dialogs: a scale, a resolution | the next usual value | the same | the same | `{ list: SCALES }`, the DPI list |
  | dialogs: a pixel width | 10 px | 100 px to the next 100 | 100 px | `{ step: 10, wheel: 100, big: 100 }` |
  | dialogs: an Auto size in the plant in m (round 89, his wish) | 0.01 m | Text 0.1 m, Lines 0.05 m, to the next multiple | keys 0.1 m; wheel Text 1 m, Lines 0.5 m | `{ step: 0.01, big: 0.1, wheel: 0.1 / 0.05, wheelBig: 1 / 0.5, grid: 0.01 }` (`wheelBig` without `keep`: Shift + wheel its own step) |

- **Limits and clamping**: a step beyond a limit stops at the limit; from the limit nothing happens. A typed value beyond the limits
  is clamped and the field shows what counts (`150 %` shows `100`). Sizes never 0 or below (`pos`), the corner radius at most the
  largest that fits (`DT.maxCornerR`), line widths 0.05 to 20 mm, opacities 10 to 100 %. A value that is not a number shows the old
  value again.
- **Decimals shown**: lengths as the drawing shows them (`DT.fmt`: up to 3 decimals in m, 2 in cm, 1 in mm, no trailing zeros), line
  widths at most 2 decimals (a typed 0.356 becomes 0.36; the hatch Line width 3 below 1 mm, round 76), text heights up to 2 decimals, % whole numbers, the Position angle 1 decimal
  (hatch and construction lines 2, the Array's Angle as typed, up to 4), counts whole. A step keeps the decimals of the shown value where the kind says so (`keep`).
- **Not every number steps**: lengths typed from a plan into the calibration dialog start empty and are typed exactly
  (no stepper); names in the pipe table are text; the typed boxes while drawing (`.typein`: sizes, the Offset distance, a middle
  grip's distance, the angle of Rotate by reference, the factor of Resize by a factor, round 80 the real length of Resize with
  two points `L` and a bent line's radius `R`) are typed only, Enter / Esc / Tab as in
  [drawing-tools.md](../features/drawing-tools.md), "Typed sizes while drawing" (the factor box: `× 1` at the mouse, `2`, `0.5`,
  `1,5`, `150%`; no width of its own, it grows with what is typed like the other `.typein` boxes; a factor of 0 or below is not
  taken, the box waits).

## Adding a field (recipe)

1. HTML: `<label class="fld" title="what it is. Click into it, then …"><span class="k">…</span><input type="text" id="…"><span class="u">…</span></label>`
   (a `%` field: `class="pct"` on the input and `<span class="u pc">%</span>`; a length: `class="u unitLen"`).
2. CSS: give it a width from the table above (by id, `:has(#id)`, or its menu's rule); never a width on the input.
3. ui-fields.js: its id in the click-selects-all list; in the file of its bar, menu or panel an `onchange` handler that ends with `apply(patch)` or `DT.commit()` (with
   `typed(el, now, parse)` for `+n`), `setVal` in `refresh`, and `stepper($('id'), spec)` with the spec of its kind (table above).
4. If its longest value is not the one of its kind: `data-fit="…"` on the input.
5. Pixel test: a field inside a screen the test opens is checked by itself (its width and height multiples of 4, its longest value
   fitting: "number field not a multiple of 4 px", "number field too narrow"); a field in a new menu or panel needs that menu in
   `tests/pixels/audit.js` (`CLICK`, `HOVER` or `DLG`; forgotten, the test names it). Run the pixel test for that screen
   ([testing.md](../testing.md)).
6. Manual (its file in `docs/manual/`) and the inventory below.

## Inventory: every number field of the app

Width in CSS px.

| Field | Where | Kind | Width | Notes |
|---|---|---|---|---|
| `lineOpacity` | style bar, Line | % | 76 | |
| `fillOpacity` | style bar, Fill | % | 76 | |
| `widthIn` | style bar, Width | line width | 76 | the switch beside it: `A` = Auto (round 75: 0.2 m in the plant; round 87b, his wish: the letter A in a pill as wide as the samples', was the word Auto, 36 px) then 0.25 / 0.5 / 1 / 2 / 4 mm (round 90; until then 0.1 to 2 mm); no list, any width typed; shown with up to 2 decimals; with Auto on the width Auto gives, greyed; a typed or stepped width turns Auto off (also a pipe's, a conveyor's) |
| `textHIn` | style bar, Text | text height | 96 | the list behind its arrow starts with `Auto · n mm` (round 75: 1.4 m in the plant, the height it gives here); the wheel walks the sizes (0.7, 1.0, 1.2, 1.4, 1.8, 2.5, 3.5, 5, 7, 10, 14, 20, 24 mm; 24 since round 90), Up / Down 0.1 mm, Shift 1 mm; shown with up to 2 decimals (`14.15 mm` fits, measured); with Auto on the height Auto gives, greyed; a typed or stepped height turns Auto off; the only text-height field |
| `geoW`, `geoH`, `geoX`, `geoY` | Size, Position | distance | 116 | `data-fit="-12345.6"`; W / H read-only while a shape is drawn (they show the typed size) |
| `geoR` | Size | distance | 88 | the corner radius, never below 0; `data-fit="999."`; its stepper stops at `DT.maxCornerR` |
| `geoA` | Position | angle | 80 | `data-fit="359.9"`; a direction, 0 to 359.9, the wheel and keys go round; counter-clockwise (round 74): a line its direction, a shape `-rot` shown (the drawing keeps `rot` clockwise on the screen); a construction line 0 to 180 |
| `gridSize` | top bar | distance | 76 | |
| `zoomIn` | top bar, after `Fit` | % (zoom) | 64 | `data-fit="9999"`; whole per cent, no decimals (round 137); zooms around the middle of the view; follows the wheel and Fit; not part of the drawing (no undo) |
| `picOpacity` | Image / PDF | % | 76 | |
| `keyTol` | Background menu | % | 76 | Tolerance, 0 to 60, Shift 5 |
| `bwLevelIn` | Lines menu | % | 76 | Turns black, 5 to 95 |
| `planLineIn` | Lines menu | list | 96 | PDF lines: steps through `DT.PLAN_LINES`, takes any typed value from 0.02 to 1 mm |
| `inFillOpacity` | Fill menu | % | 76 | |
| `inGapIn` | Fill menu | count (px) | 76 | Close gaps 0 to 12, `data-fit="12"` |
| `hatchAngle` | Hatch menu | angle | 84 | a direction, 0 to 359.99 shown (`data-fit="359.9"`: the second decimal scrolls), the wheel and keys go round; counter-clockwise, 2 decimals shown; stored -180 to 180 |
| `hatchScale` | Hatch menu | factor | 84 | 0.05 to 200; as wide as the Angle above it |
| `hatchOpacity` | Hatch menu | % | 76 | |
| `hatchWidth` | Hatch menu | line width | 96 | 0.01 to 20; with `Auto` on it shows the Auto width, a typed or stepped one turns Auto off; round 76: up to 3 decimals below 1 mm when needed (`0.025`), 2 from 1 mm (`DT.hatchWidthRound`) |
| `convWIn` | conveyor panel | real mm | 112 | a 4-digit width (`1500`) |
| `convHIn` | conveyor panel | real mm | 76 | side view only, else greyed |
| `arrCols`, `arrRows`, `arrCount` | Array panel | count | 108 | Shift 10 |
| `arrDx`, `arrDy` | Array panel | distance | 108 | spacing or gap; a direction button beside each |
| `arrFill` | Array panel | angle | 108 | `data-fit="359.9"`; 1 to 360, an amount (the direction button beside it: counter-clockwise by default) |
| `arrDiam` | Array panel | distance | 136 | |
| `arrCx`, `arrCy` | Array panel | distance | 104 | |
| colour picker R, G, B | colour picker | colour value | 76 | gaps 6 px |
| colour picker Hex, L / C / H | colour picker | colour value | 240 / 92 | Hex one field with `#` as its letter; L %, C, H ° |
| `scaleN`, `planScaleN` | Drawing scale, Plan scale dialogs | list of scales | 68 (dialog) | 1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000 |
| `autoTextIn`, `autoLineIn` | Drawing scale dialog, `Auto sizes in the plant` (round 89; replaced the `Annotations as at` dropdown of round 75) | Auto size in the plant (m) | 68 (dialog) | Text 0.01 to 20 m, Lines 0.01 to 5 m; typed with `+n` and units (`120 cm`); stored in whole real mm, shown with up to 3 decimals; every step and every typed key resizes the drawing's Auto objects at once (a preview, no undo step); Esc after typing puts the value back and keeps the dialog open, Esc again is Cancel; Enter is OK as in every dialog; the note under them says what they give on paper at the scale typed above; `Standard` = 1.4 / 0.2 m |
| `exDpi` | Export dialog | list | 68 (dialog) | 72, 96, 150, 200, 300, 400, 600, 1200 |
| `exPx` | Export dialog | pixels | 68 (dialog) | 10 / 100 px |
| `calibLen` | calibration dialog | typed length | 68 (dialog) | typed exactly, no steps (`realLen` of the Resize dialog gone in round 80) |
| `pdfPageN` | `Which page?` dialog (a multi-page PDF) | count | 68 (dialog) | starts at 1; Up / Down and the wheel 1 page, Shift 10, from 1 to the page count; a typed number is rounded and kept within the pages, anything else shows the page before; Enter is OK, Esc or Cancel imports nothing |
| pipe table cells | Edit table… dialog | names, mm | 64 (dialog) | a table to type in |
| `typeIn0`, `typeIn1` | at the mouse while drawing | typed box (`.typein`) | grows with the text | sizes, lengths, angles, the diameter, the angle of Rotate by reference, the factor of Resize by a factor (`×`, `%` allowed), round 80 the real length of Resize with two points (`L`, the distance shown first) and a bent line's radius (`R`, `∞` while straight; a minus = the other side); typed only, Enter applies, Esc puts back |
| `offsetIn`, `segIn` | at the mouse | typed box (`.typein`) | grows with the text | the Offset distance (remembered in the drawing, `toolChoices.offset`) and a middle grip's distance; typed only |
| `helpFind` | Keyboard shortcuts window | a text field (the search), not a number | 200 | the soft field look (`.fld`, 24 px, the magnifier where the letter goes), no steps; Enter does not close the window, Esc clears it first |
