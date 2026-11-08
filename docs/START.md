# Drafting Tool: start here

Read this file completely at the start of every session. Then read only what the [map](#map-read-check-document) names
for your task. [README.md](../README.md) is David's user manual.

## What the app is

A browser app for rough, scaled layout sketches of biogas plants on top of PDF plans: import a plan, set its scale, draw
shapes, lines, text, dimensions, pipes, conveyors and callouts in real units, save the drawing (`.dtool`), export PNG or PDF.
Later also process flow diagrams.

- Local folder: `C:\Users\David Grbic\Coding\Programs\drafting-tool`; GitHub (private): https://github.com/RoboDave21/drafting-tool, branch `main`.
- Run it: double-click `index.html` (Edge or Chrome). No installation, no build step. `Setup.cmd` (once per PC) lets Windows
  open `.dtool` files and Greenshot send screenshots to the tool ([features/files-export.md](features/files-export.md)).
- For automated testing serve the folder: `python -m http.server 8765` (`.claude/launch.json` does this) and open
  `http://localhost:8765`; and always test from `file://` too.

## Working with David

David Grbic works in the biogas plant business. He is **not a programmer**.

- **Process:** first agree in plain language what a change should do (a short list of behaviour; ask only the decisions that
  are really his), then build it, test it yourself in a browser with real mouse and keys, and hand over a version he can
  test. Do not explain implementation steps. Say plainly what was tested and what was not. Short, non-technical answers.
- **UI preferences he stated:** styling must be one click (his complaint about PowerPoint: colours, widths and shapes hidden
  in separate menus); keep the bars compact: rarely used or tool-specific options go into a small pop-up next to their tool,
  shown on hover only (panels that stay open while drawing distract him); one own colour, not a growing list; he especially
  likes **Copy style**; Align and Combine are small menus behind buttons; Snap and Grid are toggles in the top bar;
  everything sharp and centred at every Windows scaling ("it should just look right").
- **How he uses it:** real biogas plans, often A0 at 1:400 with many lines; he pans and zooms all the time, so speed matters.
- He writes in English, sometimes quickly with typos. The interface language is English.

## Rules every change must follow

Each rule has one home; the others only point to it.

- **Plain JavaScript, no build step, no modules**, no `fetch` of local files, no Web Workers: the app must keep working from
  `file://`. After every finished change call `DT.commit()`; styling through `apply(patch)`; shown values through
  `DT.drawnStyle`; `DT.drawShape` for the screen and the export alike. Home: [code.md](code.md), "Rules".
- **Interface colours are tokens** at the top of `css/style.css`, light and dark; **icons** are drawn on the grid they are
  shown at, 1 px lines. Homes: [design/guidelines.md](design/guidelines.md) and [design/icons.md](design/icons.md).
- **Sharp at every scaling** (his rule): everything visible sharp, aligned and centred at Windows 100 / 125 / 150 %, light and
  dark: sizes in multiples of 4 px, controls 24 px high, every pill evenly inside its grey track.
  Home: [design/guidelines.md](design/guidelines.md), "Sharp at every scaling".
- **Every number field** follows [design/fields.md](design/fields.md) (fixed width, the unit inside, the steps of its kind,
  Enter / Tab / Esc, limits, greyed never hidden) and goes into its inventory.
- **One consistent design:** the soft menu look, hover panels that close only when the mouse leaves (one at a time), greyed
  not hidden, buttons that never change place. Home: [design/guidelines.md](design/guidelines.md).
- **Which tests to run** (his rule: "it needs to be logical"): always the change itself with real mouse and keys, the pixel
  test only for what changed on the screen. Home: [testing.md](testing.md), "Which tests to run"; the map below says what
  each kind of change needs.
- **Never commit `.dtool` drawings or exported plans** (PDF / PNG): customer data.
- **Clean up after yourself:** one folder per round under `Temp\claude\drafting-tool-rounds\`, headless profiles deleted,
  the report ends with "Should I clean up?". Home: [testing.md](testing.md), "Cleaning up".
- **When a round is done:** update the files the map's Document column names, then commit and push to GitHub (`origin`,
  branch `main`), then the fixed end report ([AGENTS.md](../AGENTS.md)).

## Where to write what

The manual [README.md](../README.md) says what the user sees and how to use it. The feature file says what is true now, in
a few lines, with the reason in its Decisions table. The history entry holds the full story: agreed, built, the AI's own
choices, what was tested and why, what was not. [open-items.md](open-items.md) holds only the questions for David and the
agreed plan. [design/fields.md](design/fields.md) gets every field, [design/icons.md](design/icons.md) every icon or
pointer, [architecture.md](architecture.md) every shared system and every tool's capabilities. Nothing is written twice.

**Size budgets:** this file at most about 3,000 tokens (12,000 characters), each feature file 8,000 tokens (32,000
characters), [open-items.md](open-items.md) 5,000 tokens (20,000 characters). Rounds are told in the history, never retold
here or in a feature file. A session that makes a file grow past its budget moves text into the history instead.

## Current state (2026-11-08)

- Rounds 1 to 83 are built and pushed. The latest change the user sees is round 83: every tip is the app's own, the
  shortcut as key caps ([design/guidelines.md](design/guidelines.md), "Tooltips"). Round 82: pipes get `Show label`. Round 81: every
  picture and PDF page is a **Plan or an Object**, right-click `Use as plan` / `Use as object`
  ([features/images-pdf.md](features/images-pdf.md)). Round 80: freehand Join, Continue, Reverse, Resize with two points,
  a typed radius. Round 79: the live preview for every one-click change.
  Round 77: what each tool offers next is kept **in each drawing** ([architecture.md](architecture.md), "Where a tool
  remembers something"). Round 76: hatches twice as large (file version 6). Round 75: text and lines **Auto**.
  Round 68 restructured these notes; round 69 added the render test `tests/render/`; round 70
  split `js/ui.js` into `ui.js` and `ui-*.js` ([code.md](code.md) "Files"); round 71 audited the
  architecture: [architecture.md](architecture.md) holds the shared systems, the capability matrix of the tools and the
  checklist for new work; round 73 moved the stateless parts of `js/tools.js` into `tools-*.js`.
- **Feedback conversation, 2026-11-07** (round 72): he answered every open question; what he confirmed is in
  the Decisions tables, what he changed is the plan. Nothing waits for his feedback.
- **Planned next** (agreed, in this order): the template library, layers, process flow diagrams; later an
  Electron app. Details: [open-items.md](open-items.md), "Planned next".
- What every round changed: [history/index.md](history/index.md).

## Map: read, check, document

| If your task touches … | Read | Check | Document |
|---|---|---|---|
| anything at all | this file; [code.md](code.md) when the code structure matters; [testing.md](testing.md) | the change itself with real mouse and keys, on the test server and from `file://`; save and open | the history entry (always); the manual when the user sees it |
| behaviour or data only (saving, opening, behind the UI) | the feature file of the topic; [features/files-export.md](features/files-export.md) for the file format | as above; **no pixel test** | the feature file; the history entry |
| a control, menu, panel or dialog | the feature file; [design/guidelines.md](design/guidelines.md) | plus `node tests/pixels/audit.js 1,1.25,1.5 light,dark <screens>` for those screens only (a new screen added to the test first); a review against the guidelines: soft look, greyed not hidden, pills even in their track, 24 px controls, multiples of 4 px | the feature file; a new look rule in the guidelines |
| a new icon or mouse pointer | [design/icons.md](design/icons.md) | plus the icon rules: 1 px lines on the pixel grid, drawn at the size it is shown, compared next to its neighbours; the pixel test for its screen | [design/icons.md](design/icons.md) (every icon and pointer) |
| a new or changed number field | [design/fields.md](design/fields.md) | plus the field rule and its inventory; the pixel test for its screen | the inventory in [design/fields.md](design/fields.md) |
| text styling, the Text menu, or a new kind of object with text | [features/style.md](features/style.md) | plus `node tests/text-menu/run.js` (a new kind of object: add it to the script) | [features/style.md](features/style.md) |
| drawing, rendering, the file format, export | [features/drawing-tools.md](features/drawing-tools.md), [features/files-export.md](features/files-export.md), [code.md](code.md) "Data model" | plus the **render test** `node tests/render/run.js` (every kind of object rendered, saved and reopened, compared pixel by pixel, the PDF against the PNG; an agreed look change: `--update` after looking at the diff); a format change gets its conversion in `DT.migrate` | the data model in [code.md](code.md); the feature file |
| code moved or restructured (files split, functions moved, no behaviour change) | [code.md](code.md); [architecture.md](architecture.md) and the round 71 history entry (how tools.js should be split further: step B) | the render test, the **full** pixel test and the Text menu test must all pass unchanged | the file table in [code.md](code.md) |
| the bars, CSS tokens, fonts, icons in general, shared styling | [design/guidelines.md](design/guidelines.md), [design/icons.md](design/icons.md) | the **full** `node tests/pixels/audit.js` | [design/guidelines.md](design/guidelines.md) |
| a new tool, a new capability of a tool, or anything several tools share | [architecture.md](architecture.md) (the shared systems, the matrix, the checklist); ask David the sibling question there before building | the shared systems it must use (no second copy) | the matrix and the shared-systems table in [architecture.md](architecture.md) |
| shapes, lines, polylines, freehand, pipes, conveyors, text, callouts, dimensions, measuring, construction lines, clouds, typed sizes | [features/drawing-tools.md](features/drawing-tools.md) | as the rows above say | the same file; a new tool: the recipe in [code.md](code.md) |
| Cut, Extend, Offset, Edit points, middle grips, order, mirror, Lock, groups, Align, Combine, Array, Rotate by reference, Resize | [features/modify.md](features/modify.md) | | the same file |
| the style bar, line / fill / width / dashes / ends, arrowheads, shadows, hatches, palettes, the colour picker, tool styles, Copy style | [features/style.md](features/style.md) | | the same file |
| pictures and PDF pages (Plan or Object), import and plan scale, crop, background, lines, fill inside, fade, plan sharpness | [features/images-pdf.md](features/images-pdf.md) | | the same file |
| snapping, the grid, snap points, the extension guide, the direction guides | [features/snapping.md](features/snapping.md) | | the same file |
| save / open, PNG / PDF export, tabs, crash backup, reload, Windows double-click and Greenshot | [features/files-export.md](features/files-export.md) | | the same file |
| the top bar, coordinates, dialogs, the right-click menu, Space = repeat, the clipboard, keys, the Keyboard shortcuts window | [features/ui-bars-keys.md](features/ui-bars-keys.md) | a new shortcut: a row in `js/help.js` | the same file |
| why something was done the way it was | [history/index.md](history/index.md) | | |
| what waits for his feedback, what is planned | [open-items.md](open-items.md), [questions-for-david.md](questions-for-david.md) | | [open-items.md](open-items.md) |
