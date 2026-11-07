# History: rounds 1 to 16 (2026-10-10 to 2026-11-01)

Part of the handover notes: start at [START.md](../START.md). An archive, read only when a task needs to know why something is the way it is; index: [index.md](index.md). The entries were written as the rounds happened and are kept unchanged. Until round 40 all notes were one file, `PROJECT.md`, so an older entry may say "see Decisions", "section 5" or "this file": its sections were 3 Decisions, 4 Features, 5 Open items, 6 History, 7 Files, 8 Data model, 9 How the code works, 10 Testing (now the feature files, open-items.md, this history, code.md and testing.md). A paragraph *Questions for David, never answered* under an entry was moved there from open-items.md in round 68, verbatim.

**Round 1, 2026-10-10: version 1 ("smaller first test", chosen by the user).** Tools, one-click style
bar, typed sizes, rotation, labels, PDF/image background with scale and calibration, save/open,
PNG/PDF export, undo. Documentation started.

**Round 1b, same day, after the user's first test** ("everything works amazingly well"):
- Separate text colour in a small pop-up menu (labels were invisible when line and fill had the same colour)
- Text size typed or from a list
- Proportion lock per shape
- Text blocks with fill and border
- PDF background redrawn sharply for the visible part when zoomed in
- Recent-colour list replaced by one own colour

**Round 2, same day.** The user tried a detailed A0 plan: the sharp redraw took 1–2 s after every
move. Reworked into large kept pictures with margin and look-ahead drawing; whole-page picture made
larger. Added the measuring tool. Pushed to GitHub for the first time.

**Round 3, 2026-10-29.** Dimension tool and freehand tool. Panning now also works in the middle of a

*Questions for David, never answered (moved here from open-items.md in round 68, verbatim):* Dimension and freehand tools (round 3) and the freehand smoothing (round 4) have not been tested
by him yet. Ask whether the default smoothing (5) feels right.
measurement, calibration or dimension. Documentation rewritten into this structure.

**Round 4, 2026-10-30.** The user found freehand lines drawn with the mouse too shaky. Added
smoothing (0–10, default 5). At the user's request the slider then moved out of the style bar into
a small panel next to the freehand button, with an example line that shows the effect live. The
panel first stayed open while the tool was active; the user found that distracting, so it now only
appears on hover. The drawn points are kept, so the smoothing can be
changed afterwards. The preview while drawing is smoothed the same way as the result. The user's
list of smaller ideas was saved as tasks (section 5).

**Round 5, 2026-10-30.** The user asked for grouping, aligning, snapping and "the typical tools like

*Questions for David, never answered (moved here from open-items.md in round 68, verbatim):* Round 5 (snapping, grid, groups, align, combine, multi resize/rotate) is untested by him. Ask in
particular whether snapping feels helpful or too "sticky" (radius 8 px, `RADIUS` in snap.js), and
whether Align/Combine as menus are fine or should be visible buttons.
unite, minus, exclude". Built: snapping (points, outlines, guide lines, optional grid; Alt = free),
groups (Ctrl+G), align and distribute (menu), combine (menu: unite, minus front, intersect, exclude,
divide) with the Clipper library, and resize/rotate of several shapes at once (one of the saved
tasks). The user postponed the PDF-as-vectors idea.

**Round 5b, same day.** User feedback: "most of the stuff I've tried and it works". Added resize and
rotate mouse pointers on handles (he could not tell where resizing starts). Align/distribute now
work on shapes inside a group (see Decisions).
Undo and Redo in the top bar are now icons (curved arrows) instead of words, at the user's request
(Redo changed to a round arrow in round 8).

**Round 6, 2026-10-30: plan A step 1.** The user wants to paste AutoCAD screenshots and reuse

*Questions for David, never answered (moved here from open-items.md in round 68, verbatim):* Rounds 6 and 7: on 2026-11-01 he tested "most of the stuff and most of it works". He did not
understand what the scissors (cut a piece out of the plan) are for; it was explained to him. Ask
whether he wants to keep that tool. Still open: does the PDF print right, is the white threshold
right (`LO`/`HI` in picture.js).
objects across drawings at real size. Discussed options; he chose "plan A": one drawing scale,
every object real size. Built: pictures as drawing objects (Ctrl+V of a screenshot, all normal
editing, saved and exported), "Real size" for any selection, non-destructive crop, white
see-through and transparency, cutting pieces out of the background plan, copy/paste through the
system clipboard keeping real size across drawing scales. Step 2 (template library) waits for his
feedback.

