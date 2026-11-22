# Icon research

**Status, 2026-11-11: decided.** David chose **Set K, with the softer icon colour (85 %, the checkbox on Set L's page)**:
K "almost perfect" on almost every icon, L (the fuller line) not. The rule is now in
[docs/design/icons.md](../../docs/design/icons.md); round 117 brought Set K's 14 icons and the softer colour into the app
(js/ui-icons-px.js), round 118a every other icon of the bars (js/ui-icons-bars.js, the page
[round-118a/before-after.html](round-118a/before-after.html)), round 118b the menus, panels and dialogs (js/ui-icons-menus.js, the page [round-118b/before-after.html](round-118b/before-after.html)), rounds 119 and 119b one black level and the tone curve; round 120 the icon editor ([tools/icon-editor/](../../tools/icon-editor/README.md)), which also loads every set of this folder (I, J, K, L and their other versions); next his pixels into the app (the plan: [docs/open-items.md](../../docs/open-items.md)). His further conclusion: the last pixel is judged best by his own eye,
so after the rework he tunes the 100 % pictures himself in an icon editor. The research rounds (109a to 109d, 115a, 115b) changed nothing in `js/`; everything they made lives in this folder. The page to look at:
[set-k/set-k.html](set-k/set-k.html). The topic was parked from 2026-11-09 to 2026-11-11.

**Why it was parked (his words, summarised):** choosing icons needs a lot of manual checking and comparing on his own
screens, and research with other AIs and on his own. No drawing process has been found yet that works, so none is
written down as a rule. He wants to come back to it later and find the very best process, then choose.

**Do not** treat any "recommended rule" in [findings.md](findings.md), the second or the third opinion as agreed: each was a
proposal at the time, and most of them failed when he looked at them. The binding rule is the one in
[docs/design/icons.md](../../docs/design/icons.md).

## What is in this folder

| File | What it is |
|---|---|
| [compare.html](compare.html) | The comparison page. Double-click it (at work: GitHub → Code → Download ZIP, unpack, double-click), then Ctrl+0. Newest set first: G, F, E, then the 109a sets A to D. It draws "A" (the app before round 117) with `archive/ui-icons-before-117.js` and the app's `ui-pixels.js`, the rest beside it, true size and enlarged, light and dark. |
| [findings.md](findings.md) | The full notes of rounds 109a to 109d: the inventory of every icon, why the good ones look good, how other apps do it, every variant and his verdict on it. |
| [second-opinion/report.md](second-opinion/report.md) | The second AI's report (Codex; Figma measured live, why each earlier variant failed, a test for "even weight"). |
| [second-opinion/set-h.html](second-opinion/set-h.html) | The second AI's own sample page ("Set H", beside Claude's G1). Double-click it. |
| [third-opinion/report.md](third-opinion/report.md) | The third AI's first report (Gemini in Antigravity, 2026-11-10): a review of G and H icon by icon, a pilot study (total ink, peak darkness, spread of straights against bends, `pilot-metrics.json`) and its own "Set I". |
| [third-opinion/report-j.md](third-opinion/report-j.md) | The third AI's second report: "Set J", sharpest for a 2K screen at 100 % (crisp straights, slightly heavier bends, whole-pixel gaps), with its generator functions. |
| [third-opinion/set-i.html](third-opinion/set-i.html), [set-j.html](third-opinion/set-j.html) | The third AI's comparison pages: G, H and I (and J) side by side, light and dark, a 6x pixel view, a blind mode (names hidden, order shuffled) and picks per icon. Double-click; the two pages link to each other. |
| [set-k/set-k.html](set-k/set-k.html) | **The current comparison page** (round 115a): A (the app before round 117), I, J, K and L, true size beside line, arrow, bent line, edit points and the rectangle, an enlarged pixel view, light and dark, blind mode, picks; alternatives (cloud, opacity) as extra rows. Double-click, Ctrl+0. Its `k-*.png` screenshots show Set L's first, round undo (later redrawn as a hook; the page itself is current). |
| [set-k/report.md](set-k/report.md), `set-k.js`, `measure.js` | Set K, "soft and even": Set I refined. One line of 1.0 to 1.1 screen px per icon, straights next to a bend softened evenly on both sides, every bend's radius and centre chosen by measuring; the report, the set, the measuring script. |
| [set-l/report.md](set-l/report.md), [set-l/set-l.html](set-l/set-l.html), `set-l.js`, `measure.js`, `ij.js` | Set L, "solid": one fuller line for icons with bends (1.4 px at 100 %, 2 screen px at 125 / 150 %) with a dark core, straights on pixel centres, shapes redrawn bigger and simpler, details as crisp 1 px hairlines. Its own page also has a "softer icon colour" checkbox (85 % contrast, as Excel). `ij.js`: Sets I and J taken from `third-opinion/set-j.html`. |
| `third-opinion/*.png`, `*.json` | The third AI's headless-Edge screenshots at 100 / 125 / 150 % (true size and enlarged) and its measurements. |
| [round-118a/before-after.html](round-118a/before-after.html) | **Round 118a:** every reworked icon of the bars before and after, each whole bar at true size (before above after), then each icon in its real button, normal and active, and enlarged, light and dark; a compact view. Double-click, Ctrl+0; open it at 100, 125 and 150 %. The "before" drawings: `archive/ui-icons-before-118a.js`. |
| [round-118b/before-after.html](round-118b/before-after.html) | **Round 118b:** every reworked icon of the menus, panels and dialogs before and after, grouped by menu or panel: true size in its real tile, row or button (before above after), then normal and chosen, enlarged, light and dark; a compact view. Double-click, Ctrl+0; open it at 100, 125 and 150 %. The "before" drawings: `archive/ui-icons-before-118b.js`. |
| [fresh-start/](fresh-start/README.md) | **A fresh start (2026-11-22):** the prompt and the 26 bar icons as plain vector shapes (one svg sheet and its picture) that David sends to two other AIs, who build their own icons and method from zero; nothing else goes to them. What they bring back lands in this folder. |
| [round-121/scalings.html](round-121/scalings.html) | **Round 121:** the real bars at 125 / 150 %, light and dark, in three rows: 1 before, 2 plain and clean with lines as now (in the app), 3 every line a little thicker at 150 %; seven icons enlarged; on a 100 % screen the 150 % pictures enlarged. Double-click. Pictures `round-121/shots.js`; contact sheets of all 239 icons before and after `round-121/sheet.js` (`pictures/sheets/`, with the fault finder `faults-page.js`); the tone measured `round-121/measure.js` (`tones.js`); 100 % unchanged `round-121/same100.js`. |
| [round-119b/sharpness.html](round-119b/sharpness.html) | **Round 119b:** the real bars in seven ways of drawing the rounded lines (before round 119, round 119, then five tone curves and a variant with the pipe's and hand's walls on whole pixels; number 5 in the app), pixel for pixel at 100 / 125 / 150 %, light and dark, eight rounded icons enlarged, the measured numbers. Double-click. The ways: `round-119b/cands.js`; pictures `round-119b/shots.js`, numbers `round-119b/measure.js` and `table.js`. |
| [round-119/black-level.html](round-119/black-level.html) | **Round 119:** the real left toolbar, top bar and style bar in five black-level settings (setting 2 in the app), pixel for pixel at 100 / 125 / 150 %, light and dark, and the opacity icon before and after. Double-click. Its pictures: `round-119/pictures/` (made by `round-119/shots.js --compose`); the measuring script `round-119/measure-tones.js`. |
| `archive/ui-icons-before-118b.js` | The app's icons before round 118b, frozen (with the icons that lived inside the panels, menus and dialogs' files then): the "before" of round-118b/before-after.html. |
| `archive/ui-icons-before-118a.js` | The app's icons before round 118a, frozen (with the bar icons that lived inside ui-bars.js then): the "before" of round-118a/before-after.html. |
| `archive/ui-icons-before-117.js` | The app's icons before round 117, frozen: the column "A" of compare.html, set-k.html and set-l.html. |
| `archive/round-102a/` | Round 102a: the icon weight sheet (1, 1.5 and 2 px at 100 / 125 / 150 %, `icon-weight-sheet.png`) and the scripts that made it. His decision then: icons stay 1 px. The round's notes: [docs/history/round-102a-icon-weight.md](../../docs/history/round-102a-icon-weight.md). |
| `archive/round-109a/` | The headless-Edge screenshots and checks of the first comparison page. |
| `archive/round-109b/` | The working files of rounds 109b to 109d: the pixel maps of E (`emap.js`, `maps.txt`), the builders of F and G (`part-f.js`, `part-g.js`, `build.js`, `gen.js`), the screenshot and zoom scripts (`shoot.js`, `zoom.py`), measured boxes and the enlarged renders. They were written for one session; read them as notes, they may not run as they are. |

