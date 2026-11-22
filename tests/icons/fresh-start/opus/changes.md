# Changes to the icons, and the ones I am least happy with

## Icons whose shape I changed, and why

Moving a line by half a pixel so it lands on a pixel is part of the method and is not listed. These are real changes:

| Icon | Change | Why |
|---|---|---|
| 1 Select | Drawn pixel by pixel like a real mouse pointer. The tail is a little wider. | As an outline, the narrow tail filled up into a grey knot at 20 and 25 px. |
| 2 Edit points | Nodes are 5 × 5 px (same as Polyline). The curve is a true quarter circle. The pointer is a smaller filled copy of the Select arrow instead of the tilted pointer, with a 1 px gap around it. | Same node size and pointer across the family; the tilted pointer had no straight edges and looked soft. |
| 3 Move the view | Middle finger half a pixel taller. At 150 % the fingers are 4 px apart. | Fingertips land on whole pixels; four equal fingers fit evenly at 150 %. |
| 5 Circle | Radius 6.5 instead of 7 (same width as the rectangle). | With radius 7 the outer edge falls between two pixels and looks grey. |
| 7 Revision cloud | Bumps a little flatter (shallow arcs instead of half circles). | So the outermost points of the bumps land on whole pixels. |
| 13 Pipe | Centre line is dash, long dash round the bend, dash. No dots. | 1-pixel dots with 1-pixel gaps read as noise at this size. |
| 14 Belt conveyor | Box 1 px taller at 100 % and 125 %; play triangle drawn pixel by pixel and a little bigger. | The triangle was a grey blob; now it is crisp and exactly centred in the box. |
| 15 Text | Same shape. The grey fill is now the icon colour at 34 % strength. | A fixed light grey only works on white; this fill also works in dark mode and on the active background. |
| 16 Callout | Circle slightly bigger (radius 5); the leader is exactly 45 degrees; the end square sits on it. | The "1" had no room inside the smaller circle. |
| 17 Dimension | The horizontal line is on the middle row, extension lines exactly symmetric. Arrow arms have square ends. | Centred; the last pixel of each arm was half strength. |
| 18 Construction line | Dot 4 px wide, line passes exactly through its centre (same 3:4 slope). | A 3.5 px dot cannot be drawn crisply. |
| 20 Redo | Now the mirror image of Undo. The reference used a circular arrow. | Undo and redo sit side by side and should look like a pair. **Please check that you agree with this one.** |
| 21 Snap | Moved 1 px down. | Centred in its box. |
| 22 Grid | Same 3 × 3 cells, lines moved onto pixel rows. | The reference lines sit exactly between pixels, which is always blurry. |
| 24 Zero point | Circle radius 3 instead of 3.5. | Edges land on whole pixels; the cross lines stay 1 px wide. |
| 25 Measure | Ticks spaced evenly (long, short, long). | Even spacing at every scaling. |
| 26 Settings | Gear made of straight and 45 degree edges only (no curved pieces between the teeth). | Curved pieces between 8 teeth at 16 px turned into grey dots; straight steps stay crisp. |

Colours: in dark mode the red and green accents are slightly brighter (#ef4444 and #22c55e) so they stand out on
#2c2c2c. Light mode uses your colours unchanged.

## The icons I am least satisfied with

1. **Settings (gear) at 100 %.** Eight teeth in 15 pixels is a lot. It reads as a gear and is crisp, but it is busy,
   and it sits half a pixel up and left of the middle (a 1 px line through the centre cannot be centred in 16 px).
2. **Pipe at 100 %.** The two curved walls are smooth, but they still look a little softer and lighter than the
   straight walls next to them, and the centre-line dash on the bend is soft.
3. **Snap (magnet) at 100 %.** It is small; the two pole caps make it read a bit like the letters "AA", and the inner
   bend has a radius of only 1.5 px.
4. **Grid at 150 %.** With 2 px lines and 4 px cells it is the darkest, heaviest icon in the top bar.
5. **Bent line and Freehand line at 100 %.** Smooth, but where they are nearly flat or nearly upright they spread over
   two pixels and look slightly lighter than a straight line.
6. **Half-pixel centring at 100 % and 125 %.** Icons that have a 1 px line through their exact middle (Zero point,
   Dimension, Settings, Grid at 100 %) cannot be centred in an even-sized box; they sit half a pixel off. This is a
   rule of the pixel grid, not a bug. At 150 % (2 px lines) they are exactly centred.
7. **Red on the dark active background** (Construction line, Axes) has less contrast than the white parts.
