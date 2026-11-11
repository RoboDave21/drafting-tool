'use strict';
/*
 * tests/icons/set-l/set-l.js: icon Set L ("solid"), round 115b. Research only: the app's icons are not changed.
 * The language: icons of only straight lines are not part of the set (1 px, crisp, as today). Icons with bends get ONE
 * fuller outline width W for their whole outline, straights included: 1.4 px at 100 % (the smallest width at which the
 * weakest spot of every bend keeps a dark core of about 0.75), 2 screen px at 125 / 150 %. Straights of the outline sit on
 * pixel centres at 100 % (a full core pixel with a faint 0.2 pixel on each side, symmetric) and on whole pixels at 125 /
 * 150 % (2 full pixels). Details (the pipe's centre line, finger seams, the callout's 1, the snap point's cross, the pivot)
 * stay 1 screen px hairlines or filled marks on whole pixels, full strength.
 * Each icon is drawn once on its grid for 100 % and redrawn for 125 / 150 % in screen pixels: a map per axis puts every
 * listed key line where its kind wants it (o: an outline line, h: a hairline, e: the edge of a filled mark), symmetric
 * about the icon's middle unless a scaling has its own value, and everything between in proportion.
 * Contract: ICON_SETS.L.icons[id](dpr) returns a complete <svg> of 20, 16 or 13 CSS px, currentColor, class ipink on the
 * snap point's pink parts.
 */
