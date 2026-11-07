# Instructions for AI assistants

Read `docs/START.md` completely before changing anything. It says what the app is, how the user wants
to work, the rules, the current state, and has a map with three columns for every kind of task: what to
read, what to check, where to document. `README.md` is the user manual.

The essentials (each rule's home is linked; the home has the details):
- The user (David) is not a programmer. Agree in plain language on what a change should do, then
  build it, test it yourself in a browser with real mouse and keys (test server and `file://`), and hand
  over a version he can test. Do not explain code.
- Plain JavaScript, no build step, no modules: the app must keep working when `index.html` is opened
  by double-click (`file://`). After every finished change in the drawing call `DT.commit()`.
  Home: `docs/code.md`, "Rules".
- Everything visible must be sharp and centred at Windows scaling 100 %, 125 % and 150 %, light and dark
  (sizes in multiples of 4 px, controls 24 px high, every pill evenly inside its grey track).
  Home: `docs/design/guidelines.md`, "Sharp at every scaling". When he reports that something looks off:
  measure, fix the cause everywhere, extend the test ("When something looks off again" there).
- Which tests to run (his rule: "it needs to be logical"): always the change itself; nothing visible changed,
  no pixel test; something visible changed, the pixel test only for those screens; the bars or shared
  styling changed, the full run; text styling or the Text menu, the Text menu test; drawing, rendering, the file
  format or export, the render test (`node tests/render/run.js`); code moved or restructured, all three tests
  unchanged. Home: `docs/testing.md`, "Which tests to run"; the START.md map says what each kind of change needs.
- Every number field follows `docs/design/fields.md`; every icon or pointer `docs/design/icons.md`.
- When a round is done: update the files the map's Document column names (the manual, the feature file,
  `docs/open-items.md`, "Current state" in `docs/START.md`, a history entry at the end of the newest file in
  `docs/history/`), commit, push to GitHub (`origin`, branch `main`), then the end report below.
- Never commit `.dtool` drawings or exported plans; they can contain customer data.
- If the disk is full, stop and say so.
- Clean up (home: `docs/testing.md`, "Cleaning up"): everything a session makes goes into one folder
  `C:\Users\David Grbic\AppData\Local\Temp\claude\drafting-tool-rounds\round-NN\`, nothing anywhere else;
  its own headless browser profiles it deletes itself before it reports, always; the report ends with the
  question "Should I clean up?" (yes deletes that round's folder and the folders of earlier rounds); never
  touched: his drawings, the project folder, any other folder under `Temp\claude`, other sessions' folders.
- The end report to David, under 20 lines: what changed; the commit hash; which tests ran and why; which
  did not; the session's own choices; questions for David; then "Should I clean up?".
