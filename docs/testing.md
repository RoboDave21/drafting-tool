# Testing, cleaning up, Git and GitHub

Part of the handover notes: start at [START.md](START.md). Read this before testing a change and before committing. The home of
the rule "Which tests to run" and of the clean-up rule; the START.md map says per kind of change what to read, check and document.

## Which tests to run (his rule: "why run a pixel test when nothing visible changed? It needs to be logical")

| The round changed … | Run |
|---|---|
| anything at all | the change itself in a browser with real mouse and keys, on the test server and from `file://`; save and open when data is involved |
| **nothing visible** (only behaviour, data, saving, opening behind the UI) | **no pixel test** |
| **a control, menu, panel or dialog** (its text, a field, an icon of one control) | the pixel test **only for the screens that changed**: `node tests/pixels/audit.js 1,1.25,1.5 light,dark <screens>` (screen names below); a new menu, panel or dialog is added to the test first; a review against [design/guidelines.md](design/guidelines.md): soft look, greyed not hidden, pills even in their track, 24 px controls, multiples of 4 px |
| **a new icon or mouse pointer** | the rules in [design/icons.md](design/icons.md) (1 px lines on the pixel grid, drawn at the size it is shown, compared enlarged next to its neighbours at 100 / 125 / 150 %, light and dark); the pixel test for its screen |
| **a new or changed number field** | [design/fields.md](design/fields.md) and its inventory; the pixel test for its screen (it measures every field) |
| **text styling or the Text menu** (also a new kind of object with text, or the text colour row) | the **Text menu test**: `node tests/text-menu/run.js` (about 1 minute; a new kind of object: add it to the script) |
| **drawing, rendering, the file format, export** | the **render test**: `node tests/render/run.js` (about 10 seconds; one object of every kind at 1:100 and 1:400 as a drawing from before round 75, and at 1:100 with every object in Auto at Auto sizes 0.28 m / 0.04 m (round 75: annotations as at 1:500, the same mm), rendered, saved, reopened and compared pixel by pixel, the PDF rendered back against the PNG; an agreed rendering change: look at the diff pictures, then `--update`; a new kind of object: add it to `tests/render/drawing.js`); a format change gets its conversion in `DT.migrate` and a test with an old file |
| **code moved or restructured** (files split, functions moved, no behaviour change) | the render test, the **full** pixel test and the Text menu test must all pass **unchanged** (no `--update`, no new reference); `node --check` on every changed `.js`; the app opened from `file://` and from the test server without errors |
| **handles or marks on the canvas** (selection handles, middle grips) | the **handle test**: `node tests/pixels/handles.js` (about 2 minutes; every handle mark of nine selections measured at 100 / 125 / 150 %, light and dark, and the side handles of a rectangle grabbed with the mouse; round 85) |
| **the bars or shared styling** (CSS tokens, spacing, fonts, icons in general, `snapIcons`, `evenPills`, the soft menu look) | the **full run**: `node tests/pixels/audit.js` (about 15 minutes) |

Exceptions are judged sensibly (a change whose reach is unclear gets the larger test). The report to David and the history
entry say which tests ran and why, and which did not. The first example (round 62): palettes per drawing changed behaviour
and saving only, so no pixel test for that; two dialog texts changed, so the pixel test for those two screens; the Text menu
test because its colour row reads the text palette.

