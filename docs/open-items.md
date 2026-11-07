# Open items

Part of the handover notes: start at [START.md](START.md). This file holds only what is open: what waits for David's
feedback (his open questions are in [questions-for-david.md](questions-for-david.md); the older rounds' questions are under
their history entries), what the AI never tested, the agreed plan, ideas and the known limitations. Budget: about 5,000
tokens (20,000 characters); a session that would make it longer moves text into the history.

## Waiting for the user's feedback

Nothing. Rounds 63 to 67 and every older question were answered in the feedback conversation of 2026-11-07 (round 72; the
round 63 to 67 questions are under their history entries). A round he has not tried yet is listed here.

## Never tested by the AI

Every build session tests in a headless Edge at forced 100 / 125 / 150 % with real mouse and key events through the
DevTools protocol, on the test server and from `file://`, light and dark. What no session has ever tested:
- His own PCs: his Edge app window, his mouse, keyboard, touchpad or pen (no hover before a touch: no live preview there,
  the click still works), his screens and Windows scaling, Windows' own tips in dark mode.
- His real plans and drawings: dense A0 plans with many objects, pipes, conveyors and hatches (speed was measured with
  synthetic boards: 3000 lines, 600 hatched shapes, 3400 objects, a 211,000-line A0 PDF); his real AutoCAD screenshots
  (only synthetic ones); turning a real A0 plan live with Rotate by reference.
- Paper and other programs: printing a PDF (hatches at 0.05 mm, see-through lines, helix screws, chevrons, the Arimo text);
  a PDF in Acrobat or in CAD (only rendered back with pdf.js); a drawing opened in an older copy of the tool (it should
  show no hatch, solid lines, the old arrowhead sizes, and cannot show conveyors, callouts, free shapes or snap points).
- The browser's real eyedropper pick (the API is there on `file://` in Edge and its picking mode starts, but no automated
  click reaches its overlay; the returned colour was tested with a stand-in).
- The native Save / Open / Export dialogs (replaced by stand-ins), drag and drop of files, multi-page PDFs, Firefox, a
  real hardware Ctrl+C between two windows (the events were sent through DevTools), two real Edge windows handing drawings
  over, Edge's "Allow" for the clipboard on `file://`, the title bar colour of his app window, keyboard focus rings by Tab.
- The Windows setup on his work PC (it worked, then his IT department blocked it, 2026-11-07): the real click on "Drafting
  tool" in Greenshot's menu, the new icon in Explorer, Windows 10, a folder from a GitHub ZIP.

## Planned next (agreed with him, in this order)

Rounds 73 to 81: agreed in the feedback conversation of 2026-11-07 (his words: the round 72 history entry); build them in
the shared systems ([architecture.md](architecture.md)) and list the AI's own choices.

1. **Round 73: the safe tools.js move** (no behaviour change). The parts the round 71 audit (its history entry, finding f,
   step A) found movable as pure moves: the pointers, the style keys, the edit commands, the guide helpers, into named
   files (the names and load order there), the method of round 70. The render test, the full pixel test and the Text menu
   test pass unchanged.
2. **Round 74: angles counter-clockwise everywhere.** His words: "in Germany and Austria the Einheitskreis decides, angles
   always go counter-clockwise; clockwise is just wrong, prone to misunderstanding; change it everywhere it occurs". Every
   angle field and every typed angle (the Position angle of shapes, arrays, construction lines, hatches, Rotate by reference,
   line angles …) counts counter-clockwise; old drawings look exactly the same, only shown numbers change sign where they were
   clockwise. Every angle field steps 1° per wheel notch and 0.1° per key, Shift bigger (was 15° / 1°).
3. **Round 75: Auto sizes for text and lines.** His finding: the sizes he likes are constant in the plant, not on paper
   (about 1.4 m text, 0.2 m line, 0.35 m conveyor label at 1:100 to 1:400; his readings: the round 72 history entry); mm on
   paper felt wrong for every new drawing. Text and line width get Auto like the pipes' Auto width: Auto = text 1.4 m high
   and lines 0.2 m wide in the plant (about double the plan's own labels, so his annotations stand out from the AutoCAD
   ones, on purpose). An "Auto" entry at the top of the text size list showing the mm it gives ("Auto · 3.5 mm") and an Auto
   tile in front of the width buttons; with Auto on the field shows the resulting mm greyed; typing, stepping or a width
   button turns Auto off for that object or tool, clicking Auto turns it on again and re-sizes. Dimensions and callouts the
   same; conveyor labels keep fitting inside as now. New drawings start with Auto on, old drawings keep their mm; Auto
   objects follow a later scale change. One control per drawing next to the drawing scale, "Annotations as at: same as the
   drawing / 1:100 / 1:150 / 1:200 / 1:300 / 1:400 / 1:500", which every Auto text and line follows. One Auto for everything
   (for a 300 mm wall he clicks a thinner width, Auto goes off for that tool, the drawing remembers it per tool).
4. **Round 76: hatches twice as large, the Auto hatch width rule.** He tested every pattern at Scale 2: all look best, so
   the standard spacing of every pattern doubles (ANSI, Earth, Organic); old hatches keep their look (converted on open, as
   round 53b did). Auto hatch line width: 0.1 mm at 1:100 (his test: perfect; 0.3 too big), proportional with the scale in
   both directions down to 1:1000 (the largest he ever drew); the upper limit 0.18 mm stays, the lower limit goes; 3
   decimals shown; checked again after the doubled spacing.
