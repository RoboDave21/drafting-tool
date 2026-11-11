# Set L ("solid"): one fuller line for icons with bends (round 115b, 2026-11-11)

**In short.** Icons that mix bends and straight lines get one fuller line for their whole outline, straight parts included:
**1.4 px at 100 %**, **2 screen pixels at 125 / 150 %**. At 1 px every bend has to cross from one pixel row to the next,
and there it becomes two half-grey pixels: the weak, wide spot you see as a "shadow" or a thicker-looking bend. At 1.4 px
the weakest spot of every bend still has a dark core (about 0.75 or more), so the whole outline looks like one pen. Straight
parts stay sharp: one full dark pixel with an equal faint pixel (0.2) on each side, never shifted one way. Thin details
(the pipe's centre line, the finger lines, the callout's 1, the snap point's cross) stay 1 px and full black, as in Figma.
Icons of only straight lines (line, arrow, rectangle) are not in the set. Open `set-l.html` (double-click, Ctrl + 0).

**Honest verdict at 100 %:** the outlines read clearly heavier than the 1 px line, arrow and rectangle beside them (about
1.3 to 1.8 times the ink of Set I; the simplified magnet less). They are even and sharp, not blurry; whether that weight is right beside 1 px icons is
the question this set answers (round 102a found 2 px too bold; 1.4 px is in between). At 125 / 150 % the 2 px outlines on
whole pixels are crisp everywhere.

## The rules
1. One width W per icon for its whole outline: 1.4 px at 100 % (the 20 px and the 16 px icons alike), 2 screen px at 125 / 150 %.
2. Straights on pixel centres at 100 %, on whole pixels at 125 / 150 %; paired walls mirrored about the icon's middle.
3. Drawn once for 100 %, redrawn per scaling in screen pixels: listed key lines go where their kind wants them (outline,
   hairline, edge of a filled mark), the rest in proportion. Where a hairline must run exactly between two outlines, the
   outlines are an odd number of screen pixels apart (pipe, snap point, callout).
4. Gaps: at least 2 clear pixels between outlines, 1 next to a thin detail. Where a drawing could not keep that, it was
   simplified (the magnet) rather than squeezed.

## The pilot (100 %, weakest bend: the darkest pixel the centre line passes through, at its worst spot)
| W | pipe | circle r 6.5 | circle r 6.25 | rounded rect r 4 |
|---|---|---|---|---|
| 1.0 | 0.65 | 0.54 | 0.58 | 0.60 |
| 1.25 | 0.71 | 0.67 | 0.71 | 0.73 |
| 1.35 | 0.85 | 0.72 | 0.75 | 0.78 |
| **1.4** | **0.85** | **0.74** | **0.78** | **0.81** |
| 1.5 | 0.86 | 0.79 | 0.83 | 0.85 |
1.4 is the smallest width where every bend keeps about 0.75; 1.5 adds 7 % more ink for little gain. The 16 px icons
looked no more crowded at 1.4 once the magnet was simplified, so one W for both grids.

## Per icon
- **Pipe:** walls 2.5 / 10.5, bend concentric (radii 11 / 7 / 3) so the dot lands exactly on a pixel at 45°; centre line a 1 px dash, dot, dash; 125 / 150 %: equal clear gaps 3 | 3 and 4 | 4.
- **Hand:** four fingers with round tips, one round arc from the little finger to the thumb (no flat bottom), finger lines 1 px; clear inside the fingers 1 / 2 / 2 / 1 (100 %), 2 / 3 / 3 / 2 (125 %), 3 / 3 / 3 / 3 (150 %).
- **Circle / oval:** no centre dot; top, bottom and sides a quarter pixel off the pixel centre, so they match the diagonals.
- **Rounded rectangle:** exactly the outer box of the crisp rectangle at every scaling; corners r 3.
- **Freehand:** your plain wave (B), fuller line, round ends.
- **Cloud:** six round bumps on a rectangle, the middle ones a pixel higher and lower (a heap cloud, squared off), round corners, clear cusps. Alternative: a square cloud of eight bumps. A first try with bumps bigger than a half circle looked like a cog and was dropped.
- **Callout:** ring r 5.25, so the 1 has 2 clear pixels above and below (3 at 150 %); the 1 full black on whole pixels (2 px wide at 150 %, where 1 px cannot be centred); 45° leader to a square dot.
- **Snap point:** lines and pink cross 1 px as today, pink ring fuller, an odd number of pixels across so the cross is its middle.
- **Undo / redo:** undo today's hook (chevron head, straight shaft, a U of r 4 turning back), redo today's circle with an L-shaped head, both fuller; the round mirror of redo is undo's alternative (switch "L undo").
- **Magnet:** simplified: the outlined horseshoe had no clear inside at 1.4 px, so one U line with two filled pole tips.
- **Rotate by reference:** today's drawing with the fuller arc, a shorter head (fits 16 px), the 2 x 2 pivot.
- **Opacity (no frame):** a 4 x 4 lattice of squares, faint top left to full bottom right. Alternative: black squares that grow towards the lower right until they join (a halftone). Drawn per scaling in whole pixels.

## I against L (measure.js, all icons each set has; median of the icons, worst icon in brackets)
| | weakest bend 100 % | 125 % | 150 % | straight core 100 % | ink per px, straight / bend, 100 % |
|---|---|---|---|---|---|
| A today | 0.72 (0.53) | 0.64 (0.57) | 0.67 (0.53) | 1.0 | 1.0 / 1.0 |
| I | 0.64 (0.52) | 0.72 (0.65) | 0.84 (0.67) | 0.83 | 1.01–1.06 / 1.03–1.09 |
| L | **0.88 (0.73)** | **1.0 (0.96)** | **1.0 (0.95)** | **1.0** | 1.40–1.51 / 1.38–1.52 |
J (0.86 at 100 %) and K (0.70) are in `measure` output too; J's filled outlines are only partly measurable (the script follows
stroked lines). My "weakest bend" is stricter than Gemini's (its circle 0.77, mine 0.60 for the same icon): compare within this table.

## Checked, and not
Checked in headless Edge from `file://` at 100, then 150, then 125 %, light and dark: true size and enlarged (screenshots
`set-l-true-*.png`, `set-l-zoom-*.png`), real mouse clicks on picks, blind mode, reveal, the L alternatives, the softer-colour
checkbox and the 6x view (no errors). Not checked: his real screens (the look at true size on the 2K monitor decides).

## Unsure
- The weight beside the 1 px icons at 100 % (the main question). The "softer icon colour" checkbox (85 %) lightens all rows.
- The pipe's dashes run partly on the bend, where a 1 px line is soft like the bent line; they are short.
- The redo head (and the round undo's) looks like a filled corner at 125 %. The magnet and the bigger callout ring change today's idea a little.

Files: `set-l.js` (the set), `set-l.html` (the page; adds K's column when `../set-k/set-k.js` exists), `ij.js` (Sets I and J
generated from `third-opinion/set-j.html`, unchanged), `measure.js` (the measure), screenshots.
