# Questions for David

Part of the handover notes: start at [START.md](START.md). The questions that still matter most across all rounds, for a
feedback conversation with him (the master chat goes through them). Each names the round it comes from; the full question
lists of every round are under the history entries (*Questions for David, never answered*), the last rounds also in
[open-items.md](open-items.md). When a question is answered, write the answer into the feature file's Decisions table and
remove it here.

## Dimensions and text sizes

1. **The new sizes on his real plans** (rounds 58, 66, 66b): is 1.4 mm right for new text (his plan's labels are 1.5 mm, 1.8 is
   one step up), 0.25 mm for new lines, and do dimensions at 0.25 mm look too heavy next to the plan's hairlines (0.1 is one
   click)? Do the dimension arrowheads and the extension lines look right now with thin and thick lines, on the screen and
   printed?
2. **Arimo** (round 67): do the letters look good on his screen and on paper? Is the PDF size fine (+28 KB per text style used)?
   He chose A, the font size kept (a 1.4 mm text has 1.35 mm capitals): still right?
3. **Angles** (round 28, open since then): the angle typed while drawing a line counts counter-clockwise (0° right, 90° up, like
   AutoCAD), but the angle field of a selected line in the bar counts clockwise (it shows −30 for that line). Should the bar's
   field change to counter-clockwise too (boxes keep their clockwise angle)?

## Hatches

4. **Printing and sizes** (rounds 53c, 53d): do the walls (ANSI, 55 mm apart in reality, 0.05 mm lines) and Earth print well
   enough? Does Organic look plain and serious enough in his digesters at 1:100 / 1:200? Is the Auto width's minimum of
   0.03 mm too thin for his printer?
5. **The menu and the right-click entries** (rounds 53, 63): should the hatch angle turn with a turned shape (now it stays, as in
   CAD)? Is it right that the menu stays open after a tile? Should `Remove fill` / `Remove hatch` also make the next shapes
   of that tool unfilled / unhatched (now yes, like the style bar)?

## Colour picker and palettes

6. **The picker** (rounds 48, 51): does it fit and feel easy (where it opens, its size)? Is a click outside = keep and Esc = back
   what he expects? Does the eyedropper work on his PC (click it, then click a colour anywhere on the screen)? In OKLCH, is it
   clear what each bar changes, and is the hex field under the switch useful?
7. **Palettes per drawing** (round 62): does a new drawing show the standard colours, and does an edited drawing keep its own
   places after saving and opening? Should `Reset to default colours` also put the own colour back (now it keeps it)?

## Fields and steps

8. **The steps** (rounds 43c, 54, 66): are 0.1 m per key press and 1 m per wheel notch right for Size and Position in his m
   drawings? The Position angle now goes 15° per wheel notch and 1° per key (one rule for all angles): keep it, or back to 1°
   on the wheel? Is 0.1 mm per key press right for the text size? Would he like the fine / rough pair for the angle (wheel 1°,
   keys 0.1°)?
9. **The fields** (round 54): are they narrow enough, or too narrow somewhere (`X` / `Y` with big site coordinates in mm)? Esc now
   throws away what was typed (it used to keep it like Enter): good?

## Pipes and conveyors

10. **Pipe standard values** (round 31): DN450 5D 1105 mm and DN600 2D 610 mm are estimates: please check. Are 2D / 3D / 5D the
    names he uses? Is the label where he wants it (above the longest straight piece)? Cut through a bend: the piece that stays
    ends where the bend began (the weld seam): right, or would he rather keep the bend (round 43)?
11. **Conveyors** (rounds 50, 57, 57b): does the helix hint at both ends read as a screw, and do the chevrons read right in size
    and spacing at 1:100 and 1:400, printed? Should a screw cut in two keep a motor on both pieces (now yes)? Should the pipe
    size and the conveyor's type and size also be per drawing (now they stay on the PC, like Circle / Oval; round 61)?

## Hover panels, callouts, the shortcuts window

12. **Hover panels** (rounds 37e, 49): is 0.15 s the right rest before a panel opens, and does switching between panels feel
    right? Is it right that resting on a tool button closes an open click menu (Text, Lines, Fill …), and that a click never
    closes a hover panel?
13. **Callouts** (round 64): do the sizes look right on his plans (the circle 3.5 mm across for one digit at 1.4 mm text, the
    40 mm note width)? Should the next number fill gaps (now: highest + 1)? Should a copy keep its number instead of getting
    the next one? Is N a good key, and should notes get `Align`?
14. **The Keyboard shortcuts window** (rounds 65, 65b): are the six categories and the grouping right, and is the search
    useful? Does it still scroll on his screen? If so, which screen and Windows scaling.

## Older items

15. **The work PC and old tools** (rounds 9, 10, 14): did `Setup.cmd` work on the work PC without admin rights (what did it
    say; does a double-click on a `.dtool` open it; does Greenshot's "Drafting tool" work)? Does he keep the scissors (cut a
    piece out of the plan) now that he knows what they do? Confirm three choices the AI made: picture files through `Import`
    become plans, a dragged PDF becomes a plan, plans are locked when imported.

## Architecture (round 71)

From the audit ([architecture.md](architecture.md), the matrix): places where related tools differ and nobody decided it.
Nothing changes before he answers.

- **A1. Direction guides for more tools** (rounds 44, 44b, 57, 59, 64 gave them to lines, arrows, polylines, pipes,
  conveyors, construction lines, callouts and Rotate by reference): should the second point of a dimension, the measuring
  tool and the ends of a bent line get them too, and a dragged dimension end the extension guide like a line end?
- **A2. Guides in Edit points:** a dragged point keeps its neighbours' extensions, but gets no 90° / horizontal / vertical
  from a neighbour (round 44 left it out). Wanted?
- **A3. Esc after a callout** clears the selection; after a dimension or a snap point the new one stays selected (so Ctrl+C
  or Ctrl+G work at once; rounds 17, 23). Callouts the same as dimensions (round 64)?
- **A4. Live preview on hover** (round 55: Combine, Join lines, Align, Distribute). Should other one-click changes show it
  too: Mirror, the order buttons, Remove fill / hatch, Reverse direction, Make pipe, `Shape ▸`, Apply this style to all?
- **A5. Freehand lines** cannot be joined (J), continued (+) or reversed like lines and polylines (round 21). Should they?
- **A6. Resize with two points** asks the real length in a dialog; Resize by a factor, Offset and the middle grip take a
  typed value in a box at the mouse (rounds 39, 43, 60). A box at the mouse for it too?
- **A7. Where choices are kept:** how a tool draws (colours, widths, arrowheads, cloud bumps, dimension decimals) is kept per
  drawing (round 61); which form comes next (pipe size and bends, conveyor type and size, callout kind, Circle / Oval,
  construction line kind, the Offset distance) stays on the PC. Is that the rule for new tools? (Question 11 asks the pipe
  and conveyor part.)
- **A8. Typed values for callouts:** round 28 left typed sizes out for dimensions, bent lines, freehand and text on purpose;
  callouts (round 64) have none either, never discussed. Keep it so?
