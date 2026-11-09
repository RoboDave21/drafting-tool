# Drafting Tool: start here

Read this file completely at the start of every session. Then read only what the [map](#map-read-check-document) names
for your task. [README.md](../README.md) is David's user manual.

## What the app is

A browser app for rough, scaled layout sketches of biogas plants on top of PDF plans: import a plan, set its scale, draw
shapes, lines, text, dimensions, pipes, conveyors and callouts in real units, save the drawing (`.dtool`), export PNG or PDF.
Later also process flow diagrams.

- Local folder: `C:\Users\David Grbic\Coding\Programs\drafting-tool`; GitHub (private): https://github.com/RoboDave21/drafting-tool, branch `main`.
- Run it: double-click `index.html` (Edge or Chrome). No installation, no build step. Also a desktop app (`electron/`,
  [features/windows-desktop.md](features/windows-desktop.md)).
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

The essentials are in [AGENTS.md](../AGENTS.md) (loaded automatically). Each rule has one home; elsewhere only a pointer.

- Code (plain JavaScript, `file://`, `DT.commit()`, `apply(patch)`, `DT.drawnStyle`, `DT.drawShape`): [code.md](code.md), "Rules".
- Sharp at every scaling: [design/sharp.md](design/sharp.md). The colour tokens, one consistent design (soft menus,
  hover panels that close when the mouse leaves, greyed not hidden, buttons that never move): [design/guidelines.md](design/guidelines.md). Icons and pointers:
  [design/icons.md](design/icons.md). Number fields: [design/fields.md](design/fields.md) and its inventory.
- Which tests to run, cleaning up and the round folder, Git (never commit `.dtool` drawings or exported plans: customer
  data): [testing.md](testing.md).
- What to document, the history entry, the size budgets, the end report: [AGENTS.md](../AGENTS.md), "When a round is
  done"; the budget script `node tests/budgets.js`: [testing.md](testing.md), "Size budgets".

## Where to write what

The four places of [AGENTS.md](../AGENTS.md): the manual [README.md](../README.md) says what the user sees and how to use
it; the feature file what is true now, in a few lines, with the reason in its Decisions table;
[open-items.md](open-items.md) only the questions for David and the agreed plan; the history entry the round in short.
Besides: [design/fields.md](design/fields.md) every field, [design/icons.md](design/icons.md) every icon or pointer,
[architecture.md](architecture.md) every shared system and every tool's capabilities. Nothing is written twice.

## Current state (2026-11-09)

- Rounds 1 to 111 are built and pushed. Round 91 (the process round): the documentation rule, the short history entry and
  the size budgets in [AGENTS.md](../AGENTS.md), checked by `node tests/budgets.js`; every rule in one home. Round 104:
  docs have a soft and a hard limit, files grow by splitting, never by cutting ([testing.md](testing.md), "Size budgets").
- Rounds 92 to 98, the clean-up: every doc in the present tense; `tools.js`, `core.js`, `style.css`, `render.js` split
  as pure moves (the analysis: [history/round-95-analysis.md](history/round-95-analysis.md); the files: [code.md](code.md)).
- Recent: round 110, X / Y / W / H fit `-12345.6 mm`, every direction shows 0 to 359.9, a field works out only what it shows ([design/fields.md](design/fields.md)); rounds 103, 105, 108 and 111, the desktop app, its updates, its own files and frame; the old helper removed (rows in
  [features/windows-desktop.md](features/windows-desktop.md)); round 102, the pipe, freehand and opacity icons redrawn sharp, the second row reads Position, then Size ([design/icons.md](design/icons.md)); round 101, a short press is a click in every two-click tool, new drawings start the screw motor at the start ([features/drawing-tools.md](features/drawing-tools.md)); round 100, every tooltip judged one by one, never over a panel ([design/guidelines.md](design/guidelines.md)); round 99, the chosen colour square's ring blue ([features/style.md](features/style.md)); round 90b, tabs moved by dragging; round 90, Width 0.25 to 4 mm, text up to 24 mm; round 89, his own Auto sizes
  in the plant and the text size per tool ([features/style.md](features/style.md)); round 87, one shared motion system;
  round 84, the left toolbar only makes, the top bars change ([design/guidelines.md](design/guidelines.md)); round 81,
  every picture and PDF page is a Plan or an Object ([features/images-pdf.md](features/images-pdf.md)); rounds 69 to 73,
  the render test, the code split into files, [architecture.md](architecture.md).
- Feedback conversation, 2026-11-07 (round 72): every open question answered; nothing waits for his feedback.
- **Done:** the desktop app (Electron) E1 to E3 (rounds 103, 105, 106, 108); not released yet: the next release is a full
  installer, only when David says "Release it" ([open-items.md](open-items.md)). **Planned next:** the template library,
  layers, process flow diagrams.
- What every round changed: [history/index.md](history/index.md); only its newest file is read.

## Map: read, check, document

| If your task touches … | Read | Check | Document |
|---|---|---|---|
| anything at all | this file; [code.md](code.md) when the code structure matters; [testing.md](testing.md); of the manual only the topic's part, never all (AGENTS.md, "Fewer steps") | the change itself with real mouse and keys, on the test server and from `file://`; save and open; `node tests/budgets.js` before committing | the four places ([AGENTS.md](../AGENTS.md)): the history entry always, the manual when the user sees it |
| behaviour or data only (saving, opening, behind the UI) | the feature file of the topic; [data-model.md](data-model.md) for the file format | as above; **no pixel test** | the feature file; the history entry |
| a control, menu, panel or dialog | the feature file; [design/guidelines.md](design/guidelines.md), [design/sharp.md](design/sharp.md) | plus `node tests/pixels/audit.js 1,1.25,1.5 light,dark <screens>` for those screens only (a new screen added to the test first); a review against the guidelines: soft look, greyed not hidden, pills even in their track, 24 px controls, multiples of 4 px | the feature file; a new look rule in the guidelines |
| a new icon or mouse pointer | [design/icons.md](design/icons.md) | plus the icon rules: 1 px lines on the pixel grid, drawn at the size it is shown, compared next to its neighbours; the pixel test for its screen | [design/icons.md](design/icons.md) (every icon and pointer) |
| a new or changed number field | [design/fields.md](design/fields.md) | plus the field rule and its inventory; the pixel test for its screen | the inventory in [design/fields.md](design/fields.md) |
| text styling, the Text menu, or a new kind of object with text | [features/style.md](features/style.md) | plus `node tests/text-menu/run.js` (a new kind of object: add it to the script) | [features/style.md](features/style.md) |
| drawing, rendering, the file format, export | [features/drawing-tools.md](features/drawing-tools.md), [features/files-export.md](features/files-export.md), [data-model.md](data-model.md) | plus the **render test** `node tests/render/run.js` (every kind of object rendered, saved and reopened, compared pixel by pixel, the PDF against the PNG; an agreed look change: `--update` after looking at the diff); a format change gets its conversion in `DT.migrate` | [data-model.md](data-model.md); the feature file |
| code moved or restructured (files split, functions moved, no behaviour change) | [code.md](code.md); [architecture.md](architecture.md) and the round 71 entry in [history/rounds-68-90.md](history/rounds-68-90.md) (grep it; how tools.js should be split further: step B) | the render test, the **full** pixel test and the Text menu test must all pass unchanged | the file table in [code.md](code.md) |
| the bars, CSS tokens, fonts, icons in general, shared styling | [design/guidelines.md](design/guidelines.md), [design/sharp.md](design/sharp.md), [design/icons.md](design/icons.md) | the **full** `node tests/pixels/audit.js` | [design/guidelines.md](design/guidelines.md) |
| a new tool, a new capability of a tool, or anything several tools share | [architecture.md](architecture.md) (the shared systems, the matrix, the checklist); ask David the sibling question there before building | the shared systems it must use (no second copy) | the matrix and the shared-systems table in [architecture.md](architecture.md) |
| shapes, lines, polylines, freehand, pipes, conveyors, text, callouts, dimensions, measuring, construction lines, clouds, typed sizes | [features/drawing-tools.md](features/drawing-tools.md) | as the rows above say | the same file; a new tool: the recipe in [code.md](code.md) |
| Cut, Extend, Offset, Edit points, middle grips, order, mirror, Lock, groups, Align, Combine, Array, Rotate by reference, Resize | [features/modify.md](features/modify.md) | | the same file |
| the style bar, line / fill / width / dashes / ends, arrowheads, shadows, hatches, palettes, the colour picker, tool styles, Copy style | [features/style.md](features/style.md) | | the same file |
| pictures and PDF pages (Plan or Object), import and plan scale, crop, background, lines, fill inside, fade, plan sharpness | [features/images-pdf.md](features/images-pdf.md) | | the same file |
| snapping, the grid, snap points, the extension guide, the direction guides | [features/snapping.md](features/snapping.md) | | the same file |
| save / open, PNG / PDF export, tabs, crash backup, reload | [features/files-export.md](features/files-export.md) | | the same file |
| the desktop app (installer, updates, its files, double-click, Greenshot, the test app) | [features/windows-desktop.md](features/windows-desktop.md); [testing.md](testing.md) "The desktop app" | | the same file |
| what a `.dtool` holds, a shape type's keys, `DT.migrate` | [data-model.md](data-model.md) | the render test | the same file |
| sizes, pixels, sharp at 100 / 125 / 150 % | [design/sharp.md](design/sharp.md) | the pixel test for those screens | the same file |
| the top bar, coordinates, dialogs, the right-click menu, Space = repeat, the clipboard, keys, the Keyboard shortcuts window | [features/ui-bars-keys.md](features/ui-bars-keys.md) | a new shortcut: a row in `js/help.js` | the same file |
| why something was done the way it was | [history/index.md](history/index.md) | | |
| what waits for his feedback, what is planned | [open-items.md](open-items.md), [questions-for-david.md](questions-for-david.md) | | [open-items.md](open-items.md) |
