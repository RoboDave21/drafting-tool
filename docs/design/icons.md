# Icons

Part of the handover notes: start at [START.md](../START.md). The one home of the icon rule: read it before drawing or
changing an icon. Every single icon, with the reason for its drawing, is in [icons-decisions.md](icons-decisions.md): add every
new icon there. Mouse pointers: [pointers.md](pointers.md); the overall look: [guidelines.md](guidelines.md).

## Rule for icons

**Agreed 2026-11-11 (David): the rule of Set K with the softer icon colour.** It holds for every new icon and every icon that is reworked. In the app: Set K's 14 icons and the softer colour, every
other icon of the always visible bars and every icon of the menus, panels and dialogs ("The rule's icons in the app"
below); icons of straight lines only keep their drawing on their grid ("Icons of straight lines only"). The rule is about the icons' own lines only: everything else in the
interface stays exact to the pixel and centred, vertically and horizontally (pills in their track, fields, buttons:
[sharp.md](sharp.md)). How the rule was found: [tests/icons/README.md](../../tests/icons/README.md).

- **Straight lines exact, bends even.** An icon of only horizontal, vertical and 45° lines is 1 screen px, crisp, on pixel
  centres (the bullets below). An icon with a bend cannot be exact to the pixel; the aim is that its whole outline looks
  like one pen.
- **One line width per icon,** 1.0 to 1.1 screen px at every scaling.
- **A straight next to a bend is softened evenly** (at 100 % only, see "At 125 and 150 %"): paired walls mirrored about the icon's middle, about a quarter pixel
  off the pixel centre, never the whole icon shifted one way, so straight and bend are equally dark (the darkest pixel
  about 75 to 85 %).
- **Every bend is tuned by measuring, not by eye:** radius, centre and wall positions chosen with
  `tests/icons/set-k/measure.js` so the darkest pixel along the outline stays about the same (no flat dark bars, no pale
  spots); where it can, a bend's 45° point runs through pixel centres. Edge draws the horizontal edges of a path that has
  curves in quarter-pixel steps, the vertical ones exactly: place horizontal and vertical walls separately.
- **Details stay crisp and full strength** on pixel centres or whole pixels: numerals, crosses, pole lines, arrowheads, dots.
- **Drawn for each scaling** (100 / 125 / 150 %) in whole screen pixels, centred; 100 % on the 2K screen has priority.
- **At 125 and 150 %: plain and clean** (round 121, his report on the 4K screen at 150 %: pale "shadows" beside the hand's
  fingers, the freehand line thin and jagged; the softening and the tone curve were tuned for 100 % and look wrong there).
  Every horizontal and vertical line on whole pixels (a 1 px line on a pixel centre), the straights next to a bend too: no
  softening by placement; seams and details on the same pixels as the lines they belong to; bends plain arcs whose ends
  meet their straights; the extremes of a fingertip or a ring's flat side on pixel centres where it looks cleaner. The
  soft lines go through the plain tone (`ISOFT_TONE.plain`, filter `#isoftP`, css/menus.css on every `data-px` but 100):
  a pixel's darkness in proportion to how much the line covers it, a little stronger, never darker than a crisp line
  (`[[0, 0], [0.75, 0.85], [1, 0.85]]`), so curves keep the browser's smoothing and every line is one black. Measured over
  every soft icon (`tests/icons/round-121/measure.js`, its `tables.md` in the round folder): the darkest pixel 0.84 (a
  crisp line 0.82 / 0.83), evenness along the line (palest piece / typical, median) 0.66 / 0.74 at 125 / 150 % (the 100 %
  curve there: 0.54 / 0.61; in proportion without the boost: darkest pixel 0.71, paler than the straights). Thickness: 1 to
  1.05 screen px as at 100 %; his choice of a thicker line at 150 % (1.4 px; a line that wide cannot lie on whole pixels,
  so straights get a faint edge on both sides) on `tests/icons/round-121/scalings.html`, row 3: then `pxSvg` / `drawPx`
  and `pixelIcon` give every stroke 1.4 at 150 % (the page does it with css: `svg :is(path, …) { stroke-width: 1.4px }`
  on `:root[data-px="150"]`).
