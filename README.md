# Drafting Tool

A drawing tool for rough, scaled layout sketches (for example biogas plants) on top of a PDF plan.
It runs in the browser. Nothing is installed and nothing is sent to the internet.

## Install and start

Nothing has to be installed. The tool is a folder of files that your browser opens.

**Get it onto a PC**
1. Open the project page on GitHub (you have to be signed in; the project is private), click the green `Code` button and then `Download ZIP`.
2. Right-click the downloaded ZIP file, choose `Extract all…`, and pick a fixed place, for example `C:\Users\<your name>\Programs\drafting-tool`. Do not start the tool from inside the ZIP file.
3. Double-click `index.html` in that folder. It opens in Edge or Chrome (use one of these two; Firefox works but has no proper "Save" dialog).
4. Handy: right-click `index.html` → `Send to` → `Desktop (create shortcut)`. Then the tool starts from the desktop.

On the PC where the tool is developed, the folder `C:\Users\David Grbic\Coding\Programs\drafting-tool` is always the newest version; there is nothing to download.

**Keep your drawings outside the tool folder**, for example in `Documents\Drawings`. Then updating the tool never touches them.

**Update to a newer version:** download the ZIP again, delete the contents of the old tool folder and extract the new ZIP into it. Drawings, settings and the crash backup are not affected. If you use the Windows setup below, double-click `Setup.cmd` again afterwards.

**Share with colleagues:** copy the whole tool folder, for example to OneDrive.