5. **Round 77: tool choices per drawing.** The pipe size and bends, the conveyor's type and width, the callout kind, Circle /
   Oval, the construction line kind and the last Offset distance move from the PC into the drawing (the round 61 pattern:
   saved in the `.dtool`, crash backup, swapped with the tab, a new drawing starts with the standard). The rule for new tools:
   everything a tool remembers lives in the drawing; the PC keeps only preferences (dark mode, Snap, Axes, recent colours,
   Hex / RGB / OKLCH, help category). Four memories his list did not name:
   [questions-for-david.md](questions-for-david.md).
6. **Round 78: guides everywhere, the callout staying selected.** The direction guides (90°, straight on, horizontal,
   vertical) for the dimension's second point and the extension guide on a dragged dimension end, for the measuring tool and
   for the ends of a bent line; in Edit points a dragged point gets the 90° / horizontal / vertical guides from a neighbour
   (not only the neighbours' extensions); a newly placed callout stays selected like a dimension (Esc keeps the selection).
7. **Round 79: live preview for every one-click change:** Mirror, the order buttons, Remove fill / Remove hatch, Reverse
   direction, Make pipe, `Shape ▸`, Apply this style to all, all through `DT.preview.attach`, like Combine / Join / Align.
8. **Round 80: three small ones.** Freehand lines get Join (J), Continue (+) and Reverse like lines and polylines; Resize
   with two points takes the length in a box at the mouse instead of the dialog (like Resize by a factor, Offset, the middle
   grip); bent lines get one typed value while drawing / editing: the radius.
9. **Round 81: plans and objects.** His problem: "images imported through Import become plans" is not intuitive; PDFs
   always lie on the lowest layer, right for drawing on, but a PDF of a machine, cut to size, cannot be placed anywhere in the
   drawing, and the later template library could not use PDFs. Agreed: the import route decides nothing; every picture or
   PDF page is one kind of object with a role he chooses: "Plan" (locked at the bottom, scaled with the drawing, as plans are
   now) or "Object" (free in the order like any shape, cropped, copied, later in the template library). A PDF or picture that
   comes into an empty drawing starts as a plan and asks the scale, everything else starts as an object; a right-click entry
   "Use as plan" / "Use as object" switches any of them at any time; a piece cut out of a plan with the scissors is an
   object. Agreed in principle: the build session works out the details and lists its choices.
10. **Plan A step 2: the template library.** First agree with him in plain language how the panel looks and works (ask
    whether he wants categories). Baseline: select anything → "Add to library" → name → stored in real mm (paper units ×
    `mmPerUnit`) with a thumbnail; a panel lists templates (thumbnails, names, search), inserts one at real size into any
    drawing, rename, delete. Storage in IndexedDB (works on `file://`, survives restarts, pictures make it large), plus
    export / import of the whole library as a file for backup and moving to another PC (his own data, never commit). Reuse
    the clipboard format (`DT.copy` / `addCopies` already rescale by `mmPerUnit`).
11. **Layers.**
12. **Version 3:** process flow diagrams with connectors that stay attached to shapes.

## Planned later

- **An Electron app** (his plan, 2026-11-07, at a later date, together with the AI): `Setup.cmd` worked on his work PC, then
  his IT department blocked it; Electron apps such as Obsidian install there without admin rights. Not in the plan for now
  (the costs: [features/files-export.md](features/files-export.md), row "Own window").

## Under discussion: PDF plans as vectors (asked by him on 2026-10-30, postponed: "tackle it another time")

Whether the vector content of a PDF can become vectors (pictures stay pictures), for sharpness, speed and snapping to the
plan's own lines. Possible with pdf.js, several rounds of work; suggested: a quick feasibility check on one of his real plans
first. The AI's whole answer: the round 72 history entry.

## Ideas (not agreed yet; offer, do not just build)

- Conveyors: Offset and Edit points on conveyors (agreed as later options); chevrons on the panel's arrow tiles; a screw cut
  in two with a motor only on one piece; a drive symbol for belts; inclined conveyors in the side view; inlet / outlet stubs
  on screws; a numbering per type that also renumbers after deleting.
- Direction guides also from the polyline's first point (close a rectangle exactly) or from other points near the mouse
  (AutoCAD's object snap tracking); perpendicular, tangent and parallel snapping; Shift while moving
  whole shapes stopping on outlines.
- Hatch: a gap around a label inside the shape (as CAD does); more patterns
  (concrete, gravel, water, insulation); a hatch for the areas of `Fill inside`.
- Colour: a saved set of own colours per drawing, if one own colour is too few (the picker keeps the last 7 mixed colours
  on the PC); an opacity bar in the colour picker; copying the hex code with one click; the eyedropper as a key inside the
  picker; a dark canvas as an option.
- Pictures: a threshold slider for White see-through; import all pages of a multi-page PDF at once, side by side.
- Dimension styles (ticks instead of arrows), chain dimensions; relative coordinates (`@3,2`) as in AutoCAD.
- Nested groups; aligning a single shape to the page; snapping while rotating; middle grips on closed shapes (a rectangle
  edited as a free shape would get four).
- An "outline" of a line as a closed shape around it (Clipper can do it); Edit points: pulling handles out of a corner with
  Alt + drag (Illustrator), a pen tool that draws curves while clicking; a pipe-run report (lengths per colour or line
  style); pdf.js in a real background worker
  (only if redrawing is still too slow; needs a server).
- From the round 71 audit (its finding g): a check script for the tool lists; one snapping and one 15° helper; one helper
  for the typed boxes; step B of the tools.js split.

## Known limitations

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
