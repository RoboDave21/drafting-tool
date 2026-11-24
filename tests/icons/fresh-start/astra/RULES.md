# Drawing rules for the selected drafting icons

The reference implementation is `drafting-icons.js`. The matching proof sheet is `icons.html`. Copy the 152 named drawings and their renderer together. The first 26 are the approved Group 1 set. [Group 2 report](REPORT-group-2.html) compares their screen pixels before and after the 18 additions. [Group 1 report](REPORT.html) records the earlier revision. The [Group 3 report](REPORT-group-3.html) compares the 44 approved drawings before and after the 20 style bar additions. Use the same renderer for menu, panel and number-field icons. A drawing supplies geometry in its own square. The renderer decides where the screen pixels go.

## 1. Choose the square and the pen

Draw each icon at its intended CSS size. For example, the outline of Rectangle occupies part of a 20-unit square. Its button is 36 × 36 CSS pixels. Use a separate drawing when a smaller version needs more space between its parts.

For an icon of size `S` on a display with pixel ratio `D`, calculate these values with JavaScript rounding.

| Quantity | Calculation | Meaning |
|---|---|---|
| `N` | `max(1, round(S × D))` | Width and height of the actual image in screen pixels |
| `s` | `N / S` | Screen pixels per drawing unit |
| `W` | `max(1, round(s))` | Base pen width in screen pixels |
| Stroke width | `W × weight / s` | Width passed to the drawing pen, in drawing units |

| CSS square | Screen pixels at 100% | At 125% | At 150% |
|---:|---:|---:|---:|
| 12 | 12 | 15 | 18 |
| 13 | 13 | 16 | 20 |
| 14 | 14 | 18 | 21 |
| 16 | 16 | 20 | 24 |
| 18 | 18 | 23 | 27 |
| 20 | 20 | 25 | 30 |
| **Base pen** | **1** | **1** | **2** |

Keep the layout box at `S × S` CSS pixels. Centre an `N / D` CSS pixel image inside it. This matters for the 18-unit tool at 125%, where 22.5 physical pixels have to become 23. The supplied element already does this. Centre that element in the button with CSS grid and zero padding. Render again when the display ratio changes. Draw each screen pixel as a square and enlarge those same squares for inspection.

## 2. Pick a stroke weight

These weights were chosen by eye at working size, with 100% given the most weight. The choice depends on the role of the stroke as well as its angle and radius. A ruler graduation, an enclosed triangle and an isolated diagonal serve different purposes. For an existing tool, its named drawing is exact. For a **new** tool, use the first matching row below. The angle bands are reproducible starting rules for extending the set.

| Kind of mark | Weight | Basis in this set |
|---|---:|---|
| Horizontal or vertical rail, square frame, node, grid, letter outline or crosshair arm | 1.00 | Rectangle, Grid, Text, Zero point |
| Closed angular silhouette or closely spaced parallel walls. Keep one pen through a joined straight and bend, including tight inner radii | 1.00 | Select, Triangle, hand, six-tooth gear outline, Pipe, Snap, Undo return stroke |
| Small ticks on the inside of a ruler | 1.02 | Measure graduations |
| Short open arrowheads on coordinate axes, or a ring attached to four crosshair arms | 1.04 | Axes heads, Zero point ring |
| Thin, diagonal closed frame with interior graduations | 1.05 | Measure outline |
| Ordinary circular ring, including a small isolated bore. Free smooth bend, scalloped outline, exposed polyline between nodes, or an open V on a return arrow | 1.06 | Circle, Callout, gear bore, Bent line, Edit points, Revision cloud, Polyline, Undo head, Redo sweep |
| Exposed, reversing S-curve | 1.07 | Freehand line |
| Long exposed straight diagonal, including an arrow shaft. Use the acute angle to the nearest horizontal or vertical | 1.06 below 35°, 1.07 from 35° to below 42°, 1.08 from 42° to 45° | Construction line is about 37°. Line and Arrow shafts are 45°. |
| Other short structural marks | 1.00 | Dimension heads and witnesses, Callout numeral, right-angle heads on Arrow and Redo |

