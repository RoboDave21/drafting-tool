'use strict';
/*
 * hatch.js - hatch patterns inside closed shapes (round 53).
 *
 * A shape that can get a fill (rectangles and the other box forms, clouds, closed polylines and free shapes, closed
 * freehand lines, combined shapes, pipes and conveyors) may also get a hatch: lines (or, for Organic, small symbols) drawn
 * over its fill, cut off at its outline, under its line. Keys on the shape (missing = no hatch):
 *   hatch        '' | 'ansi31' | 'ansi33' | 'ansi37' | 'earth' | 'organic'
 *   hatchAngle   degrees, anti-clockwise as in CAD, added to the pattern's own angle (0)
 *   hatchScale   factor; 1 = the standard size IN REALITY (round 76, twice round 53c's: ANSI lines 110 mm apart, Earth squares
 *                of 240 mm, Organic grains up to about 600 mm in a tile of 8 x 8 m), so the hatch follows the drawing scale like the
 *                shape itself (round 53b; round 53 had it on paper, 53b ANSI 40 mm, 53c 55 mm: older drawings are converted so
 *                they keep their look, DT.hatchUpgrade)
 *   hatchColor   '' = like the line (the shape's line colour), or '#rrggbb' ('')
 *   hatchOpacity 0.1 .. 1 (1)
 *   hatchWidth   line width in mm on paper (0.05; round 53: 0.13), used while hatchAuto is off
 *   hatchAuto    true: the line width follows the drawing scale (round 76: 0.1 mm at 1:100; round 53d: the line spacing on
 *                paper; on for new hatches; missing = off, so older hatches keep their width): DT.hatchAutoWidth
 * World units are mm on paper; the patterns below are in mm of the pattern, times realOf (real mm per mm of the pattern at
 * scale 1), so a 300 mm wall gets about 3 lines at 1:100 and at 1:400 alike (round 53b: on paper the hatch was far too coarse
 * for walls; round 53c: slightly larger, his pick; round 76: twice that, his pick).
 *
 * The ANSI patterns follow the AutoCAD / ANSI definitions (acadiso.pat, in mm): every family of lines is
 * [angle, x origin, y origin, shift along the line, distance to the next line, dashes (+ drawn, - gap)], in a frame with
 * y upwards (CAD). EARTH is AutoCAD's EARTH turned 45°. Organic is our own (round 53c, his pick "F - Mixed grains"): a
 * tile of open circles and triangles of three sizes and dots, sparse (round 53 had grass tufts and straw: too playful).
 * DT.drawHatch draws into a canvas or the PDF (pdfvector.js) alike; render-shapes.js calls it inside the shape's clip.
 */
