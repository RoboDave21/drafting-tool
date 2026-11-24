# Known limitations

Part of the handover notes: start at [START.md](START.md). What the tool knowingly does not do or does differently
from what one might expect, and why; kept apart from [open-items.md](open-items.md) (its budget). A limitation that gets
fixed leaves this file; a new one is added here.

- **Tool styles and palettes per drawing:** an empty new drawing in which only a style or a palette place was chosen counts
  as unsaved (closing asks, a crash backup offers it as an `Untitled` without objects). A drawing opened by an older copy of
  the tool keeps its memories and palettes in the file, but that copy uses its own browser memory while drawing. With two
  windows open, each drawing has only one set of memories (they move with it). To use a colour of one drawing in another:
  the colour picker's Recent colours or its hex code.
- **Rotate by reference and Resize by a factor:** while the selection turns or the box is open the drawing holds the new
  state, so Ctrl+S or a crash backup at that moment keeps it; Esc, another tool, a tab switch and Ctrl+Z put it back.
  Pressing or letting go of Shift or Alt shows only on the next mouse move.
- **Sizes:** objects drawn from round 58 on carry `sizeRules: 2`; an older copy of the tool draws their arrowheads and
  dimension parts with the old, larger rules. Copy style does not carry the rules, so a style copied from an old arrow to a
  new one gives the new one's smaller head (and the other way round).
- **Pixel test, Array panel fields** (round 110): since the test measures length fields in `mm` and to the exact width,
  it reports `Diameter` (136 px) and the centre's `X` / `Y` (104 px) as too narrow for `123456 mm` (39.5 and 46.6 of 47.3
  px; in m they fit). Not changed: widening them moves the panel's second column; waiting for his answer.
- **Pixel test:** on the Array panel the words `Rectangular` (its tab) and `Spacing` (its switch) sit 1.5 px off their middle
  left / right at 125 % light (1 px at 150 % light), dark mode not; known since round 57, not fixed yet (a small fix for a
  later round).
- **Line opacity:** the parts of one object are kept from lying on top of each other where they meet; two separate objects
  that cross are darker where they cross (as in every drawing program). The PDF's vector hard shadow of a filled shape does
  not get lighter with its line opacity. A thin line with open V heads below 100 %: a hair-thin seam of edge smoothing can
  show along the inner edges of the V when zoomed far in.
- **Hatch:** on the screen, between "too fine" (a tint) and "close up" (exact lines), a hatch is drawn from repeating tiles: a
  touch softer than the exact lines, its spacing up to half a pixel per repeat off (PNG and PDF are always exact). Lines
  thinner than a screen pixel are drawn fainter. A hatch casts no shadow of its own. Pictures get no hatch. The pattern does
  not turn with a turned shape (confirmed by him, like CAD). Over 400,000 lines in one exported shape become an even tint.
- **Sharp at every scaling:** half a screen pixel stays where an odd number of pixels must be split: the thinnest line width
  sample, the dotted sample at 125 %, the colour squares' 2 px gaps at 125 %, the colour picker's 12 px bars at 125 %, text
  from side to side, the value in a field half a pixel low at 100 / 150 %; picture tiles within 1.5 px; the pills of one row
  may differ in width by one screen pixel. At other scalings than 100 / 125 / 150 % (175 %, browser zoom) the same code runs,
  but the text nudges are only tuned for the three. A change of scaling while the app is open was only tested emulated.
- **Pipes in Cut:** another pipe counts with both of its walls, so a pipe cut against a pipe first stops at the far wall (a
  second click on the short piece inside makes it end at the near wall). A cut never ends inside a bend. Offset of a pipe
  whose corner nearly turns back puts that corner in the middle of the two moved ends. The Auto width is not shown as a
  number anywhere but the width field.
- **Fill inside:** pictures only (plans are drawn in pieces); the areas come from the whole picture, so lines cut away by a
  crop still close areas; over 40 MP no fill; a gap change takes about 0.7 s on a 4K screenshot. The free crop outline has
  straight edges only; cutting a piece out of a free-cropped plan takes the whole rectangle.