**Round 7, same day: saved tasks.** Done in a side session while step 2 waited for the user's
feedback; each agreed with him in plain language first. Vector PDF export (he chose vector only),
bold text and alignment in the `A` menu, a fade slider for the plan (also in exports), and a crash
backup with a restore question on start (one backup).

**Round 8, 2026-11-01.** The user tested rounds 6 and 7: "most of it works". His points: labels in

*Questions for David, never answered (moved here from open-items.md in round 68, verbatim):* Round 8 (top/middle/bottom for labels, new Redo icon, `Plan` menu arrow) is untested by him.
shapes should also go to the top or bottom, so text can sit in any corner (added top/middle/bottom
in the `A` menu); the Redo icon looked too much like a mirrored Undo (now a round clockwise arrow,
Undo stays the curved back arrow); the little menu arrow on `Plan` sat above the word because menu
buttons in the top bar were not laid out like those in the style bar (fixed). He asked what the
scissors are for; explained (cut a piece of the plan into a picture).

**Round 9, 2026-11-01: open files from Windows.** The user wanted a double-click on `.dtool` files

*Questions for David, never answered (moved here from open-items.md in round 68, verbatim):* Round 9 (open files from Windows): **test on the work PC** (no admin rights, IT blocks installing
programs). He should update the folder there, run `Setup.cmd`, and report: did setup say "Done"
or switch to "the PowerShell way" or say both are blocked (send its text)? Did "Windows protected
your PC" appear? Does double-click on a `.dtool` open it? Does Greenshot's "Drafting tool" open a
screenshot? On the development PC it is installed and tested; he wanted to try it there first.
to open the tool, and Greenshot's menu to send a screenshot straight to it (as the background plan,
his choice). His work PC has no admin rights. Built a helper (C# source in the repo, compiled on each
PC by `Setup.cmd` with the compiler of .NET Framework 4) with a PowerShell stand-in for PCs where
the company blocks it, `Setup.cmd` / `Uninstall.cmd` (only `HKCU`, Greenshot entry added
automatically after asking to close Greenshot), and the page side (`inbox` hand-over, crash backup
question waits for it). Tested on the development PC with real Edge: drawing, PNG and PDF from a
folder with spaces and umlauts, with the tool already open, the PowerShell way, both failure cases,
uninstall. Left installed there for the user to try. Waiting for the test on his work PC.

**Round 10, same day: background and pictures, Lock, drawing order.** The user found the scale

*Questions for David, never answered (moved here from open-items.md in round 68, verbatim):* Round 10 (Background menu, pictures without scale question, Lock, four order buttons): he said
"everything works great". He also asked again what the scissors are for (explained: they copy a piece of the
background into a movable picture, the background stays). Ask whether he keeps them.
question after a Greenshot screenshot pointless (a screenshot never has a scale) and found the word
"plan" for the background confusing. Agreed after a discussion of background versus locked picture
(see Decisions): `Plan` and `Import PDF / image` became one `Background` menu (import, fade,
remove); only it makes a background; pasted, dropped and Greenshot pictures are pictures without a
question; a picture background only offers two points or later. Added `Lock` (PowerPoint style) and
four order icon buttons (very front, one step forward, one step back, very back). The Windows
helper did not change, so Setup.cmd need not run again. Tested in the browser pane and in Edge.
Afterwards, same day: style bar buttons keep their place (Picture greyed out instead of hidden, a
fixed second row from Size on), and the tool opens in its own Edge app window with Desktop and
Start menu shortcuts (Setup.cmd must run again on each PC). Setup no longer closes Greenshot when
its entry is already right. The crash backup now uses Web Locks to know which windows are still
open (it had offered a drawing that was still open in a background tab). The "Real size" button
is now called "Resize" with a new icon (small box growing into a big one); internally it is still
`realsize` / `btnRealSize`.

**Round 11, 2026-11-01: PDF background fade and smooth moving.** The user tested an A0 plan with

*Questions for David, never answered (moved here from open-items.md in round 68, verbatim):* Round 11 (fade without shadow, smooth moving on a large PDF): does moving feel smooth on his real
A0 plan, also on the work PC? Is the slightly rougher look while moving acceptable?
very many lines and found two problems. With the fade slider below 100 % lines had a "shadow" next
to them (the soft whole-page picture showed through beside the sharp one); now the plan is drawn
opaque and faded with white on top, which gives the same colours without the shadow. Moving was
jerky while the plan was redrawn sharply after a zoom; agreed fix: pdf.js pauses while moving,
sharp pictures are kept within about 1 GB and reused, and sharpness comes in fixed steps. Measuring
showed a second cause: drawing the 40 MP whole-page picture with 'high' smoothing cost about 0.2 s
per frame on the development PC (Intel UHD 630), whatever the PDF drawing did. Now halved copies
and cheap smoothing are used while moving. Measured in Edge with a test A0 plan of about 155,000 lines,
over Remote Desktop (at best 31 ms per frame): panning at the whole-plan zoom took 215 ms per frame
before and 31 ms after; right after zooming in 8 times the worst frame was 230 ms before and 59 ms
after (the sharp picture now comes about 0.5 s after the movement stops). Checked: steps, budget
(9 pictures, 212 MP), going back needs no redraw, fade pixel-exact, picture backgrounds with
see-through parts, Remove, replacing the PDF, scissors, PNG/PDF export, no console errors. The Windows helper did not
change; Setup.cmd need not run again.

