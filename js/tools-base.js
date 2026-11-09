'use strict';
/*
 * tools-base.js - what every part of the mouse tools (tools.js and the tools-*.js files of single tools) shares: the
 * tool state S, the pointer position, picking shapes and construction lines, snapping (snapPt, snapAngle, snapDraw), the
 * direction guides while drawing, the size label, making a shape, circle, dimension, freehand line or polyline, a bent
 * line's bend. Loads after tools-guides.js and before tools-textedit.js (round 93, step B0); the later files take these
 * names from DT.toolsShared.
 */
(function () {
  const DT = window.DT;
  const canvas = DT.canvas;
  const T = DT.toolsShared; // from tools-pointers.js, tools-style-keys.js and tools-guides.js (round 73)
  const guideSet = T.guideSet, piecesAt = T.piecesAt, withShadow = T.withShadow;
  function plLast() { return T.plLast.apply(this, arguments); } // in tools-pline.js

  // The tool state every part of the mouse tools shares (round 93): one object, so the parts can live in their own files.
  const S = T.S = {
    drag: null, // what the current mouse drag is doing
    calibA: null, // first calibration point
    realA: null, // first point of "Resize"
    rotJob: null, // "Rotate by reference" (round 59): { a: turning point, r: reference point, origs, ids, deg, ... }
    facJob: null, facMouse: null, // "Resize by a factor" (round 60): { a: the point that stays put, origs, doc, sp: the mouse, k, b0 }; the mouse before it
    // round 80: Resize with two points uses facJob too, with dist (the measured distance) and b (its second point)
    bendJob: null, // round 80: the middle of a selected bent line follows the mouse after a click on it: { id, o: the line before, doc, sp }
    freeCont: null, // round 80: a freehand line continued from an end: { id, which: 'start' | 'end' }
    measA: null, // first point of a running measurement
    dimJob: null, // dimension or bent line being placed: stage 1 = second point, stage 2 = position of the line / the bend (arc: true)
    brushStyle: null, // style picked up by "Copy style"
    xA: null, // first point of a construction line being placed
    drawA: null, // first corner (or end) of a shape or line placed with a click: the next click finishes it (round 19b)
    callA: null, // the tip of a callout being placed (round 64): the next click places its text
    callNew: null, // the id of the callout just placed, while its text is typed (round 64)
    winA: null, winJob: null, // the export window (round 24): its first corner, and what gets the finished window
    // polyline being drawn (round 21): { nodes: its points so far, src: id of the line it continues (null: a new
    // one), poly: that line as a free shape, back: continued from its start, base: how many points it had,
    // rubber: the mouse point the next piece goes to, closed: ended on its first point }
    pl: null,
    rdHover: null // the corner radius dots: id of the rectangle under the mouse
  };
  DT.spaceDown = false;
  // construction lines (round 19): 'line' = through two clicked points, 'cross' = one click, a horizontal
  // and a vertical line; kept in the drawing since round 77 (core.js DT.toolChoices)
  Object.defineProperty(DT, 'xlineKind', { enumerable: true, get: function () { return DT.choice('xline'); } });
  DT.setXlineKind = function (k) {
    DT.setChoice('xline', k === 'cross' ? 'cross' : 'line');
    DT.setTool('xline');
  };
  // the ellipse tool (round 30, his wish: circles were hard to draw): 'circle' = from the centre, one size (the diameter);
  // 'oval' = corner to corner as before; kept in the drawing since round 77
  Object.defineProperty(DT, 'ellipseMode', { enumerable: true, get: function () { return DT.choice('ellipse'); } });
  DT.setEllipseMode = function (k) {
    DT.setChoice('ellipse', k === 'oval' ? 'oval' : 'circle');
    DT.setTool('ellipse');
  };
  function circleTool() { return DT.tool === 'ellipse' && DT.ellipseMode === 'circle'; }

  function pos(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  // A click or a drag (round 101, his report: a slip of the mouse while clicking drew by drag): a press shorter than
  // DT.CLICK_MS counts as a click, however far the mouse moved; only a longer press that moved more than px screen px is
  // a drag. Every tool placed with two clicks or a drag asks this when the button comes up (tune the time here).
  DT.CLICK_MS = 250;
  let pressT = 0; // when the mouse button went down on the canvas
  canvas.addEventListener('pointerdown', function () { pressT = performance.now(); }, true);
  function isDrag(d, sp, px) { return performance.now() - pressT >= DT.CLICK_MS && Math.hypot(sp.x - d.sp.x, sp.y - d.sp.y) > px; }
  function pick(wp) {
    const tol = 5 / DT.view.zoom, sh = DT.doc.shapes;
    for (let i = sh.length - 1; i >= 0; i--) if (DT.hit(sh[i], wp, tol)) return sh[i];
    return null;
  }
  // the construction line under the mouse (a click on a shape goes to the shape, on a plan to the line)
  function pickX(wp) {
    const tol = 5 / DT.view.zoom, xl = DT.doc.xlines || [];
    for (let i = xl.length - 1; i >= 0; i--) if (DT.xlineDist(xl[i], wp) <= tol) return xl[i];
    return null;
  }
  // tools whose points snap (see snap.js); Alt held = no snapping
  const SNAP_TOOLS = new Set(['rect', 'round', 'ellipse', 'triangle', 'rtriangle', 'diamond', 'pentagon', 'hexagon', 'octagon', 'cloud', 'line', 'pline', 'pipe', 'conv', 'arrow', 'arc', 'text', 'call', 'dim', 'measure', 'calibrate', 'realsize', 'rotref', 'scalef', 'origin', 'bgcut', 'xline', 'snappt', 'exwin']);
  function snapPt(e, wp, exclude, ext) { // ext: extension lines of a dragged end (round 32, snap.js)
    if (!DT.snapOn || e.altKey) { DT.overlay.snap = null; return wp; }
    return DT.snapPoint(wp, exclude, ext);
  }
  // Shift: 15° steps from a; the point then still snaps along that direction (round 30d: onto outlines, points and
  // in line with points; it used to give up snapping), unless Alt is held. exclude: ids not to snap to (the shape moved)
  let altNow = false; // Alt held during the current mouse event
  for (const t of ['pointerdown', 'pointermove', 'pointerup']) canvas.addEventListener(t, function (e) { altNow = e.altKey; }, true);
  function snapAngle(a, b, exclude) {
    const r = Math.hypot(b.x - a.x, b.y - a.y), step = Math.PI / 12;
    const ang = Math.round(Math.atan2(b.y - a.y, b.x - a.x) / step) * step;
    return DT.snapAlong(a, { x: a.x + Math.cos(ang) * r, y: a.y + Math.sin(ang) * r }, exclude, altNow);
  }
  // Direction guides while drawing (round 44, his wish). From the second piece of a polyline or pipe on, the last
  // point offers lines at 90° to the last piece (both sides), straight on, horizontal and vertical; a line or arrow (or
  // the first piece of a polyline or pipe, round 45: the direction point of a construction line) that starts on a line,
  // a polyline piece, a pipe or a construction line offers the same for that piece through its start. They go to DT.snapPoint as ext lines (snap.js: after points, before outlines; along them
  // it still stops on points, outlines and level with points). Shift (15° steps) and Alt (free) are not changed.
  // the direction at the end of the last piece of the polyline being drawn (a curve: its tangent there)
  function lastDir() {
    const n = S.pl.nodes, b = n[n.length - 1], a = n[n.length - 2];
    for (const q of [b.i, a.o, [a.x, a.y]]) {
      if (!q) continue;
      const dx = b.x - q[0], dy = b.y - q[1], L = Math.hypot(dx, dy);
      if (L > 1e-9) return [dx / L, dy / L];
    }
    return null;
  }
  // the guides for the point that is being placed now ([] when there are none)
  function drawGuides() {
    if (S.pl && (DT.tool === 'pline' || DT.tool === 'pipe')) {
      if (S.pl.nodes.length >= 2) { const d = lastDir(); return d ? guideSet(plLast(), [d], 'straight on') : []; }
      const dirs = piecesAt(S.pl.nodes[0]);
      return dirs.length ? guideSet(S.pl.nodes[0], dirs, 'straight on') : [];
    }
    if (DT.tool === 'xline' && S.xA) { const dirs = piecesAt(S.xA); return dirs.length ? guideSet(S.xA, dirs, 'straight on') : []; } // round 45: its direction point
    if (DT.tool === 'call') { if (!S.callA) return []; const dirs = piecesAt(S.callA); return guideSet(S.callA, dirs, 'straight on'); } // round 64: a callout's text from its tip: horizontal, vertical (and straight on, 90° on a line)
    if (DT.tool === 'dim' || DT.tool === 'arc' || DT.tool === 'measure') { // round 78: the second point of a dimension, a bent line, a measurement:
      const a = DT.tool === 'measure' ? S.measA : S.dimJob && S.dimJob.stage === 1 ? S.dimJob.a : null; // horizontal, vertical (and straight on, 90° on a line)
      return a ? guideSet(a, piecesAt(a), 'straight on') : [];
    }
    if (DT.tool !== 'line' && DT.tool !== 'arrow' && DT.tool !== 'conv') return []; // round 50: a conveyor like a line
    const a = S.drawA || (S.drag && S.drag.mode === 'draw' ? S.drag.a : null);
    if (!a) return [];
    const dirs = piecesAt(a);
    return dirs.length ? guideSet(a, dirs, 'straight on') : [];
  }
  function snapDraw(e, wp) { return snapPt(e, wp, undefined, drawGuides()); }
  function lineAngle(s) { // round 74: counter-clockwise, 0° to the right (Y up), as the Position field shows it
    return DT.dirAngle((Math.atan2(s.y1 - s.y2, s.x2 - s.x1) * 180) / Math.PI, 1); // round 110: 0 to 359.9
  }
  // round 74: a turn or a shape's rot (clockwise on the screen, world y down) as shown: counter-clockwise, -180 < v <= 180
  function ccwText(a) { let v = -a; while (v > 180) v -= 360; while (v <= -180) v += 360; return parseFloat(v.toFixed(1)) + '°'; } // a turn (an amount)
  function ccwDir(a) { return DT.dirAngle(-a, 1) + '°'; } // round 110: a shape's rot as a direction, 0 to 359.9
  function sizeLabel(s) {
    if (s.type === 'line' && DT.arcOf(s)) return DT.fmt(DT.lineLen(s)) + '   R ' + DT.fmt(DT.arcOf(s).r);
    if (s.type === 'line' || s.type === 'dim' || s.type === 'conv') return DT.fmt(Math.hypot(s.x2 - s.x1, s.y2 - s.y1)) + '   ' + lineAngle(s) + '°';
    return DT.fmt(s.w, false) + ' × ' + DT.fmt(s.h);
  }

  function makeShape(tool, a, b, shift) {
    const st = DT.style;
    const stroke = st.stroke === 'none' ? '#111827' : st.stroke;
    if (tool === 'conv') { // round 50: a conveyor from its start to its end, always straight
      if (shift) b = snapAngle(a, b);
      return withShadow(DT.makeConv(a, b, st));
    }
    if (tool === 'line' || tool === 'arrow') {
      if (shift) b = snapAngle(a, b);
      return withShadow({ type: 'line', x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: stroke,
        strokeWidth: st.strokeWidth, dash: st.dash, arrowStart: !!st.arrowStart, arrowEnd: !!st.arrowEnd, arrowType: st.arrowType }); // the ends the tool remembers (round 33)
    }
    let w = Math.abs(b.x - a.x), h = Math.abs(b.y - a.y);
    if (shift) { const r = DT.kindRatio(tool); h = Math.max(h, w / r); w = h * r; } // all sides equal: a square, a circle, an equilateral triangle, a regular hexagon … (round 34)
    const s = { type: 'box', kind: tool, x: a.x + (Math.sign(b.x - a.x) || 1) * w / 2, y: a.y + (Math.sign(b.y - a.y) || 1) * h / 2,
      w: w, h: h, rot: 0, stroke: st.stroke, strokeWidth: st.strokeWidth, dash: st.dash,
      fill: st.fill, fillOpacity: st.fillOpacity, textH: st.textH, textColor: st.textColor, bold: st.bold, italic: st.italic, underline: st.underline, align: st.align, valign: st.valign, text: '' };
    if (tool === 'cloud') s.bump = st.bump; // size of the bumps in mm on paper
    if (shift) s.lockAspect = true; // a square, a circle or a regular polygon drawn with Shift keeps its proportions (round 30c, his wish)
    return withShadow(s);
  }
  // Circle mode (round 30): c = the centre, p = a point on the circle (it shows a dashed radius to p); shift = a free oval
  // from the centre (p a corner of its frame); dia = a typed diameter (always a circle). Stored as the same ellipse box.
  function circleShape(c, p, shift, dia) {
    let w, h;
    if (dia != null) w = h = Math.abs(dia);
    else if (shift) { w = 2 * Math.abs(p.x - c.x); h = 2 * Math.abs(p.y - c.y); }
    else w = h = 2 * Math.hypot(p.x - c.x, p.y - c.y);
    const s = makeShape('ellipse', { x: c.x - w / 2, y: c.y - h / 2 }, { x: c.x + w / 2, y: c.y + h / 2 }, false);
    if (dia != null || !shift) s.lockAspect = true; // a circle keeps its proportions (round 30c); Shift's free oval does not
    const d =Math.hypot(p.x - c.x, p.y - c.y), r = w / 2;
    DT.overlay.circ = { c: c, p: shift && dia == null ? null : d > 1e-12 ? { x: c.x + (p.x - c.x) * r / d, y: c.y + (p.y - c.y) * r / d } : { x: c.x + r, y: c.y } };
    return s;
  }

  function makeDim(a, b) {
    const st = DT.style;
    return withShadow({ type: 'dim', x1: a.x, y1: a.y, x2: b.x, y2: b.y, offset: 0, text: '',
      stroke: st.stroke === 'none' ? '#111827' : st.stroke, strokeWidth: st.strokeWidth,
      fill: st.fill, fillOpacity: st.fillOpacity, textH: st.textH, textColor: st.textColor, bold: st.bold, italic: st.italic, underline: st.underline,
      decimals: st.decimals, arrowType: st.arrowType || 'filled' }); // round 66: the arrowhead look the tool remembers
  }
  // raw = points as drawn, sample = their spacing in world units
  function makeFree(raw, sample, closed) {
    const st = DT.style;
    const s = { type: 'free', raw: raw, sample: sample, smooth: st.smooth, closed: !!closed,
      stroke: st.stroke === 'none' ? '#111827' : st.stroke,
      strokeWidth: st.strokeWidth, dash: st.dash, fill: st.fill, fillOpacity: st.fillOpacity };
    s.pts = DT.smoothPts(raw, s.smooth, sample, s.closed);
    return withShadow(s);
  }
  // a new polyline (round 21) through the points nodes, in the style for the next shape
  function makePline(nodes, closed, pipe) {
    const st = DT.style;
    if (pipe) { // a pipe (round 31): the corners of its centre line; size, bends and label from the pipe panel, a fill from the style
      return withShadow(Object.assign({ type: 'poly', contours: [nodes], closed: false, stroke: st.stroke === 'none' ? '#111827' : st.stroke,
        strokeWidth: st.strokeWidth, dash: st.dash, fill: st.fill, fillOpacity: st.fillOpacity, pipe: DT.newPipeSpec() }, DT.pipeTextStyle(),
        st.autoW ? { autoW: true } : {})); // round 43: Auto line width (the Pipe tool's default)
    }
    const s = { type: 'poly', contours: [nodes], closed: !!closed, stroke: st.stroke === 'none' ? '#111827' : st.stroke,
      strokeWidth: st.strokeWidth, dash: st.dash, arrowStart: !closed && !!st.arrowStart, arrowEnd: !closed && !!st.arrowEnd, arrowType: st.arrowType };
    if (closed) Object.assign(s, { fill: st.fill, fillOpacity: st.fillOpacity, textH: st.textH, textColor: st.textColor, bold: st.bold,
      italic: st.italic, underline: st.underline, align: st.align, valign: st.valign, text: '' });
    return withShadow(s);
  }
  // bend of line s so that its middle goes to p; within 4 screen pixels of straight it is straight
  function setBend(s, p) {
    const b = DT.bendTo(s, p);
    s.bend = Math.abs(b) * DT.view.zoom < 4 ? 0 : b;
  }

  Object.assign(T, { circleTool: circleTool, pos: pos, isDrag: isDrag, pick: pick, pickX: pickX, snapPt: snapPt, snapAngle: snapAngle,
    snapDraw: snapDraw, ccwText: ccwText, ccwDir: ccwDir, sizeLabel: sizeLabel, makeShape: makeShape, circleShape: circleShape, makeDim: makeDim,
    makeFree: makeFree, makePline: makePline, setBend: setBend, SNAP_TOOLS: SNAP_TOOLS });
})();
