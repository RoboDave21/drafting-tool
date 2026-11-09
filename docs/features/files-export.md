# Files, export, tabs, backup, Windows

Part of the handover notes: start at [START.md](../START.md). This file holds saving and opening, the file format's
compatibility, PNG and PDF export, tabs, the crash backup, reloading, and the Windows integration (double-click on a
`.dtool`, Greenshot, `Setup.cmd`, `SetupSave.cmd`).

Related: the data model (what a `.dtool` holds) is in [code.md](../code.md) ("Data model"); plans and pictures in
[images-pdf.md](images-pdf.md).

## Features

- **Tabs:** several drawings in one window, each with its own undo, scale, view, file, tool memories and palettes; an
  Obsidian-like look, the open tab flows into the top bar; the blue dot = unsaved; × or a middle click closes with Save /
  Don't save / Cancel; `+` or `New` = a new tab; a tab dragged sideways moves to another place in the row (round 90b).
- **New, Open** (each in a new tab unless the active one is an untouched `Untitled`), **Save** (Ctrl+S saves again to the same
  file), **Save as**; drag and drop of `.dtool`, PDF or image.
- **After the one-time `Setup.cmd`:** a double-click on a `.dtool` in Explorer opens it (own blue icon) in the tool's own
  window (Edge without tabs or address bar, started from the `Drafting Tool` shortcut on the desktop or in the Start menu;
  a double-clicked drawing joins an open window); Greenshot's menu entry "Drafting tool" opens a screenshot as a picture in
  a new drawing. `SetupSave.cmd` (optional) registers a second helper that also hands over the file's path, for the first Save.
- **Warning** when closing a tab or the window with unsaved changes; **Reload** (Ctrl+R) keeps every open drawing.
- **Crash backup** in the browser, offered for restore on the next start.
- **Desktop app** (Windows, `electron/`): the same tool as an installed program in its own window that updates itself;
  Save and Open as in Edge; no double-click on a `.dtool` yet ([README.md](../../README.md), "The desktop app").
- **Export PNG** (DPI or pixel width, optional transparent background) or **PDF** (same size as the area = true scale, or A4 to
  A0 fitted or at true scale); area = whole drawing, a plan (exactly the plan, edge to edge), selection, or a window drawn on
  the drawing (saved with the drawing); the `Dimensions` box leaves all dimensions out (saved per drawing); the area shows
  as a dashed frame while the dialog is open. PDF: shapes and text as vectors (the text in Arimo, embedded, every character
  Arimo has real and searchable), the plans as one picture underneath.
