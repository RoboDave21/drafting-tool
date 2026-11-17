# Images, plans and PDF

Part of the handover notes: start at [START.md](../START.md). This file holds pictures (screenshots, cut-outs) and PDF
pages, each as a Plan or an Object (round 81): import and scale, real size, crop and free crop, background, lines and line colour, fill
inside, fade, the `Image / PDF` group and its menus, cutting a piece out of a plan, plan sharpness and PDF lines.

Related: exporting PNG / PDF in [files-export.md](files-export.md); the menu look in [guidelines.md](../design/guidelines.md);
the clipboard in [ui-bars-keys.md](ui-bars-keys.md); Resize and Rotate by reference in [modify.md](modify.md).

## Features

- **Pictures and PDF pages: Plan or Object** (round 81). Every picture and every PDF page has a role the user chooses.
  **Object:** free in the drawing order like any shape: move, 8 resize handles (proportions locked by default), rotate, size
  and angle fields, group, align, order, copy / paste (also between tabs), duplicate, arrays, Lock, delete, undo; frame
  corners, edge middles, centre and edges are snap targets. **Plan:** locked when it gets the role, always below everything
  else (any number, ordered among themselves), fade, `Plan scale…`, the scissors. A PDF page is sharp at any zoom in both
  roles without waiting while panning (also with several in view); in both roles its Lines modes and `PDF lines`.
- **How it comes in decides nothing:** `Import` (a multi-page PDF asks its page in the app's own dialog `Which page?`, ui-dialogs.js `askPdfPage`, never the browser's `prompt()`, which the desktop app does not have), a drop, Ctrl+V and Greenshot: into an
  empty drawing (no objects) a Plan, then "Scale of this plan" (typed 1:N, two points, or later Resize → `Plan scale…`);
  otherwise an Object in the middle of the view (a drop: at the drop point): a picture at screen size (1 image pixel = 1
  device pixel), a PDF page at its paper size at the drawing's scale, no question.
- **Switching:** right-click → `Use as plan` / `Use as object` (whichever it is not), on the right-clicked one and every
  selected one of that role, one undo step. Saved in the drawing; in PNG / PDF exports at its place in the order.
- **The `Image / PDF` group** (style bar, third row; active while an image or plan is selected): **Crop** (a click crops with
  the form chosen last; a hover panel: Rectangle, Free shape, Show everything again; double-click on a picture does the
  same), **Background** (pictures: Mode None / White / Auto / Pick colour…, Colour, Tolerance %), **Lines** (Mode Original /
  Grey / Black and white / Invert, `Turns black` %, Line colour, `PDF lines` mm for PDF plans), **Fill** (pictures: Mode Off /
  All / Pick areas, Colour, Opacity %, Close gaps px, Clear areas), and the transparency field (10 to 100 %; fades a plan
  towards white). Rows that do not apply are greyed, never hidden; Background and Fill are greyed for plans and PDF pages
  (their tip says why).
- **Crop:** handles move the crop edges over the fixed image, a drag on the picture moves the crop frame, the cut-away parts
  show at 30 %; Enter / Esc / a click outside or a double-click ends it; edges snap. **Free crop** (pictures and plans): an
  outline of clicked and dragged points, closes on the first point, Enter, double-click or right-click; outside hidden on
  the screen, in shadows, PNG and PDF; Edit points (E) on the outline; `Show everything again` resets both.
- **See-through:** White (near-white transparent, light edges partly) or a colour picked on the picture with a tolerance;
  Auto finds the background colour at the edges. **Fill inside** (pictures): All enclosed areas or picked ones (drag over
  areas to fill, Shift empties, a preview of the area under the paint bucket pointer), opacity, gap closing, live; in all
  exports.
- **Cut a piece out of a plan** (`Cut out` with the scissors in the Image / PDF group since round 84, before in the left
  toolbar; greyed without a plan, its tip says why; it needs no selection, so the group is not greyed while the drawing has a
  plan): drag a frame over a plan; it becomes a picture (an
  Object) at the same place and real size (turned and mirrored like the plan); a PDF plan is drawn again at 600 DPI on paper.
