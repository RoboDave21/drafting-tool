# Questions for David

Part of the handover notes: start at [START.md](START.md). The place for questions that still matter across rounds, for a
feedback conversation with him (the master chat goes through them). Each names the round it comes from. When a question is
answered, write the answer into the feature file's Decisions table and remove it here.

**All questions of rounds 1 to 71 were answered on 2026-11-07** in the feedback conversation with the master chat (the 15
collected in round 68 and A1 to A8 of the round 71 audit). The answers are in the Decisions tables of the feature and design
files ("Confirmed by David, 2026-11-07"), the changes he decided are rounds 73 to 81 in [open-items.md](open-items.md),
"Planned next", and the whole list is in the history entry of round 72
([history/rounds-68-onwards.md](history/rounds-68-onwards.md)).

New questions go here.

## From round 75 (Auto sizes)

1. **Conveyor labels in Auto:** Auto text is 1.4 m in the plant for every label, conveyor labels too (as agreed). His
   readings of 2026-11-07 put conveyor labels at about 0.35 m in the plant (1 / 1.2 / 3.5 mm): at 1:400 an Auto conveyor
   label is 3.5 mm and goes above an 800 belt (2 mm wide) instead of inside. Keep 1.4 m, or give conveyor labels their own
   Auto of 0.35 m (it would then fit inside most belts again)? *(Round 89: he can now give conveyor labels a fixed size that
   only the Conveyor tool keeps, his own use case; whether conveyor Auto should differ is still open.)*

(Question 2, "a size given to a selected object also becomes the tool's next size", is answered by his round 89 wish: yes,
per tool; [features/style.md](features/style.md), row "Style per tool".)

## From round 84 (left toolbar tidy)

1. **18 buttons, not 16:** the brief said the left toolbar should end with 16 buttons. It had 21; moving Measure, Snap
   point and Cut from plan leaves 18, and nothing else was to be added or removed, so it has 18 now (Select, Edit points,
   Move view | four shape buttons | Line, Polyline, Arrow, Bent line, Freehand, Pipe, Conveyor | Text, Callout |
   Dimension, Helpers). Fine, or should two more move somewhere?
