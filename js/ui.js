'use strict';
/*
 * ui.js - toolbar, the always-visible style bar, size fields, snapping and grid buttons, the
 * arrange menus, dialogs for scale and calibration, keyboard shortcuts.
 * DT.ui.refresh() syncs all controls with the selection.
 */
(function () {
  const DT = window.DT;
  const $ = function (id) { return document.getElementById(id); };
  const svg = function (inner, size) {
    return '<svg width="' + (size || 20) + '" height="' + (size || 20) + '" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + inner + '</svg>';
  };

  // a revision cloud drawn by the same code as the shape (DT.cloudArcs), w x h around the middle of the icon
  function cloudIcon(w, h, bump) {
    const A = DT.cloudArcs({ w: w, h: h, bump: bump }), at = function (a, t) { return (10 + a.cx + a.r * Math.cos(t)).toFixed(2) + ' ' + (10 + a.cy + a.r * Math.sin(t)).toFixed(2); };
    return '<path d="M' + at(A[0], A[0].a0) + A.map(function (a) { return 'A' + a.r.toFixed(2) + ' ' + a.r.toFixed(2) + ' 0 0 1 ' + at(a, a.a1); }).join('') + 'z"/>';
  }
  const ICON = {
    select: '<path d="M5 3l10 7-4.5 1 2.5 5-2 1-2.5-5L5 15z"/>',
    // Edit points (round 20): a curve with its points, and the pointer
    node: '<path d="M3 15.5C3.5 8 8 4 15.5 3.5"/><rect x="1.3" y="13.8" width="3.4" height="3.4" class="ifill"/><rect x="13.8" y="1.8" width="3.4" height="3.4" class="ifill"/>' +
      '<path d="M9.5 9l7.5 5.2-3.4.7 1.9 3.6-1.5.8-1.9-3.6-2.6 2.3z" fill="currentColor" stroke-width="1"/>',
    pan: '<path d="M10 2v16M2 10h16M10 2L7.5 4.5M10 2l2.5 2.5M10 18l-2.5-2.5M10 18l2.5-2.5M2 10l2.5-2.5M2 10l2.5 2.5M18 10l-2.5-2.5M18 10l-2.5 2.5"/>',
    rect: '<rect x="3" y="5" width="14" height="10"/>',
    round: '<rect x="3" y="5" width="14" height="10" rx="3.5"/>',
    ellipse: '<circle cx="10" cy="10" r="7"/>',
    triangle: '<path d="M10 3l7 13H3z"/>',
    diamond: '<path d="M10 2l7 8-7 8-7-8z"/>',
    cloud: cloudIcon(16, 13, 5.6),
    shadow: '<rect x="6" y="6" width="11" height="11" rx="1" fill="currentColor" fill-opacity=".35" stroke="none"/><rect x="3" y="3" width="11" height="11" rx="1" class="ifill"/>',
    line: '<path d="M3 17L17 3"/>',
    // polyline (round 21): straight pieces through clicked points
    pline: '<path d="M2.5 16L7 6.5l5.5 7L17.5 4"/><rect x="5.6" y="5.1" width="2.8" height="2.8" class="ifill" stroke-width="1.2"/><rect x="11.1" y="12.1" width="2.8" height="2.8" class="ifill" stroke-width="1.2"/>',
    join: '<path d="M2.5 15.5L7.5 8.5h3" /><path d="M10.5 8.5h2.5l4.5-5" /><circle cx="10.5" cy="8.5" r="1.8" fill="currentColor" stroke="none"/><path d="M5 18.5h10" stroke-dasharray="2 1.8" stroke-width="1.1"/>',
    arrow: '<path d="M3 17L17 3M17 3h-6M17 3v6"/>',
    arc: '<path d="M3 16C3 8 8 4 17 4"/>',
    text: '<path d="M4 4h12M10 4v13"/>',
    free: '<path d="M3 15c2-6 4-8 6-5s3 4 5 0 2-6 3-6"/>',
    dim: '<path d="M3 5v10M17 5v10M3 10h14M3 10l3-2M3 10l3 2M17 10l-3-2M17 10l-3 2"/>',
    measure: '<path d="M2.5 13.5l11-11 4 4-11 11zM6 10l1.5 1.5M8.5 7.5l2 2M11 5l1.5 1.5"/>',
    undo: '<path d="M7.5 4.5l-4 4 4 4"/><path d="M3.5 8.5H12a4.5 4.5 0 0 1 0 9H9"/>',
    redo: '<path d="M16.8 3.5v4.8H12"/><path d="M16.2 12.6a6.6 6.6 0 1 1-1.6-6.9l2.2 2.6"/>',
    snap: '<path d="M4.5 3.5v6.5a5.5 5.5 0 0 0 11 0V3.5h-3.5v6.5a2 2 0 0 1-4 0V3.5z"/><path d="M4.5 7h3.5M12 7h3.5"/>',
    grid: '<rect x="3" y="3" width="14" height="14"/><path d="M3 7.7h14M3 12.3h14M7.7 3v14M12.3 3v14"/>',
    group: '<rect x="2.5" y="2.5" width="15" height="15" rx="1" stroke-dasharray="2.2 2"/><rect x="5.5" y="5.5" width="5.5" height="5"/><circle cx="12.3" cy="12.3" r="2.8"/>',
    array: '<rect x="2.5" y="2.5" width="5" height="5" fill="currentColor"/><rect x="12.5" y="2.5" width="5" height="5" stroke-dasharray="1.6 1.4"/><rect x="2.5" y="12.5" width="5" height="5" stroke-dasharray="1.6 1.4"/><rect x="12.5" y="12.5" width="5" height="5" stroke-dasharray="1.6 1.4"/>', // round 22
    ungroup: '<rect x="2.5" y="2.5" width="6.5" height="6"/><circle cx="14" cy="14" r="3.3"/><path d="M12 3h5v5M8 17H3v-5" stroke-dasharray="1.6 1.6"/>',
    left: '<path d="M3.5 2.5v15"/><rect x="6" y="5" width="10" height="3.5"/><rect x="6" y="11.5" width="6" height="3.5"/>',
    center: '<path d="M10 2.5v15"/><rect x="4" y="5" width="12" height="3.5"/><rect x="6.5" y="11.5" width="7" height="3.5"/>',
    right: '<path d="M16.5 2.5v15"/><rect x="4" y="5" width="10" height="3.5"/><rect x="8" y="11.5" width="6" height="3.5"/>',
    top: '<path d="M2.5 3.5h15"/><rect x="5" y="6" width="3.5" height="10"/><rect x="11.5" y="6" width="3.5" height="6"/>',
    middle: '<path d="M2.5 10h15"/><rect x="5" y="4" width="3.5" height="12"/><rect x="11.5" y="6.5" width="3.5" height="7"/>',
    bottom: '<path d="M2.5 16.5h15"/><rect x="5" y="4" width="3.5" height="10"/><rect x="11.5" y="8" width="3.5" height="6"/>',
    distx: '<rect x="2.5" y="6" width="3" height="8"/><rect x="8.5" y="6" width="3" height="8"/><rect x="14.5" y="6" width="3" height="8"/>',
    disty: '<rect x="6" y="2.5" width="8" height="3"/><rect x="6" y="8.5" width="8" height="3"/><rect x="6" y="14.5" width="8" height="3"/>',
    unite: '<path d="M3 3h9v5h5v9H8v-5H3z" fill="currentColor" fill-opacity=".3"/>',
    minus: '<path d="M3 3h9v5H8v4H3z" fill="currentColor" fill-opacity=".3"/><path d="M8 8h9v9H8z" stroke-dasharray="2 1.6" stroke-width="1.1"/>',
    intersect: '<path d="M3 3h9v9H3zM8 8h9v9H8z" stroke-dasharray="2 1.6" stroke-width="1.1"/><path d="M8 8h4v4H8z" fill="currentColor" fill-opacity=".45"/>',
    exclude: '<path d="M3 3h9v5H8v4H3zM12 8h5v9H8v-5h4z" fill="currentColor" fill-opacity=".3"/>',
    divide: '<path d="M3 3h9v9H3zM8 8h9v9H8z"/><path d="M8 8h4v4H8z" fill="currentColor" fill-opacity=".3"/>',
    bgcut: '<circle cx="5.5" cy="15" r="2.5"/><circle cx="14.5" cy="15" r="2.5"/><path d="M7 13L15 2.5M13 13L5 2.5"/>',
    crop: '<path d="M5.5 2v12.5H18M2 5.5h12.5V18"/>',
    realsize: '<rect x="2.5" y="10.5" width="7" height="7"/><path d="M2.5 7V2.5h15v15H13" stroke-dasharray="2 1.8"/><path d="M9.5 10.5L15 5M15 5h-4.5M15 5v4.5"/>',
    straighten: '<path d="M2.5 13.5L17.5 6" stroke-dasharray="2 1.8"/><path d="M2.5 13.5h15"/><path d="M12.5 8.2a5.5 5.5 0 0 1 .8 5.3"/><circle cx="2.5" cy="13.5" r="1.2" fill="currentColor"/>',
    axes: '<path d="M4 16h13M17 16l-2.5-2M17 16l-2.5 2" class="ired"/><path d="M4 16V3M4 3L1.8 5.5M4 3l2.2 2.5" class="igreen"/>',
    origin: '<circle cx="10" cy="10" r="3.2"/><path d="M10 2v4.5M10 13.5V18M2 10h4.5M13.5 10H18"/>',
    planScale: '<rect x="2.5" y="8.5" width="15" height="4"/><path d="M6.25 8.5v4M10 8.5v4M13.75 8.5v4M2.5 15.5v2M17.5 15.5v2M2.5 16.5h15"/>',
    alignL: '<path d="M3 4.5h14M3 8.5h9M3 12.5h14M3 16.5h9"/>',
    alignC: '<path d="M3 4.5h14M5.5 8.5h9M3 12.5h14M5.5 16.5h9"/>',
    alignR: '<path d="M3 4.5h14M8 8.5h9M3 12.5h14M8 16.5h9"/>',
    alignT: '<rect x="3" y="3" width="14" height="14" rx="1.5" stroke-opacity=".45"/><path d="M6.5 6.5h7M6.5 9.5h7"/>',
    alignM: '<rect x="3" y="3" width="14" height="14" rx="1.5" stroke-opacity=".45"/><path d="M6.5 8.5h7M6.5 11.5h7"/>',
    alignB: '<rect x="3" y="3" width="14" height="14" rx="1.5" stroke-opacity=".45"/><path d="M6.5 10.5h7M6.5 13.5h7"/>',
    // drawing order: the filled square is the selection
    toFront: '<path d="M6 10.5H2.5v-8h8V6M9.5 14H6V6h8v3.5"/><rect x="9.5" y="9.5" width="8" height="8" fill="currentColor" fill-opacity=".45"/>',
    forward: '<path d="M7 13H3V3h10v4"/><rect x="7" y="7" width="10" height="10" fill="currentColor" fill-opacity=".45"/>',
    backward: '<path d="M3 3h10v4H7v6H3z" fill="currentColor" fill-opacity=".45"/><rect x="7" y="7" width="10" height="10"/>',
    toBack: '<path d="M2.5 2.5h8V6H6v4.5H2.5z" fill="currentColor" fill-opacity=".45"/><path d="M9.5 14H6V6h8v3.5"/><rect x="9.5" y="9.5" width="8" height="8"/>',
    mirrorH: '<path d="M10 2v16" stroke-dasharray="2 1.8"/><path d="M7.5 5v10H2z" fill="currentColor" fill-opacity=".45"/><path d="M12.5 5v10H18z"/>',
    mirrorV: '<path d="M2 10h16" stroke-dasharray="2 1.8"/><path d="M5 7.5h10V2z" fill="currentColor" fill-opacity=".45"/><path d="M5 12.5h10V18z"/>',
    colors: '<circle cx="10" cy="10" r="7"/><path d="M10 3a7 7 0 0 1 0 14z" fill="currentColor"/>',
    pin: '<rect x="4" y="9" width="12" height="8.5" rx="1.5"/><path d="M6.5 9V6.5a3.5 3.5 0 0 1 7 0V9"/>',
    white: '<rect x="2.5" y="2.5" width="15" height="15" rx="1"/><path d="M2.5 17.5l15-15M7 17.5l10.5-10.5M11.5 17.5l6-6" stroke-width="1.1"/>',
    // construction lines (round 19): endless lines through the clicked point (red since round 19b)
    xline: '<path d="M1 16.5L19 3.5" class="ired"/><circle cx="7.5" cy="11.8" r="2" fill="currentColor" stroke="none"/>',
    xcross: '<path d="M1 10h18M10 1v18" class="ired"/><circle cx="10" cy="10" r="2" fill="currentColor" stroke="none"/>',
    // snap point (round 23): a cross in a small circle on the corner of a shape
    snappt: '<path d="M2 18V9.5h7.5" stroke-opacity=".5"/><circle cx="11.5" cy="8.5" r="3.6" class="ipink"/><path d="M11.5 2.5v12M5.5 8.5h12" class="ipink"/>',
    // light or dark interface (round 26): the button shows the mode a click switches to
    moon: '<path d="M16.5 12.4A7 7 0 0 1 7.6 3.5a7 7 0 1 0 8.9 8.9z"/>',
    sun: '<circle cx="10" cy="10" r="3.5"/><path d="M10 1.8v2.1M10 16.1v2.1M1.8 10h2.1M16.1 10h2.1M4.2 4.2l1.5 1.5M14.3 14.3l1.5 1.5M4.2 15.8l1.5-1.5M14.3 5.7l1.5-1.5"/>',
    trash: '<path d="M3.5 5.5h13M8 5.5V3.5h4v2M5.5 5.5l1 11h7l1-11M8.5 8.5v5.5M11.5 8.5v5.5"/>'
  };
  const TOOLS = [
    ['select', 'Select and move (V)', 'v'], ['node', 'Edit points (E): move, add and remove the corners and points of a shape or line; double-click a point for a curve', 'e'], ['pan', 'Move the view (H, or hold Space)', 'h'], null,
    ['rect', 'Rectangle (R)', 'r'], ['round', 'Rounded rectangle', ''], ['ellipse', 'Circle / ellipse (C)', 'c'],
    ['triangle', 'Triangle', ''], ['diamond', 'Diamond', ''], ['cloud', 'Revision cloud (K)', 'k'], null,
    ['line', 'Line (L)', 'l'], ['pline', 'Polyline (Shift+L): one line of several pieces, for pipe runs. Click point after point; Enter, double-click or right-click finishes it', ''], ['arrow', 'Arrow (A)', 'a'], ['arc', 'Bent line / bow (B)', 'b'], ['free', 'Freehand line (P)', 'p'], null,
    ['text', 'Text (T)', 't'], null,
    ['dim', 'Dimension (D)', 'd'], ['measure', 'Measure a distance (M)', 'm'],
    ['xline', 'Construction line (X): endless helper lines. Rest the mouse here for line or cross, and to delete all of them', 'x'],
    ['snappt', 'Snap point (S): click to place a point that everything snaps to, for example the entry of a tank. Group it with the object (Ctrl+G); double-click it to give it a name', 's'], null,
    ['bgcut', 'Cut a piece out of a plan: drag a frame, the part becomes a picture at real size', '']
  ];
  const HINTS = {
    select: 'Click a shape to select it. Drag to move. Double-click to type a label. Enter or E: edit its points.',
    node: 'Click a shape to see its points. Drag points (Shift + click or a frame: several). Click an edge: new point. Double-click a point: corner / curve. Delete removes points. Esc: done.',
    pan: 'Drag to move the view.',
    text: 'Click where the text should go.',
    line: 'Click the start and then the end, or drag from one to the other. Hold Shift for 15° steps.',
    arrow: 'Click the start and then the end, or drag from one to the other. Hold Shift for 15° steps.',
    pline: 'Click point after point. Enter, double-click or right-click: finish. Backspace: last point back. Click the first point: closed shape. Shift: 15° steps, Alt: no snapping.',
    arc: 'Click both ends (or drag from one to the other), then move the mouse to bend the line and click. Shift: 15° steps.',
    free: 'Hold the mouse button and draw. End where you started to get a closed shape that can be filled.',
    dim: 'Click the first point and the second point (or drag between them), then move the mouse to place the dimension line and click. Shift: 15\u00b0 steps.',
    measure: 'Drag from one point to another, or click both points. Hold Shift for 15\u00b0 steps. The measurement is not part of the drawing.',
    calibrate: 'Click the first end of a distance you know, then the second end.',
    brush: 'Click the shape that should get the copied style.',
    realsize: 'Click both ends of a distance whose real length you know. You can zoom and move the view in between. Shift: 15° steps, Alt: no snapping, Esc: cancel.',
    straighten: 'Click two points on a line that should be horizontal or vertical. The selection turns around the first point. You can zoom and move the view in between. Shift: 15° steps, Alt: no snapping, Esc: cancel.',
    origin: 'Click the point that should become the zero point (X 0, Y 0). Points snap; Alt: no snapping, Esc: cancel.',
    crop: 'Drag the handles to crop the picture. Drag the picture to move the frame over it. Enter, Esc or a click outside ends cropping.',
    bgcut: 'Drag a frame over a plan. That part becomes a picture at real size.',
    cloud: 'Click one corner and then the opposite corner, or drag. Hold Shift for a square. Bump size: rest the mouse on the cloud button.',
    snappt: 'Click to place a snap point (it snaps to corners, ends, edges; Alt: freely). Esc keeps the new point selected: Shift + click the object and Ctrl+G to group them.',
    xline: 'Click the first point, then the second point: an endless construction line through both. Shift: 15° steps, Alt: no snapping. Line or cross: rest the mouse on the tool button.',
    array: 'Array: set the numbers in the panel, the copies show at once. Enter or OK: make them, Esc: cancel. Wheel, middle mouse or Space: zoom and move the view.',
    exwin: 'Export window: click one corner and then the opposite corner, or drag. Points snap; Alt: no snapping. Wheel, middle mouse or Space: zoom and move the view. Esc: back to Export without a change.',
    arraypick: 'Click the centre of the circle. Points snap; Alt: no snapping, Esc: stop picking.',
    xcross: 'Click a point: a horizontal and a vertical construction line through it. Alt: no snapping. Line or cross: rest the mouse on the tool button.'
  };
  // Two palettes (round 25, his wish): the shape palette for Line, Fill and Shadow (brighter), the text palette for
  // the Text colour and the line colour of pictures and plans (more contrast: text must be legible, and the thinnest
  // plan lines must stay visible on white). The same hue per colour in both, so a red line and red text belong
  // together. Each has 12 places and one own colour; a place changes only by right-clicking it ("Edit colour…").
  // Kept in the browser (per PC and browser). Defaults: his own hex codes, made in OKLCH and checked with APCA:
  // black, grey and white as before, then red, orange, yellow, green, cyan, blue, purple, pink and brown.
  const PALETTES = {
    // round 25b: his new shape colours (lighter red, orange, green, blue, purple; a real yellow, APCA Lc 31 on purpose)
    shape: { name: 'shape palette', rows: 'Line, Fill and Shadow', key: 'dt.palette', ownKey: 'dt.custom',
      def: ['#111827', '#6b7280', '#ffffff', '#e32824', '#e47000', '#e3c300', '#33a340', '#00a7c2', '#3571e7', '#9554db', '#d64b98', '#844f27'],
      old: [ // the defaults of the one palette of rounds 20, 20b, 20c and 20d and of the shape palette of round 25:
        // places still on them get the new defaults
        ['#111827', '#6b7280', '#ffffff', '#dc2626', '#ea580c', '#facc15', '#16a34a', '#0d9488', '#2563eb', '#7c3aed', '#92400e', '#0ea5e9'],
        ['#111827', '#6b7280', '#ffffff', '#c62828', '#e8741c', '#ab8d00', '#2e7d32', '#00978f', '#1565c0', '#7e3fbf', '#d23f8c', '#6b4520'],
        ['#111827', '#6b7280', '#ffffff', '#db232f', '#de7300', '#a98800', '#1a8c2d', '#008d89', '#156cdd', '#8d40d8', '#db2c87', '#7e4917'],
        ['#111827', '#6b7280', '#ffffff', '#d01d21', '#d16100', '#cfa508', '#2b8a36', '#0092b1', '#245fd4', '#8845cb', '#ca358b', '#7a4b29'],
        ['#111827', '#6b7280', '#ffffff', '#d01d21', '#e06d00', '#d9ad09', '#2f9f3d', '#00a7c2', '#306ce2', '#914fd6', '#d44996', '#844f27']] },
    text: { name: 'text palette', rows: 'Text and the line colour of pictures and plans', key: 'dt.paletteText', ownKey: 'dt.customText',
      def: ['#111827', '#6b7280', '#ffffff', '#d01d21', '#c85d00', '#ad8604', '#248430', '#008197', '#245fd4', '#8643ca', '#c43086', '#774826'],
      old: [] }
  };
  // Places he set himself in the one palette stay in the shape palette (it keeps its storage key); the text palette
  // starts with its defaults, its own colour with the own colour he had.
  for (const id in PALETTES) {
    const P = PALETTES[id];
    P.cur = P.def.slice();
    P.own = '#0ea5e9';
    try {
      const p = JSON.parse(localStorage.getItem(P.key) || 'null');
      if (Array.isArray(p) && p.length === 12 && p.every(function (c) { return /^#[0-9a-f]{6}$/.test(c); })) {
        P.cur = p.map(function (c, i) { return P.old.some(function (o) { return o[i] === c; }) ? P.def[i] : c; });
      }
      P.own = localStorage.getItem(P.ownKey) || localStorage.getItem('dt.custom') || P.own;
    } catch (e) { /* storage not available or damaged: the defaults */ }
  }
  // which palette a colour row uses
  const PAL_OF = { stroke: 'shape', fill: 'shape', shadowColor: 'shape', textColor: 'text', tint: 'text' };
  const WIDTHS = [0.25, 0.5, 1, 2, 3];
  const TEXT_HEIGHTS = [1.8, 2.5, 3.5, 5, 7, 10, 14, 20]; // mm, ISO 3098

  // Change the style: applies to the selection and becomes the style of the next shape.
  // Dimensions keep their own text background (dimFill), so a box fill never lands behind their text.
  function dimStyle(sel) {
    return sel.length ? sel.some(function (s) { return s.type === 'dim'; }) : DT.tool === 'dim';
  }
  function otherStyle(sel) {
    return sel.length ? sel.some(function (s) { return s.type !== 'dim'; }) : DT.tool !== 'dim';
  }
  function apply(patch, commit) {
    const sel = DT.selected();
    if (patch.shadow && !DT.style.shadow) { DT.style.shadowColor = DT.SHADOW_COLOR; DT.style.shadowDist = DT.SHADOW_DIST; } // a new shadow: the standard one (round 21b)
    for (const k in patch) {
      if ((k === 'fill' || k === 'fillOpacity') && !otherStyle(sel)) continue;
      if (k in DT.style) DT.style[k] = patch[k];
    }
    if (dimStyle(sel)) {
      if ('fill' in patch) DT.style.dimFill = patch.fill;
      if ('fillOpacity' in patch) DT.style.dimFillOpacity = patch.fillOpacity;
    }
    for (const s of sel) DT.applyTo(s, patch);
    // the next shapes get the shadow the menu now shows: that of the first selected object that can have one (round 21b)
    const sh = ('shadow' in patch || 'shadowColor' in patch || 'shadowDist' in patch) && sel.find(function (s) { return DT.accepts(s, 'shadow'); });
    if (sh && DT.shadowOf(sh)) Object.assign(DT.style, { shadow: sh.shadow, shadowColor: DT.drawnStyle(sh, 'shadowColor'), shadowDist: DT.drawnStyle(sh, 'shadowDist') });
    if (commit === false) DT.refresh(); else DT.commit();
  }

  // ---------- build the bars ----------
  const toolbar = $('toolbar');
  for (const t of TOOLS) {
    if (!t) { toolbar.appendChild(document.createElement('hr')); continue; }
    const b = document.createElement('button');
    b.dataset.tool = t[0]; b.title = t[1]; b.innerHTML = svg(ICON[t[0]]);
    b.onclick = function () { DT.setTool(t[0]); };
    toolbar.appendChild(b);
  }

  function addBtn(parent, html, title, data, onclick) {
    const b = document.createElement('button');
    b.innerHTML = html; b.title = title; b.dataset.v = data; b.onclick = onclick;
    parent.appendChild(b);
    return b;
  }
  WIDTHS.forEach(function (w, i) {
    addBtn($('widthBtns'), svg('<path stroke-width="' + [1, 1.6, 2.6, 4, 6][i] + '" stroke-linecap="butt" d="M2 10h16"/>', 16), w + ' mm', w, function () { apply({ strokeWidth: w }); });
  });
  [['solid', ''], ['dash', '5 3'], ['dot', '0.1 3.5']].forEach(function (d) {
    addBtn($('dashBtns'), svg('<path stroke-width="2" stroke-dasharray="' + d[1] + '" d="M2 10h16"/>', 16), d[0], d[0], function () { apply({ dash: d[0] }); });
  });
  addBtn($('endBtns'), svg('<path d="M3 10h14"/>', 16), 'No arrowheads', 'none', function () { apply({ arrowStart: false, arrowEnd: false }); });
  addBtn($('endBtns'), svg('<path d="M3 10h14M17 10l-4-3.5M17 10l-4 3.5"/>', 16), 'Arrowhead at the end', 'end', function () { apply({ arrowStart: false, arrowEnd: true }); });
  addBtn($('endBtns'), svg('<path d="M3 10h14M17 10l-4-3.5M17 10l-4 3.5M3 10l4-3.5M3 10l4 3.5"/>', 16), 'Arrowheads at both ends', 'both', function () { apply({ arrowStart: true, arrowEnd: true }); });
  // keep proportions: a chain link, so it is not mistaken for the padlock of Lock next to it (round 17c)
  // icons inside the corner radius and angle fields, as in Figma
  $('geoRLabel').innerHTML = svg('<path d="M4 17V10a6 6 0 0 1 6-6h7"/>', 13);
  $('geoALabel').innerHTML = svg('<path d="M3 16h14M3 16L13 5"/><path d="M9.5 16a6.5 6.5 0 0 0-2-4.6"/>', 13);
  $('btnLock').innerHTML = svg('<path d="M8.5 11.5l3-3"/><path d="M9.6 6.2l1.6-1.6a3 3 0 0 1 4.2 4.2l-1.6 1.6"/><path d="M10.4 13.8l-1.6 1.6a3 3 0 0 1-4.2-4.2l1.6-1.6"/>', 16);

  // the own colour of one palette, in all its rows
  function setCustom(id, c) {
    const P = PALETTES[id];
    P.own = c.toLowerCase();
    document.querySelectorAll('.sw[data-pal=' + id + '] button.custom').forEach(function (b) { b.dataset.v = P.own; b.style.background = P.own; });
    document.querySelectorAll('.sw[data-pal=' + id + '] input[type=color]').forEach(function (i) { if (i !== document.activeElement) i.value = P.own; });
  }
  // the 12 places in every colour row of their palette at once (shapes already drawn keep their colours)
  function placeTip(id, c) { return c + '. Right-click to change this place of the ' + PALETTES[id].name + '.'; }
  function showPalette() {
    document.querySelectorAll('.sw button.place').forEach(function (b) {
      const id = b.parentNode.dataset.pal, c = PALETTES[id].cur[+b.dataset.i];
      b.dataset.v = c; b.style.background = c; b.title = placeTip(id, c);
    });
    DT.refresh();
  }
  function savePalette(id) {
    try { localStorage.setItem(PALETTES[id].key, JSON.stringify(PALETTES[id].cur)); } catch (e) { /* ignore */ }
    showPalette();
  }
  // Right-click on a swatch: "Edit colour…" for one of the 12 places (opens the colour picker for it), and
  // "Reset to default colours" of that row's palette (asks first). The own colour keeps its own picker.
  const palPick = document.createElement('input');
  palPick.type = 'color';
  palPick.className = 'palPick';
  document.body.appendChild(palPick);
  let palIndex = -1, palId = 'shape';
  palPick.onchange = function () {
    if (palIndex < 0) return;
    PALETTES[palId].cur[palIndex] = palPick.value.toLowerCase();
    savePalette(palId);
  };
  function swatchMenu(e, b) {
    e.preventDefault();
    closePops();
    const i = b.classList.contains('place') ? +b.dataset.i : -1, id = b.parentNode.dataset.pal, P = PALETTES[id];
    menu(e.clientX, e.clientY, [
      ['Edit colour…', '', i >= 0, function () {
        palIndex = i; palId = id;
        palPick.value = P.cur[i];
        const r = b.getBoundingClientRect(); // the browser opens its colour window at the input
        palPick.style.left = r.left + 'px'; palPick.style.top = r.bottom + 'px';
        if (palPick.showPicker) { try { palPick.showPicker(); return; } catch (err) { /* fall back to a click */ } }
        palPick.click();
      }],
      ['Reset to default colours', '', P.cur.join() !== P.def.join(), function () {
        $('palResetName').textContent = P.name;
        $('palResetRows').textContent = P.rows;
        openDialog($('dlgPalReset')).then(function (r) { if (r === 'ok') { P.cur = P.def.slice(); savePalette(id); } });
      }]
    ]);
  }

  // A row of colour buttons: optional "none", the 12 places of its palette (PAL_OF), the own colour and its picker.
  // noneTitle: the tip of "none"; late: the picker applies its colour only when it is closed (a plan is
  // drawn again for every colour, so not while the colour is still being chosen)
  function buildSwatches(box, key, allowNone, onPick, noneTitle, late) {
    const id = PAL_OF[key], P = PALETTES[id];
    box.dataset.pal = id;
    const mk = function (c) {
      const b = document.createElement('button');
      b.dataset.v = c;
      if (c === 'none') { b.className = 'none'; b.title = noneTitle || (key === 'fill' ? 'No fill' : 'No line'); } else { b.style.background = c; b.title = c; }
      b.onclick = function () { box.last = b; const p = {}; p[key] = b.dataset.v; apply(p); if (onPick) onPick(); };
      b.oncontextmenu = function (e) { swatchMenu(e, b); };
      box.appendChild(b);
      return b;
    };
    if (allowNone) mk('none');
    P.cur.forEach(function (c, i) { const b = mk(c); b.classList.add('place'); b.dataset.i = i; b.title = placeTip(id, c); });
    const own = mk(P.own);
    own.classList.add('custom');
    own.title = 'Your own colour of the ' + P.name + '. Change it with the colour picker next to it.';
    const inp = document.createElement('input');
    inp.type = 'color'; inp.value = P.own; inp.title = 'Choose your own colour';
    inp.oninput = function () { box.last = own; setCustom(id, inp.value); if (late) return; const p = {}; p[key] = P.own; apply(p, false); };
    inp.onchange = function () {
      box.last = own; // the own colour is the one marked, also when a place has the same colour
      setCustom(id, inp.value);
      try { localStorage.setItem(P.ownKey, P.own); } catch (e) { /* ignore */ }
      const p = {}; p[key] = P.own; apply(p);
    };
    box.appendChild(inp);
  }
  buildSwatches($('strokeSw'), 'stroke', true);
  buildSwatches($('fillSw'), 'fill', true);

  // Small menus that open under their button on a click and close on a click elsewhere.
  const POPS = [];
  function closePops() { for (const p of POPS) p[1].classList.remove('open'); }
  // anchor: what the menu lines up with (default the button)
  function popup(btn, pop, anchor) {
    POPS.push([btn, pop]);
    btn.onclick = function () {
      const open = !pop.classList.contains('open');
      closePops();
      if (!open) return;
      pop.classList.add('open');
      const r = (anchor || btn).getBoundingClientRect();
      pop.style.left = Math.max(4, Math.min(r.left, window.innerWidth - pop.offsetWidth - 4)) + 'px';
      pop.style.top = r.bottom + 4 + 'px';
    };
  }
  document.addEventListener('mousedown', function (e) {
    for (const p of POPS) if (!p[1].contains(e.target) && !p[0].contains(e.target)) p[1].classList.remove('open');
  });

  // text menu under the "A" button: bold, alignment (text blocks and labels), text colour
  const textPop = $('textPop');
  [['bold', 'B', 'Bold'], ['italic', '<i>I</i>', 'Italic'], ['underline', '<u>U</u>', 'Underline']].forEach(function (f) {
    addBtn($('textFmtBtns'), f[1], f[2], f[0], function () {
      const s = DT.selected().find(function (x) { return x.text != null; }), p = {};
      p[f[0]] = !(s ? s[f[0]] : DT.style[f[0]]);
      apply(p);
    }).classList.add('fmt');
  });
  [['left', 'alignL', 'Align text left'], ['center', 'alignC', 'Centre text'], ['right', 'alignR', 'Align text right']].forEach(function (a) {
    addBtn($('textFmtBtns'), svg(ICON[a[1]], 16), a[2], a[0], function () { apply({ align: a[0] }); });
  });
  [['top', 'alignT', 'Text at the top of the shape'], ['middle', 'alignM', 'Text in the middle of the shape'], ['bottom', 'alignB', 'Text at the bottom of the shape']].forEach(function (a) {
    addBtn($('textVBtns'), svg(ICON[a[1]], 16), a[2], a[0], function () { apply({ valign: a[0] }); });
  });
  buildSwatches($('textSw'), 'textColor', false, function () { textPop.classList.remove('open'); });
  popup($('btnTextColor'), textPop);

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
  $('btnUngroup').onclick = function () { DT.ungroupSel(); };
  [['left', 'Align left edges'], ['center', 'Align centres (horizontally)'], ['right', 'Align right edges'],
    ['top', 'Align top edges'], ['middle', 'Align middles (vertically)'], ['bottom', 'Align bottom edges']].forEach(function (a) {
    addBtn($('alignBtns'), svg(ICON[a[0]], 16), a[1], a[0], function () { DT.align(a[0]); });
  });
  addBtn($('distBtns'), svg(ICON.distx, 16), 'Same gaps from left to right (three or more shapes)', 'x', function () { DT.distribute('x'); });
  addBtn($('distBtns'), svg(ICON.disty, 16), 'Same gaps from top to bottom (three or more shapes)', 'y', function () { DT.distribute('y'); });
  popup($('btnAlign'), $('alignPop'));
  [['unite', 'Unite', 'Merge into one shape'],
    ['minus', 'Minus front', 'Cut the front shapes out of the back one'],
    ['intersect', 'Intersect', 'Keep only where all shapes overlap'],
    ['exclude', 'Exclude', 'Remove where the shapes overlap'],
    ['divide', 'Divide', 'Split into separate pieces at every overlap']].forEach(function (c) {
    addBtn($('combineBtns'), svg(ICON[c[0]], 20) + '<div><b>' + c[1] + '</b><span>' + c[2] + '</span></div>', c[2], c[0], function () {
      $('combinePop').classList.remove('open');
      DT.combine(c[0]);
    });
  });
  $('combineBtns').appendChild(document.createElement('hr'));
  addBtn($('combineBtns'), svg(ICON.join, 20) + '<div><b>Join lines</b><span>Make one line of lines whose ends touch (J)</span></div>', 'Lines, arrows, bent lines and polylines whose ends touch become one polyline', 'join', function () {
    $('combinePop').classList.remove('open');
    DT.joinLines();
  });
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
    if (v > 0) apply({ strokeWidth: Math.min(20, Math.max(0.05, v)) }); else DT.refresh();
  };
  $('fillOpacity').oninput = function () { apply({ fillOpacity: parseFloat(this.value) }, false); };
  $('fillOpacity').onchange = function () { apply({ fillOpacity: parseFloat(this.value) }); this.blur(); };
  // ---------- freehand options: a small panel next to the freehand tool ----------
  // It shows only while the mouse rests on the tool button or on the panel itself (the user found a
  // panel that stays open distracting). With a freehand line selected it shows and changes that line.
  const freePop = $('freePop'), freeBtn = document.querySelector('#toolbar [data-tool=free]');
  let freeHover = false, freeHoverTimer = 0;
  function freeHoverOn() { clearTimeout(freeHoverTimer); freeHover = true; refreshFreePop(); }
  function freeHoverOff() { freeHoverTimer = setTimeout(function () { freeHover = false; refreshFreePop(); }, 350); }
  freeBtn.addEventListener('mouseenter', freeHoverOn);
  freeBtn.addEventListener('mouseleave', freeHoverOff);
  freePop.addEventListener('mouseenter', freeHoverOn);
  freePop.addEventListener('mouseleave', freeHoverOff);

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
    const v = selFree.length ? selFree[0].smooth || 0 : DT.style.smooth;
    setVal($('smoothIn'), v);
    $('smoothVal').textContent = v;
    drawSmoothPreview(v);
  }
  $('smoothIn').oninput = function () {
    const v = parseFloat(this.value);
    $('smoothVal').textContent = v;
    drawSmoothPreview(v);
    apply({ smooth: v }, false);
  };
  $('smoothIn').onchange = function () { apply({ smooth: parseFloat(this.value) }); this.blur(); };

  // ---------- dimension options: decimal places, in a panel next to the dimension tool ----------
  // Like the freehand panel: shows while the mouse rests on the tool button or the panel; with
  // dimensions selected it shows and changes them, otherwise it sets the next dimensions.
  const dimPop = $('dimPop'), dimBtn = document.querySelector('#toolbar [data-tool=dim]');
  let dimHover = false, dimHoverTimer = 0;
  function dimHoverOn() { clearTimeout(dimHoverTimer); dimHover = true; refreshDimPop(); }
  function dimHoverOff() { dimHoverTimer = setTimeout(function () { dimHover = false; refreshDimPop(); }, 350); }
  for (const el of [dimBtn, dimPop]) { el.addEventListener('mouseenter', dimHoverOn); el.addEventListener('mouseleave', dimHoverOff); }
  [['auto', 'Auto', 'As many places as needed (at most 3 in m, 2 in cm, 1 in mm)'], ['0', '0', 'No decimal places'],
    ['1', '1', 'One decimal place'], ['2', '2', 'Two decimal places'], ['3', '3', 'Three decimal places']].forEach(function (d) {
    addBtn($('decBtns'), d[1], d[2], d[0], function () { apply({ decimals: d[0] === 'auto' ? null : +d[0] }); });
  });
  function refreshDimPop() {
    dimPop.classList.toggle('open', dimHover);
    if (!dimHover) return;
    const r = dimBtn.getBoundingClientRect();
    dimPop.style.left = r.right + 10 + 'px';
    dimPop.style.top = Math.max(4, Math.min(r.top - 8, window.innerHeight - dimPop.offsetHeight - 4)) + 'px';
    const dims = DT.selected().filter(function (x) { return x.type === 'dim'; });
    const v = dims.length ? dims[0].decimals : DT.style.decimals, auto = !(v >= 0 && v !== null);
    mark($('decBtns'), auto ? 'auto' : v);
    $('decVal').textContent = auto ? 'auto' : v;
    $('decExample').textContent = (dims.length ? 'Selected: ' : 'Example: ') +
      DT.fmt(dims.length ? DT.dimGeom(dims[0]).len : 12345.678 / DT.doc.mmPerUnit, true, auto ? null : v);
  }
  // ---------- revision cloud: size of the bumps, in a panel next to the cloud tool (round 18) ----------
  // Like the dimension panel: shows while the mouse rests on the tool button or the panel; with clouds
  // selected it changes them, otherwise it sets the next clouds. Size in mm on paper, like line widths.
  const cloudPop = $('cloudPop'), cloudBtn = document.querySelector('#toolbar [data-tool=cloud]');
  let cloudHover = false, cloudHoverTimer = 0;
  function cloudHoverOn() { clearTimeout(cloudHoverTimer); cloudHover = true; refreshCloudPop(); }
  function cloudHoverOff() { cloudHoverTimer = setTimeout(function () { cloudHover = false; refreshCloudPop(); }, 350); }
  for (const el of [cloudBtn, cloudPop]) { el.addEventListener('mouseenter', cloudHoverOn); el.addEventListener('mouseleave', cloudHoverOff); }
  [['Small', 'Small bumps'], ['Medium', 'Medium bumps'], ['Large', 'Large bumps']].forEach(function (d, i) {
    const b = DT.BUMPS[i];
    addBtn($('bumpBtns'), svg(cloudIcon(17, 12, [2.6, 4, 6.5][i]), 22) + '<span>' + d[0] + '</span>', d[1] + ' (' + b + ' mm on paper)', b, function () { apply({ bump: b }); });
  });
  function cloudsOf(sel) { return sel.filter(function (x) { return x.type === 'box' && x.kind === 'cloud'; }); }
  function refreshCloudPop() {
    cloudPop.classList.toggle('open', cloudHover);
    if (!cloudHover) return;
    const r = cloudBtn.getBoundingClientRect();
    cloudPop.style.left = r.right + 10 + 'px';
    cloudPop.style.top = Math.max(4, Math.min(r.top - 8, window.innerHeight - cloudPop.offsetHeight - 4)) + 'px';
    const cl = cloudsOf(DT.selected());
    mark($('bumpBtns'), cl.length ? cl[0].bump || DT.BUMP : DT.style.bump);
    $('bumpNote').textContent = cl.length ? 'Changes the selected cloud' + (cl.length > 1 ? 's' : '') : 'For the next clouds';
  }

  // ---------- construction lines: line or cross, delete all, in a panel next to the tool (round 19) ----------
  // Like the dimension panel: shows while the mouse rests on the tool button or the panel. Picking a kind
  // also takes the tool.
  const xlinePop = $('xlinePop'), xlineBtn = document.querySelector('#toolbar [data-tool=xline]');
  let xlineHover = false, xlineHoverTimer = 0;
  function xlineHoverOn() { clearTimeout(xlineHoverTimer); xlineHover = true; refreshXlinePop(); }
  function xlineHoverOff() { xlineHoverTimer = setTimeout(function () { xlineHover = false; refreshXlinePop(); }, 350); }
  for (const el of [xlineBtn, xlinePop]) { el.addEventListener('mouseenter', xlineHoverOn); el.addEventListener('mouseleave', xlineHoverOff); }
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
  const SHADOW_ICON = {
    '': '<rect x="4" y="4" width="12" height="12" rx="1"/>',
    soft: '<defs><filter id="shSoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.3"/></filter></defs><rect x="6" y="6" width="11" height="11" rx="1" fill="currentColor" fill-opacity=".5" stroke="none" filter="url(#shSoft)"/><rect x="3" y="3" width="11" height="11" rx="1" class="ifill"/>',
    hard: '<rect x="6" y="6" width="11" height="11" rx="1" fill="currentColor" fill-opacity=".4" stroke="none"/><rect x="3" y="3" width="11" height="11" rx="1" class="ifill"/>',
    glow: '<defs><filter id="shGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.3"/></filter></defs><rect x="3.5" y="3.5" width="13" height="13" rx="1.5" fill="currentColor" fill-opacity=".95" stroke="none" filter="url(#shGlow)"/><rect x="4.5" y="4.5" width="11" height="11" rx="1" class="ifill"/>'
  };
  $('btnShadow').innerHTML = svg(ICON.shadow, 16) + 'Shadow';
  SHADOWS.forEach(function (k) {
    addBtn($('shadowKindBtns'), svg(SHADOW_ICON[k[0]], 20) + '<span>' + k[1] + '</span>', k[2], k[0], function () { apply({ shadow: k[0] }); });
  });
  buildSwatches($('shadowSw'), 'shadowColor', false);
  ['Small', 'Medium', 'Large'].forEach(function (t, i) {
    addBtn($('shadowDistBtns'), t, t + ' (' + DT.SHADOW_DISTS[i] + ' mm on paper)', DT.SHADOW_DISTS[i], function () { apply({ shadowDist: DT.SHADOW_DISTS[i] }); });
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
    $('shadowColRow').classList.toggle('off', !kind);
    $('shadowDistRow').classList.toggle('off', !kind);
    $('shadowDistHead').textContent = kind === 'glow' ? 'Size of the glow' : 'Distance';
    $('shadowNote').textContent = own.length ? (own.length > 1 ? own.length + ' objects selected' : 'Selected object') : 'For the next shapes';
  }

  // ---------- right-click menu (round 18) ----------
  // On objects: Cut, Copy, Paste, Duplicate, Delete, Shape (other form), Copy style; on empty canvas: Paste,
  // Select all. Each entry shows its key; entries that do not apply are greyed out. Esc or a click
  // outside closes it. tools.js decides when it may open and selects the object under the mouse first.
  const ctxPop = $('ctxPop'), ctxSub = $('ctxSub');
  function closeCtx() { ctxPop.classList.remove('open'); ctxSub.classList.remove('open'); }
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
    [['rect', 'Rectangle'], ['round', 'Rounded rectangle'], ['ellipse', 'Circle / ellipse'], ['triangle', 'Triangle'], ['diamond', 'Diamond'], ['cloud', 'Revision cloud']].forEach(function (k) {
      const b = ctxItem(box, svg(ICON[k[0]], 16) + k[1], '', true, function () {
        for (const x of boxes) if (k[0] === 'cloud' && x.bump == null) x.bump = DT.style.bump;
        apply({ kind: k[0] });
      });
      b.classList.toggle('active', boxes.length > 0 && boxes.every(function (x) { return x.kind === k[0]; }));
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
        if (hit && DT.joinable(hit)) { // round 21: from the end nearer to where it was right-clicked
          const wp = DT.fromScreen(sp), ends = DT.lineEnds(hit), d = function (q) { return Math.hypot(q.x - wp.x, q.y - wp.y); };
          ctxItem(box, 'Continue line', '', !hit.locked, function () { DT.continueLine(hit, d(ends[0]) < d(ends[1]) ? 'start' : 'end'); });
        }
        if (sel.filter(DT.joinable).length > 1) ctxItem(box, 'Join lines', 'J', !sel.some(function (x) { return x.locked; }), function () { DT.joinLines(); });
        if (sel.some(function (x) { return x.type === 'box'; })) ctxItem(box, 'Shape', svg('<path d="M8 5l5 5-5 5"/>', 14), true, null, shapeSub);
        ctxItem(box, 'Copy style', '', any, function () { DT.startBrush(); });
        // Select all, and all objects of the right-clicked object's kind (round 24c, his wish: all rectangles, all texts …,
        // also inside groups and locked ones); the style of a dimension onto all dimensions only when a dimension is
        // selected (round 24b: like `Shape` only for boxes), from the right-clicked one, else the first selected one
        const kind = hit || sel[0], dim = hit && hit.type === 'dim' ? hit : sel.find(function (x) { return x.type === 'dim'; });
        box.appendChild(document.createElement('hr'));
        ctxItem(box, 'Select all', 'Ctrl+A', true, function () { DT.selectAll(); });
        if (kind) ctxItem(box, 'Select all ' + DT.kindOf(kind).name, '', true, function () { DT.selectKind(kind); });
        if (dim) ctxItem(box, 'Apply this style to all dimensions', '', DT.countKind(dim) > 1, function () { DT.styleToKind(dim); });
      } else {
        ctxItem(box, 'Paste', 'Ctrl+V', pasteOk, function () { DT.menuPaste(sp); });
        ctxItem(box, 'Select all', 'Ctrl+A', DT.doc.shapes.some(function (x) { return !DT.isPlan(x); }), function () { DT.selectAll(); });
        if ((DT.doc.xlines || []).length) ctxItem(box, 'Delete all construction lines', 'Shift+X', true, function () { DT.clearXlines(); });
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
  $('btnTextH').innerHTML = svg('<path d="M5.5 8l4.5 4.5L14.5 8"/>', 14);
  for (const f of TEXT_HEIGHTS) {
    addBtn($('textHBtns'), f + '<span>mm</span>', 'Text height ' + f + ' mm', f, function () {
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
  ['geoW', 'geoH', 'geoR', 'geoX', 'geoY', 'geoA', 'widthIn', 'textHIn', 'gridSize'].forEach(function (id) {
    const el = $(id);
    let focusing = false;
    el.addEventListener('mousedown', function () { focusing = document.activeElement !== el; });
    el.addEventListener('mouseup', function (e) { if (focusing) { e.preventDefault(); el.select(); } focusing = false; });
    el.addEventListener('focus', function () { el.select(); el.dataset.fresh = ''; });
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
    return s.type === 'line' ? DT.lineLen(s) : s.type === 'dim' ? lineLen(s) : openPoly(s) ? DT.pathLen(s) : DT.size(s).w;
  }
  function selHeight(s) { return s ? DT.size(s).h : DT.sel.size > 1 ? DT.boundsOf(DT.selected()).h : 0; }
  $('geoW').onchange = function () {
    const s = single(), v = typed(this, selWidth(s), DT.parseLen);
    if (!s && DT.sel.size > 1 && v > 0) scaleSel(v, null);
    if (s && v > 0) {
      if (s.type === 'line' && DT.arcOf(s)) { const k = v / DT.lineLen(s); setLine(s, lineLen(s) * k, lineAng(s)); s.bend *= k; } // arc: L is its length
      else if (s.type === 'line') setLine(s, v, lineAng(s));
      else if (openPoly(s)) { // the whole polyline larger or smaller around its first point, every piece by the same factor
        const k = v / (DT.pathLen(s) || v), n = s.contours[0][0];
        DT.scalePts(s, DT.clone(s), n.x, n.y, k, k);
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
  // corner radius of the selected rectangles (round 17e): more than 0 makes them rounded, 0 makes them sharp
  function cornerBoxes() { return DT.selected().filter(function (x) { return x.type === 'box' && (x.kind === 'rect' || x.kind === 'round'); }); }
  $('geoR').onchange = function () {
    const boxes = cornerBoxes(), v = boxes.length ? typed(this, DT.cornerR(boxes[0]), DT.parseLen) : NaN;
    if (!isNaN(v)) {
      for (const b of boxes) {
        if (v > 0) { b.kind = 'round'; b.radius = v; } else { b.kind = 'rect'; delete b.radius; }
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
    const s = single(), v = s ? typed(this, s.type === 'line' ? lineAng(s) : s.rot || 0, DT.parseAngle) : NaN;
    if (s && !isNaN(v)) { if (s.type === 'line') setLine(s, lineLen(s), v); else s.rot = v; }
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

  // ---------- pictures and plans ----------
  function pictures() { return DT.selected().filter(function (x) { return x.type === 'image'; }); }
  $('btnRealSize').innerHTML = svg(ICON.realsize, 16) + 'Resize';
  // a single PDF plan: only it has a real scale of its own (a picture plan has none)
  function scalablePlan() { const s = single(); return DT.isPdfPlan(s) ? s : null; }
  [['two', 'realsize', 'With two points…', 'On a distance you know, for everything',
    'Click both ends of a distance you know in the selection (a dimension, a scale bar) and type its real length. The selection is enlarged or reduced to fit; the drawing scale stays.',
    function () { DT.startRealSize(); }],
  ['plan', 'planScale', 'Plan scale…', 'Type the scale of the selected PDF plan',
    'Type the scale the selected PDF plan was drawn in (for example 1:500); it is resized around its middle. Also for locked plans.',
    function () { const s = scalablePlan(); if (s) DT.io.planScale(s); }]].forEach(function (m) {
    addBtn($('resizeBtns'), svg(ICON[m[1]], 20) + '<div><b>' + m[2] + '</b><span>' + m[3] + '</span></div>', m[4], m[0], function () {
      $('resizePop').classList.remove('open');
      m[5]();
    });
  });
  popup($('btnRealSize'), $('resizePop'));
  $('btnStraighten').innerHTML = svg(ICON.straighten, 16) + 'Straighten';
  $('btnStraighten').onclick = function () { if (DT.tool === 'straighten') DT.setTool('select'); else DT.startStraighten(); };
  $('btnCrop').innerHTML = svg(ICON.crop, 16) + 'Crop';
  $('btnCrop').onclick = function () { if (DT.tool === 'crop') DT.setTool('select'); else DT.startCrop(single()); };
  $('btnCropReset').onclick = function () { DT.resetCrop(single()); };
  $('btnWhite').innerHTML = svg(ICON.white, 16) + 'White see-through';
  $('btnWhite').onclick = function () { const p = pictures(); apply({ whiteKey: !(p.length && p.every(function (x) { return x.whiteKey; })) }); };
  $('picOpacity').oninput = function () { apply({ opacity: parseFloat(this.value) }, false); };
  $('picOpacity').onchange = function () { apply({ opacity: parseFloat(this.value) }); this.blur(); };

  // ---------- colours of the selected pictures and plans ----------
  const COLORS = [['', 'Original', 'The colours as they are'], ['grey', 'Grey', 'Shades of grey'],
    ['bw', 'Black and white', 'Pure black and white, for scans and line drawings; the slider below sets what turns black'],
    ['invert', 'Invert', 'Light and dark swapped, colours kept: a black AutoCAD background turns white. Then use "White see-through".']];
  function colorPanel(panel, pick, level, levelDone) {
    for (const c of COLORS) addBtn(panel.querySelector('.colorBtns'), c[1], c[2], c[0], function () { pick(c[0]); });
    const r = panel.querySelector('.bwLevel');
    r.oninput = function () { level(parseFloat(r.value)); };
    r.onchange = function () { levelDone(parseFloat(r.value)); r.blur(); };
  }
  function showColorPanel(panel, o) { // o: a picture or a plan
    mark(panel.querySelector('.colorBtns'), (o && o.colors) || '');
    mark(panel.querySelector('.tintRow .sw'), DT.tintOf(o) || 'none');
    panel.querySelector('.bwRow').classList.toggle('off', !(o && o.colors === 'bw'));
    setVal(panel.querySelector('.bwLevel'), DT.bwLevelOf(o));
  }
  $('btnPicColors').innerHTML = svg(ICON.colors, 16) + 'Colours';
  popup($('btnPicColors'), $('picColorPop'));
  // a plan is drawn again for its colours, so for plans the slider takes effect when it is let go
  colorPanel($('picColors'), function (c) { apply({ colors: c }); },
    function (v) { for (const p of pictures()) p.bwLevel = v; DT.refresh(); }, function (v) { apply({ bwLevel: v }); });
  // line colour (round 19): the lines in one colour, on top of the colours above; none = their own colours
  buildSwatches($('picTintSw'), 'tint', true, null, 'The lines in their own colours', true);
  // thinnest line of PDF plans: a plan is drawn again for it, so it takes effect when the slider is let go
  function lineText(i) { return DT.PLAN_LINES[i].toFixed(2) + ' mm'; }
  $('planLineIn').oninput = function () { $('planLineVal').textContent = lineText(+this.value); };
  $('planLineIn').onchange = function () { apply({ lineW: DT.PLAN_LINES[+this.value] }); this.blur(); };
  function showPlanLine(sel) {
    const p = sel.find(DT.isPdfPlan), w = DT.planLineOf(p);
    let i = 0;
    DT.PLAN_LINES.forEach(function (x, j) { if (Math.abs(x - w) < Math.abs(DT.PLAN_LINES[i] - w)) i = j; });
    $('planLineRow').classList.toggle('off', !p);
    if (document.activeElement !== $('planLineIn')) { $('planLineIn').value = i; $('planLineVal').textContent = p ? lineText(i) : ''; }
  }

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
  $('btnHelp').onclick = function () { $('dlgHelp').showModal(); };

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
  $('unitSel').onchange = function () { DT.doc.unit = this.value; this.blur(); DT.commit(); };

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
      if (e.key !== 'Enter' || e.isComposing || !(t.tagName === 'INPUT' || t.tagName === 'SELECT')) return;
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
  function setVal(el, v) { if (document.activeElement !== el) el.value = v; }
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
    const dimNext = !s && DT.tool === 'dim';
    // the value of the first selected object that has k, as it is drawn (round 21b: a missing value showed the style
    // for the next shape, and a line selected first hid the fill of a box selected with it); else the next shape's
    const val = function (k) {
      for (const x of sel) { const v = DT.drawnStyle(x, k); if (v !== undefined) return v; }
      if (s && k === 'fill') return 'none'; // lines and open polylines have no fill
      if (dimNext && k === 'fill') return DT.style.dimFill;
      if (dimNext && k === 'fillOpacity') return DT.style.dimFillOpacity;
      return DT.style[k];
    };

    document.querySelectorAll('#toolbar button').forEach(function (b) { b.classList.toggle('active', b.dataset.tool === DT.tool); });

    for (const pair of [['strokeSw', 'stroke'], ['fillSw', 'fill'], ['textSw', 'textColor']]) {
      const c = String(val(pair[1])).toLowerCase();
      mark($(pair[0]), c);
      if (pair[1] === 'textColor') $('textColorA').style.setProperty('--tc', c); // the bar under A (css: #textColorA::after)
    }
    const txt = sel.find(function (x) { return x.type === 'box' || x.type === 'text' || x.type === 'dim' || (x.type === 'poly' && x.closed); });
    $('textFmtBtns').querySelectorAll('button').forEach(function (b) {
      if (b.classList.contains('fmt')) b.classList.toggle('active', !!(txt ? txt[b.dataset.v] : DT.style[b.dataset.v]));
      else b.classList.toggle('active', b.dataset.v === (txt ? (txt.type === 'dim' ? '' : DT.alignOf(txt)) : DT.style.align));
    });
    // top / middle / bottom only for labels inside shapes
    const vOff = txt ? txt.type !== 'box' && txt.type !== 'poly' : false;
    $('textVBtns').querySelectorAll('button').forEach(function (b) {
      b.disabled = vOff;
      b.classList.toggle('active', !vOff && b.dataset.v === (txt ? DT.valignOf(txt) : (DT.style.valign || 'middle')));
    });
    setVal($('fillOpacity'), val('fillOpacity'));
    mark($('widthBtns'), val('strokeWidth'));
    setVal($('widthIn'), val('strokeWidth'));
    mark($('dashBtns'), val('dash'));
    setVal($('textHIn'), parseFloat(Number(val('textH')).toFixed(2)));
    mark($('textHBtns'), val('textH'));

    const line = sel.find(function (x) { return x.type === 'line' || (x.type === 'poly' && !x.closed); }); // open free shapes have ends too
    $('gEnds').classList.toggle('off', !line);
    refreshFreePop();
    refreshDimPop();
    refreshCloudPop();
    refreshXlinePop();
    refreshShadow(sel);
    mark($('endBtns'), !line ? '' : line.arrowStart && line.arrowEnd ? 'both' : line.arrowEnd ? 'end' : 'none');

    const w = $('geoW'), h = $('geoH'), a = $('geoA'), many = sel.length > 1;
    const locked = sel.some(function (x) { return x.locked; });
    const xs = selXline(); // a selected construction line: only Position (X, Y, angle) applies
    for (const g of ['gGeo', 'gPos', 'gFix']) $(g).classList.toggle('off', !sel.length && !(xs && g === 'gPos'));
    const tp = one ? one.type : '', pointShape = one && DT.isPointShape(one), boxLike = tp === 'box' || tp === 'image' || tp === 'plan';
    w.disabled = !many && (!one || tp === 'text' || tp === 'dim' || tp === 'snap');
    h.disabled = !many && (!boxLike && !pointShape || openPoly(one));
    a.disabled = !one || tp === 'dim' || tp === 'snap' || pointShape;
    if (locked) w.disabled = h.disabled = a.disabled = true;
    if (xs) a.disabled = false;
    const corners = cornerBoxes(), r = $('geoR');
    r.disabled = !corners.length || corners.some(function (x) { return x.locked; });
    if (corners.length) setVal(r, DT.fmt(DT.cornerR(corners[0]), false)); else r.value = '';
    $('geoWLabel').textContent = tp === 'line' || tp === 'dim' || openPoly(one) ? 'L' : 'W';
    $('btnLock').disabled = !lockables(sel).length;
    $('btnLock').classList.toggle('active', many ? allLocked(sel) : !!(one && (boxLike || pointShape) && one.lockAspect));
    $('btnRealSize').classList.toggle('active', DT.tool === 'realsize');
    $('btnStraighten').disabled = !sel.length;
    $('btnStraighten').classList.toggle('active', DT.tool === 'straighten');
    // X and Y of the selection from the zero point (Y up); locked objects do not move, so all locked = no typing
    const ref = DT.points.ref() || (sel.length ? DT.refPoint(sel) : xs), xy = ref && DT.coordOf(ref); // Edit points: the selected points
    $('geoX').disabled = $('geoY').disabled = !xs && (!sel.length || sel.every(function (x) { return x.locked; }));
    if (xy) { setVal($('geoX'), DT.fmt(xy.x, false)); setVal($('geoY'), DT.fmt(xy.y, false)); }
    else $('geoX').value = $('geoY').value = '';
    // Resize menu: two points not for locked objects; Plan scale for one PDF plan, also when locked
    const planOk = !!scalablePlan();
    $('btnRealSize').disabled = locked && !planOk;
    $('resizeBtns').querySelector('[data-v=two]').disabled = locked;
    $('resizeBtns').querySelector('[data-v=plan]').disabled = !planOk;
    if (!sel.length) $('resizePop').classList.remove('open');

    const pics = sel.filter(DT.isPic), images = pics.filter(function (x) { return x.type === 'image'; });
    $('gPic').classList.toggle('off', !pics.length); // always there, so nothing else moves when a picture is selected
    for (const id of ['btnCrop', 'btnCropReset', 'btnWhite', 'btnPicColors', 'picOpacity']) $(id).disabled = !pics.length;
    if (pics.length) {
      $('btnCrop').disabled = !(one && DT.isPic(one)) || locked;
      $('btnCrop').classList.toggle('active', DT.tool === 'crop');
      $('btnCropReset').disabled = !(one && DT.isPic(one) && DT.isCropped(one));
      $('btnWhite').disabled = !images.length; // a plan is a white page
      $('btnWhite').classList.toggle('active', images.length > 0 && images.every(function (x) { return x.whiteKey; }));
      setVal($('picOpacity'), pics[0].opacity == null ? 1 : pics[0].opacity);
      $('btnPicColors').classList.toggle('active', pics.some(function (x) { return x.colors || DT.tintOf(x); }));
      showColorPanel($('picColors'), pics[0]);
      showPlanLine(pics);
    } else $('picColorPop').classList.remove('open');
    const cutBtn = document.querySelector('#toolbar [data-tool=bgcut]');
    cutBtn.disabled = !DT.hasPlans();
    document.querySelectorAll('.unitLen').forEach(function (u) { u.textContent = DT.doc.unit; });
    if (many) { // size of everything selected together
      const b = DT.boundsOf(sel);
      setVal(w, DT.fmt(b.w, false)); setVal(h, DT.fmt(b.h, false)); a.value = '';
    } else if (!one) { w.value = h.value = a.value = ''; if (xs) setVal(a, parseFloat(xlineAng(xs).toFixed(2))); }
    else if (tp === 'line' || tp === 'dim') {
      setVal(w, DT.fmt(tp === 'line' ? DT.lineLen(one) : lineLen(one), false)); h.value = ''; // an arc: its length
      if (tp === 'dim') a.value = ''; else setVal(a, parseFloat(lineAng(one).toFixed(1)));
    } else if (tp === 'snap') { w.value = h.value = a.value = ''; // a snap point: only X and Y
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
    setVal($('unitSel'), DT.doc.unit);
    if (DT.tabs) DT.tabs.render();
    document.title = DT.fileName + (DT.dirty ? ' * ' : ' ') + '– Drafting Tool';
    $('btnBrush').classList.toggle('active', DT.tool === 'brush');

    const units = DT.units(sel).length, closed = sel.filter(DT.isClosed).length;
    $('btnGroup').disabled = units < 2;
    $('btnArray').disabled = !sel.length || DT.tool === 'array';
    $('btnArray').classList.toggle('active', DT.tool === 'array');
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

    $('hint').textContent = (repeatNote ? repeatNote + '   ' : '') + (HINTS[DT.tool === 'xline' && DT.xlineKind === 'cross' ? 'xcross' : DT.tool === 'array' && DT.array.picking() ? 'arraypick' : DT.tool] || 'Click one corner and then the opposite corner, or drag from one to the other. Hold Shift for a square or circle.');
    let info = '';
    const arc = one && one.type === 'line' && DT.arcOf(one);
    if (arc) info = 'Arc length ' + DT.fmt(arc.len) + ', radius ' + DT.fmt(arc.r) + ', ends ' + DT.fmt(lineLen(one)) + ' apart';
    else if (one && one.type === 'line') info = 'Length ' + DT.fmt(lineLen(one));
    else if (one && one.type === 'dim') info = 'Dimension ' + DT.fmt(lineLen(one), true, one.decimals);
    else if (one && tp === 'poly') { // round 21: the length along it, its segments; the one under the mouse
      const n = DT.segCount(one), z = DT.size(one), piece = DT.hoverPiece();
      info = (one.closed ? 'Outline ' : 'Polyline, length ') + DT.fmt(DT.pathLen(one)) + ', ' + n + (n === 1 ? ' segment' : ' segments') +
        (piece ? ' (this one ' + DT.fmt(DT.segLen(piece)) + ')' : '') + (one.closed ? ', ' + DT.fmt(z.w, false) + ' × ' + DT.fmt(z.h) : '');
    }
    else if (one && tp === 'snap') info = 'Snap point' + (one.name ? ' "' + one.name + '"' : '') + (one.arr === -1 ? ' at the centre of the array' : '') + '. Double-click: name.';
    else if (one && tp === 'free' && !one.closed) { const z = DT.size(one); info = 'Length ' + DT.fmt(DT.pathLen(one)) + ', ' + DT.fmt(z.w, false) + ' × ' + DT.fmt(z.h); }
    else if (one) { const z = DT.size(one); info = (tp === 'image' ? 'Picture ' : tp === 'plan' ? 'Plan ' : '') + DT.fmt(z.w, false) + ' × ' + DT.fmt(z.h); }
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
    if (DT.tool === 'pline' && !me) info = DT.plineInfo();
    if (xs && !me) info = 'Construction line, ' + parseFloat(xlineAng(xs).toFixed(2)) + '°. Move it with X and Y or the arrow keys; Delete removes it.';
    $('selInfo').textContent = info;
  }

  // mouse position in the bottom bar, from the zero point, Y up
  DT.canvas.addEventListener('pointermove', function (e) {
    const r = DT.canvas.getBoundingClientRect(), c = DT.coordOf(DT.fromScreen({ x: e.clientX - r.left, y: e.clientY - r.top }));
    $('mousePos').textContent = 'X ' + DT.fmt(c.x, false) + '   Y ' + DT.fmt(c.y);
  });
  DT.canvas.addEventListener('pointerleave', function () { $('mousePos').textContent = ''; });

  // thin lines between the groups of the style bar, but not at the start of a row (the rows wrap with
  // the window width, so this is worked out after every change of the layout and of the window size;
  // a mark changes the width of its group, so it is worked out again until nothing changes, round 18b:
  // after the window got wider, old marks hid lines in the middle of a row)
  function markRowStarts() {
    const gs = document.querySelectorAll('#stylebar > .grp');
    for (let pass = 0; pass < 4; pass++) {
      let top = -1e9, changed = false;
      gs.forEach(function (g) {
        const t = g.offsetTop, start = t > top + 8;
        if (g.classList.contains('rowStart') !== start) { g.classList.toggle('rowStart', start); changed = true; }
        top = Math.max(top, t);
      });
      if (!changed) break;
    }
  }
  new ResizeObserver(markRowStarts).observe($('stylebar'));
  window.addEventListener('resize', markRowStarts);
  markRowStarts();

  DT.ui = { refresh: refresh, askCalibration: askCalibration, askRealSize: askRealSize, scaleDialog: scaleDialog, openDialog: openDialog, contextMenu: contextMenu, menu: menu, nameSnap: nameSnap };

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
  const REPEAT_TOOLS = { rect: 'Rectangle', round: 'Rounded rectangle', ellipse: 'Circle / ellipse', triangle: 'Triangle', diamond: 'Diamond',
    cloud: 'Revision cloud', line: 'Line', pline: 'Polyline', arrow: 'Arrow', arc: 'Bent line', free: 'Freehand line', text: 'Text',
    dim: 'Dimension', measure: 'Measure', snappt: 'Snap point', node: 'Edit points', bgcut: 'Cut out of a plan' };
  const setTool0 = DT.setTool;
  DT.setTool = function (t) {
    setTool0(t);
    if (REPEAT_TOOLS[t]) remember(REPEAT_TOOLS[t], function () { DT.setTool(t); });
    else if (t === 'xline') { const k = DT.xlineKind; remember(k === 'cross' ? 'Construction cross' : 'Construction line', function () { DT.setXlineKind(k); }); }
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
  repeatable('startStraighten', 'Straighten');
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
      return note(t === 'pline' ? 'Polyline finished.' : t === 'node' ? 'Edit points finished.' : 'Cropping finished.');
    }
    if (DT.midAction() || ['brush', 'realsize', 'straighten', 'origin', 'calibrate', 'exwin'].indexOf(DT.tool) >= 0) return; // halfway through something: Space waits
    if (!last) return note('Space: nothing to repeat yet.');
    const l = last;
    l.run();
    note('Repeat: ' + l.name);
  }

  const TOOL_KEYS = { e: 'node', v: 'select', h: 'pan', r: 'rect', c: 'ellipse', o: 'ellipse', k: 'cloud', l: 'line', a: 'arrow', b: 'arc', t: 'text', m: 'measure', p: 'free', d: 'dim', x: 'xline', s: 'snappt' };
  window.addEventListener('keydown', function (e) {
    if (document.querySelector('dialog[open]')) return;
    if (ctxPop.classList.contains('open')) { // the right-click menu: Esc closes only the menu, other keys close it and work as usual
      closeCtx();
      if (e.key === 'Escape') { e.preventDefault(); return; }
    }
    const t = e.target, k = e.key.length === 1 ? e.key.toLowerCase() : e.key, ctrl = e.ctrlKey || e.metaKey;
    if (t.tagName === 'TEXTAREA') return;
    if (t.tagName === 'SELECT' || (t.tagName === 'INPUT' && t.type === 'text')) {
      if (k === 'Enter' || k === 'Escape') t.blur();
      return;
    }
    if (DT.array.active() && DT.array.key(e)) return; // the array panel is open (round 22): Enter, Esc; the view still moves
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
      if (!DT.spaceDown) { DT.spaceDown = true; DT.canvas.style.cursor = 'grab'; spaceAt = performance.now(); spaceUsed = e.repeat; }
    } else if (e.shiftKey && (k === 'h' || k === 'v')) DT.mirror(k === 'h');
    else if (e.shiftKey && k === 'x') DT.clearXlines();
    else if (e.shiftKey && k === 'a') DT.array.start(); // array (round 22): A for arrow, Shift+A for an array of the selection
    else if (e.shiftKey && k === 'l') DT.setTool('pline'); // polyline (round 21): L for line, Shift+L for a line of several pieces
    else if (k === 'j') DT.joinLines(); // like AutoCAD's J (JOIN)
    else if (TOOL_KEYS[k]) DT.setTool(TOOL_KEYS[k]);
    else if (k === 'f') DT.fit();
    else if ((k === 'Delete' || k === 'Backspace') && DT.pline.active()) DT.pline.back(); // the last point of the polyline back
    else if (k === 'Delete' || k === 'Backspace') DT.deleteSel();
    else if (k === 'Escape') { // cancels "Resize", "Straighten", "Set zero point" and ends cropping with the selection kept
      closePops();
      const keep = ['realsize', 'straighten', 'origin', 'crop', 'dim', 'node', 'pline', 'snappt', 'exwin'].indexOf(DT.tool) >= 0; // dim: the dimension just drawn stays selected; pline: the polyline just finished; snappt: the point just placed (round 23)
      DT.setTool('select');
      if (!keep) DT.sel = new Set();
      DT.refresh();
    } else if (k === 'Enter' && (DT.tool === 'crop' || DT.tool === 'node' || DT.tool === 'pline')) DT.setTool('select'); // ends cropping, Edit points and a polyline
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
      DT.canvas.style.cursor = DT.tool === 'pan' ? 'grab' : DT.tool === 'select' ? 'default' : 'crosshair';
      e.preventDefault();
      if (!spaceUsed && performance.now() - spaceAt < 600) spaceTap(); // a short tap: repeat (round 23)
    }
  });
  window.addEventListener('beforeunload', function (e) {
    if (DT.tabs.anyDirty()) { e.preventDefault(); e.returnValue = ''; }
  });
})();