- **Resize** (to a known length): two clicks, the real length, scales the selection uniformly around the first point; the
  drawing scale (typed 1:N or calibrated by two points) scales everything together; pasting copies from a drawing with
  another scale keeps their real size.

## Decisions

| Topic | Decision |
|---|---|
| Real size ("plan A", his choice) | There is exactly ONE drawing scale. Every object is simply real size. Pasted screenshots are brought to real size with `Resize` (two clicks + the real length; the drawing scale is not touched). Copy / paste between drawings with different scales keeps the real size (the clipboard carries `mmPerUnit`). The coming template library stores objects in real mm. |
| Plans and pictures (round 14, his request: several plans, the same plan twice side by side for layout versions) | A **plan** is what `Import` makes from a PDF or a picture file, or a PDF dropped on the tool: any number per drawing. Plans always lie below all other shapes (`DT.plansFirst` in every commit; "to the very back" stops above them; they can be ordered among themselves). A new plan is locked (click selects, drag = a selection frame). Fade, colours, crop, delete, copy / paste work like a picture; no see-through white (a plan is a white page) and no fill inside. Ctrl+A leaves plans out. The scale question per plan (`dlgPlanScale`): typed 1:N → plan × N / drawing scale (an empty drawing: becomes the drawing scale, the plan at paper size); "Two points on the plan" → Resize of only that plan, allowed although locked (an empty drawing: calibrates the drawing scale). Old drawings: the background becomes one locked plan (`DT.migrate`). The round 14 rule "Import makes plans, Ctrl+V pictures" was replaced in round 81 (next row); he keeps the scissors. |
| Plan or Object (round 81, his problem: "images imported through Import become plans: not intuitive"; PDFs could not be placed among objects, and the template library could not use them; his decision 2026-11-07: "Yes, build that") | **One kind, two roles**; the import route decides nothing; an empty drawing (no shapes) → Plan with the scale question, else Object; right-click `Use as plan` / `Use as object` any time; the scissors' piece is an Object. **The AI's choices:** a PDF page as an Object keeps `type: 'plan'` with `role: 'object'` (missing = Plan, so old files need no conversion and no new file version); a picture as an Object stays `type: 'image'`; `Use as plan` on a picture makes it a picture plan (`doc.plans[img]` under the same id), `Use as object` on a picture plan makes it a picture again (`doc.images[src]`), so pictures keep see-through and fill as objects and their settings stay on the shape meanwhile. `Use as plan`: locked, to the top of the plans band, leaves its group; asks the scale (the import's empty-drawing form) only when it is the only thing in the drawing. `Use as object`: unlocked, just above the plans band. A PDF page arrives at paper size at the drawing scale (no question; `Plan scale…` works on it in either role). An Object PDF page is opaque (white page) and fades towards white like a plan; no shadow, no see-through or fill (greyed, the tip says why). The scissors stay for Plans. No live preview for the switch (like Lock). |
| Pictures (round 6) | Pasted at the size they had on the screen. Proportions locked by default. Image data stored once per document (`doc.images`), shapes reference it. Crop is non-destructive. Combine ignores pictures. "White see-through" is a fixed threshold (no slider) to keep it one click (`whiteToAlpha`: the darkest channel within `LO` 12 of white = transparent, a ramp up to `HI` 60). |
| Colours (round 13, his words: black and white essential) | Pictures and plans: Original, Grey (luminance 0.299 / 0.587 / 0.114), Black and white (a hard threshold `bwLevel`, default 0.5, `Turns black` field), Invert (HSL lightness inverted: every channel + 255 − max − min, so hues stay; meant for AutoCAD screenshots with a black background, followed by White see-through). Never changes the stored image. Live for pictures, for plans on release (a plan is drawn again; undoable, the older look is kept for a quick undo). Pieces cut out of a plan take its colour setting. Rejected: canvas `filter` at draw time (cost per frame on huge plans, no exact threshold or hue-keeping invert). |
| Line colour (round 19, agreed) | Per picture / plan `tint` ('#rrggbb'; '' / missing = own colours; `DT.tintOf`). Applied after `colors`, before the see-through: ink k = (255 − darkest channel) / 255, result = 255 − k × (255 − colour) per channel. So white stays white, black and every strong colour (also the yellow of an inverted AutoCAD screenshot) take the full colour, anti-aliased edges a lighter shade. The switch `Original | One colour` and the text palette's row in the Lines menu; the own colour's picker applies on close only (`late`), because a plan is drawn again per colour. Part of a picture's variant key and a plan's look (`lookKey`), whole page, sharp pictures, export and scissors pieces. Copy style carries it. |
| Plan fade (round 11) | The transparency field (10 to 100 %), saved per plan (`opacity`), used in PNG and PDF exports too (his choice). On screen the plan is drawn opaque and then covered with white at 1 − opacity: drawing each layer see-through let the soft whole-page picture show beside the sharp lines as a "shadow". |
| Moving a large PDF (round 11, agreed; round 15 plan lines and the plan scale, agreed, 0.10 mm his choice) | pdf.js pauses while the user moves or zooms and goes on after 250 ms of stillness; sharp pictures are kept within a memory budget (about 1 GB, less with little memory); sharpness in fixed √2 steps like map zoom levels; few large pictures, not tiles (a small part of a dense PDF costs almost as much as a large part). While moving, plans are drawn with cheap smoothing from halved copies ('high' smoothing of a 40 MP picture cost about 0.2 s per frame). Pictures are kept per look (file + colours), so copies of a plan share them; with several plans in view the one filling most of the screen gets its sharp picture first. **PDF lines:** CAD PDFs often draw every line with width 0 (a hairline: one device pixel at any zoom), so a sharp picture for a deep zoom had much thinner lines on paper than the whole-page picture and lines looked patchy; every stroke of a PDF plan thinner than `lineW` (mm on the drawing's paper, default `DT.PLAN_LINE` 0.10, the field's steps `DT.PLAN_LINES` 0.05 to 0.5, any typed value 0.02 to 1) is drawn that wide: screen pictures of every sharpness, whole page, scissors, PNG and PDF export; thicker lines unchanged. In paper mm of the drawing (not of the PDF page), so a resized plan keeps its line thickness on paper and plans at different scales match. In the Lines menu (his wish: no new controls on the bars), applies on release, undoable. Picture plans: no effect. **Plan scale:** `Resize` is a menu button: `With two points…` (any selection, not locked objects), `By a factor…` and `Plan scale…` (one PDF plan, also locked; greyed otherwise: pictures have no scale): the dialog is the import scale question (`dlgPlanScale`, class `again`): shows "now at 1:N", a typed 1:N resizes the plan around its centre, one undo step, never changes the drawing scale; "Two points on the plan" also there. |
| Image / PDF group and menus (round 35b, his wish: "not intuitive anymore", regroup by function; round 35c fields instead of sliders; round 35d the name; round 36 even menus, his wish: "uneven", "like afterthoughts", one design philosophy, the swatches exactly the style bar's; round 37 the soft look) | In the order he works on a screenshot: **Crop** (one button like the toolbar's shape buttons: a click crops with the form chosen last, `DT.cropMode`, in the drawing (`toolChoices.crop`), Rectangle at first; double-click on a picture or plan does the same; a hover panel with Rectangle, Free shape, a line, Show everything again; the chosen form marked, the button shows its icon, blue while cropping; a click never closes it, his rule), **Background ▾** (pictures: None / White / Auto / Pick colour…, then the colour and its tolerance; one choice at a time; **Auto** = `DT.autoKeyColor`: the most common colour along two pixel rows at every edge of the shown part, at least a fifth of the edge, else a message; stored as `keyColor` with `keyAuto: true`, so the menu marks Auto; blue while something is see-through), **Lines ▾** (Original / Grey / Black and white / Invert, `Turns black`, Line colour, `PDF lines`; blue while anything but Original or a line colour is on), **Fill ▾** (pictures: Fill inside; the button's square shows the fill colour) and the `%` field. Background and Fill are greyed for plans. Background, Lines and Fill open on a click like the other menus of the style bar (only Crop has a hover panel, because its click crops). **The menus** are one kind (`.pop.picPop`, 308 px wide, the label column 72 px): a `.popHead` (a short title, a muted note), `.pform` rows of `.plbl` + one control: the mode rows switches (`.seg`; two-line options where an option has a `<br>`), the colour rows the style bar's swatches (`buildSwatches`: Lines the text palette, Fill the shape palette; two rows of 7 in menus), the fields `label.fld`, a divider `.psep` before the extra settings; a row that does not apply is greyed (ui.js `rowOff(row, off, why)`: class `off`, the input disabled, the row's tip = why), never hidden, so no menu changes height. `Off` in the Fill mode row = `inFill: 'none'`. Labels: `Mode`, `Colour`, `Tolerance`; `Mode`, `Turns black`, `Line colour`, `PDF lines`; `Mode`, `Picked` (`Clear areas` and the count), `Colour`, `Opacity`, `Close gaps`. |
| Free crop, see-through colour, Fill inside (round 35, agreed; details the AI's; round 42 Pick areas by dragging, Shift, the preview, his wishes; round 42b the bucket pointer's sign, his report) | **Free crop** (picedit.js, tool `fcrop`): an outline of clicked points (snapped, Shift 15°) and dragged freehand parts (every 2 screen px, thinned), mixed. Closes on a click within 8 px of the first point, Enter, double-click, right-click, or letting go of a drag within 12 px of the start (lasso). Backspace: the last point back; Esc: cancelled. The whole image shows at 30 % meanwhile. Stored as `clip` (fractions of the whole image in its own x, like `crop`), so resizing, mirroring, turning and the rectangular crop keep working; closing also sets `crop` to the box around the outline, so the frame and handles hug it. Drawn with a canvas clip (`DT.clipPath`; pdfvector.js `clip` / `endClip`), so the screen, shadows, PNG and PDF follow it; a plan clips in its source units (`DT.planClipPath`). A click outside the outline does not pick the picture. Edit points edits the outline on a stand-in free shape (`points.js` `clipPoly` / `syncPic`), straight edges only, and every change refits the crop box. Plans too (unlocked). **See-through colour** (`keyColor`, `keyTol`, pictures): `Pick colour…` then a click on a picture (the eyedropper pointer) takes the colour of that pixel of the picture itself (before Colours and Line colour, so it still fits after Invert); pixels within the tolerance (Chebyshev distance in 0-255, default 10 %) are fully see-through, then a 40 step soft edge with that colour un-mixed out of the edge pixels; works together with White see-through. **Fill inside** (`inFill`, `inFillOpacity`, `inFillMode`, `inSeeds`, `inGap`, pictures only): pixels with at least half foreground alpha are lines; they are grown by the gap (chamfer distance, `inGap` px, default 2, 0 to 12) and the areas between them numbered; areas that reach the edge of the picture are outside. `All` fills every other area, `Pick areas` the picked ones (`inSeeds`, stored as each area's deepest point, farthest from the lines, so they stay picked when Close gaps changes). The fill grows back over the line band by gap + 1 px (it stops at real line pixels, so it never comes out beyond a thin line), and the lines are composited over it. A leak shows as an area that stays empty, live while the gap changes. A colour clicked first fills `All`; `Pick areas` without a colour takes the shape palette's blue (`DT.IN_FILL`). Cached: the processed copy per settings (`variants`), the areas per look and gap (`e.areas`) and the pixels before the fill (`e.base`); measured on a 4K screenshot: a gap change 0.6 to 0.7 s, a colour 0.2 s, a click 0.1 s. Not for plans (drawn in pieces at many sharpnesses, so areas would differ per piece); over 40 MP no fill. Copy style carries the colour and fill settings, not the outline or the picked areas. **Bucket tool** `fillpick`: `All` and `Pick areas` both take it, `Off` ends it, Enter / Esc / a click beside the image ends it; a press decides the whole stroke: without Shift it only **adds**, with Shift only **removes**; every area the pointer enters while the button is held changes at once (the segment from the last mouse position sampled every 2 screen px); letting go is one `DT.commit()`; a click that changes nothing says why in a toast. **All, then Shift:** `inSeeds` = the deepest point of every enclosed area but the one removed, `inFillMode` 'pick'. **Quick redraw** (`DT.fillAreas.patch`): only around the areas that changed (a drag over 24 circles: frames median 24 ms). **Preview:** the area under the pointer (`DT.fillAreas.mask`, drawn after the shapes by `DT.picEdit.drawFill`): adding the fill colour at 40 %, removing white at 70 % with red stripes (Shift); over an open area the bottom bar says so. The Fill menu stays open while picking (the document mousedown skips it for clicks on the canvas), and Opacity and Close gaps are active while picking. **Pointers:** a tipped paint bucket with a drop at the hot spot and a `+` / `−` at its upper right ([pointers.md](../design/pointers.md)); Shift switches the pointer, the preview and the hint at once. |
| Pointer of Background → Pick colour (round 49, his wish: the same eyedropper as Copy style's, no new one) | While the tool waits for the click on the image's background (tool `keypick`) the mouse shows Copy style's eyedropper (`DT.PICK_CURSOR`) everywhere over the canvas; Space or the held wheel show the hand, and the eyedropper comes back on the next mouse move (picedit.js `setCursor`, also called by the Space key-up). After the click (or Esc) the tool is Select again. |

## How the code works

### Pictures (picture.js)
- Drawing: `drawPicture` in render-shapes.js draws the cropped source rectangle with `opacity`; while loading, a grey placeholder.
  In crop mode `drawCropBack` draws the whole image at 30 % first and `drawSelection` adds the outline of the whole image.
  `DT.handles` gives no rotate handle in crop mode; the 8 size handles then crop (tools.js modes `crop`, `cropmove`).
- Loaded images are cached by image id (`entry`). Changed copies (colours, then the see-through, then the fill) are made by
  `processImage` in one pass (`pixels`: recolour, then the foreground alpha `A` against white and / or the see-through colour,
  un-mixed; `fillMask`: `analyse` grows the lines by the gap with `chamfer`, labels the areas, `border`, `ink`; `fillPixels`)
  and kept per image under a key of the settings (`DT.imageSource` builds it from `lookOf(s)` / `lookKey`), at most 4
  (`variants`, least recently used goes). `DT.fillAreas` (`info`, `at`, `open`, `point`, `allBut`, `picked`, `mask`, `patch`);
  `analyse` keeps a box per area; `wantOf` / `maskRect` / `fillPixels` work on a part of the picture.
- Mirrored pictures (`flip`): `drawPicture` and `drawCropBack` scale x by −1; crop handles and the crop frame work in the
  image's own x (`fullFrame(s, true)`). Free crop: `DT.hasClip`, `DT.clipLocal`, `DT.clipWorld`, `DT.fracOf` (world point →
  fraction of the whole image), `DT.setClip(s, worldPts)` (also sets `crop`), `DT.clipPath`; plan.js `DT.planClipPath`. A new
  canvas drawing of pictures must clip with these too.
- Plan colours (plan.js): the whole-page picture of each look is made in its colours (PDF: rendered, then `recolorCanvas`;
  a picture plan: a recoloured copy of the picture as loaded, which the scissors also cut from). Sharp pictures are
  recoloured right after pdf.js draws them, the export after its own rendering (about 0.2 to 0.4 s more for a 40 MP page).
- `DT.setTool` keeps the selection for `realsize`, `crop`, `fcrop`, `keypick`, `fillpick` and clears `cropId`; it calls
  `DT.picEdit.reset()`. picedit.js: `DT.cropMode` / `DT.setCropMode` / `DT.startCropMode(s)`, `fillDown` / `strokeTo` /
  `paintAt` / `fillUp`, `updateHover`, `DT.picEdit.drawFill` (called by render.js after the shapes), `hintKey`, `note`,
  `CURSORS`, `setCursor`; picture.js `DT.autoKeyColor(s)`; ui-pictures.js builds the Crop panel (`cropPop`), `bgPop`, `picColorPop`
  (Lines) and `fillPop`; a new setting there is one more `.prow` (keep the swatches `buildSwatches` rows and the fields
  `label.fld`); `mark(box, v)` marks a switch option.
- Export: everything is drawn into one canvas with `DT.drawShape`, so crop, rotation and transparency appear in PNG and PDF;
  `renderExport` awaits `DT.imagesReady()` first. Clipboard: the `copy` event → `DT.copy()` and `setData` of the own format;
  the `paste` event → the own format first, then an image file item, else the last copy in this tab. Events in input
  fields, text areas, selects and open dialogs are left to the browser.

### Plan sharpness (plan.js, render.js)
Drawing a detailed PDF costs about the same for a small part as for a large part, so the code draws few, large pictures
and keeps them (tiles were rejected for this reason). Everything is in each plan's source units and kept per **look**
(`lookKey`: file id + colours + the thinnest line in its own units, `lineSrc`, in steps of 1/20 octave), so copies of a plan
share pictures and they stay valid when the plan is moved or turned; resizing a plan draws it again, and while it is
resized by hand (`DT.moving()`) the old whole page is shown.
- **PDF lines** (`thicken`): `renderRegion` wraps `stroke` and `strokeText` of the canvas context pdf.js draws into: if
  `lineWidth` × the scale of the current transform is below `lw × ppm` pixels, the line is drawn that wide (pdf.js 3.11 sets
  `lineWidth = width || 1` and scales the context for hairlines just before `stroke()`). Only the main context
  (transparency groups and patterns draw on their own canvases; none in his plans).
- **Whole page** (`bases`, `DT.planBase(s)`): at most 300 DPI and `BASE_PIXELS` (40 MP), less when more than three different
  looks are in the drawing (`BASES_PIXELS` 120 MP shared). While a new look is drawn, an older picture of the same file is
  shown. Pictures of looks no longer in the drawing are kept for undo while all whole pages fit (`trimBases`). A toast
  "Drawing the plan…" shows while any is drawn.
- **Sharp pictures** `DT.planDetails`: `{key, src, rec, colors, level, x, y, w, h, ppm, margin, canvas, used, levels}` of at
  most `DETAIL_PIXELS` (48 MP) each, kept while all of them fit in the budget (`BUDGET` 250 MP = 1 GB, scaled by
  `navigator.deviceMemory / 8`, capped at 8; reduced by whole pages beyond one A0 down to half, `detailBudget`). Over the
  budget the one with the oldest `used` goes. Halved copies (`levels`) count.
- **Steps:** step k has `base ppm × STEP^k` pixels per source unit (`STEP` = √2). The step for a view is the smallest one
  that is at least `SOFT` (0.85) times as fine as the screen (`need(s)`); step ≤ 0 means the whole page is enough.
  `slack()` accepts any picture of the same look at least `SOFT` times as fine as the screen. Each covers the visible part
  plus a margin measured in screen sizes (`DETAIL_MARGINS`, 1 down to 0.1, the largest that fits), clipped to the shown
  part of the plan.
- `ensureDetail()` runs 120 ms after the view changed (`DT.onViewChange`, called by `render()`): it collects the needs of
  all plans in view, largest on screen first, keeps a running drawing if it serves any unmet need, else cancels it and
  starts the first unmet one; when a picture is done it runs again for the next plan. One pdf.js drawing at a time.
- **Pause while moving:** pdf.js draws in pieces of about 15 ms on the main thread. `renderRegion(..., hold)` first waits
  until the view is still (`untilStill`: `DT.lastMove` is `DT.STILL_MS`, 250 ms, old), then `holdWhileMoving(task)` sets
  the render task's `onContinue`, which holds each next piece the same way and otherwise runs it in the next animation
  frame (one piece per frame: back to back they queued more GPU work than the Intel UHD 630 could do, and the next movement
  then waited 0.3 to 0.9 s). A finished sharp picture is only added once the view is still (`runDetail`). Not for exports
  and cut-outs.
- **Drawing on screen** (`drawPlan` in render.js, plans first, before the grid): transform by `planMatrix`, clip to
  `planClip`, white page, then the whole page and the sharp pictures that touch the visible part; the sharpest one that
  covers the whole visible part hides everything less sharp. Each is drawn from `level(pic, k)`, a chain of copies halved
  with 'low' smoothing (an exact 2 × 2 average, made when first needed). Measured: 'high' or 'medium' smoothing costs time
  in proportion to the size of the source whenever it shrinks it (40 MP: about 0.2 s per frame), 'low' does not. So while
  moving: 'low' from the copy that is shrunk or enlarged by at most √2; when still: 'high' from the smallest copy that is
  not enlarged, if it has at most `HIGH_PIXELS` (12 MP), else 'low'. A timer redraws once `STILL_MS` after the last move.
  `DT.drawShape` skips plans; a PDF page as an Object (round 81) is drawn by `DT.drawShape` on the screen with the same
  `drawPlan(ctx, s, W, H)` at its place in the order (the context it is given, also the preview's ghost canvas); the PNG and
  PDF exports draw it with `DT.drawPlanExport` at that place (`px`: the export's world → pixel matrix, for the PDF canvas,
  which got `transform`; the clips end with `endClip`).
- **Fade:** drawn opaque, then white at `1 − opacity` over the shown part. The export (`DT.drawPlanExport`) draws a white
  page (not for a transparent PNG) and the plan with `globalAlpha`: the same result.
- The opened PDF of each file is cached (`getPage`), so pdf.js parses a file only once. pdf.js normally forgets a page 5 s
  after drawing it when it holds a picture over 10 MB decoded (`_maybeCleanupAfterRender`); his A0 has one, so every new
  sharp picture read the page and decoded that picture again in one 2 to 3.5 s block; `getPage` makes that flag always
  false (a private pdf.js 3.11 field; check it when pdf.js is updated).
- Pictures that are dropped (over the budget, cancelled, trimmed, pruned, export pieces) give their memory back at once
  (`free`: canvas size 0, also the halved copies). `DT.prunePlans([docs])` closes files and drops pictures of plans in none
  of the given drawings (after New and Open). If memory becomes a problem, lower `BUDGET`. If redrawing is still too slow
  on real plans, the next step would be pdf.js in a real background worker (cannot be started from `file://`: a real
  worker needs a server, so pdf.js runs on the main thread, the "fake worker", on purpose).
- Measured: three A0 plans with 150,000 lines each all in view: panning 31 ms per frame at the whole view and zoomed in
  where all three meet; all three sharp within 1.7 s after zooming.

### Functions of these features
- **picture.js:** `menuCopy(cut)`, `menuPaste(sp)`, `clipReadable()`, `addImage`, `usedImages`, `docForSave`,
  `clearImageCache`, `imageSource` (what to draw, null while loading), `imagesReady` (promise, used before export),
  `addPicture`, `addPictureFile(file, sp)`, `fullFrame`, `setCrop`, `isCropped`, `startCrop`, `resetCrop`, `BW_LEVEL`,
  `bwLevelOf`, `tintOf`, `recolorCanvas(c, colors, level, tint)` (in place, in strips; also used for plans), `autoKeyColor`,
  `fillAreas`, `IN_FILL`. Private: `recolor`, `whiteToAlpha`, `processImage`, `pasteImageFile`, the copy / cut / paste listeners.
- **plan.js:** `isPlan` (the role Plan), `isPic` (picture or plan: the same geometry), `isPdfPlan` (a PDF page in either role),
  `picName` ('plan' / 'PDF page' / 'image'), `canBePlan`, `canBeObject`, `useAsPlan(list)`, `useAsObject(list)` (private
  `toPlan`, `toObject`), `PLAN_LINE`, `PLAN_LINES`, `planLineOf`,
  `planBusy` (for tests: pictures still being drawn), `hasPlans`, `addPlanSource`, `usedPlans`, `plansFirst`, `planMatrix`,
  `planClip`, `planClipPath`, `planVisiblePart`, `planScaleOf`, `b64ToBytes`, `planBase(s)`, `planDetails`, `onViewChange`,
  `prunePlans(docs)`, `drawPlanExport(c, s, W, H, transparent, maxPixels)`, `planUnder(rect)`, `cutPlan(rect)`,
  `readPlanFile(file)`, `addPlan(rec, centre, asObject)`. io.js: `DT.importFile(file, sp)` (Import, drop, Ctrl+V, Greenshot),
  `DT.PIC_ADDED`, `DT.io.firstPlanScale(s)`; ui-popups.js `useAs(toObj)`. Private: `lookKey`, `lineSrc`, `thicken`, `getPage`, `getImage`,
  `untilStill`, `holdWhileMoving`, `renderRegion(id, rec, r, ppm, lw, hold, job)`, `free`, `loadBase`, `trimBases`,
  `detailBudget`, `need`, `slack`, `ensureDetail`, `runDetail`.
