# Files, export, tabs, backup

Part of the handover notes: start at [START.md](../START.md). This file holds saving and opening, the file format's
compatibility, PNG and PDF export, tabs, the crash backup and reloading. The desktop app's own file handling (the Windows
dialogs, saving by path, double-click on a `.dtool`, Greenshot, recent and reopened drawings, its tab keys):
[windows-desktop.md](windows-desktop.md).

Related: the data model (what a `.dtool` holds) is in [data-model.md](../data-model.md); plans and pictures in
[images-pdf.md](images-pdf.md).

## Features

- **Tabs:** several drawings in one window, each with its own undo, scale, view, file, tool memories and palettes; an
  Obsidian-like look, the open tab flows into the top bar; the blue dot = unsaved; × or a middle click closes with Save /
  Don't save / Cancel; `+` or `New` = a new tab; a tab dragged sideways moves to another place in the row (round 90b).
- **New, Open** (each in a new tab unless the active one is an untouched `Untitled`), **Save** (Ctrl+S saves again to the same
  file), **Save as**; drag and drop of `.dtool`, PDF or image. In the desktop app through the Windows dialogs and by path,
  with recent drawings and the drawings reopened at the start ([windows-desktop.md](windows-desktop.md)).
- **Warning** when closing a tab or the window with unsaved changes; **Reload** (Ctrl+R) keeps every open drawing.
- **Crash backup** in the browser, offered for restore on the next start.
- **Export PNG** (DPI or pixel width, optional transparent background) or **PDF** (same size as the area = true scale, or A4 to
  A0 fitted or at true scale); area = whole drawing, a plan (exactly the plan, edge to edge), selection, or a window drawn on
  the drawing (saved with the drawing); the `Dimensions` box leaves all dimensions out (saved per drawing); the area shows
  as a dashed frame while the dialog is open. PDF: shapes and text as vectors (the text in Arimo, embedded, every character
  Arimo has real and searchable), the plans as one picture underneath.
- **The file** (`.dtool`) is the JSON of the whole drawing with the files of its plans and pictures, each stored once; file
  version 6. Older files open with every conversion in `DT.migrate` ([data-model.md](../data-model.md), "Compatibility"); an older copy
  of the tool opening a newer file ignores and keeps the keys it does not know, draws the arrowheads of newer objects
  (those with `sizeRules`) with its old, larger rules, shows hatches with its own meaning of the scale (or none) and cannot show shape types it does
  not know. Objects store only what differs from the drawn default (a line opacity below 100 %, a hatch), so a drawing
  without such things is written exactly as before.

## Decisions

