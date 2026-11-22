'use strict';
/*
 * ui-icons-px.js - the icons drawn by the icon rule (docs/design/icons.md, "Rule for icons"): Set K's drawings
 * (tests/icons/set-k/set-k.js, the main variants, copied unchanged), each drawn for the screen's scaling in screen pixels
 * (100 / 125 / 150 %). pxSvg(id, size) makes the svg (data-px = its name); ui-pixels.js pixelIcon leaves its drawing to
 * drawPx, which draws it again for another scaling. ui-icons.js puts them into ICON / TOOL_ICON as { px: name }.
 */
(function () {
  const DT = window.DT, U = DT.uiShared;
  const f = function (v) { return +(+v).toFixed(3); };
  const lvl = function (d) { return d < 1.1 ? 0 : d < 1.4 ? 1 : 2; };
  const T = function (tab, d, p) { return Object.assign({}, tab[lvl(d)], p || {}); };
  function svg(size, d, w, body, extra) { return { w: w, body: body, extra: extra || '' }; } // the parts; pxSvg puts them together
  const path = function (d, extra) { return '<path d="' + d + '"' + (extra || '') + '/>'; };
  const A = function (rx, ry, large, sweep, x, y) { return 'A' + f(rx) + ' ' + f(ry) + ' 0 ' + large + ' ' + sweep + ' ' + f(x) + ' ' + f(y); };
  const crisp = ' stroke-width="1" stroke-linecap="butt" stroke-linejoin="miter"';
  // a soft line (a bend, a ring, the straights softened next to them): drawn in the stronger tone --icon-curve (css/menus.css,
  // docs/design/icons.md "One black level"), so its typical pixel is as dark as a crisp line's
  const SOFT = ' class="isoft"';
  // round 119b (his report: the rounded icons blurry since round 119, in light mode above all): the tone curve of the soft
  // lines. A soft line is drawn in the full icon colour; a filter (css/menus.css) maps how much of a pixel the line covers
  // (0 .. 1) to how dark the pixel is drawn (0 .. 1 of the icon colour over the surface), straight between the points: the
  // faint edge pixels fainter (half), the pixels that carry the line full, so the line is as black as a crisp one and reads
  // no wider (docs/design/icons.md, "One black level"). One curve per mode; the other candidates: tests/icons/round-119b/.
  // Round 121 (his report on the 4K screen at 150 %: the freehand line thin and jagged): that curve is for 100 % only. At every
  // other scaling (data-px not 100, css/menus.css) the plain tone: a pixel's darkness in proportion to how much the line
  // covers it, a little stronger (so a bend's darkest pixels reach the crisp tone), never darker than a crisp line (0.85):
  // the curves keep the browser's smoothing and every line is one black, the straights on pixel centres included.
  const ISOFT_TONE = { light: [[0, 0], [0.3, 0.15], [0.7, 0.75], [1, 1]], dark: [[0, 0], [0.3, 0.15], [0.7, 0.75], [1, 1]],
    plain: [[0, 0], [0.75, 0.85], [1, 0.85]] };
  (function toneFilters() {
    const table = function (pts) { // the curve as the 21 values of an feFuncA table (coverage 0, 0.05 .. 1)
      const v = [];
      for (let i = 0; i <= 20; i++) { const a = i / 20; let k = 1; while (k < pts.length - 1 && pts[k][0] < a) k++; const p = pts[k - 1], q = pts[k]; v.push(+(p[1] + (q[1] - p[1]) * (a - p[0]) / (q[0] - p[0])).toFixed(4)); }
      return v.join(' ');
    };
    const one = function (id, pts) { return '<filter id="' + id + '" filterUnits="userSpaceOnUse" x="-50%" y="-50%" width="200%" height="200%" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncA type="table" tableValues="' + table(pts) + '"/></feComponentTransfer></filter>'; };
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    g.id = 'isoftTone'; g.setAttribute('width', '0'); g.setAttribute('height', '0'); g.setAttribute('aria-hidden', 'true'); g.style.position = 'absolute';
    g.innerHTML = '<defs>' + one('isoftL', ISOFT_TONE.light) + one('isoftD', ISOFT_TONE.dark) + one('isoftP', ISOFT_TONE.plain) + '</defs>';
    document.body.appendChild(g);
  })();

  // ---------- pipe: an elbow; vertical walls at x ao / ai, horizontal walls at y bo / bi, the bend round c / c ----------
  // (the arcs are concentric quarter ellipses, rx from the vertical walls, ry from the horizontal ones: at most 0.2 px apart)
  const PIPE = [
    { ao: 2.7, ai: 10.3, bo: 2.75, bi: 10.25, c: 12.3, w: 1.05, cw: 1, co: 0.85, aw: 1.1, round: true, dr: 0.95, dot: 0, gap: 1.4, ext: 1.2 },
    { ao: 3.5, ai: 13.5, bo: 3.5, bi: 13.5, c: 15.4, w: 1.05, cw: 1, co: 0.85, aw: 1.1, round: true, dr: 1.15, dot: 0, gap: 1.75, ext: 1.5 },
    { ao: 3.5, ai: 15.5, bo: 3.5, bi: 15.5, c: 18.4, w: 1.05, cw: 1, co: 0.85, aw: 1.1, round: true, dr: 1.35, dot: 0, gap: 2.1, ext: 1.8 }
  ];
  function pipe(d, p) {
    p = T(PIPE, d, p);
    const S = 20 * d, c = p.c, E = S - p.ao, F = S - p.bo; // E: the right end, F: the bottom end
    const outline = 'M' + f(E) + ' ' + f(p.bo) + 'H' + f(c) + A(c - p.ao, c - p.bo, 0, 0, p.ao, c) + 'V' + f(F) + 'H' + f(p.ai) +
      'V' + f(c) + A(c - p.ai, c - p.bi, 0, 1, c, p.bi) + 'H' + f(E) + 'Z';
    const ac = (p.ao + p.ai) / 2, bc = (p.bo + p.bi) / 2, rx = c - ac, ry = c - bc, X = E + p.ext, Y = F + p.ext;
    const q = Math.PI / 2 * (rx + ry) / 2, Lt = (X - c) + (Y - c) + q, mid = (X - c) + q / 2;
    // dash, dot, dash: the dot exactly in the middle of the bend; as a short dash (round: false) or a round dot (round: true)
    const d1 = mid - p.dot / 2 - p.gap, d2 = Lt - d1 - 2 * p.gap - p.dot;
    const dash = p.round ? [d1, 2 * p.gap + p.dot, d2 + 5] : [d1, p.gap, p.dot, p.gap, d2 + 5];
    const co = p.co < 1 ? ' opacity="' + p.co + '"' : '', cs = ' stroke-width="' + p.cw + '" stroke-linecap="butt"';
    let centre;
    if (p.round) {
      // round 119 (his report at 125 %: the bend paler than the straights): the straight dashes crisp on their pixel centres, the
      // two curved pieces between them and the dot soft lines of their own (isoft, no extra opacity: measured as dark as the dashes)
      const t = (q / 2 - p.gap) / q * Math.PI / 2, pt = function (a) { return f(c - rx * Math.sin(a)) + ' ' + f(c - ry * Math.cos(a)); };
      centre = path('M' + f(X) + ' ' + f(bc) + 'H' + f(c) + 'M' + f(ac) + ' ' + f(c) + 'V' + f(Y), cs + co) +
        path('M' + f(c) + ' ' + f(bc) + 'A' + f(rx) + ' ' + f(ry) + ' 0 0 0 ' + pt(t) + 'M' + pt(Math.PI / 2 - t) + A(rx, ry, 0, 0, ac, c), ' stroke-width="' + (p.aw || p.cw) + '" stroke-linecap="butt"' + SOFT);
    } else centre = path('M' + f(X) + ' ' + f(bc) + 'H' + f(c) + A(rx, ry, 0, 0, ac, c) + 'V' + f(Y), cs + ' stroke-dasharray="' + dash.map(f).join(' ') + '"' + co);
    if (p.round) centre += '<circle cx="' + f(c - rx / Math.SQRT2) + '" cy="' + f(c - ry / Math.SQRT2) + '" r="' + f(p.dr || 0.8) + '" fill="currentColor" stroke="none"' + SOFT + (p.co < 1 ? ' opacity="' + p.co + '"' : '') + '/>';
    return svg(20, d, p.w, path(outline, SOFT) + centre);
  }

  // ---------- circle and oval ----------
  const CIRCLE = [{ r: 6.6, w: 1 }, { r: 8.3, w: 1.05 }, { r: 9.5, w: 1.05 }]; // (150 %: its sides on pixel centres, round 121)
  function circle(d, p) { p = T(CIRCLE, d, p); const m = p.m || 10 * d; return svg(20, d, p.w, '<circle' + SOFT + ' cx="' + f(m) + '" cy="' + f(m) + '" r="' + f(p.r) + '"/>'); }
  const OVAL = [{ rx: 7.6, ry: 5.4, w: 1.05 }, { rx: 9.75, ry: 6.75, w: 1.05 }, { rx: 11.4, ry: 8.4, w: 1.05 }];
  function oval(d, p) { p = T(OVAL, d, p); const m = p.m || 10 * d; return svg(20, d, p.w, '<ellipse' + SOFT + ' cx="' + f(m) + '" cy="' + f(m) + '" rx="' + f(p.rx) + '" ry="' + f(p.ry) + '"/>'); }

  // ---------- rounded rectangle (TOOL_ICON.round, 13 x 9 round 10 / 10) ----------
  const ROUND = [{ x0: 3.75, y0: 5.75, r: 3.5, w: 1.05 }, { x0: 4.5, y0: 7.5, r: 4.4, w: 1.05 }, { x0: 5.5, y0: 8.5, r: 4.5, w: 1.05 }];
  function round(d, p) {
    p = T(ROUND, d, p); const S = p.S || 20 * d;
    return svg(20, d, p.w, '<rect' + SOFT + ' x="' + f(p.x0) + '" y="' + f(p.y0) + '" width="' + f(S - 2 * p.x0) + '" height="' + f(S - 2 * p.y0) + '" rx="' + f(p.r) + '"/>');
  }

  // ---------- move view: an open hand of four fingers (Set I's drawing), walls x0 + i p ----------
  const HAND = [{ x0: 5.3, p: 3.1, yb: 17.5, s: 1, w: 1.03, sw: 1, so: 0.9 }, { x0: 6.5, p: 4, yb: 21.5, s: 1.25, w: 1.05, sw: 1, so: 1, tips: [7.5, 5.5, 6.5, 8.5] }, { x0: 7.5, p: 5, yb: 26.5, s: 1.5, w: 1.05, sw: 1, so: 1, tips: [9, 7, 8, 11] }];
  function hand(d, p) {
    p = T(HAND, d, p);
    const s = p.s, r = p.p / 2, X = function (i) { return p.x0 + i * p.p; };
    const tips = p.tips || [6.1, 4.6, 5.1, 7.1].map(function (v) { return v * s + (p.ty || 0); }); // tips: where each finger's arc ends (its top on a pixel centre)
    const R = 4.9 * s, xr = X(4), yr = p.yb - R;
    let dd = 'M' + f(X(0)) + ' ' + f(10.5 * s) + 'V' + f(tips[0]);
    for (let i = 0; i < 4; i++) dd += A(r, r, 0, 1, X(i + 1), tips[i]) + (i < 3 ? 'V' + f(tips[i + 1]) : '');
    dd += 'V' + f(yr) + A(R, R, 0, 1, xr - R, p.yb) + 'H' + f(10.6 * s) +
      'c' + [-1.65, 0, -2.95, -0.52, -4.05, -1.62].map(function (v) { return f(v * s); }).join(' ') +
      'L' + f(2.8 * s) + ' ' + f(11.9 * s) + A(1.45 * s, 1.45 * s, 0, 1, 4.85 * s, 9.85 * s) + 'L' + f(X(0)) + ' ' + f(10.3 * s) + 'Z';
    let seams = '';
    // the seams are details: at 125 / 150 % on the nearest pixel centre (at most a quarter pixel off the finger's wall)
    for (let i = 1; i < 4; i++) { const sx = p.ss ? Math.round(X(i) - 0.5) + 0.5 : X(i); seams += 'M' + f(sx) + ' ' + f(Math.max(tips[i - 1], tips[i])) + 'V' + f(9.8 * s); }
    return svg(20, d, p.w, path(dd, SOFT) + path(seams, ' stroke-width="' + p.sw + '"' + (p.so < 1 ? ' opacity="' + p.so + '"' : '')));
  }

  // ---------- snap magnet (16): legs at xo / xi (mirrored), arcs round 8 / cy down to ybo / ybi, crisp pole tops and lines ----
  const MAGNET = [{ xo: 3.3, xi: 6.3, cy: 8, ybo: 12.7, ybi: 9.6, top: 2.5, pole: 5.5, w: 1.05 }, { xo: 4.5, xi: 7.5, cy: 10, ybo: 15.5, ybi: 11.5, top: 3.5, pole: 6.5, w: 1.05 }, { xo: 5.5, xi: 9.5, cy: 12, ybo: 18.5, ybi: 14.5, top: 3.5, pole: 8.5, w: 1.05 }];
  function magnet(d, p) {
    p = T(MAGNET, d, p);
    const S = 16 * d, m = S / 2, xo2 = S - p.xo, xi2 = S - p.xi;
    const dd = 'M' + f(p.xo) + ' ' + f(p.top) + 'V' + f(p.cy) + A(m - p.xo, p.ybo - p.cy, 0, 0, xo2, p.cy) + 'V' + f(p.top) + 'H' + f(xi2) +
      'V' + f(p.cy) + A(m - p.xi, p.ybi - p.cy, 0, 1, p.xi, p.cy) + 'V' + f(p.top) + 'Z';
    const poles = 'M' + f(p.xo) + ' ' + f(p.pole) + 'H' + f(p.xi) + 'M' + f(xi2) + ' ' + f(p.pole) + 'H' + f(xo2);
    return svg(16, d, p.w, path(dd, SOFT) + path(poles, crisp));
  }

  // ---------- undo (16): a crisp arrowhead, a shaft at yt, a half round back to yb ----------
  const UNDO = [{ x0: 2.5, yt: 5.75, yb: 13.4, xr: 9.6, rx: 3.9, xe: 7.2, h: 3, hy: 5.5, w: 1 }, { x0: 3.5, yt: 7.5, yb: 17.5, xr: 11.7, rx: 4.8, xe: 9, h: 4, hy: 7.5, w: 1 }, { x0: 3.5, yt: 8.5, yb: 20.5, xr: 14.7, rx: 5.8, xe: 10.8, h: 4, hy: 8.5, w: 1 }];
  function undo(d, p) {
    p = T(UNDO, d, p);
    const ry = (p.yb - p.yt) / 2;
    const body = 'M' + f(p.x0) + ' ' + f(p.yt) + 'H' + f(p.xr) + A(p.rx, ry, 0, 1, p.xr, p.yb) + 'H' + f(p.xe);
    const hy = p.hy == null ? p.yt : p.hy; // the head's tip on a pixel centre, so its 45 degree sides are crisp
    const head = 'M' + f(p.x0 + p.h) + ' ' + f(hy - p.h) + 'L' + f(p.x0) + ' ' + f(hy) + 'L' + f(p.x0 + p.h) + ' ' + f(hy + p.h);
    return svg(16, d, p.w, path(body, SOFT) + path(head, p.hw ? ' stroke-width="' + p.hw + '"' : ''));
  }
  // ---------- redo (16): today's drawing (ICON.redo), a round arrow running into a crisp L-shaped head ----------
  const REDO = [{ cx: 7.8, cy: 8.75, a0: 35, hx: 13.5, hy: 6.5, hl: 4, w: 1 }, { cx: 10.25, cy: 10.5, a0: 35, hx: 16.5, hy: 8.5, hl: 5, w: 1 }, { cx: 12.25, cy: 12.75, a0: 35, hx: 20.5, hy: 9.5, hl: 6, w: 1.05 }];
  function redo(d, p) {
    p = T(REDO, d, p);
    // the arc ends where it runs at 45 degrees towards the head's corner (hx, hy), on the line x - y = hx - hy
    const R = (p.hx - p.hy - p.cx + p.cy) / Math.SQRT2, ex = p.cx + R / Math.SQRT2, ey = p.cy - R / Math.SQRT2;
    const a = p.a0 * Math.PI / 180, sx = p.cx + R * Math.cos(a), sy = p.cy + R * Math.sin(a);
    const body = 'M' + f(sx) + ' ' + f(sy) + A(R, R, 1, 1, ex, ey) + 'L' + f(p.hx) + ' ' + f(p.hy);
    const head = 'M' + f(p.hx) + ' ' + f(p.hy - p.hl) + 'V' + f(p.hy) + 'H' + f(p.hx - p.hl);
    return svg(16, d, p.w, path(body, SOFT) + path(head, ' stroke-width="1" stroke-linecap="square" stroke-linejoin="miter"'));
  }

  // ---------- rotate by reference (16): an arc of radius r round the middle, a crisp chevron, a 2 x 2 dot ----------
  const ROTREF = [{ r: 5.35, w: 1, tail: 1.25, dot: 2 }, { r: 6.5, w: 1, tail: 1.6, dot: 2 }, { r: 7.5, w: 1.05, tail: 1.9, dot: 2 }];
  function rotref(d, p) {
    p = T(ROTREF, d, p);
    const m = 8 * d, r = p.r, yb = m + r;
    // the chevron's tip on the tail: x + y a whole number, so its 45 degree sides run through pixel centres
    const tip = Math.round(m - p.tail + yb) - yb, h = Math.round(2 * d);
    const body = 'M' + f(m - r) + ' ' + f(m) + A(r, r, 1, 1, m, yb) + 'H' + f(tip);
    const chev = 'M' + f(tip + h) + ' ' + f(yb - h) + 'L' + f(tip) + ' ' + f(yb) + 'L' + f(tip + h) + ' ' + f(yb + h);
    const dot = '<rect x="' + f(m - p.dot / 2) + '" y="' + f(m - p.dot / 2) + '" width="' + p.dot + '" height="' + p.dot + '" fill="currentColor" stroke="none"/>';
    return svg(16, d, p.w, path(body, SOFT) + path(chev, (p.cw ? ' stroke-width="' + p.cw + '"' : '') + SOFT) + dot);
  }

  // ---------- callout: a ring round cx / cy, a crisp 1 of whole pixels inside, a 45 degree leader to a filled square ----------
  const CALL = [{ cx: 12.5, cy: 7.5, r: 4.3, w: 1.05, n: [12, 5, 1, 5], flag: [11, 6, 1, 1], sq: [3, 14, 3], gap: 0.9 },
    { cx: 15.5, cy: 9.5, r: 5.2, w: 1.05, n: [15, 7, 1, 5], flag: [14, 8, 1, 1], sq: [4, 17, 4], gap: 1.1 },
    { cx: 18.5, cy: 11.5, r: 6.2, w: 1.05, n: [18, 8, 1, 7], flag: [17, 9, 1, 1], sq: [4, 21, 5], gap: 1.3 }];
  function callout(d, p) {
    p = T(CALL, d, p);
    const ring = '<circle' + SOFT + ' cx="' + f(p.cx) + '" cy="' + f(p.cy) + '" r="' + f(p.r) + '"/>';
    const rect = function (a) { return '<rect x="' + a[0] + '" y="' + a[1] + '" width="' + a[2] + '" height="' + a[3] + '" fill="currentColor" stroke="none"/>'; };
    // the leader on the line through the ring's middle and the square's top right corner (x + y the same)
    const k = p.sq[0] + p.sq[2] + p.sq[1], o = (p.r + p.gap) / Math.SQRT2;
    const lead = 'M' + f(p.cx - o) + ' ' + f(k - p.cx + o) + 'L' + f(p.sq[0] + p.sq[2] - 0.5) + ' ' + f(p.sq[1] + 0.5);
    return svg(20, d, p.w, ring + path(lead) + rect(p.n) + rect(p.flag) + rect([p.sq[0], p.sq[1], p.sq[2], p.sq[2]]));
  }

  // ---------- snap point: crisp grey corner and pink cross (as today), a soft pink ring of radius r ----------
  const SNAP = [{ m: 13.5, n: 7.5, r: 3.35, w: 1.1, a: 2.5, b: 18.5, g: 1.3, arm: 5 }, { m: 16.5, n: 9.5, r: 4.3, w: 1.05, a: 3.5, b: 22.5, g: 1.6, arm: 6 }, { m: 20.5, n: 11.5, r: 5.2, w: 1.05, a: 4.5, b: 27.5, g: 2, arm: 7 }];
  function snappt(d, p) {
    p = T(SNAP, d, p);
    const grey = 'M' + f(p.a) + ' ' + f(p.n) + 'H' + f(p.m - p.arm - p.g) + 'M' + f(p.m) + ' ' + f(p.n + p.arm + p.g) + 'V' + f(p.b);
    const cross = 'M' + f(p.m) + ' ' + f(p.n - p.arm) + 'V' + f(p.n + p.arm) + 'M' + f(p.m - p.arm) + ' ' + f(p.n) + 'H' + f(p.m + p.arm);
    return svg(20, d, 1, path(grey, ' stroke-linecap="butt"') + '<circle class="ipink" cx="' + f(p.m) + '" cy="' + f(p.n) + '" r="' + f(p.r) + '" stroke-width="' + p.w + '"/>' + path(cross, ' class="ipink" stroke-linecap="butt"'));
  }

  // ---------- freehand: the soft wave of the approved B freehand, ends clean ----------
  const FREE = [{ s: 1, dx: 0.2, dy: 0, w: 1.1, cap: 'butt' }, { s: 1.25, dx: 0.15, dy: 0.3, w: 1.1, cap: 'butt' }, { s: 1.5, dx: 0, dy: 0, w: 1.05, cap: 'butt' }];
  function free(d, p) {
    p = T(FREE, d, p);
    const P = function (x, y) { return f(x * p.s + p.dx) + ' ' + f(y * p.s + p.dy); };
    const e0 = p.e0 || [3.5, 16], e1 = p.e1 || [16.5, 4];
    const dd = 'M' + P(e0[0], e0[1]) + 'C' + P(4.5, 11) + ' ' + P(5.5, 7.5) + ' ' + P(7.5, 7.5) + 'S' + P(10.5, 12.5) + ' ' + P(12.5, 12.5) + ' ' + P(15.5, 9) + ' ' + P(e1[0], e1[1]);
    return svg(20, d, p.w, path(dd, ' stroke-linecap="' + p.cap + '"' + SOFT));
  }

  // ---------- revision cloud: arcs between cusps on a rectangle (nx across, ny down), each arc sweeping th degrees ----------
  const CLOUD = [{ hw: 6, hh: 4.1, nx: 3, ny: 2, th: 200, w: 1.05, cx: 10, cy: 10, alt: { hh: 4, th: 240 } }, { hw: 7.25, hh: 5.1, nx: 3, ny: 2, th: 200, w: 1.05, cx: 12.5, cy: 12.5, alt: { hw: 7.4, hh: 5.2, th: 240 } }, { hw: 9.1, hh: 6.15, nx: 3, ny: 2, th: 200, w: 1.05, cx: 15, cy: 15, alt: { hw: 8.9, hh: 6.15, th: 240 } }];
  function cloud(d, p) {
    p = T(CLOUD, d, p);
    const x0 = p.cx - p.hw, x1 = p.cx + p.hw, y0 = p.cy - p.hh, y1 = p.cy + p.hh, pts = [];
    for (let i = 0; i < p.nx; i++) pts.push([x0 + (x1 - x0) * i / p.nx, y0]);
    for (let i = 0; i < p.ny; i++) pts.push([x1, y0 + (y1 - y0) * i / p.ny]);
    for (let i = 0; i < p.nx; i++) pts.push([x1 - (x1 - x0) * i / p.nx, y1]);
    for (let i = 0; i < p.ny; i++) pts.push([x0, y1 - (y1 - y0) * i / p.ny]);
    const th = p.th * Math.PI / 180;
    let dd = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], ch = Math.hypot(b[0] - a[0], b[1] - a[1]), r = ch / (2 * Math.sin(th / 2));
      dd += A(r, r, p.th > 180 ? 1 : 0, 1, b[0], b[1]);
    }
    return svg(20, d, p.w, path(dd + 'Z', SOFT));
  }

  // ---------- opacity (13 CSS px field icon): Set L's lattice, drawn per scaling in whole screen pixels ----------
  // 4 x 4 squares of s px at a pitch of q px from o, no frame; faint at the top left, full at the bottom right. The seven
  // steps (k = column + row) are classes ok0 .. ok6 whose strength is --ok0 .. --ok6 (css/style.css, per light and dark):
  // equal steps in what is seen (round 119, docs/design/icons.md "The opacity icon")
  const OPA = [{ s: 2, q: 3, o: 1 }, { s: 3, q: 4, o: 1 }, { s: 3, q: 5, o: 1 }];
  function opacity(d, p) {
    p = T(OPA, d, p);
    let sq = '';
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) sq += '<rect class="ok' + (i + j) + '" x="' + (p.o + i * p.q) + '" y="' + (p.o + j * p.q) + '" width="' + p.s + '" height="' + p.s + '"/>';
    return { w: 1, extra: '', body: '<g fill="currentColor" stroke="none">' + sq + '</g>' };
  }

  // name -> [drawing, its grid in CSS px]
  const PX = { pipe: [pipe, 20], hand: [hand, 20], circle: [circle, 20], oval: [oval, 20], round: [round, 20], free: [free, 20],
    cloud: [cloud, 20], callout: [callout, 20], snappt: [snappt, 20], magnet: [magnet, 16], undo: [undo, 16], redo: [redo, 16],
    rotref: [rotref, 16], opacity: [opacity, 13] };
  // the scaling the drawing is made for: 100 / 125 / 150 % exactly; 175 % and more the plain 100 % drawing enlarged by the
  // browser (at 200 % whole pixels doubled: exact); any other the nearest of the three, scaled by the browser
  const base = function (d) { return d >= 1.75 ? 1 : d < 1.125 ? 1 : d < 1.375 ? 1.25 : 1.5; };
  // round 121 (his report on the 4K screen at 150 %: pale "shadows" beside the hand's fingers): the plain 100 % drawing, used
  // above 150 % only. The 100 % drawing softens a few straight walls by placing them between pixels (tuned for 100 %, his
  // pick); enlarged, that shows as a dark line with a pale one beside it. Here those walls lie on pixel centres, as at 125 /
  // 150 %. At exactly 100 % nothing of this is used. pxKit.plain(name, values) adds an icon's plain values.
  const PLAIN = { pipe: { ao: 2.5, ai: 10.5, bo: 2.5, bi: 10.5 }, hand: { x0: 5.5, p: 3, so: 1, tips: [6, 5, 5, 7] }, round: { x0: 3.5, y0: 5.5 },
    magnet: { xo: 3.5, xi: 6.5, ybo: 12.5, ybi: 9.5 }, undo: { yt: 5.5, yb: 13.5 }, rotref: { r: 5.5 } };
  // the drawing for scaling d in an svg of size CSS px (a bigger size than the grid adds a margin of whole screen pixels)
  function parts(id, size, d, o) { // o: other values for the drawing (the measuring scripts)
    const k = PX[id], b = base(d), m = Math.round((size - k[1]) / 2 * b);
    if (d >= 1.75 && PLAIN[id]) o = Object.assign({}, PLAIN[id], o);
    const p = k[0](b, o);
    return { vb: '0 0 ' + f(size * b) + ' ' + f(size * b), w: p.w, extra: p.extra, body: m ? '<g transform="translate(' + m + ' ' + m + ')">' + p.body + '</g>' : p.body, b: b };
  }
  function pxSvg(id, size, d, o) {
    d = d || window.devicePixelRatio || 1; size = size || PX[id][1];
    const p = parts(id, size, d, o);
    return '<svg data-px="' + id + '" data-size="' + size + '" width="' + size + '" height="' + size + '" viewBox="' + p.vb + '" fill="none" stroke="currentColor" stroke-width="' + f(p.w) +
      '" stroke-linecap="round" stroke-linejoin="round"' + p.extra + '>' + p.body + '</svg>';
  }
  // pixelIcon's part for these icons: the drawing for scaling d (placeOnPixels measures its box when it places it)
  function drawPx(g, d) {
    const p = parts(g.dataset.px, +g.dataset.size, d);
    g.setAttribute('viewBox', p.vb); g.setAttribute('stroke-width', f(p.w)); g.innerHTML = p.body;
    g._hd = d; g._bb = null;
  }

  // The grid of an icon drawn on whole grid numbers (ui-pixels.js pixelIcon, and the straight parts of the icons of menus and
  // panels): grid units 0 .. size -> screen px from the icon's own left / top edge at scaling d. Whole numbers (edges of
  // filled parts) to whole screen pixels and half numbers (line centres) to pixel centres, symmetric about the icon's middle,
  // in proportion between them. At 100 % nothing changes.
  function axisMap(size, d) {
    const c = size / 2, C = Math.round(c * d);
    const E = function (k) { const t = k - c; return C + Math.sign(t) * Math.round(Math.abs(t) * d); };
    const kn = [];
    for (let k = -4; k <= Math.ceil(size) + 4; k++) {
      const a = E(k), b = E(k + 1);
      kn.push([k, a], [k + 0.5, b - a <= 1 ? a + 0.5 : (k + 0.5 < c ? b - 0.5 : a + 0.5)]);
    }
    return function (u) {
      for (let i = 1; i < kn.length; i++) if (u <= kn[i][0]) { const p = kn[i - 1], q = kn[i]; return p[1] + (q[1] - p[1]) * (u - p[0]) / (q[0] - p[0]); }
      const p = kn[kn.length - 1]; return p[1] + (u - p[0]) * d;
    };
  }

  // for the other ui files; ui-icons-bars.js and ui-icons-menus.js add their drawings (pxAdd) with the same helpers (pxKit;
  // fn(name) gives a drawing, so a smaller twin is the very same drawing with its own values)
  Object.assign(U, { pxSvg: pxSvg, drawPx: drawPx, pxAdd: function (o) { Object.assign(PX, o); },
    pxKit: { f: f, A: A, path: path, SOFT: SOFT, T: T, lvl: lvl, axisMap: axisMap, plain: function (id, o) { PLAIN[id] = o; }, fn: function (id) { return PX[id][0]; }, list: function () { return PX; } } });
})();
