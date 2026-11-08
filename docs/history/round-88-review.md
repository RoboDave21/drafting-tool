# Round 88: did the clean-up reach its goals?

A review, 2026-11-08. Nothing in the app was changed. Every number below was measured (the scripts are in this folder:
`sessions.py`, `sessions2.py`, `lifetime.py`, `growth.py`, `sizes.py`, `deps.py`, `table.py`; the raw results in
`rounds-life.json`, `sizes.tsv`, `tools-deps.txt`).

## The short answer

| Goal | Reached? | In one line |
|---|---|---|
| 1. Smaller code files | **Half** | `ui.js` is done (2,988 lines → 62 plus 13 files). `tools.js` shrank only 10 % and grew back in round 80; `core.js` and `render.js` grew. Three code files are still too big to read in one go. |
| 2. Lean docs that describe the present | **Mostly** | The working docs are 36 % smaller (161k → 103k tokens), `START.md` and `open-items.md` are within budget. But 3 feature files are still over their budget, and the history grows by about 2,300 tokens every round. |
| 3. Fewer tokens per build session | **Yes, about 20 %** | A build session now uses about 22.7 million tokens instead of 28.4 million. Reading the docs before the work costs 43 % less. But the biggest part of what is left is not the project's files. |

**What a token is and why "22.7 million" is not a typo.** A token is about 4 characters of text. An AI session works
in steps (read a file, run a test, edit). At every step the whole conversation so far is sent to the AI again; most of it
comes from a cache at about a tenth of the price, but it is counted every time. So a file read early in a session is paid
for again at every later step: a 10,000-token file read at step 20 of 100 costs 10,000 × 80 = 800,000 tokens over the
session. That is why a session whose conversation never gets bigger than about 300,000 tokens adds up to over 20 million.
Two things therefore drive the cost: **how big the conversation is**, and **how many steps** the session takes.

## 1. Tokens per build session (goal 3)

I identified the build sessions by their title ("Round NN: …") in the transcripts and compared three groups:
the 12 rounds before the clean-up (56 to 67), the 6 clean-up rounds (68 to 73) and the 14 rounds after it (74 to 87).
"Before the first edit" means: until the session first changed a file of the project (most sessions change files with
small scripts, so the scripts were counted too).