- **Construction lines:** crossings with circles, ellipses, arcs and freehand lines are found on their polygon outline
  (circles: 40 pieces), up to 0.3 % of the radius inside the true curve; only shapes in view are used; many construction
  lines times many outline pieces are worked out on every mouse move (not measured with thousands of shapes).
- **Snapping** only knows the drawn shapes and the page frame, not the lines inside the PDF. A snap point lying on a shape's
  edge takes clicks at that spot (click the edge a little beside it to select the shape).
- **Plans:** a line colour or colour change draws a plan again (about 2 s for a detailed A0); undo to the previous look is
  instant while that picture is still kept. After a big zoom change a detailed plan looks soft until the user holds still
  (on purpose: drawing pauses while moving); a sharp picture of a 211,000-line A0 takes about 4.5 to 6 s on the development
  PC (32 Hz screen; a 60 Hz screen about twice as fast); a single frame of 0.1 to 0.6 s still happens about once in 40 s of
  heavy zooming (GPU work around a newly finished sharp picture; the next idea: smaller sharp pictures, `DETAIL_PIXELS`).
  While moving, plans are drawn with 'low' smoothing (thin lines slightly rougher); pictures are drawn with 'high'
  smoothing, so a very large cut-out may slow panning (not measured). PDF lines thicker than the PDF's own: very dense
  details can run together at the thick end; a plan's lines in exports are as thick as on screen, not as in the original
  PDF. An A0 plan can make the browser tab use up to about 1.5 GB of memory; each further different plan adds its own
  whole-page picture, and the budget for sharp pictures shrinks to make room. A plan covered by another plan is still made
  sharp. In the PDF export the plans are one raster picture.
- **Black and white** is a hard threshold: anti-aliased lines near the level can look broken, and a piece cut out at 600 DPI
  can look slightly different from the plan at screen resolution; "more black" helps.
- **Shadows** on screen are cached pictures in √2 zoom steps; right after a zoom a soft shadow can look slightly soft until
  it is remade. A huge shadowed object zoomed in far gets a lower-resolution shadow picture (at most 8 MP for the visible
  part). PDF hard shadows: a label's shadow over the fill's shadow is darker where they overlap; arrowheads slightly overlap
  their line; pictures cast their whole rectangle. Many shadowed shapes that overlap each other split the drawing into many
  runs, which costs speed (600 densely packed shadowed shapes: 34 ms per frame instead of 27).
- **Files and backup:** drawings saved since round 13 show their text at the default size in copies of the tool from before
  it (they only know `fontSize`); free shapes, snap points, conveyors and callouts are not known to older copies. The crash
  backup needs IndexedDB (without it the tool works without backup, a console warning only); two tabs on the same drawing
  make two backups; in a browser without Web Locks (very old ones) a drawing still open elsewhere can be offered for
  restore. Pictures make `.dtool` files larger (PNG data as base64); a cut-out of a detailed A0 plan can be several MB. In
  the PDF only lines with a character Arimo lacks (✓, emoji) become pictures; text extraction by pdf.js gives µ as the
  Greek μ.
- **Arrays:** changing the original's style does not change the copies until `Edit array…`; a rectangular array turned as
  a whole is laid out along X and Y again by `Edit array…`; while the panel is open other keys wait; the default polar centre
  does not move when the count changes, so many copies can overlap until the centre is moved.
- **Other:** resizing a rotated box together with others in one direction only keeps it a rectangle (sides stretched, not
  sheared), so the result is close but not exact; Combine drops labels, and combined shapes and free shapes have no angle
  field; a free shape made from a revision cloud keeps the normal label margin; each free shape's outline is worked out
  again for clicking and snapping on every mouse move (not measured with thousands); copying from AutoCAD itself (its
  Ctrl+C) gives formats the browser cannot read: screenshots only.
- **The presentation window in Edge** (round 136): a page can open a window only with the browser's frame, so it shows
  Edge's title bar with the drawing's name and Edge's address bar with `about:blank` (Edge's own rule); F11 makes it full
  screen. The desktop app's window keeps drawing while another window covers it; an Edge window covered by another was
  not tested.
