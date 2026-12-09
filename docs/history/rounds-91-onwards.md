# History: rounds 91 onwards (from 2026-11-08)

Index: [index.md](index.md). One entry per round in the form of [AGENTS.md](../AGENTS.md), "When a round is done";
nothing else in this file.

**Round 91, 2026-11-08: the process round: the documentation rule, the fixed history entry, size budgets, one home per rule.**
- Agreed: his decisions of 2026-11-08 on round 88's proposal (b), with the master chat's additions he approved (his brief).
- Changed: `AGENTS.md` (four places, the entry form, budgets, the manual rule, fewer steps), new `tests/budgets.js`; START.md, testing.md, guidelines.md, fields.md, ui-bars-keys.md point to the homes; `rounds-68-onwards.md` closed as `rounds-68-90.md` (the stray Arimo row removed).
- Own choices: 1 KB = 1,000 characters (as the old token budgets); a closed history file may still be grepped where the map sends you (round 71); the round 88 review's own mentions of the old file name left as written.
- Tested: `node tests/budgets.js` (9 files over, as expected; `css/style.css` is within at 796 lines); no app test, nothing in the app changed.
- Open: none.

**Round 92a, 2026-11-08: style.md, drawing-tools.md and modify.md within their 32 KB budget, present tense.**
- Agreed: round 88's proposal (c), first half: the three feature files under 32,000 characters, present tense, nothing true lost, his quotes kept (his brief).
- Changed: `docs/features/style.md`, `drawing-tools.md`, `modify.md` rewritten shorter (row names kept, so every link still works); outdated lines fixed against the code (hatch Auto width, the width and text lists, construction lines on the Helpers button, Measure in the top bar); START.md, open-items.md.
- Own choices: round numbers only in the rows' topic cells; the function lists shortened to entry points per file, not moved into the over-budget `code.md`; details that live only in a history entry (cloud geometry, chevron sizes, Cut rules) stay a pointer inside their row.
- Tested: `node tests/budgets.js` (6 over, as expected: core.js, render.js, tools.js, code.md, guidelines.md, README.md); a script checked every row link from other docs; no app test, nothing in the app changed.
- Open: none.

