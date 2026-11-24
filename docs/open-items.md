# Open items

Part of the handover notes: start at [START.md](START.md). This file holds only what is open: what waits for David's
feedback (his open questions are in [questions-for-david.md](questions-for-david.md); the older rounds' questions are under
their history entries), what the AI never tested, the agreed plan, ideas and the known limitations. Budget: about 5,000
tokens (20,000 characters); a session that would make it longer moves text into the history.

## Waiting for the user's feedback

Round 106 (the Settings window): his try in Edge and in the app (released in 1.0.4). Round 111 (no title bar): his try in
the app (1.0.4) or "Drafting Tool (test)": moving the window by the space right of `+`, snapping, the buttons' colours, many tabs. Round 110 (X / Y / W / H for
`-12345.6 mm`, directions 0 to 359.9, typing only what is shown): his try on his work PC (2K at 100 %); his answer on the Array panel's fields
([questions-for-david.md](questions-for-david.md)). Rounds 63 to 67 and every older question were answered in the feedback conversation of 2026-11-07 (round 72; the
round 63 to 67 questions are under their history entries). Rounds 113 / 113b (Copy style's pointer at once, everywhere; the cross with a sign for Rotate by reference, Resize, Measure): his try at 100 / 150 %. Round 114 (height marks): his try, and whether the proportions (triangle, target, gaps) look right to him. Round 122 / 122b (height marks: the DIN look, a clicked mark one piece, a dragged one two ends joined by a line, the Callout panel's five kinds in one switch, the triangle's point inside the line; 122c: a clicked section mark without a line, a dragged one with one even line; 122d: the clicked mark's dot that snaps, short bottom bar texts): his try. Round 123 (Lock: Rotate by reference with a locked plan clicked by mistake: the notice and `Turn it anyway`; a mixed selection turns only the unlocked objects): his try (the four Lock questions are answered: all stay as they are). Round 121 (the icons plain at 125 / 150 %): looked at on the 4K screen, not accepted (below, item 0); in the installed app since 1.0.5. Round 125 (Astra's redrawn Text style icon; the Position angle field shows `359.9` in full): his try, not released. Round 126 (a tab's name and × in the middle of the tab, the ×'s hover square 6 px from its top, right and bottom) 126b (the × sign in the middle of its square, the `+` on the tab's middle) 126c / 126d (the `+`'s grey hover square: 24 px, as far from the tab next to it as from the bar below, the `+` in its middle): his try, not released. Round 128 (Astra's redrawn Unite, Minus front, Intersect, Exclude, Divide, Text style) and 128b (the Align and Combine buttons' icon and arrow in the middle): his look, not released. Round 133 (the hatch keeps out of text: a rectangle round every label and every text on a hatched shape, a quarter of the letter height free on each side; a middle label in the middle of its shape's area: triangles, the right-angled triangle, the pentagon and free shapes, an L or U in its widest part): his look on the 2K screen at 100 % and the 4K at 150 %, not released. Round 132 (Astra's icons for New, Open, Save, Save as; freehand smoothing 2 in a new drawing, kept per drawing; snap point names 13 px instead of 11): his try, not released. Round 131 (the Helpers button shows the cross; every left-toolbar button the same square as Select, whatever it shows): his look, released in 1.0.11. Round 130 (Astra's new Text style icon; the same space on both sides of Lock, Snap, Grid, Axes, Measure, Crop, Cut out; at least 6 px around Text style's A and arrow): his look, released in 1.0.10. Rounds 129 to 129c (the even room in the top bar, the style bar, the left toolbar, the menus, panels and right-click menus, the windows and the Settings window: every button and field as much free room at its sides as above and below its content, the menu arrow with three equal spaces; the No fill sign in the middle of its square at 150 %): his look on the 2K screen at 100 % and the 4K screen at 150 %, released in 1.0.10. A round he has not tried yet is listed here.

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
  real hardware Ctrl+C between two windows (the events were sent through DevTools), Edge's "Allow" for the clipboard on `file://`, the title bar colour of his app window, keyboard focus rings by Tab.
- The desktop app's files (round 108): a real click on "Drafting Tool" in Greenshot's menu after a screenshot (the call it
  makes was sent by hand, the entry added for real); the `.dtool` link and icon of the real installer on his PCs (tested
  with a test installer of another name); the app on a screen at 100 % or 150 % (this PC ran at 125 % on a small screen);
  Windows 10; a real mouse on the Windows Open and Save dialogs (driven through Windows messages).
- The window without a title bar (round 111): moving the window and Aero snap with a real mouse, the snap layouts flyout
  and the buttons' colours on screen (the PC locked itself during the test; Windows' answers at every point, the
  double-click and the window menu were tested through Windows messages, a real drag resized the window); the frame at
  100 % and 125 % (only this PC's 150 % is real; the page's row was checked at all three).
- The Windows symbol panel (Win + .) itself (round 86: its event sequence, a composition, was sent through DevTools);
  Chinese or Japanese input methods.
- The motion (round 87) on his PCs: how smooth it is on his graphics and screens, and Windows' own "Animation effects"
  switch (reduced motion was emulated through DevTools).

## Planned next (agreed with him, in this order)

Rounds 73 to 102 are done (his words for 73 to 81: the round 72 history entry). Build the next ones in the shared systems
([architecture.md](architecture.md)) and list the AI's own choices.

**The clean-up rounds are all done:** the follow-ups of round 88 ([history/round-88-review.md](history/round-88-review.md));
its step C is a rule now ([architecture.md](architecture.md), "Conventions for new work": a new tool gets its own
`tools-<name>.js` file); the split rounds proposed by round 95 ([history/round-95-analysis.md](history/round-95-analysis.md)):
`core.js` (round 96), `style.css` (round 97), `render.js` (round 98). Every file is within its budget.