(function () {
  window.ICON_SETS = window.ICON_SETS || {};
  const W1 = 1.4;
  const norm = function (d) { d = d || 1; return d < 1.1 ? 1 : d < 1.4 ? 1.25 : 1.5; };
  const sw = function (d) { return d === 1 ? W1 : 2; };
  const r3 = function (v) { return +(+v).toFixed(3); };

  // the map of one axis: grid units of the 100 % drawing -> screen px of scaling d
  function axis(size, d, knots) {
    const S = size * d, C = S / 2;
    const pts = (knots || []).map(function (k) {
      const u = k[0], kind = k[1], ov = k[2];
      if (ov && ov[d] != null) return [u, ov[d]];
      if (d === 1) return [u, u];
      const t = (u - size / 2) * d;
      const f = kind === 'h' ? 0.5 : kind === 'o' ? (sw(d) % 2 ? 0.5 : 0) : kind === 'e' ? 0 : null;
      if (f === null) return [u, C + t];
      const base = (((f - C) % 1) + 1) % 1, a = Math.abs(t);
      const lo = Math.floor(a - base) + base, hi = lo + 1;
      return [u, C + Math.sign(t) * (a - lo <= hi - a ? lo : hi)];
    }).sort(function (p, q) { return p[0] - q[0]; });
    return function (u) {
      if (!pts.length) return C + (u - size / 2) * d;
      if (u <= pts[0][0]) return pts[0][1] + (u - pts[0][0]) * d;
      for (let i = 1; i < pts.length; i++) if (u <= pts[i][0]) { const p = pts[i - 1], q = pts[i]; return q[0] === p[0] ? q[1] : p[1] + (q[1] - p[1]) * (u - p[0]) / (q[0] - p[0]); }
      const p = pts[pts.length - 1]; return p[1] + (u - p[0]) * d;
    };
  }
  // a path through the two axis maps (absolute output); an arc's radii follow its mapped ends
  function mapPath(dd, fx, fy, d) {
    const tok = dd.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) || [], out = [];
    let i = 0, cmd = '', x = 0, y = 0, sx = 0, sy = 0;
    const num = function () { return parseFloat(tok[i++]); }, isNum = function () { return i < tok.length && !/[a-zA-Z]/.test(tok[i]); };
    const P = function (X, Y) { return r3(fx(X)) + ' ' + r3(fy(Y)); };
    while (i < tok.length) {
      if (/[a-zA-Z]/.test(tok[i])) cmd = tok[i++];
      const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase();
      if (C === 'Z') { out.push('Z'); x = sx; y = sy; continue; }
      do {
        if (C === 'M' || C === 'L') {
          let X = num(), Y = num(); if (rel) { X += x; Y += y; }
          out.push(C + P(X, Y)); x = X; y = Y;
          if (C === 'M') { sx = x; sy = y; cmd = rel ? 'l' : 'L'; }
        } else if (C === 'H') { let X = num(); if (rel) X += x; out.push('L' + P(X, y)); x = X; }
        else if (C === 'V') { let Y = num(); if (rel) Y += y; out.push('L' + P(x, Y)); y = Y; }
        else if (C === 'C' || C === 'S' || C === 'Q') {
          const n = C === 'C' ? 3 : 2, a = [];
          for (let k = 0; k < n; k++) { let X = num(), Y = num(); if (rel) { X += x; Y += y; } a.push(P(X, Y)); if (k === n - 1) { x = X; y = Y; } }
          out.push(C + a.join(' '));
        } else if (C === 'A') {
          const rx = num(), ry = num(), rot = num(), la = num(), sf = num(); let X = num(), Y = num(); if (rel) { X += x; Y += y; }
          const dx = Math.abs(X - x), dy = Math.abs(Y - y);
          let kx = dx > 0.01 ? Math.abs(fx(X) - fx(x)) / dx : null, ky = dy > 0.01 ? Math.abs(fy(Y) - fy(y)) / dy : null;
          if (kx === null) kx = ky === null ? d : ky; if (ky === null) ky = kx;
          if (Math.abs(rx - ry) < 1e-6 && dx > 0.01 && dy > 0.01 && Math.abs(dx - dy) > 0.01) { kx = ky = (kx + ky) / 2; } // a circle arc that is not a quarter keeps round
          out.push('A' + r3(rx * kx) + ' ' + r3(ry * ky) + ' ' + rot + ' ' + la + ' ' + sf + ' ' + P(X, Y)); x = X; y = Y;
        } else i++;
      } while (isNum());
    }
    return out.join('');
  }
  // one icon: size (CSS px), scaling, knots per axis, body(g) returns the inner markup
  function icon(size, dpr, kx, ky, body) {
    const d = norm(dpr), S = size * d, X = axis(size, d, kx), Y = axis(size, d, ky || kx);
    const g = {
      d: d, S: S, W: sw(d), X: X, Y: Y,
      p: function (s) { return mapPath(s, X, Y, d); },
      path: function (s, extra) { return '<path' + (extra ? ' ' + extra : '') + ' d="' + mapPath(s, X, Y, d) + '"/>'; },
      raw: function (s, extra) { return '<path' + (extra ? ' ' + extra : '') + ' d="' + s + '"/>'; },
      hair: function (s, extra) { return '<path stroke-width="1" stroke-linecap="butt"' + (extra ? ' ' + extra : '') + ' d="' + s + '"/>'; },
      box: function (x0, y0, x1, y1, extra) { return '<path fill="currentColor" stroke="none"' + (extra ? ' ' + extra : '') + ' d="M' + r3(x0) + ' ' + r3(y0) + 'H' + r3(x1) + 'V' + r3(y1) + 'H' + r3(x0) + 'Z"/>'; }
    };
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + S + ' ' + S + '" fill="none" stroke="currentColor" stroke-width="' + g.W +
      '" stroke-linecap="round" stroke-linejoin="round">' + body(g) + '</svg>';
  }
  const per = function (a, b, c) { return { 1: a, 1.25: b, 1.5: c }; };
  const ring = function (cx, cy, rx, ry) { return 'M' + (cx - rx) + ' ' + cy + 'A' + rx + ' ' + ry + ' 0 1 1 ' + (cx + rx) + ' ' + cy + 'A' + rx + ' ' + ry + ' 0 1 1 ' + (cx - rx) + ' ' + cy + 'Z'; };

  // a cloud: round bumps whose circles sit on a rectangle (cx, cy, r in order clockwise from the top left); the outline is
  // the outside of the circles, so every corner is a bump and every cusp is where two neighbouring circles meet
  function puff(C) {
    const n = C.length, mx = C.reduce(function (a, c) { return a + c[0]; }, 0) / n, my = C.reduce(function (a, c) { return a + c[1]; }, 0) / n;
    const meet = function (a, b) { // the intersection of circles a and b farther from the middle
      const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy), l = (a[2] * a[2] - b[2] * b[2] + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a[2] * a[2] - l * l));
      const px = a[0] + l * dx / d, py = a[1] + l * dy / d, p1 = [px - h * dy / d, py + h * dx / d], p2 = [px + h * dy / d, py - h * dx / d];
      return Math.hypot(p1[0] - mx, p1[1] - my) > Math.hypot(p2[0] - mx, p2[1] - my) ? p1 : p2;
    };
    const P = C.map(function (c, i) { return meet(c, C[(i + 1) % n]); });
    let s = 'M' + r3(P[n - 1][0]) + ' ' + r3(P[n - 1][1]);
    C.forEach(function (c, i) {
      const a = P[(i + n - 1) % n], b = P[i];
      let t0 = Math.atan2(a[1] - c[1], a[0] - c[0]), t1 = Math.atan2(b[1] - c[1], b[0] - c[0]), span = t1 - t0;
      while (span <= 0) span += 2 * Math.PI;
      s += 'A' + c[2] + ' ' + c[2] + ' 0 ' + (span > Math.PI ? 1 : 0) + ' 1 ' + r3(b[0]) + ' ' + r3(b[1]);
    });
    return s + 'Z';
  }
  const grid = function (xs, ys, r) { // circles on the edge of a grid of centres, clockwise from the top left
    const C = [];
    xs.forEach(function (x) { C.push([x, ys[0], r]); });
    ys.slice(1).forEach(function (y) { C.push([xs[xs.length - 1], y, r]); });
    xs.slice(0, -1).reverse().forEach(function (x) { C.push([x, ys[ys.length - 1], r]); });
    ys.slice(1, -1).reverse().forEach(function (y) { C.push([xs[0], y, r]); });
    return C;
  };

  // redo (and undo, its mirror): a circle r 5.5 round the middle, open at the upper right, its end running into an L-shaped
  // head whose two arms are straight (crisp); today's idea of ICON.redo
  function turnArrow(dpr, mirror) {
    const K = [[2.5, 'o'], [13.5, 'o']];
    return icon(16, dpr, K, K, function (g) {
      const f = function (x) { return mirror ? 16 - x : x; };
      const sx = mirror ? '0' : '1';
      const a0 = 20 * Math.PI / 180, a1 = -50 * Math.PI / 180, r = 5.5;
      const ps = [8 + r * Math.cos(a0), 8 + r * Math.sin(a0)], pe = [8 + r * Math.cos(a1), 8 + r * Math.sin(a1)];
      const t = [-Math.sin(a1), Math.cos(a1)];
      const q = [13.5, 6.5], c1 = [pe[0] + 0.8 * t[0], pe[1] + 0.8 * t[1]], c2 = [q[0] - 0.6, q[1] - 0.6];
      const body = 'M' + r3(f(ps[0])) + ' ' + r3(ps[1]) + 'A5.5 5.5 0 1 ' + sx + ' ' + r3(f(pe[0])) + ' ' + r3(pe[1]) +
        'C' + r3(f(c1[0])) + ' ' + r3(c1[1]) + ' ' + r3(f(c2[0])) + ' ' + r3(c2[1]) + ' ' + f(q[0]) + ' ' + q[1];
      const head = 'M' + f(13.5) + ' 3V6.5H' + f(10);
      return g.path(body) + g.path(head);
    });
  }

  // the opacity field icon (13 CSS px), drawn per scaling in whole screen pixels: a 4 x 4 lattice, no frame
  function lattice(dpr, alt) {
    const d = norm(dpr), S = 13 * d;
    const L = { 1: [2, 3, 1], 1.25: [3, 4, 1], 1.5: [3, 5, 1] }[d]; // square, pitch, offset
    const P = alt ? { 1: [3, 0], 1.25: [4, 0], 1.5: [4, 2] }[d] : null; // halftone: cell, offset
    let s = '';
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const k = i + j; // 0 top left .. 6 bottom right
      if (!alt) {
        const a = 0.14 + 0.86 * k / 6, x = L[2] + i * L[1], y = L[2] + j * L[1];
        s += '<path fill="currentColor"' + (a < 0.999 ? ' fill-opacity="' + a.toFixed(2) + '"' : '') + ' d="M' + x + ' ' + y + 'h' + L[0] + 'v' + L[0] + 'h-' + L[0] + 'z"/>';
      } else {
        const c = P[0], sizes = { 3: [1, 1, 1, 2, 2, 3, 3], 4: [1, 2, 2, 2, 3, 4, 4] }[c];
        const z = d === 1.5 && c === 4 ? [1, 1, 2, 2, 3, 4, 4][k] : sizes[k];
        const o = Math.floor((c - z) / 2), x = P[1] + i * c + o, y = P[1] + j * c + o;
        s += '<path fill="currentColor" d="M' + x + ' ' + y + 'h' + z + 'v' + z + 'h-' + z + 'z"/>';
      }
    }
    return '<svg width="13" height="13" viewBox="0 0 ' + S + ' ' + S + '" stroke="none">' + s + '</svg>';
  }

  const icons = {
    // the pipe: 8 px between its walls (2.5 / 10.5), the bend concentric round 13.5 / 13.5 (radii 11 / 7 / 3, so the dot at
    // 45 degrees lands on a pixel's middle), the centre line a hairline: a dash, a dot in the middle of the bend, a dash,
    // each dash ending 1 clear px before the end walls (a thin detail); per scaling the walls 9 / 11 screen px apart (odd, so the centre
    // line has a middle pixel) with equal clear gaps on both sides
    pipe: function (dpr) {
      const K = [[2.5, 'o', per(2.5, 3, 4)], [6.5, 'h', per(6.5, 7.5, 9.5)], [10.5, 'o', per(10.5, 12, 15)], [13.5, 'c', per(13.5, 17.5, 20)], [17.5, 'o', per(17.5, 22, 26)]];
      return icon(20, dpr, K, K, function (g) {
        const o = g.X(2.5), m = g.X(6.5), i = g.X(10.5), c = g.X(13.5), e = g.X(17.5);
        const ro = c - o, ri = c - i, rc = c - m;
        const wall = 'M' + e + ' ' + o + 'H' + c + 'A' + ro + ' ' + ro + ' 0 0 0 ' + o + ' ' + c + 'V' + e + 'H' + i + 'V' + c + 'A' + ri + ' ' + ri + ' 0 0 1 ' + c + ' ' + i + 'H' + e + 'Z';
        const clear = Math.floor(1 * g.d), xe = Math.floor(e - g.W / 2 - clear + 0.01);
        const dot = g.d === 1.5 ? 2 : 1, gap = Math.round(1.5 * g.d);
        const q = c - rc / Math.SQRT2; // the 45 degree point of the centre line
        const d0 = dot === 1 ? Math.floor(q) : Math.round(q) - 1;
        const del = (gap + dot / 2) / rc, a1 = -3 * Math.PI / 4 + del, a2 = -3 * Math.PI / 4 - del;
        const pt = function (a) { return r3(c + rc * Math.cos(a)) + ' ' + r3(c + rc * Math.sin(a)); };
        const line = 'M' + xe + ' ' + m + 'H' + c + 'A' + rc + ' ' + rc + ' 0 0 0 ' + pt(a1) + 'M' + m + ' ' + xe + 'V' + c + 'A' + rc + ' ' + rc + ' 0 0 1 ' + pt(a2);
        return g.raw(wall) + g.hair(line) + g.box(d0, d0, d0 + dot, d0 + dot);
      });
    },
    // the hand: four fingers (3 px apart at 100 %), round tips, a round palm (one arc from the little finger's side to the
    // thumb, no flat bottom), the thumb at 45 degrees; the finger seams are hairlines. Per scaling the fingers get equal clear
    // insides where they can (125 %: 2 / 3 / 3 / 2, 150 %: 3 / 3 / 3 / 3 clear px)
    hand: function (dpr) {
      const KX = [[5.5, 'o', per(5.5, 7, 8)], [8.5, 'h', per(8.5, 10.5, 12.5)], [11.5, 'h', per(11.5, 14.5, 16.5)], [14.5, 'h', per(14.5, 18.5, 20.5)], [17.5, 'o', per(17.5, 22, 25)]];
      const KY = [[2.5, 'o'], [17.5, 'o']];
      return icon(20, dpr, KX, KY, function (g) {
        const s = 5.5 / Math.SQRT2, bx = r3(12 - s), by = r3(12 + s);
        const t = 1.45 * Math.SQRT2; // the thumb's width across, 2.9 px
        const tx = 2.8, ty = r3(2.8 + (by - bx)); // the thumb's outer line runs at 45 degrees from the palm to its tip
        const ix = r3(tx + t), iy = r3(ty - t);
        const out = 'M5.5 ' + r3(iy + (5.5 - ix)) + // the thumb's inner line meets the index finger

          'V6A1.5 1.5 0 0 1 8.5 6V4A1.5 1.5 0 0 1 11.5 4V5A1.5 1.5 0 0 1 14.5 5V7A1.5 1.5 0 0 1 17.5 7V12A5.5 5.5 0 0 1 ' + bx + ' ' + by +
          'L' + tx + ' ' + ty + 'A1.45 1.45 0 0 1 ' + ix + ' ' + iy + 'Z';
        const sx = [8.5, 11.5, 14.5].map(g.X), top = [g.Y(6), g.Y(5), g.Y(7)].map(function (v) { return Math.round(v); }), bot = Math.round(g.Y(10));
        const seams = sx.map(function (x, k) { return 'M' + x + ' ' + top[k] + 'V' + bot; }).join('');
        return g.path(out) + g.hair(seams);
      });
    },
    // the magnet: simplified for the fuller line (an outlined horseshoe's legs had no clear inside at 1.4 px): one U-shaped
    // line and two filled pole tips
    magnet: function (dpr) {
      const KX = [[3.5, 'o'], [12.5, 'o']];
      const KY = [[5, 'e'], [12.5, 'o']];
      return icon(16, dpr, KX, KY, function (g) {
        const l = g.X(3.5), r = g.X(12.5), cx = (l + r) / 2, rr = (r - l) / 2, b = g.Y(12.5), top = g.Y(5), cy = b - rr;
        const u = 'M' + l + ' ' + top + 'V' + r3(cy) + 'A' + rr + ' ' + rr + ' 0 0 0 ' + r + ' ' + r3(cy) + 'V' + top;
        let bw = Math.round(3 * g.d); if (((l - bw / 2) % 1 + 1) % 1) bw += 3 * g.d > bw ? 1 : -1; // the pole tips square, centred on the legs
        const tb = top - bw;
        return g.raw(u) + g.box(l - bw / 2, tb, l + bw / 2, top) + g.box(r - bw / 2, tb, r + bw / 2, top);
      });
    },
    // undo: today's hook (ICON.undo): a chevron head at the upper left, a straight shaft, a U on the right turning back;
    // the U as large as 16 px allows (r 4), the chevron's arms at 45 degrees through pixel middles
    undo: function (dpr) {
      return icon(16, dpr, [[2.5, 'o'], [5.5, 'o'], [13.5, 'o']], [[5.5, 'o'], [13.5, 'o']], function (g) {
        const tx = g.X(2.5), ty = g.Y(5.5), b = g.Y(13.5), r = (b - ty) / 2, cx = g.X(13.5) - r, a = g.X(5.5) - tx, ex = r3(g.X(6.5));
        return g.raw('M' + tx + ' ' + ty + 'H' + cx + 'A' + r + ' ' + r + ' 0 0 1 ' + cx + ' ' + b + 'H' + ex) +
          g.raw('M' + (tx + a) + ' ' + (ty - a) + 'L' + tx + ' ' + ty + 'L' + (tx + a) + ' ' + (ty + a));
      });
    },
    redo: function (dpr) { return turnArrow(dpr, false); },
    // rotate by reference: today's drawing (three quarters of a circle r 5.5 round the middle, the arrow at the bottom
    // pointing left) with the fuller line, a shorter head so it stays inside 16 px, the 2 x 2 pivot on whole pixels
    rotref: function (dpr) {
      const KX = [[2.5, 'o'], [6.5, 'o'], [7, 'e'], [9, 'e'], [13.5, 'o']];
      const KY = [[2.5, 'o'], [7, 'e'], [9, 'e'], [13.5, 'o']];
      return icon(16, dpr, KX, KY, function (g) {
        return g.path('M2.5 8A5.5 5.5 0 1 1 8 13.5H6.5M8 12L6.5 13.5 8 15') + g.box(g.X(7), g.Y(7), g.X(9), g.Y(9));
      });
    },
    // circle and oval: no centre dot; the top / bottom / sides a quarter pixel off the pixel centre (100 %), so the
    // cardinal points and the diagonals have the same dark core
    circle: function (dpr) {
      const K = [[3.75, 'o'], [16.25, 'o']];
      return icon(20, dpr, K, K, function (g) { return g.path(ring(10, 10, 6.25, 6.25)); });
    },
    oval: function (dpr) {
      return icon(20, dpr, [[2.75, 'o'], [17.25, 'o']], [[4.75, 'o'], [15.25, 'o']], function (g) { return g.path(ring(10, 10, 7.25, 5.25)); });
    },
    // the rounded rectangle: exactly the outer box of the crisp rectangle beside it (3.5 .. 16.5 / 5.5 .. 14.5 at 100 %; at
    // 125 / 150 % the box today's code draws that rectangle in), corners r 3
    round: function (dpr) {
      return icon(20, dpr, [[3.5, 'o', per(3.5, 5, 6)], [16.5, 'o', per(16.5, 21, 24)]], [[5.5, 'o', per(5.5, 8, 9)], [14.5, 'o', per(14.5, 18, 21)]], function (g) {
        const a = g.X(3.5), b = g.X(16.5), c = g.Y(5.5), e = g.Y(14.5), r = 3 * g.d, R = r + ' ' + r + ' 0 0 1 ';
        return g.raw('M' + a + ' ' + (c + r) + 'A' + R + (a + r) + ' ' + c + 'H' + (b - r) + 'A' + R + b + ' ' + (c + r) + 'V' + (e - r) + 'A' + R + (b - r) + ' ' + e + 'H' + (a + r) + 'A' + R + a + ' ' + (e - r) + 'Z');
      });
    },
    // freehand: the plain wave you liked (B), round ends
    free: function (dpr) {
      return icon(20, dpr, [[7.5, 'o'], [12.5, 'o']], [[7.5, 'o'], [12.5, 'o']], function (g) {
        return g.path('M3.5 16C4.5 11 5.5 7.5 7.5 7.5S10.5 12.5 12.5 12.5 15.5 9 16.5 4');
      });
    },
    // the callout: a ring r 5.25 (room for the 1 with 2 clear px above and below), a 45 degree leader through pixel middles
    // to a filled 3 x 3 dot; the 1 drawn in full black on whole pixels (1 px wide; 2 px at 150 %, where 1 px cannot be centred)
    callout: function (dpr) {
      const KX = [[5, 'e'], [6.25, 'o'], [16.75, 'o']];
      const KY = [[2.25, 'o'], [12.75, 'o']];
      return icon(20, dpr, KX, KY, function (g) {
        const x0 = g.X(6.25), x1 = g.X(16.75), y0 = g.Y(2.25), y1 = g.Y(12.75), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2, ry = (y1 - y0) / 2;
        const ringP = 'M' + x0 + ' ' + cy + 'A' + rx + ' ' + ry + ' 0 1 1 ' + x1 + ' ' + cy + 'A' + rx + ' ' + ry + ' 0 1 1 ' + x0 + ' ' + cy + 'Z';
        const a = 3 * Math.PI / 4, lx = cx + rx * Math.cos(a), ly = cy + ry * Math.sin(a);
        const ds = Math.round(3 * g.d - 0.01), dx1 = g.X(5), dy0 = Math.round(ly + lx - dx1), dx0 = dx1 - ds, dy1 = dy0 + ds; // a square dot, its corner on the 45 degree leader
        const leader = 'M' + r3(lx) + ' ' + r3(ly) + 'L' + r3(dx1 + 0.5 * g.d) + ' ' + r3(dy0 - 0.5 * g.d);
        // the 1: its stem as high as 5 px at 100 %, an odd or even number of pixels so it sits exactly in the ring's middle
        const w = g.d === 1.5 ? 2 : 1, s0 = Math.round(cx - w / 2);
        let hs = Math.round(5 * g.d); if ((cy - hs / 2) % 1) hs += (5 * g.d > hs ? 1 : -1);
        const t0 = cy - hs / 2, t1 = t0 + hs, f0 = t0 + Math.ceil(w / 2);
        const one = g.box(s0, t0, s0 + w, t1) + g.box(s0 - w, f0, s0, f0 + w);
        return g.raw(ringP) + g.raw(leader) + g.box(dx0, dy0, dx1, dy1) + one;
      });
    },
    // the snap point: the two lines of the corner and the pink cross as crisp hairlines (as today), the pink ring with the
    // fuller line; per scaling the ring an odd number of screen px across, so the cross runs through its middle
    snappt: function (dpr) {
      const KX = [[2, 'e'], [8, 'e'], [9.75, 'o', per(9.75, 12, 15)], [13.5, 'h'], [17.25, 'o', per(17.25, 21, 26)], [19, 'e']];
      const KY = [[2, 'e'], [3.75, 'o', per(3.75, 5, 6)], [7.5, 'h'], [11.25, 'o', per(11.25, 14, 17)], [13, 'e'], [19, 'e']];
      return icon(20, dpr, KX, KY, function (g) {
        const x0 = g.X(9.75), x1 = g.X(17.25), y0 = g.Y(3.75), y1 = g.Y(11.25), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2, ry = (y1 - y0) / 2;
        const hx = g.X(13.5), hy = g.Y(7.5);
        const ringP = 'M' + x0 + ' ' + cy + 'A' + rx + ' ' + ry + ' 0 1 1 ' + x1 + ' ' + cy + 'A' + rx + ' ' + ry + ' 0 1 1 ' + x0 + ' ' + cy + 'Z';
        return g.hair('M' + g.X(2) + ' ' + hy + 'H' + g.X(8) + 'M' + hx + ' ' + g.Y(13) + 'V' + g.Y(19)) +
          g.raw(ringP, 'class="ipink"') + g.hair('M' + hx + ' ' + g.Y(2) + 'V' + g.Y(13) + 'M' + g.X(8) + ' ' + hy + 'H' + g.X(19), 'class="ipink"');
      });
    },
    // the cloud: six round bumps on a rectangle (three across, the middle ones a pixel higher and lower, like a heap
    // cloud; the corners round), every cusp a clear inward point
    cloud: function (dpr) {
      return icon(20, dpr, [], [], function (g) { return g.path(puff([[5.5, 7.5, 2.8], [10, 6.5, 2.8], [14.5, 7.5, 2.8], [14.5, 12.5, 2.8], [10, 13.5, 2.8], [5.5, 12.5, 2.8]])); });
    },
    opacity: function (dpr) { return lattice(dpr, false); }
  };
  const alt = {
    // the round undo, the mirror of redo
    undo: function (dpr) { return turnArrow(dpr, true); },
    // a square cloud: eight bumps, three on every side
    cloud: function (dpr) {
      return icon(20, dpr, [], [], function (g) { return g.path(puff(grid([5.5, 10, 14.5], [5.5, 10, 14.5], 2.6))); });
    },
    // a halftone: black squares that grow towards the lower right until they join
    opacity: function (dpr) { return lattice(dpr, true); }
  };
  window.ICON_SETS.L = {
    name: 'Set L',
    note: 'solid: one fuller outline (1.4 px at 100 %, 2 screen px at 125 / 150 %) for icons with bends, details 1 px crisp',
    icons: icons, alt: alt
  };
})();