For that last diagonal rule, use “long” when the visible segment is at least half the square's side. An exact axis-aligned line uses the first row. The existing Callout leader uses 1.06. Treat a new short exposed leader like it. Use 1.06 for a standalone ring even if its radius is small. Use 1.00 for a tight curve flowing directly from a 1.00 rail. This keeps a change in direction from becoming a change in pen width. Change a starting weight only after the pixel and working-size checks below, and record the reason with the drawing.

The pen uses flat ends, miter joins and a miter limit of 2.5 for paths unless the drawing asks for a round join. A round join rounds the meeting of two segments. The ends of an open path remain flat. Solid triangles and dots are filled shapes and have no stroke multiplier.

## 3. Decide which numbers get an `@`

`@` fits a **position on one axis** to the grid for the base pen. A one-pixel pen is centred halfway through a pixel. A two-pixel pen is centred on a pixel boundary. In either case the edges of a 1.00 straight stroke land on whole-pixel boundaries.

For exact reproduction, the renderer uses phase `(W % 2) / 2`. For a coordinate `v`, first take `u = S − v` if `v > S/2`, otherwise `u = v`. Calculate `t = round(u × s − phase) + phase`. The fitted drawing coordinate is `(N − t) / s` on the reflected side or `t / s` on the first side. Thus opposite rails mirror each other even at a rounding tie. `p.fit(v)` and `@v` do the same thing. Filled block edges use the same calculation with phase zero. Keep full precision until the final screen pixels are made.

| Drawing decision | Coordinates to fit |
|---|---|
| Vertical or horizontal segment | Fit **x** on a vertical and **y** on a horizontal. A corner shared by two perpendicular rails uses both fitted coordinates. A free end may keep its original length. If a flat end must land exactly between screen pixels, fit its longitudinal coordinate to a whole-pixel **edge**. |
| Box, node or parallel pair | Fit all four rail positions. If equal gaps matter, fit one rail and add the same whole-screen-pixel pitch repeatedly. Grid and Pipe do this. Rounding three independent coordinates can leave the middle one off centre. |
| Curve leaving a rail | Fit the normal coordinate of the endpoint **and of its adjacent control point** to the same rail. Their common x gives a vertical tangent. A common y gives a horizontal tangent. Keep the other control coordinate free to set the length of the turn. |
| Curve with two different tangents | Fit each end independently. Bent line starts with a shared fitted x on its endpoint and first control, then finishes with a shared fitted y on its second control and endpoint. |
| Sloping edge, freehand bend, ornamental lobe or free end | Keep raw coordinates unless the point is also an anchor on a fitted rail. An arrow shaft may start freely and end exactly at its fitted head. Snapping both coordinates of every point can alter the slope or create a kink. |
| Radius, spacing, relative path delta, angle or SVG arc flag | Compute these as lengths, differences or angles. Use `@` on absolute positions only. To make concentric bends, fit one outer rail, choose the spacing in whole screen pixels, and derive the remaining radii from one centre. |

## 4. Inspect the outermost point of a curve

At the bottom of a U, the pen is travelling horizontally. Check the **y of its centreline**. At the side of a return bend, check the **x**. For a base-weight structural bend, put that coordinate on the same phase as a straight rail. Fit the whole curve by moving its centre or choosing its radius. Moving just the endpoint of one segment can break its tangent. For a filled disc, inspect the outside edge of the fill instead.

Snap uses two concentric semicircles. Its centre x is 8. Its tangency height is `round(8.5 × s) / s`. Its radii are `8 − fit(3.5)` and `8 − fit(6.5)`. The outer bottom centreline is at **13.5, 16.5 and 20 physical pixels** at 100%, 125% and 150%, respectively. The two-pixel pen at 150% straddles the boundary at 20. A finite circular arc near a tangent still partly covers an adjacent pixel.

### Audit of the approved curves

The numbers below are **centreline positions measured from the top or left of the icon**, before adding half the stroke width. The triples are in physical pixels at 100%, 125% and 150%. A fractional position can be correctly fitted. At the first two scales the target ends in .5. At the third scale it is a whole number. An off-grid position can be slightly uneven or almost equally split across two rows. Those are different cases.