Not in the repository (his screenshots are never committed): his true-100 % Figma and Excel screenshots of 2026-11-11
(2K screen), in `C:\Users\David Grbic\AppData\Local\Temp\claude\drafting-tool-rounds\round-115\refs\` and, untracked, in
`tests/icons/figma & Excel/`; and his earlier Figma screenshots (`7.png`, `8.png`, `9.webp`), which stay in
`C:\Users\David Grbic\AppData\Local\Temp\claude\drafting-tool-rounds\round-109b\figma\`. They were measured as about
125, 156 and 188 % effective (browser zoom), not 100 / 125 / 150 %.

## The story so far, in short

1. **His complaint** (work PC, 2K screen at Windows 100 %, the screen he uses most; home PC 4K at 150 %): pipe, freehand
   and rotate by reference rough, jagged and thin; bent line, line, arrow and edit points look perfect (drawn the old,
   plain way before the strict pixel rules); grid cells unequal; opacity dots too small; dashed sample 2 dashes and a dot
   at 100 %; the circle without its centre dot.
2. **109a, A to D:** A today, B soft 1 px like the bent line, C and D heavier curves. His pick: **B overall**, group A,
   grid B and dashed B perfect. Still wrong in B: pipe, hand and undo uneven (crisp straights next to soft bends); flat
   spots on small circles; opacity; cloud.
3. **109b, E:** hand-made pixel maps for 100 %. **Rejected:** too sharp, stepped, still uneven. His rule from this:
   **every line inside one icon must look the same weight** (straights may get heavier or softer to match the bends);
   no pixel art; a system, not icon-by-icon guessing.
4. **109c, F:** every line of an icon with a bend one width and one softness (F1 1.25 px a quarter pixel off the grid,
   F2 1.5 px, F3 1.25 px on the grid); opacity O1 / O2 like Figma. He said F "looks better"; not chosen.
5. **109d, G:** from the second AI's report: the icon's own drawing as one outline, scaled by the browser the ordinary
   way (G1 1 px, G2 1.25 px, G3 1 px a quarter pixel off), circle radius 6, a dashed pipe centre line, deeper cloud
   valleys, opacity P1 (Figma's ten dots) and P2 (six larger dots). **Not judged on his screens** when the topic was parked.
6. **After parking, his own research:** the second AI (Codex) made Set H; the third AI (Gemini) reviewed G and H, measured
   them and made Set I (straight walls softened a little to match the bends) and Set J (straights crisp, bends slightly
   heavier, for 2K at 100 %). Neither judged on his screens yet.

7. **Reopened 2026-11-11, his verdict on the 2K screen at 100 %:** Set I the best (pipe, hand, magnet, undo, rotate, oval,
   callout, snap point; "a slight shadow, but not that bad"), J second (its hand has a flat bottom), G2 the only decent
   G, G3 the worst ("everything has a shadow"), H all bad. I's pipe: the outer bend too big, the centre line not in the
   middle of the bend. Circle: every set a bit rough. Cloud: none good, "a square cloud that looks like a cloud".
   Opacity: a new idea, the square filled with dots, lightest top left, blackest bottom right. His rule: icons of only
   straight lines stay 1 px crisp; icons that mix bends and straights may get a thicker line, straights included.
8. **Measured on his true-100 % screenshots (master chat):** Figma and Excel have no trick: straights one full pixel,
   bends plain anti-aliased 1 px; they look decent because radii are large, shapes big and simple, outlines continuous;
   Excel's icon colour has only about 80 % contrast. A 1 px line at 45° through pixel centres has a core of 0.91, through
   pixel corners two pixels of 0.66 (why the bent line looks good). At 1 px every bend has a weak two-pixel spot where it
   changes pixel row: either the straights are softened to match (I, K) or the line gets wider (L).
9. **115a / 115b, Sets K and L** (two Opus sessions, briefed by the master chat): K = I refined by measuring, L = a fuller
   line with a dark core; 14 icons each (the 11, plus redo, rounded rectangle, freehand). **His verdict: K, with the softer
   colour; freehand and a few others need small changes.**

## Open, for when the topic comes back

- Which process makes icons look even at 100 % and sharp enough at 125 / 150 % (none agreed yet).
- A true 100 % Figma screenshot (Edge zoom 100 %, saved as PNG) if exact pixels are wanted.
- His picks on K against L (and I): the weight (light and soft, or fuller), then per icon; cloud and opacity variants; whether
  the rounded rectangle may be softer or heavier than the crisp rectangle beside it.
- An automatic "even weight" check (ink per length and peak darkness, straight against bend), suggested by the second AI.
- Fixed independently of the process: grid cells equal (grid B), dashed sample on whole pixels (dashed B), circle and
  oval without a centre dot, the gear redesigned.
- Once decided: one round applies the rule to every icon, rewrites [docs/design/icons.md](../../docs/design/icons.md)
  and adjusts the pixel test (it judges sharpness on whole pixels today).
