# Images, plans and PDF

Part of the handover notes: start at [START.md](../START.md). This file holds pictures (screenshots, cut-outs) and plans (imported PDFs and pictures):
import and scale, real size, crop and free crop, background, lines and line colour, fill inside, fade, the
`Image / PDF` group and its menus, cutting a piece out of a plan, plan sharpness and PDF lines.
Text moved here verbatim from the old `PROJECT.md`. References in it such as "see Decisions", "section 5" or "this file" mean the old sections; the table "Where the old sections went" in [START.md](../START.md) shows where each one is now.

Related: exporting PNG / PDF in [files-export.md](files-export.md); the menu look in
[guidelines.md](../design/guidelines.md); the clipboard in [ui-bars-keys.md](ui-bars-keys.md) (row
"Clipboard").

## Features

- Cut a piece out of a plan (scissors, no key; disabled without a plan)

From the style bar:

- `Image / PDF` group (round 35b, named so in round 35d; was `Picture / plan`), active while an image or plan is selected: Crop (hover panel: Rectangle, Free
  shape, Show everything again), Background menu (pictures: Mode None / White / Auto / Pick colour…, Colour, Tolerance %), Lines menu
  (Mode Original / Grey / Black and white / Invert, `Turns black` %, Line colour row (round 19); for PDF plans the `PDF lines` field in mm, round 35c),
  Fill menu (pictures, round 35: Mode Off / All / Pick areas, Colour row, Opacity %, Close gaps field in px), transparency field in %
  (round 36: the three menus in one even two-column layout, greyed rows instead of hidden ones; Decisions, "Image / PDF menus";
  round 37: switches with a raised pill, colours in two rows of 7, `Line colour` Original / One colour, no none square; Decisions, "Soft menus")
  (round 27; fades a plan towards white)

**Pictures and real size** (round 6)
- Ctrl+V with an image on the system clipboard (screenshot) inserts a picture in the middle of the
  view at screen size. Otherwise Ctrl+V pastes copied shapes (also from another tab).
- Pictures: move, 8 resize handles (proportions locked by default), rotate, size and angle fields,
  group, align, front/back, copy/paste, duplicate, delete, undo; the whole area can be grabbed;
  frame corners, edge middles, centre and edges are snap targets; saved; in PNG/PDF export.
- Crop mode (Crop button or double-click): handles move the crop edges over the fixed image, a drag
  on the picture moves the crop frame, the cut-away parts show at 30 %; Enter/Esc/click outside or
  double-click ends it. Reset crop. Edges snap.
- White see-through (near-white transparent, light edges partly, with the white taken out of their
  colour), picture transparency 10–100 %.
- Free crop (round 35, pictures and plans): outline of clicked and dragged points, closes on the first point, Enter,
  double-click, right-click; Backspace, Esc; outside hidden in screen, shadow, PNG and PDF; Edit points (E) on the outline;
  Reset crop. See-through colour (pictures): picked on the picture, tolerance. Fill inside (pictures): All or picked
  areas, opacity, gap closing, live; in all exports. Round 42: Pick areas by click or drag (Shift + click or drag empties, also
  out of All), a preview of the area under the bucket pointer, Clear areas, Close gaps usable while picking. Decisions: "Free crop, see-through colour, Fill inside".
- Round 59: `Resize` and `Rotate by reference` (which replaced Straighten) are the last two buttons of the style bar's `Modify` group
  (second row), icons only; the third row holds only the `Image / PDF` group. Rotate by reference straightens a turned screenshot or
  plan with its `horizontal` / `vertical` guides, also when it is locked ([modify.md](modify.md), row "Rotate by reference").
- Round 60: a third entry in the `Resize` menu, `By a factor…` (second row): click the point that stays put or Enter = the middle,
  type the factor (2, 0.5, 150 %) in a box at the mouse, the selection follows as typed, Enter applies; not for locked objects
  ([modify.md](modify.md), row "Resize by a factor").
- Resize (to a known length): works on any selection; two clicks (snapping, Shift 15°, zoom/pan in between, dashed red
  preview with the current length), dialog with the real length and unit, scales the selection
  uniformly around the first point; one undo step; Esc cancels and keeps the selection.
- Cut out of a plan: drag a frame over a plan (the selected one, else the top one under the middle
  of the frame); it becomes a picture at the same place and real size (turned and mirrored like the
  plan). PDF: drawn again at 600 DPI on paper (at least twice the screen sharpness, at most 12
  megapixels). Picture plan: its own pixels, frame aligned to them.
- Pasting copies from a drawing with another scale keeps their real size; copies that would land
  outside the view (from another drawing) go to the middle of the view.

