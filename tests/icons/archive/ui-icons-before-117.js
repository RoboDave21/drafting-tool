'use strict';
/* A frozen copy of js/ui-icons.js before round 117 (the icons before Set K), for the research pages tests/icons/compare.html,
 * set-k/set-k.html and set-l/set-l.html: their column "A" shows these. The app itself: js/ui-icons.js and js/ui-icons-px.js.
 *
 * ui-icons.js - the icons of the interface: svg() (an icon drawn on its grid, shown 1:1), the 16 px icons (ICON), the
 * left toolbar's 20 px icons (TOOL_ICON), cloudIcon. Every icon follows docs/design/icons.md.
 */
(function () {
  const DT = window.DT, U = DT.uiShared;

  // An icon drawn on a grid of 'grid' px (16 unless given), shown 1:1 at 'size' px: a bigger size only adds a margin
  // around it, so its 1 px lines stay on the screen's pixels (round 26c: scaled icons looked blurry)
  const svg = function (inner, size, grid) {
    size = size || 20; grid = grid || 16;
    const o = (grid - size) / 2;
    return '<svg width="' + size + '" height="' + size + '" viewBox="' + o + ' ' + o + ' ' + size + ' ' + size + '" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">' + inner + '</svg>';
  };

  // a revision cloud drawn by the same code as the shape (DT.cloudArcs), w x h around the middle c of the icon (16 px grid: 8)
  function cloudIcon(w, h, bump, c) {
    c = c || 8;
    const A = DT.cloudArcs({ w: w, h: h, bump: bump }), at = function (a, t) { return (c + a.cx + a.r * Math.cos(t)).toFixed(2) + ' ' + (c + a.cy + a.r * Math.sin(t)).toFixed(2); };
    return '<path d="M' + at(A[0], A[0].a0) + A.map(function (a) { return 'A' + a.r.toFixed(2) + ' ' + a.r.toFixed(2) + ' 0 0 1 ' + at(a, a.a1); }).join('') + 'z"/>';
  }
  // Icons (round 26c, his report: thick, blurry lines next to Figma's sharp ones): drawn on a 16 px grid with 1 px
  // lines, like Figma's. Straight lines lie on half pixels (x.5), filled parts on whole pixels, so they fall exactly on
  // the screen's pixels; svg() shows them at 1:1 (a bigger button only adds a margin, it never scales them).
  // The selected or resulting object has a grey inside (itone, like Figma's icons: a sharp outline and a soft fill, round 26d),
  // the others are only an outline.
  const ICON = {
    select: '<path d="M3.5 2.5V12.5L6 10.2L7.9 14.2L9.6 13.4L7.7 9.5H11.5Z"/>',
    // Edit points (round 20): a curve with its points, and the pointer
    node: '<path d="M3 13C3 7.5 7.5 3 13 3"/><rect x="1.5" y="11.5" width="3" height="3" class="ifill"/><rect x="11.5" y="1.5" width="3" height="3" class="ifill"/>' +
      '<path d="M8 8l6.5 4.3-2.8.6 1.6 2.9-1.3.7-1.6-2.9-2.3 2z" fill="currentColor" stroke="none"/>',
    rect: '<rect x="2.5" y="4.5" width="11" height="7"/>',
    round: '<rect x="2.5" y="4.5" width="11" height="7" rx="2.5"/>',
    ellipse: '<circle cx="8" cy="8" r="5.5"/>',
    // round 30: the two ways of the ellipse tool; the circle with its centre (it is drawn from there), the oval in its frame
    circle: '<circle cx="8" cy="8" r="5.5"/><rect x="7" y="7" width="2" height="2" fill="currentColor" stroke="none"/>',
    oval: '<ellipse cx="8" cy="8" rx="6.5" ry="4.5"/>',
    triangle: '<path d="M8 2.5l6 11H2z"/>',
    diamond: '<path d="M8 1.5l6.5 6.5L8 14.5 1.5 8z"/>',
    // round 34: the other forms of the polygon button; straight edges on half pixels
    rtriangle: '<path d="M2.5 2.5V13.5H13.5Z"/>',
    pentagon: '<path d="M8 1.5L14.5 6.5 12 13.5H4L1.5 6.5Z"/>',
    hexagon: '<path d="M5 2.5H11L14.5 8 11 13.5H5L1.5 8Z"/>',
    octagon: '<path d="M5.5 1.5H10.5L14.5 5.5V10.5L10.5 14.5H5.5L1.5 10.5V5.5Z"/>',
    // round 30b (his report: the Shape menu still showed the old cloud): like the toolbar's (round 29), four small bumps
    // across and three down, the frame 13 x 9 on half pixels (1.5 / 14.5, 3.5 / 12.5)
    cloud: cloudIcon(13, 9, 2.6),
    shadow: '<rect x="5" y="5" width="10" height="10" fill="currentColor" fill-opacity=".45" stroke="none"/><rect x="2.5" y="2.5" width="9" height="9" class="ifill"/>',
    // round 53: a square with lines at 45° (ANSI 31), every line through the centres of the pixels it crosses, ending on the frame
    hatch: '<rect x="2.5" y="2.5" width="11" height="11"/><path d="M2.5 5.5l3-3M2.5 9.5l7-7M2.5 13.5l11-11M6.5 13.5l7-7M10.5 13.5l3-3"/>',
    line: '<path d="M2.5 13.5l11-11"/>',
    // polyline (round 21): straight pieces through clicked points
    pline: '<path d="M1.5 13.5l4-8 5 6 4-9"/><rect x="4.5" y="4.5" width="2" height="2" class="ifill"/><rect x="9.5" y="10.5" width="2" height="2" class="ifill"/>',
    join: '<path d="M1.5 12.5l4-6H8M8 6.5h2.5l4-4"/><circle cx="8" cy="6.5" r="1.5" fill="currentColor" stroke="none"/><path d="M3.5 14.5h9" stroke-dasharray="1.5 1.5"/>',
    arrow: '<path d="M2.5 13.5l11-11M13.5 2.5h-5M13.5 2.5v5"/>',
    arc: '<path d="M2.5 13.5C2.5 7 7 2.5 13.5 2.5"/>',
    text: '<path d="M2.5 2.5H13.5V5.5H9.5V13.5H6.5V5.5H2.5Z" class="itone"/>', // round 34: a plain block T
    free: '<path d="M2 12c1.8-5 3.6-7 5.4-4.4s2.7 3.6 4.5 0S13.7 2.5 14.5 2.5"/>',
    dim: '<path d="M1.5 4.5v8M14.5 4.5v8M1.5 8.5h13M1.5 8.5l2.5-2M1.5 8.5l2.5 2M14.5 8.5l-2.5-2M14.5 8.5l-2.5 2"/>',
    measure: '<path d="M1.5 11.5l10-10 3 3-10 10z"/><path d="M4.5 8.5l1.5 1.5M7 6l1 1M9.5 3.5l1.5 1.5"/>',
    undo: '<path d="M5.5 3.5l-3 3 3 3"/><path d="M2.5 6.5H10a3.5 3.5 0 0 1 0 7H7.5"/>',
    redo: '<path d="M13.5 2.5v4h-4"/><path d="M13.2 10.2a5.5 5.5 0 1 1-1.5-5.5l1.8 1.8"/>',
    snap: '<path d="M3.5 2.5v5.5a4.5 4.5 0 0 0 9 0V2.5h-3v5.5a1.5 1.5 0 0 1-3 0V2.5z"/><path d="M3.5 5.5h3M9.5 5.5h3"/>',
    grid: '<rect x="2.5" y="2.5" width="11" height="11"/><path d="M2.5 6.5h11M2.5 9.5h11M6.5 2.5v11M9.5 2.5v11"/>',
    group: '<rect x="1.5" y="1.5" width="13" height="13" stroke-dasharray="2 2"/><rect x="4.5" y="4.5" width="4" height="4"/><circle cx="10.5" cy="10.5" r="2"/>',
    array: '<rect x="2.5" y="2.5" width="4" height="4" class="itone"/><rect x="9.5" y="2.5" width="4" height="4"/><rect x="2.5" y="9.5" width="4" height="4"/><rect x="9.5" y="9.5" width="4" height="4"/>', // round 22: the original grey, the copies outlined
    ungroup: '<rect x="1.5" y="1.5" width="5" height="5"/><circle cx="11.5" cy="11.5" r="2.5"/><path d="M9.5 1.5h5v5M6.5 14.5h-5v-5" stroke-dasharray="1.5 1.5"/>',
    // align the selection (a line and the shapes as grey bars)
    left: '<rect x="4.5" y="3.5" width="9" height="3" class="itone"/><rect x="4.5" y="9.5" width="5" height="3" class="itone"/><path d="M2.5 1.5v13"/>',
    center: '<rect x="3.5" y="3.5" width="10" height="3" class="itone"/><rect x="5.5" y="9.5" width="6" height="3" class="itone"/><path d="M8.5 1.5v13"/>',
    right: '<rect x="2.5" y="3.5" width="9" height="3" class="itone"/><rect x="6.5" y="9.5" width="5" height="3" class="itone"/><path d="M13.5 1.5v13"/>',
    top: '<rect x="3.5" y="4.5" width="3" height="9" class="itone"/><rect x="9.5" y="4.5" width="3" height="5" class="itone"/><path d="M1.5 2.5h13"/>',
    middle: '<rect x="3.5" y="3.5" width="3" height="10" class="itone"/><rect x="9.5" y="5.5" width="3" height="6" class="itone"/><path d="M1.5 8.5h13"/>',
    bottom: '<rect x="3.5" y="2.5" width="3" height="9" class="itone"/><rect x="9.5" y="6.5" width="3" height="5" class="itone"/><path d="M1.5 13.5h13"/>',
    distx: '<rect x="1.5" y="3.5" width="2" height="9" class="itone"/><rect x="6.5" y="3.5" width="2" height="9" class="itone"/><rect x="11.5" y="3.5" width="2" height="9" class="itone"/>',
    disty: '<rect x="3.5" y="1.5" width="9" height="2" class="itone"/><rect x="3.5" y="6.5" width="9" height="2" class="itone"/><rect x="3.5" y="11.5" width="9" height="2" class="itone"/>',
    // combine: the result grey, what is taken away dashed
    unite: '<path d="M2.5 2.5h7v4h4v7h-7v-4h-4z" class="itone"/>',
    minus: '<path d="M2.5 2.5h7v4h-3v3h-4z" class="itone"/><path d="M6.5 6.5h7v7h-7z" stroke-dasharray="1.5 1.5"/>',
    intersect: '<path d="M2.5 2.5h7v7h-7zM6.5 6.5h7v7h-7z" stroke-dasharray="1.5 1.5"/><path d="M6.5 6.5h3v3h-3z" class="itone"/>',
    exclude: '<path d="M2.5 2.5h7v4h-3v3h-4zM9.5 6.5h4v7h-7v-4h3z" class="itone"/>',
    divide: '<path d="M2.5 2.5h7v7h-7zM6.5 6.5h7v7h-7z"/><path d="M6.5 6.5h3v3h-3z" class="itone"/>',
    bgcut: '<circle cx="4.5" cy="12" r="2"/><circle cx="11.5" cy="12" r="2"/><path d="M5.8 10.5L12 2M10.2 10.5L4 2"/>',
    crop: '<path d="M4.5 1.5v10h10M1.5 4.5h10v10"/>',
    freecrop: '<path d="M3.5 5.5l4.5-3 5.5 2.5-1 6-5 3-4-3.5z"/><path d="M3.5 5.5h.01" stroke-width="3" stroke-linecap="round"/>', // round 35: an outline of points
    picker: '<path d="M10.5 1.5l4 4-2 2-4-4z"/><path d="M9.5 6.5l-6 6-1 2 2-1 6-6"/>', // round 35: an eyedropper
    // round 35b: the Background (a checkerboard: see-through), Lines (a line drawing) and Fill menus, Show everything again
    bg: '<rect x="1.5" y="1.5" width="13" height="13" rx="1"/><path d="M2 2h4v4H2zM10 2h4v4h-4zM6 6h4v4H6zM2 10h4v4H2zM10 10h4v4h-4z" fill="currentColor" stroke="none"/>',
    lines: '<path d="M1.5 12.5l4-7 3 5 3-8 3 6"/>',
    uncrop: '<rect x="1.5" y="1.5" width="13" height="13" rx="1"/><path d="M5.5 8.5h6M8.5 5.5v6" stroke-linecap="square"/>', // round 87b: the plus on half pixels (its upright on x 8 was smeared over two pixels)
    realsize: '<rect x="1.5" y="8.5" width="6" height="6"/><path d="M1.5 5.5v-4h13v13h-4" stroke-dasharray="1.5 1.5"/><path d="M7.5 8.5l5-5M12.5 3.5H9M12.5 3.5V7"/>',
    scalef: '<path d="M1.5 9.5h5v5h-5z" class="itone"/><path d="M1.5 9.5V6.5h8v8h-3"/><path d="M10.5 0.5l4 4M14.5 0.5l-4 4"/>', // round 60: a small square, the bigger one around the same corner, a times sign
    // round 59: a turning arrow around a point; round 90 (his report: the dot not in the middle of the arrow; it was half a pixel
    // off at 125 / 150 % and soft at 100 %): the circle round the icon's middle (8 / 8, radius 5.5, its extremes on half
    // pixels), the dot a 2 x 2 square on whole pixels in the middle, so both stay centred on each other at every scaling
    rotref: '<path d="M2.5 8A5.5 5.5 0 1 1 8 13.5H6.5"/><path d="M8.5 11.5l-2 2 2 2"/><rect x="7" y="7" width="2" height="2" fill="currentColor" stroke="none"/>',
    axes: '<path d="M3.5 12.5h10M13.5 12.5l-2-2M13.5 12.5l-2 2" class="ired"/><path d="M3.5 12.5v-10M3.5 2.5l-2 2M3.5 2.5l2 2" class="igreen"/>',
    origin: '<circle cx="8.5" cy="8.5" r="2.5"/><path d="M8.5 1.5v4M8.5 11.5v4M1.5 8.5h4M11.5 8.5h4"/>',
    planScale: '<rect x="1.5" y="5.5" width="12" height="3"/><path d="M4.5 5.5v3M7.5 5.5v3M10.5 5.5v3M1.5 11.5v3M13.5 11.5v3M1.5 13.5h12"/>',
    // text alignment (lines of text)
    alignL: '<path d="M2.5 3.5h11M2.5 6.5h7M2.5 9.5h11M2.5 12.5h7"/>',
    alignC: '<path d="M2.5 3.5h11M4.5 6.5h7M2.5 9.5h11M4.5 12.5h7"/>',
    alignR: '<path d="M2.5 3.5h11M6.5 6.5h7M2.5 9.5h11M6.5 12.5h7"/>',
    // round 87b (his report: the middle one looked blurry, its lines lay on whole numbers, between two pixels): the two lines
    // on half pixels, two free rows between them, so the middle pair sits exactly in the middle of the 12 free rows; top and
    // bottom the same pair, two rows from the frame
    alignT: '<rect x="1.5" y="1.5" width="13" height="14" rx="1.5"/><path d="M4.5 3.5h7M4.5 5.5h7"/>',
    alignM: '<rect x="1.5" y="1.5" width="13" height="14" rx="1.5"/><path d="M4.5 7.5h7M4.5 9.5h7"/>',
    alignB: '<rect x="1.5" y="1.5" width="13" height="14" rx="1.5"/><path d="M4.5 11.5h7M4.5 13.5h7"/>',
    // drawing order: the grey square is the selection, the white ones are the others
    toFront: '<rect x="1.5" y="1.5" width="7" height="7" class="ifill"/><rect x="4.5" y="4.5" width="7" height="7" class="ifill"/><rect x="7.5" y="7.5" width="7" height="7" class="itone"/>',
    forward: '<rect x="2.5" y="2.5" width="8" height="8" class="ifill"/><rect x="6.5" y="6.5" width="7" height="7" class="itone"/>',
    backward: '<rect x="2.5" y="2.5" width="7" height="7" class="itone"/><rect x="5.5" y="5.5" width="8" height="8" class="ifill"/>',
    toBack: '<rect x="1.5" y="1.5" width="7" height="7" class="itone"/><rect x="4.5" y="4.5" width="7" height="7" class="ifill"/><rect x="7.5" y="7.5" width="7" height="7" class="ifill"/>',
    // mirror: the dashed axis, the shape (grey) and its mirror image (outline)
    mirrorH: '<path d="M7.5 1.5v13" stroke-dasharray="2 1.5"/><path d="M5.5 4.5v8h-4z" class="itone"/><path d="M9.5 4.5v8h4z"/>',
    mirrorV: '<path d="M1.5 7.5h13" stroke-dasharray="2 1.5"/><path d="M3.5 5.5h9v-4z" class="itone"/><path d="M3.5 9.5h9v4z"/>',
    colors: '<circle cx="8" cy="8" r="5.5"/><path d="M8 2.5a5.5 5.5 0 0 1 0 11z" fill="currentColor"/>',
    pin: '<rect x="3.5" y="7.5" width="9" height="7" rx="1"/><path d="M5.5 7.5V5a2.5 2.5 0 0 1 5 0v2.5"/>',
    white: '<rect x="1.5" y="1.5" width="13" height="13" rx="1"/><path d="M1.5 14.5l13-13M6 14.5l8.5-8.5M10.5 14.5l4-4"/>',
    // construction lines (round 19): endless lines through the clicked point (red since round 19b)
    xline: '<path d="M1 13.5L15 3" class="ired"/><circle cx="6" cy="9.7" r="1.75" fill="currentColor" stroke="none"/>',
    xcross: '<path d="M1 8.5h14M8.5 1v14" class="ired"/><circle cx="8.5" cy="8.5" r="1.75" fill="currentColor" stroke="none"/>',
    // snap point (round 23): a cross in a small circle on the corner of a shape
    snappt: '<path d="M1.5 5.5H7M10.5 9v5.5"/><circle cx="10.5" cy="5.5" r="3" class="ipink"/><path d="M10.5 1.5v8M6.5 5.5h8" class="ipink"/>',
    // Settings (a plain placeholder until the icon round): a ring with eight short teeth and a hole in the middle
    gear: '<circle cx="8.5" cy="8.5" r="4.5"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M8.5 1.5V4M8.5 13v2.5M1.5 8.5H4M13 8.5h2.5M3.5 3.5l1.5 1.5M12 12l1.5 1.5M3.5 13.5L5 12M12 5l1.5-1.5"/>',
    trash: '<path d="M2.5 4.5h11M6.5 4.5v-2h3v2M4 4.5l.7 9h6.6l.7-9M6.5 7v4.5M9.5 7v4.5"/>',
    // round 39: Cut (the piece that goes dashed, crossed out), Extend (the growth dashed up to the edge), Offset (a corner and its
    // parallel copy, dashed). Round 39b (his wish: sharp at this size): the dashes square-ended on whole pixels (2 on, 1 off), the
    // diagonals through pixel centres, Offset straight (an arc cannot be sharp at 16 px)
    cut: '<path d="M5.5 1.5v13M1.5 10.5h4"/><path d="M7 10.5h8" stroke-dasharray="2 1" stroke-linecap="butt"/><path d="M8.5 2.5l4 4M12.5 2.5l-4 4"/>',
    extend: '<path d="M14.5 1.5v13M1.5 8.5h3"/><path d="M6 8.5h6" stroke-dasharray="2 1" stroke-linecap="butt"/><path d="M10.5 5.5l3 3-3 3"/>',
    // round 90 (his report: in the dashed copy the corner was no real corner, one line ran over the other; the corners and ends
    // of the solid line were grey): square ends and a sharp corner on whole pixels, both lines 2 .. 13 (centred); the dashed
    // copy starts with a corner piece (2 px each way from the corner pixel), then 2 on, 1 off, ending on a dash at 13
    offset: '<g stroke-linecap="butt" stroke-linejoin="miter"><path d="M2.5 14V2.5H14"/><path d="M5.5 8V5.5H8M5.5 9v2M5.5 12v2M9 5.5h2M12 5.5h2"/></g>',
    // Copy style (round 30): a paint roller, its roller grey (the style it carries), the frame and the handle below it
    // round 54: a "format brush" (a head bar on top, a bent handle, a small tip), which still read as a roller (his report)
    // round 54b (his pick, "B · Flat brush", like Office's Format Painter): a flat brush standing upright: a narrow handle on top,
    // a white metal band, the grey bristles (the style it carries) with two V notches at the bottom (three tufts, 45° on
    // pixel centres, so they stay crisp); 9 px wide and 13 px high, symmetric about the middle (8)
    brush: '<rect x="6.5" y="1.5" width="3" height="5" rx="1" class="ifill"/><rect x="3.5" y="6.5" width="9" height="3" class="ifill"/><path d="M3.5 9.5h9v5l-2-2-2 2h-1l-2-2-2 2z" class="itone"/>'
  };
  // The left toolbar's own icons (round 26c): on a 20 px grid, as large as before, with the same 1 px lines
  const TOOL_ICON = {
    select: '<path d="M5.5 3.5V15.5L8.6 12.6L10.9 17.4L12.9 16.5L10.6 11.7H15.2Z"/>',
    node: '<path d="M4 16C4 9.5 9.5 4 16 4"/><rect x="2.5" y="14.5" width="3" height="3" class="ifill"/><rect x="14.5" y="2.5" width="3" height="3" class="ifill"/>' +
      '<path d="M9.5 9l7.5 5-3.2.7 1.9 3.4-1.5.8-1.9-3.4-2.8 2.3z" fill="currentColor" stroke="none"/>',
    // Move the view (round 34, his wish): an open hand, fingers 3 px wide with their sides on half pixels, the thumb at 45°
    pan: '<path d="M5.5 10.7V6A1.5 1.5 0 0 1 8.5 6V4.5A1.5 1.5 0 0 1 11.5 4.5V5A1.5 1.5 0 0 1 14.5 5V7A1.5 1.5 0 0 1 17.5 7V12.5A5 5 0 0 1 12.5 17.5H10.5C8.9 17.5 7.6 17 6.5 15.9L2.6 12A1.5 1.5 0 0 1 4.7 9.9Z"/>' +
      '<path d="M8.5 6V10.5M11.5 5V10.5M14.5 7V10.5"/>',
    rect: '<rect x="3.5" y="5.5" width="13" height="9"/>',
    round: '<rect x="3.5" y="5.5" width="13" height="9" rx="3"/>',
    ellipse: '<circle cx="10" cy="10" r="7"/>',
    // round 30: the button shows the way chosen last (Circle from the centre, or Oval); edges on half pixels
    circle: '<circle cx="10" cy="10" r="6.5"/><rect x="9" y="9" width="2" height="2" fill="currentColor" stroke="none"/>',
    oval: '<ellipse cx="10" cy="10" rx="7.5" ry="5.5"/>',
    triangle: '<path d="M10 3.5l7.5 13h-15z"/>',
    diamond: '<path d="M10 2.5l7.5 7.5-7.5 7.5L2.5 10z"/>',
    // round 34: the polygon button's other forms; straight edges on half pixels
    rtriangle: '<path d="M3.5 3.5V16.5H16.5Z"/>',
    pentagon: '<path d="M10 2.5L17.5 8 14.5 16.5H5.5L2.5 8Z"/>',
    hexagon: '<path d="M6.5 3.5H13.5L17.5 10 13.5 16.5H6.5L2.5 10Z"/>',
    octagon: '<path d="M6.5 2.5H13.5L17.5 6.5V13.5L13.5 17.5H6.5L2.5 13.5V6.5Z"/>',
    // round 29 (his wish): like the medium cloud of the bump panel, more and smaller bumps (four across, three down) instead
    // of large ones; 15 x 11 around the middle, so the tops of the bumps touch half pixels (2.5 / 17.5, 4.5 / 15.5)
    cloud: cloudIcon(15, 11, 3, 10),
    line: '<path d="M3.5 16.5l13-13"/>',
    // a pipe coming in from the right and bending down on the left, its outline and a dash-dot centre line (docs/design/icons.md).
    // Round 102 (his report: the bend blurry, the centre line not in the middle): 8 px wide (the only width whose middle is a
    // whole screen pixel at 100, 125 and 150 %), the bend's radii 11 / 7 / 3 round 13.5 / 13.5, drawn on whole pixels
    // (crispEdges); the centre line as separate pieces ending on whole pixels: the bend one dash, then a dot, then a dash
    pipe: '<path d="M17.5 2.5H13.5A11 11 0 0 0 2.5 13.5V17.5H10.5V13.5A3 3 0 0 1 13.5 10.5H17.5Z" shape-rendering="crispEdges"/>' +
      '<path d="M14 6.5H13.5A7 7 0 0 0 6.5 13.5V14M15 6.5H16M6.5 15V16M17 6.5H19M6.5 17V19" stroke-linecap="butt" shape-rendering="crispEdges"/>',
    // round 50: a belt conveyor seen from above (the belt, a drum near each end, an arrowhead) and a screw conveyor (the trough,
    // its slanted flights, the motor beyond its end); lines on half pixels. Round 84 (David): the screw turned by 180° (x -> 20 - x,
    // y -> 20 - y), the motor on the left; the flights keep their slant
    conv: '<rect x="2.5" y="6.5" width="15" height="7"/><path d="M5.5 5.5v9M14.5 5.5v9"/><path d="M8.5 8v4l3.5-2z" fill="currentColor" stroke="none"/>',
    convScrew: '<rect x="7.5" y="6.5" width="11" height="7"/><path d="M17 6.5l-2 7M14 6.5l-2 7M11 6.5l-2 7"/><rect x="6" y="9" width="1.5" height="2" fill="currentColor" stroke="none"/><circle cx="3.5" cy="10" r="2.5"/>', // round 87b: the shaft 2 px high on whole pixels (a 1 px line at y 10 lay between two pixels)
    pline: '<path d="M2.5 16.5l4-10 6 7 5-10.5"/><rect x="4.5" y="4.5" width="4" height="4" class="ifill"/><rect x="10.5" y="11.5" width="4" height="4" class="ifill"/>', // round 87b: the corner squares' edges on half pixels (on whole numbers they were smeared over two pixels)
    arrow: '<path d="M3.5 16.5l13-13M16.5 3.5h-6M16.5 3.5v6"/>',
    arc: '<path d="M3.5 16.5C3.5 8.5 8.5 3.5 16.5 3.5"/>',
    // round 102 (his report: the end blurry): the same wave, point-symmetric about the middle, its top and bottom on half
    // pixels, square ends on whole pixels, drawn on whole pixels (crispEdges)
    free: '<path d="M3.5 16C4.5 11 5.5 7.5 7.5 7.5S10.5 12.5 12.5 12.5 15.5 9 16.5 4" stroke-linecap="butt" shape-rendering="crispEdges"/>',
    text: '<path d="M3.5 3.5H16.5V6.5H11.5V16.5H8.5V6.5H3.5Z" class="itone"/>',
    // round 64: callouts. A number in a circle (a 1 in it) with its leader to a dot; a number over a short line; a note: two
    // text lines over a line, the leader to an open arrowhead. Lines on half pixels, the leaders at 45° through pixel centres.
    call: '<circle cx="12.5" cy="7.5" r="4"/><path d="M12.5 5.5v4M11.5 6.5l1-1M9.5 10.5l-4 4"/><rect x="3" y="14" width="3" height="3" fill="currentColor" stroke="none"/>',
    callLine: '<path d="M8 11.5H18M13.5 4.5v4M12.5 5.5l1-1M8.5 11.5l-4 4"/><rect x="2" y="15" width="3" height="3" fill="currentColor" stroke="none"/>',
    callNote: '<path d="M8 12.5H18M10 6.5H18M10 9.5H15M8.5 12.5l-5 5M3.5 17.5h4M3.5 17.5v-4"/>', // round 34 (his wish: a clearer T): a plain block capital T
    // round 114: height marks. Section: an open triangle (white inside, sides at 2:1) pointing down onto a level line, a
    // plus beside it; top view: a target (two opposite quarters filled, their edges on whole pixels), a plus beside it.
    hsec: '<path d="M2 14.5H18M15.5 8v5M13 10.5h5"/><path class="ifill" d="M3.5 6.5h8l-4 8z"/>',
    htop: '<circle cx="7" cy="10" r="5.5"/><path d="M7 10V4.5A5.5 5.5 0 0 1 12.5 10ZM7 10V15.5A5.5 5.5 0 0 1 1.5 10Z" fill="currentColor" stroke="none"/><path d="M15.5 8v5M13 10.5h5"/>',
    dim: '<path d="M2.5 5.5v10M17.5 5.5v10M2.5 10.5h15M2.5 10.5l3-2.5M2.5 10.5l3 2.5M17.5 10.5l-3-2.5M17.5 10.5l-3 2.5"/>',
    measure: '<path d="M2.5 14l11.5-11.5 3.5 3.5L6 17.5z"/><path d="M5.5 11l2 2M8.5 8l1.5 1.5M11.5 5l2 2"/>',
    xline: '<path d="M1.5 16.5l17-13" class="ired"/><circle cx="7.5" cy="11.9" r="2" fill="currentColor" stroke="none"/>',
    snappt: '<path d="M2.5 7.5H9M13.5 12v6.5"/><circle cx="13.5" cy="7.5" r="3.5" class="ipink"/><path d="M13.5 2.5v10M8.5 7.5h10" class="ipink"/>',
    bgcut: '<circle cx="5.5" cy="15" r="2.5"/><circle cx="14.5" cy="15" r="2.5"/><path d="M7 13L15 2.5M13 13L5 2.5"/>'
  };

  // The opacity icon of every opacity field (round 27b, like Figma; round 102, his report: the dots too small to see): a rounded
  // square, a staircase of 1 + 2 + 3 dots towards the lower right. Drawn for the scaling d in screen pixels (like the key caps'
  // mouse), so the dots are whole pixels evenly apart: 100 %: 13 px, 1 px dots 2 px apart; 125 %: 16 px, 2 px dots;
  // 150 %: 18 px, 2 px dots. The svg stays 13 CSS px (the field's slot); data-ink is the square's size in screen px, so
  // ui-bars.js can give snapIcons its box in CSS px; ui-bars.js draws it again on 'dt-scale'.
  function opacityIcon(d) {
    const S = 13 * d, s = d < 1.2 ? 1 : Math.round(d * 1.4);
    let F = Math.floor(S + 0.01); // the square, outside to outside
    if ((F - 2 - 3 * s) % 2) F--;
    const half = (F - 2 - 3 * s) / 2, g = Math.floor(half / 2), m = half - g, at = function (k) { return 1 + m + k * (s + g); };
    let dots = '';
    [[2, 0], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]].forEach(function (c) { dots += '<rect x="' + at(c[0]) + '" y="' + at(c[1]) + '" width="' + s + '" height="' + s + '"/>'; });
    return '<svg width="13" height="13" viewBox="0 0 ' + S + ' ' + S + '" data-ink="' + F + '" fill="none" stroke="currentColor" stroke-width="1">' +
      '<rect x=".5" y=".5" width="' + (F - 1) + '" height="' + (F - 1) + '" rx="' + 2 * d + '"/><g fill="currentColor" stroke="none">' + dots + '</g></svg>';
  }

  // for the other ui files
  Object.assign(U, { ICON: ICON, TOOL_ICON: TOOL_ICON, cloudIcon: cloudIcon, svg: svg, opacityIcon: opacityIcon });
})();