**Screens of the pixel test** (`tests/pixels/audit.js`): `bars`; the click menus `text shadow hatch align combine resize
textH unit bg lines fill`; the hover panels `free dim cloud arrow ellipse rect poly pipe conv call xline`; `crop`; `ctx`
and `ctxSub` (the right-click menu and its submenu), `ctxConv` and `ctxConvSub` (a conveyor's), `ctxPic` (a picture's, round 81); `pickHex pickRgb pickLch`
(the colour picker); `arrRect arrPolar` (the Array panel); the dialogs `dlgScale dlgPlanScale dlgCalib dlgSnapName
dlgPipes dlgRestore dlgPalReset dlgStyleReset dlgCloseTab dlgExport dlgHelp`, `helpFind` (the Keyboard shortcuts window
with `cut` searched), `setGeneral setUpdates setAdvanced setAbout setUpdatesWeb` (the Settings window per category; Updates and Advanced
through a stand-in for the app's bridge, an update ready; `setUpdatesWeb` as in Edge, greyed) and `dlgSetImport dlgSetReset`, `selList` (a dialog's dropdown), `tip` and `tipLong` (a tooltip: Save with its key caps, Cut over five lines; round 83). A new menu or panel goes into `CLICK` or `HOVER`, a dialog into `DLG`;
a run of all screens lists every `.pop` and `dialog` no screen opens as a PROBLEM; every opened menu, panel or dialog must lie
inside the window (round 84). Details: `tests/pixels/README.md`.

## Sharp at every scaling: the test pattern

The rule is in [design/sharp.md](design/sharp.md); the scripts are in `tests/pixels/`.
His PCs run Windows at 100 % (most), 150 % (a few) and 125 % (fewest). Every new or changed tool, icon, field, menu, panel or
dialog is checked at all three, light and dark, before it is handed over.

1. **Build it by the rule** in [design/sharp.md](design/sharp.md).
2. **A new menu, panel or dialog**: add it to the test (above). Forgotten, the test says so by itself.
3. **Run** the changed screens, or the full run when the bars or shared styling changed. It must end with **No problems**: no
   soft edge, nothing more than 1 screen px off its middle, the gap around every chosen switch pill and the chosen colour
   square's ring and gap the same on all four sides, icon sharpness about the same at every scaling (median about 0.72),
   every pill of every track (painted magenta in a second image `…-pills.png`) the same distance from the track's edge on all
   four sides and from each other, no icon with a straight 1 px line on a whole number (round 87b), every line width
   sample exactly in the middle of its pill (round 87b; the thinnest, the 1 px hairline, at 100 % excepted: 0.25 mm since round 90), the letter of every field in the middle up / down, every number field a multiple of 4 px
   and wide enough for its longest standard value (`data-fit`, [design/fields.md](design/fields.md)).
4. **Look at the "check" items** on the screen images it saved (the path is printed; zoom in about 6 times, nearest
   neighbour): half a pixel where an odd number of pixels must be split is the known limit (guidelines, rule 7); anything
   else gets fixed. Look at least at the changed parts at 100 % and 150 %, both modes: edges crisp, corners even, icons
   crisp, text and icons in the middle, neighbours on one top and bottom line, equal gaps, nothing sticking out. Every
   round: look at the pills against their track in the `…-pills.png` images (his wish).
5. **Measure, never guess** text nudges: if text sits high or low, change the CSS by a screen pixel (`var(--hair)`), or per
   scaling at the end of `css/menus.css` (`:root[data-px="125"] …`), and run again.
6. **Layout unchanged elsewhere**: compare the bars with the last commit (`git archive HEAD` into the round folder, `DTURL`):
   the style bar keeps its 3 rows on a full-HD window (1886 px inside at 100 %; row 1 is tight), every box within 1 px.
7. **Say what was measured** in the history entry: scalings, modes, screens, the summary's result and what is left.

Pitfalls the scripts already handle (do not repeat them by hand): a new headless Edge per scaling with
`--force-device-scale-factor` (emulating the scaling with `Emulation.setDeviceMetricsOverride` places text differently); a
fresh profile per run (a reused one shows the crash-backup question); the Edge started by Node relaunches itself, so every
`msedge.exe` of the profile is stopped; headless Edge stops drawing now and then (focus emulation, `Page.bringToFront`, a
screencast keep it going); the keyboard focus ring of a dialog's first button counts as ink (blurred). Still yours: check
`devicePixelRatio` (a leftover Edge on the same port once answered with the wrong scaling); moving the test mouse across the
left toolbar switches hover panels: jump straight onto a button, then into its panel; Chromium snaps box backgrounds and
borders to whole screen pixels by itself, but not text, box-shadows or SVG lines.

## Motion in the tests (round 87)

