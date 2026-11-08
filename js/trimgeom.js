'use strict';
/*
 * trimgeom.js - round 39: the exact geometry behind Cut, Extend and Offset (the tools are in trim.js). Every line and
 * outline is described by the very pieces it is drawn with: straight lines, circular arcs, elliptic arcs and cubic
 * curves (DT.geom). Crossing points are worked out on these pieces (closed formulas for lines and circles, Newton
 * steps on the real curves otherwise), never on screen pixels or flattened outlines, so at 1:100 to 1:400 a cut end
 * lies exactly on the other line and Join lines finds it.
 */
(function () {
  const DT = window.DT;
  const TAU = Math.PI * 2;
  const NEAR = 1e-7; // world units (mm on paper): points this close are the same point
  const G = DT.geom = {};

  // ---------- pieces ----------
  // L { a, b } a straight line; A { c, r, a0, sw } a circular arc, angle a0 + sw * t (radians, as the canvas draws:
  // y down); E { c, rx, ry, rot, a0, sw } an elliptic arc in its own axes turned by rot; C { p0, p1, p2, p3 } a cubic
  // curve. t runs from 0 to 1 along every piece.
  function P(x, y) { return { x: x, y: y }; }
  function line(a, b) { return { k: 'L', a: P(a.x, a.y), b: P(b.x, b.y) }; }
  function arc(c, r, a0, sw) { return { k: 'A', c: P(c.x, c.y), r: r, a0: a0, sw: sw }; }
  function ell(c, rx, ry, rot, a0, sw) { return { k: 'E', c: P(c.x, c.y), rx: rx, ry: ry, rot: rot, a0: a0, sw: sw }; }
  function bez(p0, p1, p2, p3) { return { k: 'C', p0: P(p0.x, p0.y), p1: P(p1.x, p1.y), p2: P(p2.x, p2.y), p3: P(p3.x, p3.y) }; }
  function turn(x, y, a) { const c = Math.cos(a), s = Math.sin(a); return P(x * c - y * s, x * s + y * c); }
  function dist(p, q) { return Math.hypot(p.x - q.x, p.y - q.y); }
  function clamp01(t) { return t < 0 ? 0 : t > 1 ? 1 : t; }
  function cross(a, b) { return a.x * b.y - a.y * b.x; }

  function at(g, t) {
    if (g.k === 'L') return P(g.a.x + (g.b.x - g.a.x) * t, g.a.y + (g.b.y - g.a.y) * t);
    if (g.k === 'A') { const q = g.a0 + g.sw * t; return P(g.c.x + g.r * Math.cos(q), g.c.y + g.r * Math.sin(q)); }
    if (g.k === 'E') { const q = g.a0 + g.sw * t, v = turn(g.rx * Math.cos(q), g.ry * Math.sin(q), g.rot); return P(g.c.x + v.x, g.c.y + v.y); }
    const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
    return P(a * g.p0.x + b * g.p1.x + c * g.p2.x + d * g.p3.x, a * g.p0.y + b * g.p1.y + c * g.p2.y + d * g.p3.y);
  }
  // first and second derivative along t
  function d1(g, t) {
    if (g.k === 'L') return P(g.b.x - g.a.x, g.b.y - g.a.y);
    if (g.k === 'A') { const q = g.a0 + g.sw * t; return P(-g.sw * g.r * Math.sin(q), g.sw * g.r * Math.cos(q)); }
    if (g.k === 'E') { const q = g.a0 + g.sw * t, v = turn(-g.rx * Math.sin(q), g.ry * Math.cos(q), g.rot); return P(g.sw * v.x, g.sw * v.y); }
    const u = 1 - t;
    return P(3 * (u * u * (g.p1.x - g.p0.x) + 2 * u * t * (g.p2.x - g.p1.x) + t * t * (g.p3.x - g.p2.x)),
      3 * (u * u * (g.p1.y - g.p0.y) + 2 * u * t * (g.p2.y - g.p1.y) + t * t * (g.p3.y - g.p2.y)));
  }
  function d2(g, t) {
    if (g.k === 'L') return P(0, 0);
    if (g.k === 'A') { const q = g.a0 + g.sw * t, k = g.sw * g.sw * g.r; return P(-k * Math.cos(q), -k * Math.sin(q)); }
    if (g.k === 'E') { const q = g.a0 + g.sw * t, v = turn(-g.rx * Math.cos(q), -g.ry * Math.sin(q), g.rot), k = g.sw * g.sw; return P(k * v.x, k * v.y); }
    const u = 1 - t;
    return P(6 * (u * (g.p2.x - 2 * g.p1.x + g.p0.x) + t * (g.p3.x - 2 * g.p2.x + g.p1.x)),
      6 * (u * (g.p2.y - 2 * g.p1.y + g.p0.y) + t * (g.p3.y - 2 * g.p2.y + g.p1.y)));
  }
  function splitC(g, t) {
    const L = function (p, q) { return P(p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t); };
    const a = L(g.p0, g.p1), b = L(g.p1, g.p2), c = L(g.p2, g.p3), d = L(a, b), e = L(b, c), m = L(d, e);
    return [bez(g.p0, a, d, m), bez(m, e, c, g.p3)];
  }
  // the part of piece g from t0 to t1, a piece of the same kind with exactly that look
  function sub(g, t0, t1) {
    if (g.k === 'L') return line(at(g, t0), at(g, t1));
    if (g.k === 'A') return arc(g.c, g.r, g.a0 + g.sw * t0, g.sw * (t1 - t0));
    if (g.k === 'E') return ell(g.c, g.rx, g.ry, g.rot, g.a0 + g.sw * t0, g.sw * (t1 - t0));
    let h = t1 < 1 ? splitC(g, t1)[0] : bez(g.p0, g.p1, g.p2, g.p3);
    const s = t1 > 0 ? t0 / t1 : 0;
    if (s > 0) h = splitC(h, s)[1];
    h.p0 = at(g, t0); h.p3 = at(g, t1); // the ends exactly where they are on g
    return h;
  }
  // about how long a piece is (for tolerances)
  function size(g) {
    if (g.k === 'L') return Math.max(dist(g.a, g.b), 1e-12);
    if (g.k === 'A') return Math.max(g.r * Math.abs(g.sw), 1e-12);
    if (g.k === 'E') return Math.max(Math.max(g.rx, g.ry) * Math.abs(g.sw), 1e-12);
    return Math.max(dist(g.p0, g.p1) + dist(g.p1, g.p2) + dist(g.p2, g.p3), 1e-12);
  }
  // points along piece g at most tol from it: [{ t, p }], both ends included
  function flat(g, tol) {
    let n = 1;
    if (g.k === 'A' || g.k === 'E') {
      const R = g.k === 'A' ? g.r : Math.max(g.rx, g.ry);
      n = Math.ceil(Math.abs(g.sw) / (R > tol ? 2 * Math.acos(1 - tol / R) : Math.PI / 2));
    } else if (g.k === 'C') {
      const m = Math.max(Math.hypot(g.p0.x - 2 * g.p1.x + g.p2.x, g.p0.y - 2 * g.p1.y + g.p2.y), Math.hypot(g.p1.x - 2 * g.p2.x + g.p3.x, g.p1.y - 2 * g.p2.y + g.p3.y));
      n = Math.ceil(Math.sqrt((0.75 * m) / tol));
    }
    n = Math.max(1, Math.min(2000, n || 1));
    const out = [];
    for (let i = 0; i <= n; i++) out.push({ t: i / n, p: at(g, i / n) });
    return out;
  }
  // a frame around the piece (a little larger), kept on it
  function box(g) {
    if (g.bb) return g.bb;
    let pts, pad = NEAR * 10;
    if (g.k === 'L') pts = [g.a, g.b];
    else if (g.k === 'C') pts = [g.p0, g.p1, g.p2, g.p3];
    else {
      const R = g.k === 'A' ? g.r : Math.max(g.rx, g.ry), n = Math.max(2, Math.ceil(Math.abs(g.sw) / 0.2));
      pts = [];
      for (let i = 0; i <= n; i++) pts.push(at(g, i / n));
      pad += R * 0.006; // the arcs between those points bulge less than this
    }
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of pts) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
    return (g.bb = { x0: x0 - pad, y0: y0 - pad, x1: x1 + pad, y1: y1 + pad });
  }
  function overlap(a, b) { return a.x0 <= b.x1 && b.x0 <= a.x1 && a.y0 <= b.y1 && b.y0 <= a.y1; }
  // the parameter of angle q on arc g (A, or the parameter angle of E); a point a little before the start gives a
  // little below 0, one a little after the end a little above 1
  function arcParam(g, q) {
    const sg = g.sw < 0 ? -1 : 1, m = Math.abs(g.sw);
    let d = (((sg * (q - g.a0)) % TAU) + TAU) % TAU;
    if (d > m + (TAU - m) / 2) d -= TAU;
    return d / m;
  }
  // the point of piece g nearest to p: { t, p, d }
  function closest(g, p) {
    let best = null;
    const cand = function (t) {
      t = clamp01(t);
      const q = at(g, t), d = dist(q, p);
      if (!best || d < best.d) best = { t: t, p: q, d: d };
    };
    if (g.k === 'L') {
      const dx = g.b.x - g.a.x, dy = g.b.y - g.a.y, l2 = dx * dx + dy * dy;
      cand(l2 ? ((p.x - g.a.x) * dx + (p.y - g.a.y) * dy) / l2 : 0);
      return best;
    }
    cand(0); cand(1);
    if (g.k === 'A') {
      const s = arcParam(g, Math.atan2(p.y - g.c.y, p.x - g.c.x));
      if (s >= 0 && s <= 1) cand(s);
      return best;
    }
    // E and C: the nearest point of a fine polyline, then Newton steps on (point - p) . direction = 0
    const F = flat(g, Math.max(size(g) * 2e-3, 1e-6));
    let t = 0, bd = Infinity;
    for (let i = 1; i < F.length; i++) {
      const a = F[i - 1].p, b = F[i].p, dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
      const u = l2 ? clamp01(((p.x - a.x) * dx + (p.y - a.y) * dy) / l2) : 0, d = Math.hypot(a.x + dx * u - p.x, a.y + dy * u - p.y);
      if (d < bd) { bd = d; t = F[i - 1].t + u * (F[i].t - F[i - 1].t); }
    }
    cand(t);
    for (let it = 0; it < 16; it++) {
      const q = at(g, t), a = d1(g, t), b = d2(g, t), rx = q.x - p.x, ry = q.y - p.y;
      const f = rx * a.x + ry * a.y, df = a.x * a.x + a.y * a.y + rx * b.x + ry * b.y;
      if (!(Math.abs(df) > 1e-300)) break;
      const nt = clamp01(t - f / df);
      if (Math.abs(nt - t) < 1e-15) break;
      t = nt;
    }
    cand(t);
    return best;
  }

  // ---------- where two pieces cross: [{ t on g, s on h }] ----------
  function lineCircle(a, b, c, R, tol) { // the line through a and b and the circle (c, R): parameters on the line, angles
    const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
    if (!l2) return [];
    const tc = ((c.x - a.x) * dx + (c.y - a.y) * dy) / l2, px = a.x + dx * tc - c.x, py = a.y + dy * tc - c.y;
    const h2 = R * R - (px * px + py * py), l = Math.sqrt(l2);
    if (h2 < -2 * R * tol) return []; // beside the circle
    const h = Math.sqrt(Math.max(0, h2));
    const ts = h < tol ? [tc] : [tc - h / l, tc + h / l]; // touching: one point
    return ts.map(function (t) { return { t: t, q: Math.atan2(a.y + dy * t - c.y, a.x + dx * t - c.x) }; });
  }
  function interLL(g, h) {
    const r = P(g.b.x - g.a.x, g.b.y - g.a.y), s = P(h.b.x - h.a.x, h.b.y - h.a.y), den = cross(r, s);
    const lr = Math.hypot(r.x, r.y), ls = Math.hypot(s.x, s.y);
    if (!lr || !ls || Math.abs(den) <= 1e-13 * lr * ls) return []; // parallel (ends lying on the other: touches)
    const w = P(h.a.x - g.a.x, h.a.y - g.a.y), t = cross(w, s) / den, u = cross(w, r) / den;
    if (t < -NEAR / lr || t > 1 + NEAR / lr || u < -NEAR / ls || u > 1 + NEAR / ls) return [];
    return [{ t: clamp01(t), s: clamp01(u) }];
  }
  function interLA(g, h) {
    const out = [], et = NEAR / size(g), es = NEAR / size(h);
    for (const r of lineCircle(g.a, g.b, h.c, h.r, NEAR)) {
      if (r.t < -et || r.t > 1 + et) continue;
      const s = arcParam(h, r.q);
      if (s >= -es && s <= 1 + es) out.push({ t: clamp01(r.t), s: clamp01(s) });
    }
    return out;
  }
  function interLE(g, h) { // in the ellipse's own axes, scaled to a circle of radius 1: the line keeps its parameter
    const f = function (p) { const v = turn(p.x - h.c.x, p.y - h.c.y, -h.rot); return P(v.x / h.rx, v.y / h.ry); };
    const out = [], et = NEAR / size(g), es = NEAR / size(h);
    for (const r of lineCircle(f(g.a), f(g.b), P(0, 0), 1, NEAR / Math.max(Math.min(h.rx, h.ry), 1e-9))) {
      if (r.t < -et || r.t > 1 + et) continue;
      const s = arcParam(h, r.q);
      if (s >= -es && s <= 1 + es) out.push({ t: clamp01(r.t), s: clamp01(s) });
    }
    return out;
  }
  function interAA(g, h) {
    const dx = h.c.x - g.c.x, dy = h.c.y - g.c.y, d = Math.hypot(dx, dy), out = [];
    if (d < NEAR || d > g.r + h.r + NEAR || d < Math.abs(g.r - h.r) - NEAR) return []; // the same circle counts as no crossing
    const a = (g.r * g.r - h.r * h.r + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, g.r * g.r - a * a));
    const mx = g.c.x + (dx * a) / d, my = g.c.y + (dy * a) / d;
    const pts = hh < NEAR ? [P(mx, my)] : [P(mx - (dy * hh) / d, my + (dx * hh) / d), P(mx + (dy * hh) / d, my - (dx * hh) / d)];
    const eg = NEAR / size(g), eh = NEAR / size(h);
    for (const p of pts) {
      const t = arcParam(g, Math.atan2(p.y - g.c.y, p.x - g.c.x)), s = arcParam(h, Math.atan2(p.y - h.c.y, p.x - h.c.x));
      if (t >= -eg && t <= 1 + eg && s >= -eh && s <= 1 + eh) out.push({ t: clamp01(t), s: clamp01(s) });
    }
    return out;
  }
  // Newton steps on g(t) = h(s) from a guess; null when they do not meet there
  function newton(g, h, t, s) {
    for (let it = 0; it < 40; it++) {
      const p = at(g, t), q = at(h, s), fx = p.x - q.x, fy = p.y - q.y;
      if (Math.abs(fx) + Math.abs(fy) < 1e-13 * (1 + Math.abs(p.x) + Math.abs(p.y))) break;
      const a = d1(g, t), b = d1(h, s), det = b.x * a.y - a.x * b.y;
      if (!(Math.abs(det) > 1e-300)) break;
      t = Math.max(-0.05, Math.min(1.05, t + (fx * b.y - b.x * fy) / det));
      s = Math.max(-0.05, Math.min(1.05, s + (a.y * fx - a.x * fy) / det));
    }
    const eg = NEAR / size(g), eh = NEAR / size(h);
    if (dist(at(g, t), at(h, s)) > NEAR || t < -eg || t > 1 + eg || s < -eh || s > 1 + eh) return null;
    return { t: clamp01(t), s: clamp01(s) };
  }
  // any two pieces: where fine polylines of both cross, then exactly on the pieces themselves
  function numeric(g, h) {
    const tg = Math.max(size(g) * 2e-3, 1e-6), th = Math.max(size(h) * 2e-3, 1e-6), pad = tg + th;
    const F = flat(g, tg), H = flat(h, th), out = [];
    for (let i = 1; i < F.length; i++) {
      const a = F[i - 1].p, b = F[i].p;
      const ax0 = Math.min(a.x, b.x) - pad, ax1 = Math.max(a.x, b.x) + pad, ay0 = Math.min(a.y, b.y) - pad, ay1 = Math.max(a.y, b.y) + pad;
      for (let j = 1; j < H.length; j++) {
        const c = H[j - 1].p, d = H[j].p;
        if (Math.max(c.x, d.x) < ax0 || Math.min(c.x, d.x) > ax1 || Math.max(c.y, d.y) < ay0 || Math.min(c.y, d.y) > ay1) continue;
        const r = P(b.x - a.x, b.y - a.y), q = P(d.x - c.x, d.y - c.y), den = cross(r, q);
        if (!den) continue;
        const w = P(c.x - a.x, c.y - a.y), u = cross(w, q) / den, v = cross(w, r) / den;
        if (u < -0.1 || u > 1.1 || v < -0.1 || v > 1.1) continue;
        const res = newton(g, h, F[i - 1].t + clamp01(u) * (F[i].t - F[i - 1].t), H[j - 1].t + clamp01(v) * (H[j].t - H[j - 1].t));
        if (res) out.push(res);
      }
    }
    return out;
  }
  // an end of one piece lying on the other (a line ending on another line, a T): always a crossing
  function touches(g, h, out) {
    for (const t of [0, 1]) { const q = closest(h, at(g, t)); if (q.d <= NEAR * 10) out.push({ t: t, s: q.t }); }
    for (const s of [0, 1]) { const q = closest(g, at(h, s)); if (q.d <= NEAR * 10) out.push({ t: q.t, s: s }); }
  }
  function swap(list) { return list.map(function (r) { return { t: r.s, s: r.t }; }); }
  function inter(g, h) {
    if (!overlap(box(g), box(h))) return [];
    let r;
    if (g.k === 'L' && h.k === 'L') r = interLL(g, h);
    else if (g.k === 'L' && h.k === 'A') r = interLA(g, h);
    else if (g.k === 'A' && h.k === 'L') r = swap(interLA(h, g));
    else if (g.k === 'L' && h.k === 'E') r = interLE(g, h);
    else if (g.k === 'E' && h.k === 'L') r = swap(interLE(h, g));
    else if (g.k === 'A' && h.k === 'A') r = interAA(g, h);
    else r = numeric(g, h);
    touches(g, h, r);
    const out = [];
    for (const x of r) if (!out.some(function (y) { return dist(at(g, x.t), at(g, y.t)) <= NEAR * 10; })) out.push(x);
    return out;
  }

  // ---------- shapes as pieces ----------
  // What Cut works on: { closed, prims } of a line, bent line, polyline or free shape of one contour (no pipe), a freehand
  // line, or a box of any form with a line. null for anything else (those are only edges).
  function chainOf(s) {
    if (s.type === 'line') {
      const A = DT.arcOf(s);
      return { closed: false, prims: [A ? arc(P(A.cx, A.cy), A.r, A.a1, A.dir * A.sweep) : line(P(s.x1, s.y1), P(s.x2, s.y2))] };
    }
    if (s.type === 'poly') {
      if (s.pipe) return pipeChain(s); // round 43: a pipe is cut and extended on its centre line
      if (s.contours.length !== 1) return null;
      const prims = [];
      for (const g of DT.polySegs(s.contours[0], s.closed)) {
        if (g.curve) prims.push(bez(g.a, g.c1, g.c2, g.b));
        else if (dist(g.a, g.b) > 1e-12) prims.push(line(g.a, g.b));
      }
      return prims.length ? { closed: !!s.closed, prims: prims } : null;
    }
    if (s.type === 'free') {
      const prims = [], p = s.pts || [];
      for (let i = 1; i < p.length; i++) if (Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) > 1e-12) prims.push(line(P(p[i - 1][0], p[i - 1][1]), P(p[i][0], p[i][1])));
      if (s.closed && p.length > 2 && Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) > 1e-12) prims.push(line(P(p[p.length - 1][0], p[p.length - 1][1]), P(p[0][0], p[0][1])));
      return prims.length ? { closed: !!s.closed, prims: prims } : null;
    }
    if (s.type === 'box') return boxChain(s);
    if (s.type === 'conv') { // round 57: a conveyor is cut and extended on its centre line, like a pipe
      if (Math.hypot(s.x2 - s.x1, s.y2 - s.y1) <= 1e-12) return null;
      return { closed: false, prims: [line(P(s.x1, s.y1), P(s.x2, s.y2))], conv: true };
    }
    return null;
  }
  // round 43: the centre line of a pipe as pieces: its straight parts (`seg`: the piece between corner points seg and
  // seg + 1 of DT.pipeGeom's pts) and its bends (`corner`: the index in pts of the corner the bend belongs to)
  function pipeChain(s) {
    const g = DT.pipeGeom(s), pts = g.pts, m = pts.length;
    if (m < 2) return null;
    const prims = [], arcs = g.centre.filter(function (st) { return st.arc; }).map(function (st) { return st.arc; });
    let cur = P(pts[0].x, pts[0].y), ai = 0;
    const straight = function (b, j) { if (dist(cur, b) > 1e-12) { const l = line(cur, b); l.seg = j; prims.push(l); } cur = P(b.x, b.y); };
    g.corners.forEach(function (c, k) {
      if (c.R > 1e-12 && arcs[ai]) {
        const a = arcs[ai++], h = arc(a.c, a.r, a.a0, a.a1 - a.a0);
        straight(at(h, 0), k);
        h.corner = k + 1;
        prims.push(h);
        cur = at(h, 1);
      } else straight(P(c.x, c.y), k);
    });
    straight(P(pts[m - 1].x, pts[m - 1].y), m - 2);
    return prims.length ? { closed: false, prims: prims, pipe: true, pts: pts } : null;
  }
  function boxChain(s) {
    const W = function (p) { return DT.toWorld(s, p); }, rot = ((s.rot || 0) * Math.PI) / 180, prims = [], D = Math.PI / 180;
    const Lw = function (a, b) { const p = W(a), q = W(b); if (dist(p, q) > 1e-12) prims.push(line(p, q)); };
    const Aw = function (cx, cy, r, a0, sw) { if (r > 1e-12 && Math.abs(sw) > 1e-12) prims.push(arc(W(P(cx, cy)), r, a0 + rot, sw)); };
    const r = DT.cornerR(s);
    if (s.kind === 'ellipse') {
      const rx = s.w / 2, ry = s.h / 2;
      if (Math.abs(rx - ry) <= 1e-9 * Math.max(rx, ry)) prims.push(arc(P(s.x, s.y), rx, rot, TAU)); // a circle: one exact arc
      else prims.push(ell(P(s.x, s.y), rx, ry, rot, 0, TAU));
    } else if (s.kind === 'round' && r > 0) { // as DT.toPoly draws it: the sides and the four corner arcs
      const w = s.w / 2, h = s.h / 2;
      Lw(P(-w + r, -h), P(w - r, -h)); Aw(w - r, -h + r, r, -90 * D, 90 * D);
      Lw(P(w, -h + r), P(w, h - r)); Aw(w - r, h - r, r, 0, 90 * D);
      Lw(P(w - r, h), P(-w + r, h)); Aw(-w + r, h - r, r, 90 * D, 90 * D);
      Lw(P(-w, h - r), P(-w, -h + r)); Aw(-w + r, -h + r, r, 180 * D, 90 * D);
    } else if (s.kind === 'cloud') {
      for (const a of DT.cloudArcs(s)) Aw(a.cx, a.cy, a.r, a.a0, a.a1 - a.a0);
    } else if (DT.POLY_KINDS.has(s.kind) && r > 0) { // a rounded polygon (round 34b)
      const A = DT.polyArcs(s);
      A.forEach(function (c, i) { Aw(c.cx, c.cy, c.r, c.a0, c.sweep); Lw(c.t1, A[(i + 1) % A.length].t0); });
    } else {
      const poly = DT.localPoly(s);
      poly.forEach(function (p, i) { Lw(p, poly[(i + 1) % poly.length]); });
    }
    return prims.length ? { closed: true, prims: prims } : null;
  }
  // the steps of a pipe's outline (pipe.js: points and arcs) as pieces
  function stepPrims(steps, out) {
    let cur = null;
    for (const st of steps) {
      if (st.arc) {
        const a = st.arc, g = arc(a.c, a.r, a.a0, a.a1 - a.a0), p0 = at(g, 0);
        if (cur && dist(cur, p0) > 1e-12) out.push(line(cur, p0));
        out.push(g);
        cur = at(g, 1);
      } else {
        if (cur && dist(cur, st) > 1e-12) out.push(line(cur, st));
        cur = P(st.x, st.y);
      }
    }
  }
  function ringPrims(pts, out) { for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if (dist(a, b) > 1e-12) out.push(line(a, b)); } }
  // Everything a shape cuts or stops others with (the edges): its own pieces, a pipe's outline, a dimension's lines as
  // drawn, the frame (or free crop outline) of an image or plan, a combined shape's outlines. Text and snap points: none.
  function edgePrims(s) {
    if (s.type === 'text' || s.type === 'snap') return [];
    const ch = s.pipe || s.type === 'conv' ? null : chainOf(s); // a pipe stops others with its outline (its centre line is what Cut works on)
    if (ch) return ch.prims;
    const out = [];
    if (s.type === 'conv') { // round 57: a conveyor stops others with its outline (before: it was no edge at all)
      const g = DT.convGeom(s);
      if (g.L > 1e-12 && g.body.length) stepPrims(g.body.concat([g.body[0]]), out);
    } else if (s.pipe) {
      const g = DT.pipeGeom(s);
      if (g.pts.length < 2) return out;
      stepPrims(g.left, out); stepPrims(g.right, out);
      for (const k of [0, -1]) { const a = k ? g.left[g.left.length - 1] : g.left[0], b = k ? g.right[g.right.length - 1] : g.right[0]; if (a.x != null && b.x != null) out.push(line(a, b)); }
    } else if (s.type === 'poly') { // several contours (a combined shape opened in Edit points)
      for (const r of s.contours) for (const g of DT.polySegs(r, s.closed)) out.push(g.curve ? bez(g.a, g.c1, g.c2, g.b) : line(g.a, g.b));
    } else if (s.type === 'path') {
      for (const r of s.rings) ringPrims(r.map(function (p) { return P(p[0], p[1]); }), out);
    } else if (s.type === 'dim') { // as render-shapes.js draws it: the dimension line and the two extension lines
      const g = DT.dimGeom(s);
      if (!g.len) return out;
      const o = s.offset || 0, sg = o < 0 ? -1 : 1, gap = Math.min(1, Math.abs(o) * 0.3), over = 1.5;
      out.push(line(g.a, g.b));
      if (Math.abs(o) > gap) for (const q of [[P(s.x1, s.y1), g.a], [P(s.x2, s.y2), g.b]]) out.push(line(P(q[0].x + g.nx * gap * sg, q[0].y + g.ny * gap * sg), P(q[1].x + g.nx * over * sg, q[1].y + g.ny * over * sg)));
    } else if (DT.isPic(s)) {
      ringPrims(DT.hasClip(s) ? DT.clipWorld(s) : DT.frame(s), out);
    }
    return out;
  }
  // a construction line as a straight piece long enough to reach everything within distance R of point c
  function xlinePrim(x, c, R) {
    const t = (c.x - x.x) * x.dx + (c.y - x.y) * x.dy;
    return line(P(x.x + x.dx * (t - R), x.y + x.dy * (t - R)), P(x.x + x.dx * (t + R), x.y + x.dy * (t + R)));
  }
  function chainBox(prims) {
    const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    for (const g of prims) { const q = box(g); b.x0 = Math.min(b.x0, q.x0); b.y0 = Math.min(b.y0, q.y0); b.x1 = Math.max(b.x1, q.x1); b.y1 = Math.max(b.y1, q.y1); }
    return b;
  }
  function aabbOf(s) { const b = DT.aabb(s); return { x0: b.x - NEAR * 10, y0: b.y - NEAR * 10, x1: b.x + b.w + NEAR * 10, y1: b.y + b.h + NEAR * 10 }; }

  // Pieces kept for the drawing as it is (cleared when it changes: a commit, Undo, another tab)
  let stamp = null, chains = new Map(), edges = new Map(), cutCache = new Map();
  function fresh() {
    const h = DT.getHistory(), k = h.idx + ':' + h.stack.length;
    if (!stamp || stamp.h !== h || stamp.k !== k || stamp.shapes !== DT.doc.shapes) { stamp = { h: h, k: k, shapes: DT.doc.shapes }; chains = new Map(); edges = new Map(); cutCache = new Map(); }
  }
  function chainCached(s) { fresh(); if (!chains.has(s.id)) chains.set(s.id, chainOf(s)); return chains.get(s.id); }
  function edgesCached(s) { fresh(); if (!edges.has(s.id)) edges.set(s.id, edgePrims(s)); return edges.get(s.id); }
  G.chain = chainCached;

  // ---------- Cut ----------
  // Where the other objects (and the shape itself, a polyline crossing itself) cross shape s: sorted positions u along
  // its chain (piece number + t), without its two ends (open) and each place once.
  function cutsOf(s) {
    fresh();
    if (cutCache.has(s.id)) return cutCache.get(s.id);
    const ch = chainCached(s), n = ch.prims.length, us = [], bb = chainBox(ch.prims);
    const add = function (i, t) { us.push(i + t); };
    for (const o of DT.doc.shapes) {
      if (o.id === s.id || o.type === 'text' || o.type === 'snap' || !overlap(aabbOf(o), bb)) continue;
      for (const e of edgesCached(o)) {
        if (!overlap(box(e), bb)) continue;
        ch.prims.forEach(function (g, i) { for (const r of inter(g, e)) add(i, r.t); });
      }
    }
    const c = P((bb.x0 + bb.x1) / 2, (bb.y0 + bb.y1) / 2), R = Math.hypot(bb.x1 - bb.x0, bb.y1 - bb.y0) + 1;
    for (const x of DT.doc.xlines || []) { const e = xlinePrim(x, c, R); ch.prims.forEach(function (g, i) { for (const r of inter(g, e)) add(i, r.t); }); }
    if (n > 2) { // the shape crossing itself (not where neighbouring pieces meet)
      for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
        if (ch.closed && i === 0 && j === n - 1) continue;
        for (const r of inter(ch.prims[i], ch.prims[j])) { add(i, r.t); add(j, r.s); }
      }
    }
    // a place at the end of one piece is the start of the next; the ends of an open line are no cuts
    const norm = [];
    for (let u of us) {
      const i = Math.floor(u), t = u - i, e = NEAR * 10 / size(ch.prims[Math.min(i, n - 1)]);
      if (t <= e) u = i; else if (t >= 1 - e) u = i + 1;
      if (ch.closed) u = ((u % n) + n) % n;
      else if (u <= 1e-12 || u >= n - 1e-12) continue;
      norm.push(u);
    }
    norm.sort(function (a, b) { return a - b; });
    const out = [];
    for (const u of norm) if (!out.length || u - out[out.length - 1] > 1e-9) out.push(u);
    if (ch.closed && out.length > 1 && out[0] + n - out[out.length - 1] <= 1e-9) out.pop();
    cutCache.set(s.id, out);
    return out;
  }
  // the place along a chain nearest to world point p: { u, d, p }
  function nearest(ch, p) {
    let best = null;
    ch.prims.forEach(function (g, i) { const q = closest(g, p); if (!best || q.d < best.d) best = { u: i + q.t, d: q.d, p: q.p }; });
    return best;
  }
  G.nearest = function (s, p) { const ch = chainCached(s); return ch ? nearest(ch, p) : null; };
  // the pieces between the cuts: [[u0, u1]] in order; a closed shape with fewer than two cuts is one piece (all of it)
  function intervals(ch, cuts) {
    const n = ch.prims.length, out = [];
    if (ch.closed) {
      if (cuts.length < 2) return [[0, n]];
      for (let i = 0; i < cuts.length; i++) out.push([cuts[i], i + 1 < cuts.length ? cuts[i + 1] : cuts[0] + n]);
      return out;
    }
    const b = [0].concat(cuts, [n]);
    for (let i = 1; i < b.length; i++) out.push([b[i - 1], b[i]]);
    return out;
  }
  function inInterval(iv, u, n, closed) {
    if (u >= iv[0] && u <= iv[1]) return true;
    return closed && u + n >= iv[0] && u + n <= iv[1];
  }
  // the pieces of chain ch from u0 to u1 (closed: u1 may go round past the start)
  function subChain(ch, u0, u1) {
    const n = ch.prims.length, out = [];
    let u = u0;
    for (let guard = 0; u < u1 - 1e-12 && guard < 4 * n + 4; guard++) {
      const i = Math.floor(u + 1e-12), t0 = Math.max(0, u - i), end = Math.min(u1, i + 1), t1 = Math.min(1, end - i);
      if (t1 - t0 > 1e-12) out.push(sub(ch.prims[((i % n) + n) % n], t0, t1));
      u = end;
    }
    return out;
  }
  G.piece = function (s, iv) { return subChain(chainCached(s), iv[0], iv[1]); };
  // round 43: a pipe is never cut inside a bend: a crossing in a bend takes the whole bend with the piece that goes, so
  // what stays ends straight where the bend began (the weld seam of the elbow) and never reaches past the edge
  function inBend(ch, u) { const i = Math.floor(u); return !!ch.pipe && u - i > 1e-9 && !!ch.prims[i] && ch.prims[i].k === 'A'; }
  function goneShown(ch, iv) { // the piece that goes, as shown
    if (!ch.pipe) return subChain(ch, iv[0], iv[1]);
    return subChain(ch, inBend(ch, iv[0]) ? Math.floor(iv[0]) : iv[0], inBend(ch, iv[1]) ? Math.ceil(iv[1]) : iv[1]);
  }
  // The piece of shape s under world point p that a click removes: { iv, prims } (prims: to show it), or null
  G.cutPiece = function (s, p) {
    const ch = chainCached(s);
    if (!ch) return null;
    const u = nearest(ch, p).u, ivs = intervals(ch, cutsOf(s)), n = ch.prims.length;
    const iv = ivs.find(function (v) { return inInterval(v, u, n, ch.closed); }) || ivs[0];
    return { iv: iv, prims: goneShown(ch, iv), whole: ivs.length === 1, pipe: !!ch.pipe };
  };
  // the pieces of shape s that the stroke (world points) crosses
  G.strokePieces = function (s, pts) {
    const ch = chainCached(s);
    if (!ch || pts.length < 2) return [];
    const ivs = intervals(ch, cutsOf(s)), n = ch.prims.length, hit = new Set(), bb = chainBox(ch.prims);
    for (let k = 1; k < pts.length; k++) {
      const st = line(pts[k - 1], pts[k]);
      if (!overlap(box(st), bb)) continue;
      ch.prims.forEach(function (g, i) {
        for (const r of inter(st, g)) { const u = i + r.s, j = ivs.findIndex(function (v) { return inInterval(v, u, n, ch.closed); }); if (j >= 0) hit.add(j); }
      });
    }
    return Array.from(hit).sort(function (a, b) { return a - b; }).map(function (j) { return { iv: ivs[j], prims: goneShown(ch, ivs[j]), pipe: !!ch.pipe }; });
  };
  // Shape s without the pieces "gone" ([u0, u1] from cutPiece / strokePieces): the shapes that stay (the first keeps
  // the id and everything about the object), [] when nothing stays, null when nothing changes.
  G.cutAway = function (s, gone, made) {
    const ch = chainCached(s), n = ch.prims.length, ivs = intervals(ch, cutsOf(s));
    const keep = ivs.map(function (v) { return !gone.some(function (g) { return Math.abs(g[0] - v[0]) < 1e-9 && Math.abs(g[1] - v[1]) < 1e-9; }); });
    if (keep.every(Boolean)) return null;
    const runs = [];
    ivs.forEach(function (v, i) {
      if (!keep[i]) return;
      const r = runs[runs.length - 1];
      if (r && r.last === i - 1) { r.u1 = v[1]; r.last = i; } else runs.push({ u0: v[0], u1: v[1], last: i });
    });
    if (ch.closed && runs.length > 1 && keep[0] && keep[ivs.length - 1]) { // round past the start: one piece
      const a = runs.shift(), b = runs[runs.length - 1];
      b.u1 = a.u1 + n;
    }
    if (ch.conv) return convPieces(s, ch, runs, made); // round 57: what stays of a conveyor are conveyors
    if (ch.pipe) { // round 43: what stays of a pipe are pipes (the same size, bends, style and label rules)
      const out = [];
      for (const r of runs) {
        const u0 = inBend(ch, r.u0) ? Math.ceil(r.u0) : r.u0, u1 = inBend(ch, r.u1) ? Math.floor(r.u1) : r.u1;
        if (u1 - u0 <= 1e-9) continue;
        const p = buildPipe(s, ch, u0, u1, !out.length);
        if (p) out.push(p);
      }
      return out;
    }
    return runs.map(function (r, i) {
      return build(s, subChain(ch, r.u0, r.u1), !ch.closed && r.u0 <= 1e-12, !ch.closed && r.u1 >= n - 1e-12, i === 0);
    }).filter(Boolean);
  };

  // ---------- pieces back into shapes ----------
  const KEEP = ['group', 'arr', 'sizeRules', 'stroke', 'strokeOpacity', 'strokeWidth', 'autoW', 'dash', 'shadow', 'shadowColor', 'shadowDist', 'arrowType'];
  // an arc or elliptic arc as cubic pieces of at most 45° (endpoints exact; within a few millionths of the radius)
  function cubicsOf(g) {
    if (g.k === 'C') return [g];
    if (g.k === 'L') return [];
    const n = Math.max(1, Math.ceil(Math.abs(g.sw) / (Math.PI / 4) - 1e-9)), out = [];
    for (let i = 0; i < n; i++) {
      const h = sub(g, i / n, (i + 1) / n), k = (4 / 3) * Math.tan(h.sw / 4) / h.sw; // along t: d/dt = sw d/dangle
      const p0 = at(h, 0), p3 = at(h, 1), v0 = d1(h, 0), v3 = d1(h, 1);
      out.push(bez(p0, P(p0.x + v0.x * k, p0.y + v0.y * k), P(p3.x - v3.x * k, p3.y - v3.y * k), p3));
    }
    return out;
  }
  // the nodes of a free shape running through the pieces (closed: the last piece ends at the first node)
  function nodesOf(prims, closed) {
    const nodes = [];
    const first = at(prims[0], 0);
    nodes.push({ x: first.x, y: first.y });
    prims.forEach(function (g, k) {
      const parts = g.k === 'L' ? [[g.a, g.b]] : cubicsOf(g).map(function (c) { return [c.p0, c.p1, c.p2, c.p3]; });
      parts.forEach(function (q, j) {
        const a = nodes[nodes.length - 1], e = q[q.length - 1], last = closed && k === prims.length - 1 && j === parts.length - 1;
        if (q.length === 2 && dist(a, e) <= 1e-12 && !last) return;
        const b = last ? nodes[0] : { x: e.x, y: e.y };
        if (q.length === 4) { a.o = [q[1].x, q[1].y]; b.i = [q[2].x, q[2].y]; }
        if (!last) nodes.push(b);
      });
    });
    for (const n of nodes) { // a point whose two handles lie in one line is smooth (as DT.toPoly makes them)
      if (!n.i || !n.o) continue;
      const ax = n.x - n.i[0], ay = n.y - n.i[1], bx = n.o[0] - n.x, by = n.o[1] - n.y, la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
      if (la && lb && Math.abs(ax * by - ay * bx) < 1e-3 * la * lb && ax * bx + ay * by > 0) n.smooth = true;
    }
    return nodes;
  }
  // One remaining piece of shape s as a shape: a line, a bent line, a freehand line or an open free shape (polyline),
  // in the style of s. heads: whether it keeps the arrowhead of the start / end of s. keepId: the first piece is s itself.
  function build(s, prims, headStart, headEnd, keepId) {
    prims = prims.filter(function (g) { return size(g) > 1e-9; });
    if (!prims.length) return null;
    const o = { id: keepId ? s.id : DT.newId() };
    for (const k of KEEP) if (s[k] != null) o[k] = s[k];
    if (keepId && s.array) o.array = s.array;
    if (!o.stroke || o.stroke === 'none') o.stroke = '#111827';
    const heads = function (x) { x.arrowStart = !!(headStart && s.arrowStart); x.arrowEnd = !!(headEnd && s.arrowEnd); return x; };
    if (s.type === 'free') { // a freehand line stays one: its points along the piece, as drawn
      const pts = [[at(prims[0], 0).x, at(prims[0], 0).y]];
      for (const g of prims) { const e = at(g, 1); pts.push([e.x, e.y]); }
      return Object.assign(o, { type: 'free', raw: pts.map(function (p) { return p.slice(); }), pts: pts, sample: s.sample, smooth: 0, closed: false, fill: 'none', fillOpacity: s.fillOpacity == null ? 1 : s.fillOpacity });
    }
    if (prims.length === 1 && prims[0].k === 'L') { const g = prims[0]; return heads(Object.assign(o, { type: 'line', x1: g.a.x, y1: g.a.y, x2: g.b.x, y2: g.b.y })); }
    if (prims.length === 1 && prims[0].k === 'A' && Math.abs(prims[0].sw) < TAU - 1e-6) { // a piece of a circle: a bent line, exact
      const g = prims[0], a = at(g, 0), b = at(g, 1), l = Object.assign(o, { type: 'line', x1: a.x, y1: a.y, x2: b.x, y2: b.y });
      l.bend = DT.bendTo(l, at(g, 0.5));
      return heads(l);
    }
    return heads(Object.assign(o, { type: 'poly', contours: [nodesOf(prims, false)], closed: false }));
  }

  // round 43: the part u0 to u1 of the centre line of pipe s as a pipe: its two ends, and between them the corner points
  // of the original (with their own bends) whose bends lie inside (u0 and u1 never lie inside a bend)
  function buildPipe(s, ch, u0, u1, keepId) {
    const n = ch.prims.length, r = s.contours[0];
    const i0 = Math.min(n - 1, Math.floor(u0 + 1e-12)), i1 = Math.max(0, Math.min(n - 1, Math.ceil(u1 - 1e-12) - 1));
    const g0 = ch.prims[i0], g1 = ch.prims[i1], a = at(g0, Math.max(0, Math.min(1, u0 - i0))), b = at(g1, Math.max(0, Math.min(1, u1 - i1)));
    const j0 = g0.k === 'A' ? g0.corner - 1 : g0.seg, j1 = g1.k === 'A' ? g1.corner : g1.seg;
    const nodes = [{ x: a.x, y: a.y }];
    for (let j = j0 + 1; j <= j1; j++) {
      const o = r[ch.pts[j].i], q = { x: o.x, y: o.y };
      if (o.pb) q.pb = DT.clone(o.pb);
      nodes.push(q);
    }
    nodes.push({ x: b.x, y: b.y });
    const t = DT.clone(s);
    t.id = keepId ? s.id : DT.newId();
    if (!keepId) delete t.array;
    t.contours = [nodes];
    return dist(a, b) > 1e-9 || nodes.length > 2 ? t : null;
  }

  // round 57: the parts u0 to u1 (0 = the start, 1 = the end) of conveyor s as conveyors: the same type, size, view, arrows,
  // motor end (so the motor stays on the piece at that end), label setting and style. The longest piece is s itself (id,
  // place in the drawing, array, its label, typed or not); every other piece gets the next free number of its kind
  // ("Conveyor 4"). made: conveyors already made by the same cut (a stroke), not yet in the drawing, so the numbers differ.
  function convPieces(s, ch, runs, made) {
    const a = P(s.x1, s.y1), b = P(s.x2, s.y2);
    const parts = runs.map(function (r) { return [Math.max(0, r.u0), Math.min(1, r.u1)]; }).filter(function (r) { return r[1] - r[0] > 1e-9; });
    if (!parts.length) return [];
    let long = 0;
    parts.forEach(function (r, i) { if (r[1] - r[0] > parts[long][1] - parts[long][0] + 1e-9) long = i; });
    const others = (made || []).slice(), out = [];
    parts.forEach(function (r, i) {
      const t = DT.clone(s), p = at(ch.prims[0], r[0]), q = at(ch.prims[0], r[1]);
      t.x1 = p.x; t.y1 = p.y; t.x2 = q.x; t.y2 = q.y;
      if (i === long) t.id = s.id;
      else {
        t.id = DT.newId();
        delete t.array;
        t.text = DT.convNextName(s.conv.kind, null, others);
        others.push(t);
      }
      out.push(t);
    });
    if (long) out.unshift(out.splice(long, 1)[0]); // the kept one first (it takes the place of s)
    return out;
  }

  // ---------- Extend ----------
  // Which objects can grow: lines, arrows, bent lines, open polylines (one contour, no pipe) and open freehand lines.
  G.extendable = function (s) {
    return s.type === 'line' || (s.type === 'poly' && !s.closed && s.contours.length === 1) || (s.type === 'free' && !s.closed) || s.type === 'conv'; // round 43: pipes too; round 57: conveyors
  };
  // the end nearer to world point p: 'start' or 'end'
  G.nearEnd = function (s, p) {
    const ch = chainCached(s);
    if (!ch) return 'end';
    const u = nearest(ch, p).u, n = ch.prims.length, a = at(ch.prims[0], 0), b = at(ch.prims[n - 1], 1);
    const da = dist(a, p), db = dist(b, p);
    if (Math.min(da, db) < 1e-9 + 0.25 * dist(a, b)) return da <= db ? 'start' : 'end'; // near one of the ends: that one
    return u < n / 2 ? 'start' : 'end';
  };
  // The growth of end "which" of shape s up to the next object it would hit: { add: the piece added (to show it),
  // p: where it stops, shape: s grown (a copy) } or { none: true } when nothing lies ahead; null when s cannot grow.
  G.extend = function (s, which) {
    if (!G.extendable(s)) return null;
    const ch = chainCached(s);
    if (!ch) return null;
    const n = ch.prims.length, end = which === 'end', g = end ? ch.prims[n - 1] : ch.prims[0], e = at(g, end ? 1 : 0);
    let ray;
    const pg = ch.pipe ? DT.pipeGeom(s) : null; // round 43: a pipe grows along its last straight piece
    if (g.k === 'A' && !pg) { // a bent line grows along its circle
      const left = TAU - Math.abs(g.sw) - 1e-6;
      if (left <= 1e-6) return { none: true };
      const sg = g.sw < 0 ? -1 : 1;
      ray = end ? arc(g.c, g.r, g.a0 + g.sw, sg * left) : arc(g.c, g.r, g.a0, -sg * left);
    } else {
      let v = pg ? P(pg.u1.x, pg.u1.y) : d1(g, end ? 1 : 0);
      if (pg && !end) v = P(pg.u0.x, pg.u0.y); // (turned round below, like the others)
      if (Math.hypot(v.x, v.y) < 1e-12 && g.k === 'C') v = end ? P(g.p3.x - g.p1.x, g.p3.y - g.p1.y) : P(g.p2.x - g.p0.x, g.p2.y - g.p0.y);
      if (!end) v = P(-v.x, -v.y);
      const l = Math.hypot(v.x, v.y);
      if (!l) return { none: true };
      const all = DT.boundsOf(DT.doc.shapes); // far enough to reach everything (construction lines are crossed near the end)
      const R = (all ? Math.hypot(all.w, all.h) + dist(e, P(all.x + all.w / 2, all.y + all.h / 2)) : 0) + 1000;
      ray = line(e, P(e.x + (v.x / l) * R, e.y + (v.y / l) * R));
    }
    const tmin = (NEAR * 100) / size(ray);
    let best = null, p = null;
    const take = function (list, h) { // the point is taken on the edge itself: exactly on it
      for (const r of list) if (r.t > tmin && (best == null || r.t < best)) { best = r.t; p = at(h, r.s); }
    };
    const rb = box(ray);
    for (const o of DT.doc.shapes) {
      if (o.id === s.id || o.type === 'text' || o.type === 'snap' || !overlap(aabbOf(o), rb)) continue;
      for (const h of edgesCached(o)) if (overlap(box(h), rb)) take(inter(ray, h), h);
    }
    const R2 = size(ray) + 1;
    for (const x of DT.doc.xlines || []) { const h = xlinePrim(x, e, R2); take(inter(ray, h), h); }
    if (best == null) return { none: true };
    const add = sub(ray, 0, best), t = DT.clone(s);
    if (ray.k === 'L') add.b = P(p.x, p.y);
    if (s.type === 'line') {
      if (g.k === 'A') { // the same circle, the arc longer
        const whole = end ? arc(g.c, g.r, g.a0, g.sw + add.sw) : arc(g.c, g.r, g.a0 + add.sw, g.sw - add.sw);
        const a = end ? P(s.x1, s.y1) : p, b = end ? p : P(s.x2, s.y2);
        t.x1 = a.x; t.y1 = a.y; t.x2 = b.x; t.y2 = b.y;
        t.bend = DT.bendTo(t, at(whole, 0.5));
      } else if (end) { t.x2 = p.x; t.y2 = p.y; } else { t.x1 = p.x; t.y1 = p.y; }
    } else if (s.type === 'conv') { // round 57: a conveyor grows along its axis, its width stays
      if (end) { t.x2 = p.x; t.y2 = p.y; } else { t.x1 = p.x; t.y1 = p.y; }
      return { add: add, p: p, shape: t, h: DT.convGeom(s).W / 2 };
    } else if (pg) { // a pipe: its end point moves along its last straight piece (corners and bends stay)
      const r = t.contours[0], node = end ? r[r.length - 1] : r[0];
      node.x = p.x; node.y = p.y;
      return { add: add, p: p, shape: t, h: pg.h };
    } else if (s.type === 'poly') {
      const r = t.contours[0], node = end ? r[r.length - 1] : r[0];
      if (g.k === 'L') { node.x = p.x; node.y = p.y; } // a straight end piece: its end moves
      else if (end) r.push({ x: p.x, y: p.y }); else r.unshift({ x: p.x, y: p.y }); // a curve: a straight piece on along its direction
    } else { // a freehand line: one more point
      const q = [p.x, p.y];
      if (end) { t.pts.push(q.slice()); if (t.raw) t.raw.push(q.slice()); } else { t.pts.unshift(q.slice()); if (t.raw) t.raw.unshift(q.slice()); }
    }
    return { add: add, p: p, shape: t };
  };

  // ---------- Offset ----------
  // Which objects get a parallel copy: lines, bent lines, polylines and free shapes (no pipes), freehand lines, boxes of
  // every form and combined shapes.
  G.offsettable = function (s) {
    return s.type === 'line' || s.type === 'free' || s.type === 'box' || s.type === 'path' || s.type === 'poly'; // round 43: pipes too
  };
  function inRing(p, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const a = pts[i], b = pts[j];
      if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
    }
    return inside;
  }
  function ringsOf(s) { // the closed outlines of s as point lists (even-odd)
    if (s.type === 'path') return s.rings.map(function (r) { return r.map(function (p) { return P(p[0], p[1]); }); });
    if (s.type === 'poly') return DT.polyFlat(s, 1e-4);
    if (s.type === 'free') return [s.pts.map(function (p) { return P(p[0], p[1]); })];
    const ch = chainCached(s), out = [];
    for (const g of ch.prims) for (const q of flat(g, Math.max(size(g) * 1e-4, 1e-6)).slice(1)) out.push(q.p);
    return [out];
  }
  function inside(s, p) { let k = false; for (const r of ringsOf(s)) if (inRing(p, r)) k = !k; return k; }
  // the left normal side of piece g moved by sd (as a list of pieces; null: an arc would lose its radius)
  function offAt(g, sd, t) {
    const p = at(g, t), a = d1(g, t), b = d2(g, t), l = Math.hypot(a.x, a.y);
    if (l < 1e-12) return null;
    const ab = a.x * b.x + a.y * b.y, l3 = l * l * l, tx = (b.x * l * l - a.x * ab) / l3, ty = (b.y * l * l - a.y * ab) / l3;
    return { p: P(p.x - (a.y / l) * sd, p.y + (a.x / l) * sd), v: P(a.x - ty * sd, a.y + tx * sd) };
  }
  // a curve moved sideways, as cubic pieces through exact points of the offset curve (Hermite), split until close
  function hermite(g, sd, t0, t1, tol, depth, out) {
    const A = offAt(g, sd, t0), B = offAt(g, sd, t1);
    if (!A || !B) { const a = A ? A.p : at(g, t0), b = B ? B.p : at(g, t1); out.push(line(a, b)); return; }
    const k = (t1 - t0) / 3, c = bez(A.p, P(A.p.x + A.v.x * k, A.p.y + A.v.y * k), P(B.p.x - B.v.x * k, B.p.y - B.v.y * k), B.p);
    let err = 0;
    for (const u of [0.25, 0.5, 0.75]) { const M = offAt(g, sd, t0 + (t1 - t0) * u); if (M) err = Math.max(err, dist(M.p, at(c, u))); }
    if (err > tol && depth < 14) { const m = (t0 + t1) / 2; hermite(g, sd, t0, m, tol, depth + 1, out); hermite(g, sd, m, t1, tol, depth + 1, out); }
    else out.push(c);
  }
  function offPrim(g, sd, tol) {
    if (g.k === 'L') {
      const dx = g.b.x - g.a.x, dy = g.b.y - g.a.y, l = Math.hypot(dx, dy);
      if (!l) return [];
      const nx = (-dy / l) * sd, ny = (dx / l) * sd;
      return [line(P(g.a.x + nx, g.a.y + ny), P(g.b.x + nx, g.b.y + ny))];
    }
    if (g.k === 'A') { const r = g.r - (g.sw < 0 ? -1 : 1) * sd; return r > 1e-9 ? [arc(g.c, r, g.a0, g.sw)] : null; }
    const out = [], n = g.k === 'E' ? Math.max(1, Math.ceil(Math.abs(g.sw) / (Math.PI / 4))) : 1;
    for (let i = 0; i < n; i++) hermite(g, sd, i / n, (i + 1) / n, tol, 0, out);
    return out;
  }
  function lineX(a, b, c, d) { // where the endless lines a-b and c-d cross
    const r = P(b.x - a.x, b.y - a.y), q = P(d.x - c.x, d.y - c.y), den = cross(r, q);
    if (Math.abs(den) <= 1e-12 * Math.hypot(r.x, r.y) * Math.hypot(q.x, q.y)) return null;
    const t = cross(P(c.x - a.x, c.y - a.y), q) / den;
    return P(a.x + r.x * t, a.y + r.y * t);
  }
  // The chain moved sideways by sd (left normal), the neighbouring copies joined again: straight pieces meet where their
  // lines cross (sharp corners stay sharp), curves are trimmed where they cross or carried on along their direction.
  function offsetChain(ch, sd, tol) {
    const parts = [];
    for (const g of ch.prims) { const o = offPrim(g, sd, tol); if (o === null) return null; if (o.length) parts.push(o); }
    if (!parts.length) return null;
    const limit = 50 * Math.abs(sd) + NEAR;
    const joint = function (A, B) {
      const ga = A[A.length - 1], gb = B[0], e1 = at(ga, 1), e2 = at(gb, 0);
      if (dist(e1, e2) <= NEAR * 10) { if (gb.k === 'L') { gb.a = P(e1.x, e1.y); delete gb.bb; } return; }
      if (ga.k === 'L' && gb.k === 'L') {
        const X = lineX(ga.a, ga.b, gb.a, gb.b);
        if (X && dist(X, e1) < limit && dist(X, e2) < limit) { ga.b = X; gb.a = P(X.x, X.y); delete ga.bb; delete gb.bb; return; }
        A.push(line(e1, e2));
        return;
      }
      const xs = inter(ga, gb);
      if (xs.length) {
        let r = xs[0];
        for (const x of xs) if ((1 - x.t) + x.s < (1 - r.t) + r.s) r = x;
        A[A.length - 1] = sub(ga, 0, r.t); B[0] = sub(gb, r.s, 1);
        return;
      }
      const ta = d1(ga, 1), tb = d1(gb, 0), X = lineX(e1, P(e1.x + ta.x, e1.y + ta.y), e2, P(e2.x + tb.x, e2.y + tb.y));
      if (X && (X.x - e1.x) * ta.x + (X.y - e1.y) * ta.y > 0 && (X.x - e2.x) * tb.x + (X.y - e2.y) * tb.y < 0 && dist(X, e1) < limit) { A.push(line(e1, X)); A.push(line(X, e2)); }
      else A.push(line(e1, e2));
    };
    for (let i = 0; i + 1 < parts.length; i++) joint(parts[i], parts[i + 1]);
    if (ch.closed) joint(parts[parts.length - 1], parts[0]);
    const out = [].concat.apply([], parts).filter(function (g) { return size(g) > 1e-9; });
    if (ch.closed && out.length) { // the joints moved the start of the first piece: close the ring exactly
      const a = out[0], z = out[out.length - 1], e = at(z, 1);
      if (a.k === 'L') { a.a = P(e.x, e.y); delete a.bb; }
    }
    return out;
  }
  // signed area of a ring (> 0: clockwise on the screen, the left normal points inside)
  function signedArea(pts) { let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p.x * q.y - q.x * p.y; } return a / 2; }
  function ringPoints(prims) { const out = []; for (const g of prims) for (const q of flat(g, Math.max(size(g) * 1e-3, 1e-6)).slice(1)) out.push(q.p); return out; }
  // a freehand line moved sideways: every point along the average of the normals of its two pieces (sharp bends kept
  // within four times the distance)
  function offsetPts(pts, sd, closed) {
    const p = [];
    for (const q of pts) { const l = p[p.length - 1]; if (!l || Math.hypot(q[0] - l[0], q[1] - l[1]) > 1e-12) p.push(q); }
    if (closed && p.length > 2 && Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) <= 1e-12) p.pop();
    const n = p.length, nor = [];
    if (n < 2) return null;
    for (let i = 0; i < (closed ? n : n - 1); i++) { const a = p[i], b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); nor.push([-(b[1] - a[1]) / l, (b[0] - a[0]) / l]); }
    return p.map(function (q, i) {
      let m;
      if (!closed && i === 0) m = nor[0];
      else if (!closed && i === n - 1) m = nor[n - 2];
      else {
        const a = nor[(i - 1 + nor.length) % nor.length], b = nor[i % nor.length], s = [a[0] + b[0], a[1] + b[1]], l = Math.hypot(s[0], s[1]);
        if (l < 1e-9) m = b;
        else { const c = (s[0] / l) * b[0] + (s[1] / l) * b[1]; m = [s[0] / l / Math.max(c, 0.25), s[1] / l / Math.max(c, 0.25)]; }
      }
      return [q[0] + m[0] * sd, q[1] + m[1] * sd];
    });
  }
  // a combined shape (or a free shape of several contours) grown (d > 0) or shrunk with Clipper, sharp corners kept
  function clipperOffset(s, d) {
    const C = ClipperLib, S = 1e4, rings = ringsOf(s).map(function (r) { return r.map(function (p) { return { X: Math.round(p.x * S), Y: Math.round(p.y * S) }; }); });
    const clean = C.Clipper.SimplifyPolygons(rings, C.PolyFillType.pftEvenOdd), co = new C.ClipperOffset(100, 0.25), out = new C.Paths();
    co.AddPaths(clean, C.JoinType.jtMiter, C.EndType.etClosedPolygon);
    co.Execute(out, d * S);
    return out.length ? out.map(function (r) { return r.map(function (p) { return [p.X / S, p.Y / S]; }); }) : null;
  }
  // how far world point m is from s, the way a copy through m would lie: across a straight line, along the radius of a
  // circle or bent line, else to the nearest point of the outline
  G.distTo = function (s, m) {
    if (s.type === 'line') {
      const A = DT.arcOf(s);
      if (A) return Math.abs(Math.hypot(m.x - A.cx, m.y - A.cy) - A.r);
      const dx = s.x2 - s.x1, dy = s.y2 - s.y1, l = Math.hypot(dx, dy);
      return l ? Math.abs(((m.x - s.x1) * dy - (m.y - s.y1) * dx) / l) : Math.hypot(m.x - s.x1, m.y - s.y1);
    }
    if (s.type === 'path' || (s.type === 'poly' && s.contours.length !== 1)) {
      let d = Infinity;
      for (const r of ringsOf(s)) for (let i = 0; i < r.length; i++) d = Math.min(d, DT.distSeg(m, r[i], r[(i + 1) % r.length]));
      return d;
    }
    const ch = chainCached(s);
    return ch ? nearest(ch, m).d : Infinity;
  };
  // A parallel copy of s at distance d on the side of world point m (closed shapes: bigger outside, smaller inside):
  // { shape } (not in the drawing, a new id), or { err: why not }
  G.offset = function (s, m, d) {
    if (!G.offsettable(s)) return { err: 'This object has no parallel copy. Click a line, polyline, bent line, freehand line or shape.' };
    if (!(d > 0)) return { err: 'Type a distance larger than 0.' };
    const copy = function (t) {
      t.id = DT.newId();
      for (const k of ['group', 'locked', 'arr', 'array']) delete t[k];
      if (t.text != null && t.type !== 'line') t.text = '';
      return { shape: t };
    };
    if (s.pipe) return pipeOffset(s, m, d, copy);
    const tol = Math.max(d * 1e-5, 1e-6), closed = DT.isClosed(s), grow = closed && !inside(s, m) ? 1 : -1;
    const small = { err: 'The copy would vanish: the distance is too large for this side.' };
    if (s.type === 'path' || (s.type === 'poly' && s.contours.length !== 1)) {
      const rings = clipperOffset(s, grow * d);
      if (!rings) return small;
      const t = { type: 'path', rings: rings };
      for (const k of ['sizeRules', 'stroke', 'strokeOpacity', 'strokeWidth', 'autoW', 'dash', 'fill', 'fillOpacity', 'shadow', 'shadowColor', 'shadowDist']) if (s[k] != null) t[k] = s[k]; // autoW: round 75
      return copy(t);
    }
    if (s.type === 'box') {
      const b = boxOffset(s, grow * d);
      if (b && b.err) return b;
      if (b) return copy(b);
    }
    const ch = chainCached(s);
    if (!ch) return { err: 'This object has no parallel copy.' };
    let sd; // along the left normal of the chain
    if (closed) sd = grow * d * (signedArea(ringPoints(ch.prims)) > 0 ? -1 : 1);
    else {
      const q = nearest(ch, m), i = Math.min(Math.floor(q.u), ch.prims.length - 1), v = d1(ch.prims[i], q.u - i);
      sd = cross(v, P(m.x - q.p.x, m.y - q.p.y)) >= 0 ? d : -d;
    }
    if (s.type === 'free') {
      const pts = offsetPts(s.pts, sd, !!s.closed);
      if (!pts) return small;
      const t = DT.clone(s);
      t.pts = pts; t.raw = pts.map(function (p) { return p.slice(); }); t.smooth = 0;
      return copy(t);
    }
    const prims = offsetChain(ch, sd, tol);
    if (!prims || !prims.length) return small;
    if (closed) {
      const a0 = signedArea(ringPoints(ch.prims)), a1 = signedArea(ringPoints(prims));
      if (a0 * a1 <= 0 || (grow < 0 && Math.abs(a1) >= Math.abs(a0))) return small; // turned inside out
    }
    if (s.type === 'line') {
      const t = DT.clone(s), g = prims[0], a = at(g, 0), b = at(g, 1);
      t.x1 = a.x; t.y1 = a.y; t.x2 = b.x; t.y2 = b.y;
      if (g.k === 'A') t.bend = DT.bendTo(t, at(g, 0.5));
      return copy(t);
    }
    // a polyline, free shape or a box that does not stay a box (oval, cloud, a polygon that is not similar): a free shape
    const t = s.type === 'poly' ? DT.clone(s) : DT.toPoly(s);
    if (!t) return { err: 'This object has no parallel copy.' };
    t.contours = [nodesOf(prims, closed)];
    t.closed = closed;
    delete t.rot;
    return copy(t);
  };
  // round 43: a parallel pipe: the whole pipe at distance d (centre line to centre line) on the side of m. Its corner
  // points are the corners of the original's corner lines moved sideways; its bends are the same size and type with their
  // own standard radius (not concentric), like a real pipe laid beside it.
  function pipeOffset(s, m, d, copy) {
    const g = DT.pipeGeom(s), pts = g.pts, n = pts.length, r = s.contours[0];
    if (n < 2) return { err: 'This pipe has no length.' };
    const ch = chainCached(s), q = nearest(ch, m), i = Math.min(Math.floor(q.u), ch.prims.length - 1), v = d1(ch.prims[i], q.u - i);
    const sd = cross(v, P(m.x - q.p.x, m.y - q.p.y)) >= 0 ? d : -d;
    const L = [];
    for (let j = 0; j < n - 1; j++) {
      const dx = pts[j + 1].x - pts[j].x, dy = pts[j + 1].y - pts[j].y, l = Math.hypot(dx, dy), nx = (-dy / l) * sd, ny = (dx / l) * sd;
      L.push({ a: P(pts[j].x + nx, pts[j].y + ny), b: P(pts[j + 1].x + nx, pts[j + 1].y + ny), u: P(dx / l, dy / l) });
    }
    const nodes = [{ x: L[0].a.x, y: L[0].a.y }];
    for (let j = 1; j < n - 1; j++) {
      const A = L[j - 1], B = L[j];
      let X = lineX(A.a, A.b, B.a, B.b);
      if (!X || dist(X, pts[j]) > 100 * d) X = P((A.b.x + B.a.x) / 2, (A.b.y + B.a.y) / 2); // straight on, or turning back
      const node = { x: X.x, y: X.y }, o = r[pts[j].i];
      if (o && o.pb) node.pb = DT.clone(o.pb);
      nodes.push(node);
    }
    nodes.push({ x: L[n - 2].b.x, y: L[n - 2].b.y });
    for (let j = 0; j < n - 1; j++) { // a piece that turned round: the distance is too large for this side
      const a = nodes[j], b = nodes[j + 1];
      if ((b.x - a.x) * L[j].u.x + (b.y - a.y) * L[j].u.y <= 1e-9) return { err: 'The copy would fold over itself: the distance is too large for this side of the pipe.' };
    }
    const t = DT.clone(s);
    t.contours = [nodes];
    return copy(t);
  }
  // a box grown by d (shrunk: d < 0) that stays the same form: every side moved out by d and the corners still where
  // that form puts them (rectangles, rounded rectangles with radius + d, circles, triangles, diamonds and any polygon
  // that is still similar). null when it would not stay that form, { err } when it would vanish.
  function boxOffset(s, d) {
    const t = DT.clone(s), vanish = { err: 'The copy would vanish: the distance is more than the shape allows on the inside.' };
    if (s.kind === 'cloud') return null;
    if (s.kind === 'ellipse') {
      if (Math.abs(s.w - s.h) > 1e-9 * Math.max(s.w, s.h)) return null; // an oval's parallel copy is no oval
      if (s.w + 2 * d <= 1e-9) return vanish;
      t.w = t.h = s.w + 2 * d;
      return t;
    }
    const L = DT.localPoly(s), n = L.length, A = signedArea(L), sg = A > 0 ? -1 : 1, Q = [];
    for (let i = 0; i < n; i++) { // the corner of the two sides moved out
      const a = L[(i + n - 1) % n], p = L[i], b = L[(i + 1) % n];
      const n1 = P(-(p.y - a.y), p.x - a.x), n2 = P(-(b.y - p.y), b.x - p.x), l1 = Math.hypot(n1.x, n1.y), l2 = Math.hypot(n2.x, n2.y);
      const o1 = P((n1.x / l1) * d * sg, (n1.y / l1) * d * sg), o2 = P((n2.x / l2) * d * sg, (n2.y / l2) * d * sg);
      const X = lineX(P(a.x + o1.x, a.y + o1.y), P(p.x + o1.x, p.y + o1.y), P(p.x + o2.x, p.y + o2.y), P(b.x + o2.x, b.y + o2.y));
      if (!X) return null;
      Q.push(X);
    }
    if (signedArea(Q) * A <= 0) return vanish;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const q of Q) { x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); }
    if (x1 - x0 <= 1e-9 || y1 - y0 <= 1e-9) return vanish;
    const c = P((x0 + x1) / 2, (y0 + y1) / 2), cand = Object.assign({}, s, { w: x1 - x0, h: y1 - y0, x: 0, y: 0, rot: 0 });
    const M = DT.localPoly(cand), tolS = 1e-9 * (1 + Math.hypot(x1 - x0, y1 - y0));
    if (M.length !== n || M.some(function (q, i) { return dist(P(q.x + c.x, q.y + c.y), Q[i]) > tolS; })) return null;
    const w = DT.toWorld(s, c);
    t.x = w.x; t.y = w.y; t.w = x1 - x0; t.h = y1 - y0;
    const r = DT.cornerR(s);
    if (r > 0) { // the rounded corners follow: the same centres, the radius larger or smaller by d
      const nr = r + d;
      if (nr > 1e-9) t.radius = nr;
      else { delete t.radius; if (t.kind === 'round') t.kind = 'rect'; }
    }
    return t;
  }

  // where a stroke (world points) crosses shape s: world points on s
  G.strokeHits = function (s, pts) {
    const ch = chainCached(s), out = [];
    if (!ch || pts.length < 2) return out;
    const bb = chainBox(ch.prims);
    for (let k = 1; k < pts.length; k++) {
      const st = line(pts[k - 1], pts[k]);
      if (!overlap(box(st), bb)) continue;
      for (const g of ch.prims) for (const r of inter(st, g)) out.push(at(g, r.s));
    }
    return out;
  };

  // ---------- for drawing and tests ----------
  G.flatPts = function (prims, tol) { // the pieces as one list of points (screen previews)
    const out = [];
    for (const g of prims) for (const q of flat(g, tol || Math.max(size(g) * 1e-3, 1e-6))) { const l = out[out.length - 1]; if (!l || dist(l, q.p) > 1e-12) out.push(q.p); }
    return out;
  };
  G.at = at; G.inter = inter; G.chainOf = chainOf; G.edgesOf = edgePrims; G.cutsOf = cutsOf; G.line = line; G.arc = arc;
})();
