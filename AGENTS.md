# Instructions for AI assistants

Read `docs/START.md` completely before changing anything. It says what the app is, how the user wants
to work, the rules, the current state, and has a map of the other notes. Then read the files the map
names for your task, and `docs/design/guidelines.md` and `docs/design/icons.md` for anything visible.
`README.md` is the user manual.

The essentials:
- The user (David) is not a programmer. Agree in plain language on what a change should do, then
  build it, test it yourself in a browser, and hand over a version he can test. Do not explain code.
- Plain JavaScript, no build step, no modules. The app must keep working when `index.html` is opened
  by double-click (`file://`).
- After every finished change in the drawing call `DT.commit()` (undo step and redraw).
- Everything visible must be sharp and centred at Windows scaling 100 %, 125 % and 150 %, light and dark: follow
  "Sharp at every scaling" in `docs/design/guidelines.md` (sizes in multiples of 4 px, controls 24 px high); every pill must sit
  evenly inside its grey track (the same gap to the track's edge on all four sides, round 52b). When he reports that something
  visible looks off: "When something looks off again" in `docs/design/guidelines.md` (measure, fix the cause everywhere,
  extend the test).
- Which tests to run (round 62, his rule: "it needs to be logical"; details in `docs/testing.md`, "Which tests to run"):
  - always test the change itself in a browser with real mouse and keys (test server and `file://`);
  - **nothing visible changed** (only behaviour, data or saving behind the UI): **no pixel test**;
  - **something visible changed**: the pixel test **only for the screens that changed**
    (`node tests/pixels/audit.js 1,1.25,1.5 light,dark <screens>`); a new menu, panel or dialog gets added to the test first;
  - **the bars or shared styling changed** (CSS tokens, spacing, fonts, icons in general): the **full run** (`node tests/pixels/audit.js`);
  - **the Text menu test** (`node tests/text-menu/run.js`) only when text styling or the Text menu is touched;
  - judge exceptions sensibly, and say in the report and the history entry which tests ran and why (and which did not).
- Every number field (new or changed) follows `docs/design/fields.md` (round 54): fixed width in multiples of 4 px for its longest
  standard value, the unit inside, the steps of its kind (the wheel rough, Up / Down fine, Shift bigger), Enter / Tab / Esc, limits,
  greyed never hidden; add it to the inventory there.
- When a round of changes is done: update `README.md` (manual), the matching files under
  `docs/features/` and `docs/design/`, `docs/open-items.md`, the "Current state" part of
  `docs/START.md`, and add a history entry at the end of the newest file in `docs/history/`; then
  commit, and push to GitHub (`origin`, branch `main`).
- Never commit `.dtool` drawings or exported plans; they can contain customer data.
