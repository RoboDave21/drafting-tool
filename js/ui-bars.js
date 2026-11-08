'use strict';
/*
 * ui-bars.js - building the bars: the left toolbar (TOOLS, the hints of the bottom bar HINTS), the style bar (widths,
 * dashes, ends, the Text menu, Arrange, Modify, Resize, Snap / Grid / Axes / zero point, Shadow, Hatch, the text
 * heights, Copy style) and the top bar (files, undo, the light or dark mode, the unit).
 */
(function () {
  const DT = window.DT, U = DT.uiShared;
  // from the ui files before this one
  const $ = U.$, ICON = U.ICON, PALETTES = U.PALETTES, TOOL_ICON = U.TOOL_ICON, addBtn = U.addBtn, apply = U.apply,
    buildSwatches = U.buildSwatches, mark = U.mark, popup = U.popup, rowOff = U.rowOff, svg = U.svg;
  // from the ui files after this one, looked up when called
  function opacityTyped() { return U.opacityTyped.apply(this, arguments); }
  function setVal() { return U.setVal.apply(this, arguments); }
  function single() { return U.single.apply(this, arguments); }
  function typed() { return U.typed.apply(this, arguments); }

  // Round 84 (agreed with David): the left toolbar holds only tools that make something on the canvas (docs/design/guidelines.md,
  // "Which bar"). Measure went to the top bar, Cut out of a plan to the Image / PDF group, the snap point into the Helpers
  // panel of the construction line button; pipe and conveyor are the last two of the lines.
  const TOOLS = [
    ['select', 'Select and move', 'v'], ['node', 'Edit points: move, add and remove the corners and points of a shape or line; double-click a point for a curve', 'e'], ['pan', 'Move the view (or hold Space)', 'h'], null,
    ['rect', 'Rectangle or rounded rectangle. Rest the mouse here to choose', 'r'], ['ellipse', 'Circle or oval. Rest the mouse here to choose', 'c'],
    ['triangle', 'Triangle, right-angled triangle, diamond, pentagon, hexagon or octagon. Rest the mouse here to choose', ''], ['cloud', 'Revision cloud', 'k'], null,
    ['line', 'Line', 'l'], ['pline', 'Polyline: one line of several pieces, for pipe runs. Click point after point; Enter, double-click or right-click finishes it', ''],
    ['arrow', 'Arrow', 'a'], ['arc', 'Bent line / bow', 'b'], ['free', 'Freehand line', 'p'],
    ['pipe', 'Pipe: click the corners of the centre line, the bends come by themselves. Rest the mouse here for size (DN), bends and label', 'i'],
    ['conv', 'Conveyor: click the start, then the end. Rest the mouse here for belt or screw, plan or side view, the width and the arrows', 'u'], null,
    ['text', 'Text', 't'], ['call', 'Callout: a position number or a note with a leader. Click the object, then where the text goes. Rest the mouse here for the style', 'n'],
    ['dim', 'Dimension', 'd'], null, // round 90 (his wish): text, callouts and dimensions are one group, the Helpers their own
    ['xline', 'Helpers: construction line, cross or snap point. Rest the mouse here to choose, and to delete all construction lines', 'x'] // round 84: the Helpers button (ui-panels.js), it shows the helper chosen last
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
    arc2: 'Move the mouse to bend the line, or type the radius (a minus sign: the other side; Backspace gives the mouse back). Enter or a click places it. Esc: cancel.', // round 80
    bendtype: 'Move the mouse to bend the line, or type the radius (a minus sign: the other side; Backspace gives the mouse back). Enter or a click places it. Esc: as before.', // round 80: after a click on the middle dot
    conv: 'Conveyor: click the start, then the end (or drag). After the first click type the length (Tab: the angle) and Enter. Shift: 15° steps, Alt: no snapping. Belt or screw, view, width, arrows: rest the mouse on the Conveyor button.',
    free: 'Hold the mouse button and draw. End where you started to get a closed shape that can be filled.',
    freecont: 'Continue the freehand line: hold the mouse button and draw on; it goes on from its end. End on its other end to close it. Esc: cancel.', // round 80
    dim: 'Click the first point and the second point (or drag between them), then move the mouse to place the dimension line and click. Shift: 15\u00b0 steps.',
    measure: 'Drag from one point to another, or click both points. Hold Shift for 15\u00b0 steps. The measurement is not part of the drawing.',
    calibrate: 'Click the first end of a distance you know, then the second end.',
    brush: 'Click the object that should get this style. Esc: cancel.',
    brushpick: 'Click the object whose style you want to copy. Esc: cancel.', // round 38: Copy style with nothing selected
    realsize: 'Click both ends of a distance whose real length you know. You can zoom and move the view in between. Shift: 15° steps, Alt: no snapping, Esc: cancel.',
    realsize2: 'Click the other end of the distance. Shift: 15° steps, Alt: no snapping, Esc: cancel.', // round 80, step by step
    realsize3: 'Type the real length of this distance: 12, 12.5 m, 1250 cm (Backspace corrects). The selection follows as you type; Enter or a click applies it. Esc: cancel.',
    scalef: 'Resize by a factor: click the point that stays put (it snaps), or press Enter for the middle of the selection. You can zoom and move the view in between. Alt: no snapping, Esc: cancel.', // round 60
    scalef2: 'Type the factor: 2 = double, 0.5 = half, 150 % (Backspace corrects). The selection follows as you type; Enter or a click applies it. Esc: cancel.',
    rotref: 'Rotate by reference: click the turning point (it snaps). You can zoom and move the view in between. Esc: cancel.', // round 59, step by step
    rotref1: 'Rotate by reference: click the reference point, the point that should turn (for example the end of a wall). Shift: 15° steps, Alt: no snapping, Esc: cancel.',
    rotref2: 'Move the mouse: the selection turns with it; click where the reference should point. Guides: horizontal, vertical, straight on, 90°; corners and ends of other objects snap. Shift: 15° steps, Alt: free, type an angle (counter-clockwise) and Enter. Esc: cancel.',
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
  // round 58 (his real drawings: A0 at 1:400, labels about 1.5 mm, hairlines): the five width buttons from 0.1 mm (were 0.25 to
  // 3 mm; any other width is typed), the text heights from 0.7 mm (ISO 3098 and 1.0 / 1.2; were 1 to 20 mm)
  // round 90 (his wish): the widths 0.25 / 0.5 / 1 / 2 / 4 mm (0.1 mm is typed), the text heights up to 24 mm
  const WIDTHS = [0.25, 0.5, 1, 2, 4];
  const TEXT_HEIGHTS = [0.7, 1, 1.2, 1.4, 1.8, 2.5, 3.5, 5, 7, 10, 14, 20, 24]; // mm, the height of a capital letter

  // ---------- build the bars ----------
  const toolbar = $('toolbar');
  for (const t of TOOLS) {
    if (!t) { toolbar.appendChild(document.createElement('hr')); continue; }
    const b = document.createElement('button');
    b.dataset.tool = t[0]; b.title = t[1]; b.innerHTML = TOOL_ICON[t[0]] ? svg(TOOL_ICON[t[0]], 20, 20) : svg(ICON[t[0]]);
    b.onclick = function () { DT.setTool(b.dataset.tool); }; // the Rectangle and polygon buttons change their tool (round 34)
    toolbar.appendChild(b);
  }
  // round 75 (his finding: the sizes he likes are constant in the plant): Auto in front of the widths, one choice of the switch
  // round 87b (his wish: a narrower bar): the letter A instead of the word Auto; its tip says Auto
  addBtn($('widthBtns'), 'A', 'Auto: the line has the same width in the plant at every scale, 0.2 m unless set otherwise (Scale button, "Auto sizes in the plant"; 0.2 m is 0.5 mm on paper at 1:400, 2 mm at 1:100). Pipes and conveyors: the width follows their size. A width clicked, typed or stepped turns Auto off; click here to turn it on again.', 'auto', function () { apply({ autoW: true }); });
  WIDTHS.forEach(function (w) { // round 47: the sample is a bar the browser centres on whole screen pixels (css .wline)
    addBtn($('widthBtns'), '<span class="wline"></span>', w + ' mm', w, function () { apply({ strokeWidth: w, autoW: false }); });
  });
  // Round 87b (his report: the 0.5 mm sample not in the middle of its pill): a pill is an even number of screen pixels high
  // at 100 / 125 / 150 % (20 / 24 / 30), so a sample sits exactly in its middle only when it is an even number of screen
  // pixels thick. The samples (1, 2, 4, 6, 8 CSS px; until round 87 1, 2, 3, 4, 6) are made in screen pixels: each the
  // nearest thickness with the pill's parity, each thicker than the one before. His choice (2026-11-08): the thinnest stays
  // a hairline of 1 screen px at 100 % (half a pixel low, guidelines rule 7); 2 px at 125 / 150 %, as before.
  // Round 90: the same five samples, now for 0.25 / 0.5 / 1 / 2 / 4 mm (the thinnest, 0.25 mm, is the hairline).
  function sizeWidthSamples() {
    const d = window.devicePixelRatio || 1, pill = Math.round(24 * d) - 2 * Math.round(2 * d);
    let prev = 0;
    $('widthBtns').querySelectorAll('.wline').forEach(function (s, i) {
      const t = [1, 2, 4, 6, 8][i] * d;
      let n = i === 0 && d < 1.2 ? 1 : Math.max(1, Math.round(t));
      if (!(i === 0 && d < 1.2) && (pill - n) % 2) n = n + 1 - t <= t - (n - 1) || n - 1 <= prev ? n + 1 : n - 1; // the nearer of the two with the pill's parity (a tie: the thicker)
      while (n <= prev) n += 2;
      prev = n;
      s.style.height = n / d + 'px';
    });
  }
  sizeWidthSamples();
  window.addEventListener('dt-scale', sizeWidthSamples);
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
  [['btnToFront', 'toFront', 'order', true], ['btnForward', 'forward', 'orderStep', true], ['btnBackward', 'backward', 'orderStep', false],
    ['btnToBack', 'toBack', 'order', false], ['btnMirrorH', 'mirrorH', 'mirror', true], ['btnMirrorV', 'mirrorV', 'mirror', false]].forEach(function (b) {
    $(b[0]).innerHTML = svg(ICON[b[1]], 16);
    $(b[0]).onclick = function () { DT[b[2]](b[3]); };
    DT.preview.attach($(b[0]), b[2], b[3]); // round 79: the result shows while the mouse rests on it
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
    // round 83b (his wish): no tip, the entry shows its text already
    DT.preview.attach(addBtn($('combineBtns'), svg(ICON[c[0]], 20) + '<div><b>' + c[1] + '</b><span>' + c[2] + '</span></div>', '', c[0], function () {
      $('combinePop').classList.remove('open');
      DT.combine(c[0]);
    }), 'combine', c[0]);
  });
  $('combineBtns').appendChild(document.createElement('hr'));
  DT.preview.attach(addBtn($('combineBtns'), svg(ICON.join, 20) + '<div><b>Join lines</b><span>Make one line of lines whose ends touch (J)</span></div>', '', 'join', function () {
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
  // round 84: Measure in the top bar (a tool that makes nothing); a second click goes back to Select, like the zero point
  $('btnMeasure').innerHTML = svg(ICON.measure, 16) + 'Measure';
  $('btnMeasure').onclick = function () { DT.setTool(DT.tool === 'measure' ? 'select' : 'measure'); };
  // round 84: Cut out of a plan in the Image / PDF group
  $('btnPlanCut').innerHTML = svg(ICON.bgcut, 16) + 'Cut out';
  $('btnPlanCut').onclick = function () { DT.setTool(DT.tool === 'bgcut' ? 'select' : 'bgcut'); };
  $('gridSize').onchange = function () { // typing a spacing also shows the grid
    const v = DT.parseLen(this.value);
    if (v > 0) { DT.doc.grid.size = v * DT.doc.mmPerUnit; DT.doc.grid.show = true; DT.dirty = true; }
    DT.refresh();
  };
  // "For the next ..." in the Shadow menu: which tool's memory a change with nothing selected goes to (round 33)
  const STYLE_NAMES = { rect: 'rectangles and rounded rectangles', ellipse: 'circles and ovals', triangle: 'triangles, diamonds and polygons',
    cloud: 'revision clouds', line: 'lines', pline: 'polylines', pipe: 'pipes', conv: 'conveyors', arrow: 'arrows', arc: 'bent lines', free: 'freehand lines', text: 'texts', dim: 'dimensions', call: 'callouts' };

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
  // the last own colour: kept in the drawing since round 77 (core.js DT.toolChoices, quietly: it follows what is shown)
  addBtn($('hatchColBtns'), 'Like the line', "The hatch has the colour of the shape's line", '', function () { apply({ hatchColor: '' }); });
  addBtn($('hatchColBtns'), 'Own colour', 'The hatch in its own colour: pick it below', 'own', function () {
    const s = hatchables()[0], now = s ? DT.drawnStyle(s, 'hatchColor') : DT.style.hatchColor;
    if (now) return;
    const last = DT.choice('hatchColor');
    apply({ hatchColor: /^#[0-9a-f]{6}$/.test(last) ? last : PALETTES.shape.cur[0] });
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
    if (v > 0) apply({ hatchWidth: Math.min(DT.HATCH_WIDTH[1], Math.max(DT.HATCH_WIDTH[0], DT.hatchWidthRound(v))), hatchAuto: false }); else DT.refresh(); // round 76: 0.025 stays 0.025
  };
  // round 53d, his wish: Auto like the pipe's Auto width (on for new hatches); round 76: it follows the drawing scale
  const HATCH_AUTO_TIP = 'Auto: the line width follows the drawing scale: 0.1 mm at 1:100, 0.05 mm at 1:200, 0.025 mm at 1:400, 0.01 mm at 1:1000, at most 0.18 mm. A width typed or stepped turns it off; click here to turn it on again.';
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
    if (/^#[0-9a-f]{6}$/.test(col)) DT.setChoice('hatchColor', col, true);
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
    setVal($('hatchWidth'), String(DT.hatchWidthRound(Number(auto ? DT.hatchAutoWidth(ws) : v('hatchWidth') || DT.HATCH_STD.hatchWidth)))); // round 76: 3 decimals when needed
    $('hatchNote').textContent = own.length ? (own.length > 1 ? own.length + ' objects selected' : 'Selected object') : memOk ? 'For the next ' + STYLE_NAMES[DT.styleTool()] : '';
  }

  // common text heights: a small list of our own under the chevron (the browser's own dropdown did not fit the look)
  $('btnTextH').innerHTML = svg('<path d="M4 5.5l3 3 3-3"/>', 14, 14);
  // round 75: Auto at the top (1.4 m high in the plant; round 89: the drawing's own size), showing the height it gives in this drawing (ui-refresh.js)
  addBtn($('textHBtns'), 'Auto', 'Auto: the text has the same height in the plant at every scale (the capital), 1.4 m unless set otherwise (Scale button, "Auto sizes in the plant"; 1.4 m is 3.5 mm on paper at 1:400, 14 mm at 1:100). A height chosen, typed or stepped turns Auto off.', 'auto', function () {
    $('textHPop').classList.remove('open');
    apply({ textAuto: true });
  }).classList.add('auto');
  for (const f of TEXT_HEIGHTS) {
    const t = f === 1 ? '1.0' : String(f); // round 58: 1.0 like the list he agreed
    addBtn($('textHBtns'), t + '<span>mm</span>', 'Text height ' + t + ' mm', f, function () {
      $('textHPop').classList.remove('open');
      apply({ textH: f, textAuto: false });
    });
  }
  popup($('btnTextH'), $('textHPop'), $('textHIn').closest('.fld'));
  $('textHIn').onchange = function () {
    const v = DT.parseNum(this.value);
    if (v > 0) apply({ textH: Math.min(150, Math.max(0.3, v)), textAuto: false }); else DT.refresh();
  };
  $('btnRealSize').innerHTML = svg(ICON.realsize, 16); // round 59: the icon only, in the Modify group
  // a single PDF page, as a plan or an object (round 81): only it has a real scale of its own (a picture has none)
  function scalablePlan() { const s = single(); return DT.isPdfPlan(s) ? s : null; }
  [['two', 'realsize', 'With two points…', 'On a distance you know, for everything',
    'Click both ends of a distance you know in the selection (a dimension, a scale bar), then type its real length (12, 12.5 m, 1250 cm). The selection follows as you type; Enter applies it. Not for locked objects; the drawing scale stays.', // round 80: typed at the mouse
    function () { DT.startRealSize(); }],
  ['fac', 'scalef', 'By a factor…', 'Type 2 for double, 0.5 for half',
    'Click the point that stays put (or press Enter for the middle), then type the factor: 2 = double, 0.5 = half, 150 %. The selection follows as you type; Enter applies it. Not for locked objects; the drawing scale stays.',
    function () { DT.startScaleFactor(); }],
  ['plan', 'planScale', 'Plan scale…', 'Type the scale of the selected PDF page',
    'Type the scale the selected PDF page (a plan or an object) was drawn in (for example 1:500); it is resized around its middle. Also for locked plans.',
    function () { const s = scalablePlan(); if (s) DT.io.planScale(s); }]].forEach(function (m) {
    addBtn($('resizeBtns'), svg(ICON[m[1]], 20) + '<div><b>' + m[2] + '</b><span>' + m[3] + '</span></div>', m[4], m[0], function () {
      $('resizePop').classList.remove('open');
      m[5]();
    });
  });
  popup($('btnRealSize'), $('resizePop'));
  $('btnRotRef').innerHTML = svg(ICON.rotref, 16); // round 59: replaces Straighten, the icon only
  $('btnRotRef').onclick = function () { if (DT.tool === 'rotref') DT.setTool('select'); else DT.startRotRef(); };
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
    DT.motion.pause(function () { document.documentElement.dataset.theme = t; }); // round 87: every colour at once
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

  // for the other ui files
  Object.assign(U, { GRIP_HINT: GRIP_HINT, HINTS: HINTS, TEXT_HEIGHTS: TEXT_HEIGHTS, hasText: hasText,
    refreshHatch: refreshHatch, refreshShadow: refreshShadow, scalablePlan: scalablePlan, textOn: textOn,
    textOwner: textOwner, toolbar: toolbar });
})();