**Needs a split soon** (the docs budgets: [testing.md](testing.md), "Size budgets"; the master chat keeps this list and
schedules one small docs round when two or three files are over their soft limit): none at the moment (round 119b split
`design/icons.md`: the rule stays there, every single icon went to `design/icons-decisions.md`). (Round 112 split
README.md into its chapters in `docs/manual/`, `testing.md`, `features/style.md` and START.md's round list.) Close to
the 32 KB soft limit: `features/drawing-tools.md`, `features/modify.md`. Each is split when a
feature next pushes it over, or in the next docs round.

**Next:**

0. **The icons: ChatGPT Astra's (his pick, 2026-11-23), in the app since round 124** (released in 1.0.7): every icon is
   Astra's drawing, drawn by Astra's method, the same pixels as `tests/icons/fresh-start/astra/icons.html`
   ([design/icons.md](design/icons.md)). Astra's own folder holds one more change, a redrawn `cut-out`: kept out of the
   project on his word (rounds 127 and 128: "without Cut out"), until he says so. Open: his try in Edge, above all on the 4K screen at 150 % (he has seen Astra's
   icons only on the 2K screen at 100 %); the release only on his word. The icon editor (`tools/icon-editor/`) and the older
   icon test pages under `tests/icons/` used the old icon code, which is gone: they no longer show the app's icons (not
   repaired; a question for him whether they are still wanted).
1. **Plan A step 2: the template library.** First agree with him in plain language how the panel looks and works (ask
   whether he wants categories). Baseline: select anything → "Add to library" → name → stored in real mm (paper units ×
   `mmPerUnit`) with a thumbnail; a panel lists templates (thumbnails, names, search), inserts one at real size into any
   drawing, rename, delete. Storage in IndexedDB (works on `file://`, survives restarts, pictures make it large), plus
   export / import of the whole library as a file for backup and moving to another PC (his own data, never commit). Reuse
   the clipboard format (`DT.copy` / `addCopies` already rescale by `mmPerUnit`).
2. **Layers.**
3. **Version 3:** process flow diagrams with connectors that stay attached to shapes.

## Done and released (1.0.4, 2026-11-10; 1.0.5 to 1.0.9, 2026-11-23): the desktop app (Electron)

His IT department blocked the old Windows helper (`Setup.cmd`, removed in round 108) on his work PC; Electron apps such as Obsidian install there per user
without admin rights ([features/windows-desktop.md](features/windows-desktop.md), row "Desktop app"). Three rounds, agreed:
- **E1, done (round 103):** the app, the per-user installer, private releases built by GitHub Actions, updates at start.
- **The gate, passed:** it installs on his work PC (his IT allowed the GitHub release address).
- **E2a, done (round 105):** small updates of the tool files (about 3 MB), the installer only when Electron changes, the
  fallback to the version before; the multi-page PDF question as the app's own dialog. Releases only on his "Release it".
- **E2b, done (round 106):** the Settings window (gear, Ctrl+comma: General / Updates / Advanced / About): theme
  Light | Dark | System, the update state with Check now and one button, the automatic check, hardware acceleration,
  export / import / reset of the PC settings. Released in 1.0.4.
- **E3, done (round 108):** Open / Save / Save as through the Windows dialogs and by path (Ctrl+S into the opened file),
  double-click on a `.dtool` (the installer registers it per user), Greenshot into the running app (Settings, Files, Add to
  Greenshot), the last 10 drawings on Open, the last drawings reopened at the start (on by default), the window's place,
  Ctrl+T / W / Shift+T; the old helper removed; "Drafting Tool (test)" on his PC. Released in 1.0.4 (an installer): every PC gets
  the `.dtool` link with it.
- **1.0.5 (2026-11-23):** rounds 115 to 122c for the installed app, as a small update (tool files only, no installer). **1.0.6
  (2026-11-23):** round 122d, the same kind. **1.0.7 (2026-11-23):** rounds 123 (Lock) and 124 (Astra's icons), the same kind,
  on his word before his look in Edge. **1.0.8 (2026-11-23):** rounds 125 to 127 (the angle field, the tabs, Astra's redrawn
  Text style and Rotate by reference), the same kind. **1.0.9 (2026-11-23):** rounds 126c, 126d, 128 and 128b (the + in the
  tab row, Astra's redrawn Combine and Text style icons, the Combine and Align buttons), the same kind. **1.0.10 (2026-11-24):** rounds 129 to 130 (the even room in every button and field, Astra's new Text style, even sides for an icon and a word), the same kind. **1.0.11 (2026-11-24):** round 131 (the Helpers button shows the cross, every left-toolbar button one square), the same kind. His try of the update
  on his work PC is open: start the installed app, "Version 1.0.11 is ready. Restart to use it." (it takes the newest directly)

## Under discussion: PDF plans as vectors (asked by him on 2026-10-30, postponed: "tackle it another time")

Whether the vector content of a PDF can become vectors (pictures stay pictures), for sharpness, speed and snapping to the
plan's own lines. Possible with pdf.js, several rounds of work; suggested: a quick feasibility check on one of his real plans
first. The AI's whole answer: the round 72 history entry. Since round 81 a PDF page can also be an Object among the shapes; vectors would
have to work for both roles (and would make a see-through PDF page Object possible).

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
- Pictures: a threshold slider for White see-through; import all pages of a multi-page PDF at once, side by side; a PDF
  page as an Object with a see-through white page (round 81: opaque; it would be drawn into its own canvas first).
- Dimension styles (ticks instead of arrows), chain dimensions; relative coordinates (`@3,2`) as in AutoCAD.
- Nested groups; aligning a single shape to the page; snapping while rotating.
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
