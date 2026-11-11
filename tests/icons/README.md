# Icon research (parked)

**Status, 2026-11-09: parked by David, nothing decided.** The app's icons stay exactly as they are (the state of round
102). No icon in `js/` was changed by any of the icon rounds 109a to 109d; everything they made lives in this folder.

**Why it is parked (his words, summarised):** choosing icons needs a lot of manual checking and comparing on his own
screens, and research with other AIs and on his own. No drawing process has been found yet that works, so none is
written down as a rule. He wants to come back to it later and find the very best process, then choose.

**Do not** treat any "recommended rule" in [findings.md](findings.md) or the second opinion as agreed: each was a proposal
at the time, and most of them failed when he looked at them. The binding icon rule is still the one in
[docs/design/icons.md](../../docs/design/icons.md) until he decides otherwise.

## What is in this folder

| File | What it is |
|---|---|
| [compare.html](compare.html) | The comparison page. Double-click it (at work: GitHub → Code → Download ZIP, unpack, double-click), then Ctrl+0. Newest set first: G, F, E, then the 109a sets A to D. It draws "A today" with the app's own `ui-icons.js` and `ui-pixels.js`, the rest beside it, true size and enlarged, light and dark. |
| [findings.md](findings.md) | The full notes of rounds 109a to 109d: the inventory of every icon, why the good ones look good, how other apps do it, every variant and his verdict on it. |
| [second-opinion/report.md](second-opinion/report.md) | The second AI's report (Codex; Figma measured live, why each earlier variant failed, a test for "even weight"). |
| [second-opinion/set-h.html](second-opinion/set-h.html) | The second AI's own sample page ("Set H", beside Claude's G1). Double-click it. |
| [third-opinion/report.md](third-opinion/report.md) | The third AI's first report (Gemini in Antigravity, 2026-11-10): a review of G and H icon by icon, a pilot study (total ink, peak darkness, spread of straights against bends, `pilot-metrics.json`) and its own "Set I". |
| [third-opinion/report-j.md](third-opinion/report-j.md) | The third AI's second report: "Set J", sharpest for a 2K screen at 100 % (crisp straights, slightly heavier bends, whole-pixel gaps), with its generator functions. |
| [third-opinion/set-i.html](third-opinion/set-i.html), [set-j.html](third-opinion/set-j.html) | The third AI's comparison pages: G, H and I (and J) side by side, light and dark, a 6x pixel view, a blind mode (names hidden, order shuffled) and picks per icon. Double-click; the two pages link to each other. |
| `third-opinion/*.png`, `*.json` | The third AI's headless-Edge screenshots at 100 / 125 / 150 % (true size and enlarged) and its measurements. |
| `archive/round-102a/` | Round 102a: the icon weight sheet (1, 1.5 and 2 px at 100 / 125 / 150 %, `icon-weight-sheet.png`) and the scripts that made it. His decision then: icons stay 1 px. The round's notes: [docs/history/round-102a-icon-weight.md](../../docs/history/round-102a-icon-weight.md). |
| `archive/round-109a/` | The headless-Edge screenshots and checks of the first comparison page. |
| `archive/round-109b/` | The working files of rounds 109b to 109d: the pixel maps of E (`emap.js`, `maps.txt`), the builders of F and G (`part-f.js`, `part-g.js`, `build.js`, `gen.js`), the screenshot and zoom scripts (`shoot.js`, `zoom.py`), measured boxes and the enlarged renders. They were written for one session; read them as notes, they may not run as they are. |

Not in the repository: his Figma screenshots (`7.png`, `8.png`, `9.webp`; his screenshots are never committed). They stay
in `C:\Users\David Grbic\AppData\Local\Temp\claude\drafting-tool-rounds\round-109b\figma\`. They were measured as about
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

## Open, for when the topic comes back

- Which process makes icons look even at 100 % and sharp enough at 125 / 150 % (none agreed yet).
- A true 100 % Figma screenshot (Edge zoom 100 %, saved as PNG) if exact pixels are wanted.
- His picks on G (G1 / G2 / G3, circle and oval radius, cloud, opacity P1 / P2) or F, if those are still the candidates.
- An automatic "even weight" check (ink per length and peak darkness, straight against bend), suggested by the second AI.
- Fixed independently of the process: grid cells equal (grid B), dashed sample on whole pixels (dashed B), circle and
  oval without a centre dot, the gear redesigned.
- Once decided: one round applies the rule to every icon, rewrites [docs/design/icons.md](../../docs/design/icons.md)
  and adjusts the pixel test (it judges sharpness on whole pixels today).
