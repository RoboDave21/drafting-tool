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
- **Round 119b, the rounded icons sharp at the even black level** (round 119's black level: his answer "most even on 2"):
  open `tests/icons/round-119b/sharpness.html` on the 2K screen and the laptop, light mode first: which of the seven
  numbered ways makes the hand, the cloud and the pipe look sharpest while the black level stays as even as 2? Number 5 is
  in the app; another pick changes a few numbers (6 also moves the pipe's and the hand's walls onto whole pixels). At 100 %,
  his main screen, 6 measures sharpest for the pipe and the hand (the pipe reads 1.04 px wide against 1.22 for 5). Still
  open from round 119: does the opacity icon's fade (the last part of `tests/icons/round-119/black-level.html`) look even?
