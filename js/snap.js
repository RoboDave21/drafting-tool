'use strict';
/*
 * snap.js - snapping and the grid. Points that are placed or dragged jump to corners, ends,
 * midpoints and centres of other shapes, onto their outlines, into line with other points
 * (shown with guide lines) and onto the grid when it is shown. Hold Alt to place freely.
 * What snapped is shown with DT.overlay.snap (drawn in render.js).
 */
(function () {
  const DT = window.DT;
  const RADIUS = 8; // screen pixels
  const STRONG = 12; // snap points (round 23) win within this many screen pixels over everything else

  DT.snapOn = true;
  try { DT.snapOn = localStorage.getItem('dt.snap') !== '0'; } catch (e) { /* storage not available */ }
  DT.setSnap = function (on) {
    DT.snapOn = on;
    try { localStorage.setItem('dt.snap', on ? '1' : '0'); } catch (e) { /* ignore */ }
    DT.refresh();
  };

  // Grid spacing in world units as it is drawn: the set spacing, made coarser when zoomed out
  // so the lines stay at least 8 pixels apart.
  DT.gridShown = function () { return !!(DT.doc.grid && DT.doc.grid.show && DT.doc.grid.size > 0); };
  DT.gridStep = function () {
    let st = DT.doc.grid.size / DT.doc.mmPerUnit;
    for (let i = 0; st * DT.view.zoom < 8 && i < 20; i++) st *= i % 2 ? 2 : 5;
    return st;
  };

  // Points (k = kind: corner, mid, center, end; snap = a snap point of its own, round 23) and outline pieces
  // of a shape that others snap to.
  DT.snapGeom = function (s) {
    const pts = [], segs = [];
    const P = function (p, k) { pts.push({ x: p.x, y: p.y, k: k }); };
    const ring = function (poly) { for (let i = 0; i < poly.length; i++) segs.push([poly[i], poly[(i + 1) % poly.length]]); };
    if (s.type === 'snap') {
      pts.push({ x: s.x, y: s.y, k: 'snap', name: s.name || '' });
    } else if (s.type === 'line') {
      const q = DT.linePts(s), A = DT.arcOf(s);
      P(q[0], 'end'); P(q[q.length - 1], 'end'); P(DT.lineMid(s), 'mid');
      if (A) P({ x: A.cx, y: A.cy }, 'center'); // centre of a bent line
      for (let i = 1; i < q.length; i++) segs.push([q[i - 1], q[i]]);
    } else if (s.type === 'dim') {
      P({ x: s.x1, y: s.y1 }, 'end'); P({ x: s.x2, y: s.y2 }, 'end');
    } else if (s.type === 'free') {
      const p = s.pts.map(function (q) { return { x: q[0], y: q[1] }; });
      if (!s.closed) { P(p[0], 'end'); P(p[p.length - 1], 'end'); }
      for (let i = 1; i < p.length; i++) segs.push([p[i - 1], p[i]]);
    } else if (s.type === 'poly') { // free shape (round 20): its points (open: the two ends) and its outline
      for (const r of s.contours) r.forEach(function (n, i) { P(n, !s.closed && (i === 0 || i === r.length - 1) ? 'end' : 'corner'); });
      for (const p of DT.polyFlat(s)) for (let i = 1; i < p.length; i++) segs.push([p[i - 1], p[i]]);
      if (s.closed) { const bb = DT.aabb(s); P({ x: bb.x + bb.w / 2, y: bb.y + bb.h / 2 }, 'center'); }
    } else if (s.type === 'path') {
      for (const r of s.rings) {
        const p = r.map(function (q) { return { x: q[0], y: q[1] }; }), n = p.length;
        for (let i = 0; i < n; i++) { // only real corners, not the many points along a curve
          const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n];
          const t = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x);
          if (Math.abs(Math.atan2(Math.sin(t), Math.cos(t))) > 0.35) P(b, 'corner');
        }
        ring(p);
      }
      const bb = DT.aabb(s);
      P({ x: bb.x + bb.w / 2, y: bb.y + bb.h / 2 }, 'center');
    } else { // box or text block
      const poly = DT.localPoly(s).map(function (q) { return DT.toWorld(s, q); });
      if (s.type === 'box' && s.kind === 'ellipse') {
        for (const i of [0, 10, 20, 30]) P(poly[i], 'end'); // right, bottom, left, top
      } else if (s.type === 'box' && s.kind === 'cloud') { // the corners where two arcs meet
        for (const c of DT.cloudArcs(s).corners) P(DT.toWorld(s, { x: c[0], y: c[1] }), 'corner');
      } else {
        const corners = s.type === 'box' && (s.kind === 'triangle' || s.kind === 'diamond') ? poly : DT.frame(s);
        for (let i = 0; i < corners.length; i++) {
          const a = corners[i], b = corners[(i + 1) % corners.length];
          P(a, 'corner'); P({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, 'mid');
        }
      }
      P(s, 'center');
      ring(poly);
    }
    return { pts: pts, segs: segs };
  };

  // Everything visible that can be snapped to, except the shapes in "exclude" (ids).
  DT.snapTargets = function (exclude) {
    const ex = exclude instanceof Set ? exclude : new Set(exclude || []);
    const m = 60, a = DT.fromScreen({ x: -m, y: -m }), b = DT.fromScreen({ x: DT.canvas.clientWidth + m, y: DT.canvas.clientHeight + m });
    const out = { pts: [], segs: [] };
    for (const s of DT.doc.shapes) {
      if (ex.has(s.id)) continue;
      const bb = DT.aabb(s);
      if (bb.x > b.x || bb.x + bb.w < a.x || bb.y > b.y || bb.y + bb.h < a.y) continue;
      const g = DT.snapGeom(s);
      for (const p of g.pts) out.pts.push(p);
      for (const sg of g.segs) out.segs.push(sg);
    }
    if (DT.axesOn) { const o = DT.originOf(); out.pts.push({ x: o.x, y: o.y, k: 'center' }); } // the zero point, while the axes are shown
    // construction lines (round 19): their clicked points, the lines themselves, and where they cross
    // each other and the outlines of the shapes in view
    const xl = (DT.doc.xlines || []).filter(function (x) { return !ex.has(x.id); }), edges = out.segs.length; // not the one being moved
    const inView = function (p) { return p.x >= a.x && p.x <= b.x && p.y >= a.y && p.y <= b.y; };
    const P = function (p, k) { if (p && inView(p)) out.pts.push({ x: p.x, y: p.y, k: k }); };
    for (let i = 0; i < xl.length; i++) {
      const x = xl[i];
      P(x, 'end'); // its first clicked point: the only point of its own (round 19b)
      for (let j = 0; j < i; j++) P(DT.xlineCross(x, xl[j]), 'corner');
      for (let j = 0; j < edges; j++) P(DT.xlineCross(x, out.segs[j][0], out.segs[j][1]), 'corner');
    }
    for (const x of xl) out.segs.push(DT.xlineSeg(x, { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y }));
    if (DT.xlineFirst) out.pts.push({ x: DT.xlineFirst.x, y: DT.xlineFirst.y, k: 'end' }); // the first point of the one being placed
    for (const p of DT.snapExtra || []) out.pts.push(p); // Edit points (round 20): the points of the shape that stay where they are
    return out;
  };

  function nearestOnSeg(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)) : 0;
    return { x: a.x + t * dx, y: a.y + t * dy };
  }

  // Snaps one point. Order: onto a snap point (round 23: a little further away and before any other point),
  // onto a point, onto an outline, then for x and y separately: in line with a point (guide line), otherwise
  // onto the grid (if shown).
  DT.snapPoint = function (p, exclude) {
    const T = DT.snapTargets(exclude), r = RADIUS / DT.view.zoom;
    let best = null, bd = STRONG / DT.view.zoom;
    for (const t of T.pts) { if (t.k !== 'snap') continue; const d = Math.hypot(t.x - p.x, t.y - p.y); if (d <= bd) { bd = d; best = t; } }
    if (!best) {
      bd = r;
      for (const t of T.pts) { const d = Math.hypot(t.x - p.x, t.y - p.y); if (d <= bd) { bd = d; best = t; } }
    }
    if (best) { DT.overlay.snap = { mark: { x: best.x, y: best.y, k: best.k, name: best.name } }; return { x: best.x, y: best.y }; }
    let on = null;
    bd = r;
    for (const sg of T.segs) {
      const q = nearestOnSeg(p, sg[0], sg[1]), d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d <= bd) { bd = d; on = q; }
    }
    if (on) { DT.overlay.snap = { mark: { x: on.x, y: on.y, k: 'edge' } }; return on; }
    let gx = null, gy = null, bx = r, by = r;
    for (const t of T.pts) {
      const dx = Math.abs(t.x - p.x), dy = Math.abs(t.y - p.y);
      if (dx < bx) { bx = dx; gx = t; }
      if (dy < by) { by = dy; gy = t; }
    }
    const step = DT.gridShown() ? DT.gridStep() : 0, o = DT.originOf(); // the grid runs through the zero point
    const x = gx ? gx.x : step ? o.x + Math.round((p.x - o.x) / step) * step : p.x;
    const y = gy ? gy.y : step ? o.y + Math.round((p.y - o.y) / step) * step : p.y;
    const guides = [];
    if (gx) guides.push([gx.x, gx.y, x, y]);
    if (gy) guides.push([gy.x, gy.y, x, y]);
    DT.overlay.snap = gx || gy || step ? { mark: { x: x, y: y, k: gx || gy ? 'guide' : 'grid' }, guides: guides } : null;
    return { x: x, y: y };
  };

  // Snapping while shapes are moved. d is the drag (with the original shapes in d.origs);
  // dx, dy the movement so far. fixed ('x' or 'y') is an axis held still with Shift.
  // Returns the snapped movement.
  DT.snapMove = function (d, dx, dy, fixed) {
    if (!d.snapT) {
      d.snapT = DT.snapTargets(d.origs.map(function (o) { return o.id; }));
      const bb = DT.boundsOf(d.origs), M = [];
      for (const fx of [0, 0.5, 1]) for (const fy of [0, 0.5, 1]) M.push({ x: bb.x + fx * bb.w, y: bb.y + fy * bb.h });
      for (const o of d.origs) if (o.type === 'snap') M.push({ x: o.x, y: o.y, k: 'snap', name: o.name || '' }); // its snap points first (round 23)
      for (const o of d.origs) if (o.type !== 'snap') for (const p of DT.snapGeom(o).pts) { if (M.length < 300) M.push(p); }
      d.snapM = M; // M[0] is the top left corner of the selection
    }
    const T = d.snapT.pts, M = d.snapM, r = RADIUS / DT.view.zoom;
    if (!fixed) { // a point of the moved shapes onto a point of another shape; a snap point (moved or not) first and from further away
      let best = null, bd = STRONG / DT.view.zoom;
      for (const m of M) {
        const x = m.x + dx, y = m.y + dy;
        for (const t of T) { if (m.k !== 'snap' && t.k !== 'snap') continue; const dd = Math.hypot(t.x - x, t.y - y); if (dd <= bd) { bd = dd; best = [m, t]; } }
      }
      if (!best) {
        bd = r;
        for (const m of M) {
          const x = m.x + dx, y = m.y + dy;
          for (const t of T) { const dd = Math.hypot(t.x - x, t.y - y); if (dd <= bd) { bd = dd; best = [m, t]; } }
        }
      }
      if (best) {
        const sn = best[0].k === 'snap' ? best[0] : best[1];
        DT.overlay.snap = { mark: { x: best[1].x, y: best[1].y, k: sn.k === 'snap' ? 'snap' : best[1].k, name: sn.name } };
        return { dx: best[1].x - best[0].x, dy: best[1].y - best[0].y };
      }
    }
    let ax = null, ay = null, bx = r, by = r;
    for (const m of M) {
      for (const t of T) {
        if (fixed !== 'x') { const e = Math.abs(m.x + dx - t.x); if (e < bx) { bx = e; ax = [m, t]; } }
        if (fixed !== 'y') { const e = Math.abs(m.y + dy - t.y); if (e < by) { by = e; ay = [m, t]; } }
      }
    }
    const step = DT.gridShown() ? DT.gridStep() : 0, c = M[0], o = DT.originOf();
    let nx = dx, ny = dy;
    if (ax) nx = ax[1].x - ax[0].x; else if (step && fixed !== 'x') nx = o.x + Math.round((c.x + dx - o.x) / step) * step - c.x;
    if (ay) ny = ay[1].y - ay[0].y; else if (step && fixed !== 'y') ny = o.y + Math.round((c.y + dy - o.y) / step) * step - c.y;
    const guides = [];
    if (ax) guides.push([ax[1].x, ax[1].y, ax[0].x + nx, ax[0].y + ny]);
    if (ay) guides.push([ay[1].x, ay[1].y, ay[0].x + nx, ay[0].y + ny]);
    DT.overlay.snap = guides.length ? { guides: guides } : null;
    return { dx: nx, dy: ny };
  };
})();
