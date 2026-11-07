# Files, export, tabs, backup, Windows

Part of the handover notes: start at [START.md](../START.md). This file holds saving and opening, the file format, PNG and PDF export, tabs, the crash
backup, reloading, and the Windows integration (double-click on a `.dtool`, Greenshot, `Setup.cmd`,
`SetupSave.cmd`).
Text moved here verbatim from the old `PROJECT.md`. References in it such as "see Decisions", "section 5" or "this file" mean the old sections; the table "Where the old sections went" in [START.md](../START.md) shows where each one is now.

Related: the data model (what a `.dtool` holds) is in [code.md](../code.md) ("Data model"); plans and
pictures in [images-pdf.md](images-pdf.md).

## Features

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

- Conveyors (round 50) are saved in the drawing as shapes of type `conv` (width and height in real mm); PNG and PDF draw them through `DT.drawShape` like everything else (PDF as vectors, the label and the M as text). Round 57: the helix and the chevrons are worked out when drawing, nothing new is saved, so drawings of rounds 50 to 56 open unchanged with the new look (tested with a drawing made by the round 50 version); in the PDF the chevrons are vector lines with round caps and joins, the back wave a dashed vector line at a lower opacity (a GState). The choice for the next conveyors is kept in the browser (`localStorage` `dt.conv`), not in the drawing.
- Line opacity (round 54) is one key on the shape, `strokeOpacity` (0.1 to 1; missing = 100 %, so older drawings open unchanged and a drawing whose lines are all at 100 % is written as before; an older copy of the tool simply draws the lines solid). PNG and PDF draw it through `DT.drawShape`; in the PDF the lines are vector lines with real transparency (a GState), and the masks that keep a line and its open or dot heads (or a conveyor's drums and its outline) from lying on top of each other are real clips. Tested: the PDF rendered back with pdf.js against the PNG at 150 DPI, 0.13 % of the pixels differ (edge smoothing only), on lines, arrows with all three heads, a bent arrow, an open polyline with V heads, a rectangle with a label, a cloud, a text block with a border, a dimension, a pipe, a belt conveyor with both-ways arrows, a screw conveyor in side view, a free shape and a combined shape with a hole, over a dark area.
- Round 53b / 53c: the file `version` is 5. Version 3 (round 53) had the hatch scale on paper, version 4 (53b) 40 mm ANSI lines at scale 1 for every pattern; opening such a file (or pasting a clip of that version) converts every `hatchScale` (`DT.hatchUpgrade`), so ANSI and Earth hatches look exactly as before (tested: the same PNG pixels); an Organic hatch gets the new grains pattern at scale 1. An older copy of the tool opening a version 5 drawing draws its hatches with its own meaning of the scale (other sizes; older than round 53: no hatch).
- Round 58: the file `version` stays 5. Objects drawn from round 58 on store `sizeRules: 2` (their arrowheads follow the new line sizes; round 66: dimension parts no longer depend on it, a dimension's heads are those of arrows drawn since round 58); older objects have none and look exactly as before, an older copy of the tool ignores the key ([code.md](../code.md), "Compatibility"; [style.md](style.md), row "Size system"). Exports (PNG, vector PDF) draw the new rules the same as the screen (the PDF rendered back: 0.145 % of the pixels differ, edge smoothing).
- Round 61: the **tool memories are kept per drawing**, as `toolStyles` in the drawing (`{ version: 1, shared: { textH }, tools: { <tool>: { <key>: value } }, last: <tool> }`, every tool's whole memory, about 8 KB). Saved with the file (`DT.docForSave` copies it), kept in the crash backup (the backup's record holds the doc, so a memory change is written by the next tick, a reload and a restore bring it back), handed to another window with the drawing (tabs.js `packTab`), and swapped with the drawing when another tab is shown (it lives on `DT.doc`, which every tab keeps). Opening (`loadDoc` → `DT.migrate` → `DT.cleanToolStyles`) lays the stored values over the defaults; a file without it (saved before round 61) gets the defaults. The file `version` stays 5: an older copy of the tool ignores the key and keeps it when it saves. A memory changed by him marks the drawing as not saved (like the grid), never an undo step; choosing a tool does not. Details: [style.md](style.md), row "Tool styles per drawing".
- Round 62: the **colour palettes are kept per drawing** too, as `palettes` in the drawing (`{ version: 1, shape: { places: [12 colours], own }, text: { places, own } }`, about 400 bytes), carried exactly like `toolStyles` (saved with the file, in the crash backup and reload, handed to another window, swapped with the tab). Opening (`DT.migrate` → `DT.cleanPalettes`) lays the stored places over the standard; a file without it (saved before round 62) gets the standard palettes. The file `version` stays 5: an older copy of the tool ignores the key and keeps it. `Edit colour…`, `Reset to default colours` and a new own colour mark the drawing as not saved, never an undo step. Details: [style.md](style.md), row "Colour palettes per drawing".
- Round 67: the drawing's font is Arimo; nothing in the file changed (no new file version). Opening a drawing (or a backup, or pasting shapes of an older version) turns ⌀ and ∅ in texts, labels, snap point names and pipe sizes into Ø once, inside `DT.migrate` (no undo step, not marked unsaved). PNG and PDF wait for the font; the PDF embeds it (decision "PDF text in Arimo").
- Hatches (round 53) are six keys on the shape, seven since round 53d (`hatch`, `hatchAngle`, `hatchScale`, `hatchColor`, `hatchOpacity`, `hatchWidth`, and `hatchAuto`: missing = a fixed width; missing = no hatch, so older drawings open unchanged and an older copy of the tool simply shows no hatch). PNG and PDF draw them through `DT.drawShape`: always as exact lines (never the screen's tint or tiles), in the PDF as vector lines inside a clip of the shape's outline (`q … W n` / `W* n` for combined shapes with holes … `Q`). Tested: the PDF rendered back with pdf.js against the PNG at 200 DPI, 0.05 % of the pixels differ (edge smoothing only), every pattern on rectangle, turned rectangle, circle, hexagon, closed polyline, cloud with fill, combined shape with a hole, pipe and conveyor; the same picture at 1:100 and 1:400.

## Decisions

| Topic | Decision |
|---|---|
| File format | `.dtool` = JSON of the whole drawing including the files of its plans (PDF/image, base64) and pictures, each stored once. |
| Collaboration | One editor at a time, files in OneDrive/SharePoint synced folders. Live co-editing postponed (needs a server). |
| Callouts in files (round 64) | A callout is a shape `{ type: 'call', kind, x1, y1, x2, y2, w, text, … }` (data model in [code.md](../code.md)); nothing else in the file changed (no new file version). An older copy of the tool does not know the type and cannot show it. PNG and PDF draw it with `DT.drawShape` like every object; in the PDF its text is real Helvetica text (round 67: Arimo). |
| Export | PNG and PDF, resolution chosen by the user. PDF (since round 7, user's choice: vector only, no option for the old picture PDF): shapes, lines, dimensions and text as vectors (text in the PDF's Helvetica; round 67: Arimo embedded, see the next row), the plans as one picture at the chosen DPI underneath, pictures at their own resolution. Text lines with characters outside Windows Western European become a 600 DPI picture (round 67: only characters Arimo lacks). |
| PDF text in Arimo (round 67, agreed with him: "the same letters on screen, PNG and PDF") | The PDF embeds Arimo instead of naming Helvetica: jsPDF cannot embed the other weights of a variable font, so the four static Arimo TTFs (googlefonts/arimo `fonts/ttf`, the same version as the variable files) are in `lib/arimo-pdf.js` as base64 (2.6 MB), loaded with a `<script>` tag on the first PDF export only (`DT.loadPdfFonts`; works from `file://`, no `fetch`). A style is added to the PDF the first time a text uses it, and jsPDF embeds only the letters used: measured +0 KB without text, +28 KB for 300 labels in regular, +58 KB with some bold, +102 KB for all four styles. Every character Arimo has (Ø ≈ ≤ ≥ → Δ ± ° ² ³ µ € × √, Greek, Cyrillic …) stays real text (pdf.js text extraction finds it; µ comes out as the Greek μ, pdf.js's normalising); a line with a character it lacks (✓, emoji, ⌀ ∅ cannot occur any more) becomes the 600 DPI picture as before. **Kerning (AI's addition):** the PDF writes each line itself (`kernedText`: one `BT … TJ … ET`, the glyphs through jsPDF's `pdfEscape16`, which notes them for the subset and the ToUnicode map) with each letter where the screen puts it, so pairs like AV, Ty, Wa are as close as on the screen; before, the PDF had no kerning and a line like "AVATAR" ran up to 1 % of the font size per pair past its frame (also with Helvetica). The underline width and the alignment use the screen's widths too. Measured against the PNG at 300 DPI: 1.7 % of the pixels differ, 0.25 % strongly (edge smoothing; the old PDF against its PNG: 2.3 % / 0.86 %). Without `lib/arimo-pdf.js` the PDF falls back to Helvetica with a toast. |
| Own window (2026-11-01, step 1 of 2) | The helper starts Edge with `--app=<url>`: own window without tabs or address bar, own taskbar button with the favicon (`windows/drafting-tool.ico`). Setup adds "Drafting Tool" shortcuts (desktop, Start menu) to the helper without a file. Always Edge, not the default browser: Firefox has no File System Access API (Save would only download), and app windows need a Chromium browser. Step 2, only if the user wants it later: Electron (real file access, Ctrl+S into the double-clicked file, an installer; costs: build per change, 100-150 MB, Electron updates every ~8 weeks, update channel for a private repo). The user chose to try step 1 first. |
| Reload keeps the drawings (round 16d, user's wish) | Ctrl+R after Ctrl+S closed his drawing (a reloaded page starts empty). Blocking Ctrl+R (round 16c) was wrong: he reloads on purpose to test new versions with the drawing still open. Now backup.js keeps a copy of every open tab, saved ones too (`dirty: false`, plus `order`, `active`, `view`); the window keeps its id in `sessionStorage` (lives as long as the window, survives a reload), and a reloaded window opens its own copies again without a question (`reopen`), with unsaved state, file handle, zoom and active tab; undo starts afresh. Copies of saved drawings of closed windows are deleted quietly; only unsaved ones are offered after a crash. |
| Save into a double-clicked drawing (round 16e, user's choice "the small helper, separately") | A page cannot open its save window in a given folder (`startIn` takes only handles and well-known folders; `suggestedName` loses path separators), so the first Save of a double-clicked drawing put the user into the last folder of the tool's dialogs. Chosen over Electron: a second helper `windows/DraftingToolSave.cs`, built and registered by its own `SetupSave.cmd` (the user wanted Setup.cmd untouched, to test on the work PC which of them works). It does what DraftingTool.exe does for a file plus `path` in `DT_INBOX`; its `/register` only changes the open command of the `DraftingTool.Drawing` file type (exit 4 when Setup.cmd has not made it). The page keeps `DT.filePath` per tab (also in the reload copies); the first Save without a file handle writes the path to the clipboard (`navigator.clipboard.writeText`, inside the Save click / Ctrl+S) and says "Ctrl+V, Enter, Yes" while the save window is open; once saved with a handle the path is dropped. No PowerShell variant: if the program may not run, nothing changes. Setup.cmd again = back to the first helper. |
| Crash backup | One copy per open tab in the browser's IndexedDB, written every 3 s when it changed (since round 16d also for saved drawings, for reloads; only unsaved ones are offered). On start the newest copy of a closed tab is offered (Restore / Discard; Esc asks again next time). Only on this computer and browser (user's choice: one backup, not several). |
| Privacy | `.dtool` files and exported plans are never committed to Git (customer plans). |
| Open from Windows (round 9, agreed 2026-11-01) | A `file://` page cannot be handed a file by Windows nor read one, and "Open with Edge" only shows the JSON. Chosen: a small helper in the folder, built on each PC by `Setup.cmd` with the C# compiler that ships with .NET Framework 4 (every Windows 10/11): no admin, no download, only `HKCU`, undone by `Uninstall.cmd`. It copies the file into `inbox/<id>.js` (a classic script loads on `file://`, `fetch` does not) and opens `index.html?inbox=<id>` in Edge. If the company blocks the built program, the same as a PowerShell script (`-ExecutionPolicy Bypass` for that process only). Greenshot's entry first opened the screenshot as the background; in round 10 the user changed this to a picture in a new drawing, without a scale question (lock it to keep it fixed). Always Edge, always a new tab. Rejected: installing as a browser app from GitHub Pages (private repo needs a paid plan). |
| Tabs (round 14, user's request 2026-11-01) | The Edge `--app` window has no tab strip and Edge cannot add one, so the tool has its own tab row at the very top (`#tabbar`, tabs.js): name, blue dot = unsaved, × (and middle click) closes with Save / Don't save / Cancel, `+` and `New` = new tab at the end. Each tab: own drawing, selection, view, undo history, file name and handle, unsaved state, and (round 61) its own tool memories (they are part of the drawing, `DT.doc.toolStyles`, so tabs.js swaps them without code of its own), and (round 62) its own colour palettes (`DT.doc.palettes`, the same way). `Open`, a dropped `.dtool` and files from Windows open in a new tab unless the active one is an untouched `Untitled`. Closing the last tab leaves a new empty one. Ctrl+T/W/Tab are Edge's and cannot be taken. Crash backup per tab. **Look (round 29, his screenshot of Obsidian's tabs):** the active tab is one surface with the top bar: `--bar`, no line between them (the tab row has no bottom line any more; before: a frame around the active tab and a line under the row), top corners 7 px, and two 7 px feet (`::before` / `::after`, a radial gradient in `--bar`) that curve out into the row at its bottom corners, like Obsidian and Chrome. The other tabs have no frame and no fill on the `--app` row; a hover shows a rounded pill (`::before`, inset 2 / 2 / 3 px, `--tab-hover`). Between tabs a short line (1 × 13 px, `--tab-line`: light `#c4c4c4`, dark `#424242`; `::after` on the left of every inactive tab and `#tabNew::before`), hidden at the first tab, next to the active tab and on both sides of a hovered one. These hiding rules only touch inactive tabs (`:not(.active)`): the active tab's `::after` is its right foot (round 29b: `.tab:first-child::after` and `.tab:hover::after` had also hidden the foot of an active first or hovered tab). Tabs touch (no gap), 26 px high under a 5 px top padding (the row stays 31 px, nothing below moves); the `+` has the same hover pill. Name, blue dot, ×, middle click, `+` unchanged (tabs.js untouched). |
| Double-click into an open window (round 14) | A page cannot bring its own window to the front (focus stealing is blocked), so sending the file to the open window would hide it behind others. Instead the new window (started by Windows, so in front) takes over all drawings of an open window through a `BroadcastChannel` (works between Edge app windows on `file://`, tested) and the old window deletes its backup copies and closes itself (`window.close()` is allowed for a window with history length 1, which app windows have). No answer within 0.7 s, or the old window is busy (dialog, file dialog, text editing) → the file opens alone as before. Without the hand-shake ack the old window keeps its drawings. No change to the Windows helper. |
| Export area "Plan" (round 19, his question) | Exactly the plan: `exportArea('page')` = `DT.boundsOf` of the plans (no margin; the selection and the whole drawing use `DT.contentBounds` with 5 mm + line width + shadow). Measured with a grey-filled test A3 before the fix: the size was right, but the picture size is rounded to whole pixels while the scale was not, and pdf.js drew the plan into a picture whose last column / row was only partly covered (blended with the white canvas), so at some resolutions the bottom or right pixel row of the PNG and of the plan picture in the PDF was lighter (96 DPI: bottom row 227 instead of 199). Now the export maps the area exactly onto the pixels (`p.sx`, `p.sy` per axis, a fraction of a pixel non-uniform) and `renderRegion(..., exact)` stretches the PDF region onto whole pixels (pdf.js `transform`). Result: every edge pixel is plan at 96, 123.7, 150 and 300 DPI, PNG and PDF ("Same as area": page = plan size to 0.01 mm), also a cropped plan (only the visible part) and a plan copy. Shapes are clipped at the area. A turned plan: its axis-aligned frame, corners white (not changed: a PDF page is a rectangle). A4-A0 "fit": 10 mm margin on the limiting sides (unchanged). |
| Export without dimensions (round 24, his wish) | A checkbox `Dimensions` (row `Include`, on by default) in the Export dialog, for PNG and PDF alike: off = no `dim` shape is drawn (nor its shadow) in `renderExport` and `exportPdf` (`p.dims`). Remembered **per drawing** (AI's choice over "per window" or "per browser": a drawing exported for an overview stays so, another one keeps its dimensions, and it survives reloads): `doc.exportDims = false` (missing = on), saved in the `.dtool`, not part of undo, set when the box changes (the drawing becomes unsaved). "Whole drawing" and "Selected shapes" are measured without the dimensions when they are left out (no empty margin where they were; AI's choice, as the brief suggested); "Plan" and "Window" are fixed areas and do not change. The info line adds "Without dimensions." |
| Export window (round 24, his wish) | Before round 24 the areas were whole drawing, plan and selection only. A fourth `Area` choice `Window (drawn on the drawing)` plus a `Draw window…` button under it (both: choosing the option with no window yet starts drawing at once; the button draws a new one any time). The dialog closes with `'window'`, `exportDialog` loops: `DT.drawExportWin()` (tools.js, tool `exwin`) returns a promise of the rectangle or null, then the dialog opens again with `Window` chosen and its size ("Window 10.5 × 3.5 m"). Drawing: two clicks or a drag (like shapes since round 19b), snapping (`SNAP_TOOLS`), Alt free, a blue dashed frame with a light fill and the size at the mouse; wheel, middle mouse and Space move the view; Esc (or any tool / tab change) returns to the dialog without a change; other keys do nothing meanwhile; Space does not repeat; the selection is kept (for "Selected shapes"). Smaller than 4 screen px: a toast, keeps waiting. Exported exactly, no margin: the window is the area (`exportArea('window')`), so the existing clipping cuts shapes and plans at its edge, all paper options work ("Same as area" = the window at true scale). Saved per drawing `doc.exportWin` {x, y, w, h} in world units (not part of undo; the drawing becomes unsaved). **AI's additions:** while the dialog is open, the area of every choice (not only Window) is shown as a blue dashed frame with a white edge on the drawing (`DT.exportFrame`, render.js `exportFrame`; the dialog's grey backdrop dims it a little); the area chosen last is remembered per drawing while the tool is open (`areaOf`, a WeakMap), and a drawing that has a window starts with `Window` (else the plan, else the whole drawing; before, the first export of a window session chose the plan and later ones kept the last choice for all drawings). |

## How the code works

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
globalAlpha and rgba colours (through jsPDF `GState`), fillText (round 67: Arimo written by `kernedText` with the screen's kerning, see the decision "PDF text in Arimo"; without the font file jsPDF `text` with Helvetica, size,
angle, alignment and the canvas 'middle' baseline computed from `TextMetrics`), drawImage (the source
part copied into a canvas, placed with a `cm` matrix around `addImage` on a 1 mm unit square), clip
(`q`, the path, `W n`, or `W* n` for `clip('evenodd')`, round 53) and `endClip` (`Q`; it sets the transparency from before
the clip again, because jsPDF skips a GState equal to the one it set last, which after `Q` is no longer true). A new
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

### Functions of these features (from "Important functions")
- **round 24 (export, all of one kind):** io.js `exportWin()`, `withDims()`, `exported(s)`, `exportArea('window')`, `p.dims` (skips `dim` in `renderExport` / `exportPdf`), `lastArea`, `areaOf`, the loop in `exportDialog` (dialog result `'window'` → `DT.drawExportWin()`), `DT.exportFrame` (set by `updateExportInfo` while the dialog is open); tools.js tool `exwin` (`winA`, `winJob`, `finishWin`, drag mode `exwin`, `DT.overlay.exwin`; `setTool` resolves a waiting window with null), `DT.kindOf`, `DT.countKind`, `DT.selectKind`, `DT.styleToKind`, `BRUSH_KEYS` (shared with Copy style); render.js `exportFrame`; ui.js the two menu entries, the bottom bar text, the keys while `exwin` is active.
- **tabs.js:** `DT.tabs.add()` (new tab), `close(t)` (promise: false if cancelled), `switchTo(t)`, `fresh()`
  (a new tab unless the active one is blank; `loadDoc` and the Windows hand-over call it), `all()`
  (tab objects `{id, doc, sel, view, hist, fileName, fileHandle, dirty}`, active one up to date),
  `docs()`, `render()` (called by `DT.ui.refresh`), `join()` (new window takes over an open one),
  `active()`, `anyDirty()`. `DT.busy` counts running file dialogs and saves (io.js `busy()` wrapper).
  core.js: `DT.getHistory`, `setHistory`, `newHistory` (each tab has its own undo history object).
- **io.js:** `DT.io.newDoc`, `open`, `save(saveAs)`, `loadDoc(obj, name, handle)` (also used by the
  backup), `importFile(file, asPlan, sp)` (resolves with the new picture if one was added),
  `importPlan()` (file dialog), `planScale(s)` (Resize > Plan scale), `exportDialog`, `ready` (promise: a file handed over from Windows is
  open; private `fromInbox`), and for tests `exportPlan`, `renderExport(plan, transparent, planOnly)`,
  `exportPdf(plan)` (returns the jsPDF). Private: `importPlan(file, sp)`, `planScale(s, empty, again)`.
- **pdfvector.js:** `DT.pdfCanvas(doc)`.
- **backup.js:** for tests `DT.backup.tick()`, `offer(recheck)`, `all()`.
