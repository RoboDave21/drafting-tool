# Drafting Tool: handover notes

Start here if you continue this project: a new chat, a chat after a summary/compact, another AI, or a
developer. This file holds everything that is not obvious from the code: who it is for, how the user
wants to work, what was decided, what exists, what is open, and how the code is built.
`README.md` is the user manual.

---

## 1. Resume in five minutes

**What it is.** A browser app for rough, scaled layout sketches of biogas plants on top of PDF plans:
import a plan, set its scale, draw shapes, lines, text, dimensions and freehand lines in real units,
save the drawing, export PNG or PDF. Later also process flow diagrams.

**Where it lives.**
- Local folder: `C:\Users\David Grbic\Coding\Programs\drafting-tool`
- GitHub (private): https://github.com/RoboDave21/drafting-tool, branch `main`

**How to run it.** Double-click `index.html` (Edge or Chrome). No installation, no build step.
Optional, once per PC: `Setup.cmd` lets Windows open `.dtool` files and Greenshot send screenshots
to the tool (section 9, "Opening files from Windows"; `Uninstall.cmd` undoes it).
For automated testing serve the folder: `python -m http.server 8765` and open `http://localhost:8765`.

**State at the end of the last session (2026-11-04).** Round 31 (agreed with him in the coordinating chat: standard bends without drawing arcs; built and tested in a side session; waiting for his feedback): a `Pipe` tool (I, button under the polyline): the corners of the centre line are clicked like a polyline (typed length / angle, Enter / double-click / right-click), every corner gets a tangent bend whose radius is measured on the centre line; two outlines at the real outside diameter (EN 10220, DN15 to DN600), a dash-dot centre line (round 31b, his wish: in the snap-point colour and on the screen only), an optional fill and an optional label ("DN250"); a hover panel for size, bend type (2D / 3D / 5D per EN 10253-2 / DIN 2605), label and `Edit table…` (a table window, kept in the browser; each pipe stores its own values); one corner can get another bend (right-click); too short pieces get smaller bends and a red ring on the screen; `Make pipe` on lines and polylines; Edit points, continuing, copy, arrays, snapping, undo, PNG and PDF work. Round 30d (same day, his wish with an AutoCAD object snap list; the AI advised two additions and no settings menu; his "Yes, build both"): Shift (15° steps) keeps snapping along its direction (onto outlines, points on the line, in line with points), a dashed guide meeting an outline gives their crossing, and crossings of two outlines are snap points. Round 30b (same day, his two reports, built in the round 30 session): the `Shape ▸` submenu shows the new cloud icon with small bumps (it still had the old one), and `Apply this style to all <kind>` is in the right-click menu of every kind of object (it was for dimensions only). Round 30c (same day, his "Yes, build it" to the AI's advice): circles of the Circle tool and every square or circle drawn with Shift start with the proportion lock (chain link) on. Round 30 (agreed with him in the coordinating chat; built and tested in a side session; waiting for his feedback): the ellipse tool has two ways in a hover panel, `Circle` (C: from the centre, one typed size, the diameter `Ø`; C, click, `0.5`, Enter = exactly Ø 0.5 m around the click) and `Oval` (O: corner to corner as before); the button shows the last choice; Copy style got a paint roller icon. Round 29e (same day, his answer "yes, match them"): the dropdowns inside the dialogs (the unit when calibrating and in Resize; Format, Area, Paper and Size on paper in Export) now look like the unit menu too. Round 29d (same day, his report: the m / cm / mm dropdown in the top bar did not fit the design): it is now a menu button like `Shadow` or `Colours` (the unit and the small triangle, as wide as before) with a small list like the text heights (`mm millimetres`, `cm centimetres`, `m metres`, the current one marked). Round 29c (same day, his question: why the mouse pointer becomes a neon green hand when moving the view): the tool now draws its own hand (white with a dark edge, open while waiting, closed while dragging) for the Move view tool, held Space and the middle mouse button; before it used the browser's hand, which took the lime green pointer colour saved in his Windows accessibility settings. Round 29b (same day, his report with two screenshots: the curve at the foot of the open tab was missing on the right when it was the first tab, and disappeared on a middle tab under the mouse): fixed, the curves now always show. Round 29 (same day, his four wishes passed on by the coordinating chat; built and tested in a side session; waiting for his feedback): tabs like his Obsidian screenshot (the open tab has the bar's colour and flows into the top bar without a line, round top corners and small inward curves at its foot; the other tabs sit behind it on the darker row, without frames, with short thin lines between them, none next to the open or a hovered tab, a rounded hover fill), the chain link of `Size` moved from between W and H to between H and R (Tab now goes W → H → R → X; the link is no Tab stop), a new revision cloud tool icon with more, smaller bumps like the medium cloud, and the hover panels of the left toolbar in one step (picking a bump size, arrowhead, smoothing or decimal places with no matching object selected also takes that tool, so the next drag draws). Round 28 (same day, agreed with him in the coordinating chat; the design of the typed sizes left to the chat, he accepted; built and tested in a side session; waiting for his feedback): typed sizes while drawing, like AutoCAD (after the first click two small boxes on the shape: W / H for the box forms, length / angle for lines, arrows and each piece of a polyline; a digit goes straight into the first box, Tab the other, Enter finishes, a typed value stays and the mouse gives the rest and the direction) and corner radius dots like Figma (a selected rectangle under the mouse shows a dot inside each corner; dragging one rounds all four together, back to the corner = sharp, Shift = whole units). Round 27f (same day, his wish: the "none" swatch with its red diagonal and the browser's grey colour box looked odd and unclear): every colour row now has an empty swatch with the sign for none (⊘) and, after the own colour, a small colour wheel that opens the colour window. Round 27e (same day, his choice from five fonts the AI compared: Inter): the whole interface is in Inter (stored in `lib/`, works offline and from `file://`), drawn as tall as Segoe UI was, so sizes and bar lengths hardly changed; the text in drawings stays Arial / Helvetica. Round 27d (same day, his wishes with Figma screenshots): the group words of the style bar in normal case and semibold (like Figma's section titles), one 20 px space between all groups of the top bar and the style bar (12 px inside Arrange), a new text button (a thin `A` centred over a bar in the text colour, plus the menu arrow), and a sharp app icon (drawn per size on whole pixels, `windows/make-icon.py`). He also asked which fonts are used (answered: interface Segoe UI, drawing Arial, PDF Helvetica). Round 27c (same day, his question whether the vertical lines of the top bars are needed, his wish: simpler; the AI's advice, he said "let's try that"): the divider lines of the top bar and the style bar (also those inside Arrange) are gone, the space stays; the left toolbar keeps its lines. Round 27b (same day, his wish with two Figma screenshots: the opacity field like Figma's, with a new icon, not as long as Figma's): both opacity fields show Figma's icon (a rounded square, its lower right half a dot pattern) and the value as `100%`, 68 px wide. Round 27 (same day, agreed with him in the coordinating chat; built and tested in a side session; waiting for his feedback): three arrowheads (`Filled`, `Open` V, `Dot`) in a hover panel next to the Arrow tool (A), for the selected lines and the next arrows, saved per shape (`arrowType`; dimensions keep filled heads); Up / Down and the mouse wheel step the value of a focused number field (1 unit of the drawing for W, H, R, X, Y and the array lengths, 1° for angles, 0.1 mm line width, the text height through its list, 5 % opacity; Shift 10 times; decimals kept; a burst of steps is one undo step); the fill and picture / plan opacity sliders became `%` fields (10-100 %, stored 0.1-1 as before). Round 26 (same day, started by the coordinating chat; built and tested in a side session; waiting for his feedback): a dark mode and a measured contrast check of the light mode; round 26b (same day, his feedback with Figma screenshots: "much cleaner … not a lot of borders … flat") made the look flat like Figma: neutral greys, soft grey fields and buttons without frames, a faint frame only on hover, the active tool and toggles blue. A sun / moon button left of `?` switches the interface between light and dark (remembered in the browser; until the first click the Windows setting is followed); every window follows at once; the drawing, plans, exports and palettes stay on white paper. All interface colours are now tokens at the top of `css/style.css` (light, then dark). His concern, the number fields being hard to tell from the bar (measured: 1.07:1), is now met the Figma way: a grey field on a white bar (1.14:1, Figma 1.09:1), letters Lc 68 (was 42). Levels for both modes in Decisions ("Light and dark mode", table below it). Round 25b (same day, his second table of shape colours): new shape palette (lighter red, orange, green, blue, purple; a real yellow `#e3c300`), the text palette unchanged; two test drawings in the folder, not in Git: `colour-palettes-demo.dtool` (round 25 colours) and `colour-palettes-demo-v2.dtool` (round 25b), to compare. Round 25 (same day, his wish with his own hex codes; built and tested in a side session; waiting for his feedback): two colour palettes instead of one. The shape palette (brighter) serves `Line` (also dimension lines), `Fill` and the `Shadow` colour; the text palette (more contrast) serves the text colour in the `A` menu and the `Line colour` of pictures and plans, so thin PDF and screenshot lines stay visible on white. Same hue per colour in both; each palette has its own 12 editable places, its own `Reset to default colours` and its own own colour; places he had set himself stay in the shape palette. Round 24c (same day, his answer "select all and select all of a specific object … is a good function"): the right-click menu on an object ends with `Select all` (Ctrl+A) and `Select all <kind>` of the right-clicked object again (rectangles, texts, clouds …); `Apply this style to all dimensions` stays for dimensions only. He also asked why the array panel does not close on a click on the drawing: answered (on purpose, see Decisions, Arrays); offered that a click there finishes it like OK; his decision: "Leave it as it is". Round 24b (same day, his feedback, three changes): `Array…` / `Edit array…` left the right-click menu (the Array button and Shift+A do both); Copy style shows the object a click would give the style to (drawn over in blue, paint-brush pointer); `Select all dimensions` / `Apply this style to all dimensions` only in the menu when a dimension is selected (the general version for every kind is gone from the menu). Round 24 (same day, started at his request; the design of item 3 left to the AI; built and tested in a side session; waiting for his feedback): exports without dimensions (`Dimensions` box in the Export dialog, saved per drawing), an export `Window` drawn on the drawing (exactly that part, no margin, saved with the drawing, dashed frame while the dialog is open), and all objects of one kind at once (right-click → `Select all dimensions` / `texts` / `clouds` …, then the normal style bar changes all of them; `Apply this style to all dimensions` …). Round 23b (same day, his feedback "everything looks great", two changes): the centre point of a polar array has no name, and Ungroup deletes it. Round 23 (same day, agreed with him in a coordinating chat, the design of the snap point left to the AI; built and tested in a side session; waiting for his feedback): snap points (tool S: a point of his own on an object, grouped with it, that everything snaps to first, with an optional name; polar arrays get one at their centre) and Space = repeat the last tool or command (like AutoCAD; holding Space and dragging still pans). Round 22b (same day, his feedback: "everything seems to be working great", two wishes): a clearer direction icon for polar arrays and a `Diameter` field. Round 22 (2026-11-03, his wish for something like AutoCAD's ARRAY but simpler; he left the design to the AI, built and tested in a side session; waiting for his feedback): arrays. Select anything, `Shift+A` (or the new last button of `Arrange`, or right-click → `Array…`): a small panel with `Rectangular` (columns, rows, spacing or gap with direction buttons) and `Polar` (count, angle to fill with a direction button, centre typed or picked, turn copies), live preview on the canvas, Enter / OK one undo step, Esc / Cancel nothing. The result is a group that remembers its settings: right-click → `Edit array…` (or Shift+A on it) lays it out again from the original; Ungroup makes plain copies. Round 21b (2026-11-03, his bug report, fixed in a side session; waiting for his feedback): a shadow switched on where there was none now always starts as the standard shadow (medium, dark grey; it used to be drawn medium while the menu said small, or took the colour and distance of an older shadow), the Shadow menu and all style buttons show what the selected object really has, and Copy style copies what is seen (also Auto decimals, Original colours; no hidden fill of an open line). Round 21 (2026-11-03, started at his request; he left the design to the AI: "a new tool or combining lines", built and tested in a side session; waiting for his feedback): continuous lines for pipe runs: a `Polyline` tool (Shift+L, button under Line), continuing a line or polyline from a `+` at its end (also `Continue line` in the right-click menu), `Join lines` (J, right-click, Combine menu), `Split line here` / `Open the shape here` in Edit points, and lengths in the bottom bar (whole polyline, segment under the mouse, total of several lines; `L` field = length of a polyline). Round 20d (2026-11-03): the nine default colours replaced by his own hex codes (red, orange, yellow, green, cyan, blue, purple, pink, brown). Round 20c (2026-11-02): the nine colours made again in OKLCH with more colour and a lighter red, checked with APCA. Round 20b (same day, his feedback: all works except the colours): nine new default colours chosen by measurement besides black, grey and white, and only one swatch marked (the 12th place and the own colour were the same blue). Round 20 (same day, started at his request; he left the design of point editing to the AI, built and tested in a side session; waiting for his feedback): `Edit points` (tool E under Select, Enter, right-click menu: move, add, remove points of any shape or line, smooth points with Bézier handles; shapes become free shapes, type `poly`, on their first change) and a colour palette with 12 places of his own (right-click a swatch, `Edit colour…`, kept per browser) plus the own colour. Round 19d (same day, his decision): a construction line has its point (the first click, the only snap point; dragging it moves the line) and, only while it is selected, two round turning handles on both sides; the always-visible second point of 19c is gone. Round 19c (same day, his feedback on 19b): construction lines can be dragged and have a second point again, always 20 mm on paper from the first; dragging one of the two points turns the line around the other; the label of a revision cloud keeps a margin inside the bumps. Round 19b (same day, his feedback on round 19):
construction lines solid red with one snap point each (the first click) and movable through X / Y /
angle and the arrow keys; shapes and lines can be drawn with two clicks as well as by dragging (the
default-size single click is gone); more space between the groups of the left toolbar. Round 19 (same day, started at his request; the
coordinating chat filled in the details, built and tested in a side session; waiting for his feedback):
his question whether export area "Plan" gives exactly the plan (it did in size, but at some
resolutions the last pixel row or column was partly white; fixed), a `Line colour` for pictures and
plans (Colours menu), and construction lines (tool X: endless helper lines, line or cross, snapping,
delete all with Shift+X). Round 18 (same day, agreed with him in plain
language by another session, built and tested in a side session; waiting for his feedback): a
revision cloud (new box form, tool K, bump size panel), shadows (`Shadow` menu in the first row:
soft, hard, glow, colour, distance) and a right-click menu (cut, copy, paste at the mouse, duplicate,
delete, `Shape ▸`, copy style; the `Shape` group left the style bar). Round 17 (2026-11-02, agreed with him in
plain language by another session, built and tested in a side session; waiting for his feedback):
dimensions can be copied right after drawing them (the new dimension is now selected), `Straighten`
(two points make a line exactly horizontal or vertical), a coordinate system like Inventor (red/green
axes, zero point per drawing, `X`/`Y` fields, `+30`/`-30`/`=-30` typing in all size fields), and
Enter = OK in every dialog. Round 17b (same day, his feedback "this feature doesn't work" on the
typing, and "30 % less opacity" for the axes): a click into a size field now selects its value, typed
calculations work, the axes are 30 % fainter. Before that: fifteen rounds of work are done (see History).
Round 6 ("plan A" step 1) added pictures as drawing objects: paste screenshots with Ctrl+V, "Real
size" for any selection, crop, see-through white, cutting pieces out of the plan. Round 7 did four of
the saved smaller tasks: vector PDF export, bold text and alignment, a fade slider for the plan, and a
crash backup. On 2026-11-01 the user tested "most of the stuff and most of it works"; round 8 then
fixed his small points (top/middle/bottom for labels, a distinct Redo icon, the misplaced menu arrow
on `Plan`). Round 9 added opening files from Windows: a one-time `Setup.cmd` makes a double-click on
a `.dtool` open the tool, and adds "Drafting tool" to Greenshot's menu (screenshot → background
plan). It is installed and tested on the development PC; the work PC (no admin rights) is untested.
Round 10 made "background" and "picture" two clear things (only the `Background` menu makes a
background; Ctrl+V, dropped pictures and Greenshot give pictures without a scale question), and
added `Lock` and four order buttons. Round 11 fixed the "shadow" of a faded PDF background and made
moving around a large PDF smooth (see History). Round 13 (same day) did six smaller wishes: colours
(grey, black and white, invert) for pictures and the background, AutoCAD-like dimension text, mirror,
text size in mm, italic and underline, and the order buttons from back to front. Round 14 (A, B, C
in one chat): dimensions remember their own text background (A), any number of plans instead of one
background (B: `Import`, locked plans below everything, scale asked per plan), and tabs inside the
tool (C), with a double-clicked file joining an open window (see History). Round 15 (same day, his
PDF with 211,000 hairlines): plan lines with a real thickness on paper (`Plan lines` in the Colours
menu), `Resize` became a menu with `Plan scale…`, and the remaining jerks when zooming a large PDF
were found and removed (see History). Round 16 (same day): plan lines default 0.10 mm, a bent line
(bow) tool, the area of closed shapes in the bottom bar, decimal places for dimensions. Step 2
(template library) is next; another chat waits to build it.

**What to do first in a new session.**
1. Read this file completely, then `README.md`.
2. Ask how round 31 (the Pipe tool: drawing, the panel, the bends, the table values, the label, Make pipe; section 5, first item), round 30 (circle from the centre with the diameter typed, Circle / Oval panel, C and O, the paint roller on Copy style; section 5, first item), round 29 (tabs, chain link after H, cloud icon, hover panels in one step; section 5, first item), round 28 (typed sizes while drawing, corner radius dots; section 5, first item, with an open question about the angle), round 27f (none sign, colour wheel), round 27e (the Inter interface font), round 27d (group words, equal spaces, text button, app icon), round 27c (no divider lines in the top bars), round 27b (opacity field like Figma) and round 27 (arrowheads, Up / Down and the wheel in number fields, opacity fields; section 5, first item), round 26 (dark mode, clearer number fields), round 25 and 25b (two colour palettes, new shape colours), round 24b (Copy style target, menu changes), round 24 (export without dimensions, export window, all dimensions at once), round 23 (snap points, Space = repeat), round 22 and 22b (arrays, diameter field), round 21b (the shadow fix), round 21, round 20, round 19, round 18 and round 17 work for him (section 5, first items), then rounds 13 to 16, whether the round 8 changes look right to him, and how the Windows setup went on his work PC
   (section 5, "Waiting for the user's feedback").
3. Then agree with him how the template library should look (section 5, "Planned next") and build it.

---

## 2. Working with the user

David Grbic works in the biogas plant business. He is **not a programmer**.

- **Process that works:** first agree in plain language on what a change should do (short list of
  behaviour, ask only the decisions that are really his), then build it, test it yourself in a
  browser, and hand over a version he can test. Do not explain implementation steps.
- **Reporting:** say plainly what was tested and what was not. Keep answers short and non-technical.
- **After every round of changes:** update `README.md` (manual) and this file (features, history,
  open items), commit, and push to GitHub. He asked for GitHub to be the place to continue from.
- **UI preferences he stated:**
  - Styling must be one click. His main complaint about PowerPoint: colours, line width and shape
    changes hidden in separate menus.
  - Keep the bars compact. Rarely used or tool-specific options go into a small pop-up (examples:
    the text colour menu behind the `A` button, the smoothing panel next to the freehand button)
    instead of another row in the style bar. Tool options belong next to their tool and appear on
    hover only; panels that stay open while drawing distract him.
  - One own colour instead of a growing list of custom colours (his choice after the list kept growing).
  - He especially likes **Copy style**. Keep it.
  - Align and Combine are small menus behind buttons in the style bar (rarely used, would otherwise
    add 13 buttons). Snap and Grid are toggles in the top bar.
- **How he uses it:** real biogas plans, often A0 with many lines. He moves around the plan all the
  time, so speed of panning and zooming matters a lot.
- He writes in English, sometimes quickly with typos. The interface language is English.

---

## 3. Decisions already made

| Topic | Decision |
|---|---|
| Platform | Browser app opened from `index.html` by double-click (`file://`). No server, no build step, no installation. |
| Browser | Edge or Chrome (the native Save/Open dialogs need them). Firefox falls back to downloads. |
| Language | English user interface. |
| Swatch signs (round 27f, his wish: "looks just weird", "not clear what it does"; the design left to the AI) | **None:** the swatch `button.none` (Line, Fill, the line colour of pictures and plans) is an empty square with its faint edge and the sign for none, a circle with a slash (⊘), 1 px lines in `--text-3` (on hover `--text`) on the 18 px inside (ui.js `buildSwatches`); before: white with a red diagonal band (a CSS gradient whose edges were smeared, with red bits in the corners). The universal "no" sign instead of the Illustrator / Office red slash, so it reads the same in light and dark and does not look like a red colour. **Own colour:** the browser's `<input type=color>` (a grey OS box with a colour inside, 26 × 22 px) is styled as a small colour wheel, 20 px like the swatches (`appearance: none`; its `::-webkit-color-swatch` a round conic gradient of the hues with a white centre, the faint swatch edge, a darker edge on hover; the input's own colour is hidden under it), the sign for "any colour" (Office's "More colours", the colour wheel of Windows and macOS pickers). A click still opens the browser's colour window; the square before it is the own colour (as before: click = use it). Each row is 6 px shorter. The tips say it ("Choose any colour: it becomes your own colour …"). |
| Interface font (round 27e, his choice) | He was not happy with Segoe UI and asked for the most legible screen font, "the best of the best", that will never be a problem. The AI compared Inter, IBM Plex Sans, Atkinson Hyperlegible Next, Source Sans 3 and Segoe UI (Segoe UI the crispest on Windows at small sizes but 'Windows-like', I and l alike, Windows only; Inter made for interfaces, Figma's font, tall small letters, equal-width numbers, I / l / 1 told apart by options) and recommended Inter; he chose Inter. `lib/InterVariable.woff2` (Inter 4.1 from the official release github.com/rsms/inter, one variable file with every weight, 352 KB, SIL Open Font License, `lib/Inter-LICENSE.txt`), `@font-face` at the top of `css/style.css`, `font-display: block`; fallback Segoe UI, then Arial. Loaded from `file://` in Edge (tested: status `loaded`, no errors). Settings on `body`: weight 450 (400 looked thin next to Segoe UI on Windows; Figma's interface uses about the same), `cv05` and `cv08` (l with a tail, I with serifs), `font-size-adjust: 0.5` (Inter's small letters are taller, about 0.55 of the size; drawn as tall as Segoe UI's at the same size, so every size in the CSS keeps its meaning and the bars hardly change: measured at 1536 px, first row 6 px longer, top bar 2 px longer, bar height the same). Number fields 5 px (`.s` 4 px, `.pct` 3 px, array fields 5 / 4 px) wider, so they hold the same digits as before (Inter's numbers are wider). Not Inter: the text editor on the canvas and the B / I / U buttons (Arial, like the drawing; `font-size-adjust: none`), the text in drawings and exports (`DT.FONT`, Arial / Helvetica). The labels drawn on the canvas (sizes at the mouse, snap point names) use Inter too (render.js `UI_FONT`), 1 px smaller than before because a canvas knows no `font-size-adjust`. `document.fonts.ready` lines up the icons again (ui.js `queueSnap`). Old Edge without `font-size-adjust` (before 2024) would show Inter about 10 % larger. |
| Libraries | Stored in `lib/` so the tool works offline: Inter (round 27e, the interface font), pdf.js 3.11.174 (reads PDFs), jsPDF 2.5.1 (writes PDFs), Clipper 6.4.2 (`clipper.js`, Boost licence; unite/minus/intersect/exclude/divide). No drawing library; the canvas code is our own. |
| Code style | Plain JavaScript in classic `<script>` files, no modules (modules do not load from `file://`). Everything hangs off one global object `DT`. |
| Units | One world unit = one millimetre on paper. The scale (`mmPerUnit`) converts to real size. Display unit mm, cm or m. Chosen in the top bar after `Scale` (round 29d, his report: the browser's own dropdown did not fit the design): `#btnUnit`, a `menuBtn` (the unit and the small triangle, 58 px wide like the `<select>` it replaced, so nothing moved) that opens `#unitPop`, a `.sizeList` like the text heights (unit, then its name in `--text-4`; the current one in `--sel-bg`; `popup()`, so a click elsewhere or Esc closes it); a pick sets `DT.doc.unit` and is one undo step (none when it is the same unit). **Dialog dropdowns (round 29e, his wish "match them"):** every `<select>` inside a `<dialog>` is dressed at start-up by ui.js `dressSelect`: the select stays (hidden, `select.dressed`) and holds the value, so dialogs and io.js read, set and listen to it unchanged; its own `value` / `selectedIndex` setters are wrapped so a programmatic change updates the button; a `button.menuBtn.selBtn` after it shows the chosen option (all options stacked in one grid cell, only the chosen one visible: as wide as the longest, never resizing); a click opens a `.pop.selPop` with a `.sizeList` of the options (disabled ones greyed, the chosen one `--sel-bg`), appended to the dialog itself because a modal dialog is in the top layer (a list in `<body>` would be hidden behind it); it opens above the button when there is no room below; a pick sets the value and sends `input` and `change`. Up / Down on the button step through the enabled options, Enter on it is OK (the dialogs' Enter rule now also takes `.selBtn`), Esc closes an open list before the dialog (`cancel` prevented once), a click elsewhere in the dialog or its closing closes the list. A new `<select>` in a dialog gets this look by itself. |
| File format | `.dtool` = JSON of the whole drawing including the files of its plans (PDF/image, base64) and pictures, each stored once. |
| Collaboration | One editor at a time, files in OneDrive/SharePoint synced folders. Live co-editing postponed (needs a server). |
| Export | PNG and PDF, resolution chosen by the user. PDF (since round 7, user's choice: vector only, no option for the old picture PDF): shapes, lines, dimensions and text as vectors (text in the PDF's Helvetica), the plans as one picture at the chosen DPI underneath, pictures at their own resolution. Text lines with characters outside Windows Western European become a 600 DPI picture. |
| Text formatting | Bold and alignment (left, centre, right) live in the small menu behind `A`, next to the text colour (user's choice: keep the style bar compact). Text blocks default to left, labels in shapes to centre; dimensions take bold but are always centred. Labels in shapes also have top / middle / bottom (user's request 2026-11-01: text in any corner of a box), like the vertical anchor in PowerPoint; text blocks fit their text, so the vertical buttons are disabled for them. |
| Plans and pictures (round 14 replaced the round 10 background, user's request 2026-11-01) | A **plan** is what `Import` (top bar) makes from a PDF or a picture file, or a PDF dropped on the tool (at the drop point): any number per drawing (his workflow: the same plan twice side by side for layout versions 1 and 2). Plans always lie below all other shapes (`DT.plansFirst` in every commit; "to the very back" stops above them; they can be ordered among themselves). A new plan is locked (Lock behaviour as below: click selects, drag = selection frame). Fade, colours, crop, delete, copy/paste work like a picture (Picture / plan group); no see-through white (a plan is a white page). Ctrl+A leaves plans out (as the background was). The scale question per plan (`dlgPlanScale`): typed 1:N → plan × N / drawing scale (empty drawing: becomes the drawing scale, plan at paper size, as before); "Two points on the plan" → Resize of only that plan, allowed although locked (empty drawing: calibrates the drawing scale). Pictures (Ctrl+V, dropped pictures, Greenshot) stay pictures without a question. The drawing scale still scales everything together. Old drawings: the background becomes one locked plan at 0,0 with its fade and colours (`DT.migrate`). Decided by the AI, waiting for his confirmation: picture files through `Import` become plans; a dragged PDF becomes a plan; plans locked by default. |
| Lock (round 10) | Like PowerPoint: a click still selects a locked object (style, transparency, unlock); it cannot be moved, resized, turned, cropped, combined or brought to real size; no handles, a padlock mark. Dragging on it draws a selection frame, and frames skip locked objects (sketching on a locked screenshot). Moving, nudging and aligning a mixed selection leave locked shapes in place (align uses them as the reference). Copies are not locked. Delete and style changes still work. |
| Drawing order (round 10, order changed in round 13) | Four icon buttons, left to right (user's wish): very back (End), one step back (PageDown), one step forward (PageUp), very front (Home). PageUp/PageDown used to go all the way. One step moves past the next shape or a whole group. |
| Text size (round 13, user's choice) | In mm on paper as in CAD (ISO 3098): `textH` is the height of a capital letter, not the font size. Arial's and Helvetica's capitals are 0.716 of the font size (`DT.CAP`), so font size = `textH / CAP`. Presets 1.8 to 20 mm, default 3.5. Old `fontSize` (pt) converts exactly (`pt x PT_MM x CAP`), so old drawings look identical (10 pt = 2.53 mm, 12 pt = 3.03 mm); the odd values are kept, not rounded to ISO steps. |
| Text formatting (round 13) | Italic and underline buttons next to Bold in the `A` menu, combinable, also for dimensions. Underline is drawn as a thin bar (0.1 below the baseline, 0.07 thick, like Arial's), so it is the same on screen, PNG and PDF. PDF: Helvetica, Helvetica-Bold, -Oblique, -BoldOblique. |
| Dimension text (round 13) | Like AutoCAD: the editor shows `<>` (the live length) and the cursor after it. Several lines: the line with `<>` (or the last one, if none) sits on the dimension line, lines before it above, lines after it below the dimension line (AutoCAD's text below the line). Text without `<>` is fixed. Only `<>` or empty = just the length (stored as ""). Old texts keep their meaning; only old multi-line texts with `<>` not on the last line now put the following lines below the line (no such drawings known). |
| Mirror (round 13) | Two buttons in Arrange and Shift+H / Shift+V (as in Figma; Shift was free, H and V alone are tools). Around the middle of the whole selection. AutoCAD's MIRRTEXT 0: text keeps reading direction; text blocks keep their alignment; a label in a box swaps left/right or top/bottom so it stays in the mirrored corner. Boxes and text get angle -a; triangles get `flipY` for top-bottom; pictures get `flip` (left-right in their own x; top-bottom = flip + 180°, as AutoCAD shows a mirrored block); dimensions change the sign of `offset`. Locked objects: a message, nothing changes. |
| Colours (round 13, user: black and white essential) | Pictures and plans: Original, Grey (luminance 0.299/0.587/0.114), Black and white (hard threshold `bwLevel`, default 0.5, slider "less black / more black"), Invert (HSL lightness inverted: every channel + 255 - max - min, so hues stay; meant for AutoCAD screenshots with a black background, followed by White see-through). Never changes the stored image. A menu button in the Picture / plan group; slider live for pictures, for plans on release (a plan is drawn again; undoable since round 14, the older look is kept for a quick undo). Pieces cut out of a plan take its colour setting. Rejected: canvas `filter` at draw time (cost per frame on huge plans, and no exact threshold or hue-keeping invert). |
| Own window (2026-11-01, step 1 of 2) | The helper starts Edge with `--app=<url>`: own window without tabs or address bar, own taskbar button with the favicon (`windows/drafting-tool.ico`). Setup adds "Drafting Tool" shortcuts (desktop, Start menu) to the helper without a file. Always Edge, not the default browser: Firefox has no File System Access API (Save would only download), and app windows need a Chromium browser. Step 2, only if the user wants it later: Electron (real file access, Ctrl+S into the double-clicked file, an installer; costs: build per change, 100-150 MB, Electron updates every ~8 weeks, update channel for a private repo). The user chose to try step 1 first. |
| Style bar layout (2026-11-01) | Buttons never change place with the selection (user's wish: his eyes should not have to search). Row 1: Line to Text, Shadow (round 18; the Shape group left the bar for the right-click menu), then Copy style (round 17d, his reasoning: these are what gets copied); a forced break (`.brk`); row 2: Size (W, chain link, H), Position (X, Y, angle, Lock; a thin divider line before it), Arrange (thin lines between order, mirror, and group/align/combine; round 17d); another forced break; row 3: Resize, Straighten, Picture / plan (round 17c, the user's order: "position and then degrees and then I lock it", tools for plans and screenshots together at the bottom; costs one bar row on a wide screen). The proportion lock became a chain link so it is not mistaken for the Lock padlock. Groups that do not apply are greyed out (`.off`), never hidden. Only a narrow window wraps further (row 1 needs about 1700 px; a 1536 px wide window, full HD at 125 %, puts `Text` on a line of its own, as before). |
| Plan fade | The transparency field of the Picture / plan group (10 to 100 %; a slider until round 27), saved per plan (`opacity`), used in PNG and PDF exports too (user's choice). Undoable since round 14. On screen the plan is drawn opaque and then covered with white at 1 − opacity (round 11): drawing each layer see-through let the soft whole-page picture show beside the sharp lines as a "shadow". |
| Moving a large PDF (round 11, agreed 2026-11-01) | pdf.js pauses while the user moves or zooms and goes on after 250 ms of stillness; sharp pictures are kept within a memory budget (about 1 GB, less with little memory) instead of only 2; sharpness in fixed √2 steps like map zoom levels; still few large pictures, not tiles (a small part of a dense PDF costs almost as much as a large part). While moving, plans are drawn with cheap smoothing from halved copies (measured: 'high' smoothing of a 40 MP picture cost about 0.2 s per frame). Since round 14 per plan: pictures are kept per look (file + colours), so copies of a plan share them; with several plans in view the one filling most of the screen gets its sharp picture first, the others follow one by one. |
| Plan lines (round 15, agreed 2026-11-01) | CAD PDFs often draw every line with width 0 ("hairline": one device pixel at any zoom), so a sharp picture drawn for a deep zoom had much thinner lines on paper than the whole-page picture; lines looked patchy (pixel-aligned crisp, others pale) and faded when such a picture was shown smaller. Every stroke of a PDF plan thinner than `lineW` (mm on the drawing's paper, default `DT.PLAN_LINE` 0.10 (0.13 at first; the user chose 0.10 after trying it), slider steps `DT.PLAN_LINES` 0.05-0.5) is drawn that wide: screen pictures of every sharpness, whole page, scissors, PNG and PDF export. Thicker lines unchanged; no floor of 1 pixel (the whole page at ~6 px/mm draws 0.13 mm as 0.8 px, the same darkness as the sharp pictures). In paper mm of the drawing (not of the PDF page), so a resized plan keeps its line thickness on paper and plans at different scales match. The slider is in the existing Colours menu of the Picture / plan group (user: no new controls on the bars), applies on release, undoable. Picture plans: no effect. |
| Plan scale (round 15, user: no new field on the bars) | `Resize` is a menu button: "With two points…" (old behaviour, any selection, not for locked objects) and "Plan scale…" (one PDF plan, also locked; greyed otherwise: pictures have no scale). The dialog is the import scale question (`dlgPlanScale`, class `again`): shows "now at 1:N" = `mmPerUnit × planScaleOf(planMatrix)`, typed 1:N resizes the plan around its centre by N / now, one undo step, never changes the drawing scale; "Two points on the plan" also there. |
| Bent line (round 16, user: "I will let you decide") | A line with an optional `bend` (circular arc through both ends; no new shape type, so everything lines can do works). Own tool "Bent line / bow" (key B, after Arrow), drawn like a dimension: both ends, then the middle follows the mouse, click; then back to Select with it selected. A middle handle only on bent lines (a handle in the middle of every straight line would catch clicks meant to move it); dragging it within 4 screen px of straight makes it straight. Ends keep the form (bend ∝ chord). Non-uniform scaling keeps a circular arc through the moved ends and middle. Arrowheads point along the curve. Size field `L` = length along the curve. |
| Area in the bottom bar (round 16) | For closed shapes (`DT.isClosed`: boxes, closed freehand lines, combined shapes) in the drawing's unit squared; box forms exact (circle πwh/4, rounded corners), others from their outline with Clipper (holes taken off, even-odd as drawn). Several selected: the closed ones added up, the text says how many. Pictures and plans have no area shown. |
| Dimension decimal places (round 16) | Per dimension `decimals` (Auto = as before, or 0-3 fixed with zeros kept, as in CAD). A panel next to the dimension tool, shown on hover like the freehand smoothing panel (his own suggestion): changes selected dimensions, otherwise the next ones (`DT.style.decimals`). Copy style carries it. The measuring tool keeps its own automatic format. |
| Spell check (round 16b, user's question 2026-11-01) | The browser's own spell checker in the text editor (`#textedit` `spellcheck="true"`, was false). Languages come from Edge's settings (his Edge had only German switched on; English must be added under Settings → Languages → Check spelling). German works in his app window; English did not: Windows on his PC has only de-DE, and Edge uses the Windows spell checker (no Hunspell dictionaries in his profile). Fix on his side: add English in Windows (Time & language → Language & region). Only while editing; no check of the whole drawing (would need own dictionaries, about 1-5 MB per language). |
| Reload keeps the drawings (round 16d, user's wish) | Ctrl+R after Ctrl+S closed his drawing (a reloaded page starts empty). Blocking Ctrl+R (round 16c) was wrong: he reloads on purpose to test new versions with the drawing still open. Now backup.js keeps a copy of every open tab, saved ones too (`dirty: false`, plus `order`, `active`, `view`); the window keeps its id in `sessionStorage` (lives as long as the window, survives a reload), and a reloaded window opens its own copies again without a question (`reopen`), with unsaved state, file handle, zoom and active tab; undo starts afresh. Copies of saved drawings of closed windows are deleted quietly; only unsaved ones are offered after a crash. |
| Save into a double-clicked drawing (round 16e, user's choice "the small helper, separately") | A page cannot open its save window in a given folder (`startIn` takes only handles and well-known folders; `suggestedName` loses path separators), so the first Save of a double-clicked drawing put the user into the last folder of the tool's dialogs. Chosen over Electron: a second helper `windows/DraftingToolSave.cs`, built and registered by its own `SetupSave.cmd` (the user wanted Setup.cmd untouched, to test on the work PC which of them works). It does what DraftingTool.exe does for a file plus `path` in `DT_INBOX`; its `/register` only changes the open command of the `DraftingTool.Drawing` file type (exit 4 when Setup.cmd has not made it). The page keeps `DT.filePath` per tab (also in the reload copies); the first Save without a file handle writes the path to the clipboard (`navigator.clipboard.writeText`, inside the Save click / Ctrl+S) and says "Ctrl+V, Enter, Yes" while the save window is open; once saved with a handle the path is dropped. No PowerShell variant: if the program may not run, nothing changes. Setup.cmd again = back to the first helper. |
| Crash backup | One copy per open tab in the browser's IndexedDB, written every 3 s when it changed (since round 16d also for saved drawings, for reloads; only unsaved ones are offered). On start the newest copy of a closed tab is offered (Restore / Discard; Esc asks again next time). Only on this computer and browser (user's choice: one backup, not several). |
| Measuring tool | Temporary check only, never saved or exported. |
| Dimensions | Real objects in the drawing; the number is always computed from the current scale. The text background of the next dimension is its own style value (`DT.style.dimFill`, `dimFillOpacity`, round 14): a fill chosen with the dimension tool active or on selected dimensions goes there; a box fill never does (otherwise every dimension would get the box colour). |
| Privacy | `.dtool` files and exported plans are never committed to Git (customer plans). |
| Snapping | On by default (toggle remembered in the browser), Alt = place freely. Snaps to own shapes and the page frame. Grid snapping only while the grid is shown. **Round 30d (his wish, with a screenshot of AutoCAD's object snap list; his rule: only what makes sketching faster, no AutoCAD replica):** the AI advised against a list of snap kinds or a settings menu (everything stays on, Alt is the one way out) and for two additions, which he accepted: (1) **along a held direction:** Shift's 15° steps no longer switch snapping off; `DT.snapAlong(a, b, exclude, free)` (snap.js) slides the point along the line from a and stops, within 8 px of the mouse, first on a target point lying on the line (within half a pixel; corners, ends, crossings, snap points), else where the line crosses an outline piece, else level with a point (horizontal or vertical through it, shown as a guide); tools.js `snapAngle(a, b, exclude)` calls it for every Shift use (lines, arrows, polylines, dimensions, measure, construction lines, calibration, Resize, Straighten, dragging a line end `[s.id]`, turning a construction line), with Alt from the current mouse event (`altNow`); points.js uses it for Shift on points and handles; and `DT.snapPoint` when a guide (in line with a point) and an outline are both within reach: where the guide line crosses the outline pieces near the mouse (within 16 px), with the guide kept (his report: in Edit points the guide disappeared near an outline, so the point jumped to the nearest spot instead of straight below). (2) **crossings:** where two outline pieces cross within reach of the mouse (only the pieces near it are tested, at most 400; pieces that share an end give none), kind `cross`, in the same nearest-point test as corners, ends, midpoints and centres; mark: a square with an X (render.js `drawSnap`). Circles and curves cross as their snap polygons (40 pieces for an ellipse), as construction line crossings do. Not done (advised later at most): perpendicular, tangent, parallel, apparent intersection, extension; moving whole shapes with Shift (snapMove's fixed axis) does not stop on outlines yet. |
| Groups | One level only: grouping shapes that are already grouped makes one new group. Click selects the group, Ctrl+click one member. Align/distribute treat a group as one unit (as in Illustrator, PowerPoint, Figma); members are arranged individually when everything selected belongs to one group (`DT.alignUnits`). The user asked for this on 2026-10-30 but only if common; picking shapes inside a group and aligning them is common, so it was added. |
| Combine | "Minus front" cuts all front shapes out of the backmost one (independent of click order). Results are a new shape type `path` (polygons; curves are flattened to 0.005 mm on paper). Result takes the style of the backmost shape; labels are lost. |
| Real size ("plan A", user's choice on 2026-10-30) | There is exactly ONE drawing scale. Every object is simply real size. Pasted screenshots are brought to real size with the "Resize" button (called "Real size" until 2026-11-01; renamed because it is a resize, and its old icon looked like the measuring tool) (two clicks + real length, scales the selection around the first point; the drawing scale is not touched). Copy/paste between drawings with different scales keeps the real size (the clipboard carries `mmPerUnit`). The coming template library stores objects in real mm. |
| Pictures | Pasted at the size they had on the screen (1 image pixel = 1 device pixel). Proportions locked by default. Image data stored once per document (`doc.images`), shapes reference it. Crop is non-destructive. Combine ignores pictures. "White see-through" is a fixed threshold (no slider) to keep it one click. |
| Open from Windows (round 9, agreed 2026-11-01) | A `file://` page cannot be handed a file by Windows nor read one, and "Open with Edge" only shows the JSON. Chosen: a small helper in the folder, built on each PC by `Setup.cmd` with the C# compiler that ships with .NET Framework 4 (every Windows 10/11): no admin, no download, only `HKCU`, undone by `Uninstall.cmd`. It copies the file into `inbox/<id>.js` (a classic script loads on `file://`, `fetch` does not) and opens `index.html?inbox=<id>` in Edge. If the company blocks the built program, the same as a PowerShell script (`-ExecutionPolicy Bypass` for that process only). Greenshot's entry first opened the screenshot as the background; in round 10 the user changed this to a picture in a new drawing, without a scale question (lock it to keep it fixed). Always Edge, always a new tab. Rejected: installing as a browser app from GitHub Pages (private repo needs a paid plan). |
| Tabs (round 14, user's request 2026-11-01) | The Edge `--app` window has no tab strip and Edge cannot add one, so the tool has its own tab row at the very top (`#tabbar`, tabs.js): name, blue dot = unsaved, × (and middle click) closes with Save / Don't save / Cancel, `+` and `New` = new tab at the end. Each tab: own drawing, selection, view, undo history, file name and handle, unsaved state. `Open`, a dropped `.dtool` and files from Windows open in a new tab unless the active one is an untouched `Untitled`. Closing the last tab leaves a new empty one. Ctrl+T/W/Tab are Edge's and cannot be taken. Crash backup per tab. **Look (round 29, his screenshot of Obsidian's tabs):** the active tab is one surface with the top bar: `--bar`, no line between them (the tab row has no bottom line any more; before: a frame around the active tab and a line under the row), top corners 7 px, and two 7 px feet (`::before` / `::after`, a radial gradient in `--bar`) that curve out into the row at its bottom corners, like Obsidian and Chrome. The other tabs have no frame and no fill on the `--app` row; a hover shows a rounded pill (`::before`, inset 2 / 2 / 3 px, `--tab-hover`). Between tabs a short line (1 × 13 px, `--tab-line`: light `#c4c4c4`, dark `#424242`; `::after` on the left of every inactive tab and `#tabNew::before`), hidden at the first tab, next to the active tab and on both sides of a hovered one. These hiding rules only touch inactive tabs (`:not(.active)`): the active tab's `::after` is its right foot (round 29b: `.tab:first-child::after` and `.tab:hover::after` had also hidden the foot of an active first or hovered tab). Tabs touch (no gap), 26 px high under a 5 px top padding (the row stays 31 px, nothing below moves); the `+` has the same hover pill. Name, blue dot, ×, middle click, `+` unchanged (tabs.js untouched). |
| Double-click into an open window (round 14) | A page cannot bring its own window to the front (focus stealing is blocked), so sending the file to the open window would hide it behind others. Instead the new window (started by Windows, so in front) takes over all drawings of an open window through a `BroadcastChannel` (works between Edge app windows on `file://`, tested) and the old window deletes its backup copies and closes itself (`window.close()` is allowed for a window with history length 1, which app windows have). No answer within 0.7 s, or the old window is busy (dialog, file dialog, text editing) → the file opens alone as before. Without the hand-shake ack the old window keeps its drawings. No change to the Windows helper. |
| Dimensions after drawing (round 17, his bug report "Ctrl+C/V does not work on dimensions") | Copy/paste of dimensions itself worked (tested with real key presses, also mixed, between tabs, other scale). The cause: the dimension tool stays active and the new dimension was not selected (all other shapes are selected after drawing), so Ctrl+C had nothing to copy and Ctrl+V pasted the old clipboard. Now the placed dimension is selected while the tool stays active (style clicks change it and the next ones); the first click of the next dimension clears the selection; Esc from the dimension tool keeps it selected (a second Esc clears it). Freehand lines still behave the old way (not reported). |
| Straighten (round 17, agreed) | `Straighten` button next to `Resize` (icon only in round 17, with its word again since round 17c in the third row). Two clicks like Resize (snapping, Alt free, Shift 15°, zoom/pan between, Esc cancels and keeps the selection); the selection turns around the FIRST point by the smallest turn that makes the line exactly horizontal or vertical (`round(angle / 90) × 90 − angle`). Works on locked objects (they stay locked), several objects turn together (`DT.rotateShape`, whose angle is now rounded to 1e-6° instead of 0.1° so the result is exact). One undo step. Greyed out with nothing selected. |
| Coordinates (round 17, agreed: "like Inventor") | Faint red X axis and green Y axis (round 17b: 30 % fainter at his wish, red alpha 0.32, green 0.42) through the zero point, across the view, screen only (`drawAxes` in render.js, never in exports). `Axes` toggle in the top bar, on by default, remembered in `localStorage` (`dt.axes`). Y goes up (CAD): shown Y = −(world y − origin y). Real size in the drawing's unit via `DT.fmt`. Zero point `doc.origin` per drawing (world units; missing = 0,0 so old drawings keep their look), saved, in tabs, backups, reload and undo. In an EMPTY drawing (and zero point still 0,0) the first plan or picture puts it at its bottom-left corner (`DT.firstOrigin` in `addPlan` / `addPicture`). Set by the small cross button next to `Axes` (one click, snapping; undoable). AI's choices (not asked): the grid runs through the zero point, the zero point is a snap point while the axes are shown, the mouse position is shown in the bottom bar, moving a plan does not move the zero point. |
| X / Y fields (round 17, agreed) | In the Size group after W/H (narrower, 60 px). They show `DT.refPoint`: the first point of a single line/arrow/bent line/dimension, otherwise the bottom-left corner of the bounding frame of all selected (rotated shapes: their frame). Typing moves the selection; locked objects stay (as nudging); disabled when everything selected is locked. |
| Number fields and spacing (round 17e, his request: "fields like in Figma", "everything balanced") | Every number field of the bars (W, H, R, X, Y, angle, line width, text height, grid spacing) is a `label.fld`: soft grey box (`#f1f2f4`, no border; grey border on hover, blue border and white when typing), the letter or a small icon inside on the left (`.k`: W/L, H, X, Y; corner icon for the radius, angle icon), the value left-aligned, the unit inside on the right (`.u`, `.unitLen` follow the drawing's unit). Letter, value and unit sit on one baseline (`align-items: baseline`, round 17f, his feedback "not aligned"); icons and the arrow are centred. The text height presets are a small list of our own (`#textHPop`, `.sizeList`, opened by the arrow `#btnTextH` inside the field, lined up with the field) instead of the browser's `<select>`, which did not fit the look (round 17f); `popup(btn, pop, anchor)` takes what the menu lines up with. The loose `m` and `∠` between fields are gone. Groups of the style bar were separated by a thin line (`border-left`; since round 27c, his wish "simpler", the line is transparent and only its space is left: 12 px gap + 1 px + 12 px padding = 25 px between groups, 2-4 px inside; every group but Shadow, Copy style and Resize / Straighten starts with its word), except at the start of a row: ui.js `markRowStarts` sets `.rowStart` from the layout (ResizeObserver), so wrapped rows in narrow windows start cleanly. Greyed groups fade their content, not the line. Arrange's own lines are lighter and have 8 px on both sides (round 18b, his report: 8 before, 6 after); since round 27c no lines, its three sets 12 px apart (Arrange 10 px narrower, nothing else moved). The top bar's `.sep` is an empty space since round 27c (6 px between buttons of a cluster). **Round 27d (his report: the spaces between groups of the style bar looked bigger than those of the top bar, and should all be the same):** one space everywhere, 20 px: the style bar's column gap (the groups have no padding or border any more, so a wrapped row starts without it and ui.js no longer marks row starts, `markRowStarts` / `.rowStart` removed) and the top bar's `.sep` (width 0, 4 px margins, plus the 6 px gaps); measured: 20 px between every pair of clusters and groups. Inside Arrange 12 px stays (they belong together). The group words (round 27d, his question, Figma's section titles as the example): 12 px, weight 600, `--text` (were 11 px grey capitals with letter spacing). The left toolbar keeps its lines (its icons have no fill, so the lines group them). Sliders in the style bar have no browser margin (`#stylebar input[type=range] { margin: 0 }`), so their gaps match the others. Spacing rules (measured in round 18b): 2 px inside a set of buttons or swatches, 4 px between items of a group, 6 px after a group's word, 12 px on both sides of a group line, 8 px on both sides of an Arrange line; top bar 6 px between buttons, 10 px on both sides of a divider. The row-start marks are worked out again on every window resize and until stable. The chain link is a ghost button. Row gap 6 px. |
| Corner radius (round 17e, his request) | `R` field (corner icon) after H. Box `radius` in world units on `kind: 'round'`; `DT.cornerR(s)` = the radius, or 0.2 × the shorter side when none is stored (old drawings unchanged), never more than half the shorter side; used by `boxPath` (screen, PNG, PDF), `outlineRings` (Combine) and `shapeArea`. Typing > 0 on a rectangle makes it `round`, 0 makes it `rect` (radius removed). Several rectangles at once. Fixed when the box is resized by handle or W/H (as in Figma); scaled with `DT.scaleShape` (Resize with two points, several shapes resized together, pasting at another scale: × √|sx·sy|). Not copied by Copy style (a form property like `kind`). Round 28: also set by dragging the corner dots (Corner radius dots below). |
| Typed values (round 17, agreed) | `DT.parseEntry`: `30` = 30, `+30` = 30 more, `-30` = 30 less, `=-30` = exactly −30; in X, Y, W, H, L and the angle field (so a plain `-30` in the angle field now turns 30° back instead of setting −30°). Units and comma as before (`DT.parseLen`). |
| Typing into size fields (round 17b, his report "this feature doesn't work") | Cause: the size fields are right-aligned, so a click put the cursor IN FRONT of the shown number: `+3` into "4" became `+34` (moved 34), and a click at the right end gave `4+3`, which was no number (nothing happened). The AI's first test had selected the text with Ctrl+A first. Now (AI's choice, as in PowerPoint and Fusion) a click into W, H, X, Y or the angle selects the whole value, so typing replaces it and the agreed rules apply. If the shown value is edited instead (a second click places the cursor), the whole text is worked out as a calculation (`4+3` = 7, `-26+30` = 4); an emptied field counts as replaced. `DT.calc` understands + − × / (`*`, `/`), brackets, comma or point and a unit per number (`2 m + 50 cm`); `DT.parseLen` and `DT.parseAngle` use it, so every length field (also the grid spacing) accepts calculations. |
| Enter in dialogs (round 17, his report) | Enter in any input or select of a dialog clicks its `button.primary` (OK, Export), handled explicitly in ui.js. Before, Enter in the plan scale question pressed the first submit button, "Two points on the plan". In the drawing scale dialog Enter worked in the AI's test Edge, so his report could not be reproduced; the explicit handling makes it independent of the browser. After a dialog closes, the button that opened it loses the focus again. |
| Revision cloud (round 18, agreed) | A box form `kind: 'cloud'` (like AutoCAD's REVCLOUD), so everything a rectangle does works (fill, line, dashes, label, W/H/X/Y/angle, turn, resize, snap, copy, mirror, PNG, PDF). Geometry `DT.cloudArcs` (core.js): a rectangle `d` = min(0.35 × bump, shorter side / 4) inside the frame, each side split into round(length / bump) equal pieces starting at the corners, each piece an arc bulging outwards whose top touches the frame (sagitta `d`, at most half the chord, about 140°); drawn with round line joins (the arcs meet in sharp points, mitres would spike). `bump` in mm on paper (`DT.BUMPS` 3 / 6 / 10 = Small / Medium / Large, default 6, missing = 6); fixed on paper like a line width, never scaled with the cloud, Resize or pasting at another scale. At most about 2000 arcs (bigger bumps beyond that). Own tool button after the diamond, key K (free; AI's choice), drawn like a rectangle. Bump panel on hover over the tool button like the dimension decimals panel: changes selected clouds, else the next ones (`DT.style.bump`). Copy style carries `bump`. Combine uses the bumpy outline (`outlineRings`, arcs as fine as ellipses); area exact (inner polygon + circle segments); snap corners = the four inner corners where arcs meet. A box turned into a cloud through `Shape ▸` gets the bump size of the style. **Tool icon (round 29, his wish: it looked like the large cloud):** `cloudIcon(15, 11, 3, 10)` on the 20 px grid, four bumps across and three down (was 16 × 13 with bump 5.6: three across, one down), the frame on half pixels (2.5 / 17.5, 4.5 / 15.5) so the tops of the bumps are sharp; compared enlarged in both modes at 150 % with three other sizes and the panel's medium icon. |
| Shadow (round 18, agreed) | Per shape `shadow` ('' / 'soft' / 'hard' / 'glow'), `shadowColor` (#rrggbb, default '#111827'), `shadowDist` (mm on paper: `DT.SHADOW_DISTS` 0.5 / 1 / 2, default 1). Every type except plans (ACCEPTS). Geometry `DT.shadowGeom`: soft = offset (d, d) to the bottom right, blur σ 0.6 d; hard = offset (d, d), no blur; glow = no offset, grown by d / 2 and blurred σ d / 2. Fixed opacity per kind (render.js `SHADOW_ALPHA`: soft 0.4, hard 0.35, glow 0.65; AI's choice, colour rows have no transparency). A shadow is drawn just before its shape as a picture: the shape drawn normally, turned into one colour with `source-in` (so a fill and its outline do not darken each other), grown (16 copies on up to 6 rings), blurred (`ctx.filter`), faded. Screen: kept per shape id in a cache (`sigOf` fingerprint; a shape that only moved keeps its picture, `normOf`), in √2 zoom steps like the plans, the old step reused while moving, at most ~12 ms per frame of remaking after a zoom, pictures over 4 MP made only for the view (+25 % around), 64 MP budget, `ImageBitmap`s. Drawing order (measured): pictures and lines taking turns cost the GPU a lot (600 shadowed shapes: 41 ms per frame one by one, 24 ms batched, 21 ms without shadows), so shapes are drawn in runs: the shadows of a run first, then its shapes; a shape whose shadow would fall on a shape of the run starts a new run, so stacking stays exact. PNG: the same pictures at export resolution, cut to the area (24 MP each at most). PDF: hard shadows as vectors (a filled closed shape or text block as ONE area, its outline grown by half the line width with Clipper, `DT.silhouetteRings`, so no darker band where fill and outline overlap; lines and outlines as strokes; pictures as their rectangle), soft and glow as a picture (at most ~300 DPI, 8 MP) underneath the vector lines. Like the other style buttons: selection, or the next shapes (`DT.style.shadow` …); the colour and distance rows are greyed out while None. Copy style carries it, also "no shadow" (from a source that can have one). Combine results take the shadow of the back shape. `contentBounds` (Fit, export area) includes the shadow. **Standard shadow (round 21b, his bug report):** a shape drawn while the style had no shadow stored no colour or distance, so `Soft` / `Hard` / `Glow` on it gave a shadow drawn with the fallback (1 mm) while the menu showed the style's distance (for example small); clicking small "again" then made it smaller. Now a shadow switched on where there was none (`DT.applyTo`, and `DT.style` in `apply`) always gets `DT.SHADOW_DIST` 1 and `DT.SHADOW_COLOR` `#111827` (his wish: "just set it to the standard", not the values of an earlier shadow, also not a leftover of the same shape); after any shadow change on a selection the style for the next shapes takes the shadow of the first selected object that can have one (what the menu shows), so the next shape copies the previous one; the menu shows the real values (stored, or what is drawn without them), so shadows saved with the bug show as medium. |
| Right-click menu (round 18, agreed) | `contextmenu` on the canvas (tools.js decides, ui.js `contextMenu` builds `#ctxPop`): on an object Cut, Copy, Paste, Duplicate, Delete, `Shape ▸` (submenu `#ctxSub` with the six forms, current one marked; only when boxes are selected; opens to the left when there is no room), Copy style; on empty canvas Paste, Select all. An object not yet selected becomes the selection first (`DT.groupOf`, as a left click; locked ones too); the selection stays on an empty-canvas right-click. Keys shown on the right; entries that do not apply are disabled. Closes on Esc (only the menu), a click outside, the wheel, window blur or resize. Only in Select and the plain drawing tools without a job in progress (it then switches to Select); never while a text is edited (a right mouse-down on the canvas is prevented then, so the editor keeps the focus and its spelling menu), during a drag or pan, with Space held, halfway through a dimension, bent line, measurement, Resize, Straighten, calibration, zero point, Copy style or in crop mode. Cut / Copy run `document.execCommand('cut' / 'copy')`, which fires the same events as Ctrl+X / Ctrl+C (tested: the event gets clipboard data); fallback the tool's own copy. Paste (`DT.menuPaste`) puts the middle of the copies at the right-clicked point (`DT.paste(clip, at)`); it tries `navigator.clipboard.read()` for a screenshot: on `file://` in Edge the permission is "prompt", the first use shows Edge's question (seen: "Diese Datei möchte Text und Bilder in der Zwischenablage anzeigen", Blockieren / Zulassen); a screenshot on the clipboard becomes a picture centred at the point; the marker text "… from the Drafting Tool" means shapes of the tool (the own format cannot be read this way) → the tool's own copy; refused or blocked → the tool's own copy or a hint to use Ctrl+V. Paste is greyed out when the tool holds nothing and reading is blocked. Ctrl+V unchanged. |
| Export area "Plan" (round 19, his question) | Exactly the plan: `exportArea('page')` = `DT.boundsOf` of the plans (no margin; the selection and the whole drawing use `DT.contentBounds` with 5 mm + line width + shadow). Measured with a grey-filled test A3 before the fix: the size was right, but the picture size is rounded to whole pixels while the scale was not, and pdf.js drew the plan into a picture whose last column / row was only partly covered (blended with the white canvas), so at some resolutions the bottom or right pixel row of the PNG and of the plan picture in the PDF was lighter (96 DPI: bottom row 227 instead of 199). Now the export maps the area exactly onto the pixels (`p.sx`, `p.sy` per axis, a fraction of a pixel non-uniform) and `renderRegion(..., exact)` stretches the PDF region onto whole pixels (pdf.js `transform`). Result: every edge pixel is plan at 96, 123.7, 150 and 300 DPI, PNG and PDF ("Same as area": page = plan size to 0.01 mm), also a cropped plan (only the visible part) and a plan copy. Shapes are clipped at the area. A turned plan: its axis-aligned frame, corners white (not changed: a PDF page is a rectangle). A4-A0 "fit": 10 mm margin on the limiting sides (unchanged). |
| Line colour (round 19, agreed) | Per picture / plan `tint` ('#rrggbb'; '' / 'none' / missing = own colours; `DT.tintOf`). Applied after `colors` (Original, Grey, Black and white, Invert), before White see-through: ink k = (255 - darkest channel) / 255, result = 255 - k x (255 - colour) per channel. So white stays white, black and every strong colour (also the yellow of an inverted AutoCAD screenshot, which luminance would make pale) take the full colour, anti-aliased edges a lighter shade (smooth). A row of swatches ("none" = own colours, 11 colours, the own colour) in the Colours menu under the black-and-white slider; the own colour's picker applies on close only (`buildSwatches(..., late)`), because a plan is drawn again per colour. Pictures: part of the variant key (`imageSource`); plans: part of the look (`lookKey`), whole page, sharp pictures, export and scissors pieces (the piece gets the same `tint`). Copy style carries it. Never changes the stored image. |
| Construction lines (round 19, agreed; details the AI's) | Like AutoCAD's XLINE. `doc.xlines` (not shapes: no effect on Fit, export area, order, groups, align, copy), saved, in undo snapshots, tabs, backups and reloads. Tool `xline`, key X (free; AutoCAD's XL), one toolbar button after Measure with a hover panel like the dimension one: `Line` / `Cross` (kind remembered in `localStorage` `dt.xkind`; picking one takes the tool) and `Delete all construction lines` (also Shift+X, free, and the right-click menu on empty canvas; one undo step). Line: two clicks or a drag (snapping, Shift 15 degrees, Alt free); while placing, the first point is a snap target (`DT.xlineFirst` in `snapTargets`, so x / y guides line up with it); the tool stays. Cross: one click, a horizontal and a vertical line (world axes). Look (round 19b, his wish "solid red"): `#dc2626`, 1 px solid at every zoom (round 19: cyan dash-dot), drawn in screen space above plans and shapes (like guides) and below the selection; a 2.5 px dot at the first point; the selected one blue 2 px; the one being placed dashed. One snap point per line (round 19b, his wish): only the first click is stored and snapped to (`end`); the second click only gives the direction (round 19 lines may still hold `x2`, `y2`, ignored and dropped when moved). Turning handles (round 19d, his decision; round 19c had a second point 20 mm on paper away, always shown): `DT.xlineHandles(x)`, two handles `DT.XLINE_HANDLE` (60) screen pixels on both sides of the point (AI's choice: on screen, so they are reachable at every zoom), drawn only while the line is selected, not snap points. Dragging (round 19c): a press on a line selects it and a drag moves it (`xmove`: its first point follows the mouse and snaps, the line itself excluded from the targets; Shift = only across or along); with it selected, its point is a handle that moves it (`xmove`, move cursor) and the two turning handles turn it around the point (`xturn`, turning cursor; the line passes through the snapped mouse point, the dragged handle stays on its side; Shift 15°, Alt free). Moving (round 19b): with one selected, the Position group is active: X / Y show and set its point (`DT.moveXline`), the angle field turns it around the point (0-180°, Y up), arrow keys nudge it (`DT.nudge`). Snap: the line an outline (a long segment through the view), crossings with each other and with the outline segments of the shapes in view `corner` (circles and curves as their polygons). Select: a click on a line (5 px) when no shape (or only a plan) is under the mouse gives `DT.xsel` (shapes cleared; never together with shapes); a press then drag on a line moves it (round 19c; round 19 drew a selection frame); Delete removes it; Ctrl+A and frames skip them; cursor `pointer` over one. Not copied. |
| Two clicks to draw (round 19b, his wish) | Rectangle, rounded rectangle, circle, triangle, diamond, cloud, line and arrow: a plain click (no drag over 3 px) sets the first corner / start (`drawA` in tools.js); the shape follows the mouse (snapping, Shift square / 15°, size label) and the next click finishes it (a click on the same point is ignored); dragging works as before. The old single click that placed a 50 px default-size shape is gone. Esc or switching tools cancels; no right-click menu in between; panning and zooming in between work. Text still starts with one click; dimensions, bent lines, measuring and construction lines already worked with clicks. Round 28: between the clicks the size can be typed (Typed sizes while drawing below). |
| Cloud label margin (round 19c, his report) | The label of a revision cloud kept the rectangle\'s margin (0.3 font size from the frame), so a label in a corner ran into the bumps. `DT.labelPad(s)`: for clouds the margin plus the bump depth (`DT.cloudDepth`, the same depth `cloudArcs` uses) plus max(2 × line width, half the depth); other forms unchanged. Used for the label\'s left / right alignment (render.js) and top / bottom (`DT.labelOffset`, also the editor). Long text is not wrapped (as in all shapes). |
| Toolbar groups (round 19b, his wish) | The lines between the groups of the left toolbar have 6 px above and below (plus the 3 px gap: 19 px between groups, 3 px between buttons), a darker line (`#d1d5db`). On a short window (1536 × 785 tested) the buttons shrink to about 24 px, as before. |
| Edit points (round 20, his wish; design left to the AI: "think about the intuitive way… I will let you decide") | Like Illustrator's white arrow, Figma's vector edit mode and PowerPoint's "Edit points". Tool `node` (points.js), key E (free), button right under Select (icon: a curve with two square points and a pointer); also Enter on one selected editable shape (Figma's key; Enter did nothing in Select) and `Edit points` in the right-click menu of an editable object (the right-clicked shape, also inside a group). Choosing the tool takes a single selected editable, unlocked shape; otherwise a click on a shape starts. Points: squares (smooth points round), selected ones filled blue; handles (round, on thin lines) shown for the selected points and, on the pieces next to them, for their neighbours' facing handles (Illustrator). Click a point = select it; **Shift + click adds or removes** (his idea was Shift + click to remove; the AI kept Shift for adding to the selection, as in Illustrator and Figma, and put removing on Delete / the right-click menu); a frame drag (beside the shape or inside its fill) selects points; Ctrl+A all points. Dragging moves the selected points, snapping as everywhere (the shape itself excluded, its points that stay are extra targets via `DT.snapExtra`), Alt free, Shift 15° from the nearer neighbour that stays (none: from where it was). Arrow keys nudge; X / Y show and set the selected point (several: the bottom left of them). An edge under the mouse shows a circle with a plus; a press there adds a point that keeps the look (de Casteljau split) and can be dragged at once. Delete / Backspace and `Remove point` remove the selected points, never the shape; a closed shape keeps 3, an open one 2 (toast); all points of one contour of several remove that contour (a hole). Double-click (or `Make smooth` / `Make corner`) toggles: corner -> smooth with handles along its neighbours (a third of each neighbour distance), smooth or with handles -> plain corner. Dragging a handle bends; a smooth point turns its other handle along (keeps that one's length, Illustrator); Alt + drag breaks it (corner with two handles). Esc, Enter, another tool end it with the shape selected; a click on empty canvas ends it and goes to Select with nothing selected; a click on another editable shape edits that one; locked, text, dimension, picture: a toast. Which objects: boxes (all forms), lines (straight, bent), freehand lines, combined shapes, free shapes. The shape becomes a free shape only on its first change (looking changes nothing; `DT.toPoly` keeps id, place, group, style, label); a free shape that is one straight piece between two points becomes a `line` again (`DT.polyTidy`), so moving a line's ends keeps a line. One undo step per action; undo brings back the original form. |
| Free shapes (round 20) | Type `poly` (data model): contours of nodes with optional cubic Bézier handles; open (arrowheads; the line stops under the heads, which point along the curve) or closed (fill even-odd, label). Conversion (`DT.toPoly`, core.js) with exactly the look: rectangle 4 corners, triangle 3, diamond 4, ellipse 4 smooth points (k = 0.5523), rounded rectangle 8 points (straight edges plus 90° curves; radius = half a side merges two points into one smooth one), cloud one cubic per bump arc (corners where arcs meet; error about 0.4 % of the bump radius), bent line arcs in pieces of at most 90°, freehand lines and combined shapes fitted with Schneider's algorithm (Graphics Gems 1990) through their outline: freehand tolerance 0.4 × the drawing sample (about 0.6 screen pixels at the zoom it was drawn), corners where the line turns more than 25°; combined shapes 0.005 mm or 0.04 % of the size, corners also at the ends of long straight pieces (longer than 4 × the median piece), which stay straight. Measured: a 300-point wobbly freehand line 16 points, a closed one 8, a rectangle minus a circle 4 + 10, pixel differences only along anti-aliased edges. Everything else works on them through `DT.isPointShape` (move, resize and turn handles on the straight frame, W / H, no angle field, snap points and outline, area, Combine via `outlineRings` at 0.005 mm, mirror, copy, Copy style, shadows, PNG, PDF with real curves). Label: in the frame of the shape seen at its label angle `rot` (`DT.polyFrame`, `DT.labelBox`; a turned rectangle keeps its label frame; `rot` turns with the shape and is mirrored). A cloud's label margin is the normal one once it is a free shape. |
| Colour palette (round 20, his wish) | Every colour row (Line, Fill, Text, Shadow, the line colour of pictures and plans) has `none` where it had it, 12 places, the own colour and its picker. The 12 places (`palette`, ui.js; round 20 started with the 11 colours of before plus the old default own colour `#0ea5e9`; round 20b, his wish "think about colour theory … visible on a white background … different enough … not highly saturated": black `#111827`, grey `#6b7280`, white (his: fixed, kept) and red `#c62828`, orange `#e8741c`, gold `#ab8d00`, green `#2e7d32`, teal `#00978f`, blue `#1565c0`, purple `#7e3fbf`, pink `#d23f8c`, brown `#6b4520`, chosen by measuring: contrast against white at least 3.0:1 (WCAG's minimum for lines and shapes; the old yellow had 1.53:1, the sky blue 2.77:1), CIELab chroma at most about 77 (not neon), every two at least 21.8 apart in CIEDE2000 (old set: red-orange 14.4, blue-purple 15.1). Colour-blind viewers: the AI could not keep all nine apart with deuteranopia (orange-gold and blue-purple then look alike); not asked. A stored palette from round 20 keeps the places he set himself; places still on an old default get the new default). Round 20c (his questions: "did you use OKLCH?" (no, CIELab LCh), "is equal lightness the key?" (answered: yes for an even look, but lightness also tells colours apart, and gold, orange and brown only exist at their own lightness), "a bit more saturation, the red looks dark", "is there a newer contrast method?" (APCA, the candidate for WCAG 3; not used before)): made in OKLCH, red `#db232f` (L 0.574, C 0.215, h 25), orange `#de7300` (0.666 / 0.165 / 55), gold `#a98800` (0.639 / 0.131 / 92), green `#1a8c2d` (0.560 / 0.165 / 145), teal `#008d89` (0.581 / 0.100 / 191), blue `#156cdd` (0.550 / 0.190 / 258), purple `#8d40d8` (0.549 / 0.220 / 303), pink `#db2c87` (0.600 / 0.220 / 355), brown `#7e4917` (0.459 / 0.095 / 59); lightness 0.55-0.60 except orange and gold (lighter) and brown (darker) on purpose; chroma raised, orange, gold and teal at the sRGB limit for their lightness; APCA Lc against white 59 (orange) to 85, WCAG 2 at least 3.2:1, closest pair orange-gold 20.3 in CIEDE2000. Round 20d (2026-11-03, his own table of hex codes, made by him in OKLCH): red `#d01d21` (OKLCH 55 % / 0.210 / 27), orange `#d16100` (62 % / 0.164 / 50), yellow `#cfa508` (74 % / 0.150 / 90), green `#2b8a36` (56 % / 0.150 / 145), cyan `#0092b1` (61 % / 0.111 / 220), blue `#245fd4` (52 % / 0.190 / 262), purple `#8845cb` (54 % / 0.200 / 303), pink `#ca358b` (58 % / 0.200 / 350), brown `#7a4b29` (46 % / 0.080 / 55); measured by the AI: APCA Lc against white 46 (yellow) to 85, WCAG 2 from 2.32:1 (yellow, below the 3:1 minimum for lines; his choice) to 7.3:1, closest pair blue-purple 17.5 in CIEDE2000. Places still on the 20, 20b or 20c defaults move to these (`PALETTE_OLD`); stored in `localStorage` `dt.palette` (per PC and browser, like `dt.custom`). A place changes only through its right-click menu `Edit colour…` (a hidden `input.palPick` placed at the swatch, `showPicker()`, applies on `change`); `Reset to default colours` asks (`dlgPalReset`, Reset focused so Enter = OK). The right-click menu is the canvas menu's box (`DT.ui.menu`). A changed place shows in all rows at once (`showPalette`); shapes keep their colours (no recolouring). Left click unchanged. The own colour (13th) works as before. Only one swatch of a row is marked (`mark`: the one clicked last, else the first of that colour; round 20b, his report that the 12th place and the own colour, both `#0ea5e9`, lit up together and could not be told apart). Row 1 of the style bar is about 50 px wider (two more swatches). |
| Two palettes (round 25, his wish and his hex codes) | His reasoning: shapes can have brighter colours; text needs more contrast to be legible; lines of PDFs and screenshots can be very thin, so they use the text colours and even the thinnest line stays visible on white. Same hue per colour in both, so a red line and red text belong together. **Shape palette** (`PALETTES.shape`, ui.js): the rows `stroke` (Line, also dimension lines), `fill` and `shadowColor`. **Text palette** (`PALETTES.text`): `textColor` (the `A` menu: labels, text blocks, dimension text) and `tint` (the line colour of pictures and plans). `PAL_OF` maps a row's key to its palette; `buildSwatches` sets `data-pal` on the row. Each: black `#111827`, grey `#6b7280`, white (the same in both) and nine colours, then its own colour. Shape (round 25b, his second table): red `#e32824` (OKLCH 59 % / 0.220 / 28, APCA Lc 70), orange `#e47000` (67 / 0.172 / 52, Lc 58), yellow `#e3c300` (82 / 0.169 / 97, Lc 31: a real yellow, not mustard; visible with a shadow or as a thick line; his fallback if too faint `#dfbb00`, Lc 35), green `#33a340` (63 / 0.170 / 145, Lc 59), cyan `#00a7c2` (unchanged, Lc 54), blue `#3571e7` (57.5 / 0.190 / 262, Lc 71), purple `#9554db` (58.5 / 0.200 / 303, Lc 71), pink `#d64b98` (62.5 / 0.190 / 350, Lc 66), brown `#844f27` (unchanged, Lc 83). Round 25 had red `#d01d21` (the same as the text red), orange `#e06d00`, yellow `#d9ad09`, green `#2f9f3d`, blue `#306ce2`, purple `#914fd6`, pink `#d44996`; places still on those move to the new ones (the shape palette's `old`; the text palette has none). Text: red `#d01d21`, orange `#c85d00`, yellow `#ad8604`, green `#248430`, cyan `#008197`, blue `#245fd4`, purple `#8643ca`, pink `#c43086`, brown `#774826` (his file, made in OKLCH with matching hues and checked for APCA on white; the pale shape yellow is intended: thin plan lines use the text palette). Each palette has its own 12 places (`Edit colour…` changes the place in every row of that palette at once; drawn objects keep their colours), its own `Reset to default colours` (only that palette; the question names it and its rows, `#palResetName`, `#palResetRows`) and its own own colour. Stored in `localStorage`: shape `dt.palette` and `dt.custom` (the keys of the one palette, so the places he set himself stay in the shape palette; places still on a default of rounds 20 to 20d or 25 get the new shape defaults, `old` of the palette), text `dt.paletteText` and `dt.customText` (starts with the text defaults; its own colour starts as the own colour he had). Which palette a row uses is shown unobtrusively in the tips only ("… this place of the text palette", "Your own colour of the shape palette"). **AI's choices (not asked):** the 12 places keep today's order (black, grey, white first, then the nine colours), so no swatch moves and his edited places stay where they were (the brief could also be read as the nine colours first). Defaults for new shapes did not change: every colour default (line, text, shadow) is black, which is the same in both palettes, and a new text always gets the style's text colour; the line colour of pictures and plans starts as none. No drawing is recoloured. |
| Polylines (round 21, his wish "one continuous line, one click selects it, the bar shows its full length, add to it later"; design left to the AI) | Like AutoCAD's PLINE / JOIN and continuing a path in Illustrator / Figma. No new shape type: a polyline is an open free shape (`poly`, `closed: false`, one contour), so Edit points, arrowheads, styles, handles, mirror, copy, export work as for round 20 free shapes; one with a single straight piece becomes a `line` (`DT.polyTidy`). **Tool** `pline`, key **Shift+L** (AI's choice: L is the line; the free single letters have no meaning for it), button right under Line. Click point after point (or drag a piece), rubber band to the mouse, snapping (also to its own points via `DT.snapExtra`, x / y guides included), Alt free, Shift 15° from the last point, label at the mouse = length and angle of the current piece (same angle sign as the line tool), bottom bar = segments, length so far, this segment. Finish: Enter, double-click (the double-click's first click sets the last point; a click within 3 px of the last point is ignored), right-click (no menu), Esc, another tool or tab (`setTool` saves a running polyline first); at least 2 points are kept. Backspace, Delete and Ctrl+Z / Undo take the last point back (AutoCAD's PLINE undo); with none left the job is given up. A click within 8 px of the first point closes it (needs 3 points, or 2 with a curve); a new closed one takes the style's fill and text settings, an open one has no fill. Afterwards Select with it selected (like Line). **Continue** (`DT.continueLine`): with one line / arrow / bent line / open polyline selected (Select) or edited (Edit points), a `+` (white circle, blue plus) shows 18 screen px beyond an end while the mouse is within 24 px of that end; a click or drag on it continues with the polyline tool (the end handle of a line still moves the end, so the + sits beside it, not on it). Right-click `Continue line` takes the end nearer to the click. The shape is converted with `DT.toPoly` (exact look; a bent line keeps its curve), reversed when continued from its start (and back afterwards, so the arrowheads stay at their ends), hidden while drawn (`DT.plHide`, the draft shows it), same id and place; clicking its other end closes it. **Join** (`DT.joinLines`, key J, right-click when 2+ lines are selected, last entry of the Combine menu): lines and single-contour open polylines whose ends lie within 4 screen px; chained greedily from the back-most piece in both directions, pieces reversed as needed, the joined point at the end of the chain so far (the other end moves by up to 4 px), smooth where both handles are in line; style, id, place and group of the back-most piece; arrowheads of the pieces at the two outer ends kept, inner ones dropped; ends that meet again close it (straight: 3+ points). Non-touching lines stay, a toast says how many and they are outlined orange for 5 s (`DT.overlay.flash`); other shapes in the selection are ignored; locked: refused. One undo step. **Split** (Edit points right-click): `Split line here` on an inner point (or on an edge: a point is added there first) gives two parts (the second a new object, selected; arrowheads stay at their own ends; a one-piece part becomes a line); on a closed one-contour shape `Open the shape here` opens it at that point (fill and label no longer shown, AI's addition). **Lengths:** `DT.pathLen` (curves flattened to 0.0005 mm), bottom bar for a polyline "Polyline, length …, n segments (this one …)", closed "Outline …, n segments, W × H, area"; hovering a piece of the selected polyline highlights it (`DT.hoverSeg`); several selected: "Total length of n lines" (lines, open polylines and open freehand lines; "Group, total length …" for a group), added after the size when other shapes are selected too; Edit points: length and the piece under the mouse or between two selected neighbours. **L field** of a single open polyline = its length; typing scales it uniformly around its first point (AI's choice over greying it out; H is greyed). |
| Shown style values (round 21b, his request "check if this happens anywhere else") | The style bar and the tool panels show, for each setting, the value of the first selected object that has it, as it is drawn (`DT.drawnStyle(s, k)`, tools.js: the stored value, or the default it is drawn with: no fill, opacity 1, text height 3.5, label colour = `DT.textColorOf`, bump 6, black and white level 0.5, plan lines 0.10, Original colours, no line colour, Auto decimals, no shadow); a value the object does not take or does not show (the fill of a line, an open polyline or an open freehand line, the bumps of a box that is no cloud, shadow colour and distance while it has none) is skipped. Only with nothing selected the style for the next shape is shown. Found and fixed with it: a closed shape made by Join lines or by continuing a line onto its start showed the style's fill though it had none; a line selected before a box hid the box's fill and text height; `top` / `bottom` on the label of a free shape showed `middle` (`DT.valignOf` knew only boxes); an open freehand line showed the fill it stores but does not draw. Copy style copies the same values (`startBrush` uses `DT.drawnStyle`): Auto decimals, Original colours, no line colour, a default text height are copied (before, a missing value was not copied and the target kept its own); a fill that does not show is not (before, an open freehand line drawn with a blue style fill painted the target blue). Not changed (by design, noted): a new text block starts without border and background whatever the line and fill rows show, and lines, dimensions and polylines are drawn in black when the line colour is `none`. |
| Arrays (round 22, his wish "like ARRAY in AutoCAD but simpler and intuitive"; design left to the AI) | js/array.js. **Start:** `Shift+A` (AI's choice: A is the arrow, Shift+A was free and reads "Array"), the last button of `Arrange` (four small squares; one more button, no new group), (round 22 to 24 also right-click → `Array…` / `Edit array…`; removed in round 24b at his wish: "it's in the top bar, it doesn't need to also be in the right click menu"). Any selection except plans (toast: copy a plan with Ctrl+D). With exactly one array selected the same start edits it. **Panel** `#arrayPop` (a `.pop`, not a dialog; draggable by its title, placed at the top right of the canvas, the place kept while the window is open; fields in the Figma look of the style bar). While it is open the tool is `array`: the selection is the originals (dashed frame, no handles), wheel / middle mouse / Space / F move the view, a left click does nothing except picking the centre, other keys and the right-click menu wait, choosing a tool or tab cancels (`setTool` → `DT.array.stop()`), Undo / Redo cancel. Enter (also in a field) = OK, Esc = Cancel (or stops picking). **Rectangular:** `Columns`, `Rows` (original included, default 3 × 1), spacing `X` / `Y` in real size = from one copy to the same point of the next (AutoCAD). Default: the selection's width / height plus a gap of 1, 2 or 5 × 10^n near a quarter of its larger side, rounded up to a multiple of that gap (a 3.595 m wide box: 4.5 m), rows going up (Y up). `Spacing` / `Gap` switch: the fields show the free space between copies instead (negative = overlap). Fields show the size without sign; a direction button beside each (→ / ←, ↑ / ↓) turns it round; typing that makes the value negative (`-10` from 4.5 m, `=-2`) turns it round too. **Polar:** `Count` (default 6), `Angle` to fill (default 360; 360 shares the copies out, `360 / n` apart; less is an arc with a copy at both ends, `angle / (n − 1)`), a direction button counter-clockwise (default, as in AutoCAD) / clockwise (round 22b, his "looks a bit weird": an arc over a centre dot with a filled head, ↶ / ↷; before, a nearly closed circle arrow like a reload icon), `Diameter` (round 22b, his wish) of the circle through the middle of the originals: typing it moves the centre along the line from that middle to the centre (straight below when they coincide), the originals never move; 0 or less does not count; it follows a picked or typed centre (no new data: it is 2 × the distance `cx`, `cy`), centre `X` / `Y` from the zero point or `Pick centre` (snapping, Alt free), default centre below the original at 1.2 × its larger side rounded up to the gap step (a round diameter; the original at the top of a circle of 6), `Turn copies` (default on, `DT.rotateShape` around the centre; off: moved only, `DT.rot` of the middle of the originals). The canvas shows a red cross at the centre and the dashed arc through the middle of the originals. All fields: a click selects the value, `+n` / `-n` / `=n`, units and calculations (`DT.parseEntry`, `DT.calc`), Up / Down count in Columns, Rows, Count. **Limits:** at most 1000 copies and 5000 copied objects (copies × originals); the info line turns red and OK is greyed. Measured on the development PC: 974 copies of a labelled box built in 21 ms per keystroke, drawn in 26 ms, OK 18 ms. **Result:** one group (`group` new, or kept when edited) placed where the top original was (like Ctrl+G): originals, then the copies item by item. Every member has `arr` (item number, 0 = original); the originals keep the settings in `array`. Copies are normal objects: never locked (the original keeps its lock), with labels, shadows, dimension texts, snap points. **Groups (one level):** originals that were in other groups (or only some members of a group) leave them; the array is the only group. Ctrl+G of an array together with other objects makes a plain group (`arr` / `array` removed); Ungroup removes them too (plain copies). Copy / paste and Duplicate of a whole array give another editable array. **Edit array:** `DT.arrayOf(s)` = the group if every member has `arr` and an original holds `array`; the panel opens with the stored settings, the old copies are hidden in the preview; OK removes all copies and builds them again from the originals (so the original's current style goes to all copies, deleted or moved copies come back). The spacing (rectangular) or centre (polar) is measured from the first and last copy when they still form the array (the whole array moved, resized, pasted at another scale, or, for polar, turned); otherwise (for example the original alone moved) the stored values are used, the centre being stored relative to the middle of the originals so it follows them. A count of 1 on an edited array removes its copies (it stays an array). Not done (noted): editing the original's style does not change the copies until Edit array; a rectangular array turned as a whole is laid out along X and Y again by Edit array. |
| Snap points (round 23, his wish "place a point or small cross on an object, group it with that object, and get a snap point there", e.g. the entry of a tank; the look and details left to the AI) | A new shape type `snap` `{ x, y, name }` (data model), so selecting, moving, copying, deleting, locking, grouping (Ctrl+G), X / Y, mirror, turning and resizing with a group, arrays, Undo, saving, tabs and backups work as for other objects. **Tool** `snappt`, key **S** (free; Ctrl+S stays Save), button after the construction lines (icon: the mark on the corner of a shape). One click places a point where it snapped (Alt free); the tool stays (like dimensions); the new point is selected, and Esc keeps it selected (so Shift + click the object and Ctrl+G group them; AI's choice: no automatic grouping with the object under it, which would be wrong on shared corners and plans). **Look** (`DT.SNAP_R` 6 px, `DT.SNAP_COLOR` `#c026d3`, fuchsia: not in his palette, not the red of construction lines or the blue of the selection): a cross in a circle with a white edge, the same size at every zoom, drawn in screen space above the shapes (render.js `drawSnapPts`), its name in 12 px beside it; selected ones blue; no frame or handles (only moved). Screen only: `DT.drawShape` skips it (PNG, PDF), `contentBounds` (Fit, export areas) leaves it out. Click: within its mark (`DT.hit`), so on top of a shape it wins at that spot. **Name:** double-click or right-click → `Name…` (`dlgSnapName`, max 40 characters, empty = none, one undo step); shown beside the mark and in a small dark box above the snap mark while hovering. Bottom bar: "Snap point "Entry"". W, H and the angle are greyed; X / Y move it. **Snapping:** kind `snap` in `DT.snapGeom`; `DT.snapPoint` first looks for a snap point within `STRONG` 12 px (others 8 px), so it wins over a nearer corner; `DT.snapMove` puts the moved objects' snap points first in its list of moving points and prefers any pair with a snap point (moved or target) within 12 px, so a grouped tank drops with its entry onto a pipe end. Everything that snaps uses these (drawing, polylines, dimensions, measuring, Edit points, Resize, Straighten, Pick centre of arrays). The snap mark is a ring around the point (render.js `drawSnap`, kind `snap`). **Polar arrays** (his wish): OK makes a snap point at the centre (no name since round 23b, his wish: "it's clear what it is"), a member of the array group with `arr: -1` (`DT.arrayOf` accepts it), never copied as an item; `Edit array…` hides it in the preview and places it at the new centre keeping its id and name; switching to rectangular removes it; Ungroup deletes it (round 23b, his wish; `DT.ungroupSel` removes selected members with `arr: -1`, one undo step with the ungrouping; grouping the array with other objects keeps it as a plain snap point of the new group). Rectangular arrays get none (AI's choice: the middle of a grid is rarely a connection point; the outer copies already have their own points). Not done: a switch to show / hide snap points (not needed). |
| Space = repeat (round 23, his wish, like AutoCAD) | A short tap on Space (keydown → keyup within 600 ms, no mouse button pressed and no wheel turned while it was down, `spaceUsed`) runs the last tool or command again (ui.js `spaceTap`); holding Space and dragging pans as before. Remembered (`remember(name, run)`): every drawing tool chosen by any way (`DT.setTool` wrapped in ui.js; `REPEAT_TOOLS`: rectangle, rounded, circle, triangle, diamond, cloud, line, polyline, arrow, bent line, freehand, text, dimension, measure, snap point, Edit points, cutting out of a plan; construction line with its kind, line or cross), and the commands `startStraighten`, `startRealSize` (never "also locked"), `startBrush` (Copy style from the selection), `joinLines`, `groupSel`, `ungroupSel`, `mirror(h)`, `combine(op)`, `align(how)`, `distribute(axis)` (wrapped in ui.js, with their argument) and the array (array.js `start` / `edit` call `DT.remember`; repeated as `start(true)`: a new array opens with the settings of the last array made, `lastSet`; Shift+A and the button keep the defaults for the selection). Never Undo / Redo, Delete, files, export, paste, order or lock. The status bar shows "Repeat: Polyline" for 3 s before the tool's hint. Mid-action rules (AI's choices): a polyline being drawn, Edit points and cropping are finished like Enter (AutoCAD's Space = Enter), the status bar says so; halfway through anything else (`DT.midAction()`: a drag, the second click of a shape, a dimension, a measurement, construction line, text editing) and while Copy style, Resize, Straighten, the zero point or calibration wait for clicks, Space does nothing; with the array panel open or a dialog, Space only pans or types. In text, fields and dialogs Space types as always (the keyboard handler returns before it). |
| Export without dimensions (round 24, his wish) | A checkbox `Dimensions` (row `Include`, on by default) in the Export dialog, for PNG and PDF alike: off = no `dim` shape is drawn (nor its shadow) in `renderExport` and `exportPdf` (`p.dims`). Remembered **per drawing** (AI's choice over "per window" or "per browser": a drawing exported for an overview stays so, another one keeps its dimensions, and it survives reloads): `doc.exportDims = false` (missing = on), saved in the `.dtool`, not part of undo, set when the box changes (the drawing becomes unsaved). "Whole drawing" and "Selected shapes" are measured without the dimensions when they are left out (no empty margin where they were; AI's choice, as the brief suggested); "Plan" and "Window" are fixed areas and do not change. The info line adds "Without dimensions." |
| Export window (round 24, his wish) | Before round 24 the areas were whole drawing, plan and selection only. A fourth `Area` choice `Window (drawn on the drawing)` plus a `Draw window…` button under it (both: choosing the option with no window yet starts drawing at once; the button draws a new one any time). The dialog closes with `'window'`, `exportDialog` loops: `DT.drawExportWin()` (tools.js, tool `exwin`) returns a promise of the rectangle or null, then the dialog opens again with `Window` chosen and its size ("Window 10.5 × 3.5 m"). Drawing: two clicks or a drag (like shapes since round 19b), snapping (`SNAP_TOOLS`), Alt free, a blue dashed frame with a light fill and the size at the mouse; wheel, middle mouse and Space move the view; Esc (or any tool / tab change) returns to the dialog without a change; other keys do nothing meanwhile; Space does not repeat; the selection is kept (for "Selected shapes"). Smaller than 4 screen px: a toast, keeps waiting. Exported exactly, no margin: the window is the area (`exportArea('window')`), so the existing clipping cuts shapes and plans at its edge, all paper options work ("Same as area" = the window at true scale). Saved per drawing `doc.exportWin` {x, y, w, h} in world units (not part of undo; the drawing becomes unsaved). **AI's additions:** while the dialog is open, the area of every choice (not only Window) is shown as a blue dashed frame with a white edge on the drawing (`DT.exportFrame`, render.js `exportFrame`; the dialog's grey backdrop dims it a little); the area chosen last is remembered per drawing while the tool is open (`areaOf`, a WeakMap), and a drawing that has a window starts with `Window` (else the plan, else the whole drawing; before, the first export of a window session chose the plan and later ones kept the last choice for all drawings). |
| All of one kind (round 24, his wish; details the AI's) | Right-click menu: after `Copy style` a line, then `Select all dimensions` and `Apply this style to all dimensions` (greyed when there is only one). **Round 30b (his wish):** `Apply this style to all <kind>` is back for every kind except snap points, named for the right-clicked object. **Round 24b (his wish, "like Shape only appears when a shape is selected"):** only when the selection holds a dimension; the style comes from the right-clicked dimension, else the first selected one. Round 24 showed `Select all <kind>` / `Apply this style to all <kind>` for every kind of object (named for the clicked object, none for snap points); that general menu version is gone, the code for every kind stays (`DT.kindOf` is still used by the bottom bar: "4 rectangles selected"). **Round 24c (his answer: "select all and select all of a specific object when it's being selected is a good function"):** the menu on an object ends with a line, `Select all` (Ctrl+A, as on empty canvas) and `Select all <kind>` of the right-clicked object (else the first selected one), for every kind; `Apply this style to all dimensions` stays dimension-only (AI's choice: he asked for the selecting; the style for other kinds works through the normal style bar after `Select all <kind>`). Kinds (`DT.kindOf`, tools.js): each box form on its own (rectangles, rounded rectangles, circles and ellipses, triangles, diamonds, revision clouds), lines, arrows (lines with an arrowhead), bent lines, polylines (open free shapes), free shapes (closed), dimensions, texts, freehand lines, combined shapes, pictures, plans, snap points. Select all (`DT.selectKind`): every object of the kind, also group members (like a Ctrl + click pick) and locked ones; not part of undo. Then the normal style bar, the `A` menu, `Shadow` and the decimals panel change all of them, one undo step per click (already so: `apply` works on the whole selection, also locked). Bottom bar: "4 dimensions selected, W × H" when all selected objects are one kind; ", 1 locked" when only some are locked (it said ", locked"). Apply this style (`DT.styleToKind`): the keys of Copy style (`BRUSH_KEYS`, through `DT.drawnStyle`) onto every other object of the kind, one undo step, and into `DT.style` for the next ones (dimensions: the background goes to `dimFill` / `dimFillOpacity`, never to the box fill); text, points, offset, arrowheads and form are not copied; a toast says how many. |
| Copy style target (round 24b, his report: while Copy style waits for the click he could not see whether the click would hit the object or something below it; "the mouse doesn't change") | While the tool `brush` waits, the object a click would give the style to (`pick`, the same test as the click: topmost, an unfilled box only on its outline) is drawn over in see-through blue (`DT.brushHover`, render.js `drawBrushHover`: a copy of the shape with blue lines 3 screen px thicker than its own, no fill, no label, alpha 0.55, after the shapes; text blocks, pictures and plans as their blue frame) and the pointer is a paint brush (`BRUSH_CURSOR`, tools.js, tip = the click point); elsewhere (nothing, or an object that takes none of the copied keys, such as a snap point) the plain arrow, and a click there ends Copy style as before. Cleared by `setTool`, the click and leaving the canvas. |
| Light and dark mode (round 26, started by the coordinating chat; details the AI's) | A sun / moon button (`#btnTheme`, ui.js) at the top right, left of `?` (so `?` keeps its place at the right edge; the icon shows the mode a click switches to, the tip says what happens). The choice is kept in `localStorage` `dt.theme` (`light` / `dark`); without one the Windows setting (`prefers-color-scheme`) is followed, also when it changes. A small script in the `<head>` of index.html sets `data-theme` on `<html>` before the first paint (no light flash); every window follows a change made in another one (`storage` event); the internal tabs share the page. `<meta name="theme-color">` gets `--app` (the colour of the tab row), for the title bar of an app window. **Tokens:** every interface colour is a CSS custom property on `:root` (light) with a `:root[data-theme="dark"]` override at the top of `css/style.css`; `color-scheme` follows, so scrollbars, select lists, checkboxes and sliders are drawn dark too (`accent-color` = the accent). Icons: their inside (`class="ifill"`, was `fill="#fff"`) and their coloured strokes (`ired`, `igreen`, `ipink`) use tokens; everything else is `currentColor`. The bar under `A` shows the text colour through `--tc` with a thin ring (`--sw-ring`), so white and black are visible in both modes. **Not themed, on purpose:** the canvas (the drawing is made for white paper: palettes, plans and exports are tuned for white), everything drawn on it (selection, handles, snap marks, construction lines, snap points, crop and export frames), the text editor on the canvas, the toast (dark on the white canvas), the freehand example (on paper), the cursors; exports never change (tested: the same PNG pixels and the same canvas pixels in both modes). A dark canvas could be a later option (open item). **The look (round 26b, his feedback on round 26: "Figma … looks much cleaner, much simpler … not a lot of line, not a lot of borders … flat and clean … the hover actions are subtle"; he sent Figma screenshots in both modes and asked for slightly more contrast than Figma, with the guidelines loosened):** flat like Figma's interface, neutral greys (no blue tint). Measured from his screenshots: Figma light panel `#ffffff`, fields and buttons `#f5f5f5`, dividers and the hover frame `#e6e6e6`, text `#1e1e1e`, labels `#7f7f7f`; dark panel `#2c2c2c`, fields `#383838`, hover frame `#444444`, text white, labels about `#bfbfbf`. Ours, each a small step stronger: light bars (top, style, toolbar, status) all `#ffffff`, tab row `#ebebeb`, fields and buttons `#f0f0f0` without a frame (the 1 px border stays, transparent, so nothing changes size), button hover `#e5e5e5`, field hover a faint frame `#d9d9d9`, typing a blue frame, text `#1e1e1e`, muted and field letters `#6b6b6b`, dividers `#e3e3e3`; dark bars `#2c2c2c`, tab row `#1e1e1e`, fields and buttons `#3b3b3b`, hover `#474747` / frame `#555555`, text `#f2f2f2`, muted `#c4c4c4`, letters `#bdbdbd`, dividers `#404040`. Active tools, toggles and chosen buttons: a blue fill (`--sel-bg`, light `#d6e4fc`, dark `#2f4b75`), no frame; the icon or word keeps its normal colour (round 26c, his report: blue on blue looked wrong in dark mode; measured: Lc 62 for the blue icon, Lc 86 for the white one; round 26b had a blue icon `#a9c8ff` / `#1650c8`). Left toolbar: icons straight on the bar, a soft fill under the mouse, the active tool blue (Figma's toolbar). Menus: plain rows, grey under the mouse. Tabs: no frames, the active tab white (light) with a thin outline. Swatches keep a faint edge (`rgba(0,0,0,.18)`, dark `rgba(255,255,255,.24)`), so white and black swatches show in both modes. Greyed groups 40 % light / 50 % dark. The accent stays our blue `#2563eb` (Figma's `#0c8ce9` is lighter; ours matches the selection on the canvas and keeps 5.2:1 white text). Round 26 (replaced): white fields with a soft frame and a 3:1 bottom edge on a greyer style bar, borders on all buttons; he found it less clean. **Levels now (measured, table below):** normal text at least 4.3:1 (light) / 5.2:1 (dark), bar and field text Lc 91-104, field letters Lc 68 / 59 (Figma Lc 61), greyed text Lc 24-55; fields are told apart from the bar by their fill (1.14:1 light, 1.25:1 dark; Figma 1.09 / 1.19) instead of a frame, on purpose: WCAG's 3:1 for field boundaries is not met, his choice of a clean look over the frame. Checked with the round 26 script (every visible text and icon in 21 scenes, both modes): no text under 4.3:1, icons at least 4.7:1. |
| Icons (round 26c, his report: thick lines, blurry next to Figma's sharp icons) | Cause: every icon was drawn on a 20 unit grid with 1.6 thick lines and mostly shown at 16 px, so its lines were 1.28 px wide and fell between screen pixels (measured: a line two pixels wide, mid-grey); toolbar icons at 20 px had 1.6 px lines. Now (ui.js `ICON`) all icons are drawn on a 16 px grid with 1 px lines, like Figma's: straight lines on half pixels (x.5), filled parts on whole pixels; `svg(inner, size, grid)` shows them 1:1 (a bigger `size` only adds a margin, never scales). The left toolbar has its own set on a 20 px grid (`TOOL_ICON`), as large as before. The field icons (radius, angle) are on a 13 px grid, the small arrows on 14. Width buttons: whole pixel widths 1, 2, 3, 4, 6 (were 1, 1.6, 2.6, 4, 6); dash and dot patterns with square ends. Text widths put many buttons at half pixels, which would still smear the lines: `snapIcons` (ui.js) moves each icon of the bars and open menus by the fraction onto whole screen pixels with `position: relative` (a `transform` was drawn blurred, measured), after every change of the bars or a menu (a MutationObserver, not for the status bar and canvas) and on resize; the buttons stay exactly where they were (tested: all 107 button and field positions unchanged). Measured at 100 %: the Align line is one fully dark pixel (was spread over three grey ones). At 150 % (his Windows scaling) a 1 px line is 1.5 screen pixels and cannot be fully sharp (Figma is the same), but it is thinner and cleaner than before. **Clearer meaning (his report: the in-between grey of the Arrange icons, mirror triangles hard to tell apart):** the selected or resulting object is marked, the others are only an outline: order buttons (the marked square in front of / behind the white ones), mirror (the marked shape, the dashed axis, its outlined image), align and distribute (a line and marked bars), combine (the result marked, what is taken away dashed), array (the original marked, the copies outlined). **Round 26d (his feedback: the solid black of round 26c "stands out way too much" in light mode; he sent Figma's Combine menu):** marked = Figma's way, a sharp 1 px outline with a soft grey inside (`class="itone"`, `--icon-tone`: light `#b3b3b3`, dark `#808080`, read from his screenshots: Figma `#b2b2b2` / `#808080`), in both modes; the icons themselves (his words: the mirror and order icons are better than Figma's) kept. Straighten (his wish): only the level line, the first point and the dashed slanted line. Shadows in the Shadow menu stay a see-through grey (they are shadows). |
| Arrowheads (round 27, agreed with him: "filled / open / dot"; one look per shape and the panel's place suggested by the coordinating chat, he accepted) | Per line or open free shape `arrowType`: `'filled'` (missing = filled, the triangle of before), `'open'` (a V of two strokes) or `'dot'` (a round dot); one look for both ends; `Ends` (none, end, both) unchanged and still decides whether there are heads. A hover panel next to the Arrow tool (`#arrowPop`, like the cloud panel: three buttons with an icon and a word, a note below): changes the selected lines and open polylines (also those without heads, so `Ends` shows the chosen look later) and always becomes `DT.style.arrowType`, which every new line, arrow, bent line and polyline gets. Sizes (render.js `lineHead`, `headCut`): the head length `head` = min(half the length, 4 × line width + 1.5 mm) as before; open V: arms 0.85 × head long, half width 0.42 × head, drawn with the line width, round caps and joins, never dashed; its corner sits half a line width back so the outside of the round join touches the end point (measured: the tip at the end point to 0.013 mm), the line stops there; dot: radius 0.32 × head (2.25 mm across at 0.5 mm; the filled triangle is 2.5 mm wide), centred on the end point, the line runs to its centre. Bent lines and polylines point the heads along the curve as before. Dimensions always draw the filled triangle (`arrowHead`). Copy style carries it (`BRUSH_KEYS`), but only from a source that shows heads (`DT.drawnStyle` gives undefined without heads, the round 21b rule). Join lines: the look of the kept head (the end one before the start one), else the back piece's. Edit points, Continue line, Split, arrays and copies keep it (`KEEP` in core.js). Shadows: screen and PNG draw the shape, so the heads cast it; the PDF hard shadow draws the shape again in the shadow colour. The draw extent used to batch shadowed shapes (render.js `render()`) now also counts the heads of open polylines (2 × line width + 1.5 mm, as for lines); `inkPad` (2 × width + 2) already covers a dot (1.28 × width + 0.48). PDF: `pdfvector.js` already knew round caps and joins, dashes off and full arcs; checked by rendering the PDF back. |
| Stepping number fields (round 27, agreed with him; Shift, the array fields, the grid and one undo step per burst suggested by the coordinating chat, he accepted) | Once a field has the focus, Up / Down and the mouse wheel over its box (`label.fld`) change its value; over a field without the focus the wheel does nothing, over the canvas it zooms as before (the canvas listener only hears the canvas). The keyboard handler already ignored keys in text fields, so there is no nudge. ui.js `stepper(el, spec)` (also `DT.ui.stepper` for array.js): `step`, `big` (Shift; default 10 steps), `min`, `max` (values or functions; a step beyond them stops at the limit, from the limit nothing), `pos` (more than 0 only), `list`, `run`, `commit`. A step works from the number the field SHOWS: new = round((shown ± step) × 1e9) / 1e9, so 2.35 m → 3.35 m → exactly 2.35 m again (decimals beyond what the field shows are dropped by the first step, as in Figma). The new number goes into the field as a plain value (`dataset.fresh = '0'`) and the field's own change handler runs (`runLive`): `DT.commit` is swapped for `DT.refresh` meanwhile, and `stepEl` lets `setVal` write the focused field, so it shows the value as formatted. The undo step comes 800 ms after the last step, on blur (Enter, Tab, a click elsewhere) or on a step in another field (`endBurst` → `DT.commit()`; nothing is added when the value is back where it started, because `commit` skips an unchanged snapshot). A field holding a typed entry (`+3`, `4+3`) is worked out first, then stepped. Steps: W, H, R, X, Y and grid spacing 1 unit of the drawing (m, cm, mm); W, H, grid stay more than 0; R from 0 to half the shorter side of the selected rectangles; angle 1°; line width 0.1 mm (Shift 1 mm), 0.05 to 20 mm; text height the next value of `TEXT_HEIGHTS` (Shift the same: the list is short; AI's choice); opacity 5 % (Shift 25 %; AI's choice, 10 × 5 % would jump from 100 to 50), 10 to 100 %; array (`STEPS` in array.js, no undo step: it is the preview) columns, rows, count 1 (at least 1), spacing / gap X and Y 1 unit (not below 0; typing a negative value still turns the direction), angle 1° (1 to 360), diameter 1 unit (more than 0), centre X / Y 1 unit; the old Up / Down of the counts is replaced by the same code. Wheel: one step per event of a mouse (|delta| ≥ 50 or line / page mode), small touchpad amounts add up to 50; Shift + wheel is read from `deltaX` (Windows turns it sideways). The pane's scroll sends one event of −300 for three notches, so it gave one step; a real mouse sends one event per notch. |
| Opacity fields (round 27, agreed with him: only the two opacity sliders; look of round 27b, his wish "like Figma … a new icon … not as unnecessarily long") | `#fillOpacity` and `#picOpacity` are `%` fields. Round 27b, like Figma's opacity field: the icon in front (`.k.opk`, ui.js, 13 px grid like the radius and angle icons: a rounded square outline, 10 px, with a 1 px dot pattern on whole pixels in its lower right half), the value with its sign `100%` in the input (`.pct` 34 px; no unit span), 68 px in all (Figma about 130 px; round 27 had 60 px, the slider's width). So the bars are 8 px longer after Fill: at a few window widths (measured 1280, 1600, 1720 px) one group of the first row moves to the line where `Copy style` already sits; the bar keeps its height, nothing else changes. The `%` is part of the value: the stepper's plain-number test allows it, `DT.parseNum` and `pctOf` ignore it; the other sliders (smoothing, plan lines, black-and-white level) stay. Shown as whole % (`round(value × 100)`); typing `50`, `50 %`, `+10`, `-10`, `=50` and calculations (`DT.parseEntry`, `now` = the value at focus or after the last change), clamped to 10-100 % (the field then shows the clamped value); Up / Down / wheel 5 %. Stored 0.1-1 as before, so files did not change. |
| Typed sizes while drawing (round 28, his wish "like AutoCAD", the design left to the coordinating chat; its suggestions, accepted: the boxes on the shape, not at the cursor or in the top bar) | Like AutoCAD's dynamic input. Only for shapes drawn with two clicks (round 19b, `drawA` in tools.js) and the polyline (`pl`): rectangle, rounded rectangle, ellipse, triangle, diamond, cloud get `W` and `H`; line, arrow and each piece of a polyline `L` and `∠`. Not for dimensions, bent lines, construction lines, freehand, text, and not while dragging (press and drag works as before, with the label at the mouse). **Boxes:** two `div.typein` in `#stage` (index.html), placed by `DT.placeTypeIn` (tools.js) after every frame (render.js `render()` calls it): the width centred 6 px under the bottom edge, the height 6 px beside the side edge towards the mouse, vertically centred; for lines the length beside the middle of the line on its upper side (left of a vertical one), the angle on the other side; kept 4 px inside the canvas. They replaced the size label at the mouse in click mode. Interface tokens, so they follow light and dark (the only things on the canvas that do, on purpose: they are fields of the interface): a `--pop` box with a `--field-hover` frame and the menu shadow, the letter and unit in `--text-4`, the value in `--text`; the box that takes the typing has the blue typing frame (`--accent-line`); a value from the mouse is shown on the `--sel-bg` highlight there (typing replaces it), a typed value semibold with a blinking cursor. The pairs are those of the measured table below (field letters, values, active toggle, typing frame); `pointer-events: none`, so the mouse goes through them. **Keys** (`DT.typeIn.key`, called by ui.js before the tool shortcuts, after dialogs, fields and the array panel): a digit, `.`, `,` or `-` starts a value in the active box; then also `+ * / ( )` and `m`, `c` (units); Tab / Shift+Tab the other box; Enter finishes (`tiEnter`: a box needs both sides more than 1 screen px, else a toast; a polyline places the typed piece and starts the next one, with nothing typed it ends as before); Backspace edits, an empty box gives the mouse back (in a polyline Backspace takes the last point back only when nothing is typed); Esc as before (cancels a shape, finishes a polyline); Space keeps its meaning (pan, repeat, finish a polyline); while any box holds text every other letter is swallowed (no tool switch); before typing, letters switch tools as always; Ctrl / Alt combinations pass. **Values** (`typedVal`): `DT.parseLen` (drawing unit, other units, calculations, a comma), angles `DT.parseAngle`; not `DT.parseEntry` (there is no value before to add to; AI's choice). A value that does not parse yet (`3+`, `-`) leaves the mouse in charge. A typed 0 counts as not typed. **Geometry:** box (`boxEnd`): typed sizes as given, untyped ones from the mouse; signs from the mouse's side of the first point; a negative size grows the other way (AI's addition); Shift with one size typed makes the other the same (square / circle), with none the larger of both as before. Line (`lineEnd`): angle 0° = right, counter-clockwise positive (Y up, like AutoCAD, the measure tool and construction lines); the brief said "the same as the `geoA` field", but the angle field of a line counts clockwise (it shows −30 for a line typed at 30°, up to the right; open question in section 5); a typed angle gives the direction and the mouse the length along it (its projection, at least 0); a typed length takes the mouse's direction (snapped, Shift 15°); a negative length points the other way. The second click uses the typed values too (`typedShape`, `finishDrawA`, one `DT.commit`). **Bar:** `DT.typeIn.size()` gives the size of the shape being drawn (click or drag mode, a polyline piece); ui.js `refresh` shows it in `W` / `H` (`L` for lines) with `gGeo` not greyed and the two fields read-only (`readOnly`, so the stepper skips them); the angle field stays empty. State `ti` (`tiState`): the texts of both boxes, the active one, the last mouse point and Shift; new for a new shape or the next polyline piece (owner = `drawA` or the polyline's last node). |
| Corner radius dots (round 28, his wish "like Figma"; his choices: the dots appear when hovering a selected rectangle, all four corners round together; Shift for whole units and the size rule suggested by the coordinating chat, accepted) | Only in Select, for exactly one selected, unlocked box of kind `rect` or `round` (also one picked inside a group) whose shorter side is at least `RDOT_SIDE` 60 screen px (smaller ones: the `R` field), and only while the mouse is over it (its frame plus 4 px; `rdHover`, cleared when the mouse leaves the canvas) or a dot is dragged. Four dots (`radiusDots`, tools.js; drawn by render.js `drawSelection` through `DT.radiusHandles()`: white, blue 1.5 px ring, radius 4 px, after the handles) at the centre of each corner's arc like Figma, that is `DT.cornerR` × zoom in from both edges, at least `RDOT_IN` 12 px and at most half the shorter side minus 10 px (the four never meet); in the shape's own coordinates, so they turn with it. With 60 px they stay at least 14 px from the corner and edge handles (the handles are tested first). Hover: the resize cursor along that corner's diagonal (turned with the shape) and the tip "Corner radius" at the mouse. Drag mode `radius`: the radius changes by how far the mouse goes in from where it was pressed (`cornerIn`: the mean of both directions in the shape's coordinates; no jump at the press), starting from the drawn radius (`DT.cornerR`, so an old rounded rectangle without `radius` starts at its 0.2 rounding); never below 0, never above half the shorter side; under 0.5 screen px = 0. More than 0: `kind 'round'` with `radius`; 0: `kind 'rect'`, `radius` removed (as the `R` field). Shift (also held on the press): rounded to whole units of the drawing (`mmPerUnit / UNITS[unit]`), then the limit. The `R` field follows live (`DT.refresh`), the label at the mouse shows `R 1.7 m`; the release is one undo step (`DT.commit`; a click without a move adds none). Shrinking the box later shrinks only the drawn radius (`DT.cornerR`), the stored one stays and comes back when the box grows (as before). Locked boxes, ellipses and other forms, several selected objects, other tools: no dots. |
| Hover panels in one step (round 29, his report: after picking a bump size he still had to click the cloud tool before he could draw) | Picking an option in a hover panel of the left toolbar (cloud bump size, arrowhead, freehand smoothing, dimension decimals) with **no matching object selected** also takes that tool (ui.js `panelTool(tool, matching)`, called before `apply`, only when the tool is not already active), so the next click or drag on the canvas draws with it; the option becomes the style of the next ones as before. With **matching objects selected** (clouds, lines / open polylines, freehand lines, dimensions) the option changes them and the tool stays (Select), as before (AI's choice: so several sizes can be tried on the same object, and the selection is not lost; the option also becomes the style of the next ones). With other objects selected (e.g. a rectangle and a bump size) the tool is taken and the selection goes. The smoothing slider takes the tool on its first movement. Construction lines: `Line` / `Cross` already took the tool (round 19); `Delete all` is a command and does not. |
| Circle and oval (round 30, his wish: drawing a circle meant typing both sizes or remembering Shift; his choice: a circle from the centre with the diameter as its one typed size; panel, keys and Shift suggested by the coordinating chat, accepted) | The tool `ellipse` has two ways, `DT.ellipseMode` `'circle'` / `'oval'` (tools.js; default circle; `localStorage` `dt.ellipse`; `DT.setEllipseMode(k)` stores it and takes the tool, like `setXlineKind`). **Panel** `#ellipsePop` on hover next to the tool button (like the construction line panel: `Circle` / `Oval` with icons and a note; a pick takes the tool). The **toolbar button** shows the way chosen last (`TOOL_ICON.circle`: a circle r 6.5 with a 2 px centre dot; `TOOL_ICON.oval`: an ellipse whose four extremes lie on half pixels) and its tip says it (ui.js `showEllBtn`, from `refresh`). **Keys** C = Circle, O = Oval (before, both were `'ellipse'` in `TOOL_KEYS`). **Circle:** the first click (or press) is the centre, snapped; the second point (click, or the release of a drag) lies on the circle, snapped, so a circle can be pulled from one corner through another (tested: radius = the diagonal to 1e-12); always a perfect circle (`circleShape` in tools.js: w = h = 2 × distance). While drawing, a small blue cross at the centre and a dashed blue radius to the mouse (`DT.overlay.circ`, render.js `drawOverlay`; screen only). Typed size: ONE box, `Ø` (`tiKind` `'circle'`), centred under the circle; Tab stays in it; Enter finishes (without a size: a toast "Type the diameter, or move the mouse to the edge of the circle."); with a typed diameter the centre stays at the click and the mouse only turns the dashed radius. Dragging shows `Ø 4.357 m` at the mouse. **Shift (the suggestion; the AI's form):** while moving or dragging, that one shape is a free oval from the centre (the mouse is a corner of its frame: w = 2 |dx|, h = 2 |dy|); the box then shows `W × H` without the `Ø`, and a typed diameter still gives a circle. **Oval:** the old behaviour (corner to corner, W / H boxes, Shift = circle). **Stored:** the same `box` of kind `ellipse` (no new data; old drawings and files unchanged). Space = repeat remembers the way (`Circle` / `Oval`, like the construction line kind). **Proportion lock (round 30c, his wish):** every circle of the Circle tool and every box form made square / round by Shift (drag or clicks) starts with `lockAspect` on; Shift's free oval, plain shapes and two different typed sizes do not. User-visible names: the Shape submenu `Circle / oval`, `Select all circles and ovals`. |
| Copy style icon (round 30) | `ICON.brush`, a paint roller on the 16 px grid: the roller `rect` at 2.5 / 2.5, 9 × 4, `rx 1`, in `itone` (grey inside: the style it carries), the arm `M11.5 4.5h2v4h-5v2`, the handle a 2 × 4 `ifill` rect at 7.5 / 10.5; all on half pixels. `#btnBrush` is a `button.ico` with the icon and its word, like `Resize`. Checked enlarged at 100 % and 150 % in both modes (headless Edge, `--force-device-scale-factor`): sharp 1 px lines at 100 %. The right-click menu stays text only (no entry there has an icon). There is no "Paste style" (Copy style waits for the click on the target). |
| Pipes (round 31, agreed with him in the coordinating chat: two outlines plus a centre line, standard editable values, one bend per pipe, an optional label; the key I, the right-click override of one corner, `Make pipe` and Edit points suggested by the chat, accepted; the rest the AI's choices) | **No new shape type:** a pipe is an open polyline (`poly`, one contour) with a record `pipe: { dn, od, bend, r, label }` (od and r in real mm), so moving, copies, arrays, mirror, Edit points, undo, tabs and backups work unchanged; `DT.isPipe`. Older copies of the tool show it as a plain polyline. **Geometry** (pipe.js `DT.pipeGeom`): the points are the corners of the centre line (handles ignored); each inner corner gets a tangent arc of radius r / mmPerUnit (a corner's own `pb: { bend, r }` on its node wins); the tangent length t = R tan(turn / 2); a straight piece shorter than the t of its two ends makes both bends smaller by the same factor (R × f) and marks both corners; a pipe turning back on itself (turn > 179.9°) gets a sharp corner, marked; an inside radius below half the diameter (R < Ø / 2) gets a sharp inner corner, marked. Outlines: the centre line offset by ± Ø / 2 (arcs concentric, R ∓ Ø / 2), joined into one closed outline with straight lines across both ends (AI's choice: reads as a pipe piece, a fill fills it); line colour, width and line type from the style bar; a fill between the outlines (`fill`, `fillOpacity`; new pipes take the style's fill). Centre line (round 31b, his wish): a screen helper like snap points, `DT.SNAP_COLOR`, 1 screen px, dash-dot 12 / 3 / 2 / 3 screen px, 6 px beyond both ends; drawn only while render.js draws the screen (`onScreen`, set around `DT.drawShape` in `flush`), so never in PNG, PDF, shadow pictures or the Copy style preview; it still snaps (it was half the line width in the line colour, dash-dot in paper mm, exported, in round 31). Red rings (screen only, render.js `drawPipeMarks`) on marked corners; never in exports. **Label** (AI's choices): `pipe.dn`, centred on the longest straight piece, upright, beside the pipe on the side that is up on the paper, in the pipe's own text style (`textH`, `textColor`, `bold`, `italic`, `underline`, set from the style when drawn, changed by the style bar); part of the bounds and clickable. **Tool** `pipe` = the polyline job of tools.js with `pl.pipe` (makePline makes the pipe; it never closes on its first point; a 2-point pipe stays a pipe, `polyTidy` skips pipes); key I (free before), `REPEAT_TOOLS`, Enter / Esc / Space finish like the polyline. Continuing from the `+` or right-click `Continue pipe` draws on with the Pipe tool; `Join lines` leaves pipes out (`joinable`). **Panel** `#pipePop` (like the cloud panel, round 29 one step): size buttons (numbers, 5 per row), bend buttons with their radius for that size, `Label` toggle, `Edit table…`; with pipes selected it changes them (`DT.setPipe`: new od and r from the table, corners keep their places, a corner's own bend keeps its type with the new size's radius), always also the choice for the next pipes (`DT.pipeStyle`, `localStorage` `dt.pipe`, default DN250 / 3D / no label). **Corner override:** right-click on a corner or its bend (`DT.pipeCornerAt`, 8 px) → `Bend at this corner ▸` with each bend type and its radius, the pipe's own marked `like the pipe` (choosing it removes the override); Edit points' corner menu has the same entries instead of `Make smooth` (a double-click on a pipe point only says so). **Table** (`DT.pipeTable`, `localStorage` `dt.pipeTable`; `DT.pipeStandard()`): rows `{ dn, od, r: { <bend>: radius } }`, `bends` (names); a missing radius uses the name (`nD` = n / 2 × Ø). Window `#dlgPipes`: every value editable, sizes and bend types renamed, added, removed (at least one of each), `Standard values`; OK keeps it for the next pipes. Pipes drawn keep their stored values until their size or bend is picked again (so a drawing looks the same on another PC). **Standard values** (AI's research; the coordinating chat asked to prefer the norm over his numbers): outside Ø EN 10220 series 1; centre-line radii EN 10253-2 as reproduced by Zickwolff (zickwolff.de, "Steel elbow EN 10253-2: dimensions", edition DIN EN 10253-2:2026-07); his DN250 numbers (3D 381, 5D 650) agree. Not in that table, estimated: DN450 5D 1105 (between DN400 970 and DN500 1245) and DN600 2D 610 (2D = 25.4 mm per inch of size). **Other:** the length (`DT.pathLen`) is along the centre line with the bends; the `L` field scales the corners around the first point in up to 8 steps until the length fits (the bends keep their radius); snapping: centre-line points (ends and corners), the four outline end corners, the outlines (closed) and the centre line as pieces; hit test: the whole pipe body and the label; Copy style carries line, fill and text style, not the size; `DT.kindOf` `pipe` ("pipes"); `Make pipe` (lines and open one-contour polylines, several at once) keeps line colour, width, type, group, shadow and drops curves and arrowheads. PDF: pdfvector.js `arc` now honours the anticlockwise flag. |
| Hand pointer for moving the view (round 29c, his report: "a greenish or neon green hand" when moving the view, with the Move view tool or Space; "did you design that?") | Cause: the canvas used the browser's own `grab` / `grabbing` pointers. His Windows has a pointer colour saved in its accessibility settings (`HKCU\Software\Microsoft\Accessibility` `CursorColor` = lime `#BFFF00`), and Edge's hand took that colour while the system arrow, cross and resize pointers stayed white. Now our own pointers (tools.js `handCursor`, `DT.PAN_CURSOR` open hand, `DT.PAN_DRAG_CURSOR` closed hand; SVG data URLs like the turning and brush pointers, 24 px, hot spot in the middle, fallback `default`, never the browser's hand): white inside, a dark `#111` edge, short lines between the fingers, like Figma's hand. Used for the Move view tool (H), held Space, and dragging with either of them or the middle mouse button. Nothing in the code may use `grab` / `grabbing` again. |
| Clipboard | Ctrl+C/X/V use the browser's copy/cut/paste events, not the keydown: only then can Ctrl+V read a screenshot, and Ctrl+C replaces an old screenshot on the system clipboard (otherwise the next Ctrl+V would paste that instead of the copied shapes). Shapes go on the clipboard in an own format `application/x-drafting-tool` (JSON with shapes, images, scale), plus a short text for other programs. |

**Measured contrast levels (round 26b).** APCA Lc (absolute value; APCA-W3 0.1.9) and WCAG 2 ratio of the key pairs, in the flat look of round 26b. Keep about these levels when colours change: change the tokens at the top of `css/style.css` and measure again (section 10). For comparison, Figma (from his screenshots): field fill against the panel 1.09:1 light / 1.19:1 dark, hover frame 1.25 / 1.43:1, field labels Lc 61 (3.7:1 light, 6.4:1 dark).

| Pair | Light | Dark |
|---|---|---|
| Text on the bars | Lc 104, 16.7:1 | Lc 95, 12.5:1 |
| Value in a number field | Lc 95, 14.6:1 | Lc 91, 10.0:1 |
| Field letter / unit (W, mm) | Lc 68, 4.7:1 | Lc 59, 6.0:1 |
| Group word, status bar | Lc 77, 5.3:1 | Lc 67, 8.0:1 |
| Secondary text (menu notes, dialog labels) | Lc 89, 8.5:1 | Lc 74, 9.1:1 |
| Active tool / toggle (icon in its normal colour on the blue fill, round 26c) | Lc 87, 13.0:1 | Lc 86, 7.9:1 |
| Primary button (OK, Export) | Lc 80, 5.2:1 | Lc 80, 5.2:1 |
| Greyed group / disabled button text | Lc 53, 2.8:1 | Lc 41, 4.7:1 |
| Field / button fill against the bar | Lc 0, 1.14:1 | Lc 0, 1.25:1 |
| Field frame on hover against the bar | Lc 20, 1.41:1 | Lc 12, 1.87:1 |
| Button fill on hover against the bar | Lc 13, 1.26:1 | Lc 0, 1.50:1 |
| Divider lines against the bar | Lc 14, 1.28:1 | Lc 0, 1.35:1 |
| Typing frame / focus ring against the bar | Lc 75, 5.2:1 | Lc 42, 4.8:1 |
| Icons on buttons | Lc 95, 14.6:1 | Lc 91, 10.0:1 |

Round 26 had, light: field letters Lc 78, a 3.3:1 bottom edge on every field, 1.6:1 button borders (before round 26: field letters Lc 42 / 2.3:1, field box 1.07:1).

---

## 4. Current features

**Tools** (left toolbar, keyboard key in brackets)
- Select (V), Edit points (E, round 20: under Select; also Enter or the right-click menu), Move view (H or hold Space, or middle mouse button)
- Rectangle (R), rounded rectangle, circle (C, round 30: from the centre, one typed size Ø) or oval (O, corner to corner; Circle / Oval panel on hover, the button shows the last choice), triangle, diamond, revision cloud (K, round 18;
  bump size panel on hover: small / medium / large; round 29: picking a size also takes the tool, new icon with smaller bumps)
- Line (L), polyline (Shift+L, round 21: point after point, one object; continue it later from the `+` at an end, join lines with J, split in Edit points), arrow (A; round 27: arrowhead panel on hover: filled / open / dot; round 29: picking one with no line selected takes the tool), bent line / bow (B), freehand line (P)
- Pipe (I, round 31): the corners of the centre line point after point; bends by themselves (radius on the centre line), two outlines at the real outside diameter, dash-dot centre line (31b: snap-point pink, screen only), optional fill and label (`DN250`); panel on hover: size DN15 to DN600, bends 2D / 3D / 5D, label, `Edit table…`; another bend for one corner (right-click), `Make pipe` from lines and polylines, red rings where a bend does not fit
- Text (T)
- Dimension (D), measure (M)
- Construction lines (X, round 19): endless helper lines, `Line` (two points) or `Cross` (one point:
  horizontal + vertical), panel on hover with `Delete all` (Shift+X)
- Snap point (S, round 23): a point of his own that everything snaps to first, grouped with an object (Ctrl+G), optional name (double-click); screen only
- Space (short tap, round 23): repeat the last tool or command; held + drag still pans
- Cut a piece out of a plan (scissors, no key; disabled without a plan)
- Internal tools without a button: `calibrate` (from the scale dialog), `brush` (Copy style),
  `realsize` (from the Resize button), `crop` (Crop button or double-click on a picture),
  `straighten` (Straighten button), `origin` (Set zero point); `setTool` keeps the selection for
  `realsize`, `straighten`, `crop` and `origin`

After drawing a rectangle, ellipse, triangle, diamond, cloud, line, arrow or text, the tool switches back to
Select with the new shape selected. Freehand, dimension, measure and construction lines stay active for the next one.
Shapes and lines: drag, or click the first corner / start and click again for the opposite corner / end
(round 19b; the single click no longer places a default size). Shift: square/circle, 15° steps.
Round 28: after the first click two boxes on the shape show its size (W / H, or length / angle for lines, arrows and each polyline piece); typing a number fills the first one, Tab the other, Enter finishes; typed sizes stay, the mouse gives the rest and the direction; the `W` / `H` fields of the bar show the size while drawing.

**Style bar** (always visible; applies to the selection and becomes the style for the next shape)
- `Shadow` menu (round 18): none, soft, hard, glow; colour; distance small / medium / large
- Line colour, fill colour (each row: none, 12 places of the palette, one own colour + picker; round 20: a right-click on a place edits it, `Reset to default colours`; round 25: two palettes, the shape palette for Line, Fill and Shadow, the text palette for the text colour and the line colour of pictures and plans, each with its own places and own colour), fill opacity field in % (round 27; was a slider)
- Number fields (round 27): once clicked, Up / Down and the mouse wheel step the value (1 unit, 1°, 0.1 mm, the text size list, 5 %; Shift 10 times; one undo step per burst), also in the array panel and the grid spacing
- Line width (5 presets + typed value in mm), line style (solid, dashed, dotted)
- Arrowheads for lines (none, end, both); their look (filled, open V, dot) in the panel next to the Arrow tool (round 27)
- Text menu behind `A`: bold, italic, underline, align left/centre/right, top/middle/bottom (labels in
  shapes), text colour; text height in mm (typed value + ISO preset list)
- Size fields W/H (or L for lines and dimensions) and angle, in real units; proportion lock (the chain link after H since round 29: Tab goes W → H → R; the link has `tabindex=-1`); `+n` / `-n`
  add or take away, `=-n` exact negative (round 17)
- `R` field (round 17e): corner radius of rectangles; number fields look like Figma's (round 17e); round 28: or drag one of the four dots that a selected rectangle shows under the mouse (like Figma; all corners together, Shift whole units)
- `Position` group (round 17, order of round 17c): X, Y (position of the selection from the zero point,
  Y up; typing moves it), angle, Lock
- `Straighten` button next to Resize in the third row (round 17): two points, the selection turns around the first one
  until that line is horizontal or vertical (also locked plans and pictures)
- Arrange: four order buttons (very back, one back, one forward, very front), mirror left-right and
  top-bottom, Lock, Group, Ungroup, Align menu (6 alignments, 2 distributions), Combine menu
  (unite, minus front, intersect, exclude, divide), Array (round 22, Shift+A: rectangular or polar
  copies with a live preview; Edit array later); Copy style
- Size fields for several shapes or a group show and change their common size
- `Resize` menu at the start of the third row: "With two points…" (any selection: resize to a known length) and
  "Plan scale…" (one PDF plan, also locked: type its scale 1:N)
- `Picture / plan` group, active while a picture or plan is selected: Crop, Reset crop, White
  see-through (pictures only), Colours menu (Original, Grey, Black and white + slider, Invert, Line
  colour row (round 19); for PDF plans also the Plan lines slider), transparency field in % (round 27; fades a plan
  towards white)
- Mouse pointer over handles: double arrows along the resize direction (turned with the shape), a
  round-arrow cursor (own SVG) on turning handles, crosshair on line and dimension ends

**Top bar extras:** light / dark switch (round 26, sun / moon left of `?`), `Snap` toggle, `Grid` toggle with spacing field (real size, saved in the drawing;
since round 17 through the zero point), `Axes` toggle (red X / green Y axis through the zero point,
screen only) and the cross button "Set zero point" (round 17)

**Coordinates** (round 17): zero point per drawing (first plan or picture of an empty drawing: its
bottom-left corner), Y up, mouse position in the bottom bar, X/Y fields

**Shapes**
- Boxes: move, 8 resize handles (also when rotated), rotate handle, label inside (double-click)
- Text blocks: multi-line, with optional background (fill) and border (line)
- Lines/arrows: drag end points
- Bent lines (round 16): a line with `bend` is a circular arc; drawn with the bow tool (both ends, then
  the bend follows the mouse, click); a dot in the middle bends it (near straight = straight), ends
  keep the form (bend scales with the chord); arrowheads along the curve; snap points ends, middle,
  centre; `L` field = length along the curve
- Bottom bar (round 16): length (arcs: along the curve, radius, distance of the ends), size, and the
  area of closed shapes in unit² (several: added up); round 21: length and segments of a polyline, the
  segment under the mouse, the total length of several selected lines
- Dimensions: the one just placed is selected while the tool stays active (round 17), so Ctrl+C/D work
- Dimensions: decimal places (Auto, 0-3) in a panel next to the dimension tool (round 16), like the
  freehand smoothing panel
- Freehand lines: adjustable smoothing (0–10, default 5, also changeable afterwards) in a small panel
  next to the freehand button with a live example line. The panel shows only while the mouse rests
  on the button or the panel; with a freehand line selected it changes that line;
  closed when ending at the start (then fillable); resize and rotate handles
- Dimensions: two measured points + sideways offset of the dimension line; own text with `<>` for the
  length, several lines, lines after the `<>` line below the dimension line; fill = background behind
  the text (above and below separately); drag end points or the middle dot
- Edit points (round 20): select, move, add, remove the points of shapes and lines; smooth points with handles (double-click); shapes become free shapes with exactly their look on their first change
- Free shapes (round 20): like freehand lines (handles on the straight frame, no angle field), plus a label when closed and arrowheads when open
- Combined shapes (results of Combine): any outline with holes; line, fill, width, dash; resize and
  rotate handles on the bounding box like freehand lines; no label
- Several selected shapes or a group: one frame with 8 resize handles and a rotate handle (Shift =
  keep proportions / 15° steps); text keeps its size

**Pictures and real size** (round 6)
- Ctrl+V with an image on the system clipboard (screenshot) inserts a picture in the middle of the
  view at screen size. Otherwise Ctrl+V pastes copied shapes (also from another tab).
- Pictures: move, 8 resize handles (proportions locked by default), rotate, size and angle fields,
  group, align, front/back, copy/paste, duplicate, delete, undo; the whole area can be grabbed;
  frame corners, edge middles, centre and edges are snap targets; saved; in PNG/PDF export.
- Crop mode (Crop button or double-click): handles move the crop edges over the fixed image, a drag
  on the picture moves the crop frame, the cut-away parts show at 30 %; Enter/Esc/click outside or
  double-click ends it. Reset crop. Edges snap.
- White see-through (near-white transparent, light edges partly, with the white taken out of their
  colour), picture transparency 10–100 %.
- Resize (to a known length): works on any selection; two clicks (snapping, Shift 15°, zoom/pan in between, dashed red
  preview with the current length), dialog with the real length and unit, scales the selection
  uniformly around the first point; one undo step; Esc cancels and keeps the selection.
- Cut out of a plan: drag a frame over a plan (the selected one, else the top one under the middle
  of the frame); it becomes a picture at the same place and real size (turned and mirrored like the
  plan). PDF: drawn again at 600 DPI on paper (at least twice the screen sharpness, at most 12
  megapixels). Picture plan: its own pixels, frame aligned to them.
- Pasting copies from a drawing with another scale keeps their real size; copies that would land
  outside the view (from another drawing) go to the middle of the view.

**Snapping and grid**
- Snaps to corners, edge middles, centres, line and dimension end points, open freehand ends, real
  corners of combined shapes, the outlines of shapes and the page frame (marks in pink); else x and y
  separately in line with such points (dashed guide line); else to the grid if shown
- Construction lines (round 19): their first points (round 19b: only that one), the lines, and their crossings with each other
  and with shape outlines in view
- Snap points (round 23): stronger than all other points (12 px instead of 8, and first); a moved object snaps by its own snap points too; a ring mark with the point's name
- Used by: shape and line drawing, text placement, dimension points, measure, calibration, end point
  and handle dragging, moving (points of the moved shapes snap to points of others, then guides, then
  the grid via the top left corner of the selection). Not for freehand drawing and rotation.
- Hover with a drawing tool shows where the first point would snap

**Plans and scale** (round 14)
- `Import` in the top bar: a PDF page (page choice for multi-page PDFs) or a picture (96 DPI) becomes a
  plan; a PDF dropped on the tool too. Any number of plans; locked when imported; always below
  everything else; move, turn, resize, crop, mirror, fade, colours, copy/paste (the file is stored
  once), delete with undo, like pictures.
- After importing: "Scale of this plan" (typed 1:N, two points on the plan, or later); later again
  through Resize > Plan scale…
- Plan lines: every line of a PDF plan at least `lineW` mm on paper (default 0.10), the same at every
  zoom and in exports
- Drawing scale typed as 1:N or calibrated by clicking two points and typing the real distance; it
  scales everything together
- Sharp plans at any zoom without waiting while panning, also with several plans in view (section 9)
- Pictures dropped on the tool become picture objects at the drop point
- Lock: locked objects keep their place (see Decisions)

**Right-click menu** (round 18): Cut, Copy, Paste (at the mouse), Duplicate, `Array…` / `Edit array…` (round 22), Delete, `Shape ▸` (the six box
forms; replaced the Shape group of the style bar), Copy style; on empty canvas Paste, Select all; round 20
`Edit points`; round 21 `Continue line` (on a line or open polyline) and `Join lines` (2+ lines selected); round 24
`Select all dimensions` and `Apply this style to all dimensions` (round 24b: only with a dimension selected); round 24b: `Array…` / `Edit array…` removed (Array button, Shift+A)

**Editing and view**
- Multi-select (Shift+click, marquee; both take whole groups), copy/cut/paste (pasted groups get
  a new group id), duplicate, delete, nudge with arrow keys (Shift = 10 px), bring to front/back,
  select all, undo/redo (200 steps)
- Mouse wheel zoom at the cursor, Fit (F), zoom display in % of paper size

**Files and export**
- Tabs (round 14): several drawings in one window, each with its own undo, scale, view and file; round 29: Obsidian-like look, the open tab flows into the top bar
- New, Open (each in a new tab), Save (Ctrl+S saves again to the same file), Save as; drag and drop of `.dtool`, PDF or image
- After the one-time `Setup.cmd`: double-click on a `.dtool` in Explorer opens it (own blue icon),
  Greenshot's menu entry "Drafting tool" opens a screenshot as a picture in a new drawing (rounds 9, 10)
- Warning when closing a tab or the window with unsaved changes
- Crash backup in the browser, offered for restore on the next start
- Export PNG (DPI or pixel width, optional transparent background) or PDF (same size as the area =
  true scale, or A4–A0 fitted or at true scale); area = whole drawing, a plan (selected, or the one
  filling most of the view; exactly the plan, edge to edge, round 19), selection, or a window drawn on the drawing
  (round 24: exactly that part, saved with the drawing); `Dimensions` box to leave all dimensions out (round 24, saved
  per drawing); the area shows as a dashed frame while the dialog is open.
  PDF: shapes and text as vectors, plan as a picture underneath

**Keyboard** (also in the `?` dialog): V, E, H, R, C/O, K, L, A, B, P, T, D, M, X, S (snap point, round 23) tools; Space tap = repeat the last tool or command (round 23); Shift+L polyline (Enter / double-click / right-click / Esc finish, Backspace or Ctrl+Z last point back); J join lines; Shift+A array (round 22; in its panel Enter OK, Esc cancel); Enter on a selected shape = Edit points; in Edit points: Delete removes points, Ctrl+A all points, Esc / Enter finish, double-click a point corner / smooth; Shift+X deletes all construction lines; F fit; Esc back to Select;
Delete/Backspace; arrows nudge (in a focused number field Up / Down step its value, round 27); PageUp/PageDown one step forward/back, Home/End to the very front/back; Ctrl+Z / Ctrl+Y or Ctrl+Shift+Z;
Ctrl+C/V/X/D/A; Ctrl+S, Ctrl+Shift+S, Ctrl+O, Ctrl+E; Ctrl+G group, Ctrl+Shift+G ungroup;
Ctrl+click one shape in a group; Shift+H / Shift+V mirror; Alt while drawing/dragging = no snapping; Enter finishes text,
Shift+Enter new line; Ctrl+V with a screenshot pastes a picture; double-click a picture = crop;
Enter/Esc end cropping; Esc cancels Resize, Straighten and Set zero point; Enter in a dialog = OK;
right-click = menu, Esc closes it.

---

## 5. Open items

### Waiting for the user's feedback
- Round 31 (Pipe tool): built and tested by the AI. Ask: does drawing a pipe run feel right (I, click the corners, Enter)? Do the pipes look right on his plans (outline width, the pink centre line on the screen (31b), the lines across the ends, the fill), on screen, in PNG and in the PDF? Are the standard values right for his work (DN250: 2D 254, 3D 381, 5D 650 mm; please check DN450 5D 1105 and DN600 2D 610, which are estimates), and are 2D / 3D / 5D the names he uses? Is the panel clear (sizes as numbers, the radius under each bend)? Is the label where he wants it (above the longest straight piece; or inside the pipe, at every piece, with the bend)? Is the red ring clear for a bend that does not fit? AI's choices not asked: a pipe is a polyline with pipe data (older copies of the tool show it as a polyline); straight lines across both ends; the centre line runs a little beyond the ends; a too short piece gets smaller bends at both ends; new pipes take the style's fill; the panel also changes the choice for the next pipes; the table is per PC and browser (like the colour palettes), each pipe keeps its own values; `Make pipe` straightens curves; mirror and the size handles scale the corners, not the diameter.
- Round 30d (Shift keeps snapping along its direction, guide × outline, crossings): ask whether pulling a line straight onto an object now works as he wanted in his real plans, also in Edit points; whether the square-with-X mark for crossings is clear; whether anything snaps where he does not want it (AI's choices: a point on the line wins over an outline crossing, which wins over "level with a point"; reach 8 px, the guide crossing 16 px; no switch per snap kind). Possible next, only if he asks: perpendicular, and Shift while moving whole shapes stopping on outlines.
- Round 30b (cloud icon in `Shape ▸`, `Apply this style to all <kind>` for every kind): his own wishes. Round 30c (proportion lock on for circles and Shift squares; his question, the AI's advice, his "Yes, build it"): ask whether it feels right, or whether stretching a circle now needs the chain link too often. The cost he was told about: dragging a side handle keeps the shape square / round until the chain link is clicked off; a locked square turned into another form through `Shape ▸` stays locked. AI's choices of 30b: snap points get no `Apply this style` entry (no style); the entry is greyed when there is only one of the kind; it uses the right-clicked object, else the first selected one.
- Round 30 (circle from the centre, Circle / Oval panel, C and O, paint roller on Copy style): built and tested by the AI. Ask: does drawing a circle now feel easy (C, click the centre, type the diameter, Enter; or click a point on the circle)? Is the dashed radius with the centre cross helpful? Is the paint roller clear for Copy style? AI's choices not asked: Circle is the default way until he picks Oval; Shift in Circle mode gives an oval from the centre (the box then shows W × H, a typed Ø still gives a circle); the toolbar button's circle icon has a centre dot (it is drawn from there); the right-click menu keeps `Copy style` without an icon (no menu entry has one); the Shape submenu and the kind names say "oval" instead of "ellipse". Buttons still without an icon (noted, not changed): top bar `New`, `Open`, `Save`, `Save as`, `Import`, `Export`, `Fit`, `Scale 1:100`, `?`; style bar `Reset crop`; all entries of the right-click menu except the forms in `Shape ▸`; the dialog buttons. There is no `Paste style` button or entry.
- Round 29d and 29e (unit menu and the dialog dropdowns like the other menus): ask whether they now fit, and whether the Export dialog still reads well (AI's choice: the list opens under the button, or above it when there is no room).
- Round 29c (own hand pointer for moving the view): ask whether the hand looks right on his screen at 150 % and is no longer green. If other pointers look odd too (the cross while drawing, the arrows on handles), they are Windows' own and follow his pointer settings (Settings → Accessibility → Mouse pointer and touch).
- Round 29 and 29b (tabs like Obsidian, chain link after H, cloud icon, hover panels in one step; 29b: the tab curves always shown): built and tested by the AI. Ask: do the tabs look like his screenshot in both modes (the open tab flowing into the bar, the small curves at its foot, the thin lines between the others)? Is the chain link easy to find after H? Is the new cloud icon clear (four bumps across, three down)? Does the one-step panel feel right? AI's choices not asked: with a matching object selected the panel still only changes it and keeps Select (so he can try sizes on it); with another kind of object selected the panel takes the tool and the selection goes; the chain link is no Tab stop (Tab W → H → R); the tab feet and the hover pill (Obsidian has both; the screenshot does not show a hover).
- Round 28 (typed sizes while drawing, corner radius dots): built and tested by the AI. Ask: does typing a size feel natural (click, type, Tab, type, Enter, no click into a box)? Are the boxes where his eyes are (width under the shape, height beside it, length and angle on both sides of a line), and readable on his plans in both modes? **Open question (a conflict in the brief):** the typed angle counts counter-clockwise (0° right, 90° up, like AutoCAD and the measure tool), but the angle field in the bar counts a line's angle clockwise (it shows −30 for that line, and the polyline label of round 21 did the same); should the bar's angle field for lines change to counter-clockwise too (boxes keep `rot` clockwise)? Corner dots: are they easy to find and grab, is 60 px the right size limit, is Shift = whole units right? AI's choices not asked: typing only starts with a digit, `.`, `,` or `-` (letters before that still switch tools; once a value is typed, letters only go in as the units `m` / `cm` or are ignored); no `+30` / `=30` meaning (`DT.parseEntry`: nothing to add to); a negative size grows to the other side; a typed 0 counts as not typed; with only the angle typed the mouse gives the length along that direction; with only one size and Shift the other gets the same; Enter with one side still 0 waits with a toast; Space does not go into the boxes (it keeps panning / repeating / finishing a polyline); the boxes only in click mode (dragging shows the label as before); the W / H fields of the bar show the size while drawing but cannot be typed into then; the dots start from the drawn radius (an old rounded rectangle without its own radius starts at its automatic rounding); a press on a dot with Shift held starts the radius drag (not Shift + click to deselect); the dots sit at the centre of the corner's arc (at least 12 px in, at most 10 px before the middle); a locked rectangle, several selected objects and an ellipse show none.
- Round 27f (⊘ for none, colour wheel for the own colour): ask whether both are clear at first sight. AI's choices: the grey ⊘ instead of a red slash; the wheel stays a separate small button after the own colour (the square still applies the own colour with one click).
- Round 27e (Inter): ask whether the interface font reads well on his screen at 125 % / 150 %, and whether the weight is right (450; Figma's look). AI's choices: Inter drawn as tall as Segoe UI was (not larger), I / l / 1 told apart, the drawing text stays Arial.
- Round 27d (semibold group words, 20 px everywhere, new text button, sharp app icon): ask whether the words are right in strength (full text colour, semibold) and whether the new icon looks sharp in his taskbar and title bar. AI's choices: the words in the full text colour (Figma's section titles are), the text button got the menu arrow like the other menu buttons, the A is a thin line drawing like the other icons; the icon keeps its design (blue square, white set square) and is only drawn sharp, plus sizes 20, 40 and 64 px for 125 % and 150 % scaling. Edge and Windows may show the old icon until their icon cache is renewed; the helper `DraftingTool.exe` has the old icon built in until `Setup.cmd` is run again.
- Round 27c (divider lines of the top bars removed, the spaces kept): ask whether the groups are still clear on his screen, or whether a bit more space is wanted (the AI kept the spaces exactly so that nothing moves). Screenshots before / after in both modes were made for him (scratch folder of the session, not in Git).
- Round 27b (opacity field like Figma): ask whether the icon and the length (68 px) are right. AI's choices: the dot pattern in the lower right half (Figma's), the `%` right after the number as in Figma; the bar is 8 px longer, so at a few window widths one group of the first row sits on the line of `Copy style`.
- Round 27 (arrowheads, Up / Down and the wheel in number fields, opacity fields): built and tested by the AI. Ask: do the three heads look right on his plans (the open V is a little wider than the filled triangle, the dot a little smaller across)? Does the wheel feel right on his own mouse (one step per notch) and touchpad, and are the steps right (1 unit, 1°, 0.1 mm, 5 %)? AI's choices not asked: the look also changes on selected lines without heads (so `Ends` shows it later); Copy style carries the look (only from a line that shows heads); Join lines keeps the look of the head it keeps; a dot is centred on the end point (it reaches beyond it by its radius), the open V's tip touches the end point; Shift in the text height list is still one size; Shift on opacity is 25 %; stepping works from the shown value (decimals beyond the field's 3 / 2 / 1 places are dropped by the first step); W, H and grid stop before 0 instead of going to a minimum; array spacing / gap stop at 0; the wheel over a field without the cursor does nothing (it does not zoom either).
- Round 26d (grey inside instead of black in the icons, simpler Straighten): his own wishes; ask whether the grey is right in both modes.
- Round 26c (sharp icons, active buttons): ask whether the icons now look as sharp as Figma's on his screen, whether the order and mirror buttons are clear (solid = the selected object), and whether white icons on the blue active fill are right in dark mode. AI's choices not asked: the toolbar keeps its larger 20 px icons, all others 16 px; the active icon is not blue in light mode either (same rule in both modes).
- Round 26b (flat look like Figma, his feedback on round 26): ask whether it is now as clean as he wanted, whether the grey fields are clear enough on the white bar without a frame (a step stronger than Figma), whether the hover (a faint frame on fields, a darker fill on buttons) is subtle enough, and whether the blue active tool / toggles fit. AI's choices not asked: neutral greys instead of the bluish ones; the accent stays our `#2563eb` (not Figma's lighter blue); the toolbar tools without a fill until hovered; the active tab keeps a thin outline; swatches keep a faint edge.
- Round 26 (dark mode, contrast check of both modes): built and tested by the AI; started by the coordinating chat. Compare the screenshots (before, light now, dark) the AI listed in its report. Ask (the look was replaced by round 26b): Does the dark mode look right on his screen, and is the moon / sun button next to `?` where he looks for it? Is it right that the drawing stays white in dark mode (a dark canvas would be a later option: palettes, plans and exports are made for white)? Do greyed groups look greyed enough in dark mode (45 % light, 55 % dark, kept legible by measurement)? AI's choices not asked: the button shows the mode a click switches to (moon in light mode); until the first click the tool follows Windows, also when Windows changes; the choice is per browser (like the palettes), every window follows at once; the style bar a little greyer; button borders stay soft (their text or icon identifies them); the Windows / Fluent style bottom edge instead of a full 3:1 frame; the browser's own tips (titles) are not themed (they come from Windows).
- Round 25b (new shape colours, his second table): compare `colour-palettes-demo.dtool` (round 25) with `colour-palettes-demo-v2.dtool` (25b) in the tool's folder. Ask: is the new yellow visible enough on white (Lc 31), or should it be his fallback `#dfbb00`? Does red still belong with the text red now that they differ?
- Round 25 (two colour palettes, his hex codes): built and tested by the AI. Ask: do the two palettes look right on his plans (bright shapes, darker text and plan line colours)? Is it clear enough which row uses which palette (only the tips say it)? AI's choices not asked: the places keep today's order (black, grey, white first, then the nine colours; his brief could be read as the nine colours first); his own places of the one palette stayed in the shape palette, the text palette started with its defaults; the own colour of the text palette started as his old own colour; defaults for new shapes stayed black (the same in both palettes).
- Round 24c (`Select all` and `Select all <kind>` in the menu of every object): his own wish. Open question from him: the array panel stays open on a click on the drawing, on purpose (a click there picks the centre; a stray click while moving around would otherwise throw away the typed numbers or make copies). Offered: a click on empty drawing finishes it like OK (Undo takes it back). His decision: "Leave it as it is" (the panel closes only with OK / Enter, Cancel / Esc or its ×).
- Round 24b (his three points): Array out of the right-click menu, the Copy style target in blue with a paint-brush pointer, the dimension entries only with a dimension selected. Ask: is the blue overlay clear enough (or too strong) on his plans? Should `Select all <kind>` come back for other kinds (texts, clouds …) when such an object is selected, like the dimensions now? AI's choices not asked: `Edit array…` also left the menu (the Array button or Shift+A on a selected array edits it); the brush pointer only over an object that would get the style (else the arrow); text, pictures and plans show their frame instead of their outline.
- Round 24 (export without dimensions, export window, all of one kind): built and tested by the AI; the design of item 3 was left to the AI. Ask: is the `Dimensions` box where he looks for it, and is "remembered per drawing, saved with it" right (or should it be on again for every export)? Does drawing the window feel right (the dialog steps aside, two clicks or a drag, Esc back)? Is the dashed frame of the area while the dialog is open helpful or in the way (the dialog sits in the middle and can cover it)? Is `Select all dimensions` + the normal style bar the way he wants to change all dimensions, and does `Apply this style to all dimensions` copy the right things? AI's choices not asked: the general `Select all <kind>` / `Apply this style to all <kind>` for every kind (named for the clicked object), arrows a kind of their own (not "lines"), each box form its own kind; the window and the Dimensions choice saved in the drawing (the drawing becomes unsaved when they change); whole drawing and selection measured without dimensions when they are left out; the frame for every area choice; the area remembered per drawing while the tool is open, a drawing with a window starting with `Window`; after drawing the window the tool is Select (the tool used before is not brought back); other keys do nothing while the window is drawn; the bottom bar says "1 locked" when only some selected objects are locked.
- Round 23b (centre point of polar arrays without a name, deleted by Ungroup): his own wishes. AI's choice: grouping the array together with other objects (a plain group) keeps the centre point.
- Round 23 (snap points, Space = repeat): he said "everything looks great". Still open from it: built and tested by the AI; the look and details were left to the AI. Ask: is the snap point easy to see on his plans (fuchsia cross in a circle with a white edge, 6 px) and is S a good key? Is "Esc, Shift + click the tank, Ctrl+G" an easy enough way to attach it, or should a point placed on an object join that object's group by itself? Does the name show where he wants it (beside the point, and in a dark box while snapping)? Is it right that snap points win over nearer corners (12 px instead of 8)? Space: does the tap feel right (released within about half a second, no mouse button pressed meanwhile), is the list of repeated commands what he expected, and is "Space finishes a polyline" right? AI's choices not asked: the tool stays on after a point (like dimensions); no automatic grouping; snap points are not in exports and not counted by Fit or the export area; a centre point for polar arrays only, none for rectangular arrays; the point cannot be styled; a new array repeated with Space takes all numbers of the last array (also its spacing), Shift+A still starts from the defaults for the selection; Space also finishes Edit points and cropping (like Enter); Space does nothing halfway through a shape, dimension, measurement or while Copy style / Resize / Straighten wait for a click.
- Round 22b (direction icon, Diameter field): is the new icon clear? Is "typing the diameter moves the centre, the original stays" what he expected (the other way would move the original)? AI's choices not asked: the diameter is of the circle through the middle of the original (not its outer edge); the field sits on its own row above the centre.
- Round 22 (arrays): he tried it: "everything seems to be working great". Still open from it: built and tested by the AI; he left the design to the AI. Ask: does making an array feel simple enough (Shift+A, type, Enter)? Is Shift+A a good key, is the button at the end of Arrange easy to find? Spacing from copy to copy (AutoCAD) or the gap between them: which does he use, should Gap be the start? Should rows go down instead of up at the start? Is the panel in the right place (top right of the canvas, can be dragged)? Is "Edit array…" (rebuilding the copies from the original) what he expected? AI's choices not asked: Shift+A; the button with four small squares as the last one in Arrange; the panel is not a dialog but stops other keys and tools while it is open (a tool or tab cancels it); default spacing = size plus a round gap, rounded up to a round spacing; rows go up (Y up) at the start; polar centre below the original at 1.2 × its size, counter-clockwise; directions as buttons beside the fields (typing a negative value also turns them); a negative gap = overlap; an arc (less than 360°) has copies at both ends (AutoCAD); text turns with "Turn copies"; copies never locked; originals leave their old groups; plans cannot be put in an array; at most 1000 copies / 5000 objects; Undo while the panel is open cancels it; a single member picked with Ctrl + click and arrayed leaves its array; a count of 1 on Edit array removes the copies and keeps the array.
- Round 21b (shadow bug, shown values): does a shadow switched on now always start at medium, and does the next shape copy the shadow as he wants? AI's choices not asked: "standard" also when the same object had another shadow before it was switched off (his words: "just set it to the standard"); after changing the shadow of a selected object the next shapes take that object's shadow (kind, colour and distance); Copy style copies Auto decimals, Original colours and a missing value as its default (before it left the target's own). Two things noticed and left as they are, ask whether they bother him: with the Text tool the line and fill rows show colours a new text block does not get (text blocks start without border and background on purpose), and lines and dimensions are drawn black when the line colour `none` is chosen.
- Round 21 (polylines, continue, join, split, lengths): built and tested by the AI; he left the design to the AI. Ask: does drawing a pipe run feel right (click, click, Enter / double-click / right-click)? Is Shift+L a good key (or a single letter, for example W)? Is the `+` beyond the end easy to find and hit, and is continuing from it what he expected? Does Join lines (J) do what he wants, and is the orange mark for lines left out clear? Is the total length of several lines the number he needs for pipe runs? AI's choices not asked: after finishing, the tool goes back to Select (like Line; drawing several pipe runs in a row needs Shift+L each time); the + shows only near an end, 18 px beyond it (the end itself still moves the end); typing a length into L scales the whole polyline around its first point; ends within 4 screen pixels count as touching; the joined line takes the style of the back-most piece; a polyline of one straight piece is a plain line; Split also on an edge, and `Open the shape here` for closed shapes; the angle in the label while drawing has the same sign as the Line tool's (down = positive, not Y up like the measure tool); new polylines start without arrowheads.
- Round 20d (his own nine colours): do they look right on his plans? Is the yellow (the lightest, 2.3:1 on white) readable enough as a thin line?
- Round 20b (new default colours, one swatch marked): do the nine colours look right on his screen and his plans; is any pair still too close, is gold readable enough? Should black, grey and white be locked against `Edit colour…` (he said they are fixed; the AI kept them editable like the other places)?
- Round 20 (Edit points, colour palette): built and tested by the AI; he left the design of point editing to the AI. Ask: does editing points feel intuitive (select, Shift + click, frame, drag, Shift for 15°, click on an edge to add, Delete to remove, double-click for a curve, Alt + drag a handle)? Is it all right that Shift + click adds to the selection (as in Illustrator / Figma) and Delete removes, instead of Shift + click removing? Is E a good key, and Enter on a selected shape? Are 12 places plus the own colour right; is the 12th default (the old own colour, sky blue) a good one, or would he prefer, for example, a light grey? AI's choices not asked: a click on empty canvas ends Edit points and selects nothing (Esc and Enter keep the shape selected); a click (no drag) inside the shape clears the selected points; the shape changes into a free shape only when a point changes; a line whose added point is removed again becomes a straight line again; arrow keys with no point selected move the whole shape; handles only for the selected points and their neighbours' facing handles; smooth points are drawn round, corners square; a smooth point keeps the length of its other handle when one is dragged; all points of a hole selected + Delete removes the hole; a free shape made from a revision cloud keeps the normal label margin; the old own colour as the 12th place.
- Round 19d (one point per construction line, two turning handles only while selected): his own design.
  AI's choice: the handles are 60 screen pixels from the point at every zoom (not a distance on paper).
- Round 19c (dragging construction lines, cloud label margin; its second point was replaced in 19d): ask whether the cloud margin is
  right (bump depth plus half of it, at least twice the line width, on top of the normal label margin).
- Round 19b (red construction lines with one snap point, moving them with X / Y, two-click drawing,
  toolbar spacing): his own wishes. Ask: is the red too close to the red X axis (the axis is faint)?
  AI's choices: crossings of construction lines with each other and with shapes, and the line itself,
  are still snap points (only the line's own second point was dropped); the angle field and the arrow
  keys also move / turn a selected construction line (round 19c: it can also be dragged, and turned by its points); with two-click drawing a click on the same point twice is ignored.
- Round 19 (export area "Plan", line colour, construction lines): built and tested by the AI. Answer
  given to his question: "Plan" exports exactly the plan; a faint light pixel line at the bottom or
  right at some resolutions was found and fixed. Ask: is the light seam gone in his exports (PNG and
  PDF of his real plans)? Line colour: does it work on his AutoCAD screenshots (Invert then a colour,
  with White see-through) and on his PDF plans; is a row in the Colours menu right? Construction
  lines: is X a good key, is cyan dash-dot visible enough on his plans (or another colour / plain),
  should they lie below the shapes instead of above, is snapping to their crossings what he expected?
  AI's choices not asked: the line colour works on top of the other colours (so `Original` does not
  remove it; the crossed-out swatch does); the own colour applies when the picker closes; one tool button
  with a hover panel (not two buttons); the kind is remembered; a click on a shape beats a construction
  line through it; a press-and-drag on a line draws a selection frame; Esc cancels a half-placed line
  and goes to Select; "Delete all construction lines" also in the right-click menu; a turned plan
  exports its bounding frame (white corners).
- Round 18b (even spacing around the thin lines in Arrange and around the sliders): right now?
- Round 18 (revision cloud, shadows, right-click menu): built as agreed. Ask: do the cloud bumps look
  right (arcs touching the frame, about 140°; sizes 3 / 6 / 10 mm on paper), is K a good key? Do the
  shadow strengths fit (fixed see-through: soft 40 %, hard 35 %, glow 65 %; distances 0.5 / 1 / 2 mm)?
  Should picking a colour or distance also switch a shadow on (now they are greyed out while None)? Is
  the `Shape ▸` submenu in the right-click menu enough, now that the Shape group is gone from the bar?
  Did Edge's clipboard question appear on the first menu Paste, and is it remembered on his PC?
  AI's choices not asked: Copy style also copies "no shadow"; an unfilled shape casts only the shadow of
  its outline; a right-click on empty canvas keeps the selection; a right-click in a drawing tool
  switches to Select.
- Round 17f: letters and values aligned, own text height list: right now?
- Round 17e (Figma-like fields, dividers between all groups, corner radius field): do the fields and
  spacing look balanced to him now? Is the unit inside each field right (Figma shows none)? Should the
  radius stay fixed when resizing (now: yes, as in Figma)?
- Round 17d: Copy style at the end of row 1, dividers in Arrange: as he wanted?
- Round 17c (style bar in three rows, his order): does it feel right on his screen, is the extra row
  worth the space? Is the divider before `Position` enough separation?
- Round 17b: does typing `+30` / `-30` / `=-30` work for him now (a click selects the value)? Is the
  click-selects-all behaviour right for him? Are the axes faint enough?
- Round 17 (dimensions selected after drawing, Straighten, coordinate system with X/Y fields and
  `+`/`-`/`=` typing, Enter = OK in dialogs): built as agreed. He reported the typing did not work
  (fixed in 17b) and wanted fainter axes (17b); no word yet on the rest. Ask: does Ctrl+C on a dimension work now
  (was the cause really that the new dimension was not selected)? If not, how exactly does he select it
  and what happens? Does Enter in the drawing scale box now work in his Edge? Do the AI's own choices
  fit (grid through the zero point, zero point as snap point, mouse position in the bottom bar, the
  icon-only Straighten button, the cross button for the zero point, a plain `-30` in the angle field
  turning back instead of setting −30°)? Freehand lines stay unselected after drawing (his choice,
  2026-11-02: "leave it").
- Round 16 (bent line, area in the bottom bar, decimal places of dimensions): built as the AI
  decided ("I will let you decide and then we will iterate"); ask how they feel.
- Round 15 (plan lines, Plan scale, smoother zooming): he found it "a lot smoother"; default set to
  0.10 mm at his request. Is the longer wait for a sharp picture (a few seconds on a dense A0) acceptable now
  that the screen no longer stops? Does it feel smooth on his PC (the measurements ran on the
  development PC with a 32 Hz screen)? Does "Plan scale…" in the Resize menu fit his workflow?
- Round 14 B (several plans): confirm the three choices the AI made (picture files through `Import`
  become plans, a dragged PDF becomes a plan, plans locked when imported) and try it with two or
  three of his real A0 plans: is moving still smooth?
- Round 14 A (dimension text background): does it now behave as he expected?
- Round 14 C (tabs): does the tab row look and work as he wanted? Does a double-clicked drawing join
  his open window on the work PC as well (it needs no new setup)?
- Round 13 (colours, dimension text, mirror, text in mm, italic/underline, order buttons): untested by
  him. Ask in particular whether the black-and-white default (0.5) and Invert work on his real
  AutoCAD screenshots and scans, whether 3.5 mm is a good default text height, and whether lines
  below the dimension line are what he expected. Remind him to update the tool folder on the work PC
  (new drawings show wrong text sizes in older copies).
- Own window (Edge app window, shortcuts): he wants to see how it works; then decide whether
  Electron (step 2, see Decisions) is worth it.
- Round 10 (Background menu, pictures without scale question, Lock, four order buttons): he said
  "everything works great". He also asked again what the scissors are for (explained: they copy a piece of the
  background into a movable picture, the background stays). Ask whether he keeps them.
- Round 9 (open files from Windows): **test on the work PC** (no admin rights, IT blocks installing
  programs). He should update the folder there, run `Setup.cmd`, and report: did setup say "Done"
  or switch to "the PowerShell way" or say both are blocked (send its text)? Did "Windows protected
  your PC" appear? Does double-click on a `.dtool` open it? Does Greenshot's "Drafting tool" open a
  screenshot? On the development PC it is installed and tested; he wanted to try it there first.
- Rounds 6 and 7: on 2026-11-01 he tested "most of the stuff and most of it works". He did not
  understand what the scissors (cut a piece out of the plan) are for; it was explained to him. Ask
  whether he wants to keep that tool. Still open: does the PDF print right, is the white threshold
  right (`LO`/`HI` in picture.js).
- Round 8 (top/middle/bottom for labels, new Redo icon, `Plan` menu arrow) is untested by him.
- Round 11 (fade without shadow, smooth moving on a large PDF): does moving feel smooth on his real
  A0 plan, also on the work PC? Is the slightly rougher look while moving acceptable?
- Dimension and freehand tools (round 3) and the freehand smoothing (round 4) have not been tested
  by him yet. Ask whether the default smoothing (5) feels right.
- Round 5 (snapping, grid, groups, align, combine, multi resize/rotate) is untested by him. Ask in
  particular whether snapping feels helpful or too "sticky" (radius 8 px, `RADIUS` in snap.js), and
  whether Align/Combine as menus are fine or should be visible buttons.

### Never tested by the AI
Round 29: his own Edge app window at his scaling and his own mouse on the tab row (tested in the browser pane on the test server with real mouse moves and clicks, light and dark, and in a separate headless Edge on `file://` and at 150 %; the tab hover pill and the hidden lines were checked in light mode in the pane, the dark look in headless Edge).
Round 28: his own Edge app window and his keyboard by hand (tested in the browser pane on the test server with real key presses and mouse clicks, and in a separate headless Edge on `file://` with real key and mouse events through the DevTools protocol), a numeric keypad (its keys send the same characters), panning with the middle mouse button between the clicks while a value is typed, the dots on a very dense plan.
Round 27: his own mouse wheel and touchpad (the pane sends one wheel event per scroll call; Shift + wheel sideways and touchpad amounts were tested with synthetic wheel events), his Edge app window (tested in the browser pane on the test server with real clicks, keys and wheel, and in a separate headless Edge on `file://`), the PDF in Acrobat (rendered back with pdf.js).
Round 26: his own Edge and `file://` (tested in the browser pane and in separate Edge app windows on the test server; the page loads nothing new from files: the switch is a small inline script and `localStorage`), the title bar colour of his Edge app window (`theme-color` is set and follows, but the window frame itself was not looked at), his screen and eyes (the levels are measured, the look on his monitor is not), Windows' own tips in dark mode, keyboard focus rings by Tab (the ring style is measured, not walked through every control).
Round 24: his own Edge and `file://` (tested in the browser pane on the test server; nothing new loads files), a real file dialog for the export (tested with `DT.io.exportPlan` / `renderExport` / `exportPdf`), the PDF in Acrobat (rendered back with pdf.js: page size only), drawing the window with the middle mouse button or Space panning in between (wheel zoom tested), his real plans and drawings with many dimensions.
Round 23: his own Edge and `file://` (tested in a separate Edge app window on the test server, own profile, real mouse and key events through the DevTools protocol; nothing new loads files), a real key press by hand (the tap timing was tested with 50 ms and 900 ms holds), his real plans (the look of the mark on a dense plan), the PDF in Acrobat (exported without errors only; the PNG was checked for the mark's colour).
Round 22: his own Edge and `file://` (tested in the browser pane on the test server; nothing new loads files), frame times with 1000 copies on screen (the pane was hidden, so only the work per keystroke and per drawing pass was measured), real dragging of the panel by its title, a real middle-mouse pan while the panel is open (wheel zoom was tested), arrays of pictures, the PDF in Acrobat (exported without errors only).
Round 21b: his own Edge and `file://`, a hover with his own mouse (tested in a separate Edge app window on the test server with real mouse and key events), his own drawings with shadows saved since round 18 (simulated by a shape with a shadow but no stored colour or distance).
Round 21: his own Edge and `file://` (tested in a separate Edge app window on the test server with real mouse and key events; nothing new loads files), a real mouse double-click by hand (sent as two presses with click counts 1 and 2), dragging the view with the middle button between polyline clicks, very long polylines (hundreds of points) and joining dozens of lines at once, the PDF in Acrobat (exported without errors only).
Round 20: his own Edge and `file://` (tested in a separate Edge app window on the test server, real mouse and key events; nothing new loads files), the browser's colour window itself (it cannot be driven: `Edit colour…` was checked up to opening it, the colour was then set the way the window sets it), a real hand drawing converted (tested with generated freehand lines of 300 and 400 points), the PDF in Acrobat (rendered back with pdf.js).
Round 19: his own Edge and `file://` (tested in a separate Edge app window on the test server; nothing
new loads files), his real plans and AutoCAD screenshots (tested with generated PDFs and pictures),
Acrobat (the PDFs were rendered back with pdf.js), a hover with his own mouse (the panel was opened by
a mouse move sent through the DevTools protocol).
Round 18: his own Edge profile; whether Edge remembers "Allow" for the clipboard on `file://` (only the
question itself was seen; reading a screenshot through the menu was tested with a simulated clipboard,
because writing the real one would have overwritten his clipboard); a PDF with shadows in Acrobat
(rendered back with pdf.js only); shadows on his real A0 plans (tested with a generated 40,000-line A0).
Round 17: his own Edge and the Edge app window on `file://` (tested in a separate Edge app window on
the test server; nothing new loads files), a real hardware Ctrl+C in his window (the test sent key
presses with Chrome's copy/paste editing commands through the DevTools protocol, which fire the real
copy and paste events; the system clipboard between two windows was not checked), dragging the view
with the middle button between the two Straighten clicks (zooming with the wheel was tested).
The native Save/Open/Export dialogs, drag and drop of files,
multi-page PDFs, Firefox. A real Ctrl+V / Ctrl+C key press: automated key presses do not trigger the
browser's clipboard commands, so paste was tested with synthetic paste events and copy with
`document.execCommand('copy')` after a real click (it fires in Chrome with nothing selected).
Pasting between two browser tabs (own clipboard format) was only tested within one tab. The user has used the app since round 1 without reporting problems, but did
not say which of these he tried.
Round 9: the real click on "Drafting tool" in Greenshot's menu after a screenshot (the helper was
called exactly the way Greenshot calls it instead), the new icon in Explorer, a real company block
(simulated by making the start fail), Windows 10, a folder from a GitHub ZIP (the "from the internet"
mark was simulated on one file).

### Planned next (agreed with the user, in this order)
Snapping, grid, grouping, alignment and distribution are done (round 5). Pictures and Real size
are done (round 6, plan A step 1). Opening files from Windows is done (round 9). Next:
1. Plan A step 2: template library. First agree with the user in plain language how the panel
   looks and works (ask whether he wants categories). Baseline: select anything → "Add to library"
   → name → stored in real mm (paper units x `mmPerUnit`) with a thumbnail; a panel lists templates
   (thumbnails, names, search), inserts one at real size into any drawing, rename, delete. Storage
   in IndexedDB (works on `file://`, survives restarts, pictures make it large), plus export/import
   of the whole library as a file for backup and moving to another PC (his own data, never commit).
   Reuse the clipboard format (`DT.copy` / `addCopies` in tools.js already rescale by `mmPerUnit`).
2. Layers.
3. Version 3: process flow diagrams with connectors that stay attached to shapes.

The user decided on 2026-10-30 to leave the PDF import as it is for now ("tackle it another time").

### Saved tasks (the user asked on 2026-10-30 to keep these for later)
Not scheduled yet. Offer them when the planned list is done or when they fit the current work.
- [x] PDF export with sharp vector lines instead of one picture (done in round 7)
- [x] Bold text and text alignment (done in round 7)
- [x] Resize and rotate several selected shapes at once (done in round 5)
- [x] Paste screenshots straight into the drawing (clipboard) (done in round 6)
- [x] Transparency slider for the background plan (done in round 7)
- [x] Automatic backup in case the browser crashes (done in round 7)

### Under discussion: PDF plans as vectors (asked by the user on 2026-10-30)
The user asked whether vector content of a PDF can become vectors (pictures stay pictures), to fix
speed and sharpness. The AI's answer: possible with pdf.js (`page.getOperatorList()` gives the paths,
text and images). Sharpness and vector PDF export improve. Speed only improves together with tricks:
draw only the lines inside the view (spatial index), keep the raster picture when zoomed out. The
biggest win would be snapping to the plan's own lines and corners. Limits: scanned PDFs are one
picture (no gain); text, patterns and clipping need fallbacks; several rounds of work. Suggested: a
quick feasibility check on one of his real plans (a PDF in the project root is ignored by Git), then
combine it with the snapping work. **Postponed by the user on 2026-10-30.** When it is picked up,
the plan's lines could also become snap targets (`DT.snapTargets` in snap.js).

### Ideas (not agreed yet; offer, do not just build)
- A saved set of own colours per drawing, if one own colour is too few.
- Polygon tool.
- Insert a picture from a file as a picture (today `Import` makes a plan of it; dropping it makes a picture).
- A threshold slider for White see-through (dark AutoCAD backgrounds are covered by Invert since
  round 13).
- Import all pages of a multi-page PDF at once, side by side.
- Dimension styles (ticks instead of arrows), chain dimensions.
- Nested groups; aligning a single shape to the page; snapping while rotating.
- An "outline/offset" command (Clipper can do it). (Labels on combined shapes: possible since round 20 by turning them into free shapes with Edit points.)
- Edit points: pulling handles out of a corner with Alt + drag on the point (Illustrator), a pen tool that draws curves while clicking (round 21's polyline draws straight pieces; joining and splitting are done).
- Polylines: a pipe-run report (lengths per colour or line style). (Typing the length and angle of each piece: done in round 28.)
- Typed sizes (round 28) also for dimensions, bent lines (chord, bend) and construction lines (angle), and relative coordinates (`@3,2`) as in AutoCAD.
- pdf.js in a real background worker (only if redrawing is still too slow).

### Known limitations
- Construction lines: crossings with circles, ellipses, arcs and freehand lines are found on their
  polygon outline (circles: 40 pieces), up to 0.3 % of the radius inside the true curve; straight edges
  are exact. Only shapes in view are used. Many construction lines times many outline pieces are worked
  out on every mouse move (not measured with thousands of shapes).
- Line colour on a plan draws the plan again (like the other colours, about 2 s for a detailed A0).
- Shadows on screen are cached pictures in √2 zoom steps; right after a zoom a soft shadow can look
  slightly soft until it is remade (a few frames). A huge shadowed object zoomed in far gets a
  lower-resolution shadow picture (at most 8 MP for the visible part).
- PDF hard shadows: a label's shadow over the fill's shadow is darker where they overlap (mostly under
  the shape); arrowheads slightly overlap their line; pictures cast their whole rectangle.
- Many shadowed shapes that overlap each other split the drawing into many runs, which costs speed
  again (600 densely packed shadowed shapes: 34 ms per frame instead of 27 ms).
- Drawings saved since round 13 (`textH`) show their text at the default size in older copies of the
  tool (they only know `fontSize`). Not written for backwards compatibility on purpose.
- Black and white is a hard threshold: anti-aliased lines whose grey is near the level can look
  broken, and a piece cut out at 600 DPI can look slightly different from the plan at screen
  resolution. Moving the slider to "more black" helps.
- Changing the colours of a plan draws the PDF again (about 2 s for a detailed A0 on the development PC);
  undo to the previous look is instant while that picture is still kept.
- Crash backup in a browser without Web Locks (very old ones): a tab counts as closed after 10 s
  without a sign of life, and background tabs report only about once a minute, so a drawing still
  open elsewhere can be offered for restore. Edge and Chrome have Web Locks (fixed 2026-11-01).
- In the PDF export the plans are one raster picture. Text uses Helvetica (same widths as
  Arial, so positions match); lines with characters such as ⌀, ≈ or Greek letters become pictures.
- The crash backup needs a browser that allows IndexedDB for the page; if it does not, the tool
  works without backup (only a console warning). Two tabs on the same drawing make two backups.
- After a big zoom change a detailed plan looks soft until the user holds still and it is redrawn
  (on purpose: drawing pauses while moving). Since round 15 pdf.js draws at most one piece per screen
  frame, so a sharp picture of a 211,000-line A0 takes about 4.5-6 s on the development PC (32 Hz
  screen; about 2.6 s before, but with stops of up to 0.9 s); a 60 Hz screen should be about twice
  as fast.
- With a 211,000-line A0 a single frame of 0.1-0.6 s still happens about once in 40 s of heavy
  zooming (GPU work around a newly finished sharp picture, measured round 15); the 2-3.5 s freezes
  are gone. Next idea if it bothers him: smaller sharp pictures (`DETAIL_PIXELS`).
- Plan lines thicker than the PDF's own: very dense details can run together at the thick end of the
  slider; a plan's lines in exports are as thick as on screen, not as in the original PDF.
- An A0 plan can make the browser tab use up to about 1.5 GB of memory (whole-page picture, kept
  sharp pictures up to the 1 GB budget, halved copies). Each further different plan adds its own
  whole-page picture (40 MP, 160 MB, plus halved copies); the budget for sharp pictures shrinks to
  make room (to half at most). Copies of a plan share their pictures.
- A plan covered by another plan is still made sharp (wasted work, only when plans overlap).
- While moving, plans are drawn with 'low' smoothing; thin lines can look slightly rougher
  until the view is still.
- Pictures (screenshots, cut-outs) are still drawn with 'high' smoothing; a very large cut-out may
  slow panning in the same way large plans did (not measured).
- Snapping only knows the drawn shapes and the page frame, not the lines inside the PDF.
- Resizing a rotated box together with others in one direction only keeps it a rectangle (its
  sides are stretched, not sheared), so the result is close but not exact.
- Combine drops labels; the combined shape has no angle field (free shapes neither).
- Snap points (round 23) are not known to copies of the tool from before round 23 (they would be drawn wrongly or break drawing). A snap point lying on a shape's edge takes clicks at that spot (click the edge a little beside it to select the shape).
- Arrays (round 22): changing the original's style does not change the copies until `Edit array…` (which rebuilds them all from the original). A rectangular array turned as a whole is laid out along X and Y again by `Edit array…`. While the panel is open other keys wait (only Enter, Esc, Space, F and the wheel work). The default polar centre does not move when the count changes, so many copies can overlap until the centre is moved.
- Free shapes (round 20) are not known to copies of the tool from before round 20 (they would be drawn wrongly or not at all).
- Edit points: a free shape made from a revision cloud keeps the normal label margin (the cloud's extra margin inside the bumps is lost). Each free shape's outline is worked out again for clicking and snapping on every mouse move (fine for the tested sizes; not measured with thousands of free shapes).
- Pictures make `.dtool` files larger (PNG data as base64). A cut-out of a detailed A0 plan can be
  several MB.
- Copying from AutoCAD itself (its Ctrl+C) gives formats the browser cannot read; screenshots only.

---

## 6. History

**Round 1, 2026-10-10: version 1 ("smaller first test", chosen by the user).** Tools, one-click style
bar, typed sizes, rotation, labels, PDF/image background with scale and calibration, save/open,
PNG/PDF export, undo. Documentation started.

**Round 1b, same day, after the user's first test** ("everything works amazingly well"):
- Separate text colour in a small pop-up menu (labels were invisible when line and fill had the same colour)
- Text size typed or from a list
- Proportion lock per shape
- Text blocks with fill and border
- PDF background redrawn sharply for the visible part when zoomed in
- Recent-colour list replaced by one own colour

**Round 2, same day.** The user tried a detailed A0 plan: the sharp redraw took 1–2 s after every
move. Reworked into large kept pictures with margin and look-ahead drawing; whole-page picture made
larger. Added the measuring tool. Pushed to GitHub for the first time.

**Round 3, 2026-10-29.** Dimension tool and freehand tool. Panning now also works in the middle of a
measurement, calibration or dimension. Documentation rewritten into this structure.

**Round 4, 2026-10-30.** The user found freehand lines drawn with the mouse too shaky. Added
smoothing (0–10, default 5). At the user's request the slider then moved out of the style bar into
a small panel next to the freehand button, with an example line that shows the effect live. The
panel first stayed open while the tool was active; the user found that distracting, so it now only
appears on hover. The drawn points are kept, so the smoothing can be
changed afterwards. The preview while drawing is smoothed the same way as the result. The user's
list of smaller ideas was saved as tasks (section 5).

**Round 5, 2026-10-30.** The user asked for grouping, aligning, snapping and "the typical tools like
unite, minus, exclude". Built: snapping (points, outlines, guide lines, optional grid; Alt = free),
groups (Ctrl+G), align and distribute (menu), combine (menu: unite, minus front, intersect, exclude,
divide) with the Clipper library, and resize/rotate of several shapes at once (one of the saved
tasks). The user postponed the PDF-as-vectors idea.

**Round 5b, same day.** User feedback: "most of the stuff I've tried and it works". Added resize and
rotate mouse pointers on handles (he could not tell where resizing starts). Align/distribute now
work on shapes inside a group (see Decisions).
Undo and Redo in the top bar are now icons (curved arrows) instead of words, at the user's request
(Redo changed to a round arrow in round 8).

**Round 6, 2026-10-30: plan A step 1.** The user wants to paste AutoCAD screenshots and reuse
objects across drawings at real size. Discussed options; he chose "plan A": one drawing scale,
every object real size. Built: pictures as drawing objects (Ctrl+V of a screenshot, all normal
editing, saved and exported), "Real size" for any selection, non-destructive crop, white
see-through and transparency, cutting pieces out of the background plan, copy/paste through the
system clipboard keeping real size across drawing scales. Step 2 (template library) waits for his
feedback.

**Round 7, same day: saved tasks.** Done in a side session while step 2 waited for the user's
feedback; each agreed with him in plain language first. Vector PDF export (he chose vector only),
bold text and alignment in the `A` menu, a fade slider for the plan (also in exports), and a crash
backup with a restore question on start (one backup).

**Round 8, 2026-11-01.** The user tested rounds 6 and 7: "most of it works". His points: labels in
shapes should also go to the top or bottom, so text can sit in any corner (added top/middle/bottom
in the `A` menu); the Redo icon looked too much like a mirrored Undo (now a round clockwise arrow,
Undo stays the curved back arrow); the little menu arrow on `Plan` sat above the word because menu
buttons in the top bar were not laid out like those in the style bar (fixed). He asked what the
scissors are for; explained (cut a piece of the plan into a picture).

**Round 9, 2026-11-01: open files from Windows.** The user wanted a double-click on `.dtool` files
to open the tool, and Greenshot's menu to send a screenshot straight to it (as the background plan,
his choice). His work PC has no admin rights. Built a helper (C# source in the repo, compiled on each
PC by `Setup.cmd` with the compiler of .NET Framework 4) with a PowerShell stand-in for PCs where
the company blocks it, `Setup.cmd` / `Uninstall.cmd` (only `HKCU`, Greenshot entry added
automatically after asking to close Greenshot), and the page side (`inbox` hand-over, crash backup
question waits for it). Tested on the development PC with real Edge: drawing, PNG and PDF from a
folder with spaces and umlauts, with the tool already open, the PowerShell way, both failure cases,
uninstall. Left installed there for the user to try. Waiting for the test on his work PC.

**Round 10, same day: background and pictures, Lock, drawing order.** The user found the scale
question after a Greenshot screenshot pointless (a screenshot never has a scale) and found the word
"plan" for the background confusing. Agreed after a discussion of background versus locked picture
(see Decisions): `Plan` and `Import PDF / image` became one `Background` menu (import, fade,
remove); only it makes a background; pasted, dropped and Greenshot pictures are pictures without a
question; a picture background only offers two points or later. Added `Lock` (PowerPoint style) and
four order icon buttons (very front, one step forward, one step back, very back). The Windows
helper did not change, so Setup.cmd need not run again. Tested in the browser pane and in Edge.
Afterwards, same day: style bar buttons keep their place (Picture greyed out instead of hidden, a
fixed second row from Size on), and the tool opens in its own Edge app window with Desktop and
Start menu shortcuts (Setup.cmd must run again on each PC). Setup no longer closes Greenshot when
its entry is already right. The crash backup now uses Web Locks to know which windows are still
open (it had offered a drawing that was still open in a background tab). The "Real size" button
is now called "Resize" with a new icon (small box growing into a big one); internally it is still
`realsize` / `btnRealSize`.

**Round 11, 2026-11-01: PDF background fade and smooth moving.** The user tested an A0 plan with
very many lines and found two problems. With the fade slider below 100 % lines had a "shadow" next
to them (the soft whole-page picture showed through beside the sharp one); now the plan is drawn
opaque and faded with white on top, which gives the same colours without the shadow. Moving was
jerky while the plan was redrawn sharply after a zoom; agreed fix: pdf.js pauses while moving,
sharp pictures are kept within about 1 GB and reused, and sharpness comes in fixed steps. Measuring
showed a second cause: drawing the 40 MP whole-page picture with 'high' smoothing cost about 0.2 s
per frame on the development PC (Intel UHD 630), whatever the PDF drawing did. Now halved copies
and cheap smoothing are used while moving. Measured in Edge with a test A0 plan of about 155,000 lines,
over Remote Desktop (at best 31 ms per frame): panning at the whole-plan zoom took 215 ms per frame
before and 31 ms after; right after zooming in 8 times the worst frame was 230 ms before and 59 ms
after (the sharp picture now comes about 0.5 s after the movement stops). Checked: steps, budget
(9 pictures, 212 MP), going back needs no redraw, fade pixel-exact, picture backgrounds with
see-through parts, Remove, replacing the PDF, scissors, PNG/PDF export, no console errors. The Windows helper did not
change; Setup.cmd need not run again.

**Round 12, 2026-11-01: Save after double-click.** The user asked why `Save` asks for a location
again for a drawing opened by double-click. Explained: the helper hands over a copy of the content,
not the browser's write permission, and a known path does not give a web page permission to write
(asked about passing the path along: same answer; writing would need the helper again at save time,
either running in the background or started via a link after a download, both rejected as fragile).
Agreed and built: the drawing Open and Save dialogs share the picker id `drawings`, so Edge opens
them in the folder of the last drawing, with the name filled in (`startIn` = the open file for Save
as); exports use their own id `exports`. A `.dtool` dropped from Explorer keeps its file handle
(`getAsFileSystemHandle`), so `Save` writes straight back to it.

**Round 13, 2026-11-01: six smaller wishes.** Agreed with the user as a numbered list ("all OK"):
1. Colours for pictures (menu in the Picture group) and for the background (section in the
   `Background` menu): Original, Grey, Black and white with a slider, Invert (hue-keeping, for black
   AutoCAD backgrounds); in screen, PNG, PDF and in cut-out pieces. 2. Dimension text like AutoCAD
   (editor shows `<>`, lines after it below the dimension line). 3. Mirror left-right / top-bottom,
   buttons and Shift+H / Shift+V, text stays readable. 4. Text height in mm (capital height), old
   drawings converted exactly. 5. Italic and underline. 6. Order buttons from back to front. Tested in
   the browser pane: each item on screen, PNG against the vector PDF rendered back (0.2-0.5 % of
   pixels differ, all anti-aliasing and Helvetica versus Arial), undo, save and reopen, old drawings
   with `fontSize`, paste of old-format shapes, crop of mirrored pictures, PDF and picture backgrounds
   with colours, zoomed-in sharp pictures, scissors. Not tested: on `file://` and in the Edge app
   window (nothing new loads files, so no difference expected), real AutoCAD screenshots and scans.

**Round 14, 2026-11-01 (step A of three).** Bug: a background chosen for dimension text before
drawing was ignored, and after setting it on a dimension the next one had none again (`makeDim`
always used no fill). Dimensions now remember their own last text background, separate from the
fill of shapes (`DT.style.dimFill`; `apply` in ui.js decides which one a click changes). Tested in
the browser pane: fill with the dimension tool active, on a selected dimension, a box fill in between,
the transparency slider, undo. Steps B (several PDF plans) and C (tabs) follow.

**Round 14 B, same day: several plans.** His workflow: draw layout version 1 on a plan, copy the plan
next to it for version 2, so one background was not enough. The background became a shape type
`plan` (new file plan.js, data model above): `Import` in the top bar replaces the `Background` menu,
any number of plans, always below the rest, locked when imported, a scale question per plan, fade,
colours, crop and remove through the Picture / plan group (and now undoable), copies share the PDF
data, old drawings and backups convert, the sharp-picture machinery of round 11 works per plan with
one shared memory budget. Proposed to him, his answer still open on three details (see Decisions).
Tested in the browser pane: import with typed scale (empty and non-empty drawing) and with two
points (locked plan), picture file as plan, drop point, order (box to the back stays above plans,
plans among themselves), sharp pictures of two plans side by side and of a turned, enlarged plan,
scissors on a scaled PDF plan and a picture plan (exact sizes), fade, black and white, grey with
undo, crop mode, snapping to plan corners, click/drag on a locked plan, Ctrl+A, PNG against vector
PDF (0.04 % of pixels differ), save and reopen (identical), an old drawing with a background,
copy/paste of a plan (the clipboard carries the file once: 9 MB for the 6.8 MB test A0, copy 15 ms,
paste 7 ms with a test clipboard), undo/redo, crash backup with plans and restore, three heavy A0 plans
(speed above). Not tested: `file://` and the Edge app window (nothing new loads files), a real file
dialog and real drag and drop, multi-page PDFs, his real plans.

**Round 14 C, same day: tabs.** The Edge app window has no tabs, so the tool got its own tab row
(tabs.js, Decisions). Each tab keeps its own drawing, undo, scale, view, file and unsaved state; New
and Open use new tabs; closing asks Save / Don't save / Cancel; the crash backup keeps a copy per tab
and restores all drawings of a crashed window as tabs. Investigated and built: a double-clicked file
while the tool is open. A page cannot bring its window to the front, so the new window (in front)
takes over the open window's drawings, which closes itself. Tested in the browser pane: two tabs with
different content, scale, zoom and undo; copy/paste between tabs at different scales (real size
kept); closing with Cancel / Don't save; last tab; opening into the blank tab; plans in several tabs;
crash backup of two tabs and restore into two tabs; the hand-over (also refused while a dialog is
open). Tested with real Edge app windows on `file://` (own test profile, DevTools protocol): the old
window closed itself, the new one had focus, both drawings with undo plus the new file; backup
copies moved; without an open window the file opens alone. Not tested: the real double-click through
the helper with his own Edge profile (same Edge calls, so no difference expected), Edge's sleeping
tabs (a frozen window does not answer, then the file opens in its own window as before).

**Round 15, 2026-11-01: plan lines, plan scale, smoother zooming.** The user sent a customer A0
(about 211,000 lines, every line width 0 = "hairline") and found the lines patchy, sharp pictures
faint after zooming back out, exports looking the same way, and zooming still a bit jerky. Agreed:
1. Plan lines with a thickness in mm on paper: every line of a PDF plan thinner than the per-plan
   `Plan lines` value (Colours menu, default 0.13 mm, 0.05-0.5) is drawn that thick in all pictures,
   cut-outs and exports. 2. `Resize` became a menu: "With two points…" and "Plan scale…" (one PDF
   plan, also locked: shows its current 1:N, type the real one; no new field on the bars, his wish).
   3. Measure and fix the jerks. Measured in a separate Edge app window with his PDF (development PC,
   Intel UHD 630, 32 Hz screen, so 31 ms is the best frame), before → after: after zooming in and
   holding still the screen froze for 1.9-3.4 s (pdf.js forgot the page 5 s after each drawing
   because of a large embedded picture, and read and decoded it again on the main thread) → no
   freeze; with two copies side by side, a stall of 0.3-0.9 s when a new sharp picture was finished
   (the GPU could not keep up with pdf.js drawing back to back) → pdf.js draws one piece per frame,
   new pictures appear only when the view is still, unused pictures give their memory back at once.
   Tried and dropped: drawing the whole page under sharp pictures, drawing on the processor
   (`willReadFrequently`): no change. Final runs (40 s each: zoom in 80x, still, pan, zoom out, zoom
   in 12x, pan, zoom out; one plan and two copies): every frame at the screen's rate except at most
   one frame of 0.1-0.6 s per run, no main-thread block over 70 ms. Time until the sharp picture: 3.4-5.2 s before
   (including the freeze), about 2.6 s after the first fix, 4.5-6 s with the pacing (the price for no
   stalls; a 60 Hz screen should halve it). Checked: before/after screenshots at the whole plan, 4x,
   8x, 22x and 32x zoom (patchy and pale before, even after), PNG export, vector PDF rendered back and
   a scissors cut of the same area at 600 DPI (equal line widths), slider (look, undo keeps the old
   look), Plan scale 1:100 → 1:400 (size, centre, still locked, undo/redo), menu states for PDF plans,
   picture plans, other shapes and mixed selections, copy/paste of a plan, save and reopen, an old
   drawing with a background (gets the default), the browser pane and `file://` in the Edge app
   window. Not tested: his work PC, other PDFs (transparency groups and patterns of pdf.js would not
   get thicker lines), a real file dialog.

**Round 16, same day: bent line, area, decimal places.** The user found zooming "a lot smoother",
wanted plan lines at 0.10 mm by default, and asked for three more things, leaving the design to the
AI ("I will let you decide and then we will iterate"): a bent line like a bow, the area of closed
shapes in the bottom bar in the current unit, and the number of decimal places of dimensions in a
hover panel like the freehand one, also for existing dimensions. Built as in Decisions. Tested in
the browser pane: drawing arcs with synthetic pointer events (radius and length checked by hand:
chord 7.5 m, bend 2.5 m → radius 4.063 m), arrowheads, dashes, middle handle (bend, back to
straight), end handles keep the form, click on the curve (not on the chord) selects, mirror, turn,
scale, undo, copy/paste, save and reopen, PNG against vector PDF (0.001 % of pixels differ), snap
points; areas of rectangle 50 m², circle 78.54 m², triangle 25 m², with a 2 × 2 m hole 46 m², several
added up, cm² and mm²; decimals on a selected dimension (12.346 → 12.35 → 12 m), undo, the next
dimension, the panel's look. Not tested: a real mouse hover over the button (the panel opens on the
same events as the freehand one).
Round 16b: spell check switched on in the text editor (see Decisions). Checked that the editor has it
on while editing. The right-click menu with suggestions should work (only the canvas blocks the
context menu, not the editor), but a real right-click was not tested. Not seen: the red underlines themselves; neither the browser pane nor the automated test
Edge window drew them, not even in a plain text box, so this depends on his own Edge.
Round 16c: he reported that English did not work after switching it on in Edge. Found: no Edge
policy blocks spell checking, his Edge has `spellcheck.dictionaries` de and en, but Windows has only
de-DE installed (Edge prefers the Windows spell checker) and there is no Hunspell `Dictionaries`
folder in his Edge profile. Asked him whether spell checking works in other web pages; if not, add
English in Windows. An own spell checker (Hunspell dictionaries as scripts, own underlines) would be
the fallback; not built. Ctrl+R / F5 were blocked in 16c and unblocked again in 16d.
Round 16e: SetupSave.cmd and DraftingToolSave.cs (see Decisions); empty untouched tabs no longer
come back after a reload. Tested on the development PC: SetupSave.cmd built the program and changed
only the open command (`DraftingToolSave.exe "%1"`); afterwards `DraftingTool.exe /register` put back
the state of Setup.cmd. Page side in a test Edge window with a hand-written hand-over file in the new
format (umlauts and spaces in the path): the path arrives, survives a reload, the first Save puts it
into the clipboard and shows the hint, then the handle is used and the clipboard is left alone. Not
tested: a real double-click through DraftingToolSave.exe (it would open a window in his own Edge),
pasting the path into the real Windows save window, the work PC, the "Run Setup.cmd first" case.
Round 16d: he reloads on purpose to test new versions, so a reload now reopens all drawings (see
Decisions); he confirmed the German spell check works in the app window (English needs English in
Windows, see Decisions). Tested in a separate Edge app window through the DevTools protocol: one saved
and one unsaved drawing (an arc), reload: both back in order, unsaved state kept, zoom and active tab
kept, no restore question; window closed and started again: only the unsaved drawing offered, the copy
of the saved one deleted, Restore opens it. Not tested: reloading with large PDF plans (the plan files
are written once per tab, so the first copy of a big drawing takes a moment).


**Round 17, 2026-11-02: dimensions, Straighten, coordinates, Enter.** Agreed with the user in plain
language by another session, built in a side session (Decisions). 1. Ctrl+C/V on dimensions: copying
itself worked; the new dimension was not selected after drawing (other shapes are), so Ctrl+C copied
nothing; now it is selected. 2. `Straighten` with two points. 3. Coordinate system like Inventor: axes,
zero point per drawing (first plan/picture, or set by a click), X/Y fields, `+`/`-`/`=` typing in
X, Y, W, H, L and angle. 4. Enter = OK in all dialogs (the plan scale question pressed "Two points").
Tested in a separate Edge app window on the test server through the DevTools protocol, with real
mouse clicks and key presses: drawing a dimension then Ctrl+C / Ctrl+V / Ctrl+D (copy and paste events
fired by the key presses), a dimension with own text, a dimension and a box together into another tab
at another scale (50 m stays 50 m, box real size kept), Esc keeping the dimension selected; Straighten
on a turned box, a line and a locked picture together (exactly 0°, first point unchanged, picture still
locked, one undo step, undo), the vertical case, Esc halfway, greyed out with nothing selected, a
locked turned PDF plan with a wheel zoom between the clicks; X/Y of a box, a bent line, a dimension, a
group, a locked box and a mixed selection, typed `+3`, `-3`, `30`, `=-30`, `3500 mm`, `4,5` in X and Y,
`+5`, `-2` in W, `+1` in H, `+30`, `-45`, `=-20` in the angle; L of a bent line `+1`; Set zero point
with snapping to a corner, undo/redo; zero point from an imported PDF (empty drawing) and from a
pasted screenshot, a second picture not moving it, in the saved file, per tab, an old file without
it (0,0), after a reload of the window; Axes toggle remembered after a reload; no axis pixels in a PNG
export; grid lined up with the zero point (screenshot); Enter in the drawing scale, plan scale
(now OK, not "Two points"), calibration, Resize length and export dialogs. Not tested: see "Never
tested by the AI".

**Round 17b, same day.** His feedback: the `+`/`-`/`=` typing "doesn't work", the axes should be 30 %
fainter. Reproduced in the test window with a real click into the X field: the cursor landed in front
of the number (right-aligned field), so `+3` became `+34`; at the right end `4+3` did nothing. Fixed as
in Decisions (a click selects the value; calculations). Tested with real clicks and typing, one click
per value, in X (`+3`, `-3`, `30`, `=-30`, `+34`), Y (`+2`, `-0,5`, `=-1`), W (`+5`, `-2`), H (`+1`),
angle (`+30`, `-45`, `=-20`); a second click after the value and `+3` (2.309 → 5.309); Backspace and
`-1`; calculations `38+3`, `2 m + 50 cm`, `12,5/2`, `90-12.5`; and the whole thing again on `file://`
in the Edge app window (screenshot with the fainter axes). Not tested: his own Edge.

**Round 17c, same day: style bar order.** His wish: Lock right after the angle ("position and then
degrees and then I lock it"), visual separation between size and position, Arrange after that, and a
last row with Resize, Straighten and Picture / plan. The AI agreed and added a chain link for keep
proportions (two padlocks side by side would be confusing), the word on Straighten again, Copy style
staying at the end of row 2; he said "Yes, build it". Tested in the Edge test window (1540 px wide):
the three rows (row 1 wraps `Text` as before at that width), Lock and the chain link from their new
places, Resize menu opening under its button, greyed groups with nothing selected, no errors.

**Round 17d, same day.** His wishes: thin vertical lines between the parts of Arrange (order, mirror,
group/align/combine), and Copy style in the first row "because that's actually what gets copied".
Tested in the Edge test window: Copy style from its new place copied colour, width and dashes onto
another box; screenshot of the bar.

**Round 17e, same day: Figma-like fields, spacing, corner radius.** He sent two pictures of Figma's
fields ("X -720", "W 1440" in soft boxes) and found the `Y` right next to the X field confusing; he
asked for balanced padding and separation, and for a field for the radius of rectangles. Built as in
Decisions. Tested in the Edge test window (screenshots at 1900 and 1536 px wide, the latter wrapping
row 1 with a clean start): typing with one click still works (`+3` in X); R `1`, `+0,5` (held at half
the shorter side), `500 mm`, `0` (back to a sharp rectangle); W `+2` keeps the radius; a rectangle
4 × 2 m with 0.5 m corners has 7.79 m²; Combine outline; copy into a tab at 1:200 keeps 0.5 m; a
rounded rectangle without radius shows 0.4 m (a fifth of 2 m); R greyed for a circle and a line; PDF
against PNG with rounded corners (0.42 % of pixels differ, edge smoothing). Not tested: his own Edge,
the look of the hover and typing states in a screenshot.

**Round 17f, same day.** His feedback: the fields "look great", but the letter and the number were not
on one line, and the text height dropdown did not fit the design. Letter, number and unit now share
one baseline; the browser's dropdown became a small list like the other menus, under an arrow inside
the field. Tested in the Edge test window: a close-up screenshot at 3× of the size and position
fields, the list (opens lined up with the field, 3.5 marked), choosing 7 mm (text height 7, list
closes, undo step), typing 4,2 (no preset marked).

**Round 18, same day: revision cloud, shadows, right-click menu.** Agreed with him in plain language by
another session, built in a side session (Decisions). Tested in the browser pane (real right-clicks,
clicks and hovers through the pane's mouse tool, synthetic pointer events for drawing): drawing a cloud,
area against the outline polygon (0.007 % apart), bump panel Small / Medium / Large on a selected cloud
with undo/redo, the cloud at 8× zoom, rect → cloud through `Shape ▸` (turned, label and shadow kept),
mirror, combine (bumpy outline), snap corners; all four shadow kinds on boxes, clouds, lines with
arrows, text blocks, dimensions, freehand lines, combined shapes and pictures; next shapes from the
style; Copy style (shadow, bump, also "no shadow"); one undo step per change; plans greyed out; save and
reopen, reload, an old drawing without shadows; PNG against the PDF rendered back with pdf.js (0.6 % of
pixels differ by more than 24 levels: anti-aliasing and Helvetica; hard shadows are vectors, soft ones
pictures); speed (pane in front, frames of about 21-26 ms are the floor there): 600 shadowed shapes
panning 25 ms vs 21 ms without (spaced) and 34 vs 27 ms (densely packed); an A0 PDF with 40,000 lines
plus 300 shadowed shapes 22-24 ms vs 21 ms, zoomed in alike; the right-click menu on objects and on empty
canvas, Esc, Cut and Copy firing the real clipboard events, Paste at the right-clicked point (own shapes,
a simulated screenshot, refused reading), Duplicate, Delete, Copy style, Select all, no menu in crop
mode, while panning with the middle button, with Space, halfway through a dimension; a right-click on
the canvas while a text is edited keeps the editor open and focused (first version closed it; fixed); a
right-click inside the editor leaves the browser's own menu. In a separate Edge app window on `file://`
(own test profile, DevTools protocol): cloud, shadows, PDF and PNG export without errors; clipboard
permission "prompt" and Edge's question on the first menu Paste (screenshot). Not tested: see "Never
tested by the AI".

**Round 18b, same day.** His report with a screenshot: in Arrange the space before each thin line was
larger than after it; "check for that kind of problem on all objects in the top bar". Measured every gap
of the top bar and the style bar at 746, 1536 and 1900 px: Arrange's lines had 8 px before and 6 px after
(now 8 / 8); the fill transparency slider had 14 px before the next group line instead of 12, and the
picture transparency slider 6 px after Colours instead of 4 (the browser's own slider margin; now 0).
Everything else was already even (listed in Decisions). While measuring, group lines went missing after
a window resize in the test pane: it was hidden, so it did no layout; the marks are now also worked out
on every window resize and until stable. Tested in the browser pane: the measurements again at all three
widths and a close-up of Arrange.

**Round 19, same day: export area "Plan", line colour, construction lines.** He asked whether area
"Plan" exports exactly the plan without a white border, and the coordinating chat started the round
with two more items (details decided by it and by the AI, Decisions). 1. Measured with a grey-filled
test A3 against the last commit: the size was exact, but at 96, 150 and 300 DPI the bottom or right
pixel row was lighter (partly white); fixed (exact per-axis scale, PDF region stretched onto whole
pixels). 2. `Line colour` row in the Colours menu for pictures and plans. 3. Construction lines (X).
Tested in a separate Edge app window (own test profile, DevTools protocol, real mouse and key events;
the browser pane was hidden): export edges PNG at 96 / 123.7 / 150 / 300 DPI and PDF "Same as area"
rendered back (whole, cropped, copy, turned plan, A4 fit), a shape reaching beyond the plan cut off;
line colour on a test screenshot (white, black, grey edge, yellow on black): alone, with Invert, with
White see-through, with Black and white, "none", undo, PNG, PDF, saved and opened again; on a PDF plan
(whole page, export, a scissors piece, undo) and a picture plan; the menu's look. Construction lines:
key X, the hover panel, a line through two snapped corners, Shift 15 degrees, lining up with the first
point, Esc halfway, cross from the panel, a rectangle started at a crossing (exactly 200 / 166.667), a
crossing with a box edge, measuring from a crossing, click to select (bottom bar), Delete, Undo, Ctrl+A
and a frame skipping them, a click on a box wins, a click on a line over a locked plan, export without
them, the right-click entry, Shift+X and Undo, the file, a reload; the toolbar at 1536 x 785; no script
errors. Found and fixed while testing: the crossing formula had a wrong sign (no crossing snapped), and
a press on a line started no selection frame.

**Round 19b, same day.** His feedback on round 19: construction lines solid red, one snap point per
line (the first click), movable through the Position fields like other objects; drawing shapes and
lines with two clicks instead of a default-size shape on a single click ("let me be able to do both");
the toolbar groups too close together. Built as in Decisions. Tested in the Edge test window with real
mouse and key events: the stored line has only its first point, a snap near it hits it and a snap near
the second click only lands on the line, the line pixel is red (220,38,38); clicking it activates
Position (X 10, Y -10, angle 151.93), typing `+3` in X (10 → 13), `=-5` in Y, `45` in the angle,
arrow keys (moved 1 px each), five undos back to the start; a rectangle with two clicks (the size
follows the mouse, 4 × 3 m), the same point twice (nothing), Esc after the first click (nothing), a line
with Shift (15°), a line whose second click snaps to a box corner (exactly 160 / 140), a circle by
dragging, no right-click menu between the clicks, the toolbar spacing (37 px between buttons, 53 px
between groups) and at 1536 × 785; no script errors.

**Round 19c, same day.** His feedback: construction lines must be draggable; a second point again, at a fixed distance from the first, so the angle can be changed with the mouse by dragging one point around the other; text in clouds ran into the bumps. Built as in Decisions. Tested in the Edge test window with real mouse events: a line dragged by its body, its point snapping onto a box corner (exactly 300 / 40), Undo; a click selects it, the turning cursor over its second point; the second point dragged (turns around the first: 45°, first point unchanged); the first point dragged onto a box corner (the line passes exactly through it, the points still 20 mm apart); Shift (30°); three Undos back to the start; a click on empty canvas deselects it; cloud labels top left and bottom right next to a rectangle (screenshot: clear of the bumps; margin 4.6 mm for 6 mm bumps, 6.7 mm for 10 mm, the rectangle 1.5 mm as before); no script errors.

**Round 19d, same day.** His decision on the construction line points: three in all, the clicked point in the middle (fixed, only moved) and two circles on both sides that show only while the line is selected, are not snap points and only turn it. Built as in Decisions. Tested in the Edge test window with real mouse events: unselected only the line and its dot, selected the two handles 60 px on both sides (screenshots); a snap near a handle lands only on the line; turning cursor over a handle, move cursor over the point; the right handle turned the line 45° with the point fixed; the left handle dragged onto a box corner (the line passes exactly through it, the point fixed, the handle stays on the corner\'s side); the point dragged onto another box corner (exactly 300 / 40); three Undos; a click on empty canvas deselects; no script errors.

**Round 20, same day: Edit points and a colour palette of his own.** Started at his request; the point editing design was left to the AI (decisions above). 1. `Edit points` (tool E, Enter, right-click menu): select, move, add and remove the points of any shape or line, smooth points with Bézier handles; a shape becomes a free shape (`poly`) with exactly its look on its first change. 2. 12 colour places per PC and browser, changed only through `Edit colour…` in the right-click menu of a swatch, plus the own colour. Tested in a separate Edge app window (own profile, DevTools protocol, real mouse and key events): every form converted and drawn both ways (rectangle, triangle, diamond, turned rectangle: identical; rounded, circle, cloud, bent line, freehand, combined: differences only along anti-aliased edges; areas within 0.06 %; a 300-point freehand line → 16 points, a closed 400-point one → 8, overlay checked at 4× the drawing zoom); E on a selected rectangle, dragging a corner (Alt, Shift 15° from the neighbour: exactly 60°, snapping onto a line end exactly), Shift + click, a frame, arrow keys, the hover plus and a click on an edge (point on the edge, look kept), dragging the new point, double-click to smooth and back, a handle drag keeping the other handle in line (angle difference 0) and Alt breaking it, X typed for a point, Delete, Ctrl+A + Delete refused (toast), Undo back to the original circle while editing, a straight line's end moved (still a line), a point added to a dashed arrow (free shape, arrow and dashes kept) and removed again (a line again), a locked box (toast), a click on empty canvas (Select), Enter on a selected rectangle, Esc keeping the selection, the right-click menu on an object (`Edit points`) and on a point (`Remove point`, `Make smooth`, `Finish editing points`), label double-click on a free shape and turning it, duplicate, mirror, Combine with a free shape, a combined shape with a hole edited (4 + 6 points) and the hole removed by a frame and Delete (area back to the outer shape), PNG against the vector PDF rendered back (0.009 % of pixels differ), save and open (free shapes identical); palette: the swatch menu, `Edit colour…` changing place 4 in all 5 colour rows at once, the drawing keeping its colours, a left click applying the new colour, the own colour untouched, kept after a reload, `Reset to default colours` asking first and Enter resetting (first version: Enter pressed Cancel, fixed by focusing Reset); no script errors. Not tested: see "Never tested by the AI".

**Round 20b, same day.** His feedback: everything works except the colours: the last two (the 12th place and the own colour) were the same blue and could only be selected together; he asked for nine well-chosen colours besides the fixed black, grey and white, distinguishable, readable on a white screen, not highly saturated, in all colour rows. The AI measured candidate sets (contrast against white, CIEDE2000 between all pairs, also simulated deuteranopia and protanopia) with a small search as a guide, then picked natural hues (Decisions). Only one swatch is marked now. Tested in the Edge test window: a palette stored by round 20 with one place of his own (kept; the others moved to the new defaults), all five colour rows equal, own colour set to the same blue as a place: only the own colour marked, clicking the place marks only the place, clicking the own colour only the own colour, also after selecting the shape again; the nine colours as lines and filled boxes on white (screenshot); no script errors.

**Round 20c, same day.** He asked whether OKLCH was used (no) and whether equal lightness is what makes colours look good together, wanted a bit more saturation and a less dark red, and asked about newer contrast methods. Answered (Decisions, colour palette) and made the nine colours again in OKLCH, checked with APCA, WCAG 2 and CIEDE2000 (scratch scripts, not in the repo). Tested in the Edge test window: a palette stored with the 20b defaults and one place of his own (the defaults moved to 20c, his place kept), the old and new colours side by side as arrows, outlines, fills and bold text on white (picture `colours-before-after.png`); no script errors.

**Round 20d, 2026-11-03.** He asked how the first colours were chosen (answered: round 20 took the 11 old Tailwind colours plus the old own colour; 20b was measured in CIELab with a small search as a guide and then picked by hand) and then gave his own table of nine colours in OKLCH with hex codes; black, grey and white stay. Built as in Decisions. Tested in the browser pane: a palette stored with the 20c defaults and one place of his own (the defaults moved to his colours, his place kept, all five colour rows equal), his nine colours as arrows and filled boxes with bold text on white (screenshot); no script errors.

**Round 21, 2026-11-03: continuous lines (polylines).** His wish: draw one continuous line for piping, one click selects all of it, the bottom bar shows its full length, and add to a line later instead of drawing it in one go; the design was left to the AI ("a new tool or combining lines"). Built on the free shapes of round 20 (an open free shape is a polyline), as in Decisions: the Polyline tool (Shift+L), continuing a line from a `+` at its end or `Continue line`, `Join lines` (J, right-click, Combine menu), `Split line here` / `Open the shape here` in Edit points, lengths in the bottom bar and the `L` field. Tested in a separate Edge app window (own profile, DevTools protocol, real mouse and key events; the browser pane was not shown): drawing with clicks (4 points, Backspace, Enter: a 3-point polyline, 8 m, 2 segments, L 8, H greyed), L typed 16 (doubled around the first point), closing on the first point (closed, area 10 m²), double-click finish, right-click finish (no menu; 2 points became a line), Esc with one point (nothing), Shift (exactly 15°), snapping onto another shape's corner and a guide to its own point, Ctrl+Z while drawing (last point back), choosing another tool while drawing (kept, with the style's colour and shadow); the + near the end of a selected dashed red bent arrow (screenshot), the label and pointer on it, a drag from it then a click and Enter (one object, same id, colour, dashes, width, arrowhead moved to the new end, the arc kept as curves), the right-click menu (`Continue line` from the start, then clicking the other end closed it), Backspace with nothing added (the line unchanged and selected), the + in Edit points; joining 4 of 5 lines (out of order, one reversed and 0.3 world units off, a bent arrow; arrowheads kept at the outer ends, style and place of the back-most, the fifth outlined orange with a toast; screenshot), one undo, four lines of a square (closed, 9 m²), the Combine menu and right-click entries, lines that do not touch (toast, nothing changed); splitting a 4-point polyline at a point (a line and a polyline, arrowheads at their own ends), splitting on an edge, opening a rectangle at a corner; the bottom bar for 6 mixed shapes, 5 lines, a group, while drawing, in Edit points (edge under the mouse) and in Select (piece highlighted, screenshot); duplicate, mirror, group, the saved JSON, PDF and PNG export; no script errors.

**Round 22, 2026-11-03: arrays.** His wish: something like AutoCAD's ARRAY, simpler and intuitive; the design was left to the AI (decisions above). Rectangular and polar arrays in a small panel with a live preview, `Shift+A`, a button at the end of Arrange, `Array…` / `Edit array…` in the right-click menu; the result is a group that remembers its settings. Tested in the browser pane on the test server (real Shift+A, clicks, typing, Enter and Esc; scripted field input for the rest): rectangular 4 × 2 with typed `+1`, the row direction button, Gap and `=0.5` (positions exact), Enter (one undo step, one group, copies with shadows, not locked); right-click on a copy → `Edit array…` with its values, switched to Polar, Count 8, `Pick centre` with a click, Turn copies off, OK (same group, one more undo step), Undo / Redo; a mixed selection of a turned rounded box and a bent arrow from one group, a dimension, a locked text, a freehand line and a free shape, 3 × 2 (all types moved exactly; the original text stays locked, its copies not; one group); a polar array with Turn copies turned 37° as a whole, resized × 2 and a rectangular one resized × 0.5: Edit array + OK leaves every position unchanged; the original alone moved: the stored centre is used; copy and paste of an array (a second, editable array); grouping an array with another box (plain group); Ungroup (no array data left); 40 × 30 (red message, OK greyed), 1 × 1 (OK greyed); a plan in the selection (toast); Undo, a tool and a new tab while the panel is open (cancelled, nothing changed); Delete and R while the panel is open (ignored), the wheel (zooms), Esc on the canvas and in a field; typing in the fields: `+2`, `=-90` (clockwise), `-10` on 4.5 m (turns left, 5.5 m), `2 m + 50cm`, a negative gap (overlap), centre `=0` / `=0` (exactly the zero point); a turned polar of a box, an arrow and a dimension (screenshot); 974 copies (21 ms per keystroke, drawing 26 ms, OK 18 ms); save JSON, PNG and PDF export; no script errors. Found and fixed while testing: a click on a direction button right after typing was lost (its icon was redrawn under the mouse), a half-typed field could undo a tab switch made after it, the counter-clockwise and clockwise icons were swapped, the default spacing was not a round number.

**Round 22b, same day: array direction icon, diameter.** His feedback on round 22: "everything seems to be working great"; the polar direction arrow "looks a bit weird", and he wanted to type the diameter of a circular array. Built as in Decisions (Arrays). Also: a field left with an entry that does not count (for example a diameter of 0) shows its value again, and a field's typing always starts from what it shows when it gets the focus (its remembered value is dropped on blur). Tested in the browser pane: the diameter at the start (3.2 m for a 1.2 m circle: round), typed 6, `+2` (from the value at focus), 10 after moving the centre to the right of the original (the centre stays on that side, 5 m away), 0 (refused, the field shows 3.2 again), the diameter following a typed centre, 8 copies at 5 m with OK (stored centre 2.5 m below), the two icons drawn large (clear arc with a head, screenshot); no script errors.

**Round 23, 2026-11-03: snap points, Space = repeat.** His two wishes, agreed in a coordinating chat (the snap point's look and details left to the AI): 1. a point or small cross placed on an object and grouped with it that gives a snap point there (the entry of a tank, to draw a pipe right up to it), with an optional name; polar arrays get one at their centre. 2. Space repeats the last tool or command like AutoCAD, while holding Space and dragging still pans. Built as in Decisions (Snap points, Space = repeat). Tested in a separate Edge app window (own profile, DevTools protocol, real mouse and key events; the browser pane was not shown): S, a point snapped exactly onto the end point of a circle, a second one with Alt (free), Delete and Undo, Esc keeping the new point selected, a click selecting it (bottom bar, W greyed, X shown), double-click → name dialog with the focus in the field, typing and Enter; Shift + click the tank and Ctrl+G (one group); the right-click menu (`Name…`) renaming it; dragging the grouped tank by its outline: the snap mark "Entry" appeared and the point landed exactly on the start of a polyline (tank and point moved together); a group handle drag (resize) leaving the point at its spot on the tank; turning the group 90° and mirroring it (the point stays on the tank, no angle on the point); hovering with the Line tool (ring mark and the name box, screenshot); a box corner nearer than the snap point (the snap point wins within 12 px, the corner beyond); a dimension from the snap point to a corner (exact); Duplicate of the group (the copy has its own named point); PNG export (no pixel of the mark's colour) and PDF export; the saved JSON; a polar array (a `Centre` point at the exact centre, in the group, `arr` -1), `Edit array…` from the right-click menu on the centre point (count 8: same point id, same place), the whole array moved and Edit array (the centre follows), switched to rectangular (point removed), Pick centre snapping onto a named snap point (exact); Edit points dragging a corner onto a snap point (exact). Space: after a rectangle (tool rect, "Repeat: Rectangle"), held with a drag (panned 100 px, no repeat), a polyline of 3 points finished by Space, Space again (Polyline tool), after the first click of a rectangle (nothing), Shift+V then Space on another triangle (mirrored), an array then Space on another box (opens with the last array's numbers: polar, count 5), construction cross, snap point and Edit points repeated (Edit points: Space finishes it), Space in the X field and in the text editor and the name dialog (a space typed, no repeat), with the array panel open (only panning), a 900 ms hold (no repeat). Found and fixed while testing: the status bar showed "undefined" after the repeat note for the shape tools. No script errors from the tool (messages only from built-in Edge extensions of the test profile).

**Round 23b, same day: the centre point of polar arrays.** His feedback on round 23: "everything looks great"; the centre point should be deleted when a polar array is ungrouped, and it needs no automatic label. Built as in Decisions (Snap points). Tested in the Edge test window: a new polar array (centre point without a name), Edit array + OK (still none), Ctrl+Shift+G on the whole array (centre point gone, the six boxes stay and are selected, another named snap point untouched), one Undo (array, group and centre point back); no script errors.

**Round 24c, same day.** His answer: `Select all` and `Select all <kind>` belong in the right-click menu; his question why the array panel does not close on a click on the drawing (answered: on purpose, change offered). Built as in Decisions (All of one kind). Tested in the browser pane: the menu on a rectangle (real right-click: `… Copy style / — / Select all / Select all rectangles`), a cloud, a text, a dimension (also `Apply this style to all dimensions`); `Select all rectangles` took all four rectangles (one locked, two in a group) and not the cloud ("4 rectangles selected, …, 1 locked"); no script errors.

**Round 24b, same day.** His feedback on round 24: remove the array from the right-click menu; while Copy style waits he cannot see whether the click hits the object or something below it; `Select all dimensions` / `Apply this style …` only when a dimension is selected, like `Shape` for boxes. Built as in Decisions (Copy style target, All of one kind, Arrays). Tested in the browser pane: the menu on a box (no Array, no "all" entries; `Shape` there) and on a dimension (no Array; both dimension entries); Copy style from a red, hard-shadowed box with real mouse moves: over a yellow box inside an empty box (the yellow box outlined blue, brush pointer), inside the empty box's middle (nothing, arrow), on its outline (the empty box outlined blue), a click there (it got the red style, tool back to Select, outline gone); the blue frame of a text block and the overlay of a dimension drawn without errors; no script errors.

**Round 31b, same day: the centre line as a screen helper.** His wish: the centre line in the colour of the snap point tool and not in exports. Built as in Decisions (Pipes). Tested in the headless Edge on `file://`: the screen shows the pink dash-dot line; PNG and vector PDF of three pipes contain no pink pixel. He also asked two questions (a middle grip on polyline pieces like AutoCAD's, a guide along the line's own direction when dragging an end point): answered with advice, not built.

**Round 31, 2026-11-04: the Pipe tool.** Agreed with him in the coordinating chat (he draws piping, for example DN250 with outside Ø 273 mm, and wants standard bends without drawing arcs; his choices: two outlines plus a centre line, standard editable values, one bend type per pipe, an optional label; key I, the corner override, `Make pipe` and Edit points suggested by the chat, accepted). Built as in Decisions (Pipes). The AI looked up the radii (EN 10253-2 as reproduced by Zickwolff): his DN250 values 3D 381 and 5D 650 agree with the table (not 635 or 2.5 × 273 = 682.5). Tested in a headless Edge driven through the DevTools protocol (the browser pane was hidden), on http and on `file://`, light and dark: I, four clicks, Enter → a DN250 pipe with two 3D bends, length 10.673 m along the centre line, equal to the hand calculation (110 − 4 × 3.81 + π × 3.81 world units); a 0.5 m piece between two 90° bends → both bends R 0.25 instead of 0.381 and two red rings; a two-point pipe stays a pipe; typed lengths (4, Enter; 2, Tab, 270, Enter) → corners at 4 m and 2 m down; right-click a polyline → `Make pipe`; right-click a corner → `Bend at this corner` → 5D (R 650, the pipe's own 3D marked); the panel on hover: DN100 for the selected pipe (corners unchanged, the 5D corner R 270), `Label`, Undo / Redo one step each; Edit points: dragging a corner moves its bends, the corner menu shows the bends, a double-click only explains; duplicate, copy / paste, mirror, a 4-copy array, `Continue pipe` and the `+`, Space repeats Pipe, a line snapping to an outline end, `L` = 10 m typed → 10.000 m; save (the pipe record in the JSON); the table window (DN250 row 273 / 254 / 381 / 650, a value changed, a bend type added, kept in `localStorage`); a scale change keeps the real diameter; PNG and vector PDF of three pipes (fill, label, 45° / 135° turns, both turning directions, a too short piece) rendered back with pdf.js: the same picture (4 % of the ink pixels differ: anti-aliasing and Helvetica), no red rings in either. Not tested: on his own screen and mouse, real Ctrl+C / Ctrl+V between windows, very large drawings with many pipes (each pipe's geometry is computed when drawn).

**Round 30d, same day: snapping along a held direction, crossings.** His wish: pull a line from a corner straight down until it meets an object; he showed AutoCAD's object snap list and asked which snaps make sense for quick sketches (no AutoCAD replica, no features just because they exist). The AI's advice: no list and no settings menu; Shift keeps snapping along its direction, and crossings of two outlines; he then reported that in Edit points the dashed guide held the point straight but vanished near an outline, which the AI added to the same fix (guide × outline); his answer "Yes, build both". Built as in Decisions (Snapping). Tested in the browser pane with scripted pointer events: Shift line from a rectangle's corner down onto a slanted line → exactly vertical, end exactly on the slanted line (mark `edge`); the same with Alt → no snapping; a line started at the crossing of two lines → exactly at the crossing (mark `cross`); Edit points, the lower end of a vertical line dragged without Shift to 2 px beside a slanted line → straight below on it with the guide shown; the same with Shift, and dragging the end handle in Select with Shift → the same point. `file://` loaded in a headless Edge without errors.

**Round 30c, same day: the proportion lock on for circles and Shift squares.** His question whether the lock should be on by default for a circle and for a square drawn with Shift; the AI advised yes for those (not for shapes whose typed sizes only happen to be equal) and named the cost (stretching needs the chain link off first); his answer "Yes, build it". `lockAspect = true` (the existing per-shape lock, round 6) is set by tools.js `makeShape` when Shift squares a box form (drag), by `typedShape` when Shift made a box square in click mode (not when two different sizes were typed), and by `circleShape` for every circle (typed or not; not Shift's free oval). Oval mode with Shift (a circle) is locked too, as are Shift-drawn triangles, diamonds and clouds (Shift = equal sides for every box form). Tested in the browser pane: circle by clicks and typed (`3`, Enter → 3 × 3 m, lock and chain link on), Shift oval from the centre (no lock), rectangle with Shift by drag and by clicks (lock), plain rectangle and oval (no lock), Shift with W 4 and H 2 typed (no lock), Shift with only W 4 typed (4 × 4, lock), oval mode with Shift (lock); typing W 10 on a locked circle gave 10 × 10 m; the chain link switched it off.

**Round 30b, same day: cloud icon in the Shape menu, apply a style to all of any kind.** His reports: the `Shape ▸` submenu still showed the old cloud icon; `Apply this style to all dimensions` should exist for every kind. `ICON.cloud` (16 px grid) is now `cloudIcon(13, 9, 2.6)`: four bumps across, three down, like the toolbar's round 29 icon (four other sizes compared enlarged), frame on half pixels; the right-click menu ends with `Apply this style to all <kind>` for every kind but snap points (`DT.styleToKind`, round 24, already worked for every kind), greyed with only one of the kind. Reverses round 24b's "dimensions only" for this entry, at his wish. Tested in the browser pane: the entries for rectangles, texts, clouds (greyed with one cloud), none for a snap point; applying a rectangle's red 2 mm line to all three rectangles (the cloud untouched), a bold 7 mm red text to all texts (their words kept), Undo back; the Shape submenu in a headless Edge at 100 % and 150 %, light and dark, enlarged.

**Round 30, 2026-11-04: circle and oval, Copy style icon.** Agreed with him in the coordinating chat: he struggled to draw circles (typing both sizes or remembering Shift); his choice: a circle from the centre with the diameter as its one typed size. Built as in Decisions (Circle and oval, Copy style icon). Tested in the browser pane (http, scripted pointer events and real key presses): C, click, `0.5`, Enter → an ellipse box of exactly Ø 0.5 m centred on the click, tool back to Select, the circle selected; click, move, click (Alt) → diameter = 2 × the mouse distance; drag from the centre; Shift drag → a 120 × 60 px oval centred on the press; centre snapped onto a rectangle's corner and the second point onto the opposite corner → radius equals the diagonal; Enter without a size → the toast; Tab keeps one box; Oval: corner to corner, W and H boxes, Shift = circle; O / C set the mode and `dt.ellipse`; Space repeats Circle and Oval (also after the mode changed); the toolbar icon and tip follow the mode; the panel opens on hover and a pick takes the tool. `file://`: a headless Edge at 100 % and 150 %, light and dark, with real key and mouse input (C, click, `0`, `.`, `5`, Enter → Ø 0.5 m; O → oval; no errors), and enlarged crops of the panel, the toolbar icons and the Copy style button in all four. Not tested: on his own screen and mouse.

**Round 24, 2026-11-03: export without dimensions, export window, all dimensions at once.** His three wishes, started by the coordinating chat with an agreed baseline; the design of item 3 left to the AI. Built as in Decisions (Export without dimensions, Export window, All of one kind). Tested in the browser pane on the test server (real clicks, right-clicks, keys and wheel; synthetic pointer events for a dragged window): right-click on a dimension inside a group (menu: `Select all dimensions`, `Apply this style to all dimensions`), Select all (4 dimensions: grouped, locked, others; bottom bar "4 dimensions selected"), the red line colour and width 1 mm clicked in the style bar (all four, also the locked and the grouped one; one undo step each), decimal places 2 from the panel (all four); `Apply this style …` from a blue, bold, 5 mm, white-background, soft-shadow, 1-decimal dimension (all four have it; texts `<> a` and `W <>`, offsets, points, lock and group unchanged; one undo step; Undo / Redo; the style for the next shapes has it, the box fill not; a new dimension drawn with the tool got it); the menu names on a line, an arrow, a text and a snap point (no Apply entry), greyed with only one of a kind. Export dialog: the dashed frame of the area; Dimensions unticked (whole drawing smaller, PNG without a pixel of the dimensions' blue, "Without dimensions."); choosing `Window` (dialog steps aside, hint), Esc (dialog back, area back to Whole drawing, no window); `Draw window…`, two clicks snapped to the corners of two boxes with a wheel zoom in between (window exactly 30, 40 to 135, 75 world units; dialog back with "Window 10.5 × 3.5 m"); PNG 1240 × 413 at 300 DPI with the cut box outlines in the edge pixels; PDF "Same as area" page 105 × 35 mm (rendered back with pdf.js); A4 fit; Cancel and Ctrl+E (Window and the unticked box still chosen, frame shown); both in the saved JSON, not in the undo snapshot; after a reload, in a new tab (Whole drawing, box ticked) and in a drawing opened from the saved JSON (Window, unticked); a window dragged with Alt across a test PDF plan and a box (free corners; the plan cut at the window, white below the plan, the box cut at the left edge); no script errors.

**Round 21b, 2026-11-03: shadow bug, shown style values.** His report: a dimension with a soft shadow set to small, the next dimension copied it, he switched it off, the next one had none, he switched soft on and the menu said small while the shadow was medium (clicking small "again" made it smaller); he wants a new shadow to start at the standard, the copying to the next shape kept, and every tool checked for the same. Cause as in Decisions (Shadow, Standard shadow). Fixed, and all style settings checked the same way (Decisions, Shown style values). Tested in a separate Edge app window (own profile, DevTools protocol, real mouse clicks and key presses; the browser pane was not shown), every case also run against the last commit to see the old behaviour: his exact steps with four dimensions (old: drawn 1 mm, menu 0.5; now 1 mm and Medium, the fourth copies the third); shadow on, off, on with a red small leftover style for rectangle, rounded rectangle, circle, triangle, diamond, cloud, line, polyline, arrow, bent line, freehand line, text and a picture (each: standard medium dark grey, menu the same, the next shape of the same tool copies it); two shapes selected, one with a large red shadow, Glow (it keeps red / large, the other gets the standard, the next shape copies the first); a shadow saved without colour and distance (menu medium, Copy style gives medium); Copy style from a shape without shadow, then Soft (standard; old: the target's earlier red small came back); a triangle joined from three lines while the style fill was blue (fill row none, old: blue), label top marked, a fill click fills it; a line and a pink box selected (fill row and text height of the box); Copy style from a real open freehand line drawn with a blue style fill onto a green box (stays green, old: blue); from an Auto dimension onto a 2-decimal one (Auto); a cloud without stored bump (Medium, was already right); two Undos; the saved values; a picture of the two shadows (identical); no script errors from the tool (one message from a built-in Edge extension of the test profile).

**Round 25, 2026-11-03: two colour palettes.** His wish with his own hex codes (made in OKLCH, checked for APCA on white): shapes can have brighter colours, text needs more contrast, and the thin lines of PDFs and screenshots should use the text colours so they stay visible on white. The one palette of round 20 became two (decisions, Two palettes): the shape palette for Line (also dimension lines), Fill and Shadow; the text palette for the text colour and the line colour of pictures and plans. Each with 12 places of its own (`Edit colour…`), its own `Reset to default colours` (the question names the palette) and its own own colour, all kept in the browser. Places he had set himself in the one palette stay in the shape palette; the text palette starts with its defaults. The tips of the swatches say which palette they belong to. Tested in the browser pane: the rows use the right palette (Line, Fill, Shadow: shape; Text, picture / plan line colour: text); an old stored palette with one edited place keeps that place in the shape palette, its old default places get the new shape colours, the text palette starts with its defaults; `Edit colour…` on a text place changes the Text and the picture line colour rows only and is remembered; `Reset to default colours` of the text palette resets only that one; the text own colour is separate from the shape own colour; clicking places colours a selected box's line, fill, shadow and label with the right values; the bar looks as before (same number of swatches). Not tested: the browser's own colour window (the test set the colour on the hidden input), how the colours look on his screen and plans.

**Round 29e, same day: the dialog dropdowns.** His answer to the AI's offer: "Yes, match them". Built as in Decisions (Units: dialog dropdowns). Tested in the browser pane: all six dialog dropdowns dressed; in Export, `PDF` picked from the list set the value, showed the Paper rows and updated the info line; Area listed its four choices with Plan greyed (no plan), `Selected shapes` picked, Up stepped back to `Whole drawing` skipping the greyed one; the button kept its width (99 px) when the choice changed; the Paper list opened inside the window. Look checked in a separate headless Edge in both modes (Export with the Area list open over the dialog).

**Round 29d, same day: the unit menu.** His report: the m / cm / mm dropdown is not designed to fit the rest and does not look like the other dropdown menus. Built as in Decisions (Units). Tested in the browser pane: picking `cm` changed the unit everywhere (fields, grid), marked it, closed the list and made one undo step; Undo brought `m` back on the button; a click elsewhere and Esc close the list. Look checked in a separate headless Edge at 150 % in both modes (the list open under the button, beside Snap and Grid).

**Round 29c, same day: our own hand pointer.** His question: the pointer became a neon green hand when moving the view (Move view tool, Space); did the AI design that? No: it was the browser's own hand pointer, coloured by the lime green pointer colour saved in his Windows accessibility settings (read from the registry). Built as in Decisions (Hand pointer for moving the view). Tested in the browser pane: the pointer is our open hand with the Move view tool, the closed hand while dragging, open again after it; Space held over a drawing tool gives the open hand, Space + drag the closed one, and the tool's own pointer comes back when Space is released; the middle mouse button drag gives the closed hand; the browser accepted the pointer (computed style). Both hands checked enlarged on white, dark and grey-blue. The pointer itself on his screen could not be seen (screenshots have no mouse pointer).

**Round 29b, same day: the curves at the foot of the open tab.** His report with two screenshots: on the first tab the lower right corner was square, and on a middle tab the curves went away while the mouse was on it. Cause: the rules that hide the thin lines between tabs (at the first tab, on a hovered tab) also hid the active tab's right curve, which uses the same CSS place (`::after`). Fixed by limiting them to inactive tabs. Tested in the browser pane with real mouse moves: first tab open (with and without the mouse on it), second tab open with the mouse on it and on the tab before it; both curves shown each time (computed style), the lines still hidden where they should be; enlarged view of the first tab open in both modes (headless Edge, 150 %).

**Round 29, 2026-11-03: tabs like Obsidian, chain link after H, cloud icon, hover panels in one step.** His four wishes, passed on by the coordinating chat: tabs like his screenshot of Obsidian (the active tab flowing into the bar below, the others behind it with thin dividers, no frames); the proportion lock (chain link) between H and R so Tab goes W → H at once; a revision cloud icon that looks like the medium cloud; picking an option in a toolbar hover panel must also choose the tool (he picked a bump size, then drew, and got no cloud). Built as in Decisions (Tabs: look; Revision cloud: tool icon; Hover panels in one step). Tested in the browser pane on the test server: three tabs in light and dark, the hover pill and the divider hidden next to the hovered and the active tab; real mouse: hover the cloud button, click `Small`, drag on the canvas → a cloud with 3 mm bumps; with that cloud selected `Large` changed it and Select stayed; hover the arrow button, `Dot`, drag → an arrow with a dot head; scripted: decimals took the dimension tool, the smoothing slider the freehand tool on its first `input`, `Cross` the construction line tool, a cloud selected and an arrowhead picked → arrow tool, selection gone; real Tab keys W → H → R → X on a rectangle (W → H → X on a cloud, whose R is greyed); the chain link still toggles; the Size group as wide as before. Enlarged pixel views (headless Edge, 150 %) of the tabs in both modes and of four cloud icon sizes beside the panel's medium icon; the app from `file://` in headless Edge (dark, the new icon and the link after H, no errors).

**Round 28, 2026-11-03: typed sizes while drawing, corner radius dots.** Agreed with him in the coordinating chat: AutoCAD-like typed sizes while drawing (he left the design to the chat, which suggested the boxes on the shape) and Figma-like corner radius dots (his choices: shown when hovering a selected rectangle; all four corners together). Built as in Decisions (Typed sizes while drawing, Corner radius dots). Tested in the browser pane on the test server, light and dark: R, click, real keys `4`, Tab, `2`, `,`, `5`, Enter gave exactly 4 × 2.5 m, one undo step, grown up and to the left towards the mouse; the boxes followed the shape and the bar's W / H showed the same; a line with length 5 and angle 30 (counter-clockwise), only a length (the mouse's direction), an arrow at −45°; units and calculations (`50cm`, `1+1`), letters swallowed while typing (`r`, `v` did not switch the tool); a circle with W typed and Shift; Esc cancelled; a second click with only W typed (the mouse gave H); Backspace back to the mouse value; a polyline typed piece by piece (3 m at 0°, 2 m at 90°, 1.5 m in the mouse's direction) and finished with Enter, Backspace first correcting and then taking the last point back; press and drag unchanged (no boxes). Dots: shown when the mouse is over the selected rectangle (with the "Corner radius" tip), a real drag of a dot gave R 1.7 m on all four corners; scripted: clamped at half the shorter side with the `R` field following during the drag, one undo step back to sharp, the stored radius kept when the box shrinks and restored when it grows, dragged back to 0 = sharp (`rect`), Shift = whole metres, a box turned 30° (dots in its turned corners, the drag along its diagonal), none when locked, too small, an ellipse, the mouse outside. `file://`: a separate headless Edge with its own profile on `index.html` (no script errors; real keys typed a 3 × 2 m rectangle, a real drag of a dot gave R 0.5 m). Found while testing: Shift held on the press of a dot deselected the rectangle (now the dot wins); the bar's angle field counts a line clockwise (open question, section 5).

**Round 27, 2026-11-03: arrowheads, stepping number fields, opacity fields.** Agreed with him in the coordinating chat (his answers: three arrowheads filled / open / dot; Up / Down keeps the decimals, +1 → 3.35; dimensions keep filled heads; only the two opacity sliders become fields; the rest suggested by the chat and accepted). Built as in Decisions (Arrowheads, Stepping number fields, Opacity fields). Tested in the browser pane on the test server (real mouse clicks, keys and wheel where possible): the panel opened by hovering the Arrow tool in both modes, `Open` on a selected arrow (its look, the style for the next ones, the button marked, the focus left), a new arrow drawn with two clicks getting the open V, all three heads on lines, bent lines (also dashed) and polylines, a thick open arrow with a hard shadow, a dimension still filled; pixel checks of the tips (open V at the end point, dot centred on it); a PDF export rendered back with pdf.js next to the screen; `toPoly` / `polyTidy` / Join lines keeping the look, the file holding `arrowType`, an old line without it drawn filled. Fields: W 2.35 → 3.35 → 2.35 m exactly by real Up / Down keys, no nudge, Shift ×10, three steps = one undo step, Enter ends the burst, two Undos back to the start; the wheel over the focused H field (no zoom), over the unfocused W field (nothing), over the canvas (zoom); R up to half the shorter side and down to 0 (sharp corners again), X / Y negative, angle, line width in 0.1 mm steps, the text height list at both ends, grid, fill and picture opacity (also typed 40, +15, 5 → 10 %, 150 % → 100 %); the array panel (columns down to 1, X spacing to 0, Shift, touchpad amounts adding up; no undo step); `+1` typed and then Up. Bars: all 120 button and field positions identical to the last commit at 1800 px wide. Contrast of the new panel and fields in both modes 4.7:1 or more (the same tokens as the other panels). `file://`: a separate headless Edge with its own profile on `index.html`: no script errors, the panel, a step and the wheel work. Found and fixed while testing: Join lines took the head look of the back piece even when the kept head came from another piece; an opacity typed after a step added to the value from when the field was clicked.

**Round 27f, same day: the none sign and the colour wheel.** His wish: redesign the "no line / no fill" swatch (the red line and reddish corners looked weird) and the own-colour field of every colour row (out of place, not clear what it does). Built as in Decisions (Swatch signs). Tested: enlarged and at real size in light and dark (style bar, text menu, shadow menu; headless Edge on `file://`), the ⊘ marked for a box without fill, the colour wheel's input and change (the own colour, its swatch in every row of the palette and the selection's fill follow), no script errors. Not tested: the browser's colour window itself (opened by a real click only).

**Round 27e, same day: Inter as the interface font.** He asked which fonts are used (interface Segoe UI, drawing Arial, PDF Helvetica), was not happy with the Windows font and asked for the most legible screen font, with three or four choices and Segoe UI as the fifth. The AI compared them (Decisions, Interface font) and recommended Inter; his choice: "Inter". Built as in Decisions. Tested in a headless Edge on `file://` (the font file loads, no errors) and on the test server in the browser pane: pictures of both bars in light and dark against the last commit, enlarged buttons and fields (centred, the weight compared at 400 and 450), the text menu in dark, the measured lengths of the bars, the widest values in every number field (`-123.456`, `12345.67`, `100%` fit), the keyboard window; the canvas text editor stays Arial.

**Round 27d, same day: group words, equal spaces, text button, app icon.** His feedback on 27c: "cleaner and less cluttered". His wishes: the group words in normal case and bold (Figma's section titles as the example, screenshots in both modes); a redesigned text colour button (it looked old, the A not centred over the colour bar); a sharp app icon (blurry); all big spaces the same (style bar 25 px against the top bar's 21 px; inside Arrange the medium spaces stay). Built: words 12 px semibold in the text colour; one 20 px gap in both bars; the text button an icon on the 16 px grid (the A with 1 px lines symmetric about x = 8, crossbar on a whole pixel row, under it an 11 × 3 bar in `--tc` with the faint swatch ring) plus the menu arrow (`menuBtn`), the A menu itself unchanged; the app icon: the old file had soft edges at every size (smoothed corners and a half-transparent rim all round, edges between pixels), now drawn per size with every straight edge on whole pixels (`windows/make-icon.py`, Pillow: 16 times larger, reduced with a box filter), sizes 16, 20, 24, 32, 40, 48, 64 and 256 px, the cut-out from 24 px up. Tested: pictures of both bars before / after in light and dark (headless Edge, 1536 × 864), the text button enlarged in both modes, its menu, a red text colour in its bar, the measured spaces, the icon enlarged at every size, no script errors. He asked which fonts are used: the interface Segoe UI (Windows' own, Arial if missing), text in the drawing Arial on the screen and in PNG, Helvetica in the PDF (the same letter widths, so nothing moves).

**Round 27c, same day: no divider lines in the top bars.** His question whether the vertical lines of the top bar and style bar are needed (he wanted it simpler; the left toolbar's lines make sense to him). The AI's advice: remove them, keep the space; the words of the groups and the grey fills of the buttons carry the grouping. Built: the lines transparent (style bar groups, the top bar `.sep`), inside Arrange 12 px instead of a line. Pictures before / after at 1536 × 864 in light and dark from a headless Edge (last commit served separately); the rows and every position the same except Arrange 10 px narrower.

**Round 27b, same day: the opacity field like Figma's.** His wish with two screenshots of Figma's Opacity field (light and dark): a new icon and the Figma look, but not as long. Built as in Decisions (Opacity fields): the dotted-square icon and `100%` in both opacity fields, 68 px. Tested in the browser pane: typing `40`, `+15`, `30 %`, Up / Down, Shift, the wheel (the field shows `95%` …, stored 0.95 …), one undo step per burst; the icon enlarged in light and dark next to the radius field; the rows of the style bar at 11 window widths from 1280 to 1920 px compared with a 60 px field (the same bar height everywhere, one group on the other line at 1280, 1600 and 1720 px).

**Round 26d, same day: Figma's grey inside the icons.** His feedback on 26c: the icons look much better and sharper; the solid black (Unite, order buttons) stands out too much in light mode; build them the way Figma does (his screenshots of Figma's Combine menu), keep the icons; Straighten only a line, a dot and a dotted line. Built as in Decisions (Icons). Tested in separate Edge app windows at 100 % and 150 % in both modes: the bars, Combine and Align menus, all 107 positions unchanged, no script errors.

**Round 26c, same day: sharp icons, active buttons.** His feedback on round 26b: "much, much better"; but the active buttons in dark mode (blue icon on a blue fill) looked wrong and hard to read, and the icons had thick, blurry lines next to Figma's, the Arrange icons an odd in-between grey, the mirror triangles hard to tell apart, Straighten weird. Agreed with him on the blue (measured: the blue icon Lc 62, a white one Lc 86): the icon keeps its colour, the fill shows the state. Built as in Decisions (Icons). Tested in separate Edge app windows at 100 % and 150 %: pixel rows through the icons (one dark pixel per line), all 107 button and field positions the same as before, both modes, all menus and panels, no script errors.

**Round 26b, same day: the flat look.** His feedback on round 26: he did not like the frames and the bottom edges; Figma's interface (screenshots in light and dark, with hover states) looks cleaner, simpler, flat, with subtle hovers; slightly more contrast than Figma, guidelines loosened. Colours read from his screenshots and made a step stronger (Decisions, Light and dark mode). Fields and buttons became soft grey fills without frames, the bars all white (light) or `#2c2c2c` (dark), neutral greys, the toolbar icons straight on the bar, the active tool and toggles blue, menus plain rows. Measured again with the round 26 script in both modes (21 scenes): normal text at least 4.3:1 light and 5.2:1 dark, icons at least 4.7:1; the field letters were lifted one step after the first measurement (4.35:1 light, Lc 53 dark), the dark greyed notes too (Lc 21). Tested in separate Edge app windows with a real mouse: the faint frame on a hovered field and the darker fill on hovered buttons in both modes; no script errors. Layout and sizes unchanged (the 1 px borders stay, transparent).

**Round 26, 2026-11-03: dark mode, contrast check of both modes.** Started by the coordinating chat: a dark mode for the whole interface, and a measured contrast and legibility check of both modes (his concern: the grey box of the number fields was hard to tell from the white around it). Built as in Decisions (Light and dark mode, the measured table below it). Measured first, then fixed: a script with APCA-W3 0.1.9 (checked against the published values: black on white Lc 106.0, #888 on white 63.1, white on #888 -68.5) and WCAG 2 for the key pairs, and a second one in the page that measures every visible text and icon against what it really sits on. Before: field fill against the bar Lc 0 / 1.07:1, field letters and units Lc 42 / 2.3:1, menu shortcuts 2.5:1, white swatch border 2.5:1, disabled field text Lc 23, greyed group words Lc 25. Tested in separate Edge app windows (own profiles, DevTools protocol, real mouse and keys) and in the browser pane: the audit in 21 scenes in both modes (no failures left), real clicks on the switch (instant, remembered after a reload, the focus leaves the button, a second window follows at once with icon, tip and `theme-color`), first start without a choice following Windows dark (emulated) and light, canvas pixels and a PNG export identical in both modes, no script errors. Found and fixed while testing: the switch kept the keyboard focus (its icon is redrawn in the click, so the general blur could not find the button); the muted grey had 4.4:1 on the new greyer bar; dark greyed groups did not look greyed enough. Screenshots before / after of the main screen and the menus in both modes were saved outside the repository for him.

**Round 25b, same day: new shape colours, two test drawings.** He asked for a test drawing to judge the palettes (`colour-palettes-demo.dtool` in the tool's folder, not in Git: one column per colour, rows for a filled box, a light fill with a label, a circle with a shadow, lines 0.5 / 0.25 mm with an arrow, hairlines 0.13 mm in the shape and in the text colour, text 3.5 / 2.5 mm, a dimension, a box with a label). Then he sent a second table: the text colours stay, the shape colours change (the yellow looked brownish: lighter and hue 97 instead of 88-90; red lifted; orange, green, blue, purple a little lighter; pink a tiny change; cyan and brown unchanged; values in decisions, Two palettes). Built: the new shape defaults; places still on the round 25 shape defaults move to them; a second test drawing `colour-palettes-demo-v2.dtool` with the new colours, so he can compare. Tested in the browser pane: a stored round 25 shape palette with one place of his own gets the new colours and keeps that place; the text rows are unchanged; the V2 drawing opens and shows the new colours. Not tested: how they look on his screen.

---

## 7. Files

| File | Content |
|---|---|
| `index.html` | Page layout: top bar (with Snap, Grid), style bar (with Arrange), toolbar, canvas, text editor, dialogs (scale, calibration, real size, restore backup, export, help), Picture group, pop-ups (text menu, plan fade, align, combine, freehand smoothing, cloud bumps, arrowheads (round 27), construction lines, shadow, right-click menu and its Shape submenu, the array panel, the pipe panel `#pipePop` and the pipe table window `#dlgPipes` (round 31)). Loads all scripts in order. |
| `css/style.css` | All styling. At the top the colour tokens of the interface: light on `:root`, dark on `:root[data-theme="dark"]` (round 26). |
| `js/pipe.js` | Round 31: pipes: the standard table and his own (`dt.pipeTable`), the next pipe (`dt.pipe`), the geometry of a pipe (bends, outlines, centre line, label, length, bounds, hit test), Make pipe, changing size / bend / one corner, the bottom bar text. |
| `js/core.js` | Global `DT`, document model, undo history, geometry, hit testing, units, dimension geometry, migration of old files. |
| `js/render.js` | Drawing of all shape types (`DT.drawShape`, shared by screen and export), selection handles (also around several shapes), grid, snap marks, overlays, zoom and fit. |
| `js/snap.js` | Snapping: snap points and outlines of each shape, targets in view, `snapPoint`, `snapMove`, grid spacing. |
| `js/tools.js` | Mouse handling on the canvas for all tools, text editing, which style values each shape type accepts, edit commands. |
| `js/points.js` | Edit points (round 20): the tool `node` (selecting, moving, adding and removing points, handles, its right-click menu, drawing the points). tools.js passes the mouse to it while the tool is active. |
| `js/arrange.js` | Groups, align and distribute, combining shapes with Clipper (outline conversion, divide). |
| `js/array.js` | Arrays (round 22): the array panel, its live preview (render.js draws `DT.array.list()`), building the copies, `Edit array…`, the centre snap point of polar arrays (round 23). |
| `js/picture.js` | Pictures: image store, loading cache, white see-through, adding pictures, crop geometry, copy/cut/paste events (screenshots and shapes via the system clipboard). |
| `js/plan.js` | Plans: file store, geometry (`planMatrix`), reading PDF pages, whole-page and sharp pictures with the memory budget, export of plans, cutting pieces out, reading imported files. |
| `js/tabs.js` | Tabs: one drawing per tab, swapping the global state, the tab row, closing with the save question, joining a newer window (BroadcastChannel). |
| `js/pdfvector.js` | `DT.pdfCanvas(doc)`: a stand-in for a canvas 2D context that writes PDF vector operators into a jsPDF page, so `DT.drawShape` draws the PDF export. |
| `js/ui.js` | Builds toolbar and style bar, pop-up menus, Snap/Grid buttons, `DT.ui.refresh()`, size fields, scale and calibration dialogs, toast, keyboard shortcuts. |
| `js/io.js` | New/open/save, importing plans and the scale question, export dialog and rendering, app start. |
| `js/backup.js` | Crash backup in IndexedDB and the restore question on start. |
| `lib/` | Third-party libraries, unchanged. |
| `Setup.cmd`, `Uninstall.cmd` | One-time Windows setup and its undo, double-clicked by the user (CRLF line endings, see `.gitattributes`). |
| `SetupSave.cmd`, `windows/DraftingToolSave.cs` | Optional second setup (round 16e): builds `windows/DraftingToolSave.exe` (not in Git), which opens double-clicked drawings like the first helper and also hands over their path, for the first Save. |
| `windows/DraftingTool.cs` | Source of the Windows helper (C# 5). Built by `Setup.cmd` into `windows/DraftingTool.exe`, which is not in Git. |
| `windows/open-file.ps1` | The same helper as a PowerShell script, used where the built program may not run. Plain ASCII. |
| `windows/make-icon.py` | Round 27d: draws `drafting-tool.ico` (every size on whole pixels). Only needed to change the icon; needs Python with Pillow. |
| `windows/drafting-tool.ico` | Icon of `.dtool` files and of the helper (shown in Greenshot's menu). |
| `inbox/` | Hand-over files written by the helper, deleted after 3 minutes. Not in Git (customer plans). |
| `.gitattributes` | Keeps CRLF in `.cmd` files, also in the GitHub ZIP download. |
| `README.md` | User manual. |
| `PROJECT.md` | This file. |
| `AGENTS.md`, `CLAUDE.md` | Short instructions that AI tools load automatically; they point here. |
| `.claude/launch.json` | Only for testing with Claude Code: starts `python -m http.server 8765`. |
| `.gitignore` | Keeps `.dtool` drawings and PDFs/PNGs in the project root, the built helper and `inbox/` out of Git. |

---

## 8. Data model

A project file (`.dtool`) is `JSON.stringify(DT.doc)`:

```
{
  app: "drafting-tool", version: 3,   // 2 since round 13 (textH), 3 since round 14 (plans); DT.migrate sets it
  mmPerUnit: 100,          // real mm per paper mm; 100 means scale 1:100
  unit: "m",               // display unit: "mm" | "cm" | "m"
  shapes: [ ... ],         // drawing order, last is on top
  grid: { show, size },    // grid on/off and spacing in REAL mm (1000 = 1 m); not part of undo
  images: {                // data of the pictures, each stored once; not part of undo
    "<image id>": { data,  // data URL (PNG from screenshots and cut-outs)
                    w, h } // size in pixels
  },
  origin: { x, y },        // zero point of X and Y in world units (round 17; missing = 0,0); part of undo
  exportWin: { x, y, w, h }, // round 24: the export window in world units (missing = none); not part of undo
  exportDims: false,       // round 24: export without dimensions (missing = with them); not part of undo
  xlines: [                // construction lines (round 19; missing = none); part of undo, never exported
    { id, x, y,            // the clicked point (snap point)
      dx, dy }             // direction, length 1; round 19 lines may also hold x2, y2 (the second click, unused since round 19b)
  ],
  plans: {                 // files of the plans, each stored once; not part of undo
    "<plan file id>": { kind: "pdf" | "image", name, page,  // page only for pdf
                        data,   // pdf: base64 of the whole file; image: data URL
                        w, h }  // size in source units: paper mm of the PDF page, a picture at 96 DPI
  }
}
```
Only images and plan files used by a shape are written to the file (`DT.docForSave`). In memory, images are never
removed while editing, because undo can bring a deleted picture back. Image ids are random
(`i` + time + random) so they never clash when pasting between drawings.

**Coordinates.** One world unit is one millimetre on paper. A PDF page keeps its paper size, so an A3
plan is 420 x 297 units. Real size = world size x `mmPerUnit`. Line widths are in paper mm, text height
(`textH`, capital letter height) in paper mm, so the export looks like the screen. Screen pixels = world x `DT.view.zoom` +
offset (`DT.view.ox`, `DT.view.oy`).

**Shapes.** Colours are `"#rrggbb"` or `"none"`. Ids are `"s1"`, `"s2"`, ... Every shape can have
`group: "g<id>"`; shapes with the same value form a group (one level, no nesting).

```
box:  { id, type:"box", kind:"rect"|"round"|"ellipse"|"triangle"|"diamond"|"cloud",
        radius,          // optional (round 17e), kind "round": corner radius in world units (DT.cornerR)
        bump,            // optional (round 18), kind "cloud": bump size in mm on paper (missing = DT.BUMP 6)
        x, y,            // centre
        w, h, rot,       // rot in degrees, clockwise
        stroke, strokeWidth, dash:"solid"|"dash"|"dot",
        fill, fillOpacity, textH, textColor, text,   // textH: capital letter height in paper mm
        bold, italic, underline, align,  // optional: true; "left"|"center"|"right" (missing = centre, DT.alignOf)
        valign,          // optional: "top"|"middle"|"bottom" (missing = middle, DT.valignOf)
        flipY,           // optional, triangle only: true = mirrored top-bottom (points down)
        lockAspect }     // optional, true keeps w:h fixed
                         // every shape may have locked: true (Lock); copies drop it
                         // round 23: the centre snap point of a polar array is a member with arr: -1 (never copied)
                         // every member of an array (round 22) has arr: its item number (0 = an original), and the
                         // originals array: { kind: 'rect'|'polar', cols, rows, dx, dy (world, signed, dy < 0 = up),
                         // gap (fields show the gap), count, fill (degrees, > 0 = counter-clockwise), cx, cy (centre
                         // from the middle of the originals, world), turn }; Ungroup and grouping with others drop both
                         // every shape except plans may have (round 18) shadow: ''|'soft'|'hard'|'glow',
                         // shadowColor: '#rrggbb', shadowDist: mm on paper (missing = no shadow)
line: { id, type:"line", x1, y1, x2, y2, stroke, strokeWidth, dash, arrowStart, arrowEnd,
        arrowType,       // optional (round 27): 'filled' | 'open' | 'dot' (missing = filled), both ends
        bend }           // optional (round 16): circular arc; distance of its middle from the middle of
                         // p1-p2 along the left normal (as dim offset); missing/0 = straight (DT.arcOf)
text: { id, type:"text", x, y, rot, text, textColor, textH,   // x,y = centre; size is measured
        stroke, strokeWidth, dash, fill, fillOpacity,         // border and background
        bold, italic, underline, align }                      // optional; missing align = left
dim:  { id, type:"dim", x1, y1, x2, y2,   // the two measured points
        offset,          // sideways distance of the dimension line, signed, along the left normal
        text,            // "" = length only; otherwise "<>" is replaced by the length; lines after
                         // the line with "<>" go below the dimension line (DT.dimLayout)
        stroke, strokeWidth, fill, fillOpacity,   // fill = background behind the text
        textH, textColor, bold, italic, underline,
        decimals }       // optional (round 16): 0..3 fixed decimal places; missing/null = auto (DT.fmt)
free: { id, type:"free",
        raw:[[x,y], ...],   // points as drawn (lightly thinned)
        pts:[[x,y], ...],   // smoothed copy that is drawn, clicked and exported
        smooth,             // 0..10
        sample,             // point spacing in world units used for smoothing (1.5 px at drawing zoom)
        closed, stroke, strokeWidth, dash,
        fill, fillOpacity, lockAspect }  // fill only shows when closed; no rot (baked into the points)
path: { id, type:"path",            // result of Combine
        rings:[[[x,y], ...], ...],  // outer outlines and holes, filled even-odd; no rot
        stroke, strokeWidth, dash, fill, fillOpacity, lockAspect }
poly: { id, type:"poly",           // free shape (round 20, Edit points); open with one contour = a polyline (round 21)
        contours:[[node, ...], ...], // node: { x, y, i:[x,y], o:[x,y], smooth } in world units; i = handle towards the
                                    // previous point, o = towards the next (missing = none); a piece is a cubic curve
                                    // when one of its ends has a handle towards it, else straight; smooth: handles in line
        closed,                     // true: closed contours (fill even-odd, label); false: one open line (arrowheads)
        rot,                        // optional: angle of its label only (the points hold the shape)
        stroke, strokeWidth, dash, fill, fillOpacity, arrowStart, arrowEnd, arrowType, text, textH, textColor, bold, italic,
        underline, align, valign, lockAspect }   // as box / line; whatever the shape had before is kept
                                    // round 31, a pipe: pipe: { dn: 'DN250', od: 273, bend: '3D', r: 381, label: false } (od, r in REAL mm),
                                    // closed false, one contour of corners (handles ignored); a node may hold pb: { bend, r } (that corner's
                                    // own bend, real mm); textH, textColor, bold, italic, underline style its label; fill, fillOpacity fill it
image: { id, type:"image", img,     // img = key in doc.images
        x, y, w, h, rot,            // centre and size of the VISIBLE (cropped) part, like a box
        crop:[l, t, r, b],          // visible part as fractions of the whole image (0..1)
        opacity,                    // 0.1..1
        whiteKey,                   // true = near-white is see-through
        colors, bwLevel,            // optional: '' | 'grey' | 'bw' | 'invert'; bwLevel 0..1 (default 0.5)
        tint,                       // optional (round 19): '#rrggbb' line colour after colors; '' / 'none' = own colours
        flip,                       // optional: true = mirrored left-right in its own x
        lockAspect }                // true by default
snap:  { id, type:"snap", x, y,     // a snap point (round 23): screen only, never exported; no style, size or angle
        name }                      // optional short name (missing = none)
plan:  { id, type:"plan", src,      // src = key in doc.plans; always before all other shapes
        x, y, w, h, rot, crop, flip, opacity, colors, bwLevel, tint, lockAspect,   // like a picture
        locked,                     // true when imported (and after converting an old background)
        lineW }                     // optional, PDF plans: thinnest line in mm on the drawing's paper
                                    // (missing = DT.PLAN_LINE, 0.10; round 15)
```
The plan's own "source units" (paper mm of the PDF page, 0,0 at its top left) map to world units by
`DT.planMatrix(s)` (a `DOMMatrix`: centre, turn, mirror, then the whole page as `DT.fullFrame`);
`DT.planClip(s)` is the shown (cropped) part in source units.
The whole image of a cropped picture is `DT.fullFrame(s)` (in the shape's own coordinates, as
shown; `DT.fullFrame(s, true)` before the mirroring of a flipped picture, which the crop code uses);
`DT.setCrop(t, o, crop)` changes the crop without moving the image. Width and height may be
stretched differently (lock off), so the pixel scale can differ in x and y.

**Compatibility.** Files saved before `textColor` existed stored the text colour of text blocks in
`stroke`. Freehand lines saved before smoothing existed have no `raw`; they get `raw = pts` and
`smooth = 0`, so they look as before. Before round 13 text had `fontSize` in points; it becomes
`textH = fontSize x PT_MM x CAP` (missing = 12 pt), exactly the same look. `DT.migrate` (core.js)
converts all of this when a file is opened or a backup restored (since round 14 also a `background`
into a locked plan shape at the start of `shapes`, keeping `opacity`, `colors`, `bwLevel`); `DT.migrateShape` also runs on
pasted shapes (they may come from a tab with an older version).
Any future change to the format
must keep old files opening: add the conversion to `DT.migrate`.

Files saved before round 5 have no `grid`, files before round 6 no `images`;
`Object.assign(DT.newDoc(), file)` in io.js fills in the defaults.

**Not saved:** selection, tool, view, the rendered plan pictures, the measurement, the own
colour (kept in the browser's `localStorage` under `dt.custom`), the 12 places of the colour palette (`dt.palette`, round 20; since round 25 the shape palette, with the text palette in `dt.paletteText` and its own colour in `dt.customText`), the Snap toggle (`dt.snap`), the Axes
toggle (`dt.axes`, round 17), the pipe table (`dt.pipeTable`) and the choice for the next pipe (`dt.pipe`, round 31).

---

## 9. How the code works

### Loading and global state
Scripts load in this order: pdf.js, pdf.js worker, jsPDF, Clipper, then `core.js`, `pipe.js` (round 31), `render.js`,
`snap.js`, `tools.js`, `points.js`, `arrange.js`, `picture.js`, `plan.js`, `pdfvector.js`, `ui.js`, `array.js` (round 22), `tabs.js`, `io.js`, `backup.js`. Each file is an immediately invoked function that adds to `window.DT`. `io.js`
starts the app at its end (select tool, first fit); `backup.js` then starts the backup timer and
checks for a backup to offer.

State on `DT`: `doc` (the drawing), `sel` (Set of selected ids), `tool`, `view` {zoom, ox, oy},
`style` (style for the next shape), `draft` (shape being drawn, not yet in `doc`), `overlay`
(temporary screen marks: marquee, calib, real, cut, measure, label, snap), `editingId` (shape whose
text is being edited), `cropId` (picture or plan in crop mode), `planDetails` (sharp plan pictures), `fileName`, `fileHandle`, `dirty`, `spaceDown`.

### Rules every change must follow
- **Icons (round 26c)** are drawn on the grid they are shown at (16 px, the toolbar 20 px) with 1 px lines on half pixels; pass `svg(inner, size, grid)` and never let it scale. The selected / resulting object: outline plus the grey `itone` inside (round 26d), the others only an outline.
- **Interface colours (round 26, flat look 26b)** are tokens at the top of `css/style.css`, set for light and dark. Controls have fills, not frames (his wish: flat like Figma); a 1 px transparent border keeps their size, hover shows a fill or a faint frame. A new button, menu or dialog uses the tokens (`var(--text)`, `var(--pop)` …), never a hex code, and icons use `currentColor` (`ifill` for the inside, `ired` / `igreen` / `ipink` for coloured strokes). The canvas and what is drawn on it are not themed. Check both modes (section 10).
- **After every finished change call `DT.commit()`.** It stores an undo snapshot (shapes, scale,
  unit; not the files of plans and pictures), first moves plans below everything (`DT.plansFirst`), marks the file as changed and redraws. While dragging, call
  `DT.refresh()` instead (redraw and update the bars, no undo step).
- **Styling** goes through `apply(patch)` in `ui.js`: it updates `DT.style` and calls
  `DT.applyTo(shape, patch)` for each selected shape. `ACCEPTS` in tools.js lists which style keys
  each shape type takes; others are skipped. A shape may lack a style key (older drawings, shapes made
  by Join or Edit points): the bars and Copy style read values through `DT.drawnStyle(s, k)` (round 21b),
  which gives the value it is drawn with, so never compare `s[k]` with `DT.style[k]` for display. A new
  default for a missing key belongs in `DRAWN` there and in the renderer together.
- `DT.setTool(t)` clears the selection for drawing tools, so that style clicks set the style of the
  next shape instead of changing an existing one.
- `DT.drawShape` is used for the screen and for the export. Never draw shapes another way.

### Important functions
- **core.js:** `newDoc`, `commit`, `undo`, `redo`, `resetHistory`, `rot`, `toLocal`, `toWorld`,
  `size`, `frame`, `aabb`, `localPoly`, `hit`, `distSeg`, `measureText`, `textExtent`, `textColorOf`,
  `fontCss` (canvas font with bold and italic), `fontMm` (font size from `textH`), `CAP`, `TEXT_MID`
  (baseline below the middle of a line, also used by pdfvector.js), `alignOf`, `bgOpacity`,
  `dimGeom`, `dimLayout` (dimension text lines and their places), `dimLineW`, `dimLabel` (frame around
  all of it), `dimText`, `moveFrom`, `scalePts`, `mapPts`, `scaleShape`, `rotateShape`
  (several shapes at once), `isPointShape` (free and path), `isClosed`, `smoothPts`, `simplify`,
  `resmooth`, `fmt` (world length to text), `parseLen`
  (typed text to world length, accepts `12,5` and units), `boundsOf`, `contentBounds`, `migrate`,
  `migrateShape`; round 19: `xlineById`, `makeXline(a, b)` (without id), `xlineHandles(x)` (round 19d), `xlineDist`, `xlineSeg(x, rect)`
  (a long segment through a rectangle), `xlineCross(x, a, b)` (with a segment, or with another
  construction line when b is missing); round 18: `BUMPS`, `BUMP`, `cloudArcs(s)` (arcs in the shape's coordinates, `.corners`),
  `cloudPoly`, `SHADOW_DISTS`, `shadowOf`, `shadowGeom`, `shadowPad`; round 17e: `cornerR(s)`; round 17b: `calc(text, unitK)` (typed calculations), `parseAngle`; round 17:
  `parseEntry(text, now, parse)` (`+`/`-`/`=` typing), `originOf`,
  `coordOf(p)` (world point → X, Y from the zero point, Y up), `refPoint(shapes)` (what X/Y show),
  `firstOrigin(s)`; round 16: `fmt(len, withUnit, decimals)`, `fmtArea`, bent lines `arcOf` (centre,
  radius, angles, `ccw`/`dir`, `sweep`, `top`, `len`; null when straight), `linePts` (polyline in about
  3° steps, used by aabb, hit, snap, lock mark), `lineLen`, `lineMid`, `bendTo(s, p)`.
- **core.js, round 20 (free shapes):** `EDITABLE`, `canEditPoints`, `polySegs(ring, closed)` (pieces `{a, c1, c2, b, curve, ia, ib}`), `bezAt`, `bezSplit`, `flatSeg`, `polyFlat(s, tol)`, `polyBox(s, deg)` (exact bounds), `polyFrame`, `labelBox(s)` (what a label sits in), `toPoly(s)`, `polyTidy(p)`, `turnAngle`; private `arcCubics`, `nodesOf`, `fitCubics` (Schneider), `fitNodes`, `KEEP`. `DT.afterRestore` (set by points.js) runs after Undo / Redo.
- **round 21 (polylines):** core.js `segLen(g)`, `isOpenLine`, `joinable`, `pathLen(s)`, `segCount`, `segAt(s, p, tol)`, `reverseNodes(ring)`, `lineEnds(s)` (the two ends with their outward direction); tools.js the tool `pline` (private `pl` job, `makePline`, `plShape`, `plShow`, `addPlPt`, `savePline`, `plBack`, drag mode `plpt`; `setTool` saves a running job), `DT.pline.active/back`, `DT.undo` wrapped (takes a point back while drawing), `DT.continueLine(s, which, sp)`, `DT.contAt(sp)` / `DT.contHover(sp)` (the `+`, `DT.overlay.cont`), `DT.plineInfo`, `DT.hoverSeg` / `DT.hoverPiece()`, `DT.plHide` (render.js skips that shape, the draft shows it); arrange.js `DT.joinLines` (private `joinNode`, `DT.overlay.flash`); points.js `DT.points.editing()`, private `split(k)`, `pieceOf`, `hoverK`; render.js `drawOverlay` draws the hovered piece, the polyline's points (`DT.overlay.pline`), the `+` and the orange marks.
- **round 23 (snap points, Space):** core.js `SNAP_R`, `SNAP_COLOR`, the `snap` branches of `size`, `aabb`, `hit`, `rotateShape` (no angle), `contentBounds` (left out); snap.js `STRONG` and the `snap` kind in `snapGeom`, `snapPoint`, `snapMove`; render.js `drawSnapPts` (after the construction lines, from the drawn list so array previews show theirs), `snapMark`, `snapName`, the `snap` mark in `drawSnap`, `drawShape` skips it, no handles or frame; tools.js the tool `snappt` (pointerdown), `ACCEPTS.snap = []`, the double-click name, `DT.midAction()`; arrange.js `mirrorShape` (only the place); array.js `member`, the centre point in `ok`, `lastSet`, `start(again)`; ui.js `ICON.snappt`, `TOOLS`, `HINTS`, `TOOL_KEYS.s`, `nameSnap` (`DT.ui.nameSnap`, dialog `dlgSnapName`), `Name…` in the right-click menu, and the repeat: `remember` (`DT.remember`), `REPEAT_TOOLS`, the `DT.setTool` wrapper, `repeatable(fn, name, noArg)` wrappers, `spaceAt` / `spaceUsed` (window pointerdown / wheel in capture), `spaceTap`, `note` / `repeatNote` (status bar). Wrappers in ui.js work because every caller uses `DT.setTool` / `DT.mirror` … at call time; a new module that keeps its own reference to one of them would not be remembered.
- **round 24 (export, all of one kind):** io.js `exportWin()`, `withDims()`, `exported(s)`, `exportArea('window')`, `p.dims` (skips `dim` in `renderExport` / `exportPdf`), `lastArea`, `areaOf`, the loop in `exportDialog` (dialog result `'window'` → `DT.drawExportWin()`), `DT.exportFrame` (set by `updateExportInfo` while the dialog is open); tools.js tool `exwin` (`winA`, `winJob`, `finishWin`, drag mode `exwin`, `DT.overlay.exwin`; `setTool` resolves a waiting window with null), `DT.kindOf`, `DT.countKind`, `DT.selectKind`, `DT.styleToKind`, `BRUSH_KEYS` (shared with Copy style); render.js `exportFrame`; ui.js the two menu entries, the bottom bar text, the keys while `exwin` is active.
- **array.js (round 22):** `DT.arrayOf(s)`, `DT.array.start/edit/ok/cancel/list/draw/down/move/key/active/picking/stop/settings`; private `defaults`, `stepOf`, `build(src, st, id)` (the copies; preview ids `~a<k>.<j>`), `measure` (spacing / centre from the copies), `anchor`, `begin`, `close`, `show`, `info`, `FIELDS` (per field: parse, get, set, `keys`, `dir`), `apply` / `mark` (a field's typing works from its own value at focus). `DT.undo` / `DT.redo` are wrapped (cancel while open). Hooks: tools.js `setTool` (keeps the selection for `array`, closes the panel for any other tool), `pointerdown` / `pointermove` for the tool `array`; render.js `render()` draws `DT.array.list()` and `drawSelection` calls `DT.array.draw`; ui.js the button, the right-click entries, Shift+A and `DT.array.key` in the keyboard handler; arrange.js `groupSel` / `ungroupSel` drop `arr` / `array`.
- **points.js (round 20):** `DT.editPoints(s)`, `DT.points.begin/stop/active/down/move/up/leave/dblclick/menu/draw/moveBy/ref/remove/selectAll/info`; private `view` (the shape as a free shape, converted only for showing until the first change), `real` (the first change puts it into the drawing), `finish` (`polyTidy` + commit), `shownHandles`, `handleAt`, `nodeAt`, `edgeAt`, `insert`, `remove`, `toggle`, `shift`, `nodeDrag`, `hover`, `outline`. `DT.snapExtra` (snap.js reads it): extra snap points while points are dragged. render.js: `drawPoly` (private, with `cutEnd`, `flip` for arrowheads on curves).
- **render.js:** `drawShape`, `handles` (handle positions in screen pixels, also used for clicking),
  `multiHandles` (around several shapes), `requestRender`, `zoomAt`, `fit`, `toScreen`, `fromScreen`,
  `moving`, `lastMove`, `STILL_MS`, `axesOn`, `setAxes(on)` (round 17), `drawShadow(c, s, minW, ppu, clip)`
  (exports; round 18), `shadowCacheInfo()` (tests). Private (round 18): `shadowPicture`, `vectorShadow`,
  `screenShadow`, `sigOf`, `normOf`, `trimShadows`; `render()` draws the shapes in runs (shadows first).
  Round 19: `drawXlines(c, W, H, list, pre)` (screen space, after the shapes; `DT.overlay.xline` = the
  one being placed or the cross following the mouse).
  Private: `setStroke`, `boxPath`, `drawTextBlock`, `drawLine`, `arrowHead` (filled, also dimensions), `lineHead` and `headCut` (round 27: the three looks of line heads, how far the line stops short), `drawDim`, `drawFree`,
  `drawPath`, `boxHandles`, `drawSelection`, `drawGrid` (through the zero point), `drawAxes`, `drawSnap`, `drawOverlay`, `drawPlan`,
  `drawBgPic`, `level`, `moved`.
- **snap.js (round 30d):** `snapAlong`, private `segsNear`, `cross(a, b, c, d, seg)`, `crossings(segs, p, r)`; the guide × outline step in `snapPoint`.
- **snap.js:** `snapOn`, `setSnap`, `gridShown`, `gridStep`, `snapGeom`, `snapTargets` (round 19: also
  the construction lines, their crossings and `DT.xlineFirst`), `snapPoint`, `snapMove`.
- **arrange.js:** `groupOf`, `expandGroups`, `units`, `alignUnits`, `groupSel`, `ungroupSel`, `align`,
  `distribute`, `mirror(horiz)` (private `mirrorShape`), `outlineRings`, `combine`, `silhouetteRings` (round 18).
- **tools.js:** `setTool`, `applyTo`, `startTextEdit`, `startBrush`, `startRealSize`, `startStraighten`,
  `startOrigin` (round 17), `copy`
  (returns the clip object), `paste(clip?)`, `duplicate`, `deleteSel`, `selectAll`, `nudge`, `order`
  (all the way), `orderStep` (one step, over runs of the same group), `toggleLock`; round 18: `accepts(s, key)`, round 21b: `drawnStyle(s, key)`,
  `canPaste()`, `paste(clip, at)`; the canvas `contextmenu` handler (`MENU_TOOLS`); round 19:
  `xlineKind`, `setXlineKind(k)`, `clearXlines()`, `xsel` (core.js), `xlineFirst`; private `pickX`,
  `addXlines`, `finishXline`, `xA`.
  Private: `makeShape`, `makeDim`, `makeFree`, `pick`, `snapAngle`, `snapPt` (snaps unless Snap is
  off or Alt is held), `SNAP_TOOLS`, `finishReal`, `levelTurn`, `finishStraight`, `insideFull`, `addCopies` (paste: adds missing
  images, rescales by the clip's `mmPerUnit`, moves into view).
- **picture.js:** round 18: `menuCopy(cut)`, `menuPaste(sp)`, `clipReadable()`; `addImage`, `usedImages`, `docForSave`, `clearImageCache`, `imageSource` (what to
  draw, null while loading), `imagesReady` (promise, used before export), `addPicture`,
  `addPictureFile(file, sp)` (promise; screen size, centred on sp or the view), `fullFrame`,
  `setCrop`, `isCropped`, `startCrop`, `resetCrop`, `BW_LEVEL`, `bwLevelOf`, `tintOf` (round 19),
  `recolorCanvas(c, colors, level, tint)` (in place, in strips; also used for plans). Private: `recolor`, `whiteToAlpha`,
  `processImage`, `pasteImageFile`, the copy/cut/paste listeners.
- **plan.js:** `isPlan`, `isPic` (picture or plan: same geometry), `isPdfPlan`, `PLAN_LINE`, `PLAN_LINES`,
  `planLineOf`, `planBusy` (for tests: pictures still being drawn), `hasPlans`, `addPlanSource`, `usedPlans`,
  `plansFirst`, `planMatrix`, `planClip`, `planVisiblePart`, `planScaleOf`, `b64ToBytes`, `planBase(s)`
  (whole-page picture, started when missing), `planDetails`, `onViewChange`, `prunePlans(docs)`,
  `drawPlanExport(c, s, W, H, transparent, maxPixels)`, `planUnder(rect)`, `cutPlan(rect)`,
  `readPlanFile(file)` (record or null), `addPlan(rec, centre)`. Private: `lookKey`, `lineSrc`, `thicken`,
  `getPage`, `getImage`, `untilStill`, `holdWhileMoving`, `renderRegion(id, rec, r, ppm, lw, hold, job)`,
  `free`, `loadBase`, `trimBases`, `detailBudget`, `need`, `slack`, `ensureDetail`, `runDetail`.
- **tabs.js:** `DT.tabs.add()` (new tab), `close(t)` (promise: false if cancelled), `switchTo(t)`, `fresh()`
  (a new tab unless the active one is blank; `loadDoc` and the Windows hand-over call it), `all()`
  (tab objects `{id, doc, sel, view, hist, fileName, fileHandle, dirty}`, active one up to date),
  `docs()`, `render()` (called by `DT.ui.refresh`), `join()` (new window takes over an open one),
  `active()`, `anyDirty()`. `DT.busy` counts running file dialogs and saves (io.js `busy()` wrapper).
  core.js: `DT.getHistory`, `setHistory`, `newHistory` (each tab has its own undo history object).
- **ui.js:** round 20: `DT.ui.menu(cx, cy, items)` (a menu of `[text, key, enabled, run]` or null for a line), palettes `PALETTES` (round 25: `shape` and `text`, each `def`, `cur`, `own` and storage keys), `PAL_OF` (row key to palette), `old` per palette (earlier defaults), `showPalette`, `savePalette(id)`, `setCustom(id, c)`, `swatchMenu`; `DT.ui.contextMenu(clientX, clientY, sp, onObject, hit)` (round 18; private `ctxItem`, `shapeSub`,
  `closeCtx`, `refreshShadow`, `refreshCloudPop`, `cloudIcon`), `DT.ui.refresh` (also places the freehand panel via `refreshFreePop`), `DT.ui.openDialog`, `DT.ui.scaleDialog`, `DT.ui.askCalibration`, `DT.ui.askRealSize`, `DT.toast`.
- **round 27 (stepping fields, arrowheads):** ui.js `stepper(el, spec)` (= `DT.ui.stepper`), `stepField`, `nextValue`, `runLive` (the change handler with `DT.commit` swapped for `DT.refresh`), `burst` / `endBurst` (one undo step per run of steps), `stepEl` (read by `setVal`), `opacityTyped`, `pctOf`; the arrowhead panel `refreshArrowPop`, `headLines`; array.js `STEPS`.
- **round 28 (typed sizes, corner dots):** tools.js `TYPE_BOX`, `ti` / `tiKind` / `tiState` / `tiMouse`, `typedVal`, `boxEnd`, `lineEnd` (also used by the polyline's rubber band and clicks), `typedShape`, `finishDrawA`, `tiUpdate`, `tiEnter`, `DT.typeIn.key(e)` / `DT.typeIn.size()`, `DT.placeTypeIn` (called at the end of render.js `render()`), elements `#typeIn0` / `#typeIn1` (`.typein` in style.css); the corner dots `RDOT_IN`, `RDOT_SIDE`, `rdHover`, `radiusBox`, `radiusDots`, `DT.radiusHandles()` (render.js `drawSelection` draws them), `radiusCursor`, `radiusDotAt`, `radiusHover`, `cornerIn`, `dragRadius`, drag mode `radius`; ui.js the keyboard hook before the tool keys, `drawn` in `refresh` (read-only W / H), `stepField` skips read-only fields.
- **round 31 (pipes):** pipe.js `DT.pipeStandard`, `pipeTable`, `savePipeTable`, `pipeStyle`, `savePipeStyle`, `pipeRow`, `pipeR`, `pipeSpec`, `isPipe`, `pipeGeom` (steps: points and `{arc: {c, r, a0, a1}}`, a1 < a0 = anticlockwise), `pipeFlat`, `pipeOutline`, `pipeBox`, `pipeHit`, `newPipeSpec`, `pipeTextStyle`, `makePipe`, `setPipe`, `setPipeCorner`, `pipeCornerItems`, `pipeCornerAt`, `pipeInfo`, `num`; private `ruleR`, `labelOf`. core.js: `aabb`, `hit`, `pathLen` branches, `joinable` and `polyTidy` skip pipes, `mapPts` / `reverseNodes` keep `pb`. render.js `drawPipe`, `stepsPath`, `backSteps`, `drawPipeMarks` (after `drawSnapPts`), `sigOf` adds the scale. snap.js the `pipe` branch of `snapGeom`. tools.js `ACCEPTS.pipe` (`acceptsOf`), `drawnStyle` (fill), `makePline(nodes, closed, pipe)`, `pl.pipe`, the tool `pipe` in `SNAP_TOOLS`, `MENU_TOOLS`, pointerdown, dblclick, `tiKind`, `plineInfo`, `continueLine` / `contShape` take pipes, `KIND_NAMES.pipe`. points.js `toggle` refuses pipes, the corner menu. ui.js `TOOL_ICON.pipe`, `TOOLS`, `HINTS.pipe`, `TOOL_KEYS.i`, `REPEAT_TOOLS`, the panel (`selPipes`, `pickPipe`, `buildPipePop`, `refreshPipePop`), the table window (`pipeTable`), the right-click entries (`pipeable`, `bendSub`, `Continue pipe`), the bottom bar, the `L` field steps. pdfvector.js `arc` with `ccw`.
- **round 30 (circle and oval):** tools.js `DT.ellipseMode`, `DT.setEllipseMode(k)`, private `circleTool()`, `circleShape(c, p, shift, dia)` (also sets `DT.overlay.circ`), `tiKind` `'circle'` (one box), the circle branches of `typedShape`, `tiUpdate`, `tiEnter`, the Tab key and `DT.placeTypeIn`, the circle branch of the `draw` drag; render.js `drawOverlay` draws `o.circ`; ui.js `ICON.circle` / `oval` / `brush`, `TOOL_ICON.circle` / `oval`, the panel (`refreshEllPop`, `showEllBtn`), `HINTS.circle` / `oval`, the C / O keys, the repeat of `ellipse` with its way; index.html `#ellipsePop`.
- **io.js:** `DT.io.newDoc`, `open`, `save(saveAs)`, `loadDoc(obj, name, handle)` (also used by the
  backup), `importFile(file, asPlan, sp)` (resolves with the new picture if one was added),
  `importPlan()` (file dialog), `planScale(s)` (Resize > Plan scale), `exportDialog`, `ready` (promise: a file handed over from Windows is
  open; private `fromInbox`), and for tests `exportPlan`, `renderExport(plan, transparent, planOnly)`,
  `exportPdf(plan)` (returns the jsPDF). Private: `importPlan(file, sp)`, `planScale(s, empty, again)`.
- **pdfvector.js:** `DT.pdfCanvas(doc)`.
- **backup.js:** for tests `DT.backup.tick()`, `offer(recheck)`, `all()`.

### Mouse handling (tools.js)
`pointerdown` decides what a drag does and stores it in `drag.mode`; `pointermove` and `pointerup`
act on it. Modes: `pan`, `draw`, `move`, `resize`, `rotate`, `endpoint`, `marquee`, `text`, `calib`,
`measure`, `dimpt`, `plpt` (round 21: a polyline point, a drag adds the next one), `free`, `fresize`, `frot`, `offset`, `bend` (middle of a bent line), `mresize`, `mrot` (several shapes), `real`,
`crop`, `cropmove`, `bgcut`, `straight` (round 17), `radius` (round 28: a corner dot of a rectangle), `xpt` (round 19: dragged from the first point of a
construction line), `exwin` (round 24: the export window dragged). Multi-click tools keep their own state:
`calibA` (calibration), `realA` (Resize), `straA` (Straighten), `xA` (construction line), `drawA` (first corner of a shape drawn with two clicks, round 19b), drag modes `xmove` and `xturn` (construction lines, round 19c), `measA` (measurement), `dimJob` (dimension: stage 1 second point, stage 2
offset), `brushStyle` (Copy style). Panning is handled first in `pointermove`, so it works in every tool.

Handle ids from `DT.handles`: `size` and `rot` (boxes, text), `p1` and `p2` (lines, dimensions),
`off` (middle of a dimension line), `fsize` and `frot` (freehand and combined shapes, on the
straight bounding box); from `DT.multiHandles`: `msize` and `mrot` (around several shapes).

Clicking: unfilled boxes without a label can only be clicked on their outline (so large outlines do
not block what lies inside). Click tolerance is 5 screen pixels, handles 8.

### Dimensions and freehand lines
- **Dimensions:** `DT.dimGeom` (core.js) gives the dimension line, `DT.dimLayout` the text lines and
  their distance from the line (kept readable, never upside down; see Decisions), `DT.dimLabel` the
  frame around all of them (clicking, bounds, editor position), `DT.dimText` the whole text. Creation runs through `dimJob` in
  tools.js: first point, second point, then the offset follows the mouse until the next click.
- **Freehand:** points are recorded every 1.5 screen pixels (using coalesced pointer events) and kept
  as `raw`. `DT.smoothPts(raw, smooth, sample, closed)` (core.js) resamples them at equal spacing,
  applies three box blurs (together close to a gaussian blur with sigma = 1.6 x smooth points; open
  ends are mirrored so they stay put; closed lines wrap around) and thins the result with
  `DT.simplify`. The preview recomputes this at most every 30 ms. Every change of the points (move,
  resize, rotate) goes through `DT.mapPts`, which updates `pts` and `raw` together; `DT.resmooth`
  recomputes `pts` when the strength changes. Drawn as quadratic curves through the midpoints
  (`drawFree` in render.js).

### Snapping (snap.js)
`DT.snapGeom(shape)` lists a shape's snap points (kind `corner`, `mid`, `center`, `end`) and outline
pieces. `DT.snapTargets(excludeIds)` collects them for shapes in view plus the page frame.
`DT.snapPoint(p, exclude)` snaps one point (point, then outline, then x/y guides, then grid) and
sets `DT.overlay.snap = { mark: {x, y, k}, guides: [[x1, y1, x2, y2]] }`, which render.js draws.
`DT.snapMove(drag, dx, dy, fixed)` snaps a moving selection; it caches targets and the moved points
in the drag object. Snap radius `RADIUS` = 8 screen px. Targets are recomputed on every mouse move
for single points (fine for hundreds of shapes; cache them if large drawings get slow).

### Groups, align, combine (arrange.js)
- Groups are only the `group` field. Selecting expands to the group in `downSelect` and the marquee
  (tools.js); copies get new group ids (`addCopies`). Grouping moves the members next to each other
  in the drawing order, at the place of the top member.
- Align/distribute work on "units" (`DT.units`: a group or a single shape) and their `DT.boundsOf`.
- Combine: `DT.outlineRings` turns each closed shape into polygons (ellipses and rounded corners with
  enough points for 0.005 mm accuracy, freehand curves exactly as drawn), Clipper does the boolean
  operation in integer coordinates (1 = 0.1 µm on paper), the result is one `path` shape (Divide: one
  per piece and island, grouped). The result replaces the inputs at the place of the top input.

### Pictures (picture.js)
- Drawing: `drawPicture` in render.js draws the cropped source rectangle with `opacity`; while
  loading, a grey placeholder. In crop mode `drawCropBack` draws the whole image at 30 % first and
  `drawSelection` adds the outline of the whole image. `DT.handles` gives no rotate handle in crop
  mode; the 8 size handles then crop (tools.js modes `crop`, `cropmove`).
- Loaded images are cached by image id (`entry`). Changed copies (colours, then see-through white)
  are made by `processImage` in one pass and kept per image under a key of the settings, at most 4
  (`variants`, least recently used goes), so the black-and-white slider and several pictures of one
  image stay quick. `whiteToAlpha`: darkest channel within `LO`=12 of white = transparent, ramp up to
  `HI`=60.
- Mirrored pictures (`flip`): `drawPicture` and `drawCropBack` scale x by -1; crop handles and the
  crop frame work in the image's own x (`fullFrame(s, true)`, local x times -1).
- Plan colours (plan.js): the whole-page picture of each look is made in its colours (PDF: rendered,
  then `recolorCanvas`; picture plan: a recoloured copy of the picture as loaded, which the scissors
  also cut from). Sharp pictures are recoloured right after pdf.js draws them, the export after its
  own rendering. About 0.2-0.4 s more for a 40 MP page.
- `DT.setTool` keeps the selection for `realsize` and `crop` and clears `cropId`.
- Export: everything is drawn into one canvas with `DT.drawShape`, so crop, rotation and
  transparency appear in PNG and PDF; `renderExport` awaits `DT.imagesReady()` first.
- Clipboard: see Decisions. `copy` event → `DT.copy()` and `setData` of the own format; `paste`
  event → own format first, then an image file item, else the last copy in this tab. Events in
  input fields, text areas, selects and open dialogs are left to the browser.

### Text editing
One `<textarea id="textedit">` (browser spell check on, round 16b) is placed over the shape. Enter finishes, Shift+Enter makes a new line,
Esc cancels. An empty text block is deleted. Works for boxes (label), text blocks and dimensions.

### Recipes
- **New shape type that can be point-edited:** a branch in `DT.toPoly` (core.js) and `DT.EDITABLE`.
- **New box form:** add it to `DT.KINDS` and `DT.localPoly` (core.js), `boxPath` (render.js),
  `ICON` and `TOOLS` (ui.js), the `Shape ▸` list in `shapeSub` (ui.js), `outlineRings` and `shapeArea`
  (arrange.js) if it is not a polygon.
- **New shape type** (pictures, round 6, are an example of one that behaves like a box)**:** `DT.aabb`, `DT.hit`, `DT.size`, `DT.moveFrom`, `DT.scaleShape`,
  `DT.rotateShape` (core.js); `DT.drawShape`, `DT.handles`, `drawSelection` (render.js);
  `DT.snapGeom` (snap.js); `DT.isClosed` and `DT.outlineRings` if it can be combined (arrange.js);
  `ACCEPTS`, creation in `pointerdown`/`pointerup`, handle dragging (tools.js); size fields and
  `refresh` (ui.js); data model in this file.
- **New tool:** icon in `ICON` (or `TOOL_ICON`, 20 px grid), entry in `TOOLS`, hint in `HINTS`, key in `TOOL_KEYS` (ui.js), help
  table in `index.html`, behaviour in tools.js, manual in `README.md`.
- **New style control:** HTML in the style bar (`index.html`), handler calling `apply()` and display
  in `refresh()` (ui.js), key in `ACCEPTS` (tools.js), use it in `DT.drawShape`.
- **New number field (round 27):** a `label.fld`, its id in the click-selects-all list in ui.js, an `onchange` handler that ends with `DT.commit()` (or `apply()`), and `stepper(el, { step, min, max … })`, so Up / Down and the wheel work like everywhere else.

### Plan sharpness (plan.js, render.js)
Drawing a detailed PDF costs about the same for a small part as for a large part, so the code draws
few, large pictures and keeps them (tiles were rejected for this reason). Everything is in each
plan's source units and kept per **look** (`lookKey`: file id + colours), so copies of a plan share
pictures and they stay valid when the plan is moved or turned. Since round 15 the look of a PDF
plan also contains its thinnest line in its own units (`lineSrc`: `lineW` / plan scale, in steps of
1/20 octave), so resizing a plan draws it again; while it is resized by hand (`DT.moving()`) the old
whole page is shown and the new one starts once the mouse rests (`DT.planBase`).
- **Plan lines** (`thicken`, round 15): `renderRegion` wraps `stroke` and `strokeText` of the canvas
  context pdf.js draws into: if `lineWidth` × the scale of the current transform is below `lw × ppm`
  pixels, the line is drawn that wide (pdf.js 3.11 sets `lineWidth = width || 1` and scales the
  context for hairlines just before `stroke()`, so the check sees the real width). Only the main
  context: transparency groups and patterns of pdf.js draw on their own canvases (none in his plans).
- **Whole page** (`bases`, `DT.planBase(s)`): at most 300 DPI and `BASE_PIXELS` (40 MP), less when
  more than three different looks are in the drawing (`BASES_PIXELS` 120 MP shared). Drawn with
  `holdWhileMoving`. While a new look is drawn, an older picture of the same file is shown. Pictures
  of looks no longer in the drawing are kept for undo while all whole pages fit in `BASES_PIXELS`
  (`trimBases`). A toast "Drawing the plan…" shows while any is drawn.
- **Sharp pictures** `DT.planDetails`: `{key, src, rec, colors, level, x, y, w, h, ppm, margin,
  canvas, used, levels}` of at most `DETAIL_PIXELS` (48 MP) each, kept while all of them fit in the
  budget (`BUDGET` 250 MP = 1 GB at 4 bytes per pixel, scaled by `navigator.deviceMemory / 8`, capped
  at 8; reduced by whole pages beyond one A0 down to half, `detailBudget`). Over the budget the one
  with the oldest `used` goes; render.js sets `used` whenever it draws a picture. Halved copies
  (`levels`) count.
- **Steps:** step k has `base ppm × STEP^k` pixels per source unit (`STEP` = √2). The step for a view
  is the smallest one that is at least `SOFT` (0.85) times as fine as the screen (`need(s)`: screen
  pixels per source unit = scale of view matrix × `planMatrix`); step ≤ 0 means the whole page is
  enough. `slack()` accepts any picture of the same look at least `SOFT` times as fine as the screen.
  Each covers the visible part plus a margin measured in screen sizes (`DETAIL_MARGINS`, 1 down to
  0.1, the largest that fits), clipped to the shown part of the plan. For turned plans the visible
  part is the bounding box of the screen in source units.
- `ensureDetail()` runs 120 ms after the view changed (`DT.onViewChange`, called by `render()`): it
  collects the needs of all plans in view, largest on screen first, keeps a running drawing if it
  serves any unmet need, else cancels it and starts the first unmet one; when a picture is done it
  runs again for the next plan. One pdf.js drawing at a time.
- **Pause while moving:** pdf.js draws in pieces of about 15 ms on the main thread.
  `renderRegion(..., hold)` first waits until the view is still (`untilStill`: `DT.lastMove` is
  `DT.STILL_MS`, 250 ms, old; the first piece can contain a large embedded picture), then
  `holdWhileMoving(task)` sets the render task's `onContinue`, which holds each next piece the same
  way and otherwise runs it in the next animation frame (round 15: one piece per frame; back to
  back they queued more GPU work than the Intel UHD 630 could do, and the next movement then waited
  0.3-0.9 s). A finished sharp picture is only added once the view is still (`runDetail`), because
  its first drawing costs the GPU a moment. `DT.lastMove` is set in `render.js` when the view changes
  and on any pointer move with a button pressed over the canvas. Used for sharp and whole-page
  pictures, not for exports and cut-outs. A cancelled task rejects at once even while held.
- **Drawing on screen** (`drawPlan` in render.js, plans first, before the grid): transform by
  `planMatrix`, clip to `planClip`, white page, then the whole page and the sharp pictures that touch
  the visible part; the sharpest one that covers the whole visible part hides everything less sharp.
  Each is drawn from `level(pic, k)`, a chain of copies halved with 'low' smoothing (an exact 2 × 2
  average, ~20 ms for 40 MP, made when first needed, kept on the picture object). Measured on the
  development PC: 'high' or 'medium' smoothing costs time in proportion to the size of the source
  whenever it shrinks it (40 MP: ~0.2 s per frame, also as `ImageBitmap`), 'low' does not. So while
  moving (`DT.moving()`): 'low' from the copy that is shrunk or enlarged by at most √2; when still:
  'high' from the smallest copy that is not enlarged, if it has at most `HIGH_PIXELS` (12 MP), else
  'low'. A timer redraws once `STILL_MS` after the last move. In crop mode the whole page is drawn
  first at 30 %. `DT.drawShape` skips plans.
- **Fade:** drawn opaque, then white at `1 − opacity` over the shown part. Over the white page this
  equals `globalAlpha`. The PNG/PDF export (`DT.drawPlanExport`) draws a white page (not for a
  transparent PNG) and the plan with `globalAlpha`: the same result.
- The opened PDF of each file is cached (`getPage`), so pdf.js parses a file only once. pdf.js
  normally forgets a page 5 s after drawing it when it holds a picture over 10 MB decoded
  (`_maybeCleanupAfterRender`); his A0 has one, so every new sharp picture read the page and decoded
  that picture again in one 2-3.5 s block on the main thread (the "fake worker"). `getPage` makes that
  flag always false (a private pdf.js 3.11 field; check it when pdf.js is updated).
- Pictures that are dropped (over the budget, cancelled, trimmed, pruned, export pieces) give their
  memory back at once (`free`: canvas size 0, also the halved copies); otherwise it stayed taken until
  garbage collection (the GPU process held about 700 MB after some zooming on his A0).
- `DT.prunePlans([docs])` closes files and drops pictures of plans in none of the given drawings
  (after New and Open).
- Measured 2026-11-01 in the browser pane (frame limit 31 ms here): three A0 plans with 150,000 lines
  each (two copies of one, one separate file) all in view: panning 31 ms per frame (median and 90 %)
  at the whole view and zoomed in where all three meet; all three sharp within 1.7 s after zooming.
- If memory becomes a problem, lower `BUDGET`. If redrawing is still too slow on real plans,
  the next step would be pdf.js in a real background worker.
- pdf.js runs on the main thread ("fake worker") because `lib/pdf.worker.min.js` is loaded as a
  normal script. This is deliberate: real workers cannot be started from `file://`.

### Export (io.js, pdfvector.js)
`exportPlan()` turns the dialog settings into pixel and page sizes, `renderExport()` draws plans
and shapes into an off-screen canvas (PNG). Each PDF plan is rendered again at the export resolution,
only the part inside the area (`DT.drawPlanExport`, at most 80 MP per plan).
`exportPdf()` puts only the plans as one picture into the page (`renderExport(p, false, true)`), then
draws all shapes with `DT.drawShape` into `DT.pdfCanvas(doc)`, clipped to the export area.
`DT.pdfCanvas` keeps its own transform matrix and writes PDF path operators with
`doc.internal.write` (points converted to PDF points, y upwards). It supports what `drawShape` uses:
save/restore, translate/rotate/scale, moveTo, lineTo, quadraticCurveTo (as cubic), rect, ellipse
(full only), arc, arcTo (rounded corners), fill (also `'evenodd'`), stroke, fillRect, setLineDash,
globalAlpha and rgba colours (through jsPDF `GState`), fillText (jsPDF `text` with Helvetica, size,
angle, alignment and the canvas 'middle' baseline computed from `TextMetrics`), drawImage (the source
part copied into a canvas, placed with a `cm` matrix around `addImage` on a 1 mm unit square). A new
canvas feature used in `drawShape` must be added there too, or it will be missing in PDFs. jsPDF's own
`context2d` was tried first and rejected: it gets scaled text sizes wrong.
Canvas size is capped at 16000 px per side and 120 megapixels; the dialog says when the resolution
was reduced. In PDFs, images above 20 megapixels are stored as JPEG, smaller ones as PNG. "Fit to
page" leaves a 10 mm margin.

### Tabs (tabs.js)
The global `DT.doc`, `DT.sel`, `DT.view`, `DT.fileName`, `DT.fileHandle`, `DT.dirty` and the undo
history always belong to the active tab; `store(t)` copies them into the tab object, `load(t)` back.
Switching first finishes text editing and sets the Select tool. Caches of plans and pictures are
shared (unique ids); `DT.prunePlans(DT.tabs.docs())` after opening and closing. `DT.docForSave(doc)`,
`DT.usedImages(shapes, doc)` and `DT.usedPlans(shapes, doc)` take any tab's drawing.
**Joining windows** (BroadcastChannel `drafting-tool`): new window -> `who`; a window that can give
(not moved, `history.length <= 1`, no `DT.busy`, no text editing, no open dialog) -> `here`; new ->
`give` to the first one; old -> `tabs` (packed tabs, structured clone, file handles included); new
adopts them in place of its own blank tab and sends `got`; old then empties itself, shows
`#movedNote`, deletes its backup copies (`DT.backup.leave()`) and calls `window.close()`. Timeouts:
0.7 s for `here`, 4 s for `tabs`, 5 s for `got` (without it the old window keeps everything).

### Crash backup (backup.js)
Every 3 s, for every tab of the window (browser tab or app window): if it has unsaved changes, write
its drawing (without the files of plans and pictures) under `<window id>.<tab id>` (record with
`win`), `<window id>:alive` with the time, `<key>:plan:<file id>` and `<key>:img:<image id>` once
each, `<key>:file` the file handle (so Ctrl+S after a restore saves to the same file); if not, delete
that tab's keys. Closing a tab deletes its copy (`DT.backup.forget`). Copies from before round 14
(`<id>` without `win`, `<id>:bg` = background) are still offered. Every window holds the Web Lock
`drafting-tool-tab:<window id>` (a request whose callback never resolves) as long as it is open; the
browser releases it when the window closes or crashes. On start, copies whose lock is not held belong
to closed windows; all of them are offered at once (`dlgRestore` lists the names) and restored each
in its own tab. The lock
replaced a time check (`alive` older than 10 s), which wrongly offered drawings still open in a
background tab: browsers run timers there only about once a minute. Without Web Locks the time check
is still used, and a copy that still looks alive is checked once more after 10 s. Locks work on
`file://` and are shared by all Edge windows and tabs of the tool (tested 2026-11-01). Restore and Discard delete all copies of closed windows. The check waits for
`DT.io.ready`, so a file opened from Windows is loaded first; importing a plan makes the drawing
dirty and the question waits for the next start, an opened `.dtool` is still asked about.

### Opening files from Windows (windows/, Setup.cmd, io.js)
- **Hand-over.** Explorer (`"DraftingTool.exe" "%1"`) or Greenshot (`"{0}"` = its temp PNG) start
  the helper with a path. It reads the file, writes `inbox/<yyyyMMdd-HHmmss-xxxxxx>.js` containing
  `window.DT_INBOX = {id, name, data: base64}` (ASCII only, names escaped as `\uXXXX`), deletes
  hand-over files older than 3 minutes, starts `msedge.exe "file:///…/index.html?inbox=<id>"` (Edge
  from App Paths in HKCU/HKLM, then Program Files, then `microsoft-edge:`), waits 3 minutes and
  deletes its file. Without a path it just opens the tool. `fromInbox` (io.js) removes the
  parameter with `history.replaceState`, loads the script, and passes a `File` to `importFile`
  (`.dtool` opens, a PDF becomes a plan, a picture a picture). Missing file → toast.
- **Own window:** Edge is started with `--app="<url>"` (also without a file, from the shortcuts).
  Shortcuts `Drafting Tool.lnk` on the desktop and in the Start menu programs folder are written by
  register (WScript.Shell; set every property, an existing shortcut keeps old values) and removed by
  unregister.
- **Registration** (`/register`, `-Mode register`): `HKCU\Software\Classes\.dtool` →
  `DraftingTool.Drawing` (name, `DefaultIcon` = the .ico, `shell\open\command`), plus
  `.dtool\OpenWithProgids`; removes the "from the internet" mark from all files in the folder;
  `SHChangeNotify` so Explorer shows the icon. Unregister only removes `.dtool`'s default if it is ours.
- **Greenshot** (`/greenshot-add|remove [close]`, `-Mode greenshot-add|remove [-Close]`): edits
  `%APPDATA%\Greenshot\Greenshot.ini`, section `[ExternalCommand]`: name in `Commands=` (comma list),
  `Commandline.Drafting tool`, `Argument.Drafting tool`, `RunInbackground.Drafting tool=True`;
  keeps everything else and the file's BOM; first copy kept as `Greenshot.ini.before-drafting-tool`.
  Greenshot rewrites the ini when it exits, so it is only edited while Greenshot is closed: exit code
  2 = running, `Setup.cmd` asks, then the helper runs `Greenshot.exe /exit` (Greenshot ignores
  `WM_CLOSE`; `/exit` saves its settings), kills it after 15 s, edits, starts it again. Removing an
  entry that is not there does not close Greenshot.
- **Setup.cmd flow:** stop waiting helpers (so the exe can be rebuilt), find `csc.exe`
  (Framework64, then Framework), build `/target:winexe` with the icon, run `/register` as the test
  that the program may run. Any failure (no compiler, build error, start blocked) → delete the exe,
  unblock files via `powershell -Command` (not subject to the execution policy), then `open-file.ps1
  -Mode register`, which first tests writing a hand-over file. Both fail → plain message, nothing
  registered. `Setup.cmd /powershell` forces the second way (for testing).
- **Exit codes** of both helpers: 0 done, 1 failed, 2 Greenshot running, 3 no Greenshot settings.
  Errors when opening a file are shown in a message box; the setup modes write to stderr.
- **Pitfalls found:** a batch file waits for a GUI program and gets its exit code (needed for the
  checks). `%VAR%` inside `( … )` blocks breaks when a path contains `)`, so the messages with paths
  use `goto`. Batch files need CRLF (labels fail with LF). Greenshot redirects the helper's output and
  copies a URL found in it to the clipboard (`ParseForUri`), so opening a file must print nothing.
  PowerShell's `Remove-ItemProperty -Name '(default)'` fails; use `RegistryKey.DeleteValue('')`.
  `open-file.ps1` must stay ASCII (PowerShell 5 reads it in the ANSI code page). The C# compiler of
  Windows only knows C# 5 (no `$""`, `?.`, `nameof`). Under Git Bash, `csc` switches like `/out:`
  are mangled into paths; call it from cmd or PowerShell.

### Files and dialogs
Save/Open use the browser's File System Access API (`showSaveFilePicker`, `showOpenFilePicker`), with
a download / file input fallback. The save location is asked before slow work starts, because the
browser only allows the dialog right after a click.

### Pitfalls
- No ES modules, no `fetch` of local files, no Web Workers: all three fail under `file://`.
- Buttons are blurred after every click, otherwise Space and Enter would press them again.
- Dialog Cancel buttons are `type="button"`; Enter in a field of a dialog clicks its `button.primary`
  (ui.js, round 17), whatever button comes first.
- `snap()` in core.js runs while core.js loads (`resetHistory`), before later helpers exist: use only
  what is defined above it (round 17: `DT.originOf` there stopped the whole app).
- The keyboard handler ignores keys while a dialog is open or a text field has focus.
- Lines on screen are drawn at least 1 pixel wide (`minW`); the export uses exact widths.
- Text is drawn at a 100 px font and scaled, which keeps very small text sizes exact.

---

## 10. Testing

Serve the folder (`python -m http.server 8765`, or `.claude/launch.json` in Claude Code) and drive the
page in a browser. Lessons from earlier sessions with Claude's built-in browser pane:
- The page viewport can be larger than the screenshot frame (for example 1024 px wide page, 800 px
  frame). Convert coordinates: frame = page x (frame width / `innerWidth`).
- When the browser pane is hidden, `requestAnimationFrame` stops: pdf.js rendering and redraws then
  never finish. Bring the pane to the front before testing plans (`show_pane` preview). If the pane is not shown at all,
  start a separate Edge with `--user-data-dir=<scratch>`, `--remote-debugging-port=9333`,
  `--disable-backgrounding-occluded-windows`, `--disable-renderer-backgrounding` and
  `--disable-background-timer-throttling`, and drive it through the DevTools protocol (Node 22+ has
  `WebSocket`; `Runtime.evaluate` with `awaitPromise`). Without those flags a covered window counts
  as hidden. A page with unsaved changes blocks navigation with a leave question; restart instead.
- Pan speed: change `DT.view.ox`/`oy` in each animation frame, call `DT.requestRender()`, and record
  the time between frames.
- Synthetic `PointerEvent`s work for drawing tests after stubbing
  `DT.canvas.setPointerCapture = () => {}`. Remember that unfilled boxes can only be grabbed on
  their outline. Pass `altKey: true` to test without snapping.
- `python -m http.server` lets the browser cache scripts: after editing, reload with
  `fetch(url, {cache: 'reload'})` for each changed file, or open `index.html` under a new URL.
- Test PDFs can be made in the page with `new window.jspdf.jsPDF(...)` and loaded with
  `DT.io.importFile(new File([doc.output('blob')], 'test.pdf', {type: 'application/pdf'}))`.
- Native file dialogs cannot be automated; test the export with `DT.io.exportPlan()` and
  `DT.io.renderExport(plan, transparent)`.
- Typing while the text editor is not open triggers tool shortcuts.
- Automated key presses (Ctrl+C/V) reach `keydown` but do not run the browser's clipboard
  commands, so no copy/paste events fire. Test paste with
  `document.body.dispatchEvent(new ClipboardEvent('paste', {clipboardData: dt, bubbles: true}))`
  where `dt = new DataTransfer()` holds an image `File` or the own format; copy the same way with a
  `'copy'` event and read `dt.getData(...)`.
- `node --check js/<file>.js` catches syntax errors before opening the browser.
- `DT.io.exportPdf(DT.io.exportPlan())` needs the export dialog's format set to PDF (`#exFormat`), else
  the plan has no page size and jsPDF blocks the page for good (round 17e; the real Export button
  never does this).
- Test typing into fields the way the user does it: one click into the field, then type. Selecting the
  text first (Ctrl+A) hid the round 17 bug (right-aligned fields put the cursor in front of the value).
- Round 17: real clipboard events from key presses DO work through the DevTools protocol:
  `Input.dispatchKeyEvent` `{type: 'rawKeyDown', key: 'c', code: 'KeyC', windowsVirtualKeyCode: 67,
  modifiers: 2, commands: ['copy']}` (and `['paste']`) fires the copy / paste events like a real Ctrl+C.
  Enter must be sent as `type: 'keyDown'` with `text: '\r'`, otherwise forms do not submit. Before
  `Page.reload` set every tab to not dirty, otherwise the leave question blocks the page (and the
  DevTools connection) until the window is killed. `Network.setCacheDisabled` + `Page.reload` with
  `ignoreCache` gets fresh scripts.
- Vector PDF: get the jsPDF with `DT.io.exportPdf(DT.io.exportPlan())`, render
  `doc.output('arraybuffer')` back with `pdfjsLib` into a canvas and compare it with
  `renderExport()` (round 7: about 0.1–0.3 % of pixels differ, all anti-aliasing).
- A dialog's `close` event (and so `DT.ui.openDialog`) only fires once the page renders. If the
  pane is in the background, take a screenshot first; otherwise the promise seems to hang.
- Backup: navigate the tab with the drawing elsewhere (`navigate` with `force: true`, skips the leave
  warning), which releases its lock; then `DT.backup.offer(false)` in another tab shows the question.
  `navigator.locks.query()` lists the open tabs.
- Windows hand-over without Windows: write `inbox/t1.js` by hand (`window.DT_INBOX = {"id":"t1",
  "name":"x.dtool","data":"<base64>"};`) and open `index.html?inbox=t1` on the test server.
- Windows hand-over for real: `Start-Process <file.dtool>` behaves like a double-click; Greenshot's
  call is `windows\DraftingTool.exe "<png>"`. Edge's window title (`Get-Process msedge |
  % MainWindowTitle`) shows the drawing name, so it confirms the result; a picture of the window can
  be taken with `Graphics.CopyFromScreen` (do not restore/resize his Edge window, it changes the fit).
  Run `Setup.cmd` from PowerShell with `cmd /c 'echo Y| "<path>\Setup.cmd"'` (answers the Greenshot
  question and the final pause). Delete test files and `inbox/` afterwards.
- Since round 16d a reload reopens the test drawings of that window. For a clean start open a new
  window (or tab: a new `sessionStorage`). Closing a test window with unsaved test drawings makes the
  next start ask; before closing run `DT.tabs.all().forEach(t => t.dirty = false); DT.dirty = false;
  await DT.backup.tick()`.
- Several real Edge app windows on `file://` (round 14, joining windows): start Edge with an own
  `--user-data-dir` in the scratch folder, `--remote-debugging-port=9333 --no-first-run` and
  `--app=file:///.../index.html` (plus `?inbox=t1` for the second window, with `inbox/t1.js` written
  by hand), read `http://127.0.0.1:9333/json/list` for the windows and use `Runtime.evaluate` on
  each; `Browser.close` at the end. The user's own Edge and windows are not touched.
- Round 18: when the browser pane is hidden, `requestAnimationFrame` stops and frame timings are
  meaningless (a script awaiting it hangs). Bring it to the front (`show_pane` "preview") first.
  The pane denies `clipboard-read` (state "denied"); Edge on `file://` reports "prompt". To test the
  menu Paste without touching the real clipboard, replace `navigator.clipboard.read` with a function
  returning fake items `{ types, getType }`. The menu is built after a promise: wait ~50 ms after a
  synthetic `contextmenu` before reading `#ctxBtns`. Measure GPU-side cost by frame times, not by the
  time spent in `render()` (5 ms of JavaScript became 50 ms frames when pictures and lines took turns).
- Round 19: the browser pane was not shown at all (`innerWidth` 0), so tests ran in a separate Edge
  app window (flags above, `--window-size=1700,1000`) driven from Node through the DevTools protocol,
  with real `Input.dispatchMouseEvent` / `Input.dispatchKeyEvent` (modifiers: 1 Alt, 2 Ctrl, 8 Shift)
  and `Runtime.exceptionThrown` collected for errors. Check that test clicks land on the canvas (world
  points far down the view are under the status bar). The construction line kind is remembered in
  `localStorage`; set it at the start of a test. To compare with the last commit: `git archive HEAD`
  into the scratch folder, served on another port (8766), same test script. Export edges: a plan
  filled with one grey shows any white seam as lighter edge pixels; render the PDF back with a pdf.js
  `transform` so the page fills whole pixels (otherwise the test itself adds a seam).
- Round 26, contrast: the measuring scripts of round 26 were scratch files (not in the repository). To measure again: APCA-W3 0.1.9 (`Y = 0.2126729 R^2.4 + 0.7151522 G^2.4 + 0.0721750 B^2.4`, black clamp 0.022 / 1.414, exponents 0.56 / 0.57 normal and 0.65 / 0.62 reverse, scale 1.14, offset 0.027, clip 0.1) and WCAG 2 per pair; in the page, walk every visible element with text (and every `svg`), composite its colour and then its parents' backgrounds and opacities up to `html`, and compare with the same stack without the text. Run it with every menu, panel and dialog open, in both modes (`localStorage` `dt.theme`, or `Emulation.setEmulatedMedia` with `prefers-color-scheme` for the first start). The browser pane may emulate dark (it follows the app). Canvas comparisons need the pane shown (or a separate Edge): a hidden pane draws no frames.
- Round 28: the browser pane's `type` action inserts text without `keydown` events, so the typed-size boxes see nothing; use its `key` action per character (or dispatch `KeyboardEvent('keydown', {key})` on `window`). Its `comma` key name sends no `,` (dispatch it). The pane cannot open `file://` pages (it shows a static snapshot and replaces the tab): use a separate headless Edge (`--headless=new`, own `--user-data-dir`, `--remote-debugging-port`) with `Input.dispatchKeyEvent` / `Input.dispatchMouseEvent`. The first key press after the pane gets the focus can be lost; check the result.
- If another session already runs the test server on port 8765 in this folder, use that one
  (`preview_start` moves to another port, but `launch.json` passes 8765 to Python, so the new
  server cannot start).
- Testing with a customer PDF that must stay where it is (round 15): a small Python server in the
  scratch folder that serves the repo at `/`, an unchanged copy of the last commit (`git archive HEAD`)
  at `/before/` and the PDF at `/plan.pdf` (one origin, so the page can `fetch` it); load it with
  `DT.readPlanFile(new File([blob], 'plan.pdf'))` and `DT.addPlan`. Wait for pictures with
  `DT.planBusy()` (false = nothing being drawn and the view still for 0.5 s). Drive a separate Edge
  (own profile, `--remote-debugging-port`, the flags above, `--app=<url>`) through the DevTools
  protocol from Node: `Runtime.evaluate`, `Page.captureScreenshot` with a `clip` for before/after
  crops, `Profiler` for JavaScript time, `Tracing` with the `gpu` category to see time spent in the
  GPU process (stalls that no long task shows). Frame times: change the view in each
  `requestAnimationFrame` and record the gaps, per phase (zoom in deep, still, pan, zoom out, two
  copies); a `PerformanceObserver` for `longtask` shows main-thread blocks.

---

## 11. Git and GitHub

- Remote `origin` = https://github.com/RoboDave21/drafting-tool (private), branch `main`.
- Commit and push after each finished round, with a message that says what changed for the user.
- `.gitignore` keeps `.dtool` files and PDFs/PNGs in the project root out of Git. Never commit plans.
- Git warns about LF/CRLF line endings on Windows. This is harmless.
