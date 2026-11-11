# Set K: soft and even (round 115a)

**In short.** Set K takes Gemini's Set I, the set David liked best, and tunes every icon by measuring its pixels instead of
by eye. Open `set-k.html` by double-click (browser zoom 100 %): toolbar strips at true size beside line, arrow, bent line,
edit points and the rectangle, then a table with A today, I, J, K and L (Set L's column appears by itself when its file is
there), light and dark, an enlarged pixel view, blind mode and picks (kept in the browser).

## The rules of the set
1. One line width per icon, 1.0 to 1.1 screen pixels at every scaling (the app's own rule: 1 screen pixel lines at 125 / 150 %).
2. Where straight walls meet a bend, the straights are softened by the same amount on both sides (paired walls mirrored),
   so straight and bend look equally dark. Icons of straight lines only are not part of the set.
3. Every bend's radius and centre is chosen by measuring (`measure.js`): the darkest pixel along the whole outline should
   stay about the same, with no flat dark bars and no pale spots.
4. Details stay crisp and full strength on pixel centres: the callout's 1 (whole pixels), the snap point's cross and corner,
   the magnet's pole lines, the arrowheads of undo, redo and rotate, the rotate dot.
5. Every icon is drawn for its scaling (100 / 125 / 150 %) in whole screen pixels, so it is centred and sharp at each.

## A finding the tuning relies on
Edge draws a path that contains curves with horizontal edges in quarter-pixel steps, vertical edges exactly: a line at
y 2.7 comes out 75 / 25 %, the same line at x 2.7 83 / 22 %. Paths of straight lines only are exact both ways. Measured on
this PC's graphics card and with the graphics card switched off (same pixels), and the enlarged canvas view gives exactly
the pixels of the screen. So a horizontal wall can only be crisp (100 %) or 75 / 25 inside a curved icon; K places
horizontal and vertical walls separately (for example pipe: vertical walls at 2.7 / 10.3, horizontal at 2.75 / 10.25).

## Per icon: what changed against I and why (numbers: darkest pixel along the outline, 10th to 90th percentile, 100 %)
| Icon | Change | I | K |
|---|---|---|---|
| Pipe | elbow smaller (outer radius 9.6 instead of 10.8), legs 5 px instead of 3.8; a round dot exactly mid-bend; on the 45° diagonal exactly one clear pixel each side of the dot | 70–96 | 67–91 |
| Move view | I's hand, palm bottom moved to 17.5; at 125 / 150 % fingers re-spaced so all four gaps are equal and the seams crisp | 74–95 | 82–99 |
| Snap magnet | inner legs 6.3 / 9.7, inner bend lower (9.6) | 73–98 | 82–98 |
| Undo | arrowhead tip on a pixel centre (crisp), hook radius 3.9, line 1.0 | 75–94 | 70–76 |
| Redo | today's round arrow, its arc ending at 45° into the crisp L-shaped head | (A 67–100) | 76–87 |
| Rotate by ref. | radius 5.35, line 1.0 (I's 5.25 had pale spots down to 39 %) | 63–93 | 75–85 |
| Circle | radius 6.6, line 1.0: no flat bars (today) and no pale sides (I) | 66–89 | 76–93 |
| Oval | 7.6 × 5.4 | 65–95 | 73–93 |
| Rounded rect. | the rectangle's size, radius 3.5, softened inwards: straights and corners both about 77 % | (A 83–100) | 73–78 |
| Freehand | the approved soft B wave, square ends, line 1.1 | (A crisp stairs) | 69–92 |
| Callout | ring radius 4.3 round 12.5 / 7.5; the 1 drawn in whole pixels (100 %); leader at 45° through pixel centres | 71–98 | 80–94 |
| Snap point | pink ring radius 3.35, line 1.1; corner and cross unchanged | 69–84 | 76–84 |
| Cloud | 3 + 2 bumps, each sweeping 200° (deeper, round, a clear V cusp between bumps); alternative: 240°, deeper still | (A 64–68) | 84–89 (alt 79–91) |
| Opacity | rounded frame filled with dots fading from top left (12 %) to bottom right (100 %): 100 % 5 × 5 one-pixel dots, 125 % 4 × 4 two-pixel, 150 % 5 × 5 two-pixel; alternative 3 × 3 larger dots (2 / 3 / 4 px) | – | – |

At 125 / 150 % K (1 screen px lines): pipe 69–86 / 67–89, hand 76–97 / 75–98, magnet 83–98 / 83–100, rotate 75–90 / 76–96,
circle 75–93 / 75–95, oval 71–86 / 71–92, callout ring 81–90 / 75–91, cloud 83–98 / 85–95, rounded rect. 67–91 / 80–89.
I and J are scaled by the browser there (1.25 / 1.5 px lines, ink 130–160 % of K's), so they look heavier than K and the
references beside them.

**The pipe hypothesis.** In I the clear gaps on the 45° diagonal are in fact equal (2.1 px each side, measured); what
differs is the darkness of the three lines there: inner wall 81 %, dash-dot centre only 59 % (a pale dash), outer wall 96 %.
So the geometry is right and the pixels make it look off: confirmed in part. K keeps the gaps equal (one clear pixel each
side, 2.12 / 2.12 px) and makes the dot clearer (85 %; inner wall 100 %, outer 91 %).

## What I am unsure about
- Pipe: the clear gaps are equal, but the middles of the three lines are 3.9 and 3.5 px apart: the tight inner bend
  (radius 2) carries its ink towards the corner. A larger elbow (centre 13.5) measures more even but is the oversized look
  he disliked; I chose the smaller one.
- Undo is the palest icon (about 75 %): its shaft is horizontal inside a curved path, so it can only be 100 or 75 %, and
  100 % would make the shaft crisper than the hook.
- The rounded rectangle is visibly softer than the crisp rectangle next to it (the rule says so; he may prefer crisp straights).
- At 150 % K follows the app's 1 screen pixel lines; on the 4K screen it may look light. The 150 % opacity lattice is dense.
- All checks ran in headless Edge on this PC (Intel UHD 630); his work PC's graphics card was not measured.

## How it was measured
`node tests/icons/set-k/measure.js --dpr 1 --sets A,I,K [--ids pipe] [--profile]`: draws each stroked part alone in headless
Edge, walks its centre line, gives every inked pixel to the nearest point, cuts the line into 1 px pieces and reports per
piece the darkest pixel within 0.75 px along and 1.2 px across the line, and the ink per length, grouped as straight (S) or
bend (B) by direction; rays across the icon report the strokes they cross and the clear gaps. A search script (in the round
folder) tried every combination of radius, centre and wall position and ranked them by evenness; the look at true size and
enlarged decided between the top few. Screenshots: `k-true-*.png` (both themes), `k-zoom-*-light / dark.png`.
