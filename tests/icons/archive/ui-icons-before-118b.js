'use strict';
/* A frozen copy of js/ui-icons.js before round 118b (Set K's icons and the bars' icons of round 118a in, the icons of menus,
 * panels and dialogs as before), for tests/icons/round-118b/before-after.html: its "before" rows show these. U.INLINE adds
 * the icons that lived inside other files then (the conveyor panel's tiles, the Array panel's arrows, the Shadow menu's
 * tiles, the arrowhead tiles, the bump tiles, the field icon of Turns black, the none sign, the lens and the mouse of the
 * Keyboard shortcuts window). The icons drawn by the icon rule ({ px: name }) are drawn by js/ui-icons-px.js and
 * js/ui-icons-bars.js. The app itself: js/ui-icons.js.
 *
 * ui-icons.js - the icons of the interface: svg() (an icon drawn on its grid, shown 1:1), the 16 px icons (ICON), the
 * left toolbar's 20 px icons (TOOL_ICON), cloudIcon. Every icon follows docs/design/icons.md; the icons drawn by its rule
 * come as { px: name } from ui-icons-px.js (Set K's) and ui-icons-bars.js (the other icons of the bars, round 118a).
 */
(function () {
  const DT = window.DT, U = DT.uiShared;

  // An icon drawn on a grid of 'grid' px (16 unless given), shown 1:1 at 'size' px: a bigger size only adds a margin
  // around it, so its 1 px lines stay on the screen's pixels (round 26c: scaled icons looked blurry)
  // An icon drawn by the icon rule ({ px: name }) is drawn for the screen's scaling instead (ui-icons-px.js).
  const svg = function (inner, size, grid) {
    if (inner && inner.px) return U.pxSvg(inner.px, size);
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
  const PX = function (name) { return { px: name }; }; // drawn by ui-icons-px.js for the screen's scaling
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
    undo: PX('undo'), redo: PX('redo'), snap: PX('magnet'), // Set K
    // round 118a: the bars' own icons by the icon rule (ui-icons-bars.js)
    solid: PX('solid'), dash: PX('dash'), dot: PX('dot'), textA: PX('textA'), link: PX('link'), angle: PX('angle'), radius: PX('radius'), fillsq: PX('fillsq'),
    grid: PX('grid'),
    group: PX('group'),
    array: '<rect x="2.5" y="2.5" width="4" height="4" class="itone"/><rect x="9.5" y="2.5" width="4" height="4"/><rect x="2.5" y="9.5" width="4" height="4"/><rect x="9.5" y="9.5" width="4" height="4"/>', // round 22: the original grey, the copies outlined
    ungroup: PX('ungroup'),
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
    bgcut: PX('bgcut'),
    crop: '<path d="M4.5 1.5v10h10M1.5 4.5h10v10"/>',
    freecrop: PX('freecrop'), // round 35: an outline of points
    picker: '<path d="M10.5 1.5l4 4-2 2-4-4z"/><path d="M9.5 6.5l-6 6-1 2 2-1 6-6"/>', // round 35: an eyedropper
    // round 35b: the Background (a checkerboard: see-through), Lines (a line drawing) and Fill menus, Show everything again
    bg: PX('bg'),
    lines: PX('lines'), // round 35b: a line drawing
    uncrop: '<rect x="1.5" y="1.5" width="13" height="13" rx="1"/><path d="M5.5 8.5h6M8.5 5.5v6" stroke-linecap="square"/>', // round 87b: the plus on half pixels (its upright on x 8 was smeared over two pixels)
    realsize: PX('realsize'),
    scalef: '<path d="M1.5 9.5h5v5h-5z" class="itone"/><path d="M1.5 9.5V6.5h8v8h-3"/><path d="M10.5 0.5l4 4M14.5 0.5l-4 4"/>', // round 60: a small square, the bigger one around the same corner, a times sign
    rotref: PX('rotref'), // Set K: a turning arrow round a dot
    axes: '<path d="M3.5 12.5h10M13.5 12.5l-2-2M13.5 12.5l-2 2" class="ired"/><path d="M3.5 12.5v-10M3.5 2.5l-2 2M3.5 2.5l2 2" class="igreen"/>',
    origin: PX('origin'),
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
    mirrorH: PX('mirrorH'),
    mirrorV: PX('mirrorV'),
    colors: '<circle cx="8" cy="8" r="5.5"/><path d="M8 2.5a5.5 5.5 0 0 1 0 11z" fill="currentColor"/>',
    pin: PX('lock'),
    white: '<rect x="1.5" y="1.5" width="13" height="13" rx="1"/><path d="M1.5 14.5l13-13M6 14.5l8.5-8.5M10.5 14.5l4-4"/>',
    // construction lines (round 19): endless lines through the clicked point (red since round 19b)
    xline: '<path d="M1 13.5L15 3" class="ired"/><circle cx="6" cy="9.7" r="1.75" fill="currentColor" stroke="none"/>',
    xcross: '<path d="M1 8.5h14M8.5 1v14" class="ired"/><circle cx="8.5" cy="8.5" r="1.75" fill="currentColor" stroke="none"/>',
    // snap point (round 23): a cross in a small circle on the corner of a shape
    snappt: '<path d="M1.5 5.5H7M10.5 9v5.5"/><circle cx="10.5" cy="5.5" r="3" class="ipink"/><path d="M10.5 1.5v8M6.5 5.5h8" class="ipink"/>',
    // Settings: a gear of eight teeth round a hole (round 118a: redrawn by the icon rule, ui-icons-bars.js)
    gear: PX('gear'),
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
    brush: PX('brush')
  };
  // The left toolbar's own icons (round 26c): on a 20 px grid, as large as before, with the same 1 px lines
  const TOOL_ICON = {
    select: PX('select'),
    node: '<path d="M4 16C4 9.5 9.5 4 16 4"/><rect x="2.5" y="14.5" width="3" height="3" class="ifill"/><rect x="14.5" y="2.5" width="3" height="3" class="ifill"/>' +
      '<path d="M9.5 9l7.5 5-3.2.7 1.9 3.4-1.5.8-1.9-3.4-2.8 2.3z" fill="currentColor" stroke="none"/>',
    pan: PX('hand'), // Set K: an open hand
    rect: '<rect x="3.5" y="5.5" width="13" height="9"/>',
    round: PX('round'),
    ellipse: '<circle cx="10" cy="10" r="7"/>',
    // the button shows the way chosen last (Circle from the centre, or Oval); Set K
    circle: PX('circle'), oval: PX('oval'),
    triangle: '<path d="M10 3.5l7.5 13h-15z"/>',
    diamond: '<path d="M10 2.5l7.5 7.5-7.5 7.5L2.5 10z"/>',
    // round 34: the polygon button's other forms; straight edges on half pixels
    rtriangle: '<path d="M3.5 3.5V16.5H16.5Z"/>',
    pentagon: '<path d="M10 2.5L17.5 8 14.5 16.5H5.5L2.5 8Z"/>',
    hexagon: '<path d="M6.5 3.5H13.5L17.5 10 13.5 16.5H6.5L2.5 10Z"/>',
    octagon: '<path d="M6.5 2.5H13.5L17.5 6.5V13.5L13.5 17.5H6.5L2.5 13.5V6.5Z"/>',
    cloud: PX('cloud'), // Set K: three bumps across, two down
    line: '<path d="M3.5 16.5l13-13"/>',
    pipe: PX('pipe'), // Set K: an elbow with a dash-dot centre line
    // a belt conveyor seen from above and a screw conveyor, the motor on the left (round 118a: by the icon rule, ui-icons-bars.js)
    conv: PX('conv'),
    convScrew: PX('screw'),
    pline: '<path d="M2.5 16.5l4-10 6 7 5-10.5"/><rect x="4.5" y="4.5" width="4" height="4" class="ifill"/><rect x="10.5" y="11.5" width="4" height="4" class="ifill"/>', // round 87b: the corner squares' edges on half pixels (on whole numbers they were smeared over two pixels)
    arrow: '<path d="M3.5 16.5l13-13M16.5 3.5h-6M16.5 3.5v6"/>',
    arc: '<path d="M3.5 16.5C3.5 8.5 8.5 3.5 16.5 3.5"/>',
    free: PX('free'), // Set K: a soft wave
    text: '<path d="M3.5 3.5H16.5V6.5H11.5V16.5H8.5V6.5H3.5Z" class="itone"/>',
    // round 64: callouts. A number in a circle (a 1 in it) with its leader to a dot; a number over a short line; a note: two
    // text lines over a line, the leader to an open arrowhead. Lines on half pixels, the leaders at 45° through pixel centres.
    call: PX('callout'), // Set K
    callLine: '<path d="M8 11.5H18M13.5 4.5v4M12.5 5.5l1-1M8.5 11.5l-4 4"/><rect x="2" y="15" width="3" height="3" fill="currentColor" stroke="none"/>',
    callNote: '<path d="M8 12.5H18M10 6.5H18M10 9.5H15M8.5 12.5l-5 5M3.5 17.5h4M3.5 17.5v-4"/>', // round 34 (his wish: a clearer T): a plain block capital T
    // round 114: height marks. Section: an open triangle (white inside, sides at 2:1) pointing down onto a level line, a
    // plus beside it; top view: a target (two opposite quarters filled, their edges on whole pixels), a plus beside it.
    hsec: PX('hsec'),
    htop: PX('htop'),
    dim: PX('dim'),
    measure: '<path d="M2.5 14l11.5-11.5 3.5 3.5L6 17.5z"/><path d="M5.5 11l2 2M8.5 8l1.5 1.5M11.5 5l2 2"/>',
    xline: PX('xline'),
    snappt: PX('snappt'), // Set K
    bgcut: '<circle cx="5.5" cy="15" r="2.5"/><circle cx="14.5" cy="15" r="2.5"/><path d="M7 13L15 2.5M13 13L5 2.5"/>'
  };

  // The opacity icon of every opacity field (Set K: a rounded frame of dots fading towards the lower right), for scaling d
  const opacityIcon = function (d) { return U.pxSvg('opacity', 13, d); };

  // for the other ui files
  Object.assign(U, { ICON: ICON, TOOL_ICON: TOOL_ICON, cloudIcon: cloudIcon, svg: svg, opacityIcon: opacityIcon });
})();

