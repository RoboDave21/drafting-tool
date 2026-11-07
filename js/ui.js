'use strict';
/*
 * ui.js - toolbar, the always-visible style bar, size fields, snapping and grid buttons, the
 * arrange menus, dialogs for scale and calibration, keyboard shortcuts.
 * DT.ui.refresh() syncs all controls with the selection.
 */
(function () {
  const DT = window.DT;
  const $ = function (id) { return document.getElementById(id); };
  // An icon drawn on a grid of 'grid' px (16 unless given), shown 1:1 at 'size' px: a bigger size only adds a margin
  // around it, so its 1 px lines stay on the screen's pixels (round 26c: scaled icons looked blurry)
  const svg = function (inner, size, grid) {
    size = size || 20; grid = grid || 16;
    const o = (grid - size) / 2;
    return '<svg width="' + size + '" height="' + size + '" viewBox="' + o + ' ' + o + ' ' + size + ' ' + size + '" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">' + inner + '</svg>';
  };

  let stepEl = null; // the number field being stepped with the wheel or Up / Down (round 27): refresh shows its new value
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
    uncrop: '<rect x="1.5" y="1.5" width="13" height="13" rx="1"/><path d="M5.5 8.5h5M8 6v5" stroke-linecap="square"/>',
    realsize: '<rect x="1.5" y="8.5" width="6" height="6"/><path d="M1.5 5.5v-4h13v13h-4" stroke-dasharray="1.5 1.5"/><path d="M7.5 8.5l5-5M12.5 3.5H9M12.5 3.5V7"/>',
    scalef: '<path d="M1.5 9.5h5v5h-5z" class="itone"/><path d="M1.5 9.5V6.5h8v8h-3"/><path d="M10.5 0.5l4 4M14.5 0.5l-4 4"/>', // round 60: a small square, the bigger one around the same corner, a times sign
    rotref: '<path d="M2.5 7.5A5 5 0 1 1 7.5 12.5H6"/><path d="M7.5 10.5l-2 2 2 2"/><circle cx="7.5" cy="7.5" r="1.5" fill="currentColor" stroke="none"/>', // round 59: a turning arrow around a point
    axes: '<path d="M3.5 12.5h10M13.5 12.5l-2-2M13.5 12.5l-2 2" class="ired"/><path d="M3.5 12.5v-10M3.5 2.5l-2 2M3.5 2.5l2 2" class="igreen"/>',
    origin: '<circle cx="8.5" cy="8.5" r="2.5"/><path d="M8.5 1.5v4M8.5 11.5v4M1.5 8.5h4M11.5 8.5h4"/>',
    planScale: '<rect x="1.5" y="5.5" width="12" height="3"/><path d="M4.5 5.5v3M7.5 5.5v3M10.5 5.5v3M1.5 11.5v3M13.5 11.5v3M1.5 13.5h12"/>',
    // text alignment (lines of text)
    alignL: '<path d="M2.5 3.5h11M2.5 6.5h7M2.5 9.5h11M2.5 12.5h7"/>',
    alignC: '<path d="M2.5 3.5h11M4.5 6.5h7M2.5 9.5h11M4.5 12.5h7"/>',
    alignR: '<path d="M2.5 3.5h11M6.5 6.5h7M2.5 9.5h11M6.5 12.5h7"/>',
    alignT: '<rect x="1.5" y="1.5" width="13" height="13" rx="1.5"/><path d="M4.5 4.5h7M4.5 6.5h7"/>',
    alignM: '<rect x="1.5" y="1.5" width="13" height="13" rx="1.5"/><path d="M4.5 7h7M4.5 9h7"/>',
    alignB: '<rect x="1.5" y="1.5" width="13" height="13" rx="1.5"/><path d="M4.5 9.5h7M4.5 11.5h7"/>',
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
    // light or dark interface (round 26): the button shows the mode a click switches to
    moon: '<path d="M13.5 10A6 6 0 0 1 6 2.5a6 6 0 1 0 7.5 7.5z"/>',
    sun: '<circle cx="8.5" cy="8.5" r="3"/><path d="M8.5 1.5V3M8.5 14v1.5M1.5 8.5H3M14 8.5h1.5M3.5 3.5l1 1M12.5 12.5l1 1M3.5 13.5l1-1M12.5 4.5l1-1"/>',
    trash: '<path d="M2.5 4.5h11M6.5 4.5v-2h3v2M4 4.5l.7 9h6.6l.7-9M6.5 7v4.5M9.5 7v4.5"/>',
    // round 39: Cut (the piece that goes dashed, crossed out), Extend (the growth dashed up to the edge), Offset (a corner and its
    // parallel copy, dashed). Round 39b (his wish: sharp at this size): the dashes square-ended on whole pixels (2 on, 1 off), the
    // diagonals through pixel centres, Offset straight (an arc cannot be sharp at 16 px)
    cut: '<path d="M5.5 1.5v13M1.5 10.5h4"/><path d="M7 10.5h8" stroke-dasharray="2 1" stroke-linecap="butt"/><path d="M8.5 2.5l4 4M12.5 2.5l-4 4"/>',
    extend: '<path d="M14.5 1.5v13M1.5 8.5h3"/><path d="M6 8.5h6" stroke-dasharray="2 1" stroke-linecap="butt"/><path d="M10.5 5.5l3 3-3 3"/>',
    offset: '<path d="M2.5 14.5V2.5H14.5"/><path d="M5.5 5V14M7 5.5H15" stroke-dasharray="2 1" stroke-linecap="butt"/>',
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
    // round 31: a pipe with a bend, its outline and a dash-dot centre line; lines on half pixels
    pipe: '<path d="M2.5 4.5H9.5A8 8 0 0 1 17.5 12.5V18.5H11.5V12.5A2 2 0 0 0 9.5 10.5H2.5Z"/><path d="M1 7.5H9.5A5 5 0 0 1 14.5 12.5V20" stroke-dasharray="3.5 1.5 1 1.5" stroke-linecap="butt"/>',
    // round 50: a belt conveyor seen from above (the belt, a drum near each end, an arrowhead) and a screw conveyor (the trough,
    // its slanted flights, the motor beyond its end); lines on half pixels
    conv: '<rect x="2.5" y="6.5" width="15" height="7"/><path d="M5.5 5.5v9M14.5 5.5v9"/><path d="M8.5 8v4l3.5-2z" fill="currentColor" stroke="none"/>',
    convScrew: '<rect x="1.5" y="6.5" width="11" height="7"/><path d="M3 13.5l2-7M6 13.5l2-7M9 13.5l2-7M12.5 10h1.5"/><circle cx="16.5" cy="10" r="2.5"/>',
    pline: '<path d="M2.5 16.5l4-10 6 7 5-10.5"/><rect x="5" y="5" width="3" height="3" class="ifill"/><rect x="11" y="12" width="3" height="3" class="ifill"/>',
    arrow: '<path d="M3.5 16.5l13-13M16.5 3.5h-6M16.5 3.5v6"/>',
    arc: '<path d="M3.5 16.5C3.5 8.5 8.5 3.5 16.5 3.5"/>',
    free: '<path d="M3 15c2.2-6.2 4.5-8.8 6.8-5.5s3.4 4.5 5.6 0S17.2 3.5 18 3.5"/>',
    text: '<path d="M3.5 3.5H16.5V6.5H11.5V16.5H8.5V6.5H3.5Z" class="itone"/>',
    // round 64: callouts. A number in a circle (a 1 in it) with its leader to a dot; a number over a short line; a note: two
    // text lines over a line, the leader to an open arrowhead. Lines on half pixels, the leaders at 45° through pixel centres.
    call: '<circle cx="12.5" cy="7.5" r="4"/><path d="M12.5 5.5v4M11.5 6.5l1-1M9.5 10.5l-4 4"/><rect x="3" y="14" width="3" height="3" fill="currentColor" stroke="none"/>',
    callLine: '<path d="M8 11.5H18M13.5 4.5v4M12.5 5.5l1-1M8.5 11.5l-4 4"/><rect x="2" y="15" width="3" height="3" fill="currentColor" stroke="none"/>',
    callNote: '<path d="M8 12.5H18M10 6.5H18M10 9.5H15M8.5 12.5l-5 5M3.5 17.5h4M3.5 17.5v-4"/>', // round 34 (his wish: a clearer T): a plain block capital T
    dim: '<path d="M2.5 5.5v10M17.5 5.5v10M2.5 10.5h15M2.5 10.5l3-2.5M2.5 10.5l3 2.5M17.5 10.5l-3-2.5M17.5 10.5l-3 2.5"/>',
    measure: '<path d="M2.5 14l11.5-11.5 3.5 3.5L6 17.5z"/><path d="M5.5 11l2 2M8.5 8l1.5 1.5M11.5 5l2 2"/>',
    xline: '<path d="M1.5 16.5l17-13" class="ired"/><circle cx="7.5" cy="11.9" r="2" fill="currentColor" stroke="none"/>',
    snappt: '<path d="M2.5 7.5H9M13.5 12v6.5"/><circle cx="13.5" cy="7.5" r="3.5" class="ipink"/><path d="M13.5 2.5v10M8.5 7.5h10" class="ipink"/>',
    bgcut: '<circle cx="5.5" cy="15" r="2.5"/><circle cx="14.5" cy="15" r="2.5"/><path d="M7 13L15 2.5M13 13L5 2.5"/>'
  };
  const TOOLS = [
    ['select', 'Select and move (V)', 'v'], ['node', 'Edit points (E): move, add and remove the corners and points of a shape or line; double-click a point for a curve', 'e'], ['pan', 'Move the view (H, or hold Space)', 'h'], null,
    ['rect', 'Rectangle (R) or rounded rectangle. Rest the mouse here to choose', 'r'], ['ellipse', 'Circle (C) or oval (O). Rest the mouse here to choose', 'c'],
    ['triangle', 'Triangle, right-angled triangle, diamond, pentagon, hexagon or octagon. Rest the mouse here to choose', ''], ['cloud', 'Revision cloud (K)', 'k'], null,
    ['line', 'Line (L)', 'l'], ['pline', 'Polyline (Shift+L): one line of several pieces, for pipe runs. Click point after point; Enter, double-click or right-click finishes it', ''], ['pipe', 'Pipe (I): click the corners of the centre line, the bends come by themselves. Rest the mouse here for size (DN), bends and label', 'i'],
    ['conv', 'Conveyor (U): click the start, then the end. Rest the mouse here for belt or screw, plan or side view, the width and the arrows', 'u'], ['arrow', 'Arrow (A)', 'a'], ['arc', 'Bent line / bow (B)', 'b'], ['free', 'Freehand line (P)', 'p'], null,
    ['text', 'Text (T)', 't'], ['call', 'Callout (N): a position number or a note with a leader. Click the object, then where the text goes. Rest the mouse here for the style', 'n'], null,
    ['dim', 'Dimension (D)', 'd'], ['measure', 'Measure a distance (M)', 'm'],
    ['xline', 'Construction line (X): endless helper lines. Rest the mouse here for line or cross, and to delete all of them', 'x'],
    ['snappt', 'Snap point (S): click to place a point that everything snaps to, for example the entry of a tank. Group it with the object (Ctrl+G); double-click it to give it a name', 's'], null,
    ['bgcut', 'Cut a piece out of a plan: drag a frame, the part becomes an image at real size', '']
  ];
  const HINTS = {
    select: 'Click a shape to select it. Drag to move. Double-click to type a label. Enter or E: edit its points.',
    node: 'Click a shape to see its points. Drag points (Shift + click or a frame: several). Click an edge: new point. Double-click a point: corner / curve. Delete removes points. Esc: done.',
    pan: 'Drag to move the view.',
    text: 'Click where the text should go.',
    call: 'Callout: click the object (the dot or the arrow goes there), then where the number or the note goes, or drag from one to the other. Guides: horizontal, vertical, straight on, 90°; Shift: 15° steps, Alt: no snapping. Then type: Enter keeps the number; in a note Enter is a new line, Esc or a click outside finishes it. Style: rest the mouse on the Callout button.',
    line: 'Click the start and then the end, or drag from one to the other. Hold Shift for 15° steps.',
    arrow: 'Click the start and then the end, or drag from one to the other. Hold Shift for 15° steps.',
    pline: 'Click point after point. Enter, double-click or right-click: finish. Backspace: last point back. Click the first point: closed shape. Shift: 15° steps, Alt: no snapping.',
    pipe: 'Pipe: click the corners of the centre line one after the other; every corner gets a bend. Enter, double-click or right-click: finish. Backspace: last point back. Shift: 15° steps, Alt: no snapping. Size and bends: rest the mouse on the pipe button.',
    arc: 'Click both ends (or drag from one to the other), then move the mouse to bend the line and click. Shift: 15° steps.',
    conv: 'Conveyor: click the start, then the end (or drag). After the first click type the length (Tab: the angle) and Enter. Shift: 15° steps, Alt: no snapping. Belt or screw, view, width, arrows: rest the mouse on the Conveyor button.',
    free: 'Hold the mouse button and draw. End where you started to get a closed shape that can be filled.',
    dim: 'Click the first point and the second point (or drag between them), then move the mouse to place the dimension line and click. Shift: 15\u00b0 steps.',
    measure: 'Drag from one point to another, or click both points. Hold Shift for 15\u00b0 steps. The measurement is not part of the drawing.',
    calibrate: 'Click the first end of a distance you know, then the second end.',
    brush: 'Click the object that should get this style. Esc: cancel.',
    brushpick: 'Click the object whose style you want to copy. Esc: cancel.', // round 38: Copy style with nothing selected
    realsize: 'Click both ends of a distance whose real length you know. You can zoom and move the view in between. Shift: 15° steps, Alt: no snapping, Esc: cancel.',
    scalef: 'Resize by a factor: click the point that stays put (it snaps), or press Enter for the middle of the selection. You can zoom and move the view in between. Alt: no snapping, Esc: cancel.', // round 60
    scalef2: 'Type the factor: 2 = double, 0.5 = half, 150 % (Backspace corrects). The selection follows as you type; Enter or a click applies it. Esc: cancel.',
    rotref: 'Rotate by reference: click the turning point (it snaps). You can zoom and move the view in between. Esc: cancel.', // round 59, step by step
    rotref1: 'Rotate by reference: click the reference point, the point that should turn (for example the end of a wall). Shift: 15° steps, Alt: no snapping, Esc: cancel.',
    rotref2: 'Move the mouse: the selection turns with it; click where the reference should point. Guides: horizontal, vertical, straight on, 90°; corners and ends of other objects snap. Shift: 15° steps, Alt: free, type an angle (anticlockwise) and Enter. Esc: cancel.',
    origin: 'Click the point that should become the zero point (X 0, Y 0). Points snap; Alt: no snapping, Esc: cancel.',
    crop: 'Drag the handles to crop the image. Drag the image to move the frame over it. Enter, Esc or a click outside ends cropping.',
    fcrop: 'Crop, free shape: click points around the part to keep, or hold the mouse button and draw; both mixed. Click the first point, Enter or right-click: crop. Backspace: last point back, Esc: cancel. Points snap; Shift: 15\u00b0 steps, Alt: no snapping.',
    keypick: 'Click the background of the image: that colour becomes see-through. Esc: cancel.',
    // round 42: Pick areas adds, Shift removes, a drag goes over many areas
    fillpick: 'Fill inside: click an enclosed area of the image to fill it, or hold the mouse button and drag over many areas. Shift + click or drag: empty them. Enter, Esc or a click beside the image: done.',
    fillall: 'Fill inside, All: every enclosed area is filled. Shift + click or drag over areas to leave them empty (then only the picked areas are filled). Enter, Esc or a click beside the image: done.',
    fillremove: 'Shift held: click or drag over filled areas to empty them. Let go of Shift to fill again.',
    bgcut: 'Drag a frame over a plan. That part becomes an image at real size.',
    cloud: 'Click one corner and then the opposite corner, or drag. Hold Shift for a square. Bump size: rest the mouse on the cloud button.',
    circle: 'Circle: click the centre, then a point on the circle, or drag from the centre. Or after the first click type the diameter and press Enter. Shift: an oval from the centre.',
    oval: 'Oval: click one corner and then the opposite corner, or drag. Hold Shift for a circle.',
    snappt: 'Click to place a snap point (it snaps to corners, ends, edges; Alt: freely). Esc keeps the new point selected: Shift + click the object and Ctrl+G to group them.',
    xline: 'Click the first point, then the second point: an endless construction line through both. After the first click type an angle and Enter. Shift: 15° steps, Alt: no snapping. Line or cross: rest the mouse on the tool button.',
    array: 'Array: set the numbers in the panel, the copies show at once. Enter or OK: make them, Esc: cancel. Wheel, middle mouse or Space: zoom and move the view.',
    exwin: 'Export window: click one corner and then the opposite corner, or drag. Points snap; Alt: no snapping. Wheel, middle mouse or Space: zoom and move the view. Esc: back to Export without a change.',
    arraypick: 'Click the centre of the circle. Points snap; Alt: no snapping, Esc: stop picking.',
    xcross: 'Click a point: a horizontal and a vertical construction line through it. Alt: no snapping. Line or cross: rest the mouse on the tool button.',
    // round 39 (trim.js); Shift swaps the hints of Cut and Extend with the tools
    cut: 'Cut: the piece under the mouse, up to the next crossings, shows red; click to remove it. Drag across several pieces to cut them all. A line, pipe or conveyor that crosses nothing goes whole. A pipe or conveyor is cut on its centre line; a crossing in a bend takes the whole bend. Shift: extend instead. Enter or Esc: done.',
    extend: 'Extend: point near the end of a line, pipe or conveyor; it grows to the next object in its direction (dashed; a pipe along its last straight piece, a conveyor along its axis). Click to extend it, or drag across several lines. Shift: cut instead. Enter or Esc: done.',
    offset: 'Offset: click the line, polyline, pipe, bent line, freehand line, shape or construction line you want a parallel copy of. A pipe is copied whole, centre line to centre line.',
    offsetside: 'Offset: type the distance (or delete it and move the mouse: the copy goes through the mouse), then click the side where the copy goes. Enter: on the side of the mouse. Esc: another object.'
  };
  // round 43: the bottom bar while the mouse rests on a middle grip
  const GRIP_HINT = 'Middle grip: drag it to move this piece sideways (Shift: both ends with the mouse), or click it once, then type the distance and press Enter.';
  // Two palettes (round 25, his wish): the shape palette for Line, Fill and Shadow (brighter), the text palette for
  // the Text colour and the line colour of pictures and plans (more contrast: text must be legible, and the thinnest
  // plan lines must stay visible on white). The same hue per colour in both, so a red line and red text belong
  // together. Each has 12 places and one own colour; a place changes only by right-clicking it ("Edit colour…").
  // Round 62: kept per drawing (core.js DT.palettes(), DT.doc.palettes); the standard is fixed (core.js DT.PALETTE_STD: his
  // own hex codes, made in OKLCH and checked with APCA: black, grey and white, then red, orange, yellow, green, cyan, blue,
  // purple, pink and brown). P.cur (the 12 places) and P.own (the own colour) read and write the open drawing's.
  const PALETTES = {
    shape: { name: 'shape palette', rows: 'Line, Fill and Shadow', def: DT.PALETTE_STD.shape },
    text: { name: 'text palette', rows: 'Text and the line colour of images and plans', def: DT.PALETTE_STD.text }
  };
  for (const id in PALETTES) {
    Object.defineProperty(PALETTES[id], 'cur', { get: function () { return DT.palettes()[id].places; },
      set: function (v) { DT.palettes()[id].places = v; } });
    Object.defineProperty(PALETTES[id], 'own', { get: function () { return DT.palettes()[id].own; },
      set: function (v) { DT.palettes()[id].own = v; } });
  }
  // which palette a colour row uses
  const PAL_OF = { stroke: 'shape', fill: 'shape', shadowColor: 'shape', textColor: 'text', tint: 'text', inFill: 'shape', hatchColor: 'shape' }; // inFill: Fill inside of pictures (round 35); hatchColor: round 53
  // round 58 (his real drawings: A0 at 1:400, labels about 1.5 mm, hairlines): the five width buttons from 0.1 mm (were 0.25 to
  // 3 mm; any other width is typed), the text heights from 0.7 mm (ISO 3098 and 1.0 / 1.2; were 1 to 20 mm)
  const WIDTHS = [0.1, 0.25, 0.5, 1, 2];
  const TEXT_HEIGHTS = [0.7, 1, 1.2, 1.4, 1.8, 2.5, 3.5, 5, 7, 10, 14, 20]; // mm, the height of a capital letter

  // Change the style (round 33: per tool). With objects selected it changes them, and each one's new style becomes the
  // memory of the tool that draws its kind (only that tool; DT.rememberStyle). With nothing selected it changes the
  // memory of the tool in use (or of the drawing tool used last). Only the text height is shared by all tools (round 33c).
  // A dimension's fill is the background behind its text, in the dimension tool's own memory.
  function apply(patch, commit) {
    const sel = DT.selected();
    if (sel.length) {
      for (const s of sel) DT.applyTo(s, patch);
      DT.rememberStyle(sel, patch);
      if ('textH' in patch) DT.style.textH = patch.textH; // shared, also when the selection does not take it
    } else {
      const st = DT.style;
      if (patch.shadow && !st.shadow) { st.shadowColor = DT.SHADOW_COLOR; st.shadowDist = DT.SHADOW_DIST; } // a new shadow: the standard one (round 21b)
      if (patch.hatch && !st.hatch) for (const k in DT.HATCH_STD) st[k] = DT.HATCH_STD[k]; // a new hatch: the standard settings (round 53)
      for (const k in patch) if (k in st) st[k] = patch[k];
    }
    if (commit === false) DT.refresh(); else DT.commit();
  }

  // ---------- build the bars ----------
  const toolbar = $('toolbar');
  for (const t of TOOLS) {
    if (!t) { toolbar.appendChild(document.createElement('hr')); continue; }
    const b = document.createElement('button');
    b.dataset.tool = t[0]; b.title = t[1]; b.innerHTML = TOOL_ICON[t[0]] ? svg(TOOL_ICON[t[0]], 20, 20) : svg(ICON[t[0]]);
    b.onclick = function () { DT.setTool(b.dataset.tool); }; // the Rectangle and polygon buttons change their tool (round 34)
    toolbar.appendChild(b);
  }

  function addBtn(parent, html, title, data, onclick) {
    const b = document.createElement('button');
    b.innerHTML = html; b.title = title; b.dataset.v = data; b.onclick = onclick;
    parent.appendChild(b);
    return b;
  }
  WIDTHS.forEach(function (w, i) { // round 47: the sample is a bar the browser centres on whole screen pixels (css .wline)
    addBtn($('widthBtns'), '<span class="wline" style="height:' + [1, 2, 3, 4, 6][i] + 'px"></span>', w + ' mm', w, function () { apply({ strokeWidth: w, autoW: false }); });
  });
  [['solid', ''], ['dash', '4 2'], ['dot', '2 2']].forEach(function (d) {
    addBtn($('dashBtns'), svg('<path stroke-width="2" stroke-linecap="butt" stroke-dasharray="' + d[1] + '" d="M1 8h14"/>', 16), d[0], d[0], function () { apply({ dash: d[0] }); });
  });
  // Ends (round 33: four buttons, the arrowhead at the start new; it mirrors the one at the end)
  addBtn($('endBtns'), svg('<path d="M2.5 8.5h11"/>', 16), 'No arrowheads', 'none', function () { apply({ arrowStart: false, arrowEnd: false }); });
  addBtn($('endBtns'), svg('<path d="M2.5 8.5h11M2.5 8.5l3-3M2.5 8.5l3 3"/>', 16), 'Arrowhead at the start', 'start', function () { apply({ arrowStart: true, arrowEnd: false }); });
  addBtn($('endBtns'), svg('<path d="M2.5 8.5h11M13.5 8.5l-3-3M13.5 8.5l-3 3"/>', 16), 'Arrowhead at the end', 'end', function () { apply({ arrowStart: false, arrowEnd: true }); });
  addBtn($('endBtns'), svg('<path d="M2.5 8.5h11M13.5 8.5l-3-3M13.5 8.5l-3 3M2.5 8.5l3-3M2.5 8.5l3 3"/>', 16), 'Arrowheads at both ends', 'both', function () { apply({ arrowStart: true, arrowEnd: true }); });
  // keep proportions: a chain link, so it is not mistaken for the padlock of Lock next to it (round 17c)
  // icons inside the corner radius and angle fields, as in Figma
  $('geoRLabel').innerHTML = svg('<path d="M2.5 11.5V6.5a4 4 0 0 1 4-4h5"/>', 13, 13);
  // opacity (round 27b, his wish "like Figma"): a rounded square, its lower right half see-through (a dot pattern)
  document.querySelectorAll('.opk').forEach(function (k) { k.innerHTML = svg('<rect x="1.5" y="1.5" width="10" height="10" rx="2"/><g fill="currentColor" stroke="none"><rect x="9" y="3" width="1" height="1"/><rect x="8" y="4" width="1" height="1"/><rect x="7" y="5" width="1" height="1"/><rect x="9" y="5" width="1" height="1"/><rect x="6" y="6" width="1" height="1"/><rect x="8" y="6" width="1" height="1"/><rect x="5" y="7" width="1" height="1"/><rect x="7" y="7" width="1" height="1"/><rect x="9" y="7" width="1" height="1"/><rect x="4" y="8" width="1" height="1"/><rect x="6" y="8" width="1" height="1"/><rect x="8" y="8" width="1" height="1"/><rect x="3" y="9" width="1" height="1"/><rect x="5" y="9" width="1" height="1"/><rect x="7" y="9" width="1" height="1"/><rect x="9" y="9" width="1" height="1"/></g>', 13, 13); });
  $('geoALabel').innerHTML = svg('<path d="M1.5 10.5h10M1.5 10.5l7-8"/><path d="M6.5 10.5a5 5 0 0 0-1.5-3.6"/>', 13, 13);
  $('btnLock').innerHTML = svg('<path d="M6.5 9.5l3-3"/><path d="M7.5 4.5l1-1a2.5 2.5 0 0 1 3.5 3.5l-1 1"/><path d="M8.5 11.5l-1 1a2.5 2.5 0 0 1-3.5-3.5l1-1"/>', 16);

  // the own colour of one palette, in all its rows (round 62: of the open drawing; a change marks it unsaved, no undo step)
  function setCustom(id, c) {
    const P = PALETTES[id];
    c = c.toLowerCase();
    if (P.own !== c) { P.own = c; DT.dirty = true; }
    paintPalette();
  }
  // the 12 places and the own colour in every colour row of their palette (shapes already drawn keep their colours).
  // Round 62: the palettes belong to the open drawing, so refresh() calls this too: another tab, a new or opened drawing,
  // a restored backup show their own palettes. Only repainted when something changed.
  function placeTip(id, c) { return c + '. Right-click to change this place of the ' + PALETTES[id].name + '.'; }
  let shownPal = '';
  function paintPalette() {
    const sig = JSON.stringify(DT.palettes());
    if (sig === shownPal) return;
    shownPal = sig;
    document.querySelectorAll('.sw button.place').forEach(function (b) {
      const id = b.parentNode.dataset.pal, c = PALETTES[id].cur[+b.dataset.i];
      b.dataset.v = c; b.style.setProperty('--c', c); b.title = placeTip(id, c);
    });
    document.querySelectorAll('.sw button.custom').forEach(function (b) { const c = PALETTES[b.parentNode.dataset.pal].own; b.dataset.v = c; b.style.setProperty('--c', c); });
  }
  function showPalette() { paintPalette(); DT.refresh(); }
  // Right-click on a swatch: "Edit colour…" for one of the 12 places (opens the colour picker for it), and
  // "Reset to default colours" of that row's palette (asks first). The own colour keeps its own picker.
  // Round 48: the app's own colour picker (colorpick.js) instead of the browser's; the place changes live in every row of
  // its palette, a click outside or Enter keeps it, Esc brings the old colour back. Drawn objects keep their colours.
  // Round 62: both change the open drawing's palette only and mark it unsaved (Esc: as it was).
  DT.colorPicker.eyeIcon = svg(ICON.picker, 16);
  function editPlace(id, i, rect) {
    const P = PALETTES[id], was = P.cur[i], dirty = DT.dirty;
    DT.colorPicker.open({ rect: rect, value: was, title: 'Place ' + (i + 1) + ' of the ' + P.name,
      live: function (c) { P.cur[i] = c; showPalette(); },
      done: function (c) { P.cur[i] = c; if (c !== was) DT.dirty = true; showPalette(); },
      cancel: function () { P.cur[i] = was; DT.dirty = dirty; showPalette(); } });
  }
  function swatchMenu(e, b) {
    e.preventDefault();
    const r = b.getBoundingClientRect(); // before the menu closes: the picker opens at the square
    closePops();
    const i = b.classList.contains('place') ? +b.dataset.i : -1, id = b.parentNode.dataset.pal, P = PALETTES[id];
    menu(e.clientX, e.clientY, [
      ['Edit colour…', '', i >= 0, function () { editPlace(id, i, r); }],
      ['Reset to default colours', '', P.cur.join() !== P.def.join(), function () {
        $('palResetName').textContent = P.name;
        $('palResetRows').textContent = P.rows;
        openDialog($('dlgPalReset')).then(function (r) { if (r === 'ok') { P.cur = P.def.slice(); DT.dirty = true; showPalette(); } });
      }]
    ]);
  }

  // round 45 (his wish): a short pop of the colour square that was just picked; only on a real pick, never when a
  // redraw or a new selection marks a square (mark() only toggles .active)
  function popSwatch(b) {
    b.classList.remove('picked');
    void b.offsetWidth; // restart the animation when the same square is picked again
    b.classList.add('picked');
    clearTimeout(b.popT);
    b.popT = setTimeout(function () { b.classList.remove('picked'); }, 300); // the animation takes 0.22 s
  }
  // the colour a row shows now: of the first selected object that has it, else of the tool's memory (as refresh marks it)
  function rowColour(key) {
    for (const x of DT.selected()) { const v = DT.drawnStyle(x, key); if (v !== undefined) return v; }
    return DT.style[key];
  }
  // Round 48: the colour wheel of a row opens the app's own colour picker. It starts at the row's colour (the own colour
  // when the row shows none or no colour); every change is live, a click outside or Enter keeps it as the row's own
  // colour in one undo step, Esc brings back the colour of every selected object and of the tool's memory from before.
  function ownPicker(box, key, own, wheel, late) {
    const id = PAL_OF[key], P = PALETTES[id], sel = DT.selected();
    const cur = String(rowColour(key) || '').toLowerCase(), startC = /^#[0-9a-f]{6}$/.test(cur) ? cur : P.own;
    const was = { own: P.own, last: box.last, objs: sel.map(function (x) { return [x, Object.prototype.hasOwnProperty.call(x, key), x[key]]; }), mems: {}, dirty: DT.dirty }; // dirty: round 61 (a memory change marks the drawing unsaved)
    const keepMem = function (t) { if (t && !was.mems[t]) was.mems[t] = Object.assign({}, DT.toolStyle(t)); };
    sel.forEach(function (x) { keepMem(DT.styleToolOf(x)); });
    if (!sel.length) keepMem(DT.styleTool());
    const rowName = { stroke: 'Line', fill: 'Fill', textColor: 'Text', shadowColor: 'Shadow', tint: 'Line colour', inFill: 'Fill inside', hatchColor: 'Hatch' }[key] || '';
    const set = function (c, commit) { box.last = own; setCustom(id, c); const p = {}; p[key] = c; apply(p, commit); };
    DT.colorPicker.open({ anchor: wheel, value: startC, late: late, title: 'Own colour' + (rowName ? ' \u00b7 ' + rowName : ''),
      live: function (c) { set(c, false); },
      done: function (c) {
        set(c, true); // one undo step (round 62: the own colour is kept in the drawing, not on the PC)
        popSwatch(own);
      },
      cancel: function () {
        setCustom(id, was.own); box.last = was.last;
        was.objs.forEach(function (o) { if (o[1]) o[0][key] = o[2]; else delete o[0][key]; });
        for (const t in was.mems) { const m = DT.toolStyle(t); for (const k in was.mems[t]) if (m[k] !== was.mems[t][k]) m[k] = was.mems[t][k]; }
        DT.dirty = was.dirty; // Esc: nothing changed, so not unsaved because of the live colour (round 61)
        DT.refresh();
      } });
  }
  // A row of colour buttons: optional "none", the 12 places of its palette (PAL_OF), the own colour and its picker.
  // noneTitle: the tip of "none"; late: the picker applies its colour only when a drag in it ends (a plan is
  // drawn again for every colour, so not while the handle is still moving)
  function buildSwatches(box, key, allowNone, onPick, noneTitle, late) {
    const id = PAL_OF[key], P = PALETTES[id];
    box.dataset.pal = id;
    const mk = function (c) {
      const b = document.createElement('button');
      b.dataset.v = c;
      if (c === 'none') { // round 27f: the sign for "none" (a circle with a slash) on an empty swatch, 1 px lines on the 18 px inside
        b.className = 'none'; b.title = noneTitle || (key === 'fill' ? 'No fill' : 'No line');
        b.innerHTML = svg('<circle cx="9" cy="9" r="5.5"/><path d="M5.2 12.8l7.6-7.6"/>', 18, 18);
      } else { b.style.setProperty('--c', c); b.title = c; } // round 45: the colour is the square's background in CSS (.sw button)
      b.onclick = function () { box.last = b; const p = {}; p[key] = b.dataset.v; apply(p); popSwatch(b); if (onPick) onPick(); };
      b.oncontextmenu = function (e) { swatchMenu(e, b); };
      box.appendChild(b);
      return b;
    };
    if (allowNone) mk('none');
    P.cur.forEach(function (c, i) { const b = mk(c); b.classList.add('place'); b.dataset.i = i; b.title = placeTip(id, c); });
    const own = mk(P.own);
    own.classList.add('custom');
    own.title = 'Your own colour of the ' + P.name + '. Change it with the colour wheel next to it.';
    const wheel = document.createElement('button');
    wheel.className = 'wheel';
    wheel.title = 'Choose any colour: it becomes your own colour (the square before the wheel) and is used at once';
    wheel.onclick = function () {
      if (DT.colorPicker.skipClick(wheel)) return; // this click closed its open picker
      ownPicker(box, key, own, wheel, late);
    };
    box.appendChild(wheel);
  }
  buildSwatches($('strokeSw'), 'stroke', true);
  buildSwatches($('fillSw'), 'fill', true);

  // Small menus that open under their button on a click and close on a click elsewhere.
  const POPS = [];
  function closePops() { for (const p of POPS) p[1].classList.remove('open'); DT.preview.clear(); } // round 55: a preview goes with its menu
  // anchor: what the menu lines up with (default the button)
  function popup(btn, pop, anchor) {
    POPS.push([btn, pop]);
    btn.onclick = function () {
      const open = !pop.classList.contains('open');
      closePops();
      if (!open) return;
      hpCloseAll(); // round 49: never a hover panel and a click menu on top of each other
      pop.classList.add('open');
      const r = (anchor || btn).getBoundingClientRect();
      pop.style.left = Math.max(4, Math.min(r.left, window.innerWidth - pop.offsetWidth - 4)) + 'px';
      pop.style.top = r.bottom + 4 + 'px';
      // a long menu on a low window scrolls instead of running off the bottom (round 35: the menus of pictures grew)
      pop.style.maxHeight = Math.max(160, window.innerHeight - r.bottom - 12) + 'px';
      pop.style.overflowY = pop.scrollHeight > pop.clientHeight + 1 ? 'auto' : '';
    };
  }
  document.addEventListener('mousedown', function (e) {
    for (const p of POPS) {
      if (p[1].contains(e.target) || p[0].contains(e.target) || DT.colorPicker.contains(e.target)) continue; // round 48: the colour picker belongs to the menu it was opened from
      if (p[1].id === 'fillPop' && DT.tool === 'fillpick' && e.target === DT.canvas) continue; // round 42: open while picking areas
      p[1].classList.remove('open');
    }
  });

  // ---------- hover panels: only one at a time (round 49, his wish: quick sweeps opened several that overlapped) ----------
  // Every panel that opens on hover (the nine next to the left toolbar and Crop) is registered here with hoverPanel().
  // - Nothing open: a panel opens only where the mouse rests, HOVER_REST ms on its button; a quick sweep opens nothing.
  // - A panel open (also while it waits to close): the next button switches at once, the other panel closes at once.
  //   Except when the mouse is on its way to the open panel (a "safe triangle" from where it was to the panel's near
  //   edge) and only crosses a neighbouring button: then the open panel stays; resting on that button (HOVER_AIM ms) or
  //   moving another way switches after all.
  // - Leaving the button and the panel closes it after HOVER_CLOSE ms (as before); a click never closes it (round 37e).
  // - Opening one closes the click menus too (never two menus on top of each other), and a click menu that opens closes
  //   the hover panels. While the colour picker (round 48) is open no hover panel opens.
  const HOVER_REST = 150, HOVER_CLOSE = 350, HOVER_AIM = 150, AIM_TOL = 24;
  const HP = []; // { btn, pop, set(on), can(), shown, inBtn, inPop, closeT }
  let hpWant = null, hpWantT = 0; // the panel waiting to open (rest) or to take over (aim)
  const trail = []; // the last mouse points, for the safe triangle
  function track(e) { // mouseover comes before mouseenter, mousemove after it: both, so the check sees the point it is made at
    const l = trail[trail.length - 1];
    if (l && l.x === e.clientX && l.y === e.clientY) return;
    trail.push({ x: e.clientX, y: e.clientY, t: performance.now() });
    if (trail.length > 12) trail.shift();
  }
  document.addEventListener('mousemove', track, true);
  document.addEventListener('mouseover', track, true);
  function hpShown() { return HP.filter(function (P) { return P.shown; }); }
  function hpHide(P) { clearTimeout(P.closeT); if (!P.shown) return; P.shown = false; P.set(false); }
  function hpShow(P) {
    clearTimeout(hpWantT); hpWant = null;
    for (const Q of HP) if (Q !== P) hpHide(Q);
    clearTimeout(P.closeT);
    if (P.shown) return;
    closePops();
    P.shown = true; P.set(true);
  }
  function hpCloseAll() { clearTimeout(hpWantT); hpWant = null; for (const P of HP) hpHide(P); }
  // true while the mouse moves towards the open panel S: inside the triangle from a point it was at a moment ago to S's near edge
  function aimingAt(S) {
    const c = trail[trail.length - 1];
    if (!c) return false;
    const r = S.pop.getBoundingClientRect();
    if (c.x >= r.left && c.x <= r.right && c.y >= r.top && c.y <= r.bottom) return true;
    let p = null; // where the mouse was a few pixels ago; the point it rested at before this movement counts too
    for (let i = trail.length - 2; i >= 0; i--) {
      const q = trail[i];
      if (Math.hypot(c.x - q.x, c.y - q.y) >= 6) { p = q; break; }
      if (trail[i + 1].t - q.t > 300 || c.t - q.t > 1000) break;
    }
    if (!p) return false; // not moving
    let a, b; // the edge of the panel that faces the mouse, a little longer at both ends
    if (c.x < r.left) { a = { x: r.left, y: r.top - AIM_TOL }; b = { x: r.left, y: r.bottom + AIM_TOL }; }
    else if (c.x > r.right) { a = { x: r.right, y: r.top - AIM_TOL }; b = { x: r.right, y: r.bottom + AIM_TOL }; }
    else if (c.y < r.top) { a = { x: r.left - AIM_TOL, y: r.top }; b = { x: r.right + AIM_TOL, y: r.top }; }
    else { a = { x: r.left - AIM_TOL, y: r.bottom }; b = { x: r.right + AIM_TOL, y: r.bottom }; }
    const side = function (u, v, w) { return (v.x - u.x) * (w.y - u.y) - (v.y - u.y) * (w.x - u.x); };
    const d1 = side(p, a, c), d2 = side(a, b, c), d3 = side(b, p, c);
    return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
  }
  // the mouse is on P's button and P is not open: open it now, after a rest, or (aiming at the open one) later
  function hpConsider(P) {
    if (P.shown || (P.can && !P.can()) || DT.colorPicker.isOpen()) return;
    const S = hpShown()[0];
    clearTimeout(hpWantT);
    hpWant = P;
    if (!S) { hpWantT = setTimeout(function () { if (hpWant === P && P.inBtn) hpShow(P); }, HOVER_REST); return; }
    if (!aimingAt(S)) return hpShow(P);
    clearTimeout(S.closeT); // on its way there: the open panel waits
    hpWantT = setTimeout(function () { if (hpWant === P && P.inBtn) hpShow(P); }, HOVER_AIM);
  }
  function hoverPanel(btn, pop, set, can) {
    const P = { btn: btn, pop: pop, set: set, can: can, shown: false, inBtn: false, inPop: false, closeT: 0 };
    HP.push(P);
    const left = function () {
      if (P.inBtn || P.inPop) return;
      if (hpWant === P) {
        clearTimeout(hpWantT); hpWant = null;
        const S = hpShown()[0]; // it was crossed on the way to the open panel: that one waits to close as usual
        if (S && !S.inBtn && !S.inPop) { clearTimeout(S.closeT); S.closeT = setTimeout(function () { hpHide(S); }, HOVER_CLOSE); }
      }
      if (P.shown) { clearTimeout(P.closeT); P.closeT = setTimeout(function () { hpHide(P); }, HOVER_CLOSE); }
    };
    btn.addEventListener('mouseenter', function () { P.inBtn = true; clearTimeout(P.closeT); hpConsider(P); });
    btn.addEventListener('mousemove', function () { // crossing it on the way to the open panel: switch once it turns away or rests
      const S = hpShown()[0];
      if (hpWant !== P || !S) return;
      if (!aimingAt(S)) return hpShow(P);
      clearTimeout(hpWantT);
      hpWantT = setTimeout(function () { if (hpWant === P && P.inBtn) hpShow(P); }, HOVER_AIM);
    });
    btn.addEventListener('mouseleave', function () { P.inBtn = false; left(); });
    pop.addEventListener('mouseenter', function () { P.inPop = true; clearTimeout(P.closeT); });
    pop.addEventListener('mouseleave', function () { P.inPop = false; left(); });
    return P;
  }
  function hoverPanelsOpen(all) { // for tests (DT.ui.hoverPanels): the open ones, or (all) the state of every one
    if (all) return HP.map(function (P) { return { pop: P.pop.id, shown: P.shown, inBtn: P.inBtn, inPop: P.inPop, want: hpWant === P }; });
    return hpShown().map(function (P) { return P.pop.id; });
  }

  // text menu under the "A" button: bold, alignment (text blocks and labels), text colour.
  // Bold, Italic, Underline: three on / off tiles (round 46), each toggles on its own; Align / Vertical: switches (pick one)
  const textPop = $('textPop');
  // Round 56 (his report: on a pipe label Bold / Italic / Underline went on but never off again): the menu shows and a
  // click reads the SAME object, the first selected one with text that takes the setting (textOwner). Before, the tiles
  // showed the first object with text but the click looked for one with typed text; a pipe's label ("DN250") is not
  // typed text, so the click read the style for the next object (off) and set "on" every time. Same for boxes without
  // a label, dimensions without own text, and a pipe selected together with a text.
  function hasText(x) { return x.type === 'box' || x.type === 'text' || x.type === 'dim' || x.type === 'conv' || x.type === 'call' || (x.type === 'poly' && (x.closed || !!x.pipe)); } // a pipe's label (round 31), a conveyor's (round 50)
  function textOwner(k, sel) {
    return (sel || DT.selected()).find(function (x) { return hasText(x) && DT.accepts(x, k); }) || null;
  }
  function textOn(k, sel) { // is Bold / Italic / Underline on, as the menu shows it (and a click turns it to the opposite)
    const s = textOwner(k, sel);
    return !!(s ? DT.drawnStyle(s, k) : DT.style[k]);
  }
  DT.textOwner = textOwner; // for tests
  [['bold', 'B', 'Bold'], ['italic', '<i>I</i>', 'Italic'], ['underline', '<u>U</u>', 'Underline']].forEach(function (f) {
    addBtn($('textFmtBtns'), f[1], f[2], f[0], function () {
      const p = {};
      p[f[0]] = !textOn(f[0]);
      apply(p);
    }).classList.add('fmt');
  });
  [['left', 'alignL', 'Align text left'], ['center', 'alignC', 'Centre text'], ['right', 'alignR', 'Align text right']].forEach(function (a) {
    addBtn($('textAlignBtns'), svg(ICON[a[1]], 16), a[2], a[0], function () { apply({ align: a[0] }); });
  });
  [['top', 'alignT', 'Text at the top of the shape'], ['middle', 'alignM', 'Text in the middle of the shape'], ['bottom', 'alignB', 'Text at the bottom of the shape']].forEach(function (a) {
    addBtn($('textVBtns'), svg(ICON[a[1]], 16), a[2], a[0], function () { apply({ valign: a[0] }); });
  });
  buildSwatches($('textSw'), 'textColor', false, function () { textPop.classList.remove('open'); });
  popup($('btnTextColor'), textPop);
  // round 27d: an A on the 16 px grid with 1 px lines, centred (axis x = 8) over a bar of the text colour
  $('textColorA').innerHTML = svg('<path d="M3.5 10.5L8 1.5l4.5 9M5 7.5h6"/><rect class="tcBar" x="2.5" y="12.5" width="11" height="3" rx=".5"/>', 16);

  // ---------- arrange: group, align, combine ----------
  [['btnToFront', 'toFront', function () { DT.order(true); }], ['btnForward', 'forward', function () { DT.orderStep(true); }],
    ['btnBackward', 'backward', function () { DT.orderStep(false); }], ['btnToBack', 'toBack', function () { DT.order(false); }],
    ['btnMirrorH', 'mirrorH', function () { DT.mirror(true); }], ['btnMirrorV', 'mirrorV', function () { DT.mirror(false); }]].forEach(function (b) {
    $(b[0]).innerHTML = svg(ICON[b[1]], 16);
    $(b[0]).onclick = b[2];
  });
  $('btnPin').innerHTML = svg(ICON.pin, 16) + 'Lock';
  $('btnPin').classList.add('ico');
  $('btnPin').onclick = function () { DT.toggleLock(); };
  $('btnGroup').innerHTML = svg(ICON.group, 16);
  $('btnUngroup').innerHTML = svg(ICON.ungroup, 16);
  $('btnAlign').innerHTML = svg(ICON.left, 16);
  $('btnCombine').innerHTML = svg(ICON.unite, 16);
  $('btnGroup').onclick = function () { DT.groupSel(); };
  $('btnArray').innerHTML = svg(ICON.array, 16);
  $('btnArray').onclick = function () { DT.array.start(); }; // round 22 (array.js)
  // Modify (round 39b, his wish: these change the drawing, they belong in the style bar next to Arrange, not with the drawing
  // tools; each its own button): Cut, Extend, Offset. They need no selection, so the group is never greyed. A second click
  // on the button in use goes back to Select (like Crop and Rotate by reference).
  for (const t of ['cut', 'extend', 'offset']) {
    const b = $('btn' + t[0].toUpperCase() + t.slice(1));
    b.innerHTML = svg(ICON[t], 16);
    b.onclick = function () { DT.setTool(DT.tool === t ? 'select' : t); };
  }
  $('btnUngroup').onclick = function () { DT.ungroupSel(); };
  [['left', 'Align left edges'], ['center', 'Align centres (horizontally)'], ['right', 'Align right edges'],
    ['top', 'Align top edges'], ['middle', 'Align middles (vertically)'], ['bottom', 'Align bottom edges']].forEach(function (a) {
    DT.preview.attach(addBtn($('alignBtns'), svg(ICON[a[0]], 16), a[1], a[0], function () { DT.align(a[0]); }), 'align', a[0]); // round 55: the result shows while the mouse rests on it
  });
  DT.preview.attach(addBtn($('distBtns'), svg(ICON.distx, 16), 'Same gaps from left to right (three or more shapes)', 'x', function () { DT.distribute('x'); }), 'distribute', 'x');
  DT.preview.attach(addBtn($('distBtns'), svg(ICON.disty, 16), 'Same gaps from top to bottom (three or more shapes)', 'y', function () { DT.distribute('y'); }), 'distribute', 'y');
  popup($('btnAlign'), $('alignPop'));
  [['unite', 'Unite', 'Merge into one shape'],
    ['minus', 'Minus front', 'Cut the front shapes out of the back one'],
    ['intersect', 'Intersect', 'Keep only where all shapes overlap'],
    ['exclude', 'Exclude', 'Remove where the shapes overlap'],
    ['divide', 'Divide', 'Split into separate pieces at every overlap']].forEach(function (c) {
    DT.preview.attach(addBtn($('combineBtns'), svg(ICON[c[0]], 20) + '<div><b>' + c[1] + '</b><span>' + c[2] + '</span></div>', c[2], c[0], function () {
      $('combinePop').classList.remove('open');
      DT.combine(c[0]);
    }), 'combine', c[0]);
  });
  $('combineBtns').appendChild(document.createElement('hr'));
  DT.preview.attach(addBtn($('combineBtns'), svg(ICON.join, 20) + '<div><b>Join lines</b><span>Make one line of lines whose ends touch (J)</span></div>', 'Lines, arrows, bent lines and polylines whose ends touch become one polyline', 'join', function () {
    $('combinePop').classList.remove('open');
    DT.joinLines();
  }), 'joinLines');
  popup($('btnCombine'), $('combinePop'));

  // ---------- plans: import (fade, colours, crop and remove like pictures) ----------
  $('btnImport').onclick = function () { DT.io.importPlan(); };
  $('btnPlanTwo').onclick = function () { $('dlgPlanScale').close('two'); };

  // ---------- snapping and grid ----------
  $('btnSnap').innerHTML = svg(ICON.snap, 16) + 'Snap';
  $('btnGrid').innerHTML = svg(ICON.grid, 16) + 'Grid';
  $('btnSnap').onclick = function () { DT.setSnap(!DT.snapOn); };
  $('btnGrid').onclick = function () { DT.doc.grid.show = !DT.doc.grid.show; DT.dirty = true; DT.refresh(); };
  $('btnAxes').innerHTML = svg(ICON.axes, 16) + 'Axes';
  $('btnAxes').onclick = function () { DT.setAxes(!DT.axesOn); };
  $('btnOrigin').innerHTML = svg(ICON.origin, 16);
  $('btnOrigin').onclick = function () { if (DT.tool === 'origin') DT.setTool('select'); else DT.startOrigin(); };
  $('gridSize').onchange = function () { // typing a spacing also shows the grid
    const v = DT.parseLen(this.value);
    if (v > 0) { DT.doc.grid.size = v * DT.doc.mmPerUnit; DT.doc.grid.show = true; DT.dirty = true; }
    DT.refresh();
  };

  // ---------- style and size fields ----------
  $('widthIn').onchange = function () {
    const v = DT.parseNum(this.value);
    if (v > 0) apply({ strokeWidth: Math.min(20, Math.max(0.05, Math.round(v * 100) / 100)), autoW: false }); else DT.refresh(); // round 43b: 2 decimals
  };
  // opacity fields in % (round 27, they were sliders): typed, or stepped with Up / Down (1 %, round 41) and the wheel (5 %); stored 0.1 to 1
  const pctOf = function (t) { return DT.calc(String(t).replace(/%/g, ''), function (u) { return u ? NaN : 1; }); };
  function opacityTyped(el) {
    const v = typed(el, DT.parseNum(el.dataset.now), pctOf);
    if (!isFinite(v)) return NaN;
    const p = Math.min(100, Math.max(10, Math.round(v))); // whole per cent only (round 37b, his wish)
    el.value = el.dataset.now = String(p); // shows what counts (150 = 100); the next "+5" adds to it. The % is the unit after it (round 37b)
    return p / 100;
  }
  $('fillOpacity').onchange = function () {
    const v = opacityTyped(this);
    if (!isNaN(v)) apply({ fillOpacity: v }); else DT.refresh();
  };
  $('lineOpacity').onchange = function () { // round 54: the line opacity, exactly like the fill's
    const v = opacityTyped(this);
    if (!isNaN(v)) apply({ strokeOpacity: v }); else DT.refresh();
  };
  // Hover panels of the left toolbar in one step (round 29, his report: after picking a bump size he still had to click the
  // cloud tool before he could draw). Picking an option with no matching object selected also takes the tool, so the next
  // click or drag on the canvas draws with it. With matching objects selected the option changes them and the tool stays
  // (Select), so several options can be tried on the same object; the next ones get the option as well.
  function panelTool(tool, matching) {
    if (!matching && DT.tool !== tool) DT.setTool(tool);
  }

  // ---------- freehand options: a small panel next to the freehand tool ----------
  // It shows only while the mouse rests on the tool button or on the panel itself (the user found a
  // panel that stays open distracting). With a freehand line selected it shows and changes that line.
  const freePop = $('freePop'), freeBtn = document.querySelector('#toolbar [data-tool=free]');
  let freeHover = false;
  hoverPanel(freeBtn, freePop, function (on) { freeHover = on; refreshFreePop(); }); // round 49: one at a time

  // example stroke with mouse shake, drawn as it was drawn (grey) and smoothed (dark)
  const SAMPLE = (function () {
    const pts = [];
    let seed = 7;
    for (let i = 0; i <= 90; i++) {
      seed = (seed * 16807) % 2147483647;
      pts.push([5 + i * 1.55, 22 + Math.sin(i / 11) * 11 + (seed / 2147483647 - 0.5) * 5]);
    }
    return pts;
  })();
  function drawSmoothPreview(strength) {
    const c = $('smoothPreview'), cx = c.getContext('2d'), dpr = window.devicePixelRatio || 1;
    if (c.width !== 150 * dpr) { c.width = 150 * dpr; c.height = 44 * dpr; }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, 150, 44);
    const line = function (pts, color, w) {
      cx.beginPath();
      pts.forEach(function (p, i) { if (i) cx.lineTo(p[0], p[1]); else cx.moveTo(p[0], p[1]); });
      cx.strokeStyle = color; cx.lineWidth = w; cx.lineJoin = cx.lineCap = 'round'; cx.stroke();
    };
    line(SAMPLE, '#d1d5db', 1.2);
    line(DT.smoothPts(SAMPLE, strength, 1.5, false), '#111827', 1.8);
  }
  function refreshFreePop() {
    const selFree = DT.selected().filter(function (x) { return x.type === 'free'; });
    const show = freeHover;
    freePop.classList.toggle('open', show);
    if (!show) return;
    const r = freeBtn.getBoundingClientRect();
    freePop.style.left = r.right + 10 + 'px';
    freePop.style.top = Math.max(4, Math.min(r.top - 8, window.innerHeight - freePop.offsetHeight - 4)) + 'px'; // stay inside the window
    const v = selFree.length ? selFree[0].smooth || 0 : DT.toolStyle('free').smooth;
    setVal($('smoothIn'), v);
    $('smoothVal').textContent = v;
    drawSmoothPreview(v);
  }
  $('smoothIn').oninput = function () {
    const v = parseFloat(this.value);
    $('smoothVal').textContent = v;
    drawSmoothPreview(v);
    panelTool('free', freeSel());
    apply({ smooth: v }, false);
  };
  $('smoothIn').onchange = function () { panelTool('free', freeSel()); apply({ smooth: parseFloat(this.value) }); this.blur(); };
  function freeSel() { return DT.selected().some(function (x) { return x.type === 'free'; }); }

  // ---------- dimension options: decimal places, in a panel next to the dimension tool ----------
  // Like the freehand panel: shows while the mouse rests on the tool button or the panel; with
  // dimensions selected it shows and changes them, otherwise it sets the next dimensions.
  const dimPop = $('dimPop'), dimBtn = document.querySelector('#toolbar [data-tool=dim]');
  let dimHover = false;
  hoverPanel(dimBtn, dimPop, function (on) { dimHover = on; refreshDimPop(); });
  [['auto', 'Auto', 'As many places as needed (at most 3 in m, 2 in cm, 1 in mm)'], ['0', '0', 'No decimal places'],
    ['1', '1', 'One decimal place'], ['2', '2', 'Two decimal places'], ['3', '3', 'Three decimal places']].forEach(function (d) {
    addBtn($('decBtns'), d[1], d[2], d[0], function () {
      panelTool('dim', DT.selected().some(function (x) { return x.type === 'dim'; }));
      apply({ decimals: d[0] === 'auto' ? null : +d[0] });
    });
  });
  // round 66: the dimensions' arrowheads, the same three as the Arrow tool's and the callout notes'
  [['filled', 'Filled', 'A filled triangle', '<path d="M1.5 8.5h9"/><path d="M14.5 8.5L9.5 6v5z" fill="currentColor"/>'],
    ['open', 'Open', 'An open V, like a hand-drawn arrow', '<path d="M1.5 8.5h12.5M10.5 5l3.5 3.5-3.5 3.5"/>'],
    ['dot', 'Dot', 'A round dot on the end point', '<path d="M1.5 8.5h10"/><circle cx="12" cy="8.5" r="2.5" fill="currentColor"/>']].forEach(function (d) {
    addBtn($('dimHeadBtns'), svg(d[3], 22) + '<span>' + d[1] + '</span>', 'The arrowheads of the dimension: ' + d[2].toLowerCase(), d[0], function () {
      panelTool('dim', DT.selected().some(function (x) { return x.type === 'dim'; }));
      apply({ arrowType: d[0] });
    });
  });
  function refreshDimPop() {
    dimPop.classList.toggle('open', dimHover);
    if (!dimHover) return;
    const r = dimBtn.getBoundingClientRect();
    dimPop.style.left = r.right + 10 + 'px';
    dimPop.style.top = Math.max(4, Math.min(r.top - 8, window.innerHeight - dimPop.offsetHeight - 4)) + 'px';
    const dims = DT.selected().filter(function (x) { return x.type === 'dim'; });
    const v = dims.length ? dims[0].decimals : DT.toolStyle('dim').decimals, auto = !(v >= 0 && v !== null);
    mark($('decBtns'), auto ? 'auto' : v);
    mark($('dimHeadBtns'), dims.length ? dims[0].arrowType || 'filled' : DT.toolStyle('dim').arrowType || 'filled');
    $('decVal').textContent = auto ? 'auto' : v;
    $('decExample').textContent = (dims.length ? 'Selected: ' : 'Example: ') +
      DT.fmt(dims.length ? DT.dimGeom(dims[0]).len : 12345.678 / DT.doc.mmPerUnit, true, auto ? null : v);
  }
  // ---------- revision cloud: size of the bumps, in a panel next to the cloud tool (round 18) ----------
  // Like the dimension panel: shows while the mouse rests on the tool button or the panel; with clouds
  // selected it changes them, otherwise it sets the next clouds. Size in mm on paper, like line widths.
  const cloudPop = $('cloudPop'), cloudBtn = document.querySelector('#toolbar [data-tool=cloud]');
  let cloudHover = false;
  hoverPanel(cloudBtn, cloudPop, function (on) { cloudHover = on; refreshCloudPop(); });
  [['Small', 'Small bumps'], ['Medium', 'Medium bumps'], ['Large', 'Large bumps']].forEach(function (d, i) {
    const b = DT.BUMPS[i];
    addBtn($('bumpBtns'), svg(cloudIcon(14, 10, [2.2, 3.3, 5.4][i]), 22) + '<span>' + d[0] + '</span>', d[1] + ' (' + b + ' mm on paper)', b, function () { panelTool('cloud', cloudsOf(DT.selected()).length); apply({ bump: b }); });
  });
  function cloudsOf(sel) { return sel.filter(function (x) { return x.type === 'box' && x.kind === 'cloud'; }); }
  function refreshCloudPop() {
    cloudPop.classList.toggle('open', cloudHover);
    if (!cloudHover) return;
    const r = cloudBtn.getBoundingClientRect();
    cloudPop.style.left = r.right + 10 + 'px';
    cloudPop.style.top = Math.max(4, Math.min(r.top - 8, window.innerHeight - cloudPop.offsetHeight - 4)) + 'px';
    const cl = cloudsOf(DT.selected());
    mark($('bumpBtns'), cl.length ? cl[0].bump || DT.BUMP : DT.toolStyle('cloud').bump);
    $('bumpNote').textContent = cl.length ? 'Changes the selected cloud' + (cl.length > 1 ? 's' : '') : 'For the next clouds';
  }

  // ---------- arrowheads: filled, open or a dot, in a panel next to the arrow tool (round 27) ----------
  // Like the cloud panel: shows while the mouse rests on the tool button or the panel; with lines or polylines
  // selected it changes them (both ends get the same head), and it always becomes the head of the next arrows.
  // Whether a line has heads at all stays with Ends in the style bar. Dimensions keep their filled heads.
  const arrowPop = $('arrowPop'), arrowBtn = document.querySelector('#toolbar [data-tool=arrow]');
  let arrowHover = false;
  hoverPanel(arrowBtn, arrowPop, function (on) { arrowHover = on; refreshArrowPop(); });
  [['filled', 'Filled', 'A filled triangle', '<path d="M1.5 8.5h9"/><path d="M14.5 8.5L9.5 6v5z" fill="currentColor"/>'],
    ['open', 'Open', 'An open V, like a hand-drawn arrow', '<path d="M1.5 8.5h12.5M10.5 5l3.5 3.5-3.5 3.5"/>'],
    ['dot', 'Dot', 'A round dot on the end point', '<path d="M1.5 8.5h10"/><circle cx="12" cy="8.5" r="2.5" fill="currentColor"/>']].forEach(function (d) {
    addBtn($('headBtns'), svg(d[3], 22) + '<span>' + d[1] + '</span>', d[2], d[0], function () { panelTool('arrow', headLines(DT.selected()).length); apply({ arrowType: d[0] }); });
  });
  function headLines(sel) { return sel.filter(function (x) { return x.type === 'line' || (x.type === 'poly' && !x.closed && !x.pipe); }); }
  function refreshArrowPop() {
    arrowPop.classList.toggle('open', arrowHover);
    if (!arrowHover) return;
    const r = arrowBtn.getBoundingClientRect();
    arrowPop.style.left = r.right + 10 + 'px';
    arrowPop.style.top = Math.max(4, Math.min(r.top - 8, window.innerHeight - arrowPop.offsetHeight - 4)) + 'px';
    const ls = headLines(DT.selected()), withHeads = ls.filter(function (x) { return x.arrowStart || x.arrowEnd; }), l = withHeads[0] || ls[0];
    mark($('headBtns'), l ? l.arrowType || 'filled' : DT.toolStyle('arrow').arrowType);
    $('headNote').textContent = withHeads.length ? 'Changes the selected arrow' + (withHeads.length > 1 ? 's' : '')
      : ls.length ? 'For the selected line' + (ls.length > 1 ? 's' : '') + ' (Ends in the bar shows the heads)' : 'For the next arrows';
  }

  // ---------- circle or oval: a panel next to the ellipse tool (round 30) ----------
  // Like the construction line panel: shows while the mouse rests on the tool button or the panel. Picking one takes the
  // tool; the button shows the one chosen last (remembered in the browser). Circle (C): from the centre, one size, the
  // diameter. Oval (O): corner to corner as before. Both make the same ellipse shape.
  const ellPop = $('ellipsePop'), ellBtn = document.querySelector('#toolbar [data-tool=ellipse]');
  let ellHover = false, ellShown = '';
  hoverPanel(ellBtn, ellPop, function (on) { ellHover = on; refreshEllPop(); });
  [['circle', 'Circle', 'From the centre: click the centre, then a point on the circle, or type the diameter (C)'],
    ['oval', 'Oval', 'Corner to corner, any width and height; Shift for a circle (O)']].forEach(function (k) {
    addBtn($('ellBtns'), svg(ICON[k[0]], 22) + '<span>' + k[1] + '</span>', k[2], k[0], function () { DT.setEllipseMode(k[0]); });
  });
  function refreshEllPop() {
    ellPop.classList.toggle('open', ellHover);
    if (!ellHover) return;
    const r = ellBtn.getBoundingClientRect();
    ellPop.style.left = r.right + 10 + 'px';
    ellPop.style.top = Math.max(4, Math.min(r.top - 8, window.innerHeight - ellPop.offsetHeight - 4)) + 'px';
    mark($('ellBtns'), DT.ellipseMode);
    $('ellNote').textContent = DT.ellipseMode === 'circle' ? 'Click the centre, then the size (or type Ø)' : 'Click one corner, then the other';
  }
  // the toolbar button shows the way chosen last
  function showEllBtn() {
    if (ellShown === DT.ellipseMode) return;
    ellShown = DT.ellipseMode;
    ellBtn.innerHTML = svg(TOOL_ICON[ellShown], 20, 20);
    ellBtn.title = ellShown === 'circle' ? 'Circle (C): click the centre, then the size. Oval (O): rest the mouse here' : 'Oval (O): corner to corner. Circle (C): rest the mouse here';
    if (ellHover) refreshEllPop();
  }
  showEllBtn();

  // ---------- the Rectangle and polygon buttons: their forms in a panel next to them (round 34) ----------
  // Like the Circle / Oval panel: shows while the mouse rests on the button or the panel; picking a form takes it as the tool.
  // The button shows the form chosen last (by the panel, R or Space), remembered in the browser.
  const SHAPE_PANELS = {
    rect: { pop: 'rectPop', btns: 'rectBtns', note: 'rectNote', items: [
      ['rect', 'Rectangle', 'Rectangle (R): corner to corner; Shift for a square'],
      ['round', 'Rounded', 'Rounded rectangle: corner to corner; Shift for a square. The radius: the R field or the dots in the corners']] },
    poly: { pop: 'polyPop', btns: 'polyBtns', note: 'polyNote', items: [
      ['triangle', 'Triangle', 'Triangle: corner to corner; Shift for equal sides. Rounded corners: the R field or the dots in the corners'],
      ['rtriangle', 'Right angle', 'Right-angled triangle: corner to corner; Shift for two equal sides. Rounded corners: the R field or the dots in the corners'],
      ['diamond', 'Diamond', 'Diamond: corner to corner; Shift for a square diamond. Rounded corners: the R field or the dots in the corners'],
      ['pentagon', 'Pentagon', 'Pentagon: corner to corner; Shift for equal sides. Rounded corners: the R field or the dots in the corners'],
      ['hexagon', 'Hexagon', 'Hexagon, flat at the top and bottom: corner to corner; Shift for equal sides. Rounded corners: the R field or the dots in the corners'],
      ['octagon', 'Octagon', 'Octagon: corner to corner; Shift for equal sides. Rounded corners: the R field or the dots in the corners']] }
  };
  const SHAPE_NAMES = { rect: 'Rectangle', round: 'Rounded rectangle', triangle: 'Triangle', rtriangle: 'Right-angled triangle', diamond: 'Diamond',
    pentagon: 'Pentagon', hexagon: 'Hexagon', octagon: 'Octagon' };
  const shapeChoice = { rect: 'rect', poly: 'triangle' };
  try {
    const g = JSON.parse(localStorage.getItem('dt.shapeGroups') || 'null');
    for (const id in shapeChoice) if (g && DT.SHAPE_GROUPS[id].indexOf(g[id]) >= 0) shapeChoice[id] = g[id];
  } catch (e) { /* storage not available: the first forms */ }
  function shapeGroupOf(t) { for (const id in DT.SHAPE_GROUPS) if (DT.SHAPE_GROUPS[id].indexOf(t) >= 0) return id; return null; }
  for (const id in SHAPE_PANELS) {
    const P = SHAPE_PANELS[id];
    P.el = $(P.pop); P.btn = document.querySelector('#toolbar [data-tool=' + DT.SHAPE_GROUPS[id][0] + ']');
    P.hover = false;
    hoverPanel(P.btn, P.el, function (on) { P.hover = on; refreshShapePop(id); });
    P.items.forEach(function (k) { addBtn($(P.btns), svg(ICON[k[0]], 22) + '<span>' + k[1] + '</span>', k[2], k[0], function () { DT.setTool(k[0]); }); });
  }
  function refreshShapePop(id) {
    const P = SHAPE_PANELS[id];
    P.el.classList.toggle('open', P.hover);
    if (!P.hover) return;
    const r = P.btn.getBoundingClientRect();
    P.el.style.left = r.right + 10 + 'px';
    P.el.style.top = Math.max(4, Math.min(r.top - 8, window.innerHeight - P.el.offsetHeight - 4)) + 'px';
    mark($(P.btns), shapeChoice[id]);
    $(P.note).textContent = 'Click one corner, then the other. Shift: ' + (id === 'rect' ? 'a square' : 'equal sides');
  }
  // the button shows the form chosen last
  function showShapeBtn(id) {
    const P = SHAPE_PANELS[id], t = shapeChoice[id];
    P.btn.dataset.tool = t;
    P.btn.innerHTML = svg(TOOL_ICON[t], 20, 20);
    P.btn.title = SHAPE_NAMES[t] + (t === 'rect' ? ' (R)' : '') + '. Rest the mouse here for ' + (id === 'rect' ? (t === 'rect' ? 'the rounded rectangle' : 'the rectangle (R)')
      : 'the other forms: triangle, right-angled triangle, diamond, pentagon, hexagon, octagon');
    if (P.hover) refreshShapePop(id);
  }
  // tools.js setTool: a form of one of these buttons becomes its choice
  DT.noteShapeChoice = function (t) {
    const id = shapeGroupOf(t);
    if (!id || shapeChoice[id] === t) return;
    shapeChoice[id] = t;
    try { localStorage.setItem('dt.shapeGroups', JSON.stringify(shapeChoice)); } catch (e) { /* this window only */ }
    showShapeBtn(id);
  };
  for (const id in SHAPE_PANELS) showShapeBtn(id);

  // ---------- pipes: size, bends, label, in a panel next to the pipe tool (round 31) ----------
  // Like the cloud panel: shows while the mouse rests on the tool button or the panel. With pipes selected it changes them
  // (their corners stay where they are), otherwise it sets the next pipes (and takes the tool, round 29). Edit table… opens
  // the table window. The choice for the next pipes is remembered in the browser (DT.pipeStyle, pipe.js).
  const pipePop = $('pipePop'), pipeBtn = document.querySelector('#toolbar [data-tool=pipe]');
  let pipeHover = false, pipeBuilt = '';
  hoverPanel(pipeBtn, pipePop, function (on) { pipeHover = on; refreshPipePop(); });
  function selPipes() { return DT.selected().filter(DT.isPipe); }
  // a choice from the panel: the selected pipes change (one undo step), and it is the choice for the next pipes
  function pickPipe(patch) {
    const ps = selPipes();
    panelTool('pipe', ps.length);
    Object.assign(DT.pipeStyle, patch);
    DT.savePipeStyle();
    const free = ps.filter(function (x) { return !x.locked; });
    for (const x of free) DT.setPipe(x, patch);
    if (ps.length && !free.length) DT.toast('The selected pipe is locked. Unlock it first (Lock).');
    if (free.length) DT.commit(); else DT.refresh();
  }
  const PIPE_AUTO_TIP = 'Auto width: the line width follows the pipe size and the drawing scale, so the walls always look in proportion (0.14 × the outside diameter on paper, at least 0.05 mm, at most 0.5 mm, in steps of 0.01 mm). A width chosen in the style bar turns it off; click here to turn it on again.';
  const dnShort = function (dn) { return /^DN\s*\d/i.test(dn) ? dn.replace(/^DN\s*/i, '') : dn; };
  function buildPipePop() { // again when the table changed
    const t = DT.pipeTable, sig = JSON.stringify(t);
    if (sig === pipeBuilt) return;
    pipeBuilt = sig;
    $('pipeDnBtns').innerHTML = ''; $('pipeBendBtns').innerHTML = ''; $('pipeMore').innerHTML = '';
    for (const r of t.rows) addBtn($('pipeDnBtns'), '', r.dn + ': outside Ø ' + DT.num(r.od) + ' mm', r.dn, function () { pickPipe({ dn: r.dn }); }).textContent = dnShort(r.dn);
    for (const b of t.bends) addBtn($('pipeBendBtns'), '<b></b><span></span>', '', b, function () { pickPipe({ bend: b }); });
    addBtn($('pipeMore'), 'Label', 'The size (for example DN250) written along the pipe, in the text style', 'label', function () {
      const ps = selPipes(), on = ps.length ? !ps[0].pipe.label : !DT.pipeStyle.label;
      pickPipe({ label: on });
    });
    // round 43d, his wish: Auto width here, not in the style bar (on for new pipes; a width chosen in the bar turns it off)
    addBtn($('pipeMore'), 'Auto width', PIPE_AUTO_TIP, 'autoW', function () {
      const ps = selPipes(), on = ps.length ? !ps[0].autoW : !DT.toolStyle('pipe').autoW;
      panelTool('pipe', ps.length);
      apply({ autoW: on });
    });
    addBtn($('pipeMore'), 'Edit table…', 'Outside diameters and bend radii: change them, add or remove sizes and bend types', 'table', function () { pipeTable(); });
  }
  function refreshPipePop() {
    pipePop.classList.toggle('open', pipeHover);
    if (!pipeHover) return;
    buildPipePop();
    const r = pipeBtn.getBoundingClientRect();
    const left = r.right + 10, top = Math.max(4, Math.min(r.top - 8, window.innerHeight - pipePop.offsetHeight - 4));
    pipePop.style.left = left + 'px'; pipePop.style.top = top + 'px';
    // round 43e: the size grid on whole screen pixels (its cells are whole pixels too), so every number sits exactly in the middle of its pill
    const k = window.devicePixelRatio || 1, g = $('pipeDnBtns').querySelector('button').getBoundingClientRect(), px = g.left, py = g.top;
    pipePop.style.left = left + Math.round(px * k) / k - px + 'px';
    pipePop.style.top = top + Math.round(py * k) / k - py + 'px';
    const ps = selPipes(), P = ps.length ? ps[0].pipe : DT.newPipeSpec() || {}, row = DT.pipeRow(P.dn);
    mark($('pipeDnBtns'), P.dn);
    mark($('pipeBendBtns'), P.bend);
    $('pipeBendBtns').querySelectorAll('button').forEach(function (b) {
      const v = b.dataset.v, rr = v === P.bend && ps.length ? P.r : DT.pipeR(row || { od: P.od, r: {} }, v);
      b.querySelector('b').textContent = v;
      b.querySelector('span').textContent = 'R ' + DT.num(rr);
      b.title = v + ' bend of ' + P.dn + ': radius ' + DT.num(rr) + ' mm on the centre line';
    });
    $('pipeMore').querySelector('[data-v=label]').classList.toggle('active', !!P.label);
    $('pipeMore').querySelector('[data-v=autoW]').classList.toggle('active', ps.length ? !!ps[0].autoW : !!DT.toolStyle('pipe').autoW); // round 43d
    $('pipeOd').textContent = P.od ? (P.dn ? P.dn + ' · ' : '') + 'Ø ' + DT.num(P.od) + ' mm' : ''; // round 43e, his wish: the size in the heading too
    $('pipeNote').textContent = ps.length ? 'Changes the selected pipe' + (ps.length > 1 ? 's' : '') + '. Right-click a corner for another bend there.' : 'For the next pipes';
  }
  // The table window: every size (name, outside Ø) with the radius of every bend type; sizes and bend types can be added,
  // renamed and removed. OK keeps it in the browser for the next pipes; Standard values brings back the table of the norms.
  function pipeTable() {
    let t = DT.clone(DT.pipeTable);
    const tbl = $('pipeTbl'), num = function (v) { return v > 0 ? DT.num(v) : ''; };
    const read = function (el) { const v = parseFloat(String(el.value).replace(',', '.')); return isFinite(v) && v > 0 ? v : null; };
    function draw() {
      tbl.innerHTML = '';
      const head = tbl.insertRow();
      head.innerHTML = '<th>Size</th><th>Outside Ø</th>';
      t.bends.forEach(function (b, j) {
        const th = document.createElement('th'), inp = document.createElement('input'), del = document.createElement('button');
        inp.type = 'text'; inp.value = b; inp.title = 'Name of the bend type';
        inp.onchange = function () {
          const v = inp.value.trim();
          if (!v || t.bends.some(function (x, k) { return k !== j && x === v; })) { inp.value = b; return DT.toast('Each bend type needs its own name.'); }
          for (const r of t.rows) { if (r.r[b] != null) { r.r[v] = r.r[b]; delete r.r[b]; } }
          t.bends[j] = v; draw();
        };
        del.type = 'button'; del.className = 'del'; del.textContent = '×'; del.title = 'Remove the bend type ' + b;
        del.onclick = function () { if (t.bends.length < 2) return DT.toast('At least one bend type is needed.'); t.bends.splice(j, 1); draw(); };
        th.appendChild(inp); th.appendChild(del); head.appendChild(th);
      });
      head.appendChild(document.createElement('th'));
      t.rows.forEach(function (r, i) {
        const tr = tbl.insertRow(), cell = function (el) { tr.insertCell().appendChild(el); return el; };
        const dn = document.createElement('input');
        dn.type = 'text'; dn.className = 'dn'; dn.value = r.dn; dn.title = 'Name of the size';
        dn.onchange = function () {
          const v = dn.value.trim();
          if (!v || t.rows.some(function (x, k) { return k !== i && x.dn === v; })) { dn.value = r.dn; return DT.toast('Each size needs its own name.'); }
          r.dn = v;
        };
        cell(dn);
        const od = document.createElement('input');
        od.type = 'text'; od.value = num(r.od); od.title = 'Outside diameter in mm';
        od.onchange = function () { const v = read(od); if (v) r.od = v; else od.value = num(r.od); };
        cell(od);
        for (const b of t.bends) {
          const e = document.createElement('input');
          e.type = 'text'; e.value = num(r.r[b]);
          e.title = 'Radius of the ' + b + ' bend on the centre line in mm (empty: ' + DT.num(DT.pipeR({ od: r.od, r: {} }, b)) + ' mm from the name: ' + b + ' = ' + b.replace(/D$/i, '') + ' × Ø / 2)';
          e.onchange = function () { const v = read(e); if (v) r.r[b] = v; else { delete r.r[b]; e.value = ''; } };
          cell(e);
        }
        const del = document.createElement('button');
        del.type = 'button'; del.className = 'del'; del.textContent = '×'; del.title = 'Remove ' + r.dn;
        del.onclick = function () { if (t.rows.length < 2) return DT.toast('At least one size is needed.'); t.rows.splice(i, 1); draw(); };
        cell(del);
      });
    }
    $('pipeAddDn').onclick = function () {
      let n = 1;
      while (t.rows.some(function (r) { return r.dn === 'New ' + n; })) n++;
      t.rows.push({ dn: 'New ' + n, od: 100, r: {} });
      draw();
      const inp = tbl.rows[tbl.rows.length - 1].querySelector('input');
      inp.focus(); inp.select();
    };
    $('pipeAddBend').onclick = function () {
      let n = 1;
      while (t.bends.indexOf(n + 'D') >= 0) n++;
      t.bends.push(n + 'D');
      draw();
      const ins = tbl.rows[0].querySelectorAll('input'), inp = ins[ins.length - 1];
      inp.focus(); inp.select();
    };
    $('pipeStd').onclick = function () { t = DT.pipeStandard(); draw(); };
    tbl.onkeydown = function (e) { if (e.key === 'Enter' && e.target.onchange) e.target.onchange(); }; // Enter = OK: the value being typed counts
    draw();
    return openDialog($('dlgPipes')).then(function (r) {
      if (r !== 'ok') return;
      DT.savePipeTable(t);
      if (!DT.pipeRow(DT.pipeStyle.dn)) DT.pipeStyle.dn = t.rows[0].dn;
      if (t.bends.indexOf(DT.pipeStyle.bend) < 0) DT.pipeStyle.bend = t.bends[0];
      DT.savePipeStyle();
      DT.refresh();
    });
  }

  // ---------- conveyors (round 50): type, view, width, side height, arrows, motor end, label, Auto width ----------
  // A hover panel like the pipe panel (round 49 rules, ui.js hoverPanel): rows of a word and its control. With conveyors
  // selected it changes them (one undo step each pick), otherwise it sets the next conveyors (and takes the tool, round 29).
  // The choice for the next ones is remembered in the browser (DT.convStyle, conveyor.js). The button shows the type used last.
  const convPop = $('convPop'), convBtn = document.querySelector('#toolbar [data-tool=conv]');
  let convHover = false, convShown = '', convWBuilt = '';
  hoverPanel(convBtn, convPop, function (on) { convHover = on; refreshConvPop(); });
  function selConvs() { return DT.selected().filter(DT.isConv); }
  // the conveyor the panel shows: the first selected one, or the next one
  function convShownSpec() { const cs = selConvs(); return cs.length ? cs[0].conv : DT.newConvSpec(); }
  function pickConv(patch) {
    const cs = selConvs(), st = DT.convStyle, C = convShownSpec();
    panelTool('conv', cs.length);
    const kind = patch.kind || C.kind;
    if (patch.kind) st.kind = patch.kind;
    if (patch.w > 0) { st[kind] = patch.w; if (st.h) delete st.h[kind]; } // a new width: the standard height of it
    if (patch.h > 0 && !cs.length) { st.h = st.h || {}; st.h[kind] = patch.h; }
    for (const k of ['view', 'arrows', 'motor', 'label']) if (patch[k] != null) st[k] = patch[k];
    DT.saveConvStyle();
    const free = cs.filter(function (x) { return !x.locked; });
    for (const x of free) DT.setConv(x, patch);
    if (cs.length && !free.length) DT.toast('The selected conveyor is locked. Unlock it first (Lock).');
    showConvBtn();
    DT.commit();
  }
  const CONV_ICON = { // the panel's pictures, 16 px grid, lines on half pixels
    belt: '<rect x="1.5" y="5.5" width="13" height="5"/><path d="M4.5 4.5v7M11.5 4.5v7"/>',
    screw: '<rect x="1.5" y="5.5" width="9" height="5"/><path d="M3 10.5l1.5-5M5.5 10.5l1.5-5M8 10.5l1.5-5M10.5 8h1"/><circle cx="13.5" cy="8" r="2"/>',
    plan: '<rect x="1.5" y="4.5" width="13" height="7"/><path d="M4.5 3.5v9M11.5 3.5v9"/>',
    side: '<path d="M4.5 5.5h7a2.5 2.5 0 0 1 0 5h-7a2.5 2.5 0 0 1 0-5z"/><circle cx="4.5" cy="8" r="1"/><circle cx="11.5" cy="8" r="1"/>',
    off: '<path d="M1.5 8.5h13" stroke-dasharray="1 2" stroke-linecap="butt"/>',
    one: '<path d="M1.5 8.5h5M9.5 8.5h5" stroke-dasharray="1 2" stroke-linecap="butt"/><path d="M10.5 8.5L6 5.5v6z" fill="currentColor"/>',
    rev: '<path d="M1.5 8.5h5M9.5 8.5h5" stroke-dasharray="1 2" stroke-linecap="butt"/><path d="M5.5 8.5L10 5.5v6z" fill="currentColor"/>',
    // round 57: the two heads point apart, as the chevrons of Both on the conveyor (before: towards each other)
    both: '<path d="M2 8.5L6.5 5.5v6zM14 8.5L9.5 5.5v6z" fill="currentColor"/><path d="M6.5 8.5h3"/>'
  };
  [['belt', 'Belt', 'Belt conveyor: the belt with a drum at each end'], ['screw', 'Screw', 'Screw conveyor: the trough with its flights and a motor at one end']].forEach(function (k) {
    addBtn($('convKindBtns'), svg(CONV_ICON[k[0]], 22) + '<span>' + k[1] + '</span>', k[2], k[0], function () { pickConv({ kind: k[0] }); });
  });
  [['plan', 'Plan', 'Plan view: seen from above'], ['side', 'Side', 'Side view: seen from the side, start and end as in the plan']].forEach(function (k) {
    addBtn($('convViewBtns'), svg(CONV_ICON[k[0]], 22) + '<span>' + k[1] + '</span>', k[2], k[0], function () { pickConv({ view: k[0] }); });
  });
  [['off', 'Off', 'No arrows'], ['one', 'One way', 'Arrows from the start to the end (the way it was drawn)'], ['rev', 'Reverse', 'Arrows from the end back to the start'],
    ['both', 'Both', 'Arrows both ways: a reversible conveyor']].forEach(function (k) {
    addBtn($('convArrBtns'), svg(CONV_ICON[k[0]], 22) + '<span>' + k[1] + '</span>', k[2], k[0], function () { pickConv({ arrows: k[0] }); });
  });
  [['start', 'At the start', 'The motor at the start (where it was drawn from)'], ['end', 'At the end', 'The motor at the end']].forEach(function (k) {
    addBtn($('convMotorBtns'), k[1], k[2], k[0], function () { pickConv({ motor: k[0] }); });
  });
  addBtn($('convMore'), 'Label', 'The name (Conveyor 1, Screw 1 …) on the conveyor; double-click a conveyor to change it', 'label', function () {
    pickConv({ label: !convShownSpec().label });
  });
  const CONV_AUTO_TIP = 'Auto width: the line width follows the conveyor size and the drawing scale (0.05 × the width on paper, at least 0.08 mm, at most 0.35 mm). A width chosen in the style bar turns it off.';
  addBtn($('convMore'), 'Auto width', CONV_AUTO_TIP, 'autoW', function () {
    const cs = selConvs(), on = cs.length ? !cs[0].autoW : !DT.toolStyle('conv').autoW;
    panelTool('conv', cs.length);
    apply({ autoW: on });
  });
  function buildConvW(kind) { // the standard widths of this type as pills
    if (convWBuilt === kind) return;
    convWBuilt = kind;
    $('convWBtns').innerHTML = '';
    for (const w of DT.CONV[kind].sizes) addBtn($('convWBtns'), String(w), (kind === 'belt' ? 'Belt width ' : 'Screw diameter ') + w + ' mm', w, function () { pickConv({ w: w }); });
  }
  $('convWIn').onchange = function () {
    const C = convShownSpec(), v = typed(this, C.w, DT.parseNum);
    if (v > 0) pickConv({ w: Math.min(5000, Math.max(50, Math.round(v))) }); else DT.refresh();
  };
  $('convHIn').onchange = function () {
    const C = convShownSpec(), v = typed(this, DT.convHeight(C), DT.parseNum);
    if (v > 0) pickConv({ h: Math.min(5000, Math.max(20, Math.round(v))) }); else DT.refresh();
  };
  stepper($('convWIn'), { step: 10, big: 100, wheel: 50, min: 50, max: 5000 });
  stepper($('convHIn'), { step: 10, big: 100, wheel: 50, min: 20, max: 5000 });
  // the Conveyor button shows the type chosen last
  function showConvBtn() {
    const k = DT.convStyle.kind;
    if (convShown === k) return;
    convShown = k;
    convBtn.innerHTML = svg(TOOL_ICON[k === 'screw' ? 'convScrew' : 'conv'], 20, 20);
    convBtn.title = (k === 'screw' ? 'Screw conveyor' : 'Belt conveyor') + ' (U): click the start, then the end. Rest the mouse here for belt or screw, plan or side view, the width and the arrows';
  }
  showConvBtn();

  // ---------- callouts (round 64): a number in a circle, a number on a line, a note with an arrow ----------
  // A hover panel (round 49 rules): Style as three picture tiles, Arrow (the arrowhead of a note; greyed for numbers, which
  // have a dot). With callouts selected it changes them (one undo step), otherwise the next ones (and takes the tool). The
  // style for the next one is remembered in the browser (DT.callStyle, callout.js); the button shows it.
  const callPop = $('callPop'), callBtn = document.querySelector('#toolbar [data-tool=call]');
  let callHover = false, callShown = '';
  hoverPanel(callBtn, callPop, function (on) { callHover = on; refreshCallPop(); });
  function selCalls() { return DT.selected().filter(DT.isCall); }
  const CALL_NAMES = { circle: 'Callout, number in a circle', line: 'Callout, number on a line', note: 'Callout, note with an arrow' };
  const CALL_ICONS = { circle: 'call', line: 'callLine', note: 'callNote' };
  [['circle', 'Number', 'A position number in a circle: click the object (a dot goes there), then where the number goes. It is the next free number of this drawing.'],
    ['line', 'On a line', 'A position number over a short line: click the object (a dot goes there), then where the line starts. The next free number of this drawing.'],
    ['note', 'Note', 'A note with an arrow: click where the arrow points, then where the text goes. The text wraps at its width (the handle beside it); the line under it spans the text.']].forEach(function (k) {
    addBtn($('callKindBtns'), svg(TOOL_ICON[CALL_ICONS[k[0]]], 22, 20) + '<span>' + k[1] + '</span>', k[2], k[0], function () { pickCall(k[0]); });
  });
  [['filled', 'Filled', 'A filled triangle', '<path d="M1.5 8.5h9"/><path d="M14.5 8.5L9.5 6v5z" fill="currentColor"/>'],
    ['open', 'Open', 'An open V, like a hand-drawn arrow', '<path d="M1.5 8.5h12.5M10.5 5l3.5 3.5-3.5 3.5"/>'],
    ['dot', 'Dot', 'A round dot on the end point', '<path d="M1.5 8.5h10"/><circle cx="12" cy="8.5" r="2.5" fill="currentColor"/>']].forEach(function (d) {
    addBtn($('callHeadBtns'), svg(d[3], 22) + '<span>' + d[1] + '</span>', 'The arrowhead of the note: ' + d[2].toLowerCase(), d[0], function () {
      const notes = selCalls().filter(function (x) { return x.kind === 'note'; });
      panelTool('call', notes.length);
      apply({ arrowType: d[0] });
    });
  });
  function pickCall(kind) {
    const cs = selCalls(), free = cs.filter(function (x) { return !x.locked; });
    DT.callStyle.kind = kind;
    DT.saveCallStyle();
    showCallBtn();
    if (cs.length) {
      for (const x of free) DT.setCallKind(x, kind, DT.toolStyle('call'));
      if (!free.length) DT.toast('The selected callout is locked. Unlock it first (Lock).'); else DT.commit();
      return;
    }
    const d = DT.draft;
    if (d && d.type === 'call') { // being placed: it changes at once
      DT.setCallKind(d, kind, DT.toolStyle('call'));
      d.text = kind === 'note' ? '' : DT.callNextNum();
    }
    if (DT.tool !== 'call') DT.setTool('call'); else DT.refresh();
  }
  // the Callout button shows the style chosen last
  function showCallBtn() {
    const k = DT.callStyle.kind;
    if (callShown === k) return;
    callShown = k;
    callBtn.innerHTML = svg(TOOL_ICON[CALL_ICONS[k]], 20, 20);
    callBtn.title = CALL_NAMES[k] + ' (N): click the object, then where the ' + (k === 'note' ? 'note' : 'number') + ' goes. Rest the mouse here for the style';
  }
  showCallBtn();
  function refreshCallPop() {
    callPop.classList.toggle('open', callHover);
    if (!callHover) return;
    const r = callBtn.getBoundingClientRect();
    callPop.style.left = r.right + 10 + 'px';
    callPop.style.top = Math.max(4, Math.min(r.top - 8, window.innerHeight - callPop.offsetHeight - 4)) + 'px';
    const cs = selCalls(), kind = cs.length ? cs[0].kind : DT.callStyle.kind;
    const notes = cs.filter(function (x) { return x.kind === 'note'; }), headOn = cs.length ? notes.length > 0 : kind === 'note';
    mark($('callKindBtns'), kind);
    rowOff($('callHeadRow'), !headOn, 'Only for notes (a number has a dot).');
    $('callHeadBtns').querySelectorAll('button').forEach(function (b) { b.disabled = !headOn; });
    mark($('callHeadBtns'), notes.length ? notes[0].arrowType || 'filled' : DT.toolStyle('call').arrowType || 'filled');
    $('callNote').textContent = cs.length ? 'Changes the selected callout' + (cs.length > 1 ? 's' : '') + '. Double-click one to change its text.' : 'For the next callouts';
  }
  function refreshConvPop() {
    convPop.classList.toggle('open', convHover);
    if (!convHover) return;
    const cs = selConvs(), C = convShownSpec(), side = C.view === 'side', screw = C.kind === 'screw';
    buildConvW(C.kind);
    const r = convBtn.getBoundingClientRect();
    const left = r.right + 10, top = Math.max(4, Math.min(r.top - 8, window.innerHeight - convPop.offsetHeight - 4));
    convPop.style.left = left + 'px'; convPop.style.top = top + 'px';
    // as the pipe panel (round 43e): the first pill on a whole screen pixel, so every pill is sharp
    const k = window.devicePixelRatio || 1, g = $('convWBtns').querySelector('button').getBoundingClientRect(), px = g.left, py = g.top;
    convPop.style.left = left + Math.round(px * k) / k - px + 'px';
    convPop.style.top = top + Math.round(py * k) / k - py + 'px';
    mark($('convKindBtns'), C.kind);
    mark($('convViewBtns'), C.view);
    mark($('convWBtns'), C.w);
    mark($('convArrBtns'), C.arrows || 'off');
    mark($('convMotorBtns'), screw ? C.motor || 'end' : '');
    setVal($('convWIn'), DT.num(C.w));
    setVal($('convHIn'), DT.num(DT.convHeight(C)));
    rowOff($('convHRow'), !side, 'Only in the side view.');
    $('convHIn').disabled = !side;
    rowOff($('convMotorRow'), !screw, 'Only for screw conveyors.');
    $('convMotorBtns').querySelectorAll('button').forEach(function (b) { b.disabled = !screw; });
    $('convMore').querySelector('[data-v=label]').classList.toggle('active', !!C.label);
    $('convMore').querySelector('[data-v=autoW]').classList.toggle('active', cs.length ? !!cs[0].autoW : !!DT.toolStyle('conv').autoW);
    $('convHead').textContent = (screw ? 'Screw · Ø ' : 'Belt · ') + DT.num(C.w) + ' mm';
    $('convNote').textContent = cs.length ? 'Changes the selected conveyor' + (cs.length > 1 ? 's' : '') + '. Double-click one to change its label.' : 'For the next conveyors';
  }

  // ---------- construction lines: line or cross, delete all, in a panel next to the tool (round 19) ----------
  // Like the dimension panel: shows while the mouse rests on the tool button or the panel. Picking a kind
  // also takes the tool.
  const xlinePop = $('xlinePop'), xlineBtn = document.querySelector('#toolbar [data-tool=xline]');
  let xlineHover = false;
  hoverPanel(xlineBtn, xlinePop, function (on) { xlineHover = on; refreshXlinePop(); });
  [['line', 'xline', 'Line', 'Through two points you click'], ['cross', 'xcross', 'Cross', 'A horizontal and a vertical line through one point']].forEach(function (k) {
    addBtn($('xlineKindBtns'), svg(ICON[k[1]], 22) + '<span>' + k[2] + '</span>', k[3], k[0], function () { DT.setXlineKind(k[0]); });
  });
  const xlineClear = addBtn($('xlineClear'), svg(ICON.trash, 16) + '<span>Delete all construction lines</span>', 'Deletes all construction lines of this drawing at once (Shift+X). Undo brings them back.', '', function () { DT.clearXlines(); });
  function refreshXlinePop() {
    xlinePop.classList.toggle('open', xlineHover);
    if (!xlineHover) return;
    const r = xlineBtn.getBoundingClientRect(), n = (DT.doc.xlines || []).length;
    xlinePop.style.left = r.right + 10 + 'px';
    xlinePop.style.top = Math.max(4, Math.min(r.top - 8, window.innerHeight - xlinePop.offsetHeight - 4)) + 'px';
    mark($('xlineKindBtns'), DT.xlineKind);
    xlineClear.disabled = !n;
    $('xlineNote').textContent = n ? n + (n === 1 ? ' construction line' : ' construction lines') + ' in this drawing' : 'None in this drawing yet';
  }

  // ---------- shadow: a menu in the first row of the style bar (round 18) ----------
  // None, soft, hard, glow; its colour (one own colour, like the other colour rows) and its distance (glow:
  // size) in mm on paper. Changes the selection, or the next shapes when nothing is selected. Not for plans.
  const SHADOWS = [['', 'None', 'No shadow'], ['soft', 'Soft', 'A soft shadow to the bottom right'],
    ['hard', 'Hard', 'A sharp copy of the outline to the bottom right'], ['glow', 'Glow', 'A soft glow all around']];
  const SHADOW_ICON = { // 16 px grid like ICON; the shadow is grey on purpose (it is a shadow)
    '': '<rect x="3.5" y="3.5" width="9" height="9" rx="1"/>',
    soft: '<defs><filter id="shSoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.1"/></filter></defs><rect x="5" y="5" width="10" height="10" rx="1" fill="currentColor" fill-opacity=".55" stroke="none" filter="url(#shSoft)"/><rect x="2.5" y="2.5" width="9" height="9" rx="1" class="ifill"/>',
    hard: '<rect x="5" y="5" width="10" height="10" rx="1" fill="currentColor" fill-opacity=".45" stroke="none"/><rect x="2.5" y="2.5" width="9" height="9" rx="1" class="ifill"/>',
    glow: '<defs><filter id="shGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.1"/></filter></defs><rect x="2" y="2" width="12" height="12" rx="1.5" fill="currentColor" fill-opacity=".95" stroke="none" filter="url(#shGlow)"/><rect x="3.5" y="3.5" width="9" height="9" rx="1" class="ifill"/>'
  };
  $('btnShadow').innerHTML = svg(ICON.shadow, 16); // round 54 (his wish): the icon only, the tip says it
  SHADOWS.forEach(function (k) {
    addBtn($('shadowKindBtns'), svg(SHADOW_ICON[k[0]], 20) + '<span>' + k[1] + '</span>', k[2], k[0], function () { apply({ shadow: k[0] }); });
  });
  buildSwatches($('shadowSw'), 'shadowColor', false);
  ['Small', 'Medium', 'Large'].forEach(function (t, i) {
    addBtn($('shadowDistBtns'), t, t + ': ' + DT.SHADOW_DISTS[i] + ' mm on paper; on lines, outlines and text ' + ['0.3', '0.5', '0.7'][i] + ' of their line width', DT.SHADOW_DISTS[i], function () { apply({ shadowDist: DT.SHADOW_DISTS[i] }); });
  });
  popup($('btnShadow'), $('shadowPop'));
  function refreshShadow(sel) {
    const own = sel.filter(function (x) { return DT.accepts(x, 'shadow'); }), s = own[0];
    // what the object really has (round 21b: a shadow without stored values showed the style's colour and distance)
    const kind = s ? DT.shadowOf(s) : DT.style.shadow, col = s ? DT.drawnStyle(s, 'shadowColor') || DT.SHADOW_COLOR : DT.style.shadowColor;
    const dist = s ? DT.drawnStyle(s, 'shadowDist') || DT.SHADOW_DIST : DT.style.shadowDist;
    $('btnShadow').disabled = sel.length > 0 && !own.length; // only plans selected
    if ($('btnShadow').disabled) $('shadowPop').classList.remove('open');
    $('btnShadow').classList.toggle('active', !!kind);
    mark($('shadowKindBtns'), kind);
    mark($('shadowSw'), String(col).toLowerCase());
    mark($('shadowDistBtns'), dist);
    rowOff($('shadowColRow'), !kind, 'Only with a shadow: choose Soft, Hard or Glow first.');
    rowOff($('shadowDistRow'), !kind, 'Only with a shadow: choose Soft, Hard or Glow first.');
    $('shadowDistHead').textContent = kind === 'glow' ? 'Size' : 'Distance'; // the glow's reach
    $('shadowNote').textContent = own.length ? (own.length > 1 ? own.length + ' objects selected' : 'Selected object') : 'For the next ' + STYLE_NAMES[DT.styleTool()];
  }

  // ---------- hatch: a menu at the end of the Fill group (round 53, hatch.js) ----------
  // Pattern (a list with a small picture of each), angle, scale; then its own colour (like the line, or any colour),
  // opacity and line width. For the selection (the objects that can show a fill), or the next shapes of the tool in use.
  // Like the shadow: switched on where there was none it starts with the standard settings; greyed rows while Off.
  const HATCH_TOOLS = ['rect', 'ellipse', 'triangle', 'cloud', 'pline', 'pipe', 'conv', 'free']; // tools whose shapes can be hatched
  const hatchPop = $('hatchPop');
  $('btnHatch').innerHTML = svg(ICON.hatch, 16);
  $('btnHatch').dataset.tip = $('btnHatch').title;
  // the icons inside the fields (13 px grid like the other field icons): the angle as in the Position group, the scale as
  // a double arrow, the line width as a short bar
  document.querySelector('.angk').innerHTML = svg('<path d="M1.5 10.5h10M1.5 10.5l7-8"/><path d="M6.5 10.5a5 5 0 0 0-1.5-3.6"/>', 13, 13);
  document.querySelector('.sck').innerHTML = svg('<path d="M1.5 6.5h10M1.5 6.5l2.5-2.5M1.5 6.5l2.5 2.5M11.5 6.5l-2.5-2.5M11.5 6.5l-2.5 2.5"/>', 13, 13);
  document.querySelector('.hwk').innerHTML = svg('<rect x="1" y="5" width="11" height="3" fill="currentColor" stroke="none"/>', 13, 13);
  function hatchables() { return DT.selected().filter(DT.canHatch); }
  // the small pictures: drawn by hatch.js in screen pixels, in the text colour of their tile (light and dark; the chosen one darker)
  function hatchPic(k) { const c = document.createElement('canvas'); c.className = 'hpic'; c.dataset.k = k; return c; }
  function paintPics(box) {
    box.querySelectorAll('canvas.hpic').forEach(function (c) { DT.hatchPreview(c, c.dataset.k, getComputedStyle(c.parentNode).color, 40, 20); });
  }
  // round 63 (agreed with him: a hatch in two clicks): the six patterns as picture tiles right in the menu, 3 x 2 in one grey
  // track (was a dropdown with a list): the picture over the name, the chosen one the raised pill; Off removes the hatch
  DT.HATCHES.forEach(function (h) {
    const b = addBtn($('hatchPatBtns'), '', h.tip, h.key, function () { apply({ hatch: h.key }); });
    b.type = 'button';
    b.appendChild(hatchPic(h.key));
    const t = document.createElement('span'); t.textContent = h.name; b.appendChild(t);
  });
  popup($('btnHatch'), hatchPop);
  $('btnHatch').addEventListener('click', function () { if (hatchPop.classList.contains('open')) paintPics(hatchPop); });
  // colour: like the line ('' = the shape's line colour, it follows the line) or an own one (the colour row below)
  let lastHatchColor = '';
  try { lastHatchColor = localStorage.getItem('dt.lastHatchColor') || ''; } catch (e) { /* storage not available */ }
  addBtn($('hatchColBtns'), 'Like the line', "The hatch has the colour of the shape's line", '', function () { apply({ hatchColor: '' }); });
  addBtn($('hatchColBtns'), 'Own colour', 'The hatch in its own colour: pick it below', 'own', function () {
    const s = hatchables()[0], now = s ? DT.drawnStyle(s, 'hatchColor') : DT.style.hatchColor;
    if (now) return;
    apply({ hatchColor: /^#[0-9a-f]{6}$/.test(lastHatchColor) ? lastHatchColor : PALETTES.shape.cur[0] });
  });
  buildSwatches($('hatchSw'), 'hatchColor', false);
  $('hatchAngle').onchange = function () {
    const s = hatchables()[0], now = s ? DT.drawnStyle(s, 'hatchAngle') || 0 : DT.style.hatchAngle;
    const v = typed(this, now, DT.parseAngle);
    if (isFinite(v)) apply({ hatchAngle: Math.round(((((v % 360) + 540) % 360) - 180) * 100) / 100 }); else DT.refresh(); // -180 .. 180
  };
  $('hatchScale').onchange = function () {
    const v = DT.parseNum(this.value);
    if (v > 0) apply({ hatchScale: Math.min(DT.HATCH_SCALE[1], Math.max(DT.HATCH_SCALE[0], Math.round(v * 100) / 100)) }); else DT.refresh();
  };
  $('hatchOpacity').onchange = function () {
    const v = opacityTyped(this);
    if (!isNaN(v)) apply({ hatchOpacity: v }); else DT.refresh();
  };
  $('hatchWidth').onchange = function () { // a width of its own turns Auto off (round 53d, like a pipe's width chosen in the bar)
    const v = DT.parseNum(this.value);
    if (v > 0) apply({ hatchWidth: Math.min(DT.HATCH_WIDTH[1], Math.max(DT.HATCH_WIDTH[0], Math.round(v * 100) / 100)), hatchAuto: false }); else DT.refresh();
  };
  // round 53d, his wish: Auto like the pipe's Auto width: the line width follows the hatch's spacing on paper (on for new hatches)
  const HATCH_AUTO_TIP = 'Auto: the line width follows how close the hatch lines are on paper, so the hatch always looks in proportion (0.1 × the line spacing, at least 0.03 mm, at most 0.18 mm; ANSI at scale 1: 0.06 mm at 1:100). A width typed or stepped turns it off; click here to turn it on again.';
  addBtn($('hatchAutoBtns'), 'Auto', HATCH_AUTO_TIP, 'auto', function () {
    const s = hatchables()[0], on = s ? !DT.drawnStyle(s, 'hatchAuto') : !DT.style.hatchAuto;
    apply({ hatchAuto: on });
  });
  function refreshHatch(sel) {
    const own = sel.filter(DT.canHatch), s = own[0], memOk = HATCH_TOOLS.indexOf(DT.styleTool()) >= 0;
    const kind = s ? DT.hatchOf(s) : memOk ? DT.style.hatch || '' : '';
    const v = function (k) { if (!s) return DT.style[k]; const x = DT.drawnStyle(s, k); return x === undefined ? DT.HATCH_STD[k] : x; };
    const btn = $('btnHatch');
    btn.disabled = sel.length ? !own.length : !memOk;
    btn.title = (btn.disabled ? (sel.length ? 'Only for shapes that can have a fill: rectangles, circles, polygons, clouds, closed polylines and freehand shapes, combined shapes, pipes and conveyors. '
      : 'Not for lines, arrows, text and dimensions: take a shape tool or select a shape. ') : '') + btn.dataset.tip;
    if (btn.disabled) hatchPop.classList.remove('open');
    btn.classList.toggle('active', !!kind);
    mark($('hatchPatBtns'), kind);
    if (hatchPop.classList.contains('open')) paintPics(hatchPop);
    const col = kind ? String(v('hatchColor') || '').toLowerCase() : '';
    if (col) { lastHatchColor = col; try { localStorage.setItem('dt.lastHatchColor', col); } catch (e) { /* this window only */ } }
    mark($('hatchColBtns'), col ? 'own' : '');
    mark($('hatchSw'), col);
    const why = 'Only with a hatch: choose a pattern first.';
    for (const id of ['hatchAngRow', 'hatchScRow', 'hatchColModeRow', 'hatchOpRow', 'hatchWRow']) rowOff($(id), !kind, why);
    rowOff($('hatchSwRow'), !kind || !col, kind ? "Like the line: the hatch has the colour of the shape's line." : why);
    for (const id of ['hatchAngle', 'hatchScale', 'hatchOpacity', 'hatchWidth']) $(id).disabled = !kind;
    setVal($('hatchAngle'), String(parseFloat(Number(v('hatchAngle') || 0).toFixed(2))));
    setVal($('hatchScale'), String(parseFloat(Number(v('hatchScale') || 1).toFixed(2))));
    setVal($('hatchOpacity'), String(Math.round((v('hatchOpacity') == null ? 1 : v('hatchOpacity')) * 100)));
    const auto = !!kind && !!v('hatchAuto'); // round 53d: Auto shows the width it has now
    $('hatchAutoBtns').querySelector('button').classList.toggle('active', auto);
    $('hatchAutoBtns').querySelector('button').disabled = !kind;
    const ws = s || { hatch: kind, hatchScale: v('hatchScale'), hatchAuto: auto, hatchWidth: v('hatchWidth') };
    setVal($('hatchWidth'), String(parseFloat(Number(auto ? DT.hatchAutoWidth(ws) : v('hatchWidth') || DT.HATCH_STD.hatchWidth).toFixed(2))));
    $('hatchNote').textContent = own.length ? (own.length > 1 ? own.length + ' objects selected' : 'Selected object') : memOk ? 'For the next ' + STYLE_NAMES[DT.styleTool()] : '';
  }

  // ---------- right-click menu (round 18) ----------
  // On objects: Cut, Copy, Paste, Duplicate, Delete, Shape (other form), Copy style; on empty canvas: Paste,
  // Select all. Each entry shows its key; entries that do not apply are greyed out. Esc or a click
  // outside closes it. tools.js decides when it may open and selects the object under the mouse first.
  const ctxPop = $('ctxPop'), ctxSub = $('ctxSub');
  function closeCtx() { ctxPop.classList.remove('open'); ctxSub.classList.remove('open'); DT.preview.clear(); }
  function ctxItem(box, html, key, enabled, run, sub) {
    const b = document.createElement('button');
    b.innerHTML = '<span class="ck">' + html + '</span><span class="kb">' + key + '</span>';
    b.disabled = !enabled;
    if (sub) b.classList.add('hasSub');
    b.onmouseenter = function () { if (sub) sub(b); else if (!ctxSub.contains(box)) ctxSub.classList.remove('open'); }; // an entry of the main menu closes the submenu
    b.onclick = function () {
      if (sub) return sub(b);
      closeCtx();
      run();
    };
    box.appendChild(b);
    return b;
  }
  function placePop(pop, x, y, alt) { // inside the window; alt: x where it goes if there is no room on the right
    pop.classList.add('open');
    const w = pop.offsetWidth, h = pop.offsetHeight;
    pop.style.left = Math.max(4, x + w > window.innerWidth - 4 ? (alt != null ? alt - w : window.innerWidth - 4 - w) : x) + 'px';
    pop.style.top = Math.max(4, Math.min(y, window.innerHeight - h - 4)) + 'px';
  }
  function shapeSub(btn) { // the forms of the selected boxes
    const box = $('ctxSubBtns'), boxes = DT.selected().filter(function (x) { return x.type === 'box'; });
    box.innerHTML = '';
    [['rect', 'Rectangle'], ['round', 'Rounded rectangle'], ['ellipse', 'Circle / oval'], ['triangle', 'Triangle'], ['rtriangle', 'Right-angled triangle'], ['diamond', 'Diamond'],
      ['pentagon', 'Pentagon'], ['hexagon', 'Hexagon'], ['octagon', 'Octagon'], ['cloud', 'Revision cloud']].forEach(function (k) {
      const b = ctxItem(box, svg(ICON[k[0]], 16) + k[1], '', true, function () {
        for (const x of boxes) if (k[0] === 'cloud' && x.bump == null) x.bump = DT.toolStyle('cloud').bump;
        for (const x of boxes) if (DT.POLY_KINDS.has(k[0]) && x.kind !== k[0]) { // a polygon keeps the rounding it shows (round 34b)
          const r = DT.cornerR(x);
          if (r > 0) x.radius = r; else delete x.radius;
        }
        apply({ kind: k[0] });
      });
      b.classList.toggle('active', boxes.length > 0 && boxes.every(function (x) { return x.kind === k[0]; }));
    });
    const r = btn.getBoundingClientRect();
    placePop(ctxSub, r.right + 2, r.top - 5, r.left - 2);
  }
  // round 31: lines and open polylines can become pipes; the bend of one corner of a pipe (submenu)
  function pipeable(x) { return !x.pipe && (x.type === 'line' || (x.type === 'poly' && !x.closed && x.contours.length === 1)); }
  function bendSub(btn, s, i) {
    const box = $('ctxSubBtns');
    box.innerHTML = '';
    for (const it of DT.pipeCornerItems(s, i)) {
      const on = it[0].indexOf('✓ ') === 0, b = ctxItem(box, it[0].replace('✓ ', '').replace('Bend here: ', ''), '', it[2], it[3]);
      b.classList.toggle('active', on);
    }
    const r = btn.getBoundingClientRect();
    placePop(ctxSub, r.right + 2, r.top - 5, r.left - 2);
  }
  // round 57: Arrows ▸ of the right-click menu on conveyors: Off / One way / Reverse / Both for all selected ones (one undo
  // step), the one they all have marked
  function convArrowSub(btn, convs) {
    const box = $('ctxSubBtns');
    box.innerHTML = '';
    [['off', 'Off'], ['one', 'One way'], ['rev', 'Reverse'], ['both', 'Both']].forEach(function (k) {
      const b = ctxItem(box, k[1], '', true, function () {
        for (const x of convs) DT.setConv(x, { arrows: k[0] });
        DT.commit();
      });
      b.classList.toggle('active', convs.every(function (x) { return x.conv.arrows === k[0]; }));
    });
    const r = btn.getBoundingClientRect();
    placePop(ctxSub, r.right + 2, r.top - 5, r.left - 2);
  }
  // A small menu at the mouse with the given entries: [text, key, enabled, run], null = a thin line
  // (round 20: also for the colour swatches and the points of Edit points).
  function menu(cx, cy, items) {
    closeCtx();
    const box = $('ctxBtns');
    box.innerHTML = '';
    for (const it of items) {
      if (it) ctxItem(box, it[0], it[1], it[2], it[3]); else box.appendChild(document.createElement('hr'));
    }
    placePop(ctxPop, cx + 2, cy + 2);
  }
  // hit: the object right-clicked (Edit points works on it, also inside a group)
  function contextMenu(cx, cy, sp, onObject, hit) {
    closePops();
    closeCtx();
    const box = $('ctxBtns'), sel = DT.selected(), any = sel.length > 0;
    DT.clipReadable().then(function (readable) {
      const pasteOk = DT.canPaste() || readable;
      box.innerHTML = '';
      if (onObject) {
        ctxItem(box, 'Cut', 'Ctrl+X', any, function () { DT.menuCopy(true); });
        ctxItem(box, 'Copy', 'Ctrl+C', any, function () { DT.menuCopy(false); });
        ctxItem(box, 'Paste', 'Ctrl+V', pasteOk, function () { DT.menuPaste(sp); });
        ctxItem(box, 'Duplicate', 'Ctrl+D', any, function () { DT.duplicate(); });
        ctxItem(box, 'Delete', 'Del', any, function () { DT.deleteSel(); });
        box.appendChild(document.createElement('hr'));
        if (hit && hit.type === 'snap') ctxItem(box, 'Name…', '', true, function () { nameSnap(hit); }); // round 23
        if (hit && DT.canEditPoints(hit)) ctxItem(box, 'Edit points', 'E', !hit.locked, function () { DT.editPoints(hit); });
        if (hit && (DT.joinable(hit) || DT.isPipe(hit))) { // round 21: from the end nearer to where it was right-clicked
          const wp = DT.fromScreen(sp), ends = DT.lineEnds(hit), d = function (q) { return Math.hypot(q.x - wp.x, q.y - wp.y); };
          ctxItem(box, hit.pipe ? 'Continue pipe' : 'Continue line', '', !hit.locked, function () { DT.continueLine(hit, d(ends[0]) < d(ends[1]) ? 'start' : 'end'); });
        }
        // round 31: a pipe's corner gets its own bend; lines and open polylines become pipes
        const corner = hit && hit.pipe ? DT.pipeCornerAt(hit, DT.fromScreen(sp), 8 / DT.view.zoom) : -1;
        if (corner > 0) ctxItem(box, 'Bend at this corner', svg('<path d="M5.5 3.5L9 7l-3.5 3.5"/>', 14, 14), true, null, function (btn) { bendSub(btn, hit, corner); });
        const toPipe = sel.filter(pipeable);
        if (hit && pipeable(hit) && toPipe.length) {
          ctxItem(box, toPipe.length > 1 ? 'Make pipes' : 'Make pipe', '', !toPipe.some(function (x) { return x.locked; }), function () {
            const made = toPipe.map(DT.makePipe).filter(Boolean);
            DT.sel = new Set(made.map(function (x) { return x.id; }));
            DT.commit();
            DT.toast((made.length > 1 ? made.length + ' pipes ' : 'Pipe ') + (made[0] ? made[0].pipe.dn + ', bends ' + made[0].pipe.bend : '') + '. Size and bends: rest the mouse on the pipe tool (I).');
          });
        }
        // round 33: lines, arrows, bent lines and polylines the other way round (the arrowheads swap ends)
        // round 57: on conveyors it turns their arrows round (One way <-> Reverse; Off and Both stay), on all selected ones
        const rev = sel.filter(DT.reversible), convs = sel.filter(DT.isConv), locked = function (x) { return x.locked; };
        const cflip = convs.filter(function (x) { return x.conv.arrows === 'one' || x.conv.arrows === 'rev'; });
        if (hit && ((DT.reversible(hit) && rev.length) || DT.isConv(hit))) ctxItem(box, 'Reverse direction', '', (rev.length + cflip.length) > 0 && !rev.concat(convs).some(locked), function () {
          rev.forEach(DT.reverseLine);
          for (const x of cflip) x.conv.arrows = x.conv.arrows === 'one' ? 'rev' : 'one';
          DT.commit();
        });
        if (hit && DT.isConv(hit) && convs.length) { // round 57: the arrows (submenu) and the label of the selected conveyors
          const cl = !convs.some(locked);
          ctxItem(box, 'Arrows', svg('<path d="M5.5 3.5L9 7l-3.5 3.5"/>', 14, 14), cl, null, function (btn) { convArrowSub(btn, convs); });
          const shown = convs.every(function (x) { return x.conv.label && !!x.text; });
          ctxItem(box, shown ? 'Hide label' : 'Show label', '', cl, function () {
            for (const x of convs) DT.setConv(x, { label: !shown });
            DT.commit();
          });
        }
        if (sel.filter(DT.joinable).length > 1) DT.preview.attach(ctxItem(box, 'Join lines', 'J', !sel.some(function (x) { return x.locked; }), function () { DT.joinLines(); }), 'joinLines');
        if (sel.some(function (x) { return x.type === 'box'; })) ctxItem(box, 'Shape', svg('<path d="M5.5 3.5L9 7l-3.5 3.5"/>', 14, 14), true, null, shapeSub);
        // round 63 (his wish): one click takes the fill or the hatch off; shown when a selected object has one (like Join lines,
        // Shape), on all selected objects that have it (the others stay as they are), one undo step; as choosing no fill / Off
        // in the bar (the tool that draws each kind remembers it), also on locked objects (style changes work on them)
        const filled = sel.filter(function (x) { const f = DT.drawnStyle(x, 'fill'); return !!f && f !== 'none'; });
        const hatched = sel.filter(function (x) { return DT.canHatch(x) && !!DT.hatchOf(x); });
        const takeOff = function (list, patch) { for (const x of list) DT.applyTo(x, patch); DT.rememberStyle(list, patch); DT.commit(); };
        if (filled.length) ctxItem(box, 'Remove fill', '', true, function () { takeOff(filled, { fill: 'none' }); });
        if (hatched.length) ctxItem(box, 'Remove hatch', '', true, function () { takeOff(hatched, { hatch: '' }); });
        ctxItem(box, 'Copy style', '', any, function () { DT.startBrush(); });
        // Select all, and all objects of the right-clicked object's kind (round 24c, his wish: all rectangles, all texts …,
        // also inside groups and locked ones); its style onto all of its kind (round 30b, his wish: for every kind, not
        // only dimensions), from the right-clicked object, else the first selected one; not for snap points (no style)
        const kind = hit || sel[0];
        box.appendChild(document.createElement('hr'));
        ctxItem(box, 'Select all', 'Ctrl+A', true, function () { DT.selectAll(); });
        if (kind) ctxItem(box, 'Select all ' + DT.kindOf(kind).name, '', true, function () { DT.selectKind(kind); });
        if (kind && kind.type !== 'snap') ctxItem(box, 'Apply this style to all ' + DT.kindOf(kind).name, '', DT.countKind(kind) > 1, function () { DT.styleToKind(kind); });
      } else {
        ctxItem(box, 'Paste', 'Ctrl+V', pasteOk, function () { DT.menuPaste(sp); });
        ctxItem(box, 'Select all', 'Ctrl+A', DT.doc.shapes.some(function (x) { return !DT.isPlan(x); }), function () { DT.selectAll(); });
        if ((DT.doc.xlines || []).length) ctxItem(box, 'Delete all construction lines', 'Shift+X', true, function () { DT.clearXlines(); });
        // round 38: Copy style with nothing selected starts by picking the object whose style is copied
        ctxItem(box, 'Copy style', '', DT.doc.shapes.some(function (x) { return x.type !== 'snap'; }), function () { DT.startBrush(); });
        // round 33b: the styles the tools remember back to the first-start ones, after asking (round 61: those of this drawing)
        box.appendChild(document.createElement('hr'));
        ctxItem(box, 'Reset styles of all tools', '', !DT.stylesAreDefault(), function () {
          openDialog($('dlgStyleReset')).then(function (r) {
            if (r !== 'ok') return;
            DT.resetToolStyles();
            DT.refresh();
            DT.toast('Every tool draws with its first style again in this drawing. The objects already drawn are unchanged.');
          });
        });
      }
      placePop(ctxPop, cx + 2, cy + 2);
    });
  }
  document.addEventListener('mousedown', function (e) {
    if (!ctxPop.contains(e.target) && !ctxSub.contains(e.target)) closeCtx();
  }, true);
  window.addEventListener('blur', closeCtx);
  window.addEventListener('resize', closeCtx);
  DT.canvas.addEventListener('wheel', closeCtx, { passive: true });

  // common text heights: a small list of our own under the chevron (the browser's own dropdown did not fit the look)
  $('btnTextH').innerHTML = svg('<path d="M4 5.5l3 3 3-3"/>', 14, 14);
  for (const f of TEXT_HEIGHTS) {
    const t = f === 1 ? '1.0' : String(f); // round 58: 1.0 like the list he agreed
    addBtn($('textHBtns'), t + '<span>mm</span>', 'Text height ' + t + ' mm', f, function () {
      $('textHPop').classList.remove('open');
      apply({ textH: f });
    });
  }
  popup($('btnTextH'), $('textHPop'), $('textHIn').closest('.fld'));
  $('textHIn').onchange = function () {
    const v = DT.parseNum(this.value);
    if (v > 0) apply({ textH: Math.min(150, Math.max(0.3, v)) }); else DT.refresh();
  };

  function single() { const s = DT.selected(); return s.length === 1 ? s[0] : null; }
  function lineLen(s) { return Math.hypot(s.x2 - s.x1, s.y2 - s.y1); }
  function lineAng(s) { return (Math.atan2(s.y2 - s.y1, s.x2 - s.x1) * 180) / Math.PI; }
  function setLine(s, len, ang) {
    const a = (ang * Math.PI) / 180;
    s.x2 = s.x1 + Math.cos(a) * len; s.y2 = s.y1 + Math.sin(a) * len;
  }
  // Number fields of the bars. A click selects the whole value, so typing replaces it (round 17b: the
  // cursor landed in front of the number, and "+3" became "+34"). In the size and position fields:
  // typed into a replaced or emptied field: "500" = 500, "+500" = 500 more, "-500" = 500 less,
  // "=-500" = -500 (DT.parseEntry). Typed into the shown value instead (cursor placed with a second
  // click): the whole text is worked out, so "38+3" = 41.
  ['geoW', 'geoH', 'geoR', 'geoX', 'geoY', 'geoA', 'convWIn', 'convHIn', 'widthIn', 'textHIn', 'gridSize', 'fillOpacity', 'lineOpacity', 'picOpacity',
    'keyTol', 'inFillOpacity', 'bwLevelIn', 'planLineIn', 'inGapIn', 'hatchAngle', 'hatchScale', 'hatchOpacity', 'hatchWidth'].forEach(function (id) { // round 35, 35c; the hatch: round 53
    const el = $(id);
    let focusing = false;
    el.addEventListener('mousedown', function () { focusing = document.activeElement !== el; });
    el.addEventListener('mouseup', function (e) { if (focusing) { e.preventDefault(); el.select(); } focusing = false; });
    el.addEventListener('focus', function () { el.select(); el.dataset.fresh = ''; el.dataset.now = el.value; });
    el.addEventListener('beforeinput', function () {
      if (el.dataset.fresh === '') el.dataset.fresh = el.selectionStart === 0 && el.selectionEnd === el.value.length ? '1' : '0';
    });
    el.addEventListener('input', function () { if (!el.value) el.dataset.fresh = '1'; });
  });
  function typed(el, now, parse) {
    return el.dataset.fresh === '0' ? parse(el.value) : DT.parseEntry(el.value, now, parse);
  }
  // an open polyline (round 21): its size field is L, the length along it
  function openPoly(s) { return !!s && s.type === 'poly' && !s.closed; }
  function selWidth(s) {
    if (!s) return DT.sel.size > 1 ? DT.boundsOf(DT.selected()).w : 0;
    return s.type === 'line' ? DT.lineLen(s) : s.type === 'dim' || s.type === 'conv' ? lineLen(s) : openPoly(s) ? DT.pathLen(s) : DT.size(s).w;
  }
  function selHeight(s) { return s ? DT.size(s).h : DT.sel.size > 1 ? DT.boundsOf(DT.selected()).h : 0; }
  $('geoW').onchange = function () {
    const s = single(), v = typed(this, selWidth(s), DT.parseLen);
    if (!s && DT.sel.size > 1 && v > 0) scaleSel(v, null);
    if (s && v > 0) {
      if (s.type === 'line' && DT.arcOf(s)) { const k = v / DT.lineLen(s); setLine(s, lineLen(s) * k, lineAng(s)); s.bend *= k; } // arc: L is its length
      else if (s.type === 'line' || s.type === 'conv') setLine(s, v, lineAng(s)); // a conveyor (round 50): its length from the start
      else if (openPoly(s)) { // the whole polyline larger or smaller around its first point, every piece by the same factor
        const n = s.contours[0][0];
        for (let i = 0; i < (s.pipe ? 8 : 1); i++) { // a pipe's bends keep their radius: a few steps until the length fits (round 31)
          const k = v / (DT.pathLen(s) || v);
          if (Math.abs(k - 1) < 1e-9) break;
          DT.scalePts(s, DT.clone(s), n.x, n.y, k, k);
        }
      }
      else if (s.type === 'box' || DT.isPic(s)) { if (s.lockAspect) s.h = (s.h * v) / s.w; s.w = v; }
      else if (DT.isPointShape(s)) scaleFree(s, v, null);
    }
    DT.commit();
  };
  $('geoH').onchange = function () {
    const s = single(), v = typed(this, selHeight(s), DT.parseLen);
    if (!s && DT.sel.size > 1 && v > 0) scaleSel(null, v);
    if (s && (s.type === 'box' || DT.isPic(s)) && v > 0) { if (s.lockAspect) s.w = (s.w * v) / s.h; s.h = v; }
    else if (s && DT.isPointShape(s) && v > 0) scaleFree(s, null, v);
    DT.commit();
  };
  // several shapes: scale all of them around their common centre to the typed width or height;
  // the lock keeps the proportions when all lockable shapes in the selection are locked
  function lockables(sel) { return sel.filter(function (x) { return x.type === 'box' || DT.isPic(x) || DT.isPointShape(x); }); }
  function allLocked(sel) { const l = lockables(sel); return l.length > 0 && l.every(function (x) { return x.lockAspect; }); }
  function scaleSel(w, h) {
    const sel = DT.selected(), b = DT.boundsOf(sel);
    let sx = w && b.w ? w / b.w : 1, sy = h && b.h ? h / b.h : 1;
    if (allLocked(sel)) { if (w) sy = sx; else sx = sy; }
    for (const s of sel) DT.scaleShape(s, DT.clone(s), b.x + b.w / 2, b.y + b.h / 2, sx, sy);
  }
  // freehand line or combined shape: scale around its centre to the typed width or height
  function scaleFree(s, w, h) {
    const b = DT.aabb(s);
    let sx = w && b.w ? w / b.w : 1, sy = h && b.h ? h / b.h : 1;
    if (s.lockAspect) { if (w) sy = sx; else sx = sy; }
    DT.scalePts(s, s, b.x + b.w / 2, b.y + b.h / 2, sx, sy);
  }
  // proportion lock: stored on the shape, so each shape remembers it
  $('btnLock').onclick = function () {
    const sel = DT.selected(), boxes = lockables(sel);
    if (!boxes.length) return;
    const on = sel.length > 1 ? !allLocked(sel) : !boxes[0].lockAspect;
    for (const b of boxes) b.lockAspect = on;
    DT.commit();
  };
  // corner radius of the selected rectangles (round 17e): more than 0 makes them rounded, 0 makes them sharp;
  // round 34b: also the polygon forms of the Triangle button, which keep their kind (only "radius" changes)
  function cornerBoxes() { return DT.selected().filter(function (x) { return x.type === 'box' && (x.kind === 'rect' || x.kind === 'round' || DT.POLY_KINDS.has(x.kind)); }); }
  $('geoR').onchange = function () {
    const boxes = cornerBoxes(), v = boxes.length ? typed(this, DT.cornerR(boxes[0]), DT.parseLen) : NaN;
    if (!isNaN(v)) {
      for (const b of boxes) {
        if (DT.POLY_KINDS.has(b.kind)) { if (v > 0) b.radius = v; else delete b.radius; }
        else if (v > 0) { b.kind = 'round'; b.radius = v; } else { b.kind = 'rect'; delete b.radius; }
      }
    }
    DT.commit();
  };
  // the selected construction line (round 19b: its X, Y and angle can be typed like those of a shape)
  function selXline() { return !DT.sel.size && DT.xsel ? DT.xlineById(DT.xsel) : null; }
  function xlineAng(x) { return ((Math.atan2(-x.dy, x.dx) * 180) / Math.PI + 360) % 180; } // Y up, 0..180
  $('geoA').onchange = function () {
    const xs = selXline();
    if (xs) { // turns it around its point
      const v = typed(this, xlineAng(xs), DT.parseAngle);
      if (!isNaN(v)) { const a = (v * Math.PI) / 180; xs.dx = Math.cos(a); xs.dy = -Math.sin(a); delete xs.x2; delete xs.y2; }
      return DT.commit();
    }
    const s = single(), ln = s && (s.type === 'line' || s.type === 'conv'), v = s ? typed(this, ln ? lineAng(s) : s.rot || 0, DT.parseAngle) : NaN;
    if (s && !isNaN(v)) { if (ln) setLine(s, lineLen(s), v); else s.rot = v; }
    DT.commit();
  };
  // X and Y: moves the selection so that its reference point (DT.refPoint) gets the typed position;
  // locked objects stay where they are, as when nudging. A construction line moves by its point.
  function moveSelTo(axis, el) {
    const xs = selXline();
    if (xs) {
      const now = DT.coordOf(xs), v = typed(el, now[axis], DT.parseLen);
      if (!isNaN(v)) DT.moveXline(xs, axis === 'x' ? v - now.x : 0, axis === 'y' ? now.y - v : 0);
      return DT.commit();
    }
    const np = DT.points.ref(); // Edit points (round 20): the selected points move
    if (np) {
      const now = DT.coordOf(np), v = typed(el, now[axis], DT.parseLen);
      if (!isNaN(v) && DT.points.moveBy(axis === 'x' ? v - now.x : 0, axis === 'y' ? now.y - v : 0)) return;
      return DT.refresh();
    }
    const sel = DT.selected(), p = sel.length && DT.refPoint(sel);
    if (p) {
      const now = DT.coordOf(p), v = typed(el, now[axis], DT.parseLen);
      if (!isNaN(v)) {
        const dx = axis === 'x' ? v - now.x : 0, dy = axis === 'y' ? now.y - v : 0; // Y goes up, world y down
        for (const s of sel) if (!s.locked) DT.moveFrom(s, s, dx, dy);
      }
    }
    DT.commit();
  }
  $('geoX').onchange = function () { moveSelTo('x', this); };
  $('geoY').onchange = function () { moveSelTo('y', this); };

  // ---------- up / down keys and the mouse wheel in number fields (round 27) ----------
  // Once a field has the focus, Up / Down and the wheel over it step its value (Shift: bigger steps); the wheel over a
  // field without the focus does nothing, over the drawing it zooms as always. A step works from the number the field
  // shows, so 2.35 m + 1 = 3.35 m and back exactly 2.35 m (rounded to 9 places against floating-point noise). spec:
  // step, big (the step with Shift, default 10 steps), min, max (numbers or functions; a step beyond them stops there),
  // pos (only more than 0), list (step through these values instead), run(el) (applies the field's text; default its
  // change handler, live: one undo step for a burst of steps), commit (false: no undo step, the array panel), wheel (the
  // wheel's step when it differs from Up / Down, round 41: the % fields; it goes to the next multiple of it, 37 -> 40 / 35).
  let burst = null; // { el, t }: steps in a row on one field, one undo step when they end
  function endBurst() {
    if (!burst) return;
    clearTimeout(burst.t); burst = null;
    DT.commit();
  }
  function runLive(el) { // the field's change handler with the drawing redrawn but no undo step yet
    const c = DT.commit;
    stepEl = el; DT.commit = DT.refresh;
    try { el.onchange(); } finally { DT.commit = c; stepEl = null; }
    el.dataset.now = el.value; // "+5" typed next adds to the new value
  }
  function limit(v) { return typeof v === 'function' ? v() : v; }
  function nextValue(spec, v, dir, shift, wheel) {
    if (spec.list && (wheel || !spec.step)) { // round 66: a list with its own `step` (text height): the list on the wheel only
      const l = spec.list.filter(function (x) { return dir > 0 ? x > v + 1e-9 : x < v - 1e-9; });
      return l.length ? l[dir > 0 ? 0 : l.length - 1] : null;
    }
    const min = limit(spec.min), max = limit(spec.max);
    // round 43c: a field with `keep` steps by `wheel` on the wheel and by `step` on the keys, both keeping its decimals;
    // Shift ten times each (`wheelBig` / `big`)
    const st = wheel && spec.keep ? (shift ? spec.wheelBig || spec.wheel * 10 : spec.wheel) : shift ? spec.big || spec.step * 10 : spec.step;
    let n = Math.round((v + dir * st) * 1e9) / 1e9;
    if (wheel && spec.wheel && !shift && !spec.keep) { // round 41: on the wheel's grid, so values come back to round numbers
      const w = spec.wheel, k = v / w;
      n = Math.round((dir > 0 ? Math.floor(k + 1e-9) + 1 : Math.ceil(k - 1e-9) - 1) * w * 1e9) / 1e9;
    }
    if (spec.grid && !(wheel && spec.wheel && !shift)) { // round 43b: on whole 0.01 mm (a value between goes to the next one first)
      const g = spec.grid, k = v / g, on = Math.abs(k - Math.round(k)) < 1e-6;
      if (!on && !shift) n = (dir > 0 ? Math.ceil(k) : Math.floor(k)) * g;
      n = Math.round(Math.round(n / g) * g * 1e9) / 1e9;
    }
    if (max != null && n > max) { if (v >= max) return null; n = max; }
    if (min != null && n < min) { if (v <= min) return null; n = min; }
    if (spec.pos && n <= 0) return null;
    return n;
  }
  function stepField(el, spec, dir, shift, wheel) {
    if (el.disabled || el.readOnly || document.activeElement !== el) return; // read-only: the size of a shape being drawn
    const run = spec.run || runLive, live = spec.commit !== false;
    const later = function () { // the undo step comes when the steps stop (or the field loses the focus)
      if (!live) return;
      if (!burst) burst = { el: el, t: 0 };
      clearTimeout(burst.t);
      burst.t = setTimeout(endBurst, 800);
    };
    if (burst && burst.el !== el) endBurst();
    if (!/^\s*-?(\d+([.,]\d*)?|[.,]\d+)\s*%?\s*$/.test(el.value)) { run(el); later(); } // a typed entry ("+3", "4+3") counts first; "100%" is a plain value
    const v = DT.parseNum(el.value);
    if (!isFinite(v)) return;
    const n = nextValue(spec, v, dir, shift, wheel);
    if (n === null || n === v) return;
    el.value = String(n);
    el.dataset.fresh = '0'; // the plain number, not "+n"
    delete el.dataset.orig; // round 54: after a step Esc keeps the stepped value
    run(el);
    el.dataset.fresh = '';
    el.select(); // typing still replaces the value
    later();
  }
  // round 54: the value a number field showed before typing started, for Esc (docs/design/fields.md); a step or leaving
  // the field makes the shown value count
  document.addEventListener('beforeinput', function (e) {
    const t = e.target;
    if (t.tagName === 'INPUT' && t.closest('.fld') && t.dataset.orig == null) t.dataset.orig = t.value;
  }, true);
  document.addEventListener('focusout', function (e) { if (e.target.dataset) delete e.target.dataset.orig; }, true);
  function stepper(el, spec) {
    let acc = 0;
    el.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      e.preventDefault(); // no cursor move, no nudging
      stepField(el, spec, e.key === 'ArrowUp' ? 1 : -1, e.shiftKey);
    });
    el.addEventListener('blur', endBurst);
    // the wheel over the whole field box (letter and unit too); Shift turns a wheel sideways in Windows (deltaX)
    (el.closest('.fld') || el).addEventListener('wheel', function (e) {
      if (document.activeElement !== el || el.disabled) return;
      e.preventDefault();
      const d = e.deltaY || e.deltaX;
      if (!d) return;
      if (e.deltaMode || Math.abs(d) >= 50) acc = d; // a mouse: one step per notch
      else { acc += d; if (Math.abs(acc) < 50) return; } // a touchpad: small amounts add up
      const dir = acc < 0 ? 1 : -1; // wheel up = more
      acc = 0;
      stepField(el, spec, dir, e.shiftKey, true);
    }, { passive: false });
  }
  // the drawing's unit: 1 m, 1 cm or 1 mm per step; the corner radius at most half the shorter side (a polygon: DT.maxCornerR)
  // round 43c, his wish: the wheel 1 unit (rough, as before), Up / Down 0.1 unit (fine); Shift 10 units / 1 unit; the decimals stay
  const FINE = { step: 0.1, big: 1, wheel: 1, wheelBig: 10, keep: true };
  const UNIT_STEP = Object.assign({}, FINE);
  stepper($('geoW'), Object.assign({ pos: true }, FINE));
  stepper($('geoH'), Object.assign({ pos: true }, FINE));
  stepper($('geoR'), Object.assign({ min: 0, max: function () {
    const b = cornerBoxes();
    return b.length ? Math.min.apply(null, b.map(DT.maxCornerR)) * DT.doc.mmPerUnit / DT.UNITS[DT.doc.unit] : null;
  } }, FINE));
  stepper($('geoX'), UNIT_STEP);
  stepper($('geoY'), UNIT_STEP);
  // round 54 (docs/design/fields.md): every angle field steps 1° per key (fine) and 15° per wheel notch to the next multiple
  // of 15 (rough: 0, 15, 30, 45, 90 …), Shift 15° for both; was 1° for keys and wheel, like the hatch angle since round 53
  const ANGLE = { step: 1, wheel: 15, big: 15 };
  stepper($('geoA'), ANGLE);
  stepper($('widthIn'), { step: 0.01, wheel: 0.1, big: 1, min: 0.05, max: 20, grid: 0.01 }); // round 43b, his wish: Up / Down 0.01 mm (fine), the wheel 0.1 mm (rough, to the next 0.1); Shift 1 mm
  // round 66, his wish: the wheel walks the list (0.7, 1.0, 1.2, 1.4 …), Up / Down 0.1 mm (fine; first agreed 0.01, then his
  // change to 0.1 in the same round), Shift + Up / Down 1 mm; a typed value between (1.45) goes to the next 0.1 first
  stepper($('textHIn'), { list: TEXT_HEIGHTS, step: 0.1, big: 1, grid: 0.1, min: 0.3, max: 150 });
  stepper($('gridSize'), Object.assign({ pos: true }, FINE));
  // the % fields (round 41, his wish): Up / Down 1 %, the wheel 5 % (to the next multiple of 5); Shift as before
  stepper($('fillOpacity'), { step: 1, wheel: 5, big: 25, min: 10, max: 100 });
  stepper($('lineOpacity'), { step: 1, wheel: 5, big: 25, min: 10, max: 100 }); // round 54
  stepper($('picOpacity'), { step: 1, wheel: 5, big: 25, min: 10, max: 100 });
  stepper($('inFillOpacity'), { step: 1, wheel: 5, big: 25, min: 10, max: 100 }); // round 35
  stepper($('keyTol'), { step: 1, wheel: 5, big: 5, min: 0, max: 60 });
  stepper($('bwLevelIn'), { step: 1, wheel: 5, big: 25, min: 5, max: 95 }); // round 35c: fields instead of sliders
  stepper($('planLineIn'), { list: DT.PLAN_LINES });
  stepper($('inGapIn'), { step: 1, big: 5, min: 0, max: DT.IN_GAPS });
  // round 53, the hatch: angle 1° (the wheel to the next 15°), scale 0.1 (the wheel 0.5), opacity as the % fields, width as the bar's
  stepper($('hatchAngle'), ANGLE);
  stepper($('hatchScale'), { step: 0.1, wheel: 0.5, big: 1, min: DT.HATCH_SCALE[0], max: DT.HATCH_SCALE[1], grid: 0.01 });
  stepper($('hatchOpacity'), { step: 1, wheel: 5, big: 25, min: 10, max: 100 });
  stepper($('hatchWidth'), { step: 0.01, wheel: 0.1, big: 1, min: DT.HATCH_WIDTH[0], max: DT.HATCH_WIDTH[1], grid: 0.01 });

  // ---------- pictures and plans ----------
  function pictures() { return DT.selected().filter(function (x) { return x.type === 'image'; }); }
  $('btnRealSize').innerHTML = svg(ICON.realsize, 16); // round 59: the icon only, in the Modify group
  // a single PDF plan: only it has a real scale of its own (a picture plan has none)
  function scalablePlan() { const s = single(); return DT.isPdfPlan(s) ? s : null; }
  [['two', 'realsize', 'With two points…', 'On a distance you know, for everything',
    'Click both ends of a distance you know in the selection (a dimension, a scale bar) and type its real length. The selection is enlarged or reduced to fit; the drawing scale stays.',
    function () { DT.startRealSize(); }],
  ['fac', 'scalef', 'By a factor…', 'Type 2 for double, 0.5 for half',
    'Click the point that stays put (or press Enter for the middle), then type the factor: 2 = double, 0.5 = half, 150 %. The selection follows as you type; Enter applies it. Not for locked objects; the drawing scale stays.',
    function () { DT.startScaleFactor(); }],
  ['plan', 'planScale', 'Plan scale…', 'Type the scale of the selected PDF plan',
    'Type the scale the selected PDF plan was drawn in (for example 1:500); it is resized around its middle. Also for locked plans.',
    function () { const s = scalablePlan(); if (s) DT.io.planScale(s); }]].forEach(function (m) {
    addBtn($('resizeBtns'), svg(ICON[m[1]], 20) + '<div><b>' + m[2] + '</b><span>' + m[3] + '</span></div>', m[4], m[0], function () {
      $('resizePop').classList.remove('open');
      m[5]();
    });
  });
  popup($('btnRealSize'), $('resizePop'));
  $('btnRotRef').innerHTML = svg(ICON.rotref, 16); // round 59: replaces Straighten, the icon only
  $('btnRotRef').onclick = function () { if (DT.tool === 'rotref') DT.setTool('select'); else DT.startRotRef(); };
  // ---------- Crop (round 35b, his wish): one button, its forms in a panel that shows while the mouse rests on it ----------
  // The button crops with the form chosen last (DT.cropMode, picedit.js; Rectangle at first); a click while cropping ends it.
  const cropBtn = $('btnCrop'), cropPop = $('cropPop');
  let cropHover = false, cropShown = '';
  [['rect', 'crop', 'Rectangle', 'Drag the edges of the frame'],
    ['free', 'freecrop', 'Free shape', 'Click points or draw around the part to keep']].forEach(function (m) {
    addBtn($('cropBtns'), svg(ICON[m[1]], 20) + '<div><b>' + m[2] + '</b><span>' + m[3] + '</span></div>', m[3], m[0], function () {
      DT.setCropMode(m[0]);
      DT.startCropMode(single());
      if (cropHover) refreshCropPop(); // round 37e: stays open like the other hover panels; it closes when the mouse leaves
    });
  });
  $('cropBtns').appendChild(document.createElement('hr'));
  addBtn($('cropBtns'), svg(ICON.uncrop, 20) + '<div><b>Show everything again</b><span>Remove the crop (also a free shape)</span></div>',
    'The whole image or plan shows again', 'reset', function () { DT.resetCrop(single()); if (cropHover) refreshCropPop(); });
  hoverPanel(cropBtn, cropPop, function (on) { cropHover = on; refreshCropPop(); }, function () { return !cropBtn.disabled; }); // round 49: one at a time
  function refreshCropPop() {
    cropPop.classList.toggle('open', cropHover);
    if (!cropHover) return;
    const r = cropBtn.getBoundingClientRect(), one = single();
    cropPop.style.left = Math.max(4, Math.min(r.left, window.innerWidth - cropPop.offsetWidth - 4)) + 'px';
    cropPop.style.top = r.bottom + 4 + 'px';
    mark($('cropBtns'), DT.tool === 'fcrop' ? 'free' : DT.tool === 'crop' ? 'rect' : DT.cropMode);
    const can = !!(one && DT.isPic(one) && !one.locked);
    $('cropBtns').querySelectorAll('[data-v=rect], [data-v=free]').forEach(function (b) { b.disabled = !can; });
    $('cropBtns').querySelector('[data-v=reset]').disabled = !(one && DT.isPic(one) && DT.isCropped(one));
  }
  function showCropBtn() { // the button shows the form chosen last
    if (cropShown === DT.cropMode) return;
    cropShown = DT.cropMode;
    cropBtn.innerHTML = svg(ICON[cropShown === 'free' ? 'freecrop' : 'crop'], 16) + 'Crop';
  }
  // round 37d (his report: after the click the panel was gone, so the form could only be changed by leaving the button and
  // coming back): the panel stays open while the mouse is on the button or the panel, and picking the other form there
  // switches the crop that has just started; it closes when the mouse leaves, as before. Round 37e (his rule for every
  // hover panel: a click never closes it, only leaving it does): picking a form or Show everything again keeps it open too
  cropBtn.onclick = function () {
    if (DT.tool === 'crop' || DT.tool === 'fcrop') DT.setTool('select');
    else DT.startCropMode(single());
    if (cropHover) refreshCropPop();
  };

  // ---------- Background (round 35b): what becomes see-through; pictures only (a plan is a white page) ----------
  function onePicture() { const p = pictures(); return p.length ? p[0] : null; }
  function bgMode(s) { return !s ? '' : DT.keyColorOf(s) ? (s.keyAuto ? 'auto' : 'pick') : s.whiteKey ? 'white' : 'none'; }
  [['none', 'None', 'Nothing is see-through'],
    ['white', 'White', 'White and near-white become see-through (screenshots with a white background)'],
    ['auto', 'Auto', 'The tool finds the background colour itself (the most common colour along the edges of the image) and makes it see-through'],
    ['pick', 'Pick<br>colour\u2026', 'Then click the background of the image: that colour becomes see-through']].forEach(function (m) {
    addBtn($('bgBtns'), m[1], m[2], m[0], function () {
      if (m[0] === 'none') return apply({ whiteKey: false, keyColor: '', keyAuto: false });
      if (m[0] === 'white') return apply({ whiteKey: true, keyColor: '', keyAuto: false });
      if (m[0] === 'pick') { closePops(); return DT.tool === 'keypick' ? DT.setTool('select') : DT.startKeyPick(onePicture()); }
      let found = 0; // Auto: each picture its own background colour
      for (const x of pictures()) {
        const c = DT.autoKeyColor(x);
        if (!c) continue;
        Object.assign(x, { keyColor: c, keyAuto: true, whiteKey: false });
        if (x.keyTol == null) x.keyTol = DT.KEY_TOL;
        found++;
      }
      if (!found) return DT.toast('No background colour found along the edges of the image. Use "Pick colour…" and click the background.');
      DT.commit();
    });
  });
  $('btnBg').innerHTML = svg(ICON.bg, 16) + 'Background';
  popup($('btnBg'), $('bgPop'));
  $('picOpacity').onchange = function () {
    const v = opacityTyped(this);
    if (!isNaN(v)) apply({ opacity: v }); else DT.refresh();
  };

  // ---------- colours of the selected pictures and plans ----------
  // round 37b (his wish: narrower menus): the long options of the Mode rows on two lines
  const COLORS = [['', 'Original', 'The colours as they are'], ['grey', 'Grey', 'Shades of grey'],
    ['bw', 'Black and<br>white', 'Pure black and white, for scans and line drawings; "Turns black" below sets what turns black'],
    ['invert', 'Invert', 'Light and dark swapped, colours kept: a dark AutoCAD background turns light, the lines dark. Then make the Background see-through.']];
  // round 36: a row of the Image / PDF menus that does not apply now is greyed, not hidden; its tip then starts with why
  function rowOff(row, off, why) {
    row.classList.toggle('off', off);
    row.title = (off ? why + ' ' : '') + (row.dataset.tip || '');
  }
  function showColorPanel(o) { // o: a picture or a plan
    mark($('linesModeBtns'), (o && o.colors) || '');
    // round 37: Original or One colour; on Original the colours are greyed (a click on one still gives the lines that colour)
    const tint = DT.tintOf(o);
    if (tint) { lastTint = tint; try { localStorage.setItem('dt.lastTint', tint); } catch (e) { /* this window only */ } }
    mark($('tintModeBtns'), tint ? 'one' : '');
    mark($('picTintSw'), tint);
    rowOff($('tintSwRow'), !tint, 'Original: the lines keep their own colours.');
    const bw = !!(o && o.colors === 'bw');
    rowOff($('bwRow'), !bw, 'Only for Black and white: choose it in Mode above.');
    $('bwLevelIn').disabled = !bw;
    setVal($('bwLevelIn'), String(Math.round(DT.bwLevelOf(o) * 100)));
  }
  // the icons inside the fields of these menus (13 px grid like the other field icons)
  document.querySelector('.bwk').innerHTML = svg('<circle cx="6.5" cy="6.5" r="5"/><path d="M6.5 1.5a5 5 0 0 1 0 10z" fill="currentColor"/>', 13, 13);
  document.querySelector('.plk').innerHTML = svg('<rect x="1" y="5" width="11" height="3" fill="currentColor" stroke="none"/>', 13, 13);
  document.querySelector('.gapk').innerHTML = svg('<path d="M.5 6.5h4M8.5 6.5h4M4.5 3.5v6M8.5 3.5v6"/>', 13, 13);
  $('btnLines').innerHTML = svg(ICON.lines, 16) + 'Lines'; // round 35b: was "Colours"
  popup($('btnLines'), $('picColorPop'));
  for (const c of COLORS) addBtn($('linesModeBtns'), c[1], c[2], c[0], function () { apply({ colors: c[0] }); });
  // black and white: what turns black, in % (round 35c: a field, was a slider; stored 0.05 to 0.95)
  $('bwLevelIn').onchange = function () {
    const v = typed(this, DT.parseNum(this.dataset.now), pctOf);
    if (isFinite(v)) apply({ bwLevel: Math.min(95, Math.max(5, Math.round(v))) / 100 }); else DT.refresh();
  };
  // line colour (round 19): the lines in one colour, on top of the colours above. Round 37 (his wish): a switch Original /
  // One colour instead of the "none" square. One colour takes the colour the image had before Original was chosen (this
  // session), else the line colour used last, else the black of the text palette.
  let lastTint = '';
  try { lastTint = DT.tintOf({ tint: localStorage.getItem('dt.lastTint') }); } catch (e) { /* storage not available */ }
  const tintWas = {}; // id -> its colour before Original
  function tintables() { return DT.selected().filter(function (x) { return DT.accepts(x, 'tint'); }); }
  addBtn($('tintModeBtns'), 'Original', 'The lines keep their own colours', '', function () {
    for (const x of tintables()) if (DT.tintOf(x)) tintWas[x.id] = DT.tintOf(x);
    apply({ tint: '' });
  });
  addBtn($('tintModeBtns'), 'One colour', 'The lines in one colour: pick it below', 'one', function () {
    const o = tintables()[0];
    if (o && DT.tintOf(o)) return;
    apply({ tint: (o && tintWas[o.id]) || lastTint || PALETTES.text.cur[0] });
  });
  buildSwatches($('picTintSw'), 'tint', false, null, '', true);
  // ---------- round 35: tolerance of the see-through colour, and Fill inside (pictures) ----------
  popup($('btnFill'), $('fillPop'));
  $('keyTol').onchange = function () {
    const v = typed(this, DT.parseNum(this.dataset.now), pctOf);
    if (isFinite(v)) apply({ keyTol: Math.min(60, Math.max(0, Math.round(v))) / 100 }); else DT.refresh();
  };
  buildSwatches($('picFillSw'), 'inFill', false); // round 37: no "none" square, Off in the mode row is it
  // round 36: Off in the mode row does what the "none" swatch did
  // round 37c (his report: Off and Pick areas were marked together while picking): Off ends picking
  // round 42: All and Pick areas both take the bucket (All: Shift + click takes areas out) and the menu stays open, so
  // Close gaps can be changed while picking
  const endFillPick = function () { if (DT.tool === 'fillpick') DT.setTool('select'); };
  addBtn($('fillModeBtns'), 'Off', 'No fill inside', 'off', function () { endFillPick(); apply({ inFill: 'none' }); });
  [['all', 'All', 'Every area enclosed by the lines gets the colour at once; the outside stays as it is. Then Shift + click or drag over areas to leave them empty.'],
    ['pick', 'Pick<br>areas', 'Click or drag over enclosed areas of the image to fill them; Shift + click or drag empties them']].forEach(function (m) {
    addBtn($('fillModeBtns'), m[1], m[2], m[0], function () {
      const p = { inFillMode: m[0] }, s = onePicture();
      if (s && !DT.inFillOf(s)) p.inFill = DT.IN_FILL; // a mode needs a colour: the blue until another one is picked
      apply(p);
      DT.startFillPick(onePicture());
    });
  });
  // round 42: Clear areas, all picked areas at once (one undo step)
  $('btnClearAreas').innerHTML = svg(ICON.trash, 16) + 'Clear areas';
  $('btnClearAreas').onclick = function () {
    for (const x of pictures()) if (x.type === 'image' && x.inFillMode === 'pick') x.inSeeds = [];
    DT.commit();
  };
  $('inFillOpacity').onchange = function () {
    const v = opacityTyped(this);
    if (!isNaN(v)) apply({ inFillOpacity: v }); else DT.refresh();
  };
  // gap closing in pixels (round 35c: a field, was a slider); Up / Down and the wheel show the result at once, so a leak is seen
  $('inGapIn').onchange = function () {
    const v = typed(this, DT.parseNum(this.dataset.now), pctOf);
    if (isFinite(v)) apply({ inGap: Math.min(DT.IN_GAPS, Math.max(0, Math.round(v))) }); else DT.refresh();
  };
  function showPicFill(images) {
    const s = images[0] || null, key = DT.keyColorOf(s), fill = DT.inFillOf(s);
    // the buttons show what is on: Background and Lines blue, Fill with its colour in the icon
    $('btnBg').classList.toggle('active', images.some(function (x) { return x.whiteKey || DT.keyColorOf(x); }));
    $('btnFill').classList.toggle('active', !!fill);
    $('btnFill').innerHTML = svg('<rect x="2.5" y="2.5" width="11" height="11" rx="1.5"' + (fill ? ' fill="' + fill + '"' : '') + '/>', 16) + 'Fill';
    if (!s) { $('bgPop').classList.remove('open'); $('fillPop').classList.remove('open'); return; }
    mark($('bgBtns'), DT.tool === 'keypick' ? 'pick' : bgMode(s));
    const noKey = 'Only for a see-through colour: choose Auto or Pick colour… in Mode above.';
    rowOff($('keyColRow'), !key, noKey);
    rowOff($('keyTolRow'), !key, noKey);
    $('keySw').style.background = key ? DT.keyShown(s) : '';
    $('keySw').title = key ? 'See-through: ' + key + (DT.keyShown(s) !== key ? ' (shown as ' + DT.keyShown(s) + ' after the Lines settings)' : '') : '';
    $('keyTol').disabled = !key;
    setVal($('keyTol'), String(Math.round(DT.keyTolOf(s) * 100))); // greyed with its value, like the other rows (round 36)
    mark($('picFillSw'), fill);
    // one at a time (round 37c); while picking without a fill yet (undone back to before it) Pick areas
    mark($('fillModeBtns'), fill ? (s.inFillMode === 'pick' ? 'pick' : 'all') : DT.tool === 'fillpick' ? 'pick' : 'off');
    // round 42 (his report: Close gaps greyed while picking): Opacity and Close gaps apply while picking too, also before
    // the first area is filled
    const on = !!fill || DT.tool === 'fillpick', noFill = 'Only with a fill: choose All or Pick areas first.';
    rowOff($('inOpRow'), !on, noFill);
    $('inFillOpacity').disabled = !on;
    setVal($('inFillOpacity'), String(Math.round(DT.inFillOpacityOf(s) * 100)));
    rowOff($('inGapRow'), !on, noFill);
    $('inGapIn').disabled = !on;
    const picks = fill && s.inFillMode === 'pick' ? (s.inSeeds || []).length : 0;
    rowOff($('inPickRow'), !picks, fill && s.inFillMode === 'pick' ? 'No areas are picked yet.' : 'Only for Pick areas.');
    $('btnClearAreas').disabled = !picks;
    $('inPickCount').textContent = picks ? picks + (picks === 1 ? ' area' : ' areas') : fill && s.inFillMode !== 'pick' ? 'All enclosed areas' : 'None';
    setVal($('inGapIn'), String(DT.inGapOf(s)));
  }

  // thinnest line of PDF plans in mm on paper (round 35c: a field, was a slider of 8 steps; Up / Down and the wheel step
  // through those, any value from 0.02 to 1 can be typed)
  $('planLineIn').onchange = function () {
    const v = typed(this, DT.parseNum(this.dataset.now), pctOf);
    if (isFinite(v) && v > 0) apply({ lineW: Math.min(1, Math.max(0.02, Math.round(v * 1000) / 1000)) }); else DT.refresh();
  };
  function showPlanLine(sel) {
    const p = sel.find(DT.isPdfPlan);
    rowOff($('planLineRow'), !p, 'Only for PDF plans: an image or a plan made from an image has no lines to thicken.');
    $('planLineIn').disabled = !p;
    setVal($('planLineIn'), p ? DT.planLineOf(p).toFixed(2).replace(/(\.\d*?[1-9])0+$/, '$1') : '');
  }

  $('btnBrush').innerHTML = svg(ICON.brush, 16); // round 54 (his wish): the icon only (round 54b: a flat brush), the tip says it
  $('btnBrush').classList.add('ico');
  $('btnBrush').onclick = function () { DT.startBrush(); };

  // ---------- top bar ----------
  $('btnNew').onclick = function () { DT.io.newDoc(); };
  $('btnOpen').onclick = function () { DT.io.open(); };
  $('btnSave').onclick = function () { DT.io.save(false); };
  $('btnSaveAs').onclick = function () { DT.io.save(true); };
  $('btnExport').onclick = function () { DT.io.exportDialog(); };
  $('btnUndo').innerHTML = svg(ICON.undo, 18);
  $('btnRedo').innerHTML = svg(ICON.redo, 18);
  $('btnUndo').onclick = function () { DT.undo(); };
  $('btnRedo').onclick = function () { DT.redo(); };
  $('btnFit').onclick = function () { DT.fit(); };
  // the ? button: help.js (round 65)

  // ---------- light or dark interface (round 26) ----------
  // The choice of the sun / moon button is kept in the browser (dt.theme); without one the Windows setting is
  // followed, also when it changes. index.html sets the mode before the page is first drawn; every window of the
  // tool follows a change made in another one (storage event). Only the interface changes: the drawing, plans,
  // exports and the colour palettes stay as they are (white paper).
  const darkOS = window.matchMedia('(prefers-color-scheme: dark)');
  function storedTheme() {
    try { const t = localStorage.getItem('dt.theme'); return t === 'dark' || t === 'light' ? t : null; } catch (e) { return null; }
  }
  let chosenTheme = storedTheme();
  function showTheme() {
    const t = chosenTheme || (darkOS.matches ? 'dark' : 'light'), dark = t === 'dark', b = $('btnTheme');
    document.documentElement.dataset.theme = t;
    b.innerHTML = svg(dark ? ICON.sun : ICON.moon, 16);
    b.title = dark ? 'Light mode: switch the buttons and menus back to light colours. The drawing always stays on white paper.'
      : 'Dark mode: switch the buttons and menus to dark colours. The drawing stays on white paper, exports do not change.';
    const meta = document.querySelector('meta[name=theme-color]'); // the colour of the window's title bar
    if (meta) meta.content = getComputedStyle(document.documentElement).getPropertyValue('--app').trim();
  }
  $('btnTheme').onclick = function () {
    chosenTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('dt.theme', chosenTheme); } catch (e) { /* storage not available: this window only */ }
    showTheme();
    this.blur(); // the new icon replaced the clicked one, so the general blur below cannot find this button
  };
  darkOS.addEventListener('change', showTheme);
  window.addEventListener('storage', function (e) { if (e.key === 'dt.theme' || e.key === null) { chosenTheme = storedTheme(); showTheme(); } });
  showTheme();
  // the unit of the drawing (round 29d, his report: the browser's own dropdown did not fit the look): a menu button like
  // Shadow or Colours and a small list like the text heights; the button keeps the old dropdown's width, so nothing moves
  [['mm', 'millimetres'], ['cm', 'centimetres'], ['m', 'metres']].forEach(function (u) {
    addBtn($('unitBtns'), u[0] + '<span>' + u[1] + '</span>', 'All sizes in ' + u[1], u[0], function () {
      $('unitPop').classList.remove('open');
      if (DT.doc.unit !== u[0]) { DT.doc.unit = u[0]; DT.commit(); }
    });
  });
  popup($('btnUnit'), $('unitPop'));

  // ---------- dialogs ----------
  // Opens a dialog and resolves with 'ok' or 'cancel' when it closes.
  function openDialog(dlg) {
    return new Promise(function (resolve) {
      dlg.returnValue = '';
      dlg.addEventListener('close', function () { resolve(dlg.returnValue || 'cancel'); }, { once: true });
      dlg.showModal();
    });
  }
  document.querySelectorAll('dialog .cancel').forEach(function (b) {
    b.onclick = function () { b.closest('dialog').close('cancel'); };
  });
  // Enter in a field of a dialog means its blue OK button, also where another button comes first
  // (the plan scale question) and whatever the browser would do by itself.
  document.querySelectorAll('dialog').forEach(function (dlg) {
    dlg.addEventListener('keydown', function (e) {
      const t = e.target;
      if (e.key !== 'Enter' || e.isComposing || !(t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.classList.contains('selBtn'))) return;
      const ok = dlg.querySelector('button.primary');
      if (!ok || ok.disabled || !ok.offsetParent) return; // no OK here (a picture plan has none)
      e.preventDefault();
      ok.click();
    });
    // the browser gives the focus back to the button that opened the dialog; Space or Enter would open it again
    dlg.addEventListener('close', function () {
      const a = document.activeElement;
      if (a && a.tagName === 'BUTTON' && !a.closest('dialog')) a.blur();
    });
  });

  // The dropdowns of the dialogs (round 29e, his wish: like the other menus): a menu button with a small list like the unit
  // menu instead of the browser's own dropdown. The <select> stays, hidden, and holds the value, so the dialogs read and set
  // it as before; setting its value (or selectedIndex) updates the button, a pick sets it and sends `change`. The list sits
  // inside the dialog (a modal dialog is drawn above everything else). The button holds every choice in one grid cell, only
  // the chosen one visible, so it is as wide as the longest and never changes size. Up / Down on the button step the choice,
  // Enter is OK (as on the dropdown before), Esc closes an open list first.
  function dressSelect(sel) {
    const dlg = sel.closest('dialog'), btn = document.createElement('button'), pop = document.createElement('div'), list = document.createElement('div');
    btn.type = 'button'; btn.className = 'menuBtn selBtn'; btn.title = sel.title;
    pop.className = 'pop selPop'; list.className = 'sizeList';
    pop.appendChild(list); dlg.appendChild(pop);
    sel.classList.add('dressed');
    sel.after(btn);
    const proto = HTMLSelectElement.prototype;
    for (const k of ['value', 'selectedIndex']) {
      const d = Object.getOwnPropertyDescriptor(proto, k);
      Object.defineProperty(sel, k, { configurable: true, get: function () { return d.get.call(this); }, set: function (v) { d.set.call(this, v); show(); } });
    }
    function show() {
      btn.innerHTML = '<span class="selLbls">' + Array.from(sel.options).map(function (o) {
        return '<span' + (o.selected ? '' : ' class="off"') + '></span>';
      }).join('') + '</span>';
      btn.querySelectorAll('.selLbls span').forEach(function (s, i) { s.textContent = sel.options[i].text; });
    }
    function pick(v) {
      if (sel.value === v) return;
      sel.value = v;
      sel.dispatchEvent(new Event('input', { bubbles: true }));
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
    function close() { pop.classList.remove('open'); }
    btn.onclick = function () {
      if (pop.classList.contains('open')) return close();
      list.textContent = '';
      for (const o of sel.options) {
        const b = addBtn(list, '', '', o.value, function () { close(); btn.focus(); pick(o.value); });
        b.type = 'button'; b.textContent = o.text; b.disabled = o.disabled;
        b.classList.toggle('active', o.selected);
      }
      pop.classList.add('open');
      const r = btn.getBoundingClientRect();
      pop.style.minWidth = r.width + 'px';
      pop.style.left = Math.max(4, Math.min(r.left, window.innerWidth - pop.offsetWidth - 4)) + 'px';
      pop.style.top = (r.bottom + 4 + pop.offsetHeight > window.innerHeight - 4 ? r.top - 4 - pop.offsetHeight : r.bottom + 4) + 'px';
    };
    btn.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      const os = Array.from(sel.options).filter(function (o) { return !o.disabled; }), i = os.indexOf(sel.selectedOptions[0]);
      const o = os[Math.max(0, Math.min(os.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))];
      if (o) pick(o.value);
    });
    dlg.addEventListener('mousedown', function (e) { if (!pop.contains(e.target) && !btn.contains(e.target)) close(); });
    dlg.addEventListener('cancel', function (e) { if (pop.classList.contains('open')) { e.preventDefault(); close(); } });
    dlg.addEventListener('close', close);
    show();
  }
  document.querySelectorAll('dialog select').forEach(dressSelect);

  function scaleText() { return String(parseFloat(DT.doc.mmPerUnit.toFixed(DT.doc.mmPerUnit < 10 ? 2 : 1))); }
  function scaleDialog() {
    $('scaleN').value = scaleText();
    return openDialog($('dlgScale')).then(function (r) {
      if (r !== 'ok') return;
      const n = DT.parseNum($('scaleN').value);
      if (n > 0) { DT.doc.mmPerUnit = n; DT.commit(); }
    });
  }
  $('btnScale').onclick = function () { scaleDialog(); };
  // round 54 (docs/design/fields.md): the number fields of the dialogs step too. A scale through the usual scales, the
  // resolution through the usual DPI, the pixel width 10 px per key and 100 px per wheel notch (Shift 100). The typed lengths of the calibration and of
  // Resize do not step: they are read off a plan and typed exactly, and the field starts empty.
  const SCALES = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000];
  const DIALOG_RUN = function (el) { el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  stepper($('scaleN'), { list: SCALES, run: DIALOG_RUN, commit: false });
  stepper($('planScaleN'), { list: SCALES, run: DIALOG_RUN, commit: false });
  stepper($('exDpi'), { list: [72, 96, 150, 200, 300, 400, 600, 1200], run: DIALOG_RUN, commit: false });
  stepper($('exPx'), { step: 10, wheel: 100, big: 100, min: 100, run: DIALOG_RUN, commit: false });
  $('btnCalibrate').onclick = function () {
    $('dlgScale').close('calib');
    DT.setTool('calibrate');
  };

  function askCalibration(dist) {
    $('calibLen').value = '';
    $('calibUnit').value = DT.doc.unit;
    openDialog($('dlgCalib')).then(function (r) {
      const v = DT.parseNum($('calibLen').value);
      if (r === 'ok' && v > 0) {
        DT.doc.mmPerUnit = (v * DT.UNITS[$('calibUnit').value]) / dist;
        DT.toast('Scale set to 1:' + scaleText());
      }
      DT.setTool('select');
      DT.commit();
    });
  }
  // "Resize": resolves with the typed real length in world units, or null
  function askRealSize(dist) {
    $('realNow').textContent = DT.fmt(dist);
    $('realLen').value = '';
    $('realUnit').value = DT.doc.unit;
    return openDialog($('dlgReal')).then(function (r) {
      const v = DT.parseNum($('realLen').value);
      return r === 'ok' && v > 0 ? (v * DT.UNITS[$('realUnit').value]) / DT.doc.mmPerUnit : null;
    });
  }

  // the name of a snap point (round 23): shown beside it and in the snap hint; empty = none
  function nameSnap(sp) {
    $('snapNameIn').value = sp.name || '';
    const done = openDialog($('dlgSnapName')).then(function (r) {
      const v = $('snapNameIn').value.trim();
      if (r !== 'ok' || v === (sp.name || '') || !DT.byId(sp.id)) return;
      if (v) sp.name = v; else delete sp.name;
      DT.commit();
    });
    $('snapNameIn').select();
    return done;
  }

  let toastTimer = 0;
  DT.toast = function (msg, ms) {
    const t = $('toast');
    t.textContent = msg;
    t.style.display = 'block';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.style.display = 'none'; }, ms || 4000);
  };

  let repeatNote = ''; // "Repeat: Polyline" in the status bar for a moment (round 23, Space)

  // ---------- keep all controls in sync ----------
  const END_TOOLS = ['line', 'pline', 'arrow', 'arc']; // tools that draw lines with ends (Ends in the bar)
  // "For the next ..." in the Shadow menu: which tool's memory a change with nothing selected goes to (round 33)
  const STYLE_NAMES = { rect: 'rectangles and rounded rectangles', ellipse: 'circles and ovals', triangle: 'triangles, diamonds and polygons',
    cloud: 'revision clouds', line: 'lines', pline: 'polylines', pipe: 'pipes', conv: 'conveyors', arrow: 'arrows', arc: 'bent lines', free: 'freehand lines', text: 'texts', dim: 'dimensions', call: 'callouts' };
  function setVal(el, v) { if (document.activeElement !== el || el === stepEl) el.value = v; }
  // Colour rows (.sw) mark only one swatch of that colour: the one clicked last, else the first (round 20b, his
  // report: a palette place and the own colour with the same colour lit up together and looked like one button).
  function mark(box, v) {
    const sw = box.classList.contains('sw'), last = sw && box.last && box.last.dataset.v === String(v) ? box.last : null;
    let one = false;
    box.querySelectorAll('button').forEach(function (b) {
      const on = last ? b === last : b.dataset.v === String(v) && !(one && sw);
      if (on) one = true;
      b.classList.toggle('active', on);
    });
  }
  function refresh() {
    const sel = DT.selected(), s = sel[0] || null, one = sel.length === 1 ? s : null;
    paintPalette(); // round 62: the palettes of the open drawing (another tab, a new or opened drawing)
    // the value of the first selected object that has k, as it is drawn (round 21b: a missing value showed the style
    // for the next shape, and a line selected first hid the fill of a box selected with it); else the next shape's
    const val = function (k) {
      for (const x of sel) { const v = DT.drawnStyle(x, k); if (v !== undefined) return v; }
      if (s && k === 'fill') return 'none'; // lines and open polylines have no fill
      return DT.style[k]; // nothing selected: the memory of the tool (round 33)
    };

    document.querySelectorAll('#toolbar button').forEach(function (b) { b.classList.toggle('active', b.dataset.tool === DT.tool); });
    showEllBtn(); // circle or oval (round 30)

    for (const pair of [['strokeSw', 'stroke'], ['fillSw', 'fill']]) mark($(pair[0]), String(val(pair[1])).toLowerCase());
    // The text menu (round 56): every row shows the first selected object with text that takes it, the same one its
    // click reads (textOwner); a row no selected object takes is greyed (not hidden). Nothing selected: the next object's.
    const anyText = !sel.length || sel.some(hasText), tOwn = { textColor: textOwner('textColor', sel), align: textOwner('align', sel), valign: textOwner('valign', sel) };
    const tc = String(tOwn.textColor ? DT.drawnStyle(tOwn.textColor, 'textColor') : sel.length ? val('textColor') : DT.style.textColor).toLowerCase();
    mark($('textSw'), tc);
    $('textColorA').style.setProperty('--tc', tc); // the bar under A (css: #textColorA::after)
    rowOff($('textColRow'), !anyText, 'Only for objects with text.');
    rowOff($('textFmtRow'), !anyText, 'Only for objects with text.');
    $('textFmtBtns').querySelectorAll('button').forEach(function (b) { // round 46: three separate on / off tiles
      const on = anyText && textOn(b.dataset.v, sel);
      b.disabled = !anyText;
      b.classList.toggle('active', on); b.setAttribute('aria-pressed', on);
    });
    // left / centre / right: texts and labels in shapes; the labels of pipes, conveyors and dimensions are always centred
    const aOff = sel.length > 0 && !tOwn.align;
    rowOff($('textAlignRow'), aOff, anyText ? 'The labels of pipes, conveyors, callouts and dimensions are always centred (a note: on the side of its arrow).' : 'Only for objects with text.');
    $('textAlignBtns').querySelectorAll('button').forEach(function (b) { b.disabled = aOff; });
    mark($('textAlignBtns'), aOff ? '' : tOwn.align ? DT.alignOf(tOwn.align) : DT.style.align);
    // top / middle / bottom only for labels inside shapes
    const vOff = sel.length > 0 && !tOwn.valign;
    rowOff($('textVRow'), vOff, 'Only for text inside a shape (a label).'); // greyed, not hidden (round 37)
    $('textVBtns').querySelectorAll('button').forEach(function (b) {
      b.disabled = vOff;
      b.classList.toggle('active', !vOff && b.dataset.v === (tOwn.valign ? DT.valignOf(tOwn.valign) : (DT.style.valign || 'middle')));
    });
    setVal($('fillOpacity'), String(Math.round(val('fillOpacity') * 100)));
    setVal($('lineOpacity'), String(Math.round((val('strokeOpacity') == null ? 1 : val('strokeOpacity')) * 100))); // round 54
    // round 43d: Auto width of pipes is switched in the pipe panel; while it is on, no width of the bar is raised
    const pipeW = sel.length ? sel.some(function (x) { return !!x.pipe || x.type === 'conv'; }) : DT.styleTool() === 'pipe' || DT.styleTool() === 'conv'; // round 50: conveyors too
    mark($('widthBtns'), pipeW && val('autoW') ? 'auto' : val('strokeWidth'));
    setVal($('widthIn'), !sel.length && pipeW && DT.style.autoW ? (DT.styleTool() === 'conv' ? DT.convAutoWidth(DT.newConvSpec().w) : DT.pipeAutoWidth((DT.newPipeSpec() || {}).od)) : val('strokeWidth')); // Auto: the width the next pipe (conveyor) gets
    mark($('dashBtns'), val('dash'));
    setVal($('textHIn'), parseFloat(Number(val('textH')).toFixed(2)));
    mark($('textHBtns'), val('textH'));

    const line = sel.find(function (x) { return x.type === 'line' || (x.type === 'poly' && !x.closed && !x.pipe); }) || // open free shapes have ends too (pipes no heads)
      (!sel.length && END_TOOLS.indexOf(DT.styleTool()) >= 0 ? DT.style : null); // nothing selected: the ends the line tools remember (round 33)
    $('gEnds').classList.toggle('off', !line);
    refreshFreePop();
    refreshDimPop();
    refreshCloudPop();
    refreshArrowPop();
    refreshXlinePop();
    refreshPipePop();
    refreshConvPop(); // round 50
    showConvBtn();
    refreshCallPop(); // round 64
    showCallBtn();
    refreshShadow(sel);
    refreshHatch(sel); // round 53
    mark($('endBtns'), !line ? '' : line.arrowStart && line.arrowEnd ? 'both' : line.arrowEnd ? 'end' : line.arrowStart ? 'start' : 'none');

    const w = $('geoW'), h = $('geoH'), a = $('geoA'), many = sel.length > 1;
    const locked = sel.some(function (x) { return x.locked; });
    const xs = selXline(); // a selected construction line: only Position (X, Y, angle) applies
    const drawn = !sel.length && DT.typeIn.size(); // a shape being drawn (round 28): its size shows in W / H (only shown)
    for (const g of ['gGeo', 'gPos']) $(g).classList.toggle('off', !sel.length && !(xs && g === 'gPos') && !(drawn && g === 'gGeo'));
    const tp = one ? one.type : '', pointShape = one && DT.isPointShape(one), boxLike = tp === 'box' || tp === 'image' || tp === 'plan';
    w.disabled = !many && (!one || tp === 'text' || tp === 'dim' || tp === 'snap' || tp === 'call'); // a callout (round 64): its size follows its text
    h.disabled = !many && (!boxLike && !pointShape || openPoly(one));
    a.disabled = !one || tp === 'dim' || tp === 'snap' || tp === 'call' || pointShape;
    if (locked) w.disabled = h.disabled = a.disabled = true;
    w.readOnly = h.readOnly = !!drawn;
    if (drawn) { w.disabled = false; h.disabled = drawn.h == null; }
    if (xs) a.disabled = false;
    const corners = cornerBoxes(), r = $('geoR');
    r.disabled = !corners.length || corners.some(function (x) { return x.locked; });
    if (corners.length) setVal(r, DT.fmt(DT.cornerR(corners[0]), false)); else r.value = '';
    $('geoWLabel').textContent = tp === 'line' || tp === 'dim' || tp === 'conv' || openPoly(one) || (drawn && drawn.l != null) ? 'L' : 'W';
    $('btnLock').disabled = !lockables(sel).length;
    $('btnLock').classList.toggle('active', many ? allLocked(sel) : !!(one && (boxLike || pointShape) && one.lockAspect));
    $('btnRealSize').classList.toggle('active', DT.tool === 'realsize' || DT.tool === 'scalef');
    $('btnRotRef').disabled = !sel.length;
    $('btnRotRef').classList.toggle('active', DT.tool === 'rotref');
    // X and Y of the selection from the zero point (Y up); locked objects do not move, so all locked = no typing
    const ref = DT.points.ref() || (sel.length ? DT.refPoint(sel) : xs), xy = ref && DT.coordOf(ref); // Edit points: the selected points
    $('geoX').disabled = $('geoY').disabled = !xs && (!sel.length || sel.every(function (x) { return x.locked; }));
    if (xy) { setVal($('geoX'), DT.fmt(xy.x, false)); setVal($('geoY'), DT.fmt(xy.y, false)); }
    else $('geoX').value = $('geoY').value = '';
    // Resize menu: two points not for locked objects; Plan scale for one PDF plan, also when locked
    const planOk = !!scalablePlan();
    $('btnRealSize').disabled = !sel.length || (locked && !planOk); // round 59: in the Modify group, which is never greyed as a whole
    $('resizeBtns').querySelector('[data-v=two]').disabled = locked;
    $('resizeBtns').querySelector('[data-v=fac]').disabled = locked; // round 60: as With two points
    $('resizeBtns').querySelector('[data-v=plan]').disabled = !planOk;
    if (!sel.length) $('resizePop').classList.remove('open');

    const pics = sel.filter(DT.isPic), images = pics.filter(function (x) { return x.type === 'image'; });
    $('gPic').classList.toggle('off', !pics.length); // always there, so nothing else moves when a picture is selected
    for (const id of ['btnCrop', 'btnLines', 'picOpacity']) $(id).disabled = !pics.length;
    for (const id of ['btnBg', 'btnFill']) $(id).disabled = !images.length; // a plan is a white page, and is not filled (round 35b)
    showCropBtn();
    $('btnCrop').classList.toggle('active', DT.tool === 'crop' || DT.tool === 'fcrop');
    showPicFill(images);
    if (pics.length) {
      $('btnCrop').disabled = !(one && DT.isPic(one)) || locked;
      setVal($('picOpacity'), String(Math.round((pics[0].opacity == null ? 1 : pics[0].opacity) * 100)));
      $('btnLines').classList.toggle('active', pics.some(function (x) { return x.colors || DT.tintOf(x); }));
      showColorPanel(pics[0]);
      showPlanLine(pics);
    } else { $('picColorPop').classList.remove('open'); $('btnLines').classList.remove('active'); }
    if (cropHover) refreshCropPop();
    const cutBtn = document.querySelector('#toolbar [data-tool=bgcut]');
    cutBtn.disabled = !DT.hasPlans();
    document.querySelectorAll('.unitLen').forEach(function (u) { u.textContent = DT.doc.unit; });
    if (many) { // size of everything selected together
      const b = DT.boundsOf(sel);
      setVal(w, DT.fmt(b.w, false)); setVal(h, DT.fmt(b.h, false)); a.value = '';
    } else if (!one) {
      w.value = h.value = a.value = '';
      if (xs) setVal(a, parseFloat(xlineAng(xs).toFixed(2)));
      if (drawn) { setVal(w, DT.fmt(drawn.l != null ? drawn.l : drawn.w, false)); if (drawn.h != null) setVal(h, DT.fmt(drawn.h, false)); }
    }
    else if (tp === 'conv') { // round 50: its length and angle; its width only in the panel
      setVal(w, DT.fmt(lineLen(one), false)); h.value = ''; setVal(a, parseFloat(lineAng(one).toFixed(1)));
    } else if (tp === 'line' || tp === 'dim') {
      setVal(w, DT.fmt(tp === 'line' ? DT.lineLen(one) : lineLen(one), false)); h.value = ''; // an arc: its length
      if (tp === 'dim') a.value = ''; else setVal(a, parseFloat(lineAng(one).toFixed(1)));
    } else if (tp === 'snap' || tp === 'call') { w.value = h.value = a.value = ''; // a snap point, a callout (round 64): only X and Y
    } else if (openPoly(one)) { // a polyline: its length along all its pieces (round 21)
      setVal(w, DT.fmt(DT.pathLen(one), false)); h.value = a.value = '';
    } else if (pointShape) {
      const z = DT.size(one);
      setVal(w, DT.fmt(z.w, false)); setVal(h, DT.fmt(z.h, false)); a.value = '';
    } else {
      const z = DT.size(one);
      setVal(w, DT.fmt(z.w, false)); setVal(h, DT.fmt(z.h, false));
      setVal(a, parseFloat((one.rot || 0).toFixed(1)));
    }

    $('btnUndo').disabled = !DT.canUndo();
    $('btnRedo').disabled = !DT.canRedo();
    $('zoomLabel').textContent = Math.round((DT.view.zoom / (96 / 25.4)) * 100) + '%';
    $('btnScale').textContent = 'Scale 1:' + scaleText();
    $('btnUnit').textContent = DT.doc.unit;
    mark($('unitBtns'), DT.doc.unit);
    if (DT.tabs) DT.tabs.render();
    document.title = DT.fileName + (DT.dirty ? ' * ' : ' ') + '– Drafting Tool';
    $('btnBrush').classList.toggle('active', DT.tool === 'brush');

    const units = DT.units(sel).length, closed = sel.filter(DT.isClosed).length;
    $('btnGroup').disabled = units < 2;
    $('btnArray').disabled = !sel.length || DT.tool === 'array';
    $('btnArray').classList.toggle('active', DT.tool === 'array');
    const tk = DT.trim.hintKey(); // round 39b: Shift held in Cut lights Extend and the other way round, as the mouse then works
    $('btnCut').classList.toggle('active', tk === 'cut');
    $('btnExtend').classList.toggle('active', tk === 'extend');
    $('btnOffset').classList.toggle('active', DT.tool === 'offset');
    $('btnUngroup').disabled = !sel.some(function (x) { return x.group; });
    const aligned = DT.alignUnits(sel).length;
    $('alignBtns').querySelectorAll('button').forEach(function (b) { b.disabled = aligned < 2; });
    $('distBtns').querySelectorAll('button').forEach(function (b) { b.disabled = aligned < 3; });
    $('combineBtns').querySelectorAll('button').forEach(function (b) { b.disabled = (b.dataset.v === 'join' ? sel.filter(DT.joinable).length < 2 : closed < 2) || locked; });
    for (const id of ['btnToFront', 'btnForward', 'btnBackward', 'btnToBack', 'btnPin']) $(id).disabled = !sel.length;
    $('btnMirrorH').disabled = $('btnMirrorV').disabled = !sel.length || locked;
    $('btnPin').classList.toggle('active', sel.length > 0 && sel.every(function (x) { return x.locked; }));
    $('btnSnap').classList.toggle('active', DT.snapOn);
    $('btnGrid').classList.toggle('active', DT.gridShown());
    $('btnAxes').classList.toggle('active', DT.axesOn);
    $('btnOrigin').classList.toggle('active', DT.tool === 'origin');
    setVal($('gridSize'), DT.fmt(DT.doc.grid.size / DT.doc.mmPerUnit, false));

    const gripNote = DT.segType.hint() || (DT.gripHover && (DT.tool === 'select' || DT.tool === 'node') && !DT.midAction() ? GRIP_HINT : ''); // round 43
    $('hint').textContent = (repeatNote ? repeatNote + '   ' : '') + (gripNote || DT.trim.note() || HINTS[DT.trim.hintKey() || ''] || DT.picEdit.note() || HINTS[DT.picEdit.hintKey() || ''] || HINTS[DT.tool === 'xline' && DT.xlineKind === 'cross' ? 'xcross' : DT.tool === 'ellipse' ? DT.ellipseMode : DT.tool === 'array' && DT.array.picking() ? 'arraypick' : DT.brushPicking() ? 'brushpick' : DT.tool === 'rotref' && DT.rotStep() ? 'rotref' + DT.rotStep() : DT.facStep() === 2 ? 'scalef2' : DT.tool] || 'Click one corner and then the opposite corner, or drag from one to the other. Hold Shift for a square, a circle or equal sides.');
    let info = '';
    const arc = one && one.type === 'line' && DT.arcOf(one);
    if (arc) info = 'Arc length ' + DT.fmt(arc.len) + ', radius ' + DT.fmt(arc.r) + ', ends ' + DT.fmt(lineLen(one)) + ' apart';
    else if (one && one.type === 'line') info = 'Length ' + DT.fmt(lineLen(one));
    else if (one && one.type === 'dim') info = 'Dimension ' + DT.fmt(lineLen(one), true, one.decimals);
    else if (one && one.pipe) info = DT.pipeInfo(one); // round 31
    else if (one && tp === 'conv') info = DT.convInfo(one); // round 50
    else if (one && tp === 'call') info = DT.callInfo(one); // round 64
    else if (one && tp === 'poly') { // round 21: the length along it, its segments; the one under the mouse
      const n = DT.segCount(one), z = DT.size(one), piece = DT.hoverPiece();
      info = (one.closed ? 'Outline ' : 'Polyline, length ') + DT.fmt(DT.pathLen(one)) + ', ' + n + (n === 1 ? ' segment' : ' segments') +
        (piece ? ' (this one ' + DT.fmt(DT.segLen(piece)) + ')' : '') + (one.closed ? ', ' + DT.fmt(z.w, false) + ' × ' + DT.fmt(z.h) : '');
    }
    else if (one && tp === 'snap') info = 'Snap point' + (one.name ? ' "' + one.name + '"' : '') + (one.arr === -1 ? ' at the centre of the array' : '') + '. Double-click: name.';
    else if (one && tp === 'free' && !one.closed) { const z = DT.size(one); info = 'Length ' + DT.fmt(DT.pathLen(one)) + ', ' + DT.fmt(z.w, false) + ' × ' + DT.fmt(z.h); }
    else if (one) { const z = DT.size(one); info = (tp === 'image' ? 'Image ' : tp === 'plan' ? 'Plan ' : '') + DT.fmt(z.w, false) + ' × ' + DT.fmt(z.h); }
    else if (sel.length > 1) {
      const b = DT.boundsOf(sel), runs = sel.filter(DT.isOpenLine); // round 21: lines added up, for pipe runs
      let len = 0;
      for (const x of runs) len += DT.pathLen(x);
      const total = runs.length + (runs.length === 1 ? ' line: ' : ' lines: ') + DT.fmt(len);
      const k0 = DT.kindOf(s).key, same = sel.every(function (x) { return DT.kindOf(x).key === k0; }); // round 24: "12 dimensions selected"
      info = runs.length === sel.length ? (units === 1 ? 'Group, total length of ' : 'Total length of ') + total :
        (units === 1 ? 'Group of ' + sel.length + ' shapes' : sel.length + (same ? ' ' + DT.kindOf(s).name : ' shapes') + ' selected') + ', ' + DT.fmt(b.w, false) + ' × ' + DT.fmt(b.h) + (runs.length ? ', total length of ' + total : '');
    }
    // area of the closed shapes (several: added up)
    const areas = sel.filter(DT.isClosed);
    if (areas.length) {
      let a = 0;
      for (const x of areas) a += DT.shapeArea(x);
      info += ', area ' + DT.fmtArea(a) + (sel.length > 1 ? ' (' + (areas.length === sel.length ? 'together' : areas.length + ' closed shape' + (areas.length > 1 ? 's' : '')) + ')' : '');
    }
    const me = DT.overlay.measure;
    if (me) {
      const dx = me.b.x - me.a.x, dy = me.b.y - me.a.y;
      info = 'Distance ' + DT.fmt(Math.hypot(dx, dy)) + '   horizontal ' + DT.fmt(Math.abs(dx)) + '   vertical ' + DT.fmt(Math.abs(dy)) +
        '   angle ' + parseFloat(((Math.atan2(-dy, dx) * 180) / Math.PI).toFixed(1)) + '\u00b0';
    }
    const nLocked = sel.filter(function (x) { return x.locked; }).length;
    if (locked && !me) info += (info ? ', ' : '') + (nLocked < sel.length ? nLocked + ' locked' : 'locked'); // round 24: "4 dimensions selected, …, 1 locked"
    if (DT.tool === 'node' && !me) info = DT.points.info();
    if ((DT.tool === 'pline' || DT.tool === 'pipe') && !me) info = DT.plineInfo();
    if (xs && !me) info = 'Construction line, ' + parseFloat(xlineAng(xs).toFixed(2)) + '°. Move it with X and Y or the arrow keys; Delete removes it.';
    $('selInfo').textContent = info;
  }

  // mouse position in the bottom bar, from the zero point, Y up
  DT.canvas.addEventListener('pointermove', function (e) {
    const r = DT.canvas.getBoundingClientRect(), c = DT.coordOf(DT.fromScreen({ x: e.clientX - r.left, y: e.clientY - r.top }));
    $('mousePos').textContent = 'X ' + DT.fmt(c.x, false) + '   Y ' + DT.fmt(c.y);
  });
  DT.canvas.addEventListener('pointerleave', function () { $('mousePos').textContent = ''; });

  // the space between the groups of the style bar is the gap of the bar (round 27d), so a wrapped row starts without it
  // (until round 27c ui.js marked the first group of each row, rowStart, to hide its line and padding)

  // Icons on whole screen pixels (round 26c, his report: blurry icons). Text widths put many buttons at half pixels,
  // which would smear the 1 px lines of their icons over two pixels; each icon is moved by the fraction (less than a
  // pixel, the buttons stay where they are). Worked out again after every change of the bars or a menu.
  const statusbar = $('statusbar'), stage = $('stage');
  let snapQueued = false;
  // Round 47 (his report: text in the fields and buttons not in the middle): the fields, buttons, switch options, group
  // words and menu labels themselves too. At 125 % (and 150 % for odd CSS positions) a box edge and the text inside it are
  // rounded to screen pixels separately, so the text landed up to 1 screen px off; on whole screen pixels the box and its
  // text are rounded together. Boxes first (outer, then the size button inside a field), then the icons and colour squares
  // inside them. Also the round 37g fix of the 1/64 px jitter: the move the browser really made is read back (data-ax /
  // data-ay), a box already within 0.02 screen px of a whole pixel is left alone, and the move is asked a little away from
  // zero (the browser places in 1/64 px steps and rounds towards zero).
  const BOX_SEL = '#topbar > button, #topbar > .fld, #stylebar .seg, #stylebar button, #stylebar .fld, #stylebar .grp > label, .pop.open .seg, .pop.open button, .pop.open .fld, .pop.open .plbl, dialog[open] .seg, dialog[open] button, dialog[open] .fld'; // round 52: the switch tracks too (their options inside them come second)
  const SQUARE_SEL = '#stylebar .sw > *, .pop.open .sw > *', ICON_SEL = '#topbar svg, #stylebar svg, #toolbar svg, .pop.open svg';
  function placeOnPixels(list, dpr) {
    const plan = [];
    list.forEach(function (g) {
      if (g.classList.contains('picked')) return; // a colour square while it pops (its scale would be measured)
      const r = g.getBoundingClientRect();
      if (!r.width && !r.height) return; // not shown
      const ax = +g.dataset.ax || 0, ay = +g.dataset.ay || 0;
      const fx = r.left * dpr - Math.round(r.left * dpr), fy = r.top * dpr - Math.round(r.top * dpr);
      const icon = g.nodeName === 'svg' && g.parentElement && g.parentElement.matches('button, .fld .k');
      if (!icon && Math.abs(fx) < 0.02 && Math.abs(fy) < 0.02) return;
      const bx = r.left - ax, by = r.top - ay;
      let wx = Math.abs(fx) < 0.02 ? ax : Math.round(bx * dpr) / dpr - bx, wy = Math.abs(fy) < 0.02 ? ay : Math.round(by * dpr) / dpr - by;
      // an icon in a button (round 52): its drawing (getBBox, not its square) centred in the button on whole screen pixels,
      // up and down always, left and right when the icon is all the button shows; a drawing that sits low or high in its
      // grid (the pipe 2 px low) moves by whole screen pixels, at most 4 px.
      // (Round 47 only chose between the two whole pixels next to it.)
      if (icon) {
        const pe = g.parentElement, p = pe.getBoundingClientRect(), bb = g._bb || (g._bb = g.getBBox()), vb = g.viewBox.baseVal || { x: 0, y: 0 };
        const col = getComputedStyle(pe).flexDirection === 'column', alone = !pe.textContent.trim() && pe.children.length === 1;
        const place = function (b, w, ink, mid) {
          const t = Math.round((mid - ink) * dpr) / dpr - b;
          return Math.abs(t) <= 4 ? t : w;
        };
        // in a picture tile (column: the icon over its word) the drawing is centred in its own square instead
        if (bb.width && (alone || col)) wx = place(bx, wx, bb.x - vb.x + bb.width / 2, col ? bx + r.width / 2 : p.left + p.width / 2);
        else if (Math.abs(fx) >= 0.02) wx = Math.round(bx * dpr) / dpr - bx;
        if (bb.height) wy = place(by, wy, bb.y - vb.y + bb.height / 2, col ? by + r.height / 2 : p.top + p.height / 2);
        else if (Math.abs(fy) >= 0.02) wy = Math.round(by * dpr) / dpr - by;
        if (Math.abs(wx - ax) < 0.02 / dpr && Math.abs(wy - ay) < 0.02 / dpr) return; // already there
      }
      plan.push([g, bx, by, wx, wy]);
    });
    const away = function (w) { return (w + Math.sign(w) * 0.3 / 64 / dpr).toFixed(5) + 'px'; };
    plan.forEach(function (p) { // a transform would be drawn blurred
      p[0].style.position = 'relative'; p[0].style.left = away(p[3]); p[0].style.top = away(p[4]);
    });
    plan.forEach(function (p) {
      const r = p[0].getBoundingClientRect();
      p[0].dataset.ax = r.left - p[1]; p[0].dataset.ay = r.top - p[2];
    });
  }
  // Icons drawn in screen pixels (round 52, his wish: every icon sharp at 100 / 125 / 150 %). The icons are drawn on a
  // grid of CSS pixels with 1 px lines; at 125 / 150 % a CSS px is 1.25 / 1.5 screen px, so the lines smeared over two
  // pixels. pixelIcon draws each icon again in screen pixels: every coordinate goes through a map per axis that puts the
  // middle of a line (x.5 on the grid) on the middle of a screen pixel and an edge of a filled part (whole numbers) on the
  // edge of a screen pixel, symmetric about the middle of the icon (so a symmetric icon stays symmetric), and in between
  // in proportion (slanted lines, curves); lines are 1 screen px wide (his choice for 150 %: 1 px, crisp and light; 2 px
  // looked bold). At 100 % nothing changes (the grid already is the screen's pixels). The original drawing is kept
  // (_src), so a change of the scaling draws it again from there.
  function axisMap(size, d) { // grid units 0 .. size -> screen px from the icon's own left / top edge
    const c = size / 2, C = Math.round(c * d);
    const E = function (k) { const t = k - c; return C + Math.sign(t) * Math.round(Math.abs(t) * d); };
    const kn = [];
    for (let k = -4; k <= Math.ceil(size) + 4; k++) {
      const a = E(k), b = E(k + 1);
      kn.push([k, a], [k + 0.5, b - a <= 1 ? a + 0.5 : (k + 0.5 < c ? b - 0.5 : a + 0.5)]);
    }
    return function (u) {
      for (let i = 1; i < kn.length; i++) if (u <= kn[i][0]) { const p = kn[i - 1], q = kn[i]; return p[1] + (q[1] - p[1]) * (u - p[0]) / (q[0] - p[0]); }
      const p = kn[kn.length - 1]; return p[1] + (u - p[0]) * d;
    };
  }
  function mapPath(dd, fx, fy, d) {
    const tok = dd.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) || [], out = [];
    let i = 0, cmd = '', x = 0, y = 0, sx = 0, sy = 0;
    const num = function () { return parseFloat(tok[i++]); }, isNum = function () { return i < tok.length && !/[a-zA-Z]/.test(tok[i]); };
    const P = function (X, Y) { return +fx(X).toFixed(3) + ' ' + +fy(Y).toFixed(3); };
    while (i < tok.length) {
      if (/[a-zA-Z]/.test(tok[i])) cmd = tok[i++];
      const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase();
      if (C === 'Z') { out.push('Z'); x = sx; y = sy; continue; }
      do {
        if (C === 'M' || C === 'L' || C === 'T') {
          let X = num(), Y = num(); if (rel) { X += x; Y += y; }
          out.push(C + P(X, Y)); x = X; y = Y;
          if (C === 'M') { sx = x; sy = y; cmd = rel ? 'l' : 'L'; }
        } else if (C === 'H') { let X = num(); if (rel) X += x; out.push('L' + P(X, y)); x = X; }
        else if (C === 'V') { let Y = num(); if (rel) Y += y; out.push('L' + P(x, Y)); y = Y; }
        else if (C === 'C' || C === 'S' || C === 'Q') {
          const n = C === 'C' ? 3 : 2, a = [];
          for (let k = 0; k < n; k++) { let X = num(), Y = num(); if (rel) { X += x; Y += y; } a.push(P(X, Y)); if (k === n - 1) { x = X; y = Y; } }
          out.push(C + a.join(' '));
        } else if (C === 'A') {
          const rx = num(), ry = num(), rot = num(), la = num(), sw = num(); let X = num(), Y = num(); if (rel) { X += x; Y += y; }
          // round 52b: the radius grows with the ends (they move to whole pixels), so a half circle stays a half circle
          // (with rx * d the ends of the array panel's turn arrow came out wider than its circle: a flat arc, 2 px low)
          const ch = Math.hypot(X - x, Y - y), mc = Math.hypot(fx(X) - fx(x), fy(Y) - fy(y)), k = ch > 0.01 ? mc / ch : d;
          out.push('A' + +(rx * k).toFixed(3) + ' ' + +(ry * k).toFixed(3) + ' ' + rot + ' ' + la + ' ' + sw + ' ' + P(X, Y)); x = X; y = Y;
        } else i++;
      } while (isNum());
    }
    return out.join('');
  }
  function pixelIcon(g, d) {
    if (g._src == null) { // first time: keep the original drawing
      if (!g.getAttribute('viewBox')) { g._hd = d; return; }
      g._src = g.innerHTML; g._vb = g.getAttribute('viewBox'); g._sw = g.getAttribute('stroke-width');
    } else { g.innerHTML = g._src; g.setAttribute('viewBox', g._vb); if (g._sw != null) g.setAttribute('stroke-width', g._sw); }
    g._hd = d; g._bb = null;
    const vb = g._vb.split(/[\s,]+/).map(Number), w = parseFloat(g.getAttribute('width')), h = parseFloat(g.getAttribute('height'));
    if (d === 1 || !(w === vb[2] && h === vb[3])) return; // 100 %, or an icon that is scaled anyway
    const mx = axisMap(vb[2], d), my = axisMap(vb[3], d);
    const fx = function (u) { return mx(u - vb[0]); }, fy = function (u) { return my(u - vb[1]); };
    g.setAttribute('viewBox', '0 0 ' + vb[2] * d + ' ' + vb[3] * d);
    if (g._sw != null) g.setAttribute('stroke-width', '1');
    g.querySelectorAll('path, rect, circle, ellipse, line, polyline, polygon').forEach(function (e) {
      const a = function (n) { return parseFloat(e.getAttribute(n)) || 0; };
      const sw = e.getAttribute('stroke-width'); if (sw) e.setAttribute('stroke-width', Math.max(1, Math.floor(parseFloat(sw) * d + 0.01)));
      const da = e.getAttribute('stroke-dasharray'); if (da) e.setAttribute('stroke-dasharray', da.split(/[\s,]+/).map(function (v) { return Math.max(1, Math.round(parseFloat(v) * d)); }).join(' '));
      const n = e.nodeName;
      if (n === 'path') e.setAttribute('d', mapPath(e.getAttribute('d'), fx, fy, d));
      else if (n === 'rect') {
        const x0 = fx(a('x')), x1 = fx(a('x') + a('width')), y0 = fy(a('y')), y1 = fy(a('y') + a('height'));
        e.setAttribute('x', x0); e.setAttribute('y', y0); e.setAttribute('width', x1 - x0); e.setAttribute('height', y1 - y0);
        if (e.hasAttribute('rx')) e.setAttribute('rx', a('rx') * d); if (e.hasAttribute('ry')) e.setAttribute('ry', a('ry') * d);
      } else if (n === 'circle' || n === 'ellipse') {
        const rx = n === 'circle' ? a('r') : a('rx'), ry = n === 'circle' ? a('r') : a('ry');
        const x0 = fx(a('cx') - rx), x1 = fx(a('cx') + rx), y0 = fy(a('cy') - ry), y1 = fy(a('cy') + ry);
        e.setAttribute('cx', (x0 + x1) / 2); e.setAttribute('cy', (y0 + y1) / 2);
        if (n === 'circle') e.setAttribute('r', Math.min(x1 - x0, y1 - y0) / 2); else { e.setAttribute('rx', (x1 - x0) / 2); e.setAttribute('ry', (y1 - y0) / 2); }
      } else if (n === 'line') { e.setAttribute('x1', fx(a('x1'))); e.setAttribute('x2', fx(a('x2'))); e.setAttribute('y1', fy(a('y1'))); e.setAttribute('y2', fy(a('y2'))); }
      else {
        const p = (e.getAttribute('points') || '').trim().split(/[\s,]+/).map(Number), o = [];
        for (let k = 0; k + 1 < p.length; k += 2) o.push(+fx(p[k]).toFixed(3) + ',' + +fy(p[k + 1]).toFixed(3));
        e.setAttribute('points', o.join(' '));
      }
    });
    const bb = g.getBBox(); g._bb = { x: bb.x / d, y: bb.y / d, width: bb.width / d, height: bb.height / d }; // in CSS px for placeOnPixels
  }
  // Round 52: the left toolbar's buttons as high as fits (at most 36 px), in whole screen pixels, with as many free pixels
  // above the 20 px icon as below it. They used to shrink by the browser to fractions of a pixel (30.8 px), so no icon
  // could sit exactly in the middle.
  function fitToolbar(d) {
    const bs = Array.from(toolbar.children).filter(function (e) { return e.offsetParent !== null; });
    const n = bs.filter(function (e) { return e.nodeName === 'BUTTON'; }).length;
    if (!n) return;
    const cs = getComputedStyle(toolbar), gap = parseFloat(cs.rowGap) || 0;
    let fixed = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + gap * (bs.length - 1);
    bs.forEach(function (e) { if (e.nodeName === 'HR') { const m = getComputedStyle(e); fixed += e.getBoundingClientRect().height + parseFloat(m.marginTop) + parseFloat(m.marginBottom); } });
    const icon = Math.round(20 * d);
    let px = Math.floor(Math.min(36, (toolbar.parentElement.clientHeight - fixed) / n) * d + 0.001);
    if ((px - icon) % 2) px--;
    px = Math.max(px, icon + 2);
    const v = px / d + 'px';
    if (toolbar.style.getPropertyValue('--tbh') !== v) toolbar.style.setProperty('--tbh', v);
  }
  // Round 52b (his report: in the conveyor panel the Both pill sat closer to the right edge of its track than to the top
  // and bottom, the 1500 pill farther; the triangle panel the same). The options of a switch track had sizes in fractions
  // of a screen pixel (equal shares of the track, the words' widths, the picture tiles' heights), and snapping each one's
  // left / top edge to a whole pixel moved its other edge off, so the last pill of a row (and the lower row of a grid)
  // came out a pixel too close to or too far from the track's edge. Now every option of every shown track gets a width
  // and a height of whole screen pixels, and together they fill the track exactly (a grid: whole-pixel columns and rows
  // between its --g2 padding and gaps), and the track itself is whole screen pixels wide: the grey from the track's edge
  // to the pills is the same on all four sides and between the pills, at every scaling. The pills change by less than a screen pixel; a row that does not fill its track
  // on purpose keeps its length. Back to the natural sizes first, each time (a word or the panel's width may change).
  const TRACK_SEL = '#stylebar .seg, .pop.open .seg, dialog[open] .seg';
  function evenPills(d) {
    const tracks = Array.from(document.querySelectorAll(TRACK_SEL));
    tracks.forEach(function (t) { // 1. back to the natural layout
      if (t.dataset.pg != null) { t.style.gridTemplateColumns = t.style.gridTemplateRows = ''; delete t.dataset.pg; }
      if (t.dataset.pt != null) { t.style.width = t.style.flex = ''; delete t.dataset.pt; }
      Array.from(t.children).forEach(function (o) {
        if (o.dataset.pw != null) { o.style.width = o.style.height = o.style.flex = o.style.minWidth = o.style.minHeight = ''; delete o.dataset.pw; }
        if (o.dataset.ax != null) { o.style.position = o.style.left = o.style.top = ''; delete o.dataset.ax; delete o.dataset.ay; }
      });
    });
    const plan = tracks.map(function (t) { // 2. measure (all at once: one layout)
      const tr = t.getBoundingClientRect(); if (!tr.width || !tr.height) return null;
      const opts = Array.from(t.children).filter(function (o) { return o.nodeName === 'BUTTON' && o.getBoundingClientRect().width > 0; });
      if (!opts.length) return null;
      const cs = getComputedStyle(t);
      return { t: t, tr: tr, cs: cs, grid: cs.display === 'grid' || cs.display === 'inline-grid', opts: opts, rs: opts.map(function (o) { return o.getBoundingClientRect(); }) };
    }).filter(Boolean);
    const R = function (v) { return Math.round(v * d); };
    // edges (CSS px from the track's left / top) -> sizes of whole screen pixels between them, from a to b (screen px)
    const share = function (edges, a, b) {
      const e0 = edges[0], e1 = edges[edges.length - 1], k = e1 > e0 ? (b - a) / (e1 - e0) : 1, out = [];
      let prev = a;
      for (let i = 1; i < edges.length; i++) { const e = i === edges.length - 1 ? b : Math.round(a + (edges[i] - e0) * k); out.push(e - prev); prev = e; }
      return out;
    };
    const px = function (n) { return (n / d).toFixed(5) + 'px'; };
    plan.forEach(function (p) { // 3. write
      const t = p.t, tr = p.tr, cs = p.cs, W = Math.floor(tr.width * d + 0.01);
      // the track itself a whole number of screen pixels wide (a stretched track can end on half a pixel: the array panel's)
      if (tr.width * d - W > 0.01) { t.style.width = px(W); t.style.flex = '0 0 auto'; t.dataset.pt = '1'; } // (a track that grows in a row, the colour picker's Hex / RGB / OKLCH, keeps that width)
      if (p.grid) {
        const pl = R(parseFloat(cs.paddingLeft) || 0), pr = R(parseFloat(cs.paddingRight) || 0), pt = R(parseFloat(cs.paddingTop) || 0);
        const gx = R(parseFloat(cs.columnGap) || 0), gy = R(parseFloat(cs.rowGap) || 0);
        const cols = cs.gridTemplateColumns.split(' ').map(parseFloat), rows = cs.gridTemplateRows.split(' ').map(parseFloat);
        if (cols.some(isNaN) || rows.some(isNaN)) return;
        const inner = W - pl - pr - gx * (cols.length - 1), sum = cols.reduce(function (a, b) { return a + b; }, 0);
        const ce = [0]; cols.forEach(function (c) { ce.push(ce[ce.length - 1] + c); });
        const w = share(ce, 0, Math.abs(sum * d + pl + pr + gx * (cols.length - 1) - W) <= 4 * d ? inner : R(sum)); // fills the track (or keeps its length)
        const h = rows.map(function (r) { return R(r); });
        t.style.gridTemplateColumns = w.map(px).join(' '); t.style.gridTemplateRows = h.map(px).join(' '); t.dataset.pg = '1';
        return;
      }
      // a flex track: one row of options, from the first option's left to as far from the right edge (it fills the track),
      // or its own length (it does not)
      const x0 = p.rs[0].left - tr.left, x1 = p.rs[p.rs.length - 1].right - tr.left;
      const a = R(x0), b = Math.abs(x1 - (tr.width - x0)) <= 4 ? W - a : R(x1);
      const edges = [x0]; p.rs.forEach(function (r) { edges.push(r.right - tr.left); });
      const w = share(edges, a, b);
      p.opts.forEach(function (o, i) {
        const hh = R(p.rs[i].height);
        o.style.flex = '0 0 auto'; o.style.minWidth = '0'; o.style.minHeight = '0'; o.style.width = px(w[i]); o.style.height = px(hh); o.dataset.pw = '1';
      });
    });
  }
  function snapIcons() {
    snapQueued = false;
    const dpr = window.devicePixelRatio || 1;
    fitToolbar(dpr);
    evenPills(dpr);
    document.querySelectorAll(ICON_SEL + ', .pop.open svg, dialog[open] svg').forEach(function (g) { if (g._hd !== dpr) pixelIcon(g, dpr); });
    const boxes = Array.from(document.querySelectorAll(BOX_SEL)).filter(function (g) {
      return !g.closest('.sw') && (g.dataset.ax != null || getComputedStyle(g).position === 'static');
    });
    const inBox = function (g) { return !!(g.parentElement && g.parentElement.closest(BOX_SEL)); };
    placeOnPixels(boxes.filter(function (g) { return !inBox(g); }), dpr);
    placeOnPixels(boxes.filter(inBox), dpr); // the size button inside the text height field
    // round 45: the colour squares and the wheel too (the rows started at fractions of a pixel: soft, uneven edges)
    placeOnPixels(Array.from(document.querySelectorAll(SQUARE_SEL)), dpr);
    placeOnPixels(Array.from(document.querySelectorAll(ICON_SEL)), dpr); // after the squares: the none sign inside one
    snapObs.takeRecords(); // round 47: its own moves do not queue it again
  }
  function queueSnap() { if (!snapQueued) { snapQueued = true; requestAnimationFrame(snapIcons); } }
  const snapObs = new MutationObserver(function (recs) { // not for the status bar and the canvas (they change with every mouse move) nor for the icons' own move
    if (recs.some(function (r) { return !statusbar.contains(r.target) && !stage.contains(r.target) && r.target.nodeName !== 'svg'; })) queueSnap();
  });
  snapObs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'open'] }); // round 52: 'open' for the dialogs
  window.addEventListener('resize', queueSnap);
  window.addEventListener('dt-scale', queueSnap); // round 52: another screen scaling (index.html)
  if (document.fonts) document.fonts.ready.then(queueSnap); // the interface font (round 27e) changes the text widths once loaded
  queueSnap();

  DT.ui = { closePops: closePops, hoverPanels: hoverPanelsOpen, closeHoverPanels: hpCloseAll, stepper: stepper, refresh: refresh, askCalibration: askCalibration, askRealSize: askRealSize, scaleDialog: scaleDialog, openDialog: openDialog, contextMenu: contextMenu, menu: menu, nameSnap: nameSnap };

  // ---------- keyboard ----------
  // Buttons must not keep the keyboard focus, otherwise Space and Enter would press them again.
  document.addEventListener('click', function (e) {
    const b = e.target.closest('button');
    if (b && !b.closest('dialog')) b.blur();
  });

  // ---------- Space = repeat the last tool or command (round 23, like AutoCAD) ----------
  // A short tap on Space (no mouse button and no wheel while it was down) starts the last drawing tool or
  // command again. Held with a drag it still moves the view. Never Undo / Redo, files, export or Delete.
  let last = null, noteTimer = 0;
  function remember(name, run) { last = { name: name, run: run }; }
  DT.remember = remember; // array.js
  function note(text) {
    repeatNote = text;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(function () { repeatNote = ''; refresh(); }, 3000);
    refresh();
  }
  const REPEAT_TOOLS = { rect: 'Rectangle', round: 'Rounded rectangle', triangle: 'Triangle', rtriangle: 'Right-angled triangle', diamond: 'Diamond',
    pentagon: 'Pentagon', hexagon: 'Hexagon', octagon: 'Octagon',
    cloud: 'Revision cloud', line: 'Line', pline: 'Polyline', pipe: 'Pipe', conv: 'Conveyor', arrow: 'Arrow', arc: 'Bent line', free: 'Freehand line', text: 'Text',
    dim: 'Dimension', measure: 'Measure', snappt: 'Snap point', node: 'Edit points', bgcut: 'Cut out of a plan', cut: 'Cut', extend: 'Extend', offset: 'Offset' };
  const setTool0 = DT.setTool;
  DT.setTool = function (t) {
    setTool0(t);
    if (REPEAT_TOOLS[t]) remember(REPEAT_TOOLS[t], function () { DT.setTool(t); });
    else if (t === 'xline') { const k = DT.xlineKind; remember(k === 'cross' ? 'Construction cross' : 'Construction line', function () { DT.setXlineKind(k); }); }
    else if (t === 'ellipse') { const k = DT.ellipseMode; remember(k === 'circle' ? 'Circle' : 'Oval', function () { DT.setEllipseMode(k); }); } // round 30
    else if (t === 'call') { const k = DT.callStyle.kind; remember(CALL_NAMES[k], function () { DT.callStyle.kind = k; DT.saveCallStyle(); DT.setTool('call'); }); } // round 64: with its style
  };
  // commands: remembered when they are used (with what they were used with)
  const repeatable = function (fn, name, noArg) {
    const f0 = DT[fn];
    DT[fn] = function (arg) {
      const r = f0.apply(this, arguments), a = noArg ? undefined : arg;
      remember(typeof name === 'function' ? name(a) : name, function () { DT[fn](a); });
      return r;
    };
  };
  repeatable('startRotRef', 'Rotate by reference');
  repeatable('startScaleFactor', 'Resize by a factor', true); // round 60
  repeatable('startRealSize', 'Resize with two points', true); // never "also locked" (a plan's scale question)
  repeatable('startBrush', 'Copy style');
  repeatable('joinLines', 'Join lines');
  repeatable('groupSel', 'Group');
  repeatable('ungroupSel', 'Ungroup');
  repeatable('mirror', function (h) { return h ? 'Mirror left - right' : 'Mirror top - bottom'; });
  repeatable('combine', function (op) { return { unite: 'Unite', minus: 'Minus front', intersect: 'Intersect', exclude: 'Exclude', divide: 'Divide' }[op] || 'Combine'; });
  repeatable('align', function (how) { return 'Align ' + how; });
  repeatable('distribute', function (ax) { return ax === 'x' ? 'Distribute left to right' : 'Distribute top to bottom'; });
  let spaceAt = 0, spaceUsed = false;
  // the mouse pressed or the wheel turned while Space is down: that was moving the view, not a tap
  window.addEventListener('pointerdown', function () { if (DT.spaceDown) spaceUsed = true; }, true);
  window.addEventListener('wheel', function () { if (DT.spaceDown) spaceUsed = true; }, { capture: true, passive: true });
  function spaceTap() {
    if (DT.array.active() || document.querySelector('dialog[open]')) return; // the array panel: Space only moves the view
    if (DT.pline.active() || DT.tool === 'node' || DT.tool === 'crop') { // like Enter (AutoCAD): finishes the polyline, Edit points, cropping
      const t = DT.tool;
      DT.setTool('select');
      return note(t === 'pline' ? 'Polyline finished.' : t === 'pipe' ? 'Pipe finished.' : t === 'node' ? 'Edit points finished.' : 'Cropping finished.');
    }
    if (DT.midAction() || ['brush', 'realsize', 'rotref', 'scalef', 'origin', 'calibrate', 'exwin'].indexOf(DT.tool) >= 0) return; // halfway through something: Space waits
    if (!last) return note('Space: nothing to repeat yet.');
    const l = last;
    l.run();
    note('Repeat: ' + l.name);
  }

  const TOOL_KEYS = { e: 'node', v: 'select', h: 'pan', r: 'rect', k: 'cloud', l: 'line', i: 'pipe', u: 'conv', n: 'call', a: 'arrow', b: 'arc', t: 'text', m: 'measure', p: 'free', d: 'dim', x: 'xline', s: 'snappt' };
  window.addEventListener('keydown', function (e) {
    if (document.querySelector('dialog[open]')) return;
    if (ctxPop.classList.contains('open')) { // the right-click menu: Esc closes only the menu, other keys close it and work as usual
      closeCtx();
      if (e.key === 'Escape') { e.preventDefault(); return; }
    }
    const t = e.target, k = e.key.length === 1 ? e.key.toLowerCase() : e.key, ctrl = e.ctrlKey || e.metaKey;
    if (t.tagName === 'TEXTAREA') return;
    if (t.tagName === 'SELECT' || (t.tagName === 'INPUT' && t.type === 'text')) {
      if (k === 'Escape' && t.closest('.fld') && t.dataset.orig != null) { // round 54: Esc throws away what was typed (steps stay)
        t.value = t.dataset.orig;
        delete t.dataset.orig;
        t.dataset.fresh = '0';
        t.dispatchEvent(new Event('input')); // the array panel's preview follows its fields' text
      }
      if (k === 'Enter' || k === 'Escape') t.blur();
      return;
    }
    if (DT.array.active() && DT.array.key(e)) return; // the array panel is open (round 22): Enter, Esc; the view still moves
    if (DT.segType.key(e)) { e.preventDefault(); return; } // round 43: the distance of a piece moved with a click on its middle grip
    if (DT.typeIn.key(e)) { e.preventDefault(); return; } // a size typed while drawing (round 28): digits, Tab, Enter, Backspace
    if (!ctrl && DT.picEdit.key(e)) { e.preventDefault(); return; } // free crop and the picking tools (round 35): Enter, Esc, Backspace
    if (DT.trim.key(e)) { e.preventDefault(); return; } // Cut, Extend, Offset (round 39): Enter, Esc, the typed distance
    if (DT.tool === 'exwin' && k !== ' ' && k !== 'f' && k !== 'Escape' && k !== 'Alt' && k !== 'Shift') { e.preventDefault(); return; } // drawing the export window: only the view and Esc (round 24)
    let used = true;
    if (ctrl) {
      if (k === 'z') { if (e.shiftKey) DT.redo(); else DT.undo(); }
      else if (k === 'y') DT.redo();
      else if (k === 'c' || k === 'v' || k === 'x') used = false; // copy, paste and cut events, see picture.js
      else if (k === 'd') DT.duplicate();
      else if (k === 'a') { if (DT.points.active()) DT.points.selectAll(); else DT.selectAll(); } // Edit points: all points
      else if (k === 's') DT.io.save(e.shiftKey);
      else if (k === 'o') DT.io.open();
      else if (k === 'e') DT.io.exportDialog();
      else if (k === 'g') { if (e.shiftKey) DT.ungroupSel(); else DT.groupSel(); }
      else used = false;
    } else if (k === ' ') {
      if (!DT.spaceDown) { DT.spaceDown = true; DT.canvas.style.cursor = DT.PAN_CURSOR; spaceAt = performance.now(); spaceUsed = e.repeat; }
    } else if (e.shiftKey && (k === 'h' || k === 'v')) DT.mirror(k === 'h');
    else if (e.shiftKey && k === 'x') DT.clearXlines();
    else if (e.shiftKey && k === 'a') DT.array.start(); // array (round 22): A for arrow, Shift+A for an array of the selection
    else if (e.shiftKey && k === 'l') DT.setTool('pline'); // polyline (round 21): L for line, Shift+L for a line of several pieces
    else if (e.shiftKey && (k === 'c' || k === 'e' || k === 'o')) DT.setTool(k === 'c' ? 'cut' : k === 'e' ? 'extend' : 'offset'); // round 39: Cut, Extend, Offset
    else if (k === 'j') DT.joinLines(); // like AutoCAD's J (JOIN)
    else if (k === 'c' || k === 'o') DT.setEllipseMode(k === 'c' ? 'circle' : 'oval'); // round 30: C circle from the centre, O oval
    else if (TOOL_KEYS[k]) DT.setTool(TOOL_KEYS[k]);
    else if (k === 'f') DT.fit();
    else if ((k === 'Delete' || k === 'Backspace') && DT.pline.active()) DT.pline.back(); // the last point of the polyline back
    else if (k === 'Delete' || k === 'Backspace') DT.deleteSel();
    else if (k === 'Escape') { // cancels "Resize" (by a factor: its size goes back, round 60), "Rotate by reference" (its turn goes back), "Set zero point" and ends cropping with the selection kept
      closePops();
      const keep = ['realsize', 'rotref', 'scalef', 'origin', 'crop', 'dim', 'node', 'pline', 'pipe', 'snappt', 'exwin'].indexOf(DT.tool) >= 0; // dim: the dimension just drawn stays selected; pline: the polyline just finished; snappt: the point just placed (round 23)
      DT.setTool('select');
      if (!keep) DT.sel = new Set();
      DT.refresh();
    } else if (k === 'Enter' && DT.tool === 'scalef') DT.facMiddle(); // round 60: before the click, Enter = around the middle of the selection
    else if (k === 'Enter' && (DT.tool === 'crop' || DT.tool === 'node' || DT.tool === 'pline' || DT.tool === 'pipe')) DT.setTool('select'); // ends cropping, Edit points and a polyline
    else if (k === 'Enter' && DT.tool === 'select' && DT.sel.size === 1 && DT.canEditPoints(DT.selected()[0])) DT.editPoints(DT.selected()[0]); // like Figma
    else if (k === 'Alt') { /* held for placing without snapping; must not open the browser menu */ }
    else if (k === 'PageUp') DT.orderStep(true);
    else if (k === 'PageDown') DT.orderStep(false);
    else if (k === 'Home') DT.order(true);
    else if (k === 'End') DT.order(false);
    else if (k.indexOf('Arrow') === 0) {
      const n = e.shiftKey ? 10 : 1;
      DT.nudge(k === 'ArrowLeft' ? -n : k === 'ArrowRight' ? n : 0, k === 'ArrowUp' ? -n : k === 'ArrowDown' ? n : 0);
    } else used = false;
    if (used) e.preventDefault();
  });
  window.addEventListener('keyup', function (e) {
    if (e.key === 'Alt') e.preventDefault();
    if (e.key === ' ' && DT.spaceDown) {
      DT.spaceDown = false;
      DT.canvas.style.cursor = DT.tool === 'pan' ? DT.PAN_CURSOR : DT.tool === 'select' ? 'default' : 'crosshair';
      DT.picEdit.cursor(); // Pick areas: the bucket again (round 42)
      e.preventDefault();
      if (!spaceUsed && performance.now() - spaceAt < 600) spaceTap(); // a short tap: repeat (round 23)
    }
  });
  window.addEventListener('beforeunload', function (e) {
    if (DT.tabs.anyDirty()) { e.preventDefault(); e.returnValue = ''; }
  });
  // Round 67: a typed or pasted ⌀ (U+2300) or ∅ (U+2205), which Arimo lacks, becomes Ø (U+00D8) in every text field (the text
  // editor of texts, labels, dimensions and callouts, the pipe table, names ...), before the field's own handlers see it; the
  // cursor stays where it was (each sign is one character, like Ø)
  document.addEventListener('input', function (e) {
    const t = e.target;
    if (!(t instanceof HTMLTextAreaElement || (t instanceof HTMLInputElement && /^(text|search)$/.test(t.type)))) return;
    if (t.value.search(DT.DIA_RE) < 0) return;
    const a = t.selectionStart, b = t.selectionEnd;
    t.value = DT.fixDia(t.value);
    try { t.setSelectionRange(a, b); } catch (err) { /* not every field has a cursor */ }
  }, true);
})();