**Opening files**
- `Open` opens a saved drawing (`.dtool`) in a new tab. `Import` brings in a PDF or a picture as a plan to draw on (see "Plans and pictures" below).
- Or drag a file from Windows Explorer onto the open tool: a `.dtool` drawing opens (and `Save` then saves straight back to that file, like after `Open`), a PDF becomes a new plan where you drop it, a picture is added as a normal picture where you drop it.
- Screenshots: copy them and press Ctrl+V in the tool. With Greenshot, choose `Copy to clipboard` in the menu that appears after the screenshot (or set it as the standard action in Greenshot's settings), then click into the tool and press Ctrl+V. The screenshot becomes a picture in the drawing.
- After the one-time Windows setup (next section): double-click a `.dtool` drawing in Explorer, or choose `Drafting tool` in Greenshot's menu.

**Open files from Windows (one-time setup)**

A web page cannot be opened by Windows with a file, so the folder contains a small helper. After this setup:
- the tool opens in **its own window** (Edge without tabs and address bar, separate from your browser windows), started from the new `Drafting Tool` shortcut on the desktop or in the Start menu. To start it from the taskbar, right-click the shortcut in the Start menu and choose `Pin to taskbar`. Maximise the window once; Edge remembers its size;
- a double-click on a `.dtool` drawing in Explorer opens it in such a window, and `.dtool` files get the tool's blue icon;
- Greenshot's menu after a screenshot has an entry `Drafting tool`: it opens a new drawing with the screenshot as a picture, filling the screen, ready to draw on. No question about the scale (see "Plans and pictures" below). For a screenshot in a drawing that is already open, keep using `Copy to clipboard` and Ctrl+V.

The setup needs no administrator rights and downloads nothing. It only changes settings of your own Windows user. Do it once on every PC:
1. Double-click `Setup.cmd` in the tool folder. A black window explains each step.
   - If Windows shows "Windows protected your PC" (happens when the folder came as a ZIP from the internet): click `More info`, then `Run anyway`. This needs no administrator rights.
2. It builds the helper with a program that is part of Windows and sets up the `.dtool` files.
3. If Greenshot is running, it asks whether it may close Greenshot for a moment to add `Drafting tool` to Greenshot's menu. Press `Y`. Greenshot starts again by itself.
4. Press any key to close the window. Test it: double-click a `.dtool` drawing.

Good to know:
- A drawing opened by double-click has to be saved with `Save` once more to the same place: the first `Save` asks where. The window opens in the folder where you last opened or saved a drawing, with the name filled in, so usually it is just Enter and `Yes` to replace the file. After that `Save` and Ctrl+S save straight to it. The browser does not let a web page save over a file it did not pick itself, even if it knows where the file is.
- If the tool is already open, a double-clicked drawing (or a Greenshot screenshot) still appears in a new window in front, but the drawings of the open window move into it as tabs and the old window closes itself: you end up with one window with all your drawings. Undo, zoom and unsaved changes move along. If the open window is busy (a question or a Save dialog is open, you are typing a text), the file opens in a window of its own instead, as before.
- Double-clicking `index.html` still works and opens the tool as a normal browser tab.
- Moved the tool folder or updated it? Double-click `Setup.cmd` again; it fixes everything.
- The helper copies the opened file into the `inbox` folder of the tool for a moment and deletes the copy after 3 minutes.

**Save into a double-clicked drawing (optional, second setup).** A web page cannot open its save window in the folder of a double-clicked file, so the first `Save` of such a drawing asks where to save. With this extra setup it gets easier: double-click `SetupSave.cmd` (after `Setup.cmd`). From then on a double-clicked drawing remembers where its file is. The first `Save` (or Ctrl+S) puts the whole path of the file into the clipboard and says so; in the save window press **Ctrl+V**, **Enter** and **Yes** (replace). After that, Ctrl+S saves straight into the file. This also works after a reload.
- It is a separate small program (`windows\DraftingToolSave.exe`), so `Setup.cmd` stays as it is. If `SetupSave.cmd` says it cannot run on a PC (company rules), nothing changes: double-click keeps working as before.
- To go back to how it was: double-click `Setup.cmd` again. `Uninstall.cmd` removes both.
- The first Save overwrites what was in the clipboard.

**If the company blocks it.** Some companies do not allow programs that were made on the PC itself. Setup then says so and switches by itself to a second way that does the same with PowerShell (part of Windows). With that way a black window can flash up for a moment when a file opens. If both ways are blocked, setup says so and changes nothing; then use drag and drop and Ctrl+V as described above.

**Add Greenshot by hand** (only if setup could not do it, or you answered `N`; setup shows the exact lines):
1. Right-click the Greenshot icon next to the clock and choose `Preferences`.
2. Tab `Plugins`: select `External command`, click `Configure`, then `New`.
3. Name: `Drafting tool`. Command: the file `DraftingTool.exe` in the `windows` folder of the tool, for example `C:\Users\<your name>\Programs\drafting-tool\windows\DraftingTool.exe`. Argument: `"{0}"` (with the quotes).
4. `OK`, `OK`.

With the PowerShell way, the command is `C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe` and the argument is `-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "<tool folder>\windows\open-file.ps1" "{0}"`.

**Undo it:** double-click `Uninstall.cmd`. It removes the `.dtool` setting, the two `Drafting Tool` shortcuts, the Greenshot entry (asks before closing Greenshot), the helper and the `inbox` folder. The tool keeps working by double-clicking `index.html`. Your drawings are not touched. Greenshot's settings from before the setup are kept as `Greenshot.ini.before-drafting-tool` in `%APPDATA%\Greenshot`.

## How to use it

**Draw.** Pick a shape on the left (or press R, C, K, L, A, B, P, T; Shift+L for a polyline, X for construction lines, S for a snap point, E to edit the points of a shape, see below), then either drag on the canvas, or click once for the first corner (or the start of a line), move the mouse (the shape follows it, with its size shown) and click again for the opposite corner (or the end). Both ways snap. Esc before the second click cancels. Hold Shift for a square, a circle, or lines in 15° steps.

**Style.** The bar at the top is always there, and its buttons never change place: the first row has the style (line, fill, width, line style, ends, text, shadow) and `Copy style`, which copies exactly these settings; the second row where and how big the selection is and how it lies among the others (`Size`, `Position` with angle and `Lock`, `Arrange`, its buttons split by thin lines into order, mirror, and group / align / combine); the third row the tools for plans and screenshots (`Resize`, `Straighten`, `Picture / plan`). A narrow window wraps the rows further. Groups that do not fit the selection are greyed out instead of hidden (for example `Picture` when no picture is selected). Select a shape and click a colour, line width, line style or fill: it changes at once. If nothing is selected, your click sets the style for the next shape you draw.
- To turn a shape into another form (rectangle, rounded, circle, triangle, diamond, revision cloud), right-click it and choose `Shape` (see "Right-click menu" below).
- `Shadow` (small menu) gives the selection a shadow; see "Shadow" below.
- `Ends` adds or removes arrowheads on a selected line.
- `Copy style` copies the style of the selected shape; then click the shape that should get it. It copies what you see: "no shadow", `Auto` decimal places and `Original` colours are copied too, a fill that does not show (an open line) is not.
- The style buttons always mark what the selected object really has. With several objects selected they show the first one that has that setting (for example the fill of a box selected together with a line).
- **Colour palette:** every colour row (line, fill, text, shadow, the line colour of pictures and plans) has the same 12 colours, then one colour of your own with its small picker.
  - The default 12 are black, grey and white, then red, orange, yellow, green, cyan, blue, purple, pink and brown. They are made for drawings on a screen with a white background, in OKLCH (a modern colour space that matches what the eye sees), with clear colour but no glaring neon. The yellow is the lightest and shows the least on white; use it for fills and thick lines rather than thin lines or small text.
  - The 12 places are **yours to set**: right-click one and choose `Edit colour…`; the colour window opens and the place gets the colour you pick, in all colour rows at once. Nothing else ever changes them. Shapes you already drew keep their colours. A left click on a place works as always (it colours the selection).
  - Right-click any place and choose `Reset to default colours` to get the 12 colours of the tool back (it asks first).
  - The last one is the quick own colour as before: its picker changes it every time you use it. If it has the same colour as one of the 12 places, only the one you clicked is marked.
  - The palette is remembered by the browser on this PC (like the Snap setting), not in the drawing: another PC or another browser starts with the default colours.
- The `A` button opens a small menu for the text: **B** bold, *I* italic, U underline (combine them as you like), the three buttons next to them align it left, centred or right, the three buttons below put a label at the top, middle or bottom of its shape (together: any corner), and below them is the text colour. It works for labels inside shapes, text blocks and dimensions (dimensions: bold, italic, underline and colour). Text blocks start left-aligned, labels centred.
- Text size in **mm on paper, like in CAD**: the height of a capital letter (ISO sizes 1.8 / 2.5 / 3.5 / 5 / 7 / 10 / 14 / 20 mm in the small list behind the arrow inside the field, or type any size). It stays the same on paper whatever the drawing scale, like line widths. Drawings made before (with sizes in pt) are converted when opened and look exactly as before; for example 10 pt became 2.53 mm and 12 pt 3.03 mm.
- Text blocks can have a background (`Fill`) and a border (`Line`), like shapes.

**Revision cloud.** Press K (or the cloud button on the left, after the diamond) and drag, or click two opposite corners, like a rectangle: Shift makes it square. The outline is made of bumps that point outwards, spread evenly so that every corner has a bump ending in it. Everything a rectangle can do works for a cloud too: fill, line colour, width, dashes, a label inside (double-click; in a cloud the label keeps a margin inside the bumps, so it stays readable in any corner), the size, position and angle fields, turning, resizing, snapping, copying, mirroring, combining, PNG and PDF.
- **Bump size:** rest the mouse on the cloud button; a small panel shows `Small`, `Medium` and `Large` (3, 6 and 10 mm on paper). With clouds selected it changes them; with nothing selected it sets the next clouds. The bumps stay the same size on paper whatever the size of the cloud and the scale of the drawing, like a line width: a bigger cloud gets more bumps, not bigger ones. `Copy style` copies the bump size from one cloud to another.
- A rectangle (or any other form) becomes a cloud through the right-click menu, `Shape` → `Revision cloud`, and back the same way.
- `Combine` uses the bumpy outline, and the bottom bar shows the area inside the bumps.

**Shadow.** The `Shadow` button in the first row of the style bar opens a small menu:
- `None`, `Soft` (a blurred shadow to the bottom right, like PowerPoint's), `Hard` (a sharp copy of the outline to the bottom right), `Glow` (a soft glow all around).
- `Colour`: the shadow colour (the usual colours and your own colour); dark grey by default. The shadow is always a little see-through, so the plan shows through it.
- `Distance` `Small` / `Medium` / `Large` (0.5, 1 and 2 mm on paper; for a glow: how wide it is). Colour and distance are greyed out while `None` is chosen.

A shadow you switch on where there was none always starts as the **standard shadow**: medium distance and dark grey, whatever an earlier shadow had. While shadows are on, each new shape gets the same shadow as the one before (kind, colour and distance), and so does the next shape after you change the shadow of a selected one. The menu always marks what the selected object really has.

Like the other style buttons it changes the selected objects at once, or, with nothing selected, the next shapes you draw. It works on shapes, clouds, lines, arrows, bent and freehand lines, combined shapes, text blocks, dimensions and pictures; plans have no shadow (the button is greyed out when only a plan is selected). `Copy style` copies the shadow (also "no shadow"). Each change is one step for Undo. Shadows are saved in the drawing and appear in PNG and PDF exports: in the PDF a hard shadow is sharp vector lines, a soft shadow and a glow are a picture underneath the sharp lines. A shadow falls on what lies below the object, never on top of it. A shape without a fill casts only the shadow of its outline (and of its label).

**Right-click menu.** Right-click an object for a menu with `Cut`, `Copy`, `Paste`, `Duplicate`, `Array…` (or `Edit array…` on an array), `Delete`, `Shape` ▸ (other form; only when boxes are selected) and `Copy style`. If the object was not selected yet, it is selected first (the whole group, as with a left click). Right-click on an empty spot for `Paste` and `Select all`. Each entry shows its keyboard shortcut on the right; entries that do not apply are greyed out. Esc or a click elsewhere closes the menu.
- `Paste` from the menu puts the copy **where you right-clicked** (its middle at that point). Ctrl+V still pastes as before.
- Shapes copied in the tool are pasted from the tool's own copy. To paste a screenshot from the menu the browser must be allowed to read the clipboard: the first time, Edge asks "This file wants to see text and images copied to the clipboard" (`Allow` / `Block`). If you choose `Block`, `Paste` in the menu only pastes what you copied in the tool, and is greyed out while there is nothing; Ctrl+V always works for screenshots.
- While you type a text, the right-click inside the text keeps Edge's own menu with the spelling suggestions; a right-click elsewhere then does nothing, so the text stays open.

**Exact sizes.** With one shape selected, type its width, height (or line length) and angle into the `Size` fields. Comma or point both work (`12,5` or `12.5`). You can add a unit (`3500 mm`). With several shapes or a group selected, `W` and `H` show and change the size of all of them together.
- The number fields look like in Figma: a soft grey box with its letter (or a small icon) on the left and the unit on the right, so it is always clear which value belongs to which letter. A click into a field selects its whole value, so what you type replaces it.
- **Corner radius** (the field with the small rounded corner, after `H`): type a radius to round the corners of a rectangle, for example `0,5` for 0.5 m; `0` makes the corners sharp again. It works for rectangles and rounded rectangles (greyed out for other forms) and for several selected at once. The radius stays the same when you resize the rectangle, and it can never be more than half the shorter side. Copying into a drawing with another scale keeps its real size. A rounded rectangle without a typed radius keeps the old automatic rounding (a fifth of the shorter side).
- **Add or take away:** type `+500` to make it 500 wider (longer, higher), `-500` to take 500 away; a plain `500` sets it to 500. In the angle field `+15` turns it 15° further, `-15` turns it 15° back, and `=-30` sets the angle to -30°.
- **Calculate:** you can also type a calculation, for example `12,5/2`, `2 m + 50 cm` or `(3+4)*2`. If you click a second time to put the cursor after the shown value and type `+3`, the field works out the value plus 3.

**Position (X and Y).** The `X` and `Y` fields next to `W` and `H` show where the selection is, measured from the zero point of the drawing, in real size (the unit of the drawing). Y goes **up**, as in CAD.
- They show the bottom left corner of the selection (of a turned shape: of the frame around it). A line, arrow, bent line or dimension shows its first point. Several objects or a group: the bottom left corner of all of them together.
- Type to move it: `30` puts it at 30, `+30` moves it 30 further (right for X, up for Y), `-30` moves it 30 back, `=-30` puts it at -30. Locked objects stay where they are.
- The bottom bar shows the mouse position in the same way (bottom right).

**Coordinate axes and zero point.** A faint red line (X axis) and a faint green line (Y axis) cross at the zero point (X 0, Y 0), like in Inventor. They are only on the screen, never in PNG or PDF exports. `Axes` in the top bar shows or hides them (remembered in the browser). While they are shown, the zero point is a snap point.
- In a new, empty drawing the first plan (`Import`, a dropped PDF) or the first picture (Ctrl+V screenshot, dropped picture, Greenshot) puts the zero point at its bottom left corner.
- The small cross button next to `Axes` sets the zero point: click it, then click any point (it snaps to corners and ends; Alt = freely; Esc = cancel). Undo brings the old zero point back. Each drawing keeps its own zero point in its file.
- The grid (`Grid`) runs through the zero point.

The chain link between `W` and `H` keeps the proportions of the selected shape: change one value and the other follows, also when dragging a handle. Use it on a circle to set only the diameter.

**Snap.** While you draw, place points or drag shapes, they jump to nearby corners, ends, midpoints, centres and outlines of other shapes and of the plans, to construction lines and their crossings, and to your own snap points (see "Snap point" below). A small pink mark shows what was hit: square = corner or end, triangle = middle, circle = centre, cross = on an outline or the grid, a ring = one of your snap points (with its name). A dashed pink line means the point is in line with a point of another shape. This works for shapes, lines, dimensions, the measuring tool, calibration, dragging ends and handles, and moving shapes.
- `Snap` in the top bar turns it on and off. Hold **Alt** to place one point freely.
- `Grid` shows a grid; while it is shown, points also snap to it. Type the spacing in the field next to it (real size, in the unit of the drawing). When you zoom out, only every 5th or 10th line is shown, and snapping uses the lines you see.

**Mouse pointer.** Over a shape the pointer shows a four-way arrow (move). Over a handle it changes: a double arrow in the direction the handle resizes (diagonal at corners, straight at the sides, turned with the shape), a round arrow on the turning handle, a cross on the ends of lines and dimensions.

**Several shapes at once.** With several shapes or a group selected, a frame with handles appears around all of them: drag a handle to resize them together (Shift keeps the proportions), drag the round handle to turn them together. Text keeps its size.

**Arrange.** The `Arrange` group in the style bar:
- The four buttons at the start change what lies on top of what. The filled square is your selection; from left to right: to the very back (End), one step back (PageDown), one step forward (PageUp), to the very front (Home). A group moves as one.
- **Mirror** (the two buttons with the triangles): left ↔ right (Shift+H) or top ↕ bottom (Shift+V). Works on anything selected, also groups and several objects together (mirrored around the middle of all of them). As in AutoCAD, text is not mirrored: it moves to the mirrored place and stays readable (a label in a corner of a shape moves to the opposite corner). Pictures are really mirrored, triangles turn to point the other way, freehand lines and combined shapes are mirrored exactly, dimensions keep measuring. Undo brings it back.
- **Lock** (in the `Position` group, right after the angle: place it, turn it, lock it): the selected objects can no longer be moved, resized or turned by accident, for example a screenshot you sketch on. A small padlock shows on them when selected. A click still selects a locked object (to change its colour or transparency, or to unlock it with `Lock` again); dragging on it draws a selection frame instead of moving it, and the frame does not pick up locked objects. Moving or aligning a selection leaves its locked objects where they are, so the others line up with them. Copies of a locked object are not locked.
- **Group** (Ctrl+G): the selected shapes move, resize and turn together. A click on any of them selects the whole group. Ctrl + click picks a single shape inside the group, for example to change its colour; double-click still edits its label. **Ungroup**: Ctrl+Shift+G.
- **Align** (menu): line up the selected shapes at their left edges, centres, right edges, tops, middles or bottoms. **Distribute evenly** makes the gaps between three or more shapes equal. A group counts as one shape. To line up the shapes inside a group, pick them with Ctrl + click (Ctrl + Shift + click adds more), or select only the group: when everything selected belongs to one group, its shapes are aligned among themselves and stay grouped.
- **Combine** (menu) makes one new shape out of overlapping closed shapes (rectangles, circles, other forms, closed freehand shapes, and shapes that were already combined):
  - Unite: merge into one outline.
  - Minus front: cut the shapes in front out of the shape at the back (for example a round opening in a slab).
  - Intersect: keep only where all shapes overlap.
  - Exclude: remove where the shapes overlap.
  - Divide: split everything into separate pieces at every overlap; the pieces are grouped.
  - Join lines (at the bottom of the menu, also J): lines whose ends touch become one polyline (see "Polyline" below).

  The result gets the colours and line of the back shape (with Divide every piece keeps its own). Labels inside the original shapes are lost. Lines, dimensions and text in the selection are left as they are. Undo brings the original shapes back.
- **Array** (the last button, four small squares; also **Shift+A** or right-click → `Array…`): many copies at once, in rows and columns or around a centre. See "Array" below.

**Array.** For tanks in a row, a grid of columns, bolts around a flange, and the like.
1. Select what you want to copy (one object, several, a group, pictures, lines, dimensions, text) and press **Shift+A** (or the Array button in `Arrange`, or right-click → `Array…`).
2. A small panel opens at the right; the drawing stays visible and the copies show at once while you type. You can still zoom with the wheel and move the view (middle mouse button or Space). Drag the panel by its title if it is in the way.
3. **Rectangular** (the start): `Columns` and `Rows` count the original too (3 × 1 at the start: the original and 2 copies). `X` and `Y` are the spacing in real size: from one copy to the same point of the next, as in AutoCAD. At the start the copies stand side by side with a small, round gap. Switch to `Gap` to type the free space between two copies instead (a negative gap lets them overlap). The arrow button next to each field says which way they go: right or left, up or down (rows go up at the start, as Y does); click it to turn round. Arrow keys in Columns and Rows count up and down.
4. **Polar**: `Count` is the number of items around the centre, the original included (6 at the start). `Angle` is the angle to fill: 360 shares them out around a full circle; less makes an arc with a copy at both ends. The round arrow next to it (↶ counter-clockwise, ↷ clockwise) switches the direction. The centre (a red cross on the canvas, with a dashed circle through the original) starts just below the original. `Diameter` is the size of that circle, through the middle of the original: type it and the centre moves nearer or further away on the same line, the original stays where it is. Or type the centre's `X` and `Y` from the zero point, or click `Pick centre` and click in the drawing (points snap, Alt = no snapping); the diameter then follows. `Turn copies` on: the copies turn with the circle (text too, as in AutoCAD); off: they keep their angle.
5. **Enter** or `OK` makes the copies, **Esc** or `Cancel` leaves everything as it was. One Undo takes the whole array back. While the panel is open, other keys and tools wait; picking a tool or another tab cancels the array.

All fields take units and calculations like the size fields (`2 m + 50 cm`), and `+1` / `-1` add or take away; a spacing that becomes negative turns the direction round.

The result is one group: a click selects the whole array, and it moves, turns and resizes as one. The copies are normal objects (a copy of a locked object is not locked) with the same colours, shadows, labels and dimension texts; snapping works on them. Ctrl + click picks one copy.
- **Centre point:** a polar array gets a snap point at its centre, without a name (it belongs to the array group, is not copied, and `Edit array…` puts it at the new centre). Pipes and dimensions snap to it; double-click it to give it a name if you want one. `Ungroup` deletes it together with the array. A rectangular array has none.
- **Change an array later:** right-click it → `Edit array…` (or select it and press Shift+A). The panel opens with its numbers; OK lays the copies out again from the original (the first one), so a changed colour of the original goes to all copies, and copies you deleted or moved come back. After moving, resizing or turning the whole array, Edit array keeps it where it is.
- **Ungroup** turns an array into separate copies; it can no longer be edited as an array. Grouping an array together with other objects also makes it a plain group (groups have only one level).
- At most 1000 copies, and 5000 copied objects in one array; the panel says so when you type more.

**Pictures (screenshots).** Take a screenshot (for example Windows + Shift + S, or from AutoCAD) and press **Ctrl+V** in the drawing. The picture appears in the middle of the view, as large as it was on your screen. A picture file dragged from Explorer onto the tool lands where you drop it. A picture is a normal object: move it, turn it, resize it with its handles (the proportions stay locked unless you switch off the lock), type its size, group it, align it, copy it, put it to the front or back, delete it. Its corners and edges are snap points. It is saved in the drawing and appears in PNG and PDF exports. When a picture is selected, the `Picture` group in the style bar becomes active:
- `Crop` (or double-click the picture): drag the handles to cut away edges. The cut-away part shows faintly and stays in the file, so you can pull an edge back out later. Dragging on the picture moves the crop frame over it. Enter, Esc or a click outside ends cropping. `Reset crop` shows the whole picture again.
- `White see-through`: the white of the picture becomes transparent, so the plan underneath shows. The slider next to it makes the whole picture more or less transparent.
- `Colours` (small menu): **Original**, **Grey**, **Black and white** (pure black and white, good for scans and line screenshots; the slider sets what turns black: further right = more black, so faint lines stay), **Invert** (light and dark swapped, colours kept: an AutoCAD screenshot with a black background gets a white background with dark lines; then click `White see-through` so only the lines remain). The picture itself is not changed; choose `Original` to go back.
  - **Line colour** (the colour row in the same menu): gives all lines of the picture one colour, for example red lines of a screenshot on your plan. Dark parts and coloured lines take the chosen colour, white stays white, and the soft grey edges of the lines become a lighter shade of it, so the lines stay smooth. It works on top of the colours above: `Black and white` then a colour gives crisp coloured lines; `Invert` then a colour turns a black-background AutoCAD screenshot into coloured lines on white. Add `White see-through` and only the coloured lines lie on the plan. The first button of the row (crossed out) gives the lines their own colours back. Your own colour (the picker at the end) is used when you close the picker.

**Resize.** `Resize` (third row of the style bar, at the start) is a small menu with two entries:
- `With two points…` brings anything to its real size: a pasted screenshot, shapes, a group, several objects. Select it, choose `With two points…`, click both ends of a distance you know in it (for example a dimension or a scale bar in the screenshot), and type how long that distance is in reality. The selection is enlarged or reduced around the first point. The drawing scale does not change. You can zoom and move the view between the two clicks; points snap to shapes (Alt = no snapping, Shift = 15° steps); Esc cancels.
- `Plan scale…` (only for one selected plan made from a PDF): the tool shows the scale the plan is drawn at now (for example "This plan is now at 1 : 100") and you type the scale it was drawn in (for example 500, read from its title block). The plan is resized around its middle, also when it is locked. One click on Undo brings the old size back. Pictures and plans made from pictures have no scale of their own, so the entry is greyed out for them; use `With two points…`.
- **Straighten** (the button next to `Resize`): makes something level that is a little turned, for example a screenshot or a scanned plan. Select it (also several objects or a group), click the button, then click two points on a line in it that should be horizontal or vertical (an edge, a wall). The selection turns around the **first** point until that line is exactly horizontal or exactly vertical, whichever is the smaller turn. It also works on locked plans and pictures; they stay locked. You can zoom and move the view between the clicks; points snap (Alt = freely, Shift = 15° steps); Esc cancels. One click on Undo turns it back.
- For an accurate result measure the longest distance you know, and include a dimension or a scale bar in the AutoCAD screenshot. Afterwards crop the scale bar away.
- Copying objects into a drawing with another scale keeps their real size.

**Cut a piece out of a plan.** The scissors at the bottom of the toolbar: drag a frame over a plan (with several plans under the frame: the selected one, else the top one). The plan itself does not change: that part is copied and becomes a picture at its real size, lying exactly on the plan. Drag it where you need it, or copy it into another drawing. A PDF plan is drawn again sharply for it, so it does not get blurry.

**Text.** Press T and click for free text. Double-click a shape to type a label inside it. Enter finishes, Shift+Enter makes a new line.
- **Spell check:** while you type or edit a text (labels, text blocks, dimension text), Edge underlines misspelled words in red; right-click a word for suggestions or to add it to the dictionary. The languages are Edge's: Edge → Settings → Languages, switch on "Check spelling" for English and German (both can be on). Edge uses Windows' own spell checker where it can: if a language does nothing, add it in Windows too (Settings → Time & language → Language & region → Add a language) and restart Edge. Finished text on the drawing is never marked, and nothing of it gets into exports.

**Plans and pictures.** Two different things:
- A **plan** is what you draw on: a PDF (or a picture) brought in with `Import` in the top bar, or a PDF dragged onto the tool. You can have as many plans as you like, for example the same plan twice side by side for layout version 1 and version 2. Plans always lie below everything else, and a new plan is **locked**: a click selects it (padlock), dragging on it draws a selection frame, so drawing on top never moves it by accident.
- A **picture** is a normal object: screenshots pasted with Ctrl+V, pictures dragged onto the tool, screenshots from Greenshot. As many as you like; move, crop, resize them, and `Lock` them while you draw on them.

After importing, the tool asks for the **scale of this plan**:
- A PDF knows its size on paper: type the scale it was drawn in (for example 1:500) and press `OK`. The plan is shown at its real size in your drawing. In an empty drawing this also becomes the drawing scale (as before).
- Don't know it? Click `Two points on the plan`, click both ends of a distance you know (a dimension, a scale bar) and type its real length. In an empty drawing this sets the drawing scale; otherwise only this plan is resized, the rest stays.
- A picture has no scale of its own: only `Two points on the plan` or `Later`.

Working with a plan: click it to select it. The `Picture / plan` group then works for it: the slider fades the plan towards white (so your drawing stands out; also in exports), `Colours` gives Original, Grey, Black and white or Invert and a **Line colour** for all its lines, as for pictures (a big plan takes a moment to be drawn again; for plans the black-and-white slider acts when you let it go; pieces cut out with the scissors keep the colour), and at its bottom **Plan lines** (thin ↔ thick, see below), `Crop` hides edges of it (unlock it first). `Lock` unlocks it so you can move, turn or resize it; lock it again before drawing on it. Delete removes it (Undo brings it back). The order buttons change the order of plans among themselves; for everything else "to the very back" stops just above the plans.

**Plan lines.** PDF plans from CAD often draw their lines as the thinnest possible line, which the screen shows one dot wide whatever the zoom. That made lines look patchy and pale when zoomed in, and the plan looked different at each zoom and in exports. Now every line of a PDF plan is at least as thick as set in `Colours` → `Plan lines` (default 0.10 mm on the paper of your drawing, steps from 0.05 to 0.50 mm). The lines then look the same at every zoom, in PNG and PDF exports and in pieces cut out with the scissors. Thicker lines of the plan stay as they are. The setting belongs to each plan and is saved with it; the plan is drawn again when you let the slider go (a moment for a big plan), Undo goes back. Because it is mm on the paper of your drawing, a plan you enlarge or reduce keeps the same line thickness on paper. Plans from pictures (PNG, JPG) are not affected.

**A second version of a layout:** click the plan, Ctrl+C, Ctrl+V. The copy is unlocked: drag it next to the first one, then `Lock` it. The plan's file is stored only once in the drawing, however many copies there are. Copying a plan into another drawing works too.

Which one to use when sizes do not fit:
- **Set scale with two points** (`Scale` button): the plan or picture is right and the numbers are wrong. Use it when the plan came first and you sketched on it. It changes the sizes of the whole drawing at once; nothing moves on the screen.
- **Resize** (third row of the style bar): your drawing is right and a plan or picture has the wrong size. Use it when you already drew at real sizes and add a plan or picture later. `Plan scale…` works on a locked PDF plan; for `With two points…` unlock a plan first.

The drawing scale at the top (`Scale 1:…`) is the scale of the whole drawing: changing it changes the real size of everything together, plans included. From then on all sizes are shown in real millimetres, centimetres or metres (unit selector next to the scale).

Drawings made before November 2026 with a background open with that background as one locked plan, with its fade and colours.

**Dimension.** Press D (or the dimension button on the left). Click the first point and the second point (or drag from one to the other), then move the mouse sideways to where the dimension line should go and click. The length is calculated from the drawing scale and updates when the scale or the points change. Hold Shift for 15° steps. The tool stays active for the next dimension; the dimension you just placed is selected, so Ctrl+C, Ctrl+D and style clicks work on it right away (Esc goes back to Select and keeps it selected; the next click with the dimension tool starts a new one).
- **Copy and paste:** Ctrl+C / Ctrl+V and Ctrl+D work for dimensions like for other shapes, also together with other shapes, between tabs and into a drawing with another scale (the measured length stays the same).
- **Decimal places:** rest the mouse on the dimension button on the left; a small panel shows `Auto`, `0`, `1`, `2`, `3`. With dimensions selected it changes them (for example 12.346 m → 12.35 m); with nothing selected it sets the next dimensions. `Auto` shows as many places as needed (at most 3 in m). A fixed number keeps zeros, as in CAD (12.50 m).
- To change a dimension, select it: drag its end points, or drag the dot in the middle of the dimension line to move the line sideways.
- Double-click a dimension to change its text, like in AutoCAD: the box shows `<>`, which stands for the measured length. Write before or after it (`Ø <> DN` shows "Ø 12.5 m DN"). Shift+Enter starts a new line: lines before the one with `<>` go above it, lines after it go below the dimension line (for example `<>` and then `(existing)`). The length keeps updating when you move the dimension. Delete `<>` for a fixed text of your own; leave only `<>` (or nothing) for just the length.
- `Line` sets the colour and width of the lines, the `A` button and the text size set the text, `Fill` puts a background behind the text. Dimensions remember their own background: choose it while the dimension tool is active, or on a selected dimension, and the next dimensions get it too. The fill of boxes never ends up behind dimension text.

**Bent line (bow).** Press B (or the curved line on the left). Click both ends (or drag from one to the other), then move the mouse: the line bends into a circular arc through the mouse; click to finish. Hold Shift for 15° steps between the ends; the middle snaps to points of other shapes. Afterwards select it and drag the dot in its middle to bend it more or less (bring it back onto the straight line and it becomes straight again), or drag its ends: it keeps its form. Colour, width, dashes and arrowheads (`Ends`) work as for straight lines; arrowheads follow the curve. The bottom bar shows its length along the curve, its radius and how far the ends are apart; the `L` field in `Size` is the length along the curve. Its middle and its centre are snap points.

**Polyline (one continuous line, for pipe runs).** Press **Shift+L** (L is the line; or the zigzag button right under the line on the left). Click point after point: every click adds a straight piece, and the next piece follows the mouse. While you draw, the label at the mouse and the bottom bar show the length and angle of the piece you are drawing and the length of the whole line so far.
- **Finish** with **Enter**, a **double-click** (it sets the last point), a **right-click** or **Esc**. Choosing another tool also finishes it. A line needs at least 2 points; with only one point Esc throws it away. Afterwards the polyline is selected and the tool goes back to Select.
- **Backspace** (or Ctrl+Z) takes the last point back while you draw.
- Points snap as everywhere, also to the points of the polyline itself; **Alt** = freely; **Shift** = 15° steps from the last point. You can drag a piece instead of clicking its two ends, and zoom and move the view between clicks.
- **Click its first point** to close it: it becomes a closed shape with an area (and the fill colour of the style, if one is set).
- It is **one object**: one click selects the whole line. Colours, width, dashes, arrowheads at its two ends (`Ends`), shadow, `Copy style`, moving, resizing and turning with the handles, mirroring, copy and paste, grouping, PNG and PDF all work. `Edit points` (E) moves, adds and removes its points and makes curves.
- **Size:** the `L` field shows its whole length. Typing a length there makes the whole polyline larger or smaller around its first point (every piece by the same factor, the angles stay).
- **Continue a line later:** select a polyline or a single line, arrow or bent line and move the mouse near one of its two ends: a small **+** appears just beyond that end. Click it (or drag from it) and you draw on from there, with everything above; it stays the same object. Or right-click the line and choose `Continue line` (it continues from the end nearer to where you right-clicked). A line, arrow or bent line that is continued becomes a polyline and keeps its look (a bent line stays curved, an arrowhead stays at the end). The + also shows while you edit the points of a line (E). Clicking the other end of the line closes it.
- **Join lines:** select lines, arrows, bent lines and polylines whose ends touch (snapping puts an end exactly on another end), then press **J**, or right-click → `Join lines`, or `Arrange` → Combine menu → `Join lines`. They become one polyline: the pieces are put in order and turned round where needed, curves stay curves. It gets the colour and line of the back-most piece; an arrowhead at an outer end stays. If the ends meet all the way round, it becomes a closed shape. Lines that do not touch the others at an end stay as they are; the tool says how many, and marks them orange for a few seconds. One Undo takes it back.
- **Split line here:** to take a polyline apart again, edit its points (E), right-click a point (or a place on an edge) and choose `Split line here`: it becomes two lines; the second part is selected afterwards. On a closed shape the entry is `Open the shape here`: the shape becomes an open line that starts and ends at that point.
- **Lengths in the bottom bar:** a selected polyline shows its length (curves along the curve) and the number of segments (a closed one its outline, size and area); move the mouse over one of its pieces and that piece is highlighted and its length shown too. With several lines selected the bar shows their **total length** ("Total length of 3 lines: 25.3 m"), for example all pieces of a pipe run. In `Edit points` the bar shows the length of the piece under the mouse, or of the piece between two selected neighbouring points.

**Edit points.** To make a shape of your own, change the corners and points of any shape or line, like the white arrow in Illustrator or "Edit points" in PowerPoint. Select the shape and press **E** (or **Enter**), or click the tool under the arrow at the top of the toolbar (a curve with two small squares) and then the shape, or right-click the shape and choose `Edit points`. Its points appear as small squares (round = a smooth point of a curve):
- **Select points:** click a point; **Shift + click** adds a point to the selected ones or takes it away; or drag a frame around several points (start it beside the shape or inside it, not on an edge). Ctrl+A selects all points. Selected points are filled blue.
- **Move:** drag a point (the selected ones move together). It snaps like everything else, also to the other points of the same shape; Alt = freely; **Shift** = in 15° steps from the neighbouring point (for example exactly horizontal). The arrow keys move the selected points a little, and the `X` and `Y` fields show and set the position of the selected point (several: of their bottom left corner), with `+30`, `-30` and `=-30` as usual.
- **Add a point:** move the mouse onto an edge: a small circle with a plus shows where; click there. Hold the button and drag to move the new point at once.
- **Remove points:** select them and press **Delete** (or right-click a point, `Remove point`). Delete never removes the whole shape while you edit points. A closed shape keeps at least 3 points, a line at least 2. Selecting all points of a hole in a combined shape and pressing Delete removes the hole.
- **Curves:** **double-click** a point to make it smooth: it gets two handles (small circles on thin lines) and the edges next to it become curves; double-click again to make it a sharp corner. Drag a handle to bend the curve; the other handle of a smooth point turns along so the curve stays smooth. **Alt + drag** a handle bends only that side (the point becomes a corner with two handles). The handles show for the selected points. Straight edges stay straight until you add handles.
- **Finish:** Esc, Enter, another tool, or a click on an empty spot. A click on another shape edits that one.
- Works on rectangles, rounded rectangles, circles, triangles, diamonds, revision clouds, lines, arrows, bent lines, freehand lines and combined shapes; also on one shape inside a group. Not on text, dimensions, pictures (use `Crop`), plans and construction lines. Locked objects must be unlocked first.
- The first change makes the shape a **free shape** that looks exactly as before: a rectangle gets 4 corners, a triangle 3, a diamond 4, a circle 4 smooth points, rounded corners and bent lines curves, a freehand line or a combined shape a small number of points along its line. It keeps its colours, line width, dashes, arrowheads, fill, transparency, shadow, label, group and lock. Only looking at the points changes nothing. A straight line stays a line while you only move its ends; a point added to it makes it a line with a bend, and removing that point makes it a straight line again.
- Each change is one step for Undo; Undo also brings back the original rectangle, circle and so on.
- A free shape works like other shapes: move it, resize and turn it with its handles, type its size, snap to its points and edges, area in the bottom bar (closed ones), Combine, mirror, copy and paste, Copy style, PNG and PDF (curves are real curves in the PDF), save and open. A closed free shape can have a label (double-click it); an open one can have arrowheads (`Ends`). Like freehand lines it has no angle field; the round handle turns it.

**Freehand line.** Press P (or the wavy line on the left) and draw with the mouse button held down. If you end where you started, the line is closed and can get a fill colour. The tool stays active, so you can draw several lines in a row. Selected freehand lines can be resized and turned with their handles, and the lock keeps their proportions.
- **Smoothing** removes the shaking of the mouse. Its small panel appears when you rest the mouse on the freehand button and stays open while the mouse is on the panel. If a freehand line is selected, the panel shows and changes that line; otherwise it sets the smoothing for the next lines. The example line in the panel shows the effect: grey as drawn, dark the result. 0 keeps the line exactly as drawn, 5 is the default, 10 is very smooth. You can change it afterwards on a selected line until it looks right; the original stroke is kept.

**Measure.** Press M (or the ruler on the left), then drag from one point to another, or click the two points. The distance appears on the line; horizontal and vertical distance and the angle are shown at the bottom right. Hold Shift for 15° steps. The measurement is only a check and is not saved or exported. Press Esc to go back to selecting.

**Construction lines.** Endless helper lines, like AutoCAD's construction lines (XLINE), to line things up across the whole plan. Press X (or the button with the red line on the left, under the ruler). Rest the mouse on that button for a small panel with the two kinds and a button to delete all of them:
- `Line`: click the first point, then a second point that gives the direction (or drag from one to the other): an endless line through both points, across the whole screen. The first point you clicked stays with the line as its point (a dot); the second click only sets the direction. The points snap as usual (Alt = freely), Shift gives 15° steps. While you place the second point, the first point is a snap point too, so you can line up with it. The tool stays on for the next line (Esc goes back to Select).
- `Cross`: one click gives a horizontal and a vertical endless line through that point.
- They are thin solid red lines, as thin at every zoom, with a small dot at their point. They are only on the screen: never in PNG or PDF exports.
- **Snapping:** each construction line has one snap point of its own, its first point (square mark); the lines themselves are "on the line" points, and where construction lines cross each other or the outline of a shape is a snap point too. Shapes, lines, dimensions, the measuring tool, Resize, Straighten and so on all snap to them.
- **Move:** drag a construction line with the mouse (its first point snaps; Shift: only across or along), or click it (with Select) to select it (it turns blue; the bottom bar says "Construction line"). The `Position` fields then work for it like for any object: `X` and `Y` are its first point (type `+3`, `-3`, `=5` as usual), the angle field turns it around that point, and the arrow keys nudge it. Undo brings it back.
- **Turn:** when a construction line is selected, two round handles appear on it, one on each side of its point (they disappear again when it is not selected, and nothing snaps to them). Drag one and the line turns around its point; the line goes through the mouse, which snaps to corners, ends and crossings (Shift: 15° steps, Alt: freely). Dragging the point itself moves the line.
- **Delete:** select it and press Delete. `Delete all construction lines` in the panel, Shift+X, or the right-click menu on an empty spot deletes all of them at once; one Undo brings them all back.
- Ctrl+A and selection frames never pick them up, so they do not get in the way. A click on a shape that a construction line crosses selects the shape; click the line somewhere else to select it (it is endless). Pressing on a line and dragging moves it; to draw a selection frame, start it beside the line.
- They are saved in the drawing (and come back after a reload and in other tabs) and are part of Undo. They are not copied with Ctrl+C.

**Snap point.** A point of your own that everything snaps to, for example the entry point of a tank, so a pipe can be drawn exactly up to it.
- Press **S** (or the button with the small crossed circle on the left, under the construction lines) and click: a small purple cross in a circle appears there. It snaps like everything else, so it sits exactly on a corner, an end, an edge or a centre (Alt = freely). The tool stays on for the next point.
- **Group it with its object:** right after placing it, press Esc (the new point stays selected), Shift + click the tank and press Ctrl+G. From then on the point moves, turns, mirrors and resizes with the tank and always stays at the same spot on it; copies of the tank have their own snap point.
- **Name:** double-click the point (or right-click → `Name…`) and type a short name such as `Entry`. The name shows beside the point and in the snap hint while the mouse snaps to it. Leave it empty for no name.
- **Snapping:** snap points are stronger than other points: when one is near, the mouse takes it, even if a corner is a little nearer. Lines, polylines (start, next points, end), dimensions, measuring, shapes, Edit points, Resize, Straighten and the array's `Pick centre` all snap to it. When you drag an object, its own snap points snap too: drag a grouped tank and its entry point clicks onto the end of a pipe.
- It is a normal object: click to select it (the bottom bar shows "Snap point" and its name), drag it, type `X` / `Y`, the arrow keys, copy, paste, delete, lock, Undo. It has no size, colour or style.
- **Screen only:** snap points are never in PNG or PDF exports, like construction lines. They are saved in the drawing.
- A polar array gets a snap point at its centre by itself (see "Array" above); ungrouping the array deletes it.

**Repeat with Space.** A short tap on **Space** starts the last tool or command again, like in AutoCAD; the bottom bar says what was repeated ("Repeat: Polyline").
- It repeats the drawing tools (rectangle and the other forms, cloud, line, polyline, arrow, bent line, freehand line, text, dimension, measure, construction line or cross, snap point, Edit points, cutting out of a plan) and these commands: `Array…` (with the numbers of the last array you made), `Straighten`, `Resize` with two points, `Copy style`, `Join lines`, mirror, group, ungroup, the Combine and Align commands. Commands work on what is selected at that moment, so: select the next object, tap Space.
- Never Undo, Redo, Delete, Save, Open or Export.
- **Holding Space and dragging still moves the view**, exactly as before. The tap only counts when you did not press a mouse button or turn the wheel while Space was down, and let go within about half a second.
- While you draw a **polyline**, Space finishes it like Enter (as in AutoCAD); in Edit points and while cropping it finishes as well. Halfway through something else (after the first click of a rectangle, a dimension, Resize, Straighten…) Space does nothing.
- In a text, a field or a dialog, Space is just a space. While the array panel is open Space only moves the view.

**Bottom bar.** With a shape selected, the bar at the very bottom right shows its size, the length of a line (of a bent line: along the curve, plus its radius; of a polyline or an open freehand line: along it), with several lines selected their total length, and, for closed shapes (rectangles, circles, triangles, diamonds, closed freehand lines, combined shapes), its **area** in the unit of the drawing squared (m², cm² or mm²); holes of combined shapes are taken off. With several shapes selected it adds up the areas of the closed ones.

**Move around.** Mouse wheel zooms. Hold Space and drag, or drag with the middle mouse button, to move the view (a short tap on Space without dragging repeats the last tool, see "Repeat with Space"). `Fit` shows everything.
- A detailed PDF plan is drawn again sharply after you zoom in. While you move or zoom, that drawing pauses, so moving stays smooth; it goes on as soon as you hold still for a moment, and a finished sharp picture only appears while you hold still. The plan may look slightly rougher while you move and turns smooth when you stop. With a very detailed A0 plan the sharp picture can take a few seconds; meanwhile you can keep moving without the screen stopping.
- With several plans on the screen, the one that fills most of it turns sharp first, the others follow a moment later.
- Sharp pictures of places you have looked at are kept (up to about 1 GB of memory, less on PCs with little memory), so going back to a place and zoom you saw before is sharp at once. Small zoom changes and zooming out need no new drawing.

**Tabs.** Several drawings can be open at once, as tabs in the row at the very top (like in Edge). Each tab has its own drawing, scale, undo, zoom and file; switching back shows it exactly as you left it.
- `+` (or `New`) starts a new drawing in a new tab. `Open`, a `.dtool` dragged onto the tool and a double-clicked drawing open in a new tab (or in the empty `Untitled` tab if nothing was done in it yet).
- `×` on a tab, or a click on it with the middle mouse button, closes it. If it has unsaved changes (blue dot), the tool asks: `Save`, `Don't save` or `Cancel`. Closing the last tab leaves an empty new one.
- Copy and paste between tabs works like within one drawing (Ctrl+C, click the other tab, Ctrl+V); real sizes are kept even if the tabs have different scales.
- Closing the whole window with unsaved changes in any tab asks first. Keyboard shortcuts such as Ctrl+T, Ctrl+W or Ctrl+Tab belong to Edge and cannot be used for the tool's tabs.
- Every tab with large PDF plans needs memory; close the ones you do not need.

**Save.** `Save` writes a `.dtool` file that contains the drawing and its plans. It can sit in a OneDrive or SharePoint folder. Only one person should edit a file at a time.

**Crash backup.** The browser keeps a copy of every open drawing (every tab), updated a few seconds after every change. If the browser crashes or the tool is closed with unsaved changes, the next start of the tool asks once about all unsaved drawings together: `Restore` opens each in its own tab, `Discard` throws all of them away. Opening a drawing file later does not look for copies. Drawings that were saved are not offered, and drawings that are still open in another window are never offered. The copies stay only on this computer and in this browser. It is a safety net, not a replacement for saving.

**Export.** `Export` makes a PNG or a PDF.
- PNG: set the resolution in DPI, or type the pixel width you want.
- PDF: choose "Same as area" to keep the true scale of the plan, or a paper size from A4 to A0, fitted to the page or at true scale. Shapes, lines, dimensions and text are sharp vector lines (they stay sharp at any zoom and the text can be searched); the background plan underneath is a picture at the resolution you set. Pictures keep their own resolution.
- `Area` decides what is exported: the whole drawing, a plan (the selected one, or the one that fills most of the screen), or just around the selected shapes.
  - **Plan**: exactly the plan, edge to edge, with no white border: the PNG and the PDF page with "Same as area" are exactly as big as the plan (a cropped plan: only the part you see). Shapes that reach beyond the plan are cut off at its edge. A turned plan is exported with the straight frame around it (the corners outside the plan are white). With several plans selected, the frame around all of them.
  - **Selected shapes** and **Whole drawing** leave a small margin (5 mm on paper) around the shapes, so lines and shadows at the edge are not cut.
  - With a paper size (A4 to A0) and "Fit to page", the area is made as large as fits with 10 mm of white paper on the sides where it touches; on the other sides there is more white, because the plan rarely has the shape of the paper. With "True scale" the area sits in the middle of the page at its real scale.

The `?` button at the top right lists all keyboard shortcuts.

**Dialogs:** Enter in a box of a dialog is the same as its blue button (`OK`, `Export`), for example after typing a scale.

**Reload (Ctrl+R or F5)** loads the newest version of the tool, for example after an update, and opens all drawings of the window again, saved and unsaved, in their tabs, with their zoom. Only the undo history starts afresh.

## Known limits

- In PDF exports the plans are a picture (at the resolution you chose), not vector lines. Text uses Helvetica, which looks like Arial; a text line with special characters such as ⌀, ≈ or Greek letters becomes a sharp picture instead of text.
- After zooming far in, or moving to a new place, a detailed PDF plan can look soft until you hold still for a few seconds and it is redrawn.
- Plan lines are at least as thick as the `Plan lines` setting; very fine details of a dense plan can run together at the thick end. Move the slider towards thin.
- Sharp plans need memory: with an A0 plan the browser tab can use up to about 1.5 GB (less on PCs with little memory).
- Snapping works on your own shapes and the corners and edges of the plans, not on the lines inside a PDF plan.
- Combined shapes cannot hold a label and have no angle field; turn them with the round handle.
- Pasting works with screenshots (pictures). Copying objects directly out of AutoCAD (its own Ctrl+C) does not reach the browser; take a screenshot instead. Use a white AutoCAD background for screenshots, so "White see-through" works.
- Opening from Windows (shortcut, double-click, Greenshot) always uses Edge, and a drawing opened that way asks where to save the first time (the window starts in the folder of your last drawing).
- Drawings saved with this version (November 2026, text size in mm) show their text at the wrong size in an older copy of the tool. Update the tool folder on every PC you use.
- Black and white is a hard cut: a line whose grey is close to the slider's level can look broken. Move the slider to the right until it is solid.
- X and Y are measured from the zero point; moving or straightening a plan does not move the zero point with it (set it again with the cross button next to `Axes`).
- Shadows on the screen are pictures that are made again after you zoom; right after a zoom step a soft shadow can look a little blurred for a moment. A very large object with a soft shadow, zoomed in far, has a softer shadow edge than at normal zoom.
- In the PDF, the shadow of a text label inside a filled shape that has a hard shadow is a little darker than the rest of the shadow where they overlap (mostly hidden under the shape itself). Pictures cast the shadow of their whole rectangle in the PDF (hard shadow), also where they are see-through.
- Where a construction line crosses a circle, an ellipse or a curve, the snap point is on the outline as the tool works with it inside (a circle as 40 short straight pieces), so it can lie up to 0.3 % of the radius inside the true circle (3 cm on a circle of 10 m radius). Crossings with straight edges are exact. Only crossings in view are found.
- Drawings with free shapes (made with Edit points, from November 2026) cannot be shown by an older copy of the tool: update the tool folder on every PC you use.
- A revision cloud turned into a free shape keeps its bumps exactly, but its label then keeps the normal margin of a rectangle, not the extra margin inside the bumps.
- Drawings with snap points (November 2026) cannot be shown by an older copy of the tool: update the tool folder on every PC you use.
- An array that was turned as a whole and is then changed with `Edit array…` (rectangular arrays only) is laid out straight again, along X and Y. A polar array turned as a whole keeps its circle.
- No layers or template library yet. See `PROJECT.md` for the plan.

## Continuing the project

The code is kept in the private GitHub repository https://github.com/RoboDave21/drafting-tool.
To continue in a new chat or with another AI, give it the repository or this folder and ask it to
read `PROJECT.md` first. That file contains the decisions, the feature list, the open items, the
plan and a description of the code. AI tools that read `AGENTS.md` or `CLAUDE.md` are pointed there
automatically.