- **The file** (`.dtool`) is the JSON of the whole drawing with the files of its plans and pictures, each stored once; file
  version 6. Older files open with every conversion in `DT.migrate` ([code.md](../code.md), "Compatibility"); an older copy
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
| Own window (round 9, step 1 of 2) | The helper starts Edge with `--app=<url>`: own window without tabs or address bar, own taskbar button with the favicon (`windows/drafting-tool.ico`). Setup adds "Drafting Tool" shortcuts (desktop, Start menu) to the helper without a file. Always Edge, not the default browser: Firefox has no File System Access API (Save would only download), and app windows need a Chromium browser. Step 2, only if the user wants it later: Electron (real file access, Ctrl+S into the double-clicked file, an installer; costs: build per change, 100-150 MB, Electron updates every ~8 weeks). He chose to try step 1 first. |
| Reload keeps the drawings (round 16d, his wish) | Ctrl+R after Ctrl+S closed his drawing (a reloaded page starts empty); blocking Ctrl+R was wrong: he reloads on purpose to test new versions with the drawing still open. backup.js keeps a copy of every open tab, saved ones too (`dirty: false`, plus `order`, `active`, `view`); the window keeps its id in `sessionStorage` (`dt.win`, lives as long as the window, survives a reload), and a reloaded window opens its own copies again without a question (`reopen`), with unsaved state, file handle, zoom and active tab; undo starts afresh. Copies of saved drawings of closed windows are deleted quietly; only unsaved ones are offered after a crash. |
| Desktop app (round 103, Electron step 1 of 3) | Why: his IT blocked `Setup.cmd` and its helpers on his work PC; Electron apps install per user without admin. `electron/` wraps the same `index.html`, copied in unchanged (no build of the web app): one window, no menu bar (Alt stays the tool's key), the page's title plus the version, context isolation, no Node in the page (`window.dtNative` = `{ app, version }` only), one app at a time (a second start brings the window to the front). Electron shows no question of its own for unsaved drawings, so the app asks "Close the Drafting Tool?" (Close / Cancel); a Save or Open into a folder Chromium keeps closed (AppData, Program Files …) says "This folder cannot be used" and opens the dialog again, like Edge (Electron would wait silently). Installer: NSIS per user (`%LOCALAPPDATA%\Programs\drafting-tool`), shortcuts on the desktop and in the Start menu (on a PC with `Setup.cmd` they replace the helper's shortcuts of the same name; a double-clicked `.dtool` still opens in Edge), unsigned for now, publisher and © David Grbic. Releases private (his decision: going private later would stop the updates of every copy) in `RoboDave21/drafting-tool-releases`, read with a read-only key put in only by the release build. Updates at start: downloaded quietly, then "Version x.y.z is ready. Install and restart?" (Later = at the next close); the whole installer (about 120 MB, the partial download fails on private releases and falls back by itself), all in `electron/updater.js` for the Settings window to come. Releasing and testing: [testing.md](../testing.md), "The desktop app". |
| Save into a double-clicked drawing (round 16e, his choice "the small helper, separately") | A page cannot open its save window in a given folder (`startIn` takes only handles and well-known folders; `suggestedName` loses path separators), so the first Save of a double-clicked drawing puts the user into the last folder of the tool's dialogs. Chosen over Electron: a second helper `windows/DraftingToolSave.cs`, built and registered by its own `SetupSave.cmd` (he wanted Setup.cmd untouched, to test on the work PC which of them works). It does what DraftingTool.exe does for a file plus `path` in `DT_INBOX`; its `/register` only changes the open command of the `DraftingTool.Drawing` file type. The page keeps `DT.filePath` per tab (also in the reload copies); the first Save without a file handle writes the path to the clipboard (inside the Save click / Ctrl+S) and says "Ctrl+V, Enter, Yes" while the save window is open; once saved with a handle the path is dropped. No PowerShell variant. Setup.cmd again = back to the first helper. |
| Crash backup (round 7; the lock round 14) | One copy per open tab in the browser's IndexedDB, written every 3 s when it changed (also for saved drawings, for reloads; only unsaved ones are offered). On start the newest copy of every closed tab is offered (Restore / Discard; Esc asks again next time). Only on this computer and browser (his choice: one backup, not several). |
| Open from Windows (round 9, agreed; round 10 Greenshot as a picture) | A `file://` page cannot be handed a file by Windows nor read one, and "Open with Edge" only shows the JSON. Chosen: a small helper in the folder, built on each PC by `Setup.cmd` with the C# compiler that ships with .NET Framework 4 (every Windows 10 / 11): no admin, no download, only `HKCU`, undone by `Uninstall.cmd`. It copies the file into `inbox/<id>.js` (a classic script loads on `file://`, `fetch` does not) and opens `index.html?inbox=<id>` in Edge. If the company blocks the built program, the same as a PowerShell script (`-ExecutionPolicy Bypass` for that process only). Greenshot's entry opens the screenshot as a picture in a new drawing, without a scale question (lock it to keep it fixed). Always Edge, always a new tab. Rejected: installing as a browser app from GitHub Pages (a private repo needs a paid plan). **His report, 2026-11-07:** `Setup.cmd` worked on his work PC, then his IT department blocked it; hence the desktop app (row "Desktop app"). |
| Tabs (round 14, his request; the look round 29, his screenshot of Obsidian's tabs) | The Edge `--app` window has no tab strip and Edge cannot add one, so the tool has its own tab row at the very top (`#tabbar`, tabs.js): name, blue dot = unsaved, × (and middle click) closes with Save / Don't save / Cancel, `+` and `New` = new tab at the end. Each tab: own drawing, selection, view, undo history, file name and handle, unsaved state, and its own tool memories and colour palettes (they are part of the drawing, `DT.doc.toolStyles` and `DT.doc.palettes`, so tabs.js swaps them without code of its own). `Open`, a dropped `.dtool` and files from Windows open in a new tab unless the active one is an untouched `Untitled`. Closing the last tab leaves a new empty one. Ctrl+T / W / Tab are Edge's and cannot be taken. Crash backup per tab. **Look:** the active tab is one surface with the top bar: `--bar`, no line between them, top corners 7 px, and two 7 px feet (`::before` / `::after`, a radial gradient in `--bar`) that curve out into the row at its bottom corners, like Obsidian and Chrome. The other tabs have no frame and no fill on the `--app` row; a hover shows a rounded pill (`--tab-hover`). Between tabs a short line (1 × 13 px, `--tab-line`), hidden at the first tab, next to the active tab and on both sides of a hovered one (these rules only touch inactive tabs, so an active first or hovered tab keeps its foot). Tabs touch, 26 px high under a 5 px top padding (the row 31 px). |
| Moving tabs (round 90b, his wish: "move them so I can switch one tab to the first or the last position or any position I want") | tabs.js `press` / `begin` / `follow` / `drop`, like a browser: a left press on a tab (not its ×) and more than 4 px sideways starts it (less is a click); the tab becomes the open drawing (switched at the start, so it shows the open look and its feet while it moves), follows the mouse along the row (`translateX`, it stops at the ends), the tabs it passes slide aside by its width over `--motion-base` (css `#tabbar.dragging`; the dividers and hover fills hidden meanwhile); the place follows the mouse (the middle of the dragged tab past a neighbour's middle). Letting go glides it into the gap (`--motion-base`), then the order of `tabs` changes and the row is built again; Esc (or a cancelled pointer) puts it back. Only the order: no undo step, nothing unsaved; the crash backup writes the new `order` (backup.js) within 3 s, so a reload keeps it; joining windows hands the tabs over in that order. AI's choices: no scrolling of the row while dragging (it scrolls only with very many tabs); one tab alone does not move. |
| Double-click into an open window (round 14) | A page cannot bring its own window to the front (focus stealing is blocked), so sending the file to the open window would hide it behind others. Instead the new window (started by Windows, so in front) takes over all drawings of an open window through a `BroadcastChannel` (works between Edge app windows on `file://`) and the old window deletes its backup copies and closes itself (`window.close()` is allowed for a window with history length 1, which app windows have). No answer within 0.7 s, or the old window is busy (dialog, file dialog, text editing) → the file opens alone as before. Without the hand-shake ack the old window keeps its drawings. |
| Conveyors and callouts in files (rounds 50, 64) | Own shape types `conv` and `call` (data model in [code.md](../code.md)); nothing else in the file changed (no new file version). The conveyor's helix and chevrons are worked out when drawing, nothing new is saved, so drawings from before them open unchanged with the new look. An older copy of the tool does not know the types and cannot show them. PNG and PDF draw them with `DT.drawShape` like every object; in the PDF the chevrons are vector lines with round caps and joins, the back wave a dashed vector line at a lower opacity (a GState), the labels real text. The choice for the next conveyor or callout style is kept on the PC (`dt.conv`, `dt.callout`), not in the drawing. |
| Line opacity, hatches, sizes, Auto sizes, tool styles and palettes in files (rounds 54, 53 to 53d, 58, 75, 89, 61, 62) | **Line opacity** is one key, `strokeOpacity` (0.1 to 1; missing = 100 %, so older drawings open unchanged and an older copy of the tool draws the lines solid); in the PDF the lines are vector lines with real transparency (a GState), and the masks that keep a line and its heads from lying on top of each other are real clips. **Hatches** are seven keys (`hatch`, `hatchAngle`, `hatchScale`, `hatchColor`, `hatchOpacity`, `hatchWidth`, `hatchAuto`; missing = no hatch); PNG and PDF draw them always as exact lines (never the screen's tint or tiles), in the PDF as vector lines inside a clip of the shape's outline (`q … W n` / `W* n` … `Q`). The file `version` is 6 (round 76): versions 3 to 5 had other meanings of the hatch scale (on paper; 40 mm ANSI lines; half today's sizes) and version 5 the round 53d Auto width; opening such a file (or pasting a clip of that version) converts every hatch (`DT.hatchUpgrade`: the scale; a version 5 Auto hatch keeps its width as its own, Auto off), so ANSI and Earth hatches look pixel for pixel as before; a version 3 or 4 Organic gets the grains pattern at version 5's standard. An older copy of the tool draws a version 6 hatch at half its size. **Sizes:** objects drawn from round 58 on store `sizeRules: 2` (their arrowheads and dimension parts follow the current size rules); older objects have none and look exactly as before; no file version change. **Auto sizes (round 75):** an Auto object stores its flag (`autoW`, `textAuto`) **and** the size it gives now (`strokeWidth`, `textH` in mm on paper), so an older copy of the tool, which ignores the flags, draws it at the right size (it only does not follow a later scale change; this version puts every Auto size right when it opens the file, `DT.migrate` → `DT.syncAutoAll`); the drawing stores its Auto sizes in the plant `autoText` / `autoLine` (real mm, round 89; missing = 1400 / 200, so drawings of rounds 75 to 88 keep their look) and keeps them in the undo history; a new drawing takes the PC standard (`dt.autoSizes`, set by the scale dialog's OK). The `annoScale` of rounds 75 to 88 is deleted on opening (the drawing then follows its own scale; an older copy of the tool reads a missing `annoScale` as the drawing scale too). Objects without the flags keep their mm; round 75 needed no new file version. **Tool memories** are `toolStyles` in the drawing (`{ version: 3, shared: {}, tools: { <tool>: { <key>: value, …, autoW, textH, textAuto } }, last: <tool> }`, about 8 KB; round 89: the text height per tool, an older `shared.textH` becomes every tool's), saved with the file (`DT.docForSave` copies it), kept in the crash backup, handed to another window (tabs.js `packTab`), swapped with the tab; opening (`loadDoc` → `DT.migrate` → `DT.cleanToolStyles`) lays the stored values over the defaults; a file without it gets the defaults, and memories older than version 2 (round 75) get Auto off (pipes and conveyors as stored), so an older drawing keeps drawing in mm on paper. **Palettes** are `palettes` in the drawing (`{ version: 1, shape: { places, own }, text: { places, own } }`, about 400 bytes), carried exactly like `toolStyles` (`DT.cleanPalettes`). A memory or palette change marks the drawing as not saved (like the grid), never an undo step. Details: [style.md](style.md), rows "Tool styles per drawing" and "Colour palettes per drawing". |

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
The global `DT.doc`, `DT.sel`, `DT.view`, `DT.fileName`, `DT.fileHandle`, `DT.dirty` and the undo history always belong to
the active tab; `store(t)` copies them into the tab object, `load(t)` back. Switching first finishes text editing and sets
the Select tool. Caches of plans and pictures are shared (unique ids); `DT.prunePlans(DT.tabs.docs())` after opening and
closing. `DT.docForSave(doc)`, `DT.usedImages(shapes, doc)` and `DT.usedPlans(shapes, doc)` take any tab's drawing.
**Joining windows** (BroadcastChannel `drafting-tool`): new window → `who`; a window that can give (not moved,
`history.length <= 1`, no `DT.busy`, no text editing, no open dialog) → `here`; new → `give` to the first one; old → `tabs`
(packed tabs, structured clone, file handles included); new adopts them in place of its own blank tab and sends `got`; old
then empties itself, shows `#movedNote`, deletes its backup copies (`DT.backup.leave()`) and calls `window.close()`.
Timeouts: 0.7 s for `here`, 4 s for `tabs`, 5 s for `got` (without it the old window keeps everything).

### Crash backup (backup.js)
Every 3 s, for every tab of the window: if it has unsaved changes, write its drawing (without the files of plans and
pictures) under `<window id>.<tab id>` (record with `win`), `<window id>:alive` with the time, `<key>:plan:<file id>` and
`<key>:img:<image id>` once each, `<key>:file` the file handle (so Ctrl+S after a restore saves to the same file); if not,
delete that tab's keys. Closing a tab deletes its copy (`DT.backup.forget`). Every window holds the Web Lock
`drafting-tool-tab:<window id>` (a request whose callback never resolves) as long as it is open; the browser releases it when
the window closes or crashes. On start, copies whose lock is not held belong to closed windows; all of them are offered at
once (`dlgRestore` lists the names) and restored each in its own tab. (The lock replaced a time check, which wrongly offered
drawings still open in a background tab: browsers run timers there only about once a minute; without Web Locks the time
check is still used.) Restore and Discard delete all copies of closed windows. The check waits for `DT.io.ready`, so a file
opened from Windows is loaded first.

### Opening files from Windows (windows/, Setup.cmd, io.js)
- **Hand-over.** Explorer (`"DraftingTool.exe" "%1"`) or Greenshot (`"{0}"` = its temp PNG) start the helper with a path. It
  reads the file, writes `inbox/<yyyyMMdd-HHmmss-xxxxxx>.js` containing `window.DT_INBOX = {id, name, data: base64}` (ASCII
  only, names escaped as `\uXXXX`), deletes hand-over files older than 3 minutes, starts `msedge.exe
  "file:///…/index.html?inbox=<id>"` (Edge from App Paths in HKCU / HKLM, then Program Files, then `microsoft-edge:`), waits
  3 minutes and deletes its file. Without a path it just opens the tool. `fromInbox` (io.js) removes the parameter with
  `history.replaceState`, loads the script, and passes a `File` to `importFile` in a new, empty tab (`.dtool` opens, a PDF or
  a picture becomes its Plan with the scale question, round 81). Missing file → toast.
- **Own window:** Edge is started with `--app="<url>"` (also without a file, from the shortcuts). Shortcuts `Drafting
  Tool.lnk` on the desktop and in the Start menu programs folder are written by register (WScript.Shell) and removed by
  unregister.
- **Registration** (`/register`, `-Mode register`): `HKCU\Software\Classes\.dtool` → `DraftingTool.Drawing` (name,
  `DefaultIcon` = the .ico, `shell\open\command`), plus `.dtool\OpenWithProgids`; removes the "from the internet" mark from all
  files in the folder; `SHChangeNotify` so Explorer shows the icon. Unregister only removes `.dtool`'s default if it is ours.
- **Greenshot** (`/greenshot-add|remove [close]`): edits `%APPDATA%\Greenshot\Greenshot.ini`, section `[ExternalCommand]`
  (name in `Commands=`, `Commandline.Drafting tool`, `Argument.Drafting tool`, `RunInbackground.Drafting tool=True`); keeps
  everything else and the file's BOM; first copy kept as `Greenshot.ini.before-drafting-tool`. Greenshot rewrites the ini
  when it exits, so it is only edited while Greenshot is closed: exit code 2 = running, `Setup.cmd` asks, then the helper runs
  `Greenshot.exe /exit`, kills it after 15 s, edits, starts it again.
- **Setup.cmd flow:** stop waiting helpers (so the exe can be rebuilt), find `csc.exe` (Framework64, then Framework), build
  `/target:winexe` with the icon, run `/register` as the test that the program may run. Any failure → delete the exe, unblock
  files via `powershell -Command` (not subject to the execution policy), then `open-file.ps1 -Mode register`, which first
  tests writing a hand-over file. Both fail → plain message, nothing registered. `Setup.cmd /powershell` forces the second
  way (for testing). Exit codes of both helpers: 0 done, 1 failed, 2 Greenshot running, 3 no Greenshot settings.
- **Pitfalls found:** a batch file waits for a GUI program and gets its exit code. `%VAR%` inside `( … )` blocks breaks when a
  path contains `)`, so the messages with paths use `goto`. Batch files need CRLF (labels fail with LF). Greenshot redirects
  the helper's output and copies a URL found in it to the clipboard, so opening a file must print nothing. PowerShell's
  `Remove-ItemProperty -Name '(default)'` fails; use `RegistryKey.DeleteValue('')`. `open-file.ps1` must stay ASCII. The C#
  compiler of Windows only knows C# 5 (no `$""`, `?.`, `nameof`). Under Git Bash, `csc` switches like `/out:` are mangled
  into paths; call it from cmd or PowerShell.

### Files and dialogs
Save / Open use the browser's File System Access API (`showSaveFilePicker`, `showOpenFilePicker`), with a download / file
input fallback. The save location is asked before slow work starts, because the browser only allows the dialog right after
a click.

### Functions of these features
- **io.js:** `DT.io.newDoc`, `open`, `save(saveAs)`, `loadDoc(obj, name, handle)` (also used by the backup), `importFile(file,
  sp, handle)` (also `DT.importFile`, for Ctrl+V; an empty drawing → Plan, else Object, round 81; resolves with the new picture
  if one was added), private `importPlan(file)`, `importPdfObject(file, sp)`, `importPlan()` (file dialog), `planScale(s)`
  (Resize > Plan scale), `firstPlanScale(s)` (Use as plan on the only thing in a drawing), `exportDialog` (loops for the window: result `'window'` → `DT.drawExportWin()`), `exportWin()`, `withDims()`,
  `exported(s)`, `exportArea('window' | 'page' | …)`, `lastArea`, `areaOf`, `updateExportInfo` (sets `DT.exportFrame`),
  `ready` (promise: a file handed over from Windows is open; private `fromInbox`), and for tests `exportPlan`,
  `renderExport(plan, transparent, planOnly)`, `exportPdf(plan)` (returns the jsPDF).
- **tools.js:** the tool `exwin` (`winA`, `winJob`, `finishWin`, drag mode `exwin`, `DT.overlay.exwin`; `setTool` resolves a
  waiting window with null); render-marks.js `exportFrame`.
- **tabs.js:** `DT.tabs.add()`, `close(t)` (promise: false if cancelled), `switchTo(t)`, `fresh()` (a new tab unless the
  active one is blank), `all()` (tab objects `{id, doc, sel, view, hist, fileName, fileHandle, dirty}`), `docs()`, `render()`
  (called by `DT.ui.refresh`), `join()`, `active()`, `anyDirty()`, `packTab`. `DT.busy` counts running file dialogs and saves.
  core.js: `DT.getHistory`, `setHistory`, `newHistory` (each tab has its own undo history object).
- **pdfvector.js:** `DT.pdfCanvas(doc)`, `DT.loadPdfFonts`, `kernedText`.
- **backup.js:** for tests `DT.backup.tick()`, `offer(recheck)`, `all()`, `forget`, `leave()`.
