# Round 109a: icon inventory and the comparison page (2026-11-09)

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
