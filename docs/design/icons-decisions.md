# Icons: every icon

Part of the handover notes: start at [START.md](../START.md). The rule and how an icon gets into the app:
[icons.md](icons.md). This file holds every icon the app shows: Astra's drawing (its id in `js/drafting-icons.js` and its
size), the app's name for it (`ICON` / `TOOL_ICON` in js/ui-icons.js; `tool` = `TOOL_ICON`) and where it is shown. Add
every new icon here.

## Decisions

| Topic | Decision |
|---|---|
| Whose icons (his pick of 2026-11-23, after six icon rounds he did not accept; round 124) | ChatGPT Astra's drawings and Astra's method, unchanged: the app shows the same pixels as Astra's page (`tests/icons/fresh-start/astra/icons.html`), which he approved on his 2K screen at 100 % ("Yes all look good and can go into the app"). Not yet looked at by him on the 4K screen at 150 %. |
| Which drawing for which icon (round 124) | One drawing per icon of the app, 150 in 188 places (the four file buttons since round 132, his wish: Astra drew them, only those four drawings and their shared disk taken from Astra's file), paired by the reference sheets Astra drew from (`tests/icons/fresh-start/icons-reference*.svg`, each icon's id is Astra's id); every pair checked by eye beside the icon it replaced. No icon without a partner, none shared by two. |
| The black (round 124) | The button's own text colour in full, as on Astra's page (the softer 85 % icon colour of the earlier rule is gone with it). Greyed, hovered and active as the button shows them. |
| Colours (round 124, the brief: "colours stay the app's") | Red and green of Axes, the red construction line, the grey of the marked object and the pink of the snap point are the app's tokens (`--icon-red`, `--icon-green`, `--icon-tone`, `--icon-pink`, the same values as Astra's page); the bar of Text style and the inside of Fill areas show the colour the user chose (`--icon-live`; Fill areas see-through when there is no fill). |

## Every icon