| Drawing | Where the extrema land and why |
|---|---|
| Circle, Callout ring, gear bore | The left, right, top and bottom centreline positions fit the pen grid at all three scales. The 1.06 weight still gives the rim a little edge coverage. Callout’s leader and numeral have separate endpoints. |
| Zero point | The ring centre uses `fit(8)` and its radius is a whole number of screen pixels. All four cardinal points stay on the rail phase. The ring uses 1.04. |
| Bent line and Pipe | Bent line’s vertical and horizontal tangents fit their endpoint rails. Both pipe walls have fitted cardinal tangencies. The shorter middle arc ends at 18° and 72° along the quarter turn, giving deliberately oblique dash ends. |
| Edit points | The monotone curve ends at raw coordinates (4,16) and (16,4). The cardinal tangent coordinates of 4 become 4, 5 and 6 physical pixels. The first two are off phase, and the ends lie inside the nodes. Preserve the smooth approach to the nodes. |
| Freehand line | The top of its first wave is at y **7.5 / 9.375 / 11.25** and the trough at **12.5 / 15.625 / 18.75**. Both fit at 100%. Both are free at the other two scales to preserve the gesture. |
| Move the view | The four fingertip tops are at y **4.7, 3, 3.7, 5.5** drawing units. Multiply by 1, 1.25 or 1.5. Only the last fits at 100%. All four are off phase at the two higher scales. The middle finger is exactly between rows at 100%. The palm bottom is **17.5 / 21.875 / 26.25**. The thumb’s outer x is about 2.30 units and its upper y about 9.40 units. These organic extrema were left free. The upright finger sides are fitted. |
| Revision cloud | At 100%, the three top lobes reach y **3.98, 3.49, 3.98**. The lower lobes mirror these about y = 10. The side lobes reach x **1.73** and **18.27**. Multiply these positions by the display ratio at the other scales. The extrema are generally off phase, some very close to the target. The symmetric rhythm of the lobes was chosen by eye. |
| Undo | The bend is a semicircle tangent to the fitted top and bottom rails. Half their separation gives the radius. Its rightmost centreline lands at **14.5 / 18.5 / 22** screen pixels. |
| Redo | The circular sweep is free. Its leftmost x is about **3.09 / 3.94 / 4.63**. Its top y is **3.75 / 4.79 / 5.62** and its bottom y is **15.15 / 19.35 / 22.72**. These are off phase. The opening and the fitted arrowhead set the silhouette. The 18-unit icon uses a 23-pixel image at 125%. |
| Construction line dot | The solid disc has centre (5.1,13.65) and radius 1.8 units. Its edges are at x **3.3, 6.9** and y **11.85, 15.45**, multiplied by the display ratio. Its position on the diagonal was chosen by eye. |

The small round joins on angular outlines, arrowheads, ticks and the gear teeth are local corner treatments. Their outer envelopes follow the joined edges. Their envelopes come from the pen width. The organic shapes were judged as whole silhouettes and their fractional extrema follow from those shapes. For a new tool, fit a long structural tangent first. Preserve free extrema for organic marks when tightening them distorts the gesture.

## 5. Turn geometry into screen pixels

1. Draw into a transparent square of `(16 × N)²` samples. Scale its context by `16 × N / S`. Paint a continuous straight and bend as one path so their shared tangent has one contour. Render curves with antialiasing.
2. For each screen pixel, sum the alpha bytes of its 16 × 16 samples and divide by `255 × 256`. Call the resulting area fraction `a`.
3. Output opacity is `round(255 × (a + 0.36 × a × (1 − a) × (2a − 1)))`. This keeps 0, 0.5 and 1 fixed. For example, 0.25 becomes 0.21625 and 0.75 becomes 0.78375. It makes a faint edge a little fainter and a strong edge a little stronger without spreading ink outside the drawing.
4. The coefficient **0.36 was an optical choice**, judged beside the fitted straight lines. It is the family setting for every size, colour, background and ratio, including 13 and 14 CSS pixels. Apply it once to the visible silhouette. A fully covered soft grey uses its exact CSS colour. Keep hue, colour proportions and existing atlas pixels out of this adjustment. Use the raw area fraction only when a different edition explicitly requires linear coverage. The selected renderer applies the same coefficient to all its icons.
5. Store each final pixel as a flat square. The library combines adjacent equal-opacity, equal-colour squares into horizontal SVG runs with `shape-rendering="crispEdges"`. Cache by icon ID and physical image width. Native display and the atlas use the same group of squares. A theme change recolours that geometry through CSS.

