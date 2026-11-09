# Round 109a: icon inventory and the comparison page (2026-11-09)

**Archive.** The notes of rounds 109a to 109d as written then. Every "recommended" rule below was a proposal of its day,
not an agreed process; the topic is parked, see [README.md](README.md). The second AI's report is in
[second-opinion/report.md](second-opinion/report.md).

Your report (work PC, 2K at 100 %): pipe, freehand and rotate by reference look rough, jagged and thin; bent line, line,
arrow and edit points look perfect; the grid's squares are not equal; the opacity dots are too small and sharp; the dashed
sample shows 2 dashes and almost a dot at work (3 at home); the circle should lose its centre dot. This note lists every
icon, says why the good ones are good, how other apps do it, and the rule set to choose from. Nothing in the app changed.

**The page:** `tests/icons/compare.html` (double-click it; at work: GitHub → Code → Download ZIP, unpack, double-click
`tests/icons/compare.html`). It draws "A today" with the app's own `ui-icons.js` and `ui-pixels.js`, and B / C / D
beside it, at true size and enlarged 6 times (the real screen pixels), light and dark. Browser zoom 100 %.

## Why the good ones are good

At 100 % no icon is redrawn: what the svg says is what you see. The four good ones (`arc`, `line`, `arrow`, `node`) are
plain 1 px lines: curves and slants left **soft** (anti-aliased, a grey edge), straight lines on half pixels (crisp).
Round 102 drew the pipe's bend and the freehand wave with `shape-rendering="crispEdges"`: each point of the curve is
either a full pixel or nothing, so a curve becomes a staircase of 1 px steps. At 1 px that looks jagged and thinner than
the soft bent line beside it. Rotate by reference is drawn soft, but its arc is small (radius 5.5 px) next to a 2 × 2
dot and a small chevron: soft 1 px on a tight curve reads thin. No app draws curves as staircases.

Found while measuring: the grid's cells are 3 / 2 / 3 px at 100 % (an 11 px frame cannot hold three equal cells with
1 px lines); the dashed sample is only fitted at 125 / 150 % (`fitDashes`), at 100 % its 14 px give 4 + 2 + 4 + 2 + 2,
and at 150 % its 3 px line is centred on a pixel edge, so its top and bottom rows are grey (soft); the 1.5 px dash
patterns (join, ungroup, subtract, intersect, real size, mirror) are grey half pixels at 100 % (whole at 125 / 150 %).

## Inventory

Kinds: **S** straight only (horizontal / vertical), **K** curves (arcs, circles, rounded corners), **L** slanted lines,
**P** dots or small filled marks, **D** dashes, **F** grey or white inside (`itone` / `ifill`). Drawn: every svg icon in
the bars, menus, panels and dialogs is redrawn by `pixelIcon` at 125 / 150 % (lines 1 screen px, line centres on pixel
centres); at 100 % as drawn. Only pipe and freehand use `crispEdges`; the opacity icon and the mouse in the key caps are
drawn per scaling in screen pixels. Look: **good** (plain, like the bent line), **bad** (his report or found here),
**risk** (same kind as a bad one: small tight curves, tiny dots, half-pixel dashes).

