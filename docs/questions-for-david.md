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
   Auto of 0.35 m (it would then fit inside most belts again)?
2. **A size given to a selected object also becomes the tool's next size** (the round 33 rule for every style, kept for
   Auto): one label typed to 2 mm makes the Text tool draw 2 mm (Auto off) from then on, until `Auto` is clicked with
   nothing selected. Is that right for sizes, or should a size typed for a selection leave the tool on Auto?

## From round 83 (tooltips)

1. **Tool buttons with a panel show no tip** (Rectangle, Circle / Oval, Triangle, cloud, pipe, conveyor, callout, arrow,
   freehand, dimension, Helpers, Crop): the panel opens after 0.15 s and a tip would cover it, so these buttons
   show the panel only, and their key (R, C, I, U …) is not seen there. Fine as it is, or should each panel's heading show
   the tool's key as a key cap?

## From round 84 (left toolbar tidy)

1. **18 buttons, not 16:** the brief said the left toolbar should end with 16 buttons. It had 21; moving Measure, Snap
   point and Cut from plan leaves 18, and nothing else was to be added or removed, so it has 18 now (Select, Edit points,
   Move view | four shape buttons | Line, Polyline, Arrow, Bent line, Freehand, Pipe, Conveyor | Text, Callout |
   Dimension, Helpers). Fine, or should two more move somewhere?

## From round 85 (side handles as bars)

1. **Middle grips on closed shapes:** the rule agreed for this round names closed polylines and free shapes among the
   line-like objects with a middle grip on every straight piece, but closed shapes have never had them (an open item since
   round 32), and the round was not to change behaviour, so they still have none: only the four bars of their frame. Should
   a closed polyline or free shape get a bar in the middle of every straight piece too (a rectangle made a free shape would
   then show its four piece bars right on its frame's four side bars)?
