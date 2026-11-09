# Design guidelines

Part of the handover notes: start at [START.md](../START.md). Read this for anything visible: the look, colours, fonts, the
soft menus, hover panels, the bars, and the rule "Sharp at every scaling" (its one home). Icons and mouse pointers:
[icons.md](icons.md); number fields: [fields.md](fields.md).

## The rules in short

- **One consistent design** (his words): every menu uses the soft look below (switches with a raised pill, colour rows in
  two rows of 7 inside menus, rows of label + control); the top bars only where it really makes sense.
- **Which bar** (agreed with David; every future tool follows it): the **left toolbar makes something on the canvas**
  (shapes, lines, pipes, conveyors, text, callouts, dimensions, the helpers: construction lines and snap points); the **top
  bar and the style bar change what exists or the view** (files, zoom, scale, Snap, Grid, Axes, the zero point, Measure; the
  styles, Arrange, Modify, Image / PDF with Cut out of a plan). The one exception, his choice: `Edit points` stays on the
  left, after Select (like Illustrator). The order: [ui-bars-keys.md](../features/ui-bars-keys.md), "Left toolbar".
- **Hover panels** open where the mouse rests on a tool button; a click on the button or inside the panel never closes
  them, only leaving does; **only one at a time** (row "One hover panel at a time"). They register with
  `hoverPanel(btn, pop, set, can)`, never own mouse handlers. A left-toolbar panel is placed (`placeSide`) at the **end**
  of its refresh, at its real height, beside its button inside the window, and again when the window changes size. A click menu that belongs to a tool in use stays open while that tool
  works (the Fill menu while picking areas). Tool options sit next to their tool and show on hover only
  ([START.md](../START.md), "Working with David").
- **Live preview on hover:** every button or menu entry that changes the drawing in one click (David, 2026-11-07) shows its
  real result while the mouse rests on it, the shapes as they are at 30 % behind it; leaving puts everything back, a click
  applies it ([modify.md](../features/modify.md), row "Live preview on hover").
- **Greyed, not hidden:** a setting that does not apply now is greyed (its tip starts with why), so no menu changes height.
- **Tooltips** are the app's own, never the browser's; **Motion** is subtle and uniform, closing instant, nothing on the
  canvas moves: the sections below.
