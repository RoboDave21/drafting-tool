# Testing, Git and GitHub

Part of the handover notes: start at [START.md](START.md). Read this before testing a change in the browser, and before committing.
Text moved here verbatim from the old `PROJECT.md`. References in it such as "see Decisions", "section 5" or "this file" mean the old sections; the table "Where the old sections went" in [START.md](START.md) shows where each one is now.

## Which tests to run (round 62, his rule)

His words: "why run a pixel test when nothing visible changed? It needs to be logical." It replaces "run the pixel test before
every handover" (rounds 52 to 61). Decide by what the round changed:

| The round changed … | Run |
|---|---|
| anything at all | the change itself in a browser with real mouse and keys, on the test server and from `file://` (section 10 below); older drawings unchanged by a drawing comparison when drawing or file code changed (round 58: a hash of every pixel of `renderExport`) |
| **nothing visible** (only behaviour, data, saving, opening behind the UI) | **no pixel test** |
| **something visible** (a menu, panel, dialog, its text, a field, an icon of one control) | the pixel test **only for the screens that changed**: `node tests/pixels/audit.js 1,1.25,1.5 light,dark <screens>` (the screen names: `CLICK`, `HOVER`, `DLG` … in `tests/pixels/audit.js`; `bars` for the bars); a new menu, panel or dialog is added to the test first |
| **the bars or shared styling** (CSS tokens, spacing, fonts, icons in general, `snapIcons`, `evenPills`, the soft menu look) | the **full run**: `node tests/pixels/audit.js` (about 15 minutes) |
| **text styling or the Text menu** (also a new kind of object with text, or the text colour row) | the **Text menu test**: `node tests/text-menu/run.js` (about 1 minute) |

Exceptions are judged sensibly (a change whose reach is unclear gets the larger test). The report to David and the history entry
say which tests ran and why, and which did not. Round 62 as the first example: the palettes per drawing changed behaviour and
saving only (no pixel test for that), but two dialog texts changed (`dlgPalReset`, a line of `dlgHelp`): the pixel test for those
two screens; the Text menu test because its colour row reads the text palette, which moved into the drawing.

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
- Round 35: the browser pane was hidden at first: `img.decode()` and the image `onload` then never came (the script hung);
  `show_pane` "preview" first. After a reload, `javascript_tool` may run before the page is back (use a second call).
  A reload while one script file is cached old and another new gives errors that are not real; fetch every changed
  file with `cache: 'reload'` before reloading. Synthetic AutoCAD screenshot: a canvas filled `rgb(33,40,48)` with
  1.5 px white lines (a gap of 4 px), yellow lines and text; for 4K speed 3840 x 2160 with 60 boxes and 300 labels.
  Compare PNG and PDF by rendering the PDF back with pdf.js at the same DPI.
