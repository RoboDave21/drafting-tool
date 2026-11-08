# Render test: the same drawing renders to the same pixels and saves to the same file

Round 69. Not part of the app (the app itself never loads these files). The safety net for changes that must change nothing
visible, above all moving code between files (rounds 70 and 71 split `js/ui.js` and `js/tools.js`). When to run it:
[docs/testing.md](../../docs/testing.md), "Which tests to run" (anything that touches drawing, rendering, the file format or
export, and every restructuring of code).

## Run it

From the project folder (needs Node 22 or newer and Microsoft Edge; nothing to install):

```
node tests/render/run.js
```

About 10 seconds. It ends with **All passed** or lists each FAIL. Other forms:

```
node tests/render/run.js --update     after an agreed rendering change: prints what changed, then stores the new reference
node tests/render/run.js --no-pdf     without the PDF check (quicker)
set DTURL=http://localhost:8765/index.html & node tests/render/run.js     from the test server instead of file://
```

`DTOUT` sets the output folder (pictures; default `tests/render/out/`, ignored by Git), `DTPORT` the DevTools port (default
9833), `DTEDGE` the path of msedge.exe.

## What it does

- A headless Edge with its own profile (`tests/pixels/cdp.js`, deleted afterwards), drawing in software (with the graphics
  card a few blended pixels came out one level different from run to run), `index.html` from `file://`.
- `drawing.js` builds the test drawing **by code inside the page**, with the functions the tools use (`DT.makePipe`,
  `DT.makeConv`, `DT.makeCall`, `DT.combine`, `DT.smoothPts`, `DT.addPicture`, `DT.commit`): 59 objects of 26 kinds: every box
  form (rectangle, rounded, circle, oval, triangle, right-angled triangle, diamond, pentagon, hexagon, octagon, cloud), lines
  plain / dashed / dotted, arrows with filled, open and dot heads, a bent line, a polyline with a curve, a closed free shape
  with a label, a closed and an open freehand line, text blocks (bold, italic, underlined, with a background and a border, one
  turned), dimensions with every head (and one with text and 2 decimals), a pipe with 3D and 5D bends and its label, a second
  pipe with a fixed width, fill and hatch, conveyors (belt and screw, plan and side view, every arrow setting, the motor at
  each end), callouts (number in a circle, on a line, a note with an open arrowhead), a small synthetic picture (a canvas
  drawn in the page, turned, 90 % opacity), a group, a combined shape with a hole, a rectangular and a polar array with its
  centre snap point, a named snap point, two construction lines; with fills, hatches of every pattern (ANSI 31 / 33 / 37,
  Earth, Organic; own colour, angle, scale, opacity, a fixed line width), shadows of every kind (soft, hard with an own
  colour, glow), line opacity, mirrored forms, turned objects, one locked object, one line and one dimension drawn with the
  rules from before round 58. No plan and no file of David's.
- Round 76: its hatches are new ones (twice as large, Auto 0.1 mm at 1:100); that drawings saved before keep their hatches'
  look was checked once against the version before (the round 76 history entry).
- Three times: at **1:100 and 1:400** (pipes, conveyors and hatches follow the scale) as a drawing from before round 75 (its
  tool memories in mm on paper, no object with an Auto flag: proves that older drawings look exactly as before), and
  (round 75) **`auto-1-100-at-500`**: the same drawing at 1:100 with every object that has a line width or a text height in
  Auto and the annotation scale 1:500 (text 2.8 mm, lines 0.4 mm on paper; round 89 removed the annotation scale: the drawing
  gets the Auto sizes in the plant 0.28 m / 0.04 m, the same mm, so the reference stayed). At 1:400 that drawing's fine hatches fell on
  another sub-pixel phase and its PDF check differed by 0.8 % (0.18 % without the hatches), so it is drawn at 1:100. For each
  drawing three checks:
  1. **Pixels:** `DT.io.renderExport` of the whole drawing at 8 px/mm (about 203 DPI, 2448 × 1478 px), a SHA-256 of every
     pixel against `reference.json`. A failure writes `<name>-new.png` and `<name>-diff.png` (the picture faded, every
     differing pixel red) into the output folder and prints how many pixels differ and where the first ones are.
  2. **The file:** saved as the `.dtool` text (`DT.docForSave`, as Save does), opened again (`DT.io.loadDoc`, as Open does,
     through `DT.migrate`), saved once more: the two texts must be equal (the first difference is printed), and the reopened
     drawing must render to the same hash.
  3. **The PDF:** the vector PDF (`DT.io.exportPdf`) rendered back with pdf.js at three times the picture's size and scaled
     down (pdf.js draws every line at least one pixel wide, which would make dense hatches far too dark at 1:400), against the
     PNG: fewer than 0.5 % of the pixels may differ by more than 40 (edge smoothing differs; measured 0.17 % at 1:100 and
     0.23 % at 1:400). A failure writes `<name>-pdf.png` and `<name>-pdf-diff.png`.
- The reference pictures `ref-<name>.png` are kept in the output folder (not in Git) for the diff; a run that finds none
  writes them again from the current render.

## When to update the reference

Only after a rendering change that was agreed with David (a new look, a new size rule): run the test, look at the diff
pictures (everything red must be the agreed change and nothing else), then `--update`. A change that should change nothing
(code moved, a bug fixed elsewhere) must pass without an update. A new kind of object: add it to `drawing.js`, then
`--update` (the hash changes because the drawing changed; say so in the history entry). `reference.json` also notes the Edge
version it was made with: a new Edge may smooth text differently, then every hash changes at once; look at the diff
pictures, then `--update`.

## Files

- `run.js`: the run (the one command), the checks, the helpers it puts into the page.
- `drawing.js`: the test drawing, built in the page.
- `reference.json`: the stored hashes per drawing (`1-100`, `1-400`, `auto-1-100-at-500`), the picture size, the Edge version.
- `out/`: reference, new and diff pictures (ignored by Git).
