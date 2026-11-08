'use strict';
/*
 * snap.js - snapping and the grid. Points that are placed or dragged jump to corners, ends,
 * midpoints and centres of other shapes, onto their outlines, into line with other points
 * (shown with guide lines) and onto the grid when it is shown. Hold Alt to place freely.
 * What snapped is shown with DT.overlay.snap (drawn in render-marks.js).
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
    } else if (s.pipe) { // a pipe (round 31): the points of its centre line, the four ends of its outline; both outlines and the centre line
      const G = DT.pipeGeom(s), r = s.contours[0];
      r.forEach(function (n, i) { P(n, i === 0 || i === r.length - 1 ? 'end' : 'corner'); });
      if (G.pts.length > 1) for (const p of [G.left[0], G.right[0], G.left[G.left.length - 1], G.right[G.right.length - 1]]) P(p, 'end');
      const o = DT.pipeOutline(G);
      if (o.length) o.push(o[0]); // the line across the start
      for (const p of [o, DT.pipeFlat(G.centre)]) for (let i = 1; i < p.length; i++) segs.push([p[i - 1], p[i]]);
    } else if (s.type === 'conv') { // a conveyor (round 50): the ends and the middle of its centre line, the corners and the outline of its body
      const G = DT.convGeom(s);
      P({ x: s.x1, y: s.y1 }, 'end'); P({ x: s.x2, y: s.y2 }, 'end'); P({ x: (s.x1 + s.x2) / 2, y: (s.y1 + s.y2) / 2 }, 'mid');
      if (G.L > 1e-12) {
        if (s.conv.kind === 'belt' && s.conv.view === 'side') { for (const d of G.drums) P(d, 'center'); } else for (const c of G.corners) P(c, 'corner');
        const o = DT.convOutline(G);
        ring(o);
      }
    } else if (s.type === 'call') { // a callout (round 64): its tip, the landing or the circle's centre, the far end of its line
      DT.callSnap(s, P, segs);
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
        const corners = s.type === 'box' && DT.POLY_KINDS.has(s.kind) ? poly : DT.frame(s); // a polygon: its own corners (round 34: all of them)
        for (let i = 0; i < corners.length; i++) {
          const a = corners[i], b = corners[(i + 1) % corners.length];
          P(a, 'corner'); P({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, 'mid');
        }
      }
      P(s, 'center');
      ring(DT.cornerR(s) > 0 && DT.POLY_KINDS.has(s.kind) ? DT.roundedPoly(s).map(function (q) { return DT.toWorld(s, q); }) : poly); // a rounded polygon: onto its rounded line (round 34b)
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
  // the outline pieces that come within r of p (their frame grown by r)
  function segsNear(segs, p, r) {
    return segs.filter(function (sg) {
      const a = sg[0], b = sg[1];
      return Math.min(a.x, b.x) - r <= p.x && Math.max(a.x, b.x) + r >= p.x && Math.min(a.y, b.y) - r <= p.y && Math.max(a.y, b.y) + r >= p.y;
    });
  }
  // where the line through a and b (seg: only between them) crosses the piece c-d; null when parallel or beside it
  function cross(a, b, c, d, seg) {
    const rx = b.x - a.x, ry = b.y - a.y, sx = d.x - c.x, sy = d.y - c.y, den = rx * sy - ry * sx;
    if (Math.abs(den) < 1e-12 * Math.hypot(rx, ry) * Math.hypot(sx, sy)) return null;
    const t = ((c.x - a.x) * sy - (c.y - a.y) * sx) / den, u = ((c.x - a.x) * ry - (c.y - a.y) * rx) / den, e = 1e-9;
    if (u < -e || u > 1 + e || (seg && (t < -e || t > 1 + e))) return null;
    return { x: a.x + t * rx, y: a.y + t * ry };
  }
  // where the endless lines through a, b and through c, d cross; null when parallel (round 32)
  function crossLines(a, b, c, d) {
    const rx = b.x - a.x, ry = b.y - a.y, sx = d.x - c.x, sy = d.y - c.y, den = rx * sy - ry * sx;
    if (Math.abs(den) < 1e-6 * Math.hypot(rx, ry) * Math.hypot(sx, sy)) return null;
    const t = ((c.x - a.x) * sy - (c.y - a.y) * sx) / den;
    return { x: a.x + t * rx, y: a.y + t * ry };
  }
  // Intersections (round 30d, his wish): where two outline pieces cross within r of p, as snap targets of kind
  // 'cross'. Only pieces near p are tested, so it stays quick in large drawings. Two pieces that only share an end
  // (the corners of one outline) give none; that end is already a corner.
  function crossings(segs, p, r) {
    const near = segsNear(segs, p, r), out = [];
    const same = function (u, v) { return Math.abs(u.x - v.x) + Math.abs(u.y - v.y) < 1e-9; };
    for (let i = 0; i < near.length && i < 400; i++) {
      for (let j = i + 1; j < near.length && j < 400; j++) {
        const A = near[i], B = near[j];
        if (same(A[0], B[0]) || same(A[0], B[1]) || same(A[1], B[0]) || same(A[1], B[1])) continue;
        const q = cross(A[0], A[1], B[0], B[1], true);
        if (q && Math.hypot(q.x - p.x, q.y - p.y) <= r) out.push({ x: q.x, y: q.y, k: 'cross' });
      }
    }
    return out;
  }

  // Snaps one point. Order: onto a snap point (round 23: a little further away and before any other point),
  // onto a point or where two outlines cross (round 30d), onto an outline, then for x and y separately: in line with
  // a point (guide line), otherwise onto the grid (if shown). An outline within reach while a guide line holds the
  // point in line (round 30d, his report: the guide went away near an outline) gives the point where the guide
  // crosses the outline, so the point stays in line and lies on the outline.
  // ext (round 32): extension lines of the pieces that end at a dragged end point, [{ a: the fixed end, b: where the
  // dragged end was }]; near one of them the point locks onto it (after points, before outlines).
  // Round 44: the direction guides while drawing use the same list ([{ a: the last point, b: a point one unit along
  // the direction, dir: true, label }], made by tools.js drawGuides).
  DT.snapPoint = function (p, exclude, ext) {
    const T = DT.snapTargets(exclude), r = RADIUS / DT.view.zoom;
    let best = null, bd = STRONG / DT.view.zoom;
    for (const t of T.pts) { if (t.k !== 'snap') continue; const d = Math.hypot(t.x - p.x, t.y - p.y); if (d <= bd) { bd = d; best = t; } }
    if (!best) {
      bd = r;
      for (const t of T.pts.concat(crossings(T.segs, p, r))) { const d = Math.hypot(t.x - p.x, t.y - p.y); if (d <= bd) { bd = d; best = t; } }
    }
    if (best) { DT.overlay.snap = { mark: { x: best.x, y: best.y, k: best.k, name: best.name } }; return { x: best.x, y: best.y }; }
    const e = ext && ext.length ? onExt(p, ext, exclude, r) : null;
    if (e) return e;
    let gx = null, gy = null, bx = r, by = r;
    for (const t of T.pts) {
      const dx = Math.abs(t.x - p.x), dy = Math.abs(t.y - p.y);
      if (dx < bx) { bx = dx; gx = t; }
      if (dy < by) { by = dy; gy = t; }
    }
    let on = null;
    bd = r;
    for (const sg of T.segs) {
      const q = nearestOnSeg(p, sg[0], sg[1]), d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d <= bd) { bd = d; on = q; }
    }
    if (on && (gx || gy)) { // in line with a point AND on an outline: where the guide crosses the outline
      let hit = null, hd = 2 * r;
      const near = segsNear(T.segs, p, 2 * r);
      for (const g of [gx && [gx, { x: gx.x, y: gx.y + 1 }], gy && [gy, { x: gy.x + 1, y: gy.y }]]) {
        if (!g) continue;
        for (const sg of near) {
          const q = cross(g[0], g[1], sg[0], sg[1], false), d = q && Math.hypot(q.x - p.x, q.y - p.y);
          if (q && d <= hd) { hd = d; hit = { q: q, g: g[0] }; }
        }
      }
      if (hit) {
        DT.overlay.snap = { mark: { x: hit.q.x, y: hit.q.y, k: 'edge' }, guides: [[hit.g.x, hit.g.y, hit.q.x, hit.q.y]] };
        return hit.q;
      }
    }
    if (on) { DT.overlay.snap = { mark: { x: on.x, y: on.y, k: 'edge' } }; return on; }
    const step = DT.gridShown() ? DT.gridStep() : 0, o = DT.originOf(); // the grid runs through the zero point
    const x = gx ? gx.x : step ? o.x + Math.round((p.x - o.x) / step) * step : p.x;
    const y = gy ? gy.y : step ? o.y + Math.round((p.y - o.y) / step) * step : p.y;
    const guides = [];
    if (gx) guides.push([gx.x, gx.y, x, y]);
    if (gy) guides.push([gy.x, gy.y, x, y]);
    DT.overlay.snap = gx || gy || step ? { mark: { x: x, y: y, k: gx || gy ? 'guide' : 'grid' }, guides: guides } : null;
    return { x: x, y: y };
  };

  // Extension guides (round 32, AutoCAD's "extension"): while an end point is dragged, a mouse within reach of the line
  // through a piece's fixed end and where the dragged end was locks the point onto that line, so the piece keeps its
  // angle and only gets longer or shorter. Along the line it still stops on points, outlines and in line with points
  // (snapAlong); near two such lines (an inner point of a polyline) it takes their crossing.
  // A direction guide (round 44: x.dir, while a polyline, pipe or line is drawn) runs from its point a through the new
  // point to 40 px beyond it and carries a label (x.label, the 5th entry, drawn by render-marks.js drawSnap).
  function extGuide(x, q) { // the dashed guide: from the new point past where the end was (24 px beyond the farther one)
    const L = Math.hypot(x.b.x - x.a.x, x.b.y - x.a.y), ux = (x.b.x - x.a.x) / L, uy = (x.b.y - x.a.y) / L;
    const tq = (q.x - x.a.x) * ux + (q.y - x.a.y) * uy, e = (x.dir ? 40 : 24) / DT.view.zoom;
    const t0 = x.dir ? 0 : Math.min(L, tq), t1 = x.dir ? tq + (tq < 0 ? -e : e) : Math.max(L, tq) + e;
    const g = [x.a.x + ux * t0, x.a.y + uy * t0, x.a.x + ux * t1, x.a.y + uy * t1];
    if (x.label) g.push(x.label);
    return g;
  }
  function onExt(p, ext, exclude, r) {
    const hits = [];
    for (const x of ext) {
      const L = Math.hypot(x.b.x - x.a.x, x.b.y - x.a.y);
      if (L < 1e-12) continue;
      const ux = (x.b.x - x.a.x) / L, uy = (x.b.y - x.a.y) / L, t = (p.x - x.a.x) * ux + (p.y - x.a.y) * uy;
      const q = { x: x.a.x + ux * t, y: x.a.y + uy * t }, d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d <= r) hits.push({ x: x, q: q, d: d });
    }
    if (!hits.length) return null;
    hits.sort(function (u, v) { return (u.x.dir ? 1 : 0) - (v.x.dir ? 1 : 0) || u.d - v.d; }); // round 78: an extension before a direction guide (Edit points has both)
    if (hits.length > 1) { // two extensions: where they cross
      const c = crossLines(hits[0].x.a, hits[0].x.b, hits[1].x.a, hits[1].x.b);
      if (c && Math.hypot(c.x - p.x, c.y - p.y) <= r) {
        DT.overlay.snap = { mark: { x: c.x, y: c.y, k: 'cross' }, guides: [extGuide(hits[0].x, c), extGuide(hits[1].x, c)] };
        return c;
      }
    }
    const h = hits[0], q = DT.snapAlong(h.x.a, h.q, exclude, false, hits.slice(1).map(function (u) { return u.x; }));
    const sn = DT.overlay.snap || { mark: { x: q.x, y: q.y, k: 'guide' } };
    sn.guides = (sn.guides || []).concat([extGuide(h.x, q)]);
    DT.overlay.snap = sn;
    return q;
  }

  // Snapping along a held direction (round 30d, his wish: from a corner straight down with Shift until the line meets an
  // object). b lies on the line from a in the direction Shift chose; it slides along that line and stops, within reach
  // of b, on a point lying on the line (a corner, an end, a crossing …), else where the line crosses an outline or one
  // of the extension lines in ext (round 32, as in snapPoint), else level with a point (in line with it across or up,
  // shown with a guide). free: Alt held (no snapping).
  DT.snapAlong = function (a, b, exclude, free, ext) {
    const L = Math.hypot(b.x - a.x, b.y - a.y);
    if (!DT.snapOn || free || L < 1e-12) { DT.overlay.snap = null; return b; }
    const T = DT.snapTargets(exclude), r = RADIUS / DT.view.zoom, ux = (b.x - a.x) / L, uy = (b.y - a.y) / L;
    const near = function (q) { return Math.hypot(q.x - b.x, q.y - b.y); };
    let best = null, bd = r;
    const pts = T.pts.concat(crossings(T.segs, b, r));
    for (const t of pts) { // on the line (within half a pixel of it)
      if (Math.abs((t.x - a.x) * uy - (t.y - a.y) * ux) * DT.view.zoom > 0.5) continue;
      const q = { x: a.x + ((t.x - a.x) * ux + (t.y - a.y) * uy) * ux, y: a.y + ((t.x - a.x) * ux + (t.y - a.y) * uy) * uy };
      if (near(q) <= bd) { bd = near(q); best = { q: q, mark: { x: q.x, y: q.y, k: t.k, name: t.name } }; }
    }
    if (!best) { // where the line crosses an outline
      bd = r;
      for (const sg of segsNear(T.segs, b, r)) {
        const q = cross(a, b, sg[0], sg[1], false);
        if (q && near(q) <= bd) { bd = near(q); best = { q: q, mark: { x: q.x, y: q.y, k: 'edge' } }; }
      }
      for (const x of ext || []) { // an extension line (round 32)
        const q = crossLines(a, b, x.a, x.b);
        if (q && near(q) <= bd) { bd = near(q); best = { q: q, mark: { x: q.x, y: q.y, k: 'cross' }, guides: [extGuide(x, q)] }; }
      }
    }
    if (!best) { // level with a point: across (same y) or up (same x)
      bd = r;
      for (const t of T.pts) {
        for (const g of [{ x: t.x + 1, y: t.y }, { x: t.x, y: t.y + 1 }]) {
          const q = crossLines(a, b, t, g); // round 44: the whole level line (cross() only took 1 unit beside the point)
          if (q && near(q) <= bd) { bd = near(q); best = { q: q, mark: { x: q.x, y: q.y, k: 'guide' }, guides: [[t.x, t.y, q.x, q.y]] }; }
        }
      }
    }
    DT.overlay.snap = best ? { mark: best.mark, guides: best.guides } : null;
    return best ? best.q : b;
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
