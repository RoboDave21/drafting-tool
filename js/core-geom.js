'use strict';
/*
 * core-geom.js - the geometry of every kind of object: DT.rot, corner radius, clouds, shadows, size rules, arrowheads,
 * dimensions, bent lines, moving / scaling / turning, box form corners, DT.frame, DT.aabb, DT.hit, snap point look,
 * construction lines, coordinates and bounds. Moved unchanged out of core.js (round 96); loads after core-text.js.
 */
(function () {
  const DT = window.DT;

  const PENT = Math.cos(Math.PI / 10), PENT_H = 1 + Math.cos(Math.PI / 5); // regular pentagon, radius 1: half width, height
  DT.KIND_RATIO = { triangle: 2 / Math.sqrt(3), pentagon: 2 * PENT / PENT_H, hexagon: 2 / Math.sqrt(3) };
  DT.kindRatio = function (k) { return DT.KIND_RATIO[k] || 1; };
  // ---------- geometry ----------
  DT.rot = function (x, y, deg) {
    const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    return { x: x * c - y * s, y: x * s + y * c };
  };
  // world point -> shape-local point (origin at shape centre, unrotated)
  DT.toLocal = function (s, p) { return DT.rot(p.x - s.x, p.y - s.y, -(s.rot || 0)); };
  DT.toWorld = function (s, l) {
    const r = DT.rot(l.x, l.y, s.rot || 0);
    return { x: s.x + r.x, y: s.y + r.y };
  };

  // Corner radius of a box in world units: rounded rectangles have their own "radius" (round 17e,
  // typed in the R field, stays when the box is resized) or else 0.2 of the shorter side as before;
  // never more than half the shorter side. Other forms: 0.
  // Round 34b: the polygon forms too, with their own "radius" only (none stored = sharp), never more than DT.maxCornerR.
  DT.cornerR = function (s) {
    if (s.type === 'box' && DT.POLY_KINDS.has(s.kind)) return s.radius > 0 ? Math.min(s.radius, DT.maxCornerR(s)) : 0;
    if (s.type !== 'box' || s.kind !== 'round') return 0;
    const m = Math.min(s.w, s.h);
    return Math.max(0, Math.min(s.radius != null ? s.radius : m * 0.2, m / 2));
  };
  // Revision cloud (round 18, like AutoCAD's REVCLOUD): a rectangle a little inside the frame, each side
  // split into pieces about "bump" mm (on paper) long, each piece an arc bulging outwards that just
  // touches the frame. The pieces start at the corners, so every corner is a meeting point of two arcs.
  // Arcs in the shape's own coordinates, clockwise on the screen, angles growing (as render-shapes.js draws them).
  function cloudStep(s) {
    const per = 2 * (s.w + s.h), step = Math.max(s.bump || DT.BUMP, 0.01);
    return per / step > 2000 ? per / 2000 : step; // at most about 2000 arcs
  }
  // how deep the bumps reach in from the frame (the clean inside starts there)
  DT.cloudDepth = function (s) { return Math.min(0.35 * cloudStep(s), Math.min(s.w, s.h) / 4); };
  DT.cloudArcs = function (s) {
    const step = cloudStep(s);
    const d = DT.cloudDepth(s), iw = s.w / 2 - d, ih = s.h / 2 - d;
    const cs = [[-iw, -ih], [iw, -ih], [iw, ih], [-iw, ih]], arcs = [];
    for (let i = 0; i < 4; i++) {
      const a = cs[i], b = cs[(i + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (!(L > 0)) continue;
      const n = Math.max(1, Math.round(L / step)), c = L / n, ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
      const h = Math.min(d, c / 2), r = (c * c / 4 + h * h) / (2 * h), ox = uy, oy = -ux; // outwards
      for (let k = 0; k < n; k++) {
        const px = a[0] + ux * c * k, py = a[1] + uy * c * k, mx = px + ux * c / 2, my = py + uy * c / 2;
        const cx = mx - ox * (r - h), cy = my - oy * (r - h);
        const a0 = Math.atan2(py - cy, px - cx);
        let a1 = Math.atan2(py + uy * c - cy, px + ux * c - cx);
        while (a1 < a0) a1 += Math.PI * 2;
        arcs.push({ cx: cx, cy: cy, r: r, a0: a0, a1: a1 });
      }
    }
    arcs.corners = cs; // where two arcs meet at a corner (snap points)
    return arcs;
  };
  // the cloud's outline as points, steps points per arc
  function cloudPoly(s, steps) {
    const out = [];
    for (const A of DT.cloudArcs(s)) {
      for (let i = 0; i < steps; i++) { const t = A.a0 + ((A.a1 - A.a0) * i) / steps; out.push({ x: A.cx + A.r * Math.cos(t), y: A.cy + A.r * Math.sin(t) }); }
    }
    return out;
  }
  DT.cloudPoly = cloudPoly;
  // Shadow of a shape (round 18): '' (none), 'soft', 'hard' or 'glow'; plans have none.
  DT.shadowOf = function (s) { return s && s.type !== 'plan' && s.shadow ? s.shadow : ''; };
  // Round 38 (his report: on lines and arrows even the small shadow sat too far away, and the soft one did not look
  // refined): a shape that shows a filled area (a closed shape with a fill, a text block with a background, a pipe with
  // a fill, an image) keeps the distance of the menu; everything drawn only as lines (lines, arrows, bent lines,
  // polylines, pipes, freehand lines, outlines without a fill, dimensions, text without a background) gets a shadow
  // that follows its line width, so a thin line gets a close, thin shadow. Small / Medium / Large stay steps of it.
  DT.shadowArea = function (s) {
    if (s.type === 'image') return true;
    if (s.type === 'dim') return false;
    const f = s.fill && s.fill !== 'none';
    return !!f && (s.type === 'text' || !!s.pipe || s.type === 'conv' || s.type === 'call' || DT.isClosed(s)); // a filled conveyor (round 50) too
  };
  // Round 58: the size rules of objects drawn from round 58 on (sizeRules: 2; missing = the rules before, so older drawings
  // look the same). The parts that were fixed in mm belonged to the old 3.5 mm text and 0.5 mm line (an arrowhead 4 × the
  // line width + 1.5 mm = 3.5 mm, as high as the text): with the 1.4 mm text they follow the text height.
  DT.SIZE_RULES = 2;
  DT.newRules = function (s) { return !!s && s.sizeRules >= 2; };
  // the length of an arrowhead of a line, bent line or polyline with the drawn width w (before the half-length limit):
  // 4 × w + 1.5 mm before, 4 × w + 0.6 mm (0.43 of the 1.4 mm text) now: 0.1 mm → 1.0 mm (his plan's arrows 0.95 mm), 0.25 → 1.6
  DT.headLen = function (s, w) { return w * 4 + (DT.newRules(s) ? 0.6 : 1.5); };
  // a dimension's extension lines in mm on paper: how far they go beyond the dimension line, and their gap at the measured points
  // (at most). Round 66 (his wish): as before round 58 for every dimension; its arrowheads are those of arrows (DT.headLen and the
  // arrowhead look, render-shapes.js drawDim). Round 58's DT.dimParts (slender heads, parts following the text height) is gone.
  DT.DIM_OVER = 1.5;
  DT.DIM_GAP = 1;
  // Round 66b (his feedback: with a thick line the arrow's tip looked like the end of the extension lines, and on the thinnest
  // lines they stuck out too far): on dimensions drawn since round 58 the overshoot follows the arrowhead: beyond the head's wing
  // (0.36 of its length) by 0.5 mm + half the line width. 0.1 mm: 0.91 mm, 0.25: 1.2, 0.5: 1.69, 1: 2.66, 2: 4.6 mm. Older
  // dimensions (no sizeRules) keep 1.5 mm, so they look as before.
  DT.dimOver = function (s, head, w) { return DT.newRules(s) ? head * 0.36 + 0.5 + w / 2 : DT.DIM_OVER; };
  // the thickness the shadow of a line-only object follows, in mm on paper: its line width; a text block without a
  // background its letters' strokes (about a tenth of the font size, bold a sixth), or its border if that is thicker
  DT.shadowLineW = function (s) {
    const ink = s.stroke && s.stroke !== 'none' ? s.strokeWidth || 0.5 : 0;
    if (s.type === 'text' || (!ink && s.text)) return Math.max(ink, DT.fontMm(s) * (s.bold ? 0.16 : 0.1));
    return ink || 0.25;
  };
  // offset (soft, hard: to the bottom right), blur (standard deviation) and growth (glow) in world units.
  // base = the menu's size (0.5 / 1 / 2 mm). A line-only object: 0.3 (small), 0.5 (medium) or 0.7 (large) of its line
  // width, never more than base and at least 0.05 mm. The shadow moves diagonally, so across a 45° line it lies √2 times
  // further away: up to 0.7 even the large hard shadow still touches its line at every angle (measured round 38: more
  // left a gap, and the line, text or outline looked doubled).
  // Soft (round 38): blurred as wide as it is moved (was 0.6 of it), so its edge fades out smoothly.
  DT.shadowGeom = function (s) {
    const base = s.shadowDist || DT.SHADOW_DIST, k = DT.shadowOf(s);
    let d = base;
    if (!DT.shadowArea(s)) {
      const f = Math.min(0.9, Math.max(0.2, 0.5 + 0.2 * Math.log2(base)));
      d = Math.min(base, Math.max(DT.newRules(s) ? 0.03 : 0.05, f * DT.shadowLineW(s))); // round 58: down to 0.03 mm, so a 0.1 mm line's small and medium differ
    }
    return { dx: k === 'glow' ? 0 : d, dy: k === 'glow' ? 0 : d, blur: k === 'soft' ? d : k === 'glow' ? d * 0.5 : 0, grow: k === 'glow' ? d * 0.5 : 0 };
  };
  // how far a shadow can reach beyond its shape
  DT.shadowPad = function (s) {
    if (!DT.shadowOf(s)) return 0;
    const g = DT.shadowGeom(s);
    return Math.max(g.dx, g.dy) + g.grow + g.blur * 3;
  };
  // Freehand lines, combined shapes and free shapes (round 20) store their points directly (no x, y, w, h;
  // a free shape's rot is only the angle of its label).
  DT.isPointShape = function (s) { return s.type === 'free' || s.type === 'path' || s.type === 'poly'; };
  // Shapes with an inside that can be united, cut and so on.
  DT.isClosed = function (s) { return s.type === 'box' || s.type === 'path' || ((s.type === 'free' || s.type === 'poly') && !!s.closed); };
  DT.size = function (s) {
    if (s.type === 'text') return DT.measureText(s);
    if (s.type === 'snap') return { w: 0, h: 0 }; // a snap point (round 23) is only a point
    if (DT.isPointShape(s) || s.type === 'dim') { const b = DT.aabb(s); return { w: b.w, h: b.h }; }
    if (s.type === 'conv') { const G = DT.convGeom(s); return { w: G.L, h: G.W }; } // round 50: length × width (height in side view)
    if (s.type === 'call') { const b = DT.callGeom(s).box; return { w: b.w, h: b.h }; } // round 64: the text part of a callout
    return { w: s.w, h: s.h };
  };

  // ---------- dimensions ----------
  // A dimension measures from p1 (x1,y1) to p2 (x2,y2). Its dimension line a-b runs parallel
  // to p1-p2, moved sideways by "offset" along the normal n.
  DT.dimGeom = function (s) {
    const dx = s.x2 - s.x1, dy = s.y2 - s.y1, len = Math.hypot(dx, dy);
    const ux = len ? dx / len : 1, uy = len ? dy / len : 0, nx = -uy, ny = ux, o = s.offset || 0;
    return { len: len, ux: ux, uy: uy, nx: nx, ny: ny,
      a: { x: s.x1 + nx * o, y: s.y1 + ny * o }, b: { x: s.x2 + nx * o, y: s.y2 + ny * o } };
  };
  // Text of a dimension: the measured length, or the user's own text in which "<>" stands for it
  // (like AutoCAD). Without "<>" the own text is fixed.
  DT.dimText = function (s) {
    const v = DT.fmt(DT.dimGeom(s).len, true, s.decimals);
    return s.text ? s.text.split('<>').join(v) : v;
  };
  // Lines of the dimension text and where they go: the line with "<>" (or the last line if there is
  // none) sits just above the dimension line, the lines before it above that, the lines after it
  // below the dimension line. d = distance of a line's middle above the dimension line (negative =
  // below), seen with the text upright; rot = angle of the text (kept readable).
  DT.dimLayout = function (s) {
    const g = DT.dimGeom(s), f = DT.fontMm(s), lh = f * 1.25, gap = f * 0.2, v = DT.fmt(g.len, true, s.decimals);
    let rot = (Math.atan2(g.uy, g.ux) * 180) / Math.PI;
    if (rot >= 90) rot -= 180; else if (rot < -90) rot += 180;
    const raw = String(s.text || '<>').split('\n');
    let k = raw.findIndex(function (l) { return l.indexOf('<>') >= 0; });
    if (k < 0) k = raw.length - 1;
    const lines = raw.map(function (l, i) {
      return { text: l.split('<>').join(v), d: i <= k ? gap + (k - i + 0.5) * lh : -(gap + (i - k - 0.5) * lh) };
    });
    return { mid: { x: (g.a.x + g.b.x) / 2, y: (g.a.y + g.b.y) / 2 }, rot: rot, lines: lines, k: k, f: f, lh: lh, gap: gap };
  };
  // width of one line of dimension text
  DT.dimLineW = function (s, text) { return DT.textExtent({ text: text, textH: s.textH, bold: s.bold, italic: s.italic }).w; };
  // Frame around all of the dimension text: centre, angle, size. Usable like a shape with DT.toLocal and DT.frame.
  DT.dimLabel = function (s) {
    const L = DT.dimLayout(s), up = DT.rot(0, -1, L.rot);
    let w = 0, top = -Infinity, bot = Infinity;
    for (const l of L.lines) { w = Math.max(w, DT.dimLineW(s, l.text)); top = Math.max(top, l.d + L.lh / 2); bot = Math.min(bot, l.d - L.lh / 2); }
    const d = (top + bot) / 2;
    return { x: L.mid.x + up.x * d, y: L.mid.y + up.y * d, rot: L.rot, w: w + L.f * 0.4, h: top - bot };
  };

  // ---------- bent lines (arcs) ----------
  // A line with "bend" is a circular arc from p1 to p2. bend = how far the middle of the arc lies
  // from the middle of the straight line between the ends, along its left normal (like the offset
  // of a dimension); missing or 0 = straight.
  DT.arcOf = function (s) {
    const dx = s.x2 - s.x1, dy = s.y2 - s.y1, c = Math.hypot(dx, dy), h = s.bend || 0;
    if (!c || Math.abs(h) < c * 1e-4) return null;
    const nx = -dy / c, ny = dx / c, mx = (s.x1 + s.x2) / 2, my = (s.y1 + s.y2) / 2;
    const r = (c * c / 4 + h * h) / (2 * Math.abs(h)), k = h - Math.sign(h) * r;
    const cx = mx + nx * k, cy = my + ny * k, top = { x: mx + nx * h, y: my + ny * h };
    const a1 = Math.atan2(s.y1 - cy, s.x1 - cx), a2 = Math.atan2(s.y2 - cy, s.x2 - cx), am = Math.atan2(top.y - cy, top.x - cx);
    const T = Math.PI * 2, mod = function (a) { return ((a % T) + T) % T; };
    const ccw = mod(am - a1) > mod(a2 - a1); // as canvas "anticlockwise": the way from p1 to p2 through the middle
    const sweep = ccw ? T - mod(a2 - a1) : mod(a2 - a1);
    return { cx: cx, cy: cy, r: r, a1: a1, a2: a2, ccw: ccw, sweep: sweep, dir: ccw ? -1 : 1, top: top, len: r * sweep };
  };
  // the line as points: its two ends, or an arc in steps of about 3 degrees
  DT.linePts = function (s) {
    const A = DT.arcOf(s), p1 = { x: s.x1, y: s.y1 }, p2 = { x: s.x2, y: s.y2 };
    if (!A) return [p1, p2];
    const n = Math.max(8, Math.min(256, Math.ceil(A.sweep / 0.05))), out = [p1];
    for (let i = 1; i < n; i++) { const a = A.a1 + A.dir * (A.sweep * i) / n; out.push({ x: A.cx + A.r * Math.cos(a), y: A.cy + A.r * Math.sin(a) }); }
    out.push(p2);
    return out;
  };
  DT.lineLen = function (s) { const A = DT.arcOf(s); return A ? A.len : Math.hypot(s.x2 - s.x1, s.y2 - s.y1); };
  // the middle of the line (of the arc for a bent one)
  DT.lineMid = function (s) { const A = DT.arcOf(s); return A ? A.top : { x: (s.x1 + s.x2) / 2, y: (s.y1 + s.y2) / 2 }; };
  // bend that puts the middle of line s at world point p (after the ends changed)
  DT.bendTo = function (s, p) {
    const dx = s.x2 - s.x1, dy = s.y2 - s.y1, c = Math.hypot(dx, dy);
    return c ? ((p.x - (s.x1 + s.x2) / 2) * -dy + (p.y - (s.y1 + s.y2) / 2) * dx) / c : 0;
  };

  // Sets the position of shape t to that of o moved by dx, dy (t and o may be the same shape).
  DT.moveFrom = function (t, o, dx, dy) {
    if (t.type === 'line' || t.type === 'dim' || t.type === 'conv' || t.type === 'call') { t.x1 = o.x1 + dx; t.y1 = o.y1 + dy; t.x2 = o.x2 + dx; t.y2 = o.y2 + dy; }
    else if (DT.isPointShape(t)) DT.mapPts(t, o, function (p) { return [p[0] + dx, p[1] + dy]; });
    else { t.x = o.x + dx; t.y = o.y + dy; }
  };
  // Applies fn to every point of a freehand line (the shown pts and the drawn raw ones)
  // or of a combined shape (all its rings).
  DT.mapPts = function (t, o, fn) {
    if (o.type === 'path') { t.rings = o.rings.map(function (r) { return r.map(fn); }); return; }
    if (o.type === 'poly') { // a free shape: its points and their handles
      t.contours = o.contours.map(function (r) {
        return r.map(function (n) {
          const q = fn([n.x, n.y]), m = { x: q[0], y: q[1] };
          if (n.i) m.i = fn(n.i);
          if (n.o) m.o = fn(n.o);
          if (n.smooth) m.smooth = true;
          if (n.pb) m.pb = Object.assign({}, n.pb); // a pipe corner with its own bend (round 31)
          return m;
        });
      });
      return;
    }
    t.pts = o.pts.map(fn);
    if (o.raw) t.raw = o.raw.map(fn);
  };
  // Freehand lines and combined shapes are resized by scaling their points around (cx, cy).
  DT.scalePts = function (s, o, cx, cy, sx, sy) {
    DT.mapPts(s, o, function (p) { return [cx + (p[0] - cx) * sx, cy + (p[1] - cy) * sy]; });
    if (o.sample) s.sample = o.sample * Math.sqrt(Math.abs(sx * sy)) || o.sample;
  };
  // Several shapes at once (a group or a multiple selection): t is the shape, o its copy from
  // the start of the change. Scaling around (cx, cy); text keeps its size.
  DT.scaleShape = function (t, o, cx, cy, sx, sy) {
    const f = function (x, y) { return { x: cx + (x - cx) * sx, y: cy + (y - cy) * sy }; };
    if (o.type === 'line' || o.type === 'dim' || o.type === 'conv' || o.type === 'call') { // a callout (round 64): its two points, the text keeps its size; a conveyor (round 50): only its length changes, its width stays
      const a = f(o.x1, o.y1), b = f(o.x2, o.y2);
      t.x1 = a.x; t.y1 = a.y; t.x2 = b.x; t.y2 = b.y;
      if (o.type === 'dim') { const g = DT.dimGeom(o); t.offset = (o.offset || 0) * Math.hypot(g.nx * sx, g.ny * sy); }
      if (o.bend) { const m = DT.lineMid(o); t.bend = DT.bendTo(t, f(m.x, m.y)); } // the middle of the arc goes along
    } else if (DT.isPointShape(o)) DT.scalePts(t, o, cx, cy, sx, sy);
    else {
      const c = f(o.x, o.y), a = ((o.rot || 0) * Math.PI) / 180, co = Math.cos(a), si = Math.sin(a);
      t.x = c.x; t.y = c.y;
      if (o.type === 'box' || DT.isPic(o)) { // stretch along the shape's own sides
        t.w = Math.max(0.01, o.w * Math.hypot(co * sx, si * sy));
        t.h = Math.max(0.01, o.h * Math.hypot(si * sx, co * sy));
      }
      if (o.radius != null) t.radius = o.radius * Math.sqrt(Math.abs(sx * sy)); // Resize, pasting at another scale
    }
  };
  // Turning around the point c by deg degrees.
  DT.rotateShape = function (t, o, c, deg) {
    const f = function (x, y) { const r = DT.rot(x - c.x, y - c.y, deg); return { x: c.x + r.x, y: c.y + r.y }; };
    if (o.type === 'line' || o.type === 'dim' || o.type === 'conv' || o.type === 'call') { // a callout (round 64): its text stays upright
      const a = f(o.x1, o.y1), b = f(o.x2, o.y2);
      t.x1 = a.x; t.y1 = a.y; t.x2 = b.x; t.y2 = b.y;
    } else if (DT.isPointShape(o)) {
      DT.mapPts(t, o, function (p) { const q = f(p[0], p[1]); return [q.x, q.y]; });
      if (o.type === 'poly') t.rot = DT.turnAngle((o.rot || 0) + deg); // its label turns with it
    } else {
      const q = f(o.x, o.y);
      t.x = q.x; t.y = q.y;
      if (o.type !== 'snap') t.rot = Math.round(((((o.rot || 0) + deg) % 360) + 540) % 360 * 1e6) / 1e6 - 180; // exact enough for Rotate by reference (round 59; Straighten before)
    }
  };

  DT.turnAngle = function (a) { return Math.round(((((a % 360) + 540) % 360) - 180) * 1e6) / 1e6; }; // -180..180

  // outline of a box or text shape in local coordinates
  DT.localPoly = function (s) {
    const z = DT.size(s), w = z.w / 2, h = z.h / 2;
    if (s.type === 'box' && s.kind === 'ellipse') {
      const pts = [];
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * Math.PI * 2;
        pts.push({ x: Math.cos(a) * w, y: Math.sin(a) * h });
      }
      return pts;
    }
    if (s.type === 'box' && DT.POLY_KINDS.has(s.kind)) { // flipY: mirrored top-bottom (pointing down), flipX: left-right
      const fx = s.flipX ? -w : w, fy = s.flipY ? -h : h, P = function (x, y) { return { x: x * fx, y: y * fy }; };
      if (s.kind === 'triangle') return [P(0, -1), P(1, 1), P(-1, 1)];
      if (s.kind === 'rtriangle') return [P(-1, -1), P(1, 1), P(-1, 1)]; // the right angle at the bottom left
      if (s.kind === 'diamond') return [P(0, -1), P(1, 0), P(0, 1), P(-1, 0)];
      if (s.kind === 'hexagon') return [P(-0.5, -1), P(0.5, -1), P(1, 0), P(0.5, 1), P(-0.5, 1), P(-1, 0)]; // flat top and bottom
      if (s.kind === 'octagon') { const t = Math.tan(Math.PI / 8); return [P(-t, -1), P(t, -1), P(1, -t), P(1, t), P(t, 1), P(-t, 1), P(-1, t), P(-1, -t)]; }
      const out = []; // pentagon, one corner at the top
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
        out.push(P(Math.cos(a) / PENT, ((1 + Math.sin(a)) / PENT_H) * 2 - 1));
      }
      return out;
    }
    if (s.type === 'box' && s.kind === 'cloud') return cloudPoly(s, 8);
    return [{ x: -w, y: -h }, { x: w, y: -h }, { x: w, y: h }, { x: -w, y: h }];
  };
  // Rounded corners of the polygon forms (round 34b, like the rounded rectangle): one radius for all corners.
  // Per corner of DT.localPoly: the point, the unit directions to the corner before (ax, ay) and after (bx, by),
  // the lengths of those two sides (la, lb), the unit direction into the shape along the bisector (ux, uy) and
  // half the corner's angle (half, with its sin and tan).
  DT.polyCorners = function (s) {
    const P = DT.localPoly(s), n = P.length;
    return P.map(function (p, i) {
      const a = P[(i + n - 1) % n], b = P[(i + 1) % n];
      const la = Math.hypot(a.x - p.x, a.y - p.y) || 1e-12, lb = Math.hypot(b.x - p.x, b.y - p.y) || 1e-12;
      const ax = (a.x - p.x) / la, ay = (a.y - p.y) / la, bx = (b.x - p.x) / lb, by = (b.y - p.y) / lb;
      const half = Math.acos(Math.max(-1, Math.min(1, ax * bx + ay * by))) / 2, ul = Math.hypot(ax + bx, ay + by) || 1;
      return { x: p.x, y: p.y, ax: ax, ay: ay, bx: bx, by: by, la: la, lb: lb, ux: (ax + bx) / ul, uy: (ay + by) / ul,
        half: half, sin: Math.sin(half), tan: Math.tan(half) };
    });
  };
  // The largest corner radius a box can take: half the shorter side of a rectangle; for a polygon the radius at which
  // the rounding of one corner (R / tan(half its angle) along each side) reaches the middle of one of its sides.
  DT.maxCornerR = function (s) {
    if (s.type !== 'box') return 0;
    if (s.kind === 'rect' || s.kind === 'round') return Math.min(s.w, s.h) / 2;
    if (!DT.POLY_KINDS.has(s.kind)) return 0;
    let m = Infinity;
    for (const c of DT.polyCorners(s)) m = Math.min(m, (c.tan * Math.min(c.la, c.lb)) / 2);
    return m;
  };
  // The arcs of a rounded polygon (DT.cornerR): per corner where it leaves the side from the corner before (t0) and
  // joins the next side (t1), its centre (cx, cy), radius r, start angle a0 and signed sweep (less than half a turn).
  DT.polyArcs = function (s) {
    const r = DT.cornerR(s);
    return DT.polyCorners(s).map(function (c) {
      const t = r / c.tan, d = r / c.sin, cx = c.x + c.ux * d, cy = c.y + c.uy * d;
      const t0 = { x: c.x + c.ax * t, y: c.y + c.ay * t }, t1 = { x: c.x + c.bx * t, y: c.y + c.by * t };
      const a0 = Math.atan2(t0.y - cy, t0.x - cx), sw = Math.atan2(t1.y - cy, t1.x - cx) - a0;
      return { r: r, t0: t0, t1: t1, cx: cx, cy: cy, a0: a0, sweep: Math.atan2(Math.sin(sw), Math.cos(sw)) };
    });
  };
  // DT.localPoly with the rounded corners of a polygon form as short straight pieces (hit-testing, snapping onto the
  // line, Combine); steps(r, sweep): the number of pieces per arc (default one per 5°). Anything else: DT.localPoly.
  DT.roundedPoly = function (s, steps) {
    if (!(s.type === 'box' && DT.POLY_KINDS.has(s.kind) && DT.cornerR(s) > 0)) return DT.localPoly(s);
    const out = [];
    for (const A of DT.polyArcs(s)) {
      const n = Math.max(1, steps ? steps(A.r, A.sweep) : Math.ceil(Math.abs(A.sweep) / (Math.PI / 36)));
      for (let i = 0; i <= n; i++) { const a = A.a0 + (A.sweep * i) / n; out.push({ x: A.cx + A.r * Math.cos(a), y: A.cy + A.r * Math.sin(a) }); }
    }
    return out;
  };
  // the four corners of the (rotated) bounding frame in world coordinates
  DT.frame = function (s) {
    if (s.type === 'conv') return DT.convFrame(s); // round 50: the body of a conveyor
    if (s.type === 'call') return DT.callFrame(s); // round 64: the text part of a callout
    const z = DT.size(s), w = z.w / 2, h = z.h / 2;
    return [{ x: -w, y: -h }, { x: w, y: -h }, { x: w, y: h }, { x: -w, y: h }].map(function (p) { return DT.toWorld(s, p); });
  };
  // axis-aligned bounding box in world coordinates
  DT.aabb = function (s) {
    if (s.type === 'poly') return s.pipe ? DT.pipeBox(s) : DT.polyBox(s); // a pipe (round 31): its outline and label
    if (s.type === 'snap') return { x: s.x, y: s.y, w: 0, h: 0 };
    if (s.type === 'conv') return DT.convBox(s); // round 50: its body, motor and label
    if (s.type === 'call') return DT.callBox(s); // round 64: the text, the leader and its tip
    let pts;
    if (s.type === 'line') pts = DT.linePts(s);
    else if (s.type === 'free') pts = s.pts.map(function (p) { return { x: p[0], y: p[1] }; });
    else if (s.type === 'path') pts = [].concat.apply([], s.rings).map(function (p) { return { x: p[0], y: p[1] }; });
    else if (s.type === 'dim') {
      const g = DT.dimGeom(s);
      pts = [{ x: s.x1, y: s.y1 }, { x: s.x2, y: s.y2 }, g.a, g.b].concat(DT.frame(DT.dimLabel(s)));
    } else pts = DT.frame(s);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of pts) {
      x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y);
      x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y);
    }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  };

  function distSeg(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
    let t = l2 ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2 : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
  }
  DT.distSeg = distSeg;
  function inPoly(p, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
    }
    return inside;
  }
  // Is world point p on shape s? tol is the click tolerance in world units.
  // Unfilled shapes without a label can only be clicked on their outline.
  DT.hit = function (s, p, tol) {
    if (s.type === 'snap') return Math.hypot(p.x - s.x, p.y - s.y) <= DT.snapLook().r / DT.view.zoom + tol; // within its drawn mark (round 144: sized in the drawing)
    const sw = (s.strokeWidth || 0) / 2;
    if (s.type === 'line') {
      const q = DT.linePts(s);
      for (let i = 1; i < q.length; i++) if (distSeg(p, q[i - 1], q[i]) <= tol + sw) return true;
      return false;
    }
    if (s.type === 'dim') {
      const g = DT.dimGeom(s), lab = DT.dimLabel(s), q = DT.toLocal(lab, p);
      if (Math.abs(q.x) <= lab.w / 2 + tol && Math.abs(q.y) <= lab.h / 2 + tol) return true;
      return distSeg(p, g.a, g.b) <= tol + sw || distSeg(p, { x: s.x1, y: s.y1 }, g.a) <= tol + sw ||
        distSeg(p, { x: s.x2, y: s.y2 }, g.b) <= tol + sw;
    }
    if (s.type === 'free') {
      const pts = s.pts.map(function (q) { return { x: q[0], y: q[1] }; });
      for (let i = 1; i < pts.length; i++) if (distSeg(p, pts[i - 1], pts[i]) <= tol + sw) return true;
      return !!s.closed && (s.fill !== 'none' || !!DT.hatchOf(s)) && inPoly(p, pts);
    }
    if (s.type === 'path') { // combined shape: outer rings and holes
      let inside = false;
      for (const r of s.rings) {
        const pts = r.map(function (q) { return { x: q[0], y: q[1] }; });
        for (let i = 0; i < pts.length; i++) if (distSeg(p, pts[i], pts[(i + 1) % pts.length]) <= tol + sw) return true;
        if (inPoly(p, pts)) inside = !inside;
      }
      return inside && (s.fill !== 'none' || !!DT.hatchOf(s));
    }
    if (s.pipe) return DT.pipeHit(s, p, tol); // a pipe (round 31): all of it
    if (s.type === 'conv') return DT.convHit(s, p, tol); // a conveyor (round 50): all of it
    if (s.type === 'call') return DT.callHit(s, p, tol); // a callout (round 64): the text part, the leader, the tip
    if (s.type === 'poly') { // free shape: its line, or inside a filled (or labelled) closed one, even-odd
      let inside = false;
      for (const pts of DT.polyFlat(s)) {
        for (let i = 1; i < pts.length; i++) if (distSeg(p, pts[i - 1], pts[i]) <= tol + sw) return true;
        if (s.closed && inPoly(p, pts)) inside = !inside;
      }
      return inside && ((s.fill && s.fill !== 'none') || !!s.text || !!DT.hatchOf(s)); // round 53: a hatched shape inside too
    }
    const l = DT.toLocal(s, p), poly = DT.roundedPoly(s); // a rounded polygon: its rounded line (round 34b)
    if (s.type === 'text' || DT.isPic(s)) { // the whole area can be grabbed
      const z = DT.size(s);
      if (!(Math.abs(l.x) <= z.w / 2 + tol && Math.abs(l.y) <= z.h / 2 + tol)) return false;
      if (!DT.hasClip || !DT.hasClip(s)) return true;
      const q = DT.clipLocal(s); // free crop (round 35): inside its outline, or near it
      if (inPoly(l, q)) return true;
      for (let i = 0; i < q.length; i++) if (distSeg(l, q[i], q[(i + 1) % q.length]) <= tol) return true;
      return false;
    }
    let edge = Infinity;
    for (let i = 0; i < poly.length; i++) edge = Math.min(edge, distSeg(l, poly[i], poly[(i + 1) % poly.length]));
    if (edge <= tol + sw) return true;
    return (s.fill !== 'none' || !!s.text || !!DT.hatchOf(s)) && inPoly(l, poly);
  };

  // ---------- snap points (round 23) ----------
  // { id, type: 'snap', x, y, name } : a point of its own that everything snaps to, for example the entry of a
  // tank grouped with the tank. Drawn on the screen only (render-marks.js), never exported. name: optional, shown beside
  // the mark and in the snap hint.
  // Round 144 (his wish: they belong to the drawing and never grow over it when zooming out): sized in the drawing. The
  // mark (ring and cross, arms included) is SNAP_MARK_REAL mm across in the plant (the ring 3/4 of it), a little narrower
  // than a DN250 pipe (273 mm, his wish: a pipe drawn from it is never smaller than the point); the name's capital is
  // SNAP_NAME_K of the drawing's Auto text (DT.autoTextH, on paper), its letters at most SNAP_NAME_MAX CSS px (the bars'
  // words: close in it stops growing, his wish). Far out the name hides (its letters under SNAP_NAME_MIN CSS px), and a
  // mark under SNAP_RING_MIN px is a dot, at least SNAP_DOT CSS px across (never lost).
  DT.SNAP_MARK_REAL = 200;
  DT.SNAP_NAME_K = 0.5;
  DT.SNAP_NAME_MIN = 9; // the name's font size in CSS px (9 / 11.25 / 13.5 screen px at 100 / 125 / 150 %)
  DT.SNAP_NAME_MAX = 13;
  DT.SNAP_RING_MIN = 10; // the mark's height in CSS px below which it is a dot
  DT.SNAP_DOT = 2;
  DT.SNAP_COLOR = '#c026d3';
  DT.UI_CAP = 0.727; // Inter's capital: this share of the font size (render-marks.js measures it once Inter has loaded)
  // the sizes at a zoom, in CSS px: f = the name's font size, cap = its capital, h = the mark's height, r = the ring's (or the
  // dot's) radius (the clickable mark), dot = drawn as a dot, name = the name is shown
  DT.snapLook = function (zoom) {
    const z = zoom || DT.view.zoom, f = Math.min(DT.SNAP_NAME_MAX, (DT.autoTextH() * DT.SNAP_NAME_K * z) / DT.UI_CAP);
    const h = (DT.SNAP_MARK_REAL / (DT.doc.mmPerUnit || 1)) * z, dot = h < DT.SNAP_RING_MIN;
    return { f: f, cap: f * DT.UI_CAP, h: h, dot: dot, r: dot ? Math.max(DT.SNAP_DOT, h * 0.75) / 2 : (h * 3) / 8, name: f >= DT.SNAP_NAME_MIN };
  };

  // ---------- construction lines (round 19) ----------
  // Endless helper lines like AutoCAD's XLINE: { id, x, y, dx, dy } through the first clicked point
  // (x, y) in the direction (dx, dy) (length 1). Round 19b (his wish): the first point is the line's only
  // snap point of its own, and the X / Y fields move the line by it (the second click only gives the
  // direction; lines from round 19 may still hold it as x2, y2, which is ignored).
  DT.xlineById = function (id) { return (DT.doc.xlines || []).find(function (x) { return x.id === id; }); };
  // Its two turning handles (round 19d, his wish): only while it is selected, one on each side of its
  // point, XLINE_HANDLE screen pixels away (so they can be reached at every zoom). Not snap points;
  // dragging one turns the line around its point, dragging the point moves the line.
  DT.XLINE_HANDLE = 60;
  DT.xlineHandles = function (x) {
    const k = DT.XLINE_HANDLE / DT.view.zoom;
    return [{ x: x.x + x.dx * k, y: x.y + x.dy * k, side: 1 }, { x: x.x - x.dx * k, y: x.y - x.dy * k, side: -1 }];
  };
  // through a towards b (without id)
  DT.makeXline = function (a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy);
    return { x: a.x, y: a.y, dx: dx / l, dy: dy / l };
  };
  // distance of point p from construction line x
  DT.xlineDist = function (x, p) { return Math.abs((p.x - x.x) * x.dy - (p.y - x.y) * x.dx); };
  // the piece of construction line x that crosses rectangle r (world units), as a long segment
  DT.xlineSeg = function (x, r) {
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2, k = Math.hypot(cx - x.x, cy - x.y) + r.w + r.h;
    return [{ x: x.x - x.dx * k, y: x.y - x.dy * k }, { x: x.x + x.dx * k, y: x.y + x.dy * k }];
  };
  // where construction line x crosses segment a-b (b missing: the whole line through a in direction
  // (a.dx, a.dy), another construction line); null if nowhere
  DT.xlineCross = function (x, a, b) {
    const ux = b ? b.x - a.x : a.dx, uy = b ? b.y - a.y : a.dy, den = x.dy * ux - x.dx * uy;
    if (Math.abs(den) < 1e-12 * Math.hypot(ux, uy)) return null; // parallel
    const s = ((x.x - a.x) * x.dy - (x.y - a.y) * x.dx) / den; // along a-b: 0 at a, 1 at b
    if (b && (s < -1e-9 || s > 1 + 1e-9)) return null;
    return { x: a.x + ux * s, y: a.y + uy * s };
  };

  // ---------- coordinates (X to the right, Y up, as in CAD) ----------
  // The zero point of the drawing in world units (world y runs down on the screen, so Y = -(y - origin.y)).
  DT.originOf = function () { return DT.doc.origin || { x: 0, y: 0 }; };
  // world point -> X and Y as world lengths from the zero point (DT.fmt turns them into real units)
  DT.coordOf = function (p) { const o = DT.originOf(); return { x: p.x - o.x, y: o.y - p.y }; };
  // The first plan or picture in an empty drawing puts the zero point at its bottom left corner (s: the
  // new shape, not yet in the drawing). A zero point set by hand in the empty drawing stays.
  DT.firstOrigin = function (s) {
    const o = DT.originOf();
    if (DT.doc.shapes.length || o.x || o.y) return;
    const b = DT.aabb(s);
    DT.doc.origin = { x: b.x, y: b.y + b.h };
  };
  // The point of the selection that the X and Y fields show: the first point of a single line, arrow,
  // bent line or dimension, otherwise the bottom left corner of the frame around all of it.
  DT.refPoint = function (shapes) {
    const s = shapes[0];
    if (shapes.length === 1 && (s.type === 'line' || s.type === 'dim' || s.type === 'conv' || s.type === 'call')) return { x: s.x1, y: s.y1 }; // a conveyor: its start (round 50); a callout: its tip (round 64)
    const b = DT.boundsOf(shapes);
    return b && { x: b.x, y: b.y + b.h };
  };

  // bounding box of several shapes together (null if empty)
  DT.boundsOf = function (shapes) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const s of shapes) {
      const b = DT.aabb(s);
      x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h);
    }
    return x0 === Infinity ? null : { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  };

  // union of everything that is drawn, in world coordinates (null if empty)
  DT.contentBounds = function (shapes) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const add = function (b, pad) {
      x0 = Math.min(x0, b.x - pad); y0 = Math.min(y0, b.y - pad);
      x1 = Math.max(x1, b.x + b.w + pad); y1 = Math.max(y1, b.y + b.h + pad);
    };
    for (const s of shapes) if (s.type !== 'snap') add(DT.aabb(s), s.type === 'plan' ? 0 : 5 + (s.strokeWidth || 0) + DT.shadowPad(s)); // snap points are only on the screen
    if (x0 === Infinity) return null;
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  };
})();
