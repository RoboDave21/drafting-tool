'use strict';
/*
 * tools-pline.js - construction lines; polylines (like AutoCAD's PLINE) and pipes while drawn, continuing a line or
 * polyline from an end, Continue and Join of freehand lines, Undo inside a polyline, the piece under the mouse.
 * Moved unchanged out of tools.js (round 94); loads after tools-transform.js.
 */
(function () {
  const DT = window.DT;
  const ta = document.getElementById('textedit');
  const T = DT.toolsShared;
  const S = T.S, makePline = T.makePline; // tools-base.js (round 93)
  const tiKind = T.tiKind, typedVal = T.typedVal; // tools-typein.js (round 94)
  function bendBack() { return T.bendBack.apply(this, arguments); } // in tools-radius.js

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
    const ang = (-ta * Math.PI) / 180, L = Math.max(Math.hypot(m.x - S.xA.x, m.y - S.xA.y), 80 / DT.view.zoom);
    return { x: S.xA.x + Math.cos(ang) * L, y: S.xA.y + Math.sin(ang) * L };
  }
  // the construction line through its point and m (or the typed angle) while it is placed
  function xlineShow(m) {
    const b = xlineEnd(m);
    DT.overlay.xline = Math.hypot(b.x - S.xA.x, b.y - S.xA.y) > 1e-9 ? [DT.makeXline(S.xA, b)] : null;
    DT.overlay.label = null;
    if (b !== m) DT.overlay.snap = null; // a typed angle: the mouse no longer decides
  }
  function finishXline(b) {
    if (Math.hypot(b.x - S.xA.x, b.y - S.xA.y) * DT.view.zoom < 1) return; // the same point again: wait for another one
    const x = DT.makeXline(S.xA, b);
    S.xA = DT.xlineFirst = null;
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
  function plLast() { return S.pl.nodes[S.pl.nodes.length - 1]; }
  // the polyline as it is so far (with the piece to the mouse, rubber), as a free shape
  function plShape(rubber) {
    const nodes = S.pl.nodes.concat(rubber ? [{ x: rubber.x, y: rubber.y }] : []);
    if (!S.pl.src) return makePline(nodes, false, S.pl.pipe);
    const p = Object.assign({}, S.pl.poly, { contours: [nodes] });
    if (S.pl.back) { p.arrowStart = S.pl.poly.arrowEnd; p.arrowEnd = S.pl.poly.arrowStart; } // drawn the other way round meanwhile
    return p;
  }
  function plShow() {
    DT.draft = plShape(S.pl.rubber);
    DT.snapExtra = S.pl.nodes.map(function (n) { return { x: n.x, y: n.y, k: 'corner' }; }); // its own points are snap targets
    DT.overlay.pline = S.pl.nodes;
  }
  // the next point p: ignored on the last point, closes the polyline on its first point
  function addPlPt(p) {
    const last = plLast(), first = S.pl.nodes[0], z = DT.view.zoom;
    if (Math.hypot(p.x - last.x, p.y - last.y) * z < 3) return; // also the second click of a double-click
    if (S.pl.nodes.length >= 2 && !S.pl.pipe && Math.hypot(p.x - first.x, p.y - first.y) * z <= 8) { // a pipe never closes
      const curve = S.pl.nodes.some(function (n) { return n.i || n.o; });
      if (S.pl.nodes.length >= 3 || curve) { S.pl.closed = true; DT.setTool('select'); return; }
      return; // back onto the start of a single straight piece: nothing to close
    }
    S.pl.nodes.push({ x: p.x, y: p.y });
    S.pl.rubber = null;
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
    if (S.pl.nodes.length > Math.max(1, S.pl.base)) { S.pl.nodes.pop(); plShow(); return DT.refresh(); }
    const src = S.pl.src;
    S.pl = null;
    DT.draft = null; DT.plHide = null; DT.snapExtra = null; DT.overlay.pline = null; DT.overlay.label = null;
    if (src) { DT.setTool('select'); DT.sel = new Set([src]); }
    DT.refresh();
  }
  // something is halfway done with the mouse (a drag, the second click of a shape, a dimension, a measurement,
  // Resize, Rotate by reference ...): Space does not repeat the last tool then (round 23)
  DT.midAction = function () { return !!(S.drag || S.dimJob || S.measA || S.calibA || S.realA || S.rotJob || S.facJob || S.xA || S.drawA || S.callA || S.winA || DT.editingId || (DT.picEdit && DT.picEdit.busy()) || (DT.trim && DT.trim.busy()) || (DT.segType && DT.segType.active()) || S.bendJob || S.freeCont); }; // round 80: bendJob, freeCont
  DT.pline = {
    active: function () { return !!S.pl; },
    back: function () { if (S.pl) plBack(); }
  };
  const undo0 = DT.undo;
  DT.undo = function () { // like AutoCAD's PLINE: Undo takes the last point back
    if (S.pl) plBack();
    else if (S.rotJob && DT.tool === 'rotref') DT.setTool('select'); // round 59: a turn not placed yet goes back, nothing else is undone
    else if (S.facJob && (DT.tool === 'scalef' || DT.tool === 'realsize')) DT.setTool('select'); // round 60: the same for a factor not applied yet (round 80: a length)
    else if (S.bendJob) bendBack(); // round 80: a bend not placed yet
    else undo0();
  };
  // Continues line or polyline s from its end 'start' or 'end' with the polyline tool (the + at its end, the
  // right-click menu). A line, arrow or bent line becomes a polyline with exactly its look. sp: pressed there
  // (a drag from the + draws the first new piece).
  DT.continueLine = function (s, which, sp) {
    if (!(DT.joinable(s) || DT.isPipe(s)) || s.locked) return; // a pipe goes on as a pipe (round 31)
    if (s.type === 'free') { // round 80: a freehand line is drawn on with the freehand tool, from that end
      DT.setTool('free');
      S.freeCont = { id: s.id, which: which };
      if (sp) { S.drag = { mode: 'free', last: sp, pts: [], sample: 1.5 / DT.view.zoom }; freeContStart(S.drag, DT.fromScreen(sp)); }
      else DT.toast('Hold the mouse button and draw on: the line goes on from its end.', 5000);
      DT.refresh();
      return;
    }
    const p = DT.toPoly(s);
    if (!p) return;
    DT.setTool(s.pipe ? 'pipe' : 'pline');
    const nodes = which === 'start' ? DT.reverseNodes(p.contours[0]) : p.contours[0].map(DT.clone);
    S.pl = { nodes: nodes, src: s.id, poly: p, back: which === 'start', base: nodes.length, rubber: null, pipe: !!s.pipe };
    DT.plHide = s.id; // the original is hidden while it is drawn on
    plShow();
    S.drag = sp ? { mode: 'plpt', sp: sp } : null;
    DT.refresh();
  };
  // Round 80: a freehand line goes on from an end (the + or the right-click menu): the next stroke of the freehand tool starts
  // at that end (pressed elsewhere: a straight piece to where it was pressed, shown before as a line to the mouse), the new
  // part smoothed like the line; ending on its other end closes it. One undo step, then Select with the line selected.
  function freeContEnd(s) { const p = S.freeCont.which === 'start' ? s.pts[0] : s.pts[s.pts.length - 1]; return [p[0], p[1]]; }
  function freeContStart(d, wp) {
    const s = DT.byId(S.freeCont.id);
    if (!s) { S.freeCont = null; return false; }
    d.cont = S.freeCont;
    d.pts = [freeContEnd(s)];
    if (Math.hypot(wp.x - d.pts[0][0], wp.y - d.pts[0][1]) * DT.view.zoom >= 1.5) d.pts.push([wp.x, wp.y]);
    DT.plHide = s.id; // the line is shown as the draft while it is drawn on
    DT.draft = freeContShape(d);
    return true;
  }
  // the line with the new part (d.pts from its end) smoothed like it
  function freeContShape(d) {
    const s = DT.byId(d.cont.id), p = DT.clone(s), back = d.cont.which === 'start';
    if (back) DT.reverseLine(p);
    const add = DT.smoothPts(d.pts, s.smooth || 0, d.sample, false);
    p.pts = p.pts.concat(add.slice(1));
    p.raw = (p.raw || p.pts).concat(d.pts.slice(1).map(function (q) { return [q[0], q[1]]; }));
    if (back) DT.reverseLine(p);
    delete p.id;
    return p;
  }
  function freeContRubber(wp) {
    const s = DT.byId(S.freeCont.id);
    if (!s) return;
    DT.plHide = s.id;
    DT.draft = freeContShape({ cont: S.freeCont, pts: [freeContEnd(s), [wp.x, wp.y]], sample: 1.5 / DT.view.zoom });
    DT.requestRender();
  }
  function freeContFinish(d) {
    const s = DT.byId(d.cont.id), z = DT.view.zoom;
    S.freeCont = null; DT.plHide = null; DT.draft = null;
    if (!s) return DT.setTool('select');
    const add = DT.simplify(d.pts, 0.25 / z), n = add.length;
    if (n >= 2 && Math.hypot(add[n - 1][0] - add[0][0], add[n - 1][1] - add[0][1]) * z >= 3) {
      const p = freeContShape({ cont: d.cont, pts: add, sample: d.sample });
      const other = d.cont.which === 'start' ? s.pts[s.pts.length - 1] : s.pts[0], end = add[n - 1];
      const b = DT.aabb(p);
      if (Math.hypot(end[0] - other[0], end[1] - other[1]) * z < 12 && Math.max(b.w, b.h) * z > 30) { // ending on its other end closes it
        p.closed = true;
        p.pts[p.pts.length - 1] = p.pts[0].slice(); p.raw[p.raw.length - 1] = p.raw[0].slice();
      }
      Object.assign(s, { pts: p.pts, raw: p.raw, closed: !!p.closed });
      DT.setTool('select');
      DT.sel = new Set([s.id]);
      DT.commit();
      return;
    }
    DT.setTool('select'); // nothing drawn: as it was
    DT.sel = new Set([s.id]);
    DT.refresh();
  }
  DT.freeCont = function () { return !!S.freeCont; }; // the bottom bar's hint; Esc keeps the line selected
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
    if (!S.pl) return DT.tool === 'pipe' ? 'Pipe ' + (DT.newPipeSpec() || {}).dn + ': click the first point of the centre line.' : 'Polyline: click the first point.';
    const s = plShape(S.pl.rubber), n = DT.segCount(s);
    let t = s.pipe ? 'Pipe ' + s.pipe.dn + ', bends ' + s.pipe.bend + ': length ' + DT.fmt(DT.pathLen(s)) + ' along the centre line'
      : 'Polyline: ' + n + (n === 1 ? ' segment, ' : ' segments, ') + DT.fmt(DT.pathLen(s));
    if (S.pl.rubber) t += ' (this segment ' + DT.fmt(Math.hypot(S.pl.rubber.x - plLast().x, S.pl.rubber.y - plLast().y)) + ')';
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

  Object.assign(T, { addXlines: addXlines, xlineEnd: xlineEnd, xlineShow: xlineShow, finishXline: finishXline,
    plLast: plLast, plShow: plShow, addPlPt: addPlPt, savePline: savePline, freeContStart: freeContStart,
    freeContShape: freeContShape, freeContRubber: freeContRubber, freeContFinish: freeContFinish,
    hoverSeg: hoverSeg }); // for tools-base.js, tools-typein.js and tools.js
})();
