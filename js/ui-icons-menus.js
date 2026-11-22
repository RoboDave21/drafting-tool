'use strict';
/*
 * ui-icons-menus.js - the icons of menus, panels and dialogs drawn by the icon rule (docs/design/icons.md, "Rule for icons"),
 * each for 100 / 125 / 150 % in screen pixels (one table row per scaling), added to ui-icons-px.js's table (pxAdd).
 * The smaller twins of toolbar icons (circle, oval, rounded rectangle, cloud, snap point, screw conveyor, construction line
 * on the 16 px grid) are the very same drawings as the toolbar's with their own values (twin). Straight parts that are not
 * placed by hand follow the grid as every icon's (axisMap: half numbers on pixel centres); rings and bends tuned by
 * measuring (tests/icons/set-k/measure.js); dots, arrowheads and dashes of whole pixels or 45 degree edges through pixel
 * corners; a small rounded corner a one-pixel bevel. ui-icons.js and the panels use them as { px: name }.
 */
(function () {
  const DT = window.DT, U = DT.uiShared, K = U.pxKit;
  const f = K.f, A = K.A, path = K.path, T = K.T, lvl = K.lvl, P = K.P, boxes = K.boxes, ring = K.ring, bevel = K.bevel, dot = K.dot, frame = K.frame, crisp = K.crisp;
  const out = function (w, body) { return { w: w, body: body, extra: '' }; };
  // the grid of an icon of S CSS px at scaling d (whole numbers to pixel edges, half numbers to pixel centres)
  const grid = function (S, d) { const m = K.axisMap(S, d); return function (v) { return f(m(v)); }; };
  // the same drawing as a toolbar icon, with the values of its smaller twin
  const twin = function (id, tab) { return function (d, p) { return K.fn(id)(d, T(tab, d, p)); }; };
  // a filled polygon without a line (arrowheads: a straight base on whole pixels, 45 degree sides through pixel corners)
  const fillP = function (pts, extra) { return '<path d="' + P(pts, true) + '" fill="currentColor" stroke="none"' + (extra || '') + '/>'; };
  // a square of whole pixels from pixel x0 / y0, L pixels a side, dashed: a corner piece, dashes, a corner piece (s: corner, dash, gap)
  function dashSq(x0, y0, L, s) {
    const list = [];
    frame(s[0], s[1], s[2], L).forEach(function (q) {
      list.push([x0 + q[0], y0, q[1], 1], [x0 + q[0], y0 + L - 1, q[1], 1], [x0, y0 + q[0], 1, q[1]], [x0 + L - 1, y0 + q[0], 1, q[1]]);
    });
    return list;
  }
  // a filled box of whole pixels with its corners cut by one pixel
  const cutBox = function (x0, y0, x1, y1) { return [[x0 + 1, y0, x1 - x0 - 2, 1], [x0, y0 + 1, x1 - x0, y1 - y0 - 2], [x0 + 1, y1 - 1, x1 - x0 - 2, 1]]; };

  // ---------- twins of toolbar icons (16 px grid; at 125 % the 20 screen px of the toolbar's 100 % drawing) ----------
  const CIRCLE16 = [{ m: 8, r: 5.35, w: 1.05 }, { m: 10, r: 6.6, w: 1 }, { m: 12.5, r: 8.35, w: 1.05 }];
  const OVAL16 = [{ m: 8, rx: 6.35, ry: 4.35, w: 1.05 }, { m: 10, rx: 7.6, ry: 5.4, w: 1.05 }, { m: 12, rx: 9.4, ry: 6.4, w: 1.05 }];
  const ROUND16 = [{ S: 16, x0: 2.75, y0: 4.75, r: 3.2, w: 1.05 }, { S: 20, x0: 3.5, y0: 5.5, r: 3.5, w: 1.05 }, { S: 24, x0: 4.5, y0: 6.5, r: 3.8, w: 1.05 }];
  const CLOUD16 = [{ hw: 4.6, hh: 3, nx: 3, ny: 2, th: 200, w: 1.05, cx: 8, cy: 8 }, { hw: 6, hh: 4.1, nx: 3, ny: 2, th: 200, w: 1.05, cx: 10, cy: 10 },
    { hw: 7, hh: 4.8, nx: 3, ny: 2, th: 200, w: 1.05, cx: 12, cy: 12 }];
  // the bump tiles of the cloud panel: the same cloud with smaller and larger bumps
  const BUMPS = [{ hw: 5.3, hh: 3.6, nx: 5, ny: 3, th: 200, w: 1.05, cx: 8, cy: 8 }, { hw: 6.5, hh: 4.6, nx: 5, ny: 3, th: 200, w: 1.05, cx: 10, cy: 10 },
    { hw: 8.3, hh: 5.3, nx: 5, ny: 3, th: 200, w: 1.05, cx: 12, cy: 12 }];
  const BUMPL = [{ hw: 4, hh: 2.5, nx: 2, ny: 1, th: 200, w: 1.05, cx: 8, cy: 8 }, { hw: 5, hh: 3, nx: 2, ny: 1, th: 200, w: 1.05, cx: 10, cy: 10 },
    { hw: 6, hh: 3.6, nx: 2, ny: 1, th: 200, w: 1.05, cx: 12, cy: 12 }];
  const SNAP16 = [{ m: 10.5, n: 5.5, r: 2.95, w: 1.1, a: 1.5, b: 14.5, g: 1, arm: 4 }, { m: 13.5, n: 7.5, r: 3.35, w: 1.1, a: 2.5, b: 18.5, g: 1.3, arm: 5 },
    { m: 16.5, n: 8.5, r: 3.8, w: 1.05, a: 1.5, b: 21.5, g: 1.5, arm: 6 }];
  const SCREW16 = [{ x0: 6.5, x1: 14.5, y0: 5.5, y1: 10.5, fb: [11.5, 9.5, 7.5], mx: 3, my: 8, r: 2.3, sh: [5, 7, 1.5, 2], w: 1.05 },
    { x0: 7.5, x1: 18.5, y0: 6.5, y1: 13.5, fb: [15.5, 12.5, 9.5], mx: 3, my: 10, r: 2.7, sh: [6, 9, 1.5, 2], w: 1.05 },
    { x0: 9.5, x1: 22.5, y0: 8.5, y1: 15.5, fb: [18.5, 15.5, 12.5], mx: 4.5, my: 12, r: 2.8, sh: [8, 11, 1.5, 2], w: 1.05 }];
  const XLINE16 = [{ a: [1.5, 13.5], b: [13.5, 4.5], dot: [6, 10], n: 4 }, { a: [1.5, 16.5], b: [17.5, 4.5], dot: [5, 14], n: 4 },
    { a: [1.5, 19.5], b: [21.5, 4.5], dot: [5.5, 16.5], n: 5 }];

  // ---------- Combine (16 px grid in a 20 px row): what is taken away dashed, whole pixels with a corner piece at each corner ----------
  const DASH = [[2, 2, 1], [2, 3, 1], [3, 4, 1]];
  const sq = function (g, a) { return Math.floor(g(a)); }; // the pixel a line on grid number a lies on
  const tone = function (g, pts) { return '<path class="itone" d="' + P(pts.map(function (q) { return [g(q[0]), g(q[1])]; }), true) + '"' + crisp + '/>'; };
  function minus(d) {
    const g = grid(16, d), x0 = sq(g, 6.5), L = sq(g, 13.5) - x0 + 1;
    return out(1, tone(g, [[2.5, 2.5], [9.5, 2.5], [9.5, 6.5], [6.5, 6.5], [6.5, 9.5], [2.5, 9.5]]) + boxes(dashSq(x0, x0, L, DASH[lvl(d)])));
  }
  function intersect(d) {
    const g = grid(16, d), a = sq(g, 2.5), b = sq(g, 6.5), L = sq(g, 9.5) - a + 1, L2 = sq(g, 13.5) - b + 1;
    return out(1, boxes(dashSq(a, a, L, DASH[lvl(d)]).concat(dashSq(b, b, L2, DASH[lvl(d)]))) + tone(g, [[6.5, 6.5], [9.5, 6.5], [9.5, 9.5], [6.5, 9.5]]));
  }
  // join: two lines meeting in a point (1 : 2 and 45 degrees through pixel centres), a dashed line under them
  const JOIN = [{ l: [[2.5, 12.5], [5.5, 6.5]], dot: [8.5, 6.5, 3], r: [10.5, 14.5, 2.5], dash: [3, 14, 2, 1, 4] },
    { l: [[3.5, 15.5], [7.5, 7.5]], dot: [10.5, 7.5, 3], r: [12.5, 17.5, 2.5], dash: [3, 18, 3, 1, 4] },
    { l: [[3.5, 18.5], [8.5, 8.5]], dot: [12.5, 8.5, 5], r: [15.5, 21.5, 2.5], dash: [5, 21, 3, 1, 4] }];
  function join(d, p) {
    p = T(JOIN, d, p);
    const c = p.dot, h = c[2] / 2, y = c[1], s = p.dash, list = [];
    for (let i = 0; i < s[4]; i++) list.push([s[0] + i * (s[2] + s[3]), s[1], s[2], 1]);
    return out(1, path(P(p.l) + 'H' + (c[0] - h) + 'M' + (c[0] + h) + ' ' + y + 'H' + p.r[0] + 'L' + p.r[1] + ' ' + p.r[2]) + boxes(dot(c[0], y, c[2]).concat(list)));
  }

  // ---------- Crop panel: Show everything again (a frame with bevelled corners, a plus in its middle) ----------
  const UNCROP = [{ a: 2.5, b: 14.5, c: 8.5, k: 3 }, { a: 2.5, b: 18.5, c: 10.5, k: 4 }, { a: 3.5, b: 21.5, c: 12.5, k: 5 }];
  function uncrop(d, p) {
    p = T(UNCROP, d, p);
    return out(1, path(bevel(p.a, p.a, p.b, p.b, 1), crisp) + path('M' + (p.c - p.k) + ' ' + p.c + 'H' + (p.c + p.k) + 'M' + p.c + ' ' + (p.c - p.k) + 'V' + (p.c + p.k), ' stroke-linecap="square"'));
  }

  // ---------- Shadow menu (16 px grid in a 20 px tile): the white square with bevelled corners; the soft shadows stay soft ----------
  // w: the white square (line centres), s: the shadow (pixel edges), n: the square of None, g: the glow, sd: the blur
  const SH = [{ w: [2.5, 11.5], s: [5, 15], n: [3.5, 12.5], g: [2, 14], sd: 1.1 }, { w: [3.5, 14.5], s: [6, 19], n: [4.5, 15.5], g: [2, 18], sd: 1.4 },
    { w: [3.5, 17.5], s: [7, 22], n: [5.5, 18.5], g: [3, 21], sd: 1.65 }];
  const white = function (a) { return '<path class="ifill" d="' + bevel(a[0], a[0], a[1], a[1], 1) + '"' + crisp + '/>'; };
  const blur = function (id, sd) { return '<defs><filter id="' + id + '" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="' + sd + '"/></filter></defs>'; };
  function shadow(kind) {
    return function (d, p) {
      p = T(SH, d, p);
      const s = p.s, g = p.g, r = Math.round(d * 10) / 10;
      if (kind === 'none') return out(1, path(bevel(p.n[0], p.n[0], p.n[1], p.n[1], 1), crisp));
      if (kind === 'soft') return out(1, blur('shSoft', p.sd) + '<rect x="' + s[0] + '" y="' + s[0] + '" width="' + (s[1] - s[0]) + '" height="' + (s[1] - s[0]) + '" rx="' + r +
        '" fill="currentColor" fill-opacity=".55" stroke="none" filter="url(#shSoft)"/>' + white(p.w));
      if (kind === 'hard') return out(1, '<g fill-opacity=".45">' + boxes(cutBox(s[0], s[0], s[1], s[1])) + '</g>' + white(p.w));
      return out(1, blur('shGlow', p.sd) + '<rect x="' + g[0] + '" y="' + g[0] + '" width="' + (g[1] - g[0]) + '" height="' + (g[1] - g[0]) + '" rx="' + f(1.5 * d) +
        '" fill="currentColor" fill-opacity=".95" stroke="none" filter="url(#shGlow)"/>' + white(p.n));
    };
  }

  // ---------- Text menu: Vertical (a frame with bevelled corners, two lines; the positions of round 90 on the grid) ----------
  const VAL = { alignT: [3.5, 5.5], alignM: [7.5, 9.5], alignB: [11.5, 13.5] };
  function valign(k) {
    return function (d) {
      const g = grid(16, d), y = VAL[k];
      return out(1, path(bevel(g(1.5), g(1.5), g(14.5), g(15.5), [1, 2, 2][lvl(d)]), crisp) +
        path('M' + g(4.5) + ' ' + g(y[0]) + 'H' + g(11.5) + 'M' + g(4.5) + ' ' + g(y[1]) + 'H' + g(11.5), ' stroke-linecap="square"'));
    };
  }

  // ---------- field icon of Turns black (13 px): a ring, its right half filled, the straight edge a crisp line ----------
  const BW = [{ c: 6.5, r: 4.75, w: 1.05 }, { c: 8.5, r: 6.15, w: 1.05 }, { c: 9.5, r: 7.4, w: 1.05 }];
  function bw(d, p) {
    p = T(BW, d, p);
    const c = p.c, r = p.r;
    return out(1, ring(c, c, r, p.w) + '<path d="M' + c + ' ' + f(c - r) + A(r, r, 0, 1, c, c + r) + 'Z" fill="currentColor" stroke="none"/>' +
      path('M' + c + ' ' + f(c - r) + 'V' + f(c + r), crisp));
  }

  // ---------- arrowhead tiles (Arrow, Dimension and Callout panels; 16 px grid in a 22 px tile) ----------
  // a line on row y; filled: a head with its base on whole pixels and sides at 2 : 1 through pixel corners (fb: its base, fh:
  // half its height, its tip 2 fh further); open: a 45 degree chevron through pixel centres (its tip base + k, arms ok); dot: a
  // round dot of whole pixels (n) round dx
  const HEAD = [{ y: 8.5, x0: 1.5, fb: 9, fh: 2.5, base: 10, k: 3.5, ok: 3, dx: 12.5, n: 5 }, { y: 10.5, x0: 1.5, fb: 11, fh: 3.5, base: 13, k: 4.5, ok: 4, dx: 15.5, n: 7 },
    { y: 12.5, x0: 2.5, fb: 13, fh: 4.5, base: 15, k: 5.5, ok: 5, dx: 18.5, n: 7 }];
  function head(kind) {
    return function (d, p) {
      p = T(HEAD, d, p);
      const y = p.y, tip = p.base + p.k;
      if (kind === 'filled') return out(1, path('M' + p.x0 + ' ' + y + 'H' + p.fb, crisp) + fillP([[p.fb, y - p.fh], [p.fb + 2 * p.fh, y], [p.fb, y + p.fh]]));
      if (kind === 'open') return out(1, path('M' + p.x0 + ' ' + y + 'H' + tip + P([[tip - p.ok, y - p.ok], [tip, y], [tip - p.ok, y + p.ok]])));
      return out(1, path('M' + p.x0 + ' ' + y + 'H' + (p.dx - p.n / 2), crisp) + boxes(dot(p.dx, y, p.n)));
    };
  }

  // ---------- conveyor panel (16 px grid in a 22 px tile) ----------
  // side view: a belt loop round two drums; the belt's ends tuned half rounds, the drums 2 x 2 px
  const SIDE = [{ a: 5, b: 11, c: 8, r: 2.3, w: 1.05 }, { a: 6, b: 14, c: 10, r: 3.5, w: 1.05 }, { a: 7, b: 17, c: 12, r: 3.5, w: 1.05 }];
  function side(d, p) {
    p = T(SIDE, d, p);
    const a = p.a, b = p.b, c = p.c, r = p.r;
    return out(p.w, path('M' + a + ' ' + f(c - r) + 'H' + b + A(r, r, 0, 1, b, c + r) + 'H' + a + A(r, r, 0, 1, a, c - r) + 'Z', p.full ? '' : K.SOFT) /* full: measured near full strength, bends too (150 %): the crisp tone */ + boxes([[a - 1, c - 1, 2, 2], [b - 1, c - 1, 2, 2]]));
  }
  // the arrows: a dotted centre line of single pixels 3 apart, heads with their base on whole pixels and 45 degree sides
  // y: the line's row, k: half the head, dots: the pixels of the dots; one: the head's base and tip; S: the grid (rev mirrors one)
  const CARR = [{ S: 16, y: 8, k: 3.5, off: [1, 4, 7, 10, 13], dots: [1, 4, 11, 14], one: [6, 9.5], both: [6, 2.5] },
    { S: 20, y: 10, k: 4.5, off: [2, 5, 8, 11, 14, 17], dots: [2, 5, 14, 17], one: [8, 12.5], both: [8, 3.5] },
    { S: 24, y: 12, k: 5.5, off: [1, 4, 7, 10, 13, 16, 19, 22], dots: [1, 4, 7, 16, 19, 22], one: [9, 14.5], both: [9, 3.5] }];
  function carr(kind) {
    return function (d, p) {
      p = T(CARR, d, p);
      const y = p.y, c = y + 0.5, k = p.k, S = p.S, mx = function (x) { return S - x; };
      const hd = function (base, tip) { return fillP([[base, c - k], [tip, c], [base, c + k]]); };
      const pts = function (l) { return boxes(l.map(function (x) { return [x, y, 1, 1]; })); };
      if (kind === 'off') return out(1, pts(p.off));
      if (kind === 'one') return out(1, pts(p.dots) + hd(p.one[0], p.one[1]));
      if (kind === 'rev') return out(1, pts(p.dots) + hd(mx(p.one[0]), mx(p.one[1])));
      const b = p.both;
      return out(1, hd(b[0], b[1]) + hd(mx(b[0]), mx(b[1])) + boxes([[b[0], y, S - 2 * b[0], 1]]));
    };
  }

  // ---------- Helpers panel ----------
  // a construction cross: two red lines through a pixel centre, a dot of whole pixels on the crossing
  const XCROSS = [{ c: 8.5, e: [2, 15], n: 3 }, { c: 10.5, e: [2, 19], n: 5 }, { c: 12.5, e: [3, 22], n: 5 }];
  function xcross(d, p) {
    p = T(XCROSS, d, p);
    return out(1, path('M' + p.e[0] + ' ' + p.c + 'H' + p.e[1] + 'M' + p.c + ' ' + p.e[0] + 'V' + p.e[1], ' class="ired"' + crisp) + boxes(dot(p.c, p.c, p.n)));
  }
  // a waste bin (also Clear areas of Fill inside): straight sides, so every line is crisp
  function trash(d) {
    const g = grid(16, d);
    return out(1, path('M' + g(2.5) + ' ' + g(4.5) + 'H' + g(13.5) + 'M' + g(6.5) + ' ' + g(4.5) + 'V' + g(2.5) + 'H' + g(9.5) + 'V' + g(4.5) +
      'M' + g(4.5) + ' ' + g(4.5) + 'V' + g(13.5) + 'H' + g(11.5) + 'V' + g(4.5) + 'M' + g(6.5) + ' ' + g(7) + 'V' + g(12) + 'M' + g(9.5) + ' ' + g(7) + 'V' + g(12), crisp));
  }

  // ---------- Array panel: turn clockwise / anticlockwise (a half round over a 2 x 2 dot, a filled head under its end) ----------
  // c: the dot's middle (a pixel corner), r: the half round, h: the head's base (whole pixels, its middle under the end)
  const TURN = [{ S: 16, c: [7, 10], r: 4.9, h: [9, 15], w: 1 }, { S: 20, c: [9, 12], r: 6.3, h: [12, 19], w: 1 }, { S: 24, c: [10, 14], r: 7.6, h: [14, 22], w: 1.05 }];
  function turn(cw) {
    return function (d, p) {
      p = T(TURN, d, p);
      const X = function (x) { return cw ? x : p.S - x; }, cx = p.c[0], cy = p.c[1], r = p.r, h = p.h, m = (h[0] + h[1]) / 2;
      return out(p.w, path('M' + f(X(cx - r)) + ' ' + cy + A(r, r, 0, cw ? 1 : 0, X(cx + r), cy), ' stroke-linecap="butt"' + K.SOFT) +
        fillP([[X(h[0]), cy], [X(h[1]), cy], [X(m), cy + (h[1] - h[0]) / 2]]) + boxes([[X(cx) - 1, cy - 1, 2, 2]]));
    };
  }

  // ---------- colour picker: the eyedropper (45 degree lines through pixel centres), the none sign ----------
  const PICKER = [{ bulb: [[10.5, 1.5], [14.5, 5.5], [12.5, 7.5], [8.5, 3.5]], tube: [[9.5, 6.5], [3.5, 12.5], [4.5, 13.5], [10.5, 7.5]], nib: [[4, 13], [2.5, 14.5]] },
    { bulb: [[13.5, 1.5], [18.5, 6.5], [16.5, 8.5], [11.5, 3.5]], tube: [[12.5, 7.5], [4.5, 15.5], [5.5, 16.5], [13.5, 8.5]], nib: [[5, 16], [3.5, 17.5]] },
    { bulb: [[16.5, 1.5], [22.5, 7.5], [19.5, 10.5], [13.5, 4.5]], tube: [[15.5, 8.5], [5.5, 18.5], [6.5, 19.5], [16.5, 9.5]], nib: [[6, 19], [4.5, 20.5]] }];
  function picker(d, p) { p = T(PICKER, d, p); return out(1, path(P(p.bulb, true) + P(p.tube) + P(p.nib))); }
  // none: a ring and a slash at 45 degrees through pixel centres, ending on the ring (18 px)
  const NONE = [{ c: 9, r: 5.35, w: 1.05 }, { c: 11, r: 6.5, w: 1.05 }, { c: 13.5, r: 8, w: 1.05 }]; // (125 / 150 %: the ring's sides on pixel centres, round 121)
  function none(d, p) {
    p = T(NONE, d, p);
    const c = p.c, q = p.r / Math.SQRT2;
    return out(1, ring(c, c, p.r, p.w) + path(P([[c - q, c + q], [c + q, c - q]])));
  }

  // ---------- Keyboard shortcuts window ----------
  // the mouse in the key caps (12 px): an outline of two half rounds on straight sides softened evenly, the wheel a crisp line
  // on its middle pixel (x0 / x1: the side walls, y0 / y1: top and bottom, wl: the wheel's pixel column, its top and length)
  const MOUSE = [{ x0: 2.75, x1: 8.25, y0: 0.75, y1: 11.25, wh: [5, 2, 2], w: 1.05 }, { x0: 3.5, x1: 11.5, y0: 0.5, y1: 14.5, wh: [7, 3, 3], w: 1.05 },
    { x0: 3.5, x1: 13.5, y0: 0.5, y1: 17.5, wh: [8, 3, 3], w: 1.05 }];
  function mouse(d, p) {
    p = T(MOUSE, d, p);
    const r = (p.x1 - p.x0) / 2;
    return out(p.w, '<rect' + K.SOFT + ' x="' + f(p.x0) + '" y="' + f(p.y0) + '" width="' + f(p.x1 - p.x0) + '" height="' + f(p.y1 - p.y0) + '" rx="' + f(r) + '"/>' +
      boxes([[p.wh[0], p.wh[1], 1, p.wh[2]]]));
  }
  // the lens of the search field (16 px): a rounded square softened evenly, a crisp 45 degree handle from its corner
  const LENS = [{ x0: 2.75, x1: 11.25, r: 3.4, hd: [10.5, 13.5], w: 1.05 }, { x0: 3.5, x1: 14.5, r: 3.5, hd: [13.5, 16.5], w: 1.05 },
    { x0: 3.5, x1: 16.5, r: 4.8, hd: [15.5, 19.5], w: 1.05 }];
  function lens(d, p) {
    p = T(LENS, d, p);
    const s = p.x1 - p.x0;
    return out(1, '<rect' + K.SOFT + ' x="' + f(p.x0) + '" y="' + f(p.x0) + '" width="' + f(s) + '" height="' + f(s) + '" rx="' + f(p.r) + '" stroke-width="' + p.w + '"/>' +
      path('M' + p.hd[0] + ' ' + p.hd[0] + 'L' + p.hd[1] + ' ' + p.hd[1]));
  }

  // the plain 100 % drawings, used above 150 % only (ui-icons-px.js PLAIN): the straight walls next to a bend on pixel centres
  K.plain('round16', { x0: 2.5, y0: 4.5 }); K.plain('convSide', { r: 2.5 }); K.plain('mouse', { x0: 2.5, x1: 8.5, y0: 0.5, y1: 11.5 }); K.plain('lens', { x0: 2.5, x1: 11.5 });
  U.pxAdd({ circle16: [twin('circle', CIRCLE16), 16], oval16: [twin('oval', OVAL16), 16], round16: [twin('round', ROUND16), 16],
    cloud16: [twin('cloud', CLOUD16), 16], bumpS: [twin('cloud', BUMPS), 16], bumpL: [twin('cloud', BUMPL), 16], snappt16: [twin('snappt', SNAP16), 16],
    screw16: [twin('screw', SCREW16), 16], xline16: [twin('xline', XLINE16), 16],
    minus: [minus, 16], intersect: [intersect, 16], join: [join, 16], uncrop: [uncrop, 16],
    shNone: [shadow('none'), 16], shSoft: [shadow('soft'), 16], shHard: [shadow('hard'), 16], shGlow: [shadow('glow'), 16],
    alignT: [valign('alignT'), 16], alignM: [valign('alignM'), 16], alignB: [valign('alignB'), 16], bw: [bw, 13],
    headFilled: [head('filled'), 16], headOpen: [head('open'), 16], headDot: [head('dot'), 16],
    convSide: [side, 16], convOff: [carr('off'), 16], convOne: [carr('one'), 16], convRev: [carr('rev'), 16], convBoth: [carr('both'), 16],
    xcross: [xcross, 16], trash: [trash, 16], turnCw: [turn(true), 16], turnCcw: [turn(false), 16], picker: [picker, 16], none: [none, 18],
    mouse: [mouse, 12], lens: [lens, 16] });
})();
