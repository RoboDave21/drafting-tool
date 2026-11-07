# Open items

Part of the handover notes: start at [START.md](START.md). This file holds only what is open: the questions for David (the
last rounds here, the ones that still matter from every round in [questions-for-david.md](questions-for-david.md); the older
rounds' questions are under their history entries), what the AI never tested, the agreed plan, ideas and the known
limitations. Budget: about 5,000 tokens (20,000 characters); a session that would make it longer moves text into the history.

## Waiting for the user's feedback

Rounds 63 to 67: built and tested by the AI, not yet tried by him. Everything older waits too (nearly every round since 8);
the questions that still matter are in [questions-for-david.md](questions-for-david.md), all of them under the history entries.

- Round 67 (the drawing's text in Arimo on the screen, in the PNG and in the PDF, the PDF with Arimo embedded and its special characters as real text, the PDF's letters spaced exactly as on the screen; ⌀ and ∅ become Ø): built and tested by the AI. Ask: do the letters look good on his screen and on paper; (decided during the round, his choice A: the font size kept so nothing moves, a 1.4 mm text has 1.35 mm capitals); is the PDF size fine (+28 KB per text style used).
- Round 66 (Offset on construction lines; dimensions with the arrows' heads, Filled / Open / Dot in the dimension panel, the extension lines 1.5 mm beyond as before round 58, also on dimensions drawn since round 58; the text size field: the wheel the list, Up / Down 0.1 mm, Shift 1 mm): built and tested by the AI. Ask: do the dimensions look right now with thin and thick lines (the 1.6 mm heads at 0.25 mm)? Is 0.1 mm per key press right for the text size? Should a line lying on a construction line keep priority for Offset (now the line is taken there)? Not tested: his own screen, mouse and plans, printing on paper.
- Round 65 (the Keyboard shortcuts window: six categories in a pill switch, two columns with key caps, a search field, the last category remembered): built and tested by the AI. Ask: is it easy to read and to find something now? Are the six names and the grouping right (`View & snap`, `While drawing` as its own group)? Is the search useful (the cursor is in it when the window opens)? Anything missing, or a row in the wrong group? Any of the AI's choices in the round 65 history entry to change. Round 65b (wider window, the mouse's wheel centred): does it still scroll on his screen? If so, which screen and Windows scaling.
- Round 64 (the Callout tool: number in a circle, number on a line, note with an arrow): built and tested by the AI. Ask: do the sizes look right on his plans (the circle 3.5 mm across for one digit at 1.4 mm text, the dot, the 40 mm note width)? Should the next number fill gaps (now: highest + 1)? Should a copy keep its number instead of getting the next one? Should the tool stay after a callout (now yes, like dimensions)? Is N a good key, and the button's place under Text? Should notes get `Align` (now on the side of the arrow)? Any of the AI's choices in the round 64 history entry to change.
- Round 63 (the Hatch menu's patterns as six picture tiles, 3 × 2, a hatch in two clicks, Off removes it; right-click `Remove fill` / `Remove hatch` on one or several objects): built and tested by the AI. Ask: are the tiles big enough and easy to tell apart (the pictures 40 × 20 px)? Is it right that the menu stays open after a tile? Should `Remove fill` / `Remove hatch` also make the next shapes of that tool unfilled / unhatched (now yes, like the style bar), and is their place in the menu (after `Shape`) good?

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
- The Windows setup on his work PC (no admin rights, IT blocks installing programs): the real click on "Drafting tool" in
  Greenshot's menu, the new icon in Explorer, a real company block, Windows 10, a folder from a GitHub ZIP.

He has used the app since round 1 without reporting problems, but did not say which of these he tried.

## Planned next (agreed with him, in this order)

1. **Round 72: split `js/tools.js`** (about 2,300 lines) along the lines of the round 71 audit (history entry of round 71,
   finding f: step A the pure moves `cursors.js`, `style-keys.js`, `editcmds.js`, the stateless guide functions into
   `snap.js`; step B one tool per later round in the delegated-tool pattern of [architecture.md](architecture.md)), no change
   in behaviour, the way round 70 split `js/ui.js` (classic scripts, the load order in `index.html`, `docs/code.md` "Files"
   updated; the render test, the full pixel test and the Text menu test must pass unchanged).
2. **A feedback conversation** with him: the master chat goes through [questions-for-david.md](questions-for-david.md)
   (with A1 to A8 of the round 71 audit).
3. **Plan A step 2: the template library.** First agree with him in plain language how the panel looks and works (ask
   whether he wants categories). Baseline: select anything → "Add to library" → name → stored in real mm (paper units ×
   `mmPerUnit`) with a thumbnail; a panel lists templates (thumbnails, names, search), inserts one at real size into any
   drawing, rename, delete. Storage in IndexedDB (works on `file://`, survives restarts, pictures make it large), plus
   export / import of the whole library as a file for backup and moving to another PC (his own data, never commit). Reuse
   the clipboard format (`DT.copy` / `addCopies` in tools.js already rescale by `mmPerUnit`).
4. **Layers.**
5. **Version 3:** process flow diagrams with connectors that stay attached to shapes.

He decided on 2026-10-30 to leave the PDF import as it is for now ("tackle it another time").

## Under discussion: PDF plans as vectors (asked by him on 2026-10-30, postponed by him)

Whether vector content of a PDF can become vectors (pictures stay pictures), to fix speed and sharpness. The AI's answer:
possible with pdf.js (`page.getOperatorList()` gives the paths, text and images); sharpness and the vector PDF export
improve; speed only together with tricks (draw only the lines inside the view, keep the raster picture when zoomed out);
the biggest win would be snapping to the plan's own lines and corners (`DT.snapTargets` in snap.js); limits: scanned PDFs
are one picture, text, patterns and clipping need fallbacks; several rounds of work. Suggested: a quick feasibility check on
one of his real plans, then combine it with the snapping work.

## Ideas (not agreed yet; offer, do not just build)

- Conveyors: Offset and Edit points on conveyors (agreed as later options); chevrons on the panel's arrow tiles; a screw cut
  in two with a motor only on one piece; a drive symbol for belts; inclined conveyors in the side view; inlet / outlet stubs
  on screws; a numbering per type that also renumbers after deleting.
- Direction guides also from the polyline's first point (close a rectangle exactly) or from other points near the mouse
  (AutoCAD's object snap tracking); guides in Edit points; perpendicular, tangent and parallel snapping; Shift while moving
  whole shapes stopping on outlines.
- Hatch: a gap around a label inside the shape (as CAD does); a hatch angle that turns with a turned shape; more patterns
  (concrete, gravel, water, insulation); a hatch for the areas of `Fill inside`.
- Colour: a saved set of own colours per drawing, if one own colour is too few (the picker keeps the last 7 mixed colours
  on the PC); an opacity bar in the colour picker; copying the hex code with one click; the eyedropper as a key inside the
  picker; a dark canvas as an option.
- Pictures: insert a picture from a file as a picture (today `Import` makes a plan of it; dropping it makes a picture); a
  threshold slider for White see-through; import all pages of a multi-page PDF at once, side by side.
- Dimension styles (ticks instead of arrows), chain dimensions; typed sizes also for dimensions, bent lines (chord, bend)
  and relative coordinates (`@3,2`) as in AutoCAD.
- Nested groups; aligning a single shape to the page; snapping while rotating; middle grips on closed shapes (a rectangle
  edited as a free shape would get four).
- An "outline" of a line as a closed shape around it (Clipper can do it); Edit points: pulling handles out of a corner with
  Alt + drag (Illustrator), a pen tool that draws curves while clicking; a pipe-run report (lengths per colour or line
  style); Electron as the app shell (step 2 of the own window, only if he wants it); pdf.js in a real background worker
  (only if redrawing is still too slow; needs a server).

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
  not turn with a turned shape. Over 400,000 lines in one exported shape become an even tint.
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
