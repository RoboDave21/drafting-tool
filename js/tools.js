'use strict';
/*
 * tools.js - everything the mouse does on the canvas: drawing, selecting, moving,
 * resizing, rotating, text editing, calibration, measuring, dimensions, freehand lines,
 * "Resize" (to a known length), "Rotate by reference" (round 59: turning point, reference point, then live with guides), setting the zero point, cropping pictures and plans, cutting pictures out of a plan, snapping while doing so,
 * the export window (round 24), plus the edit commands (copy, paste, delete, order, all of one kind).
 */
(function () {
  const DT = window.DT;
  const canvas = DT.canvas;
  const ta = document.getElementById('textedit');

  let drag = null; // what the current mouse drag is doing
  let calibA = null; // first calibration point
  let realA = null; // first point of "Resize"
  let rotJob = null; // "Rotate by reference" (round 59): { a: turning point, r: reference point, origs, ids, deg, ... }
  let facJob = null, facMouse = null; // "Resize by a factor" (round 60): { a: the point that stays put, origs, doc, sp: the mouse, k, b0 }; the mouse before it
  let measA = null; // first point of a running measurement
  let dimJob = null; // dimension or bent line being placed: stage 1 = second point, stage 2 = position of the line / the bend (arc: true)
  let brushStyle = null; // style picked up by "Copy style"
  let xA = null; // first point of a construction line being placed
  let drawA = null; // first corner (or end) of a shape or line placed with a click: the next click finishes it (round 19b)
  let callA = null; // the tip of a callout being placed (round 64): the next click places its text
  let callNew = null; // the id of the callout just placed, while its text is typed (round 64)
  let winA = null, winJob = null; // the export window (round 24): its first corner, and what gets the finished window
  // polyline being drawn (round 21): { nodes: its points so far, src: id of the line it continues (null: a new
  // one), poly: that line as a free shape, back: continued from its start, base: how many points it had,
  // rubber: the mouse point the next piece goes to, closed: ended on its first point }
  let pl = null;
  DT.spaceDown = false;
  // construction lines (round 19): 'line' = through two clicked points, 'cross' = one click, a horizontal
  // and a vertical line; remembered in the browser
  DT.xlineKind = 'line';
  try { if (localStorage.getItem('dt.xkind') === 'cross') DT.xlineKind = 'cross'; } catch (e) { /* storage not available */ }
  DT.setXlineKind = function (k) {
    DT.xlineKind = k;
    try { localStorage.setItem('dt.xkind', k); } catch (e) { /* ignore */ }
    DT.setTool('xline');
  };
  // the ellipse tool (round 30, his wish: circles were hard to draw): 'circle' = from the centre, one size (the diameter);
  // 'oval' = corner to corner as before; remembered in the browser
  DT.ellipseMode = 'circle';
  try { if (localStorage.getItem('dt.ellipse') === 'oval') DT.ellipseMode = 'oval'; } catch (e) { /* storage not available */ }
  DT.setEllipseMode = function (k) {
    DT.ellipseMode = k;
    try { localStorage.setItem('dt.ellipse', k); } catch (e) { /* ignore */ }
    DT.setTool('ellipse');
  };
  function circleTool() { return DT.tool === 'ellipse' && DT.ellipseMode === 'circle'; }

  function pos(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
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
  const GUIDE_TYPES = new Set(['line', 'poly', 'conv']); // round 57: conveyors too (their outline and centre line)
  let guideMemo = null; // the pieces through the start point, found once per start { p, z, dirs }
  function guideSet(p, dirs, label) { // the ext list: per direction straight on and 90°, then horizontal and vertical
    const out = [], seen = [];
    const add = function (ux, uy, lab) {
      if (seen.some(function (v) { return Math.abs(v[0] * uy - v[1] * ux) < 1e-9; })) return; // the same line already
      seen.push([ux, uy]);
      out.push({ a: p, b: { x: p.x + ux, y: p.y + uy }, dir: true, label: lab });
    };
    for (const d of dirs) { add(d[0], d[1], label); add(-d[1], d[0], '90°'); }
    add(1, 0, 'horizontal'); add(0, 1, 'vertical');
    return out;
  }
  // the directions of the lines, polyline pieces and pipes (outline or centre line) that p lies on, and (round 45) of the
  // construction lines through it
  function piecesAt(p) {
    const z = DT.view.zoom;
    if (guideMemo && guideMemo.p === p && guideMemo.z === z) return guideMemo.dirs;
    const tol = 0.5 / z, dirs = [];
    for (const s of DT.doc.shapes) {
      if (!GUIDE_TYPES.has(s.type) || s.id === DT.plHide || dirs.length >= 6) continue;
      const bb = DT.aabb(s);
      if (p.x < bb.x - tol || p.x > bb.x + bb.w + tol || p.y < bb.y - tol || p.y > bb.y + bb.h + tol) continue;
      // round 57: a conveyor (on its outline or its centre line) gives its own direction, so "straight on" is along it
      const conv = s.type === 'conv', segs = conv ? DT.snapGeom(s).segs.concat([[{ x: s.x1, y: s.y1 }, { x: s.x2, y: s.y2 }]]) : DT.snapGeom(s).segs;
      for (const g of segs) {
        const a = g[0], b = g[1], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
        if (L < 1e-9) continue;
        const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (L * L)));
        if (Math.hypot(a.x + t * dx - p.x, a.y + t * dy - p.y) > tol) continue;
        if (conv) { const l = Math.hypot(s.x2 - s.x1, s.y2 - s.y1); if (l > 1e-9) dirs.push([(s.x2 - s.x1) / l, (s.y2 - s.y1) / l]); break; }
        dirs.push([dx / L, dy / L]);
      }
    }
    for (const x of DT.doc.xlines || []) if (dirs.length < 6 && DT.xlineDist(x, p) <= tol) dirs.push([x.dx, x.dy]); // round 45: a construction line
    guideMemo = { p: p, z: z, dirs: dirs };
    return dirs;
  }
  // the direction at the end of the last piece of the polyline being drawn (a curve: its tangent there)
  function lastDir() {
    const n = pl.nodes, b = n[n.length - 1], a = n[n.length - 2];
    for (const q of [b.i, a.o, [a.x, a.y]]) {
      if (!q) continue;
      const dx = b.x - q[0], dy = b.y - q[1], L = Math.hypot(dx, dy);
      if (L > 1e-9) return [dx / L, dy / L];
    }
    return null;
  }
  // the guides for the point that is being placed now ([] when there are none)
  function drawGuides() {
    if (pl && (DT.tool === 'pline' || DT.tool === 'pipe')) {
      if (pl.nodes.length >= 2) { const d = lastDir(); return d ? guideSet(plLast(), [d], 'straight on') : []; }
      const dirs = piecesAt(pl.nodes[0]);
      return dirs.length ? guideSet(pl.nodes[0], dirs, 'straight on') : [];
    }
    if (DT.tool === 'xline' && xA) { const dirs = piecesAt(xA); return dirs.length ? guideSet(xA, dirs, 'straight on') : []; } // round 45: its direction point
    if (DT.tool === 'call') { if (!callA) return []; const dirs = piecesAt(callA); return guideSet(callA, dirs, 'straight on'); } // round 64: a callout's text from its tip: horizontal, vertical (and straight on, 90° on a line)
    if (DT.tool !== 'line' && DT.tool !== 'arrow' && DT.tool !== 'conv') return []; // round 50: a conveyor like a line
    const a = drawA || (drag && drag.mode === 'draw' ? drag.a : null);
    if (!a) return [];
    const dirs = piecesAt(a);
    return dirs.length ? guideSet(a, dirs, 'straight on') : [];
  }
  function snapDraw(e, wp) { return snapPt(e, wp, undefined, drawGuides()); }
  function lineAngle(s) {
    return Math.round(((Math.atan2(s.y2 - s.y1, s.x2 - s.x1) * 180) / Math.PI) * 10) / 10;
  }
  function sizeLabel(s) {
    if (s.type === 'line' && DT.arcOf(s)) return DT.fmt(DT.lineLen(s)) + '   R ' + DT.fmt(DT.arcOf(s).r);
    if (s.type === 'line' || s.type === 'dim' || s.type === 'conv') return DT.fmt(Math.hypot(s.x2 - s.x1, s.y2 - s.y1)) + '   ' + lineAngle(s) + '°';
    return DT.fmt(s.w, false) + ' × ' + DT.fmt(s.h);
  }

  // Apply style values to one shape; values that make no sense for its type are skipped.
  // For dimensions "fill" is the background behind the text; for freehand lines it only shows
  // when the line is closed.
  const SHADOW = ['shadow', 'shadowColor', 'shadowDist']; // every type except plans (round 18)
  const HATCH = DT.HATCH_KEYS; // round 53: closed shapes, pipes and conveyors (hatch.js)
  const ACCEPTS = {
    box: ['kind', 'bump', 'stroke', 'strokeOpacity', 'strokeWidth', 'dash', 'fill', 'fillOpacity', 'textH', 'textColor', 'bold', 'italic', 'underline', 'align', 'valign'].concat(SHADOW, HATCH),
    text: ['stroke', 'strokeOpacity', 'strokeWidth', 'dash', 'fill', 'fillOpacity', 'textH', 'textColor', 'bold', 'italic', 'underline', 'align'].concat(SHADOW),
    line: ['stroke', 'strokeOpacity', 'strokeWidth', 'dash', 'arrowStart', 'arrowEnd', 'arrowType'].concat(SHADOW),
    dim: ['stroke', 'strokeOpacity', 'strokeWidth', 'fill', 'fillOpacity', 'textH', 'textColor', 'bold', 'italic', 'underline', 'decimals', 'arrowType'].concat(SHADOW), // round 66: arrowType
    free: ['stroke', 'strokeOpacity', 'strokeWidth', 'dash', 'fill', 'fillOpacity', 'smooth'].concat(SHADOW, HATCH),
    path: ['stroke', 'strokeOpacity', 'strokeWidth', 'dash', 'fill', 'fillOpacity'].concat(SHADOW, HATCH),
    // free shapes (round 20, Edit points): open ones take arrowheads, closed ones a fill and a label
    poly: ['stroke', 'strokeOpacity', 'strokeWidth', 'dash', 'fill', 'fillOpacity', 'arrowStart', 'arrowEnd', 'arrowType', 'textH', 'textColor', 'bold', 'italic', 'underline', 'align', 'valign'].concat(SHADOW, HATCH),
    // pipes (round 31): line colour, width and type for the outline, a fill between the outlines, the text style of the label
    pipe: ['stroke', 'strokeOpacity', 'strokeWidth', 'autoW', 'dash', 'fill', 'fillOpacity', 'textH', 'textColor', 'bold', 'italic', 'underline'].concat(SHADOW, HATCH),
    // conveyors (round 50): the outline's colour, width (Auto as pipes) and type, a fill inside, the label's text style
    conv: ['stroke', 'strokeOpacity', 'strokeWidth', 'autoW', 'dash', 'fill', 'fillOpacity', 'textH', 'textColor', 'bold', 'italic', 'underline'].concat(SHADOW, HATCH),
    // callouts (round 64): the leader, circle and line in the line colour, a background (Fill), the text style, a note's arrowhead
    call: ['stroke', 'strokeOpacity', 'strokeWidth', 'fill', 'fillOpacity', 'textH', 'textColor', 'bold', 'italic', 'underline', 'arrowType'].concat(SHADOW),
    // round 35: the see-through colour and Fill inside (its clicked areas, inSeeds, are not a style)
    image: ['opacity', 'whiteKey', 'colors', 'bwLevel', 'tint', 'keyColor', 'keyAuto', 'keyTol', 'inFill', 'inFillOpacity', 'inFillMode', 'inGap'].concat(SHADOW),
    plan: ['opacity', 'colors', 'bwLevel', 'tint', 'lineW'],
    snap: [] // a snap point (round 23) has no style
  };
  function acceptsOf(s) { return ACCEPTS[s.pipe ? 'pipe' : s.type] || []; }
  DT.accepts = function (s, k) { return acceptsOf(s).indexOf(k) >= 0; };
  // what a shape without a stored value is drawn with
  const DRAWN = { autoW: false, strokeOpacity: 1, fill: 'none', fillOpacity: 1, dash: 'solid', textH: 3.5, bold: false, italic: false, underline: false, align: '', valign: '',
    decimals: null, opacity: 1, whiteKey: false, colors: '', tint: '', arrowType: 'filled', keyColor: '', keyAuto: false, inFill: '', inFillOpacity: 1, inFillMode: 'all',
    hatch: '' }; // round 53: the other hatch keys: DT.HATCH_STD
  // The value of style key k that shape s is drawn with (round 21b): stored, or the default it is drawn with when
  // nothing is stored. Undefined when s does not take k or does not show it (the fill of a line or an open
  // polyline, the bumps of a box that is no cloud, the shadow colour and distance while it has no shadow).
  // The bars show this and Copy style copies it, so neither shows nor carries a value the shape does not have.
  DT.drawnStyle = function (s, k) {
    if (!DT.accepts(s, k)) return undefined;
    if ((k === 'fill' || k === 'fillOpacity') && !DT.isClosed(s) && s.type !== 'text' && s.type !== 'dim' && !s.pipe && s.type !== 'conv' && s.type !== 'call') return undefined;
    if (k === 'bump' && s.kind !== 'cloud') return undefined;
    if (k === 'arrowType' && s.type === 'call') return s.kind === 'note' ? s.arrowType || 'filled' : undefined; // round 64: only a note has an arrowhead (a number a dot)
    if (k === 'arrowType' && s.type === 'dim') return s.arrowType || 'filled'; // round 66: a dimension always shows its two heads
    if (k === 'arrowType' && (!(s.arrowStart || s.arrowEnd) || s.closed)) return undefined; // no arrowheads shown (round 27)
    if ((k === 'shadowColor' || k === 'shadowDist') && !DT.shadowOf(s)) return undefined;
    if (HATCH.indexOf(k) >= 0) { // round 53: only where a hatch can show; its settings only while it has one
      if (!DT.canHatch(s)) return undefined;
      if (k === 'hatch') return DT.hatchOf(s);
      if (!DT.hatchOf(s)) return undefined;
      if (k === 'hatchAuto') return !!s.hatchAuto; // round 53d: missing = off (a hatch drawn before keeps its width)
      return s[k] != null ? s[k] : DT.HATCH_STD[k];
    }
    if (k === 'strokeWidth' && s.pipe) DT.pipeSyncW(s); // round 43: an Auto pipe's width as it is drawn now
    if (k === 'strokeWidth' && s.type === 'conv') DT.convSyncW(s); // round 50: a conveyor's too
    if (s[k] != null) return s[k];
    if (k === 'textColor') return DT.textColorOf(s);
    if (k === 'bump') return DT.BUMP;
    if (k === 'bwLevel') return DT.BW_LEVEL;
    if (k === 'lineW') return DT.PLAN_LINE;
    if (k === 'keyTol') return DT.keyColorOf(s) ? DT.KEY_TOL : undefined; // round 35: only with a see-through colour
    if (k === 'inGap') return DT.inFillOf(s) ? DT.IN_GAP : undefined;
    if (k === 'shadow') return '';
    if (k === 'shadowColor') return DT.SHADOW_COLOR;
    if (k === 'shadowDist') return DT.SHADOW_DIST;
    return DRAWN[k];
  };
  // the shadow of the style for the next shape (none: nothing stored)
  function withShadow(s) {
    const st = DT.style;
    s.sizeRules = DT.SIZE_RULES; // round 58: drawn with the new size rules (arrowheads of lines, arrows and dimensions; core.js DT.newRules)
    if (st.shadow) { s.shadow = st.shadow; s.shadowColor = st.shadowColor; s.shadowDist = st.shadowDist; }
    if (st.strokeOpacity != null && st.strokeOpacity < 1) s.strokeOpacity = st.strokeOpacity; // round 54: the line opacity the tool remembers (missing = 100 %)
    if (st.hatch && DT.hatchDef(st.hatch)) for (const k of HATCH) s[k] = st[k]; // round 53: the hatch the tool remembers
    return s;
  }
  DT.applyTo = function (s, p) {
    const ok = acceptsOf(s);
    for (const k in p) {
      if (ok.indexOf(k) < 0) continue;
      // no "no line" for shapes that consist only of their line
      if (k === 'stroke' && p[k] === 'none' && (s.type === 'line' || s.pipe || s.type === 'conv' || s.type === 'call' || s.type === 'dim' || ((s.type === 'free' || s.type === 'poly') && !s.closed))) continue;
      // a shadow switched on where there was none starts as the standard one (round 21b, his report: it kept the
      // colour and distance of an older shadow, or none, and the menu showed another one)
      if (k === 'shadow' && p.shadow && !DT.shadowOf(s)) { s.shadowColor = DT.SHADOW_COLOR; s.shadowDist = DT.SHADOW_DIST; }
      // round 53: a hatch switched on where there was none starts with the standard settings, like a new shadow (the patch's own ones follow)
      if (k === 'hatch' && p.hatch && !DT.hatchOf(s)) Object.assign(s, DT.HATCH_STD);
      if (k === 'strokeWidth' && (s.pipe || s.type === 'conv') && !('autoW' in p)) delete s.autoW; // round 43: a width chosen for a pipe is a fixed width (round 50: a conveyor too)
      if (k === 'autoW') { if (p[k]) s.autoW = true; else delete s.autoW; DT.pipeSyncW(s); DT.convSyncW(s); continue; }
      s[k] = p[k];
      if (k === 'smooth') DT.resmooth(s);
    }
  };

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

  // ---------- callouts (round 64, callout.js) ----------
  // the text end of the callout being placed: Shift 15° steps from the tip, else snapped, with the guides from the tip
  // (horizontal, vertical; straight on and 90° when the tip lies on a line), Alt free
  function callPoint(e, wp) { return e.shiftKey ? snapAngle(callA, wp) : snapDraw(e, wp); }
  function callDraft(b) { return withShadow(DT.makeCall(callA, b, DT.style)); }
  // click 2: the callout goes into the drawing and its text opens at once (a number: the next free one, selected); the
  // undo step comes when the text is finished. The tool stays for the next one (like dimensions).
  function finishCall(e, wp) {
    const b = callPoint(e, wp);
    if (Math.hypot(b.x - callA.x, b.y - callA.y) * DT.view.zoom < 2) return; // the same point: wait for another one
    const s = callDraft(b);
    s.id = DT.newId();
    DT.doc.shapes.push(s);
    callA = null; DT.draft = null; DT.overlay.snap = null; DT.overlay.label = null;
    DT.sel = new Set([s.id]);
    callNew = s.id;
    DT.startTextEdit(s);
  }
  DT.callPlacing = function () { return !!callA; }; // for the bottom bar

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
  function dimSecondPoint(b) {
    if (Math.hypot(b.x - dimJob.a.x, b.y - dimJob.a.y) < 1e-6) return;
    DT.draft.x2 = b.x; DT.draft.y2 = b.y;
    dimJob.stage = 2;
  }

  DT.setTool = function (t) {
    if (DT.segType && DT.segType.active()) DT.segType.cancel(); // a piece being moved with a typed distance (round 43) goes back
    if (DT.editingId) ta.blur();
    if (pl) { const j = pl; pl = null; savePline(j); } // a polyline being drawn is kept (Enter, Esc, another tool)
    if (t !== 'array' && DT.array) DT.array.stop(); // the array panel (round 22) goes without making anything
    if (winJob && t !== 'exwin') { const j = winJob; winJob = null; j(null); } // the export window: back to the dialog without a change
    if (rotJob && rotJob.origs && rotJob.doc === DT.doc) rotRestore(); // round 59: a turn not placed yet goes back (Esc, another tool, a tab)
    if (facJob && facJob.origs && facJob.doc === DT.doc) facRestore(); // round 60: a factor not applied yet goes back the same way
    DT.tool = t;
    if (DT.STYLE_TOOLS.indexOf(DT.styleMemoryOf(t)) >= 0) DT.lastStyleTool = DT.styleMemoryOf(t); // with Select and the other tools the bar shows this tool's style (round 33)
    if (DT.noteShapeChoice) DT.noteShapeChoice(t); // a form of the Rectangle or polygon button: the button shows it (round 34)
    calibA = null; measA = null; dimJob = null; drag = null; realA = null; rotJob = null; facJob = null; xA = null; drawA = null; winA = null; callA = null;
    DT.draft = null; DT.cropId = null; DT.xlineFirst = null; DT.xsel = null; DT.brushHover = null;
    if (DT.picEdit) DT.picEdit.reset(); // a free crop being drawn is dropped (round 35)
    if (DT.trim) DT.trim.reset(); // Cut, Extend, Offset (round 39): a stroke or an offset being placed is dropped
    DT.overlay = {};
    // style clicks now set the style of the next shape; "Resize" (also by a factor), "Rotate by reference", cropping and the zero point keep the selection
    if (t !== 'select' && t !== 'pan' && t !== 'realsize' && t !== 'rotref' && t !== 'scalef' && t !== 'crop' && t !== 'origin' && t !== 'node' && t !== 'array' && t !== 'exwin' && !DT.picEdit.owns(t)) DT.sel = new Set();
    canvas.style.cursor = t === 'select' || t === 'crop' || t === 'node' || t === 'array' ? 'default' : t === 'pan' ? DT.PAN_CURSOR : t === 'text' ? 'text' : 'crosshair';
    if (DT.trim && DT.trim.owns(t)) canvas.style.cursor = DT.trim.CURSORS[t]; // round 39: a pick box with its sign
    if (t === 'node') DT.points.begin(); else DT.points.stop(); // Edit points (round 20, points.js) takes a single selected shape
    DT.refresh();
  };

  const BRUSH_KEYS = ['stroke', 'strokeOpacity', 'strokeWidth', 'autoW', 'dash', 'fill', 'fillOpacity', 'textH', 'textColor', 'bold', 'italic', 'underline', 'align', 'valign', 'smooth',
    'opacity', 'whiteKey', 'colors', 'bwLevel', 'tint', 'lineW', 'decimals', 'bump', 'shadow', 'shadowColor', 'shadowDist', 'arrowType',
    'keyColor', 'keyAuto', 'keyTol', 'inFill', 'inFillOpacity', 'inFillMode', 'inGap'].concat(DT.HATCH_KEYS); // round 53: the hatch too
  // the style Copy style takes from s, as it is drawn (round 21b): "Auto" decimals, "Original" colours and "no shadow"
  // are copied too; a fill that does not show (an open line) is not. null when s has none (a snap point).
  function styleOf(s) {
    const st = {};
    for (const k of BRUSH_KEYS) {
      const v = DT.drawnStyle(s, k);
      if (v !== undefined) st[k] = v;
    }
    return Object.keys(st).length ? st : null;
  }
  // Round 38 (his wish): with nothing selected Copy style starts with a pick step (no style yet): a click on an object
  // takes its style, then the give step as before. Plans are no source there (a click beside the objects would land on
  // the plan below them); a selected plan still gives its settings.
  DT.startBrush = function () {
    const s = DT.selected()[0];
    brushStyle = s ? styleOf(s) : null;
    DT.setTool('brush');
  };
  DT.brushPicking = function () { return DT.tool === 'brush' && !brushStyle; };

  // ---------- all objects of one kind (round 24): select them, or give them the style of one ----------
  // The kind is what the user drew it as: a rectangle, a cloud, a line, an arrow, a dimension ... Members of
  // groups count (like a Ctrl + click pick), locked objects too (style changes work on them).
  const KIND_NAMES = { rect: 'rectangles', round: 'rounded rectangles', ellipse: 'circles and ovals', triangle: 'triangles',
    rtriangle: 'right-angled triangles', diamond: 'diamonds', pentagon: 'pentagons', hexagon: 'hexagons', octagon: 'octagons', cloud: 'revision clouds', line: 'lines', arrow: 'arrows', arc: 'bent lines', pline: 'polylines', pipe: 'pipes', conv: 'conveyors', call: 'callouts',
    poly: 'free shapes', dim: 'dimensions', text: 'texts', free: 'freehand lines', path: 'combined shapes', image: 'images',
    plan: 'plans', snap: 'snap points' };
  DT.kindOf = function (s) {
    const k = s.type === 'box' ? s.kind : s.type === 'line' ? (DT.arcOf(s) ? 'arc' : s.arrowStart || s.arrowEnd ? 'arrow' : 'line')
      : s.type === 'poly' ? (s.pipe ? 'pipe' : s.closed ? 'poly' : 'pline') : s.type;
    return { key: k, name: KIND_NAMES[k] || 'objects' };
  };
  function allOfKind(s) {
    const k = DT.kindOf(s).key;
    return DT.doc.shapes.filter(function (x) { return DT.kindOf(x).key === k; });
  }
  // the drawing tool whose style memory a shape belongs to (round 33): the tool that draws its kind; none for combined
  // shapes, pictures, plans and snap points. Closed free shapes (Edit points, closed polylines) go with the polyline.
  const KIND_TOOL = { poly: 'pline' };
  DT.styleToolOf = function (s) {
    const k = DT.kindOf(s).key, t = DT.styleMemoryOf(KIND_TOOL[k] || k);
    return DT.STYLE_TOOLS.indexOf(t) >= 0 ? t : null;
  };
  // A style change on selected shapes also becomes the memory of the tool that draws each of them (round 33, only that
  // tool): keys is the patch that was applied. The first selected shape of a kind wins (it is what the bar shows).
  // A line that gets arrowheads is an arrow afterwards, so Ends changed on a line go to the Arrow tool, not the Line tool.
  DT.rememberStyle = function (sel, keys) {
    const ks = Object.keys(keys);
    if (ks.some(function (k) { return SHADOW.indexOf(k) >= 0; })) for (const k of SHADOW) if (ks.indexOf(k) < 0) ks.push(k);
    if (ks.some(function (k) { return HATCH.indexOf(k) >= 0; })) for (const k of HATCH) if (ks.indexOf(k) < 0) ks.push(k); // round 53: all of the hatch
    for (let i = sel.length - 1; i >= 0; i--) {
      const s = sel[i], t = DT.styleToolOf(s);
      if (!t) continue;
      const m = DT.toolStyle(t);
      for (const k of ks) {
        if (!(k in m) || !DT.accepts(s, k)) continue;
        const v = k === 'arrowStart' || k === 'arrowEnd' ? !!s[k] : k === 'arrowType' ? s[k] || 'filled' : DT.drawnStyle(s, k);
        if (v !== undefined) m[k] = v;
      }
    }
  };
  DT.countKind = function (s) { return allOfKind(s).length; };
  DT.selectKind = function (s) {
    DT.sel = new Set(allOfKind(s).map(function (x) { return x.id; }));
    DT.refresh();
  };
  // the style of s as Copy style takes it (not its text, size, place or points) onto all objects of its kind,
  // in one undo step; it also becomes the style of the next ones
  DT.styleToKind = function (s) {
    const p = {};
    Object.assign(p, styleOf(s));
    const all = allOfKind(s);
    for (const x of all) if (x !== s) DT.applyTo(x, p);
    DT.rememberStyle([s], p); // the memory of the tool that draws this kind (round 33)
    DT.commit();
    DT.toast('All ' + all.length + ' ' + DT.kindOf(s).name + ' have this style now, and the next ones get it too. Undo brings the old styles back.', 5000);
  };

  // ---------- text editing ----------
  let editOrig = '';
  // Round 64: a callout's editor sits on its text: a number centred on it, a note's text from its top with the note's
  // width (it wraps as the note will; Enter = a new line). The callout follows the typing (circle, line, leader).
  function placeCallEditor(s) {
    const G = DT.callGeom(s), z = DT.view.zoom, fpx = G.f * z, fs = Math.max(11, fpx), k = fs / fpx;
    ta.style.fontSize = fs + 'px';
    ta.style.fontWeight = s.bold ? 'bold' : '';
    ta.style.fontStyle = s.italic ? 'italic' : '';
    ta.style.textDecoration = s.underline ? 'underline' : '';
    if (s.kind === 'note') { // as many rows as the editor wraps the text into, its last line on the line under the note
      const at = DT.toScreen(G.land), W = G.wrap * z * k, lh = fs * 1.25;
      ta.style.transform = 'none';
      ta.style.whiteSpace = 'pre-wrap';
      ta.style.textAlign = G.align;
      ta.style.width = W + 10 + 'px';
      ta.style.left = (G.dir > 0 ? at.x - 5 : at.x - W - 5) + 'px';
      ta.rows = 1;
      ta.rows = Math.max(1, Math.round((ta.scrollHeight - 4) / lh));
      const bottom = at.y - (0.35 - 0.22) * G.f * z * k + 3; // the last baseline 0.35 font sizes above the line, 0.22 below it to the line box's end
      ta.style.top = bottom - ta.offsetHeight + 'px';
      return;
    }
    const l = G.lines[0], p = DT.toScreen({ x: l.x, y: l.y - G.cap / 2 }), lines = ta.value.split('\n');
    ta.style.left = p.x + 'px';
    ta.style.top = p.y + 'px';
    ta.style.textAlign = 'center';
    ta.rows = 1;
    ta.cols = Math.max(4, Math.max.apply(null, lines.map(function (x) { return x.length; })) + 2);
  }
  function placeEditor() {
    const s = DT.byId(DT.editingId);
    if (!s) return;
    ta.style.transform = ta.style.whiteSpace = ta.style.width = ''; // round 64: a callout's editor sets them
    if (s.type === 'call') return placeCallEditor(s);
    const lb = DT.labelBox(s); // a free shape: the frame of its label (round 20)
    const at = s.type === 'dim' ? DT.dimLabel(s) : s.type === 'conv' ? DT.convGeom(s).label || { x: (s.x1 + s.x2) / 2, y: (s.y1 + s.y2) / 2 } // round 50
      : (lb.type === 'box' ? DT.toWorld(lb, { x: 0, y: DT.labelOffset(lb) }) : s);
    const p = DT.toScreen(at), lines = ta.value.split('\n');
    ta.style.left = p.x + 'px';
    ta.style.top = p.y + 'px';
    ta.style.fontSize = Math.max(11, DT.fontMm(s) * DT.view.zoom) + 'px';
    ta.style.fontWeight = s.bold ? 'bold' : '';
    ta.style.fontStyle = s.italic ? 'italic' : '';
    ta.style.textDecoration = s.underline ? 'underline' : '';
    ta.style.textAlign = s.type === 'dim' ? 'center' : DT.alignOf(s);
    ta.rows = lines.length;
    ta.cols = Math.max(6, Math.max.apply(null, lines.map(function (l) { return l.length; })) + 2);
  }
  DT.startTextEdit = function (s) {
    if (s.type === 'conv' && s.locked) return;
    if (s.type === 'conv' && (!s.conv.label || !s.text)) DT.setConv(s, { label: true }); // round 50: a double-click brings the label back
    if (s.type === 'call' && s.locked) return;
    DT.editingId = s.id;
    editOrig = s.text || '';
    ta.value = s.type === 'dim' ? editOrig || '<>' : editOrig; // a dimension shows its "<>" (the measured length)
    ta.style.display = 'block';
    placeEditor();
    ta.focus();
    if (s.type === 'dim') {
      ta.setSelectionRange(ta.value.length, ta.value.length);
      DT.toast('<> is the measured length: write before or after it. Shift+Enter starts a new line; lines after the one with <> go below the dimension line. Without <> the text is fixed.', 9000);
    } else ta.select();
    DT.refresh();
  };
  function finishEdit(keep) {
    if (!DT.editingId) return;
    const s = DT.byId(DT.editingId);
    DT.editingId = null;
    ta.style.display = 'none';
    const fresh = callNew; callNew = null;
    if (s) {
      s.text = keep ? ta.value.replace(/\s+$/, '') : editOrig;
      if (s.type === 'call' && s.kind !== 'note') s.text = s.text.replace(/\s*\n\s*/g, ' ').trim(); // round 64: a number is one line
      if (s.type === 'call' && !s.text) { // round 64: a callout without text goes (like an empty text block)
        DT.doc.shapes.splice(DT.doc.shapes.indexOf(s), 1);
        DT.sel.delete(s.id);
        if (fresh === s.id) { DT.refresh(); return; } // it was never there: no undo step
      }
      if (s.type === 'dim' && s.text === '<>') s.text = ''; // only the length
      if (s.type === 'conv' && !s.text) { s.conv.label = false; s.text = editOrig || DT.convNextName(s.conv.kind, s); } // round 50: an empty label = no label
      if (s.type === 'text' && !s.text) {
        DT.doc.shapes.splice(DT.doc.shapes.indexOf(s), 1);
        DT.sel.delete(s.id);
      }
    }
    DT.commit();
  }
  ta.addEventListener('blur', function () { finishEdit(true); });
  ta.addEventListener('input', function () {
    const s = DT.byId(DT.editingId);
    if (s && s.type === 'call') { s.text = s.kind === 'note' ? ta.value : ta.value.replace(/\n/g, ' '); DT.refresh(); } // round 64: the callout follows the typing
    placeEditor();
  });
  ta.addEventListener('keydown', function (e) {
    const s = DT.byId(DT.editingId), note = s && s.type === 'call' && s.kind === 'note';
    if (note && e.key === 'Enter') return; // round 64: in a note Enter starts a new line; Esc or a click outside finishes it
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ta.blur(); }
    else if (e.key === 'Escape') { if (note) ta.blur(); else finishEdit(false); }
  });

  // ---------- mouse ----------
  // Mouse pointer over a handle, like in other programs: double arrows along the direction a size
  // handle pulls (turned with the shape), a round arrow on turning handles, a cross on line ends.
  // Our own pointers (round 34, his wish: like Windows' own, not grainy): white with a crisp black edge and the size and
  // weight of Windows' resize arrows, like the "Windows Aero" pointers his Windows uses (white with a black edge; the
  // standard pointers stay the browser's). Each is drawn on a 32 px square for every screen scaling in CURSOR_SCALES
  // (image-set): coordinates are given at 100 % and rounded to whole screen pixels of that scaling, the black edge is
  // 1 px (2 px from 200 %), so the pointer is as sharp at 150 % as at 100 %. The parts melt into one outline: all of
  // them are drawn black and a little larger first, then white. The hot spot is in CSS pixels (the middle, 16 16).
  // Parts: r: [x0, y0, x1, y1, corner radius] a rectangle, p: [[x, y] …] a polygon, l: [x0, y0, x1, y1, width] a thick
  // line with round ends, a: [cx, cy, r, from°, to°, width] an arc, cut: [x, y0, x, y1] a black gap (between fingers).
  // A polygon with snap: true has its corners rounded to whole screen pixels like the rectangles (round 54b).
  const CURSOR_SCALES = [1, 1.25, 1.5, 2, 3];
  function cursorSvg(parts, k, turn) {
    const n = Math.round(32 * k), e = Math.max(1, Math.floor(k)), R = function (v) { return Math.round(v * k); }, F = function (v) { return +(v * k).toFixed(2); };
    let black = '', white = '', cuts = '';
    for (const q of parts) {
      if (q.r) {
        const x = R(q.r[0]), y = R(q.r[1]), el = '<rect x="' + x + '" y="' + y + '" width="' + (R(q.r[2]) - x) + '" height="' + (R(q.r[3]) - y) + '" rx="' + F(q.r[4] || 0) + '"/>';
        black += el; white += el;
      } else if (q.p) {
        const P = q.snap ? R : F; // snap: the corners on whole screen pixels (round 54b, the brush's straight edges stay crisp)
        const el = '<path d="M' + q.p.map(function (c) { return P(c[0]) + ' ' + P(c[1]); }).join('L') + 'Z"/>';
        black += el; white += el;
      } else if (q.l || q.a) {
        let d;
        if (q.l) d = 'M' + F(q.l[0]) + ' ' + F(q.l[1]) + 'L' + F(q.l[2]) + ' ' + F(q.l[3]);
        else {
          const c = q.a, at = function (deg) { const t = (deg * Math.PI) / 180; return F(c[0] + c[2] * Math.cos(t)) + ' ' + F(c[1] + c[2] * Math.sin(t)); };
          d = 'M' + at(c[3]) + 'A' + F(c[2]) + ' ' + F(c[2]) + ' 0 0 1 ' + at(c[4]);
        }
        const w = (q.l ? q.l[4] : q.a[5]) * k;
        black += '<path d="' + d + '" fill="none" stroke-width="' + (w + 2 * e) + '"/>';
        white += '<path d="' + d + '" fill="none" stroke="#fff" stroke-width="' + w + '"/>';
      } else if (q.cut) {
        const x = R(q.cut[0]), y = R(q.cut[1]);
        cuts += '<rect x="' + x + '" y="' + y + '" width="' + e + '" height="' + (R(q.cut[3]) - y) + '"/>';
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + n + '" height="' + n + '" viewBox="0 0 ' + n + ' ' + n + '" stroke-linecap="round" stroke-linejoin="round">' +
      '<g' + (turn ? ' transform="rotate(' + turn + ' ' + n / 2 + ' ' + n / 2 + ')"' : '') + '>' +
      '<g fill="#000" stroke="#000" stroke-width="' + 2 * e + '">' + black + '</g><g fill="#fff" stroke="none">' + white + '</g><g fill="#000">' + cuts + '</g></g></svg>';
  }
  DT.cursorSvg = cursorSvg; // for tests
  function cursorCss(parts, fallback, turn, hot) { // hot: the hot spot in CSS px ('x y'), else the middle (round 54b)
    const set = CURSOR_SCALES.map(function (k) { return 'url("data:image/svg+xml,' + encodeURIComponent(cursorSvg(parts, k, turn)) + '") ' + k + 'x'; }).join(', ');
    hot = hot || '16 16';
    for (const f of ['image-set', '-webkit-image-set']) {
      const v = f + '(' + set + ') ' + hot + ', ' + fallback;
      if (window.CSS && CSS.supports('cursor', v)) return v;
    }
    return 'url("data:image/svg+xml,' + encodeURIComponent(cursorSvg(parts, 1, turn)) + '") ' + hot + ', ' + fallback; // a browser without image-set
  }
  // Turning handles (round 34): a curved double-headed arrow around the middle of what turns, turned towards the handle
  // (deg: the direction from the middle to the handle, 0 = up, clockwise), in 15° steps
  const ROT_PARTS = (function () {
    const cx = 16, cy = 23, r = 10, out = [{ a: [cx, cy, r, -140, -40, 2] }];
    for (const end of [[-140, -1], [-40, 1]]) { // the heads, along the arc beyond its ends
      const t = (end[0] * Math.PI) / 180, px = cx + r * Math.cos(t), py = cy + r * Math.sin(t);
      const dx = -Math.sin(t) * end[1], dy = Math.cos(t) * end[1], nx = dy, ny = -dx;
      out.push({ p: [[px + dx * 5.5, py + dy * 5.5], [px - dx + nx * 4.5, py - dy + ny * 4.5], [px - dx - nx * 4.5, py - dy - ny * 4.5]] });
    }
    return out;
  })();
  const rotCursors = {};
  function rotateCursor(deg) {
    const a = ((Math.round((deg || 0) / 15) * 15) % 360 + 360) % 360;
    return rotCursors[a] || (rotCursors[a] = cursorCss(ROT_PARTS, 'crosshair', a));
  }
  DT.rotateCursor = rotateCursor;
  // Copy style (round 24b; round 34 a paint roller like its button) over the object that would get the style. Round 54b (his
  // wish: a brush, not a roller, like the button): a flat brush standing upright, a narrow handle, the band, the bristles with
  // two V notches (three tufts); each part its own outline, so a black line runs between them; the hot spot is the middle tuft's
  // tip, where the brush touches the object (the roller's was the middle of the roller)
  const BRUSH_PARTS = [{ r: [14, 2, 18, 11, 2] }, { r: [9, 12, 23, 16] },
    { p: [[9, 17], [23, 17], [23, 24], [20, 21], [16, 24], [12, 21], [9, 24]], snap: true }];
  const BRUSH_CURSOR = cursorCss(BRUSH_PARTS, 'pointer', 0, '16 24');
  DT.BRUSH_CURSOR = BRUSH_CURSOR; // for tests
  // Copy style's pick step (round 38): an eyedropper over the object whose style a click takes (take = eyedropper, give =
  // brush, round 54b; the roller before); the hot spot is its tip
  const PICK_CURSOR = cursorCss([{ l: [17.5, 14.5, 23, 9, 3] }, { l: [21, 7, 25, 11, 3] }, { l: [24.5, 7.5, 27, 5, 5] }, { l: [16, 16, 18, 14, 1.5] }], 'pointer');
  DT.PICK_CURSOR = PICK_CURSOR; // for tests
  // Copy style: the object a click at wp would take the style from (pick step) or give it to (round 24b), drawn over in
  // blue, and the pointer; elsewhere the plain arrow
  function brushHoverAt(wp) {
    const h = pick(wp);
    const ok = !h ? null : !brushStyle ? (!DT.isPlan(h) && styleOf(h) ? h.id : null) // a plan lies under everything: not a source here
      : Object.keys(brushStyle).some(function (k) { return DT.accepts(h, k); }) ? h.id : null;
    canvas.style.cursor = ok ? (brushStyle ? BRUSH_CURSOR : PICK_CURSOR) : 'default';
    if (ok !== DT.brushHover) { DT.brushHover = ok; DT.requestRender(); }
  }
  // Moving the view (round 29c, his report: the browser's hand took the lime pointer colour of his Windows accessibility
  // settings; round 34 drawn like Windows' pointers): an open hand while waiting, a gripping hand while dragging
  const PALM = { r: [9, 14, 24, 26, 5] };
  DT.PAN_CURSOR = cursorCss([PALM, { r: [9, 7, 13, 21, 2] }, { r: [13, 5, 17, 21, 2] }, { r: [17, 6, 21, 21, 2] }, { r: [21, 9, 24, 21, 1.5] },
    { l: [10.5, 21.5, 5.5, 16.5, 4] }, { cut: [13, 9, 13, 17] }, { cut: [17, 8, 17, 17] }, { cut: [21, 11, 21, 17] }], 'default');
  DT.PAN_DRAG_CURSOR = cursorCss([PALM, { r: [9, 11, 13, 21, 2] }, { r: [13, 10, 17, 21, 2] }, { r: [17, 10, 21, 21, 2] }, { r: [21, 12, 24, 21, 1.5] },
    { l: [11, 22, 8, 19, 4] }, { cut: [13, 12, 13, 17] }, { cut: [17, 12, 17, 17] }, { cut: [21, 14, 21, 17] }], 'default');
  const RESIZE_CURSORS =['ew-resize', 'nwse-resize', 'ns-resize', 'nesw-resize'];
  function resizeCursor(dx, dy) { // dx, dy: direction in which the handle pulls
    const a = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 180;
    return RESIZE_CURSORS[Math.round(a / 45) % 4];
  }
  DT.resizeCursor = resizeCursor;
  function handleCursor(sp) {
    const sel = DT.selected();
    const gr = sel.length === 1 && !DT.editingId && DT.segGripAt(sel[0], sp); // a middle grip (round 32): moves its piece sideways
    if (DT.gripHover !== !!gr) { DT.gripHover = !!gr; DT.refresh(); } // round 43: the bottom bar says what it does
    if (!sel.length || DT.editingId) return null;
    if (gr) return resizeCursor(-gr.uy, gr.ux);
    const hs = sel.length === 1 ? DT.handles(sel[0]) : DT.multiHandles();
    const h = hs.find(function (h) { return Math.hypot(h.x - sp.x, h.y - sp.y) <= 8; });
    if (!h) return null;
    if (h.id === 'rot') return rotateCursor(sel[0].rot || 0); // the arrow curves round the shape's middle (round 34)
    if (h.id === 'frot' || h.id === 'mrot') return rotateCursor(0);
    if (h.id === 'crot') return rotateCursor(DT.convLabelRot(DT.convGeom(sel[0]))); // round 50
    if (h.id === 'cw') return resizeCursor(1, 0); // round 64: a note's width
    if (sel[0].type === 'call') return 'move'; // round 64: an end of a callout moves
    if ((h.id === 'p1' || h.id === 'p2') && sel[0].type === 'conv') { const t = sel[0]; return resizeCursor(t.x2 - t.x1, t.y2 - t.y1); } // along its axis
    if (h.id === 'size') { const d = DT.rot(h.hx, h.hy, sel[0].rot || 0); return resizeCursor(d.x, d.y); }
    if (h.id === 'fsize' || h.id === 'msize') return resizeCursor(h.hx, h.hy);
    if (h.id === 'off') { const g = DT.dimGeom(sel[0]); return resizeCursor(g.nx, g.ny); } // dimension line moves sideways
    if (h.id === 'bend') { const t = sel[0]; return resizeCursor(-(t.y2 - t.y1), t.x2 - t.x1); } // middle of an arc moves sideways
    return 'crosshair'; // end point of a line or dimension
  }

  // the point of the selected construction line under screen point sp: 'a' (its first point), 'b' (the second)
  function xlineHandle(sp) {
    const x = !DT.sel.size && DT.xsel && DT.xlineById(DT.xsel);
    if (!x) return null;
    const a = DT.toScreen(x);
    if (Math.hypot(a.x - sp.x, a.y - sp.y) <= 8) return { x: x, which: 'point' };
    const h = DT.xlineHandles(x).find(function (h) { const q = DT.toScreen(h); return Math.hypot(q.x - sp.x, q.y - sp.y) <= 8; });
    return h ? { x: x, which: 'turn', side: h.side } : null;
  }
  // Round 64: a selected callout: the dot (or arrowhead) moves the tip, the text (or its handle) moves the text end, the
  // leader follows; the handle beside a note's text sets its width. Dragging the leader moves all of it.
  DT.callTextAt = function (s, p) {
    const G = DT.callGeom(s), t = 3 / DT.view.zoom;
    if (G.circle) return Math.hypot(p.x - G.circle.c.x, p.y - G.circle.c.y) <= G.circle.r + t;
    const b = G.bg;
    return p.x >= b.x - t && p.x <= b.x + b.w + t && p.y >= b.y - t && p.y <= b.y + b.h + t;
  };
  function callDrag(s, which, wp, sp) {
    if (which === 'cw') return { mode: 'callw', s: s, sp: sp, moved: false };
    const end = which === 'p1' ? { x: s.x1, y: s.y1 } : { x: s.x2, y: s.y2 };
    return { mode: 'callend', s: s, which: which, sp: sp, moved: false, off: { x: end.x - wp.x, y: end.y - wp.y } };
  }
  function downSelect(e, sp, wp) {
    const cm = !e.shiftKey && DT.contAt(sp);
    if (cm && cm.on) return DT.continueLine(cm.s, cm.which, sp); // the + at an end of the selected line (round 21)
    DT.overlay.cont = null;
    const sel = DT.selected(), xh = xlineHandle(sp);
    if (xh) { // the selected construction line: its point moves it, a handle turns it around the point (round 19d)
      drag = xh.which === 'point' ? { mode: 'xmove', x: xh.x, o: { x: xh.x.x, y: xh.x.y }, a: { x: xh.x.x, y: xh.x.y }, sp: sp, moved: false }
        : { mode: 'xturn', x: xh.x, side: xh.side, pivot: { x: xh.x.x, y: xh.x.y } };
      return;
    }
    DT.xsel = null;
    if (sel.length > 1) { // handles around a group or several shapes
      const h = DT.multiHandles().find(function (h) { return Math.hypot(h.x - sp.x, h.y - sp.y) <= 8; });
      if (h) {
        const b = DT.boundsOf(sel), c = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
        if (h.id === 'msize') drag = { mode: 'mresize', origs: sel.map(DT.clone), box: b, hx: h.hx, hy: h.hy };
        else drag = { mode: 'mrot', origs: sel.map(DT.clone), c: c, a0: Math.atan2(wp.y - c.y, wp.x - c.x) };
        return;
      }
    }
    if (sel.length === 1) {
      const s = sel[0];
      const h = DT.handles(s).find(function (h) { return Math.hypot(h.x - sp.x, h.y - sp.y) <= 8; });
      const gr = DT.segGripAt(s, sp); // the middle grip of a piece of a polyline or pipe (round 32); wins when nearer than a handle
      if (gr && (!h || gr.d <= Math.hypot(h.x - sp.x, h.y - sp.y))) { drag = DT.segStart(s, gr, wp); drag.s = s; drag.sp = sp; return; }
      if (h && s.type === 'call') { drag = callDrag(s, h.id, wp, sp); return; } // round 64: its tip, its text end, a note's width
      if (h) {
        if (h.id === 'rot') drag = { mode: 'rotate', s: s };
        else if (h.id === 'crot') { // a conveyor (round 50): turns around its middle
          const c = { x: (s.x1 + s.x2) / 2, y: (s.y1 + s.y2) / 2 };
          drag = { mode: 'crot', s: s, o: DT.clone(s), c: c, a0: Math.atan2(wp.y - c.y, wp.x - c.x), ang0: Math.atan2(s.y2 - s.y1, s.x2 - s.x1) };
        }
        else if (h.id === 'size') drag = { mode: 'resize', s: s, o: DT.clone(s), hx: h.hx, hy: h.hy,
          anchor: DT.toWorld(s, { x: (-h.hx * s.w) / 2, y: (-h.hy * s.h) / 2 }) };
        else if (h.id === 'fsize') drag = { mode: 'fresize', s: s, o: DT.clone(s), box: DT.aabb(s), hx: h.hx, hy: h.hy };
        else if (h.id === 'frot') {
          const b = DT.aabb(s), c = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
          drag = { mode: 'frot', s: s, o: DT.clone(s), c: c, a0: Math.atan2(wp.y - c.y, wp.x - c.x) };
        } else if (h.id === 'off') drag = { mode: 'offset', s: s };
        else if (h.id === 'bend') drag = { mode: 'bend', s: s };
        else {
          const p1 = h.id === 'p1', end = p1 ? { x: s.x1, y: s.y1 } : { x: s.x2, y: s.y2 }, other = p1 ? { x: s.x2, y: s.y2 } : { x: s.x1, y: s.y1 };
          drag = { mode: 'endpoint', s: s, which: h.id, ratio: s.bend ? s.bend / Math.hypot(s.x2 - s.x1, s.y2 - s.y1) : 0,
            ext: (s.type === 'line' && !DT.arcOf(s)) || s.type === 'conv' ? [{ a: other, b: end }] : null }; // a straight line: its own direction (round 32)
        }
        return;
      }
      if (s.type === 'call' && !s.locked && !e.shiftKey && !(e.ctrlKey || e.metaKey) && DT.callTextAt(s, wp)) { drag = callDrag(s, 'p2', wp, sp); return; } // round 64: its text moves that end
      const rd = radiusDotAt(sp); // a corner dot of the rectangle (round 28): rounds all four corners (Shift held: whole units)
      if (rd) {
        const o = DT.clone(s);
        drag = { mode: 'radius', s: s, o: o, cx: rd.cx, cy: rd.cy, i: rd.i, r0: DT.cornerR(s), in0: cornerIn(o, DT.toLocal(o, wp), rd) };
        return;
      }
    }
    const hit = pick(wp);
    const xl = (!hit || DT.isPlan(hit)) && pickX(wp);
    if (xl && !e.shiftKey) { // a construction line: a click selects it on its own (Delete removes it), a drag moves it (round 19b)
      DT.sel = new Set();
      DT.xsel = xl.id;
      drag = { mode: 'xmove', x: xl, o: { x: xl.x, y: xl.y }, a: wp, sp: sp, moved: false };
      DT.refresh();
      return;
    }
    if (hit && hit.locked && !e.shiftKey && !(e.ctrlKey || e.metaKey)) {
      // a locked shape is selected by a click, like in PowerPoint; dragging on it selects with a frame
      drag = { mode: 'marquee', a: wp, sp: sp, base: new Set(), click: DT.groupOf(hit), clickId: hit.id, order: null, pick: DT.newPick() };
      DT.overlay.marquee = { a: wp, b: wp };
      return;
    }
    if (hit) {
      // a click selects the whole group; Ctrl + click picks one shape inside it
      const ctrl = e.ctrlKey || e.metaKey, unit = ctrl ? [hit.id] : DT.groupOf(hit);
      let clickSelect = null;
      if (e.shiftKey) {
        const on = !DT.sel.has(hit.id);
        for (const id of unit) { if (on) DT.sel.add(id); else DT.sel.delete(id); }
        if (on) DT.notePick(unit, hit.id, true); // round 55: the order things are selected in (arrange.js)
        DT.refresh();
        if (!on) return;
      } else if (ctrl || !DT.sel.has(hit.id)) {
        DT.sel = new Set(unit);
        DT.notePick(unit, hit.id, false);
      } else if (DT.sel.size > unit.length) {
        clickSelect = unit;
      }
      const free = DT.selected().filter(function (x) { return !x.locked; }); // locked shapes stay where they are
      drag = { mode: 'move', a: wp, sp: sp, moved: false, origs: free.map(DT.clone), clickSelect: clickSelect, clickId: hit.id };
      DT.refresh();
      return;
    }
    if (!e.shiftKey) DT.sel = new Set();
    drag = { mode: 'marquee', a: wp, sp: sp, base: new Set(DT.sel), order: DT.pickOrder(), pick: DT.newPick() }; // round 55: one pick number for the whole box
    DT.overlay.marquee = { a: wp, b: wp };
    DT.refresh();
  }

  function finishCalib(b) {
    const a = calibA, dist = Math.hypot(b.x - a.x, b.y - a.y);
    calibA = null; drag = null;
    if (dist <= 0) return;
    DT.overlay = { calib: { a: a, b: b } };
    DT.requestRender();
    DT.ui.askCalibration(dist);
  }

  // "Resize": two clicks on a distance of known real length in the selection, then the
  // selection is scaled around the first point so that this distance gets the typed length.
  // The drawing scale stays as it is.
  // anyway: also when locked (a plan right after it was imported)
  DT.startRealSize = function (anyway) {
    if (!DT.sel.size) return DT.toast('Select what you want to resize first.');
    if (!anyway && DT.selected().some(function (s) { return s.locked; })) return DT.toast('The selection contains locked objects. Unlock them first.');
    DT.setTool('realsize');
    DT.toast('Click both ends of a distance whose real length you know, for example a dimension or a scale bar.', 6000);
  };
  function finishReal(b) {
    const a = realA, dist = Math.hypot(b.x - a.x, b.y - a.y);
    realA = null; drag = null;
    if (!(dist > 0)) return;
    DT.overlay = { real: { a: a, b: b } };
    DT.requestRender();
    DT.ui.askRealSize(dist).then(function (len) {
      if (len > 0) {
        const k = len / dist;
        for (const s of DT.selected()) DT.scaleShape(s, DT.clone(s), a.x, a.y, k, k);
        DT.toast(k >= 1 ? 'Enlarged ' + parseFloat(k.toPrecision(4)) + ' times.' : 'Reduced to ' + parseFloat((k * 100).toPrecision(4)) + ' %.');
      }
      DT.setTool('select');
      DT.commit();
    });
  }
  // "Rotate by reference" (round 59, his wish; replaces Straighten of round 17): click 1 = the turning point, click 2 = the
  // reference point (both snap, Shift 15° steps, Alt free); then the selection turns live with the mouse around the turning
  // point: the direction turning point -> reference point turns to the direction turning point -> mouse. Guides from the
  // turning point like the line tool's (round 44): straight on (no turn), 90°, horizontal, vertical; every other snap point
  // still counts (not the selection itself: it moves). Shift: the turn in 15° steps, Alt: free, a typed angle (anticlockwise,
  // like the line tool's angle box; Enter places it). Click 3 places it as one undo step; Esc puts everything back. Also for
  // locked objects (a locked plan or picture stays locked), several objects and groups.
  DT.startRotRef = function () {
    if (!DT.sel.size) return DT.toast('Select what you want to rotate first.');
    DT.setTool('rotref');
    DT.toast('Click the turning point, then the point that should turn (for example the end of a wall).', 6000);
  };
  DT.rotStep = function () { return DT.tool !== 'rotref' || !rotJob ? 0 : rotJob.r ? 2 : 1; }; // the bottom bar's hint (ui.js)
  function normDeg(d) { return (((d % 360) + 540) % 360) - 180; } // -180 .. 180
  function rotBegin(r) { // the reference point is placed: from now on the selection turns with the mouse
    const a = rotJob.a;
    if (Math.hypot(r.x - a.x, r.y - a.y) * DT.view.zoom < 2) return; // the same point again: wait for another one
    const sel = DT.selected();
    Object.assign(rotJob, { r: { x: r.x, y: r.y }, base: Math.atan2(r.y - a.y, r.x - a.x), origs: sel.map(DT.clone), ids: new Set(sel.map(function (x) { return x.id; })),
      doc: DT.doc, md: 0, mq: { x: r.x, y: r.y }, sp: DT.toScreen(r), deg: 0 });
    DT.overlay.real = null;
    rotShow();
  }
  function rotRestore() { // the selection exactly as it was before the turn
    for (const o of rotJob.origs) {
      const s = DT.byId(o.id);
      if (!s) continue;
      for (const k of Object.keys(s)) if (!(k in o)) delete s[k];
      Object.assign(s, DT.clone(o));
    }
  }
  // the turn for the mouse at wp (degrees, clockwise on the screen as DT.rotateShape takes it) and the point it aims at
  function rotAim(e, wp) {
    const a = rotJob.a;
    let q = wp;
    if (e.shiftKey) DT.overlay.snap = null;
    else q = snapPt(e, wp, rotJob.ids, guideSet(a, [[Math.cos(rotJob.base), Math.sin(rotJob.base)]], 'straight on'));
    if (Math.hypot(q.x - a.x, q.y - a.y) * DT.view.zoom < 1) return null; // on the turning point: no direction
    let deg = normDeg(((Math.atan2(q.y - a.y, q.x - a.x) - rotJob.base) * 180) / Math.PI);
    if (e.shiftKey) deg = normDeg(Math.round(deg / 15) * 15); // round 59: steps of the turn, so 15°, 30°, 45° ... exactly
    if (Math.abs(deg) < 1e-9) deg = 0;
    return { deg: deg, q: q };
  }
  function rotMouse(e, sp, wp) {
    const m = rotAim(e, wp);
    if (m) { rotJob.md = m.deg; rotJob.mq = m.q; }
    rotJob.sp = sp;
  }
  // the turn now: a typed angle decides alone (anticlockwise positive, like the line tool's angle box), else the mouse
  function rotDeg() { const v = typedVal(0); return tiKind() === 'rot' && v != null ? normDeg(-v) : rotJob.md; }
  function rotText(deg) {
    const v = Math.abs(deg);
    return v < 0.005 ? 'No turn' : 'Turns ' + parseFloat(v.toFixed(v < 10 ? 2 : 1)) + '° ' + (deg > 0 ? 'clockwise' : 'anticlockwise');
  }
  // the selection turned by the current angle, with the arc, the reference line and the turn at the mouse
  function rotShow() {
    const j = rotJob, deg = rotDeg(), a = j.a;
    j.deg = deg;
    for (const o of j.origs) { const s = DT.byId(o.id); if (s) DT.rotateShape(s, o, a, deg); }
    if (DT.noteMove) DT.noteMove(); // a plan turning: cheaper smoothing and no new sharp pictures until the mouse rests, as when dragging
    const q = DT.rot(j.r.x - a.x, j.r.y - a.y, deg);
    if (typedVal(0) != null) DT.overlay.snap = null; // a typed angle: the mouse no longer aims
    DT.overlay.rot = { a: a, r0: j.r, r: { x: a.x + q.x, y: a.y + q.y }, deg: deg, far: Math.hypot(j.mq.x - a.x, j.mq.y - a.y) };
    DT.overlay.label = { text: rotText(deg), x: j.sp.x, y: j.sp.y + 28 }; // under the angle box, which sits at the mouse (placeTypeIn)
    DT.refresh();
  }
  function rotFinish() {
    const deg = rotJob.deg;
    if (deg === 0) rotRestore(); // no turn: exactly as before, no undo step
    rotJob.origs = null; // placed: setTool must not put it back
    rotJob = null; drag = null;
    DT.setTool('select'); // the selection stays
    if (deg === 0) return DT.toast('Not turned.');
    DT.commit();
    DT.toast('Turned by ' + parseFloat(Math.abs(deg).toFixed(3)) + '°' + (deg > 0 ? ' clockwise.' : ' anticlockwise.'));
  }
  // "Resize by a factor" (round 60, his wish: "often I just want it twice as big"; his pick of three options): click the point
  // that stays put (it snaps, Alt free) or Enter = the middle of the selection; then a box at the mouse takes the factor (2, 0.5,
  // 150 %), the selection follows as it is typed, Enter (or a click) applies it as one undo step, Esc puts everything back. Typed
  // only: the mouse does not scale. Not for locked objects (as With two points); several objects and groups scale together.
  DT.startScaleFactor = function () {
    if (!DT.sel.size) return DT.toast('Select what you want to resize first.');
    if (DT.selected().some(function (s) { return s.locked; })) return DT.toast('The selection contains locked objects. Unlock them first.');
    DT.setTool('scalef');
    DT.toast('Click the point that stays put, or press Enter for the middle. Then type the factor: 2 = double, 0.5 = half.', 6000);
  };
  DT.facStep = function () { return DT.tool !== 'scalef' ? 0 : facJob ? 2 : 1; }; // the bottom bar's hint (ui.js)
  DT.facMiddle = function () { // Enter before the click: around the middle of the selection
    if (DT.tool !== 'scalef' || facJob) return false;
    const b = DT.boundsOf(DT.selected());
    if (!b) return false;
    const m = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
    facBegin(m, facMouse || DT.toScreen(m));
    return true;
  };
  function facBegin(a, sp) { // the point that stays put is known: from now on the box takes the factor
    const sel = DT.selected();
    if (!sel.length) { DT.setTool('select'); return DT.toast('Select what you want to resize first.'); }
    facJob = { a: { x: a.x, y: a.y }, origs: sel.map(DT.clone), doc: DT.doc, sp: sp, k: 1, b0: DT.boundsOf(sel) };
    DT.overlay.snap = null;
    facShow();
  }
  function facRestore() { // the selection exactly as it was before (as rotRestore)
    for (const o of facJob.origs) {
      const s = DT.byId(o.id);
      if (!s) continue;
      for (const k of Object.keys(s)) if (!(k in o)) delete s[k];
      Object.assign(s, DT.clone(o));
    }
  }
  // the typed factor: null = nothing typed, NaN = not a factor (0, negative, letters); "150 %" = 1.5, "1/3", "2,5" work
  function facParse(txt) {
    if (!txt) return null;
    let t = String(txt).replace(/\s+/g, ''), pc = false;
    if (/%$/.test(t)) { pc = true; t = t.slice(0, -1); }
    if (t.indexOf('%') >= 0) return NaN;
    const v = DT.calc(t, function (k) { return k ? NaN : 1; }) / (pc ? 100 : 1);
    return isFinite(v) && v > 0 ? v : NaN;
  }
  function facNum(k) { return String(parseFloat(k.toPrecision(4))); }
  function facText(k) {
    if (k == null) return 'Type the factor: 2 = double, 0.5 = half, 150 % (Enter: apply)';
    if (!(k > 0)) return 'Not a factor: type for example 2, 0.5 or 150 %';
    if (k === 1) return 'Same size';
    return k > 1 ? 'Enlarges ' + facNum(k) + ' times' : 'Reduces to ' + facNum(k * 100) + ' %';
  }
  // the selection at the typed factor around the point that stays put (from the copies taken at the start, so nothing drifts)
  function facShow() {
    const j = facJob, t = tiState(), v = facParse(t && t.text[0]), k = v > 0 ? v : 1, a = j.a;
    if (k === 1) facRestore();
    else for (const o of j.origs) { const s = DT.byId(o.id); if (s) DT.scaleShape(s, o, a.x, a.y, k, k); }
    j.k = k;
    if (DT.noteMove) DT.noteMove(); // a plan changing size: cheaper smoothing until it rests, as when dragging
    DT.overlay.fac = { a: a, b0: j.b0 };
    DT.overlay.label = { text: facText(v), x: j.sp.x, y: j.sp.y + 28 }; // under the factor box, which sits at the mouse (placeTypeIn)
    DT.refresh();
  }
  function facApply() { // Enter or a click: the typed factor counts; nothing typed or a wrong value: a hint, it waits
    const t = tiState(), v = facParse(t && t.text[0]);
    if (!(v > 0)) { DT.toast('Type the factor, for example 2 (double), 0.5 (half) or 150 %, then Enter.'); return; }
    facShow();
    const k = facJob.k;
    if (k === 1) facRestore(); // the same size: exactly as before, no undo step
    facJob.origs = null; // applied: setTool must not put it back
    facJob = null;
    DT.setTool('select'); // the selection stays
    if (k === 1) return DT.toast('Not resized.');
    DT.commit();
    DT.toast(k > 1 ? 'Enlarged ' + facNum(k) + ' times.' : 'Reduced to ' + facNum(k * 100) + ' %.');
  }
  // "Set zero point": one click (snapping) makes that point X 0, Y 0
  DT.startOrigin = function () {
    DT.setTool('origin');
    DT.toast('Click the point that should become the zero point (X 0, Y 0). Esc: cancel.', 6000);
  };
  // The export window (round 24): the Export dialog steps aside and the user clicks two corners (or drags);
  // resolves with the rectangle in world units, or null (Esc, another tool). Zoom and pan work in between.
  DT.drawExportWin = function () {
    DT.setTool('exwin');
    return new Promise(function (resolve) { winJob = resolve; });
  };
  function winRect(a, b) { return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) }; }
  function finishWin(b) {
    const r = winRect(winA, b);
    winA = null; drag = null; DT.overlay.exwin = null; DT.overlay.label = null; DT.overlay.snap = null;
    if (Math.min(r.w, r.h) * DT.view.zoom < 4) { DT.toast('Click one corner and then the opposite corner of the part you want to export.'); return DT.refresh(); }
    const j = winJob;
    winJob = null;
    DT.setTool('select');
    if (j) j(r);
  }
  function winLabel(r) { return DT.fmt(r.w, false) + ' × ' + DT.fmt(r.h); }
  function insideFull(s, wp) { // on the whole image of a picture, also the cropped-away part
    const f = DT.fullFrame(s), q = DT.toLocal(s, wp);
    return q.x >= f.x && q.x <= f.x + f.w && q.y >= f.y && q.y <= f.y + f.h;
  }

  // middle button: no browser scrolling; right button while a text is edited: the editor keeps the focus
  canvas.addEventListener('mousedown', function (e) { if (e.button === 1 || (e.button === 2 && DT.editingId)) e.preventDefault(); });
  // Right-click (round 18): a menu with Cut, Copy, Paste ... (ui.js). On an object that is not selected yet it
  // becomes the selection first (whole group, as a left click). Not while a text is edited (the editor
  // keeps the browser's own menu with the spelling suggestions), not halfway through a drag, a
  // dimension, a measurement, Resize, Rotate by reference, cropping and the like.
  const MENU_TOOLS = new Set(['select', 'pan', 'rect', 'round', 'ellipse', 'triangle', 'rtriangle', 'diamond', 'pentagon', 'hexagon', 'octagon', 'cloud', 'line', 'pline', 'pipe', 'conv', 'arrow', 'arc', 'free', 'text', 'call', 'dim', 'measure', 'bgcut', 'xline', 'snappt']);
  canvas.addEventListener('contextmenu', function (e) {
    e.preventDefault();
    if (DT.segType.active() && !DT.spaceDown) return DT.segType.cancel(); // round 43: a right-click puts the piece back
    if (pl && !DT.spaceDown) { drag = null; return DT.setTool('select'); } // a polyline being drawn: finished, no menu
    if (DT.tool === 'fcrop' && !DT.spaceDown) return DT.picEdit.finish(); // a free crop: the outline is closed, like a polyline (round 35)
    if (DT.tool === 'node' && !drag && !DT.spaceDown) return DT.points.menu(e, pos(e), DT.fromScreen(pos(e))); // Edit points: a menu for the point
    if (DT.trim.owns(DT.tool) && !drag && !DT.spaceDown) return DT.trim.menu(); // Cut, Extend, Offset (round 39): done, like Enter
    if (DT.editingId || drag || dimJob || measA || calibA || realA || rotJob || facJob || xA || drawA || callA || DT.spaceDown || !MENU_TOOLS.has(DT.tool)) return;
    const sp = pos(e), hit = pick(DT.fromScreen(sp));
    if (DT.tool !== 'select') DT.setTool('select');
    DT.overlay.snap = null;
    if (hit && !DT.sel.has(hit.id)) { DT.sel = new Set(DT.groupOf(hit)); DT.notePick(DT.sel, hit.id, false); }
    DT.refresh();
    DT.ui.contextMenu(e.clientX, e.clientY, sp, !!hit, hit);
  });

  canvas.addEventListener('pointerdown', function (e) {
    if (e.button === 2) return; // right button: the menu above (and a text being edited stays open)
    if (DT.editingId && DT.tool === 'call' && e.button === 0) { ta.blur(); return; } // round 64: a click outside finishes the callout's text, nothing more
    if (DT.editingId) ta.blur();
    const sp = pos(e), wp = DT.fromScreen(sp), t = DT.tool;
    if (e.button === 1 || (e.button === 0 && (DT.spaceDown || t === 'pan'))) {
      canvas.setPointerCapture(e.pointerId);
      drag = { mode: 'pan', sx: sp.x, sy: sp.y, ox: DT.view.ox, oy: DT.view.oy, mid: e.button === 1, t0: performance.now(), far: false };
      canvas.style.cursor = DT.PAN_DRAG_CURSOR;
      return;
    }
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    if (DT.segType.active()) { DT.segType.down(); return; } // round 43: the piece moved with a click on its middle grip is placed
    if (t === 'select') return downSelect(e, sp, wp);
    if (t === 'node') return DT.points.down(e, sp, wp); // Edit points (points.js)
    if (t === 'array') return DT.array.down(e, sp, wp); // the array panel is open: a click only picks its centre (array.js)
    if (DT.picEdit.owns(t)) return DT.picEdit.down(e, sp, wp); // free crop, see-through colour, pick areas (round 35, picedit.js)
    if (DT.trim.owns(t)) return DT.trim.down(e, sp, wp); // Cut, Extend, Offset (round 39, trim.js)
    const sw = SNAP_TOOLS.has(t) ? snapDraw(e, wp) : wp; // the point after snapping (round 44: with the direction guides of a line or polyline being drawn)
    if (t === 'exwin') { // the export window: click both corners, or drag from one to the other
      if (!winA) { winA = sw; DT.overlay.exwin = { a: sw, b: sw }; drag = { mode: 'exwin', sp: sp }; }
      else finishWin(sw);
      return;
    }
    if (t === 'brush') {
      const hit = pick(wp);
      if (!brushStyle) { // the pick step (round 38): an object gives its style, a click beside nothing does nothing
        const st = hit && !DT.isPlan(hit) && styleOf(hit);
        if (st) { brushStyle = st; brushHoverAt(wp); DT.refresh(); }
        return;
      }
      if (hit) { DT.applyTo(hit, brushStyle); DT.sel = new Set([hit.id]); DT.commit(); }
      DT.tool = 'select'; DT.brushHover = null; canvas.style.cursor = 'default'; DT.refresh();
      return;
    }
    if (t === 'calibrate') {
      if (!calibA) { calibA = sw; drag = { mode: 'calib', sp: sp }; }
      else { const q = e.shiftKey ? snapAngle(calibA, wp) : sw; DT.overlay.snap = null; finishCalib(q); }
      return;
    }
    if (t === 'realsize') {
      if (!realA) { realA = sw; drag = { mode: 'real', sp: sp }; }
      else { const q = e.shiftKey ? snapAngle(realA, wp) : sw; DT.overlay.snap = null; finishReal(q); }
      return;
    }
    if (t === 'rotref') { // round 59: the turning point, the reference point (click both, or drag from one to the other), then where it points
      if (!rotJob) { rotJob = { a: sw }; drag = { mode: 'rotpt', sp: sp }; DT.refresh(); } // the bottom bar asks for the reference point
      else if (!rotJob.r) { rotBegin(e.shiftKey ? snapAngle(rotJob.a, wp) : sw); DT.overlay.snap = null; }
      else { tiMouse(e, wp, sw); rotMouse(e, sp, wp); rotShow(); rotFinish(); }
      return;
    }
    if (t === 'scalef') { // round 60: the point that stays put; then a click applies the typed factor, like Enter
      if (!facJob) facBegin(sw, sp); else facApply();
      return;
    }
    if (t === 'origin') {
      DT.doc.origin = { x: sw.x, y: sw.y };
      DT.overlay.snap = null;
      DT.setTool('select');
      DT.commit();
      DT.toast('This point is now X 0, Y 0. Undo brings the old zero point back.');
      return;
    }
    if (t === 'xline') { // construction lines; the tool stays for the next one
      if (DT.xlineKind === 'cross') { // a horizontal and a vertical line through the point
        addXlines([DT.makeXline(sw, { x: sw.x + 1, y: sw.y }), DT.makeXline(sw, { x: sw.x, y: sw.y + 1 })]);
        DT.overlay.xline = null;
      } else if (!xA) { xA = DT.xlineFirst = sw; drag = { mode: 'xpt', sp: sp }; } // click both points, or drag from one to the other
      else { const q = e.shiftKey ? snapAngle(xA, wp) : sw; tiMouse(e, wp, q); finishXline(xlineEnd(q)); }
      DT.refresh();
      return;
    }
    if (t === 'snappt') { // a snap point (round 23) where it snapped; the tool stays, the new point is selected (Esc keeps it, for Ctrl+G)
      const s = { id: DT.newId(), type: 'snap', x: sw.x, y: sw.y };
      DT.doc.shapes.push(s);
      DT.sel = new Set([s.id]);
      DT.overlay.snap = null;
      DT.commit();
      return;
    }
    if (t === 'crop') { // handles crop, dragging on the picture moves the frame over it
      const s = DT.byId(DT.cropId);
      const h = s && DT.handles(s).find(function (h) { return Math.hypot(h.x - sp.x, h.y - sp.y) <= 8; });
      if (h) { drag = { mode: 'crop', s: s, o: DT.clone(s), hx: h.hx, hy: h.hy }; return; }
      if (s && insideFull(s, wp)) { drag = { mode: 'cropmove', s: s, o: DT.clone(s), a: wp }; return; }
      DT.setTool('select'); // a click elsewhere ends cropping
      return downSelect(e, sp, wp);
    }
    if (t === 'bgcut') {
      if (!DT.hasPlans()) return DT.toast('There is no plan to cut from.');
      drag = { mode: 'bgcut', a: sw };
      DT.overlay.cut = { a: sw, b: sw };
      return;
    }
    if (t === 'measure') { // drag from point to point, or click the two points one after the other
      if (!measA) { measA = sw; DT.overlay.measure = { a: sw, b: sw }; drag = { mode: 'measure', sp: sp }; }
      else { DT.overlay.measure.b = e.shiftKey ? snapAngle(measA, wp) : sw; measA = null; DT.overlay.snap = null; }
      DT.refresh();
      return;
    }
    if (t === 'arc') { // like a dimension: both ends (click or drag), then click where the middle of the arc goes
      if (!dimJob) { dimJob = { stage: 1, a: sw, arc: true }; DT.draft = makeShape('line', sw, sw, false); drag = { mode: 'dimpt', sp: sp }; }
      else if (dimJob.stage === 1) { dimSecondPoint(e.shiftKey ? snapAngle(dimJob.a, wp) : sw); DT.overlay.snap = null; }
      else {
        const s = DT.draft;
        s.id = DT.newId();
        DT.doc.shapes.push(s);
        DT.setTool('select');
        DT.sel = new Set([s.id]);
        DT.commit();
      }
      DT.refresh();
      return;
    }
    if (t === 'dim') { // first point, second point (click or drag), then click where the line goes
      if (!dimJob) { dimJob = { stage: 1, a: sw }; DT.draft = makeDim(sw, sw); drag = { mode: 'dimpt', sp: sp }; DT.sel = new Set(); }
      else if (dimJob.stage === 1) { dimSecondPoint(e.shiftKey ? snapAngle(dimJob.a, wp) : sw); DT.overlay.snap = null; }
      else {
        const s = DT.draft;
        s.id = DT.newId();
        DT.doc.shapes.push(s);
        DT.draft = null; dimJob = null;
        DT.sel = new Set([s.id]); // selected like every new shape (Ctrl+C, Ctrl+D, style); the tool stays for the next one
        DT.commit();
      }
      DT.refresh();
      return;
    }
    if (t === 'pline' || t === 'pipe') { // point after point (round 31: a pipe the same way) (a drag draws a piece from where it was pressed); Shift: 15° from the last point
      let p = pl && e.shiftKey ? snapAngle(plLast(), wp) : sw;
      if (pl) { tiMouse(e, wp, sw); p = lineEnd(plLast(), p); } // a typed length / angle of this piece (round 28)
      if (!pl) { pl = { nodes: [{ x: p.x, y: p.y }], src: null, base: 0, rubber: null, pipe: t === 'pipe' }; plShow(); }
      else addPlPt(p);
      if (pl) drag = { mode: 'plpt', sp: sp };
      DT.overlay.snap = null;
      DT.refresh();
      return;
    }
    if (t === 'free') {
      drag = { mode: 'free', last: sp, pts: [[wp.x, wp.y]], sample: 1.5 / DT.view.zoom };
      DT.draft = makeFree(drag.pts, drag.sample, false);
      return;
    }
    if (t === 'call') { // round 64: click the tip on the object, then where the text goes (or drag from one to the other)
      if (!callA) { callA = sw; DT.sel = new Set(); DT.draft = callDraft(sw, e); drag = { mode: 'callpt', sp: sp }; }
      else drag = { mode: 'callpt2', sp: sp }; // placed when the button comes up (the editor must keep the focus)
      DT.refresh();
      return;
    }
    if (t === 'text') { drag = { mode: 'text', a: sw }; return; }
    if (drawA) { // second click of a shape started with a click; typed sizes (round 28) count, the mouse gives the rest
      tiMouse(e, wp, sw);
      const s = typedShape();
      if (s.type === 'line' || s.type === 'conv' ? Math.hypot(s.x2 - s.x1, s.y2 - s.y1) * DT.view.zoom < 1 : Math.max(s.w, s.h) * DT.view.zoom < 1) return; // the same point: wait for another one
      finishDrawA(s);
      return;
    }
    drag = { mode: 'draw', a: sw, sp: sp, moved: false };
    DT.draft = makeShape(t, sw, sw, false);
  });

  canvas.addEventListener('pointermove', function (e) {
    const sp = pos(e);
    let wp = DT.fromScreen(sp);
    if (drag && drag.mode === 'pan') { // panning works in every tool, also halfway through a measurement
      if (Math.hypot(sp.x - drag.sx, sp.y - drag.sy) >= MID_MOVE) drag.far = true; // round 44: no longer a click of the wheel
      DT.view.ox = drag.ox + sp.x - drag.sx;
      DT.view.oy = drag.oy + sp.y - drag.sy;
      DT.refresh();
      return;
    }
    if (!drag && DT.segType.move(e, sp, wp)) return; // round 43: the piece follows the mouse after a click on its middle grip
    if (DT.tool === 'node' && !drag) return DT.points.move(e, sp, wp); // Edit points (points.js)
    if (DT.tool === 'array') return DT.array.move(e, sp, wp); // picking the centre of a polar array
    if (DT.picEdit.owns(DT.tool) && !drag) return DT.picEdit.move(e, sp, wp); // round 35 (picedit.js)
    if (DT.trim.owns(DT.tool) && !drag) return DT.trim.move(e, sp, wp); // round 39 (trim.js)
    if (callA && DT.tool === 'call' && DT.draft && (!drag || drag.mode === 'callpt' || drag.mode === 'callpt2')) { // round 64: the text end follows the mouse
      const b = callPoint(e, wp);
      DT.draft.x2 = b.x; DT.draft.y2 = b.y;
      DT.requestRender();
      return;
    }
    if (dimJob) {
      const s = DT.draft;
      if (dimJob.stage === 1) { const b = e.shiftKey ? snapAngle(dimJob.a, wp) : snapPt(e, wp); s.x2 = b.x; s.y2 = b.y; }
      else if (dimJob.arc) { setBend(s, snapPt(e, wp)); DT.overlay.label = { text: sizeLabel(s), x: sp.x, y: sp.y }; }
      else { const g = DT.dimGeom(s); s.offset = (wp.x - s.x1) * g.nx + (wp.y - s.y1) * g.ny; }
      DT.refresh();
      return;
    }
    if (calibA) {
      wp = e.shiftKey ? snapAngle(calibA, wp) : snapPt(e, wp);
      DT.overlay.calib = { a: calibA, b: wp };
      DT.overlay.label = { text: 'At the current scale: ' + DT.fmt(Math.hypot(wp.x - calibA.x, wp.y - calibA.y)), x: sp.x, y: sp.y };
      DT.requestRender();
      return;
    }
    if (realA) {
      wp = e.shiftKey ? snapAngle(realA, wp) : snapPt(e, wp);
      DT.overlay.real = { a: realA, b: wp };
      DT.overlay.label = { text: 'Now ' + DT.fmt(Math.hypot(wp.x - realA.x, wp.y - realA.y)), x: sp.x, y: sp.y };
      DT.requestRender();
      return;
    }
    if (rotJob && DT.tool === 'rotref') { // round 59: the reference point follows the mouse, then the selection turns with it
      if (rotJob.r) { if (DT.spaceDown) return; rotMouse(e, sp, wp); rotShow(); return; }
      wp = e.shiftKey ? snapAngle(rotJob.a, wp) : snapPt(e, wp);
      DT.overlay.real = { a: rotJob.a, b: wp };
      DT.overlay.label = { text: 'Click the point that should turn', x: sp.x, y: sp.y };
      DT.requestRender();
      return;
    }
    if (DT.tool === 'scalef') { // round 60: before the click the point snaps; then the factor box follows the mouse (the mouse does not scale)
      if (facJob) { if (!DT.spaceDown) { facJob.sp = sp; if (DT.overlay.label) { DT.overlay.label.x = sp.x; DT.overlay.label.y = sp.y + 28; } DT.requestRender(); } return; }
      facMouse = sp;
      snapPt(e, wp);
      DT.overlay.label = { text: 'Click the point that stays put (Enter: the middle)', x: sp.x, y: sp.y };
      DT.requestRender();
      return;
    }
    if (winA) { // the export window follows the mouse
      DT.overlay.exwin = { a: winA, b: snapPt(e, wp) };
      DT.overlay.label = { text: winLabel(winRect(winA, DT.overlay.exwin.b)), x: sp.x, y: sp.y };
      DT.requestRender();
      return;
    }
    if (measA) {
      DT.overlay.measure.b = e.shiftKey ? snapAngle(measA, wp) : snapPt(e, wp);
      DT.refresh();
      return;
    }
    if (drawA) { // a shape started with a click: its other corner (or end) follows the mouse until the next click
      // its sizes show in the two boxes on the shape (round 28; they replaced the label at the mouse), typed ones stay
      tiMouse(e, wp, snapDraw(e, wp));
      DT.draft = typedShape();
      DT.refresh(); // the W / H fields of the bar show the size too
      return;
    }
    if (pl) { // a polyline: the next piece follows the mouse (also while a piece is dragged); a typed length / angle stays
      const a = plLast(), b = e.shiftKey ? snapAngle(a, wp) : snapDraw(e, wp);
      tiMouse(e, wp, b);
      pl.rubber = lineEnd(a, b);
      plShow();
      DT.refresh();
      return;
    }
    if (xA) { // second point of a construction line: the line follows the mouse; a typed angle (round 44c) stays
      const b = e.shiftKey ? snapAngle(xA, wp) : snapDraw(e, wp);
      tiMouse(e, wp, b);
      xlineShow(b);
      if (drag && drag.mode === 'xpt') DT.overlay.label = { text: parseFloat(((Math.atan2(-(b.y - xA.y), b.x - xA.x) * 180) / Math.PI).toFixed(1)) + '°', x: sp.x, y: sp.y }; // dragging: the angle at the mouse, no box
      DT.requestRender();
      return;
    }
    if (!drag) {
      if (DT.tool === 'select' && !DT.spaceDown) {
        const h = pick(wp);
        const xh = xlineHandle(sp);
        radiusHover(wp);
        const rd = !handleCursor(sp) && radiusDotAt(sp); // a corner dot (round 28): the cursor along its diagonal
        canvas.style.cursor = xh ? (xh.which === 'turn' ? rotateCursor(Math.atan2(xh.side * xh.x.dx, -xh.side * xh.x.dy) * 180 / Math.PI) : 'move') : handleCursor(sp) || (rd ? radiusCursor(rd) : h && !h.locked ? 'move' : (!h || DT.isPlan(h)) && pickX(wp) ? 'move' : 'default');
        if (DT.contHover(sp)) canvas.style.cursor = 'pointer'; // the + at an end of the selected line (round 21)
        const tip = rd ? 'Corner radius' : '', was = DT.overlay.label && DT.overlay.label.text === 'Corner radius';
        if (tip) DT.overlay.label = { text: tip, x: sp.x, y: sp.y }; else if (was) DT.overlay.label = null;
        if (tip || was) DT.requestRender();
        hoverSeg(wp);
      }
      else if (DT.tool === 'brush' && !DT.spaceDown) brushHoverAt(wp);
      else if (DT.tool === 'crop' && !DT.spaceDown) {
        const c = DT.byId(DT.cropId);
        canvas.style.cursor = handleCursor(sp) || (c && insideFull(c, wp) ? 'move' : 'default');
      }
      else if (SNAP_TOOLS.has(DT.tool)) { // show where the first point would snap
        const q = snapPt(e, wp);
        if (DT.tool === 'xline' && DT.xlineKind === 'cross') DT.overlay.xline = [DT.makeXline(q, { x: q.x + 1, y: q.y }), DT.makeXline(q, { x: q.x, y: q.y + 1 })];
        DT.requestRender();
      }
      return;
    }
    const d = drag, s = d.s;
    if (d.mode === 'free') {
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      for (const ev of evs.length ? evs : [e]) {
        const q = pos(ev);
        if (Math.hypot(q.x - d.last.x, q.y - d.last.y) < 1.5) continue;
        d.last = q;
        const w = DT.fromScreen(q);
        d.pts.push([w.x, w.y]);
      }
      // the preview is smoothed like the result; at most every 30 ms so long lines stay fluent
      const now = performance.now();
      if (!d.smoothedAt || now - d.smoothedAt > 30) {
        DT.draft = makeFree(d.pts, d.sample, false);
        d.smoothedAt = performance.now();
      }
      DT.requestRender();
      return;
    } else if (d.mode === 'draw') {
      if (Math.hypot(sp.x - d.sp.x, sp.y - d.sp.y) > 3) d.moved = true;
      const line = DT.tool === 'line' || DT.tool === 'arrow' || DT.tool === 'conv';
      if (circleTool()) { // from the centre (round 30): the diameter at the mouse, Shift a free oval from the centre
        DT.draft = circleShape(d.a, snapPt(e, wp), e.shiftKey);
        DT.overlay.label = { text: e.shiftKey ? sizeLabel(DT.draft) : 'Ø ' + DT.fmt(DT.draft.w), x: sp.x, y: sp.y };
      } else {
        DT.draft = makeShape(DT.tool, d.a, line && e.shiftKey ? wp : snapDraw(e, wp), e.shiftKey);
        DT.overlay.label = { text: sizeLabel(DT.draft), x: sp.x, y: sp.y };
      }
    } else if (d.mode === 'move') {
      if (Math.hypot(sp.x - d.sp.x, sp.y - d.sp.y) > 3) d.moved = true;
      if (!d.moved || !d.origs.length) return;
      let dx = wp.x - d.a.x, dy = wp.y - d.a.y, fixed = null;
      if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) { dy = 0; fixed = 'y'; } else { dx = 0; fixed = 'x'; } }
      if (DT.snapOn && !e.altKey) { const m = DT.snapMove(d, dx, dy, fixed); dx = m.dx; dy = m.dy; } else DT.overlay.snap = null;
      for (const o of d.origs) DT.moveFrom(DT.byId(o.id), o, dx, dy);
    } else if (d.mode === 'resize') {
      wp = snapPt(e, wp, [s.id]);
      const o = d.o, v = DT.rot(wp.x - d.anchor.x, wp.y - d.anchor.y, -o.rot);
      let nw = d.hx ? Math.abs(v.x) : o.w, nh = d.hy ? Math.abs(v.y) : o.h;
      if (e.shiftKey || o.lockAspect) { // keep the proportions
        if (d.hx && d.hy) {
          const k = Math.max(nw / o.w, nh / o.h);
          nw = o.w * k; nh = o.h * k;
          v.x = (Math.sign(v.x) || d.hx) * nw; v.y = (Math.sign(v.y) || d.hy) * nh;
        } else if (d.hx) nh = (o.h * nw) / o.w;
        else nw = (o.w * nh) / o.h;
      }
      const c = DT.rot(d.hx ? v.x / 2 : 0, d.hy ? v.y / 2 : 0, o.rot);
      s.x = d.anchor.x + c.x; s.y = d.anchor.y + c.y;
      s.w = Math.max(nw, 0.01); s.h = Math.max(nh, 0.01);
      DT.overlay.label = { text: sizeLabel(s), x: sp.x, y: sp.y };
    } else if (d.mode === 'radius') { // a corner dot: all four corners (round 28), all corners of a polygon (round 34b)
      const r = dragRadius(d, s, wp, e.shiftKey);
      DT.overlay.label = { text: 'R ' + DT.fmt(r), x: sp.x, y: sp.y };
    } else if (d.mode === 'rotate') {
      let a = (Math.atan2(wp.y - s.y, wp.x - s.x) * 180) / Math.PI + 90;
      a = e.shiftKey ? Math.round(a / 15) * 15 : Math.round(a * 10) / 10;
      if (a > 180) a -= 360;
      s.rot = a;
      DT.overlay.label = { text: a + '°', x: sp.x, y: sp.y };
    } else if (d.mode === 'callend') { // round 64: one end of a callout; the text end gets the guides from the tip
      if (Math.hypot(sp.x - d.sp.x, sp.y - d.sp.y) > 3) d.moved = true;
      if (!d.moved) return;
      const other = d.which === 'p1' ? { x: s.x2, y: s.y2 } : { x: s.x1, y: s.y1 };
      let q = { x: wp.x + d.off.x, y: wp.y + d.off.y };
      q = e.shiftKey ? snapAngle(other, q, [s.id]) : snapPt(e, q, [s.id], d.which === 'p2' ? guideSet(other, piecesAt(other), 'straight on') : null);
      if (d.which === 'p1') { s.x1 = q.x; s.y1 = q.y; } else { s.x2 = q.x; s.y2 = q.y; }
    } else if (d.mode === 'callw') { // round 64: the width of a note; its text wraps, its height follows
      if (Math.hypot(sp.x - d.sp.x, sp.y - d.sp.y) > 1) d.moved = true;
      const G = DT.callGeom(s);
      s.w = Math.round(Math.max(DT.CALL_MIN_W * G.f, (wp.x - s.x2) * G.dir) * 100) / 100;
    } else if (d.mode === 'endpoint' && s.type === 'conv') { // a conveyor (round 50): the end moves only along its axis, the width stays
      const other = d.which === 'p1' ? { x: s.x2, y: s.y2 } : { x: s.x1, y: s.y1 }, en = d.ext[0].b;
      const L0 = Math.hypot(en.x - other.x, en.y - other.y) || 1, ux = (en.x - other.x) / L0, uy = (en.y - other.y) / L0;
      wp = snapPt(e, wp, [s.id], d.ext);
      const t = Math.max(2 / DT.view.zoom, (wp.x - other.x) * ux + (wp.y - other.y) * uy);
      if (d.which === 'p1') { s.x1 = other.x + ux * t; s.y1 = other.y + uy * t; } else { s.x2 = other.x + ux * t; s.y2 = other.y + uy * t; }
      DT.overlay.label = { text: 'L ' + DT.fmt(t), x: sp.x, y: sp.y };
    } else if (d.mode === 'crot') { // a conveyor (round 50): turns around its middle; Shift: its angle in 15° steps
      let a = ((Math.atan2(wp.y - d.c.y, wp.x - d.c.x) - d.a0) * 180) / Math.PI;
      if (e.shiftKey) { const g = (d.ang0 * 180) / Math.PI; a = Math.round((g + a) / 15) * 15 - g; } else a = Math.round(a * 10) / 10;
      DT.rotateShape(s, d.o, d.c, a);
      DT.overlay.label = { text: parseFloat(((-Math.atan2(s.y2 - s.y1, s.x2 - s.x1) * 180) / Math.PI).toFixed(1)) + '°', x: sp.x, y: sp.y };
    } else if (d.mode === 'endpoint') {
      const other = d.which === 'p1' ? { x: s.x2, y: s.y2 } : { x: s.x1, y: s.y1 };
      wp = e.shiftKey ? snapAngle(other, wp, [s.id]) : snapPt(e, wp, [s.id], d.ext);
      if (d.which === 'p1') { s.x1 = wp.x; s.y1 = wp.y; } else { s.x2 = wp.x; s.y2 = wp.y; }
      if (d.ratio) s.bend = d.ratio * Math.hypot(s.x2 - s.x1, s.y2 - s.y1); // a bent line keeps its form
      DT.overlay.label = { text: sizeLabel(s), x: sp.x, y: sp.y };
    } else if (d.mode === 'seg') { // a middle grip (round 32, points.js)
      if (Math.hypot(sp.x - d.sp.x, sp.y - d.sp.y) > 3) d.moved = true;
      if (!d.moved) return;
      DT.overlay.label = { text: DT.segMove(d, s, wp, e), x: sp.x, y: sp.y };
    } else if (d.mode === 'fresize') { // freehand: scale the points away from the opposite side
      wp = snapPt(e, wp, [s.id]);
      const b = d.box, o = d.o;
      const ax = d.hx > 0 ? b.x : d.hx < 0 ? b.x + b.w : b.x + b.w / 2;
      const ay = d.hy > 0 ? b.y : d.hy < 0 ? b.y + b.h : b.y + b.h / 2;
      let sx = d.hx && b.w ? (wp.x - ax) / (d.hx * b.w) : 1;
      let sy = d.hy && b.h ? (wp.y - ay) / (d.hy * b.h) : 1;
      if (e.shiftKey || o.lockAspect) {
        if (d.hx && d.hy) { const k = Math.max(Math.abs(sx), Math.abs(sy)); sx = (Math.sign(sx) || 1) * k; sy = (Math.sign(sy) || 1) * k; }
        else if (d.hx) sy = Math.abs(sx);
        else sx = Math.abs(sy);
      }
      DT.scalePts(s, o, ax, ay, sx, sy);
      const nb = DT.aabb(s);
      DT.overlay.label = { text: DT.fmt(nb.w, false) + ' × ' + DT.fmt(nb.h), x: sp.x, y: sp.y };
    } else if (d.mode === 'frot') { // freehand: turn the points around the centre
      let a = ((Math.atan2(wp.y - d.c.y, wp.x - d.c.x) - d.a0) * 180) / Math.PI;
      a = e.shiftKey ? Math.round(a / 15) * 15 : Math.round(a);
      DT.mapPts(s, d.o, function (p) { const r = DT.rot(p[0] - d.c.x, p[1] - d.c.y, a); return [d.c.x + r.x, d.c.y + r.y]; });
      if (s.type === 'poly') s.rot = DT.turnAngle((d.o.rot || 0) + a); // a free shape's label turns with it
      a = ((a % 360) + 540) % 360 - 180;
      DT.overlay.label = { text: a + '°', x: sp.x, y: sp.y };
    } else if (d.mode === 'mresize') { // several shapes: scale away from the opposite side
      wp = snapPt(e, wp, DT.sel);
      const b = d.box;
      const ax = d.hx > 0 ? b.x : d.hx < 0 ? b.x + b.w : b.x + b.w / 2;
      const ay = d.hy > 0 ? b.y : d.hy < 0 ? b.y + b.h : b.y + b.h / 2;
      let sx = d.hx && b.w ? Math.max(0.01, (wp.x - ax) / (d.hx * b.w)) : 1;
      let sy = d.hy && b.h ? Math.max(0.01, (wp.y - ay) / (d.hy * b.h)) : 1;
      if (e.shiftKey) {
        if (d.hx && d.hy) sx = sy = Math.max(sx, sy);
        else if (d.hx) sy = sx;
        else sx = sy;
      }
      for (const o of d.origs) DT.scaleShape(DT.byId(o.id), o, ax, ay, sx, sy);
      const nb = DT.boundsOf(DT.selected());
      DT.overlay.label = { text: DT.fmt(nb.w, false) + ' × ' + DT.fmt(nb.h), x: sp.x, y: sp.y };
    } else if (d.mode === 'mrot') { // several shapes: turn around the middle
      let a = ((Math.atan2(wp.y - d.c.y, wp.x - d.c.x) - d.a0) * 180) / Math.PI;
      a = e.shiftKey ? Math.round(a / 15) * 15 : Math.round(a);
      for (const o of d.origs) DT.rotateShape(DT.byId(o.id), o, d.c, a);
      a = ((a % 360) + 540) % 360 - 180;
      DT.overlay.label = { text: a + '°', x: sp.x, y: sp.y };
    } else if (d.mode === 'crop') { // picture: the frame edge follows the mouse, the image stays put
      wp = snapPt(e, wp, [s.id]);
      const o = d.o, f = DT.fullFrame(o, true), q = DT.toLocal(o, wp), c = o.crop.slice(), im = o.type === 'image' && DT.doc.images[o.img];
      const mx = im ? 2 / im.w : 0.001, my = im ? 2 / im.h : 0.001; // at least 2 pixels stay
      const hx = o.flip ? -d.hx : d.hx; // a mirrored picture: the left handle moves the image's right edge
      if (o.flip) q.x = -q.x;
      const fx = Math.max(0, Math.min(1, (q.x - f.x) / f.w)), fy = Math.max(0, Math.min(1, (q.y - f.y) / f.h));
      if (hx < 0) c[0] = Math.min(fx, c[2] - mx); else if (hx > 0) c[2] = Math.max(fx, c[0] + mx);
      if (d.hy < 0) c[1] = Math.min(fy, c[3] - my); else if (d.hy > 0) c[3] = Math.max(fy, c[1] + my);
      DT.setCrop(s, o, c);
      DT.overlay.label = { text: sizeLabel(s), x: sp.x, y: sp.y };
    } else if (d.mode === 'cropmove') { // picture: move the crop frame over the image
      const o = d.o, f = DT.fullFrame(o), c = o.crop, v = DT.rot(wp.x - d.a.x, wp.y - d.a.y, -(o.rot || 0));
      const dx = Math.max(-c[0], Math.min(1 - c[2], (o.flip ? -v.x : v.x) / f.w)), dy = Math.max(-c[1], Math.min(1 - c[3], v.y / f.h));
      DT.setCrop(s, o, [c[0] + dx, c[1] + dy, c[2] + dx, c[3] + dy]);
    } else if (d.mode === 'bgcut') { // frame over the background plan
      wp = snapPt(e, wp);
      DT.overlay.cut.b = wp;
      DT.overlay.label = { text: DT.fmt(Math.abs(wp.x - d.a.x), false) + ' × ' + DT.fmt(Math.abs(wp.y - d.a.y)), x: sp.x, y: sp.y };
    } else if (d.mode === 'bend') { // bent line: its middle follows the mouse; close to straight = straight
      setBend(s, e.altKey ? wp : snapPt(e, wp, [s.id]));
      DT.overlay.label = { text: sizeLabel(s), x: sp.x, y: sp.y };
    } else if (d.mode === 'offset') { // dimension: move the dimension line sideways
      const g = DT.dimGeom(s);
      s.offset = (wp.x - s.x1) * g.nx + (wp.y - s.y1) * g.ny;
    } else if (d.mode === 'xmove') { // a construction line: its point follows the mouse and snaps (Shift: only across or along)
      if (Math.hypot(sp.x - d.sp.x, sp.y - d.sp.y) > 3) d.moved = true;
      if (!d.moved) return;
      let dx = wp.x - d.a.x, dy = wp.y - d.a.y;
      if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
      let p = { x: d.o.x + dx, y: d.o.y + dy };
      if (!e.shiftKey) p = snapPt(e, p, [d.x.id]); else DT.overlay.snap = null;
      d.x.x = p.x; d.x.y = p.y;
      delete d.x.x2; delete d.x.y2;
      const c = DT.coordOf(p);
      DT.overlay.label = { text: 'X ' + DT.fmt(c.x, false) + '   Y ' + DT.fmt(c.y), x: sp.x, y: sp.y };
    } else if (d.mode === 'xturn') { // a construction line turns around its point; the line goes through the (snapped) mouse
      const m = e.shiftKey ? snapAngle(d.pivot, wp, [d.x.id]) : snapPt(e, wp, [d.x.id]);
      let ux = m.x - d.pivot.x, uy = m.y - d.pivot.y;
      const l = Math.hypot(ux, uy);
      if (l * DT.view.zoom < 2) return;
      ux /= l; uy /= l;
      d.x.dx = ux * d.side; d.x.dy = uy * d.side; // the handle stays on its side of the point
      delete d.x.x2; delete d.x.y2;
      d.moved = true;
      DT.overlay.label = { text: parseFloat((((Math.atan2(-uy, ux) * 180) / Math.PI + 360) % 180).toFixed(1)) + '°', x: sp.x, y: sp.y };
    } else if (d.mode === 'marquee') {
      DT.overlay.marquee.b = wp;
      const x0 = Math.min(d.a.x, wp.x), x1 = Math.max(d.a.x, wp.x), y0 = Math.min(d.a.y, wp.y), y1 = Math.max(d.a.y, wp.y);
      DT.sel = new Set(d.base);
      for (const t of DT.doc.shapes) {
        if (t.locked) continue; // locked shapes are only selected by clicking on them
        const b = DT.aabb(t);
        if (b.x <= x1 && b.x + b.w >= x0 && b.y <= y1 && b.y + b.h >= y0) DT.sel.add(t.id);
      }
      DT.sel = DT.expandGroups(DT.sel);
      DT.notePick(Array.from(DT.sel).filter(function (id) { return !d.base.has(id); }), null, true, d.order, d.pick);
    }
    DT.refresh();
  });

  // Double-click on the mouse wheel = fit to view, like F (round 44, his wish). A press of the middle button counts as
  // a click only when the mouse moved less than MID_MOVE px and it was let go within MID_PRESS ms (so panning with the
  // held wheel never fits); two such clicks within MID_DOUBLE ms and MID_NEAR px of each other fit the drawing.
  // Only on the canvas: a middle click on a drawing tab still closes it (tabs.js).
  const MID_MOVE = 4, MID_PRESS = 400, MID_DOUBLE = 500, MID_NEAR = 8;
  let midLast = null; // the last click of the wheel { t, sp }
  function midClick(d, sp) {
    const now = performance.now();
    if (d.far || now - d.t0 > MID_PRESS) { midLast = null; return; }
    if (midLast && now - midLast.t <= MID_DOUBLE && Math.hypot(sp.x - midLast.sp.x, sp.y - midLast.sp.y) <= MID_NEAR) {
      midLast = null;
      DT.fit();
      return;
    }
    midLast = { t: now, sp: sp };
  }
  function pointerUp(e) {
    if (!drag && DT.tool === 'node') return DT.points.up(e); // Edit points (points.js)
    if (!drag && DT.picEdit.owns(DT.tool)) return DT.picEdit.up(e, pos(e)); // the end of a freehand part of a free crop (round 35)
    if (!drag && DT.trim.owns(DT.tool)) return DT.trim.up(e, pos(e), DT.fromScreen(pos(e))); // a click or the end of a stroke (round 39)
    if (!drag) return;
    const d = drag, sp = pos(e), wp = DT.fromScreen(sp);
    drag = null;
    DT.overlay.label = null;
    const snapMark = DT.overlay.snap;
    DT.overlay.snap = null;
    if (d.mode === 'pan') {
      canvas.style.cursor = DT.tool === 'pan' || DT.spaceDown ? DT.PAN_CURSOR : 'default';
      if (d.mid) midClick(d, sp);
    } else if (d.mode === 'callpt2') { // round 64: the second click of a callout
      if (callA) finishCall(e, wp);
      DT.refresh();
    } else if (d.mode === 'callpt') { // round 64: dragged from the tip to where the text goes
      if (callA && Math.hypot(sp.x - d.sp.x, sp.y - d.sp.y) > 5) finishCall(e, wp);
      else DT.overlay.snap = snapMark;
      DT.refresh();
    } else if (d.mode === 'callend' || d.mode === 'callw') { // round 64: an end or the width of a callout
      if (d.moved) DT.commit(); else DT.refresh();
    } else if (d.mode === 'dimpt') {
      if (dimJob && dimJob.stage === 1 && Math.hypot(sp.x - d.sp.x, sp.y - d.sp.y) > 5) {
        dimSecondPoint(e.shiftKey ? snapAngle(dimJob.a, wp) : snapPt(e, wp));
        DT.overlay.snap = null;
        DT.refresh();
      }
    } else if (d.mode === 'free') { // the freehand tool stays active for the next line
      DT.draft = null;
      const raw = DT.simplify(d.pts, 0.25 / DT.view.zoom);
      if (raw.length >= 2) {
        let s = makeFree(raw, d.sample, false);
        const f = raw[0], l = raw[raw.length - 1], b = DT.aabb(s), z = DT.view.zoom;
        // ending where it started closes the line, so it can be filled
        if (raw.length > 3 && Math.hypot(f[0] - l[0], f[1] - l[1]) * z < 12 && Math.max(b.w, b.h) * z > 30) s = makeFree(raw, d.sample, true);
        s.id = DT.newId();
        DT.doc.shapes.push(s);
        DT.commit();
      } else DT.refresh();
    } else if (d.mode === 'plpt') { // a polyline: dragged from one point to the next
      if (pl && Math.hypot(sp.x - d.sp.x, sp.y - d.sp.y) > 5) addPlPt(e.shiftKey ? snapAngle(plLast(), wp) : snapDraw(e, wp));
      DT.overlay.snap = null;
      DT.refresh();
    } else if (d.mode === 'xpt') { // dragged from the first point of a construction line to the second
      if (xA && Math.hypot(sp.x - d.sp.x, sp.y - d.sp.y) > 5) finishXline(e.shiftKey ? snapAngle(xA, wp) : snapDraw(e, wp));
      DT.overlay.snap = null;
    } else if (d.mode === 'measure') {
      if (measA && Math.hypot(sp.x - d.sp.x, sp.y - d.sp.y) > 5) { measA = null; DT.refresh(); }
      else DT.overlay.snap = snapMark; // waiting for the second click: keep showing the snap
    } else if (d.mode === 'real') {
      if (realA && Math.hypot(sp.x - d.sp.x, sp.y - d.sp.y) > 5) finishReal(e.shiftKey ? snapAngle(realA, wp) : snapPt(e, wp));
      DT.overlay.snap = null;
    } else if (d.mode === 'exwin') {
      if (winA && Math.hypot(sp.x - d.sp.x, sp.y - d.sp.y) > 5) finishWin(snapPt(e, wp));
      else DT.overlay.snap = snapMark; // waiting for the second click
    } else if (d.mode === 'rotpt') { // round 59: dragged from the turning point to the reference point
      if (rotJob && !rotJob.r && Math.hypot(sp.x - d.sp.x, sp.y - d.sp.y) > 5) rotBegin(e.shiftKey ? snapAngle(rotJob.a, wp) : snapPt(e, wp));
      DT.overlay.snap = null;
    } else if (d.mode === 'bgcut') {
      const c = DT.overlay.cut;
      DT.overlay.cut = null;
      const r = { x: Math.min(c.a.x, c.b.x), y: Math.min(c.a.y, c.b.y), w: Math.abs(c.b.x - c.a.x), h: Math.abs(c.b.y - c.a.y) };
      if (Math.min(r.w, r.h) * DT.view.zoom < 4) { DT.toast('Drag a frame around the part of the plan you want.'); DT.refresh(); }
      else DT.cutPlan(r);
    } else if (d.mode === 'calib') {
      drag = null;
      if (calibA && Math.hypot(sp.x - d.sp.x, sp.y - d.sp.y) > 5) {
        const b = e.shiftKey ? snapAngle(calibA, wp) : snapPt(e, wp);
        DT.overlay.snap = null;
        finishCalib(b);
      }
    } else if (d.mode === 'text') {
      const st = DT.style;
      const s = { id: DT.newId(), type: 'text', x: d.a.x, y: d.a.y, rot: 0, text: '',
        textColor: st.textColor, textH: st.textH, bold: st.bold, italic: st.italic, underline: st.underline, align: st.align, // a new text block starts without border and background
        stroke: 'none', strokeWidth: st.strokeWidth, dash: st.dash, fill: 'none', fillOpacity: 1 };
      withShadow(s);
      DT.doc.shapes.push(s);
      DT.setTool('select');
      DT.sel = new Set([s.id]);
      DT.startTextEdit(s);
    } else if (d.mode === 'draw') {
      const s = DT.draft;
      // a plain click (round 19b, his wish): the first corner or end; the shape follows the mouse and the
      // next click finishes it (it used to place a shape of a default size). Dragging works as before.
      if (!d.moved) { drawA = d.a; DT.refresh(); return; }
      s.id = DT.newId();
      DT.doc.shapes.push(s);
      DT.setTool('select');
      DT.sel = new Set([s.id]);
      DT.commit();
    } else if (d.mode === 'move') {
      if (d.moved) DT.commit();
      else if (d.clickSelect) { DT.sel = new Set(d.clickSelect); DT.notePick(d.clickSelect, d.clickId, false); DT.refresh(); }
      else DT.refresh();
    } else if (d.mode === 'xmove' || d.mode === 'xturn') {
      if (d.moved) DT.commit(); else DT.refresh();
    } else if (d.mode === 'seg') {
      if (!d.moved) return DT.segType.begin(d, d.s, 'select', d.sp, d.a); // round 43: a click on a middle grip: move the piece, a typed distance
      DT.snapExtra = null;
      DT.commit();
    } else if (d.mode === 'marquee') {
      DT.overlay.marquee = null;
      if (d.click && Math.hypot(sp.x - d.sp.x, sp.y - d.sp.y) <= 3) { DT.sel = new Set(d.click); DT.notePick(d.click, d.clickId, false); }
      DT.refresh();
    } else {
      DT.commit();
    }
  }
  canvas.addEventListener('pointerup', pointerUp);
  canvas.addEventListener('pointercancel', pointerUp);
  canvas.addEventListener('pointerleave', function () {
    if (!drag && DT.overlay.snap) { DT.overlay.snap = null; DT.requestRender(); }
    if (!xA && DT.overlay.xline) { DT.overlay.xline = null; DT.requestRender(); } // the cross that followed the mouse
    if (DT.overlay.cont) { DT.overlay.cont = null; DT.overlay.label = null; DT.requestRender(); }
    if (DT.hoverSeg) { DT.hoverSeg = null; DT.refresh(); }
    if (DT.gripHover) { DT.gripHover = false; DT.refresh(); } // round 43
    if (DT.tool === 'node') DT.points.leave();
    if (DT.trim.owns(DT.tool)) DT.trim.leave(); // round 39
    if (DT.brushHover) { DT.brushHover = null; DT.requestRender(); }
    if (rdHover && !drag) { rdHover = null; if (DT.overlay.label && DT.overlay.label.text === 'Corner radius') DT.overlay.label = null; DT.requestRender(); }
  });

  canvas.addEventListener('dblclick', function (e) {
    if (DT.tool === 'crop') return DT.setTool('select');
    if (DT.tool === 'fcrop') return DT.picEdit.dblclick(); // closes the outline of a free crop (round 35)
    if (DT.tool === 'node') return DT.points.dblclick(pos(e)); // a point: corner <-> smooth
    if (DT.tool === 'pline' || DT.tool === 'pipe') { if (pl) DT.setTool('select'); return; } // the polyline (or pipe) is finished (its last click added the last point)
    if (DT.tool !== 'select') return;
    const s = pick(DT.fromScreen(pos(e)));
    if (s && s.type === 'snap') { DT.sel = new Set([s.id]); DT.refresh(); return DT.ui.nameSnap(s); } // round 23: its name
    if (s && DT.isPic(s)) { if (!s.locked) { DT.sel = new Set([s.id]); DT.startCropMode(s); } } // the form chosen last (round 35b)
    else if (s && (s.type === 'poly' ? s.closed : s.type !== 'line' && !DT.isPointShape(s))) { DT.sel = new Set([s.id]); DT.startTextEdit(s); } // closed free shapes have a label too
  });

  canvas.addEventListener('wheel', function (e) {
    e.preventDefault();
    if (DT.editingId) ta.blur();
    const dy = Math.max(-200, Math.min(200, e.deltaY * (e.deltaMode === 1 ? 33 : 1)));
    DT.zoomAt(pos(e), Math.exp(-dy * 0.0015));
  }, { passive: false });

  // ---------- construction lines (round 19) ----------
  function addXlines(list) {
    if (!DT.doc.xlines) DT.doc.xlines = [];
    for (const x of list) { x.id = DT.newId(); DT.doc.xlines.push(x); }
    DT.commit();
  }
  // round 44c: the direction point of the construction line from the mouse m, or along a typed angle (the angle box)
  function xlineEnd(m) {
    const ta = tiKind() === 'xline' ? typedVal(0) : null;
    if (ta == null) return m;
    const ang = (-ta * Math.PI) / 180, L = Math.max(Math.hypot(m.x - xA.x, m.y - xA.y), 80 / DT.view.zoom);
    return { x: xA.x + Math.cos(ang) * L, y: xA.y + Math.sin(ang) * L };
  }
  // the construction line through its point and m (or the typed angle) while it is placed
  function xlineShow(m) {
    const b = xlineEnd(m);
    DT.overlay.xline = Math.hypot(b.x - xA.x, b.y - xA.y) > 1e-9 ? [DT.makeXline(xA, b)] : null;
    DT.overlay.label = null;
    if (b !== m) DT.overlay.snap = null; // a typed angle: the mouse no longer decides
  }
  function finishXline(b) {
    if (Math.hypot(b.x - xA.x, b.y - xA.y) * DT.view.zoom < 1) return; // the same point again: wait for another one
    const x = DT.makeXline(xA, b);
    xA = DT.xlineFirst = null;
    DT.overlay.xline = DT.overlay.label = DT.overlay.snap = null;
    addXlines([x]);
  }
  // moves construction line x by dx, dy (world units): the X / Y fields and the arrow keys (round 19b)
  DT.moveXline = function (x, dx, dy) {
    x.x += dx; x.y += dy;
    delete x.x2; delete x.y2; // a second point from round 19 is no longer used
  };
  // deletes all construction lines of the drawing at once (one undo step)
  DT.clearXlines = function () {
    const n = (DT.doc.xlines || []).length;
    if (!n) return DT.toast('There are no construction lines in this drawing.');
    DT.doc.xlines = [];
    DT.xsel = null;
    DT.commit();
    DT.toast(n + (n === 1 ? ' construction line' : ' construction lines') + ' deleted. Undo brings them back.');
  };

  // ---------- polylines (round 21, like AutoCAD's PLINE) ----------
  // Click point after point; each click adds a straight piece, a rubber band follows the mouse. Enter,
  // double-click, right-click, Esc or another tool finish it (kept with at least 2 points); Backspace takes
  // the last point back; a click on its first point closes it. A line or polyline can be continued from one
  // of its ends: it is then drawn on (the same object), the original hidden meanwhile.
  function plLast() { return pl.nodes[pl.nodes.length - 1]; }
  // the polyline as it is so far (with the piece to the mouse, rubber), as a free shape
  function plShape(rubber) {
    const nodes = pl.nodes.concat(rubber ? [{ x: rubber.x, y: rubber.y }] : []);
    if (!pl.src) return makePline(nodes, false, pl.pipe);
    const p = Object.assign({}, pl.poly, { contours: [nodes] });
    if (pl.back) { p.arrowStart = pl.poly.arrowEnd; p.arrowEnd = pl.poly.arrowStart; } // drawn the other way round meanwhile
    return p;
  }
  function plShow() {
    DT.draft = plShape(pl.rubber);
    DT.snapExtra = pl.nodes.map(function (n) { return { x: n.x, y: n.y, k: 'corner' }; }); // its own points are snap targets
    DT.overlay.pline = pl.nodes;
  }
  // the next point p: ignored on the last point, closes the polyline on its first point
  function addPlPt(p) {
    const last = plLast(), first = pl.nodes[0], z = DT.view.zoom;
    if (Math.hypot(p.x - last.x, p.y - last.y) * z < 3) return; // also the second click of a double-click
    if (pl.nodes.length >= 2 && !pl.pipe && Math.hypot(p.x - first.x, p.y - first.y) * z <= 8) { // a pipe never closes
      const curve = pl.nodes.some(function (n) { return n.i || n.o; });
      if (pl.nodes.length >= 3 || curve) { pl.closed = true; DT.setTool('select'); return; }
      return; // back onto the start of a single straight piece: nothing to close
    }
    pl.nodes.push({ x: p.x, y: p.y });
    pl.rubber = null;
    plShow();
  }
  // a finished polyline into the drawing (j: the job), selected
  function savePline(j) {
    DT.draft = null; DT.plHide = null; DT.snapExtra = null; DT.overlay.pline = null;
    let nodes = j.nodes;
    if (j.closed) { nodes = nodes.slice(); nodes[0] = Object.assign({}, nodes[0]); delete nodes[0].i; delete nodes[0].smooth; } // the closing piece is straight
    if (j.src) {
      const s = DT.byId(j.src);
      if (!s) return;
      DT.sel = new Set([s.id]);
      if (nodes.length === j.base && !j.closed) return DT.refresh(); // nothing added
      const p = DT.clone(j.poly);
      p.contours = [j.back ? DT.reverseNodes(nodes) : nodes];
      p.closed = !!j.closed;
      DT.doc.shapes[DT.doc.shapes.indexOf(s)] = p;
      return DT.commit();
    }
    if (nodes.length < 2) return;
    const s = DT.polyTidy(Object.assign(makePline(nodes, j.closed, j.pipe), { id: DT.newId() })); // one straight piece is a line (not a pipe)
    DT.doc.shapes.push(s);
    DT.sel = new Set([s.id]);
    DT.commit();
  }
  // Backspace (and Undo) while drawing: the last point back; with none left the polyline is given up
  function plBack() {
    if (pl.nodes.length > Math.max(1, pl.base)) { pl.nodes.pop(); plShow(); return DT.refresh(); }
    const src = pl.src;
    pl = null;
    DT.draft = null; DT.plHide = null; DT.snapExtra = null; DT.overlay.pline = null; DT.overlay.label = null;
    if (src) { DT.setTool('select'); DT.sel = new Set([src]); }
    DT.refresh();
  }
  // something is halfway done with the mouse (a drag, the second click of a shape, a dimension, a measurement,
  // Resize, Rotate by reference ...): Space does not repeat the last tool then (round 23)
  DT.midAction = function () { return !!(drag || dimJob || measA || calibA || realA || rotJob || facJob || xA || drawA || callA || winA || DT.editingId || (DT.picEdit && DT.picEdit.busy()) || (DT.trim && DT.trim.busy()) || (DT.segType && DT.segType.active())); };
  DT.pline = {
    active: function () { return !!pl; },
    back: function () { if (pl) plBack(); }
  };
  const undo0 = DT.undo;
  DT.undo = function () { // like AutoCAD's PLINE: Undo takes the last point back
    if (pl) plBack();
    else if (rotJob && DT.tool === 'rotref') DT.setTool('select'); // round 59: a turn not placed yet goes back, nothing else is undone
    else if (facJob && DT.tool === 'scalef') DT.setTool('select'); // round 60: the same for a factor not applied yet
    else undo0();
  };
  // Continues line or polyline s from its end 'start' or 'end' with the polyline tool (the + at its end, the
  // right-click menu). A line, arrow or bent line becomes a polyline with exactly its look. sp: pressed there
  // (a drag from the + draws the first new piece).
  DT.continueLine = function (s, which, sp) {
    if (!(DT.joinable(s) || DT.isPipe(s)) || s.locked) return; // a pipe goes on as a pipe (round 31)
    const p = DT.toPoly(s);
    if (!p) return;
    DT.setTool(s.pipe ? 'pipe' : 'pline');
    const nodes = which === 'start' ? DT.reverseNodes(p.contours[0]) : p.contours[0].map(DT.clone);
    pl = { nodes: nodes, src: s.id, poly: p, back: which === 'start', base: nodes.length, rubber: null, pipe: !!s.pipe };
    DT.plHide = s.id; // the original is hidden while it is drawn on
    plShow();
    drag = sp ? { mode: 'plpt', sp: sp } : null;
    DT.refresh();
  };
  // the line whose ends show a "+" to continue it: the single selected line or polyline (Select), or the one
  // whose points are edited (Edit points)
  function contShape() {
    const s = DT.tool === 'node' ? DT.byId(DT.points.editing()) : DT.tool === 'select' && DT.sel.size === 1 ? DT.selected()[0] : null;
    return s && !s.locked && (DT.joinable(s) || DT.isPipe(s)) ? s : null;
  }
  // The "+" near screen point sp: shown while the mouse is near an end; on = the mouse is on the + itself
  // (a click there continues the line). { s, which, mark (screen point), on } or null.
  DT.contAt = function (sp) {
    const s = contShape();
    if (!s || DT.editingId) return null;
    let best = null;
    for (const e of DT.lineEnds(s)) {
      const a = DT.toScreen(e), m = { x: a.x + e.dx * 18, y: a.y + e.dy * 18 };
      const dm = Math.hypot(m.x - sp.x, m.y - sp.y), de = Math.hypot(a.x - sp.x, a.y - sp.y);
      if (dm > 9 && de > 24) continue;
      const c = { s: s, which: e.which, mark: m, on: dm <= 9, d: Math.min(dm, de) };
      if (!best || (c.on && !best.on) || (c.on === best.on && c.d < best.d)) best = c;
    }
    return best;
  };
  // shows (or hides) the + for screen point sp; true when the mouse is on it
  DT.contHover = function (sp) {
    const c = DT.contAt(sp), was = DT.overlay.cont;
    DT.overlay.cont = c ? c.mark : null;
    if (c && c.on) DT.overlay.label = { text: 'Continue the line', x: sp.x, y: sp.y };
    else if (was && DT.overlay.label && DT.overlay.label.text === 'Continue the line') DT.overlay.label = null;
    if (was || c) DT.requestRender();
    return !!(c && c.on);
  };
  // the bottom bar while a polyline is drawn
  DT.plineInfo = function () {
    if (!pl) return DT.tool === 'pipe' ? 'Pipe ' + (DT.newPipeSpec() || {}).dn + ': click the first point of the centre line.' : 'Polyline: click the first point.';
    const s = plShape(pl.rubber), n = DT.segCount(s);
    let t = s.pipe ? 'Pipe ' + s.pipe.dn + ', bends ' + s.pipe.bend + ': length ' + DT.fmt(DT.pathLen(s)) + ' along the centre line'
      : 'Polyline: ' + n + (n === 1 ? ' segment, ' : ' segments, ') + DT.fmt(DT.pathLen(s));
    if (pl.rubber) t += ' (this segment ' + DT.fmt(Math.hypot(pl.rubber.x - plLast().x, pl.rubber.y - plLast().y)) + ')';
    return t;
  };
  // the piece of the selected polyline under the mouse (its length goes into the bottom bar); null if none
  DT.hoverPiece = function () {
    const h = DT.hoverSeg, s = h && DT.tool === 'select' && DT.sel.size === 1 && DT.sel.has(h.id) && DT.byId(h.id);
    const r = s && s.type === 'poly' && s.contours[h.c], g = r && DT.polySegs(r, s.closed)[h.k];
    return g || null;
  };
  function hoverSeg(wp) {
    const s = DT.tool === 'select' && DT.sel.size === 1 ? DT.selected()[0] : null;
    const h = s && s.type === 'poly' ? DT.segAt(s, wp, 5 / DT.view.zoom) : null, k = h ? s.id + ':' + h.c + ':' + h.k : '';
    if (k === (DT.hoverSeg ? DT.hoverSeg.key : '')) return;
    DT.hoverSeg = h ? { key: k, id: s.id, c: h.c, k: h.k } : null;
    DT.refresh();
  }

  // ---------- typed sizes while drawing (round 28, like AutoCAD's dynamic input) ----------
  // After the first click of a shape two small boxes sit on it: width and height for the box forms, length and angle for
  // a line, an arrow and each piece of a polyline. A digit (or . , -) goes into the first box without a click; Tab
  // moves to the other box, Enter finishes the shape (a polyline: places the piece), Backspace edits, Esc as before.
  // A typed value stays; the mouse gives what is not typed, and its side of the first point the direction. Angles: 0°
  // to the right, counter-clockwise positive (Y up, like AutoCAD). Values in the drawing's unit (DT.parseLen: units and
  // calculations; a negative size grows the other way).
  const TYPE_BOX = new Set(['rect', 'round', 'ellipse', 'triangle', 'rtriangle', 'diamond', 'pentagon', 'hexagon', 'octagon', 'cloud']);
  let ti = null; // { owner, text: [first box, second box], at: the box that takes the typing, m: mouse point, shift }
  function tiKind() {
    if (DT.editingId) return null;
    if (rotJob && rotJob.r && DT.tool === 'rotref') return 'rot'; // round 59: one box, the turn in degrees
    if (facJob && DT.tool === 'scalef') return 'fac'; // round 60: one box, the factor
    if (drawA && circleTool()) return 'circle'; // round 30: one box, the diameter
    if (drawA && TYPE_BOX.has(DT.tool)) return 'box';
    if ((drawA && (DT.tool === 'line' || DT.tool === 'arrow' || DT.tool === 'conv')) || (pl && (DT.tool === 'pline' || DT.tool === 'pipe'))) return 'line'; // round 50: a conveyor's length and angle
    if (xA && DT.tool === 'xline' && !(drag && drag.mode === 'xpt')) return 'xline'; // round 44c: one box, the angle (not while dragging)
    return null;
  }
  // the boxes of the shape being drawn; new (empty) ones for a new shape or the next piece of a polyline
  function tiState() {
    if (!tiKind()) return null;
    const owner = tiKind() === 'rot' ? rotJob : tiKind() === 'fac' ? facJob : drawA || (pl ? plLast() : xA);
    if (!ti || ti.owner !== owner) ti = { owner: owner, text: ['', ''], at: 0, m: null, shift: false };
    return ti;
  }
  // the mouse while drawing: sw = the point after snapping; Shift on a line = 15° steps from its start
  function tiMouse(e, wp, sw) {
    const t = tiState();
    if (!t) return;
    const line = tiKind() === 'line';
    if (line && e.shiftKey && !pl) t.m = snapAngle(drawA, wp); else t.m = sw;
    t.shift = e.shiftKey;
  }
  // the typed value of box i in world units (the angle in degrees), or null while the mouse decides it
  function typedVal(i) {
    const t = tiState(), txt = t && t.text[i];
    if (!txt) return null;
    const ang = (tiKind() === 'line' && i === 1) || tiKind() === 'xline' || tiKind() === 'rot', v = ang ? DT.parseAngle(txt) : DT.parseLen(txt);
    return isFinite(v) && (ang || v !== 0) ? v : null;
  }
  // the opposite corner of a box from a with the typed sizes; m is the mouse
  function boxEnd(a, m, shift) {
    const tw = typedVal(0), th = typedVal(1);
    let w = tw != null ? Math.abs(tw) : Math.abs(m.x - a.x), h = th != null ? Math.abs(th) : Math.abs(m.y - a.y);
    if (shift) { // all sides equal (square, circle, regular polygon): an untyped side follows the typed one
      const r = DT.kindRatio(DT.tool);
      if (tw != null && th == null) h = w / r;
      else if (th != null && tw == null) w = h * r;
      else if (tw == null) { h = Math.max(h, w / r); w = h * r; }
    }
    const sx = (Math.sign(m.x - a.x) || 1) * (tw < 0 ? -1 : 1), sy = (Math.sign(m.y - a.y) || 1) * (th < 0 ? -1 : 1);
    return { x: a.x + sx * w, y: a.y + sy * h };
  }
  // the end of a line from a with the typed length and angle; m is the mouse (already snapped or at 15° steps)
  function lineEnd(a, m) {
    if (!tiKind()) return m;
    const tl = typedVal(0), ta = typedVal(1);
    if (tl == null && ta == null) return m;
    let ang = Math.atan2(m.y - a.y, m.x - a.x), len = Math.hypot(m.x - a.x, m.y - a.y);
    if (ta != null) { // the angle typed: the mouse only gives the length, along that direction
      ang = (-ta * Math.PI) / 180;
      len = Math.max(0, (m.x - a.x) * Math.cos(ang) + (m.y - a.y) * Math.sin(ang));
    }
    if (tl != null) len = tl; // a negative length points the other way
    return { x: a.x + Math.cos(ang) * len, y: a.y + Math.sin(ang) * len };
  }
  // the shape being drawn with two clicks, from the mouse and the typed sizes
  function typedShape() {
    const t = tiState(), m = (t && t.m) || drawA;
    if (circleTool()) return circleShape(drawA, m, t && t.shift, typedVal(0));
    if (TYPE_BOX.has(DT.tool)) {
      const s = makeShape(DT.tool, drawA, t ? boxEnd(drawA, m, t.shift) : m, false);
      if (t && t.shift && Math.abs(s.w - s.h * DT.kindRatio(DT.tool)) < 1e-9 * Math.max(1, s.w)) s.lockAspect = true; // Shift made all sides equal (round 30c); two different typed sizes do not
      return s;
    }
    return makeShape(DT.tool, drawA, lineEnd(drawA, m), false);
  }
  function finishDrawA(s) {
    s.id = DT.newId();
    DT.doc.shapes.push(s);
    DT.setTool('select');
    DT.sel = new Set([s.id]);
    DT.commit();
  }
  // after typing: the shape (or the polyline's next piece) follows the typed values at once
  function tiUpdate() {
    const t = tiState();
    if (tiKind() === 'rot') return rotShow(); // round 59: the selection turns to the typed angle at once
    if (tiKind() === 'fac') return facShow(); // round 60: the selection changes size as the factor is typed
    if (drawA) DT.draft = typedShape();
    else if (pl) { pl.rubber = lineEnd(plLast(), (t && t.m) || plLast()); plShow(); }
    else if (xA) xlineShow((t && t.m) || xA);
    const both = typedVal(0) != null && (tiKind() === 'circle' || tiKind() === 'xline' || typedVal(1) != null || (t && t.shift && TYPE_BOX.has(DT.tool)));
    if (both) DT.overlay.snap = null; // the mouse no longer places the corner
    DT.refresh();
  }
  // Enter: finishes the shape; in a polyline it places the typed piece (with nothing typed the polyline ends as before)
  function tiEnter() {
    const t = tiState();
    if (tiKind() === 'fac') { facApply(); return true; } // round 60
    if (tiKind() === 'rot') { // round 59: places the turn (the typed angle, else as the mouse shows it)
      if (t.text[0] && typedVal(0) == null) { DT.toast('Type the angle in degrees, for example 30 (anticlockwise) or -30 (clockwise).'); return true; }
      rotShow();
      rotFinish();
      return true;
    }
    if (tiKind() === 'xline') { // round 44c: the construction line at the typed angle
      if (typedVal(0) == null) { if (t.text[0]) DT.toast('Type the angle in degrees, for example 30 or -45.'); return !!t.text[0]; }
      finishXline(xlineEnd(t.m || xA));
      return true;
    }
    if (pl) {
      if (!t.text[0] && !t.text[1]) return false;
      const a = plLast(), p = lineEnd(a, t.m || a);
      if (Math.hypot(p.x - a.x, p.y - a.y) * DT.view.zoom < 3) { DT.toast('Type the length of this piece, or move the mouse along the angle.'); return true; }
      addPlPt(p);
      DT.refresh();
      return true;
    }
    const s = typedShape();
    if (s.type === 'line' || s.type === 'conv' ? Math.hypot(s.x2 - s.x1, s.y2 - s.y1) * DT.view.zoom < 1 : Math.min(s.w, s.h) * DT.view.zoom < 1) {
      DT.toast(s.type === 'line' || s.type === 'conv' ? 'Type the length (and Tab, the angle), or move the mouse to where the line goes.' : tiKind() === 'circle' ? 'Type the diameter, or move the mouse to the edge of the circle.' : 'Type the other size too (Tab), or move the mouse to the side the shape should grow.');
      return true;
    }
    finishDrawA(s);
    return true;
  }
  DT.typeIn = {
    // a key while a shape is drawn with clicks (ui.js asks first); true = used (no tool shortcut)
    key: function (e) {
      const t = tiState();
      if (!t || e.ctrlKey || e.metaKey || e.altKey) return false;
      const cur = t.text[t.at], any = !!(t.text[0] || t.text[1]), k = e.key;
      if (k === 'Tab') { if (tiKind() !== 'circle' && tiKind() !== 'xline' && tiKind() !== 'rot' && tiKind() !== 'fac') t.at = 1 - t.at; DT.requestRender(); return true; } // a circle has one box
      if (k === 'Enter') return tiEnter();
      if (k === 'Backspace') {
        if (!cur) return any || tiKind() === 'fac' || tiKind() === 'rot'; // the polyline's last point goes back only when nothing is typed; round 60: never deletes the selection being resized or turned
        t.text[t.at] = cur.slice(0, -1);
        tiUpdate();
        return true;
      }
      if (k.length !== 1 || k === ' ') return false; // Space still moves the view (and finishes a polyline)
      if (tiKind() === 'fac' ? (cur ? /[0-9.,+\-*/()%]/.test(k) : /[0-9.,-]/.test(k)) : cur ? /[0-9.,+\-*/()mc]/i.test(k) : /[0-9.,-]/.test(k)) { // round 60: a factor takes %, no units
        t.text[t.at] = cur + k.toLowerCase();
        tiUpdate();
        return true;
      }
      return any; // while a size is typed, letters do not switch the tool
    },
    // what the W / H fields of the bar show while drawing: { w, h } of a box, { l } of a line or polyline piece
    size: function () {
      const d = DT.draft;
      if (!d || !(drawA || pl || (drag && drag.mode === 'draw'))) return null;
      if (pl) { const a = plLast(), b = pl.rubber || a; return { l: Math.hypot(b.x - a.x, b.y - a.y) }; }
      if (d.type === 'box') return { w: d.w, h: d.h };
      if (d.type === 'line' || d.type === 'conv') return { l: Math.hypot(d.x2 - d.x1, d.y2 - d.y1) };
      return null;
    }
  };
  // Places the two boxes on the shape (render.js calls it after every frame): width under the bottom edge, height beside
  // the side edge towards the mouse; length beside the middle of the line, the angle on its other side.
  const tiEls = [document.getElementById('typeIn0'), document.getElementById('typeIn1')];
  DT.placeTypeIn = function () {
    const kind = tiKind(), t = kind && tiState(), d = DT.draft;
    if (!t || (!d && kind !== 'xline' && kind !== 'rot' && kind !== 'fac')) { for (const el of tiEls) el.classList.remove('show'); return; } // a construction line has no draft (round 44c)
    if (kind === 'fac') { // round 60, Resize by a factor: one box at the mouse, "× 1" until a factor is typed; the words under it (facShow)
      const el = tiEls[0], txt = t.text[0];
      const html = '<span class="k">×</span><span class="v ' + (txt ? 'typed' : 'mouse') + '"></span>';
      if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
      el.querySelector('.v').textContent = txt || '1';
      el.classList.add('on', 'show');
      tiEls[1].classList.remove('show');
      const W = canvas.clientWidth, H = canvas.clientHeight, m = facJob.sp;
      el.style.left = Math.round(Math.max(4, Math.min(W - el.offsetWidth - 4, m.x + 14))) + 'px';
      el.style.top = Math.round(Math.max(4, Math.min(H - el.offsetHeight - 4, m.y + 14))) + 'px';
      return;
    }
    let vals, a, b;
    if (kind === 'xline' || kind === 'rot') { // round 44c: one box beside the construction line, halfway between its point and the mouse
      // round 59, Rotate by reference: the same box, with the turn, at the mouse
      const el = tiEls[0], txt = t.text[0], rot = kind === 'rot';
      let q, ang;
      if (rot) ang = -rotJob.deg; // the turn, anticlockwise positive as typed
      else {
        q = xlineEnd(t.m || xA);
        ang = Math.hypot(q.x - xA.x, q.y - xA.y) > 0 ? (Math.atan2(-(q.y - xA.y), q.x - xA.x) * 180) / Math.PI : 0;
      }
      const html = '<span class="k">∠</span><span class="v ' + (txt ? 'typed' : 'mouse') + '"></span><span class="u">°</span>';
      if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
      el.querySelector('.v').textContent = txt || String(parseFloat(ang.toFixed(rot && Math.abs(ang) < 10 ? 2 : 1))); // round 59: small turns with 2 decimals, as the words under it
      el.classList.add('on', 'show');
      tiEls[1].classList.remove('show');
      if (rot) { // round 59: the box at the mouse (where the turn is shown), the words of the turn under it
        const W = canvas.clientWidth, H = canvas.clientHeight, m = rotJob.sp;
        el.style.left = Math.round(Math.max(4, Math.min(W - el.offsetWidth - 4, m.x + 14))) + 'px';
        el.style.top = Math.round(Math.max(4, Math.min(H - el.offsetHeight - 4, m.y + 14))) + 'px';
        return;
      }
      const sa = DT.toScreen(xA), sb = DT.toScreen(q), l = Math.hypot(sb.x - sa.x, sb.y - sa.y), W = canvas.clientWidth, H = canvas.clientHeight;
      let nx = 0, ny = -1; // above the line (left of a vertical one), as the length box of a line
      if (l > 0.5) { nx = -(sb.y - sa.y) / l; ny = (sb.x - sa.x) / l; if (ny > 0.01 || (Math.abs(ny) <= 0.01 && nx > 0)) { nx = -nx; ny = -ny; } }
      const k = l > 0.5 ? Math.min(1, 60 / l) : 0, mx = sa.x + (sb.x - sa.x) * Math.max(0.5, k), my = sa.y + (sb.y - sa.y) * Math.max(0.5, k); // at least 60 px from its point
      const off = 6 + Math.abs(nx) * el.offsetWidth / 2 + Math.abs(ny) * el.offsetHeight / 2;
      el.style.left = Math.round(Math.max(4, Math.min(W - el.offsetWidth - 4, mx + nx * off - el.offsetWidth / 2))) + 'px';
      el.style.top = Math.round(Math.max(4, Math.min(H - el.offsetHeight - 4, my + ny * off - el.offsetHeight / 2))) + 'px';
      return;
    }
    if (kind === 'circle') { // round 30: one box under the circle, the diameter; Shift's free oval shows its width × height there
      const el = tiEls[0], txt = t.text[0], oval = !txt && t.shift;
      const html = '<span class="k">' + (oval ? '' : 'Ø') + '</span><span class="v ' + (txt ? 'typed' : 'mouse') + '"></span><span class="u">' + DT.doc.unit + '</span>';
      if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
      el.querySelector('.v').textContent = txt || (oval ? DT.fmt(d.w, false) + ' × ' + DT.fmt(d.h, false) : DT.fmt(d.w, false));
      el.classList.add('on', 'show');
      tiEls[1].classList.remove('show');
      const q = DT.toScreen({ x: d.x, y: d.y + d.h / 2 }), W = canvas.clientWidth, H = canvas.clientHeight;
      el.style.left = Math.round(Math.max(4, Math.min(W - el.offsetWidth - 4, q.x - el.offsetWidth / 2))) + 'px';
      el.style.top = Math.round(Math.max(4, Math.min(H - el.offsetHeight - 4, q.y + 6))) + 'px';
      return;
    }
    if (kind === 'box') {
      vals = [d.w, d.h];
    } else {
      a = pl ? plLast() : { x: d.x1, y: d.y1 };
      b = pl ? pl.rubber || a : { x: d.x2, y: d.y2 };
      vals = [Math.hypot(b.x - a.x, b.y - a.y), Math.hypot(b.x - a.x, b.y - a.y) > 0 ? (Math.atan2(-(b.y - a.y), b.x - a.x) * 180) / Math.PI : 0];
    }
    const keys = kind === 'box' ? ['W', 'H'] : ['L', '∠'];
    tiEls.forEach(function (el, i) {
      const txt = t.text[i], ang = kind === 'line' && i === 1;
      const v = txt || (ang ? String(parseFloat(vals[1].toFixed(1))) : DT.fmt(vals[i], false));
      const html = '<span class="k">' + keys[i] + '</span><span class="v ' + (txt ? 'typed' : 'mouse') + '"></span><span class="u">' + (ang ? '°' : DT.doc.unit) + '</span>';
      if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
      el.querySelector('.v').textContent = v;
      el.classList.toggle('on', t.at === i);
      el.classList.add('show');
    });
    const W = canvas.clientWidth, H = canvas.clientHeight, gap = 6;
    const put = function (el, cx, cy) { // centre at cx, cy, kept inside the canvas
      const w = el.offsetWidth, h = el.offsetHeight;
      el.style.left = Math.round(Math.max(4, Math.min(W - w - 4, cx - w / 2))) + 'px';
      el.style.top = Math.round(Math.max(4, Math.min(H - h - 4, cy - h / 2))) + 'px';
    };
    const e0 = tiEls[0], e1 = tiEls[1];
    if (kind === 'box') {
      const p = DT.toScreen({ x: d.x - d.w / 2, y: d.y - d.h / 2 }), q = DT.toScreen({ x: d.x + d.w / 2, y: d.y + d.h / 2 });
      const m = t.m || drawA, right = m.x >= drawA.x;
      put(e0, (p.x + q.x) / 2, q.y + gap + e0.offsetHeight / 2);
      put(e1, right ? q.x + gap + e1.offsetWidth / 2 : p.x - gap - e1.offsetWidth / 2, (p.y + q.y) / 2);
    } else {
      const sa = DT.toScreen(a), sb = DT.toScreen(b), l = Math.hypot(sb.x - sa.x, sb.y - sa.y);
      let nx = 0, ny = -1; // the side of the length box: above the line (left of a vertical one)
      if (l > 0.5) { nx = -(sb.y - sa.y) / l; ny = (sb.x - sa.x) / l; if (ny > 0.01 || (Math.abs(ny) <= 0.01 && nx > 0)) { nx = -nx; ny = -ny; } }
      const mx = (sa.x + sb.x) / 2, my = (sa.y + sb.y) / 2;
      const off = function (el) { return gap + Math.abs(nx) * el.offsetWidth / 2 + Math.abs(ny) * el.offsetHeight / 2; };
      put(e0, mx + nx * off(e0), my + ny * off(e0));
      put(e1, mx - nx * off(e1), my - ny * off(e1));
    }
  };

  // ---------- corner radius dots (round 28, like Figma) ----------
  // A selected rectangle (sharp or rounded, not locked) shows a small dot near each corner while the mouse is over it.
  // Dragging a dot towards the middle rounds all four corners together, back to the corner makes them sharp again
  // (rect <-> round); at most half the shorter side. Shift: whole units of the drawing. One drag, one undo step.
  // Shown only when the rectangle is big enough on the screen for the dots to stay clear of the handles.
  // Round 34b: the polygon forms too (a dot on each corner's bisector; the kind stays, only "radius" changes).
  const RDOT_IN = 12, RDOT_SIDE = 60; // screen px: the dots' least distance from the corner; the shorter side they need
  let rdHover = null; // id of the rectangle under the mouse
  function radiusBox() {
    if (DT.tool !== 'select' || DT.sel.size !== 1 || DT.editingId) return null;
    const s = DT.selected()[0];
    if (!s || s.type !== 'box' || (s.kind !== 'rect' && s.kind !== 'round' && !DT.POLY_KINDS.has(s.kind)) || s.locked) return null;
    return Math.min(s.w, s.h) * DT.view.zoom >= RDOT_SIDE ? s : null;
  }
  // the four dots in screen pixels: at the centre of the corner's arc (Figma), at least RDOT_IN from the corner and
  // 10 px from the middle, so the four never meet
  function radiusDots(s) {
    const z = DT.view.zoom;
    if (DT.POLY_KINDS.has(s.kind)) { // a polygon: on the bisector at the arc's centre, at least 17 px from the corner (6 px
      const r = DT.cornerR(s), m = DT.maxCornerR(s); // from its sides) and 10 px short of where the largest radius has it
      return DT.polyCorners(s).map(function (c, i) {
        const d = Math.max(RDOT_IN * Math.SQRT2, 6 / c.sin, Math.min((r / c.sin) * z, (m / c.sin) * z - 10)) / z;
        const p = DT.toScreen(DT.toWorld(s, { x: c.x + c.ux * d, y: c.y + c.uy * d }));
        return { x: p.x, y: p.y, cx: c.ux, cy: c.uy, i: i };
      });
    }
    const d = Math.max(RDOT_IN, Math.min(DT.cornerR(s) * z, (Math.min(s.w, s.h) * z) / 2 - 10)) / z;
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (c) {
      const p = DT.toScreen(DT.toWorld(s, { x: c[0] * (s.w / 2 - d), y: c[1] * (s.h / 2 - d) }));
      return { x: p.x, y: p.y, cx: c[0], cy: c[1] };
    });
  }
  // the dots to draw (render.js): while the mouse is over the selected rectangle, or one of them is dragged
  DT.radiusHandles = function () {
    const s = radiusBox();
    return s && (rdHover === s.id || (drag && drag.mode === 'radius')) ? radiusDots(s) : null;
  };
  function radiusCursor(rd) { const v = DT.rot(rd.cx, rd.cy, rd.s.rot || 0); return resizeCursor(v.x, v.y); }
  function radiusDotAt(sp) {
    const s = radiusBox();
    if (!s || rdHover !== s.id) return null;
    const p = radiusDots(s).find(function (p) { return Math.hypot(p.x - sp.x, p.y - sp.y) <= 7; });
    return p ? { s: s, cx: p.cx, cy: p.cy, i: p.i } : null;
  }
  // the mouse over the selected rectangle shows its dots (4 px beyond its edges still counts)
  function radiusHover(wp) {
    const s = radiusBox(), q = s && DT.toLocal(s, wp), m = 4 / DT.view.zoom;
    const id = q && Math.abs(q.x) <= s.w / 2 + m && Math.abs(q.y) <= s.h / 2 + m ? s.id : null;
    if (id !== rdHover) { rdHover = id; DT.requestRender(); }
  }
  // how far local point q is inside the corner rd (cx, cy) of box o: the mean of both directions; at a polygon's corner
  // rd.i (round 34b): how far along its bisector, times the sine of half its angle (the same for a right angle)
  function cornerIn(o, q, rd) {
    if (rd.i != null) { const c = DT.polyCorners(o)[rd.i]; return ((q.x - c.x) * c.ux + (q.y - c.y) * c.uy) * c.sin; }
    return (o.w / 2 - rd.cx * q.x + (o.h / 2 - rd.cy * q.y)) / 2;
  }
  // dragging a dot: the radius changes by how far the mouse goes in from where it was pressed
  function dragRadius(d, s, wp, shift) {
    let r = Math.max(0, d.r0 + cornerIn(d.o, DT.toLocal(d.o, wp), d) - d.in0);
    if (shift) { const k = DT.doc.mmPerUnit / DT.UNITS[DT.doc.unit]; r = Math.round(r * k) / k; }
    r = Math.min(r, DT.maxCornerR(s));
    if (r * DT.view.zoom < 0.5) r = 0;
    if (DT.POLY_KINDS.has(s.kind)) { if (r > 0) s.radius = r; else delete s.radius; } // a polygon keeps its kind (round 34b)
    else if (r > 0) { s.kind = 'round'; s.radius = r; } else { s.kind = 'rect'; delete s.radius; }
    return r;
  }

  // ---------- edit commands ----------
  // clip = { shapes, images and plans (files by id), mmPerUnit (scale of the drawing they come from), key }
  let clipboard = null, pasteN = 0;
  // at: world point where the middle of the copies goes (Paste in the right-click menu)
  function addCopies(clip, n, at) {
    for (const id in clip.images || {}) if (!DT.doc.images[id]) DT.doc.images[id] = clip.images[id];
    for (const id in clip.plans || {}) if (!DT.doc.plans[id]) DT.doc.plans[id] = clip.plans[id];
    const ids = [], groups = {}, copies = clip.shapes.map(function (o) {
      const s = DT.clone(o);
      DT.migrateShape(s); // may come from a drawing in an older version of the tool
      DT.hatchUpgrade(s, clip.version || 3, clip.mmPerUnit || DT.doc.mmPerUnit); // a clip of round 53 / 53b (another window)
      s.id = DT.newId();
      delete s.locked; // a copy can be moved, otherwise it would sit locked on top of the original
      if (s.group) s.group = groups[s.group] || (groups[s.group] = 'g' + DT.newId()); // copies form their own group
      return s;
    });
    const k = (clip.mmPerUnit || DT.doc.mmPerUnit) / DT.doc.mmPerUnit; // other drawing scale: keep the real size
    let b = DT.boundsOf(copies);
    if (Math.abs(k - 1) > 1e-9) {
      for (const s of copies) DT.scaleShape(s, DT.clone(s), b.x + b.w / 2, b.y + b.h / 2, k, k);
      b = DT.boundsOf(copies);
    }
    let dx = (12 * n) / DT.view.zoom, dy = dx;
    const v0 = DT.fromScreen({ x: 0, y: 0 }), v1 = DT.fromScreen({ x: canvas.clientWidth, y: canvas.clientHeight });
    if (at) { dx = at.x - (b.x + b.w / 2); dy = at.y - (b.y + b.h / 2); }
    else if (b.x > v1.x || b.x + b.w < v0.x || b.y > v1.y || b.y + b.h < v0.y) { // not in view (another drawing): to the middle
      dx = (v0.x + v1.x) / 2 - (b.x + b.w / 2); dy = (v0.y + v1.y) / 2 - (b.y + b.h / 2);
    }
    for (const s of copies) {
      DT.moveFrom(s, s, dx, dy);
      if (s.type === 'conv' && DT.convAutoName(s.text)) s.text = DT.convNextName(s.conv.kind); // round 50: a copy gets the next number
      if (DT.callIsNum(s) && DT.callAutoNum(s.text)) s.text = DT.callNextNum(); // round 64: a position number too
      DT.doc.shapes.push(s);
      ids.push(s.id);
    }
    DT.setTool('select');
    DT.sel = new Set(ids);
    DT.commit();
  }
  DT.copy = function () {
    if (!DT.sel.size) return null;
    const shapes = DT.selected().map(DT.clone);
    clipboard = { version: 5, shapes: shapes, images: DT.usedImages(shapes), plans: DT.usedPlans(shapes), mmPerUnit: DT.doc.mmPerUnit, key: Math.random().toString(36).slice(2) };
    pasteN = 0;
    return clipboard;
  };
  // clip: shapes from the system clipboard (see picture.js); without it the last copy in this window.
  // at: world point for the middle of the copies (right-click menu), otherwise a little beside the last ones
  DT.paste = function (clip, at) {
    if (clip && (!clipboard || clip.key !== clipboard.key)) { clipboard = clip; pasteN = 0; }
    if (clipboard && clipboard.shapes.length) addCopies(clipboard, ++pasteN, at);
  };
  DT.canPaste = function () { return !!(clipboard && clipboard.shapes.length); };
  DT.duplicate = function () { if (DT.sel.size) addCopies({ version: 5, shapes: DT.selected(), mmPerUnit: DT.doc.mmPerUnit }, 1); };
  DT.deleteSel = function () {
    if (DT.xsel) { // the selected construction line
      DT.doc.xlines = (DT.doc.xlines || []).filter(function (x) { return x.id !== DT.xsel; });
      DT.xsel = null;
      return DT.commit();
    }
    if (DT.tool === 'node') return DT.points.remove(); // Edit points: Delete removes the selected points, never the shape
    if (!DT.sel.size) return;
    if (DT.tool === 'crop') DT.setTool('select');
    DT.doc.shapes = DT.doc.shapes.filter(function (s) { return !DT.sel.has(s.id); });
    DT.sel = new Set();
    DT.commit();
  };
  DT.selectAll = function () { // everything except the plans (as before, when the plan was the background) and the construction lines
    DT.xsel = null;
    DT.sel = new Set(DT.doc.shapes.filter(function (s) { return !DT.isPlan(s); }).map(function (s) { return s.id; }));
    DT.refresh();
  };
  DT.nudge = function (dx, dy) {
    const k = 1 / DT.view.zoom, xs = !DT.sel.size && DT.xsel && DT.xlineById(DT.xsel);
    if (xs) { DT.moveXline(xs, dx * k, dy * k); return DT.commit(); } // a construction line moves too
    if (DT.tool === 'node' && DT.points.moveBy(dx * k, dy * k)) return; // Edit points: the selected points
    if (!DT.sel.size) return;
    for (const s of DT.selected()) if (!s.locked) DT.moveFrom(s, s, dx * k, dy * k);
    DT.commit();
  };
  // all the way to the front or back
  DT.order = function (front) {
    if (!DT.sel.size) return;
    const a = DT.doc.shapes.filter(function (s) { return DT.sel.has(s.id); });
    const b = DT.doc.shapes.filter(function (s) { return !DT.sel.has(s.id); });
    DT.doc.shapes = front ? b.concat(a) : a.concat(b);
    DT.commit();
  };
  // one step forward or back: past the next shape, or past a whole group as one
  DT.orderStep = function (up) {
    if (!DT.sel.size) return;
    const runs = []; // drawing order in runs of shapes with the same group and selection
    for (const s of DT.doc.shapes) {
      const on = DT.sel.has(s.id), last = runs[runs.length - 1];
      if (last && s.group && last.group === s.group && last.on === on) last.shapes.push(s);
      else runs.push({ group: s.group, on: on, shapes: [s] });
    }
    const swap = function (i) { const t = runs[i]; runs[i] = runs[i + 1]; runs[i + 1] = t; };
    if (up) { for (let i = runs.length - 2; i >= 0; i--) if (runs[i].on && !runs[i + 1].on) swap(i); }
    else { for (let i = 1; i < runs.length; i++) if (runs[i].on && !runs[i - 1].on) swap(i - 1); }
    DT.doc.shapes = [].concat.apply([], runs.map(function (r) { return r.shapes; }));
    DT.commit();
  };
  // locks the selection, or unlocks it if everything in it is locked already
  DT.toggleLock = function () {
    const sel = DT.selected();
    if (!sel.length) return;
    const lock = !sel.every(function (s) { return s.locked; });
    if (lock && DT.tool === 'crop') DT.setTool('select');
    for (const s of sel) { if (lock) s.locked = true; else delete s.locked; }
    DT.commit();
  };
})();