- **Above 150 %** (round 121): at 200 % and every whole scaling every icon is its 100 % drawing enlarged by whole pixels
  (exact, lines 2 px at 200 %); the rule's icons take their plain 100 % values there (`PLAIN` in js/ui-icons-px.js, the
  walls of the 100 % softening on pixel centres, `pxKit.plain` for the other files), so the softening does not show
  doubled; `pixelIcon` leaves the straight-line icons at whole scalings to the browser too (before, they were redrawn 1 px
  thin, half as thick as the rule's). At 175 % the browser scales the plain 100 % drawing of the rule's icons (soft, as
  any program without its own 175 % drawing) and `pixelIcon` redraws the others. 100 % itself uses none of this.
- **Softer icon colour, one black level** (round 119, his report: the rectangle looked much blacker than the rounded
  icons): a crisp line (fully on its pixels) is drawn at `--icon-crisp` (0.85) of the icon colour over the surface behind
  it, as Excel does; a soft line (a bend, a ring, a rounded rectangle, the straights softened next to them: class `isoft`)
  at `--icon-curve` (1, the full colour). Measured over every icon at 100 / 125 / 150 %, a soft line's typical darkest
  pixel reaches 0.845 of a crisp one's, so both now look the same black and no icon got paler. Details (dots, numerals,
  arrowheads, crosses, filled parts) are crisp parts. The two numbers in css/style.css; css/menus.css gives the svg the
  curve tone and mixes every part that is not `isoft` down to the crisp tone (a mix of a mix multiplies: exact). Which
  parts are soft: the drawings mark them (`pxKit.SOFT`, rings by default); in the vector icons `svg()` marks every path
  with a curve and every circle; a straight part whose darkest pixels measure below 0.9 is soft; a part measured near
  full strength, bends included, keeps the crisp tone (the conveyor side view at 150 %). Measure:
  `node tests/icons/round-119/measure-tones.js`; his page with five settings: `tests/icons/round-119/black-level.html`.
  Each surface behind icons names its background as `--icon-bg` (css/menus.css, the same selectors as the backgrounds),
  so the mix is exact hovered and on the blue active button too. Text keeps its colour; the coloured strokes (`ired` /
  `igreen` / `ipink`), the grey `itone` and the white `ifill` inside keep theirs.
- **Soft lines sharp: the tone curve** (at 100 %; round 119b, his report: since the stronger tone the hand, cloud and pipe looked
  blurry, much more in light mode: the faint edge pixels had got stronger with the core). A soft line goes through a filter
  that maps how much of a pixel it covers to how dark the pixel is drawn (`ISOFT_TONE` in js/ui-icons-px.js, one curve
  for light and one for dark, points straight between; the filters `#isoftL` / `#isoftD` it adds to the page, used by
  css/menus.css `svg .isoft`): now `[[0, 0], [0.3, 0.15], [0.7, 0.75], [1, 1]]` in both modes, the faint edge pixels at
  half, the pixels that carry the line full. Measured over every soft icon (`tests/icons/round-119b/measure.js`, the
  real app's colours; "seen" = how wide the line reads, the light the eye adds up across it): light mode at 100 / 125 /
  150 % the darkest pixel 0.82 / 0.83 / 0.82 (a crisp line 0.83 / 0.82 / 0.83; round 119 0.79), seen 1.20 / 1.20 /
  1.19 px (before round 119 1.22, round 119 1.34), its faint edges 0.32 / 0.31 / 0.30 px (before 0.39, round 119 0.44);
  dark mode the darkest pixel the same, seen 0.73 / 0.74 / 0.74 px (round 119 0.75). A steeper curve is sharper still
  but less even along the line (its palest piece against its typical one at 100 %: round 119 0.64, this curve 0.52, a
  third at the edges 0.50, the 10th percentile 0.43 / 0.23 / 0.17: steps and pale spots), so this one is the balance. Works from `file://` and the test server in
  Edge (the desktop app runs the same Chromium), at the screen's own resolution (an identity curve gives the same pixels as
  none, within 1 of 255), normal, hovered and on the blue button.
  His choice on `tests/icons/round-119b/sharpness.html` (2026-11-20): number 5. What each number there changes in `ISOFT_TONE` (both modes unless
  named): 1 `[[0, 0], [1, 0.85]]`; 2 `[[0, 0], [1, 1]]`; 3 `[[0, 0], [0.4, 0.34], [0.8, 0.8], [1, 1]]`; 4 `[[0, 0], [0.3, 0.21],
  [0.75, 0.75], [1, 1]]`; 5 the present one; 6 `[[0, 0], [0.3, 0.15], [0.7, 0.75], [0.85, 0.85], [1, 0.85]]` and the walls on
  pixel centres: `PIPE` ao / ai / bo / bi 2.5 / 10.5 / 2.5 / 10.5, 3.5 / 13.5 / 3.5 / 13.5, 3.5 / 15.5 / 3.5 / 15.5 and
  `HAND` x0 / p 5.5 / 3, 6.5 / 4, 7.5 / 5 (100 / 125 / 150 %); 7 light `[[0, 0], [0.3, 0.1], [0.65, 0.72], [1, 1]]`, dark
  `[[0, 0], [1, 1]]`.
