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
- **The icons, a fresh start:** his pick on the 2K screen at 100 % (2026-11-23) is ChatGPT Astra's page
  `tests/icons/fresh-start/astra/icons.html`, with the magnet of `astra/icons-1px.html`; the colours stay as in the app (red
  and green in Axes, the red construction line, the grey T). He sends Astra `astra/task-2.md`. Still open: does Astra's page
  also look right on the 4K screen at 150 % (he looks at the page Astra hands back)? Who draws the app's other icons (about
  160) Astra's way: Astra itself in groups, or a build session by Astra's `RULES.md`?
- **Round 119, the opacity icon:** does the fade of Set L's 4 x 4 squares (the last part of
  `tests/icons/round-119/black-level.html`) look even now?
