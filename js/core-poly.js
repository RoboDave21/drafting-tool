'use strict';
/*
 * core-poly.js - free shapes (Edit points): their pieces and curves, DT.toPoly (any shape into a free shape with its look),
 * polylines (lengths, pieces, join, reverse, ends) and freehand smoothing. Moved unchanged out of core.js (round 96);
 * loads after core-geom.js.
 */
(function () {
  const DT = window.DT;
  const distSeg = DT.distSeg; // core-geom.js (round 96)

  // ---------- free shapes (round 20: Edit points) ----------
  // A free shape { type: 'poly', contours: [[node, ...], ...], closed, rot } is made of points (nodes)
  // { x, y, i: [x, y], o: [x, y], smooth } joined by straight pieces, or by curves (cubic Bézier) where a
  // point has a handle towards its neighbour (o: towards the next point, i: towards the previous one).
  // smooth: its two handles stay in one line. Everything in world units; rot is only the angle of the label.
  // Several contours: a combined shape with holes, filled even-odd. Made from any shape by DT.toPoly.
  DT.EDITABLE = ['box', 'line', 'free', 'path', 'poly'];
  DT.canEditPoints = function (s) { return !!s && (DT.EDITABLE.indexOf(s.type) >= 0 || (DT.isPic(s) && DT.hasClip(s))); }; // round 35: the outline of a free crop
  // the pieces of one contour: { a, c1, c2, b (points), curve, ia, ib (indices of its two nodes) }
  DT.polySegs = function (ring, closed) {
    const out = [], n = ring.length;
    for (let k = 0; k < (closed ? n : n - 1); k++) {
      const a = ring[k], b = ring[(k + 1) % n];
      out.push({ a: { x: a.x, y: a.y }, c1: a.o ? { x: a.o[0], y: a.o[1] } : { x: a.x, y: a.y },
        c2: b.i ? { x: b.i[0], y: b.i[1] } : { x: b.x, y: b.y }, b: { x: b.x, y: b.y }, curve: !!(a.o || b.i), ia: k, ib: (k + 1) % n });
    }
    return out;
  };
  // point at t (0..1) of piece g
  DT.bezAt = function (g, t) {
    const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
    return { x: a * g.a.x + b * g.c1.x + c * g.c2.x + d * g.b.x, y: a * g.a.y + b * g.c1.y + c * g.c2.y + d * g.b.y };
  };
  // piece g cut at t into two pieces with exactly the same look (de Casteljau)
  DT.bezSplit = function (g, t) {
    const L = function (p, q) { return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t }; };
    const p01 = L(g.a, g.c1), p12 = L(g.c1, g.c2), p23 = L(g.c2, g.b), a = L(p01, p12), b = L(p12, p23), m = L(a, b);
    return [{ a: g.a, c1: p01, c2: a, b: m, curve: true }, { a: m, c1: b, c2: p23, b: g.b, curve: true }];
  };
  // points along piece g (without its start) at most tol away from the curve
  DT.flatSeg = function (g, tol, out) {
    if (!g.curve) { out.push(g.b); return out; }
    const m = Math.max(Math.hypot(g.a.x - 2 * g.c1.x + g.c2.x, g.a.y - 2 * g.c1.y + g.c2.y), Math.hypot(g.c1.x - 2 * g.c2.x + g.b.x, g.c1.y - 2 * g.c2.y + g.b.y));
    const n = Math.max(1, Math.min(400, Math.ceil(Math.sqrt((0.75 * m) / tol))));
    for (let i = 1; i <= n; i++) out.push(DT.bezAt(g, i / n));
    return out;
  };
  // the shape as lines of points, one per contour (a closed one ends with its first point again);
  // tol: how far they may be from the curves (default: a fraction of a screen pixel)
  DT.polyFlat = function (s, tol) {
    tol = tol || Math.min(0.02, 0.3 / DT.view.zoom);
    return s.contours.map(function (r) {
      const out = [{ x: r[0].x, y: r[0].y }];
      for (const g of DT.polySegs(r, s.closed)) DT.flatSeg(g, tol, out);
      return out;
    });
  };
  // smallest and largest value of a cubic curve along one axis (where it turns back)
  function bezRange(p0, p1, p2, p3, r) {
    r[0] = Math.min(r[0], p0, p3); r[1] = Math.max(r[1], p0, p3);
    const a = -p0 + 3 * p1 - 3 * p2 + p3, b = 2 * (p0 - 2 * p1 + p2), c = p1 - p0, ts = [];
    if (Math.abs(a) < 1e-12) { if (Math.abs(b) > 1e-12) ts.push(-c / b); }
    else { const d = b * b - 4 * a * c; if (d >= 0) { const q = Math.sqrt(d); ts.push((-b + q) / (2 * a), (-b - q) / (2 * a)); } }
    for (const t of ts) {
      if (!(t > 0 && t < 1)) continue;
      const u = 1 - t, v = u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
      r[0] = Math.min(r[0], v); r[1] = Math.max(r[1], v);
    }
  }
  // exact bounding box of a free shape, seen turned by -deg (the frame of its label)
  DT.polyBox = function (s, deg) {
    const rx = [Infinity, -Infinity], ry = [Infinity, -Infinity];
    const T = deg ? function (p) { return DT.rot(p.x, p.y, -deg); } : function (p) { return p; };
    for (const r of s.contours) {
      for (const g of DT.polySegs(r, s.closed)) {
        const a = T(g.a), c1 = T(g.c1), c2 = T(g.c2), b = T(g.b);
        if (g.curve) { bezRange(a.x, c1.x, c2.x, b.x, rx); bezRange(a.y, c1.y, c2.y, b.y, ry); }
        else { rx[0] = Math.min(rx[0], a.x, b.x); rx[1] = Math.max(rx[1], a.x, b.x); ry[0] = Math.min(ry[0], a.y, b.y); ry[1] = Math.max(ry[1], a.y, b.y); }
      }
    }
    return { x: rx[0], y: ry[0], w: rx[1] - rx[0], h: ry[1] - ry[0] };
  };
  // the frame of a free shape's label: its bounding box at the label's angle (a turned rectangle keeps its frame)
  DT.polyFrame = function (s) {
    const r = s.rot || 0, b = DT.polyBox(s, r), c = DT.rot(b.x + b.w / 2, b.y + b.h / 2, r);
    return { x: c.x, y: c.y, w: b.w, h: b.h, rot: r };
  };
  // what a label is placed in: the box itself, or for a free shape a box of its frame
  DT.labelBox = function (s) {
    return s.type === 'poly' ? Object.assign({}, s, DT.polyFrame(s), { type: 'box', kind: 'rect' }) : s;
  };

  // ----- turning a shape into a free shape with exactly its look -----
  const P2 = function (x, y) { return { x: x, y: y }; };
  // a circular or elliptic arc as cubic pieces [p0, p1, p2, p3] of at most maxA radians each
  function arcCubics(cx, cy, rx, ry, a0, sweep, maxA) {
    const n = Math.max(1, Math.ceil(Math.abs(sweep) / maxA - 1e-9)), da = sweep / n, k = (4 / 3) * Math.tan(da / 4), out = [];
    for (let i = 0; i < n; i++) {
      const t0 = a0 + i * da, t1 = t0 + da;
      const p0 = P2(cx + rx * Math.cos(t0), cy + ry * Math.sin(t0)), p3 = P2(cx + rx * Math.cos(t1), cy + ry * Math.sin(t1));
      out.push([p0, P2(p0.x - k * rx * Math.sin(t0), p0.y + k * ry * Math.cos(t0)), P2(p3.x + k * rx * Math.sin(t1), p3.y - k * ry * Math.cos(t1)), p3]);
    }
    return out;
  }
  // nodes from pieces in order ([p0, p3] straight, [p0, p1, p2, p3] curved); a point whose two handles
  // lie in one line is smooth
  function nodesOf(pieces, closed) {
    const near = function (p, q) { return Math.hypot(p.x - q.x, p.y - q.y) < 1e-9; };
    pieces = pieces.filter(function (q) { return !(q.length === 2 && near(q[0], q[1])); }); // a straight piece of no length
    const nodes = [];
    pieces.forEach(function (q, k) {
      if (!k) nodes.push({ x: q[0].x, y: q[0].y });
      const a = nodes[nodes.length - 1];
      let b = { x: q[q.length - 1].x, y: q[q.length - 1].y };
      if (closed && k === pieces.length - 1) b = nodes[0];
      else nodes.push(b);
      if (q.length === 4) { a.o = [q[1].x, q[1].y]; b.i = [q[2].x, q[2].y]; }
    });
    for (const n of nodes) {
      if (!n.i || !n.o) continue;
      const ax = n.x - n.i[0], ay = n.y - n.i[1], bx = n.o[0] - n.x, by = n.o[1] - n.y, la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
      if (la && lb && Math.abs(ax * by - ay * bx) < 1e-3 * la * lb && ax * bx + ay * by > 0) n.smooth = true;
    }
    return nodes;
  }
  // Cubic curves through a line of points, at most tol away from them (Philip J. Schneider's algorithm,
  // Graphics Gems 1990). t1: direction at the start, t2: direction at the end, pointing back.
  const V = {
    sub: function (a, b) { return P2(a.x - b.x, a.y - b.y); }, add: function (a, b) { return P2(a.x + b.x, a.y + b.y); },
    mul: function (a, k) { return P2(a.x * k, a.y * k); }, dot: function (a, b) { return a.x * b.x + a.y * b.y; },
    unit: function (a) { const l = Math.hypot(a.x, a.y) || 1; return P2(a.x / l, a.y / l); }
  };
  function fitCubics(P, tol, t1, t2, out, depth) {
    const n = P.length, p0 = P[0], p3 = P[n - 1], d = Math.hypot(p3.x - p0.x, p3.y - p0.y);
    const piece = function (a1, a2) { return [p0, V.add(p0, V.mul(t1, a1)), V.add(p3, V.mul(t2, a2)), p3]; };
    if (n === 2) { out.push(piece(d / 3, d / 3)); return; }
    let u = [0];
    for (let i = 1; i < n; i++) u.push(u[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y));
    u = u.map(function (v) { return v / (u[n - 1] || 1); });
    const at = function (q, t) { return DT.bezAt({ a: q[0], c1: q[1], c2: q[2], b: q[3] }, t); };
    const make = function () { // the best handle lengths for the parameters u (least squares)
      let c00 = 0, c01 = 0, c11 = 0, x0 = 0, x1 = 0;
      for (let i = 0; i < n; i++) {
        const t = u[i], s = 1 - t, b0 = s * s * s, b1 = 3 * s * s * t, b2 = 3 * s * t * t, b3 = t * t * t;
        const A0 = V.mul(t1, b1), A1 = V.mul(t2, b2);
        c00 += V.dot(A0, A0); c01 += V.dot(A0, A1); c11 += V.dot(A1, A1);
        const r = V.sub(P[i], V.add(V.mul(p0, b0 + b1), V.mul(p3, b2 + b3)));
        x0 += V.dot(A0, r); x1 += V.dot(A1, r);
      }
      const det = c00 * c11 - c01 * c01;
      let a1 = det ? (x0 * c11 - x1 * c01) / det : 0, a2 = det ? (c00 * x1 - c01 * x0) / det : 0;
      if (!(a1 > d * 1e-6) || !(a2 > d * 1e-6)) a1 = a2 = d / 3;
      return piece(a1, a2);
    };
    const worst = function (q) {
      let m = 0, k = n >> 1;
      for (let i = 1; i < n - 1; i++) { const p = at(q, u[i]), e = Math.hypot(p.x - P[i].x, p.y - P[i].y); if (e >= m) { m = e; k = i; } }
      return { d: m, i: k };
    };
    let q = make(), e = worst(q);
    for (let it = 0; e.d > tol && e.d < tol * 4 && it < 4; it++) { // better parameters (Newton), once more
      u = u.map(function (t, i) {
        const p = at(q, t), d1 = [V.mul(V.sub(q[1], q[0]), 3), V.mul(V.sub(q[2], q[1]), 3), V.mul(V.sub(q[3], q[2]), 3)];
        const s = 1 - t, dq = V.add(V.add(V.mul(d1[0], s * s), V.mul(d1[1], 2 * s * t)), V.mul(d1[2], t * t));
        const dd = V.add(V.mul(V.sub(d1[1], d1[0]), 2 * s), V.mul(V.sub(d1[2], d1[1]), 2 * t));
        const r = V.sub(p, P[i]), den = V.dot(dq, dq) + V.dot(r, dd);
        return den ? Math.max(0, Math.min(1, t - V.dot(r, dq) / den)) : t;
      });
      q = make(); e = worst(q);
    }
    if (e.d <= tol || depth > 24 || n < 4) { out.push(q); return; }
    const k = Math.max(1, Math.min(n - 2, e.i)), tc = V.unit(V.sub(P[k - 1], P[k + 1]));
    fitCubics(P.slice(0, k + 1), tol, t1, tc, out, depth + 1);
    fitCubics(P.slice(k), tol, V.mul(tc, -1), t2, out, depth + 1);
  }
  // A line of points (closed: a ring without its first point again) as nodes: corners (a turn of more than
  // 25°, or with straight: the ends of a long straight piece) stay corners, straight pieces stay straight,
  // the runs in between become a few smooth curves. Freehand lines have long pieces where they are
  // nearly straight, which are no corners (straight = false).
  function fitNodes(pts, closed, tol, straight) {
    let P = [];
    for (const p of pts) { const q = P2(p[0], p[1]), l = P[P.length - 1]; if (!l || Math.hypot(q.x - l.x, q.y - l.y) > tol * 1e-3) P.push(q); }
    if (closed && P.length > 1 && Math.hypot(P[0].x - P[P.length - 1].x, P[0].y - P[P.length - 1].y) <= tol * 1e-3) P.pop();
    const n = P.length;
    if (n < (closed ? 3 : 2)) return null;
    const segN = closed ? n : n - 1, len = function (i) { const a = P[i], b = P[(i + 1) % n]; return Math.hypot(b.x - a.x, b.y - a.y); };
    const lens = [];
    for (let i = 0; i < segN; i++) lens.push(len(i));
    const med = lens.slice().sort(function (a, b) { return a - b; })[segN >> 1], long = function (i) { return straight && lens[i] > 4 * med && lens[i] > tol * 4; };
    const brk = [];
    for (let i = 0; i < n; i++) {
      if (!closed && (i === 0 || i === n - 1)) { brk.push(i); continue; }
      const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n];
      const t = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x);
      if (Math.abs(Math.atan2(Math.sin(t), Math.cos(t))) > 0.44 || long((i + n - 1) % n) || long(i)) brk.push(i);
    }
    const pieces = [];
    const run = function (from, count) { // the points from index "from" on, count pieces long
      const R = [];
      for (let j = 0; j <= count; j++) R.push(P[(from + j) % n]);
      if (R.length === 2 || R.every(function (p) { return DT.distSeg(p, R[0], R[R.length - 1]) <= tol; })) { pieces.push([R[0], R[R.length - 1]]); return; }
      fitCubics(R, tol, V.unit(V.sub(R[1], R[0])), V.unit(V.sub(R[R.length - 2], R[R.length - 1])), pieces, 0);
    };
    if (!brk.length) { // closed without any corner: once around, smooth where it closes
      const R = P.concat([P[0]]), t = V.unit(V.sub(P[1], P[n - 1]));
      fitCubics(R, tol, t, V.mul(t, -1), pieces, 0);
    } else {
      for (let j = 0; j < brk.length; j++) {
        if (!closed && j === brk.length - 1) break;
        const a = brk[j], b = j + 1 < brk.length ? brk[j + 1] : brk[0] + n;
        run(a, b - a);
      }
    }
    return nodesOf(pieces, closed);
  }
  // keys a shape keeps when it becomes a free shape (or a line again)
  const KEEP = ['group', 'locked', 'sizeRules', 'stroke', 'strokeOpacity', 'strokeWidth', 'autoW', 'dash', 'fill', 'fillOpacity', 'text', 'textH', 'textAuto', 'textColor', 'bold', 'italic', 'underline', // autoW, textAuto: round 75
    'align', 'valign', 'shadow', 'shadowColor', 'shadowDist', 'lockAspect', 'arrowStart', 'arrowEnd', 'arrowType',
    'hatch', 'hatchAngle', 'hatchScale', 'hatchColor', 'hatchOpacity', 'hatchWidth', 'hatchAuto']; // round 53, 53d
  // Shape s as a free shape with exactly its look: a rectangle 4 corners, a triangle 3, a diamond 4, a circle 4
  // smooth points, rounded corners and bent lines as curves, freehand lines and combined shapes as a
  // few curves through their outline. Same id; not yet in the drawing.
  DT.toPoly = function (s) {
    if (s.type === 'poly') return DT.clone(s);
    let contours, closed = true, rot = 0;
    if (s.type === 'box') {
      const w = s.w / 2, h = s.h / 2, pieces = [], line = function (a, b) { pieces.push([P2(a[0], a[1]), P2(b[0], b[1])]); };
      const arc = function (cx, cy, rx, ry, a0, sw, maxA) { for (const q of arcCubics(cx, cy, rx, ry, a0, sw, maxA || Math.PI / 2)) pieces.push(q); };
      const D = Math.PI / 180;
      if (s.kind === 'ellipse') arc(0, 0, w, h, -Math.PI / 2, Math.PI * 2); // top, right, bottom, left
      else if (s.kind === 'round') {
        const r = DT.cornerR(s);
        line([-w + r, -h], [w - r, -h]); arc(w - r, -h + r, r, r, -90 * D, 90 * D);
        line([w, -h + r], [w, h - r]); arc(w - r, h - r, r, r, 0, 90 * D);
        line([w - r, h], [-w + r, h]); arc(-w + r, h - r, r, r, 90 * D, 90 * D);
        line([-w, h - r], [-w, -h + r]); arc(-w + r, -h + r, r, r, 180 * D, 90 * D);
      } else if (s.kind === 'cloud') {
        for (const A of DT.cloudArcs(s)) arc(A.cx, A.cy, A.r, A.r, A.a0, A.a1 - A.a0, 150 * D);
      } else if (DT.cornerR(s) > 0) { // a rounded polygon (round 34b): straight sides between the arcs of its corners
        const A = DT.polyArcs(s);
        A.forEach(function (c, i) {
          const q = A[(i + 1) % A.length];
          arc(c.cx, c.cy, c.r, c.r, c.a0, c.sweep);
          line([c.t1.x, c.t1.y], [q.t0.x, q.t0.y]);
        });
      } else {
        const poly = DT.localPoly(s);
        poly.forEach(function (p, i) { const q = poly[(i + 1) % poly.length]; line([p.x, p.y], [q.x, q.y]); });
      }
      const W = function (p) { return DT.toWorld(s, p); };
      contours = [nodesOf(pieces.map(function (q) { return q.map(W); }), true)];
      rot = s.rot || 0;
    } else if (s.type === 'line') {
      closed = false;
      const A = DT.arcOf(s);
      contours = [nodesOf(A ? arcCubics(A.cx, A.cy, A.r, A.r, A.a1, A.dir * A.sweep, Math.PI / 2) : [[P2(s.x1, s.y1), P2(s.x2, s.y2)]], false)];
    } else if (s.type === 'free') {
      closed = !!s.closed;
      const b = DT.aabb(s), tol = Math.max((s.sample || 0.5) * 0.4, Math.hypot(b.w, b.h) * 0.0005);
      contours = [fitNodes(DT.outlineRings(s)[0], closed, tol, false)];
    } else if (s.type === 'path') {
      const b = DT.aabb(s), tol = Math.max(0.005, Math.hypot(b.w, b.h) * 0.0004);
      contours = s.rings.map(function (r) { return fitNodes(r, true, tol, true); });
    }
    contours = (contours || []).filter(function (c) { return c && c.length >= (closed ? 3 : 2); });
    if (!contours.length) return null;
    const p = { id: s.id, type: 'poly', contours: contours, closed: closed };
    for (const k of KEEP) if (s[k] != null) p[k] = s[k];
    if (rot) p.rot = rot;
    return p;
  };
  // A free shape that is only one straight piece between two points becomes a line again (the L field and
  // the end handles of a line); anything else stays as it is.
  DT.polyTidy = function (p) {
    if (p.type !== 'poly' || p.closed || p.contours.length !== 1 || p.contours[0].length !== 2 || p.pipe) return p; // a straight pipe stays a pipe (round 31)
    const a = p.contours[0][0], b = p.contours[0][1];
    if (a.o || b.i) return p;
    const s = { id: p.id, type: 'line', x1: a.x, y1: a.y, x2: b.x, y2: b.y };
    for (const k of KEEP) if (p[k] != null && ['fill', 'fillOpacity', 'text', 'textH', 'textAuto', 'textColor', 'bold', 'italic', 'underline', 'align', 'valign', 'lockAspect'].indexOf(k) < 0) s[k] = p[k];
    if (s.arrowStart == null) s.arrowStart = false;
    if (s.arrowEnd == null) s.arrowEnd = false;
    return s;
  };

  // ---------- polylines (round 21) ----------
  // A polyline is an open free shape: one contour of points joined by straight pieces (curves where a
  // point has handles). The Polyline tool draws them; lines are continued and joined into them.
  // length of piece g of a free shape, along the curve
  DT.segLen = function (g) {
    if (!g.curve) return Math.hypot(g.b.x - g.a.x, g.b.y - g.a.y);
    const q = DT.flatSeg(g, 5e-4, [g.a]);
    let l = 0;
    for (let i = 1; i < q.length; i++) l += Math.hypot(q[i].x - q[i - 1].x, q[i].y - q[i - 1].y);
    return l;
  };
  // a line, polyline or freehand line that is not closed (the bottom bar adds up their lengths)
  DT.isOpenLine = function (s) { return s.type === 'line' || ((s.type === 'poly' || s.type === 'free') && !s.closed); };
  // what Join lines and Continue line work on: lines, arrows, bent lines, polylines of one piece and (round 80) open
  // freehand lines
  DT.joinable = function (s) { return s.type === 'line' || (s.type === 'poly' && !s.closed && s.contours.length === 1 && !s.pipe) || (s.type === 'free' && !s.closed); }; // not pipes (round 31)
  // round 80: a closed line (a closed freehand line or a closed polyline of one piece, no pipe): the right-click menu shows
  // Continue line and Reverse direction greyed on it (greyed, not hidden)
  DT.closedLine = function (s) { return !!s.closed && ((s.type === 'free') || (s.type === 'poly' && s.contours.length === 1 && !s.pipe)); };
  // length along the line (curves along the curve); a closed shape: its outline; others 0
  DT.pathLen = function (s) {
    if (s.type === 'line') return DT.lineLen(s);
    let l = 0;
    if (s.pipe) return DT.pipeGeom(s).len; // a pipe (round 31): along its centre line, bends included
    if (s.type === 'poly') { for (const r of s.contours) for (const g of DT.polySegs(r, s.closed)) l += DT.segLen(g); return l; }
    if (s.type !== 'free') return 0;
    const r = DT.outlineRings(s)[0];
    for (let i = 1; i < r.length; i++) l += Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]);
    if (s.closed && r.length > 1) l += Math.hypot(r[0][0] - r[r.length - 1][0], r[0][1] - r[r.length - 1][1]);
    return l;
  };
  // how many pieces (segments) a free shape has
  DT.segCount = function (s) {
    let n = 0;
    for (const r of s.contours) n += DT.polySegs(r, s.closed).length;
    return n;
  };
  // the piece of free shape s under world point p (within tol): { c, k, g } or null
  DT.segAt = function (s, p, tol) {
    let best = null, bd = tol;
    s.contours.forEach(function (r, c) {
      DT.polySegs(r, s.closed).forEach(function (g, k) {
        const q = DT.flatSeg(g, Math.min(0.02, 0.3 / DT.view.zoom), [g.a]);
        for (let i = 1; i < q.length; i++) { const d = distSeg(p, q[i - 1], q[i]); if (d <= bd) { bd = d; best = { c: c, k: k, g: g }; } }
      });
    });
    return best;
  };
  // the points of a polyline the other way round (its handles swap sides), so its start becomes its end
  DT.reverseNodes = function (ring) {
    return ring.slice().reverse().map(function (n) {
      const m = { x: n.x, y: n.y };
      if (n.o) m.i = n.o.slice();
      if (n.i) m.o = n.i.slice();
      if (n.smooth) m.smooth = true;
      if (n.pb) m.pb = Object.assign({}, n.pb);
      return m;
    });
  };
  // Reverse direction (round 33): a line, arrow, bent line or open polyline (no pipe) runs the other way; its points are
  // reversed and its head flags stay, so an arrowhead at the end now sits at the other end. The bend keeps its side.
  // Round 80: an open freehand line too (its drawn and its shown points the other way round).
  DT.reversible = function (s) { return s.type === 'line' || (s.type === 'poly' && !s.closed && !s.pipe && s.contours.length === 1) || (s.type === 'free' && !s.closed); };
  DT.reverseLine = function (s) {
    if (s.type === 'line') {
      const x = s.x1, y = s.y1;
      s.x1 = s.x2; s.y1 = s.y2; s.x2 = x; s.y2 = y;
      if (s.bend) s.bend = -s.bend;
    } else if (s.type === 'free') {
      s.pts = s.pts.slice().reverse();
      if (s.raw) s.raw = s.raw.slice().reverse();
    } else s.contours = [DT.reverseNodes(s.contours[0])];
  };
  // The two free ends of a line or polyline: { which: 'start' | 'end', x, y, dx, dy }, (dx, dy) pointing out of
  // the line along its last bit (where a "+" to continue it is shown).
  DT.lineEnds = function (s) {
    const q = s.type === 'line' ? DT.linePts(s) : s.type === 'free' ? s.pts.map(function (p) { return { x: p[0], y: p[1] }; }) : DT.polyFlat(s)[0], n = q.length; // round 80: freehand lines
    const out = function (p, k, step) {
      let o = q[k];
      for (let j = k; j >= 0 && j < n && Math.hypot(o.x - p.x, o.y - p.y) < 1e-9; j += step) o = q[j];
      const dx = p.x - o.x, dy = p.y - o.y, l = Math.hypot(dx, dy);
      return l ? { dx: dx / l, dy: dy / l } : { dx: step, dy: 0 };
    };
    const a = q[0], b = q[n - 1], da = out(a, 1, 1), db = out(b, n - 2, -1);
    return [{ which: 'start', x: a.x, y: a.y, dx: da.dx, dy: da.dy }, { which: 'end', x: b.x, y: b.y, dx: db.dx, dy: db.dy }];
  };

  // ---------- freehand smoothing ----------
  // A freehand line keeps the points as they were drawn (raw) and shows a smoothed copy (pts).
  // strength 0..10: width of the smoothing (gaussian sigma = 1.6 x strength points); sample is the point spacing in
  // world units (1.5 screen pixels at the zoom it was drawn with).
  DT.smoothPts = function (raw, strength, sample, closed) {
    if (raw.length < 3 || !(strength > 0) || !(sample > 0)) return raw.map(function (p) { return [p[0], p[1]]; });
    // 1. points at equal spacing, so the smoothing is the same everywhere along the line
    const pts = [[raw[0][0], raw[0][1]]];
    let carry = 0;
    for (let i = 1; i < raw.length; i++) {
      const a = raw[i - 1], b = raw[i], seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
      let t = sample - carry;
      for (; t <= seg; t += sample) pts.push([a[0] + ((b[0] - a[0]) * t) / seg, a[1] + ((b[1] - a[1]) * t) / seg]);
      carry = seg - (t - sample);
    }
    const last = raw[raw.length - 1];
    if (closed) { if (pts.length > 1) pts.pop(); } // the end meets the start again
    else pts.push([last[0], last[1]]);
    const n = pts.length;
    if (n < 4) return pts;
    // 2. three box blurs in a row act like a gaussian blur along the line (fast for any strength).
    //    Open ends are mirrored around the end point, so the ends stay where they were drawn.
    const sigma = 1.6 * strength;
    const r = Math.min(Math.round((Math.sqrt(4 * sigma * sigma + 1) - 1) / 2), Math.floor((n - 1) / 2));
    let xs = new Float64Array(n), ys = new Float64Array(n);
    for (let i = 0; i < n; i++) { xs[i] = pts[i][0]; ys[i] = pts[i][1]; }
    for (let pass = 0; r >= 1 && pass < 3; pass++) { xs = boxBlur(xs, r, closed); ys = boxBlur(ys, r, closed); }
    const out = [];
    for (let i = 0; i < n; i++) out.push([xs[i], ys[i]]);
    if (closed) out.push([xs[0], ys[0]]);
    return DT.simplify(out, sample * 0.1);
  };
  function boxBlur(v, r, closed) {
    const n = v.length, out = new Float64Array(n);
    const at = function (i) {
      if (i >= 0 && i < n) return v[i];
      if (closed) return v[((i % n) + n) % n];
      return i < 0 ? 2 * v[0] - v[-i] : 2 * v[n - 1] - v[2 * (n - 1) - i];
    };
    let sum = 0;
    for (let i = -r; i <= r; i++) sum += at(i);
    for (let i = 0; i < n; i++) { out[i] = sum / (2 * r + 1); sum += at(i + r + 1) - at(i - r); }
    return out;
  }
  // Removes points that lie almost on a straight line (Ramer-Douglas-Peucker).
  DT.simplify = function (pts, tol) {
    if (pts.length < 3) return pts;
    const keep = new Uint8Array(pts.length), stack = [[0, pts.length - 1]];
    keep[0] = keep[pts.length - 1] = 1;
    while (stack.length) {
      const r = stack.pop(), a = { x: pts[r[0]][0], y: pts[r[0]][1] }, b = { x: pts[r[1]][0], y: pts[r[1]][1] };
      let md = 0, mi = -1;
      for (let k = r[0] + 1; k < r[1]; k++) {
        const dd = distSeg({ x: pts[k][0], y: pts[k][1] }, a, b);
        if (dd > md) { md = dd; mi = k; }
      }
      if (md > tol) { keep[mi] = 1; stack.push([r[0], mi], [mi, r[1]]); }
    }
    return pts.filter(function (p, k) { return keep[k]; });
  };
  // Shows a freehand line again with a new smoothing strength.
  DT.resmooth = function (s) {
    if (!s.raw) { s.raw = s.pts.map(function (p) { return [p[0], p[1]]; }); s.sample = s.sample || 0.5; }
    s.pts = DT.smoothPts(s.raw, s.smooth || 0, s.sample, s.closed);
  };

})();
