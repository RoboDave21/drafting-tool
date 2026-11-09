'use strict';
/*
 * pipe.js - pipes (round 31): the table of pipe sizes and bends, and the geometry of a pipe.
 * A pipe is an open polyline (type 'poly', one contour, closed false) with a `pipe` record. Its points are the
 * corners of the centre line; every corner gets a tangent bend whose radius is measured on the centre line. Two
 * outlines at the real outside diameter, a thin dash-dot centre line, an optional label ("DN250") along it.
 * Drawn by render-shapes.js (drawPipe), snapped by snap.js, made by the Pipe tool (tools.js, it reuses the polyline),
 * the panel and the table window are in ui.js. Everything else (moving, copies, arrays, Edit points, undo) works
 * as for polylines, because a pipe is one.
 */
(function () {
  const DT = window.DT;

  // ---------- the table ----------
  // Outside diameters per EN 10220 (series 1); centre-line bend radii of 90° butt-weld bends per EN 10253-2
  // (= DIN 2605), types 2D (r ≈ 1 × Ø), 3D (r ≈ 1.5 × Ø) and 5D (r ≈ 2.5 × Ø), as reproduced by Zickwolff
  // (zickwolff.de, "Steel elbow EN 10253-2: dimensions"). Two values are not in that table: DN450 5D (1105, between
  // DN400 and DN500) and DN600 2D (610, like the other 2D radii: one inch of size = 25.4 mm). Editable in the table
  // window; his table is kept in the browser (dt.pipeTable), and every pipe stores the values it uses.
  const STD = {
    bends: ['2D', '3D', '5D'],
    rows: [['DN15', 21.3, 17.5, 28, 42.5], ['DN20', 26.9, 25, 29, 57.5], ['DN25', 33.7, 25, 38, 72.5], ['DN32', 42.4, 32, 48, 92.5],
      ['DN40', 48.3, 38, 57, 107.5], ['DN50', 60.3, 51, 76, 135], ['DN65', 76.1, 63, 95, 175], ['DN80', 88.9, 76, 114, 205],
      ['DN100', 114.3, 102, 152, 270], ['DN125', 139.7, 127, 190, 330], ['DN150', 168.3, 152, 229, 390], ['DN200', 219.1, 203, 305, 510],
      ['DN250', 273, 254, 381, 650], ['DN300', 323.9, 305, 457, 775], ['DN350', 355.6, 356, 533, 850], ['DN400', 406.4, 406, 610, 970],
      ['DN450', 457, 457, 686, 1105], ['DN500', 508, 508, 762, 1245], ['DN600', 610, 610, 914, 1525]]
  };
  DT.pipeStandard = function () {
    return { bends: STD.bends.slice(), rows: STD.rows.map(function (r) { return { dn: r[0], od: r[1], r: { '2D': r[2], '3D': r[3], '5D': r[4] } }; }) };
  };
  function load(key, def) {
    try { const v = JSON.parse(localStorage.getItem(key)); if (v) return v; } catch (e) { /* storage not available */ }
    return def;
  }
  // the pipe table of this PC (also again after Settings: Import or Reset)
  DT.loadPipeTable = function () {
    DT.pipeTable = load('dt.pipeTable', null);
    if (!DT.pipeTable || !Array.isArray(DT.pipeTable.rows) || !Array.isArray(DT.pipeTable.bends) || !DT.pipeTable.rows.length) DT.pipeTable = DT.pipeStandard();
    else for (const r of DT.pipeTable.rows) r.dn = DT.fixDia(r.dn); // round 67: ⌀ and ∅ become Ø (core-text.js DT.fixDia), like in the drawings
  };
  DT.loadPipeTable();
  DT.savePipeTable = function (t) {
    DT.pipeTable = t;
    try { localStorage.setItem('dt.pipeTable', JSON.stringify(t)); } catch (e) { /* ignore */ }
  };
  // the next pipe: size, bend type, label: DT.pipeStyle, kept in the drawing since round 77 (core.js DT.toolChoices); the
  // pipe table above stays on the PC (his own library of standard values, for every drawing)
  // the radius of a bend type without a value in the table: the number in its name / 2 × Ø (2D = 1 × Ø, 5D = 2.5 × Ø)
  function ruleR(bend, od) {
    const m = /^\s*(\d+(?:[.,]\d+)?)\s*D\s*$/i.exec(bend || '');
    return Math.round((m ? parseFloat(m[1].replace(',', '.')) / 2 : 1.5) * od * 10) / 10;
  }
  DT.pipeRow = function (dn) { return DT.pipeTable.rows.find(function (r) { return r.dn === dn; }) || null; };
  // radius of bend type `bend` for size row `row` (real mm)
  DT.pipeR = function (row, bend) {
    const v = row && row.r ? row.r[bend] : null;
    return v > 0 ? v : ruleR(bend, row ? row.od : 100);
  };
  // the record a pipe stores: { dn, od, bend, r, label } (od and r in real mm); null when the size is not in the table
  DT.pipeSpec = function (dn, bend, label) {
    const row = DT.pipeRow(dn);
    if (!row) return null;
    if (DT.pipeTable.bends.indexOf(bend) < 0) bend = DT.pipeTable.bends[0] || '3D';
    return { dn: row.dn, od: row.od, bend: bend, r: DT.pipeR(row, bend), label: !!label };
  };

  DT.isPipe = function (s) { return !!s && s.type === 'poly' && !!s.pipe; };

  // ---------- Auto line width (round 43) ----------
  // A pipe with autoW: its line width follows its outside diameter on the paper (Ø / scale): 0.14 × that, at least
  // 0.05 mm (small sizes at 1:400 never vanish) and at most 0.5 mm (big sizes at 1:100 never get too heavy). Chosen
  // from comparison pictures at 1:100 to 1:400 with DN50 to DN600; DN250 at 1:400 (Ø 0.68 mm on paper) gets 0.10 mm.
  DT.PIPE_AUTO = { k: 0.14, min: 0.05, max: 0.5 };
  DT.pipeAutoWidth = function (od) {
    const A = DT.PIPE_AUTO, w = ((od || 0) / (DT.doc.mmPerUnit || 1)) * A.k;
    return Math.round(Math.min(A.max, Math.max(A.min, w)) * 100) / 100; // round 43b: 2 decimals (0.01 mm), more makes no sense
  };
  // keeps the stored width of an Auto pipe up to date (its size or the scale may have changed); every drawing, export
  // and measurement of a pipe goes through DT.pipeGeom, which calls this first
  DT.pipeSyncW = function (s) {
    if (s && s.autoW && s.pipe) { const w = DT.pipeAutoWidth(s.pipe.od); if (s.strokeWidth !== w) s.strokeWidth = w; }
  };

  // ---------- geometry ----------
  // DT.pipeGeom(s): { h (half the outside diameter, world), pts (the corner points used), corners [{ i (node index),
  // R (radius drawn), bad }], centre, left, right (drawing steps: a point {x, y} or an arc {arc: {c, r, a0, a1}}),
  // len (along the centre line), bad (node indices drawn red on the screen), label (frame or null) }.
  // A corner whose bends do not fit its straight pieces gets smaller bends (both ends of a piece shrink together)
  // and is marked; a pipe turning back on itself gets a sharp corner there.
  DT.pipeGeom = function (s) {
    DT.pipeSyncW(s); // round 43: Auto line width
    const P = s.pipe, k = 1 / (DT.doc.mmPerUnit || 1), h = (P.od || 0) * k / 2;
    const nodes = s.contours[0] || [], pts = [];
    nodes.forEach(function (n, i) {
      const l = pts[pts.length - 1];
      if (!l || Math.hypot(n.x - l.x, n.y - l.y) > 1e-9) pts.push({ x: n.x, y: n.y, i: i, pb: n.pb });
    });
    const m = pts.length, G = { h: h, pts: pts, corners: [], centre: [], left: [], right: [], len: 0, bad: [], label: null, lines: [] };
    if (m < 2) return G;
    const u = [], L = [];
    for (let j = 0; j < m - 1; j++) {
      const dx = pts[j + 1].x - pts[j].x, dy = pts[j + 1].y - pts[j].y, l = Math.hypot(dx, dy);
      u.push({ x: dx / l, y: dy / l }); L.push(l);
    }
    // each corner: the turn, the radius wanted, the length it needs on both pieces
    const cs = [null];
    for (let i = 1; i < m - 1; i++) {
      const a = u[i - 1], b = u[i], cross = a.x * b.y - a.y * b.x, dot = a.x * b.x + a.y * b.y, th = Math.atan2(Math.abs(cross), dot);
      const R = ((pts[i].pb && pts[i].pb.r) || P.r || 0) * k;
      const c = { i: i, th: th, side: cross >= 0 ? 1 : -1, R: R, t: 0, f: 1, back: th > Math.PI - 1e-3, dot: dot };
      if (th > 1e-6 && !c.back) c.t = R * Math.tan(th / 2);
      cs.push(c);
    }
    cs.push(null);
    for (let j = 0; j < m - 1; j++) { // a piece too short for the bends at its two ends: both get smaller
      const a = cs[j], b = cs[j + 1], need = (a ? a.t : 0) + (b ? b.t : 0);
      if (need > L[j] * (1 + 1e-9)) { const f = L[j] / need; if (a) a.f = Math.min(a.f, f); if (b) b.f = Math.min(b.f, f); }
    }
    const off = function (p, d, sg) { return { x: p.x - d.y * h * sg, y: p.y + d.x * h * sg }; }; // sg 1: the left side (left normal)
    const miter = function (p, a, b, sg) { // where the two sides meet at a sharp corner
      const nx = -a.y - b.y, ny = a.x + b.x, q = 1 + a.x * b.x + a.y * b.y;
      return q > 0.05 ? [{ x: p.x + nx * h * sg / q, y: p.y + ny * h * sg / q }] : [off(p, a, sg), off(p, b, sg)];
    };
    G.centre.push({ x: pts[0].x, y: pts[0].y });
    G.left.push(off(pts[0], u[0], 1)); G.right.push(off(pts[0], u[0], -1));
    let cur = pts[0];
    for (let i = 1; i < m - 1; i++) {
      const c = cs[i], p = pts[i], a = u[i - 1], b = u[i];
      const R = c.t ? c.R * c.f : 0, t = c.t * c.f;
      const bad = c.back || c.f < 1 - 1e-6 || (R > 0 && R < h * (1 - 1e-9));
      if (bad) G.bad.push(p.i);
      G.corners.push({ i: p.i, R: R, bad: bad, x: p.x, y: p.y });
      if (R <= 1e-12) { // straight on, or a sharp corner
        G.lines.push([cur, p]);
        G.len += Math.hypot(p.x - cur.x, p.y - cur.y);
        G.centre.push({ x: p.x, y: p.y });
        if (c.th > 1e-6) { G.left.push.apply(G.left, miter(p, a, b, 1)); G.right.push.apply(G.right, miter(p, a, b, -1)); }
        cur = p;
        continue;
      }
      const A = { x: p.x - a.x * t, y: p.y - a.y * t }, B = { x: p.x + b.x * t, y: p.y + b.y * t };
      const cen = { x: A.x - a.y * R * c.side, y: A.y + a.x * R * c.side }; // on the inside of the turn
      const a0 = Math.atan2(A.y - cen.y, A.x - cen.x), sweep = c.side * c.th;
      G.lines.push([cur, A]);
      G.len += Math.hypot(A.x - cur.x, A.y - cur.y) + R * c.th;
      G.centre.push({ x: A.x, y: A.y }, { arc: { c: cen, r: R, a0: a0, a1: a0 + sweep } });
      for (const sg of [1, -1]) {
        const rs = R - c.side * sg * h, list = sg > 0 ? G.left : G.right;
        if (rs > 1e-9) list.push(off(A, a, sg), { arc: { c: cen, r: rs, a0: a0, a1: a0 + sweep } });
        else list.push.apply(list, miter(p, a, b, sg)); // the inside of a bend tighter than the pipe: a sharp inner corner
      }
      cur = B;
    }
    const e = pts[m - 1], ue = u[m - 2];
    G.lines.push([cur, e]);
    G.len += Math.hypot(e.x - cur.x, e.y - cur.y);
    G.centre.push({ x: e.x, y: e.y });
    G.left.push(off(e, ue, 1)); G.right.push(off(e, ue, -1));
    G.u0 = u[0]; G.u1 = ue;
    if (P.label) G.label = labelOf(s, G);
    return G;
  };
  // the label "DN250": along the middle of the longest straight piece, upright, beside the pipe (above it on the paper)
  function labelOf(s, G) {
    let best = null, bl = -1;
    for (const l of G.lines) { const d = Math.hypot(l[1].x - l[0].x, l[1].y - l[0].y); if (d > bl) { bl = d; best = l; } }
    if (!best) return null;
    const text = s.pipe.dn || '', f = DT.fontMm(s), z = DT.textExtent({ text: text, textH: s.textH, bold: s.bold, italic: s.italic });
    let rot = bl > 1e-9 ? (Math.atan2(best[1].y - best[0].y, best[1].x - best[0].x) * 180) / Math.PI : 0;
    if (rot > 90.001) rot -= 180; else if (rot < -89.999) rot += 180;
    const up = DT.rot(0, -1, rot), d = G.h + f * 0.05 + z.h / 2; // the letters about a quarter of their height above the outline
    const mx = (best[0].x + best[1].x) / 2, my = (best[0].y + best[1].y) / 2;
    return { x: mx + up.x * d, y: my + up.y * d, rot: rot, w: z.w + f * 0.2, h: z.h, text: text };
  }
  // drawing steps -> points (arcs in steps of at most 5°, finer when large on the screen)
  DT.pipeFlat = function (steps) {
    const out = [];
    for (const st of steps) {
      if (!st.arc) { out.push({ x: st.x, y: st.y }); continue; }
      const A = st.arc, sw = A.a1 - A.a0, n = Math.max(2, Math.ceil(Math.abs(sw) / (Math.PI / 36)), Math.ceil(Math.abs(sw) * Math.sqrt(A.r * DT.view.zoom) / 2));
      for (let j = 0; j <= Math.min(n, 400); j++) { const a = A.a0 + (sw * j) / Math.min(n, 400); out.push({ x: A.c.x + A.r * Math.cos(a), y: A.c.y + A.r * Math.sin(a) }); }
    }
    return out;
  };
  // the closed outline: one side forward, the other back (the two ends are straight lines across)
  DT.pipeOutline = function (G) { return DT.pipeFlat(G.left).concat(DT.pipeFlat(G.right).reverse()); };
  DT.pipeBox = function (s) {
    const G = DT.pipeGeom(s);
    let pts = DT.pipeOutline(G);
    if (!pts.length) pts = s.contours[0].map(function (n) { return { x: n.x, y: n.y }; });
    if (G.label) pts = pts.concat(DT.frame(G.label));
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of pts) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  };
  // the whole pipe can be clicked (inside its outline, or on its label)
  DT.pipeHit = function (s, p, tol) {
    const G = DT.pipeGeom(s), c = DT.pipeFlat(G.centre), r = G.h + tol + (s.strokeWidth || 0) / 2;
    for (let i = 1; i < c.length; i++) if (DT.distSeg(p, c[i - 1], c[i]) <= r) return true;
    if (c.length === 1 && Math.hypot(p.x - c[0].x, p.y - c[0].y) <= r) return true;
    if (G.label) { const q = DT.toLocal(G.label, p); if (Math.abs(q.x) <= G.label.w / 2 + tol && Math.abs(q.y) <= G.label.h / 2 + tol) return true; }
    return false;
  };

  // ---------- making and changing pipes ----------
  // the pipe record for the next pipe (from the panel's choice); falls back to the first size in the table
  DT.newPipeSpec = function () {
    const st = DT.pipeStyle;
    return DT.pipeSpec(st.dn, st.bend, st.label) || DT.pipeSpec((DT.pipeTable.rows[0] || {}).dn, st.bend, st.label);
  };
  // the label's text style for a new pipe (its label is off unless chosen)
  DT.pipeTextStyle = function () {
    const st = DT.style;
    return Object.assign({ textH: DT.toolStyle('pipe').textH, textColor: st.textColor, bold: st.bold, italic: st.italic, underline: st.underline }, DT.toolStyle('pipe').textAuto ? { textAuto: true } : {}); // round 75: Auto text, as the Pipe tool remembers it; round 89: its fixed size too (per tool)
  };
  // Make pipe (right-click on a line or an open polyline): the same points become the corners of the centre line
  // (curves are straightened: a pipe's bends come from its corners); its line colour, width and type stay.
  DT.makePipe = function (s) {
    if (!s || s.locked || !(s.type === 'line' || (s.type === 'poly' && !s.closed && s.contours.length === 1)) || s.pipe) return null;
    const nodes = s.type === 'line' ? [{ x: s.x1, y: s.y1 }, { x: s.x2, y: s.y2 }] : s.contours[0].map(function (n) { return { x: n.x, y: n.y }; });
    const p = { id: s.id, type: 'poly', contours: [nodes], closed: false, stroke: s.stroke && s.stroke !== 'none' ? s.stroke : '#111827',
      strokeWidth: s.strokeWidth, dash: s.dash || 'solid', pipe: DT.newPipeSpec() };
    for (const k of ['group', 'sizeRules', 'strokeOpacity', 'shadow', 'shadowColor', 'shadowDist', 'arr', 'array']) if (s[k] != null) p[k] = s[k];
    Object.assign(p, DT.pipeTextStyle());
    if (DT.toolStyle('pipe').autoW) p.autoW = true; // round 43: Auto, as the Pipe tool draws them
    DT.syncAuto(p); // round 75: and its Auto label
    const sh = DT.doc.shapes;
    sh[sh.indexOf(s)] = p;
    return p;
  };
  // a new size, bend type or label for pipe s (corners keep their places; a corner with its own bend keeps its type,
  // with the radius of the new size)
  DT.setPipe = function (s, patch) {
    const P = s.pipe, dn = patch.dn || P.dn, bend = patch.bend || P.bend;
    const row = DT.pipeRow(dn);
    if (row) { P.dn = row.dn; P.od = row.od; }
    if (patch.bend || (row && patch.dn)) { P.bend = bend; P.r = row ? DT.pipeR(row, bend) : P.r; }
    if (patch.label != null) P.label = !!patch.label;
    if (row && patch.dn) for (const n of s.contours[0]) if (n.pb) n.pb.r = DT.pipeR(row, n.pb.bend);
  };
  // the bend of one corner (node index i): a bend type of the table, or null = like the rest of the pipe
  DT.setPipeCorner = function (s, i, bend) {
    const n = s.contours[0][i];
    if (!n) return;
    if (!bend) delete n.pb;
    else n.pb = { bend: bend, r: DT.pipeR(DT.pipeRow(s.pipe.dn) || { od: s.pipe.od, r: {} }, bend) };
  };
  // menu entries for the bend of corner i of pipe s ([text, key, enabled, run], as DT.ui.menu takes them)
  DT.pipeCornerItems = function (s, i) {
    const n = s.contours[0][i], own = n && n.pb ? n.pb.bend : null, row = DT.pipeRow(s.pipe.dn) || { od: s.pipe.od, r: {} };
    const items = DT.pipeTable.bends.map(function (b) {
      const on = (own || s.pipe.bend) === b, r = b === s.pipe.bend && !own ? s.pipe.r : DT.pipeR(row, b);
      return [(on ? '✓ ' : '') + 'Bend here: ' + b + ' (R ' + DT.num(r) + ' mm)' + (b === s.pipe.bend ? ', like the pipe' : ''), '', !s.locked, function () {
        DT.setPipeCorner(s, i, b === s.pipe.bend ? null : b);
        DT.commit();
      }];
    });
    if (own && DT.pipeTable.bends.indexOf(own) < 0) items.unshift(['✓ Bend here: ' + own + ' (R ' + DT.num(n.pb.r) + ' mm)', '', false, function () {}]);
    return items;
  };
  // the corner of pipe s near world point p (within tol): its node index, or -1 (not the two ends)
  DT.pipeCornerAt = function (s, p, tol) {
    const r = s.contours[0];
    let best = -1, bd = tol;
    for (let i = 1; i < r.length - 1; i++) { const d = Math.hypot(r[i].x - p.x, r[i].y - p.y); if (d <= bd) { bd = d; best = i; } }
    if (best < 0) { // also on the bend itself: the corner whose arc is nearest
      const G = DT.pipeGeom(s);
      for (const c of G.corners) {
        if (!c.R) continue;
        const d = Math.hypot(c.x - p.x, c.y - p.y);
        if (d <= c.R + G.h + tol && (best < 0 || d < bd)) { bd = d; best = c.i; }
      }
      if (best >= 0 && !DT.pipeHit(s, p, tol)) best = -1;
    }
    return best;
  };
  // text for the bottom bar
  DT.pipeInfo = function (s) {
    const P = s.pipe, G = DT.pipeGeom(s), nb = G.corners.filter(function (c) { return c.R > 0; }).length;
    let t = 'Pipe ' + P.dn + ' (Ø ' + DT.num(P.od) + ' mm), bends ' + P.bend + ' R ' + DT.num(P.r) + ' mm, length ' + DT.fmt(G.len) + ' along the centre line' +
      (nb ? ', ' + nb + (nb === 1 ? ' bend' : ' bends') : '');
    if (G.bad.length) t += '. ' + G.bad.length + (G.bad.length === 1 ? ' corner is' : ' corners are') + ' too tight for the bend (red)';
    return t;
  };
  DT.num = function (v) { return String(Math.round(v * 10) / 10).replace(/\.0$/, ''); };
})();