- **Straights and bends alike inside one icon:** measured with `measure-tones.js` (the darkest pixel along each line, in
  the tone it is drawn in), an icon's straights and bends lie within 8 points of each other at every scaling.
- **Marks centred:** a dot on a line lies on it, a dot on a crossing on the crossing, a ring with a cross is cut into four
  equal quarters: dot, crossing and ring round the same pixel centre (or corner) in the drawing, and every icon is shown
  at its own size (a picture tile had squeezed its 22 px picture to 21.7 px, so the whole drawing was scaled: the
  construction cross's dot and the snap point's quarters were off at 125 %; css `.seg svg { flex: none }`). The pixel
  test checks both ("icon not drawn at its own size", "mark not centred").
- **Making a new icon:** draw it by this rule as a vector at the size it is shown; measure it; put it on a comparison page
  like `tests/icons/set-k/set-k.html` at true size beside its neighbours and enlarged, 100 % first, light and dark; David
  looks at it on his 2K screen at 100 %, and his eye decides. For the last pixel he tunes the 100 % picture himself in
  the icon editor (`tools/icon-editor/`, its README): every icon of the app and of the test sets, read as the app draws it
  at 100 % (a pixel map per colour, 0 to 100 of the full colour), with the vector at 100 / 125 / 150 % beside it; it saves
  `drafting-tool-icons.json`. Its renderer `iconFromMap` (`tools/icon-editor/iconmap.js`) is what the app will use for his
  maps; the vector stays for 125 / 150 % and any zoom. A new or changed icon of the app: run
  `node tools/icon-editor/collect.js` so the editor's list knows it.
- **The models:** Set K's 14 icons, `tests/icons/set-k/set-k.js` and its `report.md`; the app's copy: js/ui-icons-px.js.

### The rule's icons in the app

- **Which:** Set K's main drawings, copied unchanged into js/ui-icons-px.js: pipe, move view (hand), circle, oval, rounded
  rectangle, freehand, cloud, callout, snap point (left toolbar, 20 px); undo, redo, snap magnet, rotate by reference
  (16 px). The opacity icon of the opacity fields (13 px) is Set L's (his pick, round 119). The callout panel's "Number in a circle" tile shows the same
  drawing; their twins on the 16 px grid are the same drawings too (below, "The icons of menus, panels and dialogs").