- Round 36: the browser pane on the shared 8765 server showed a crash-backup question left by other sessions' test drawings (a modal dialog, so fields got no focus and Up / Down did nothing); Esc closes it without restoring or deleting them. The number field steppers need real focus (`document.activeElement`): synthetic `keydown` / `wheel` events without it do nothing, test them with real clicks and keys. A second click into a field that still has the focus places the cursor (round 17b), so blur it before a typing test. A reused headless profile offers its own earlier test drawing at the next start: use a fresh `--user-data-dir` per run.
- Round 37: a reusable DevTools driver (scratch `cdp.js`: launch a headless Edge with an own profile and `--force-device-scale-factor`, real mouse / key / wheel events, element screenshots with a `clip`) plus `shoot.js` (opens every menu and hover panel and saves each as a PNG) and `test.js` (the checks). `getComputedStyle(...).gridTemplateColumns` of a closed menu reads `repeat(7, 20px)`, not seven values. Round 37c: sub-pixel problems (a gap 3 px on one side, 2 on the other) do not show in `getBoundingClientRect` (CSS px): measure them on a screenshot at the user's scaling (`--force-device-scale-factor` 1.25 / 1.5), scanning from outside inwards at the middle height (not through a rounded corner), and move the element in fractions of a pixel. A test profile without `dt.theme` follows Windows (dark here). The DevTools port must stay below 65536. Typing `.` through `Input.dispatchKeyEvent` needs `windowsVirtualKeyCode` 190 (46 is Delete). Edge keeps its profile locked for about a second after `Browser.close`: wait before deleting it.
- Round 39: the browser pane could not be shown (the session was not open in a window), so every test ran in a separate headless Edge (`--headless=new`, own `--user-data-dir` in the scratch folder, deleted afterwards) driven from Node 24 through the DevTools protocol: real `Input.dispatchMouseEvent` / `Input.dispatchKeyEvent` (Shift as a held `rawKeyDown` with modifier 8 for the Shift swap). The geometry is checked best inside the page through `DT.geom` (exact values, not pixels). Another session held port 8765; a second configuration on port 8779 was added to `.claude/launch.json` for the test and removed again. In a Node template literal sent to `Runtime.evaluate`, write `'\\n'` (a shell heredoc turned it into a real line break once: a syntax error).
- Round 38: a board of sample objects (every shadow kind and size) drawn with `DT.drawShadow` + `DT.drawShape` into a canvas, the same script against the last commit (`git archive HEAD`, port 8766) for before / after; clipping checked by drawing each shadow alone and testing that its ink stays inside the shadow picture's bounds (aabb + offset ± inkPad + grow + 3 blur) and inside `contentBounds`. `DT.io.importFile` of a test PDF waits for the scale question: do not await it from a test script; press Enter (`Input.dispatchKeyEvent` keyDown with text CR) when `#dlgPlanScale` is open.
- Round 37g: headless Edge stops drawing frames now and then by itself (with nothing changing on the page): `requestAnimationFrame` never fires, and `Input.dispatchMouseEvent` / `Page.captureScreenshot` get no answer, while `Runtime.evaluate` still works. This, not the `snapIcons` jitter, stalled the round 37f tests. Fixed by `Emulation.setFocusEmulationEnabled {enabled: true}` + `Page.bringToFront` right after `Page.enable`, and `Page.startScreencast` (jpeg, quality 10, 200 px, every frame acknowledged with `Page.screencastFrameAck`) after the page has loaded (before that: "Not attached to an active page"). Wrap every DevTools call in a timeout and log each step, so a stall shows where it happened. To count icon moves: a MutationObserver on `svg` attributes; force re-runs of `snapIcons` by adding and removing an element in `body` every other frame. Running several headless Edges at once in parallel is fine with the screencast on.
- Round 46: to check that a letter or icon sits centred in its button, screenshot the menu at 100 / 125 / 150 % (`--force-device-scale-factor`), draw the PNG into a canvas in the page and find the box of the pixels that differ from the button's fill by more than 40 in luminance; compare the margins left / right and top / bottom. Chromium snaps box backgrounds to whole device pixels by itself, so tile edges stay crisp even at fractional positions; text does not snap the same way.
- Round 47: where the ink sits in every control: scratch `inksum.js` opens the bars and ten menus at 100 / 125 / 150 % (a new headless Edge per scaling with `--force-device-scale-factor`; `Emulation.setDeviceMetricsOverride` gave different text placement, do not trust it for this), screenshots the page, finds per field / button the pixels that differ from its most common colour by more than 45 in luminance, and compares top / bottom and left / right margins; group words and menu labels against their control's box. Leave out words with descenders (g, j, p, q, y), the degree sign and lowercase-only words, whose ink is not the visual middle. `jitter.js`: counts style changes of placed elements during 20 forced `snapIcons` runs and lists those not on whole pixels. Compare the layout with `git archive HEAD` opened by `file://` (every box within 1 px).
- Round 48 (colour picker): the browser's `EyeDropper` exists on `file://` in a real (headed) Edge window and its picking mode starts after a real click (`Page.bringToFront` first, else it rejects at once), but neither DevTools mouse events nor an OS click from a non-interactive session reach its screen-wide overlay: test the returned colour with a stand-in (`window.EyeDropper = function () { return { open: ... } }`). Headless Edge sends `resize` events by itself now and then: never close a panel on resize. The test helper's `type()` must not send `#` with `windowsVirtualKeyCode` 35 (that is End). A reused profile shows the crash-backup question: one fresh `--user-data-dir` per run.
- Round 53 (hatches): headless Edge draws at most about 32 frames per second, so frame gaps hide how long drawing takes; measure the
  JavaScript time per frame by wrapping `DT.drawShape` (sum of `performance.now()` around each call) while the view moves in
  `requestAnimationFrame`. A test board: 600 hatched rectangles, circles and polylines over an A0 sheet plus one site-wide Earth
  hatch, panned and zoomed at fit, 3 and 8 px/mm. Check the PDF by rendering it back with pdf.js at the PNG's size and counting
  pixels that differ by more than 40 (round 53: 0.05 %); look at the content stream with `doc.internal.pages[1].join('\n')`
  (the file itself is compressed, so a text search in `output()` finds nothing). "Same on paper at 1:100 and 1:400": export a
  window around shapes whose size is in paper mm (not pipes and conveyors, whose size is in real mm) at both scales and compare
  the PNGs. Compare the screen's tiles with exact lines by drawing the same view with `DT.drawShape` into a canvas (no `onScreen`,
  so no tiles). The pixel test has the screens `hatch` (a hatch and an own colour on, so no row is greyed) and `hatchList` (round 63: `hatchList` gone, the patterns are tiles in `hatch`; the screen `ctx` now gives the rectangle a fill and a hatch, so `Remove fill` and `Remove hatch` are measured).