**Round 12, 2026-11-01: Save after double-click.** The user asked why `Save` asks for a location

*Questions for David, never answered (moved here from open-items.md in round 68, verbatim):* Own window (Edge app window, shortcuts): he wants to see how it works; then decide whether
Electron (step 2, see Decisions) is worth it.
again for a drawing opened by double-click. Explained: the helper hands over a copy of the content,
not the browser's write permission, and a known path does not give a web page permission to write
(asked about passing the path along: same answer; writing would need the helper again at save time,
either running in the background or started via a link after a download, both rejected as fragile).
Agreed and built: the drawing Open and Save dialogs share the picker id `drawings`, so Edge opens
them in the folder of the last drawing, with the name filled in (`startIn` = the open file for Save
as); exports use their own id `exports`. A `.dtool` dropped from Explorer keeps its file handle
(`getAsFileSystemHandle`), so `Save` writes straight back to it.

**Round 13, 2026-11-01: six smaller wishes.** Agreed with the user as a numbered list ("all OK"):

*Questions for David, never answered (moved here from open-items.md in round 68, verbatim):* Round 13 (colours, dimension text, mirror, text in mm, italic/underline, order buttons): untested by
him. Ask in particular whether the black-and-white default (0.5) and Invert work on his real
AutoCAD screenshots and scans, whether 3.5 mm is a good default text height, and whether lines
below the dimension line are what he expected. Remind him to update the tool folder on the work PC
(new drawings show wrong text sizes in older copies).
1. Colours for pictures (menu in the Picture group) and for the background (section in the
   `Background` menu): Original, Grey, Black and white with a slider, Invert (hue-keeping, for black
   AutoCAD backgrounds); in screen, PNG, PDF and in cut-out pieces. 2. Dimension text like AutoCAD
   (editor shows `<>`, lines after it below the dimension line). 3. Mirror left-right / top-bottom,
   buttons and Shift+H / Shift+V, text stays readable. 4. Text height in mm (capital height), old
   drawings converted exactly. 5. Italic and underline. 6. Order buttons from back to front. Tested in
   the browser pane: each item on screen, PNG against the vector PDF rendered back (0.2-0.5 % of
   pixels differ, all anti-aliasing and Helvetica versus Arial), undo, save and reopen, old drawings
   with `fontSize`, paste of old-format shapes, crop of mirrored pictures, PDF and picture backgrounds
   with colours, zoomed-in sharp pictures, scissors. Not tested: on `file://` and in the Edge app
   window (nothing new loads files, so no difference expected), real AutoCAD screenshots and scans.

**Round 14, 2026-11-01 (step A of three).** Bug: a background chosen for dimension text before

*Questions for David, never answered (moved here from open-items.md in round 68, verbatim):* Round 14 B (several plans): confirm the three choices the AI made (picture files through `Import`
become plans, a dragged PDF becomes a plan, plans locked when imported) and try it with two or
three of his real A0 plans: is moving still smooth?

*Questions for David, never answered (moved here from open-items.md in round 68, verbatim):* Round 14 A (dimension text background): does it now behave as he expected?

*Questions for David, never answered (moved here from open-items.md in round 68, verbatim):* Round 14 C (tabs): does the tab row look and work as he wanted? Does a double-clicked drawing join
his open window on the work PC as well (it needs no new setup)?
drawing was ignored, and after setting it on a dimension the next one had none again (`makeDim`
always used no fill). Dimensions now remember their own last text background, separate from the
fill of shapes (`DT.style.dimFill`; `apply` in ui.js decides which one a click changes). Tested in
the browser pane: fill with the dimension tool active, on a selected dimension, a box fill in between,
the transparency slider, undo. Steps B (several PDF plans) and C (tabs) follow.