**Round 92b, 2026-11-08: code.md, guidelines.md and the manual within budget, present tense; a character budget for style.css.**
- Agreed: round 88's proposal (c), second half, and the master chat's `css/style.css` budget of 64 KB he approved (his brief).
- Changed: `docs/code.md` (48.5k → 31.9k), `docs/design/guidelines.md` (38.0k → 31.9k), `README.md` (168.9k → 159.8k, all 78 round numbers out); `tests/budgets.js`, testing.md, START.md, open-items.md.
- Own choices: code.md's file table in load order (the load list gone), small files' functions in their row, the function lists cut to names other docs lack plus a grep hint; details a feature file or architecture.md already holds became pointers; outdated lines fixed (tips are the app's own, Rotate by reference not Straighten, the tint memory in the drawing).
- Tested: `node tests/budgets.js` (4 over, as expected: core.js, render.js, tools.js, style.css); a check of every link and quoted heading into the three files; no app test, nothing in the app changed.
- Open: none.

**Round 93, 2026-11-08: tools.js step B0: the shared tool state in one object, the head in tools-base.js.**
- Agreed: round 88's proposal (d): no behaviour change, nothing visible; the shared variables into one object, the head into `tools-base.js` as a pure move (his brief).
- Changed: new `js/tools-base.js` (the state object `S`, also `DT.toolsShared.S`, and the head's helpers, loaded before tools.js); `js/tools.js` (461 uses renamed by a script, 2,060 → 1,883 lines), `index.html`; code.md, architecture.md, open-items.md, START.md.
- Own choices: 19 of the 23 variables into `S`; the 4 that one part alone uses (`altNow`, `editOrig`, `midLast`, `ti`) stay that part's own and move with it; `dimSecondPoint` stays in tools.js; code.md's list of the multi-click fields now points to their comments in tools-base.js (its budget).
- Tested: render test, the full pixel test (report and all 439 screen images the same as the last commit's), Text menu test, `node --check`; a smoke test of every tool with real mouse and keys (draw, select, move, undo; typed boxes, Edit points, Cut / Extend / Offset, Rotate, Resize, Copy style, corner dots, Continue, callout, pipe, conveyor, dimension) from `file://` and the test server: all 192 states the same as the last commit's.
- Open: none.

**Round 94, 2026-11-08: tools.js split into five files as pure moves.**
- Agreed: round 88's proposal (e): no behaviour change, nothing visible; five parts of `tools.js` into their own files (his brief).
- Changed: new `js/tools-textedit.js`, `tools-typein.js`, `tools-transform.js`, `tools-pline.js`, `tools-radius.js` (loaded after `tools-base.js`, before `tools.js`; names through `DT.toolsShared`); `js/tools.js` 1,883 → 945 lines; `index.html`; code.md, architecture.md, open-items.md, START.md.
- Own choices: the bent line's radius box in `tools-radius.js` (his brief; the review had it in typein); calibration with Resize in `tools-transform.js`, the zero point and export window stay in `tools.js`; `DT.midAction` moves with the polylines, where it stood.
- Tested: joining the five files back gives the old `tools.js` line for line except the headers; `node --check`; render test, Text menu test; full pixel test: the same report, 17 of 439 images differ as two runs of the same code do (repeats match); smoke test of every tool with real mouse and keys from `file://` and the test server: all 75 drawing states the same as the last commit's.
- Open: none.

**Round 95, 2026-11-08: analysis of core.js, render.js and style.css with split plans (no code change).**
- Agreed: round 88's proposal (f): each file's parts, what they share, a split plan per file and proposed rounds; analysis only (his brief).
- Changed: new `docs/history/round-95-analysis.md` (the parts with line ranges, the plans, three proposed rounds); open-items.md ("Planned next", marked not yet agreed), START.md.
- Own choices: `render.js`'s drawing of objects stays one file (one tight system), not split per kind; `style.css` cut only between whole sections in today's order (the cascade stays exact); the order core.js, style.css, render.js by measured reads and risk.
- Tested: `node tests/budgets.js` (3 over, as before: core.js, render.js, style.css); no app test, nothing in the app changed; code.md and architecture.md checked against the three files, nothing wrong.
- Open: none; the three proposed split rounds wait for his yes, one by one (open-items.md, "Planned next").

**Round 96, 2026-11-08: core.js split into core-text, core-geom and core-poly as pure moves.**
- Agreed: round 95's proposal 1: no behaviour change, nothing visible; rounds 96 to 98 to run one after another (his brief).
- Changed: new `js/core-text.js`, `core-geom.js`, `core-poly.js` (loaded right after `core.js`); `js/core.js` 1,556 → 455 lines; `index.html`; code.md, architecture.md, the feature files' "core.js" names, four code comments, open-items.md, START.md.
- Own choices: each part's comment lines move with it; core-poly.js takes `distSeg` through `DT.distSeg` (the one alias line); the comment in style.css that names core.js waits for round 97 (its character budget).
- Tested: joining the four files back gives the old `core.js` line for line except the head; `node --check`; render test, Text menu test; full pixel test: the same 14 known problems; the screens that differed, run again in pairs: the same report, and images differ only as two runs of the old code do (window height, the last pixel column); smoke test of every tool with real mouse and keys from `file://` and the test server (84 steps, plus clouds, units, Join / Reverse, ⌀): every drawing state the same as the last commit's, canvas pictures differ only where two runs of the old code differ too.
- Open: none.

**Round 97, 2026-11-08: style.css split into bars.css, panels.css and menus.css as pure moves.**
- Agreed: round 95's proposal 2: no visible change, pixel-identical; whole sections in today's order (his brief).
- Changed: new `css/bars.css`, `panels.css`, `menus.css` (linked after `style.css`, in that order); `css/style.css` 796 → 137 lines (tokens, fonts, page base); `index.html`; `tests/budgets.js` (every CSS file 1,200 lines and 64 KB); code.md, guidelines.md, testing.md, open-items.md, START.md.
- Own choices: three comments corrected (reduced motion now at the end of menus.css, core-text.js, the motion section in style.css); code.md's `inbox/` and `.gitignore` rows joined and one library detail shortened to keep it within budget.
- Tested: joining the four files back gives the old `style.css` line for line except the headers and those three comments; full pixel test: the same report, 12 of 438 images differ, run again in pairs only as two runs of the old code do (window height, last pixel column); render test; from `file://` (headless Edge) and the test server with real mouse and keys: bars, hover panel, tooltip, colour picker, Text menu, right-click menu, dialogs, light and dark.
- Open: none.

**Round 98, 2026-11-08: render.js: the render state in one object, render-shapes.js and render-marks.js as pure moves.**
- Agreed: round 95's proposal 3: no visible change; plus his rule that a new tool gets its own `tools-<name>.js` file (his brief).
- Changed: the four state variables into `R` (`DT.renderShared`, 17 uses renamed by a script); new `js/render-shapes.js` (`DT.drawShape` and what it draws), `render-marks.js` (the marks on the screen); `js/render.js` 1,562 → 457 lines; `index.html`; code.md, architecture.md, feature files, guidelines, 17 code comments, open-items.md, START.md.
- Own choices: cut at whole parts (shapes 18-684, marks 872-1325 of the old file); code.md's library and test rows and the load paragraph shortened (details live in style.md and testing.md) to stay within its budget; comments in other files that name a moved function get its new file.
- Tested: joining the three files back and undoing the renaming gives the old `render.js` line for line except the headers and the `R` lines; `node --check`; render test, Text menu test, handle test; full pixel test: differences, re-run in pairs, only as two old runs show; smoke test with real mouse and keys (127 steps: every tool, shadows, hatches, live preview, handles, grid, axes, export window and PNG, zoom, pan, a Plan at 1:200, a PDF page Object, save and open) from `file://` and the test server: every drawing state the same as the last commit's.
- Open: none.

**Round 99, 2026-11-08: the chosen colour square's ring in the interface blue.**
- Agreed: his choice B from the mock-up: the chosen square's 2 px ring blue (light `#2563eb`, dark `#5b95ff`) instead of the text colour, everywhere squares occur; size, gap, inner hairline and pop unchanged.
- Changed: `css/bars.css` (`.sw button.active` outline `--accent-line`); README.md, features/style.md, design/guidelines.md.
- Own choices: the existing token `--accent-line` (light and dark in one change); the none square gets the blue ring, its ⊘ stays `--text`; the wheel's ring while the picker is open stays `--text` (open, not chosen).
- Tested: full pixel test old and new, 1 / 1.25 / 1.5, light and dark (shared styling): the same report (14 known problems); in all 438 images only the chosen squares' ring pixels differ (one 1 px Axes icon shift at 125 % light, gone on a re-run of both); from `file://` and the test server with real clicks on the blue, black, white and none squares: ring blue, gap unchanged. Not tested: render and Text menu tests (nothing in the drawing or text styling changed).
- Open: none.

**Round 100, 2026-11-08: tooltips judged one by one, never over a panel or menu.**
- Agreed: his brief (tips only where they say what the control does not show; never over a panel); his answers: word buttons with a shortcut keep name + keys, `Auto` choices one line, toolbar tools name + one how-to line where needed, lower toolbar tips just past the panel.
- Changed: tip texts in index.html, ui-bars.js, ui-panels.js, ui-pictures.js, hatch.js, colorpick.js (about 100 removed, most others shortened); ui-tips.js placement (panel button: above / below, else past the panel; inside a panel: beside it); ui.js `rowOff` trims; summary.js known names; guidelines "Tooltips".
- Own choices: B / I / U, colour picker Hex / R / G / B / L and its bars lose theirs; greyed rows keep their reason; Cut, Extend, Offset keep their long tips (his example).
- Tested: tips with mouse rest in Edge at 100 / 150 %, test server and `file://` (every toolbar panel, Text, Hatch, Shadow menus, Offset, Save): none over a panel; full pixel test: as round 99 (14 picker items from an open right-click menu), bars and menus pixel-identical, the pipe table's resting tip shorter. Not tested: render and Text menu tests (no drawing or text styling change).
- Open: none.

**Round 101, 2026-11-08: a short press counts as a click in every two-click tool; new drawings start the screw motor at the start.**
- Agreed: his report (a slip while clicking drew by drag): a press under about 0.25 s is a click however far the mouse moved, the first point where it was pressed, one shared place, the time a named constant; a new drawing's screw motor at the start, stored drawings keep theirs (none stored = end).
- Changed: tools-base.js `isDrag`, `DT.CLICK_MS`; tools.js every two-click release; core.js the conveyor choice; architecture.md row "Click or drag".
- Own choices: also the two-point steps of Set scale, Resize, Rotate by reference and the export window; a drawing saved before round 77 (no choices stored) keeps the motor at the end.
- Tested: the change with real mouse and keys, test server and `file://`: quick press with 9 and 47 px slip, slow drag, long still press for rectangle, rounded, circle, hexagon, cloud, line, arrow, conveyor, polyline, pipe, construction line, dimension, bent line, measure, callout; the motor default, stored choices and the panel pill; render test (passed unchanged). Not tested: pixel test (its conveyor screen shows a belt, no motor pill), Text menu test.
- Open: none.

**Round 102a, 2026-11-08: icon weight comparison sheet (1 / 1.5 / 2 px at every scaling, no code change).**
- Agreed: his brief: a sheet of the bars' icons at 1, 1.5 and 2 px, 100 / 125 / 150 %, light and dark, 2 px also the Figma way, and a short finding; he decides from the picture.
- Changed: the finding [round-102a-icon-weight.md](round-102a-icon-weight.md); the sheet and its scripts stay in the round folder (no app file changed).
- Own choices: weights shown as a redraw would draw them (lines on whole pixels, 1.5 px = 2 screen px and 2 px = 3 at 125 / 150 %); red marks by eye for icons whose details run together at 2 px; recommendation 1 px plus redrawing the soft curves.
- Tested: the sheet: devicePixelRatio and screenshot widths 1566 / 1959 / 2349 px; a 1 CSS px line measured 1 / 2 / 2 screen px; the rectangle icon's edge 1 / 1 / 1 px at 1 px, 1.5 (grey edges) / 2 / 2 at 1.5 px, 2 / 3 / 3 at 2 px; bar colour and icon colour equal to --bar and --text in both modes. Not tested: none of the app's tests (nothing changed).
- Open: his choice of the line weight, from the sheet (the master chat asks him).

**Round 102, 2026-11-08: pipe, freehand and opacity icons redrawn pixel-sharp; the second row reads Position, then Size.**
- Agreed: his decisions from the 102a sheet: 1 px lines; the pipe's bend sharp and bigger (his wish during the round), its centre line in the middle; the freehand end sharp; the opacity icon larger with visible dots (his Figma screenshots); Position before Size.
- Changed: ui-icons.js `TOOL_ICON.pipe`, `TOOL_ICON.free`, new `opacityIcon(d)`; ui-bars.js draws it per scaling (again on `dt-scale`); index.html `#gPos` before `#gGeo`; audit.js holds the rectangle drag 0.4 s.
- Own choices: the pipe 8 px wide (the only width centred at all three scalings); sharp curves with `crispEdges`; the opacity icon drawn per scaling (1 px dots at 100 %, 2 px at 125 / 150 %).
- Tested: full pixel test before and after (same 18 known colour picker / pipe table items; only the three icons and the swapped groups differ; pipe and freehand sharpness 1.0); real mouse and keys on the test server and `file://` at 100 / 150 %: X / Y / W / H typing. Not tested: render and Text menu tests (no drawing or text change).
- Open: none.

**Round 103, 2026-11-09: the desktop app (Electron E1), a per-user installer, private releases and updates.**
- Agreed: his brief: the same index.html in its own Windows program, version 1.0.0, per-user installer without admin, releases built by GitHub Actions into the private releases repo, update question at start, © David Grbic; the web app unchanged.
- Changed: new `electron/` (main.js, preload.js `window.dtNative`, updater.js, package.json), `.github/workflows/release.yml`, `.gitignore`; no app file; README "The desktop app"; testing.md "The desktop app".
- Own choices: window maximised, no menu bar, version in the title, one app at a time; a "Close the Drafting Tool?" question and a "This folder cannot be used" message (Electron shows neither by itself); the release made as a draft, published when complete.
- Tested: built app and installed 1.0.0 with real mouse and keys and the real Windows dialogs (draw, Save, Open, system folder, close question); per-user install unelevated; 1.0.0 offered 1.0.1, Install and restart, 1.0.1 running; uninstall, then 1.0.1 installed again (left installed); index.html from file:// and the test server. Not tested: pixel, render, Text menu tests (no app file changed); his work PC.
- Open: whether his work PC allows it (the gate before E2).

**Round 104, 2026-11-09: documentation budgets get a soft and a hard limit; files grow by splitting, never by cutting.**
- Agreed: his brief: docs soft limit = today's values (passes, "needs a split soon"), hard = 1.5 times (fails, split first); never cut to meet a budget; the master chat keeps the list, one docs round per two or three files; AGENTS.md, START.md, open-items.md, js and css stay hard caps.
- Changed: tests/budgets.js (two tiers, `soft: true`, new output); testing.md "Size budgets"; AGENTS.md steps 3 and 5; the list in open-items.md; START.md current state.
- Own choices: README.md (exactly 160 KB) also on the list besides the five files; no file split; the script names files only once they are over, so the at-limit files are listed by hand.
- Tested: `node tests/budgets.js` on the repo (all within budget) and on a copy with files made over soft, over hard and AGENTS.md over its cap (outputs and exit codes as agreed). Not tested: render, pixel, Text menu tests (no app file changed).
- Open: none.

**Round 105, 2026-11-09: small updates of the tool files; multi-page PDFs import in the desktop app.**
- Agreed: his brief: tool files as a small package (about 3 MB) with every release, the installer only when electron/ changes, fallback to the version before when new files fail; the PDF page question as the app's own dialog; releases only on his "Release it".
- Changed: electron/toolpack.js (new), updater.js, main.js, preload.js; .github/release-kind.js (new), release.yml; dialog `dlgPdfPage` (ui-dialogs.js, plan.js); the ready line in index.html.
- Own choices: a package counts as broken without the ready signal in 20 s and is never tried again; the running and the previous package are kept; a tool-files release is not marked "latest", so the installer updater ignores it.
- Tested: the dialog with real mouse and keys (test server, file://, the app); pixel test for the new dialog; render test; small updates against a local stand-in for GitHub with broken, tampered and too-new packages; this PC 1.0.1 to 1.0.2 by the installer, then to 1.0.3 by the 3,131,252-byte package (1.0.3 left installed). A first 1.0.2 build came out as tool files only (script run in the wrong folder), was deleted and rebuilt. Not tested: Text menu test (text styling unchanged); his work PC.
- Open: none.

**Round 106, 2026-11-09: the Settings window with theme, updates, hardware acceleration and settings export.**
- Agreed: his mock-up: a gear (Ctrl+comma) instead of sun / moon; General (Theme Light | Dark | System), Updates and Advanced in the app, About; a blue dot for a ready update; icons only placeholders; no release.
- Changed: js/settings.js (new, the theme moved from ui-bars.js), `ICON.gear`, dialogs in index.html, menus.css; electron/prefs.js (new), main.js, preload.js, updater.js (`apply`, `onChange`); `DT.loadPipeTable`; the pixel test's Settings screens.
- Own choices: on / off rows as Off | On switches; Export / Import / Reset also in Edge (else nothing to carry from Edge to the app); the app's window frame follows the theme.
- Tested: real mouse and keys on the test server, `file://` and the unpacked app with a local update feed (notice, dot, Check now, Restart now into 1.0.4 / 1.0.5, error, auto check off, GPU off after restart, Export / Reset / Import via Windows dialogs); full pixel run: only the known pipe table / colour picker items (same as HEAD). Not tested: Install and restart (needs a packaged installer), render and Text menu tests (not touched).
- Open: whether Edge keeps Advanced (answered in 106b).

**Round 106b, 2026-11-09: Settings in Edge exactly as in the app.**
- Agreed: his answer to the round 106 question: "Edge should be exactly the same as the electron app".
- Changed: settings.js (every category and row in the browser too), menus.css `.sRow.off`; the pixel test's `setUpdatesWeb`.
- Own choices: what only the app can do (Updates, Hardware acceleration) is greyed in Edge, not hidden (the "greyed, not hidden" rule), its tip says why; Edge's About says "Browser version".
- Tested: real mouse and keys on the test server and `file://` (four categories, greyed rows, their tips, export / import / reset again); the app copy (nothing greyed); pixel test of the Settings screens at 100 / 125 / 150 %, light and dark: no problems. Not tested: the full pixel run (only the Settings window changed).
- Open: none.

**Round 107, 2026-11-09: code.md, guidelines.md and files-export.md split by topic; nothing cut.**
- Agreed: his brief: split the three docs over their soft limit by topic, every sentence moved unchanged, links fixed, each new file in the map; README not split.
- Changed: new docs/data-model.md (from code.md), docs/design/sharp.md (from guidelines.md), docs/features/windows-desktop.md (Windows helpers and the desktop app, from files-export.md); the map in START.md, budgets.js, links in AGENTS.md, architecture, fields, testing, open-items, tests/pixels/README.md.
- Own choices: the old headings "Data model" and "Sharp at every scaling" stay as one-line pointers, so the code comments that name them still lead there (no app file touched); START.md's rounds 92 to 98 bullet shortened to stay under 12 KB.
- Tested: node tests/budgets.js (only README over its soft limit); a word count of old against new files (only the rewritten intro lines differ). No render, pixel or Text menu test: no app file changed.
- Open: none.

**Round 108, 2026-11-09: the desktop app's own files (Electron E3); the old Windows helper removed.**
- Agreed: his brief: Open / Save / Save as through the Windows dialogs and by path, double-click and Greenshot into the running app, the last 10 drawings, reopen at start (on), the window's place, Ctrl+T / W / Shift+T, the helper removed, a "(test)" shortcut; no release.
- Changed: electron/files.js, greenshot.js, installer.nsh (new), main.js, preload.js, prefs.js, package.json (`.dtool` type, icon in electron/); js/recent.js (new), io.js, tabs.js, backup.js, settings.js (Files), ui-keys.js; tests/test-app.js; Setup.cmd, SetupSave.cmd, Uninstall.cmd and windows/ deleted.
- Own choices: the recent list as a hover panel on Open (there is no File menu); Ctrl+Shift+T keeps the last 10 closed tabs with their undo; a window place within 4 px of the start's is kept (it crept at 125 %).
- Tested: the app with real mouse and keys (dialogs, folder guard, Ctrl+S, recent, reopen on / off, window, keys, drop, second start with a drawing and a picture, Add to Greenshot for real, then undone), a test installer of another name (double-click, uninstall removes the link), the test app beside the installed one; Edge on file:// and the server unchanged; pixel test of the new screens; render test. Not tested: a real Greenshot capture.
- Open: none.

**Round 109a, 2026-11-09: icon comparison page and icon inventory for the hybrid rule.**
- Agreed: his report (pipe, freehand, rotate rough and thin at 100 %; grid cells, opacity dots, dashed sample, circle dot) and the hybrid rule to choose from; no app change.
- Changed: tests/icons/compare.html (new: A today by the app's own ui-icons.js / ui-pixels.js, B / C / D, true size and enlarged, light and dark), history/round-109a-icons.md (inventory, other apps, rule set); open-items, questions-for-david (rounds 84 and 103 answered), ui-bars-keys (18 buttons confirmed).
- Own choices: C / D thicken only curves and slanted lines (straight lines stay 1 px), widths in screen px at every scaling; the toolbar strip and the reference icons in all four letters; the page reloads itself on another scaling.
- Tested: the page from file:// in headless Edge at 100 / 125 / 150 %, light and dark strips: no errors, every icon and enlargement on whole pixels, B / C / D differ from A at 100 % for pipe and freehand; node tests/budgets.js. No pixel, render or Text menu test: no app file changed. Not tested: his screens.
- Open: his picks per icon (open-items.md, item 0).

**Round 109b, 2026-11-09: pixel-tuned 100 % icons beside the soft versions.**
- Agreed: his 109a verdict (B overall, group A; pipe, hand, undo uneven; flat spots on small circles; opacity not right; cloud points faint) and the plan: hand-tuned 100 % maps (E) beside B; no app change.
- Changed: tests/icons/compare.html (new first section: B beside E / E1 / E2 at true size and 6 times, light and dark, toolbar and top-bar strips; E maps in `EMAP`), history/round-109a-icons.md (109b: Figma, E's rule, the rule for round 109), open-items.
- Own choices: E as explicit text maps, not a rasterizer (hand-tuned beat the generated ones); 45° strokes like the soft line (a 3/9 pixel either side); E2 options with odd sizes (flats of exactly 3, half a pixel off the middle).
- Tested: the page from file:// in headless Edge at 100 / 125 / 150 %: no errors, every E on whole pixels, dark runs at circle extremes 2 or 3, B shown in the E columns at 125 / 150 %; node tests/budgets.js. No pixel, render or Text menu test: no app file changed. Not tested: his work screen.
- Open: his picks per icon and the opacity pattern (open-items.md, item 0); the Figma screenshots unscaled, if exact pixels are wanted.

**Round 109c, 2026-11-09: one weight for every line of an icon (F).**
- Agreed: his 109b verdict (E rejected, B best of those, opacity like Figma) and his rule: every line of an icon the same weight, straights heavier if needed; build F.
- Changed: tests/icons/compare.html (new first section: B beside F1 / F2 / F3 and opacity O1 / O2, true size and enlarged, light and dark, strips), history/round-109a-icons.md (109c: Figma screenshots not 100 %, F), open-items.
- Own choices: F made from B's drawing for each screen (one stroke width, a quarter-pixel offset), so one rule serves 100, 125 and 150 %; dots unchanged; line and arrow (no bends) unchanged in the strips.
- Tested: the page from file:// in headless Edge at 100 / 125 / 150 %, light and dark: no errors, every icon on whole pixels; node tests/budgets.js. No app file changed, so no pixel, render or Text menu test. Not tested: his work screen.
- Open: his F and opacity picks; a true 100 % Figma screenshot; the second AI's report (open-items.md, item 0).

**Round 109d, 2026-11-09: the second opinion's icon set (G).**
- Agreed: his brief: read the second AI's report (`round-109b\second-opinion\report.md`) and make a new set from it.
- Changed: tests/icons/compare.html (new first section: B beside G1 / G2 / G3, circle and oval radii, dashed pipe centre line, deeper cloud valleys, opacity P1 / P2; strips with the approved icons), history/round-109a-icons.md (109d), open-items.
- Own choices: G added after ui-pixels.js so the browser scales it the ordinary way at 125 / 150 %; G4 for the old radius at 1.25 px; P2's dots as paths (Edge drew same-size tiny circles unevenly).
- Tested: the page from file:// in headless Edge at 100 / 125 / 150 %, light and dark: no errors, every icon on whole pixels, P2's six dots equal; node tests/budgets.js. No app file changed, so no pixel, render or Text menu test. Not tested: his screens.
- Open: his picks (open-items.md, item 0); the even-weight measure is for round 109.

**Round 109e, 2026-11-09: the icon research parked and archived.**
- Agreed: his brief: save and document everything about the icons in its own place under tests/, change no icon, write down no process (none works yet); he resumes it later after his own comparison and research.
- Changed: tests/icons/README.md (new: status, contents, story, open points), findings.md (moved from docs/history/round-109a-icons.md), second-opinion/ (the second AI's report and page), archive/ (round 102a, 109a, 109b working files); open-items item 0, design/icons.md (one pointer line).
- Own choices: done in the master chat, not a build session (docs only); his Figma screenshots stay outside the repository (round-109b\figma); the round 102a sheet included because it is the same topic.
- Tested: node tests/budgets.js. No app file changed, so no pixel, render or Text menu test.
- Open: the whole icon topic, parked (tests/icons/README.md).

**Round 110, 2026-11-09: field widths and angles 0 to 359.9.**
- Agreed: his brief: X / Y / W / H fit `-123456.7 mm` at 100 / 125 / 150 %; angle and radius as narrow as `359.9 °` / `999.9 mm` allow; every direction 0 to 359.9 (at 0 `-20` = 340), the wheel and keys go round; amounts keep their minus; the file format unchanged.
- Changed: bars.css, menus.css (hatch Angle / Scale 88), index.html (`data-fit`), core-text.js (`DT.dirAngle`), ui-fields.js (`wrap`), ui-bars.js, ui-refresh.js, tools.js, tools-base.js (`ccwDir`), tools-typein.js; page-audit.js measures length fields in mm, exact widths.
- Own choices: X / Y / W / H 124 px; angle 80 and radius 96 unchanged (4 px less is too narrow); hatch Angle a direction, 0 to 359.99; the Array's Angle an amount (it is the fill), construction lines 0 to 180, the turn of several objects an amount.
- Tested: the examples, wheel, keys, hatch and typed box with real keys on the server, file:// and the desktop app; screen images at 100 / 125 / 150 %; pixel test bars, hatch, arrRect, arrPolar (3 problems: the Array fields, open). No render test: drawing and format unchanged.
- Open: the Array panel's Diameter and centre X / Y in mm (questions-for-david.md).

**Round 110b, 2026-11-09: fields fit the digits and the point; only what a field shows is worked out.**
- Agreed: his test at 150 %: fit a minus, 6 digits and the point, never a digit more (also angle and radius); a field works out only what it shows (`-50` over 50 or into an emptied field = -50; after the shown 50 = 0), in every field.
- Changed: bars.css (X / Y / W / H 116, angle 72, radius 88), menus.css (hatch back to 84), index.html (`data-fit`, tips), core-text.js (`DT.parseEntry` never adds to a hidden value; `DT.parseMm`, `DT.parsePlain`), ui-fields.js, ui-bars.js, ui-panels.js, help.js.
- Own choices: angle and radius 3 digits and the point (his "every other one"); Width, text height, hatch width and scale, the conveyor's sizes now calculate too; dialogs keep plain numbers.
- Tested: his Y examples, typing over, after the value and into an emptied field, the angles, wheel and keys with real keys on the server, file:// and the desktop app; screen images at 100 / 125 / 150 %; pixel test bars, hatch, arrRect, arrPolar, dlgHelp. No render test: drawing unchanged.
- Open: the Array panel's fields in mm (questions-for-david.md).

**Round 111, 2026-11-09: the desktop app without a title bar.**
- Agreed: his wish and the mock-up: no title bar; Windows' own buttons at the end of the tab row in light / dark; tab row 40, tabs 32 (Edge too); grab the window on the 8 px above the tabs and the free space after `+` (48 px always); many tabs shrink, then scroll.
- Changed: electron/main.js (`titleBarStyle: 'hidden'`, `titleBarOverlay`, `FRAME`), preload.js and settings.js (the colours), index.html (`data-frame`, `#tabstrip`, `.grab`), bars.css, tabs.js (`showActive`, the wheel).
- Own choices: the visible strip, not each tab, is "no grab" (hidden tabs blocked the grab area); no scroll bar, the wheel scrolls, `+` sticky, the open tab shown; a normal window's top 8 px stay Windows' resize edge (as in Edge), the strip grabs when maximised.
- Tested: in the test app at 150 %: Windows' answer at every point with 1 / 12 / 30 tabs, maximised and not; double-click and window menu through Windows messages; a real drag resized it; colours for Light / Dark / System; tabs, ×, +, drag, wheel; Edge file:// and server; full pixel test (no new problem, compared with the last commit). Not tested: a real-mouse move and snap (the PC locked itself), the frame at 100 / 125 %.
- Open: none (his try in the test app; it reaches his installed app with the next release, a full installer).

**Round 112, 2026-11-09: the docs split by topic (manual, START, testing, style).**
- Agreed: the master chat's brief ("Docs split first", accepted by David): split by topic, never cut.
- Changed: README.md keeps the intro, the desktop app, install and the contents; "How to use it" moved to eight files in docs/manual/; START.md's round list to docs/recent-rounds.md; testing.md's desktop-app part to docs/testing-desktop.md; style.md's colour rows to features/colours.md; links, the map, AGENTS.md and tests/budgets.js follow.
- Own choices: eight manual chapters by what the user does, sections in their old order; docs/manual's soft limit 40 KB (the Style section alone is 24 KB), README's lowered to 20 KB; style.md's colour rows split off (one clean topic), not its text or hatch rows.
- Tested: node tests/budgets.js (all within budget); a word count of old against new files (no word lost, only link and intro lines new); every relative link and anchor in all docs resolves. No app file changed, so no pixel, render or Text menu test.
- Open: none.

**Round 113, 2026-11-09: Copy style's pointer at once, everywhere.**
- Agreed: his wish: the eyedropper as soon as Copy style starts, then the brush, everywhere over the drawing until it ends; the bars keep the arrow and handles do not override it (master chat's, accepted); every other function listed for his choice, nothing else changed.
- Changed: tools.js (`DT.brushCursor`: set on start, every move, after Space and the middle mouse), ui-keys.js; questions-for-david.md (the pointer table).
- Own choices: a click beside an object keeps doing what it did (pick step: nothing; give step: ends); the pointer artwork unchanged.
- Tested: a script with real mouse and keys (start with and without a selection, empty space, objects, handles, Space, wheel, Esc, tool switch) on the server, file:// at 100 and 150 % and in the desktop test app; no pixel test (no bar or menu changed; the pointer test does not cover pointers), no render test.
- Open: his choice per function in the pointer table (questions-for-david.md).

**Round 113b, 2026-11-09: a cross with a sign for Rotate by reference, Resize and Measure.**
- Agreed: his answer to the pointer table, "All three": a cross with a turning arrow, a double arrow, a ruler, everywhere over the drawing while the function runs; drawn by the pointer rule; the question removed.
- Changed: tools-pointers.js (`DT.SIGN_CURSORS`, hairline parts `vl` / `hl` in `cursorSvg`), tools.js, ui-keys.js.
- Own choices: our own cross of hairlines (one sharp pixel at every scaling) instead of the browser's; the turning arrow with straight sides and round corners (a 9 px circle stayed grey at 100 %); one sign for both ways of Resize.
- Tested: the pointers drawn enlarged at 100 / 125 / 150 %; a script with real mouse and keys (start, empty space, objects, handles, Space, middle mouse, the function's clicks, Esc, tool switch) from file:// at 100 / 125 / 150 %, on the server and in the desktop test app; Copy style's test again. No pixel test (it does not show pointers), no render test.
- Open: none.

**Round 114, 2026-11-10: height marks for a section and a top view.**
- Agreed: his wish and the master chat's recommendation from the mock-ups: in the callout's panel `Section` (open triangle on a level line) and `Top view` (Revit's target); a click on the point or a drag beside it; the height typed in m becomes `+2.75` / `±0.00` / `-1.20`, then free text; size, style and everything else as callouts.
- Changed: js/height.js (new, `DT.heightGeom`, `DT.heightText`, `DT.heightTool`), callout.js, render-shapes.js (`drawHeight`), tools.js, tools-textedit.js, ui-panels.js, ui-icons.js (`hsec`, `htop`), index.html, panels.css; docs/features/annotations.md split off drawing-tools.md.
- Own choices: kinds of the callout, not a new type; proportions (triangle 1.25 × text height, target r 0.7 ×), the extension at half the line width, white inside the symbols; a top view's text above its shoulder.
- Tested: real mouse and keys from file:// (100 / 150 %), the server and the desktop test app; render test (4 marks added, --update), Text menu test (a height mark added, 197 checks), pixel test `call` at 100 / 125 / 150 % light and dark: no problems.
- Open: his look at the proportions (open-items.md).

**Release 1.0.4, 2026-11-10: rounds 106 to 114 for the installed app.**
- Agreed: his "Release it".
- Changed: electron/package.json and package-lock.json 1.0.3 to 1.0.4; tag v1.0.4; the release build made a full installer (electron/ changed since 1.0.2).
- Own choices: done by the master chat itself (no build session needed: version, tag, watch).
- Tested: the release build passed; RoboDave21/drafting-tool-releases shows 1.0.4 as "latest" with all 5 files (installer 123 MB, tool files 3.1 MB). Not tested: the update on his PCs (his installed 1.0.3 finds it at its next start).
- Open: none.

**Rounds 115a and 115b, 2026-11-11: icon Sets K and L (research, the app unchanged).**
- Agreed: his brief: he reopened the icon topic with his verdict on the 2K screen at 100 % (Set I best) and asked for two new sets built by Opus sessions briefed by the master chat: one improving the best icons by his feedback, one with a free design language; straight-only icons stay 1 px crisp.
- Changed: tests/icons/set-k/ (115a: `set-k.js`, the comparison page `set-k.html`, `measure.js`, report, screenshots), tests/icons/set-l/ (115b: `set-l.js`, `set-l.html`, `measure.js`, `ij.js`, report, screenshots); tests/icons/README.md, open-items.md. Nothing in `js/`.
- Own choices: K = Set I refined by measuring every bend (1.0 to 1.1 px, straights softened evenly), L = one fuller line with a dark core (1.4 px at 100 %, 2 screen px at 125 / 150 %), so the two test opposite answers; 14 icons (the 11, plus redo, rounded rectangle, freehand); the sessions ran side by side without git, the master chat committed.
- Tested: both pages in headless Edge from file:// at 100 / 125 / 150 %, light and dark, true size and enlarged; the measured darkness along every outline (reports). No pixel, render or Text menu test: the app did not change. Not tested: his real screens.
- Open: his picks between K, L and I (questions-for-david.md not needed: the page records picks).

**Round 116, 2026-11-11: Edge's temporary files deleted with the test profile.**
- Agreed: his brief: whatever headless Edge writes during a test or a build session is deleted when the run ends, every time; round folders and the question "Should I clean up?" stay.
- Changed: tests/pixels/cdp.js (Edge's TEMP / TMP inside its profile, start options `--disable-component-update` and `--disable-sync`, profiles of crashed runs no running Edge uses deleted at every start); testing.md, "Cleaning up".
- Own choices: of the five candidate options only these two kept (65 MB written per start without, 15 MB with; the other three changed nothing measurable); a crashed run's profile counts as such after two minutes.
- Tested: Temp before / after: old helper 8 MB for one screen, about 730 MB (extension installs) for two screens at three scalings; new helper nothing, in every run. Render test, Text menu test, full pixel test: pass; the full run's 32 problems show with the old helper too (compared screen by screen, run to run noise in the pipe table and conveyor tiles).
- Open: none.

**Decision, 2026-11-11: the icon rule is Set K's with the softer colour (notes only).**
- Agreed: his verdict on Sets K and L: K on almost every icon, with the icon colour at 85 % like Excel; exact pixels only for straight lines, bends by K's rule; all other pixel rules of the interface stay; every icon reworked in later rounds; then an icon editor for his own last pixels.
- Changed: design/icons.md (the rule, "Making a new icon"; today's drawing rules kept below it until the rework), open-items.md (the order of the rounds), tests/icons/README.md. Nothing in `js/`.
- Own choices: written down by the master chat before the rework, so a later session finds the rule; the rework before the editor, so he tunes final drawings.
- Tested: nothing to test (notes only); `node tests/budgets.js`.
- Open: his "Start it" for the rework (open-items.md).

**Round 117, 2026-11-17: Set K's icons and the softer icon colour in the app.**
- Agreed: his brief ("Let's do the icon runs"): Set K's 14 icons as on set-k.html at 100 / 125 / 150 %, every icon at 85 % of its colour over its surface; straight icons and everything else unchanged.
- Changed: new js/ui-icons-px.js (`pxSvg`, `drawPx`; ICON / TOOL_ICON hold `{ px: name }`), ui-pixels.js (`pixelIcon` hands them over, `cssBox` / `inkBox` centre their inked pixels), ui-bars.js; `--icon-soft`, `--icon-bg` (style.css, menus.css); pixel test: evenness and icon colour checks; research pages use archive/ui-icons-before-117.js.
- Own choices: one surface per background (`--icon-bg`) instead of a see-through colour, which darkens where parts of an icon overlap; the callout tile shows K too (the same drawing); Set K's circle has no centre dot, kept as K.
- Tested: each of the 14 against set-k.js pixel for pixel, normal and active, 100 / 125 / 150 %, light and dark (150 of 150 the same); hover colours; file://, test server, desktop test app; full pixel audit: 32 problems, the same as before the round (colour picker, pipe table, Array fields). No render or Text menu test: drawing and text styling unchanged.
- Open: none (his look at the pictures in the round folder).

**Round 118a, 2026-11-17: the other icons of the bars by the icon rule.**
- Agreed: his "Let's do the icon runs": every icon of the always visible bars not in round 117 sorted (straight only 24, approved 11, reworked 29) and the third group redrawn by the rule; the equal grid, the dashed sample with three dashes and a new gear; undo / redo checked.
- Changed: new js/ui-icons-bars.js (`pxAdd` / `pxKit` from ui-icons-px.js), ICON / TOOL_ICON and the bars' inline icons as `{ px }` (ui-icons.js, ui-bars.js, ui-pictures.js; `.fsq`, menus.css); tests/icons/round-118a/before-after.html, archive/ui-icons-before-118a.js.
- Own choices: the solid and dotted samples drawn the same way as the dashed one (soft at 150 % before); small rounded corners as a one-pixel bevel; non-45° slants as 2 : 1, 1 : 3 or 3 : 4 through pixel centres.
- Tested: the change with real mouse and keys from file:// (100 / 150 %), the test server (125 %) and the desktop test app; each icon enlarged in its real button at 100 / 150 / 125 %, light and dark, normal and active; evenness measured (round folder); undo / redo half a pixel (odd ink), left; full pixel audit (the bars). No render or Text menu test: drawing and text styling unchanged.
- Open: his look at the page on his 2K screen; the menus, panels and dialogs are round 118b.

**Round 118b, 2026-11-17: the icons of menus, panels and dialogs by the icon rule.**
- Agreed: his "Let's do the icon runs" (the master chat's brief): every icon not in 117 / 118a sorted (straight only 29, approved 6, reworked 37) and the third group redrawn by the rule, the panels' twins as the toolbar's drawings; the soft shadows stay; the pointers in their own file.
- Changed: new js/ui-icons-menus.js (`twin`; `pxKit.fn`, `pxKit.axisMap` now in ui-icons-px.js), the menus' and panels' icons as `{ px }`; ui-pixels.js `inkBox` counts every group's move; design/pointers.md split from icons.md; tests/icons/round-118b/before-after.html, archive/ui-icons-before-118b.js.
- Own choices: the panel's circle without its centre dot, like the toolbar's; filled arrowheads with a crisp base and 2 : 1 (tiles) or 45° (conveyor, Array) sides; the bin's sides straight, Small bumps five by three.
- Tested: the change with real mouse and keys from file:// (full pixel audit) and the test server (125 %), each icon enlarged in its real tile at 100 / 150 / 125 %, light and dark, normal and chosen; evenness measured (round folder); full pixel audit: the 32 old problems once its 5 new ones were fixed (the shadows are soft on purpose, the lens placed, the small rounded rectangle at 125 %). Not tested: the desktop test app (he had it open); no render or Text menu test (drawing, text styling and that test's checks unchanged).
- Open: none (his look at the page on his 2K screen).

**Round 119, 2026-11-17: one black level for all icons, marks centred, the opacity gradient.**
- Agreed: the master chat's brief with his answers: rounded icons brought up rather than icons made pale; marks centred (he saw it at 125 %); Set L's opacity icon with an even fade; a page with five settings for his eye.
- Changed: css `--icon-crisp` / `--icon-curve` (style.css) and the `isoft` parts (menus.css, the drawings, `svg()`); `.seg svg { flex: none }`; Set L's lattice, `--ok0`..`--ok5`; the pixel test's size, mark and two-tone checks; tests/icons/round-119/.
- Own choices: soft lines at the full colour, crisp at 85 % (measured 0.845, so nothing gets paler); the fade even in seen contrast (square root), per theme; details take the crisp tone.
- Tested: his points reproduced at 125 % (the tile squeezed to 21.7 px), then 100 / 150 %; every rule icon measured at 100 / 125 / 150 % (tables in the round folder); the page from file:// and the server at three scalings; hover and active in the app; full pixel audit: the same 32 old problems (its reading of the faint opacity squares fixed). Not tested: the desktop test app (the same files). No render or Text menu test: drawing and text styling unchanged.
- Open: his pick of the five settings and his look at the fade (questions-for-david.md).

**Round 119b, 2026-11-20: the rounded icons sharp at the even black level.**
- Agreed: the master chat's brief from his look at round 119 (2 most even, but hand, cloud, pipe blurry, in light mode above all): measure, try several ways, a page for his choice, the best into the app, split the icon notes.
- Changed: js/ui-icons-px.js `ISOFT_TONE` and filters `#isoftL` / `#isoftD`, css/menus.css `svg .isoft` filter; docs/design/icons-decisions.md split from icons.md; tests/icons/round-119b/ (sharpness.html, cands.js, measure.js, table.js, shots.js).
- Own choices: number 5 (edge pixels at half) in the app: sharpest that stays even along the line; one curve for both modes; the pipe's and hand's walls on whole pixels only on the page (6), as they change Set K's drawings.
- Tested: every soft icon measured at 100 / 125 / 150 %, light and dark, seven ways (tables in the round folder); app and page from file:// (headless Edge) and the test server; normal, hovered, blue active; full pixel audit: the same 32 old problems, no check changed. Not tested: the desktop test app (he had it open); no render or Text menu test (drawing, export, text unchanged).
- Open: his pick on tests/icons/round-119b/sharpness.html (questions-for-david.md).

**Round 119b, his pick, 2026-11-20 (notes only).**
- Agreed: his answer on `tests/icons/round-119b/sharpness.html`, looked at on the 2K screen at 100 %: "Keep 5".
- Changed: nothing in the app (number 5 was in it); the pick written into design/icons.md, icons-decisions.md, open-items.md; the question removed.
- Own choices: none.
- Tested: nothing (notes only).
- Open: whether the opacity icon's fade looks even (questions-for-david.md).

**Round 120, 2026-11-20: the icon editor.**
- Agreed: his go for the icon runs (2026-11-17) and the master chat's brief: a helper page where he tunes every icon's pixels at 100 % beside its vector and hands back one file; the app unchanged.
- Changed: new tools/icon-editor/ (index.html, editor.js, editor.css, iconmap.js `iconFromMap`, app-icons.js made by collect.js, README.md); budgets.js knows tools/; one line in README.md.
- Own choices: icons read on a canvas the graphics card draws (software draws 45° lines crisper than the screen); untouched icons in the file too, marked edited false; Open and Delete confirm by a second click instead of a window.
- Tested: the page with real mouse and keys from file:// (100 / 125 / 150 %) and the test server, save, open, reload; 11 icons drawn back equal the app's own within 2 of 255 (one pixel 3: whole-number rounding; the opacity icon in dark 13, its dark map differs), normal, hovered, active, light and dark; maps the same on 125 / 150 % screens; round trip of all 152. No render, Text menu or pixel test: the app unchanged.
- Open: none (his tuned file).

**Round 121, 2026-11-22: the icons plain and clean at 125 % and 150 %.**
- Agreed: the master chat's brief from his look on the 4K screen at 150 % (hand "shadows", freehand thin and jagged): the 100 % tricks off at 125 / 150 %, 100 % exactly as it is, one choice for him.
- Changed: the 125 / 150 % rows of hand, pipe, round, round16, circle, magnet, undo, rotref, lock, link, convSide, mouse, lens, none; `ISOFT_TONE.plain` and `#isoftP` (css/menus.css by `data-px`); `PLAIN` / `pxKit.plain` for whole scalings; `pixelIcon` `data-fx` and whole scalings; the pixel test's off-pixels check; tests/icons/round-121/.
- Own choices: the plain tone capped at the crisp black (measured: as black as the straights, curves even); at 200 % the 100 % drawing doubled for every icon; the circle's and none sign's sides on pixel centres.
- Tested: contact sheets of all 239 icons at 125 / 150 % light and dark, looked at enlarged (lines off their pixels 4 / 10 before, 0 after); app with mouse and keys from file:// and the server, normal / hovered / chosen; 100 %: 180 screens, no pixel changed (only the clock); full pixel audit: the same 34 old problems. Not tested: the desktop test app (he had it open); no render or Text menu test.
- Open: his pick on tests/icons/round-121/scalings.html, 2 or 3 (questions-for-david.md).

**Round 121b, 2026-11-22: his verdict on round 121; a fresh start with other AIs (notes only).**
- Agreed: his look on the 4K screen at 150 %: the hand right, the circle and the pipe's bend jagged, the bend thicker than its straights, the hand's bottom flat, row 3 "a shadow around" every line. No more icon rounds here; two other AIs start from zero, uninfluenced.
- Changed: new tests/icons/fresh-start/ (prompt.md, icons-reference.svg and .png: 26 bar icons as plain vector shapes, make-reference.py, README.md); questions-for-david.md, open-items.md, tests/icons/README.md. No code.
- Own choices: the first set is the 26 icons of the left toolbar and the top bar; the shapes drawn fresh as ideal outlines after his look at a first picture taken from the app (sharp corners, a chain line in the pipe, a round dot, a real arrow); the prompt names goal, sizes, colours, screens and the freedom to change a shape.
- Tested: nothing to test (no code); not tested: nothing.
- Open: which AI's page looks right on his screens (questions-for-david.md).

**Round 122, 2026-11-23: height marks, the DIN look, moving that makes sense, the Callout menu's order.**
- Agreed: his wish and pick B1 / B2: the section mark's height raised above the triangle; a clicked mark one piece, a dragged one two ends joined by a line, never switched by dragging; the panel's kinds first, the settings below.
- Changed: js/height.js (`form`, `DT.heightForm`, `DT.heightEndAt`), tools.js, render-marks.js, core.js (migrateShape), ui-icons-bars.js (the icon), index.html (panel order), ui-bars.js, ui-panels.js; render test drawing and reference.
- Own choices: the thick level line moves both, like the helping line (asked); a drag ending near the point gives the click form; the row words stay Style / Height.
- Tested: his steps with real mouse and keys on the test server and from file:// (headless Edge): both kinds, both forms, every part dragged, Section / Top view, copy and paste, duplicate, mirror, Lock, Undo, save and open, an old drawing; render test (only the two section marks changed: --update); pixel test call at 100 / 125 / 150 %, light and dark. Not tested: the Text menu test (no text styling changed), the desktop app.
- Open: the thick level line (questions-for-david.md).

**Round 122b, 2026-11-23: one switch for the five kinds; the triangle's point inside its line.**
- Agreed: his report on round 122: two rows (Style, Height) looked as if a number and a height mark could both be chosen; one grey track, one of five. The triangle's point stuck out under the level line, worse with thicker lines.
- Changed: index.html, css/panels.css, js/ui-panels.js (one switch `#callKindBtns`, `#callHeightBtns` gone); js/height.js, render-shapes.js (the triangle one line width higher); render reference.
- Own choices: one row of five 64 px tiles like the polygon panel (no sixth tile); the point ends in the middle of the level line; the height's gaps from the triangle's drawn edges.
- Tested: the panel and marks at widths 0.35 and 1.2 mm, 100 / 150 % (pictures); his steps again from file:// with real input; render test (only the two section marks: --update); pixel test call at 100 / 125 / 150 %, light and dark. Not tested: the desktop app.
- Open: the thick level line (questions-for-david.md).

**Round 122c, 2026-11-23: a clicked section mark without a line; a dragged one with one even line.**
- Agreed: his wish: the one-piece section mark is only the triangle with its height; only a dragged one has a horizontal line, the same thickness throughout.
- Changed: js/height.js (no `ext`; the line form's bar from the point to past the text, the click form none), render-shapes.js; render reference; docs; the round 122 question on the thick level line dropped (one line now).
- Own choices: the dragged mark's line runs on 0.3 text heights past the height (as the old level line); the toolbar icon keeps its line as the surface the mark stands on.
- Tested: his steps with real input from file:// and the test server (headless Edge), all passed; render test (the section marks and a 4 px wider export: --update); pictures at 100 / 150 %. Not tested: the desktop app; no pixel test (no control changed).
- Open: none.

**Release 1.0.5, 2026-11-23: rounds 115 to 122c for the installed app.**
- Agreed: his wish for a new version, to try the update function on his work PC.
- Changed: electron/package.json and package-lock.json 1.0.4 to 1.0.5; tag v1.0.5; the release build made tool files only (electron/ unchanged since 1.0.4).
- Own choices: done by the master chat itself; everything on main went in, also the icons of rounds 117 to 121 (121 not accepted by him; Astra's icons are not in the app yet).
- Tested: render test; the package packed as the release build does and the published one (size, SHA-512, every file equal to the project but for line ends) opened from file:// without errors; the release build passed, 2 files (3.2 MB), not marked "latest". Not tested: the update in an installed app (his try on the work PC).
- Open: none.

**Round 122d, 2026-11-23: a dot on a clicked height mark's point; shorter bottom bar texts.**
- Agreed: his wish: the one-piece mark gets a dot at its point to drag it onto a line, snapping; a drag anywhere else still moves it; the bottom bar's text was two lines long.
- Changed: js/render-marks.js (the `p1` handle of the click form), tools.js (`callDrag` `whole`: the dot moves the whole mark, its point snapped), height.js (`DT.heightInfo`), ui-bars.js (the tool's hint).
- Own choices: the dot snaps like any end point (no direction guides); the texts cut to one line each at 1400 px, the full details stay in the manual.
- Tested: real input from file:// and the test server (headless Edge): both kinds, the dot dragged near a drawn line snaps onto it, the height drag moves it whole, Ctrl+Z; the bottom bar one line while placing, selected, and both; render test unchanged. No pixel test (no control changed).
- Open: none.

**Release 1.0.6, 2026-11-23: round 122d for the installed app.**
- Agreed: his "push and create a new release so I can update the app on my work pc".
- Changed: electron/package.json and package-lock.json 1.0.5 to 1.0.6; tag v1.0.6; the release build made tool files only (electron/ unchanged since 1.0.4), not marked "latest".
- Own choices: a new 1.0.6 rather than replacing 1.0.5 (published releases stay); everything on main went in.
- Tested: the release run passed, 2 files (3.2 MB); the published package downloaded: size and SHA-512 equal tool.json, its 73 files equal the project (line ends aside), and the round 122d mouse test passed on it from file://. Not tested: the update in an installed app (his work PC).
- Open: none.

**Round 123, 2026-11-23: Lock: Rotate by reference asks before it turns a locked plan; the Lock check.**
- Agreed: his report (a locked plan clicked by mistake turned): mixed selections turn only unlocked objects; a locked plan or image alone only after the notice's `Turn it anyway` (it stays locked); other locked objects: unlock first; then every way of changing checked.
- Changed: tools-transform.js (`DT.startRotRef(anyway)`, `rotBegin`), ui-dialogs.js (`DT.toast(msg, ms, act)`: a button), menus.css `#toast.act`, ui-keys.js (Space never repeats `anyway`); pixel screen `notice`.
- Own choices: a locked plan with another locked object gets "unlock first", no button; a changed selection makes the button a new start; Shape ▸, text height, Delete, text editing left as they are (questions).
- Tested: his steps with real input from file:// and the test server, before (it turned) and after; the import flow; 61 ways in the Lock check, only Rotate by reference moved a locked object; pixel test `notice` at 100 / 125 / 150 %, light and dark: no problems. Not tested: the desktop app; render test (no drawing change).
- Open: four Lock questions (questions-for-david.md).

**Round 123b, 2026-11-23: his answers on Lock.**
- Agreed: his answers to round 123's four questions: all four stay as they are.
- Changed: docs only (features/modify.md, questions-for-david.md): Delete and Ctrl+X, editing a locked text, `Shape ▸` and the text height keep working on a locked object; the greyed controls of a mixed selection stay greyed.
- Own choices: none.
- Tested: nothing (no code changed).
- Open: none.

**Round 124, 2026-11-23: Icons: every icon is Astra's drawing, drawn by Astra's method.**
- Agreed: his pick of ChatGPT Astra's icons; all 146 in their 184 places, Astra's method unchanged, the app's colours, a test against Astra's pixels, the rule in the docs Astra's; not released.
- Changed: js/drafting-icons.js (Astra's file copied unchanged), js/ui-icons.js (`svg(id, size)`, `ICON` / `TOOL_ICON` by Astra's id, `iconOnPixels`), ui-pixels.js places pictures; ui-icons-px/-bars/-menus.js and the old icon CSS gone; new tests/app-icons/run.js; the pixel test's icon checks.
- Own choices: the black is the button's text colour in full, as on Astra's page (the 85 % colour went); Align's icon 1 px left of its button's middle is Astra's drawing, marked known in the pixel test, not re-fitted; a picture within 0.02 px of a whole pixel counts as on it.
- Tested: the icon test at 100 / 125 / 150 %, light and dark (every drawing normal / hovered / active / greyed, 3,132 places, all 146 seen): all the same; full pixel run: the 32 old problems; mouse and keys on the test server and file://. Not: render / Text menu tests (no drawing or text change), the desktop test app.
- Open: his look in Edge, above all on the 4K screen at 150 %; the icon editor and old icon pages no longer show the app's icons (questions-for-david.md).

**Release 1.0.7, 2026-11-23: rounds 123 and 124 for the installed app.**
- Agreed: his wish for a new release, to update the app on his work PC (asked right after round 124, before his look in Edge).
- Changed: electron/package.json and package-lock.json 1.0.6 to 1.0.7; tag v1.0.7; the release build made tool files only (electron/ unchanged since 1.0.4).
- Own choices: done by the master chat itself; before it, round 124's icon test run once more in full by the master chat.
- Tested: the icon test (all the same); the package packed as the release build does and the published one (size, every file equal to the project but for line ends) opened from file:// without errors; the release build passed, 2 files (3.2 MB), not marked "latest". Not tested: the update in an installed app (his try on the work PC).
- Open: none.

**Round 125, 2026-11-23: Astra's redrawn Text style icon; angle fields show their longest value in full.**
- Agreed: his report (Text style redrawn by Astra; `356.5` did not fit the angle field); during the round his rule: 3 digits, the point and one decimal in full, a second decimal may scroll.
- Changed: js/drafting-icons.js (Astra's new file, copied unchanged); css/bars.css (Position angle 72 to 80 px); index.html (`data-fit="359.9"` on geoA, hatchAngle, arrFill); fields.md.
- Own choices: the hatch Angle / Scale (84 px) and the Array's Angle (108 px) already fit `359.9` and stay; a construction line's second decimal scrolls, as his rule allows.
- Tested: icon test (the copy changed), full pixel run (the bars changed), mouse and keys on the test server and file:// (356.5 typed, a construction line, hatch and Array angles); pictures before / after at 100 / 125 / 150 %. Not: render and Text menu tests (no drawing or text change).
- Open: none (his question about free shapes and the angle is with the master chat).

**Round 125b, 2026-11-23: his answer on free shapes and the angle.**
- Agreed: his question whether a free shape showing no angle is on purpose; offered: the angle field shows how far it was turned and typing turns it; his answer: "Leave as is".
- Changed: docs/features/modify.md (free shapes: no angle field, his decision); no code.
- Own choices: none.
- Tested: nothing to test (notes only).
- Open: none.

**Round 126, 2026-11-23: Tabs: name and × in the middle of the tab card, the ×'s square evenly inside.**
- Agreed: his report (the name low, the ×'s square nearer the right edge than the top); the master chat's choice he saw: both up, the 20 px square 6 px from top, right and bottom.
- Changed: css/bars.css (tab padding, `.x` placed by `--g6`), index.html (`--g6`), css/menus.css (name nudges at 125 / 150 %); tests/pixels (tab row check); sharp.md, files-export.md.
- Own choices: at 125 % top and right 7 screen px, the bottom 8; the cause was round 52's measure (the open tab's box ran 2 px into the top bar), so the tab now has its own check; the × sign and the + left as they are (a question).
- Tested: the full pixel run (the bars changed; its 125 % dark flood ran again clean; 9 problems as in the last commit: Array mm fields, conveyor width, pipe table's Remove), the tab row with the mouse on the test server and file:// (close, switch, drag, unsaved, 20 tabs); pictures before / after at 100 / 125 / 150 %. Not: render, Text menu, icon tests (nothing of theirs changed).
- Open: the × sign and the + 1 px low (questions-for-david.md).

**Round 127, 2026-11-23: Astra's redrawn Rotate by reference icon, only this one.**
- Agreed: his words "only this Icon no other. because I've also changed another icon" (Astra's folder also holds a changed `cut-out`).
- Changed: tests/icons/fresh-start/astra/drafting-icons.js and icons.html (the project's copy plus this one drawing), js/drafting-icons.js (the same bytes); icons-decisions.md, the fresh-start README.
- Own choices: done by the master chat itself (a copy, no code written); the project's copy of Astra's file now differs from Astra's folder in `cut-out`, noted in open-items.md.
- Tested: every icon's pixels before and after at 100 / 125 / 150 % (only `rotate-by-reference` changed); the icon test in full (the icon file changed); the pixel test for the bars (the icon sits there). Not: the full pixel run, render and Text menu tests (nothing of theirs changed).
- Open: none.

**Round 126b, 2026-11-23: Tabs: the × sign and the + on the tab's middle.**
- Agreed: his answer "Yes, move them" to round 126's question: the × sign in the middle of its square, the + on the tab's middle, at 100 / 125 / 150 %.
- Changed: css/bars.css (`.x` and `#tabNew` a bottom padding in `--hair`), css/menus.css (the + at 150 %); tests/pixels (the tab row check also checks the × sign in its square and the + against the tab).
- Own choices: the × up 1 screen px at all three scalings (125 % too: 9 above / 8 below became 8 / 9, the odd pixel below); the + half a pixel low in its own hover fill (the fill's middle is half a pixel above the tab's): the tab row wins, the fill unchanged.
- Tested: measured before / after (sheet in the round folder; the signs' pixels unchanged, only higher; the square, the name and the fill unchanged); the old state fails the extended check; the full pixel run (the bars changed): the round 126 nine plus colour picker problems that did not repeat on a second run; the mouse test on the test server and file:// at 100 / 125 / 150 %. Not: render, Text menu, icon tests (nothing of theirs changed).
- Open: none.

**Release 1.0.8, 2026-11-23: rounds 125 to 127 for the installed app.**
- Agreed: his "Push and make new release", right after round 126b.
- Changed: electron/package.json and package-lock.json 1.0.7 to 1.0.8; tag v1.0.8; the release build made tool files only (electron/ unchanged since 1.0.4).
- Own choices: done by the master chat itself.
- Tested: the release build passed, 2 files (3.2 MB); the published package (every one of its 71 files equal to the project but for line ends) opened from file:// without errors. Not tested: the rounds' own tests again (each ran in its round, nothing changed since); the update in an installed app (his try on the work PC).
- Open: none.

**Round 126c, 2026-11-23: Tabs: the + in the middle of its hover fill.**
- Agreed: his report after 126b: the +'s hover fill did not look in the right place, the space below the + not the same as on its left.
- Changed: css/bars.css (`#tabNew` padding and its `::after` fill in `--g2` / `--g6`); tests/pixels (`AUD.plusFill`: the mouse on the +, its fill and the sign inside it).
- Own choices: the fill moved, not the + (the + stays on the tab's middle): as far from the row's top as its bottom, and the + with the same space on all four sides (10 / 12 / 15 screen px at 100 / 125 / 150 %; it was 11 left, 9 right, 10 above, 9 below at 100 %).
- Tested: measured before / after (sheet in the round folder); the old state fails the new check; the full pixel run (the bars changed): no tab row problem; the colour picker problems did not repeat alone; Settings "On" and the Array panel's tabs 1.5 px right at 125 % light also on the commit before (not this round); the mouse test on the test server and file:// at 100 / 125 / 150 %. Not: render, Text menu, icon tests (nothing of theirs changed).
- Open: none.

**Round 126d, 2026-11-23: Tabs: the +'s hover square as far from the tab beside it as from the bar below.**
- Agreed: his screenshot and words: the +'s grey hover square sat closer to the white bar below than to the open tab's white card on its left (126c had centred the + in the old square, not what he meant).
- Changed: css/bars.css (`#tabNew` 32 px wide, its fill `inset: 4px`); tests/pixels (`AUD.plusFill` also checks the gap to the tab before it; the fill found from the button's edges inwards).
- Own choices: a 24 x 24 square (the size of the icon buttons) 4 px from the tab beside it, the row's top and its bottom (4 / 5 / 6 screen px at 100 / 125 / 150 %, was 6 left / 2 below at 100 %), the + in its middle; the + 4 px narrower.
- Tested: measured before / after with the open tab beside the + (sheet in the round folder); the old state fails the extended check; the full pixel run (the bars changed): no tab row problem, the other 34 the same as before this change; the mouse test on the test server and file:// at 100 / 125 / 150 %. Not: render, Text menu, icon tests (nothing of theirs changed).
- Open: none.

**Round 128, 2026-11-23: Astra's redrawn Unite, Minus front, Intersect, Exclude, Divide and Text style icons.**
- Agreed: his wish (he changed them in Astra's folder) and his "Start it, without Cut out": these six into the app, no other icon.
- Changed: tests/icons/fresh-start/astra/ (drafting-icons.js, icons.html: Astra's new files with the old `cut-out` drawing kept) and js/drafting-icons.js (the same bytes); fresh-start/README.md.
- Own choices: done by the master chat itself (a copy of drawings, no new code), after the tab chat had committed round 126d; the five Combine icons come together (one function draws them).
- Tested: every icon's pixels before and after at 100 / 125 / 150 % (only these six changed; against Astra's folder only `cut-out` differs); the icon test in full (the file changed); the pixel test for the bars, the Combine and Text menus and the right-click menus: one new point, the Combine button (below). Not: the full pixel run, the render and Text menu tests (nothing of theirs changed).
- Open: the new Unite is 1 px wider on each side, so in the Combine button the icon with its menu arrow sits 1 screen px left of the middle (1.5 at 150 %; was half a pixel): move it right? (questions-for-david.md)

**Round 128b, 2026-11-23: Style bar: the Combine and Align buttons' icon and arrow in the middle.**
- Agreed: his answer to the round 128 question, "Yes, move it": icon and menu arrow in the middle of the Combine and the Align button at 100 / 125 / 150 %, light and dark, an odd pixel on the right.
- Changed: css/menus.css (`#btnAlign, #btnCombine` 5 / 5 px, `#btnHatch, #btnShadow` stay 4 / 6); tests/pixels/summary.js (the known exception for `#btnAlign` taken out: it measures 0 now).
- Own choices: Hatch and Shadow stay (7 / 8, 9 / 9, 10 / 11 free px: already the odd pixel on the right; 5 / 5 would put it on the left); the menu arrow's half-covered edge columns not counted as ink, as in the pixel test; the stricter test (the old state now fails for both buttons).
- Tested: measured before / after (free screen px left / right: 6 / 8, 7 / 9, 8 / 11 became 7 / 7, 8 / 8, 10 / 10 at 100 / 125 / 150 %, light, dark, hovered; widths, icons on whole pixels, nothing beside them moved; sheet in the round folder); the full pixel run (the bars' styling): neither button, the other 34 the same as round 126d; the icon test in full: all the same; the mouse test (Align left, Unite by real clicks) on the test server and file:// at 100 / 125 / 150 %. Not: render, Text menu tests (nothing of theirs changed).
- Open: the Image / PDF row's `Fill` button measures 0.5 / 1 / 1.5 screen px right of the middle: move it? (questions-for-david.md)

**Release 1.0.9, 2026-11-23: rounds 126c, 126d, 128 and 128b for the installed app.**
- Agreed: his "Release 1.0.9", right after round 128b.
- Changed: electron/package.json and package-lock.json 1.0.8 to 1.0.9; tag v1.0.9; the release build made tool files only (electron/ unchanged since 1.0.4).
- Own choices: done by the master chat itself.
- Tested: the release build passed, 2 files (3.2 MB); the published package (every one of its 71 files equal to the project but for line ends) opened from file:// without errors. Not tested: the rounds' own tests again (each ran in its round, nothing changed since); the update in an installed app (his try on the work PC).
- Open: none.

**Round 129, 2026-11-23: Even room in the bars' buttons and fields; the No fill sign in the middle at 150 %.**
- Agreed: his rule (the brief): the thing at a box's left and right edge as much free room to it as above and below; the menu arrow three equal spaces; the box sized, the content not nudged; the No fill sign in the middle at 150 %.
- Changed: js/ui-room.js (new, `U.evenRoom`, `ROOM_SEL`: top bar, style bar) from ui-pixels.js `snapNow`; css/menus.css (per-button paddings gone, `--ag` before the arrow), bars.css (Width `A` a square pill); the unit button's units in one cell (ui-refresh.js); ui-icons.js `no-line-centred`; tests/pixels (`AUD.items`, the even room check), tests/app-icons.
- Own choices: a flat thing alone (line sample, dash, arrowhead) stays centred like the arrow; a field keeps its width, its value counts as a 0; a word is placed by under half a pixel where its edges are clear.
- Tested: bars before: 57 PROBLEMs of the new check, now none in the top and style bar (1 px checks: a letter's soft edge, value fields); full pixel run (shared styling): the other 28 problems are the old ones, Settings' "On" did not repeat; icon test all the same; mouse test on the test server and file:// at 100 / 125 / 150 %. Not: render, Text menu tests (not theirs).
- Open: none.

**Round 129b, 2026-11-23: Even room in the tool buttons, menus and panels.**
- Agreed: the brief's second area: the left tool buttons, the menus and panels that open from the bars, the right-click menus, by the rule of round 129.
- Changed: js/ui-room.js (`ROOM_SEL` adds the toolbar and open menus and panels, `ROWS` keep their width; an icon first is moved onto whole pixels exactly), ui-pixels.js (the toolbar's buttons put on whole pixels), css/menus.css (the toolbar centres its buttons); tests/pixels (rows, a submenu's arrow, stacked lines, the pills outside the style bar not measured).
- Own choices: menu rows keep the menu's width and get the room by their padding (the right side only for a shortcut or a submenu's arrow); the toolbar's buttons each as wide as their icon needs (34 to 40 px at 100 %), the bar 4 px wider; the switch pills in menus stay as they are (his question).
- Tested: before: the toolbar, menus, panels and right-click menus failed the check; now none there (1 px checks: letters' soft edges, the Recent list's second lines); full pixel run (shared styling): 66 room problems left, all in the windows (129c), the other 25 old ones (array, conveyor, pipe table, colour picker); icon test all the same; Text menu test (its tiles changed) from file:// and the test server; mouse test on both at 100 / 125 / 150 %. Not: render test.
- Open: should the switch pills in menus and panels follow the rule too (questions-for-david.md)?

**Round 129c, 2026-11-23: Even room in the windows and Settings.**
- Agreed: the brief's third area: the windows (dialogs) and the Settings window, by the rule of round 129.
- Changed: js/ui-room.js (`ROOM_SEL` adds open windows, their own fields `input.num` and the notice's button; the Settings groups are rows), ui-dialogs.js (the notice's button on whole pixels and sized at once), ui-pixels.js (the windows' icons back on whole pixels after); tests/pixels (kind `input`, a word with brackets measured on its base line).
- Own choices: a window's field keeps its width and gets the room on the right, where its value stands; the key caps of the shortcuts window and of tips are labels, not buttons: not sized (measured, 1 px checks).
- Tested: before: 66 room problems in the windows, Settings and the notice; now none (74 checks of 1 px in all screens); full pixel run (shared styling): only the 25 old problems (array, conveyor, pipe table, colour picker); icon test all the same; mouse test (a window's field, OK, a dropdown by its arrow, Settings) on the test server and file:// at 100 / 125 / 150 %. Not: render, Text menu tests (not theirs).
- Open: none new (the switch pills: round 129b).

**Round 129d, 2026-11-24: his answer on the switch pills.**
- Agreed: "Leave pills": the pills of the switches in menus, panels and windows keep filling their grey track; the even room does not size them.
- Changed: docs only: guidelines.md ("Not sized by it"), questions-for-david.md (the pills question gone; the Fill button question of round 128b gone too).
- Own choices: the Fill button question counts as answered by his rule (the box is sized around its content, round 129), done by the master chat itself.
- Tested: nothing (no code, nothing visible changed); `node tests/budgets.js`.
- Open: none.

**Round 130, 2026-11-24: Astra's new Text style icon; even sides for an icon and a word; more room in Text style.**
- Agreed: his words to the round-129 chat: Astra's updated Text style into the app; Text style "2 pixels to the padding all around"; Lock "the same padding on the left side as on the right side".
- Changed: js/drafting-icons.js and tests/icons/fresh-start/astra/ (only Text style from Astra's file); js/ui-room.js (an icon and a word: both sides the word's room; `data-room-min`); index.html (Text style 6); tests/pixels/page-audit.js (checks both).
- Own choices: the even sides for every button with an icon and a word (Snap, Grid, Axes, Measure, Crop, Cut out too), not just Lock (same 5 / 7 px at 100 %); Text style at least 6 px (6 / 8 / 9 at 100 / 125 / 150 %) at its sides and before its arrow; Astra's changed Cut out stays out.
- Tested: icon test (the copy changed): all the same; full pixel run (shared sizing): only the old problems plus switch pills unsteady at 125 % light (a second run: none); mouse test (Lock by its icon and its word, Text style by its edge) on the test server and file:// at 100 / 125 / 150 %. Not: render and Text menu tests (no drawing or text change).
- Open: none.

**Round 131, 2026-11-24: the Helpers button shows the cross; every left-toolbar button one square.**
- Agreed: his report (Cross picked, the button kept the line) and his wish: "the hover box should be the same size for all, like the size of the select and move button".
- Changed: js/ui-panels.js (`showHelperBtn` follows Line / Cross / Snap point), js/ui-icons.js (`ownDrawings`: the No fill sign and `construction-cross-20`), css/menus.css (toolbar buttons square), js/ui-room.js (the toolbar out of `ROOM_SEL`); tests/app-icons; tests/pixels (a new check: the toolbar's buttons one square; fails on round 130).
- Own choices: a 20 px cross in the app's own file (Astra's has only 16; js/drafting-icons.js untouched), its arms in the panel's proportion, its dot as the construction line's; the toolbar 6 px narrower (43 px at 100 %).
- Tested: every tool form (36) at 100 / 125 / 150 %: one size, icon in the middle on whole pixels; mouse test (Cross, Line, Snap point, a cross placed) from file:// and the test server; icon test (new drawing): all the same; full pixel run (the bars): the old problems only, the Callout icon 1 px from the middle at 150 % (a check). Not: render, Text menu tests (not theirs).
- Open: none.

**Round 132, 2026-11-24: Astra's icons on the file buttons; freehand smoothing 2; larger snap point names.**
- Agreed: his words: Astra's icons instead of the words New, Open, Save, Save as; freehand smoothing starts at 2, kept per drawing; the snap point names slightly larger.
- Changed: js/drafting-icons.js and tests/icons/fresh-start/astra/ (only `new`, `open`, `save`, `save-as` and their shared helper `fileDisk`), js/ui-icons.js (`ICON.newDoc` …), js/ui-bars.js, index.html; js/core.js (`smooth` 2 for free); js/render-marks.js (the names 13 px on whole pixels); tests/budgets.js (Astra's icon file, now 1,224 lines, out of the line cap: copied, never split).
- Own choices: 13 px for the names (the bars' text size; 11 before, not 12 as the docs said), on whole screen pixels; the name while snapping the same size in a 24 px box, 6 px above the name; a drawing saved with 5 keeps 5 (a file cannot tell a chosen 5 from the old standard).
- Tested: icon test (the copy changed): all the same, 150 drawings; full pixel run (brief): only the 22 old problems (pipe table, colour picker, Array), none in the top bar or tips; render test; mouse and keys on file:// (100 / 125 / 150 %, light and dark) and the test server: buttons, tips, New / Open / Save / Save as, a named snap point, freehand 2, save and open (70 + 43 checks). Text menu test not (no text change).
- Open: none.

**Round 133, 2026-11-24: the hatch keeps out of text; labels in the middle of their shape's area.**
- Agreed: his two reports (hatch through text; triangle labels too high) and the list he agreed ("Yes, start it"): a gap round every text on a hatch, a quarter of the letter height, always on; a middle label at the area's middle, top and bottom unchanged.
- Changed: new js/text-islands.js (`DT.textIslands`, `DT.hatchIslands`); render-shapes.js `hatchIn`, render.js, io.js (one pass each); core-text.js `DT.labelMid`, `DT.labelAt`; arrange.js `DT.areaMiddle`; tools-textedit.js `DT.editingText`; tests/render/reference.json.
- Own choices: every text on top of a hatch cuts it, other shapes' labels too; the rectangle measured round the letters' ink (at least a capital's top); a free shape's widest part = where a rectangle of the label's proportions fits largest, centred along that arm (a circle put the U's label half outside).
- Tested: render test (drawing and export changed; new reference after the diff: the hatched Tank, the pentagon's label, the Silo's bottom label), Text menu test (the editor's place moved; 197 passed), mouse and keys file:// 100 / 125 / 150 %, test server 100 / 150 % (19 checks each), before / after sheet, speed. Not: pixel test (no bar changed).
- Open: none.

**Round 134, 2026-11-24: the section mark's line ends at the triangle; text edited at its own size; labels the same room to every edge.**
- Agreed: his three reports and the list he agreed: the line from the point to the triangle's outer corner; the typed text exactly the drawn size and place (11 px only when smaller); top / bottom / left / right labels 0.3 font sizes from the letters' ink to each such edge, moved in from round and slanted outlines.
- Changed: height.js (the bar), render-shapes.js; css/menus.css (`#canvas` font-size-adjust none: the cause), render-marks.js `uiPx`; tools-textedit.js (`put`, `baseOf`, turned with the text); core-text.js `DT.labelAt` (`labelPlace`); open-items.md split: docs/known-limitations.md (its hard limit).
- Own choices: the line ends at the corner's drawn tip (0.87 line widths past its path corner); a cloud keeps its wider margin, now the same on all sides; a label too large to fit goes to the middle.
- Tested: render test (new reference after the diff: the Silo label, the -1.20 mark's line), Text menu test (197 passed), mouse and keys 57 checks file:// and test server at 100 / 125 / 150 %, measurements and before / after sheets. Not: pixel test (no bar changed).
- Open: none (the drawing's text is 5.7 % larger on the screen now, its paper size: his look).

**Round 135, 2026-11-24: a zoom field; the number callouts' arrow, remembered per kind.**
- Agreed: his two wishes and the master chat's list: the zoom a `%` field (Enter, Up / Down 1 %, wheel 10 %, around the middle, today's limits, follows the wheel and Fit); Filled / Open / Dot for the two numbers, each kind its own memory per drawing, dot as standard, old callouts unchanged.
- Changed: index.html, css/bars.css, render.js (`DT.ZOOM`, `DT.zoomText`, `DT.zoomPct`), ui-fields.js, ui-refresh.js; callout.js (`DT.callArrow`, `DT.callArrowMemory`, `DT.setCallArrowMemory`, `DT.callArrowUpgrade`), core.js (file version 7, `toolChoices.call.circleHead` / `lineHead`), tools-style-keys.js, ui-panels.js, tools-edit-commands.js; tests/render.
- Own choices: one decimal below 10 %, Shift 10 % / 100 %, the field 92 px for `10583`; a kind change takes the new kind's end; a number's stored end in a file before version 7 is dropped (it drew a dot).
- Tested: full pixel run (the bars): the 22 old problems only, the zoom field one 1 px check at 150 % dark; render test (drawing and format; new reference after the diff: only the two new number callouts); mouse and keys from file:// and the test server at 100 / 125 / 150 % (49 checks each: typing, keys, wheel, scroll-zoom, F, wheel double-click, Fit, limits, Esc; both numbers' ends, memories, a selected one changed, save and open, an older drawing). Not: icon test (no icon moved), Text menu test (no text change).
- Open: none.

**Round 136, 2026-11-24: a presentation window: the clean drawing, live.**
- Agreed: his wish and the master chat's list; then his words: a normal window with a slim bar, the name and Windows' buttons (not full screen); `Present` after `Measure`, the words `Drafting Tool` out of the top bar; his own Astra icon; the window stays with the drawing it was opened for.
- Changed: new js/present.js (`DT.present`); render.js (`drawList`, `DT.drawClean`, a shadow store per window), render-shapes.js (`R.clean`), plan.js (`DT.planSharper`), tabs.js (`has`), index.html, css/bars.css, ui-icons.js; Astra's file (his `mirror-window`); electron/main.js, preload.js (`dtNative.present.front`).
- Own choices: one page draws both windows (nothing copied); in the app maximised on the other screen when there are two, else 80 % in the middle; on another tab the button stays blue and brings it to the front, closing its tab ends it.
- Tested: mouse and keys in Edge, file:// and test server, 100 / 125 / 150 % (36 checks each); headed Edge at 125 % (front, title); the app (21 checks: bar, grab, buttons, light / dark); full pixel run (25 old problems: picker, pipe table, Array), icon test (all the same), render test; speed in the app: 21 fps closed, 24 open (pause 150 ms), 16 without it.
- Open: none.

**Round 137, 2026-11-24: the top bar's groups and gaps; tooltips clear of the toolbar; a 4-digit zoom field.**
- Agreed: his three wishes and the master chat's list; on the proposal his words: Measure and Present each a group of their own; then Astra's grey New, Open, Save, Save as and the new Cut out from his Astra file.
- Changed: index.html, css/bars.css (4 px inside a group, 20 between); ui-tips.js (never over the left toolbar); render.js (`DT.ZOOM_PCT` 1 to 9999, `DT.keepZoom`), tabs.js, backup.js, ui-fields.js; Astra's folder and js/drafting-icons.js.
- Own choices: the gaps 4 / 20 (whole at every scaling, the style bar's spacing); a toolbar button's tip level with it, past its open panel as before; START.md's release list replaced by a pointer to open-items.md (its hard limit).
- Tested: mouse and keys from file:// and the test server at 100 / 125 / 150 % (45 checks each), the desktop app from the project (13), full pixel run (the 25 old problems only) and bars / tips again after the icons, icon test (all the same). Not: render and Text menu tests (no drawing or text change).
- Open: none.

**Round 138, 2026-11-24: labels keep a little more room to the edges; a larger Settings window.**
- Agreed: his two wishes and the master chat's list: the label room 0.4 font sizes (was 0.3) on every form, the middle unchanged; Settings about 750 px with text and controls one size up (14 / 13 px, 28 px); then his words: "something different than 750 if it helps".
- Changed: js/core-text.js (`DT.LABEL_ROOM`, `DT.labelPad`; `DT.labelMid` keeps 0.3 for a free shape's proportions); css/menus.css (`#dlgSettings`); tests/render/reference.json.
- Own choices: 752 px (a multiple of 4: whole screen pixels at 125 %); the category list keeps its 136 px and 28 px rows; the cloud's margin grows by the same 0.1 font size.
- Tested: rooms measured on 12 forms x 9 alignments (before 0.29 to 0.32, after 0.38 to 0.42, middles identical); render test (new reference after the diff: only the Silo's bottom label); Text menu test (197 passed); mouse and keys file:// and test server at 100 / 125 / 150 % (51 checks each, PNG and PDF export); Settings pixel test, 7 screens: no problems; the desktop app from the project (31 checks). Not: full pixel run (no bar changed).
- Open: none.

**Round 139, 2026-11-24: a full installer in every release; the small updates stay.**
- Agreed: his wish ("every newest release also has a installer"; small fast updates stay) and the master chat's four points he agreed: the installer in every release, offered to installed apps only when the app changed; a new install current at once; old copies keep working.
- Changed: .github/workflows/release.yml (the installer and the key in every build; a tool-files release uploads the `.exe` alone, count 3, not "latest"; notes that say how to install), .github/release-kind.js (output `app`); electron/updater.js (a comment only).
- Own choices: the "latest" mark stays on app releases (electron-updater and every older copy read only it; moving it would send every copy 120 MB); no `latest.yml` in tool-files releases; the app path keeps electron-builder's own upload.
- Tested: workflow dry run of every step, both kinds (assets, count, latest flag, notes, key never printed); release-kind.js against the real list and fake ones; the real updater with electron-updater against a local stand-in, both release shapes, apps 1.0.4 / 1.0.12 / 1.0.13 / 1.0.14 (6 runs); a test installer 1.0.13 installed, started, uninstalled. Not: a real release (only on his word); no pixel test (nothing visible).
- Open: none.

**Round 140, 2026-11-24: the presented drawing's tab marked red; Present blue only there, a click switches it.**
- Agreed: his words (a red line under the shared drawing's tab name; the button not blue on other tabs) and the master chat's additions he accepted: the tip "Shown in the presentation window", a click on another tab switches the same window.
- Changed: js/present.js (`DT.present.tab()`, `mark`), js/tabs.js (`.presented`, `.pres`, the tip), css/bars.css; electron/ unchanged.
- Own choices: the line 2 px (`--g2`), 4 px above the tab's foot, from 12 px to `--g6` before the ×; the icons' red (`--icon-red`); a switch also brings the window to the front, as a click on its own tab does.
- Tested: full pixel run (the bars changed: 28 problems, all in the old places: colour picker, pipe table, Array; none in the bars or tab row); mouse and keys in Edge, file:// and test server, 100 / 125 / 150 % (20 checks each: open, switch, Present on another tab keeps place and size, tip, Esc, close tab, its close); the app from the project at 150 % (11); the red line measured on 24 screen images. Not: render, icon, Text menu tests (no drawing, icon or text change).
- Open: none.

**Round 141, 2026-11-24: Astra's Present icons; the presented tab's red icon fades in and out.**
- Agreed: his pick D (the Present icon red before the tab's name, fading full to 20 % and back, 2.4 s) and Astra's new pair for the button and the tab; then his words to this chat: keep this fade, and the bar's name in the presentation window evenly placed.
- Changed: Astra's folder (`present`, `presenting`, no `mirror-window`) and js/drafting-icons.js; js/tabs.js, css/bars.css (`presFade`), css/menus.css, js/ui-pixels.js, js/ui-icons.js; js/present.js (`placeName`); electron/ unchanged.
- Own choices: the name 6 px after the icon (the tab's own gap); 2.4 s for there and back, in step with the clock; the bar's name 11 / 14 / 17 screen px from the left, as from the top.
- Tested: mouse and keys in Edge, file:// and test server, 100 / 125 / 150 % (160 of 162 passed; 2 fail at 150 %, the window's picture after a tab switch, the same in the last commit); the app from the project at 150 % (13); full pixel run (the 28 old problems only); icon test (all the same); speed in the app (no slowdown); sheets measured. Not: render and Text menu tests (no drawing or text change).
- Open: the bar's name in the middle of the bar's width instead of at its left? (questions-for-david.md)

**Round 142, 2026-11-24: a calmer Settings window: taller, more room; Windows' buttons as high as the bars.**
- Agreed: his brief (Settings about 600 px high on every page, less crowded, by spacing); then his words to this chat: the presentation window's "slight edge below the controls ... so it's all in one line".
- Changed: css/menus.css (`#dlgSettings`), js/settings.js (`fitSize`); index.html (`data-framed`), css/bars.css (the tab row), js/present.js (`barPx`); electron/ unchanged.
- Own choices: 752 x 600 with one rhythm (24 / 32 / 16 / 4 / 8); the extra pixel above the tabs and below the bar's name; the main window's tab row fixed too (the same cause).
- Tested: mouse and keys in Edge, file:// and test server, 100 / 125 / 150 % (28 each); the app from the project (Settings 11; both windows' buttons on screen images at 150 %, maximised and not, light and dark); Settings pixel test, 7 screens: no problems. Not: render, Text menu, icon tests (no drawing, text or icon change); the frame at 100 / 125 % (this PC runs 150 %).
- Open: none.

**Round 142b, 2026-11-24: the presentation bar's name black and evenly placed; one bar height for every scaling.**
- Agreed: his words via the master chat: the name stays at the left, not grey but black, the same room above, below and to its left; then to this chat: "just give it a height that works on every scaling".
- Changed: js/present.js (the bar 32 px and one screen pixel always, under the buttons too; `--text-strong`; `placeName` by an H's ink and the measured base line); index.html (a comment); docs/questions-for-david.md (round 141's question answered).
- Own choices: the taller size (33 / 41 / 49), as smaller ones would need an installer and keep the flip; `--text-strong`, the open tab's name colour; the base line measured in the bar.
- Tested: the name measured in Edge at 100 / 125 / 150 %, light and dark, 5 names (12 / 15 / 18 on all three sides); the app at 150 %, maximised and not (bar, buttons, name). Not: a hovered window button maximised (needs the real mouse); the pixel, render, Text menu and icon tests (none of their screens changed).
- Open: none.

**Round 143, 2026-11-24: the colour picker's Recent row in line with the fields, 8 swatches.**
- Agreed: his brief (the Recent squares moved right to end where the boxes above end, one more square, not crowded); then his words: every colour picker the same.
- Changed: css/panels.css (`.cpRecent`: the row 240 px, the squares at its right, 8 columns), js/colorpick.js (`RECENT_N` 8).
- Own choices: the word "Recent" stays at the left; the row fixed at 240 px so the last square ends on the fields at 125 % too (the inside is 240.4 px).
- Tested: measured at 100 / 125 / 150 %, light and dark (before 12 px short, now on the fields' edge, 16 px after the word); pixel test pickHex, pickRgb, pickLch: no problems; mouse and keys file:// and test server, 100 / 125 / 150 % (72 checks: Line and Fill wheels, Edit colour..., the ninth drops the oldest, a click and its ring); the app from the project at 150 % (12). Not: render, Text menu, icon tests (no drawing, text or icon change).
- Open: none.

**Round 144, 2026-11-24: Astra's Zero point; snap points sized in the drawing.**
- Agreed: his brief (Astra's redrawn Zero point; snap points never grow over the drawing when zooming out); then on three pictures: the mark 150 to 200 mm across so a DN250 pipe drawn from it is wider, very small dots far out, names hidden below 9 px and (my suggestion, his yes) never above 13 px.
- Changed: Astra's folder and js/drafting-icons.js (`zero-point`); js/core-geom.js (`DT.snapLook`, `SNAP_MARK_REAL`, `SNAP_NAME_*`, `SNAP_RING_MIN`, `SNAP_DOT`, `UI_CAP`; `SNAP_R` gone), js/render-marks.js (mark, dot, name, hint box); electron/ unchanged.
- Own choices: 200 mm with the arms (the ring 150 mm); under 10 px a dot, at least 2 px, on whole screen pixels; the name's white edge 2 to 3 px.
- Tested: icon test (all the same); pixel test `bars`, 100 / 125 / 150 %, light and dark (no problems); render test (exports unchanged); mouse and keys, file:// and test server, 100 / 125 / 150 % (174 checks); the app from the project at 150 % (29). Not: Text menu test (no text styling).
- Open: none.

**Round 144b, 2026-11-24: Astra's new Rotate by reference; New, Open, Save, Save as one width.**
- Agreed: his words to this chat: Astra's redrawn Rotate by reference (her file of 22:06) into the app; every top-bar button at least as wide as high; New, Open, Save, Save as "the same width, so they just look uniform".
- Changed: Astra's folder and js/drafting-icons.js (`rotate-by-reference`); index.html (`data-room-group="files"`), js/ui-room.js (`evenRoom`: a group as wide as its widest); tests/pixels page-audit.js, summary.js (the group: one width).
- Own choices: the group's extra room split on both sides like the square rule (an odd pixel on the right); Undo and Redo measured, not changed.
- Tested: every top-bar button measured at 100 / 125 / 150 % in Edge and the app (none narrower than high; Undo / Redo 24 / 30 / 36 square); the four 28 / 34 / 42 wide, light and dark; icon test (all the same); pixel test `bars` (no problems; a widened Open fails it). Not: render, Text menu (no drawing or text change).
- Open: none.

**Round 145, 2026-12-09: a click on the blue Present button ends the presentation.**
- Agreed: his brief ("end it from the app by simply clicking the button"): on the presented tab the click closes the window as Esc does; elsewhere it still switches; the blue button's tip "Stop presenting".
- Changed: js/present.js (`open`, `mark`: the tip and label), js/ui-tips.js (focus lost: the clicked control's tip comes back); electron/ unchanged.
- Own choices: the tip fix in ui-tips.js (in the app the opened window took the focus and the blue button showed no tip); the window opens again where it starts, as before (its place was never kept).
- Tested: mouse and keys in Edge, file:// and test server, 100 / 125 / 150 % (184 of 186; 2 fail at 150 %, the window's picture after a tab switch, known since round 141); the app from the project at 150 % (21 of 21). Not: pixel, render, Text menu, icon tests (only a tip's text changed).
- Open: none.