| # | Astra's name | Astra's id (size) | The app's name | Where |
|---|---|---|---|---|
| 1 | Undo | `undo` (18) | `undo` | top bar |
| 2 | Redo | `redo` (18) | `redo` | top bar |
| 3 | Snap (magnet) | `snap` (16) | `snap` | top bar |
| 4 | Grid | `grid` (16) | `grid` | top bar |
| 5 | Axes | `axes` (16) | `axes` | top bar |
| 6 | Zero point (round 144, his redrawn Astra drawing of 2026-11-24 20:50: a corner with a grey area and a red origin dot, in place of the ring with four arms) | `zero-point` (16) | `origin` | top bar |
| 7 | Measure | `measure` (16) | `measure` | top bar |
| 8 | Settings | `settings` (16) | `gear` | top bar |
| 9 | No line | `no-line` (18); in the app `no-line-centred` (js/ui-icons.js, round 129): at 150 % her drawing moved half a screen pixel up and left (27 px in the 30 px square, so it sits in the middle), the same pixels at 100 / 125 % | `none` | style bar (2 places) |
| 10 | Opacity | `opacity` (13) | `opacity` | style bar, Fill menu, Hatch menu (5 places) |
| 11 | Hatch | `hatch` (16) | `hatch` | style bar |
| 12 | Line style: solid | `line-solid` (16) | `solid` | style bar |
| 13 | Line style: dashed | `line-dashed` (16) | `dash` | style bar |
| 14 | Line style: dotted | `line-dotted` (16) | `dot` | style bar |
| 15 | No arrowheads | `arrowheads-none` (16) | `endNone` | style bar |
| 16 | Arrowhead at the start | `arrowhead-start` (16) | `endStart` | style bar |
| 17 | Arrowhead at the end | `arrowhead-end` (16) | `endEnd` | style bar |
| 18 | Arrowheads at both ends | `arrowheads-both` (16) | `endBoth` | style bar |
| 19 | Text style (Astra's redraw of 2026-11-24: one clear screen pixel above the A and below the colour strip, 14 / 18 / 22 px high at 100 / 125 / 150 %; the strip outlined by one screen pixel of the shade, the chosen colour inside, the A centred on it) | `text-style` (16) | `textA` | style bar |
| 20 | Open a list | `dropdown-arrow` (14) | `textH` | style bar |
| 21 | Shadow | `shadow` (16) | `shadow` | style bar |
| 22 | Copy style | `copy-style` (16) | `brush` | style bar |
| 23 | Angle | `angle` (13) | `angle` | style bar, Hatch menu (2 places) |
| 24 | Lock | `lock` (16) | `pin` | style bar |
| 25 | Keep the proportions | `keep-proportions` (16) | `link` | style bar |
| 26 | Corner radius | `corner-radius` (13) | `radius` | style bar |
| 27 | Send to the back | `to-back` (16) | `toBack` | style bar |
| 28 | One step back | `backward` (16) | `backward` | style bar |
| 29 | One step forward | `forward` (16) | `forward` | style bar |
| 30 | Bring to the front | `to-front` (16) | `toFront` | style bar |
| 31 | Mirror left – right | `mirror` (16) | `mirrorH` | style bar |
| 32 | Mirror top – bottom | `mirror-top-bottom` (16) | `mirrorV` | style bar |
| 33 | Group | `group` (16) | `group` | style bar |
| 34 | Ungroup | `ungroup` (16) | `ungroup` | style bar |
| 35 | Align left edges | `align-left` (16) | `left` | style bar, Align menu (2 places) |
| 36 | Combine (unite) (Astra's redraw of 2026-11-23, with 87 to 90: both squares 1 px bigger on every side, four clear pixels inside the shared square) | `combine` (16) | `unite` | style bar, Combine menu (2 places) |
| 37 | Array | `array` (16) | `array` | style bar |
| 38 | Cut | `cut` (16) | `cut` | style bar |
| 39 | Extend | `extend` (16) | `extend` | style bar |
| 40 | Offset | `offset` (16) | `offset` | style bar |
| 41 | Resize | `resize` (16) | `realsize` | style bar, Resize menu (2 places) |
| 42 | Rotate by reference (Astra's redraw of 2026-11-24 22:06, his wish in round 144b: Redo's arc round the pivot, ending in a short diagonal to a square-cornered arrowhead; the pivot one screen pixel at the fine pen (100 / 125 %), a round dot at 150 %; before: an open V on a near-full circle round a square point, round 127) | `rotate-by-reference` (16) | `rotref` | style bar |
| 43 | Crop | `crop` (16) | `crop` | style bar, Crop panel (2 places) |
| 44 | Cut out (round 137, his Astra file of 2026-11-24 15:02: the scissors' rings lower, the blades crossing on the middle line and reaching equally past the pivot; mirror-equal about the square's middle) | `cut-out` (16) | `bgcut` | style bar |
| 45 | Background (see-through) | `background` (16) | `bg` | style bar |
| 46 | Line colours | `line-colours` (16) | `lines` | style bar |
| 47 | Fill areas | `fill-areas` (16) | `fillsq` | style bar |
| 48 | Select | `select` (20) | `tool select` | left toolbar |
| 49 | Edit points | `edit-points` (20) | `tool node` | left toolbar |
| 50 | Move the view | `move-view` (20) | `tool pan` | left toolbar |
| 51 | Rectangle | `rectangle` (20) | `tool rect` | left toolbar |
| 52 | Circle | `circle` (20) | `tool ellipse`, `tool circle` | left toolbar |
| 53 | Triangle | `triangle` (20) | `tool triangle` | left toolbar |
| 54 | Revision cloud | `revision-cloud` (20) | `tool cloud` | left toolbar |
| 55 | Line | `line` (20) | `tool line` | left toolbar |
| 56 | Polyline | `polyline` (20) | `tool pline` | left toolbar |
| 57 | Arrow | `arrow` (20) | `tool arrow` | left toolbar |
| 58 | Bent line | `bent-line` (20) | `tool arc` | left toolbar |
| 59 | Freehand line | `freehand-line` (20) | `tool free` | left toolbar |
| 60 | Pipe | `pipe` (20) | `tool pipe` | left toolbar |
| 61 | Belt conveyor | `belt-conveyor` (20) | `tool conv` | left toolbar |
| 62 | Text | `text` (20) | `tool text` | left toolbar |
| 63 | Callout | `callout` (20) | `tool call` | left toolbar, Callout panel (2 places) |
| 64 | Dimension | `dimension` (20) | `tool dim` | left toolbar |
| 65 | Construction line | `construction-line` (20) | `tool xline` | left toolbar |
| 66 | Align text left | `text-left` (16) | `alignL` | Text menu |
| 67 | Centre text | `text-centre` (16) | `alignC` | Text menu |
| 68 | Align text right | `text-right` (16) | `alignR` | Text menu |
| 69 | Text at the top | `text-top` (16) | `alignT` | Text menu |
| 70 | Text in the middle | `text-middle` (16) | `alignM` | Text menu |
| 71 | Text at the bottom | `text-bottom` (16) | `alignB` | Text menu |
| 72 | Crop to a free shape | `free-crop` (16) | `freecrop` | Crop panel |
| 73 | Show everything again | `show-all` (16) | `uncrop` | Crop panel |
| 74 | Black and white | `black-white` (13) | `bw` | Lines menu |
| 75 | Line thickness | `line-thickness` (13) | `lineW` | Lines menu, Hatch menu (2 places) |
| 76 | Clear | `trash` (16) | `trash` | Fill menu, Helpers panel (2 places) |
| 77 | Close gaps | `gap` (13) | `gap` | Fill menu |
| 78 | Resize by a factor | `resize-by-factor` (16) | `scalef` | Resize menu |
| 79 | Plan scale | `plan-scale` (16) | `planScale` | Resize menu |
| 80 | Align centres | `align-centres` (16) | `center` | Align menu |
| 81 | Align right edges | `align-right` (16) | `right` | Align menu |
| 82 | Align top edges | `align-top` (16) | `top` | Align menu |
| 83 | Align middles | `align-middles` (16) | `middle` | Align menu |
| 84 | Align bottom edges | `align-bottom` (16) | `bottom` | Align menu |
| 85 | Same gaps, left to right | `distribute-across` (16) | `distx` | Align menu |
| 86 | Same gaps, top to bottom | `distribute-down` (16) | `disty` | Align menu |
| 87 | Minus front | `minus-front` (16) | `minus` | Combine menu |
| 88 | Intersect | `intersect` (16) | `intersect` | Combine menu |
| 89 | Exclude | `exclude` (16) | `exclude` | Combine menu |
| 90 | Divide | `divide` (16) | `divide` | Combine menu |
| 91 | Join lines | `join-lines` (16) | `join` | Combine menu |
| 92 | Revision cloud: small bumps | `cloud-small` (16) | `bumpS` | Cloud panel |
| 93 | Revision cloud: medium bumps | `cloud-medium` (16) | `cloud` | Cloud panel, right-click submenu (2 places) |
| 94 | Revision cloud: large bumps | `cloud-large` (16) | `bumpL` | Cloud panel |
| 95 | Shadow: none | `shadow-none` (16) | `shNone` | Shadow menu |
| 96 | Shadow: soft | `shadow-soft` (16) | `shSoft` | Shadow menu |
| 97 | Shadow: hard | `shadow-hard` (16) | `shHard` | Shadow menu |
| 98 | Shadow: glow | `shadow-glow` (16) | `shGlow` | Shadow menu |
| 99 | Hatch spacing | `hatch-spacing` (13) | `hatchSc` | Hatch menu |
| 100 | Arrowhead: filled | `head-filled` (16) | `headFilled` | Arrow panel, Dimension panel, Callout panel (3 places) |
| 101 | Arrowhead: open | `head-open` (16) | `headOpen` | Arrow panel, Dimension panel, Callout panel (3 places) |
| 102 | Arrowhead: dot | `head-dot` (16) | `headDot` | Arrow panel, Dimension panel, Callout panel (3 places) |
| 103 | Circle (small) | `circle-16` (16) | `ellipse`, `circle` | Circle / oval panel, right-click submenu (2 places) |
| 104 | Oval (small) | `oval-16` (16) | `oval` | Circle / oval panel |
| 105 | Rectangle (small) | `rectangle-16` (16) | `rect` | Rectangle panel, right-click submenu (2 places) |
| 106 | Rounded rectangle (small) | `rounded-16` (16) | `round` | Rectangle panel, right-click submenu (2 places) |
| 107 | Triangle (small) | `triangle-16` (16) | `triangle` | Polygon panel, right-click submenu (2 places) |
| 108 | Right-angled triangle (small) | `right-triangle-16` (16) | `rtriangle` | Polygon panel, right-click submenu (2 places) |
| 109 | Diamond (small) | `diamond-16` (16) | `diamond` | Polygon panel, right-click submenu (2 places) |
| 110 | Pentagon (small) | `pentagon-16` (16) | `pentagon` | Polygon panel, right-click submenu (2 places) |
| 111 | Hexagon (small) | `hexagon-16` (16) | `hexagon` | Polygon panel, right-click submenu (2 places) |
| 112 | Octagon (small) | `octagon-16` (16) | `octagon` | Polygon panel, right-click submenu (2 places) |
| 113 | Conveyor: belt | `belt-16` (16) | `convBelt` | Conveyor panel |
| 114 | Conveyor: screw | `screw-16` (16) | `convScrew` | Conveyor panel |
| 115 | Conveyor: plan view | `conveyor-plan` (16) | `convPlan` | Conveyor panel |
| 116 | Conveyor: side view | `conveyor-side` (16) | `convSide` | Conveyor panel |
| 117 | Conveyor arrows: off | `arrows-off` (16) | `convOff` | Conveyor panel |
| 118 | Conveyor arrows: one way | `arrows-one-way` (16) | `convOne` | Conveyor panel |
| 119 | Conveyor arrows: reverse | `arrows-reverse` (16) | `convRev` | Conveyor panel |
| 120 | Conveyor arrows: both ways | `arrows-both` (16) | `convBoth` | Conveyor panel |
| 121 | Callout on a line | `callout-on-line` (20) | `tool callLine` | Callout panel, left toolbar (2 places) |
| 122 | Note | `callout-note` (20) | `tool callNote` | Callout panel, left toolbar (2 places) |
| 123 | Height mark: section | `height-section` (20) | `tool hsec` | Callout panel, left toolbar (2 places) |
| 124 | Height mark: top view | `height-top-view` (20) | `tool htop` | Callout panel, left toolbar (2 places) |
| 125 | Construction line (small) | `construction-line-16` (16) | `xline` | Helpers panel |
| 126 | Construction cross | `construction-cross` (16); in the left toolbar `construction-cross-20` (20, the app's own: the same drawing at the toolbar's size, js/ui-icons.js `ownDrawings`) | `xcross` | Helpers panel; the Helpers button when Cross was picked last |
| 127 | Snap point (small) | `snap-point-16` (16) | `snappt` | Helpers panel |
| 128 | Search | `search` (16) | `lens` | Keyboard shortcuts |
| 129 | Oval | `oval` (20) | `tool oval` | left toolbar |
| 130 | Rounded rectangle | `rounded-rectangle` (20) | `tool round` | left toolbar |
| 131 | Right-angled triangle | `right-triangle` (20) | `tool rtriangle` | left toolbar |
| 132 | Diamond | `diamond` (20) | `tool diamond` | left toolbar |
| 133 | Pentagon | `pentagon` (20) | `tool pentagon` | left toolbar |
| 134 | Hexagon | `hexagon` (20) | `tool hexagon` | left toolbar |
| 135 | Octagon | `octagon` (20) | `tool octagon` | left toolbar |
| 136 | Screw conveyor | `screw-conveyor` (20) | `tool convScrew` | left toolbar |
| 137 | Snap point | `snap-point` (20) | `tool snappt` | left toolbar |
| 138 | Direction: right | `go-right` (16) | `dirRight` | Array panel |
| 139 | Direction: up | `go-up` (16) | `dirUp` | Array panel |
| 140 | Counter-clockwise | `turn-ccw` (16) | `turnCcw` | Array panel |
| 141 | Direction: left | `go-left` (16) | `dirLeft` | Array panel |
| 142 | Direction: down | `go-down` (16) | `dirDown` | Array panel |
| 143 | Clockwise | `turn-cw` (16) | `turnCw` | Array panel |
| 144 | Pick a colour | `colour-picker` (16) | `picker` | colour picker |
| 145 | Middle-click | `middle-click` (12) | `mouse` | Keyboard shortcuts (5 places) |
| 146 | Open a submenu | `submenu-arrow` (14) | `sub` | right-click menu (2 places) |
| 147 | New (round 137: the sheet with a grey tone inside, from his Astra file of 2026-11-24 13:18) | `new` (16) | `newDoc` | top bar |
| 148 | Open (round 137: the folder's front a grey face) | `open` (16) | `open` | top bar |
| 149 | Save (round 137: the shutter a grey face) | `save` (16) | `save` | top bar |
| 150 | Save as (round 137: the shutter and the pencil grey faces; then his Cut out too, on his word) | `save-as` (16) | `saveAs` | top bar |
| 151 | Present (round 141, his wish "Let's let Astra design that icon again": Astra's screen on a stand, an arrow out of its top right corner; replaces his own `mirror-window` of round 136; from Astra's file of 2026-11-24 17:36) | `present` (16) | `present` | top bar, after Measure |
| 152 | Presenting (round 141: the same design as Present at 14 units, `presentationScreen` in Astra's file) | `presenting` (14) | `presenting` | the presented drawing's tab, before the name, in `--icon-red`, fading in and out ([windows-desktop.md](../features/windows-desktop.md), row "Presentation window") |