| Where | Icons (`TOOL_ICON` 20 px, `ICON` 16 px) | Kind | Drawn | Look |
|---|---|---|---|---|
| Left toolbar | `pipe`, `free` | K | crispEdges | **bad** (stairs) |
| Left toolbar | `arc`, `line`, `arrow`, `node` | K, L, P, F | plain | **good** (his reference) |
| Left toolbar | `select`, `triangle`, `diamond`, `pentagon`, `hexagon`, `octagon`, `pline`, `dim`, `measure`, `callNote` | L (F) | plain | good (slants like the line) |
| Left toolbar | `rect`, `rtriangle`, `text` | S (F) | plain | good |
| Left toolbar | `ellipse`, `oval`, `round`, `cloud` | K | plain | good; cloud bumps risk (small arcs) |
| Left toolbar | `circle` | K, P | plain | **change**: the centre dot goes (his wish) |
| Left toolbar | `pan` (hand), `call`, `callLine`, `xline`, `snappt`, `conv`, `convScrew`, `bgcut` | K, L, P | plain | risk: small circles (r 2 to 4), 3 px dots |
| Top bar | `undo`, `redo`, `snap`, `origin`, `axes`, `measure`, `bgcut`, `gear` | K, L | plain | risk: small arcs; gear a placeholder |
| Top bar | `grid` | S | plain | **bad**: cells 3 / 2 / 3 px at 100 % |
| Style bar, Style | dashed sample (`4 2`), dotted sample (`2 2`), solid | D | plain + `fitDashes` | **bad** dash at 100 % (2 and a stub) and soft at 150 %; dotted fine |
| Style bar, Style | Ends: none / start / end / both | S, L | plain | good |
| Style bar, Line / Fill | opacity field icon (`opacityIcon`) | S, P | per scaling | **bad**: 1 px dots at 100 % |
| Style bar, Text | `alignL/C/R`, `alignT/M/B`, text colour A | S (K corners), L | plain | good |
| Style bar, Arrange | `toFront`, `forward`, `backward`, `toBack`, `pin` (Lock), lock-link, `group`, `ungroup`, `array`, `brush`, `shadow` | S, F, D, K | plain | good; `ungroup` D 1.5 risk; `group` circle r 2 risk |
| Style bar, Modify | `rotref`, `realsize`, `cut`, `extend`, `offset`, `hatch` | K, L, D, P | plain | **bad** `rotref` (thin small arc); `realsize` D 1.5 risk; others good |
| Style bar, geometry fields | radius, angle, scale, width (13 px field icons) | K, L, S | plain | good |
| Image / PDF bar | `crop`, `freecrop`, `bg`, `lines`, `picker`, Fill square, `trash`, field icons (b/w, line, gap) | S, L, K, P | plain | good |
| Menus: Align, Combine | `left` … `bottom`, `distx`, `disty`, `unite`, `exclude`, `divide`; `minus`, `intersect`, `join` | S, F, D | plain | good; `minus`, `intersect`, `join` D 1.5 risk |
| Menus: Arrange, Resize, Crop | `mirrorH`, `mirrorV`, `scalef`, `uncrop`, `realsize` | S, L, D, F | plain | `mirrorH/V` D (2 1.5) risk |
| Menus: Shadow | none / soft / hard / glow | S, F, blur | plain | good (the blur is meant soft) |
| Panels: shapes, ellipse, arrowheads, dimension heads, bumps | `rect` … `octagon`, `cloud`, `circle`, `oval`; filled / open / dot heads | K, L, P | plain | good; `ICON.circle` dot goes too |
| Panels: conveyor | belt, screw, plan, side, off, one, rev, both (`CONV_ICON`) | S, K, D (1 2), F | plain | good; side's drums small circles risk |
| Panels: construction lines, callouts | `xline`, `xcross`, `snappt`, `trash`; callout tiles | L, K, P | plain | risk: 3.5 px soft dots |
| Array panel | right, left, up, down, cw, ccw (`ICON_DIR`) | L, K, P | plain | risk: 2 px soft dot, small arc |
| Right-click menu | Arrange icons, submenu chevrons | S, L, F | plain | good |
| Colour picker | eyedropper (`picker`), none sign | L, K | plain | good |
| Keyboard shortcuts | mouse in the key caps (`mouseSvg`), lens | K, S | per scaling | good |
| Settings | `gear` in the top bar (the window itself has no icons) | K, L | plain | placeholder |
| Not shown | the 16 px twins `ICON.select`, `node`, `line`, `arrow`, `arc`, `free`, `pline`, `text`, `dim` (the toolbar shows the 20 px ones) | | | |

## How other apps do it

- **Windows (Fluent System Icons, Segoe Fluent Icons):** separate drawings per size (16, 20, 24, 28, 32, 48), straight
  lines designed onto the pixel grid of each size, curves anti-aliased; 1 px at the small sizes. At 125 / 150 % Windows
  scales the glyph (it is a font or vector): soft edges are accepted, nothing is redrawn per scaling.
- **VS Code (Codicons):** an icon font on a 16 px grid, 1 px strokes placed on whole pixels at 100 %; curves soft; scaled
  as text at other scalings.
- **Figma:** measured on your screenshots (round 102a): 1 px hairlines for reference lines, about 1.5 px outlines,
  everything anti-aliased; at 150 % nothing is pixel-sharp, the heavier strokes hide it.
- **Lucide / Feather (and most web icon sets):** 24 px grid, 2 px round strokes, scaled to any size; no pixel snapping at
  all, they rely on anti-aliasing and weight.
- **Common ground:** straight lines on the grid, curves always soft (never stairs), a minimum weight so small curves and
  dots do not look thin, one drawing per size. Redrawing every icon per scaling, as `pixelIcon` does, is more than any
  of them does; it is worth keeping for straight lines, not for curves.

## Recommended rule set (the hybrid rule; your picks on the page decide the open values)