**Plans and scale** (round 14)
- `Import` in the top bar: a PDF page (page choice for multi-page PDFs) or a picture (96 DPI) becomes a
  plan; a PDF dropped on the tool too. Any number of plans; locked when imported; always below
  everything else; move, turn, resize, crop, mirror, fade, colours, copy/paste (the file is stored
  once), delete with undo, like pictures.
- After importing: "Scale of this plan" (typed 1:N, two points on the plan, or later); later again
  through Resize > Plan scale…
- PDF lines (`Plan lines` until round 36): every line of a PDF plan at least `lineW` mm on paper (default 0.10), the same at every
  zoom and in exports
- Drawing scale typed as 1:N or calibrated by clicking two points and typing the real distance; it
  scales everything together
- Sharp plans at any zoom without waiting while panning, also with several plans in view (section 9)
- Pictures dropped on the tool become picture objects at the drop point
- Lock: locked objects keep their place (see Decisions)

## Decisions

| Topic | Decision |
|---|---|
| Plans and pictures (round 14 replaced the round 10 background, user's request 2026-11-01) | A **plan** is what `Import` (top bar) makes from a PDF or a picture file, or a PDF dropped on the tool (at the drop point): any number per drawing (his workflow: the same plan twice side by side for layout versions 1 and 2). Plans always lie below all other shapes (`DT.plansFirst` in every commit; "to the very back" stops above them; they can be ordered among themselves). A new plan is locked (Lock behaviour as below: click selects, drag = selection frame). Fade, colours, crop, delete, copy/paste work like a picture (Picture / plan group); no see-through white (a plan is a white page). Ctrl+A leaves plans out (as the background was). The scale question per plan (`dlgPlanScale`): typed 1:N → plan × N / drawing scale (empty drawing: becomes the drawing scale, plan at paper size, as before); "Two points on the plan" → Resize of only that plan, allowed although locked (empty drawing: calibrates the drawing scale). Pictures (Ctrl+V, dropped pictures, Greenshot) stay pictures without a question. The drawing scale still scales everything together. Old drawings: the background becomes one locked plan at 0,0 with its fade and colours (`DT.migrate`). Decided by the AI, waiting for his confirmation: picture files through `Import` become plans; a dragged PDF becomes a plan; plans locked by default. |
| Colours (round 13, user: black and white essential) | Pictures and plans: Original, Grey (luminance 0.299/0.587/0.114), Black and white (hard threshold `bwLevel`, default 0.5, slider "less black / more black"), Invert (HSL lightness inverted: every channel + 255 - max - min, so hues stay; meant for AutoCAD screenshots with a black background, followed by White see-through). Never changes the stored image. A menu button in the Picture / plan group; slider live for pictures, for plans on release (a plan is drawn again; undoable since round 14, the older look is kept for a quick undo). Pieces cut out of a plan take its colour setting. Rejected: canvas `filter` at draw time (cost per frame on huge plans, and no exact threshold or hue-keeping invert). |
| Plan fade | The transparency field of the Picture / plan group (10 to 100 %; a slider until round 27), saved per plan (`opacity`), used in PNG and PDF exports too (user's choice). Undoable since round 14. On screen the plan is drawn opaque and then covered with white at 1 − opacity (round 11): drawing each layer see-through let the soft whole-page picture show beside the sharp lines as a "shadow". |
| Moving a large PDF (round 11, agreed 2026-11-01) | pdf.js pauses while the user moves or zooms and goes on after 250 ms of stillness; sharp pictures are kept within a memory budget (about 1 GB, less with little memory) instead of only 2; sharpness in fixed √2 steps like map zoom levels; still few large pictures, not tiles (a small part of a dense PDF costs almost as much as a large part). While moving, plans are drawn with cheap smoothing from halved copies (measured: 'high' smoothing of a 40 MP picture cost about 0.2 s per frame). Since round 14 per plan: pictures are kept per look (file + colours), so copies of a plan share them; with several plans in view the one filling most of the screen gets its sharp picture first, the others follow one by one. |
| PDF lines (round 15, agreed 2026-11-01; called `Plan lines` until round 36) | CAD PDFs often draw every line with width 0 ("hairline": one device pixel at any zoom), so a sharp picture drawn for a deep zoom had much thinner lines on paper than the whole-page picture; lines looked patchy (pixel-aligned crisp, others pale) and faded when such a picture was shown smaller. Every stroke of a PDF plan thinner than `lineW` (mm on the drawing's paper, default `DT.PLAN_LINE` 0.10 (0.13 at first; the user chose 0.10 after trying it), slider steps `DT.PLAN_LINES` 0.05-0.5) is drawn that wide: screen pictures of every sharpness, whole page, scissors, PNG and PDF export. Thicker lines unchanged; no floor of 1 pixel (the whole page at ~6 px/mm draws 0.13 mm as 0.8 px, the same darkness as the sharp pictures). In paper mm of the drawing (not of the PDF page), so a resized plan keeps its line thickness on paper and plans at different scales match. The slider is in the existing Colours menu of the Picture / plan group (user: no new controls on the bars), applies on release, undoable. Picture plans: no effect. |
| Plan scale (round 15, user: no new field on the bars) | `Resize` is a menu button: "With two points…" (old behaviour, any selection, not for locked objects), since round 60 "By a factor…" (typed factor, not for locked objects) and "Plan scale…" (one PDF plan, also locked; greyed otherwise: pictures have no scale). The dialog is the import scale question (`dlgPlanScale`, class `again`): shows "now at 1:N" = `mmPerUnit × planScaleOf(planMatrix)`, typed 1:N resizes the plan around its centre by N / now, one undo step, never changes the drawing scale; "Two points on the plan" also there. |
| Real size ("plan A", user's choice on 2026-10-30) | There is exactly ONE drawing scale. Every object is simply real size. Pasted screenshots are brought to real size with the "Resize" button (called "Real size" until 2026-11-01; renamed because it is a resize, and its old icon looked like the measuring tool) (two clicks + real length, scales the selection around the first point; the drawing scale is not touched). Copy/paste between drawings with different scales keeps the real size (the clipboard carries `mmPerUnit`). The coming template library stores objects in real mm. |
| Pictures | Pasted at the size they had on the screen (1 image pixel = 1 device pixel). Proportions locked by default. Image data stored once per document (`doc.images`), shapes reference it. Crop is non-destructive. Combine ignores pictures. "White see-through" is a fixed threshold (no slider) to keep it one click. |
| Pointer of Background → Pick colour (round 49, his wish) | While the tool waits for the click on the image's background (tool `keypick`) the mouse shows Copy style's eyedropper (`DT.PICK_CURSOR`, round 38; row "Eyedropper pointer" in [icons.md](../design/icons.md)) instead of the crosshair, everywhere over the canvas; Space or the held wheel show the hand as always, and the eyedropper comes back on the next mouse move (picedit.js `setCursor`, also called by the Space key-up). After the click (or Esc) the tool is Select again with its arrow. Tested in a headless Edge (real clicks on `Background` and `Pick colour…`, moving, the wheel, Space, the click on the white). |
| Picture / plan group (round 35b, his wish: "not intuitive anymore", regroup by function; the grouping the AI's, he agreed) | In the order he works on a screenshot: **Crop** (one button like the Rectangle / Circle buttons of the toolbar: a click crops with the form chosen last, `DT.cropMode`, kept in the browser as `dt.cropMode`, Rectangle at first; double-click on a picture or plan does the same; resting the mouse on it shows a panel below it, like the Resize menu's rows: Rectangle, Free shape, a line, Show everything again (was `Reset crop`); the chosen form marked, the button shows its icon, blue while cropping), **Background ▾** (pictures: None / White (was the `White see-through` button) / Auto / Pick colour…, then the colour and its `±` tolerance; one choice at a time: White clears the colour, a colour clears White; **Auto** = `DT.autoKeyColor`: the most common colour (bins of 8 per channel, averaged) along two pixel rows at every edge of the shown (cropped) part, at least a fifth of the edge, else a message; stored as `keyColor` with `keyAuto: true`, so the menu marks Auto; each selected picture its own colour; blue while something is see-through), **Lines ▾** (was `Colours`; Original / Grey / Black and white + slider / Invert, Line colour, Plan lines (round 36: `PDF lines`); blue while anything but Original or a line colour is on), **Fill ▾** (pictures: Fill inside as in round 35; the button's square shows the fill colour) and the `%` field. Background and Fill are greyed out for plans (a white page; plans are not filled). Rejected: a hover panel for Background / Lines / Fill (the other menus of the style bar open on a click). |
| Image / PDF menus (round 36, his wish: "uneven", "like afterthoughts"; he approved the coordinating chat's mock-up; his rule: one design philosophy, the swatches exactly the style bar's) | `Background` (`#bgPop`), `Lines` (`#picColorPop`) and `Fill` (`#fillPop`) are one kind of menu (`.pop.picPop`, 434 px wide: 8 px padding, a 78 px label column, 12 px, a 328 px control column = the width of a swatch row of 15 items). Each holds a `.popHead` (short title, a muted note on the right like the Shadow menu) and a `.pform` of `.prow` rows: a CSS grid `78px auto`, 12 px apart, `min-height: 26px`, 6 px between rows, so labels (`.plbl`, 12 px `--text-2`, like `.popHead` and the array panel's `.arrLbl`) all start at one x and the controls at another, in all three menus (measured: 9 and 99 px from the menu's edge, every row 26 px). **Mode rows** use the array panel's segmented switch `.seg` (gap 2 px, outer corners round), stretched over the control column, 26 px high, 12 px text (as the buttons they replaced). **Swatch rows** are the style bar's `.sw` built by the same `buildSwatches` (Lines: the text palette, round 25; Fill: the shape palette, so the very swatches of the bar's Fill row; measured the same: 15 items, 20 × 20, radius 3, the `--sw-line` edge, 2 px gap, the same none sign and wheel, right-click Edit colour…); `.pop .sw` (wrapping at 158 px, 4 px gaps) is overruled in these menus (`.picPop .sw`). The Background's see-through colour `#keySw` (display only) is a swatch of the same size, radius and edge (was 4 px radius, `--line` edge). **Fields** are the bars' `label.fld` with their icons, all 98 px wide (the input fills the rest), so they line up. **Divider** `.psep` (1 px `--line-soft`, 2 px extra space) before the extra settings. **Greyed rows** (ui.js `rowOff(row, off, why)`): class `off` (controls at `--off`, the label at `--off-word`, like a greyed group of the style bar; one fade, the field's own disabled fade is not added), the input disabled, the row's `title` = why + its `data-tip`; pointer events stay on so the tip shows. Turns black: only with Black and white; PDF lines: only for a PDF plan (empty for images); Colour and Tolerance: only with a see-through colour (Auto or picked; the tolerance then shows the picture's value, 10 % by default); Opacity and Close gaps: only with a fill. Nothing is hidden any more (round 35 hid the colour and tolerance row), so no menu changes height. **Off** in the Fill mode row (the agreed Off / All / Pick areas) = `apply({ inFill: 'none' })`, exactly the none swatch; it is marked while there is no fill. Labels: `Mode`, `Colour`, `Tolerance`; `Mode`, `Turns black`, `Line colour`, `PDF lines`; `Mode`, `Colour`, `Opacity`, `Close gaps`. **AI's choices (not asked):** the mode rows are labelled `Mode` in all three (one word, the menu title says what of); the long explanations moved into the tips, the head notes `what becomes see-through` / `the areas enclosed by the lines` stay short; the Background menu has no divider (no extra settings); the segmented buttons share the column (not equal widths, each as wide as its word plus an equal share). |
| Free crop, see-through colour, Fill inside (round 35, agreed in the coordinating chat; details the AI's) | **Free crop** (picedit.js, tool `fcrop`, button `Free crop` beside `Crop`, a second button rather than a hover panel: `Crop` is a mode, not a tool with forms): an outline of clicked points (snapped, Shift 15°) and dragged freehand parts (every 2 screen px, not snapped, thinned to 0.5 screen px with `DT.simplify`), mixed. Closes on a click within 8 px of the first point (it turns blue), Enter, double-click, right-click (like the polyline), or letting go of a drag within 12 px of the start (lasso). Backspace / Delete: last point back; Esc: cancelled, nothing changes. The whole image shows at 30 % meanwhile (`cropId`). Stored as `clip` (fractions of the whole image in its own x, like `crop`), so resizing, mirroring, turning and the rectangular crop keep working; closing also sets `crop` to the box around the outline (points outside the image are clamped), so the selection frame and the handles hug it. Drawn with a canvas clip (`DT.clipPath`; pdfvector.js has `clip` / `endClip`), so the screen, shadows (made from `drawShape`), PNG and PDF follow it; a plan clips in its source units (`DT.planClipPath`, screen and `drawPlanExport`). A click outside the outline does not pick the picture (`DT.hit`). `Reset crop` removes it too. Edit points (E, Enter, right-click) edits the outline on a stand-in free shape (`points.js` `clipPoly` / `syncPic`), straight edges only (no smooth points, no Split / Open), and every change refits the crop box. Plans too (unlocked). **See-through colour** (`keyColor`, `keyTol`, pictures): `Pick…` then a click on a picture takes the colour of that pixel of the picture itself (before Colours and Line colour, so it still fits after `Invert` is switched); pixels within the tolerance (Chebyshev distance in 0-255, default 10 %) are fully see-through, then a 40 step soft edge, with that colour un-mixed out of the edge pixels (as White see-through does with white, against the colour as recoloured). Works together with White see-through (the smaller alpha wins). **Fill inside** (`inFill`, `inFillOpacity`, `inFillMode`, `inSeeds`, `inGap`, pictures only): pixels with at least half foreground alpha are lines; they are grown by the gap (chamfer distance 3/4, `inGap` px, default 2, slider 0-12) and the areas between them numbered (4 neighbours); areas that reach the edge of the picture are outside. `All` fills every other area, `Pick areas` the clicked ones (`inSeeds`, fractions; a click toggles: it removes the seeds in that area or adds one; a click on the outside says the area is open). The fill then grows back over the line band by gap + 1 px (8 neighbours; it stops at real line pixels, so it never comes out beyond a thin line), and the lines are composited over it (see-through pictures: fill at its opacity below them; otherwise the fill over white). Shrinking the grown lines back (a morphological close) was tried first and lost the thin bridges over the gaps (measured on a 4 px gap). A leak shows as an area that stays empty, live while the slider moves. A colour clicked first fills `All`; `Pick areas` without a colour takes the shape palette's blue (`DT.IN_FILL`). Cached: the processed copy per settings (`variants`), the areas per look and gap (`e.areas`) and the pixels before the fill (`e.base`), so a new colour, opacity or click does not redo the areas. Measured on a 4K screenshot: see-through colour 0.3 s, gap change 0.7 s, colour 0.2 s, a click 0.1 s, redraw 0 ms. Not for plans: they are drawn again in pieces at many sharpnesses, so areas would differ per piece; over 40 MP no fill. Copy style carries the colour settings and the fill settings, not the outline or the clicked areas. Every change is one undo step. |
| Pick areas: drag, Shift, preview (round 42, his wishes 1-3, additions 4-8 agreed with him; details the AI's) | **Bucket tool** `fillpick` (picedit.js): `All` and `Pick areas` both take it (round 35-37c: All ended picking), `Off` ends it, Enter / Esc / a click beside the image ends it (and then closes the Fill menu). A press decides the whole stroke: without Shift it only **adds**, with Shift only **removes**; every area the pointer enters while the button is held changes at once (the segment from the last mouse position is sampled every 2 screen px, so a fast drag misses nothing); letting go is one `DT.commit()` (a click too). A click that changes nothing says why in a toast (a line, an open area, filled already, not filled). **All, then Shift**: `inSeeds` = the deepest point of every enclosed area but the one removed (`DT.fillAreas.allBut`), `inFillMode` 'pick'; the Mode switch shows Pick areas. **Stored points**: an added area is stored as its deepest point (farthest from the lines, chamfer distance once per areas, `repsOf`) instead of the clicked point, so it stays picked when Close gaps changes (a point next to a line would fall into the grown line band and could be counted to the neighbour). **Quick redraw**: `DT.fillAreas.patch` changes the shown copy only around the areas that changed (their box + gap + 1, worked out gap + 2 larger: `maskRect`, `fillPixels` on a part) instead of making it again (measured on a 4K screenshot: 0.12 s for the whole picture; now a drag over 24 circles: frames median 24 ms, worst 96 ms; All to Pick areas on 506 areas 0.3 s; a gap change still 0.6 s, the whole picture). **Preview**: the area under the pointer from the cached areas (`e.areas`, plus a box per area found while numbering them), a picture of its box (`DT.fillAreas.mask`, kept for the last area) drawn after the shapes (render.js → `DT.picEdit.drawFill`): adding the fill colour at 40 %, removing white at 70 % with red stripes 8 screen px apart (Shift; only over filled areas); nothing over a filled area while adding; over an open area the bottom bar says so (`DT.picEdit.note`). **Why Close gaps was greyed while picking (his report)**: the row was greyed "only with a fill", and an image starts with no fill (Mode Off); `Pick areas` gave it the blue fill but closed the menu in the same click, every click on the image closed the menu again (a click menu), and Undo while picking could go back to "no fill" with the tool still on (the switch said Pick areas, Close gaps greyed). Now Opacity and Close gaps are on while picking (`DT.tool === 'fillpick'`) or with a fill, the Fill menu stays open while picking (the document mousedown skips it for clicks on the canvas), and `Pick areas` no longer closes it. **Picked row** (after Mode): `Clear areas` (a plain `button.ico` with the trash icon, action = `inSeeds: []`, one undo step; greyed without picked areas or outside Pick areas) and the number (`N areas`, `All enclosed areas`, `None`). **Pointers**: a tipped paint bucket with a drop at the hot spot (16 16) and a `+` / `−` of whole-pixel rectangles (icons.md). **Hints**: `fillpick`, `fillall`, `fillremove` (Shift) in ui.js `HINTS`, chosen by `DT.picEdit.hintKey()`; Shift switches the pointer, the preview and the hint at once (keydown / keyup, like Cut / Extend). Plans stay excluded (Fill greyed for plans, the tool only takes images). |
| Line colour (round 19, agreed) | Per picture / plan `tint` ('#rrggbb'; '' / 'none' / missing = own colours; `DT.tintOf`). Applied after `colors` (Original, Grey, Black and white, Invert), before White see-through: ink k = (255 - darkest channel) / 255, result = 255 - k x (255 - colour) per channel. So white stays white, black and every strong colour (also the yellow of an inverted AutoCAD screenshot, which luminance would make pale) take the full colour, anti-aliased edges a lighter shade (smooth). A row of swatches ("none" = own colours, 11 colours, the own colour) in the Colours menu under the black-and-white slider; the own colour's picker applies on close only (`buildSwatches(..., late)`), because a plan is drawn again per colour. Pictures: part of the variant key (`imageSource`); plans: part of the look (`lookKey`), whole page, sharp pictures, export and scissors pieces (the piece gets the same `tint`). Copy style carries it. Never changes the stored image. |

## How the code works

### Pictures (picture.js)
- Drawing: `drawPicture` in render.js draws the cropped source rectangle with `opacity`; while
  loading, a grey placeholder. In crop mode `drawCropBack` draws the whole image at 30 % first and
  `drawSelection` adds the outline of the whole image. `DT.handles` gives no rotate handle in crop
  mode; the 8 size handles then crop (tools.js modes `crop`, `cropmove`).
- Loaded images are cached by image id (`entry`). Changed copies (colours, then see-through white)
  are made by `processImage` in one pass and kept per image under a key of the settings, at most 4
  (`variants`, least recently used goes), so the black-and-white slider and several pictures of one
  image stay quick. `whiteToAlpha`: darkest channel within `LO`=12 of white = transparent, ramp up to
  `HI`=60.
- Mirrored pictures (`flip`): `drawPicture` and `drawCropBack` scale x by -1; crop handles and the
  crop frame work in the image's own x (`fullFrame(s, true)`, local x times -1).
- Plan colours (plan.js): the whole-page picture of each look is made in its colours (PDF: rendered,
  then `recolorCanvas`; picture plan: a recoloured copy of the picture as loaded, which the scissors
  also cut from). Sharp pictures are recoloured right after pdf.js draws them, the export after its
  own rendering. About 0.2-0.4 s more for a 40 MP page.
- `DT.setTool` keeps the selection for `realsize` and `crop` (and the round 35 tools `fcrop`, `keypick`, `fillpick`) and
  clears `cropId`; it calls `DT.picEdit.reset()`.
- Round 35: `DT.imageSource` builds its key from `lookOf(s)` / `lookKey`; `processImage(e, L)` = `pixels` (recolour, then
  the foreground alpha `A` against white and / or the see-through colour, un-mixed) + `fillMask` (`analyse`: lines grown
  by the gap with `chamfer`, areas labelled, `border`, `ink`) + `fillPixels`. Free crop: `DT.hasClip`, `DT.clipLocal`,
  `DT.clipWorld`, `DT.fracOf` (world point -> fraction of the whole image), `DT.setClip(s, worldPts)` (also sets `crop`),
  `DT.clipPath`; plan.js `DT.planClipPath`. A new canvas drawing of pictures must clip with these too.
- Round 35b: `DT.cropMode` / `DT.setCropMode` / `DT.startCropMode(s)` (picedit.js) for the Crop button and double-click;
  `DT.autoKeyColor(s)` (picture.js) for Background > Auto; ui.js builds the Crop panel (`cropPop`, hover like the toolbar
  panels), `bgPop`, `picColorPop` (Lines) and `fillPop`.
- Round 36: those three menus are `.pop.picPop` with `.pform` / `.prow` rows (`.plbl` label, one control: `.seg`, `.sw` or `.fld`), `.psep` before the
  extra settings; a row that does not apply is greyed with ui.js `rowOff(row, off, why)` (title = why + `data-tip`), never hidden. A new setting there
  is one more `.prow`; keep the swatches `buildSwatches` rows and the fields `label.fld`.
- Round 42 (Pick areas): picture.js `DT.fillAreas` (`info`, `at`, `open`, `point`, `allBut`, `picked`, `mask`, `patch`), `analyse` also keeps a box per
  area (`bx0` … `by1`), `wantOf` / `maskRect` / `fillPixels` work on a part of the picture; picedit.js `fillDown` / `strokeTo` / `paintAt` / `fillUp`,
  `updateHover`, `DT.picEdit.drawFill` (called by render.js after the shapes), `hintKey`, `note`, `CURSORS`; ui.js `DT.ui.closePops`.
- Round 37: a choice of one among a few is a `.seg` (add `tiles` for picture tiles); `mark(box, v)` marks it. `.pop .sw` is a 7-column grid, so a menu
  colour row must have 14 items (`buildSwatches(box, key, false)`, no none). Every `%` field (`input.pct`) holds the plain whole number and a `.u` `%` (round 37b, also in the bar).
- Export: everything is drawn into one canvas with `DT.drawShape`, so crop, rotation and
  transparency appear in PNG and PDF; `renderExport` awaits `DT.imagesReady()` first.
- Clipboard: see Decisions. `copy` event → `DT.copy()` and `setData` of the own format; `paste`
  event → own format first, then an image file item, else the last copy in this tab. Events in
  input fields, text areas, selects and open dialogs are left to the browser.

### Plan sharpness (plan.js, render.js)
Drawing a detailed PDF costs about the same for a small part as for a large part, so the code draws
few, large pictures and keeps them (tiles were rejected for this reason). Everything is in each
plan's source units and kept per **look** (`lookKey`: file id + colours), so copies of a plan share
pictures and they stay valid when the plan is moved or turned. Since round 15 the look of a PDF
plan also contains its thinnest line in its own units (`lineSrc`: `lineW` / plan scale, in steps of
1/20 octave), so resizing a plan draws it again; while it is resized by hand (`DT.moving()`) the old
whole page is shown and the new one starts once the mouse rests (`DT.planBase`).
- **PDF lines** (`Plan lines` until round 36; `thicken`, round 15): `renderRegion` wraps `stroke` and `strokeText` of the canvas
  context pdf.js draws into: if `lineWidth` × the scale of the current transform is below `lw × ppm`
  pixels, the line is drawn that wide (pdf.js 3.11 sets `lineWidth = width || 1` and scales the
  context for hairlines just before `stroke()`, so the check sees the real width). Only the main
  context: transparency groups and patterns of pdf.js draw on their own canvases (none in his plans).
- **Whole page** (`bases`, `DT.planBase(s)`): at most 300 DPI and `BASE_PIXELS` (40 MP), less when
  more than three different looks are in the drawing (`BASES_PIXELS` 120 MP shared). Drawn with
  `holdWhileMoving`. While a new look is drawn, an older picture of the same file is shown. Pictures
  of looks no longer in the drawing are kept for undo while all whole pages fit in `BASES_PIXELS`
  (`trimBases`). A toast "Drawing the plan…" shows while any is drawn.
- **Sharp pictures** `DT.planDetails`: `{key, src, rec, colors, level, x, y, w, h, ppm, margin,
  canvas, used, levels}` of at most `DETAIL_PIXELS` (48 MP) each, kept while all of them fit in the
  budget (`BUDGET` 250 MP = 1 GB at 4 bytes per pixel, scaled by `navigator.deviceMemory / 8`, capped
  at 8; reduced by whole pages beyond one A0 down to half, `detailBudget`). Over the budget the one
  with the oldest `used` goes; render.js sets `used` whenever it draws a picture. Halved copies
  (`levels`) count.
- **Steps:** step k has `base ppm × STEP^k` pixels per source unit (`STEP` = √2). The step for a view
  is the smallest one that is at least `SOFT` (0.85) times as fine as the screen (`need(s)`: screen
  pixels per source unit = scale of view matrix × `planMatrix`); step ≤ 0 means the whole page is
  enough. `slack()` accepts any picture of the same look at least `SOFT` times as fine as the screen.
  Each covers the visible part plus a margin measured in screen sizes (`DETAIL_MARGINS`, 1 down to
  0.1, the largest that fits), clipped to the shown part of the plan. For turned plans the visible
  part is the bounding box of the screen in source units.
- `ensureDetail()` runs 120 ms after the view changed (`DT.onViewChange`, called by `render()`): it
  collects the needs of all plans in view, largest on screen first, keeps a running drawing if it
  serves any unmet need, else cancels it and starts the first unmet one; when a picture is done it
  runs again for the next plan. One pdf.js drawing at a time.
- **Pause while moving:** pdf.js draws in pieces of about 15 ms on the main thread.
  `renderRegion(..., hold)` first waits until the view is still (`untilStill`: `DT.lastMove` is
  `DT.STILL_MS`, 250 ms, old; the first piece can contain a large embedded picture), then
  `holdWhileMoving(task)` sets the render task's `onContinue`, which holds each next piece the same
  way and otherwise runs it in the next animation frame (round 15: one piece per frame; back to
  back they queued more GPU work than the Intel UHD 630 could do, and the next movement then waited
  0.3-0.9 s). A finished sharp picture is only added once the view is still (`runDetail`), because
  its first drawing costs the GPU a moment. `DT.lastMove` is set in `render.js` when the view changes
  and on any pointer move with a button pressed over the canvas. Used for sharp and whole-page
  pictures, not for exports and cut-outs. A cancelled task rejects at once even while held.
- **Drawing on screen** (`drawPlan` in render.js, plans first, before the grid): transform by
  `planMatrix`, clip to `planClip`, white page, then the whole page and the sharp pictures that touch
  the visible part; the sharpest one that covers the whole visible part hides everything less sharp.
  Each is drawn from `level(pic, k)`, a chain of copies halved with 'low' smoothing (an exact 2 × 2
  average, ~20 ms for 40 MP, made when first needed, kept on the picture object). Measured on the
  development PC: 'high' or 'medium' smoothing costs time in proportion to the size of the source
  whenever it shrinks it (40 MP: ~0.2 s per frame, also as `ImageBitmap`), 'low' does not. So while
  moving (`DT.moving()`): 'low' from the copy that is shrunk or enlarged by at most √2; when still:
  'high' from the smallest copy that is not enlarged, if it has at most `HIGH_PIXELS` (12 MP), else
  'low'. A timer redraws once `STILL_MS` after the last move. In crop mode the whole page is drawn
  first at 30 %. `DT.drawShape` skips plans.
- **Fade:** drawn opaque, then white at `1 − opacity` over the shown part. Over the white page this
  equals `globalAlpha`. The PNG/PDF export (`DT.drawPlanExport`) draws a white page (not for a
  transparent PNG) and the plan with `globalAlpha`: the same result.
- The opened PDF of each file is cached (`getPage`), so pdf.js parses a file only once. pdf.js
  normally forgets a page 5 s after drawing it when it holds a picture over 10 MB decoded
  (`_maybeCleanupAfterRender`); his A0 has one, so every new sharp picture read the page and decoded
  that picture again in one 2-3.5 s block on the main thread (the "fake worker"). `getPage` makes that
  flag always false (a private pdf.js 3.11 field; check it when pdf.js is updated).
- Pictures that are dropped (over the budget, cancelled, trimmed, pruned, export pieces) give their
  memory back at once (`free`: canvas size 0, also the halved copies); otherwise it stayed taken until
  garbage collection (the GPU process held about 700 MB after some zooming on his A0).
- `DT.prunePlans([docs])` closes files and drops pictures of plans in none of the given drawings
  (after New and Open).
- Measured 2026-11-01 in the browser pane (frame limit 31 ms here): three A0 plans with 150,000 lines
  each (two copies of one, one separate file) all in view: panning 31 ms per frame (median and 90 %)
  at the whole view and zoomed in where all three meet; all three sharp within 1.7 s after zooming.
- If memory becomes a problem, lower `BUDGET`. If redrawing is still too slow on real plans,
  the next step would be pdf.js in a real background worker.
- pdf.js runs on the main thread ("fake worker") because `lib/pdf.worker.min.js` is loaded as a
  normal script. This is deliberate: real workers cannot be started from `file://`.

### Functions of these features (from "Important functions")
- **picture.js:** round 18: `menuCopy(cut)`, `menuPaste(sp)`, `clipReadable()`; `addImage`, `usedImages`, `docForSave`, `clearImageCache`, `imageSource` (what to
  draw, null while loading), `imagesReady` (promise, used before export), `addPicture`,
  `addPictureFile(file, sp)` (promise; screen size, centred on sp or the view), `fullFrame`,
  `setCrop`, `isCropped`, `startCrop`, `resetCrop`, `BW_LEVEL`, `bwLevelOf`, `tintOf` (round 19),
  `recolorCanvas(c, colors, level, tint)` (in place, in strips; also used for plans). Private: `recolor`, `whiteToAlpha`,
  `processImage`, `pasteImageFile`, the copy/cut/paste listeners.
- **plan.js:** `isPlan`, `isPic` (picture or plan: same geometry), `isPdfPlan`, `PLAN_LINE`, `PLAN_LINES`,
  `planLineOf`, `planBusy` (for tests: pictures still being drawn), `hasPlans`, `addPlanSource`, `usedPlans`,
  `plansFirst`, `planMatrix`, `planClip`, `planVisiblePart`, `planScaleOf`, `b64ToBytes`, `planBase(s)`
  (whole-page picture, started when missing), `planDetails`, `onViewChange`, `prunePlans(docs)`,
  `drawPlanExport(c, s, W, H, transparent, maxPixels)`, `planUnder(rect)`, `cutPlan(rect)`,
  `readPlanFile(file)` (record or null), `addPlan(rec, centre)`. Private: `lookKey`, `lineSrc`, `thicken`,
  `getPage`, `getImage`, `untilStill`, `holdWhileMoving`, `renderRegion(id, rec, r, ppm, lw, hold, job)`,
  `free`, `loadBase`, `trimBases`, `detailBudget`, `need`, `slack`, `ensureDetail`, `runDetail`.