- **Pick one = switch, on / off = blue:** a choice of one among a few is a switch (`.seg`: the grey track, the chosen option
  a raised pill); an on / off setting is a button that turns blue (`--sel-bg`), its icon or letter keeping its
  colour; actions stay plain buttons. **On / off buttons inside menus** (the text menu's Bold / Italic / Underline, the
  hatch's `Auto`): a `.togs` row of tiles, 28 × 24 px, `--seg-track` grey, 6 px corners, 4 px apart, `--btn-hover` under
  the mouse, `--sel-bg` when on, from the control column like the switches. Never several
  on / off settings in one switch track: it reads as "only one". **In the Settings window** an on / off row is an
  `Off | On` switch, so every row of the list reads alike ([ui-bars-keys.md](../features/ui-bars-keys.md), "Settings window"). **Auto among sizes:** where Auto and fixed sizes exclude
  each other, Auto is the first choice of the same switch (`Width`: a pill `A` before the samples, its tip says Auto) or
  the first entry of the list (`Auto · 3.5 mm`), and the field shows the size it gives greyed ([fields.md](fields.md)); a
  menu with no switch of sizes keeps an on / off tile (the hatch's `Auto`).
- **Number fields:** [fields.md](fields.md), the home of the field rule.
- **Buttons never change place** with the selection (row "Style bar layout").
- **Flat like Figma:** fills instead of frames, colour tokens for light and dark (the colour rule below).
- **Colour squares:** 20 × 20 px, 5 px corners like fields and pills, 2 px apart in the bars, 4 px in the menu grids. The
  chosen one stays 20 × 20: a 2 px blue `--accent-line` ring at its edge, 1 px of the bar's colour, the colour inset 3 px with
  concentric corners; nothing sticks out over a neighbour. A square's edge is the colour's own shade, only where it would
  melt into the background (white in light, black in dark). Every square sits on whole screen pixels (`snapIcons`). A real pick pops the square
  (`--motion-base`); a redraw does not. Details: [style.md](../features/style.md), row "Colour squares".
- **Colour picker:** the app's own panel for every colour wheel and `Edit colour…`, never `<input type=color>`; a menu like
  the others, built from the app's parts. What the screen cannot show is striped grey, never a false colour. Details:
  [style.md](../features/style.md), row "Colour picker". **Palettes:** [style.md](../features/style.md).
- **When something looks off again** (his question): measure it with the pixel test, fix the cause everywhere it occurs,
  extend `tests/pixels` so this kind of fault is caught from then on, and add the rule here.

## Sharp at every scaling (his rule, for everything visible)

His wish: "At all sizes the icons, the fields, the text, everything should stay sharp, aligned, most importantly aligned,
centred. It should just look right." His PCs run Windows at **100 %** (most), **150 %** (a few) and **125 %** (fewest),
Edge zoom 100 %. All three must look right, in that order.

**Why things go soft.** At 125 % one CSS pixel is 1.25 screen pixels, at 150 % 1.5. The browser rounds each edge, text line
and icon that is not on whole *screen* pixels on its own, so things land a pixel apart, edges look soft and 1 px lines smear. Multiples of **4 CSS px** are whole at all three
scalings (4 → 4 / 5 / 6); multiples of 2 only at 100 / 150 %; odd sizes only at 100 %.

**The rules** (every new tool, icon, field, menu, panel, dialog):
1. **Heights and widths of controls are multiples of 4 CSS px.** Fields, buttons, switch tracks, on / off tiles, size lists:
   **24 px high** (his choice). Icon buttons **24 × 24** (`.btns button`, Lock); picture tiles
   (icon over word) may be taller. The left toolbar's buttons 36 px wide and at most 36 px high (ui-pixels.js
   `fitToolbar` makes them lower on a short window, down to about 24 px, in whole screen pixels, with as many free pixels above the 20 px icon as
   below it). The tabs 28 px, the tab row 4 + 28.
2. **Bars are a whole number of screen pixels high**, so everything below starts on whole pixels: padding and row gaps in
   multiples of 4 (top bar 6 + 24 + 6, the style bar's rows 24 with 12 between them: row gap 4 + `.brk` 4 + 4). Borders are
   fine: the browser rounds a border to whole screen pixels.
3. **Small gaps and hairlines that cannot be a multiple of 4 use screen-pixel units** (set in `index.html`, updated when the
   scaling changes): `--hair` = exactly 1 screen pixel, `--g2` = 2 CSS px rounded to whole screen pixels (2 / 3 / 3). A 1 px
   `box-shadow` line (pill frame, colour picker edges, the squares' inner edge, the wheel's hover ring) is `var(--hair)`,
   never `1px` (a box-shadow is not rounded). A 1 px high element is
   `height: var(--hair)`. The gap around a switch pill is the option's transparent border `var(--g2)`, the same on all four
   sides at every scaling; so are the 2 px between the buttons of a set (`.btns`).
4. **Every box sits on whole screen pixels**: ui-pixels.js `snapIcons` moves each field, button, switch option, group word and
   menu label of the bars, open menus and open dialogs (`BOX_SEL`), then the colour squares, then the icons. A new control
   uses the existing classes or is added to `BOX_SEL`.
5. **Icons are drawn in screen pixels**: ui-pixels.js `pixelIcon` redraws every icon of the bars, toolbar, open menus and
   dialogs for the scaling: line centres on pixel centres, filled edges on pixel edges, symmetric about the icon's middle,
   lines **1 screen pixel** wide (his choice for 150 %: thin and crisp; 2 px looked bold); at 100 % nothing changes. New
   icons follow [icons.md](icons.md) (sharp at 100 %, whole numbers for the redraw). `snapIcons`
   centres the icon's **drawing** (not its square) in its button on whole screen pixels: up and down always, left and right
   when the icon is all the button shows.
6. **Text sits in the middle of its control.** Inter's digits and capitals sit high in their line, and each scaling rounds the
   line differently. Word buttons: `line-height: 22px; padding-top: .5px`; switch words in menus 1 screen px lower; fields
   `padding-top: .5px`; nudges that differ per scaling at the end of `css/menus.css` (`:root[data-px="125"]` …). Letter, value and unit of a field stay on one baseline. Measure, never guess: the amounts in
   the CSS were measured on screen images.
7. **What cannot be whole stays visible as at most half a screen pixel**, never more: a 1 px line in an even box (the 0.1 mm
   width sample at 100 %, his choice: [icons.md](icons.md), "Width samples"; the Ends icons' line), text widths (placed in fractions of a pixel from side to side), the colour squares' 2 px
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

## Tooltips

ui-tips.js ([architecture.md](../architecture.md), row "Tooltips"); the text in `title`.
- **Look:** the menu look, 6 px corners; 12 px text, lines 16 px, padding 4 / 8 px (one line 24 px high); at most 320 px
  wide, the width a multiple of 4 px, on whole screen pixels.
- **Shortcut:** the control's first key in `help.js` `CATS` as key caps 8 px after the text (16 px high, 4 px corners,
  `--btn`, 11 px weight 550, a `+` in `--text-3` between); never the key in brackets in the text.
- **Timing:** after 0.5 s of rest; while one is visible (or 0.3 s after) the next at once; hidden on leaving, a mouse
  button, a key, the wheel, or a menu, panel or picker opening (then none until left); none on touch or while dragging.
  A button with a hover panel: the panel first (0.15 s), its tip after 0.5 s; entering the panel ends it.
- **Which controls** (David, 2026-11-08: tips repeated the control and covered the panels): a tip says only what the
  control does not show. Icon buttons: the name (a how-to where not obvious) and the keys; word buttons with a shortcut:
  the name and the keys. Plain words and numbers and entries showing their description: none (`''`). In panels and
  menus only picture tiles, icons, colour squares, `Auto` and real explanations keep one, short. A field: only a
  hidden behaviour (`Type +30 to move by 30`) or a missing label. A greyed row: its reason.
- **Place** (never over a panel or menu): 4 px below the control, centred, else above; none when both cover an open menu.
  A button whose hover panel is open: below or above it, else 4 px past the panel's nearer edge (his choice). A control
  in an open menu or panel: 4 px beside it, level with the control, right or else left; none without room. At least 4 px
  from the window's edges; in an open dialog.
- Pixel test: `tip` (one line, key caps), `tipLong` (five lines).

## Motion

His wish: subtle and uniform, never showy. One shared system ([architecture.md](../architecture.md), row "Motion"), timings only
from the tokens at the top of `css/style.css`.
- **Tokens:** `--motion-fast` 120 ms (the colours of hover and press), `--motion-base` 180 ms (what appears, the sliding
  pill, the colour square's pop), `--motion-ease` an ease-out (quick at the start, so nothing feels slow), `--motion-rise`
  4 px (whole screen pixels at every scaling).
- **What moves:** buttons, fields, switch options, menu entries, the tabs' hover fill change colour over `--motion-fast`;
  menus, submenus, hover panels, the colour picker, dropdown lists and the Array panel fade in and rise 4 px into place; tooltips and dialogs (with their backdrop) only fade in (a tip sits at the mouse; a
  transform would move a dialog's lists); the pill of every switch track slides from the old choice to the new one, whatever
  changed it (a click, a key, Undo, a new selection), also across the rows of the size grids; a dragged tab's neighbours
  slide aside and the tab glides into its gap when dropped. **Closing is always instant.** Switching from an open hover panel
  to the next shows it at once (like the tips). A track inside a menu that is fading in shows its pill in place.
- **What never moves:** the canvas and everything on it (drawing, handles, guides, snap marks, the typed boxes), the layout
  (nothing changes size or place), the change of light / dark (every colour at once), greyed states.
- **End states are the still picture:** no animation keeps a value after it ends (the sliding pill hands over to the real
  one), so "Sharp at every scaling" holds; measuring a rising menu takes its place at rest (`DT.motion.still` / `rect`).
- **Reduced motion:** Windows' "Animation effects" off (`prefers-reduced-motion: reduce`) turns every animation and
  transition off (the block at the end of `css/menus.css`, last of all). The tests run that way ([testing.md](../testing.md), "Motion in the tests").
- **A new menu or control** uses the existing classes (`.pop`, `button`, `.seg`) and moves like the others; a new kind of
  movement takes the tokens and is added here.

## Rule for interface colours

Interface colours are tokens at the top of `css/style.css`, set for light and dark. Controls have fills, not frames (his
wish: flat like Figma); a 1 px transparent border keeps their size, hover shows a fill or a faint frame. A new button, menu
or dialog uses the tokens (`var(--text)`, `var(--pop)` …), never a hex code, and icons use `currentColor` (`ifill` for the
inside, `itone` for the grey inside of the marked object, `ired` / `igreen` / `ipink` for coloured strokes). The canvas and
what is drawn on it are not themed. Check both modes.

## Decisions

| Topic | Decision |
|---|---|
| Drawing font (round 67) | The text in the drawing is Arimo: [style.md](../features/style.md), row "Drawing font Arimo". The interface keeps Inter; the text editor on the drawing (`#textedit`) shows Arimo. |
| Interface font (round 27e, his choice: the most legible screen font, "the best of the best") | Inter, Figma's font (over IBM Plex Sans, Atkinson Hyperlegible Next, Source Sans 3, Segoe UI: made for interfaces, tall small letters, equal-width numbers, I / l / 1 told apart). `lib/InterVariable.woff2` (Inter 4.1, SIL Open Font License, `lib/Inter-LICENSE.txt`), `@font-face` at the top of `css/style.css`, `font-display: block`; fallback Segoe UI, then Arial. On `body`: weight 450 (400 looked thin next to Segoe UI), `cv05` and `cv08` (l with a tail, I with serifs), `font-size-adjust: 0.5` (as tall as Segoe UI's small letters at the same size). Not Inter: the text editor on the canvas and the B / I / U tiles (the drawing's font), the text in drawings and exports. Labels drawn on the canvas (sizes at the mouse, snap point names) use Inter (render.js `UI_FONT`), 1 px smaller because a canvas knows no `font-size-adjust`. `document.fonts.ready` lines up the icons again (ui-pixels.js `queueSnap`). |
| Style bar layout (rounds 17c, 17d, 18, 59; his order: "position and then degrees and then I lock it") | Buttons never change place with the selection (his eyes should not have to search). Row 1: Line (colour, opacity), Fill (colour, opacity, Hatch), Width, Style, Ends, Text (size, the `A` menu), Shadow, Copy style (what gets copied); a forced break (`.brk`); row 2: Position (X, Y, angle, Lock), Size (W, chain link, H, R), Arrange (order, mirror, group / align / combine / array), Modify (Cut, Extend, Offset; then Resize and Rotate by reference as a second set, icon buttons, greyed without a selection); another break; row 3: `Image / PDF` (Crop, Background, Lines, Fill, the opacity field). The proportion lock is a chain link (not the Lock padlock). Groups that do not apply are greyed (`.off`), never hidden. Row 1 needs about 1700 px; a 1536 px window (full HD at 125 %) wraps `Text` onto a line of its own, and `Modify` still ends row 2. |
| Number fields and spacing (rounds 17e to 18b, 27b to 27d; his requests: "fields like in Figma", "everything balanced", the spaces all the same) | Every number field of the bars is a `label.fld` ([fields.md](fields.md)). The text height presets: our own list (`#textHPop`, `.sizeList`, the arrow inside the field), not a `<select>`. One space everywhere, **20 px**: the style bar's column gap between groups (no group padding or border; a wrapped row starts without it) and the top bar's `.sep` (width 0, 4 px margins, plus the 6 px gaps between buttons of a cluster); inside Arrange 12 px between its three sets, 2 px inside a set of buttons or swatches, 4 px between items of a group, 6 px after a group's word. Group words: 12 px, weight 600, `--text` (Figma's section titles). The left toolbar keeps its lines (its icons have no fill): 6 px above and below each line plus the 3 px gap, a darker line. Row gap 6 px. The chain link is a ghost button. The two opacity fields have Figma's icon (`.k.opk`: a rounded square with a dot pattern). |
| Soft menus (rounds 37 to 37c; his wish: the earlier mock-up's "soft, modern" look on all similar menus, "one consistent design") | **Switches** (`.seg`, css "Switches"): a track `--seg-track` (light `#f0f0f0` = the field fill, dark `#3b3b3b`), 6 px corners; each option has a 2 px transparent border (`--g2`), its background clipped to the padding box, so gap and pill come from one edge of one element and are rounded to screen pixels together; options 24 px high, 12 px text in `--text-2`, a faint `--seg-hover` under the mouse; the chosen one (`.active`) a pill `--seg-on` (light `#ffffff`, dark `#575757`: lighter than the track, so it reads raised in dark too) with a hairline `--seg-on-line` as an inset shadow (radius 7 − 2 = 5 px), no drop shadow (it made the pill look low). Text options as wide as their word plus an equal share (`flex: 1 1 auto`), picture tiles (`.seg.tiles`) equally wide, the style bar's icon options 28 px; every pick-one choice is one. **Colour grids in menus** (`.pop .sw`): `repeat(7, 20px)`, 4 px gaps, so every menu colour row (text, shadow, Lines, Fill, hatch: 14 items, no none square) is two rows of 7, 164 px; the style bar's rows one line, 2 px, with none for Line and Fill. **None squares in menus:** Fill's is the mode `Off`; Lines' is the switch `Original | One colour` (`#tintModeBtns`; One colour = the image's tint from before Original in this session, else the last tint used, the drawing's tool choice `tint`, else the text palette's first place). **Rows** (`.pform` / `.prow`, also `#textPop`, `#shadowPop`, `#hatchPop`): label column 72 px (`.plbl`, 12 px `--text-2`), 12 px, the control; `.prow.top` puts its label beside the first row of a colour grid; a greyed row (`rowOff`) takes no clicks and shows why in its tip. **Fields in menus:** `%` is a muted unit (`.u`) after the whole-number value; the mode rows of `.picPop` take two lines where an option has a `<br>` (`Black and<br>white`), all options as tall. **Widths:** `.picPop` 308 px, Text 265, Shadow 313, Array panel 306 (his wish: narrower; the fields keep their width). **The smoothing slider** has the soft look (a 4 px grey track `--slider-track`, the knob a pill with a hairline). |
| Pipe size pills (round 43e, his report: the number in the chosen size pill not centred; the size in the heading) | `#pipeDnBtns` has no borders: the pill is the whole button, 44 × 24 px, 4 px apart (grid gap, 2 px track padding), all multiples of 4; ui-panels.js `refreshPipePop` moves the panel by the fraction needed to put the first pill on a whole screen pixel; equal-width digits (`tnum`), the text 1 px lower. Measured: centred top to bottom, side to side within half a pixel (a 1 is not symmetric). The panel is 258 px wide. Heading: `Size` on the left, the chosen (or selected pipe's) size and outside Ø on the right, `DN250 · Ø 273 mm`. |
| Conveyor panel (round 50, the AI's design; his brief: "as intuitive and easy to understand as possible, clean, simple, fitting the app") | `#convPop`, 296 px, existing parts, rows of word and control (word column 44 px): **Type** and **View** picture tiles in a switch (belt / screw from above, plan / side), **Width** the standard sizes as pills (40 × 24 px, 4 px apart, the first on a whole screen pixel) over an `Other` field (mm) showing the width (a special width lights no pill), **Height** a field (side view only, else greyed with its reason), **Arrows** four picture tiles (Off, One way, Reverse, Both), **Motor** a word switch (`At the start | At the end`, greyed for belts), then the on / off buttons `Label` and `Auto width` (blue when on), and the note `For the next conveyors` / `Changes the selected conveyors`. The heading shows the choice (`Belt · 800 mm`, `Screw · Ø 400 mm`). Nothing hides or moves when type or view change (rows greyed); the width pills follow the type. Its right-click entries: [ui-bars-keys.md](../features/ui-bars-keys.md). |
| Callout panel (round 64, the AI's design from the existing parts) | `#callPop`, 264 px, rows of word and control (word column 40 px): **Style** three picture tiles in a switch (`Number`, `On a line`, `Note`, the toolbar icons over the word), **Arrow** three picture tiles (`Filled`, `Open`, `Dot`, the arrowhead panel's icons), greyed with its reason for numbers (they have a dot), and the note `For the next callouts` / `Changes the selected callouts`. Pixel test screen `call`: every pill even; the tiles' pictures sit 1 to 2.5 px high (their ink, like other picture tiles). |
| Hatch menu (round 53, agreed from a mock-up; round 53d the `Auto` tile; round 63 the pattern tiles, his wish: a hatch in two clicks) | `#hatchPop`, a click menu with the rows of the Image / PDF menus (`.picPop`, 308 px, label column 72 px): **Pattern** six picture tiles in one grey track (`#hatchPatBtns`, `.seg.tiles`, a 3 × 2 grid filling the control column; a 40 × 20 picture drawn by `DT.hatchPreview` in screen pixels in the tile's text colour over the name, 11 px on a 16 px line; Off its ⊘; the word `Pattern` level with the middle of the first row; the menu stays open after a tile); **Angle** and **Scale** soft fields with a small icon (the Position group's angle, a double arrow) and their unit (°, ×); a divider (`.psep`); **Colour** a word switch `Like the line | Own colour` over the colour grid, **Opacity** a % field, **Line width** a mm field with the bar's line icon and an `Auto` tile (`.togs`, 8 px from the field). Rows greyed while Off. The bar's button: an icon menu button like Align (39 px) at the end of the `Fill` group, blue while the shown object has a hatch. Pixel test screen `hatch`: pictures 1 px high, Off and Organic 1 to 3 px low (smaller ink, looked at). |
| Keyboard shortcuts window (round 65, the AI's design from the existing parts) | The `?` window: title and search field (`.fld`) in one row, the category switch (`.seg`, six options filling the width), the category in two columns of sections with key caps (flat `--btn` chips 20 px high, a mouse icon for mouse actions), Close; 960 px wide, on whole screen pixels, as high as the tallest category (it never changes size). Key caps (`#helpList kbd`) are used wherever keys are shown in a window. Details: [ui-bars-keys.md](../features/ui-bars-keys.md), row "Keyboard shortcuts window". Pixel test screens `dlgHelp`, `helpFind`. |
| Light and dark mode (round 26; the flat look round 26b, his feedback: "Figma … looks much cleaner, much simpler … not a lot of line, not a lot of borders … flat and clean … the hover actions are subtle", slightly more contrast than Figma; round 106 the switch moved into the Settings window) | `Settings` → `General` → `Theme`: Light \| Dark \| System (settings.js). The choice is kept in `localStorage` `dt.theme`; System (or none) follows the Windows setting (`prefers-color-scheme`), also when it changes. A `<head>` script sets `data-theme` before the first paint (no light flash); every window follows a change in another (`storage` event). `<meta name="theme-color">` gets `--app` (the tab row). **Tokens** (the colour rule above); `color-scheme` follows, so scrollbars, select lists, checkboxes and sliders are dark too (`accent-color` = the accent). The bar under `A` shows the text colour through `--tc` with a thin ring (`--sw-ring`). **Not themed, on purpose:** the canvas (the drawing is made for white paper: palettes, plans and exports are tuned for white), everything drawn on it, the text editor on the canvas, the toast, the cursors; exports never change. The typed boxes while drawing are the one exception (fields of the interface). A dark canvas could be a later option. **The look:** flat like Figma's interface, neutral greys (no blue tint), each a small step stronger than Figma's (measured from his screenshots: Figma light panel `#ffffff`, fields `#f5f5f5`, dividers `#e6e6e6`, text `#1e1e1e`, labels `#7f7f7f`; dark panel `#2c2c2c`, fields `#383838`, hover `#444444`). Ours (the values: the tokens in `css/style.css`): fields and buttons a grey fill without a frame (the 1 px border stays, transparent), button hover a darker fill, field hover a faint frame, typing a blue frame. Active tools, toggles and chosen buttons: a blue fill (`--sel-bg`, light `#d6e4fc`, dark `#2f4b75`), no frame; the icon or word keeps its normal colour (his report: blue on blue looked wrong in dark mode). Left toolbar: icons on the bar, a soft fill under the mouse, the active tool blue. Menus: plain rows, grey under the mouse. Tabs: no frames, the active one white (light) with a thin outline. Greyed groups 40 % light / 50 % dark. The accent stays our blue `#2563eb` (Figma's is lighter; ours matches the canvas selection, 5.2:1 white text). **Levels** (the table below): normal text at least 4.3:1 (light) / 5.2:1 (dark); fields are told apart from the bar by their fill (1.14:1 light, 1.25:1 dark; Figma 1.09 / 1.19), not a frame, on purpose: WCAG's 3:1 for field boundaries is not met, his choice of a clean look. |
| One hover panel at a time (round 49, his wish: quick mouse sweeps over the toolbar opened several panels that overlapped; the safe triangle the AI's suggestion, accepted) | ui-popups.js `hoverPanel(btn, pop, set, can)` registers each hover panel (the left toolbar's; Crop in the style bar); `set(on)` sets the panel's flag and calls its `refresh…Pop`, `can()` may refuse opening (Crop while greyed). **Opening:** with none open, after resting on the button `HOVER_REST` = 150 ms (a sweep opens nothing). **Switching:** while one is open (also during its closing delay), another panel button opens its panel and closes the others at once. **Safe triangle:** unless the mouse moves towards the open panel: its point lies inside the triangle from where it was 6 px ago (or rested before) to the panel's facing edge, 24 px longer at both ends (`AIM_TOL`); then the open panel stays and the crossed button switches only when the mouse rests on it `HOVER_AIM` = 150 ms or moves another way. The points come from `mouseover` and `mousemove` (capture). **Closing:** leaving button and panel closes it after `HOVER_CLOSE` = 350 ms; a click never closes it (his rule). A hover panel and a click menu close each other on opening (the Fill menu too while Pick areas goes on), so two never overlap; while the colour picker is open no hover panel opens. **Confirmed by David, 2026-11-07:** the 0.15 s rest, the immediate switching, resting on a tool button closes a click menu, a click never closes a panel. |
| Hover panels in one step (round 29, his report: after picking a bump size he still had to click the cloud tool) | An option picked in a left-toolbar hover panel with **no matching object selected** also takes that tool (ui-panels.js `panelTool(tool, matching)`, before `apply`): the next click draws with it in that style. With **matching objects selected** the option changes them and the tool stays (Select), so several sizes can be tried on the same object. With other objects selected the tool is taken and the selection goes. The smoothing slider takes the tool on its first movement. `Delete all construction lines` is a command and does not. |

## Measured contrast levels

APCA Lc (absolute; APCA-W3 0.1.9) and WCAG 2 ratio of the key pairs. Keep about these levels: change the tokens at the top
of `css/style.css` and measure again ([testing.md](../testing.md), "Measuring
on screen images"). Figma for comparison (his screenshots): field fill against the panel 1.09:1 light / 1.19:1 dark, hover
frame 1.25 / 1.43:1, field labels Lc 61 (3.7:1 light, 6.4:1 dark).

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