// the icons that lived inline before round 118b (copied from ui-panels.js, ui-bars.js, ui-pictures.js, ui-colours.js, array.js, help.js)
(function () {
  const U = window.DT.uiShared;
  const HEADS = {
    filled: '<path d="M1.5 8.5h9"/><path d="M14.5 8.5L9.5 6v5z" fill="currentColor"/>',
    open: '<path d="M1.5 8.5h12.5M10.5 5l3.5 3.5-3.5 3.5"/>',
    dot: '<path d="M1.5 8.5h10"/><circle cx="12" cy="8.5" r="2.5" fill="currentColor"/>'
  };
  U.INLINE = {
    headFilled: HEADS.filled, headOpen: HEADS.open, headDot: HEADS.dot,
    bumpS: U.cloudIcon(14, 10, 2.2), bumpM: U.cloudIcon(14, 10, 3.3), bumpL: U.cloudIcon(14, 10, 5.4),
    convBelt: '<rect x="1.5" y="5.5" width="13" height="5"/><path d="M4.5 4.5v7M11.5 4.5v7"/>',
    convScrew: '<rect x="5.5" y="5.5" width="9" height="5"/><path d="M13 5.5l-1.5 5M10.5 5.5l-1.5 5M8 5.5l-1.5 5"/><rect x="4.5" y="7" width="1" height="2" fill="currentColor" stroke="none"/><circle cx="2.5" cy="8" r="2"/>',
    convPlan: '<rect x="1.5" y="4.5" width="13" height="7"/><path d="M4.5 3.5v9M11.5 3.5v9"/>',
    convSide: '<path d="M4.5 5.5h7a2.5 2.5 0 0 1 0 5h-7a2.5 2.5 0 0 1 0-5z"/><circle cx="4.5" cy="8" r="1"/><circle cx="11.5" cy="8" r="1"/>',
    convOff: '<path d="M1.5 8.5h13" stroke-dasharray="1 2" stroke-linecap="butt"/>',
    convOne: '<path d="M1.5 8.5h5M9.5 8.5h5" stroke-dasharray="1 2" stroke-linecap="butt"/><path d="M10.5 8.5L6.5 5.5v6z" fill="currentColor"/>',
    convRev: '<path d="M1.5 8.5h5M9.5 8.5h5" stroke-dasharray="1 2" stroke-linecap="butt"/><path d="M5.5 8.5L9.5 5.5v6z" fill="currentColor"/>',
    convBoth: '<path d="M2 8.5L6.5 5.5v6zM14 8.5L9.5 5.5v6z" fill="currentColor"/><path d="M6.5 8.5h3"/>',
    arrRight: '<path d="M2.5 8.5h11M10 5l3.5 3.5L10 12"/>', arrLeft: '<path d="M13.5 8.5h-11M6 5L2.5 8.5 6 12"/>',
    arrUp: '<path d="M8.5 13.5v-11M5 6l3.5-3.5L12 6"/>', arrDown: '<path d="M8.5 2.5v11M5 10l3.5 3.5L12 10"/>',
    arrCw: '<path d="M2 9.5a5 5 0 0 1 10 0"/><path d="M10 8.5h4l-2 3z" fill="currentColor"/><circle cx="7" cy="9.5" r="1" fill="currentColor" stroke="none"/>',
    arrCcw: '<path d="M14 9.5a5 5 0 0 0-10 0"/><path d="M2 8.5h4l-2 3z" fill="currentColor"/><circle cx="9" cy="9.5" r="1" fill="currentColor" stroke="none"/>',
    shNone: '<rect x="3.5" y="3.5" width="9" height="9" rx="1"/>',
    shSoft: '<defs><filter id="shSoftB" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.1"/></filter></defs><rect x="5" y="5" width="10" height="10" rx="1" fill="currentColor" fill-opacity=".55" stroke="none" filter="url(#shSoftB)"/><rect x="2.5" y="2.5" width="9" height="9" rx="1" class="ifill"/>',
    shHard: '<rect x="5" y="5" width="10" height="10" rx="1" fill="currentColor" fill-opacity=".45" stroke="none"/><rect x="2.5" y="2.5" width="9" height="9" rx="1" class="ifill"/>',
    shGlow: '<defs><filter id="shGlowB" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.1"/></filter></defs><rect x="2" y="2" width="12" height="12" rx="1.5" fill="currentColor" fill-opacity=".95" stroke="none" filter="url(#shGlowB)"/><rect x="3.5" y="3.5" width="9" height="9" rx="1" class="ifill"/>',
    bw: '<circle cx="6.5" cy="6.5" r="5"/><path d="M6.5 1.5a5 5 0 0 1 0 10z" fill="currentColor"/>',
    none: '<circle cx="9" cy="9" r="5.5"/><path d="M5.2 12.8l7.6-7.6"/>',
    lens: '<rect x="2.5" y="2.5" width="9" height="9" rx="3"/><path d="M11 11l2.5 2.5"/>'
  };
  // the mouse in the key caps (help.js mouseSvg): drawn for each scaling in screen pixels
  U.INLINE.mouseSvg = function (d) {
    const S = Math.round(12 * d), W = 2 * Math.round((7 * d - 1) / 2) + 1, x0 = Math.floor((S - W) / 2), c = x0 + (W - 1) / 2 + 0.5;
    const w0 = Math.round(2 * d) + 0.5, wl = Math.max(2, Math.round(2 * d));
    return '<svg width="12" height="12" viewBox="0 0 ' + S + ' ' + S + '" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">' +
      '<rect x="' + (x0 + 0.5) + '" y="0.5" width="' + (W - 1) + '" height="' + (S - 1) + '" rx="' + (W - 1) / 2 + '"/><path d="M' + c + ' ' + w0 + 'v' + wl + '"/></svg>';
  };
})();
