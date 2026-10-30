# Drafting Tool

A drawing tool for rough, scaled layout sketches (for example biogas plants) on top of a PDF plan.
It runs in the browser. Nothing is installed and nothing is sent to the internet.

## Start

Double-click `index.html`. It opens in Edge or Chrome (use one of these two; Firefox works but has no proper "Save" dialog).

To share the tool with colleagues, copy the whole `drafting-tool` folder, for example to OneDrive.

## How to use it

**Draw.** Pick a shape on the left (or press R, C, L, A, P, T), then drag on the canvas. A single click places a shape of a default size. Hold Shift for a square, a circle, or lines in 15° steps.

**Style.** The bar at the top is always there. Select a shape and click a colour, line width, line style or fill: it changes at once. If nothing is selected, your click sets the style for the next shape you draw.
- `Shape` turns the selected shape into another form (rectangle, rounded, circle, triangle, diamond).
- `Ends` adds or removes arrowheads on a selected line.
- `Copy style` copies the style of the selected shape; then click the shape that should get it.
- Each colour row ends with one colour of your own. The small picker next to it changes that colour; it is shared by line, fill and text and is remembered.
- The `A` button opens a small menu for the text colour. It works for labels inside shapes and for text blocks.
- Text size: type any size in pt, or pick a common one from the arrow next to the field.
- Text blocks can have a background (`Fill`) and a border (`Line`), like shapes.

**Exact sizes.** With one shape selected, type its width, height (or line length) and angle into the `Size` fields. Comma or point both work (`12,5` or `12.5`). You can add a unit (`3500 mm`).

The lock between `W` and `H` keeps the proportions of the selected shape: change one value and the other follows, also when dragging a handle. Use it on a circle to set only the diameter.

**Text.** Press T and click for free text. Double-click a shape to type a label inside it. Enter finishes, Shift+Enter makes a new line.

**Background plan.** `Import PDF / image` (or drag the file into the window). Then set the scale:
- type the scale if you know it (1:100), or
- click `Calibrate with two points`, click both ends of a distance you know, and type its real length.

From then on all sizes are shown in real millimetres, centimetres or metres (unit selector next to the scale).

**Dimension.** Press D (or the dimension button on the left). Click the first point and the second point (or drag from one to the other), then move the mouse sideways to where the dimension line should go and click. The length is calculated from the drawing scale and updates when the scale or the points change. Hold Shift for 15° steps. The tool stays active for the next dimension.
- To change a dimension, select it: drag its end points, or drag the dot in the middle of the dimension line to move the line sideways.
- Double-click a dimension to write your own text. `<>` stands for the measured length, so `Ø <>` shows "Ø 12.5 m". Leave the text empty to show only the length.
- `Line` sets the colour and width of the lines, the `A` button and the text size set the text, `Fill` puts a background behind the text.

**Freehand line.** Press P (or the wavy line on the left) and draw with the mouse button held down. If you end where you started, the line is closed and can get a fill colour. The tool stays active, so you can draw several lines in a row. Selected freehand lines can be resized and turned with their handles, and the lock keeps their proportions.
- **Smoothing** removes the shaking of the mouse. Its small panel appears when you rest the mouse on the freehand button and stays open while the mouse is on the panel. If a freehand line is selected, the panel shows and changes that line; otherwise it sets the smoothing for the next lines. The example line in the panel shows the effect: grey as drawn, dark the result. 0 keeps the line exactly as drawn, 5 is the default, 10 is very smooth. You can change it afterwards on a selected line until it looks right; the original stroke is kept.

**Measure.** Press M (or the ruler on the left), then drag from one point to another, or click the two points. The distance appears on the line; horizontal and vertical distance and the angle are shown at the bottom right. Hold Shift for 15° steps. The measurement is only a check and is not saved or exported. Press Esc to go back to selecting.

**Move around.** Mouse wheel zooms. Hold Space and drag, or drag with the middle mouse button, to move the view. `Fit` shows everything.

**Save.** `Save` writes a `.dtool` file that contains the drawing and the background plan. It can sit in a OneDrive or SharePoint folder. Only one person should edit a file at a time.

**Export.** `Export` makes a PNG or a PDF.
- PNG: set the resolution in DPI, or type the pixel width you want.
- PDF: choose "Same as area" to keep the true scale of the plan, or a paper size from A4 to A0, fitted to the page or at true scale.
- `Area` decides what is exported: the whole drawing, the background page, or just around the selected shapes.

The `?` button at the top right lists all keyboard shortcuts.

## Known limits

- PDF export contains the drawing as a picture at the resolution you chose, not as vector lines.
- After zooming far in or out, a detailed PDF plan can look soft for a moment until it is redrawn. Moving around at the same zoom stays sharp.
- Sharp plans need memory: with an A0 plan the browser tab can use around 0.5 GB.
- No snapping yet, so dimension points are placed by eye.
- No grouping, alignment, grid, layers or template library yet. See `PROJECT.md` for the plan.

## Continuing the project

The code is kept in the private GitHub repository https://github.com/RoboDave21/drafting-tool.
To continue in a new chat or with another AI, give it the repository or this folder and ask it to
read `PROJECT.md` first. That file contains the decisions, the feature list, the open items, the
plan and a description of the code. AI tools that read `AGENTS.md` or `CLAUDE.md` are pointed there
automatically.