## 6. Small parts and secondary colours

- **12 CSS pixels in text.** Keep the 12-unit layout box inline and vertically centred beside the words. For Middle-click, fit one centre for the shell and wheel. Place the side rails an equal whole number of screen pixels from that centre and use that distance as the cap radius. The wheel uses the base pen width. Give it at least one clear pixel above and below. For any centred detail, measure both side gaps in a rendered cross-section. When a one-pixel detail cannot sit centrally in an even-width shell, adjust the shell by one pixel and use a common centre. Require equal left and right clearance.
- **13 and 14 CSS pixels.** Start at the intended size with the one-pixel base pen. Leave room for a fully clear pixel between independent parts at 100%. Keep a clear centre in each important hole at all three scales. Give the main silhouette priority. If two ticks merge, shorten or remove the less informative tick before thinning the whole drawing. Centre a 13-unit drawing vertically in the 24-high field. In the proof, 5 CSS pixels separate its box from the first digit. Angle keeps the diagonal at 45° and strikes the small arc from its vertex. Corner radius uses one circular quarter turn tangent to both fitted rails.
- **Solid arrowheads.** Draw a closed triangular fill. Place its tip on the shaft or movement axis. As a starting size, use a 3–4 unit base and about 3 units of length at 16–20 CSS pixels. At 13–14, start with a 3-unit base and inspect the tip. Require a solid core pixel and keep the tip distinct from nearby walls. Open arrowheads use the stroke table.
- **Dots and nodes.** Use `p.disc(x,y,r)` for a solid dot, `p.ring` for a hole and `p.node` for a hollow square handle. Start a small standalone dot with a diameter of about 3 drawing units, then check for a core pixel. Keep a line’s dot centred on the line. The supplied node clears its interior through all prior inks before stroking the square. The button background shows through.
- **Dashed lines.** Use actual gaps in the drawing. For a short straight dash, start with at least two screen pixels of length and one clear pixel of gap at 100%. Check the gap on the rendered diagonal as well as along the path. Use one centre and radius for a curved dash and both pipe walls. Keep equal end gaps by trimming equal angles.
- **Soft fills and overlaps.** Fill the same closed, fitted path that defines the outline, then stroke it in the normal ink. Draw an overlapping dot after its line. This gives the foreground part ownership of the overlap on the fine sampling grid.

Each drawing starts in the button’s `currentColor`. Call `p.ink(name, () => { … })` to colour any group of ordinary pen operations. It supports `"red"`, `"green"`, `"tone"`, `"pink"`, `"shade"`, `"live"` and `"ink"`. Scopes nest and the previous ink returns after the callback. Set the theme accent colours and the numeric mode switch on the button or an ancestor. An unset accent inherits the button ink.

| Theme | Button ink | `--icon-red` | `--icon-green` | `--icon-tone` | `--icon-pink` | `--icon-dark` | Bar / active |
|---|---|---|---|---|---|---:|---|
| Light | #1e1e1e | #dc2626 | #16a34a | #b3b3b3 | #c026d3 | 0 | #ffffff / #d6e4fc |
| Dark | #f2f2f2 | #f87171 | #4ade80 | #808080 | #e879f9 | 1 | #2c2c2c / #2f4b75 |

```js
p.ink("red", () => p.stroke("M 1.8 16.1 L 18.2 3.9", 1.07));
p.disc(5.1, 13.65, 1.8);
```

The sampling canvas labels the button ink in black and up to three distinct accent inks per drawing in red, green and blue. These labels are assigned to the requested CSS paints. The renderer sums alpha-weighted label channels to determine which inks remain visible inside each screen pixel. A mixed pixel uses their area-weighted CSS colours in sRGB, with one silhouette opacity. This preserves line coverage where two colours meet and lets a live button override its palette. A red and a green line can look different in darkness because their specified colours have different brightness. Their geometry uses the same pen as a foreground line of the same kind.

