# Design guidelines

Part of the handover notes: start at [START.md](../START.md). Read this for anything visible: the overall look, colours,
fonts, the soft menu style, hover panels, the layout of the bars, and the rule "Sharp at every scaling" (its one home).
Icons and mouse pointers are in [icons.md](icons.md), number fields in [fields.md](fields.md).

## The rules in short

- **One consistent design** (his words): every menu uses the soft look below (switches with a raised pill, colour rows in
  two rows of 7 inside menus, rows of label + control); the top bars only where it really makes sense.
- **Which bar** (round 84, agreed with David; every future tool follows it): the **left toolbar makes something on the
  canvas** (shapes, lines, pipes, conveyors, text, callouts, dimensions, the helpers: construction lines and snap points);
  the **top bar and the style bar change what exists or the view** (files, zoom, scale, Snap, Grid, Axes, the zero point,
  Measure; the styles, Arrange, Modify, Image / PDF with Cut out of a plan). The one exception, his choice: `Edit points`
  stays on the left, after Select (like Illustrator). The order: [ui-bars-keys.md](../features/ui-bars-keys.md), "Left toolbar".
- **Hover panels** open where the mouse rests on a tool button; a click on the button or inside the panel never closes
  them, only leaving does. **Only one at a time** (row "One hover panel at a time" below). Every new hover panel is
  registered with ui-popups.js `hoverPanel(btn, pop, set, can)`, never with its own mouse handlers. A panel of the left
  toolbar is placed with ui-panels.js `placeSide(pop, btn)` at the **end** of its refresh (after its notes are filled in, so
  it is measured at its real height), beside its button and inside the window; an open panel is placed again when the window
  changes size (round 84: the Dimension panel, now low in the toolbar, reached below the window). A click menu that belongs to a
  tool in use stays open while that tool works on the drawing (the Fill menu while picking areas). Tool options sit next to
  their tool and show on hover only ([START.md](../START.md), "Working with David").
- **Live preview on hover:** a button or menu entry that changes the drawing in one click (round 79: every one, David
  2026-11-07) shows its real result while the mouse rests on it, the shapes as they are now at 30 % behind it; leaving puts
  everything back, a click applies it. A new entry of that kind gets one with preview.js `DT.preview.attach(btn, fn, arg)`
  or `attach(btn, run, key, touches)` (the command must change the drawing only through `DT.doc` / `DT.sel`, find its objects
  through `DT.selected()` when it runs, and end with `DT.commit()`); details in
  [modify.md](../features/modify.md), row "Live preview on hover".
- **Greyed, not hidden:** a setting that does not apply now is greyed (its tip starts with why), so no menu changes height.
- **Tooltips** are the app's own (round 83), never the browser's: section "Tooltips" below.
- **Motion** (round 87): subtle and uniform, through the shared tokens; closing instant, nothing on the canvas moves:
  section "Motion" below.