- **How:** `ICON` / `TOOL_ICON` hold `{ px: name }`; `svg()` gives `pxSvg(name, size)`: an svg of `size` CSS px whose
  viewBox is in screen pixels (`data-px` its name; a size bigger than the grid adds a margin of whole screen pixels), drawn
  for 100 / 125 / 150 %; at 175 % and more the plain 100 % drawing is enlarged ("Above 150 %"), any other scaling takes the nearest drawing,
  scaled by the browser. `pixelIcon` leaves these icons to `drawPx`, which draws them again for another scaling;
  `placeOnPixels` puts the drawing on whole screen pixels and centres its box in the button like every icon's (an odd
  number of ink pixels in an even button: half a pixel off); the box counts the moves of every group above a part (the
  margin's move round a group of dots: without it the conveyor panel's Off dots sat 3 px low, round 118b).
- **The bars' other icons** (js/ui-icons-bars.js, added to the same table with `pxAdd`): every icon of the left toolbar
  (each form a button can show), the top bar, the style bar and the Image / PDF bar that has a bend, a ring, a rounded
  corner, a small dot, a slant that is not 45° or a dash pattern, one table row per scaling (100 / 125 / 150 %). How the
  rule is applied to them: slants at 45°, 2 : 1, 1 : 3 or 3 : 4 with their ends on pixel centres (so the line steps
  evenly); rings and bends tuned with `tests/icons/set-k/measure.js` (the radius with the most even darkest pixel); dots,
  arrowheads and dashes of whole pixels (a dashed frame has a corner piece at each corner); a small rounded corner
  (radius 1 to 1.5) is a one-pixel bevel, crisp. Icons of straight lines only, the approved ones (line, arrow, bent line,
  edit points, polyline, the polygons) keep their drawing. The list with the reason for each:
  [icons-decisions.md](icons-decisions.md) ("The bars' icons by the rule"). The Fill button's square shows the fill colour through `--fsq`
  (css `.fsq`), so the drawing itself stays the same.
- **The icons of menus, panels and dialogs** (js/ui-icons-menus.js, added with `pxAdd` like the bars'): every icon of a
  menu, a tool's hover panel, the Array panel, the right-click menu, the colour picker and squares and the Keyboard
  shortcuts window that has a bend, a ring, a rounded corner, a small dot, a slant that is not 45° or a dash pattern, by the
  same ways as the bars' icons. A 16 px twin of a toolbar icon (the circle, oval, rounded rectangle, cloud, snap point,
  screw conveyor and construction line in the panels and the right-click menu) is the very same drawing with its own values
  (`twin`: `pxKit.fn(name)` gives the toolbar's drawing; at 125 % the 16 px icon is 20 screen px, so its values are the
  toolbar's own at 100 %, but for the rounded rectangle's sides); straight parts that are not placed by hand follow the grid like every icon's (`pxKit.axisMap`,
  the same map `pixelIcon` uses). Filled arrowheads have a base on whole pixels and sides at 45° or 2 : 1 through pixel
  corners (even edges, a crisp base); a filled shadow of whole pixels with its corners cut. The soft shadows of the Shadow
  menu stay soft. The list: [icons-decisions.md](icons-decisions.md) ("The icons of menus, panels and dialogs by the rule").
- **Checked:** every one of the 14 the same pixels as on set-k.html at 100 / 125 / 150 %, light and dark, normal and on
  the blue active button. The pixel test leaves them out of the icon sharpness median and checks instead that each sits
  on whole screen pixels and that its line is even (the 10th percentile of the darkest pixel next to each pixel of its
  ink, relative to its darkest: about 0.7, at least 0.55); it also checks every icon's two tones over the real background
  behind it, that it is shown at its own size and that its marks are centred; at 125 / 150 % that no icon has a straight
  line between two pixels or a pale line beside it ("icon with a straight line between two pixels", round 121: a run of 4
  screen px or more shared by two pixel columns or rows).

### Icons of straight lines only

Icons drawn only of horizontal, vertical and 45° lines (and the approved ones: line, arrow, bent line, edit points,
polyline, the polygons) keep their drawing as a vector on their grid; `pixelIcon` draws them again for 125 / 150 %.