| Topic | Decision |
|---|---|
| File format | `.dtool` = JSON of the whole drawing including the files of its plans (PDF / image, base64) and pictures, each stored once. A format change must keep old files opening (`DT.migrate`). |
| Collaboration | One editor at a time, files in OneDrive / SharePoint synced folders. Live co-editing postponed (needs a server). |
| Privacy | `.dtool` files and exported plans are never committed to Git (customer plans). |
| Export (round 7, his choice: vector PDF only; round 19 the plan area; round 24 the window and the Dimensions box; round 67 Arimo) | PNG and PDF, resolution chosen by the user. PDF: shapes, lines, dimensions and text as vectors, the plans as one picture at the chosen DPI underneath, pictures at their own resolution. **Export area "Plan"** = exactly the plan: `DT.boundsOf` of the plans (no margin; the selection and the whole drawing use `DT.contentBounds` with 5 mm + line width + shadow); the export maps the area exactly onto the pixels (`p.sx`, `p.sy` per axis) and `renderRegion(..., exact)` stretches the PDF region onto whole pixels, so every edge pixel is plan at every resolution (before, the bottom or right pixel row could be lighter); a turned plan: its axis-aligned frame, corners white. A4-A0 "fit": 10 mm margin on the limiting sides. **Without dimensions:** a checkbox `Dimensions` (row `Include`, on by default) for PNG and PDF alike; off = no `dim` shape (nor its shadow) is drawn; remembered **per drawing** (`doc.exportDims = false`, missing = on; not part of undo, the drawing becomes unsaved); "Whole drawing" and "Selected shapes" are measured without the dimensions then; the info line adds "Without dimensions." **Export window:** a fourth `Area` choice `Window (drawn on the drawing)` plus `Draw window…` (choosing the option with no window yet starts drawing at once; the button draws a new one any time): the dialog closes, `DT.drawExportWin()` (tools.js, tool `exwin`) takes two clicks or a drag (snapping, Alt free, a blue dashed frame with the size at the mouse; wheel, middle mouse and Space move the view; Esc or any tool / tab change returns to the dialog without a change; smaller than 4 screen px: a toast), then the dialog opens again with `Window` chosen and its size. Exported exactly, no margin (the clipping cuts shapes and plans at its edge); saved per drawing `doc.exportWin` (world units; not part of undo). While the dialog is open, the area of every choice is shown as a blue dashed frame with a white edge on the drawing (`DT.exportFrame`); the area chosen last is remembered per drawing while the tool is open, and a drawing that has a window starts with `Window` (else the plan, else the whole drawing). |
| PDF text in Arimo (round 67, agreed with him: "the same letters on screen, PNG and PDF") | The PDF embeds Arimo instead of naming Helvetica: jsPDF cannot embed the other weights of a variable font, so the four static Arimo TTFs (googlefonts/arimo `fonts/ttf`, the same version as the variable files) are in `lib/arimo-pdf.js` as base64 (2.6 MB), loaded with a `<script>` tag on the first PDF export only (`DT.loadPdfFonts`; works from `file://`). A style is added to the PDF the first time a text uses it, and jsPDF embeds only the letters used (measured: +0 KB without text, +28 KB for 300 labels in regular, +58 KB with some bold, +102 KB for all four styles). Every character Arimo has (Ø ≈ ≤ ≥ → Δ ± ° ² ³ µ € × √, Greek, Cyrillic …) stays real text (pdf.js text extraction finds it; µ comes out as the Greek μ, pdf.js's normalising); a line with a character it lacks (✓, emoji) becomes a 600 DPI picture. **Kerning (AI's addition):** the PDF writes each line itself (`kernedText`: one `BT … TJ … ET`, the glyphs through jsPDF's `pdfEscape16`, which notes them for the subset and the ToUnicode map) with each letter where the screen puts it, so pairs like AV, Ty, Wa are as close as on the screen (before, the PDF had no kerning and a line like "AVATAR" ran up to 1 % of the font size per pair past its frame); the underline width and the alignment use the screen's widths too. Measured against the PNG at 300 DPI: 1.7 % of the pixels differ, 0.25 % strongly (edge smoothing). Without `lib/arimo-pdf.js` the PDF falls back to Helvetica with a toast. Callouts, conveyor labels and pipe labels are real text too. |
| Reload keeps the drawings (round 16d, his wish) | Ctrl+R after Ctrl+S closed his drawing (a reloaded page starts empty); blocking Ctrl+R was wrong: he reloads on purpose to test new versions with the drawing still open. backup.js keeps a copy of every open tab, saved ones too (`dirty: false`, plus `order`, `active`, `view`); the window keeps its id in `sessionStorage` (`dt.win`, lives as long as the window, survives a reload), and a reloaded window opens its own copies again without a question (`reopen`), with unsaved state, file handle, zoom and active tab; undo starts afresh. Copies of saved drawings of closed windows are deleted quietly; only unsaved ones are offered after a crash. |
| Crash backup (round 7; the lock round 14) | One copy per open tab in the browser's IndexedDB, written every 3 s when it changed (also for saved drawings, for reloads; only unsaved ones are offered). On start the newest copy of every closed tab is offered (Restore / Discard; Esc asks again next time). Only on this computer and browser (his choice: one backup, not several). |
| Tabs (round 14, his request; the look round 29, his screenshot of Obsidian's tabs) | The Edge `--app` window has no tab strip and Edge cannot add one, so the tool has its own tab row at the very top (`#tabbar`, tabs.js): name, blue dot = unsaved, × (and middle click) closes with Save / Don't save / Cancel, `+` and `New` = new tab at the end. Each tab: own drawing, selection, view, undo history, file name and handle, unsaved state, and its own tool memories and colour palettes (they are part of the drawing, `DT.doc.toolStyles` and `DT.doc.palettes`, so tabs.js swaps them without code of its own). `Open`, a dropped `.dtool` and files from Windows open in a new tab unless the active one is an untouched `Untitled`. Closing the last tab leaves a new empty one. In Edge Ctrl+T / W / Tab are Edge's and cannot be taken; the desktop app takes Ctrl+T, Ctrl+W and Ctrl+Shift+T ([windows-desktop.md](windows-desktop.md)). Crash backup per tab. **Look:** the active tab is one surface with the top bar: `--bar`, no line between them, top corners 7 px, and two 7 px feet (`::before` / `::after`, a radial gradient in `--bar`) that curve out into the row at its bottom corners, like Obsidian and Chrome. The other tabs have no frame and no fill on the `--app` row; a hover shows a rounded pill (`--tab-hover`). Between tabs a short line (1 × 13 px, `--tab-line`), hidden at the first tab, next to the active tab and on both sides of a hovered one (these rules only touch inactive tabs, so an active first or hovered tab keeps its foot). The name, the dot and the × sit in the middle of the tab's height (round 126, his report: the name sat low and the ×'s hover square was nearer the right edge than the top); the ×'s 20 px hover square has the same gap to the tab's top, right and bottom: `--g6` (6 px, whole screen pixels: 6 / 7 / 9; at 125 % the bottom takes the odd pixel, 8), the name nudged per scaling at the end of menus.css (measured on screen images); the pixel test checks both ("tab row", [testing.md](../testing.md)). Tabs touch, 32 px high under an 8 px top padding (the row 40 px, round 111), at most 200 px wide, down to 70 px with many tabs; then the strip scrolls with the mouse wheel and `+` stays at its end ([windows-desktop.md](windows-desktop.md), row "Window without a title bar": the desktop app's window buttons and grab areas in this row). |
| Moving tabs (round 90b, his wish: "move them so I can switch one tab to the first or the last position or any position I want") | tabs.js `press` / `begin` / `follow` / `drop`, like a browser: a left press on a tab (not its ×) and more than 4 px sideways starts it (less is a click); the tab becomes the open drawing (switched at the start, so it shows the open look and its feet while it moves), follows the mouse along the row (`translateX`, it stops at the ends), the tabs it passes slide aside by its width over `--motion-base` (css `#tabbar.dragging`; the dividers and hover fills hidden meanwhile); the place follows the mouse (the middle of the dragged tab past a neighbour's middle). Letting go glides it into the gap (`--motion-base`), then the order of `tabs` changes and the row is built again; Esc (or a cancelled pointer) puts it back. Only the order: no undo step, nothing unsaved; the crash backup writes the new `order` (backup.js) within 3 s, so a reload keeps it; joining windows hands the tabs over in that order. AI's choices: no scrolling of the row while dragging (it scrolls only with very many tabs); one tab alone does not move. |
| Conveyors and callouts in files (rounds 50, 64) | Own shape types `conv` and `call` (data model in [data-model.md](../data-model.md)); nothing else in the file changed (no new file version). The conveyor's helix and chevrons are worked out when drawing, nothing new is saved, so drawings from before them open unchanged with the new look. An older copy of the tool does not know the types and cannot show them. PNG and PDF draw them with `DT.drawShape` like every object; in the PDF the chevrons are vector lines with round caps and joins, the back wave a dashed vector line at a lower opacity (a GState), the labels real text. The choice for the next conveyor or callout style is kept on the PC (`dt.conv`, `dt.callout`), not in the drawing. |
| Line opacity, hatches, sizes, Auto sizes, tool styles and palettes in files (rounds 54, 53 to 53d, 58, 75, 89, 61, 62) | **Line opacity** is one key, `strokeOpacity` (0.1 to 1; missing = 100 %, so older drawings open unchanged and an older copy of the tool draws the lines solid); in the PDF the lines are vector lines with real transparency (a GState), and the masks that keep a line and its heads from lying on top of each other are real clips. **Hatches** are seven keys (`hatch`, `hatchAngle`, `hatchScale`, `hatchColor`, `hatchOpacity`, `hatchWidth`, `hatchAuto`; missing = no hatch); PNG and PDF draw them always as exact lines (never the screen's tint or tiles), in the PDF as vector lines inside a clip of the shape's outline (`q … W n` / `W* n` … `Q`). The file `version` is 6 (round 76): versions 3 to 5 had other meanings of the hatch scale (on paper; 40 mm ANSI lines; half today's sizes) and version 5 the round 53d Auto width; opening such a file (or pasting a clip of that version) converts every hatch (`DT.hatchUpgrade`: the scale; a version 5 Auto hatch keeps its width as its own, Auto off), so ANSI and Earth hatches look pixel for pixel as before; a version 3 or 4 Organic gets the grains pattern at version 5's standard. An older copy of the tool draws a version 6 hatch at half its size. **Sizes:** objects drawn from round 58 on store `sizeRules: 2` (their arrowheads and dimension parts follow the current size rules); older objects have none and look exactly as before; no file version change. **Auto sizes (round 75):** an Auto object stores its flag (`autoW`, `textAuto`) **and** the size it gives now (`strokeWidth`, `textH` in mm on paper), so an older copy of the tool, which ignores the flags, draws it at the right size (it only does not follow a later scale change; this version puts every Auto size right when it opens the file, `DT.migrate` → `DT.syncAutoAll`); the drawing stores its Auto sizes in the plant `autoText` / `autoLine` (real mm, round 89; missing = 1400 / 200, so drawings of rounds 75 to 88 keep their look) and keeps them in the undo history; a new drawing takes the PC standard (`dt.autoSizes`, set by the scale dialog's OK). The `annoScale` of rounds 75 to 88 is deleted on opening (the drawing then follows its own scale; an older copy of the tool reads a missing `annoScale` as the drawing scale too). Objects without the flags keep their mm; round 75 needed no new file version. **Tool memories** are `toolStyles` in the drawing (`{ version: 3, shared: {}, tools: { <tool>: { <key>: value, …, autoW, textH, textAuto } }, last: <tool> }`, about 8 KB; round 89: the text height per tool, an older `shared.textH` becomes every tool's), saved with the file (`DT.docForSave` copies it), kept in the crash backup, handed to another window (tabs.js `packTab`), swapped with the tab; opening (`loadDoc` → `DT.migrate` → `DT.cleanToolStyles`) lays the stored values over the defaults; a file without it gets the defaults, and memories older than version 2 (round 75) get Auto off (pipes and conveyors as stored), so an older drawing keeps drawing in mm on paper. **Palettes** are `palettes` in the drawing (`{ version: 1, shape: { places, own }, text: { places, own } }`, about 400 bytes), carried exactly like `toolStyles` (`DT.cleanPalettes`). A memory or palette change marks the drawing as not saved (like the grid), never an undo step. Details: [style.md](style.md), row "Tool styles per drawing", and [colours.md](colours.md), row "Colour palettes per drawing". |

## How the code works

### Export (io.js, pdfvector.js)
`exportPlan()` turns the dialog settings into pixel and page sizes, `renderExport()` draws plans and shapes into an off-screen
canvas (PNG); both await the drawing's font (`DT.fontsLoaded`) and `DT.imagesReady()`. Each PDF plan is rendered again at
the export resolution, only the part inside the area (`DT.drawPlanExport`, at most 80 MP per plan). `exportPdf()` puts only
the plans as one picture into the page (`renderExport(p, false, true)`), then draws all shapes with `DT.drawShape` into
`DT.pdfCanvas(doc)`, clipped to the export area. A PDF page as an Object (round 81) is drawn in both exports at its place in
the order by `DT.drawPlanExport` (with its white page, also in a transparent PNG; in the PDF a picture at the export's
resolution, through `DT.pdfCanvas`'s `transform`, `drawImage` and `endClip`). `DT.pdfCanvas` keeps its own transform matrix and writes PDF path operators
with `doc.internal.write` (points converted to PDF points, y upwards). It supports what `drawShape` uses: save / restore,
translate / rotate / scale, moveTo, lineTo, quadraticCurveTo (as cubic), rect, ellipse (full only), arc (with the
anticlockwise flag), arcTo (rounded corners), fill (also `'evenodd'`), stroke, fillRect, setLineDash, globalAlpha and rgba
colours (through jsPDF `GState`), fillText (Arimo written by `kernedText` with the screen's kerning; without the font file
jsPDF `text` with Helvetica), drawImage (the source part copied into a canvas, placed with a `cm` matrix around `addImage`),
clip (`q`, the path, `W n`, or `W* n` for `clip('evenodd')`) and `endClip` (`Q`; it sets the transparency from before the
clip again, because jsPDF skips a GState equal to the one it set last, which after `Q` is no longer true). **A new canvas
feature used in `drawShape` must be added there too, or it will be missing in PDFs.** jsPDF's own `context2d` was tried
first and rejected: it gets scaled text sizes wrong. Canvas size is capped at 16000 px per side and 120 megapixels; the
dialog says when the resolution was reduced. In PDFs, images above 20 megapixels are stored as JPEG, smaller ones as PNG.

### Tabs (tabs.js)
The global `DT.doc`, `DT.sel`, `DT.view`, `DT.fileName`, `DT.fileHandle` (the browser), `DT.filePath` (the desktop app),
`DT.dirty` and the undo history always belong to
the active tab; `store(t)` copies them into the tab object, `load(t)` back. Switching first finishes text editing and sets
the Select tool. Caches of plans and pictures are shared (unique ids); `DT.prunePlans(DT.tabs.docs())` after opening and
closing. `DT.docForSave(doc)`, `DT.usedImages(shapes, doc)` and `DT.usedPlans(shapes, doc)` take any tab's drawing.
The desktop app keeps the last 10 closed tabs packed (`packTab`, `reopenClosed`, Ctrl+Shift+T).

### Crash backup (backup.js)
Every 3 s, for every tab of the window: if it has unsaved changes, write its drawing (without the files of plans and
pictures) under `<window id>.<tab id>` (record with `win`), `<window id>:alive` with the time, `<key>:plan:<file id>` and
`<key>:img:<image id>` once each, `<key>:file` the file handle (so Ctrl+S after a restore saves to the same file); if not,
delete that tab's keys. Closing a tab deletes its copy (`DT.backup.forget`). Every window holds the Web Lock
`drafting-tool-tab:<window id>` (a request whose callback never resolves) as long as it is open; the browser releases it when
the window closes or crashes. On start, copies whose lock is not held belong to closed windows; all of them are offered at
once (`dlgRestore` lists the names) and restored each in its own tab. (The lock replaced a time check, which wrongly offered
drawings still open in a background tab: browsers run timers there only about once a minute; without Web Locks the time
check is still used.) Restore and Discard delete all copies of closed windows. The start order: a reloaded window's own
copies (`reopen`), in the desktop app with Reopen last drawings on the last closed window's (`reopenLast`), then the files
Windows handed over (`DT.io.handed`), then the question (`offer`), which asks only if the drawing is still untouched.

### Files and dialogs
Save / Open use the browser's File System Access API (`showSaveFilePicker`, `showOpenFilePicker`), with a download / file
input fallback. The save location is asked before slow work starts, because the browser only allows the dialog right after
a click. The desktop app uses its own bridge instead (`dtNative.files`, [windows-desktop.md](windows-desktop.md)).

### Functions of these features
- **io.js:** `DT.io.newDoc`, `open`, `save(saveAs)`, `loadDoc(obj, name, handle, path)` (also used by the backup), `openRead(r)`
  and `handed()` (the desktop app), `importFile(file,
  sp, handle)` (also `DT.importFile`, for Ctrl+V; an empty drawing → Plan, else Object, round 81; resolves with the new picture
  if one was added), private `importPlan(file)`, `importPdfObject(file, sp)`, `importPlan()` (file dialog), `planScale(s)`
  (Resize > Plan scale), `firstPlanScale(s)` (Use as plan on the only thing in a drawing), `exportDialog` (loops for the window: result `'window'` → `DT.drawExportWin()`), `exportWin()`, `withDims()`,
  `exported(s)`, `exportArea('window' | 'page' | …)`, `lastArea`, `areaOf`, `updateExportInfo` (sets `DT.exportFrame`),
  and for tests `exportPlan`,
  `renderExport(plan, transparent, planOnly)`, `exportPdf(plan)` (returns the jsPDF).
- **tools.js:** the tool `exwin` (`winA`, `winJob`, `finishWin`, drag mode `exwin`, `DT.overlay.exwin`; `setTool` resolves a
  waiting window with null); render-marks.js `exportFrame`.
- **tabs.js:** `DT.tabs.add()`, `close(t)` (promise: false if cancelled), `switchTo(t)`, `fresh()` (a new tab unless the
  active one is blank), `all()` (tab objects `{id, doc, sel, view, hist, fileName, fileHandle, filePath, dirty}`), `docs()`,
  `render()` (called by `DT.ui.refresh`), `active()`, `anyDirty()`, `withPath(p)`, `reopenClosed()`. `DT.busy` counts running
  file dialogs and saves.
  core.js: `DT.getHistory`, `setHistory`, `newHistory` (each tab has its own undo history object).
- **pdfvector.js:** `DT.pdfCanvas(doc)`, `DT.loadPdfFonts`, `kernedText`.
- **backup.js:** for tests `DT.backup.tick()`, `offer(recheck)`, `all()`, `forget`; private `reopenLast`.
