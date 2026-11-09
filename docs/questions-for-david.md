# Questions for David

Part of the handover notes: start at [START.md](START.md). The place for questions that still matter across rounds, for a
feedback conversation with him (the master chat goes through them). Each names the round it comes from. When a question is
answered, write the answer into the feature file's Decisions table and remove it here.

**All questions of rounds 1 to 71 were answered on 2026-11-07** in the feedback conversation with the master chat (the 15
collected in round 68 and A1 to A8 of the round 71 audit). The answers are in the Decisions tables of the feature and design
files ("Confirmed by David, 2026-11-07"), the changes he decided are rounds 73 to 81 in [open-items.md](open-items.md),
"Planned next", and the whole list is in the history entry of round 72
([history/rounds-68-90.md](history/rounds-68-90.md)).

New questions go here.

- **Round 110, the Array panel's fields in mm:** in a drawing in mm, `Diameter` and the centre's `X` / `Y` do not fit 6
  digits (`123456 mm`; the centre's `-12345.6` neither); in m and cm they do. Widening them moves the panel's second column
  4 px to the right (or the Diameter field past the arrow button above it). Should they get wider like Position and Size
  (the centre's X / Y can be negative), or stay as they are?

- **Round 113, the mouse pointer per function:** Copy style now shows its pointer (eyedropper, then brush) as soon as it
  starts, everywhere over the drawing. It was the only function whose pointer showed only over objects; every other one
  already shows its pointer everywhere. The gap is a different one: several functions show the same plain crosshair as
  drawing a line, so the mouse does not tell them apart. Which should get their own pointer?

  | Function | What the mouse shows today | Suggestion |
  |---|---|---|
  | Select | arrow; over an object the move arrows; over handles the resize or turning arrows | keep |
  | Edit points | arrow; over a point the move arrows; over an edge a crosshair (adds a point); over another shape the hand | keep (it works like Select) |
  | Move view, Space, middle mouse | open hand everywhere, a gripping hand while dragging | keep |
  | Drawing tools (shapes, lines, pipe, conveyor, callout, dimension, construction line, snap point) | crosshair everywhere | keep (the blue toolbar button shows which one) |
  | Text | text cursor (I-beam) everywhere | keep |
  | Cut, Extend, Offset | their own pointer everywhere (pick box with scissors / with an arrow to a bar / two parallel lines); Offset's side step a crosshair | keep |
  | Background: Pick colour | eyedropper everywhere | keep (already like Copy style) |
  | Fill inside: Pick areas, All | paint bucket with + (Shift: −) everywhere | keep |
  | Rotate by reference | crosshair, the same as drawing a line | **a crosshair with a small turning arrow** |
  | Resize (by a length or a factor) | crosshair, the same as drawing a line | **a crosshair with a small double arrow** |
  | Measure | crosshair, the same as drawing a line | a crosshair with a small ruler, or keep |
  | Set zero point, plan scale (two points), Export window, Array: Pick centre, Cut out, Free crop | crosshair (Free crop: a hand over its first point) | keep (one click step, the bottom bar says what to click) |
  | Crop | arrow; inside the picture the move arrows; handles the resize arrows | keep |
  | The colour picker's eyedropper | Windows' / Edge's own magnifier | cannot be changed |

  A new pointer is drawn by the pointer rule (white with a sharp black edge at 100 / 125 / 150 %).