- Round 58 (sizes): "old drawings unchanged" was checked as pixel-identical: the last commit (`git archive HEAD`) served on port
  8766, a drawing built there (objects of every kind with stored sizes, some without a stored width or text height, and some drawn
  with its real tools), taken as JSON, opened in the new version with `DT.io.loadDoc(obj, name)`, both rendered with
  `DT.io.renderExport(p)` (a hand-made `p`: `W`, `H`, `sx`, `sy`, `area`, `pxPerUnit`) at 12 px/mm and compared by a hash of every
  pixel. Tool memories from an older version: navigate to another page of the same origin first (`README.md`), set `localStorage`
  `dt.styles`, then open `index.html` (round 61: the tool memories are in the drawing, `DT.doc.toolStyles`; `dt.styles` only for testing that it is dropped). His reference plan is measured best with PyMuPDF (Python): its page is turned 270°, so
  multiply rectangles by `page.rotation_matrix` to get what the page shows (get_pixmap clips are in those coordinates). The plan
  is a customer's: keep it and any picture of it out of the repository (pictures to the session notes).
- Round 61 (tool memories per drawing): Save and Open with the real keys (Ctrl+S, Ctrl+O) by replacing `window.showSaveFilePicker` (a fake handle whose `createWritable().write(blob)` keeps `await blob.text()`) and `window.showOpenFilePicker` (returns `[{ name, getFile: async () => new File([text], name) }]`); the saved JSON then holds `toolStyles`. An older drawing: built in the last commit (`git archive HEAD`, port 8766), taken as `JSON.stringify(DT.docForSave())`, opened in the new version through the fake open picker; pixel-identical by a hash of `renderExport` at 12 px/mm. Reload: `Page.reload` with `Page.javascriptDialogOpening` answered by `Page.handleJavaScriptDialog` `{ accept: true }` (the leave question), after `await DT.backup.tick()`. Crash: navigate the tab to another file of the same origin, remove `sessionStorage` `dt.win` there, open `index.html` again: a new window. Its own start check may still see the old window's lock (released a moment later; not rechecked when locks exist), so call `DT.backup.offer(false)` if `#dlgRestore` is not open. The script was a scratch file (56 checks), not in the repository.
- Round 62 (palettes per drawing): right-click on a palette place with `Input.dispatchMouseEvent` `button: 'right'`, then click the
  menu entry found by its text in `#ctxBtns` (wait until it has a size: the entries of an earlier menu stay in the DOM while it is
  closed); a right-click within about 0.3 s after the colour picker closed with Enter or Esc opened no menu in the test (a
  person cannot be that quick; wait 0.3 s). The picker's hex field is `.pop.cpick.open input[data-id=x]`, typed with key events,
  Enter keeps, Esc goes back. Tab names show without `.dtool`. Two test scripts sharing one `python -m http.server` at the same
  time made scripts fail to load (one request at a time): run them one after another. The script was a scratch file (71 checks).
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

## Sharp at every scaling: the test pattern (round 52; since round 62 only the changed screens, the full run for the bars and shared styling: "Which tests to run" above)

His PCs run Windows at 100 % (most), 150 % (a few) and 125 % (fewest). Every new or changed tool, icon, field, menu, panel or
dialog is checked at all three, light and dark, before it is handed over. The rule is in
[design/guidelines.md](design/guidelines.md), "Sharp at every scaling"; the scripts are in `tests/pixels/` (README there).

1. **Build it by the rule**: heights and widths multiples of 4 (controls 24 px, square icon buttons 24 × 24), bars a whole
   number of screen pixels high, gaps and hairlines that are not multiples of 4 in `var(--hair)` / `var(--g2)`, the existing
   classes (so `snapIcons` and `pixelIcon` handle it), icons on the 16 px grid with 1 px lines, centred in their grid.
2. **A new menu, panel or dialog**: add it to `CLICK` or `HOVER` (a dialog to `DLG`) in `tests/pixels/audit.js`. Forgotten, the
   test says so by itself (round 52b): a run of all screens lists every `.pop` and `dialog` no screen opens as a PROBLEM.