The interface animates (menus fade in and rise, pills slide, colours change over 0.12 s: [design/guidelines.md](design/guidelines.md),
"Motion"). Every test script measures or compares still pictures, so `tests/pixels/cdp.js` starts every test browser with
**reduced motion** (`Emulation.setEmulatedMedia`, `prefers-reduced-motion: reduce`): all animations and transitions are off,
each screen is captured in its end state at once, and the pictures are the same as before round 87 (chosen over waiting for
the animations: no timing in the tests, nothing to wait for, measured identical). That every animation really ends on that
still picture was checked once in round 87 with motion on (`DTMOTION=1` keeps the motion in a test browser): the same
screens opened with the mouse, with motion (waited for) and with reduced motion, identical pixel for pixel. A test of the
motion itself sets `DTMOTION=1` and samples the page while it moves (a menu's `getAnimations()`, the `.pillGhost` of a track).

## The Text menu test

`node tests/text-menu/run.js` (about 1 minute; `file://` by default, `set DTURL=http://localhost:8765/index.html` for the test
server). A headless Edge with its own profile (`tests/pixels/cdp.js`, deleted afterwards) gets a pipe with its label, a text, a
box with a label, a box without one, a closed polyline with a label, a conveyor, a dimension, a line, a callout number and a
note, and the test clicks the real tiles of the Text menu with the mouse: Bold / Italic / Underline on and off again on each
kind alone (the object, the tile blue / grey, one undo step per click with Ctrl+Z and Ctrl+Y); mixed selections (the first
decides, a click sets all, a second click unsets all); Align greyed for pipes, conveyors and dimensions; Vertical greyed
except for labels in shapes; the text colour shown from the first and set on all; every row greyed for a line alone; nothing
selected (the style for the next text); save and open. It ends with **All passed (179 checks)** or lists each FAIL. A new
kind of object with text: add it to the objects and to `kinds` in the script.

## The render test

`node tests/render/run.js` (about 10 seconds; `file://` by default, `set DTURL=http://localhost:8765/index.html` for the test
server; README in `tests/render/`). A headless Edge drawing in software (`tests/pixels/cdp.js` with `--disable-gpu`: with the
graphics card a few blended pixels differed by one level from run to run) gets a drawing built by code in the page
(`tests/render/drawing.js`: 59 objects of 26 kinds, every form, hatch, shadow, head and text style, a synthetic picture, a
group, a combined shape, arrays), once at 1:100 and once at 1:400. Each: `DT.io.renderExport` at 8 px/mm hashed (SHA-256 of
every pixel) against `tests/render/reference.json`; saved (`DT.docForSave`), opened (`DT.io.loadDoc`), saved again: the same
text and the same pixels; the vector PDF rendered back with pdf.js (at three times the size, scaled down, so hairlines keep
their weight) against the PNG, under 0.5 % of the pixels differing by more than 40. A failure writes the new picture and a
diff picture (differing pixels red) and says how many pixels and where. `--update` stores new hashes after an agreed change
(it prints what changed first); with no reference stored it stores one. Proven in round 69: an arrowhead 0.3 mm longer fails
it with 1,761 pixels, all on the heads.

## Testing in the browser: lessons

The test server: `python -m http.server 8765` (`.claude/launch.json` in Claude Code). If another session already runs it in
this folder, use that one; two test scripts sharing one server at the same time make scripts fail to load (one request at a
time): run them one after another. `python -m http.server` lets the browser cache scripts: after editing, reload with
`fetch(url, {cache: 'reload'})` for each changed file (a reload with one file cached old and another new gives errors that
are not real), or `Network.setCacheDisabled` + `Page.reload` with `ignoreCache` through DevTools.

**A separate headless Edge** is the reliable way (the browser pane cannot open `file://` pages, is often hidden, and a hidden
page stops `requestAnimationFrame`, so pdf.js, redraws, `img.decode()` and frame timings never finish): start it through
`tests/pixels/cdp.js` (own profile under the round folder or the temp folder, `--force-device-scale-factor`, the DevTools
protocol, real `Input.dispatchMouseEvent` / `Input.dispatchKeyEvent` / wheel events, element screenshots with a `clip`,
`Browser.close` and the profile deleted at the end; several at once are fine). Node 22+ has `WebSocket`; `Runtime.evaluate`
with `awaitPromise`; wrap every DevTools call in a timeout and log each step, so a stall shows where it happened. The user's own Edge and windows are never touched. The DevTools port must stay below 65536.

- **Keys and mouse through DevTools:** modifiers 1 Alt, 2 Ctrl, 8 Shift; Shift held as a `rawKeyDown` with modifier 8; a
  double-click as two presses with click counts 1 and 2; Enter as `type: 'keyDown'` with `text: '\r'` (else forms do not
  submit); `.` needs `windowsVirtualKeyCode` 190 (46 is Delete), `#` must not be sent with 35 (End); a right-click is
  `button: 'right'`; a right-click within about 0.3 s after the colour picker closed opened no menu (wait 0.3 s). Real
  clipboard events: `Input.dispatchKeyEvent` `{type: 'rawKeyDown', key: 'c', code: 'KeyC', windowsVirtualKeyCode: 67,
  modifiers: 2, commands: ['copy']}` (and `['paste']`) fires copy / paste like a real Ctrl+C. The number field steppers need
  real focus: synthetic `keydown` / `wheel` events without it do nothing; test typing the way he does it, one click into the
  field, then type (a second click into a focused field places the cursor; blur it before a typing test). In a Node template
  literal sent to `Runtime.evaluate` write `'\\n'`. Check that test clicks land on the canvas (world points far down the
  view are under the status bar).
- **In the page:** `node --check js/<file>.js` first. Synthetic `PointerEvent`s work after stubbing
  `DT.canvas.setPointerCapture = () => {}`; unfilled boxes can only be grabbed on their outline; `altKey: true` tests
  without snapping. Typing while the text editor is not open triggers tool shortcuts. The construction line kind, the
  circle / oval choice and the other tool choices are in the drawing (round 77, `DT.toolChoices()`); the PC preferences (theme,
  Snap, Axes …) are in `localStorage`: set them at the start of a test. Geometry is
  checked best inside the page through `DT.geom` (exact values, not pixels). A dialog's `close` event (and `DT.ui.openDialog`)
  only fires once the page renders. The right-click menu is built after a promise: wait about 50 ms after a synthetic
  `contextmenu` before reading `#ctxBtns` (the entries of an earlier menu stay in the DOM while it is closed: wait until one
  has a size). To test the menu's Paste without touching the real clipboard, replace `navigator.clipboard.read` with a
  function returning fake items `{ types, getType }`. Headless Edge sends `resize` events by itself now and then: never
  close a panel on resize.
- **Files, export, backup:** native file dialogs cannot be automated: replace `window.showSaveFilePicker` (a fake handle
  whose `createWritable().write(blob)` keeps `await blob.text()`) and `window.showOpenFilePicker` (returns
  `[{ name, getFile: async () => new File([text], name) }]`), or test with `DT.io.exportPlan()`, `DT.io.renderExport(plan,
  transparent)` and `DT.io.exportPdf(plan)`; `exportPdf` needs the export dialog's format set to PDF (`#exFormat`), else jsPDF
  blocks the page for good (the real Export button never does this). Test PDFs: `new window.jspdf.jsPDF(...)`, loaded with
  `DT.io.importFile(new File([doc.output('blob')], 'test.pdf', {type: 'application/pdf'}))`; `importFile` of a PDF waits for
  the scale question (do not await it; press Enter when `#dlgPlanScale` is open). Vector PDF check: render
  `doc.output('arraybuffer')` back with `pdfjsLib` into a canvas at the PNG's size and count pixels that differ by more than
  40; the content stream is `doc.internal.pages[1].join('\n')` (the file is compressed, a text search in `output()` finds
  nothing); render the PDF back with a pdf.js `transform` so the page fills whole pixels (otherwise the test itself adds a
  seam). A reload reopens the drawings of that window: for a clean start open a new window (a new `sessionStorage`); before
  closing a test window run `DT.tabs.all().forEach(t => t.dirty = false); DT.dirty = false; await DT.backup.tick()`, or
  answer the leave question with `Page.handleJavaScriptDialog { accept: true }`. Crash backup: navigate the tab elsewhere
  (releases its lock; remove `sessionStorage` `dt.win` for a new window), then `DT.backup.offer(false)` in another tab shows
  the question; `navigator.locks.query()` lists the open tabs. Files from Windows (double-click, Greenshot) exist only in the
  desktop app: "The desktop app" below.
- **Comparing with the last commit:** `git archive HEAD` into the round folder, served on another port (8766) or opened by
  `file://`, the same script against both (`DTURL`). Older drawings: built there, taken as `JSON.stringify(DT.docForSave())`,
  opened in the new version with `DT.io.loadDoc(obj, name)` or the fake open picker, both rendered with
  `DT.io.renderExport(p)` (a hand-made `p`: `W`, `H`, `sx`, `sy`, `area`, `pxPerUnit`) at 12 px/mm and compared by a hash
  of every pixel. "Same on paper at 1:100 and 1:400": export a window around shapes whose size is in paper mm at both
  scales and compare the PNGs.
- **Speed:** change `DT.view.ox` / `oy` in each animation frame, call `DT.requestRender()` and record the gaps per phase
  (zoom in deep, still, pan, zoom out); a `PerformanceObserver` for `longtask` shows main-thread blocks; `Tracing` with the
  `gpu` category shows GPU stalls that no long task shows; measure GPU cost by frame times, not by the time in `render()`.
  Headless Edge draws at most about 32 frames per second, so measure the JavaScript time per frame by wrapping
  `DT.drawShape` (`performance.now()` around each call). Wait for plan pictures with `DT.planBusy()`. Test boards: 600
  hatched shapes over an A0, 3000 lines, a 211,000-line A0 PDF, a synthetic AutoCAD screenshot (a canvas filled
  `rgb(33,40,48)` with 1.5 px white lines, a 4 px gap, yellow lines and text; 3840 × 2160 with 60 boxes and 300 labels for 4K).
- **Measuring on screen images** (what the pixel test does for the bars, menus and dialogs; for anything else): screenshot at
  100 / 125 / 150 % with `--force-device-scale-factor`, draw the PNG into a canvas and find the box of the pixels that differ
  from the control's fill by more than 40 to 45 in luminance; compare the margins left / right and top / bottom; leave out
  words with descenders (g, j, p, q, y) and lowercase-only words, whose ink is not the visual middle; sub-pixel problems (a gap
  3 px on one side, 2 on the other) do not show in `getBoundingClientRect`: scan the screenshot from outside inwards at the
  middle height (not through a rounded corner) and move the element in fractions of a pixel; `getComputedStyle(...).
  gridTemplateColumns` of a closed menu reads `repeat(7, 20px)`, not seven values. Contrast: APCA-W3 0.1.9 (`Y = 0.2126729
  R^2.4 + 0.7151522 G^2.4 + 0.0721750 B^2.4`, black clamp 0.022 / 1.414, exponents 0.56 / 0.57 normal and 0.65 / 0.62
  reverse, scale 1.14, offset 0.027, clip 0.1) and WCAG 2 per pair; walk every visible element with text (and every `svg`),
  composite its colour and its parents' backgrounds up to `html`, with every menu, panel and dialog open, in both modes
  (`localStorage` `dt.theme`, or `Emulation.setEmulatedMedia`). The browser's `EyeDropper` cannot be driven (no automated
  click reaches its overlay): test the returned colour with a stand-in `window.EyeDropper`.
