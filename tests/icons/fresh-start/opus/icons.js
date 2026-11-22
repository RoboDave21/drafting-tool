/*
  TOOLBAR ICONS  -  how to use (short note for the developer)
  ----------------------------------------------------------------
  1. Load this file once:   <script src="icons.js"></script>
     (plain script, no module, no build step, works from file://).
  2. Put an empty canvas with the icon name inside each button:
        <button class="tool"><canvas data-icon="select"></canvas></button>
     Names: select, edit-points, move-view, rectangle, circle, triangle,
     revision-cloud, line, polyline, arrow, bent-line, freehand-line, pipe,
     belt-conveyor, text, callout, dimension, construction-line,
     undo, redo, snap, grid, axes, zero-point, measure, settings.
  3. After the buttons exist, call   ToolbarIcons.mountAll();
     For buttons added later call     ToolbarIcons.mount(canvasElement);
  4. Colour: the icon takes the CSS `color` of its button (set #1e1e1e in light
     mode, #f2f2f2 in dark mode). The red/green accents read the CSS variables
     --icon-red and --icon-green if you set them (defaults are built in).
     After switching light/dark mode call  ToolbarIcons.redrawAll();
     (a change of the system colour scheme is picked up automatically).
  5. Centre the canvas in its button (e.g. display:flex; align-items:center;
     justify-content:center). Do not set a width or height on the canvas:
     the script sizes it so that one canvas pixel is exactly one screen pixel.
     It redraws by itself when the window moves to a screen with another
     Windows scaling.
  Why canvas: each icon is drawn fresh for the real screen pixels (100 %,
  125 %, 150 % ...), so straight lines land exactly on pixels and stay sharp.
  Made for Chromium (Edge, Chrome, Electron); Edge and Chrome give identical pixels.
  ToolbarIcons.ICONS holds the drawings (name -> { size, label, draw }).
*/
(function (global) {
  'use strict';

  // ------------------------------------------------------------------
  //  Drawing helper handed to every icon. All numbers are SCREEN pixels.
  //  X(u): position of a line centre for a design coordinate u (in CSS px,
  //        the reference grid), snapped so the line covers whole pixels.
  //  E(u): an edge (pixel boundary) for a design coordinate u.
  //  L(d): a length, rounded to whole screen pixels.
  //  v([a, b, c], generic): hand-tuned value for 100 %, 125 %, 150 %;
  //        any other scaling uses `generic`.
  // ------------------------------------------------------------------
  function makeHelper(ctx, n, size, colors) {
    const k = n / size;
    const cls = Math.abs(k - 1) < 0.04 ? 0 : Math.abs(k - 1.25) < 0.05 ? 1 : Math.abs(k - 1.5) < 0.08 ? 2 : -1;
    const w = cls === 2 ? 2 : cls >= 0 ? 1 : (k < 1.4 ? 1 : Math.max(2, Math.round(k)));
    const mid = n / 2;
    const fix = (x) => Math.round(x * 1e6) / 1e6;
    function snapTo(val, off) {
      val = fix(val);
      const a = Math.floor(val - off) + off, b = a + 1;
      const da = fix(val - a), db = fix(b - val);
      if (da === db) return val < mid ? b : a; // a tie: move towards the middle
      return da < db ? a : b;
    }
    const g = {
      ctx, n, k, w, cls, size,
      fg: colors.fg, red: colors.red, green: colors.green, soft: colors.soft,
      X: (u) => snapTo(u * k, w % 2 ? 0.5 : 0),
      E: (u) => snapTo(u * k, 0),
      L: (d) => Math.max(1, Math.round(d * k)),
      v: (arr, generic) => (cls >= 0 ? arr[cls] : (typeof generic === 'function' ? generic() : generic)),
    };
    g.pen = (opt) => {
      opt = opt || {};
      ctx.lineWidth = opt.width || w;
      ctx.strokeStyle = opt.color || g.fg;
      ctx.lineCap = opt.cap || 'butt';
      ctx.lineJoin = opt.join || 'miter';
      ctx.miterLimit = 10;
      ctx.setLineDash(opt.dash || []);
      ctx.lineDashOffset = opt.dashOffset || 0;
    };
    // straight horizontal / vertical line: from the centre of its first pixel to
    // the centre of its last pixel, drawn as solid whole pixels.
    g.hline = (x1, x2, y, color) => {
      ctx.fillStyle = color || g.fg;
      const a = Math.min(x1, x2), b = Math.max(x1, x2);
      ctx.fillRect(a - w / 2, y - w / 2, b - a + w, w);
    };
    g.vline = (y1, y2, x, color) => {
      ctx.fillStyle = color || g.fg;
      const a = Math.min(y1, y2), b = Math.max(y1, y2);
      ctx.fillRect(x - w / 2, a - w / 2, w, b - a + w);
    };
    g.box = (x1, y1, x2, y2, color) => { // outline of a rectangle (line centres)
      g.hline(x1, x2, y1, color); g.hline(x1, x2, y2, color);
      g.vline(y1, y2, x1, color); g.vline(y1, y2, x2, color);
    };
    g.clear = (x, y, wd, ht) => ctx.clearRect(x, y, wd, ht);
    g.poly = (pts, close) => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      if (close) ctx.closePath();
    };
    g.stroke = (opt) => { g.pen(opt); ctx.stroke(); };
    g.fill = (color) => { ctx.fillStyle = color || g.fg; ctx.fill(); };
    // small square node with see-through middle (used by edit points, polyline)
    g.node = (cx, cy, h) => {
      ctx.clearRect(cx - h - w / 2, cy - h - w / 2, 2 * h + w, 2 * h + w);
      g.box(cx - h, cy - h, cx + h, cy + h);
    };
    // paint a list of whole pixels [[x, y], ...]
    g.pixels = (list, size) => { size = size || 1; ctx.fillStyle = g.fg; list.forEach(([x, y]) => ctx.fillRect(x, y, size, size)); };
    return g;
  }

  // Mouse pointer drawn pixel by pixel (used at 100 % and 125 %, where a
  // drawn outline is too small to come out clean). Tip at (x0, y0).
  // L: last row of the left edge, D: length of the 45 degree edge,
  // m: notch, h0: start of the short horizontal edge, rEnd: last row of the tail.
  function pointerPixels(x0, y0, P, filled) {
    const pts = new Map();
    const add = (x, y) => pts.set(x + ',' + y, [x, y]);
    for (let r = 0; r <= P.L; r++) add(0, r);
    for (let i = 0; i <= P.D; i++) add(i, i);
    for (let c = P.h0; c <= P.D; c++) add(c, P.D);
    for (let j = 0; j <= P.m; j++) add(j, P.L - j);
    const tl = (r) => P.m + Math.floor((r - (P.L - P.m) + 1) / 2);
    const tr = (r) => P.h0 + Math.floor((r - P.D) / 2);
    for (let r = P.L - P.m + 1; r <= P.rEnd; r++) add(tl(r), r);
    for (let r = P.D + 1; r <= P.rEnd; r++) add(tr(r), r);
    for (let c = tl(P.rEnd) + 1; c <= tr(P.rEnd) - 1; c++) add(c, P.rEnd + 1);
    if (filled) { // flood the outside, everything else is inside
      const W = P.D + 3, H = P.rEnd + 4, seen = new Set(['-1,-1']), stack = [[-1, -1]];
      while (stack.length) {
        const [x, y] = stack.pop();
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => {
          const nx = x + a, ny = y + b, key = nx + ',' + ny;
          if (nx < -1 || ny < -1 || nx > W || ny > H || seen.has(key) || pts.has(key)) return;
          seen.add(key); stack.push([nx, ny]);
        });
      }
      for (let y = 0; y <= P.rEnd + 1; y++) for (let x = 0; x <= P.D; x++) if (!seen.has(x + ',' + y)) add(x, y);
    }
    return [...pts.values()].map(([x, y]) => [x0 + x, y0 + y]);
  }

  // ------------------------------------------------------------------
  //  THE ICONS.  size = box in CSS pixels; draw(g) paints in screen pixels.
  // ------------------------------------------------------------------
  const ICONS = {

    'select': { size: 20, label: 'Select', draw(g) {
      if (g.cls === 0) return g.pixels(pointerPixels(5, 2, { L: 12, D: 8, m: 3, h0: 6, rEnd: 14 }));
      if (g.cls === 1) return g.pixels(pointerPixels(7, 3, { L: 15, D: 10, m: 4, h0: 7, rEnd: 18 }));
      if (g.cls === 2) return g.pixels(pointerPixels(8, 3, { L: 18, D: 12, m: 5, h0: 10, rEnd: 21 }), 2); // 2 px pen
      const { X, L, v } = g;
      const tx = X(5.5), ty = X(2.5);
      const H = v([13, 16, 19], () => L(13));   // left edge
      const D = v([9, 11, 13], () => L(9));     // 45 degree edge
      const a = v([3, 4, 5], () => L(3));       // inner corner
      const e = v([6, 8, 10], () => L(6));      // start of the horizontal edge
      const t = v([2, 3, 3], () => L(2));       // tail step (x), tail goes 2t down
      g.poly([[tx, ty], [tx, ty + H], [tx + a, ty + H - a], [tx + a + t, ty + H - a + 2 * t],
        [tx + e + t, ty + D + 2 * t], [tx + e, ty + D], [tx + D, ty + D]], true);
      g.stroke();
    } },

    'edit-points': { size: 20, label: 'Edit points', draw(g) {
      const { ctx, X, E, L, v, w } = g;
      const h = v([2, 2, 3], () => Math.round(2 * g.k));          // node half size
      const ax = X(4.5), ay = X(15.5), bx = X(15.5), by = X(4.5); // node centres
      const r = bx - ax;
      ctx.beginPath(); ctx.arc(bx, ay, r, Math.PI, 1.5 * Math.PI); g.stroke();
      g.node(ax, ay, h); g.node(bx, by, h);
      // filled pointer: the Select arrow, smaller and solid
      if (g.cls === 0 || g.cls === 1) {
        const px = g.cls === 0 ? pointerPixels(10, 7, { L: 10, D: 6, m: 3, h0: 5, rEnd: 10 }, true)
          : pointerPixels(12, 9, { L: 11, D: 7, m: 3, h0: 5, rEnd: 12 }, true);
        px.forEach(([x, y]) => ctx.clearRect(x - 1, y - 1, 3, 3)); // 1 px gap around the pointer
        return g.pixels(px);
      }
      const tx = E(10), ty = E(8);
      const H = v([10, 12, 15], () => L(10)), D = v([7, 9, 11], () => L(7)), a = v([3, 4, 5], () => L(3));
      const e = v([5, 6, 8], () => L(5)), t = v([2, 2, 3], () => L(2));
      const outline = () => g.poly([[tx, ty], [tx, ty + H], [tx + a, ty + H - a], [tx + a + t, ty + H - a + 2 * t],
        [tx + e + t, ty + D + 2 * t], [tx + e, ty + D], [tx + D, ty + D]], true);
      outline(); // first cut a gap of one line width around the pointer
      ctx.save(); ctx.globalCompositeOperation = 'destination-out'; g.stroke({ width: 2 * w, join: 'round' }); ctx.restore();
      outline();
      g.fill();
    } },

    'move-view': { size: 20, label: 'Move the view', draw(g) {
      const { ctx, X, E, k, v } = g;
      const p = v([3, 4, 4], () => Math.round(3 * k));     // finger pitch
      const r = p / 2;
      const x0 = v([5.5, 6.5, 8], () => X(5.5));           // left edge of index finger
      const tops = [4.5, 2.5, 3.5, 5.5].map((t) => X(t));
      const cy = tops.map((t) => t + r);
      const xR = x0 + 4 * p;
      const yB = X(17.5);
      const R = v([5.5, 7, 8], () => Math.round(5.5 * k));
      const yT = X(10.5);                                  // where the thumb meets the index finger
      const yD = v([10, 12, 15], () => E(10));             // lower end of the finger lines
      const Tq = v([4, 5, 6], () => Math.round(4.1 * k));   // thumb width (along a 45 degree line)
      const q1 = yT - x0, q2 = q1 + Tq;
      const S = x0 + yT - 1.3 * k, Dm = q1 + Tq / 2;
      const M = [(S - Dm) / 2, (S + Dm) / 2];
      const rt = Tq / (2 * Math.SQRT2);
      const S1 = x0 + yT + 5.9 * k;
      const P1 = [(S1 - q2) / 2, (S1 + q2) / 2];
      const P2 = [M[0] - rt / Math.SQRT2, M[1] + rt / Math.SQRT2];
      ctx.beginPath();
      ctx.moveTo(x0, yT);
      ctx.lineTo(x0, cy[0]);
      for (let i = 0; i < 4; i++) {
        if (i > 0) ctx.lineTo(x0 + i * p, cy[i]);
        ctx.arc(x0 + i * p + r, cy[i], r, Math.PI, 2 * Math.PI);
      }
      ctx.lineTo(xR, yB - R);
      ctx.arc(xR - R, yB - R, R, 0, Math.PI / 2);
      ctx.bezierCurveTo(xR - R - 2 * k, yB, P1[0] + 1.2 * k, P1[1] + 1.2 * k, P1[0], P1[1]);
      ctx.lineTo(P2[0], P2[1]);
      ctx.arc(M[0], M[1], rt, 0.75 * Math.PI, 1.75 * Math.PI);
      ctx.closePath();
      g.stroke({ join: 'round' });
      for (let i = 1; i < 4; i++) g.vline(Math.max(cy[i - 1], cy[i]), yD - g.w / 2, x0 + i * p);
    } },

    'rectangle': { size: 20, label: 'Rectangle', draw(g) {
      const { X } = g;
      g.box(X(3.5), X(5.5), X(16.5), X(14.5));
    } },

    'circle': { size: 20, label: 'Circle', draw(g) {
      const { ctx, X } = g;
      const a = X(3.5), b = X(16.5);
      ctx.beginPath(); ctx.arc((a + b) / 2, (a + b) / 2, (b - a) / 2, 0, 2 * Math.PI); g.stroke();
    } },

    'triangle': { size: 20, label: 'Triangle', draw(g) {
      const { X, n } = g;
      const l = X(2.5), rr = X(17.5), top = X(3.5), base = X(16.5);
      g.poly([[(l + rr) / 2, top], [rr, base], [l, base]], true);
      g.stroke();
    } },

    'revision-cloud': { size: 20, label: 'Revision cloud', draw(g) {
      const { ctx, X, E } = g;
      const x1 = E(4), x2 = E(16), y1 = E(6), y2 = E(14);
      const sT = y1 - X(4.5), sB = X(15.5) - y2, sL = x1 - X(2.5), sR = X(17.5) - x2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      const bump = (ax, ay, bx, by, s) => {
        const dx = bx - ax, dy = by - ay, c = Math.hypot(dx, dy);
        const ux = dx / c, uy = dy / c, nx = uy, ny = -ux; // outward normal
        const R = (c * c / 4 + s * s) / (2 * s);
        const cx = (ax + bx) / 2 - nx * (R - s), cyy = (ay + by) / 2 - ny * (R - s);
        ctx.arc(cx, cyy, R, Math.atan2(ay - cyy, ax - cx), Math.atan2(by - cyy, bx - cx), false);
      };
      const run = (ax, ay, bx, by, count, s) => {
        for (let i = 0; i < count; i++) {
          bump(ax + (bx - ax) * i / count, ay + (by - ay) * i / count,
            ax + (bx - ax) * (i + 1) / count, ay + (by - ay) * (i + 1) / count, s);
        }
      };
      run(x1, y1, x2, y1, 3, sT);
      run(x2, y1, x2, y2, 2, sR);
      run(x2, y2, x1, y2, 3, sB);
      run(x1, y2, x1, y1, 2, sL);
      ctx.closePath();
      g.stroke({ join: 'round' });
    } },

    'line': { size: 20, label: 'Line', draw(g) {
      const { X } = g;
      g.poly([[X(3.5), X(16.5)], [X(16.5), X(3.5)]]);
      g.stroke();
    } },

    'polyline': { size: 20, label: 'Polyline', draw(g) {
      const { X, v } = g;
      const h = v([2, 2, 3], () => Math.round(2 * g.k));
      const n1 = [X(6.5), X(6.5)], n2 = [X(12.5), X(13.5)];
      g.poly([[X(2.5), X(16.5)], n1, n2, [X(17.5), X(3)]]);
      g.stroke({ join: 'round' });
      g.node(n1[0], n1[1], h); g.node(n2[0], n2[1], h);
    } },

    'arrow': { size: 20, label: 'Arrow', draw(g) {
      const { X, L } = g;
      const x1 = X(3.5), y1 = X(16.5), x2 = X(16.5), y2 = X(3.5);
      const a = L(6);
      g.poly([[x1, y1], [x2, y2]]); g.stroke();
      g.hline(x2 - a, x2, y2); g.vline(y2, y2 + a, x2);
    } },

    'bent-line': { size: 20, label: 'Bent line', draw(g) {
      const { ctx, X } = g;
      const x1 = X(3.5), y1 = X(16.5), x2 = X(16.5), y2 = X(3.5);
      const f = 5 / 13;
      ctx.beginPath(); ctx.moveTo(x1, y1);
      ctx.bezierCurveTo(x1, y2 + (y1 - y2) * f, x1 + (x2 - x1) * f, y2, x2, y2);
      g.stroke({ cap: 'square' });
    } },

    'freehand-line': { size: 20, label: 'Freehand line', draw(g) {
      const { ctx, X, k } = g;
      const hx = X(7.5), hy = X(7.5), vy = X(12.5);
      const sx = (x) => hx + (x - 7.5) * k;
      const sy = (y) => hy + (y - 7.5) * (vy - hy) / 5;
      ctx.beginPath(); ctx.moveTo(sx(3.5), sy(16));
      ctx.bezierCurveTo(sx(4.5), sy(11), sx(5.5), sy(7.5), sx(7.5), sy(7.5));
      ctx.bezierCurveTo(sx(9.5), sy(7.5), sx(10.5), sy(12.5), sx(12.5), sy(12.5));
      ctx.bezierCurveTo(sx(14.5), sy(12.5), sx(15.5), sy(9), sx(16.5), sy(4));
      g.stroke({ cap: 'round', join: 'round' });
    } },

    'pipe': { size: 20, label: 'Pipe', draw(g) {
      const { ctx, X, L, v, w } = g;
      const o = X(2.5), i = X(10.5), c = X(12.5), e = X(17.5), m = X(6.5);
      const Ro = c - o, Ri = c - i, Rm = c - m;
      // outline
      g.hline(c, e, o); g.vline(o, i, e); g.hline(c, e, i);
      g.vline(c, e, o); g.hline(o, i, e); g.vline(c, e, i);
      ctx.beginPath(); ctx.arc(c, c, Ro, Math.PI, 1.5 * Math.PI); g.stroke();
      ctx.beginPath(); ctx.arc(c, c, Ri, Math.PI, 1.5 * Math.PI); g.stroke();
      // centre line: dash - gap - long dash round the bend - gap - dash.
      // The end dashes start on whole pixels and stick out past the pipe ends.
      const end = e + w / 2 + v([1, 1, 2], () => L(1));
      const S = end - c, A = Math.PI / 2 * Rm, T = 2 * S + A;
      const De = v([4, 5, 6], () => Math.round(S * 0.6)), gp = v([2, 2, 3], () => Math.max(2, L(1.6)));
      const Dm = T - 2 * De - 2 * gp;
      ctx.beginPath(); ctx.moveTo(end, m); ctx.lineTo(c, m);
      ctx.arc(c, c, Rm, 1.5 * Math.PI, Math.PI, true);
      ctx.lineTo(m, end);
      g.stroke({ dash: [De, gp, Dm, gp, De + 4] });
    } },

    'belt-conveyor': { size: 20, label: 'Belt conveyor', draw(g) {
      const { ctx, X, E, v, k } = g;
      const l = X(2.5), r = X(17.5);
      const t = v([5.5, 7.5, 9], () => X(6.5)), b = v([13.5, 17.5, 21], () => X(13.5));
      g.box(l, t, r, b);
      const ov = v([1, 1, 2], () => Math.max(1, Math.round(k)));
      g.vline(t - ov, b + ov, X(5.5)); g.vline(t - ov, b + ov, X(14.5));
      // "play" triangle: made of whole pixels where it is small, so it stays crisp
      if (g.cls === 0 || g.cls === 1) {
        const rows = g.cls === 0 ? 5 : 7, x0 = g.cls === 0 ? 9 : 11, y0 = (t + b) / 2 - 0.5 - (rows - 1) / 2;
        ctx.fillStyle = g.fg;
        for (let j = 0; j < rows; j++) ctx.fillRect(x0, y0 + j, Math.min(j, rows - 1 - j) + 1, 1);
      } else {
        const x1 = v([0, 0, 13], () => E(9)), x2 = v([0, 0, 18], () => E(12.5));
        const y1 = v([0, 0, 11], () => E(7.5)), y2 = v([0, 0, 19], () => E(12.5));
        g.poly([[x1, y1], [x2, (y1 + y2) / 2], [x1, y2]], true); g.fill();
      }
    } },

    'text': { size: 20, label: 'Text',
      pts(g) {
        const { X, v } = g;
        const l = X(3.5), r = X(16.5), t = X(3.5), bar = v([6.5, 8.5, 9], () => X(6.5));
        const s1 = X(8.5), s2 = X(11.5), b = X(16.5);
        return [[l, t], [r, t], [r, bar], [s2, bar], [s2, b], [s1, b], [s1, bar], [l, bar]];
      },
      draw(g) { g.poly(this.pts(g), true); g.stroke(); },
      after(g) { // light fill, put underneath the outline
        g.ctx.globalCompositeOperation = 'destination-over';
        g.poly(this.pts(g), true); g.fill(g.soft);
      } },

    'callout': { size: 20, label: 'Callout', draw(g) {
      const { ctx, X, E, L, v, w } = g;
      // circle (bigger than the reference so the "1" has room)
      const cx = v([11.5, 14.5, 17], () => X(11.5)), cy = v([8.5, 10.5, 13], () => X(8.5));
      const R = v([5, 6, 7], () => Math.round(5 * g.k));
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * Math.PI); g.stroke();
      // the number one
      const s1 = v([6.5, 7.5, 10], () => cy - L(2)), s2 = v([10.5, 13.5, 16], () => cy + L(2));
      g.vline(s1, s2, cx);
      const f = v([1, 2, 2], () => L(1.2));
      g.poly([[cx, s1], [cx - f, s1 + f]]); g.stroke({ cap: 'square' });
      // leader (45 degrees) and filled end square
      const q = v([3, 4, 4], () => L(3));                    // square size
      const qx2 = v([6, 8, 9], () => E(6)), qy1 = cy + (cx - qx2);
      const d = R / Math.SQRT2;
      g.poly([[qx2 - 0.5, qy1 + 0.5], [cx - d, cy + d]]); g.stroke();
      ctx.fillStyle = g.fg; ctx.fillRect(qx2 - q, qy1, q, q);
    } },

    'dimension': { size: 20, label: 'Dimension', draw(g) {
      const { X, L, v, w } = g;
      const y = X(10), xl = X(2.5), xr = X(17.5);
      const h = v([5, 6, 7], () => L(5)), a = v([3, 4, 4], () => L(3));
      g.vline(y - h, y + h, xl); g.vline(y - h, y + h, xr);
      g.hline(xl, xr, y);
      const tl = xl + w, tr = xr - w;
      g.poly([[tl + a, y - a], [tl, y], [tl + a, y + a]]); g.stroke({ cap: 'square' });
      g.poly([[tr - a, y - a], [tr, y], [tr - a, y + a]]); g.stroke({ cap: 'square' });
    } },

    'construction-line': { size: 20, label: 'Construction line', draw(g) {
      const { ctx, E, v, k, n } = g;
      const dia = v([4, 5, 6], () => Math.round(4 * k));
      const off = dia % 2 ? 0.5 : 0;
      const cx = Math.round(5 * k - off) + off, cy = Math.round(14 * k - off) + off;
      const x1 = k * 1, x2 = n - k * 1.5;
      g.poly([[x1, cy + (cx - x1) * 0.75], [x2, cy - (x2 - cx) * 0.75]]);
      g.stroke({ color: g.red });
      ctx.beginPath(); ctx.arc(cx, cy, dia / 2, 0, 2 * Math.PI); g.fill();
    } },

    'undo': { size: 18, label: 'Undo', draw(g) { drawUndo(g); } },
    'redo': { size: 18, label: 'Redo', draw(g) {
      g.ctx.translate(g.n, 0); g.ctx.scale(-1, 1); drawUndo(g);
    } },

    'snap': { size: 16, label: 'Snap (magnet)', draw(g) {
      const { ctx, X } = g;
      const a = X(3.5), b = X(6.5), c = X(9.5), d = X(12.5);
      const top = X(3.5), pole = X(6.5), bottom = X(12.5);
      const cx = (a + d) / 2, R = cx - a, r = cx - b, cyy = bottom - R;
      g.vline(top, cyy, a); g.vline(top, cyy, b); g.vline(top, cyy, c); g.vline(top, cyy, d);
      g.hline(a, b, top); g.hline(c, d, top);
      g.hline(a, b, pole); g.hline(c, d, pole);
      ctx.beginPath(); ctx.arc(cx, cyy, R, 0, Math.PI); g.stroke();
      ctx.beginPath(); ctx.arc(cx, cyy, r, 0, Math.PI); g.stroke();
    } },

    'grid': { size: 16, label: 'Grid', draw(g) {
      const { v, k, w, n } = g;
      const pitch = v([4, 5, 6], () => Math.round(4 * k));
      const start = v([2.5, 2.5, 3], () => {
        const s = (n - 3 * pitch) / 2; return w % 2 ? Math.floor(s) + 0.5 : Math.round(s);
      });
      const end = start + 3 * pitch;
      for (let i = 0; i < 4; i++) {
        g.hline(start, end, start + i * pitch);
        g.vline(start, end, start + i * pitch);
      }
    } },

    'axes': { size: 16, label: 'Axes', draw(g) {
      const { X, L, v, w } = g;
      const ox = X(3.5), oy = X(12.5), xe = X(13.5), ye = X(2.5);
      const a = v([2, 3, 3], () => L(2));
      g.vline(ye, oy - w, ox, g.green);
      g.poly([[ox - a, ye + a], [ox, ye], [ox + a, ye + a]]); g.stroke({ color: g.green, cap: 'square' });
      g.hline(ox, xe, oy, g.red);
      g.poly([[xe - a, oy - a], [xe, oy], [xe - a, oy + a]]); g.stroke({ color: g.red, cap: 'square' });
    } },

    'zero-point': { size: 16, label: 'Zero point', draw(g) {
      const { ctx, X, v } = g;
      const c = X(8), R = v([3, 4, 5], () => Math.round(3.25 * g.k));
      const tl = v([3, 4, 5], () => Math.round(3.5 * g.k));
      ctx.beginPath(); ctx.arc(c, c, R, 0, 2 * Math.PI); g.stroke();
      const w = g.w;
      g.vline(c - R - w, c - R - w - tl + 1, c); g.vline(c + R + w, c + R + w + tl - 1, c);
      g.hline(c - R - w, c - R - w - tl + 1, c); g.hline(c + R + w, c + R + w + tl - 1, c);
    } },

    'measure': { size: 16, label: 'Measure', draw(g) {
      const { X, v } = g;
      const p1 = [X(1.5), X(11.5)], p2 = [X(11.5), X(1.5)], p3 = [X(14.5), X(4.5)], p4 = [X(4.5), X(14.5)];
      g.poly([p1, p2, p3, p4], true); g.stroke();
      // ticks: long - short - long, perpendicular to the long edge
      const len = p2[0] - p1[0];
      const lo = v([2, 3, 3], () => Math.round(2 * g.k)), sh = v([1, 1, 2], () => Math.max(1, Math.round(g.k)));
      [[0.2, lo], [0.5, sh], [0.8, lo]].forEach(([f, l]) => {
        const s = Math.round(len * f);
        const x = p1[0] + s, y = p1[1] - s;
        g.poly([[x, y], [x + l, y + l]]); g.stroke({ cap: 'square' });
      });
    } },

    'settings': { size: 16, label: 'Settings', draw(g) {
      // Gear made only of straight and 45 degree edges. At 100 % and 125 % every
      // corner sits on a pixel centre, so the edges come out as clean pixel steps.
      // hw: half width of the straight teeth, Ab/Ro: where they start/end,
      // d: half width of the slanted teeth (in x - y), B/S: where they start/end (in x + y).
      const { ctx, k } = g;
      const P = g.v([
        { c: 7.5, hw: 1, Ab: 4, Ro: 7, d: 2, B: 6, S: 10, Rh: 2 },
        { c: 9.5, hw: 1, Ab: 5, Ro: 8, d: 2, B: 8, S: 12, Rh: 2 },
        { c: 12, hw: 2, Ab: 7, Ro: 10, d: 3, B: 11, S: 14, Rh: 3 },
      ], () => ({ c: g.X(8), hw: Math.round(k), Ab: Math.round(5 * k), Ro: Math.round(7 * k), d: Math.round(2 * k),
        B: Math.round(6 * k), S: Math.round(10 * k), Rh: Math.round(2 * k) }));
      const quarter = [[P.Ab, -P.hw], [P.Ro, -P.hw], [P.Ro, P.hw], [P.Ab, P.hw],
        [(P.B + P.d) / 2, (P.B - P.d) / 2], [(P.S + P.d) / 2, (P.S - P.d) / 2],
        [(P.S - P.d) / 2, (P.S + P.d) / 2], [(P.B - P.d) / 2, (P.B + P.d) / 2]];
      const pts = [];
      for (let q = 0; q < 4; q++) {
        quarter.forEach(([x, y]) => {
          let a = x, b = y;
          for (let r = 0; r < q; r++) { const t = a; a = -b; b = t; }
          pts.push([P.c + a, P.c + b]);
        });
      }
      g.poly(pts, true); g.stroke();
      ctx.beginPath(); ctx.arc(P.c, P.c, P.Rh, 0, 2 * Math.PI); g.stroke();
    } },
  };

  function drawUndo(g) {
    const { ctx, X, E, L, v } = g;
    const y1 = X(6.5), y2 = X(14.5), xt = X(3.5), xc = X(10.5);
    const R = (y2 - y1) / 2;
    const a = v([3, 4, 4], () => L(3));
    const xe = E(8);
    g.hline(xt, xc, y1);
    ctx.beginPath(); ctx.arc(xc, y1 + R, R, -Math.PI / 2, Math.PI / 2); g.stroke();
    ctx.fillStyle = g.fg; ctx.fillRect(xe, y2 - g.w / 2, xc - xe, g.w);
    g.poly([[xt + a, y1 - a], [xt, y1], [xt + a, y1 + a]]); g.stroke({ cap: 'square' });
  }

  // ------------------------------------------------------------------
  //  Rendering
  // ------------------------------------------------------------------
  const DEFAULTS = { red: '#dc2626', green: '#16a34a' };

  function colorsFor(el, overrides) {
    const cs = el ? getComputedStyle(el) : null;
    const fg = (overrides && overrides.fg) || (cs ? cs.color : '#1e1e1e');
    const red = (overrides && overrides.red) || (cs && cs.getPropertyValue('--icon-red').trim()) || DEFAULTS.red;
    const green = (overrides && overrides.green) || (cs && cs.getPropertyValue('--icon-green').trim()) || DEFAULTS.green;
    return { fg, red, green, soft: withAlpha(fg, 0.34) };
  }

  function withAlpha(color, a) {
    const m = /rgba?\(([^)]+)\)/.exec(color);
    if (m) { const p = m[1].split(',').map((s) => parseFloat(s)); return `rgba(${p[0]},${p[1]},${p[2]},${a})`; }
    const h = /^#([0-9a-f]{6})$/i.exec(color);
    if (h) { const x = parseInt(h[1], 16); return `rgba(${x >> 16},${(x >> 8) & 255},${x & 255},${a})`; }
    return color;
  }

  // Number of screen pixels for an icon of `size` CSS px. When the button's
  // size in screen pixels is even, the icon gets an even size too (and odd with
  // odd), so it can sit exactly in the middle.
  function pixelSize(size, dpr, boxPx) {
    let n = Math.round(size * dpr);
    if (boxPx && (boxPx - n) % 2 !== 0) n -= 1;
    return n;
  }

  // Paint icon `name` into a 2D context at n x n screen pixels.
  function paint(ctx, name, n, colors) {
    const icon = ICONS[name];
    if (!icon) throw new Error('Unknown icon: ' + name);
    ctx.save();
    ctx.clearRect(0, 0, n, n);
    const g = makeHelper(ctx, n, icon.size, colors);
    icon.draw(g);
    ctx.restore();
    darken(ctx, n, g.w);
    if (icon.after) { ctx.save(); icon.after(g); ctx.restore(); } // e.g. a see-through fill, not darkened
  }

  // Thin antialiased lines (curves, slants) look lighter than solid straight
  // lines. Make every partly covered pixel a bit more opaque; fully covered and
  // empty pixels stay exactly as they are, so straight lines are untouched.
  const TUNE = { gamma: [2.0, 1.6, 1.4] };
  function darken(ctx, n, w) {
    const gm = TUNE.gamma[Math.min(w, 3) - 1];
    if (!gm || gm === 1) return;
    const img = ctx.getImageData(0, 0, n, n), d = img.data;
    for (let i = 3; i < d.length; i += 4) {
      const a = d[i];
      if (a > 0 && a < 255) d[i] = Math.round(255 * (1 - Math.pow(1 - a / 255, gm)));
    }
    ctx.putImageData(img, 0, 0);
  }

  const mounted = new Set();
  let observer = null;

  function mount(canvas, opts) {
    opts = opts || {};
    const name = canvas.dataset.icon;
    const icon = ICONS[name];
    if (!icon) return;
    const dpr = window.devicePixelRatio || 1;
    const parent = canvas.parentElement;
    let boxPx = 0;
    if (parent && !opts.noCentre) {
      const ps = getComputedStyle(parent);
      const inner = parent.clientHeight - parseFloat(ps.paddingTop) - parseFloat(ps.paddingBottom);
      if (inner > 0) boxPx = Math.round(inner * dpr);
    }
    const n = opts.pixels || pixelSize(icon.size, dpr, boxPx);
    canvas.style.width = canvas.style.height = (n / dpr) + 'px';
    canvas.style.display = 'block';
    canvas._iconPx = n;
    redraw(canvas, n);
    mounted.add(canvas);
    if (observer) { try { observer.observe(canvas, { box: 'device-pixel-content-box' }); } catch (e) { /* older browser */ } }
  }

  function redraw(canvas, n) {
    n = n || canvas._iconPx;
    if (canvas.width !== n) canvas.width = n;
    if (canvas.height !== n) canvas.height = n;
    const ctx = canvas.getContext('2d', { willReadFrequently: true }); // CPU drawing: exact, repeatable antialiasing
    paint(ctx, canvas.dataset.icon, n, colorsFor(canvas));
  }

  function mountAll(root) {
    (root || document).querySelectorAll('canvas[data-icon]').forEach((c) => mount(c));
  }
  function redrawAll() { mounted.forEach((c) => { if (c.isConnected) redraw(c); else mounted.delete(c); }); }
  function remountAll() { mounted.forEach((c) => { if (c.isConnected) mount(c); else mounted.delete(c); }); }

  // If the browser reports that a canvas covers a different number of screen
  // pixels than planned, redraw it at the true number (keeps it 1:1 sharp).
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver((entries) => {
      for (const en of entries) {
        const b = en.devicePixelContentBoxSize && en.devicePixelContentBoxSize[0];
        if (!b) continue;
        const c = en.target, real = Math.round(b.inlineSize);
        c._realPx = real;
        if (real > 0 && real !== c.width) { c._iconPx = real; redraw(c, real); }
      }
    });
  }

  // Redraw when the window moves to a screen with another scaling, or when the
  // system switches between light and dark.
  function watchScale() {
    const mq = matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    const onChange = () => { mq.removeEventListener('change', onChange); remountAll(); watchScale(); };
    mq.addEventListener('change', onChange);
  }
  if (typeof window !== 'undefined' && window.matchMedia) {
    watchScale();
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => setTimeout(redrawAll, 0));
  }

  global.ToolbarIcons = { ICONS, TUNE, mount, mountAll, redraw, redrawAll, remountAll, paint, pixelSize, colorsFor };
})(window);