### Layered shapes, patterns and Opacity

- **Grey.** Use `tone` for the selected or resulting object. Fill and stroke the same path. Leave enough interior area for at least one fully grey pixel. Mirror uses the grey triangle on the left. Both triangles share distances measured from the fitted axis.
- **Cover.** Use a transparent hole. Draw the rear parts first. For a covered rectangle, `p.node(left, top, right, bottom)` clears every earlier ink within the fitted rectangle, then draws its border. Shadow and the middle sheet of Bring to the front use it this way. On an active button, the hole reveals the actual highlight. A grey foreground object can cover earlier marks with its opaque fill.
- **Shade.** Draw the rear block with `p.ink("shade", …)` and `p.block`. Its flat interior uses the current button ink at exactly 45% over the surface. The edge contrast formula applies to shape coverage. Applying it to the 45% itself would change the requested shade.
- **Pink.** Draw the ring and its two crosshair arms in `pink`. Keep the centre and ring extrema on the pen grid. Derive the ends of the black or white guides from the ends of the pink arms. Leave one, one and two clear screen pixels between the two inks at the three test scales.
- **Repeated marks.** Fit the frame first, then divide the available span. For Hatch, anchor the middle diagonal to the bottom-left and top-right frame corners. Set both neighbouring lines at the same whole-screen-pixel horizontal offset from it, then trim them at the frame. This gives every 45° line the same alignment with the pixel grid. For repeated sloping marks, compare the cross-sections through their interiors at corresponding points, away from caps and joins. Equal pen widths alone can produce different-looking stripes when one lands halfway between pixels. Screw conveyor uses two flights and a circular drive. Check that an open band remains between strokes with the two-pixel pen at 150%. For a dashed selection frame, reflect the same corner and centre dashes on all four sides. Fit flat dash ends with `p.edge`.
- **Opacity.** Work directly in physical pixels. For the 13-unit square use these dimensions on both axes. The margins, cells and gaps add up to the physical image width.

| Display | Image width | Margin on each side | Each of 4 cells | Each of 3 gaps |
|---|---:|---:|---:|---:|
| 100% | 13 | 1 | 2 | 1 |
| 125% | 16 | 1 | 2 | 2 |
| 150% | 20 | 1 | 3 | 2 |

Count rows and columns from zero. Their sum selects one of seven ink opacities, starting at the top left. Use **0.18, 0.25, 0.34, 0.45, 0.59, 0.77, 1** in light mode and **0.14, 0.27, 0.41, 0.55, 0.70, 0.85, 1** in dark mode. Every cell has 100% geometric coverage. Its paint carries the specified opacity, including on the blue active surface. Gaps have zero coverage. The `opacityGrid` function returns the pixel arrays directly. The same cached symbol serves both themes and the loupe.

### Style bar samples and menu families

- **Sample thickness.** The solid, dashed and dotted lines depict a two-unit-wide line. Give all three the same row and height. Round twice the image scale to a whole number of screen pixels. This gives heights of 2, 3 and 3. Make each dot a square of that size. Repeat one dash width and one clear gap across each pattern. Centre the whole run, allowing a one-pixel difference between margins when its width or height has the opposite parity to the image.
- **Live text colour.** Set `--icon-live` on each Text style button. Reserve one clear screen pixel above the A and below the strip. This gives drawn heights of 14, 18 and 22 pixels at 100%, 125% and 150%. Round the five-unit strip height to whole screen pixels. Use one physical pixel of 45% button ink for its outline at every scale. Scale the A with its original leg angle and fit the strip width to the outside of its feet. The centre keeps the exact selected colour. Centre both legs of the A and both ends of its crossbar about the swatch midpoint. Verify a live change with two different buttons on screen. Require the chosen RGB value inside the swatch and identical pixels in the letter before and after the change.
- **Menu companions.** Start with the dimensions of the approved sibling. The four arrow-end choices share a shaft and the same open head at each enabled end. The two mirror directions exchange axes, including their dash lengths and triangle clearances. The three-sheet order commands share the same stack. Give the two-sheet commands matching square sizes and offsets. Change the grey sheet to identify the action.
- **Modify guides.** Fit the solid boundary first. On Cut, count the blank pixels between that boundary and the first dash as well as between later dashes. On Extend, place the arrow tip against the inside edge of the target. For Resize, pull the head inward until the selection frame and head have at least one clear pixel between them. Check these details with the two-pixel pen at 150%.

