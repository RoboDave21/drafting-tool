# Sharp at every scaling (his rule, for everything visible)

Part of the handover notes: start at [START.md](../START.md). The one home of the rule "Sharp at every scaling": sizes,
screen-pixel units, whole screen pixels, text in the middle, pills even in their track, handles. The rest of the look:
[guidelines.md](guidelines.md); icons: [icons.md](icons.md); mouse pointers: [pointers.md](pointers.md); number fields: [fields.md](fields.md).

His wish: "At all sizes the icons, the fields, the text, everything should stay sharp, aligned, most importantly aligned,
centred. It should just look right." His PCs run Windows at **100 %** (most), **150 %** (a few) and **125 %** (fewest),
Edge zoom 100 %. All three must look right, in that order.

**Why things go soft.** At 125 % one CSS pixel is 1.25 screen pixels, at 150 % 1.5. The browser rounds each edge, text line
and icon that is not on whole *screen* pixels on its own, so things land a pixel apart, edges look soft and 1 px lines smear. Multiples of **4 CSS px** are whole at all three
scalings (4 → 4 / 5 / 6); multiples of 2 only at 100 / 150 %; odd sizes only at 100 %.

**The rules** (every new tool, icon, field, menu, panel, dialog):
1. **Heights of controls are multiples of 4 CSS px.** Fields, buttons, switch tracks, on / off tiles, size lists:
   **24 px high** (his choice); in the Settings window **28 px** (his wish, [ui-bars-keys.md](../features/ui-bars-keys.md), "Settings window"). **Widths:** a box that holds something is as wide as its content and its even room
   ([guidelines.md](guidelines.md), "Even room", his rule of round 129, which wins over the old "widths in multiples of
   4"), in whole screen pixels at each scaling (js/ui-room.js); fields keep their widths ([fields.md](fields.md)). Icon
   buttons at least **24 × 24** (`.btns button`, Lock: never narrower than high); picture tiles
   (icon over word) may be taller. The left toolbar's buttons all one square, as wide as high (as Select; his wish), whatever they show, and at most 36 px high (ui-pixels.js
   `fitToolbar` makes them lower on a short window, down to about 24 px, in whole screen pixels, with as many free pixels above the 20 px icon as
   below it). The tabs 32 px, the tab row 8 + 32 (the app's window not maximised: one screen pixel more above the tabs, as high as Windows' buttons there; [windows-desktop.md](../features/windows-desktop.md), row "Window without a title bar").