1. **Straight horizontal and vertical lines:** 1 screen px, crisp, on pixel centres at every scaling (as today).
2. **Curves and slanted lines:** always soft, never `crispEdges`; 1 px like the bent line (**B**), or 1.25 px (**C**) if
   B still looks thin on small curves. Straight lines stay 1 px in C too.
3. **Dots and small marks:** at least 2 screen px, on whole pixels (opacity C) or soft round (opacity D); the circle loses
   its centre dot.
4. **Dashes:** whole screen pixels at 100 % too, fitted so the count is the same at every scaling and the line starts and
   ends with a dash; the line's thickness on whole pixels (dashed sample B); no 1.5 px patterns.
5. **Equal parts stay equal:** repeated cells (grid, array, distribute bars) are drawn per scaling so they are equal in
   screen pixels (grid B).
6. **Process:** every new or changed icon is put on `tests/icons/compare.html` beside the reference icons and looked at
   enlarged at 100 / 125 / 150 %, light and dark; the pixel test's sharpness measure applies to straight icons only,
   curves are judged against the bent line.

## 109b: pixel-tuned icons for 100 % (2026-11-09)

**Your verdict on the 109a page** (work PC, 2K at 100 %): B overall (freehand, bent line, line, arrow, edit points,
polyline, ungroup, subtract, mirror; grid B and dashed B perfect), group A, the gear later. Still wrong in B: pipe, hand
and undo look uneven (crisp 1 px straights next to soft curves spread over 2 to 3 grey pixels); the circle in rotate, the
circle and oval tools, the callout, snap point and undo show flat, cut-off runs; no opacity variant right; the cloud's
inner points too faint; circle and oval without a centre dot.

**Best practice for curves on a tiny grid:** at 100 % a 16 or 20 px icon has too few pixels for automatic smoothing
(anti-aliasing spreads a 1 px curve over two half-grey pixels, which reads thicker and softer than a crisp straight line).
Small icons are therefore hinted by hand: Windows' icon font carries pixel instructions for its small sizes, and classic
16 px icon design is pixel work. Larger scalings have enough pixels, so the vector drawing is left alone there.

**Figma, from your screenshots** (`7.png` 150 %, `8.png` 125 %, `9.webp` 100 %; all 1920 × 1140, so scaled to 75 % of a
2560 px screen and, for 100 %, WebP-compressed: appearance only, not exact pixels). The shape menu's rectangle, line,
arrow, ellipse, polygon and star use **one weight for everything, about 1.5 px, and everything soft**: even the rectangle's
straight sides spread over two pixel rows, so straight and curved parts carry the same grey and the icon looks even. The
ellipse has a dark core all round with grey on one side; its flats at top, bottom and sides are about 4 px with grey
shoulders; slanted edges of the polygon and star are a dark pixel plus a grey neighbour. Figma gets even weight by making
straights as soft as curves (and a little heavier), not by making curves crisp. To measure exact pixels the screenshots
would be needed unscaled, as PNG.

**Variant E** (the first section of `tests/icons/compare.html`, map `EMAP`): pipe, hand, undo, rotate by reference,
circle, oval, callout, snap point, the snap magnet, cloud and opacity drawn as pixel maps for 100 % (one text row per
pixel row, `.` empty, 1 to 9 the share of the icon colour, in `currentColor`, the snap point's circle in pink). The rule
used: every line one fully dark pixel per step; a light neighbour (2 to 4 of 9) only where the curve leans towards it;
45° strokes a dark pixel with a 3/9 pixel left and right (the look of the soft line you like); circles at most 3 dark
pixels in a row at top, bottom, left and right, with shoulders of at most 7/9. E1 / E2: circle and oval even-sized and
centred (flats of 2) or odd-sized (flats of exactly 3, half a pixel off the middle); snap point circle 7 or 9 px; cloud
dips symmetric (the middle one 2 px) or all equal; opacity E1 each dot sharp with a soft cross, E2 a sharp middle dot
among soft ones, E3 2 px squares, E4 squares fading towards the top left. Checked: at 100 % every E on whole pixels,
light and dark, the longest dark run at a circle's extremes 2 or 3; at 125 / 150 % the E columns show B (stated on the
page).

**Recommended final rule for round 109** (your picks decide per icon):