- **His reference plan** (a customer's A0 at 1:400): measured with PyMuPDF (its page is turned 270°, multiply rectangles by
  `page.rotation_matrix`); keep it and any picture of it out of the repository (pictures to the round folder).
- **The browser pane** (Claude Code), if it is used at all: bring it to the front first (`show_pane` preview); its `type`
  action inserts text without `keydown` events (use `key` per character; its `comma` key sends no `,`); the first key press
  after it gets the focus can be lost; the viewport can be larger than the screenshot frame (frame = page × frame width /
  `innerWidth`); it denies `clipboard-read`; `javascript_tool` may run before a reloaded page is back; a crash-backup
  question left by another session's drawings is a modal dialog (Esc closes it without restoring or deleting them).

## Size budgets: `node tests/budgets.js`

The budgets exist so a session does not have to read whole books of documentation; file length is a signal for when to
split, never a reason to delete content. Plain Node, no browser, under a second; every round runs it before committing.

- **Docs: a soft and a hard limit.** Every file under `docs/features/` and `docs/design/`, `docs/code.md`,
  `docs/data-model.md`, `docs/architecture.md`, this file: soft 32 KB, hard 48 KB; `README.md`: soft 160 KB, hard 240 KB (hard = 1.5 times
  soft). Over the soft limit the script prints "needs a split soon: <file>" and still passes; slightly over is fine.
  Over the hard limit it prints "OVER HARD LIMIT" and fails (exit code 1): the round splits the file before committing.