| Average per session | Before (56 to 67) | Clean-up (68 to 73) | After (74 to 87) | Change before → after |
|---|---:|---:|---:|---:|
| Steps (calls to the AI) | 110 | 66 | 97 | −12 % |
| Size at the very start (the app's own instructions, `AGENTS.md`, memory, the brief) | 74k | 74k | 74k | the same |
| Tokens read before the first edit | 53k | 88k | 42k | −22 % |
| … of which docs | 19k | 35k | 11k | **−43 %** |
| … of which code | 18k | 29k | 18k | the same |
| Size of the conversation at the first edit | 186k | 256k | 168k | −9 % |
| Biggest size (= the size at the end) | 331k | 374k | 299k | −10 % |
| **All tokens of the session** | **28.4 M** | 18.2 M | **22.7 M** | **−20 %** |
| Tokens the AI wrote (its answers, scripts, thinking) | 88k | 104k | 89k | the same |

What it means: the clean-up made the start of a session leaner (fewer and smaller docs to read) and the sessions a
little shorter. The rounds are of course not the same work (round 75 and round 80 were big, round 86 a one-line bug),
so these are averages of 12 and 14 different rounds, not a laboratory test; the direction is clear, the exact
percentage is not.

**Per round, rounds 74 to 87** (k = thousand tokens; "big output read back" = a command printed more than 30,000
characters, so the app saved it to a file and the session read the file: in round 75 that was `code.md` and `style.md`
together, in round 84 all the hand-over notes of earlier rounds, in round 87 `guidelines.md` and `ui-pixels.js`):

| Round | Steps (calls) | Read before the first edit (tokens, the main files) | Tokens read before the first edit | Biggest single file | Context at the first edit | Peak = context at the end | All tokens of the session |
|---|---:|---|---:|---|---:|---:|---:|
| 74 | 96 | js/tools.js 5.7k, js/ui-fields.js 3.4k, index.html 3.1k, start.md 3.0k, js/ui-refresh.js 2.7k, notes / round folder 2.6k; 25 more | 35k | js/tools.js 5.7k | 158k | 254k | 18.0 M |
| 75 | 157 | big output read back 11.9k, big output read back 10.2k, js/core.js 6.0k, history/rounds-68-onwards.md 6.0k, index.html 3.4k, css/style.css 3.4k; 39 more | 80k | big output read back 11.9k | 253k | 450k | 49.1 M |
| 76 | 98 | js/hatch.js 8.1k, js/core.js 3.1k, start.md 3.0k, style.md 1.7k, open-items.md 1.5k, files-export.md 1.5k; 10 more | 28k | js/hatch.js 8.1k | 131k | 292k | 19.8 M |
| 77 | 87 | js/core.js 6.1k, js/ui-panels.js 5.5k, questions-for-david.md 3.6k, style.md 3.3k, start.md 3.1k, open-items.md 2.3k; 13 more | 34k | js/core.js 6.1k | 154k | 292k | 18.1 M |
| 78 | 75 | js/tools.js 9.6k, architecture.md 5.4k, start.md 3.1k, snapping.md 2.5k, questions-for-david.md 2.4k, history/rounds-68-onwards.md 2.4k; 8 more | 34k | js/tools.js 9.6k | 140k | 258k | 13.8 M |
| 79 | 90 | js/ui-popups.js 3.4k, start.md 3.1k, js/preview.js 2.2k, index.html 1.2k, js/arrange.js 1.2k, notes / round folder 1.1k; 17 more | 25k | js/ui-popups.js 3.4k | 136k | 257k | 17.6 M |
| 80 | 116 | js/tools.js 22.7k, drawing-tools.md 5.5k, js/core.js 4.2k, start.md 3.1k, architecture.md 2.7k, open-items.md 2.5k; 20 more | 56k | js/tools.js 22.7k | 217k | 372k | 30.4 M |
| 81 | 144 | js/plan.js 8.2k, images-pdf.md 7.1k, js/io.js 6.8k, js/render.js 4.9k, js/picture.js 4.6k, code.md 4.0k; 21 more | 56k | js/plan.js 8.2k | 199k | 410k | 39.1 M |
| 82 | 51 | js/ui-popups.js 6.3k, drawing-tools.md 4.0k, start.md 3.1k, js/pipe.js 1.2k, js/preview.js 1.0k; 0 more | 16k | js/ui-popups.js 6.3k | 111k | 191k | 7.7 M |
| 83 | 81 | index.html 9.2k, guidelines.md 7.9k, testing.md 6.0k, tests/pixels/audit.js 4.9k, js/help.js 4.2k, js/ui-popups.js 4.0k; 24 more | 67k | index.html 9.2k | 226k | 331k | 20.2 M |
| 84 | 133 | big output read back 11.1k, js/ui-bars.js 5.7k, start.md 5.0k, index.html 4.3k, guidelines.md 3.1k, css/style.css 2.2k; 20 more | 49k | big output read back 11.1k | 167k | 336k | 31.7 M |
| 85 | 101 | a search over all js files 4.2k, start.md 3.4k, js/render.js 3.1k, tests/pixels/cdp.js 2.2k, guidelines.md 1.7k, js/points.js 1.7k; 18 more | 28k | a search over all js files 4.2k | 144k | 253k | 18.7 M |
| 86 | 31 | start.md 3.3k, js/ui-keys.js 1.6k, js/ui-fields.js 1.6k, a search over all js files 1.5k, js/tools.js 1.1k, tests/text-menu/run.js 0.8k; 5 more | 12k | start.md 3.3k | 95k | 118k | 3.1 M |
| 87 | 105 | css/style.css 17.7k, big output read back 16.2k, big output read back 8.7k, start.md 3.3k, tests/pixels/audit.js 2.4k, tests/pixels/page-audit.js 2.1k; 22 more | 64k | css/style.css 17.7k | 223k | 369k | 29.8 M |

**Where the tokens of a session go now** (rounds 74 to 87; each read counted with the steps that follow it, as above):

| Part | Share of all tokens | Before (56 to 67) |
|---|---:|---:|
| The fixed start (the app's own instructions and tool descriptions, `AGENTS.md`, memory, the brief), at every step | **32 %** | 29 % |
| Reading code (`js/`) | 9 % | 9 % |
| Reading docs (`docs/`, without the history) | 6 % | 9 % |
| Big outputs read back (mostly docs and notes) | 4 % | 6 % |
| `css/style.css` and `index.html` | 2 % | 1 % |
| The manual `README.md` | 1 % | 1 % |
| The history | 1 % | 1 % |
| Test scripts read | 1 % | 1 % |
| The rest: what the session itself writes (scripts, edits, thinking), test output, pictures | about 44 % | about 43 % |

The project's own part of the fixed start is small: `AGENTS.md` about 800 tokens, the memory index about 300, the brief
about 1,000 to 2,500 (it was 900 to 1,800 before round 68, 3,200 in round 68; the short brief since round 82 is about
1,000). The other roughly 71,000 tokens are the Claude app's own instructions and the descriptions of the tools it
offers (browser, artifacts, documents, sessions, …). They are sent at every one of the ~100 steps. **This is now the
biggest single cost, and the project's files cannot change it**; whether switching off connectors that build sessions
never use makes it smaller can be measured in one small session (proposal 1 below).

**The files sessions read most** (rounds 74 to 87, tokens per session on average): `README.md` 4.0k (in 13 of 14
sessions, mostly the part to update at the end), `START.md` 3.8k (every session, whole, as it should), `tools.js` 3.6k
(12 of 14, in pieces), the history file 2.5k (every session, mostly its end, to copy the form of the last entry),
`index.html` 2.2k, `core.js` 2.1k, `style.css` 2.1k, `architecture.md` 2.0k, `open-items.md` 2.0k. Before the clean-up
`ui.js` alone was 7.5k per session; its 13 pieces together are now less.

## 2. Every file against its budget (goals 1 and 2)

Budgets that exist: `START.md` 3,000 tokens, each feature file 8,000, `open-items.md` 5,000. **Proposed** where none
exists: the other docs (`code.md`, `architecture.md`, `testing.md`, the design files) 8,000 like a feature file; the
manual 40,000 (its size at round 68, see section 5); every code file 16,000 tokens and 1,200 lines, because the AI's
file reader takes about 25,000 tokens at a time, so a file over that can only be read in pieces and a session never
sees the whole of it; `AGENTS.md` 1,000 (it is loaded into every session automatically).

| File | Lines | Tokens now | Before round 68 (tokens) | Budget | Over? |
|---|---:|---:|---:|---|---|
| AGENTS.md | 35 | 766 | 739 | 1,000 (proposed) |  |
| README.md | 534 | 41,905 | 38,228 | 40,000 (proposed) | **over** |
| css/style.css | 790 | 17,303 | 15,944 | 16,000 (proposed (also 1,200 lines)) | **over** |
| docs/START.md | 112 | 2,993 | 9,826 | 3,000 (set) |  |
| docs/architecture.md | 167 | 6,613 | new | 8,000 (proposed) |  |
| docs/code.md | 425 | 12,013 | 10,289 | 8,000 (proposed) | **over** |
| docs/design/fields.md | 149 | 3,897 | 3,379 | 8,000 (proposed) |  |
| docs/design/guidelines.md | 228 | 9,365 | 12,146 | 8,000 (proposed) | **over** |
| docs/design/icons.md | 66 | 4,282 | 5,554 | 8,000 (proposed) |  |
| docs/features/drawing-tools.md | 100 | 10,254 | 18,530 | 8,000 (set) | **over** |
| docs/features/files-export.md | 149 | 6,739 | 7,977 | 8,000 (set) |  |
| docs/features/images-pdf.md | 165 | 7,399 | 9,545 | 8,000 (set) |  |
| docs/features/modify.md | 77 | 8,614 | 14,481 | 8,000 (set) | **over** |
| docs/features/snapping.md | 75 | 3,672 | 4,116 | 8,000 (set) |  |
| docs/features/style.md | 76 | 10,251 | 23,342 | 8,000 (set) | **over** |
| docs/features/ui-bars-keys.md | 89 | 6,429 | 7,484 | 8,000 (set) |  |
| docs/history/before-round-40.md | gone | gone | 10,423 | - |  |
| docs/history/index.md | 18 | 696 | 697 | - |  |
| docs/history/rounds-01-16.md | 287 | 6,311 | 5,079 | - |  |
| docs/history/rounds-17-25.md | 254 | 13,627 | 9,091 | - |  |
| docs/history/rounds-26-32.md | 87 | 10,513 | 6,743 | - |  |
| docs/history/rounds-33-40.md | gone | gone | 44,949 | - |  |
| docs/history/rounds-33-67.md | 279 | 58,154 | new | - |  |
| docs/history/rounds-68-onwards.md | 49 | 45,366 | new | - |  |
| docs/open-items.md | 167 | 3,912 | 26,846 | 5,000 (set) |  |
| docs/questions-for-david.md | 37 | 650 | new | 8,000 (proposed) |  |
| docs/testing.md | 220 | 5,844 | 7,551 | 8,000 (proposed) |  |
| index.html | 698 | 12,295 | 11,865 | 16,000 (proposed (also 1,200 lines)) |  |
| js/arrange.js | 521 | 7,958 | 6,830 | 16,000 (proposed (also 1,200 lines)) |  |
| js/array.js | 520 | 7,498 | 7,500 | 16,000 (proposed (also 1,200 lines)) |  |
| js/backup.js | 219 | 3,011 | 2,956 | 16,000 (proposed (also 1,200 lines)) |  |
| js/callout.js | 189 | 2,866 | 2,984 | 16,000 (proposed (also 1,200 lines)) |  |
| js/colorpick.js | 564 | 8,003 | 7,962 | 16,000 (proposed (also 1,200 lines)) |  |
| js/conveyor.js | 298 | 4,753 | 4,905 | 16,000 (proposed (also 1,200 lines)) |  |
| js/core.js | 1533 | 24,553 | 21,527 | 16,000 (proposed (also 1,200 lines)) | **over** |
| js/hatch.js | 365 | 6,294 | 5,846 | 16,000 (proposed (also 1,200 lines)) |  |
| js/help.js | 330 | 5,069 | 4,545 | 16,000 (proposed (also 1,200 lines)) |  |
| js/io.js | 452 | 6,181 | 5,797 | 16,000 (proposed (also 1,200 lines)) |  |
| js/pdfvector.js | 337 | 4,711 | 4,676 | 16,000 (proposed (also 1,200 lines)) |  |
| js/picedit.js | 412 | 5,554 | 5,589 | 16,000 (proposed (also 1,200 lines)) |  |
| js/picture.js | 717 | 10,016 | 10,050 | 16,000 (proposed (also 1,200 lines)) |  |
| js/pipe.js | 282 | 4,525 | 4,457 | 16,000 (proposed (also 1,200 lines)) |  |
| js/plan.js | 620 | 8,760 | 7,639 | 16,000 (proposed (also 1,200 lines)) |  |
| js/points.js | 747 | 10,219 | 9,824 | 16,000 (proposed (also 1,200 lines)) |  |
| js/preview.js | 140 | 2,140 | 1,700 | 16,000 (proposed (also 1,200 lines)) |  |
| js/render.js | 1562 | 21,628 | 20,425 | 16,000 (proposed (also 1,200 lines)) | **over** |
| js/snap.js | 363 | 5,544 | 5,425 | 16,000 (proposed (also 1,200 lines)) |  |
| js/tabs.js | 210 | 2,461 | 2,409 | 16,000 (proposed (also 1,200 lines)) |  |
| js/tools-edit-commands.js | 123 | 1,650 | new | 16,000 (proposed (also 1,200 lines)) |  |
| js/tools-guides.js | 55 | 827 | new | 16,000 (proposed (also 1,200 lines)) |  |
| js/tools-pointers.js | 109 | 2,047 | new | 16,000 (proposed (also 1,200 lines)) |  |
| js/tools-style-keys.js | 183 | 3,563 | new | 16,000 (proposed (also 1,200 lines)) |  |
| js/tools.js | 2060 | 32,149 | 36,032 | 16,000 (proposed (also 1,200 lines)) | **over** |
| js/trim.js | 421 | 5,546 | 5,557 | 16,000 (proposed (also 1,200 lines)) |  |
| js/trimgeom.js | 1024 | 15,023 | 14,758 | 16,000 (proposed (also 1,200 lines)) |  |
| js/ui-bars.js | 464 | 10,549 | new | 16,000 (proposed (also 1,200 lines)) |  |
| js/ui-colours.js | 164 | 2,683 | new | 16,000 (proposed (also 1,200 lines)) |  |
| js/ui-dialogs.js | 181 | 2,416 | new | 16,000 (proposed (also 1,200 lines)) |  |
| js/ui-fields.js | 319 | 5,108 | new | 16,000 (proposed (also 1,200 lines)) |  |
| js/ui-icons.js | 190 | 4,908 | new | 16,000 (proposed (also 1,200 lines)) |  |
| js/ui-keys.js | 187 | 3,230 | new | 16,000 (proposed (also 1,200 lines)) |  |
| js/ui-motion.js | 119 | 1,649 | new | 16,000 (proposed (also 1,200 lines)) |  |
| js/ui-panels.js | 608 | 10,506 | new | 16,000 (proposed (also 1,200 lines)) |  |
| js/ui-pictures.js | 220 | 3,819 | new | 16,000 (proposed (also 1,200 lines)) |  |
| js/ui-pixels.js | 268 | 5,162 | new | 16,000 (proposed (also 1,200 lines)) |  |
| js/ui-popups.js | 370 | 6,364 | new | 16,000 (proposed (also 1,200 lines)) |  |
| js/ui-refresh.js | 284 | 5,588 | new | 16,000 (proposed (also 1,200 lines)) |  |
| js/ui-tips.js | 157 | 2,295 | new | 16,000 (proposed (also 1,200 lines)) |  |
| js/ui.js | 62 | 906 | 54,965 | 16,000 (proposed (also 1,200 lines)) |  |

**Totals:** code `js/` 254k → 278k tokens (+9 %: new features, rounds 68 to 87); docs without the history 161k → 103k
(−36 %); feature files 85k → 53k (−38 %); the history 77k → 135k (+75 %); the manual 38k → 42k (+10 %).

**Over budget:** `tools.js` (32k, 2,060 lines), `core.js` (25k), `render.js` (22k), `style.css` (17k); the feature files
`style.md` (10.3k), `drawing-tools.md` (10.3k), `modify.md` (8.6k), which were already over in round 68 and were never
brought down; `code.md` (12k) and `guidelines.md` (9.4k) against the proposed 8k; the manual (42k).
**Close to the limit:** `START.md` is at 2,993 of 3,000 (this round had to shorten one sentence to add its own line).

**"The present, not the history":** the round numbers still in the working docs are a fair measure. The manual has
78 (62 before round 68, so it got more), `style.md` 54, `drawing-tools.md` 51, `architecture.md` 44. In the Decisions
tables a round number is the source of a decision, which is fine; in the manual (for example "Plans and objects
(round 81)", "Conveyor (U, round 50)") it is history David does not need. `open-items.md:39-45` lists every round from
73 to 87 that is done: that is the history told again in the open items. `docs/history/rounds-68-onwards.md:21` is a
row of `style.md`'s Decisions table (the Arimo font, `style.md:45`) that round 75 copied into the history by mistake.

## 3. `js/tools.js`: why it grew back, and how to split it (goal 1)

**Why it grew back.** After round 73 it had 1,891 lines; now 2,060. By round (from `git log --numstat`): round 74 +2,
round 77 −4, round 78 +4, **round 80 +167** (Continue for freehand lines `tools.js:1546-1600`, the bent line's radius box
`tools.js:1739-1809`, Resize with two points inside Resize by a factor `tools.js:625-705`). Nothing went wrong: a new
feature of the mouse tools goes into `tools.js` because that is where all mouse tools live. It will keep growing until
the tools have their own files.

**Its parts today** (line ranges; "state" = the variables of `tools.js` the part reads or changes; "needs" = parts whose
functions it calls):

| Lines | Size | Part | State it uses | Needs |
|---|---:|---|---|---|
| 9-164 | 156 | The head: the state variables, `pos`, `pick`, `snapPt`, `snapAngle`, `drawGuides`, `sizeLabel`, `makeShape`, `circleShape` | all of them | polylines |
| 165-261 | 97 | Callouts, `makeDim` / `makeFree` / `makePline`, `setTool`, `startBrush` | all (`setTool` resets every tool) | head, transform, polylines, bent radius |
| 262-362 | 101 | Text editing | `callNew`, `editOrig` | nothing |
| 363-513 | 151 | Pointers, `downSelect` (Select's press) | `drag`, `brushStyle` | head, corner dots |
| 514-705 | 192 | Calibration, Resize with two points, Rotate by reference, Resize by a factor | `drag`, `calibA`, `realA`, `rotJob`, `facJob` | head, typed boxes |
| 706-731 | 26 | Zero point, export window | `drag`, `winA`, `winJob` | nothing |
| 732-913 | 182 | Right-click and **pointerdown** (one branch per tool) | 15 of the 23 | everything |
| 914-1236 | 323 | **pointermove** (one branch per tool) | 15 of the 23 | everything |
| 1237-1399 | 163 | Middle click, **pointerup**, double-click, wheel | 13 of the 23 | everything |
| 1400-1441 | 42 | Construction lines | `xA` | typed boxes |
| 1442-1651 | 210 | Polylines, Continue line, freehand Continue, Undo inside a polyline | 14 of the 23 | callouts, bent radius |
| 1652-1738 | 87 | Typed sizes while drawing | 9 | head, polylines |
| 1739-1809 | 71 | The bent line's radius | `bendJob`, `dimJob` | head, typed boxes |
| 1810-1993 | 184 | The typed boxes: `tiUpdate`, `tiEnter`, `DT.typeIn`, `DT.placeTypeIn` | 8 | transform, polylines, construction lines |
| 1994-2060 | 67 | Corner radius dots | `drag`, `rdHover` | nothing |

**Is a split by tool possible as a pure move?** Not yet. The parts share 23 variables (`drag`, `pl`, `rotJob`, `dimJob`
…) that are visible only inside the one file (about 480 places use them: `drag` 111, `pl` 65, `rotJob` 42, `xA` 39, …),
and they call each other in both directions (the typed boxes call Resize by a factor and the other way round). In
plain scripts without modules, two files can only share them through one object. So it takes two steps, which round 71
already planned ("step B"), now with measured line ranges:

- **Step B0, a mechanical rename in place, no move:** the 23 variables become fields of one shared object (`drag` →
  `S.drag`), created in a new first file `js/tools-base.js` together with the head's helpers (lines 9-164 and
  `makeDim` / `makeFree` / `makePline` / `setBend`), which every other part needs. A script does it and checks that no
  bare name is left.
- **Step B1, pure moves** (each part cut and pasted unchanged; calls between files go through `DT.toolsShared` as
  round 73 did it). Load order in `index.html`: `tools-pointers.js`, `tools-style-keys.js`, `tools-guides.js`,
  **`tools-base.js`** (~210 lines), **`tools-textedit.js`** (262-362, ~100), **`tools-typein.js`** (typed sizes, the
  radius box, the typed boxes: 1652-1993, ~340), **`tools-transform.js`** (calibration, Resize, Rotate by reference,
  Resize by a factor, zero point, export window: 514-731, ~220), **`tools-pline.js`** (construction lines, polylines,
  Continue: 1400-1651, ~250), **`tools-radius.js`** (corner dots: 1994-2060, ~70), then `tools.js` (callouts,
  `setTool`, Select, the right-click and the pointer handlers: about 900 lines), then `tools-edit-commands.js` as now.
  Every file is then under 1,000 lines.
- **Later (step C, not a move):** each tool's branches out of the three pointer handlers into its own file, in the
  "delegated tool" pattern (`owns`, `down`, `move`, `up`) that Cut / Extend, Edit points and Array already use. Then
  `tools.js` keeps only the dispatch and Select (round 71's plan).

What the split saves in tokens is small (sessions already read `tools.js` in pieces: 3.6k tokens per session). What it
gains: every file can be read whole in one step, a change to one tool touches one file of 100 to 350 lines, and
`tools.js` stops growing with every new tool.

## 4. The history entries since round 68 (goal 2)

`docs/history/rounds-68-onwards.md` has 20 entries in 181,000 characters (45k tokens): **on average 9,100
characters (2,300 tokens) per round**; rounds 74 to 87 alone 8,000 characters each (round 80: 15,000; round 86: 3,100).
An entry is one long paragraph with the parts "Agreed", "Built", "The AI's choices", "Sizes", "Tested", "Not tested".

**What in them is used.** The map in `START.md` sends a session to the history only for "why something was done"
(`START.md:111`) and, for moving code, to the round 71 entry (`START.md:101`). In the transcripts of rounds 74 to 87
the sessions read the history file mostly at its end (2.5k tokens per session): to copy the form of the last entry, to
add their own, and then to correct it (rounds 80, 81 and 82 each went back with a script to fix the numbers of their
own "Sizes" line). Older entries were only searched now and then for David's words (round 72 holds his feedback
answers; rounds 78 and 85 searched for the gaps A1 to A3 and for "grip"). So these parts of an entry were never used:
the "Built" lists of function names (they are in `code.md` and `architecture.md`, which is where sessions look), the
step-by-step test lists (the scripts that ran them are deleted at clean-up anyway), the "Sizes" lines (outdated by the
next round, and extra steps to keep right), and the AI's choices that also went into the feature file's Decisions table.
What was used: what was agreed and his words.

**What it costs.** Writing an entry costs a session about 2,000 to 4,000 tokens of its own writing (the most expensive
kind of token) plus reading the previous one; the file grows by about 8 KB per round, about 160 KB per 20 rounds.

**Proposed fixed form for `AGENTS.md`** (at most 12 lines and 1,500 characters; one entry per round, no other text in
the history file):

```
**Round NN, YYYY-MM-DD: title.**
- Agreed: what David agreed, in one or two lines (or "his brief").
- Changed: the files, the new shared names (one or two lines; the details live in code.md / architecture.md).
- Own choices: the decisions the session made itself, one line each (at most three).
- Tested: which tests ran and why (the rule in testing.md); not tested: what and why.
- Open: questions for David (also in questions-for-david.md), or "none".
```

## 5. The manual `README.md`

534 lines, 168,000 characters, **42k tokens**: "Install and start" 8,000 characters, **"How to use it" 154,000**
(the biggest parts: Style 25,000, Images 9,700, Polyline 7,100, Cut / Extend / Offset 7,000, Exact sizes 6,900),
"Known limits" 5,500. It grew 10 % since round 68 and has 78 round numbers in it.

**Do sessions read it?** Yes, but in pieces: 13 of 14 sessions, 4.0k tokens on average, 3 whole-file reads (each of
those costs 42k tokens at once). Because sessions read it near the end (to update it), it is only about 1 % of a
session's tokens. **It is not a big cost**, so I do not propose to split it; that would make it worse for David, who
reads one manual. I propose a rule in the map instead: "never read README.md whole: find your topic's heading
(`grep -n '^\*\*' README.md`) and read that part", and taking the round numbers and the story out of the manual's
text in the docs round below (target: back to 40k tokens).

## 6. "One home per rule": five rules checked

| Rule | Its home | Also written out (not just a pointer) |
|---|---|---|
| Sharp at every scaling | `docs/design/guidelines.md:66-136` | `AGENTS.md:14-15` and `START.md:42-43` (both list "multiples of 4 px, controls 24 px high, every pill evenly…"), `testing.md:41-42` (the build rule again), `fields.md:38` |
| The number field rules | `docs/design/fields.md` | `START.md:45-46`, `guidelines.md:43-45` (the full list again), `features/ui-bars-keys.md:30-32` (again); `README.md:181` is the manual, fine |
| Which tests to run | `docs/testing.md:6-34` | `AGENTS.md:18-22` (the whole table in one sentence), `START.md:49-51`, and the map's Check column `START.md:94-104` (per kind of change again) |
| Cleaning up | `docs/testing.md:199-213` | `AGENTS.md:29-35` (in full, with the "never touched" list), `START.md:53-54` (short) |
| The round folder | `docs/testing.md:203` | `AGENTS.md:30` (the full path), `START.md:53` (short) |

So **none of the five lives in exactly one place**. The copies agree with their homes today, so nothing is wrong yet;
the risk is that one copy gets changed and the others not. The token cost is small (about 500 tokens per session,
because `AGENTS.md` and `START.md` are both read every time and say the same things). The copies in `AGENTS.md` are
partly on purpose (it is loaded automatically, so the essentials are there for sure); the copies in `START.md`,
`guidelines.md`, `testing.md` and `ui-bars-keys.md` could each be one line pointing to the home.

## 7. Proposed follow-up rounds, most useful first

None of them is agreed; each needs David's yes. "Tests" follows the rule in `docs/testing.md`, "Which tests to run".

| # | Title | What changes | Expected saving | Risk | Tests the rule demands |
|---|---|---|---|---|---|
| 1 | **Measure the fixed start** | One small trial session with the connectors that build sessions never use switched off for this project (artifacts, documents, Chrome, visual widgets; his setting, he decides), compare its first step with the 74k of today. No change to the project. | Unknown until measured; the fixed start is 32 % of every session, so if a quarter of it are unused tools, about 8 % per session | None (switched back in a click) | None (nothing in the app changes) |
| 2 | **Short history entries, rules in one place, fewer steps** | `AGENTS.md` gets the fixed entry form above; `START.md`'s rule list, `guidelines.md:43-45`, `testing.md:41-42`, `fields.md:38`, `ui-bars-keys.md:30-32` point to their homes instead of repeating; one line in `AGENTS.md`: read the map's files in one command, edit a file in one script (every step saved is about 1 % of a session) | ~2,000-4,000 written tokens and ~2,500 read tokens per round; ~500 tokens per session; the history grows ~1.5 KB instead of ~8 KB per round | Low; the history keeps less detail (the "why" stays in the Decisions tables) | None (docs only, nothing visible) |
| 3 | **Docs back within budget, present tense** | `style.md`, `drawing-tools.md`, `modify.md` under 8k, `code.md` and `guidelines.md` under 8k (the story moves to the history), `open-items.md:39-45` to one line, the stray row `rounds-68-onwards.md:21` removed, the round numbers taken out of the manual's text, the manual rule in the map, `START.md` a little under its budget again | Small in tokens (1-3k per session that reads those files, under 1 %); keeps the docs honest and readable | Low (meaning lost if moved carelessly) | None (docs only) |
| 4 | **tools.js step B0: one shared state object** | The 23 tool variables become `S.…` (about 480 places, by a script that checks it), the head's helpers move into `tools-base.js` | Nothing yet; makes 5 possible | Medium (a missed name breaks one tool; the script and the smoke test catch it) | Code restructured: the render test, the **full** pixel test and the Text menu test unchanged, plus a smoke test of every tool with real mouse and keys (like round 73's 64 steps), test server and `file://` |
| 5 | **tools.js split into files (pure moves)** | `tools-textedit.js`, `tools-typein.js`, `tools-transform.js`, `tools-pline.js`, `tools-radius.js` in the load order above; `tools.js` about 900 lines | Small in tokens; every tools file readable in one step, one tool per file | Medium-low after 4 | As 4 |
| 6 | **Analysis: core.js, render.js, style.css** | Like round 71 for `tools.js`: which parts, their line ranges, what they share, a split proposal (`render.js` per kind of object, for example). Analysis only | Plans the next 25k-token files away | None | None (no code change) |
| 7 | **Step C, one tool per round** | Each tool's branches out of the pointer handlers into its file (delegated pattern), most self-contained first | `tools.js` stops growing with new tools | Medium per round | As 4, per round |

## What this round did and did not do

- Changed: this report; a short history entry at the end of `docs/history/rounds-68-onwards.md`; the proposals above
  under "Planned next" in `docs/open-items.md`, marked "proposed by round 88, not yet agreed"; one line in "Current
  state" of `docs/START.md` (to stay within its 3,000-token budget the sentence about rounds 69 to 73 there became a
  shorter one). No code, no feature file, no manual changed.
- Commit a485af5 on `main`, pushed to GitHub.
- **No tests ran**: no code changed, so by the rule in `docs/testing.md` there is nothing to test (not even
  `node --check`). The transcripts were only read, never changed.
- **Assumptions (nobody could be asked):** tokens = characters / 4 for files; the "size" of a step is what the app
  reports as the input of that step (with the cache); "before the first edit" = before the first change to a project
  file, also by a script; when one command read several files, its tokens were split evenly between them; a picture
  counts as about 1,500 tokens; rounds 56 to 67 stand for "before the clean-up" (the newest 12 build sessions before
  it). The proposed budgets for code, the manual and the design files are mine.
