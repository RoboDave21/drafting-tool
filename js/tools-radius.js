'use strict';
/*
 * tools-radius.js - the bent line's radius box (while drawn, and after a click on the middle dot of a selected bent
 * line) and the corner radius dots of a selected rectangle or polygon. Moved unchanged out of tools.js (round 94);
 * loads after tools-pline.js.
 */
(function () {
  const DT = window.DT;
  const T = DT.toolsShared;
  const resizeCursor = T.resizeCursor; // tools-pointers.js
  const S = T.S, snapPt = T.snapPt, setBend = T.setBend; // tools-base.js (round 93)
  const tiState = T.tiState, tiMouse = T.tiMouse, typedVal = T.typedVal; // tools-typein.js (round 94)

  // ---------- the bent line's radius (round 80, his answer A8: "only one field that adds, so I can type in the radius") ----------
  // While a bent line is drawn (after both ends) and after a click on the middle dot of a selected bent line, one box at the
  // mouse shows the radius and takes a typed one: the bend on the mouse's side (a minus sign: the other side), the shorter arc
  // unless the mouse shows more than a half circle; at least half the distance between the ends. Backspace to empty gives
  // the mouse back; Enter or a click places it; Esc: drawing: as before; the dot: the bend goes back.
  function arcLine() { return S.bendJob ? DT.byId(S.bendJob.id) : DT.draft; }
  DT.radiusStep = function () { return S.bendJob ? 'bendtype' : DT.tool === 'arc' && S.dimJob && S.dimJob.stage === 2 ? 'arc2' : ''; }; // the bottom bar's hint
  function radiusHint() { const s = arcLine(); return 'The radius must be at least half the distance between the ends: ' + DT.fmt(Math.hypot(s.x2 - s.x1, s.y2 - s.y1) / 2) + '.'; }
  // the typed radius (null: nothing typed, or less than half the chord: the mouse decides)
  function arcRadius() {
    const v = typedVal(0), s = arcLine();
    if (v == null || !s) return null;
    return Math.abs(v) >= Math.hypot(s.x2 - s.x1, s.y2 - s.y1) / 2 - 1e-9 ? v : null;
  }
  // the bend from the mouse point m, or from the typed radius on the mouse's side
  function arcShow() {
    const s = arcLine(), t = tiState(), m = t && t.m;
    if (!s) return;
    if (m) setBend(s, m);
    const R = arcRadius();
    if (R != null) {
      const c = Math.hypot(s.x2 - s.x1, s.y2 - s.y1), mb = m ? DT.bendTo(s, m) : s.bend || 0, side = (mb < 0 ? -1 : 1) * (R < 0 ? -1 : 1);
      const q = Math.sqrt(Math.max(0, R * R - (c * c) / 4)), h = Math.abs(mb) > c / 2 ? Math.abs(R) + q : Math.abs(R) - q; // more than a half circle: the long arc
      s.bend = side * h;
      DT.overlay.snap = null; // the mouse no longer places the middle
    }
    const j = S.dimJob || S.bendJob, sp = j && j.sp;
    if (sp) DT.overlay.label = { text: t && t.text[0] && R == null ? radiusHint() : 'L ' + DT.fmt(DT.lineLen(s)), x: sp.x, y: sp.y + 28 }; // under the radius box
    DT.refresh();
  }
  function arcPlace() {
    if (S.bendJob) return bendPlace();
    const s = DT.draft;
    s.id = DT.newId();
    DT.doc.shapes.push(s);
    DT.setTool('select');
    DT.sel = new Set([s.id]);
    DT.commit();
  }
  // the dot of a selected bent line clicked (not dragged): from now on its middle follows the mouse
  function bendBegin(s, o, sp) {
    S.bendJob = { id: s.id, o: o, doc: DT.doc, sp: sp };
    DT.overlay.label = { text: 'L ' + DT.fmt(DT.lineLen(s)), x: sp.x, y: sp.y + 28 };
    DT.refresh();
  }
  function bendMouse(e, sp, wp) {
    const s = DT.byId(S.bendJob.id);
    if (!s) { S.bendJob = null; return; }
    S.bendJob.sp = sp;
    tiMouse(e, wp, e.altKey ? wp : snapPt(e, wp, [s.id]));
    arcShow();
  }
  function bendBack() { // Esc, Undo, a right-click, another tool: the bend as it was, the line stays selected
    const j = S.bendJob;
    S.bendJob = null;
    const s = j && j.doc === DT.doc && DT.byId(j.id);
    if (s) s.bend = j.o.bend;
    if (s && !s.bend) delete s.bend;
    if (s && j.o.bend == null) delete s.bend;
    DT.overlay.label = null; DT.overlay.snap = null;
    DT.refresh();
  }
  function bendPlace() {
    const j = S.bendJob, s = DT.byId(j.id);
    S.bendJob = null;
    DT.overlay.label = null; DT.overlay.snap = null;
    if (!s || (s.bend || 0) === (j.o.bend || 0)) return DT.refresh(); // unchanged: no undo step
    if (!s.bend) delete s.bend;
    DT.commit();
  }
  // ---------- corner radius dots (round 28, like Figma) ----------
  // A selected rectangle (sharp or rounded, not locked) shows a small dot near each corner while the mouse is over it.
  // Dragging a dot towards the middle rounds all four corners together, back to the corner makes them sharp again
  // (rect <-> round); at most half the shorter side. Shift: whole units of the drawing. One drag, one undo step.
  // Shown only when the rectangle is big enough on the screen for the dots to stay clear of the handles.
  // Round 34b: the polygon forms too (a dot on each corner's bisector; the kind stays, only "radius" changes).
  const RDOT_IN = 12, RDOT_SIDE = 60; // screen px: the dots' least distance from the corner; the shorter side they need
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
  // the dots to draw (render-marks.js): while the mouse is over the selected rectangle, or one of them is dragged
  DT.radiusHandles = function () {
    const s = radiusBox();
    return s && (S.rdHover === s.id || (S.drag && S.drag.mode === 'radius')) ? radiusDots(s) : null;
  };
  function radiusCursor(rd) { const v = DT.rot(rd.cx, rd.cy, rd.s.rot || 0); return resizeCursor(v.x, v.y); }
  function radiusDotAt(sp) {
    const s = radiusBox();
    if (!s || S.rdHover !== s.id) return null;
    const p = radiusDots(s).find(function (p) { return Math.hypot(p.x - sp.x, p.y - sp.y) <= 7; });
    return p ? { s: s, cx: p.cx, cy: p.cy, i: p.i } : null;
  }
  // the mouse over the selected rectangle shows its dots (4 px beyond its edges still counts)
  function radiusHover(wp) {
    const s = radiusBox(), q = s && DT.toLocal(s, wp), m = 4 / DT.view.zoom;
    const id = q && Math.abs(q.x) <= s.w / 2 + m && Math.abs(q.y) <= s.h / 2 + m ? s.id : null;
    if (id !== S.rdHover) { S.rdHover = id; DT.requestRender(); }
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
  Object.assign(T, { arcLine: arcLine, radiusHint: radiusHint, arcRadius: arcRadius, arcShow: arcShow,
    arcPlace: arcPlace, bendBegin: bendBegin, bendMouse: bendMouse, bendBack: bendBack, bendPlace: bendPlace,
    radiusCursor: radiusCursor, radiusDotAt: radiusDotAt, radiusHover: radiusHover, cornerIn: cornerIn,
    dragRadius: dragRadius }); // for tools-typein.js, tools-pline.js and tools.js
})();