- **Fixed hard caps:** every file under `js/` and `css/` 1,200 lines, under `css/` also 64 KB (CSS lines are long);
  `docs/START.md` 12 KB, `AGENTS.md` 4 KB, `docs/open-items.md` 24 KB, because every session reads them at start. Over
  one: the script fails. 1 KB = 1,000 characters, about 250 tokens. Not checked: `docs/history/`.
- **Grow by splitting, never by cutting.** When a feature touches a file over its soft limit, the round decides: split
  the file by topic (as the code was split), or give the new feature its own file. Each new file gets its own row or
  line in the map in [START.md](START.md). Nothing is deleted to meet a budget.
- **The list.** Every round names the files over a soft limit in its end report ("Needs a split soon: …"); the master
  chat keeps the list ([open-items.md](open-items.md)) and schedules one small docs round when two or three files are on
  it, not one round per file.

The rule for the end report: [AGENTS.md](../AGENTS.md), "When a round is done". A new budget is a line in the script's
`BUDGETS` list (`soft: true` for a docs budget).

## The desktop app: releasing and testing it

`electron/` wraps the same files; the web app itself needs **no build** (double-click `index.html` as always). `main.js`:
the window (no menu, the page's title plus the version, the close question, closed system folders in Save / Open, web links
to the browser, which tool files start and the fallback); `preload.js`: `window.dtNative` (`{ app: 'desktop', version,
ready, settings, update }`, absent in the browser; the Settings window, `js/settings.js`); `updater.js`: every update step, both
layers (`state()`, `check()`, `apply()`, `onChange()` for the Settings window); `prefs.js`: the app's own settings
(`settings.json`: automatic check, hardware acceleration, last check; read before the window opens); `toolpack.js`: the small package (packs it in the release build, checks and unpacks it in the app); `package.json`:
the version and the installer (NSIS per user; `appId` never changes, or Windows sees another program). The web files go into
the app unchanged (`extraResources`: `index.html`, `js/`, `css/`, `lib/`, the icon) and into the package (`FOLDERS` in
toolpack.js): a new folder the page loads must be added in both. The inline script after the last script of `index.html`
(`dtNative.ready()`) must stay: without it every package counts as broken. How the updates behave: row "Small updates" in
[features/windows-desktop.md](features/windows-desktop.md).