**Round 14 B, same day: several plans.** His workflow: draw layout version 1 on a plan, copy the plan
next to it for version 2, so one background was not enough. The background became a shape type
`plan` (new file plan.js, data model above): `Import` in the top bar replaces the `Background` menu,
any number of plans, always below the rest, locked when imported, a scale question per plan, fade,
colours, crop and remove through the Picture / plan group (and now undoable), copies share the PDF
data, old drawings and backups convert, the sharp-picture machinery of round 11 works per plan with
one shared memory budget. Proposed to him, his answer still open on three details (see Decisions).
Tested in the browser pane: import with typed scale (empty and non-empty drawing) and with two
points (locked plan), picture file as plan, drop point, order (box to the back stays above plans,
plans among themselves), sharp pictures of two plans side by side and of a turned, enlarged plan,
scissors on a scaled PDF plan and a picture plan (exact sizes), fade, black and white, grey with
undo, crop mode, snapping to plan corners, click/drag on a locked plan, Ctrl+A, PNG against vector
PDF (0.04 % of pixels differ), save and reopen (identical), an old drawing with a background,
copy/paste of a plan (the clipboard carries the file once: 9 MB for the 6.8 MB test A0, copy 15 ms,
paste 7 ms with a test clipboard), undo/redo, crash backup with plans and restore, three heavy A0 plans
(speed above). Not tested: `file://` and the Edge app window (nothing new loads files), a real file
dialog and real drag and drop, multi-page PDFs, his real plans.

**Round 14 C, same day: tabs.** The Edge app window has no tabs, so the tool got its own tab row
(tabs.js, Decisions). Each tab keeps its own drawing, undo, scale, view, file and unsaved state; New
and Open use new tabs; closing asks Save / Don't save / Cancel; the crash backup keeps a copy per tab
and restores all drawings of a crashed window as tabs. Investigated and built: a double-clicked file
while the tool is open. A page cannot bring its window to the front, so the new window (in front)
takes over the open window's drawings, which closes itself. Tested in the browser pane: two tabs with
different content, scale, zoom and undo; copy/paste between tabs at different scales (real size
kept); closing with Cancel / Don't save; last tab; opening into the blank tab; plans in several tabs;
crash backup of two tabs and restore into two tabs; the hand-over (also refused while a dialog is
open). Tested with real Edge app windows on `file://` (own test profile, DevTools protocol): the old
window closed itself, the new one had focus, both drawings with undo plus the new file; backup
copies moved; without an open window the file opens alone. Not tested: the real double-click through
the helper with his own Edge profile (same Edge calls, so no difference expected), Edge's sleeping
tabs (a frozen window does not answer, then the file opens in its own window as before).

**Round 15, 2026-11-01: plan lines, plan scale, smoother zooming.** The user sent a customer A0

*Questions for David, never answered (moved here from open-items.md in round 68, verbatim):* Round 15 (plan lines, Plan scale, smoother zooming): he found it "a lot smoother"; default set to
0.10 mm at his request. Is the longer wait for a sharp picture (a few seconds on a dense A0) acceptable now
that the screen no longer stops? Does it feel smooth on his PC (the measurements ran on the
development PC with a 32 Hz screen)? Does "Plan scale…" in the Resize menu fit his workflow?
(about 211,000 lines, every line width 0 = "hairline") and found the lines patchy, sharp pictures
faint after zooming back out, exports looking the same way, and zooming still a bit jerky. Agreed:
1. Plan lines with a thickness in mm on paper: every line of a PDF plan thinner than the per-plan
   `Plan lines` value (Colours menu, default 0.13 mm, 0.05-0.5) is drawn that thick in all pictures,
   cut-outs and exports. 2. `Resize` became a menu: "With two points…" and "Plan scale…" (one PDF
   plan, also locked: shows its current 1:N, type the real one; no new field on the bars, his wish).
   3. Measure and fix the jerks. Measured in a separate Edge app window with his PDF (development PC,
   Intel UHD 630, 32 Hz screen, so 31 ms is the best frame), before → after: after zooming in and
   holding still the screen froze for 1.9-3.4 s (pdf.js forgot the page 5 s after each drawing
   because of a large embedded picture, and read and decoded it again on the main thread) → no
   freeze; with two copies side by side, a stall of 0.3-0.9 s when a new sharp picture was finished
   (the GPU could not keep up with pdf.js drawing back to back) → pdf.js draws one piece per frame,
   new pictures appear only when the view is still, unused pictures give their memory back at once.
   Tried and dropped: drawing the whole page under sharp pictures, drawing on the processor
   (`willReadFrequently`): no change. Final runs (40 s each: zoom in 80x, still, pan, zoom out, zoom
   in 12x, pan, zoom out; one plan and two copies): every frame at the screen's rate except at most
   one frame of 0.1-0.6 s per run, no main-thread block over 70 ms. Time until the sharp picture: 3.4-5.2 s before
   (including the freeze), about 2.6 s after the first fix, 4.5-6 s with the pacing (the price for no
   stalls; a 60 Hz screen should halve it). Checked: before/after screenshots at the whole plan, 4x,
   8x, 22x and 32x zoom (patchy and pale before, even after), PNG export, vector PDF rendered back and
   a scissors cut of the same area at 600 DPI (equal line widths), slider (look, undo keeps the old
   look), Plan scale 1:100 → 1:400 (size, centre, still locked, undo/redo), menu states for PDF plans,
   picture plans, other shapes and mixed selections, copy/paste of a plan, save and reopen, an old
   drawing with a background (gets the default), the browser pane and `file://` in the Edge app
   window. Not tested: his work PC, other PDFs (transparency groups and patterns of pdf.js would not
   get thicker lines), a real file dialog.

