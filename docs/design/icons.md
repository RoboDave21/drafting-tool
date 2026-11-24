# Icons

Part of the handover notes: start at [START.md](../START.md). The one home of the icon rule: read it before adding or
changing an icon. Every single icon (which drawing, where it is shown) is in [icons-decisions.md](icons-decisions.md).
Mouse pointers: [pointers.md](pointers.md); the overall look: [guidelines.md](guidelines.md).

## Rule for icons

**Every icon is a drawing of ChatGPT Astra's, drawn by Astra's own method** (his pick of 2026-11-23 on the 2K screen at
100 %, "Yes all look good and can go into the app"; in the app since round 124). Astra's drawing rules in full, with the
reasons for each weight and fit: [tests/icons/fresh-start/astra/RULES.md](../../tests/icons/fresh-start/astra/RULES.md);
its proof page: `tests/icons/fresh-start/astra/icons.html`. The app shows the very same pixels as that page at 100, 125
and 150 %, light and dark (proved by the icon test, [testing.md](../testing.md)).

- **One file, unchanged:** `js/drafting-icons.js` is a byte-for-byte copy of
  `tests/icons/fresh-start/astra/drafting-icons.js`: the 151 drawings (`drawings`: id, name, size, the drawing) and the
  renderer, the custom element `<draft-pixel-icon>`. Nobody edits the copy: a changed or new icon goes into Astra's file
  first (the master chat's folder), then the file is copied over whole. The icon test fails when the two differ.
- **A drawing in its own square** of 20 (left toolbar), 18 (Undo, Redo, the none sign), 16 (bars, menus, panels), 14
  (the list arrows), 13 (number fields) or 12 units (the mouse inside text), drawn at the size it is shown.
- **Drawn for the screen's scaling:** the picture is N x N screen pixels, N = round(size x scaling) (16 units: 16 / 20 / 24;
  20: 20 / 25 / 30; 18 at 125 %: 23). The pen is a whole number of screen pixels, max(1, round(scaling)): 1 at 100 and
  125 %, 2 at 150 %. Coordinates marked `@` go onto the pixel grid for that pen, mirrored about the middle, so paired rails
  stay equal; slants and curves keep their shape. Strokes have a weight of 1.00 to 1.08 by kind (RULES.md, section 2).
- **Pixels by measuring:** each screen pixel takes the share of ink measured on 16 x 16 points inside it, then one small
  contrast step (0.36: faint edges a little fainter, strong ones a little stronger), and is drawn as a square of one screen
  pixel (`shape-rendering: crispEdges`). Each icon is drawn once per size and scaling and kept (a symbol every place
  uses); it is drawn again when the scaling changes (Astra's element watches it; `draft-icons-scalechange` follows).
- **Colours:** an icon is drawn in its button's text colour (`currentColor`, in full: greyed, hovered and active come from
  the button itself, as on Astra's page). Its other parts use the app's tokens (css/style.css): `--icon-red` and
  `--icon-green` (Axes, the construction line), `--icon-tone` (the grey of the marked object), `--icon-pink` (the snap
  point), the shade 45 % of the ink (shadows), and `--icon-live`, the colour the user chose (the bar of Text style:
  `#textColorA`, set from `--tc`; the inside of Fill areas: `#btnFill`). `--icon-dark` (0 light, 1 dark) switches the
  Opacity icon's seven steps.
- **Holes show the button:** a covering square (the front sheet of Bring to front, Shadow) is a hole in the drawing, so
  the button's own surface (normal, hovered, blue when active) shows through.

## In the app

- **The markup:** `DT.uiShared.svg(id, size)` (js/ui-icons.js) gives the icon as `<draft-pixel-icon data-icon="id">`
  with its picture, in a box of `size` CSS px (the drawing's own size centred in it: a 16 drawing in a menu's 20 box, a
  picture tile's 22). `ICON` and `TOOL_ICON` name the drawing of each of the app's icons by Astra's id. js/ui-icons.js lets
  Astra's element take its drawing from that markup (the property its `create()` sets), nothing else.
- **On whole screen pixels:** ui-pixels.js `snapIcons` places each icon's **picture** (its N x N svg, not its box) on whole
  screen pixels: in its button in the middle, up and down always, left and right when the icon is all the button shows and
  the box is not sized by the even room ([guidelines.md](guidelines.md)) (at
  most 4 px from where it is); in a picture tile on the nearest whole pixels. The help window's mice and lens:
  `iconOnPixels` (help.js). Within 0.02 screen px counts as on its pixels (the browser's 1/64 px step; a crisp square less
  than half a pixel off fills the same pixel).
- **Display:** `draft-pixel-icon` is an inline block on the text's base line (css/bars.css); a button, field or menu that
  holds it as a block says so beside its other rules.
- **Speed:** about 130 drawings at start (each place reuses its drawing); the app is ready after about 0.4 s instead of
  0.25 s with the old icons (round 124, headless Edge, median of five starts at each scaling).

## A new icon

1. Astra (or another AI given RULES.md) draws it in `tests/icons/fresh-start/astra/drafting-icons.js` by RULES.md,
   section 7: its square, its weights, its `@` fits, checked at 100 / 125 / 150 %, light and dark, normal and active.
2. Copy the file whole to `js/drafting-icons.js`; give the app's icon its id in `ICON` or `TOOL_ICON` (js/ui-icons.js) and
   use `svg(ICON.name, size)` where it is shown.
3. Add it to [icons-decisions.md](icons-decisions.md); run the icon test and the pixel test for its screen.