- **Drawn on the grid they are shown at** (16 px; the left toolbar 20 px; the field icons 13 px; the small arrows 14 px) with
  **1 px lines on half pixels** (x.5), filled parts on whole pixels; pass `svg(inner, size, grid)` and never let it scale (a
  bigger `size` only adds a margin). Straight lines on half pixels, diagonals through pixel centres (x + y a whole number),
  the extremes of an arc on half pixels, a small square with an odd size so its crossing is one pixel. Symmetric about the
  icon's middle.
- **The selected or resulting object is marked:** a sharp 1 px outline with a soft grey inside (`class="itone"`,
  `--icon-tone`: light `#b3b3b3`, dark `#808080`, Figma's way); the others only an outline. `ifill` for a white inside,
  `ired` / `igreen` / `ipink` for coloured strokes, everything else `currentColor`, so icons read on the blue active fill and
  in both modes.
- **Sharp at 125 / 150 % too:** ui-pixels.js `pixelIcon` draws every shown icon of this kind (not the rule's icons) again in screen pixels for the scaling (lines 1 screen
  px, line centres on pixel centres, filled edges on pixel edges, symmetric about the middle; an arc's radius grows with its
  mapped ends, so a half circle stays a half circle), and `snapIcons` centres the drawing in its button. Draw a new icon
  centred in its grid anyway. A small icon with a 1 px middle line needs an odd width at every scaling (draw it per scaling
  by the rule, as the mouse icon of the key caps). A filled part whose straight edge lies on a half number at 100 % (the
  Edit points pointer) carries `data-fx="-0.5"`: `pixelIcon` moves it half a screen pixel, so the edge lies on a pixel edge.
- **Check it** enlarged (about ten times, nearest neighbour) in the real button at 100 / 125 / 150 %, light and dark, on a
  normal and an active button, next to its neighbours; then the pixel test for its screen (its icon sharpness, the share of
  ink in fully drawn pixels, should be about 0.72 like the other rows; the limit is 0.65). Filled heads are crisper than 45°
  chevrons on 16 px: a diagonal 1 px line costs sharpness.
- **Straight 1 px lines on half pixels, always** (round 87b, his report: the "Text in the middle" icon looked blurry: its
  two lines lay on y 7 and 9). A horizontal or vertical 1 px line (also the edge of a stroked rect or of a filled shape that
  has a stroke) lies on x.5; on a whole number it is smeared over two pixels at every scaling. A short piece that must sit on
  a whole number to be centred (the screw's shaft) is a filled 2 px bar instead. The pixel test checks every icon it opens
  ("icon with a straight 1 px line on a whole number").
- **Width samples** are not icons but bars (`.wline`, 16 px wide), which the browser centres on whole pixels. Their
  thickness is set in screen pixels (round 87b, ui-bars.js `sizeWidthSamples`): a pill is an even number of screen pixels
  high (20 / 24 / 30), so each sample is the nearest even thickness to 1 / 2 / 4 / 6 / 8 CSS px, each thicker than the one
  before (100 %: 1, 2, 4, 6, 8; 125 %: 2, 4, 6, 8, 10; 150 %: 2, 4, 6, 10, 12 screen px), and sits exactly in the middle;
  his choice (2026-11-08): the thinnest stays a 1 px hairline at 100 % (half a pixel low); since round 90 that is the 0.25 mm sample (the five are 0.25 / 0.5 / 1 / 2 / 4 mm, the samples unchanged). Until round 87 1 / 2 / 3 / 4 / 6 CSS px.
- **Dash and dot patterns** have square ends. At 125 / 150 % a straight dashed line gets dash and gap lengths of whole
  screen pixels that fill it exactly, so it starts and ends with a dash (ui-pixels.js `fitDashes`; the Style switch's
  samples themselves are drawn by the rule).
- **Pictures in tiles** (the hatch patterns, the conveyor and callout tiles) are canvases or icons drawn in screen pixels,
  centred by their ink; a sparse picture is moved by whole pixels until its ink is centred (`placeOnPixels`: in a picture
  tile, the icon over its word, the drawing is centred in its own square both ways).
