'use strict';
/*
 * ui-icons-bars.js - the icons of the always visible bars drawn by the icon rule (docs/design/icons.md, "Rule for icons"):
 * the left toolbar, the top bar, the style bar and the Image / PDF bar, each drawn for 100 / 125 / 150 % in screen pixels
 * (one table row per scaling). Straight parts and details on pixel centres or whole pixels; slants at 45 degrees or 2 : 1 /
 * 1 : 3 through pixel centres; rings and bends tuned by measuring (tests/icons/set-k/measure.js); small rounded corners as a
 * one-pixel bevel. Added to ui-icons-px.js's table (pxAdd); ui-icons.js uses them as { px: name }.
 */
(function () {
  const DT = window.DT, U = DT.uiShared, K = U.pxKit;
  const f = K.f, A = K.A, path = K.path, T = K.T;
  const out = function (w, body) { return { w: w, body: body, extra: '' }; };
  const P = function (pts, z) { return 'M' + pts.map(function (p) { return f(p[0]) + ' ' + f(p[1]); }).join('L') + (z ? 'Z' : ''); };
  const crisp = ' stroke-width="1" stroke-linecap="butt" stroke-linejoin="miter"';
  // filled whole-pixel boxes [x, y, w, h]
  const boxes = function (list, cls) {
    return '<g fill="currentColor" stroke="none"' + (cls ? ' class="' + cls + '"' : '') + '>' + list.map(function (r) {
      return '<rect x="' + r[0] + '" y="' + r[1] + '" width="' + r[2] + '" height="' + r[3] + '"/>';
    }).join('') + '</g>';
  };
  const ring = function (cx, cy, r, w, cls) { return '<circle class="' + (cls || 'isoft') + '"' + ' cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + f(r) + '"' + (w ? ' stroke-width="' + w + '"' : '') + '/>'; };
  // a rectangle on half pixels with its corners bevelled by c pixels (a small rounded corner, crisp)
  const bevel = function (x0, y0, x1, y1, c) {
    return 'M' + f(x0 + c) + ' ' + f(y0) + 'H' + f(x1 - c) + 'L' + f(x1) + ' ' + f(y0 + c) + 'V' + f(y1 - c) + 'L' + f(x1 - c) + ' ' + f(y1) +
      'H' + f(x0 + c) + 'L' + f(x0) + ' ' + f(y1 - c) + 'V' + f(y0 + c) + 'Z';
  };
  // a round dot of whole pixels, n x n round cx / cy (a pixel centre for an odd n, a pixel corner for an even one), its corners cut
  const dot = function (cx, cy, n) {
    const x = cx - n / 2, y = cy - n / 2;
    if (n <= 3) return [[x, y, n, n]];
    if (n <= 6) return [[x + 1, y, n - 2, 1], [x, y + 1, n, n - 2], [x + 1, y + n - 1, n - 2, 1]];
    return [[x + 2, y, n - 4, 1], [x + 1, y + 1, n - 2, 1], [x, y + 2, n, n - 4], [x + 1, y + n - 2, n - 2, 1], [x + 2, y + n - 1, n - 4, 1]];
  };

  // ---------- left toolbar (20 px grid) ----------
  // select: an arrow pointer; left edge upright, right edge and notch at 45 degrees, the tail at 2 : 1, every corner on a pixel centre
  const SELECT = [{ x: 5.5, y: 2.5, a: 13, n: 3, t: 2, h: 11.5 }, { x: 6.5, y: 3.5, a: 16, n: 4, t: 3, h: 14.5 }, { x: 7.5, y: 3.5, a: 19, n: 5, t: 3, h: 16.5 }];
  function select(d, p) {
    p = T(SELECT, d, p);
    const p1 = [p.x, p.y + p.a], p2 = [p.x + p.n, p.y + p.a - p.n], p3 = [p2[0] + p.t, p2[1] + 2 * p.t], p4 = [p3[0] + 2, p3[1] - 1];
    const p5 = [p4[0] - (p4[1] - p.h) / 2, p.h], p6 = [p.x + p.h - p.y, p.h];
    return out(1, path(P([[p.x, p.y], p1, p2, p3, p4, p5, p6], true)));
  }
  // dimension: two extension lines, the dimension line, open 45 degree heads
  const DIM = [{ x0: 2.5, x1: 17.5, y: 10.5, h: 5, k: 3 }, { x0: 3.5, x1: 21.5, y: 13.5, h: 6, k: 4 }, { x0: 3.5, x1: 26.5, y: 15.5, h: 7, k: 5 }];
  function dim(d, p) {
    p = T(DIM, d, p);
    const y = p.y, k = p.k;
    return out(1, path('M' + p.x0 + ' ' + (y - p.h) + 'V' + (y + p.h) + 'M' + p.x1 + ' ' + (y - p.h) + 'V' + (y + p.h) + 'M' + p.x0 + ' ' + y + 'H' + p.x1 +
      P([[p.x0 + k, y - k], [p.x0, y], [p.x0 + k, y + k]]) + P([[p.x1 - k, y - k], [p.x1, y], [p.x1 - k, y + k]])));
  }
  // belt conveyor: the belt, a drum near each end, an arrowhead of whole pixels (45 degree steps)
  const CONV = [{ x0: 2.5, x1: 17.5, y0: 6.5, y1: 13.5, dr: 3, head: [[9, 8, 4], [10, 9, 2]] },
    { x0: 3.5, x1: 21.5, y0: 8.5, y1: 16.5, dr: 4, head: [[11, 10, 5], [12, 11, 3], [13, 12, 1]] },
    { x0: 3.5, x1: 26.5, y0: 9.5, y1: 20.5, dr: 5, head: [[14, 12, 6], [15, 13, 4], [16, 14, 2]] }];
  function conv(d, p) {
    p = T(CONV, d, p);
    const a = p.x0 + p.dr, b = p.x1 - p.dr;
    return out(1, path('M' + p.x0 + ' ' + p.y0 + 'H' + p.x1 + 'V' + p.y1 + 'H' + p.x0 + 'Z', crisp) +
      path('M' + a + ' ' + (p.y0 - 1.5) + 'V' + (p.y1 + 1.5) + 'M' + b + ' ' + (p.y0 - 1.5) + 'V' + (p.y1 + 1.5), crisp) +
      boxes(p.head.map(function (c) { return [c[0], c[1], 1, c[2]]; })));
  }
  // screw conveyor: the trough, three flights at 1 : 3 (through pixel centres), the shaft, the motor ring
  const SCREW = [{ x0: 7.5, x1: 18.5, y0: 6.5, y1: 13.5, fb: [15.5, 12.5, 9.5], mx: 3, my: 10, r: 2.7, sh: [6, 9, 1.5, 2], w: 1.05 },
    { x0: 9.5, x1: 23.5, y0: 8.5, y1: 16.5, fb: [19.5, 15.5, 11.5], mx: 4.5, my: 12.5, r: 3, sh: [8, 11, 1.5, 3], w: 1.05 },
    { x0: 11.5, x1: 27.5, y0: 10.5, y1: 20.5, fb: [22.5, 18.5, 14.5], mx: 5.5, my: 15.5, r: 4.2, sh: [10, 14, 1.5, 3], w: 1.05 }];
  function screw(d, p) {
    p = T(SCREW, d, p);
    const h = p.y1 - p.y0;
    return out(1, path('M' + p.x0 + ' ' + p.y0 + 'H' + p.x1 + 'V' + p.y1 + 'H' + p.x0 + 'Z', crisp) +
      path(p.fb.map(function (x) { return P([[x, p.y1], [x + h / 3, p.y0]]); }).join(''), K.SOFT) + boxes([p.sh]) + ring(p.mx, p.my, p.r, p.w));
  }
  // height mark, section: an open triangle (sides 2 : 1 through pixel centres) on a level line, a plus beyond its corner and
  // raised above it (round 122, the DIN look): one free pixel to the triangle each way
  const HSEC = [{ cx: 7.5, ty: 8.5, dx: 4, lx: [2, 18], ly: 16.5, px: 15.5, py: 4.5, a: 2.5 },
    { cx: 9.5, ty: 11.5, dx: 5, lx: [2, 23], ly: 21.5, px: 19.5, py: 6.5, a: 3.5 },
    { cx: 11.5, ty: 12.5, dx: 6, lx: [3, 27], ly: 24.5, px: 22.5, py: 7.5, a: 3.5 }];
  const plus = function (p) { return path('M' + p.px + ' ' + (p.py - p.a) + 'V' + (p.py + p.a) + 'M' + (p.px - p.a) + ' ' + p.py + 'H' + (p.px + p.a), crisp); };
  function hsec(d, p) {
    p = T(HSEC, d, p);
    return out(1, path('M' + p.lx[0] + ' ' + p.ly + 'H' + p.lx[1], crisp) + plus(p) +
      '<path class="ifill" d="' + P([[p.cx - p.dx, p.ty], [p.cx + p.dx, p.ty], [p.cx, p.ty + 2 * p.dx]], true) + '"/>');
  }
  // height mark, top view: a target (a ring, two opposite quarters filled, their straight edges on whole pixels), a plus
  const HTOP = [{ cx: 7, cy: 10, r: 5.4, w: 1, px: 15.5, py: 10.5, a: 2.5 }, { cx: 9, cy: 13, r: 6.6, w: 1.05, px: 19.5, py: 13.5, a: 3.5 },
    { cx: 10, cy: 15, r: 8.5, w: 1.05, px: 23.5, py: 15.5, a: 3.5 }];
  function htop(d, p) {
    p = T(HTOP, d, p);
    const c = p.cx, m = p.cy, r = p.r;
    const q = 'M' + c + ' ' + m + 'V' + f(m - r) + A(r, r, 0, 1, c + r, m) + 'Z' + 'M' + c + ' ' + m + 'V' + f(m + r) + A(r, r, 0, 1, c - r, m) + 'Z';
    return out(1, ring(c, m, r, p.w) + '<path d="' + q + '" fill="currentColor" stroke="none"/>' + plus(p));
  }
  // construction line: a red line at 3 : 4 (through a pixel centre every 4 px), a round dot of whole pixels on it
  const XLINE = [{ a: [1.5, 16.5], b: [17.5, 4.5], dot: [5, 14], n: 4 }, { a: [2.5, 19.5], b: [22.5, 4.5], dot: [10.5, 13.5], n: 5 },
    { a: [2.5, 23.5], b: [26.5, 5.5], dot: [11, 17], n: 6 }];
  function xline(d, p) {
    p = T(XLINE, d, p);
    return out(1, path(P([p.a, p.b]), ' class="ired"') + boxes(dot(p.dot[0], p.dot[1], p.n)));
  }

  // ---------- top bar (16 px grid) ----------
  // grid: three equal cells each way at every scaling
  const GRID = [{ o: 1.5, n: 3 }, { o: 2.5, n: 4 }, { o: 2.5, n: 5 }];
  function grid(d, p) {
    p = T(GRID, d, p);
    const e = p.o + 3 * (p.n + 1);
    let dd = '';
    for (let k = 0; k < 4; k++) { const v = p.o + k * (p.n + 1); dd += 'M' + p.o + ' ' + v + 'H' + e + 'M' + v + ' ' + p.o + 'V' + e; }
    return out(1, path(dd, crisp));
  }
  // zero point: an even ring round a pixel centre, crisp arms up to it
  const ORIGIN = [{ c: 8.5, r: 3.35, w: 1.1, a: [1, 5] }, { c: 10.5, r: 4.2, w: 1.05, a: [1, 6] }, { c: 12.5, r: 5.2, w: 1.05, a: [1, 7] }];
  function origin(d, p) {
    p = T(ORIGIN, d, p);
    const c = p.c, S = 2 * c;
    return out(1, ring(c, c, p.r, p.w) + path('M' + c + ' ' + p.a[0] + 'V' + p.a[1] + 'M' + c + ' ' + (S - p.a[1]) + 'V' + (S - p.a[0]) +
      'M' + p.a[0] + ' ' + c + 'H' + p.a[1] + 'M' + (S - p.a[1]) + ' ' + c + 'H' + (S - p.a[0]), crisp));
  }
  // settings: a gear of eight teeth round a hole; the upright and level teeth on pixel centres, the diagonal ones at 45 degrees
  // through pixel centres (sides k / sqrt 2 from the axis, tip m / sqrt 2 out), the body arcs between them tuned by measuring
  const GEAR = [{ c: 8.5, w: 1, tip: 7, k: 2, m: 10, rb: 5, h: 2.1, lw: 1 }, { c: 10, w: 1.5, tip: 8.5, k: 3, m: 12, rb: 6.1, h: 2.8, lw: 1 },
    { c: 12.5, w: 2, tip: 11, k: 3, m: 15, rb: 7.6, h: 3.1, lw: 1 }];
  function gear(d, p) {
    p = T(GEAR, d, p);
    const c = p.c, pt = function (a, t, s) { const u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]]; return [c + u[0] * t + v[0] * s, c + u[1] * t + v[1] * s]; };
    let dd = '';
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, o = i % 2 ? p.k / Math.SQRT2 : p.w, t = i % 2 ? p.m / Math.SQRT2 : p.tip, b = Math.sqrt(p.rb * p.rb - o * o);
      const q = [pt(a, b, -o), pt(a, t, -o), pt(a, t, o), pt(a, b, o)];
      dd += (i ? A(p.rb, p.rb, 0, 1, q[0][0], q[0][1]) : 'M' + f(q[0][0]) + ' ' + f(q[0][1])) + q.slice(1).map(function (x) { return 'L' + f(x[0]) + ' ' + f(x[1]); }).join('');
    }
    const e = pt(0, Math.sqrt(p.rb * p.rb - p.w * p.w), -p.w);
    dd += A(p.rb, p.rb, 0, 1, e[0], e[1]) + 'Z';
    return out(p.lw, path(dd, ' stroke-linejoin="miter"') + ring(c, c, p.h));
  }

  // ---------- style bar (16 px grid; the field icons 13 px) ----------
  // the Style switch's samples on whole pixels, as thick as each other: solid; dashed, three dashes at every scaling, starting and
  // ending with a dash; dotted, four square dots
  const SAMPLE = [{ y: 7, t: 2, solid: [1, 14], dash: [0, 6, 12, 4], dot: [1, 4, 2, 2] }, { y: 9, t: 2, solid: [1, 18], dash: [0, 7, 14, 5], dot: [1, 5, 2, 3] },
    { y: 10, t: 3, solid: [1, 21], dash: [0, 9, 18, 6], dot: [1, 6, 3, 3] }];
  function sample(kind) {
    return function (d, p) {
      p = T(SAMPLE, d, p);
      const v = p[kind], list = [];
      if (kind === 'solid') list.push([v[0], p.y, v[1], p.t]);
      if (kind === 'dash') for (let i = 0; i < 3; i++) list.push([v[i], p.y, v[3], p.t]);
      if (kind === 'dot') for (let i = 0; i < 4; i++) list.push([v[0] + i * v[1], p.y, v[2], p.t]);
      return out(1, boxes(list));
    };
  }
  // text colour: an A with legs at 2 : 1 through pixel centres over the bar of the text colour (tcBar, css)
  const TEXTA = [{ ax: 8, dx: 4.5, cy: 7.5, bar: [2.5, 12.5, 13.5, 15.5] }, { ax: 10, dx: 5.5, cy: 9.5, bar: [3.5, 14.5, 16.5, 18.5] },
    { ax: 12, dx: 6.5, cy: 10.5, bar: [3.5, 16.5, 20.5, 21.5] }];
  function textA(d, p) {
    p = T(TEXTA, d, p);
    const y0 = 1.5, h = (p.cy - y0) / 2, b = p.bar;
    return out(1, path(P([[p.ax - p.dx, y0 + 2 * p.dx], [p.ax, y0], [p.ax + p.dx, y0 + 2 * p.dx]]) + 'M' + f(p.ax - h) + ' ' + p.cy + 'H' + f(p.ax + h)) +
      '<path class="tcBar" d="M' + b[0] + ' ' + b[1] + 'H' + b[2] + 'V' + b[3] + 'H' + b[0] + 'Z"' + crisp + '/>');
  }
  // Copy style: a flat brush; the handle's top bevelled, the bristles with two 45 degree notches (three tufts)
  const BRUSH = [{ hx: [6.5, 9.5], hy: 1.5, bx: [3.5, 12.5], by: [6.5, 9.5], sy: 14.5, n: 2 }, { hx: [8.5, 11.5], hy: 1.5, bx: [4.5, 15.5], by: [7.5, 11.5], sy: 17.5, n: 2 },
    { hx: [9.5, 14.5], hy: 1.5, bx: [5.5, 18.5], by: [8.5, 13.5], sy: 20.5, n: 3 }];
  function brush(d, p) {
    p = T(BRUSH, d, p);
    const h = p.hx, b = p.bx, y = p.by, n = p.n;
    return out(1, '<path class="ifill" d="M' + h[0] + ' ' + y[0] + 'V' + (p.hy + 1) + 'L' + (h[0] + 1) + ' ' + p.hy + 'H' + (h[1] - 1) + 'L' + h[1] + ' ' + (p.hy + 1) + 'V' + y[0] + 'Z"/>' +
      '<path class="ifill" d="M' + b[0] + ' ' + y[0] + 'H' + b[1] + 'V' + y[1] + 'H' + b[0] + 'Z"/>' +
      '<path class="itone" d="' + P([[b[0], y[1]], [b[1], y[1]], [b[1], p.sy], [b[1] - n, p.sy - n], [b[1] - 2 * n, p.sy], [b[0] + 2 * n, p.sy], [b[0] + n, p.sy - n], [b[0], p.sy]], true) + '"/>');
  }
  // Lock: a padlock; the body crisp with bevelled corners, the shackle a half round on legs softened evenly (mirrored)
  const LOCK = [{ b: [3.5, 7.5, 12.5, 14.5], c: 8, xo: 5.7, top: 2.5, w: 1.05 }, { b: [4.5, 9.5, 15.5, 18.5], c: 10, xo: 7.5, top: 3.5, w: 1.05 },
    { b: [5.5, 11.5, 18.5, 22.5], c: 12, xo: 8.5, top: 3.5, w: 1.05 }];
  function lock(d, p) {
    p = T(LOCK, d, p);
    const r = p.c - p.xo, yc = p.top + r, b = p.b;
    return out(1, path(bevel(b[0], b[1], b[2], b[3], 1), crisp) +
      path('M' + f(p.xo) + ' ' + b[1] + 'V' + f(yc) + A(r, r, 0, 1, 2 * p.c - p.xo, yc) + 'V' + b[1], ' stroke-width="' + p.w + '" stroke-linecap="butt"' + K.SOFT));
  }
  // keep proportions: a chain link of two halves (45 degree legs, a half round each) and the bar between them
  // (at 125 / 150 % r times the square root of 2 a whole number: the legs at 45 degrees through pixel centres, round 121)
  const LINK = [{ c: 8, r: 2, u0: 2.12, u1: 3.8, bar: 2.12, w: 1.05 }, { c: 10, r: 3 / Math.SQRT2, u0: 2.4, u1: 4.4, bar: 2.12, w: 1.05 },
    { c: 12, r: 4 / Math.SQRT2, u0: 3.3, u1: 5, bar: 3.54, w: 1.05 }];
  function link(d, p) {
    p = T(LINK, d, p);
    const s = Math.SQRT1_2, Q = function (u, v) { return [p.c + (u + v) * s, p.c + (v - u) * s]; }, r = p.r;
    const half = function (k) { const e = Q(k * p.u1, k * r); return P([Q(k * p.u0, -k * r), Q(k * p.u1, -k * r)]) + A(r, r, 0, 1, e[0], e[1]) + 'L' + P([Q(k * p.u0, k * r)]).slice(1); };
    return out(1, path(half(1) + half(-1), ' stroke-width="' + p.w + '"' + K.SOFT) + path(P([Q(-p.bar, 0), Q(p.bar, 0)])));
  }
  // angle (13 px field icon): a base, an arm at 45 degrees through pixel centres, an even arc between them
  const ANGLE = [{ x: 1.5, y: 10.5, l: 10, a: 8, r: 5.4, w: 1.05 }, { x: 1.5, y: 13.5, l: 13, a: 10, r: 6.6, w: 1.05 }, { x: 1.5, y: 15.5, l: 15, a: 12, r: 7.5, w: 1.05 }];
  function angle(d, p) {
    p = T(ANGLE, d, p);
    const q = p.r * Math.SQRT1_2;
    return out(1, path('M' + p.x + ' ' + p.y + 'H' + (p.x + p.l) + 'M' + p.x + ' ' + p.y + 'L' + (p.x + p.a) + ' ' + (p.y - p.a)) +
      path('M' + f(p.x + p.r) + ' ' + p.y + A(p.r, p.r, 0, 0, p.x + q, p.y - q), ' stroke-width="' + p.w + '" stroke-linecap="butt"' + K.SOFT));
  }
  // corner radius (13 px field icon): a corner rounded by r; both straights softened by the same amount
  const RADIUS = [{ x: 2.6, r: 4, e: 11.5, w: 1.05 }, { x: 3.5, r: 5, e: 14.5, w: 1.05 }, { x: 3.5, r: 6, e: 17.5, w: 1.05 }];
  function radius(d, p) {
    p = T(RADIUS, d, p);
    const arc = 'M' + f(p.x) + ' ' + f(p.x + p.r) + A(p.r, p.r, 0, 1, p.x + p.r, p.x);
    // straights on pixel centres (125 / 150 %) are crisp lines in the crisp tone, the bend a soft line (round 119: drawn as
    // one soft line, the straights came out darker than the bend)
    if (Math.abs(p.x % 1 - 0.5) < 0.01) return out(p.w, path('M' + f(p.x) + ' ' + p.e + 'V' + f(p.x + p.r) + 'M' + f(p.x + p.r) + ' ' + f(p.x) + 'H' + p.e, crisp) + path(arc, ' stroke-linecap="butt"' + K.SOFT));
    return out(p.w, path('M' + f(p.x) + ' ' + p.e + 'V' + f(p.x + p.r) + A(p.r, p.r, 0, 1, p.x + p.r, p.x) + 'H' + p.e, K.SOFT));
  }
  // mirror: the dashed axis (whole pixels), the shape (grey) and its image (outline), right triangles with 2 : 1 sides
  const MIRROR = [{ a: 7.5, e: 2, top: 4.5, h: 8, ax: [[2, 3], [7, 3], [12, 3]] }, { a: 10.5, e: 3, top: 4.5, h: 10, ax: [[3, 3], [8, 3], [13, 3]] },
    { a: 12.5, e: 3, top: 5.5, h: 12, ax: [[2, 5], [9, 5], [16, 5]] }];
  function mirror(d, p, vert) {
    p = T(MIRROR, d, p);
    const t = function (x, y) { return vert ? [y, x] : [x, y]; }, a = p.a, y0 = p.top, y1 = p.top + p.h, l = a - p.e, r = a + p.e, k = p.h / 2;
    return out(1, boxes(p.ax.map(function (s) { return vert ? [s[0], a - 0.5, s[1], 1] : [a - 0.5, s[0], 1, s[1]]; })) +
      '<path class="itone" d="' + P([t(l, y0), t(l, y1), t(l - k, y1)], true) + '"/>' + path(P([t(r, y0), t(r, y1), t(r + k, y1)], true)));
  }
  // group: a dashed frame of whole pixels (a corner piece at each corner), a square and a ring inside
  const GROUP = [{ s: [2, 2, 2], q: [4.5, 8.5], rc: 10.5, r: 2.2, w: 1.05 }, { s: [3, 3, 2], q: [5.5, 10.5], rc: 13.5, r: 2.9, w: 1.05 },
    { s: [3, 3, 3], q: [6.5, 12.5], rc: 16.5, r: 3.3, w: 1.05 }];
  function frame(c, dsh, g, L) { // the pieces along a side of L px: a corner, dashes, a corner
    const out = [[0, c]];
    for (let x = c + g; x + dsh <= L - c - g; x += dsh + g) out.push([x, dsh]);
    out.push([L - c, c]);
    return out;
  }
  function group(d, p) {
    p = T(GROUP, d, p);
    const c = p.s[0], L = 2 * c + 2 * p.s[1] + 3 * p.s[2], pcs = frame(c, p.s[1], p.s[2], L), list = [];
    pcs.forEach(function (s) { list.push([1 + s[0], 1, s[1], 1], [1 + s[0], L, s[1], 1], [1, 1 + s[0], 1, s[1]], [L, 1 + s[0], 1, s[1]]); });
    return out(1, boxes(list) + path('M' + p.q[0] + ' ' + p.q[0] + 'H' + p.q[1] + 'V' + p.q[1] + 'H' + p.q[0] + 'Z', crisp) + ring(p.rc, p.rc, p.r, p.w));
  }
  // ungroup: a square, a ring, two dashed corner brackets of whole pixels (point mirrored)
  const UNGROUP = [{ S: 16, q: [1.5, 6.5], rc: 11.5, r: 2.9, arm: [2, 1, 3], x0: 9, w: 1.05 }, { S: 20, q: [1.5, 7.5], rc: 15, r: 3.6, arm: [3, 1, 4], x0: 11, w: 1.05 },
    { S: 24, q: [1.5, 9.5], rc: 18.5, r: 4.2, arm: [3, 2, 4], x0: 14, w: 1.05 }];
  function ungroup(d, p) {
    p = T(UNGROUP, d, p);
    const S = p.S, dl = p.arm[0], g = p.arm[1], c = p.arm[2], x1 = p.x0 + dl + g + c;
    const tr = [[p.x0, 1, dl, 1], [x1 - c, 1, c, 1], [x1 - 1, 1, 1, c], [x1 - 1, 1 + c + g, 1, dl]];
    const bl = tr.map(function (r) { return [S - r[0] - r[2], S - r[1] - r[3], r[2], r[3]]; });
    return out(1, boxes(tr.concat(bl)) + path('M' + p.q[0] + ' ' + p.q[0] + 'H' + p.q[1] + 'V' + p.q[1] + 'H' + p.q[0] + 'Z', crisp) + ring(p.rc, p.rc, p.r, p.w));
  }
  // resize: the small square, the dashed big one (whole pixels, a corner piece at each corner), a 45 degree arrow
  const REALSIZE = [{ L: 14, s: [2, 2, 1], q: [1.5, 7.5, 8.5, 14.5], k: 5, h: 3 }, { L: 18, s: [3, 3, 2], q: [1.5, 8.5, 11.5, 18.5], k: 7, h: 4 },
    { L: 22, s: [4, 4, 2], q: [1.5, 10.5, 13.5, 22.5], k: 8, h: 4 }];
  function realsize(d, p) {
    p = T(REALSIZE, d, p);
    const L = p.L, pcs = frame(p.s[0], p.s[1], p.s[2], L), list = [], q = p.q, n = pcs.length;
    pcs.forEach(function (s, i) {
      list.push([1 + s[0], 1, s[1], 1], [L, 1 + s[0], 1, s[1]]);
      if (i < 2) list.push([1, 1 + s[0], 1, s[1]]);
      if (i >= n - 2) list.push([1 + s[0], L, s[1], 1]);
    });
    const tx = q[1] + p.k, ty = q[2] - p.k;
    return out(1, boxes(list) + path('M' + q[0] + ' ' + q[2] + 'H' + q[1] + 'V' + q[3] + 'H' + q[0] + 'Z', crisp) +
      path(P([[q[1], q[2]], [tx, ty]]) + P([[tx - p.h, ty], [tx, ty], [tx, ty + p.h]])));
  }

  // ---------- Image / PDF bar (16 px grid) ----------
  // crop, free shape: a closed outline of 45 degree and 2 : 1 sides through pixel centres, a square dot on its first point
  const FREECROP = [{ p: [[2.5, 7.5], [6.5, 3.5], [12.5, 6.5], [12.5, 9.5], [8.5, 13.5], [4.5, 11.5]], n: 3 },
    { p: [[2.5, 9.5], [7.5, 4.5], [15.5, 8.5], [15.5, 11.5], [10.5, 16.5], [4.5, 13.5]], n: 5 },
    { p: [[2.5, 10.5], [8.5, 4.5], [18.5, 9.5], [18.5, 12.5], [12.5, 18.5], [4.5, 14.5]], n: 5 }];
  function freecrop(d, p) {
    p = T(FREECROP, d, p);
    const dt = p.n === 5 && d < 1.4 ? dot(p.p[0][0], p.p[0][1], 5) : [[p.p[0][0] - p.n / 2, p.p[0][1] - p.n / 2, p.n, p.n]];
    return out(1, path(P(p.p, true)) + boxes(dt));
  }
  // cut out: scissors, two even rings and two blades at 45 degrees through pixel centres (x + y = k), crossing in the middle
  const BGCUT = [{ S: 16, cx: 4.5, cy: 12.5, r: 2.3, k: 16, y0: 10.5, y1: 2.5, w: 1.05 }, { S: 20, cx: 5.5, cy: 15.5, r: 2.9, k: 20, y0: 13, y1: 2.5, w: 1.05 },
    { S: 24, cx: 6.5, cy: 18.5, r: 3.8, k: 24, y0: 15.5, y1: 2.5, w: 1.05 }];
  function bgcut(d, p) {
    p = T(BGCUT, d, p);
    const S = p.S, a = [p.k - p.y0, p.y0], b = [p.k - p.y1, p.y1];
    return out(1, ring(p.cx, p.cy, p.r, p.w) + ring(S - p.cx, p.cy, p.r, p.w) + path(P([a, b]) + P([[S - a[0], a[1]], [S - b[0], b[1]]])));
  }
  // lines (the colours of a picture's lines): a line drawing, its pieces at 1 : 2 through pixel centres
  const LINES = [{ x: 1.5, y: 12.5, s: [[3, -6], [2, 4], [4, -8], [4, 8]] }, { x: 1.5, y: 14.5, s: [[4, -8], [3, 6], [5, -10], [5, 10]] },
    { x: 1.5, y: 17.5, s: [[5, -10], [3, 6], [6, -12], [6, 12]] }];
  function lines(d, p) {
    p = T(LINES, d, p);
    const pts = [[p.x, p.y]];
    p.s.forEach(function (v) { const l = pts[pts.length - 1]; pts.push([l[0] + v[0], l[1] + v[1]]); });
    return out(1, path(P(pts)));
  }
  // background: a frame with bevelled corners and a checkerboard of whole pixels (see-through)
  const BG = [{ e: 14.5, cell: 4 }, { e: 17.5, cell: 5 }, { e: 20.5, cell: 6 }];
  function bg(d, p) {
    p = T(BG, d, p);
    const c = p.cell, cells = [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]].map(function (k) { return [2 + k[0] * c, 2 + k[1] * c, c, c]; });
    return out(1, path(bevel(1.5, 1.5, p.e, p.e, 1), crisp) + boxes(cells));
  }
  // fill: a square with bevelled corners, its inside the fill colour (--fsq on the button, css .fsq)
  const FILLSQ = [{ a: 2.5, b: 13.5, c: 1 }, { a: 2.5, b: 16.5, c: 2 }, { a: 3.5, b: 20.5, c: 2 }];
  function fillsq(d, p) { p = T(FILLSQ, d, p); return out(1, '<path class="fsq" d="' + bevel(p.a, p.a, p.b, p.b, p.c) + '"' + crisp + '/>'); }

  // the plain 100 % drawings, used above 150 % only (ui-icons-px.js PLAIN): the straight walls next to a bend on pixel centres
  K.plain('lock', { xo: 5.5 }); K.plain('radius', { x: 2.5 });
  // the helpers for ui-icons-menus.js
  Object.assign(K, { P: P, crisp: crisp, boxes: boxes, ring: ring, bevel: bevel, dot: dot, frame: frame });
  U.pxAdd({ select: [select, 20], dim: [dim, 20], conv: [conv, 20], screw: [screw, 20], hsec: [hsec, 20], htop: [htop, 20], xline: [xline, 20],
    grid: [grid, 16], origin: [origin, 16], gear: [gear, 16], dash: [sample('dash'), 16], solid: [sample('solid'), 16], dot: [sample('dot'), 16], textA: [textA, 16], brush: [brush, 16], lock: [lock, 16],
    link: [link, 16], mirrorH: [function (d, p) { return mirror(d, p, false); }, 16], mirrorV: [function (d, p) { return mirror(d, p, true); }, 16],
    group: [group, 16], ungroup: [ungroup, 16], realsize: [realsize, 16], freecrop: [freecrop, 16], bgcut: [bgcut, 16], bg: [bg, 16],
    fillsq: [fillsq, 16], lines: [lines, 16], angle: [angle, 13], radius: [radius, 13] });
})();