**A new release: only when David says "Release it"** (the master chat or a session then publishes). Raise `"version"` in
`electron/package.json` (and the two in `package-lock.json`), commit, push, then `git tag v1.0.4` and
`git push origin v1.0.4`. Pushing a change of `.github/workflows/` needs a key with the workflow permission. GitHub Actions
(`.github/workflows/release.yml`, a Windows machine) checks the tag against the version and decides with
`.github/release-kind.js`: `electron/` changed since the release marked "latest" (version numbers do not count) = installer
and tool files, otherwise tool files only. It makes a draft in the private `RoboDave21/drafting-tool-releases`, for an
installer writes the read-only key (secret `RELEASES_READ_TOKEN`) into `electron/update-key.js` inside the build only and
uploads `Drafting-Tool-Setup-<version>.exe`, its `.blockmap` and `latest.yml`; always `Drafting-Tool-Files-<version>.zip`
and `tool.json`; then checks the count (5 or 2) and publishes, an installer release as "latest", a tool-files release not
(`--latest=false`). Every installed copy finds it at its next start. Watch it with `gh run watch`. A failed run publishes
nothing (a draft may remain: delete it with `gh release delete`): fix, delete the tag (`git push origin :v1.0.4`), tag
again. Never publish a package that was not tested; the last published release must be a good one. Keys are never printed,
logged or committed.

