# Round 102a: icon line weight, 1 / 1.5 / 2 px (2026-11-08)

Your question: Figma's icons look bolder; could ours use 2 px lines, and would they still be sharp at 100, 125 and
150 %? The comparison sheet answers it with pictures; this note says what it shows. Nothing in the app was changed.

**The sheet** (`icon-weight-sheet.png`, sent to you; 5174 × 5955 px, look at it at 100 % zoom): the real app (left
toolbar, top bar, style bar) at 1 px (today), 1.5 px and 2 px, each at 100, 125 and 150 %, light on the left, dark on
the right. Under each: pipe, freehand, rectangle, dimension, offset, align and the opacity field icon enlarged 4 to
5 times, then the Align menu and the Text menu's alignment icons. Only the line width was changed for the sheet.
A red underline marks an icon whose details run together at 2 px.

## What it shows

| | 100 % (most PCs) | 125 % | 150 % |
|---|---|---|---|
| **1 px** (today) | 1 screen px, sharp | 1 screen px, sharp | 1 screen px, sharp, light |
| **1.5 px** | 1 dark px with a grey edge on both sides: **soft everywhere** | 2 screen px, sharp | 2 screen px, sharp |
| **2 px** | 2 screen px, sharp | 3 screen px, sharp, heavy | 3 screen px, sharp |

- Straight lines can be sharp at any weight if they are drawn on the pixels for that weight. Curves and slanted lines
  (the pipe's bend, the freehand line, circles) always have a grey edge, at every weight; at 2 px the grey edge is
  small next to the dark line, so the curve *looks* firmer. That is the main thing Figma gains.
- **1.5 px cannot be sharp at 100 %**: half a pixel never exists on the screen. On most of your PCs every icon line
  would look like today's blurry spots.
- **2 px** reads like Figma: bold, calm. At 125 % it becomes 3 screen px (2 would look thinner than at 100 %).
- Small details run together at 2 px: in 40 of the 82 icons on the sheet (38 different drawings; red marks), e.g. the grid, hatch,
  arrange and combine icons, the pipe's centre line, the dashes of Cut / Extend / Offset, the fingers of the hand,
  the cloud's bumps, the array squares, the align and distribute bars (the grey inside disappears) and all six text
  alignment icons (the two lines become one bar). At 1.5 px about 15 of them (at 125 / 150 %).
- None of the bar icons is drawn per scaling (that is only the mouse icon in the key caps, in a dialog), so no icon
  had to be shown "as it is".

## What Figma does

Measured on your screenshots: the align icons use a 1 px hairline for the reference line and 2 px bars for the
objects; outline icons (eye, drop) about 1.5 px. At 150 % none of them is pixel-sharp (grey fringes everywhere);
the bolder strokes and grey-on-grey colours hide it. The 2 px blocks of the sheet show that mix ("the Figma way"):
the reference line of the align icons, the ends of the dimension and the frame of the text alignment icons stay 1 px.

## Changing to 2 px would mean

- Redrawing about 38 icons with simpler shapes and more room between details, and moving every line onto whole
  pixels (a 2 px line must sit between pixels, a 1 px line on a pixel), also every filled part.
- The app's sharpening for 125 / 150 % (it redraws every icon in screen pixels) learning the new width rule.
- The pixel test: its sharpness measure keeps working (sharp 2 px lines score at least as well); its check
  "a 1 px line on a whole number" would have to know the width. A small change, not "as it is".

## Recommendation (your decision)

Keep **1 px** and redraw only the icons that look soft today (the pipe's bend, the freehand end, the other curves)
so their curves sit better on the pixels. Reasons: it is sharp at all three scalings now, it was your choice for
150 % in round 52 (2 px "looked bold"), and 2 px costs a redraw of about half the icons. **1.5 px is out** (soft at
100 %). If the sheet's 2 px blocks look better to you, 2 px in the Figma way is the one other option that stays sharp.