1. 125 and 150 %: B for every icon, the soft 1 px vector, straight lines crisp on pixel centres (as `pixelIcon` today).
2. 100 %: every icon with curves or slants that does not already look right gets a hand-tuned pixel map (E) by the rule
   above; straight lines 1 crisp px; the icons you called right (line, arrow, bent line, edit points, freehand and the
   others in B) keep B. Maps live beside the icons in `ui-icons.js` and are drawn instead of the svg at 100 % only.
3. Dots at least 2 px or a sharp core with soft surround (your opacity pick), dashes on whole pixels, repeated cells
   equal (grid B, dashed B), no centre dot in circle and oval; every new or changed icon goes on the comparison page and
   is looked at enlarged at 100 / 125 / 150 %, light and dark; the pixel test checks that maps sit on whole pixels.

## 109c: one weight for every line of an icon (2026-11-09)

**Your verdict on 109b:** E (pixel art) is too sharp and still uneven; B best for circle, oval, snap point and
freehand; the cloud only as today (just a little more distinct); opacity only A, better like Figma's. Your rule: inside
one icon every line must look the same, the straights as heavy and soft as the bends, as in Figma; straights may get
heavier if needed. A system, not icon-by-icon guessing.

**Your Figma screenshots are not at 100 %** (measured): all three have the same browser frame, only Figma's zoom
changes; Figma's layer rows are 40 / 50 / 60 px and its toolbar buttons 40 px in `9.webp` (about 32 px at a true 100 %),
so the three are about 125, 156 and 188 % effective. At those sizes Figma's 1 px lines fall between pixels everywhere:
straights and bends are equally soft, which is why its icons look even. Our B makes straights crisp and bends soft. A
true 100 % Figma screenshot (Edge zoom 100 %, PNG) would show what Figma does at 100 %. Figma's opacity icon: a rounded
square with a staircase of 1 + 2 + 3 + 4 small dots towards the lower right.

**Variant F** (the first section of `tests/icons/compare.html`): B's drawing for this screen, every stroked line of the
icon given one width, filled dots unchanged; F1 1.25 px and the lines a quarter pixel off the grid (so straights get the
same soft edge as bends), F2 1.5 px off the grid, F3 1.25 px on the grid. The same rule at 100, 125 and 150 %. Opacity
O1 like Figma's (dots 1 px at 100 %, 2 px at 125 / 150 %), O2 with lighter dots. Checked: 100 / 125 / 150 %, light and
dark, no errors; in F1 and F2 straights and bends show the same dark core and soft edge.

**The rule this tests:** an icon with any bend is drawn with one width and one softness for all its lines (F); an icon of
only straight lines stays crisp 1 px; dots and the opacity icon as you pick.

## 109d: the second opinion's set (2026-11-09)

**The second opinion** (another AI, `round-109b\second-opinion\report.md`, outside the repository): it measured Figma
live (at 125 % effective). Figma's icons are filled outlines exactly 1 CSS px wide, straights and bends alike, joined on
shared tangents, rendered by the browser the ordinary way (no pixel snapping); the ellipse has radii 7 / 6 (centreline
6.5, like our B circle); the opacity icon is an 11 px frame (outer corner 2) with ten round 1 px dots at 2 px pitch in a
1 + 2 + 3 + 4 staircase, frame and dots one colour. Its reasons for the earlier failures: B puts a straight's ink in one
pixel but spreads a bend's over two; C / D give bends more ink than straights; E's steps are a full pixel per step, not
per length (45° about 1.18 times as heavy), and its light shoulder pixels read as dots. Its advice: one continuous
outline of one width per icon, ordinary browser rendering at 125 / 150 % compared against our redraw, circle radius 6
instead of 6.5, the pipe's centre line one dashed path, deeper cloud valleys, opacity Figma's ten dots against six larger
round dots; a measure of "even weight" (ink per length and peak darkness, straight against bend) once a direction is set.

**Variant G** (the first section of the page): the icon's own drawing, one width, added after `ui-pixels.js` so the
browser scales it the ordinary way. G1 1 px, G2 1.25 px, G3 1 px a quarter pixel off the pixel centre; circle radius 6
(G1, G2) or 6.5 at 1.25 px (G4), oval 7 × 5 or as today at 1.25 px; the pipe's centre line one dashed path; the cloud's
valleys half a pixel deeper; opacity P1 Figma's as measured, P2 six round dots (1.8 / 2.25 / 2.7 px, pitch 3 / 4 / 5,
drawn as paths: Edge drew tiny `<circle>`s of one size unevenly). At 100 % G1 equals B for most icons (the page says
so); the visible differences there are G2, G3, the radii, the cloud and opacity. Checked at 100 / 125 / 150 %, light and
dark, no errors.