**Building on this PC** (no key, so no update check): copy `index.html`, `js`, `css`, `lib` and
`electron` into the round folder (never `node_modules` in the project), there `npm install` and `npx electron-builder --win
nsis --publish never` (`--dir`: only the unpacked app), with `npm_config_cache`, `ELECTRON_CACHE`, `ELECTRON_BUILDER_CACHE`,
`TMP` and `TEMP` in the round folder. A 504 while it downloads is GitHub's: run it again.

**Testing it** with real mouse and keys: start `Drafting Tool.exe --remote-debugging-port=<port>` (an unpacked one also with
`--user-data-dir=<round folder>`) and drive the page through DevTools as in Edge. The native dialogs (Save, Open, the message
boxes) through Windows messages to their controls: `EnumChildWindows` of the dialog (class `#32770`), `WM_SETTEXT` on the
file name field (id 1001 in Save, 1148 in Open), `BM_CLICK` on button id 1, message box buttons by their text. UI Automation
misses half of the Save dialog while the screen is locked; this PC's Windows is German ("Speichern unter", "Dateiname:");
a classic question box (the uninstaller's "Are you sure", process `Un_A`) takes `WM_COMMAND` with the button's id to the
dialog, not `BM_CLICK`. The update: install the older release, publish the newer, start the older normally (no switches):
the question comes within a minute; the log is `%APPDATA%\Drafting Tool\update.log`.
**Testing its files** (round 108): the test app from the project folder (`electron.exe "<project>\electron"
--remote-debugging-port=<port> --user-data-dir=<round folder>\ud1`, the `electron.exe` of a round folder's `npm ci`): Save
and Open windows as above (their folder: the UI Automation name starting `Adresse:`); Electron's message boxes are task
dialogs whose buttons are not windows: send `TDM_CLICK_BUTTON` (`0x466`) with 100 + the button's place (0 = the first) to
the dialog. A second start with a file = a double-click or Greenshot: the same `electron.exe`, app folder and
`--user-data-dir` with the file's path last. A real double-click: `Start-Process <file.dtool>` once an installer with
`.dtool` is installed; never install over David's app: build the installer in the round folder with its own `name`,
`productName`, `appId` and `shortcutName` (e.g. "Drafting Tool E3 Test"), install it with `/S`, uninstall it with its
`Uninstall … .exe /S` and delete its `%APPDATA%` folder. Closing: `(Get-Process -Id <pid>).CloseMainWindow()`, then the
question's `Close`. The window's place: `MoveWindow` from a script (PowerShell's coordinates are those at 100 %); a size
above the screen's is cut to it at the next start. Greenshot: test the settings edit on a copy; a real `Add to Greenshot`
closes his Greenshot for a moment, so keep a copy of `Greenshot.ini` and put it back (Greenshot closed) afterwards. Save
test drawings into a folder under `C:\Users\David Grbic\` (AppData is refused) and delete it at once.

**Testing the window frame** (round 111): send `WM_NCHITTEST` (0x84) for points of the page (screen pixels: the
client origin from `ClientToScreen` plus CSS × scaling, from a DPI-aware script): 2 = grab (caption), 8 / 9 / 20 = the
buttons (9 = maximise also brings the snap layouts), 12 = the top resize edge, 1 = the page. Then a double-click as
`WM_NCLBUTTONDBLCLK` with that answer, the window menu as `WM_NCRBUTTONDOWN` + `WM_RBUTTONUP` (Chromium shows it on the
button-up; its window has the class `#32768`). `--force-device-scale-factor` mixes a forced page scaling with Windows'
real one for the frame: test the frame at the screen's own scaling only. A locked screen (LogonUI, `query user` says
disconnected) stops painting: no screen images, no wheel or media events, no cursor.

**The test app** "Drafting Tool (test)" (David's PC; agreed in round 108): a shortcut on the desktop and in the Start menu
that starts the desktop app from the project folder with the files as they are now, beside the installed app (its own data
folder `%APPDATA%\Drafting Tool (test)`, its own lock, no update check, "(test)" in the title; how: row "Test app" in
[features/windows-desktop.md](features/windows-desktop.md)). David tries desktop-only features there before a release.
To create it again (a new PC, or Electron's version in `electron/package.json` changed): in a round folder copy
`electron/package.json` and `package-lock.json`, `npm ci` there (with the caches in the round folder as above), then
`node tests/test-app.js "<round folder>\node_modules\electron\dist"`: it copies Electron's program (about 360 MB) to
`%LOCALAPPDATA%\Programs\drafting-tool-test` and writes the two shortcuts. Removing it: that folder, the two shortcuts
`Drafting Tool (test).lnk` and `%APPDATA%\Drafting Tool (test)`. Its Greenshot entry (if David adds one) is
`Drafting Tool (test)`.

**Testing small updates without publishing:** the unpacked app (`electron.exe .` in the round folder copy, so never an
installed one) reads a local stand-in for GitHub when `DT_UPDATE_API=http://127.0.0.1:<port>` is set: a small Node server
that answers `/repos/RoboDave21/drafting-tool-releases/releases` with one release per folder (`v1.0.3/` holding the output
of `node electron/toolpack.js pack <folder with the tool files> <out> 1.0.3 1.0.2`) and serves each asset by a redirect, as
GitHub does. Start it with `--user-data-dir=<round folder>` (its unpacked packages and `state.json` with the broken ones
then land there). Broken packages to try: a syntax error in a script, an `index.html` without the ready line, a changed
byte in the zip, a `tool.json` that needs a newer app, the app ended while it tries a version. An installed copy that is
open (a window title with `*` = unsaved) belongs to David: never close it; an installer update closes running copies.
The round folder lies under AppData, which Save refuses: save test files into a folder under `C:\Users\David Grbic\` and
delete it at once.

## Cleaning up (his wish, 2026-11-07: his disk has been full several times)

- **One folder per round:** every build session puts everything it makes (test screenshots, measurements, before and after
  pictures, test drawings, `git archive` copies, scratch scripts) into
  `C:\Users\David Grbic\AppData\Local\Temp\claude\drafting-tool-rounds\round-NN\` (create the parent if needed), nothing
  anywhere else.
- **Headless browser profiles:** a session deletes its own profiles itself before it reports, always, without asking.
  `tests/pixels/cdp.js` already does this for the test scripts; a session that starts Edge itself uses a profile folder
  inside its round folder and deletes it (Edge keeps the profile locked for about a second after `Browser.close`: wait,
  then delete; stop every `msedge.exe` whose command line holds the profile folder first).
- **The report** to David ends with the question "Should I clean up?". Yes deletes that round's folder and the round folders
  of earlier rounds under `drafting-tool-rounds`; the before and after pictures have been shown by then.
- **Never touched:** his drawings, the project folder, any other folder under `Temp\claude`, the folders of other sessions.
- **If the disk is full:** stop and say so.

## Git and GitHub

- Remote `origin` = https://github.com/RoboDave21/drafting-tool (private), branch `main`.
- Commit and push after each finished round, with a message that says what changed for the user (`Round NN: …`).
- `.gitignore` keeps `.dtool` files and PDFs / PNGs in the project root, `electron/node_modules`, `electron/dist` and the
  update key out of Git. Never
  commit plans.
- Git warns about LF / CRLF line endings on Windows. This is harmless.