- **Framed checkerboard.** Choose one whole-pixel cell size for all three rows and columns. Wrap the frame around that exact span so each of the five ink squares matches the four clear squares.
- **Rounded frames.** For a small 16-unit frame, use a circular quarter-turn with a 2-unit radius measured at the stroke centreline. Use the same path for the fill and outline.
- **Framed text alignment.** Fit the middle pair as a reflection across the frame centre. Keep its line length and pitch for all three positions, and reflect the top pair to place the bottom pair.

- **Soft shadows.** Blur only the rear shape. Scale the blur radius with the drawing and let the fade reach the surface colour before the edge of the tile. Clear the foreground square through the shade, then stroke its rounded outline. Centre a glow on the square and offset a cast shadow toward the lower right.

- **Conveyor direction menus.** Centre five square dots on one fitted row with a three-unit pitch rounded to whole screen pixels. Replace the middle dot with a filled head for one-way movement and reflect it for reverse. For both ways, keep the middle dot and put matching outward heads on either side.

- **Array arrows.** For the four straight arrows, turn or reflect one fitted shaft and head. For the turning pair, fit the edges of the square pivot first. Centre the semicircle on that square and reflect the whole drawing to reverse the turn.

## 7. Add one icon and check it

1. Obtain its tool name, stable ID, intended CSS size, button size, reference vector and the meaning of each coloured part. Add `id: ["Tool name", size, p => { … }]` to `drawings`. Draw at that size and keep the important shape centred by eye.
2. Set the structural rails, pitches and paired clearances first. Choose the weight from the table. Add curves, tangent controls, fills and accents in paint order. Give each free extremum a reason, such as preserving the cloud rhythm.
3. Render the actual local app at 100% browser zoom and device ratios 1, 1.25 and 1.5. Show light and dark modes on both normal and active backgrounds. Inspect at working size first, then magnify the **captured screen pixels** by an integer factor.
4. **Dimensions and clearance.** Verify the physical box against the size table. For a 1.00 horizontal or vertical rail, cut through its middle, away from joins. Count one fully inked row or column at 100% and 125%, and two at 150%. The next pixel on either side should equal the background. Check paired straight gaps in both directions. A centred dash must leave the same integer count on both sides.
5. **Bends.** Verify the centreline phase and common tangent at each structural turn. Inspect a cut through the crown. For Snap at 100%, the dominant central bottom row carries about 98% of full ink and its neighbour about 3%. For a new tight curve, compare the samples against its intended radius and pen width. Curvature affects how much of the neighbour it touches. Follow the join for several pixels on either side and look for a gap, a bulge or a sudden weight change.
6. **Ink and colour.** For an isolated light-mode mark, estimate a pixel’s ink fraction from `(background − pixel) / (background − ink)` in the RGB channel with the greatest difference. The same equation works in dark mode. Sum fractions over the mark and divide by its centreline length in screen pixels for mean visible width in screen pixels. Compare like weights and sizes with Line, Circle and Rectangle. Review the new mark when it differs by more than 10% from its matched reference. Require the specified RGB value in fully covered coloured areas. For an oblique line with no opaque sample, compare its edge blend to the specified colour at the measured coverage.
7. **Regression.** Save native RGB crops for each existing icon before the edit. Capture at the same coordinates, viewport, browser build and ratios afterwards. Compare every RGB triplet in all twelve presentations. Require zero different pixels for untouched icons. Test a live theme change, the active background, the saved JavaScript and the offline page. Then judge the new mark beside its closest neighbour at working size. Keep the approved crops as the baseline for the next batch.
