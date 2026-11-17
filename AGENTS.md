# Instructions for AI assistants

Read `docs/START.md` completely before changing anything (the app, how David works, the current state, the map: per
kind of task what to read, check and document). `README.md` is the user manual.

- David is not a programmer. Agree in plain language what a change should do, build it, test it yourself in a browser
  with real mouse and keys (test server and `file://`), hand over a version he can test. Do not explain code.
- Plain JavaScript, no build step, no modules: `index.html` must work by double-click (`file://`). After every finished
  change in the drawing call `DT.commit()`. Home: `docs/code.md`, "Rules".
- Everything visible sharp and centred at Windows scaling 100, 125 and 150 %, light and dark (sizes in multiples of 4 px,
  controls 24 px high, every pill evenly inside its grey track). Home: `docs/design/sharp.md`. When he reports that something looks off: measure, fix the cause everywhere, extend the test.
- Every number field follows `docs/design/fields.md`; every icon `docs/design/icons.md`, every mouse pointer
  `docs/design/pointers.md`.
- Which tests (his rule: "it needs to be logical"): always the change itself; nothing visible changed, no pixel test;
  something visible, the pixel test for those screens only; the bars or shared styling, the full run; text styling or the
  Text menu, the Text menu test; drawing, rendering, file format or export, `node tests/render/run.js`; code moved, all
  three unchanged. Home: `docs/testing.md`, "Which tests to run".
- Fewer steps: read the files the map names in one command; make small edits to a file in one script.
  Never read every file under `docs/`, never a closed history file (only grep one where the map sends you), never
  the whole manual: README.md's contents name the topic's file in `docs/manual/`; grep its heading
  (`grep -n "^\*\*" <file>`), read only that part.
- Never commit `.dtool` drawings or exported plans (customer data). If the disk is full, stop and say so.
- Clean up (home: `docs/testing.md`, "Cleaning up"): everything a session makes goes into
  `C:\Users\David Grbic\AppData\Local\Temp\claude\drafting-tool-rounds\round-NN\`, nothing elsewhere; delete your own
  headless browser profiles before reporting, always; never touch his drawings, the project folder, any other folder
  under `Temp\claude`, other sessions' folders.

## When a round is done

1. Update exactly four places: the manual (`docs/manual/`, what the user sees), the topic's feature file,
   `docs/open-items.md` (and "Current state": START.md, `recent-rounds.md`), one history entry at the end of
   the newest file in `docs/history/`. Nothing else carries history: feature, design and code docs describe the present
   only, no round chains, no "since round NN" stories.
2. The history entry: at most 12 lines and 1,500 characters, these five bullets and nothing else (no lists of function
   names, no step lists, no "Sizes" lines); a small follow-up (91b) gets its own entry in the same form:
   ```
   **Round NN, YYYY-MM-DD: title.**
   - Agreed: what David agreed, one or two lines (or "his brief").
   - Changed: the files and new shared names, one or two lines (details live in code.md / architecture.md).
   - Own choices: the decisions the session made itself, one line each, at most three.
   - Tested: which tests ran and why (the rule in testing.md); not tested: what and why.
   - Open: questions for David (also in questions-for-david.md), or "none".
   ```
3. Run `node tests/budgets.js`. Over a soft limit: fine, name it in the report; over a hard limit: split by topic
   first. Never cut content to meet a budget.
4. Commit, push to GitHub (`origin main`).
5. The end report to David, under 20 lines: what changed; the commit hash; which tests ran and why, which did not;
   "Needs a split soon: … / Over hard limit: …"; the session's own choices; questions for David; then
   "Should I clean up?" (yes deletes the folders of this and earlier rounds).