3. **Run** the changed screens: `node tests/pixels/audit.js 1,1.25,1.5 light,dark pipe,conv` (round 62); the full run
   `node tests/pixels/audit.js` (about 15 minutes) when the bars or shared styling changed. It must end with **No problems**: no soft edge, nothing more than 1 screen px off its middle,
   the gap around every chosen switch pill and the chosen colour square's ring and gap the same on all four sides, icon
   sharpness about the same at every scaling (median about 0.72). Since round 52b also: **every pill of every track** (the
   test paints all pills of a screen at once, in magenta, a second image `…-pills.png`) the same distance from the
   **track's** edge on all four sides and the same distance from each other ("pills not evenly inside their track"), and
   **the letter of every field** (W, H, X, Y, `Columns` …) on its own, and capital / % units, in the middle up / down
   ("letter in a field not in the middle"). The Array panel is two screens (`arrRect`, `arrPolar`). The conveyor's right-click menu and its `Arrows ▸` submenu are `ctxConv` and `ctxConvSub` (round 57). Since round 54 also **every
   number field** (`AUD.fields`): its width and height multiples of 4 CSS px ("number field not a multiple of 4 px") and its longest
   standard value fitting the value's space without scrolling ("number field too narrow"; `data-fit` on the input, else by its
   unit, [design/fields.md](design/fields.md)).
4. **Look at the "check" items** on the screen images it saved (path printed; zoom in, e.g. 6 times, nearest neighbour):
   half a pixel where an odd number of pixels must be split is the known limit (guidelines, rule 7); anything else gets fixed.
   Look at least at the changed parts at 100 % and 150 % zoomed, both modes: edges crisp, corners even, icons crisp, text and
   icons in the middle, neighbours on one top and bottom line, equal gaps, nothing sticking out. **Every round: look at the
   pills against their track** (his wish, round 52b): the last pill of each row as far from the track's right edge as the first
   from the left edge and both from the top and bottom, in the `…-pills.png` images zoomed, at 100 % and 150 % at least.
5. **Measure, never guess** text nudges: if text sits high or low, change the CSS by a screen pixel (`var(--hair)`), or per
   scaling at the end of `css/style.css` (`:root[data-px="125"] …`), and run again.
6. **Layout unchanged elsewhere**: compare the bars with the last commit (`git archive HEAD` into a temp folder, `DTURL`):
   the style bar keeps its 3 rows on a full-HD window (1886 px inside at 100 %; row 1 is tight), every box within 1 px.
7. **Say what was measured** in the history entry: scalings, modes, screens, the summary's result and what is left.

Pitfalls (rounds 37g, 46, 47, 51c, 52): a new headless Edge per scaling with `--force-device-scale-factor` (emulating the
scaling with `Emulation.setDeviceMetricsOverride` places text differently); a fresh profile per run (else the crash-backup
question); check `devicePixelRatio` (a leftover Edge on the same port once answered with the wrong scaling); the Edge started
by Node relaunches itself, so stop every `msedge.exe` whose command line holds the profile folder (cdp.js does); headless Edge
stops drawing now and then (focus emulation, `Page.bringToFront`, a screencast: cdp.js / audit.js do it); moving the test mouse
across the left toolbar switches hover panels (round 49): jump straight onto a button, then into its panel; the keyboard focus
ring of the first button of a dialog counts as ink (audit.js blurs it); Chromium snaps box backgrounds and borders to whole
screen pixels by itself, but not text, box-shadows or SVG lines.

## The Text menu test (round 56, only for a round that touches the Text menu, text styles or a new kind of object with text; round 62: "Which tests to run" above)

`node tests/text-menu/run.js` (about 1 minute; `file://` by default, `set DTURL=http://localhost:8765/index.html` for the test
server). A headless Edge with its own profile (deleted afterwards, `tests/pixels/cdp.js`) gets a pipe with its label, a text, a
box with a label, a box without one, a closed polyline with a label, a conveyor, a dimension and a line, and the test clicks
the real tiles of the Text menu with the mouse: Bold / Italic / Underline on and off again on each kind alone (the object, the
tile blue / grey, one undo step per click with Ctrl+Z and Ctrl+Y); a pipe, a text, a conveyor, a dimension and a line together
(the pipe first decides, a click sets all, a second click unsets all); Align greyed for pipes, conveyors and dimensions, a pipe +
a text showing and changing the text's; Vertical greyed except for labels in shapes, a pipe + a box showing and changing the
box's; the text colour shown from the first and set on all; every row greyed for a line alone; nothing selected (the style for
the next text); save and open (the pipe label still bold and underlined, and Bold off again). It ends with **All passed** (143
checks in round 56; 179 since round 64, which added a callout number and a note) or lists each FAIL. A new kind of object with text: add it to the objects and to `kinds` in the script.
Against the version before round 56 (`git archive` of 1bd268b, `DTURL`) it fails 25 checks, his report among them.

---

## 11. Git and GitHub

- Remote `origin` = https://github.com/RoboDave21/drafting-tool (private), branch `main`.
- Commit and push after each finished round, with a message that says what changed for the user.
- `.gitignore` keeps `.dtool` files and PDFs/PNGs in the project root out of Git. Never commit plans.
- Git warns about LF/CRLF line endings on Windows. This is harmless.