- **Pick one = switch, on / off = blue:** a choice of one among a few is a switch (`.seg`: the grey track, the chosen option
  a raised pill); a setting that is on or off by itself is a button that turns blue (`--sel-bg`) when on, its icon or letter
  keeping its colour; actions stay plain buttons. **On / off buttons inside menus** (the text menu's Bold / Italic /
  Underline, the hatch's `Auto`): a `.togs` row of separate tiles, 28 × 24 px, in the track's grey (`--seg-track`) with
  6 px corners, 4 px apart, `--btn-hover` under the mouse, `--sel-bg` when on; the row starts at the control column like
  the switches. Never put several on / off settings into one switch track: it reads as "only one". **Auto among sizes**
  (round 75): where Auto and fixed sizes exclude each other, Auto is the first choice of the same switch (`Width`: a pill `A`
  before the samples, its tip says Auto; round 87b, his wish: was the word `Auto`, 36 px) or the first entry of the list (`Auto · 3.5 mm`), and the field shows the size it gives
  greyed ([fields.md](fields.md)); a menu with no switch of sizes keeps an on / off tile (the hatch's `Auto`).
- **Number fields:** every number field follows [fields.md](fields.md): a fixed width (a multiple of 4 px, just wide enough
  for its longest standard value), the unit inside, the steps of its kind (the wheel rough, Up / Down fine, Shift bigger),
  Enter / Tab take, Esc throws away what was typed, greyed never hidden.
- **Buttons never change place** with the selection (row "Style bar layout" below).
- **Flat like Figma:** fills instead of frames, colour tokens for light and dark (the colour rule below).
- **Colour squares:** 20 × 20 px, 5 px corners like fields and switch pills, 2 px apart in the bars, 4 px in the menu grids.
  The chosen one stays 20 × 20: a 2 px ring in the text colour (`--text`) at its outer edge, 1 px of the bar's colour, then
  the colour inset 3 px with concentric corners; nothing sticks out over a neighbour. The edge of a square is the colour's own
  shade, only where it would melt into the background (white in light, black in dark). Every square sits on whole screen
  pixels (`snapIcons`). A real pick pops the square (`--motion-base`, round 87; was 0.22 s); a redraw does not. Details: [style.md](../features/style.md),
  row "Colour squares".
- **Colour picker:** the app's own panel, used by every colour wheel and `Edit colour…`; never the browser's
  `<input type=color>`. It is a menu like the others, built from the app's parts (the soft fields, a switch, grey tiles,
  normal colour squares, a wide borderless before / now strip drawn pixel by pixel on a canvas); it opens beside the menu
  its wheel is in, else under the wheel; live while changing; a click outside or Enter keeps it (one undo step), Esc goes
  back. In OKLCH three bars (Lightness, Chroma, Hue) take the place of the field and hue bar, each painted with the colours
  it would give; what the screen cannot show is striped grey, never a false colour. Details: [style.md](../features/style.md),
  row "Colour picker".
- **Palettes** (the shape and text colours, the 12 places, the own colour, per drawing): [style.md](../features/style.md).
- **When something looks off again** (his question): measure it first with the pixel test, fix the cause everywhere it
  occurs (not only where it was seen), and extend `tests/pixels` so this kind of fault is caught from then on; add the rule
  here.

## Sharp at every scaling (his rule, for everything visible)

His wish: "At all sizes the icons, the fields, the text, everything should stay sharp, aligned, most importantly aligned,
centred. It should just look right." His PCs run Windows at **100 %** (most), **150 %** (a few) and **125 %** (fewest),
Edge zoom always 100 %. All three must look right; 100 % first, then 150 %, then 125 %.

**Why things go soft.** At 125 % one CSS pixel is 1.25 screen pixels, at 150 % 1.5. A size, position or line that is not a
whole number of *screen* pixels is rounded by the browser, each edge, each text line and each icon on its own, so things land
half a pixel or a pixel apart, edges look soft and 1 px lines smear over two pixels. Multiples of **4 CSS px** are whole at all
three scalings (4 → 4 / 5 / 6); multiples of 2 only at 100 / 150 %; odd sizes only at 100 %.

**The rules** (every new tool, icon, field, menu, panel, dialog):
1. **Heights and widths of controls are multiples of 4 CSS px.** Fields, buttons, switch tracks, on / off tiles, size lists:
   **24 px high** (his choice). Square icon buttons stay square: **24 × 24** (`.btns button`, Lock). Picture tiles (an icon
   over a word) may be taller (their height comes from the content). Colour squares 20 × 20. The left toolbar's buttons
   36 px wide and at most 36 px high (ui-pixels.js `fitToolbar` makes them lower on a short window, always in whole screen pixels
   and with as many free pixels above the 20 px icon as below it). The tabs 28 px, the tab row 4 + 28.
2. **Bars are a whole number of screen pixels high**, so everything below (toolbar, canvas) starts on whole pixels: padding and
   row gaps in multiples of 4 (top bar 6 + 24 + 6, the style bar's rows 24 with 12 between them: row gap 4 + `.brk` 4 + 4).
   Borders are fine: the browser rounds a border to whole screen pixels (also for the layout).
3. **Small gaps and hairlines that cannot be a multiple of 4 use screen-pixel units** (set in `index.html`, updated when the
   scaling changes): `--hair` = exactly 1 screen pixel, `--g2` = 2 CSS px rounded to whole screen pixels (2 / 3 / 3). A 1 px
   line drawn with `box-shadow` (the switch pill's frame, the colour picker's edges, the colour squares' inner edge, the wheel's
   hover ring) is `var(--hair)`, never `1px` (a box-shadow is not rounded: 1.25 / 1.5 px looked soft). A 1 px high element is
   `height: var(--hair)`. The gap around a switch pill is the option's transparent border `var(--g2)`, so it is the same on
   all four sides at every scaling. The 2 px between the buttons of a set (`.btns`) is `var(--g2)`.
4. **Every box sits on whole screen pixels**: ui-pixels.js `snapIcons` moves each field, button, switch option, group word and menu
   label of the bars, the open menus and the open dialogs (`BOX_SEL`), then the colour squares, then the icons. A new control
   uses the existing classes or is added to `BOX_SEL`.
5. **Icons are drawn in screen pixels**: ui-pixels.js `pixelIcon` draws every icon of the bars, toolbar, open menus and dialogs
   again for the scaling: line centres on pixel centres, filled edges on pixel edges, symmetric about the icon's middle,
   lines **1 screen pixel** wide (his choice for 150 %: thin and crisp; 2 px looked bold). At 100 % nothing changes. New icons
   still follow [icons.md](icons.md) (16 px grid, 1 px lines on half pixels, shown 1:1 with `svg(inner, size, grid)`), so they
   are sharp at 100 % and the redraw has whole numbers to work from. Then `snapIcons` centres the icon's **drawing** (not its
   square) in its button on whole screen pixels: up and down always, left and right when the icon is all the button shows.
6. **Text sits in the middle of its control.** Inter's digits and capitals sit high in their line, and each scaling rounds the
   line differently. One-line word buttons: `line-height: 22px; padding-top: .5px`; switch words in menus 1 screen px lower;
   fields `padding-top: .5px`; where the three scalings need different nudges, a rule per scaling at the end of
   `css/style.css` (`:root[data-px="125"]` …). Letter, value and unit of a field stay on one baseline. Measure, never guess:
   the amounts in the CSS were measured on screen images.
7. **What cannot be whole stays visible as at most half a screen pixel**, never more: a 1 px line in an even box (the 0.1 mm
   line width sample at 100 %, his choice in round 87b; the other samples are sized to sit exactly in the middle:
   [icons.md](icons.md), "Width samples"; the 1 px line of the Ends icons), text widths (text is placed in fractions of a pixel from side to side), the colour squares' 2 px gaps
   at 125 % (2.5 screen px: alternately 2 and 3), the colour picker's 12 px bars in their 24 px rows at 125 %, the handles that
   follow a value. Text is smoothed by Windows and never as crisp as an icon (measured: the field letters and values 0.52 to
   0.68 of their ink in fully drawn pixels, the same at every scaling).
8. **Rounded colour areas that must be exact** (the colour picker's before / now strip) are drawn on a canvas pixel by pixel;
   the browser's own rounded corners can leave a faint pixel outside the edge at 125 / 150 %.
9. **Pills evenly inside their grey track** (his report on the conveyor's pills; "please always keep an eye out for that"): in
   every switch track (`.seg`: the bars' Width / Style / Ends, every menu, hover panel, the colour picker, the Array panel, the
   dialogs; the picture tile rows; the pipe and conveyor size grids, the hatch tiles) the grey from the **track's** edge to the
   nearest pill is the same on all four sides, and the grey between two pills is the same everywhere (twice the outer gap:
   `--g2` on each side of a pill), at 100 / 125 / 150 %. The options of a track fill it with no free space at an end: flex
   options as they are, grids with `1fr` columns, `var(--g2)` padding and `calc(2 * var(--g2))` gaps (never fixed columns
   that leave the track wider than the pills). ui-pixels.js `evenPills` then gives every option of every shown track a width and
   height of whole screen pixels that together fill the track exactly (the pills change by less than a screen pixel; widths
   of one row may differ by one screen pixel). A new track uses `.seg` inside the bars, a `.pop` or a dialog, so `evenPills`
   handles it.
10. **The letter in a field is the value's size**: `.fld .k` 13 px like the value, so letter and value have the same top
   and bottom at every scaling. The units stay 12 px on the value's line (`.u`: mm, m, °), except `%` (`.u.pc`, 13 px: as high
   as the digits). Words in a field (`Columns`, `Count`, `Other` …) are `.k` too and 13 px.
11. **Fields have fixed widths, multiples of 4**: the table in [fields.md](fields.md); the pixel test measures every field.
12. **Handles on the canvas are drawn in screen pixels** (round 85): render.js `DT.drawBar` (the middle grips and the side
   handles of a frame: 13 × 5 CSS px) and `DT.drawSquare` (the corners: 9 × 9) round each size to an odd number of screen
   pixels (13 × 5 / 17 × 7 / 19 × 7 and 9 / 11 / 13 at 100 / 125 / 150 %), centre it on the screen pixel under the point and
   draw a blue edge of exactly 1 screen pixel around white; a new handle mark uses them. Which object gets which handles:
   [modify.md](../features/modify.md), row "Handles of a selection". `node tests/pixels/handles.js` measures them.

**How to check:** the test pattern in [testing.md](../testing.md), "Sharp at every scaling", with the scripts in
`tests/pixels/` (one command, screen images at 100 / 125 / 150 %, light and dark; which screens: "Which tests to run"
there). The test opens every menu, panel and dialog and says by itself when one is not covered.

## Tooltips (round 83)

One shared system, ui-tips.js ([architecture.md](../architecture.md), row "Tooltips"); the text stays in `title` as always.
- **Look:** the menu look: `--pop`, a hairline frame `--line` (inset `var(--hair)`, one screen pixel) and `--pop-shadow`, 6 px
  corners; 12 px text in `--text`, lines 16 px, padding 4 / 8 px, so one line is 24 px high and each further line 16 px; at
  most 320 px wide (longer texts wrap), the width rounded up to a multiple of 4 px; placed on whole screen pixels.
- **Shortcut:** the control's key from the Keyboard shortcuts list (`help.js` `CATS`, the row's first keyboard key) as key
  caps after the text, 8 px after it: 16 px high, 4 px corners, `--btn`, 11 px weight 550, a small `+` in `--text-3` between
  keys pressed together (the caps of the shortcuts window, smaller). A tip text never repeats the key in brackets.
- **Timing:** shows after 0.5 s of rest on the control; while one is visible (or for 0.3 s after leaving it) the next control
  shows its tip at once; hidden at once on leaving, a mouse button, a key, the wheel, and when a hover panel, click menu,
  right-click menu or the colour picker opens; that control then shows none until the mouse leaves it. None on touch, none
  while a mouse button is held. **A button with a hover panel** (round 83b, David 2026-11-08: "they should also get a
  tooltip"): its panel opens first (0.15 s), its tip follows after the full 0.5 s (never at once, so it never flashes before
  the panel) and stands **beside the panel**, 4 px to its right, level with the button, so it covers neither the panel nor
  the button; moving into the panel ends it.
- **No tip where the control already shows its text** (round 83b, his wish: the Combine menu's entries show their name and
  description, the tip only repeated it): such a control gets an empty tip text (`''`).
- **Place:** 4 px below the control, centred on it; above when there is no room below or below would cover an open menu or
  panel; none when both would; at least 4 px from the window's edges. In an open dialog the tip lies inside the dialog.
- Measured with the pixel test, screens `tip` (one line with key caps) and `tipLong` (five lines).

## Motion (round 87, his wish: subtle and uniform, never showy)

One shared system ([architecture.md](../architecture.md), row "Motion"): the timings are tokens at the top of
`css/style.css`, used everywhere; no element gets its own timing.
- **Tokens:** `--motion-fast` 120 ms (the colours of hover and press), `--motion-base` 180 ms (what appears, the sliding
  pill, the colour square's pop), `--motion-ease` an ease-out (quick at the start, so nothing feels slow), `--motion-rise`
  4 px (a multiple of 4: whole screen pixels at every scaling).
- **What moves:** buttons, fields, switch options, menu entries and the tabs' hover fill change their colours over
  `--motion-fast`; click menus, hover panels, the right-click menu and its submenu, the colour picker, the dropdown lists and
  the Array panel fade in and rise 4 px into place; tooltips and dialogs (with their backdrop) only fade in (a tip sits at
  the mouse; a dialog's lists are placed inside it, a transform would move them); the pill of every switch track slides from
  the old choice to the new one, whatever changed it (a click, a key, Undo, a new selection), also across the rows of the
  size grids; a dragged tab's neighbours slide aside and the tab glides into its gap when dropped (round 90b). **Closing is always instant.** Switching from an open hover panel to the next one shows it at once (like the
  tips: the next tip while one is visible shows at once). A track inside a menu that is just fading in shows its pill in
  place (nothing slides while a menu appears).
- **What never moves:** the canvas and everything on it (the drawing, handles, guides, snap marks, the typed boxes), the
  layout (nothing changes size or place), the light / dark switch (every colour at once), greyed states.
- **End states are the still picture:** no animation keeps a value after it ends, the sliding pill is a stand-in that hands
  over to the real pill, so every rule of "Sharp at every scaling" holds as before. Anything that measures a menu while it
  rises (the snapping to whole pixels, submenus, the colour picker, the tips) measures its place at rest
  (ui-motion.js `DT.motion.still` / `rect`).
- **Reduced motion:** Windows' "Animation effects" off (`prefers-reduced-motion: reduce`) turns every animation and
  transition off. The tests run that way ([testing.md](../testing.md), "Motion in the tests").
- **A new menu or control** uses the existing classes (`.pop`, `button`, `.seg`) and so moves like the others; a new kind of
  movement takes its timing from the tokens and is added here.

## Rule for interface colours

Interface colours are tokens at the top of `css/style.css`, set for light and dark. Controls have fills, not frames (his
wish: flat like Figma); a 1 px transparent border keeps their size, hover shows a fill or a faint frame. A new button, menu
or dialog uses the tokens (`var(--text)`, `var(--pop)` …), never a hex code, and icons use `currentColor` (`ifill` for the
inside, `itone` for the grey inside of the marked object, `ired` / `igreen` / `ipink` for coloured strokes). The canvas and
what is drawn on it are not themed. Check both modes.

## Decisions

| Topic | Decision |
|---|---|
| Drawing font (round 67) | The text in the drawing is Arimo (not the interface font): [style.md](../features/style.md), row "Drawing font Arimo". The interface keeps Inter; the text editor on the drawing (`#textedit`) shows Arimo like the drawing. |
| Interface font (round 27e, his choice: the most legible screen font, "the best of the best") | Inter, Figma's font (compared with IBM Plex Sans, Atkinson Hyperlegible Next, Source Sans 3 and Segoe UI: made for interfaces, tall small letters, equal-width numbers, I / l / 1 told apart by options). `lib/InterVariable.woff2` (Inter 4.1, one variable file, SIL Open Font License, `lib/Inter-LICENSE.txt`), `@font-face` at the top of `css/style.css`, `font-display: block`; fallback Segoe UI, then Arial. On `body`: weight 450 (400 looked thin next to Segoe UI), `cv05` and `cv08` (l with a tail, I with serifs), `font-size-adjust: 0.5` (drawn as tall as Segoe UI's small letters at the same size, so every size in the CSS kept its meaning). Not Inter: the text editor on the canvas and the B / I / U tiles (the drawing's font), the text in drawings and exports. The labels drawn on the canvas (sizes at the mouse, snap point names) use Inter (render.js `UI_FONT`), 1 px smaller because a canvas knows no `font-size-adjust`. `document.fonts.ready` lines up the icons again (ui-pixels.js `queueSnap`). |
| Style bar layout (rounds 17c, 17d, 18, 59; his order: "position and then degrees and then I lock it") | Buttons never change place with the selection (his eyes should not have to search). Row 1: Line (colour, opacity), Fill (colour, opacity, Hatch), Width, Style, Ends, Text (size, the `A` menu), Shadow, Copy style (these are what gets copied); a forced break (`.brk`); row 2: Size (W, chain link, H, R), Position (X, Y, angle, Lock), Arrange (order, mirror, group / align / combine / array), Modify (Cut, Extend, Offset; then Resize and Rotate by reference as a second set, icon buttons, greyed without a selection); another break; row 3: `Image / PDF` (Crop, Background, Lines, Fill, the opacity field). The proportion lock is a chain link so it is not mistaken for the Lock padlock. Groups that do not apply are greyed (`.off`), never hidden. Row 1 needs about 1700 px; a 1536 px window (full HD at 125 %) wraps `Text` onto a line of its own, and `Modify` still ends row 2 there. |
| Number fields and spacing (rounds 17e to 18b, 27b to 27d; his requests: "fields like in Figma", "everything balanced", the spaces all the same) | Every number field of the bars is a `label.fld` (the look in [fields.md](fields.md)). The text height presets are a small list of our own (`#textHPop`, `.sizeList`, opened by the arrow inside the field) instead of the browser's `<select>`. One space everywhere, **20 px**: the style bar's column gap between groups (no group padding or border; a wrapped row starts without it) and the top bar's `.sep` (width 0, 4 px margins, plus the 6 px gaps between buttons of a cluster); inside Arrange 12 px between its three sets (they belong together), 2 px inside a set of buttons or swatches, 4 px between items of a group, 6 px after a group's word. The group words: 12 px, weight 600, `--text` (Figma's section titles). The left toolbar keeps its lines (its icons have no fill, so the lines group them): 6 px above and below each line plus the 3 px gap, a darker line; on a short window the buttons shrink to about 24 px. Row gap 6 px. The chain link is a ghost button. The two opacity fields have Figma's icon (`.k.opk`: a rounded square with a dot pattern). |
| Soft menus (rounds 37 to 37c; his wish: the earlier mock-up's "soft, modern" look on all similar menus, "one consistent design") | **Switches** (`.seg`, css "Switches"): a track `--seg-track` (light `#f0f0f0` = the field fill, dark `#3b3b3b`), 6 px corners; each option has a 2 px transparent border (`--g2`), its background clipped to the padding box, so the gap and the pill come from one edge of one element and are rounded to screen pixels together (measured: the same gap on every side at 100 / 125 / 150 %); options 24 px high, 12 px text in `--text-2`, a faint `--seg-hover` under the mouse; the chosen one (`.active`) a pill `--seg-on` (light `#ffffff`, dark `#575757`: lighter than the track, so it reads raised in dark too) with a hairline `--seg-on-line` as an inset shadow (radius 7 − 2 = the pill's 5 px, in proportion to the track) and no drop shadow (it made the pill look low). Text options are as wide as their word plus an equal share (`flex: 1 1 auto`); picture tiles (`.seg.tiles`) equally wide; `evenPills` makes them whole screen pixels. Used for the Mode rows, `Line colour`, the text menu's Align / Vertical, the shadow Kind and Distance, the array tabs and Spacing / Gap, the hover panels (arrowheads, dimension decimals and heads, Circle / Oval, Rectangle, polygons, pipe DN and bends, conveyor, callout, construction lines, bump size), the hatch tiles, the colour picker's format, the help window's categories, and in the style bar `Width`, `Style`, `Ends` (icon options 28 px wide). **Colour grids in menus** (`.pop .sw`): `repeat(7, 20px)`, 4 px gaps, so every menu colour row (text, shadow, Lines, Fill, hatch: 14 items, no none square) is two rows of 7, 164 px; the style bar's rows unchanged (one line, 2 px, with none for Line and Fill). **None squares in menus:** Fill's is the mode `Off`; Lines' is the switch `Original | One colour` (`#tintModeBtns`; One colour = the image's tint from before Original in this session, else the last tint used, `dt.lastTint`, else the text palette's first place). **Rows** (`.pform` / `.prow`, also `#textPop`, `#shadowPop`, `#hatchPop`): label column 72 px (`.plbl`, 12 px `--text-2`), 12 px, the control; `.prow.top` puts its label beside the first row of a colour grid; a greyed row (`rowOff`) takes no clicks and shows why in its tip. **Fields in menus:** `%` is a muted unit (`.u`) after the whole-number value; the mode rows of `.picPop` take two lines where an option has a `<br>` (`Black and<br>white`), all options as tall. **Widths:** `.picPop` 308 px, Text 265, Shadow 313, Array panel 306 (his wish: narrower; the fields keep their width). **The smoothing slider** has the soft look (a 4 px grey track `--slider-track`, the knob a pill with a hairline). The top bar (file, view, Snap, Grid) has no choice groups and is unchanged. |
| Pipe size pills (round 43e, his report: the number in the chosen size pill not centred; the size in the heading) | `#pipeDnBtns` has no borders: the pill is the whole button, 44 × 24 px, 4 px apart (grid gap, 2 px track padding), all multiples of 4 so every pill is a whole number of screen pixels at 100 / 125 / 150 %; ui-panels.js `refreshPipePop` moves the panel by the fraction needed to put the first pill on a whole screen pixel; equal-width digits (`tnum`), the text 1 px lower. Measured: exactly centred from top to bottom at every scaling, from side to side within half a pixel (a 1 is not symmetric). The panel is 258 px wide. Heading: `Size` on the left, the chosen (or selected pipe's) size and outside Ø on the right, `DN250 · Ø 273 mm`. |
| Conveyor panel (round 50, the AI's design; his brief: "as intuitive and easy to understand as possible, clean, simple, fitting the app") | A hover panel (`#convPop`) built only from existing parts, as rows of a word and its control (word column 44 px): **Type** and **View** as picture tiles in a switch (belt / screw seen from above, plan / side), **Width** the standard sizes as pills like the pipe sizes (40 × 24 px, 4 px apart, the first pill on a whole screen pixel), under them an `Other` field (mm) that always shows the width (a special width lights no pill), **Height** a field (side view only, else greyed with its reason), **Arrows** four picture tiles (Off, One way, Reverse, Both: a dotted centre line with the heads, Both pointing apart), **Motor** a word switch (`At the start | At the end`, greyed for belts), then the on / off buttons `Label` and `Auto width` (blue when on, as the pipe panel's), and the note `For the next conveyors` / `Changes the selected conveyors`. The heading shows the choice (`Belt · 800 mm`, `Screw · Ø 400 mm`). 296 px wide. Nothing is hidden or moves when the type or view changes (rows greyed); the width pills change to the sizes of the type. The right-click menu on conveyors adds `Reverse direction`, `Arrows ▸` (a text-only submenu in `#ctxSub`, the current value marked like the Shape submenu's) and `Hide label` / `Show label`, in the soft menu look. |
| Callout panel (round 64, the AI's design from the existing parts) | A hover panel (`#callPop`), 264 px wide, rows of a word and its control (word column 40 px): **Style** three picture tiles in a switch (`Number`, `On a line`, `Note`, the toolbar icons over the word), **Arrow** three picture tiles (`Filled`, `Open`, `Dot`, the arrowhead panel's icons), greyed with its reason for numbers (they have a dot), and the note `For the next callouts` / `Changes the selected callouts`. Measured with the pixel test (screen `call`): every pill even in its track; the tiles' pictures sit 1 to 2.5 px high (their ink, like other picture tiles). |
| Hatch menu (round 53, agreed from a mock-up; round 53d the `Auto` tile; round 63 the pattern tiles, his wish: a hatch in two clicks) | `#hatchPop` is a click menu like Shadow, with the rows of the Image / PDF menus (`.picPop`, 308 px; label column 72 px): **Pattern** six picture tiles in one grey track (`#hatchPatBtns`, `.seg.tiles`, a grid 3 × 2 filling the control column; a 40 × 20 picture drawn by `DT.hatchPreview` in screen pixels in the tile's text colour over the name, 11 px on a 16 px line; Off its ⊘; the chosen one the raised pill; the word `Pattern` level with the middle of the first row; the menu stays open after a tile); **Angle** and **Scale** soft fields with a small icon (the angle of the Position group, a double arrow) and their unit (°, ×); a divider (`.psep`); **Colour** a word switch `Like the line | Own colour` over the colour grid, **Opacity** a % field, **Line width** a mm field with the bar's line icon and an `Auto` tile (`.togs`, 8 px from the field, blue while on). Greyed rows while Off, never hidden. The bar's button: an icon menu button like Align (39 px) at the end of the `Fill` group, blue while the shown object has a hatch. Measured with the pixel test (screen `hatch`): no problems; the four full pictures sit 1 px high, Off and Organic 1 to 3 px low because their ink is smaller (looked at). |
| Keyboard shortcuts window (round 65, the AI's design from the existing parts) | The `?` window: title and search field (`.fld`) in one row, the category switch (`.seg`, six options filling the width), the chosen category in two columns of sections with key caps (flat `--btn` chips 20 px high, a small mouse icon for mouse actions), Close; 960 px wide, placed on whole screen pixels, the list as high as the tallest category, so the window never changes size. Key caps are a new part: use them (`#helpList kbd`) wherever keys are shown in a window. Details: [ui-bars-keys.md](../features/ui-bars-keys.md), row "Keyboard shortcuts window". Measured with the pixel test (screens `dlgHelp`, `helpFind`). |
| Light and dark mode (round 26, started by the coordinating chat; the flat look round 26b, his feedback: "Figma … looks much cleaner, much simpler … not a lot of line, not a lot of borders … flat and clean … the hover actions are subtle", slightly more contrast than Figma) | A sun / moon button (`#btnTheme`) at the top right, left of `?` (the icon shows the mode a click switches to). The choice is kept in `localStorage` `dt.theme`; without one the Windows setting (`prefers-color-scheme`) is followed, also when it changes. A small script in the `<head>` sets `data-theme` on `<html>` before the first paint (no light flash); every window follows a change made in another one (`storage` event). `<meta name="theme-color">` gets `--app` (the tab row), for the title bar of an app window. **Tokens:** every interface colour is a CSS custom property on `:root` (light) with a `:root[data-theme="dark"]` override; `color-scheme` follows, so scrollbars, select lists, checkboxes and sliders are drawn dark too (`accent-color` = the accent). The bar under `A` shows the text colour through `--tc` with a thin ring (`--sw-ring`). **Not themed, on purpose:** the canvas (the drawing is made for white paper: palettes, plans and exports are tuned for white), everything drawn on it (selection, handles, snap marks, construction lines, snap points, crop and export frames), the text editor on the canvas, the toast, the cursors; exports never change. The typed boxes while drawing are the one exception (they are fields of the interface). A dark canvas could be a later option. **The look:** flat like Figma's interface, neutral greys (no blue tint), each a small step stronger than Figma's (measured from his screenshots: Figma light panel `#ffffff`, fields `#f5f5f5`, dividers `#e6e6e6`, text `#1e1e1e`, labels `#7f7f7f`; dark panel `#2c2c2c`, fields `#383838`, hover `#444444`): light bars `#ffffff`, tab row `#ebebeb`, fields and buttons `#f0f0f0` without a frame (the 1 px border stays, transparent, so nothing changes size), button hover `#e5e5e5`, field hover a faint frame `#d9d9d9`, typing a blue frame, text `#1e1e1e`, muted and field letters `#6b6b6b`, dividers `#e3e3e3`; dark bars `#2c2c2c`, tab row `#1e1e1e`, fields and buttons `#3b3b3b`, hover `#474747` / frame `#555555`, text `#f2f2f2`, muted `#c4c4c4`, letters `#bdbdbd`, dividers `#404040`. Active tools, toggles and chosen buttons: a blue fill (`--sel-bg`, light `#d6e4fc`, dark `#2f4b75`), no frame; the icon or word keeps its normal colour (his report: blue on blue looked wrong in dark mode). Left toolbar: icons straight on the bar, a soft fill under the mouse, the active tool blue. Menus: plain rows, grey under the mouse. Tabs: no frames, the active tab white (light) with a thin outline. Swatches keep a faint edge where a colour melts into the background. Greyed groups 40 % light / 50 % dark. The accent stays our blue `#2563eb` (Figma's is lighter; ours matches the selection on the canvas and keeps 5.2:1 white text). **Levels** (the table below): normal text at least 4.3:1 (light) / 5.2:1 (dark); fields are told apart from the bar by their fill (1.14:1 light, 1.25:1 dark; Figma 1.09 / 1.19) instead of a frame, on purpose: WCAG's 3:1 for field boundaries is not met, his choice of a clean look over the frame. |
| One hover panel at a time (round 49, his wish: quick mouse sweeps over the toolbar opened several panels that overlapped; the safe triangle the AI's suggestion, accepted) | ui-popups.js `hoverPanel(btn, pop, set, can)` registers each hover panel (Rectangle, polygons, Circle / Oval, cloud, pipe, conveyor, callout, arrowheads, freehand, dimension, construction lines next to the left toolbar; Crop in the style bar); `set(on)` sets the panel's own flag and calls its `refresh…Pop`, `can()` may refuse opening (Crop while greyed). **Opening:** with no panel open, the mouse must stay on the button `HOVER_REST` = 150 ms (a sweep opens nothing). **Switching:** while one is open (also during its closing delay), entering another panel button opens that one at once and closes every other one at once. **Safe triangle:** unless the mouse is moving towards the open panel: the point it is at lies inside the triangle from where it was 6 px ago (or where it rested before) to the panel's edge that faces it, that edge 24 px longer at both ends (`AIM_TOL`); then the open panel stays and the crossed button switches only when the mouse rests on it `HOVER_AIM` = 150 ms or moves another way. The mouse points come from `mouseover` and `mousemove` (capture). **Closing:** leaving the button and the panel closes it after `HOVER_CLOSE` = 350 ms; a click never closes it (his rule). Opening a hover panel closes the click menus (also the Fill menu while Pick areas is on; the picking goes on), a click menu that opens closes the hover panels at once, so two menus never lie on top of each other; while the colour picker is open no hover panel opens. **Confirmed by David, 2026-11-07:** the 0.15 s rest, the immediate switching, resting on a tool button closes a click menu, a click never closes a panel. |
| Hover panels in one step (round 29, his report: after picking a bump size he still had to click the cloud tool) | Picking an option in a hover panel of the left toolbar with **no matching object selected** also takes that tool (ui-panels.js `panelTool(tool, matching)`, called before `apply`), so the next click on the canvas draws with it; the option becomes the style of the next ones. With **matching objects selected** the option changes them and the tool stays (Select), so several sizes can be tried on the same object. With other objects selected the tool is taken and the selection goes. The smoothing slider takes the tool on its first movement. `Delete all construction lines` is a command and does not. |

## Measured contrast levels

APCA Lc (absolute value; APCA-W3 0.1.9) and WCAG 2 ratio of the key pairs in the flat look. Keep about these levels when
colours change: change the tokens at the top of `css/style.css` and measure again ([testing.md](../testing.md),
"Measuring on screen images"). For comparison, Figma (from his screenshots): field fill against the panel 1.09:1 light /
1.19:1 dark, hover frame 1.25 / 1.43:1, field labels Lc 61 (3.7:1 light, 6.4:1 dark).

| Pair | Light | Dark |
|---|---|---|
| Text on the bars | Lc 104, 16.7:1 | Lc 95, 12.5:1 |
| Value in a number field | Lc 95, 14.6:1 | Lc 91, 10.0:1 |
| Field letter / unit (W, mm) | Lc 68, 4.7:1 | Lc 59, 6.0:1 |
| Group word, status bar | Lc 77, 5.3:1 | Lc 67, 8.0:1 |
| Secondary text (menu notes, dialog labels) | Lc 89, 8.5:1 | Lc 74, 9.1:1 |
| Active tool / toggle (icon in its normal colour on the blue fill) | Lc 87, 13.0:1 | Lc 86, 7.9:1 |
| Primary button (OK, Export) | Lc 80, 5.2:1 | Lc 80, 5.2:1 |
| Greyed group / disabled button text | Lc 53, 2.8:1 | Lc 41, 4.7:1 |
| Field / button fill against the bar | Lc 0, 1.14:1 | Lc 0, 1.25:1 |
| Field frame on hover against the bar | Lc 20, 1.41:1 | Lc 12, 1.87:1 |
| Button fill on hover against the bar | Lc 13, 1.26:1 | Lc 0, 1.50:1 |
| Divider lines against the bar | Lc 14, 1.28:1 | Lc 0, 1.35:1 |
| Typing frame / focus ring against the bar | Lc 75, 5.2:1 | Lc 42, 4.8:1 |
| Icons on buttons | Lc 95, 14.6:1 | Lc 91, 10.0:1 |