2. **Bars are a whole number of screen pixels high**, so everything below starts on whole pixels: padding and row gaps in
   multiples of 4 (top bar 6 + 24 + 6, the style bar's rows 24 with 12 between them: row gap 4 + `.brk` 4 + 4). Borders are
   fine: the browser rounds a border to whole screen pixels.
3. **Small gaps and hairlines that cannot be a multiple of 4 use screen-pixel units** (set in `index.html`, updated when the
   scaling changes): `--hair` = exactly 1 screen pixel, `--g2` = 2 CSS px rounded to whole screen pixels (2 / 3 / 3), `--g6` = 6 CSS px rounded down to whole screen pixels
   (6 / 7 / 9: the gaps around a tab's `×`). A 1 px
   `box-shadow` line (pill frame, colour picker edges, the squares' inner edge, the wheel's hover ring) is `var(--hair)`,
   never `1px` (a box-shadow is not rounded). A 1 px high element is
   `height: var(--hair)`. The gap around a switch pill is the option's transparent border `var(--g2)`, the same on all four
   sides at every scaling; so are the 2 px between the buttons of a set (`.btns`).
4. **Every box sits on whole screen pixels**: ui-pixels.js `snapIcons` sizes the boxes by the even room first (ui-room.js
   `evenRoom`), then moves each field, button, switch option, group word and
   menu label of the bars, open menus and open dialogs (`BOX_SEL`), then the colour squares, then the icons. A new control
   uses the existing classes or is added to `BOX_SEL`.
5. **Icons are drawn in screen pixels** by Astra's method ([icons.md](icons.md)): each icon a picture of N x N screen
   pixels for the scaling, drawn again when it changes. `snapIcons` centres the icon's **picture** in its button on whole
   screen pixels: up and down always, left and right when the icon is all the button shows (not in a box sized by the even
   room: there its room places it).
6. **Text sits in the middle of its control.** Inter's digits and capitals sit high in their line, and each scaling rounds the
   line differently. Word buttons: `line-height: 22px; padding-top: .5px`; switch words in menus 1 screen px lower; fields
   `padding-top: .5px`; nudges that differ per scaling at the end of `css/menus.css` (`:root[data-px="125"]` …). Letter, value and unit of a field stay on one baseline. Measure, never guess: the amounts in
   the CSS were measured on screen images.
7. **What cannot be whole stays visible as at most half a screen pixel**, never more: a 1 px line in an even box (the 0.1 mm
   width sample at 100 %, his choice: "Width samples" below; the Ends icons' line), text widths (placed in fractions of a pixel from side to side), the colour squares' 2 px
   gaps at 125 % (alternately 2 and 3 screen px), the colour picker's 12 px bars in their 24 px rows at 125 %, the handles
   that follow a value. Windows smooths text, never as crisp as an icon (measured: 0.52 to 0.68 of a field's ink in full pixels, at
   every scaling).
8. **Rounded colour areas that must be exact** (the colour picker's before / now strip) are drawn on a canvas pixel by pixel;
   the browser's rounded corners can leave a faint pixel outside the edge at 125 / 150 %.
9. **Pills evenly inside their grey track** (his report on the conveyor's pills; "please always keep an eye out for that"): in
   every switch track (`.seg` in the bars, menus, panels, dialogs, the colour picker; picture tiles, size grids, hatch tiles) the grey from the **track's** edge
   to the nearest pill is the same on all four sides, and the grey between two pills the same everywhere (twice the outer
   gap: `--g2` on each side of a pill), at 100 / 125 / 150 %. The options fill the track with no free space at an end: flex
   options as they are, grids with `1fr` columns, `var(--g2)` padding and `calc(2 * var(--g2))` gaps (never fixed columns
   that leave the track wider than the pills). ui-pixels.js `evenPills` gives every shown option whole screen pixels that fill
   the track exactly (widths of one row may differ by one); a new track uses `.seg` in the bars, a `.pop` or a dialog.
10. **The letter in a field is the value's size**: `.fld .k` 13 px like the value, so both have the same top and bottom at
   every scaling. Units stay 12 px on the value's line (`.u`: mm, m, °), except `%` (`.u.pc`, 13 px: as high as the digits).
   Words in a field (`Columns`, `Count`, `Other` …) are `.k` too, 13 px.
11. **Fields have fixed widths, multiples of 4**: the table in [fields.md](fields.md); the pixel test measures every field.
12. **Handles on the canvas are drawn in screen pixels**: render-marks.js `DT.drawBar` (middle grips and side handles: 13 × 5 CSS
   px) and `DT.drawSquare` (corners: 9 × 9) round to odd screen pixels (13 × 5 / 17 × 7 / 19 × 7 and 9 / 11 / 13 at 100 /
   125 / 150 %), centred on the screen pixel under the point, a blue edge of 1 screen pixel around white; new marks use them. Which object gets which handles: [modify.md](../features/modify.md), row
   "Handles of a selection". `node tests/pixels/handles.js` measures them.

**How to check:** [testing.md](../testing.md), "Sharp at every scaling" and "Which tests to run" (`tests/pixels/`, screen
images at 100 / 125 / 150 %, light and dark). The test opens every menu,
panel and dialog and says by itself when one is not covered.

## Width samples

The samples of the Width switch are bars (`.wline`, 16 px wide), which the browser centres on whole pixels. Their
thickness is set in screen pixels (round 87b, ui-bars.js `sizeWidthSamples`): a pill is an even number of screen pixels
high (20 / 24 / 30), so each sample is the nearest even thickness to 1 / 2 / 4 / 6 / 8 CSS px, each thicker than the one
before (100 %: 1, 2, 4, 6, 8; 125 %: 2, 4, 6, 8, 10; 150 %: 2, 4, 6, 10, 12 screen px), and sits exactly in the middle;
his choice (2026-11-08): the thinnest (the 0.25 mm sample) stays a 1 px hairline at 100 % (half a pixel low).
