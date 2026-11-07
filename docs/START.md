# Drafting Tool: start here

Read this file completely at the start of every session; it is the only file everyone reads. Then read
only the files the [map](#map-what-to-read-for-your-task) below names for your task, and
[design/guidelines.md](design/guidelines.md) plus [design/icons.md](design/icons.md) for anything visible.
[README.md](../README.md) is David's user manual.

## What the app is

**What it is.** A browser app for rough, scaled layout sketches of biogas plants on top of PDF plans:
import a plan, set its scale, draw shapes, lines, text, dimensions and freehand lines in real units,
save the drawing, export PNG or PDF. Later also process flow diagrams.

**Where it lives.**
- Local folder: `C:\Users\David Grbic\Coding\Programs\drafting-tool`
- GitHub (private): https://github.com/RoboDave21/drafting-tool, branch `main`

**How to run it.** Double-click `index.html` (Edge or Chrome). No installation, no build step.
Optional, once per PC: `Setup.cmd` lets Windows open `.dtool` files and Greenshot send screenshots
to the tool (section 9, "Opening files from Windows"; `Uninstall.cmd` undoes it).
For automated testing serve the folder: `python -m http.server 8765` and open `http://localhost:8765`.

## Working with David

David Grbic works in the biogas plant business. He is **not a programmer**.

- **Process that works:** first agree in plain language on what a change should do (short list of
  behaviour, ask only the decisions that are really his), then build it, test it yourself in a
  browser, and hand over a version he can test. Do not explain implementation steps.
- **Reporting:** say plainly what was tested and what was not. Keep answers short and non-technical.
- **After every round of changes:** update `README.md` (manual) and this file (features, history,
  open items), commit, and push to GitHub. He asked for GitHub to be the place to continue from.
- **UI preferences he stated:**
  - Styling must be one click. His main complaint about PowerPoint: colours, line width and shape
    changes hidden in separate menus.
  - Keep the bars compact. Rarely used or tool-specific options go into a small pop-up (examples:
    the text colour menu behind the `A` button, the smoothing panel next to the freehand button)
    instead of another row in the style bar. Tool options belong next to their tool and appear on
    hover only; panels that stay open while drawing distract him.
  - One own colour instead of a growing list of custom colours (his choice after the list kept growing).
  - He especially likes **Copy style**. Keep it.
  - Align and Combine are small menus behind buttons in the style bar (rarely used, would otherwise
    add 13 buttons). Snap and Grid are toggles in the top bar.
- **How he uses it:** real biogas plans, often A0 with many lines. He moves around the plan all the
  time, so speed of panning and zooming matters a lot.
- He writes in English, sometimes quickly with typos. The interface language is English.

(Since round 40, "this file" in the list above means the notes under `docs/`: see the last rule below for
what to update after a round.)

## Rules every change must follow (short)

The full rules are in [code.md](code.md) ("Rules every change must follow"), [design/guidelines.md](design/guidelines.md)
and [design/icons.md](design/icons.md).

- **Plain JavaScript, no build step, no ES modules**, no `fetch` of local files, no Web Workers: the app
  must keep working when `index.html` is opened by double-click (`file://`).
- **After every finished change in the drawing call `DT.commit()`** (undo step and redraw); while
  dragging call `DT.refresh()` instead.
- **Styling goes through `apply(patch)`** in `ui.js`; shown style values are read through
  `DT.drawnStyle(s, k)`. `DT.drawShape` draws for the screen and the export alike: never draw shapes
  another way.
- **Interface colours are tokens** at the top of `css/style.css` (light and dark), never hex codes in new
  controls; check both modes. **Icons** are drawn on the grid they are shown at, 1 px lines, never scaled.
- **Sharp at every scaling** (round 52, his rule): everything visible sharp, aligned and centred at Windows scaling 100 %
  (most of his PCs), 150 % and 125 %, light and dark: sizes in multiples of 4 px (controls 24 px high, square icon buttons
  24 × 24), bars a whole number of screen pixels high, hairlines and small gaps in `var(--hair)` / `var(--g2)`, the existing
  classes so `snapIcons` and `pixelIcon` place and redraw it; every pill evenly inside its grey track, the gap to the track's
  edge the same on all four sides (round 52b, his wish: check it every round). Rule: [design/guidelines.md](design/guidelines.md), "Sharp at
  every scaling"; test pattern: [testing.md](testing.md), "Sharp at every scaling" (`node tests/pixels/audit.js`).
- **Which tests to run** (round 62, his rule: "why run a pixel test when nothing visible changed? It needs to be logical"):
  always the change itself in a browser with real mouse and keys; **nothing visible changed** (behaviour, data, saving behind
  the UI): no pixel test; **something visible changed**: the pixel test only for the screens that changed (`node
  tests/pixels/audit.js 1,1.25,1.5 light,dark <screens>`, a new screen added to the test first); **the bars or shared styling
  changed** (CSS tokens, spacing, fonts, icons in general): the full run; **the Text menu test** only when text styling or the
  Text menu is touched; exceptions judged sensibly, and the report and the history entry say which tests ran and why.
  Details: [testing.md](testing.md), "Which tests to run".
- **Number fields** (round 54): every new or changed number field follows [design/fields.md](design/fields.md) (fixed width, a
  multiple of 4 px, for its longest standard value; the unit inside; the steps of its kind: the wheel rough, Up / Down fine, Shift
  bigger; Enter / Tab take, Esc throws away; limits; greyed never hidden; add it to the inventory there and to the pixel test).
- **One consistent design:** the soft menu style, hover panels that only close when the mouse leaves (one at a time, all
  through ui.js `hoverPanel`, round 49),
  greyed (not hidden) settings, buttons that never change place. See [design/guidelines.md](design/guidelines.md).
- **Agree first, then build, then test yourself in a browser** ([testing.md](testing.md)) and say plainly
  what was tested and what was not. Do not explain code to David.
- **Never commit `.dtool` drawings or exported plans** (PDF / PNG): they can contain customer data.
- **When a round is done:** update `README.md` (the manual), the matching feature and design files under
  `docs/`, [open-items.md](open-items.md), the "Current state" below, and add a history entry at the end of
  the newest file in [history/](history/index.md); then commit and push to GitHub (`origin`, branch `main`).

## Current state (2026-11-07, after round 67)

- Rounds 1 to 67 and 53b to 53d are built and pushed (latest app change: round 67, **the drawing's font is Arimo** (his choice of round 66), Google's free twin of Arial: every text of the drawing on the screen, in the PNG and in the PDF in the same letters, shipped in `lib/` (the variable font on screen, the static files embedded in the PDF, loaded only on a PDF export), loaded before the first frame and every export; the same widths, so old drawings keep every label and line break (measured: identical), the baseline kept at Arial's place, `DT.CAP` kept (capitals 1.35 mm at 1.4 mm, his decision asked); in the PDF every character Arimo has stays real, searchable text (≈ ≤ ≥ → Δ ± ° µ € Greek, Cyrillic) and each line is spaced exactly as on the screen (kerning; before, a line could run past its frame), +28 KB per text style used; ⌀ and ∅ become Ø when typed, pasted, in old drawings once on opening and in the pipe table (details: [features/style.md](features/style.md), row "Drawing font Arimo", [features/files-export.md](features/files-export.md), row "PDF text in Arimo"); before that round 66, three of his wishes: **Offset on construction lines** (click it, type the distance, click the side: another endless construction line, parallel at that distance; one undo step; where a line lies on one, the line is taken), **dimensions with the arrows' heads again** (Filled / Open / Dot in the dimension panel under the decimal places, the size of an arrow's of the same width, the extension lines 1 mm off the points as before round 58 and, round 66b, beyond the dimension line by the arrowhead's wing + 0.5 mm + half the line width (0.9 mm at 0.1 mm, 2.7 mm at 1 mm); round 58's slender heads and text-height parts gone, also on dimensions drawn since then; older dimensions pixel-identical), and **the text size field**: the wheel walks the list, Up / Down 0.1 mm (first agreed 0.01, his change during the round), Shift 1 mm, up to 2 decimals (details: [features/modify.md](features/modify.md), [features/style.md](features/style.md) row "Arrowheads", [design/fields.md](design/fields.md)); before that round 65, **the Keyboard shortcuts window organized**, his report: a wall of text, hard to read and to find something: a search field next to the title, a pill switch of six categories (`General`, `View & snap`, `Draw`, `While drawing`, `Select & edit`, `Arrange & modify`), the chosen one in two even columns of short sections, the action on the left and the keys on the right as key caps (a mouse action with a small mouse), every shortcut once and checked against the code; typing searches every category (also by keys, `ctrl+z`, and words like `straighten`), Esc clears, then closes; the last category is remembered on the PC (`dt.helpCat`); the window keeps its size and is 512 px high at 150 % (was taller than the screen); round 65b, his feedback: the window 960 px wide (no row wraps, 488 px high), on whole screen pixels so the switch's pills are even by construction, and the mouse icon's wheel exactly centred at 100 / 125 / 150 % (new file `js/help.js`; details: [features/ui-bars-keys.md](features/ui-bars-keys.md), row "Keyboard shortcuts window"); before that round 64, **the Callout tool** (N): one button under Text with a hover panel, `Number` (in a circle), `On a line`, `Note` (with an arrow), the button shows the one used last; click the object (a dot, or the arrow's tip; snapping), then where the text goes (the round 44 guides from the tip, Shift 15°, Alt free); a number's field opens at once with the next free number of the drawing (highest + 1, `12a` counts as 12), Enter keeps it; a note is multiline (Enter = new line, Esc or a click outside finishes), wraps at its width (a handle beside it), the line under it spans exactly the text; double-click edits, the dot and the text drag their end, the leader moves all; Fill = a background; the Text menu, per-drawing tool memory, copy (a number gets the next one), save / open, PNG / PDF (new shape type `call`, new file `js/callout.js`; details: [features/drawing-tools.md](features/drawing-tools.md), row "Callouts"); before that round 63, **hatch pattern tiles and Remove fill / Remove hatch**: the Hatch menu shows its six patterns (Off, ANSI 31, ANSI 33, ANSI 37, Earth, Organic) as picture tiles right in the menu, 3 × 2 in a grey track, the chosen one the raised white pill, so a hatch takes two clicks and Off removes it (the dropdown is gone; Angle, Scale, Colour, Opacity, Width unchanged); the right-click menu has `Remove fill` and `Remove hatch` when a selected object has one, on all selected objects that have it, one undo step each, also on locked objects (details: [features/style.md](features/style.md), row "Hatch pattern tiles, Remove fill / Remove hatch"); before that round 62, **colour palettes per drawing**, the same rule as round 61's tool styles: the standard shape and text palettes are fixed, every new drawing starts with them, `Edit colour…` and the own colour (the square before the colour wheel) change **this drawing only** (`DT.doc.palettes`, saved in the `.dtool`, in the crash backup and reload, swapped with the tab), an older drawing (none saved) opens with the standard, `Reset to default colours` resets this drawing's palette; a change marks the drawing unsaved, never an undo step; objects keep their colours; the palettes kept on the PC until round 61 (`dt.palette`, `dt.paletteText`, `dt.custom`, `dt.customText`) are dropped once; the colour picker's Recent colours and Hex / RGB / OKLCH stay on the PC; and **a smarter testing rule** (his: "it needs to be logical"): no pixel test when nothing visible changed, only the changed screens when something did, the full run only for the bars or shared styling, the Text menu test only for text ("Which tests to run" above; details: [features/style.md](features/style.md), row "Colour palettes per drawing"); before that round 61, **tool styles per drawing**, his report: a rectangle in a new drawing got a fill from an earlier drawing: every drawing keeps its own tool memories (line colour, width, dash, opacity, fill, hatch, shadow, text height and format, arrows, decimals, … and the drawing tool used last) **inside the drawing** (`DT.doc.toolStyles`, saved in the `.dtool`, in the crash backup and reload, swapped with the tab), a new drawing starts clean with the standard styles, an older drawing (none saved) too, the browser memory `dt.styles` of rounds 33b to 60 is dropped once, the PC preferences (palettes and own colours until round 62, recent colours, Hex / RGB / OKLCH, dark mode, Snap, Axes, pipe size, conveyor choices, Circle / Oval, …) stay on the PC; a style chosen with nothing selected marks the drawing unsaved (never an undo step), choosing a tool does not; `Reset styles of all tools` resets the open drawing only (details: [features/style.md](features/style.md), row "Tool styles per drawing"); before that round 60, **Resize by a factor**, his pick A of three options: a third entry `By a factor…` in the Resize menu (second row, own icon); click the point that stays put (snaps, Alt free) or Enter = the middle of the selection, then a box `× 1` at the mouse takes the factor (`2`, `0.5`, `1,5`, `150%`), the selection changes size as he types, Enter or a click applies it as one undo step, Esc at every step puts everything back (also another tool, a tab switch, Ctrl+Z); typed only, the mouse does not scale; not for locked objects (greyed like With two points); groups and several objects together; Space repeats it; and a fix: Backspace with nothing typed no longer deletes the selection while Rotate by reference turns it (details: [features/modify.md](features/modify.md), row "Resize by a factor"); before that round 59, **Rotate by reference** instead of Straighten: with a selection, click the turning point, then the reference point (both snap), then the selection turns live with the mouse around the turning point; guides from the turning point like the line tool's (`horizontal`, `vertical`, `straight on` = no turn, `90°`) and every snap point of other objects (aim at a corner or a line end and the reference points exactly there); Shift the turn in 15° steps, Alt free, a typed angle (anticlockwise, in a box at the mouse with "Turns 12.5° anticlockwise" under it) and Enter; click 3 places it (one undo step), Esc at every step puts everything back; locked plans and images, groups, several objects; Space repeats it; a new icon (a turning arrow round a dot); **Resize and Rotate by reference moved into the `Modify` group** (after Cut / Extend / Offset, icons only, greyed without a selection), the third row holds only `Image / PDF`, the bar as high as before (details: [features/modify.md](features/modify.md), row "Rotate by reference"); before that round 58, **sizes that fit his real drawings** (A0 at 1:400, his reference plan: labels about 1.5 mm, dimensions 1.3 mm, hairlines), everything still in mm on paper: the text list 0.7 / 1.0 / 1.2 / 1.4 / 1.8 / 2.5 / 3.5 / 5 / 7 / 10 / 14 / 20 mm and new text 1.4 mm (all tools), the width buttons 0.1 / 0.25 / 0.5 / 1 / 2 mm and new lines 0.25 mm (no list of in-between widths, his wish; pipes and conveyors keep Auto, plans 0.10), on new objects (`sizeRules: 2`) arrowheads 4 × the width + 0.6 mm and slender dimension heads with the extension overshoot and gap following the text height, the tool memories reset once to 0.25 mm / 1.4 mm with everything else kept (`dt.styles` version 4), old drawings pixel-identical (details: [features/style.md](features/style.md), row "Size system"); before that round 57b, his feedback: the spiral of a screw only as a **hint at both ends** (about two turns each, the middle free for the arrows, spaced like on belts); before that round 57, **conveyor improvements**, his picks from mock-ups: a screw is drawn as a **helix** ("F · Helix": a solid wave and a lighter dashed wave half a turn later behind it, pitch = the diameter), the arrows are **wide open chevrons** ("A · Wide chevrons": about three quarters of the width, a thick line with round ends, Both = pairs pointing apart) on belts, screws and side views; a **right-click menu** for one or several conveyors (`Reverse direction`, `Arrows ▸` Off / One way / Reverse / Both, `Hide label` / `Show label`, one undo step each); **Cut** (the red preview as wide as the conveyor, the pieces real conveyors, the longer one keeps the label, the others the next free number, the motor end kept) and **Extend** (along the axis, dashed preview, the width kept) on conveyors, which are now cutting edges for everything; **direction guides** when a conveyor (or a line …) starts on another conveyor, named from that conveyor's direction; old drawings get the new look; Offset and Edit points on conveyors still out (details: [features/drawing-tools.md](features/drawing-tools.md), row "Conveyor look, right-click menu", [features/modify.md](features/modify.md), row "Cut and Extend on conveyors"); before that round 56, a **bug fix in the Text menu**: his report, on a
  pipe label Bold / Italic / Underline went on but never off again; the menu showed one object and the click read another (a
  pipe's label is not typed text, so the click read the style for the next object); now every row shows and changes the same
  object, the first selected one with text that takes it, on texts, labels in shapes, dimensions, pipes, conveyors and mixed
  selections; Align is greyed for pipes, conveyors and dimensions, every row when only objects without text are selected; the new
  test `node tests/text-menu/run.js` ([testing.md](testing.md); details: [features/style.md](features/style.md), row "Text menu
  shows and changes the same object"); before that round 55, **style from the first-selected object and a
  live preview on hover**: Unite, Minus front, Intersect, Exclude, Divide and Join lines give the result the style of the object
  selected first (a click, then Shift + click the others), with a selection box the top one (before: the back one); while the
  mouse rests on a Combine option, Join lines or an Align / Distribute button the drawing shows the real result with the shapes as
  they are now faint behind it, leaving puts everything back, a click applies it as one undo step; a preview never changes the
  drawing (no undo step, no unsaved mark, no backup), new file `js/preview.js` (details: [features/modify.md](features/modify.md), rows
  "Style from the first-selected object" and "Live preview on hover"); before that round 53d, **Auto line width for hatches** like the
  pipes' Auto width: an `Auto` tile after the hatch's Line width, on for new hatches, the width 0.1 × the hatch's line spacing on
  paper (0.03 to 0.18 mm), a typed or stepped width turns it off; before that round 53c, his picks from a mock-up: ANSI hatches with
  lines 55 mm apart in reality at scale 1 (about 5 in a 300 mm wall), Earth squares of 120 mm, and a new plain **Organic**:
  "Mixed grains", open circles and triangles of three sizes and dots, sparse, a 4 m tile; before that round 53b, **hatches sized
  in reality**: his report, the hatches were always too large and their lines too thick; `Scale` follows the drawing scale like
  the shape, new hatch lines 0.05 mm (down to 0.01), Scale 0.05 to 200; drawings of round 53 and 53b converted on open so they
  look the same (file version 5); before that round 54b, **Copy style a real flat brush**: his report, the round 54
  format brush still looked like a roller; his pick "B · Flat brush", like Office's Format Painter: a narrow handle on top, a white
  metal band, grey bristles with two V notches (three tufts), crisp at 100 / 125 / 150 %; the pointer while Copy style gives the style
  is the same brush now (was the roller), clicking with the middle tuft's tip ([design/icons.md](design/icons.md)); before that round 54, **line opacity, narrower fields, icon-only Shadow and Copy
  style, the field rule**: a `%` field after the line colours, exactly like the fill's, for every line and outline the line colour
  is for (lines, arrows with their heads, polylines, pipes, conveyors with their details, dimensions, outlines, text borders; labels
  and the hatch keep theirs), per tool, Copy style, saved, PNG and vector PDF, older drawings 100 %, and where a line meets its
  arrowhead (or a conveyor's drum its outline) nothing is drawn twice, so no darker spots; every number field a fixed width, a
  multiple of 4 px, for 4 digits, a point and the unit (`20.00 mm`), longer values scroll inside; Shadow and Copy style without
  their words, Copy style with a new icon, a flat format brush like Office's Format Painter; the Array panel in two tidy columns
  with the agreed steps (distances wheel 1 / keys 0.1 unit, counts 1, the angle 1° / wheel 15°), every angle field 1° per key and
  15° per wheel notch, the dialogs' scale, DPI and pixel width step too, Esc in a field throws away what was typed; the new rule
  [design/fields.md](design/fields.md) with the inventory of every field, and a field check in the pixel test); before that round
  53, **hatches**: a menu behind the hatched-square button at the
  end of the `Fill` group (not a group of its own: row 1 had no room on a full-HD screen at 100 %): Pattern (round 63: picture tiles; then a dropdown with a
  picture of each: Off, ANSI 31, ANSI 33, ANSI 37 by the CAD definitions, Earth = AutoCAD's EARTH at 45°, Organic = our own tile
  of grass tufts, straw, lumps and dots), Angle (anti-clockwise, added to the pattern's own), Scale (1 = the standard spacing on
  paper at every drawing scale), Colour like the line or own, Opacity, Line width (0.13 mm); on boxes, clouds, closed polylines /
  free shapes / freehand lines, combined shapes, pipes and conveyors; drawn over the fill, clipped, under the line; per-tool
  memory, Copy style, save / open, PNG and vector PDF; on the screen a light tint when too fine and repeating tiles at mid zoom,
  so hundreds of hatches stay smooth (new file `js/hatch.js`; details: [features/style.md](features/style.md), row "Hatch"; a PDF
  fix: the transparency after a clip); before that round 52b, every pill evenly inside its grey track (the same gap to
  the track's edge on all four sides and between pills, ui.js `evenPills`), the field letters 13 px like the value, the Array
  panel, the shape's right-click menu and its submenu, ten more dialogs and a dialog's dropdown in the pixel test, which now
  names by itself any menu, panel or dialog it does not open; the test measures every pill against its track and each field
  letter on its own; before that round 52, the whole interface sharp and centred at Windows scaling
  100 / 125 / 150 %: icons drawn in screen pixels (1 px lines), fields, buttons and switches 24 px high (were 26), square icon
  buttons 24 × 24, the gap around every switch pill the same on all four sides, hairlines one screen pixel, the bars and the
  toolbar buttons (36 px wide) whole screen pixels, text and icons centred; the rule "Sharp at every scaling" in
  [design/guidelines.md](design/guidelines.md) and the test `node tests/pixels/audit.js` ([testing.md](testing.md)); before that round 51c, the before / now strip drawn pixel by pixel, so its corners
  have no stray pixel at 150 %; round 51b, the colour picker's before / now as a wide borderless strip
  under the title, two equal halves with nothing between them; round 51, the colour picker in OKLCH shows three bars, Lightness, Chroma
  and Hue, instead of the big field, each painted with the colours it would give, the chroma bar striped beyond the screen's colours,
  the eyedropper and the hex code under the switch; before that round 50, the **conveyor tool** (U): belt or screw, plan or side view, click
  the start and the end (always straight), the width fixed by the size (belt 600 to 1500, screw 300 to 700 mm, or a special width), a
  side height, arrows Off / One way / Reverse / Both, the motor end of a screw, an auto-numbered label (`Conveyor 1`, `Screw 1`), Auto
  width; a hover panel with one row per setting; end grips change only the length, a handle beside the middle turns it; Cut / Extend /
  Offset on conveyors are a later option (details: [features/drawing-tools.md](features/drawing-tools.md), row "Conveyors"); before that round 49, only one hover panel at a time: a panel opens where the mouse
  rests 0.15 s on its button, a quick sweep opens nothing, once one is open the next button switches at once and the other closes
  at once, a safe triangle keeps the open panel while the mouse crosses a neighbour on its way there, opening one closes the click
  menus and the other way round, none opens while the colour picker is open; and Background → Pick colour shows Copy style's
  eyedropper pointer; before that round 48, the app's own colour picker instead of the browser's
  colour window, from every colour wheel and `Edit colour…`: a saturation / brightness field, a hue bar, the eyedropper, Hex / RGB /
  OKLCH values (OKLCH brought into sRGB by lowering chroma), before / now and the last 7 colours; live, a click outside or Enter keeps it
  as one undo step, Esc goes back (the coordinating chat called it round 47; that number was already taken); before that round 47, text, letters, icons and the line width samples centred in
  their fields and buttons at 100 / 125 / 150 %: every field, button, group word and menu label of the bars and menus on whole
  screen pixels, the text 0.5 px lower in fields and word buttons, group words and menu labels lower, the width samples as bars,
  each icon on the better of its two whole-pixel places, a few buttons' left / right gaps evened out; the 1/64 px jitter of
  `snapIcons` fixed; before that round 46, the text menu's `Format` row is three separate on / off
  tiles for Bold, Italic and Underline (grey like the switch tracks, blue when on, combinable; his choice of the mock-ups), no longer
  one switch, which looked like only one could be on; Align and Vertical stay switches; before that round 45c, the chosen colour square gets a 2 px ring in the text colour
  with a 1 px gap (his choice of four mock-ups; the round 45 white pill was hard to see in light mode); round 45: the chosen
  square keeps its size, the colour inset 3 px with concentric corners, no outline over the neighbours, 5 px corners on all colour squares, an
  edge only where a colour melts into the background, a short pop on a pick, every square and the colour wheel on whole screen
  pixels, the wheel without its grey edge; before that round 44c, the construction line gets a typed angle box after the first
  click, like lines; before that round 44b, the construction line gets the same guides when its first
  point lies on a line, polyline, pipe or construction line; before that round 44, direction guides while drawing: polylines and pipes from
  the second piece on lock onto 90° to the last piece, straight on, horizontal and vertical, with a small name on the guide;
  a line or arrow that starts on a line, polyline or pipe gets the same for that piece; a double-click on the mouse wheel = Fit;
  before that round 43e, the pipe panel's size pills bigger, on whole screen
  pixels, their numbers exactly centred, the size in the heading; before that round 43d, the pipes' Auto width moved from the style bar into
  the pipe panel; before that round 43c, the Size, Position and grid fields step 1 unit with
  the wheel and 0.1 unit with Up / Down; before that round 43b, line widths with at most 2 decimals (the Auto pipe width
  too) and the line width field stepping 0.01 mm with Up / Down and 0.1 mm with the wheel; before that round 43, Cut / Extend / Offset work on pipes (cut on the centre line,
  a crossing in a bend takes the whole bend; Offset copies the whole pipe with standard bends), new pipes get the line width
  `Auto` (0.14 × the outside diameter on paper, 0.05 to 0.5 mm, follows size and scale), and a click on a middle grip lets him
  type the distance; before that round 42b, the + / − of the paint bucket pointer at its upper
  right, the click point the paint drop at the bottom left; before that round 42, Fill inside → Pick areas: drag over areas to fill
  them, Shift empties them (also out of All), a preview of the area under the paint bucket pointer, Clear areas, Close
  gaps usable while picking; before that round 41, % fields step 1 % with Up / Down and 5 % with the wheel). Round 40 only split these
  notes into `docs/`; no app code changed then.
- **Waiting for David's feedback** on nearly every round since round 8, newest first: 67 (Arimo on screen, PNG and PDF; capitals 1.35 mm at 1.4 mm or exact; ⌀ ∅ → Ø; PDF size), 66 (Offset on construction lines, dimension arrowheads and extension lines, text size steps), 65 (the Keyboard shortcuts window: categories, search, grouping), 64 (the Callout tool: sizes, numbering rule, copies, the key and place), 63 (hatch pattern tiles, two clicks for a hatch; Remove fill / Remove hatch in the right-click menu), 62 (palettes per drawing: a new drawing with the standard colours, his own places and own colour kept in each drawing; the testing rule), 61 (tool styles per drawing: new drawings clean, the unsaved dot on a style change, pipe / conveyor choices still on the PC?), 60 (Resize by a factor: the row's place, the icon, a click applying like Enter), 59 (Rotate by reference with guides, Resize and Rotate in `Modify`), 58 (sizes: text 1.4 mm, lines 0.25 mm, the new lists, smaller arrowheads and dimension parts), 57b (the screw's spiral only at both ends), 57 (conveyors: helix screws, wide chevrons, the right-click menu, Cut / Extend, guides from conveyors), 56 (Text menu: B / I / U off again on pipe labels, greyed rows), 55 (style from the first-selected object, hover previews), 53d (Auto hatch line width), 53c (hatch sizes, Organic as mixed grains), 53b (hatches sized in reality, 0.05 mm lines), 54b (Copy style a flat brush, the brush pointer), 54 (line opacity, narrower fields, icon-only Shadow / Copy style with the format brush, Array panel and field steps, the field rule), 53 (hatches), 52b (pills even in their track, field letters 13 px), 52 (sharp and centred at 100 / 125 / 150 %, 24 px controls), 51c (clean corners of the strip), 51b (the wide before / now strip), 51 (the OKLCH bars in the colour picker), 50 (the conveyor tool), 49 (one hover panel at a time, the Pick colour pointer), 48 (the app's own colour picker), 47 (text and icons centred in fields and buttons), 46 (Bold / Italic / Underline as on / off tiles), 45c (contrast ring on the chosen colour), 45 (the chosen colour square), 44c (typed angle for construction lines), 44b (guides for construction lines), 44 (direction guides while drawing, wheel double-click = Fit), 43e (pipe size pills centred), 43d (Auto width in the pipe panel), 43c (Size / Position / grid steps), 43b (width steps, 2 decimals), 43 (pipes in Modify, Auto width, typed middle grips), 42b (bucket pointer), 42 (Pick areas), 41 (% fields), 37f, 39b (the `Modify`
  group), 39 (Cut, Extend, Offset), 38 (Copy style pick step, finer shadows), 37 to 37e (soft menus, Crop
  panel), 36, 35 to 35d (free crop, Image / PDF group), 34 and 34b, 33 to 33c (style per tool), 32, 31
  (pipes), 30, 29, 28, 27, 26 (dark mode, flat look, icons), 25, 24, 23, 22, 21, 20, 19, 18, 17, and rounds 8
  to 16; the Windows setup on his work PC (no admin rights) is untested. What to ask for each:
  [open-items.md](open-items.md), "Waiting for the user's feedback".
- **Fixed in round 47:** the icon sharpening (`snapIcons`) moved icons back and forth by 1/64 pixel each time it ran (kept
  for later in round 37g); round 47 rebuilt it with the round 37g fix (details in [design/icons.md](design/icons.md)).
- **Round 37f's open question** (the pipe pill text not centred) was measured again on screen images and fixed in round 43e.
- **Planned next** (agreed, in this order): plan A step 2, the template library (agree with him first how
  the panel looks and works), then layers, then process flow diagrams. Details: [open-items.md](open-items.md),
  "Planned next".
- The old, long summary of every round ("Resume in five minutes") is kept in
  [history/before-round-40.md](history/before-round-40.md).

## Map: what to read for your task

| If your task touches … | Read |
|---|---|
| anything visible (bars, menus, panels, colours, fonts, spacing) | [design/guidelines.md](design/guidelines.md) |
| a number field (new or changed: its width, unit, steps, Enter / Esc, limits) | [design/fields.md](design/fields.md) |
| a button icon or a mouse pointer | [design/icons.md](design/icons.md) |
| drawing shapes, polygons, lines, polylines, bent lines, freehand, pipes, conveyors, text, dimensions, measuring, construction lines, clouds, typed sizes while drawing | [features/drawing-tools.md](features/drawing-tools.md) |
| Cut, Extend, Offset, Edit points, free shapes, middle grips, order, mirror, Lock, groups, Align, Combine, Join, Array, Rotate by reference (was Straighten), Resize's place, Resize by a factor | [features/modify.md](features/modify.md) |
| the style bar, line / fill / width / dashes / ends, arrowheads, shadows, text style, palettes and swatches, the style each tool remembers, Copy style, "all of one kind" | [features/style.md](features/style.md) |
| pictures, plans, import and plan scale, real size, crop and free crop, background, lines and line colour, fill inside, fade, PDF lines, plan sharpness | [features/images-pdf.md](features/images-pdf.md) |
| snapping, the grid, snap points, the extension guide, the direction guides while drawing | [features/snapping.md](features/snapping.md) |
| save / open, the file format, PNG / PDF export, tabs, crash backup, reload, Windows double-click and Greenshot, `Setup.cmd` | [features/files-export.md](features/files-export.md) |
| the top bar, coordinates and X / Y, number fields (typing, `+30`, Up / Down), Enter in dialogs, the right-click menu, Space = repeat, the clipboard, keys, the Keyboard shortcuts window (`?`) | [features/ui-bars-keys.md](features/ui-bars-keys.md) |
| code structure, the files, the data model, loading, the rules, important functions, mouse handling, recipes (new tool, new shape type, new field), pitfalls | [code.md](code.md) |
| testing in the browser, which tests to run, the pixel test, the Text menu test, Git and GitHub | [testing.md](testing.md) |
| what waits for his feedback, what is untested, planned, saved, under discussion, ideas, known limitations | [open-items.md](open-items.md) |
| why something was done the way it was (the rounds, verbatim) | [history/index.md](history/index.md) |

Most tasks need START.md, one or two feature files, the design files for anything visible,
[code.md](code.md) when the code structure matters, and [testing.md](testing.md).

### All files

| File | What it holds |
|---|---|
| `START.md` | This file: the app, how David works, the rules, the current state, the map. |
| [design/guidelines.md](design/guidelines.md) | The look: font, flat style, light and dark mode, colour tokens, soft menus and switches, hover panels, bar layout and spacing, toolbar groups, contrast levels. |
| [design/fields.md](design/fields.md) | The rule for every number field (round 54): look, widths, steps per kind, Enter / Esc, limits, decimals, how to add one, the inventory of every field. |
| [design/icons.md](design/icons.md) | Icon rules (1 px on the pixel grid, grey inside), the Copy style icon, own mouse pointers, the hand for moving the view. |
| [features/drawing-tools.md](features/drawing-tools.md) | The drawing tools and shapes: features, decisions, code. |
| [features/modify.md](features/modify.md) | Cut, Extend, Offset, Edit points, Arrange (order, mirror, Lock, groups, align, Combine, Array), Rotate by reference (round 59, was Straighten), middle grips. |
| [features/style.md](features/style.md) | The style bar, per-tool styles, palettes and swatches, shadows, arrowheads and ends, shown values, Copy style, all of one kind. |
| [features/images-pdf.md](features/images-pdf.md) | Pictures and plans, the `Image / PDF` group and its menus, crop, plan sharpness. |
| [features/snapping.md](features/snapping.md) | Snapping, grid, snap points, extension guide, direction guides while drawing. |
| [features/files-export.md](features/files-export.md) | Files, export, tabs, crash backup, reload, Windows integration. |
| [features/ui-bars-keys.md](features/ui-bars-keys.md) | Top bar, coordinates, number fields, dialogs, right-click menu, Space, clipboard, keyboard. |
| [code.md](code.md) | General decisions (platform, libraries, units), files, data model, loading, rules, important functions, mouse handling, recipes, pitfalls. |
| [testing.md](testing.md) | How to test in the browser pane or a separate Edge, what to check, Git and GitHub. |
| [open-items.md](open-items.md) | Feedback to ask for, never tested, planned next, saved tasks, under discussion, ideas, known limitations. |
| [history/index.md](history/index.md) | Index of the history files (rounds 1-16, 17-25, 26-32, 33-40, and the old "Resume in five minutes"). |

### Where the old sections went

Until round 40 all of this was one file, `PROJECT.md`. The text was moved verbatim, so it still says "see
Decisions", "section 5" or "this file"; this table shows where those parts are now.

| Old section of `PROJECT.md` | Now in |
|---|---|
| Header and 1. Resume in five minutes | this file (short) and, verbatim, [history/before-round-40.md](history/before-round-40.md) |
| 2. Working with the user | this file, "Working with David" |
| 3. Decisions already made (the table) | split by topic: the "Decisions" table of each feature file, [design/](design/guidelines.md), and general ones in [code.md](code.md); the contrast table in [design/guidelines.md](design/guidelines.md) |
| 4. Current features | split by topic: the "Features" part of each feature file |
| 5. Open items | [open-items.md](open-items.md) |
| 6. History | [history/](history/index.md) |
| 7. Files, 8. Data model | [code.md](code.md) |
| 9. How the code works | general parts in [code.md](code.md); the parts about one feature in its feature file ("How the code works"); the rules for icons and colours in [design/](design/icons.md) |
| 10. Testing, 11. Git and GitHub | [testing.md](testing.md) |