(function () {
  const DT = window.DT;
  const D = Math.PI / 180;

  DT.HATCH_KEYS = ['hatch', 'hatchAngle', 'hatchScale', 'hatchColor', 'hatchOpacity', 'hatchWidth', 'hatchAuto'];
  // the values a hatch starts with when it is switched on where there was none (like a new shadow, round 21b)
  DT.HATCH_STD = { hatchAngle: 0, hatchScale: 1, hatchColor: '', hatchOpacity: 1, hatchWidth: 0.05, hatchAuto: true }; // round 53b: 0.05 (was 0.13); 53d: Auto
  DT.HATCH_SCALE = [0.05, 200]; // the factors the Scale field allows (round 53b; round 53: 0.1 to 50)
  DT.HATCH_WIDTH = [0.01, 20]; // the line widths the Line width field allows (round 53b; round 53: from 0.05)
  // real mm per mm of the pattern at scale 1. Round 76 (his test of 2026-11-07: every pattern looked best at Scale 2): ANSI lines
  // 110 mm apart in reality, Earth's squares of three lines 240 mm, Organic's tile (made in mm of the pattern) 8 x 8 m. Round 53c
  // (his pick "slightly larger") had half of each: 55 mm, 120 mm, 4 m; round 53b 40 / 3.175 for every pattern.
  const REAL_ANSI = 110 / 3.175, REAL_EARTH = 240 / 6.35, REAL_ORGANIC = 2, REAL_53B = 40 / 3.175;
  function realOf(k) { return k === 'earth' ? REAL_EARTH : k === 'organic' ? REAL_ORGANIC : REAL_ANSI; }
  // Auto width (round 76, his readings of 2026-11-07: "0.1 mm at 1:100 looks perfect, 0.3 already too big", 1:50 0.18 mm good):
  // 0.1 mm at 1:100, proportional to the drawing scale both ways (1:50 0.2, so the upper limit 0.18 mm; 1:200 0.05, 1:300 0.033,
  // 1:400 0.025, 1:1000 0.01), in steps of 0.001 mm; the same for every pattern and every Scale (defined on the drawing scale,
  // not on the spacing, as CAD keeps a hatch's line width), at least 0.005 mm only so that nothing becomes 0. Round 53d had
  // 0.1 x the line spacing on paper, 0.03 to 0.18 mm in steps of 0.01 (DT.hatchUpgrade keeps that width on older hatches).
  DT.HATCH_AUTO = { at100: 0.1, min: 0.005, max: 0.18 };
  DT.hatchAutoWidth = function (s, mmPerUnit) {
    const A = DT.HATCH_AUTO, w = (A.at100 * 100) / (mmPerUnit || (DT.doc && DT.doc.mmPerUnit) || 100);
    return Math.min(A.max, Math.max(A.min, Math.round(w * 1000 + 1e-9) / 1000));
  };
  // a line width as the Line width field shows and keeps it (round 76): 3 decimals below 1 mm (0.025), 2 from 1 mm on
  DT.hatchWidthRound = function (v) { return v < 1 ? Math.round(v * 1000 + 1e-9) / 1000 : Math.round(v * 100 + 1e-9) / 100; };
  // the line width a hatch is drawn with now: its Auto width, or its own
  DT.hatchWidthOf = function (s, mmPerUnit) {
    if (s.hatchAuto && !s.hatchPaper) return DT.hatchAutoWidth(s, mmPerUnit);
    const v = +s.hatchWidth;
    return isFinite(v) && v > 0 ? v : DT.HATCH_STD.hatchWidth;
  };
  // paper mm per mm of the pattern for shape s in a drawing at 1:mmPerUnit (the menu's pictures: s.hatchPaper, on paper)
  DT.hatchFactor = function (s, mmPerUnit) {
    const v = +s.hatchScale, f = isFinite(v) && v > 0 ? Math.min(1e5, Math.max(1e-4, v)) : 1; // converted older hatches may lie outside the field's limits
    return s.hatchPaper ? f : (f * realOf(s.hatch)) / (mmPerUnit || (DT.doc && DT.doc.mmPerUnit) || 100);
  };
  // a hatch from a drawing (or clip) of file version v at 1:mmPerUnit brought to version 6 so it looks the same: version 3
  // (round 53) had the scale on paper (1 = the pattern's mm on paper), version 4 (53b) 40 / 3.175 real mm for every pattern,
  // version 5 (rounds 53c to 75) half the sizes of now and the Auto width of round 53d. Organic got a new pattern (53c): a
  // version 3 or 4 Organic starts at version 5's standard. Round 76: the scale is halved (exact in binary, so it draws pixel for
  // pixel the same) and an Auto hatch keeps the width it had, as a width of its own (Auto off; a click on Auto gives the new rule).
  const REAL_V5 = { ansi: 55 / 3.175, earth: 120 / 6.35, organic: 1 };
  function autoWidthV5(k, scaleV5, mmPerUnit) { // round 53d: 0.1 x the line spacing on paper, 0.03 to 0.18 mm in steps of 0.01
    const sp = k === 'earth' ? 2.38125 : k === 'organic' ? 60 : 3.175, real = k === 'earth' ? REAL_V5.earth : k === 'organic' ? REAL_V5.organic : REAL_V5.ansi;
    const f = Math.min(1e5, Math.max(1e-4, scaleV5)), w = (0.1 * sp * f * real) / (mmPerUnit || 100);
    return Math.min(0.18, Math.max(0.03, Math.round(w * 100 + 1e-9) / 100));
  }
  DT.hatchUpgrade = function (s, v, mmPerUnit) {
    if (v >= 6 || s.hatchScale == null) return;
    let x = +s.hatchScale;
    if (!(isFinite(x) && x > 0)) return;
    if (v < 5) x = s.hatch === 'organic' ? 1 : (v >= 4 ? x * REAL_53B : x * (mmPerUnit || 100)) / (s.hatch === 'earth' ? REAL_V5.earth : REAL_V5.ansi);
    if (s.hatchAuto && BY_KEY[s.hatch]) { s.hatchWidth = autoWidthV5(s.hatch, x, mmPerUnit); s.hatchAuto = false; }
    s.hatchScale = x / 2;
  };

  // ---------- Organic (round 53c, his pick "F - Mixed grains"): one tile of 4000 x 4000 mm of the pattern (8 x 8 m in reality
  // since round 76, 4 x 4 m before), made once from a fixed seed (the same everywhere, every time): open circles and open
  // triangles of three sizes and filled dots, sparse, none too close
  const TILE = 4000; // large enough that the repeat does not catch the eye (2 m showed in a 10 m digester)
  const ORGANIC = (function () {
    let seed = 531;
    const rnd = function () { // mulberry32
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const els = [];
    const wrapDist = function (a, b) {
      let dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y);
      dx = Math.min(dx, TILE - dx); dy = Math.min(dy, TILE - dy);
      return Math.hypot(dx, dy);
    };
    const SIZES = [70, 115, 175]; // a triangle's corners from its middle (a circle: 0.7 of that), real mm
    const CELL = 500, GN = TILE / CELL, grid = [];
    for (let i = 0; i < GN * GN; i++) grid.push([]);
    for (let n = 0, tries = 0; els.length < 230 && tries < 30000; tries++) {
      const k = n % 2 ? 'dot' : (n >> 1) % 2 ? 'tri' : 'circle';
      const e = { k: k, x: rnd() * TILE, y: rnd() * TILE };
      if (k === 'dot') { e.rr = 13; e.r = 13; }
      else {
        e.s = SIZES[Math.floor(rnd() * SIZES.length)];
        if (k === 'circle') { e.rr = 0.7 * e.s; e.r = e.rr; }
        else { e.a = rnd() * Math.PI * 2; e.r = e.s; }
      }
      // only the grains in the 3 x 3 cells around it can be too close (a cell is wider than any two grains plus the gap)
      const gx = Math.floor(e.x / CELL), gy = Math.floor(e.y / CELL);
      let near = false;
      for (let i = -1; i <= 1 && !near; i++) for (let j = -1; j <= 1 && !near; j++) {
        const list = grid[((gx + i + GN) % GN) * GN + ((gy + j + GN) % GN)];
        for (const o of list) if (wrapDist(o, e) < o.r + e.r + 95) { near = true; break; }
      }
      if (near) continue;
      els.push(e); grid[gx * GN + gy].push(e); n++;
    }
    // ink: mm of line per mm2 (the tint shown instead when it is too fine to see); a dot counts as a short line
    let ink = 0;
    for (const e of els) ink += e.k === 'circle' ? Math.PI * 2 * e.rr : e.k === 'tri' ? 3 * Math.sqrt(3) * e.s : 4 * e.rr;
    return { els: els, ink: ink / (TILE * TILE) }; // 230 grains per tile (made in about 13 ms at the start)
  })();

  // step: the finest spacing in mm at scale 1 (below about 3 screen px the screen shows an even tint instead);
  // ink: mm of line per mm² at scale 1 (how dark that tint is); tile: one repeat of the pattern for the screen's tiles
  // (patternFor) in a frame turned by a degrees, nw x nh steps of g mm (at scale 1); every line lies on a step
  const E = [6.35, -6.35];
  DT.HATCHES = [
    { key: '', name: 'Off', tip: 'No hatch' },
    { key: 'ansi31', name: 'ANSI 31', tip: 'ANSI 31: lines at 45° (iron, brick, masonry), 110 mm apart in reality at scale 1', step: 3.175, ink: 1 / 3.175,
      fam: [[45, 0, 0, 0, 3.175]], tile: { a: 45, g: 3.175, nw: 1, nh: 1 } },
    { key: 'ansi33', name: 'ANSI 33', tip: 'ANSI 33: lines at 45°, solid and dashed in turn (bronze, brass, copper)', step: 3.175, ink: (1 + 2 / 3) / 6.35,
      fam: [[45, 0, 0, 0, 6.35], [45, 4.490128, 0, 0, 6.35, [3.175, -1.5875]]], tile: { a: 45, g: 1.5875, nw: 3, nh: 4 } },
    { key: 'ansi37', name: 'ANSI 37', tip: 'ANSI 37: a cross-hatch at 45° (lead, zinc, insulation)', step: 3.175, ink: 2 / 3.175,
      fam: [[45, 0, 0, 0, 3.175], [135, 0, 0, 0, 3.175]], tile: { a: 45, g: 3.175, nw: 1, nh: 1 } },
    { key: 'earth', name: 'Earth', tip: 'Earth: groups of three short lines at 45° and 135° in turn, like basket weave (soil, ground)', step: 2.38125, ink: 6 * 0.5 / 6.35, angle: 45,
      fam: [[0, 0, 0, 6.35, 6.35, E], [0, 0, 2.38125, 6.35, 6.35, E], [0, 0, 4.7625, 6.35, 6.35, E],
        [90, 0.79375, 5.55625, 6.35, 6.35, E], [90, 3.175, 5.55625, 6.35, 6.35, E], [90, 5.55625, 5.55625, 6.35, 6.35, E]], tile: { a: 0, g: 0.79375, nw: 16, nh: 16 } },
    { key: 'organic', name: 'Organic', tip: 'Organic: grains of mixed size, open circles and triangles and dots (organic matter, home waste, manure in a digester)', step: 120, ink: ORGANIC.ink, organic: true,
      tile: { a: 0, g: TILE, nw: 1, nh: 1 } }
  ];
  const BY_KEY = {};
  for (const h of DT.HATCHES) if (h.key) BY_KEY[h.key] = h;
  DT.hatchDef = function (k) { return BY_KEY[k] || null; };

  // can s show a hatch? the objects that show a fill as an area (not text backgrounds, not dimension labels)
  DT.canHatch = function (s) {
    return s.type === 'box' || !!s.pipe || s.type === 'conv' || ((s.type === 'free' || s.type === 'poly' || s.type === 'path') && DT.isClosed(s));
  };
  DT.hatchOf = function (s) { return s && BY_KEY[s.hatch] && DT.canHatch(s) ? s.hatch : ''; };
  DT.hatchColorOf = function (s) {
    if (s.hatchColor && s.hatchColor !== 'none') return s.hatchColor; // an own colour
    return s.stroke && s.stroke !== 'none' ? s.stroke : '#111827'; // like the line; a shape without a line: black
  };
  function widthOf(s) { return DT.hatchWidthOf(s); }
  function opacityOf(s) { const v = +s.hatchOpacity; return isFinite(v) ? Math.min(1, Math.max(0.05, v)) : 1; }
  // where the pattern starts: the middle of a box, else the first point (so the pattern moves with the shape)
  function anchorOf(s) {
    if (s.type === 'box') return { x: s.x, y: s.y };
    if (s.type === 'free') return { x: s.pts[0][0], y: s.pts[0][1] };
    if (s.type === 'path') return { x: s.rings[0][0][0], y: s.rings[0][0][1] };
    if (s.type === 'conv') return { x: s.x1, y: s.y1 };
    const n = s.contours && s.contours[0] && s.contours[0][0];
    return n ? { x: n.x, y: n.y } : { x: 0, y: 0 };
  }

  // the lines of one family inside the circle (C, R) of the pattern frame; n = only count them
  function family(c, f, sg, C, R, count) {
    const a = f[0] * D, ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux;
    const ox = f[1] * sg, oy = f[2] * sg, ddx = f[3] * sg, ddy = f[4] * sg, dash = f[5] ? f[5].map(function (v) { return v * sg; }) : null;
    if (Math.abs(ddy) < 1e-9) return 0;
    const p0 = (ox - C.x) * nx + (oy - C.y) * ny;
    const kA = (-R - p0) / ddy, kB = (R - p0) / ddy, k0 = Math.ceil(Math.min(kA, kB)), k1 = Math.floor(Math.max(kA, kB));
    const lines = Math.max(0, k1 - k0 + 1);
    const L = dash ? dash.reduce(function (t, v) { return t + Math.abs(v); }, 0) : 0;
    if (count) return dash ? lines * (2 * R / L + 1) * dash.filter(function (v) { return v > 0; }).length : lines;
    for (let k = k0; k <= k1; k++) {
      const p = p0 + k * ddy, h = Math.sqrt(Math.max(0, R * R - p * p));
      const px = ox + k * (ddx * ux + ddy * nx), py = oy + k * (ddx * uy + ddy * ny);
      const s0 = (px - C.x) * ux + (py - C.y) * uy, ta = -s0 - h, tb = -s0 + h;
      if (!dash) { c.moveTo(px + ux * ta, py + uy * ta); c.lineTo(px + ux * tb, py + uy * tb); continue; }
      for (let t = Math.floor(ta / L) * L; t < tb;) {
        for (const d of dash) {
          if (d > 0) { const a0 = Math.max(t, ta), a1 = Math.min(t + d, tb); if (a1 > a0) { c.moveTo(px + ux * a0, py + uy * a0); c.lineTo(px + ux * a1, py + uy * a1); } }
          t += Math.abs(d);
        }
      }
    }
    return lines;
  }
  // the grains of Organic inside the circle (C, R) of the pattern frame (y up): outlines into the open path, dots into dots[]
  function organic(c, sg, C, R, dots, count) {
    const T = TILE * sg, i0 = Math.floor((C.x - R) / T) - 1, i1 = Math.floor((C.x + R) / T), j0 = Math.floor((C.y - R) / T) - 1, j1 = Math.floor((C.y + R) / T);
    if (count) return (i1 - i0 + 1) * (j1 - j0 + 1) * ORGANIC.els.length * 3;
    for (let i = i0; i <= i1; i++) {
      for (let j = j0; j <= j1; j++) {
        for (const e of ORGANIC.els) {
          const X = (e.x + i * TILE) * sg, Y = (e.y + j * TILE) * sg;
          if (Math.hypot(X - C.x, Y - C.y) > R + e.r * sg) continue;
          if (e.k === 'dot') { dots.push([X, Y, e.rr * sg]); continue; }
          if (e.k === 'circle') { const r = e.rr * sg; c.moveTo(X + r, Y); c.arc(X, Y, r, 0, Math.PI * 2); c.closePath(); continue; }
          for (let q = 0; q < 3; q++) { // an open triangle
            const a = e.a + (q * Math.PI * 2) / 3, px = X + Math.cos(a) * e.s * sg, py = Y + Math.sin(a) * e.s * sg;
            if (q) c.lineTo(px, py); else c.moveTo(px, py);
          }
          c.closePath();
        }
      }
    }
    return 0;
  }

  // The screen between "too fine" and "close up" (round 53, measured: 600 hatched shapes over an A0 sheet took up to 0.4 s
  // per frame while zooming): one repeat of the pattern drawn once into a small picture (a few whole repeats, at least 48 px,
  // in screen pixels of a zoom step of 1/8 octave), filled as a repeating pattern: one fill per shape. The frame of the
  // picture is turned with the lines, every step of the pattern is a whole number of pixels and every line of a whole
  // number of pixels lies on whole pixels, so all lines are equally crisp; the graphics card turns the picture into place.
  // Close up (a line spacing of VEC px or more) and in exports the lines are drawn one by one (exact).
  const VEC = 14, VEC_ORGANIC = 24, tiles = new Map(); // Organic: its symbols are many small strokes, so tiles until they are larger
  function patternFor(c, H, sg, lw, col, ppm) {
    const T = H.tile, q = Math.pow(2, Math.round(Math.log2(ppm) * 8) / 8);
    const key = H.key + '|' + sg + '|' + lw.toFixed(5) + '|' + col + '|' + q;
    let e = tiles.get(key);
    if (!e) {
      const U = Math.max(1, Math.round(T.g * sg * q)), k = (T.g * sg) / U; // px per step, mm per px
      const mx = Math.max(1, Math.ceil(48 / (T.nw * U))), my = Math.max(1, Math.ceil(48 / (T.nh * U)));
      const W = T.nw * U * mx, Hh = T.nh * U * my;
      if (W > 2048 || Hh > 2048) return null;
      const lp = Math.max(1, Math.round(lw / k)), off = lp % 2 ? 0.5 : 0; // the line in whole pixels, centred on a pixel or between two
      const a = T.a * D, ca = Math.cos(a), sa = Math.sin(a);
      const cv = document.createElement('canvas');
      cv.width = W; cv.height = Hh;
      const g = cv.getContext('2d');
      g.setTransform(ca / k, -sa / k, sa / k, ca / k, off, off); // pattern frame -> the pixels of the picture
      const u = (W * k) / 2, v = (Hh * k) / 2, C = { x: ca * u - sa * v, y: sa * u + ca * v }, R = Math.hypot(u, v) + lw * 2;
      g.strokeStyle = g.fillStyle = col; g.lineWidth = lp * k;
      g.lineCap = H.organic ? 'round' : 'butt'; g.lineJoin = 'round';
      strokeAll(g, H, sg, C, R, lp * k);
      const ox = -off * k, oy = -off * k; // and back: the picture's pixel (X, Y) is the pattern point R(a) k (X - off, Y - off)
      e = { cv: cv, m: [ca * k, sa * k, -sa * k, ca * k, ca * ox - sa * oy, sa * ox + ca * oy], ctx: null, pat: null };
      tiles.set(key, e);
      if (tiles.size > 120) tiles.delete(tiles.keys().next().value); // the oldest goes
    }
    if (e.ctx !== c) { e.pat = c.createPattern(e.cv, 'repeat'); e.pat.setTransform(new DOMMatrix(e.m)); e.ctx = c; }
    return e.pat;
  }
  // the lines (and the dots of Organic) of the pattern inside the circle (C, R) of the pattern frame, in one stroke and one fill
  function strokeAll(c, H, sg, C, R, lw) {
    c.beginPath();
    const dots = [];
    if (H.organic) organic(c, sg, C, R, dots); else for (const f of H.fam) family(c, f, sg, C, R);
    c.stroke();
    if (dots.length) { // each dot its own size, at least a little wider than the line
      c.beginPath();
      for (const d of dots) { const r = Math.max(d[2], lw * 0.8); c.moveTo(d[0] + r, d[1]); c.arc(d[0], d[1], r, 0, Math.PI * 2); c.closePath(); }
      c.fill();
    }
  }

  // Draws the hatch of s into c, which is already clipped to the shape. o: { minW (the thinnest line: 1 screen px on the
  // screen), local (true: c is the box's own frame, turned by s.rot, its origin the middle), view (the world rectangle on
  // the screen: only that part is drawn; null for exports), zoom (screen px per world unit, with view) }.
  DT.drawHatch = function (c, s, o) {
    const H = BY_KEY[DT.hatchOf(s)];
    if (!H) return;
    const sg = DT.hatchFactor(s), th = ((H.angle || 0) + (+s.hatchAngle || 0)) * D, w = widthOf(s), lw = Math.max(w, o.minW || 0);
    // on the screen a line is at least 1 px wide (minW); a hatch line thinner than that is drawn fainter instead (at least
    // 40 %), so a zoomed-out hatch looks light, as on paper, and not like a dark area
    const fade = o.minW ? Math.max(0.4, Math.min(1, w / o.minW)) : 1;
    const A = anchorOf(s), b = DT.aabb(s), pad = lw + (s.strokeWidth || 0);
    let x0 = b.x - pad, y0 = b.y - pad, x1 = b.x + b.w + pad, y1 = b.y + b.h + pad;
    if (o.view) { x0 = Math.max(x0, o.view.x); y0 = Math.max(y0, o.view.y); x1 = Math.min(x1, o.view.x + o.view.w); y1 = Math.min(y1, o.view.y + o.view.h); }
    if (!(x1 > x0 && y1 > y0)) return;
    const R = Math.hypot(x1 - x0, y1 - y0) / 2;
    // the middle of that area in the pattern frame: from the anchor, y up, turned back by the angle
    const qx = (x0 + x1) / 2 - A.x, qy = -((y0 + y1) / 2 - A.y), C = { x: qx * Math.cos(th) + qy * Math.sin(th), y: -qx * Math.sin(th) + qy * Math.cos(th) };
    c.save();
    if (o.local) c.rotate(-((s.rot || 0) * D)); else c.translate(A.x, A.y);
    c.scale(1, -1); // the pattern frame: y up, as the CAD definitions
    c.rotate(th);
    const col = DT.hatchColorOf(s), alpha = opacityOf(s);
    // too fine to see on the screen (closer than 3 px), or far too many lines: an even tint about as dark as the lines
    // (on the screen at most 25 %, so a hatched area never hides what lies under it)
    let n = 0;
    if (H.organic) n = organic(c, sg, C, R, null, true); else for (const f of H.fam) n += family(c, f, sg, C, R, true);
    const fine = o.view && o.zoom && H.step * sg * o.zoom < 3;
    if (fine || n > (o.view ? 40000 : 400000)) {
      c.globalAlpha = alpha * Math.min(o.view ? 0.25 : 0.85, (H.ink / sg) * lw * fade);
      c.fillStyle = col;
      c.fillRect(C.x - R, C.y - R, 2 * R, 2 * R);
      c.restore();
      return;
    }
    c.globalAlpha = alpha * fade;
    const pat = o.view && o.zoom && H.step * sg * o.zoom < (H.organic ? VEC_ORGANIC : VEC) && !c.isPdf ? patternFor(c, H, sg, lw, col, o.zoom * (window.devicePixelRatio || 1)) : null;
    if (pat) {
      c.fillStyle = pat;
      c.fillRect(C.x - R, C.y - R, 2 * R, 2 * R);
      c.restore();
      return;
    }
    c.strokeStyle = col; c.fillStyle = col;
    c.lineWidth = lw;
    c.lineCap = H.organic ? 'round' : 'butt'; c.lineJoin = 'round';
    c.setLineDash([]);
    strokeAll(c, H, sg, C, R, lw);
    c.restore();
  };

  // A small picture of pattern k for the menu: w x h CSS px, drawn in screen pixels (lines 1 screen px), colour col
  DT.hatchPreview = function (cv, k, col, w, h) {
    const d = window.devicePixelRatio || 1, W = Math.round(w * d), Hh = Math.round(h * d);
    if (cv.width !== W || cv.height !== Hh) { cv.width = W; cv.height = Hh; }
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    const g = cv.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, Hh);
    if (!BY_KEY[k]) { // Off: the sign for none, as the colour rows have it
      g.strokeStyle = col; g.lineWidth = 1; g.globalAlpha = 0.7;
      const cx = W / 2, cy = Hh / 2, r = Math.round(6 * d) + 0.5; // round 63: 6 px (was 4.5) for the 40 x 20 tile picture
      g.beginPath(); g.arc(Math.round(cx), Math.round(cy), r - 0.5, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(Math.round(cx) - r * 0.7, Math.round(cy) + r * 0.7); g.lineTo(Math.round(cx) + r * 0.7, Math.round(cy) - r * 0.7); g.stroke();
      return;
    }
    const z = (k === 'organic' ? 2.2 : k === 'earth' ? 1.25 : 1.5) * d; // screen px per mm of the pattern
    const draw = function (dx, dy) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, W, Hh);
      if (k === 'organic') { // a piece of the real tile is too sparse at 32 x 16 px: a few grains side by side
        g.setTransform(d, 0, 0, d, dx, dy);
        g.strokeStyle = g.fillStyle = col; g.lineWidth = 1 / d; g.lineJoin = 'round';
        const tri = function (x, y, r, a) { for (let q = 0; q < 3; q++) { const b = a + (q * Math.PI * 2) / 3; g[q ? 'lineTo' : 'moveTo'](x + Math.cos(b) * r, y + Math.sin(b) * r); } g.closePath(); };
        g.beginPath();
        tri(6, 9, 4.6, -Math.PI / 2 + 0.3); // a large triangle
        g.moveTo(16.4, 6); g.arc(14, 6, 2.4, 0, Math.PI * 2); // a circle
        tri(21.5, 11, 3, 0.4); // a small triangle
        g.moveTo(29.6, 6.5); g.arc(28, 6.5, 1.6, 0, Math.PI * 2); // a small circle
        g.stroke();
        g.beginPath();
        for (const p of [[13, 12.5], [25.5, 12.5], [20, 3.5], [30.5, 12]]) { g.moveTo(p[0] + 0.9, p[1]); g.arc(p[0], p[1], 0.9, 0, Math.PI * 2); } // dots
        g.fill();
        return;
      }
      g.setTransform(z, 0, 0, z, dx, dy);
      DT.drawShape(g, { type: 'box', kind: 'rect', x: W / z / 2, y: Hh / z / 2, w: (W + 8) / z, h: (Hh + 8) / z, rot: 0, stroke: 'none', fill: 'none',
        hatch: k, hatchPaper: true, hatchAngle: 0, hatchScale: 1, hatchColor: col, hatchOpacity: 1, hatchWidth: 1 / z }, 0);
    };
    draw(0, 0);
    // a sparse pattern (Organic) is moved by whole pixels so that its ink sits in the middle of the picture (and of its button)
    const px = g.getImageData(0, 0, W, Hh).data;
    let x0 = W, x1 = -1, y0 = Hh, y1 = -1;
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) if (px[(y * W + x) * 4 + 3] > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return;
    const dx = Math.round((W - 1 - x0 - x1) / 2), dy = Math.round((Hh - 1 - y0 - y1) / 2);
    if (dx || dy) draw(dx, dy);
  };
})();