**Round 16, same day: bent line, area, decimal places.** The user found zooming "a lot smoother",

*Questions for David, never answered (moved here from open-items.md in round 68, verbatim):* Round 16 (bent line, area in the bottom bar, decimal places of dimensions): built as the AI
decided ("I will let you decide and then we will iterate"); ask how they feel.
wanted plan lines at 0.10 mm by default, and asked for three more things, leaving the design to the
AI ("I will let you decide and then we will iterate"): a bent line like a bow, the area of closed
shapes in the bottom bar in the current unit, and the number of decimal places of dimensions in a
hover panel like the freehand one, also for existing dimensions. Built as in Decisions. Tested in
the browser pane: drawing arcs with synthetic pointer events (radius and length checked by hand:
chord 7.5 m, bend 2.5 m → radius 4.063 m), arrowheads, dashes, middle handle (bend, back to
straight), end handles keep the form, click on the curve (not on the chord) selects, mirror, turn,
scale, undo, copy/paste, save and reopen, PNG against vector PDF (0.001 % of pixels differ), snap
points; areas of rectangle 50 m², circle 78.54 m², triangle 25 m², with a 2 × 2 m hole 46 m², several
added up, cm² and mm²; decimals on a selected dimension (12.346 → 12.35 → 12 m), undo, the next
dimension, the panel's look. Not tested: a real mouse hover over the button (the panel opens on the
same events as the freehand one).
Round 16b: spell check switched on in the text editor (see Decisions). Checked that the editor has it
on while editing. The right-click menu with suggestions should work (only the canvas blocks the
context menu, not the editor), but a real right-click was not tested. Not seen: the red underlines themselves; neither the browser pane nor the automated test
Edge window drew them, not even in a plain text box, so this depends on his own Edge.
Round 16c: he reported that English did not work after switching it on in Edge. Found: no Edge
policy blocks spell checking, his Edge has `spellcheck.dictionaries` de and en, but Windows has only
de-DE installed (Edge prefers the Windows spell checker) and there is no Hunspell `Dictionaries`
folder in his Edge profile. Asked him whether spell checking works in other web pages; if not, add
English in Windows. An own spell checker (Hunspell dictionaries as scripts, own underlines) would be
the fallback; not built. Ctrl+R / F5 were blocked in 16c and unblocked again in 16d.
Round 16e: SetupSave.cmd and DraftingToolSave.cs (see Decisions); empty untouched tabs no longer
come back after a reload. Tested on the development PC: SetupSave.cmd built the program and changed
only the open command (`DraftingToolSave.exe "%1"`); afterwards `DraftingTool.exe /register` put back
the state of Setup.cmd. Page side in a test Edge window with a hand-written hand-over file in the new
format (umlauts and spaces in the path): the path arrives, survives a reload, the first Save puts it
into the clipboard and shows the hint, then the handle is used and the clipboard is left alone. Not
tested: a real double-click through DraftingToolSave.exe (it would open a window in his own Edge),
pasting the path into the real Windows save window, the work PC, the "Run Setup.cmd first" case.
Round 16d: he reloads on purpose to test new versions, so a reload now reopens all drawings (see
Decisions); he confirmed the German spell check works in the app window (English needs English in
Windows, see Decisions). Tested in a separate Edge app window through the DevTools protocol: one saved
and one unsaved drawing (an arc), reload: both back in order, unsaved state kept, zoom and active tab
kept, no restore question; window closed and started again: only the unsaved drawing offered, the copy
of the saved one deleted, Restore opens it. Not tested: reloading with large PDF plans (the plan files
are written once per tab, so the first copy of a big drawing takes a moment).
