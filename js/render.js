'use strict';
/*
 * render.js - draws the document. DT.drawShape is used for the screen and for export,
 * so both always look the same.
 */
(function () {
  const DT = window.DT;
  // labels of the interface drawn on the canvas (sizes at the mouse, snap point names): the interface font (round 27e;
  // a canvas knows no font-size-adjust, so they are 1 px smaller than before: as tall as Segoe UI's were)
  const UI_FONT = '"Inter", "Segoe UI", Arial, sans-serif';
  const canvas = document.getElementById('canvas');
  const stage = document.getElementById('stage');
  const ctx = canvas.getContext('2d');
  DT.canvas = canvas;

  DT.toScreen = function (p) { return { x: p.x * DT.view.zoom + DT.view.ox, y: p.y * DT.view.zoom + DT.view.oy }; };
  DT.fromScreen = function (p) { return { x: (p.x - DT.view.ox) / DT.view.zoom, y: (p.y - DT.view.oy) / DT.view.zoom }; };

  // Round 54: the line opacity of s (strokeOpacity 0.1 to 1, missing = 1): every line, outline, arrowhead and the other
  // parts drawn in the line colour. setStroke sets it as the transparency for what follows (the fill and the hatch are
  // drawn before, a label after it goes back to 1). Parts of one object that would lie on top of each other at less than
  // 100 % are made to touch instead (headCut), so no darker spots show where a line meets its arrowhead.
  function lineAlpha(s) { const a = s.strokeOpacity; return a == null || !(a < 1) ? 1 : Math.max(0.1, a); }
  DT.lineAlpha = lineAlpha;
  function setStroke(c, s, minW) {
    const w = Math.max(s.strokeWidth, minW || 0);
    c.globalAlpha = lineAlpha(s);
    c.strokeStyle = s.stroke;
    c.lineWidth = w;
    c.lineJoin = 'miter';
    c.lineCap = s.dash === 'dot' ? 'round' : 'butt';
    c.setLineDash(s.dash === 'dash' ? [w * 4, w * 2.5] : s.dash === 'dot' ? [0.001, w * 2] : []);
    return w;
  }

  // Round 53: the hatch of s (hatch.js), over its fill and under its line: the path again as a clip (trace() draws it),
  // the pattern inside, then the path once more for the line. rule: the fill rule of the shape; rot: the box's own frame
  // (null: c is the world frame). On the screen only the part in view is drawn (hatchView), never in shadows.
  let noHatch = false, hatchView = null, hatchZoom = 0;
  function hatchIn(c, s, minW, trace, rule, rot) {
    if (noHatch || !DT.hatchOf(s)) return;
    c.save();
    trace();
    c.clip(rule || 'nonzero');
    DT.drawHatch(c, s, { minW: minW, local: rot != null, view: onScreen ? hatchView : null, zoom: hatchZoom });
    if (c.endClip) c.endClip(); // the PDF ends its clip explicitly (pdfvector.js)
    c.restore();
    trace();
  }

  function boxPath(c, s) {
    const w = s.w, h = s.h, x = -w / 2, y = -h / 2;
    c.beginPath();
    if (s.kind === 'ellipse') {
      c.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
    } else if (s.kind === 'round') {
      const r = DT.cornerR(s);
      c.moveTo(x + r, y);
      c.arcTo(x + w, y, x + w, y + h, r);
      c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r);
      c.arcTo(x, y, x + w, y, r);
      c.closePath();
    } else if (DT.POLY_KINDS.has(s.kind)) { // triangles, diamond, pentagon, hexagon, octagon (DT.localPoly; flipY points down)
      const P = DT.localPoly(s), r = DT.cornerR(s), n = P.length;
      if (r > 0) { // rounded corners (round 34b): from the middle of the last side, an arc at every corner (also in the PDF)
        c.moveTo((P[n - 1].x + P[0].x) / 2, (P[n - 1].y + P[0].y) / 2);
        P.forEach(function (p, i) { const q = P[(i + 1) % n]; c.arcTo(p.x, p.y, q.x, q.y, r); });
      } else P.forEach(function (p, i) { if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); });
      c.closePath();
    } else if (s.kind === 'cloud') { // revision cloud: arcs bulging outwards (DT.cloudArcs)
      for (const A of DT.cloudArcs(s)) c.arc(A.cx, A.cy, A.r, A.a0, A.a1);
      c.closePath();
    } else {
      c.rect(x, y, w, h);
    }
  }

  // Text is drawn at a 100px font and scaled down, which keeps tiny sizes exact.
  // half: half the width the lines are aligned in (their left or right edge), around the centre.
  function drawTextBlock(c, s, half, dy) {
    const lines = DT.textLines(s), f = DT.fontMm(s), k = f / 100, z = DT.textExtent(s), align = DT.alignOf(s);
    c.save();
    c.scale(k, k);
    c.font = DT.fontCss(s);
    c.fillStyle = DT.textColorOf(s);
    c.textBaseline = 'alphabetic'; // round 67: on the baseline Arial's 'middle' gave (DT.TEXT_MID), so text keeps its place in Arimo
    c.textAlign = align;
    const x = align === 'center' ? 0 : (align === 'left' ? -half : half) / k;
    for (let i = 0; i < lines.length; i++) {
      const y = ((dy || 0) - z.h / 2 + (i + 0.5) * f * 1.25) / k + DT.TEXT_MID * 100; // the baseline
      c.fillText(lines[i], x, y);
      if (s.underline && lines[i]) { // like Arial's own underline: 0.1 below the baseline, 0.07 thick
        const w = c.measureText(lines[i]).width;
        c.fillRect(align === 'center' ? x - w / 2 : align === 'left' ? x : x - w, y + 10, w, 7);
      }
    }
    c.restore();
  }

  function drawLine(c, s, minW) {
    const dx = s.x2 - s.x1, dy = s.y2 - s.y1, len = Math.hypot(dx, dy);
    if (!len) return;
    const A = DT.arcOf(s);
    if (A) return drawArc(c, s, A, minW);
    const w = setStroke(c, s, minW);
    const ux = dx / len, uy = dy / len;
    const head = Math.min(len * 0.5, DT.headLen(s, w)), cut = headCut(s, head, w);
    let ax = s.x1, ay = s.y1, bx = s.x2, by = s.y2;
    if (s.arrowStart) { ax += ux * cut; ay += uy * cut; }
    if (s.arrowEnd) { bx -= ux * cut; by -= uy * cut; }
    const m = headMask(c, s, [].concat(s.arrowEnd ? [{ x: s.x2, y: s.y2, ux: ux, uy: uy }] : [], s.arrowStart ? [{ x: s.x1, y: s.y1, ux: -ux, uy: -uy }] : []), head, w);
    c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
    endMask(c, m);
    if (s.arrowEnd) lineHead(c, s, s.x2, s.y2, ux, uy, head, w);
    if (s.arrowStart) lineHead(c, s, s.x1, s.y1, -ux, -uy, head, w);
  }

  // A bent line: the arc, shortened under the arrowheads, which point along the curve. Always drawn
  // with growing angles (pdfvector.js knows no "anticlockwise").
  function drawArc(c, s, A, minW) {
    const w = setStroke(c, s, minW);
    const head = Math.min(A.len * 0.5, DT.headLen(s, w)), da = headCut(s, head, w) / A.r, hd = head / A.r;
    let b1 = A.a1, b2 = A.a1 + A.dir * A.sweep;
    if (s.arrowStart) b1 += A.dir * da;
    if (s.arrowEnd) b2 -= A.dir * da;
    const at = function (a) { return { x: A.cx + A.r * Math.cos(a), y: A.cy + A.r * Math.sin(a) }; };
    const dirOf = function (p, back) { // pointing from the point one head length back on the arc to the tip
      const dx = p.x - back.x, dy = p.y - back.y, l = Math.hypot(dx, dy) || 1;
      return { x: p.x, y: p.y, ux: dx / l, uy: dy / l };
    };
    const tips = [].concat(s.arrowEnd ? [dirOf({ x: s.x2, y: s.y2 }, at(A.a1 + A.dir * (A.sweep - hd)))] : [], s.arrowStart ? [dirOf({ x: s.x1, y: s.y1 }, at(A.a1 + A.dir * hd))] : []);
    const m = headMask(c, s, tips, head, w);
    c.beginPath();
    if (A.dir > 0) c.arc(A.cx, A.cy, A.r, b1, b2); else c.arc(A.cx, A.cy, A.r, b2, b1);
    c.stroke();
    endMask(c, m);
    for (const t of tips) lineHead(c, s, t.x, t.y, t.ux, t.uy, head, w);
  }

  // The arrowheads of lines, bent lines and polylines (round 27): s.arrowType 'filled' (missing, the triangle of
  // before), 'open' (a V of two strokes, like a hand-drawn arrow) or 'dot' (a round dot on the end point).
  // Round 66: dimensions take them too (before: always the filled triangle). How far the line stops short of its end under the head:
  // Round 54: with a line opacity below 100 % the line and its heads must not lie on top of each other (they would show
  // darker): under a filled head the line stops exactly at the head's base; open V and dot heads mask the line (headMask).
  function headCut(s, head, w) {
    return s.arrowType === 'open' ? w / 2 : s.arrowType === 'dot' ? 0 : lineAlpha(s) < 1 ? head : head * 0.9;
  }
  // Round 54: below 100 % the line of s is drawn only outside what its open V or dot heads cover: a clip (nonzero) of a
  // large rectangle, for each dot a reversed circle (a 64-gon just outside it), for each V a reversed circle round its arms
  // with the inside of the V (between the arms' inner edges, from where they meet) added again. tips: the head tips with
  // their outward directions. Exactly where the head ends the line begins, on the screen, in the PNG and in the PDF.
  // Returns true when a clip was set (the caller ends it with endMask after the line).
  const V_SIN = 0.42 / Math.hypot(0.42, 0.85), V_COS = 0.85 / Math.hypot(0.42, 0.85);
  function ringArea(r) { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a; }
  function headMask(c, s, tips, head, w) {
    if (lineAlpha(s) >= 1 || (s.arrowType !== 'open' && s.arrowType !== 'dot') || !tips.length) return false;
    const b = DT.aabb(s), pad = head * 3 + w * 4 + 1, h = w / 2;
    const rect = [[b.x - pad, b.y - pad], [b.x + b.w + pad, b.y - pad], [b.x + b.w + pad, b.y + b.h + pad], [b.x - pad, b.y + b.h + pad]];
    const sign = Math.sign(ringArea(rect)), rings = [rect];
    const orient = function (r, same) { return Math.sign(ringArea(r)) === (same ? sign : -sign) ? r : r.slice().reverse(); };
    const circle = function (x, y, r) { const n = 64, k = r / Math.cos(Math.PI / n), o = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; o.push([x + k * Math.cos(a), y + k * Math.sin(a)]); } return o; };
    for (const t of tips) {
      if (s.arrowType === 'dot') { rings.push(orient(circle(t.x, t.y, head * 0.32), false)); continue; }
      const nx = -t.uy, ny = t.ux, cx = t.x - t.ux * h, cy = t.y - t.uy * h, R = 0.85 * head + 2 * w; // the V's corner, its reach
      const px = cx - t.ux * h / V_SIN, py = cy - t.uy * h / V_SIN, L = 3 * R / V_SIN; // where the arms' inner edges meet
      const dx1 = -t.ux * V_COS + nx * V_SIN, dy1 = -t.uy * V_COS + ny * V_SIN, dx2 = -t.ux * V_COS - nx * V_SIN, dy2 = -t.uy * V_COS - ny * V_SIN;
      rings.push(orient(circle(cx, cy, R), false));
      rings.push(orient([[px, py], [px + dx1 * L, py + dy1 * L], [px + dx2 * L, py + dy2 * L]], true));
    }
    c.save();
    c.beginPath();
    for (const r of rings) { r.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); }
    c.clip('nonzero');
    return true;
  }
  function endMask(c, on) { if (!on) return; if (c.endClip) c.endClip(); c.restore(); }
  // Round 54: a conveyor's drums, flights and motor are drawn only outside the band of its outline (its outline grown and
  // shrunk by half the drawn width w, Clipper): a clip (even-odd) of a large rectangle and the band's rings.
  function convBandMask(c, s, G, w) {
    const C = window.ClipperLib, K = 1e4, flat = DT.convOutline(G);
    if (!C || flat.length < 3) return false;
    const path = flat.map(function (p) { return { X: Math.round(p.x * K), Y: Math.round(p.y * K) }; }), rings = [];
    for (const d of [w / 2, -w / 2]) {
      const co = new C.ClipperOffset(4, 0.25 * K * 0.002), out = new C.Paths();
      co.AddPath(path, C.JoinType.jtMiter, C.EndType.etClosedPolygon);
      co.Execute(out, d * K);
      for (const r of out) rings.push(r.map(function (p) { return [p.X / K, p.Y / K]; }));
    }
    if (!rings.length) return false;
    const b = DT.aabb(s), pad = G.W + w * 4 + 1;
    rings.unshift([[b.x - pad, b.y - pad], [b.x + b.w + pad, b.y - pad], [b.x + b.w + pad, b.y + b.h + pad], [b.x - pad, b.y + b.h + pad]]);
    c.save();
    c.beginPath();
    for (const r of rings) { r.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); }
    c.clip('evenodd');
    return true;
  }
  // the head of line s with its tip at (px, py), pointing in direction (ux, uy); w = the drawn line width
  function lineHead(c, s, px, py, ux, uy, head, w) {
    c.fillStyle = s.stroke;
    if (s.arrowType === 'dot') {
      c.beginPath(); c.arc(px, py, head * 0.32, 0, Math.PI * 2); c.fill();
    } else if (s.arrowType === 'open') { // the round join reaches w / 2 beyond its corner, so the corner sits that far back
      const tx = px - ux * w / 2, ty = py - uy * w / 2, qx = tx - ux * head * 0.85, qy = ty - uy * head * 0.85, half = head * 0.42;
      c.save();
      c.setLineDash([]); c.lineCap = c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(qx - uy * half, qy + ux * half);
      c.lineTo(tx, ty);
      c.lineTo(qx + uy * half, qy - ux * half);
      c.stroke();
      c.restore();
    } else arrowHead(c, px, py, ux, uy, head);
  }
  // filled arrowhead with its tip at (px, py), pointing in direction (ux, uy)
  function arrowHead(c, px, py, ux, uy, head, k) {
    const half = head * (k || 0.36), qx = px - ux * head, qy = py - uy * head;
    c.beginPath();
    c.moveTo(px, py);
    c.lineTo(qx - uy * half, qy + ux * half);
    c.lineTo(qx + uy * half, qy - ux * half);
    c.closePath(); c.fill();
  }

  // Dimension: extension lines, dimension line with arrowheads, text above the line.
  function drawDim(c, s, minW) {
    const g = DT.dimGeom(s);
    if (!g.len) return;
    const w = setStroke(c, { stroke: s.stroke, strokeOpacity: s.strokeOpacity, strokeWidth: s.strokeWidth, dash: 'solid' }, minW);
    // round 66 (his wish): the arrowheads of arrows and callout notes (s.arrowType: filled, open V or dot; the size from the line
    // width, DT.headLen), the extension lines 1.5 mm beyond the dimension line and at most 1 mm off the measured points, as before
    // round 58 (round 58's slender heads and parts that followed the text height are gone, also on dimensions drawn since then)
    const o = s.offset || 0, sg = o < 0 ? -1 : 1, gap = Math.min(DT.DIM_GAP, Math.abs(o) * 0.3);
    const head = Math.min(g.len * 0.3, DT.headLen(s, w)), hc = headCut(s, head, w), over = DT.dimOver(s, head, w); // round 66b
    const tips = [{ x: g.a.x, y: g.a.y, ux: -g.ux, uy: -g.uy }, { x: g.b.x, y: g.b.y, ux: g.ux, uy: g.uy }];
    // below 100 % open V or dot heads mask the line (headMask): a V's mask would also cut the extension lines (it covers the round
    // its arms), so they are drawn first, unmasked; a dot's covers only the dot, so they go inside it and nothing shows darker there
    const masked = lineAlpha(s) < 1 && (s.arrowType === 'open' || s.arrowType === 'dot');
    const extLines = function () {
      if (Math.abs(o) <= gap) return;
      for (const p of [[s.x1, s.y1, g.a], [s.x2, s.y2, g.b]]) { // from just off the measured point to just beyond the dimension line
        c.moveTo(p[0] + g.nx * gap * sg, p[1] + g.ny * gap * sg);
        c.lineTo(p[2].x + g.nx * over * sg, p[2].y + g.ny * over * sg);
      }
    };
    if (masked && s.arrowType === 'open') { c.beginPath(); extLines(); c.stroke(); }
    const m = masked && headMask(c, s, tips, head, w);
    c.beginPath();
    if (!masked || s.arrowType === 'dot') extLines();
    c.moveTo(g.a.x + g.ux * hc, g.a.y + g.uy * hc);
    c.lineTo(g.b.x - g.ux * hc, g.b.y - g.uy * hc);
    c.stroke();
    endMask(c, m);
    for (const t of tips) lineHead(c, s, t.x, t.y, t.ux, t.uy, head, w);
    c.globalAlpha = 1; // the text has its own colour, never the line opacity
    if (s.id === DT.editingId) return;
    const L = DT.dimLayout(s); // text above and below the dimension line, upright
    c.translate(L.mid.x, L.mid.y);
    c.rotate((L.rot * Math.PI) / 180);
    if (s.fill && s.fill !== 'none') { // background behind the text, above and below the line separately
      c.globalAlpha = s.fillOpacity == null ? 1 : s.fillOpacity;
      c.fillStyle = s.fill;
      for (const above of [true, false]) {
        const part = L.lines.filter(function (l, i) { return (i <= L.k) === above; });
        if (!part.length) continue;
        const w = Math.max.apply(null, part.map(function (l) { return DT.dimLineW(s, l.text); })) + L.f * 0.4, h = part.length * L.lh;
        c.fillRect(-w / 2, above ? -L.gap - h : L.gap, w, h);
      }
      c.globalAlpha = 1;
    }
    for (const l of L.lines) {
      drawTextBlock(c, { text: l.text, textH: s.textH, bold: s.bold, italic: s.italic, underline: s.underline, textColor: DT.textColorOf(s), align: 'center' }, 0, -l.d);
    }
  }

  // Freehand line: a smooth curve through the midpoints between the recorded points.
  function drawFree(c, s, minW) {
    const p = s.pts;
    if (!p || p.length < 2) return;
    const trace = function () {
      c.beginPath();
      c.moveTo(p[0][0], p[0][1]);
      for (let i = 1; i < p.length - 1; i++) {
        c.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
      }
      c.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
      if (s.closed) c.closePath();
    };
    trace();
    if (s.closed) {
      if (s.fill && s.fill !== 'none') {
        c.globalAlpha = s.fillOpacity == null ? 1 : s.fillOpacity;
        c.fillStyle = s.fill;
        c.fill();
        c.globalAlpha = 1;
      }
      hatchIn(c, s, minW, trace, 'nonzero', null);
    }
    if (s.stroke && s.stroke !== 'none') {
      setStroke(c, s, minW);
      c.lineJoin = 'round';
      if (s.dash === 'solid') c.lineCap = 'round';
      c.stroke();
    }
  }

  // Combined shape (result of unite, minus ...): outer rings and holes, filled even-odd.
  function drawPath(c, s, minW) {
    const trace = function () {
      c.beginPath();
      for (const r of s.rings) {
        r.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
        c.closePath();
      }
    };
    trace();
    if (s.fill && s.fill !== 'none') {
      c.globalAlpha = s.fillOpacity == null ? 1 : s.fillOpacity;
      c.fillStyle = s.fill;
      c.fill('evenodd');
      c.globalAlpha = 1;
    }
    hatchIn(c, s, minW, trace, 'evenodd', null);
    if (s.stroke && s.stroke !== 'none') { setStroke(c, s, minW); c.stroke(); }
  }

  // Free shape (round 20, Edit points): straight pieces and curves through its points. Closed: fill (even-odd,
  // so holes stay holes), line and a label in the frame of its label angle. Open: arrowheads, the line
  // stopping under them and the heads pointing along the curve, as for bent lines.
  // piece g shortened at its end to stop d before its end point (straight distance)
  function cutEnd(g, d) {
    const far = function (t) { const p = DT.bezAt(g, t); return Math.hypot(p.x - g.b.x, p.y - g.b.y); };
    let lo = 0, hi = 1;
    if (far(0) <= d) return { a: g.a, c1: g.a, c2: g.a, b: g.a, curve: true, t: 0 };
    for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (far(m) > d) lo = m; else hi = m; }
    const r = g.curve ? DT.bezSplit(g, lo)[0] : { a: g.a, c1: g.a, c2: DT.bezAt(g, lo), b: DT.bezAt(g, lo), curve: false };
    if (!g.curve) r.c2 = r.b;
    r.t = lo;
    return r;
  }
  function flip(g) { return { a: g.b, c1: g.c2, c2: g.c1, b: g.a, curve: g.curve }; }
  function drawPoly(c, s, minW) {
    const cons = s.contours.map(function (r) { return DT.polySegs(r, s.closed); });
    const stroke = s.stroke && s.stroke !== 'none', tips = [];
    let head = 0;
    if (!s.closed && stroke && (s.arrowStart || s.arrowEnd) && cons[0].length) {
      const w = Math.max(s.strokeWidth || 0, minW || 0), segs = cons[0];
      let total = 0;
      for (const g of segs) { const q = DT.flatSeg(g, 0.05, [g.a]); for (let i = 1; i < q.length; i++) total += Math.hypot(q[i].x - q[i - 1].x, q[i].y - q[i - 1].y); }
      head = Math.min(total * 0.5, DT.headLen(s, w));
      const tip = function (g) { // the tip at the end of g, pointing from one head length back on the curve
        const q = cutEnd(g, head).b, dx = g.b.x - q.x, dy = g.b.y - q.y, l = Math.hypot(dx, dy) || 1;
        return { x: g.b.x, y: g.b.y, ux: dx / l, uy: dy / l };
      };
      const cut = headCut(s, head, w);
      if (s.arrowEnd) { const k = segs.length - 1; tips.push(tip(segs[k])); if (cut) segs[k] = cutEnd(segs[k], cut); }
      if (s.arrowStart) { tips.push(tip(flip(segs[0]))); if (cut) segs[0] = flip(cutEnd(flip(segs[0]), cut)); }
    }
    const trace = function () {
      c.beginPath();
      for (const segs of cons) {
        if (!segs.length) continue;
        c.moveTo(segs[0].a.x, segs[0].a.y);
        for (const g of segs) { if (g.curve) c.bezierCurveTo(g.c1.x, g.c1.y, g.c2.x, g.c2.y, g.b.x, g.b.y); else c.lineTo(g.b.x, g.b.y); }
        if (s.closed) c.closePath();
      }
    };
    trace();
    if (s.closed && s.fill && s.fill !== 'none') {
      c.globalAlpha = s.fillOpacity == null ? 1 : s.fillOpacity;
      c.fillStyle = s.fill;
      c.fill('evenodd');
      c.globalAlpha = 1;
    }
    if (s.closed) hatchIn(c, s, minW, trace, 'evenodd', null);
    if (stroke) {
      const w = setStroke(c, s, minW);
      const m = headMask(c, s, tips, head, w);
      if (m) trace(); // the mask used the path: the line again
      c.stroke();
      endMask(c, m);
      for (const t of tips) lineHead(c, s, t.x, t.y, t.ux, t.uy, head, w);
      c.globalAlpha = 1;
    }
    if (s.closed && s.text && s.id !== DT.editingId) {
      const lb = DT.labelBox(s);
      c.translate(lb.x, lb.y);
      c.rotate((lb.rot * Math.PI) / 180);
      drawTextBlock(c, lb, Math.max(0, lb.w / 2 - DT.labelPad(lb)), DT.labelOffset(lb));
    }
  }

  // Picture: the cropped part of the image, with its transparency and optionally see-through white.
  function drawPicture(c, s) {
    const im = DT.imageSource(s), cr = s.crop || [0, 0, 1, 1];
    c.globalAlpha = s.opacity == null ? 1 : s.opacity;
    if (!im) { c.fillStyle = 'rgba(156,163,175,.35)'; c.fillRect(-s.w / 2, -s.h / 2, s.w, s.h); return; } // still loading
    const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height, free = DT.hasClip(s);
    c.imageSmoothingQuality = 'high';
    if (free) { DT.clipPath(c, s); c.clip(); } // free crop (round 35): only inside its outline
    if (s.flip) c.scale(-1, 1); // mirrored
    c.drawImage(im, cr[0] * W, cr[1] * H, (cr[2] - cr[0]) * W, (cr[3] - cr[1]) * H, -s.w / 2, -s.h / 2, s.w, s.h);
    if (free && c.endClip) c.endClip(); // the PDF ends its clip explicitly (pdfvector.js)
  }
  // While cropping, the whole image shows faintly, so cut-away parts can be pulled back.
  function drawCropBack(c, s) {
    const im = DT.imageSource(s);
    if (!im) return;
    const f = DT.fullFrame(s, true);
    c.save();
    c.translate(s.x, s.y);
    c.rotate(((s.rot || 0) * Math.PI) / 180);
    if (s.flip) c.scale(-1, 1);
    c.globalAlpha = 0.3 * (s.opacity == null ? 1 : s.opacity);
    c.drawImage(im, f.x, f.y, f.w, f.h);
    c.restore();
  }

  // ---------- pipes (round 31, geometry in pipe.js) ----------
  // drawing steps of pipe.js into the path: points, and arcs from a0 to a1 (anticlockwise when a1 < a0)
  function stepsPath(c, steps, move) {
    for (const st of steps) {
      if (st.arc) c.arc(st.arc.c.x, st.arc.c.y, st.arc.r, st.arc.a0, st.arc.a1, st.arc.a1 < st.arc.a0);
      else if (move) { c.moveTo(st.x, st.y); move = false; } else c.lineTo(st.x, st.y);
    }
  }
  function backSteps(steps) {
    return steps.slice().reverse().map(function (st) { return st.arc ? { arc: { c: st.arc.c, r: st.arc.r, a0: st.arc.a1, a1: st.arc.a0 } } : st; });
  }
  // the outline at the outside diameter (filled when it has a fill; straight lines across at the two ends), a thin
  // dash-dot centre line a little beyond the ends, and the label ("DN250") along it in the text style
  function drawPipe(c, s, minW) {
    const G = DT.pipeGeom(s);
    if (G.pts.length < 2) return;
    const trace = function () {
      c.beginPath();
      stepsPath(c, G.left, true);
      stepsPath(c, backSteps(G.right), false);
      c.closePath();
    };
    trace();
    if (s.fill && s.fill !== 'none') {
      c.globalAlpha = s.fillOpacity == null ? 1 : s.fillOpacity;
      c.fillStyle = s.fill;
      c.fill();
      c.globalAlpha = 1;
    }
    hatchIn(c, s, minW, trace, 'nonzero', null);
    setStroke(c, s, minW);
    c.stroke();
    c.globalAlpha = 1; // round 54: the centre line and the label are not the line
    if (onScreen) { // the centre line (round 31b, his wish): a helper on the screen only, in the colour of snap points, never exported
      // round 43: it follows the pipe: half as wide as the walls on the screen (1 to 2 px), and its dashes grow with the
      // pipe's diameter on the screen (at least 12 / 3 / 2 / 3 px, at most four times that)
      const px = minW, p0 = G.centre[0], pe = G.centre[G.centre.length - 1];
      const lw = Math.min(2, Math.max(1, (s.strokeWidth || 0) / px / 2)), u = Math.min(4, Math.max(1, (2 * G.h) / px / 12)), ext = 6 * px * u;
      c.strokeStyle = DT.SNAP_COLOR;
      c.lineWidth = px * lw;
      c.lineCap = 'butt';
      c.setLineDash([12 * px * u, 3 * px * u, 2 * px * u, 3 * px * u]);
      c.beginPath();
      c.moveTo(p0.x - G.u0.x * ext, p0.y - G.u0.y * ext);
      stepsPath(c, G.centre, false);
      c.lineTo(pe.x + G.u1.x * ext, pe.y + G.u1.y * ext);
      c.stroke();
      c.setLineDash([]);
    }
    if (G.label && s.id !== DT.editingId) {
      c.save();
      c.translate(G.label.x, G.label.y);
      c.rotate((G.label.rot * Math.PI) / 180);
      drawTextBlock(c, { text: G.label.text, textH: s.textH, bold: s.bold, italic: s.italic, underline: s.underline, textColor: DT.textColorOf(s), align: 'center' }, 0, 0);
      c.restore();
    }
  }
  // A conveyor (round 50, conveyor.js DT.convGeom): the outline (belt, trough; in the side view the belt round its drums)
  // with the line width and type, filled when it has a fill; the drums, flights and the motor in thinner solid lines; small
  // filled arrowheads along the centre line; the label in the text style (inside when it fits, else above it).
  function drawConv(c, s, minW) {
    const G = DT.convGeom(s, true); // round 57: with the helix
    if (G.L <= 1e-12) return;
    const trace = function () { c.beginPath(); stepsPath(c, G.body, true); c.closePath(); };
    trace();
    if (s.fill && s.fill !== 'none') {
      c.globalAlpha = s.fillOpacity == null ? 1 : s.fillOpacity;
      c.fillStyle = s.fill;
      c.fill();
      c.globalAlpha = 1;
    }
    hatchIn(c, s, minW, trace, 'nonzero', null);
    const ow = setStroke(c, s, minW);
    c.stroke();
    const thin = { stroke: s.stroke, strokeOpacity: s.strokeOpacity, strokeWidth: DT.convDetailW(s), dash: 'solid' };
    if (G.thin.length || G.circles.length || G.motor || G.helix) {
      setStroke(c, thin, minW);
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const m = lineAlpha(s) < 1 && convBandMask(c, s, G, ow); // round 54: below 100 % the details stop at the outline
      const poly = function (list) { // round 57: the helix waves, cubic curves
        for (const q of list) { c.moveTo(q.a.x, q.a.y); for (const k of q.c) c.bezierCurveTo(k[0].x, k[0].y, k[1].x, k[1].y, k[2].x, k[2].y); }
      };
      if (G.helix) { // round 57: the wave half a turn later, behind: dashed and lighter
        c.save();
        c.globalAlpha = lineAlpha(s) * 0.45;
        c.lineCap = 'butt';
        c.setLineDash(G.helix.dash);
        c.beginPath(); poly(G.helix.back); c.stroke();
        c.restore();
      }
      c.beginPath(); // round 54: lines and circles in one path, so where they meet nothing is drawn twice
      for (const l of G.thin) { c.moveTo(l[0].x, l[0].y); c.lineTo(l[1].x, l[1].y); }
      if (G.helix) poly(G.helix.front); // round 57: the front wave of the screw
      if (G.motor) { const mt = G.motor.shaft; c.moveTo(mt[0].x, mt[0].y); c.lineTo(mt[1].x, mt[1].y); }
      for (const k of G.circles.concat(G.motor ? [G.motor] : [])) {
        c.moveTo(k.c.x + k.r, k.c.y);
        c.arc(k.c.x, k.c.y, k.r, 0, Math.PI * 2);
        c.closePath();
      }
      c.stroke();
      endMask(c, m);
      if (G.drums) { // the axles of the drums: a small dot
        c.fillStyle = s.stroke;
        for (const d of G.drums) { c.beginPath(); c.arc(d.x, d.y, Math.max(thin.strokeWidth, G.W * 0.045), 0, Math.PI * 2); c.closePath(); c.fill(); }
      }
    }
    if (G.motor) { // M in the motor circle, upright
      c.save();
      c.translate(G.motor.c.x, G.motor.c.y);
      c.rotate((G.motor.rot * Math.PI) / 180);
      drawTextBlock(c, { text: 'M', textH: G.motor.r * 0.95, textColor: s.stroke, align: 'center' }, 0, 0);
      c.restore();
    }
    if (G.chevrons.length) { // round 57: the wide open chevrons, one stroke (so at a line opacity below 100 % nothing is darker)
      c.globalAlpha = lineAlpha(s);
      c.strokeStyle = s.stroke;
      c.lineWidth = Math.max(G.chevW, minW || 0);
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.setLineDash([]);
      c.beginPath();
      for (const v of G.chevrons) { c.moveTo(v[0].x, v[0].y); c.lineTo(v[1].x, v[1].y); c.lineTo(v[2].x, v[2].y); }
      c.stroke();
    }
    c.globalAlpha = 1;
    if (G.label && s.id !== DT.editingId) {
      c.save();
      c.translate(G.label.x, G.label.y);
      c.rotate((G.label.rot * Math.PI) / 180);
      drawTextBlock(c, { text: G.label.text, textH: s.textH, bold: s.bold, italic: s.italic, underline: s.underline, textColor: DT.textColorOf(s), align: 'center' }, 0, 0);
      c.restore();
    }
  }
  let onScreen = false; // true while render() draws the shapes on the screen (not exports, shadow pictures, previews of Copy style)
  // corners of pipes whose bend does not fit (screen only, never in exports): a red ring
  // A callout (round 64, callout.js DT.callGeom): the background (Fill), the leader with its dot or arrowhead, the circle
  // or the line under the text (one stroke with the leader, so a line opacity below 100 % shows no darker spot), the text.
  function drawCall(c, s, minW) {
    const G = DT.callGeom(s);
    if (s.fill && s.fill !== 'none') {
      c.globalAlpha = s.fillOpacity == null ? 1 : s.fillOpacity;
      c.fillStyle = s.fill;
      c.beginPath();
      if (G.circle) c.arc(G.circle.c.x, G.circle.c.y, G.circle.r, 0, Math.PI * 2); else c.rect(G.bg.x, G.bg.y, G.bg.w, G.bg.h);
      c.fill();
      c.globalAlpha = 1;
    }
    if (s.stroke && s.stroke !== 'none') {
      const L = DT.callLeader(s, G), w = setStroke(c, { stroke: s.stroke, strokeOpacity: s.strokeOpacity, strokeWidth: s.strokeWidth, dash: 'solid' }, minW);
      c.lineCap = 'butt'; c.lineJoin = 'miter';
      let tip = null;
      if (L) { // from the leader's start to just short of the tip (under the head), as drawLine does
        const dx = L.x2 - L.x1, dy = L.y2 - L.y1, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
        const head = Math.min(len * 0.5, DT.headLen(L, w)), cut = headCut(L, head, w);
        let ax = L.x1, ay = L.y1;
        if (G.circle) { ax += ux * w / 2; ay += uy * w / 2; } // it starts where the circle's line ends
        tip = { ux: ux, uy: uy, head: head, bx: L.x2 - ux * cut, by: L.y2 - uy * cut, a: { x: ax, y: ay } };
      }
      const bb = DT.callBox(s), mk = L && Object.assign({}, L, { x1: bb.x, y1: bb.y, x2: bb.x + bb.w, y2: bb.y + bb.h }); // the mask covers all of it
      const m = L && headMask(c, mk, [{ x: L.x2, y: L.y2, ux: tip.ux, uy: tip.uy }], tip.head, w);
      c.beginPath();
      if (G.bar) { // the line under the text and the leader as one line
        c.moveTo(G.bar[1].x, G.bar[1].y); c.lineTo(G.bar[0].x, G.bar[0].y);
        if (tip) c.lineTo(tip.bx, tip.by);
      } else if (tip) { c.moveTo(tip.a.x, tip.a.y); c.lineTo(tip.bx, tip.by); }
      c.stroke();
      endMask(c, m);
      if (G.circle) { c.beginPath(); c.arc(G.circle.c.x, G.circle.c.y, G.circle.r, 0, Math.PI * 2); c.stroke(); }
      if (L) lineHead(c, L, L.x2, L.y2, tip.ux, tip.uy, tip.head, w);
      c.globalAlpha = 1;
    }
    if (s.id === DT.editingId) return; // the editor shows the text while it is typed
    const k = G.f / 100;
    c.save();
    c.scale(k, k);
    c.font = DT.fontCss(s);
    c.fillStyle = DT.textColorOf(s);
    c.textBaseline = 'alphabetic';
    c.textAlign = G.align;
    for (const l of G.lines) {
      if (!l.text) continue;
      const x = l.x / k, y = l.y / k;
      c.fillText(l.text, x, y);
      if (s.underline) { // like the text blocks: 0.1 below the baseline, 0.07 thick
        const tw = c.measureText(l.text).width;
        c.fillRect(G.align === 'center' ? x - tw / 2 : G.align === 'left' ? x : x - tw, y + 10, tw, 7);
      }
    }
    c.restore();
  }

  function drawPipeMarks(c, list) {
    for (const s of list) {
      if (!s.pipe) continue;
      const G = DT.pipeGeom(s);
      for (const i of G.bad) {
        const n = s.contours[0][i], q = DT.toScreen(n);
        c.beginPath();
        c.arc(q.x, q.y, 7, 0, Math.PI * 2);
        c.fillStyle = 'rgba(220, 38, 38, 0.18)'; c.fill();
        c.strokeStyle = '#dc2626'; c.lineWidth = 2; c.setLineDash([]); c.stroke();
      }
    }
  }

  // c must already be set up so that 1 unit = 1 world unit. minW keeps hairlines visible on screen.
  // Plans are drawn by drawPlan (screen) and DT.drawPlanExport (plan.js), not here. A PDF page as an
  // Object (round 81) is drawn here on the screen, at its place in the order; the exports draw it with
  // DT.drawPlanExport at that place (io.js), because it is drawn again sharply and that takes a moment.
  DT.drawShape = function (c, s, minW) {
    if (s.type === 'plan') {
      if (onScreen && !DT.isPlan(s)) drawPlan(c, s, c.canvas.width, c.canvas.height, false);
      return;
    }
    if (s.type === 'snap') return; // snap points (round 23): only on the screen, drawn by render()
    c.save();
    if (s.type === 'image') {
      c.translate(s.x, s.y);
      c.rotate(((s.rot || 0) * Math.PI) / 180);
      drawPicture(c, s);
    } else if (s.type === 'line') {
      drawLine(c, s, minW);
    } else if (s.type === 'dim') {
      drawDim(c, s, minW);
    } else if (s.type === 'free') {
      drawFree(c, s, minW);
    } else if (s.type === 'path') {
      drawPath(c, s, minW);
    } else if (s.type === 'poly') {
      if (s.pipe) drawPipe(c, s, minW); else drawPoly(c, s, minW);
    } else if (s.type === 'conv') {
      drawConv(c, s, minW); // round 50
    } else if (s.type === 'call') {
      drawCall(c, s, minW); // round 64
    } else {
      c.translate(s.x, s.y);
      c.rotate(((s.rot || 0) * Math.PI) / 180);
      if (s.type === 'text') { // background and border of a text block
        const z = DT.size(s);
        c.beginPath();
        c.rect(-z.w / 2, -z.h / 2, z.w, z.h);
      } else {
        boxPath(c, s);
      }
      if (s.fill && s.fill !== 'none') {
        c.globalAlpha = s.fillOpacity == null ? 1 : s.fillOpacity;
        c.fillStyle = s.fill;
        c.fill();
        c.globalAlpha = 1;
      }
      if (s.type === 'box') hatchIn(c, s, minW, function () { boxPath(c, s); }, 'nonzero', s.rot || 0);
      if (s.stroke && s.stroke !== 'none') {
        setStroke(c, s, minW);
        if (s.kind === 'cloud') c.lineJoin = 'round'; // the arcs meet in sharp points: no long mitre spikes
        c.stroke();
        c.globalAlpha = 1;
      }
      if (s.text && s.id !== DT.editingId) { // text blocks align within the text, labels within the box
        drawTextBlock(c, s, s.type === 'text' ? DT.textExtent(s).w / 2 : Math.max(0, s.w / 2 - DT.labelPad(s)),
          s.type === 'box' ? DT.labelOffset(s) : 0);
      }
    }
    c.restore();
  };

  // ---------- shadows (round 18) ----------
  // Soft (blurred, to the bottom right), hard (a sharp copy of the outline, to the bottom right) and glow
  // (soft, all around). A shadow is drawn just before its shape, as a picture: the shape is drawn as it
  // is, turned into the shadow colour (so a fill and its outline do not darken each other), grown
  // (glow), blurred and faded. On the screen these pictures are kept per shape and only made again
  // when the shape changes (not when it is only moved) or the zoom changes by a step, so moving
  // around stays as fast as without shadows. The PDF gets hard shadows as vector shapes.
  // round 38: soft 0.35 (was 0.4) with its wider blur, glow 0.5 (was 0.65: a dark smudge around text and filled shapes)
  const SHADOW_ALPHA = { soft: 0.35, hard: 0.35, glow: 0.5 };
  // how far the drawn shape can reach beyond its bounding box (line width, arrowheads, labels)
  function inkPad(s) { return (s.strokeWidth || 0) * 2 + 2 + (s.text ? DT.fontMm(s) : 0); }
  function freeCanvas(c) { if (c.close) c.close(); else c.width = c.height = 0; }
  // The shadow of s as a picture { canvas, x, y, w, h (its place in world units), px }, at ppu pixels per
  // world unit (fewer if it would have more than maxPx pixels), only the part inside the world
  // rectangle clip (null = all). null if nothing is left. bitmap: an ImageBitmap for the screen (drawn
  // without being copied to the graphics card again in every frame; small canvases are).
  function shadowPicture(s, ppu, clip, maxPx, minW, bitmap) {
    const k = DT.shadowOf(s), g = DT.shadowGeom(s), b = DT.aabb(s), e = inkPad(s) + g.grow + g.blur * 3;
    let x0 = b.x + g.dx - e, y0 = b.y + g.dy - e, x1 = b.x + b.w + g.dx + e, y1 = b.y + b.h + g.dy + e;
    if (clip) { x0 = Math.max(x0, clip.x); y0 = Math.max(y0, clip.y); x1 = Math.min(x1, clip.x + clip.w); y1 = Math.min(y1, clip.y + clip.h); }
    if (!(x1 > x0 && y1 > y0)) return null;
    ppu = Math.min(ppu, Math.sqrt(maxPx / ((x1 - x0) * (y1 - y0))));
    const W = Math.max(1, Math.ceil((x1 - x0) * ppu)), H = Math.max(1, Math.ceil((y1 - y0) * ppu));
    const a = document.createElement('canvas');
    a.width = W; a.height = H;
    const ac = a.getContext('2d');
    ac.setTransform(ppu, 0, 0, ppu, (g.dx - x0) * ppu, (g.dy - y0) * ppu);
    noHatch = true; // round 53: a shadow is the shape's outline and fill, not its hatch lines
    DT.drawShape(ac, s, minW);
    noHatch = false;
    ac.setTransform(1, 0, 0, 1, 0, 0);
    ac.globalCompositeOperation = 'source-in'; // everything drawn, in one colour
    ac.fillStyle = s.shadowColor || DT.SHADOW_COLOR;
    ac.fillRect(0, 0, W, H);
    let src = a;
    if (g.grow) { // glow: the silhouette grown on all sides (copies around it), then blurred
      const m = document.createElement('canvas');
      m.width = W; m.height = H;
      const mc = m.getContext('2d'), gr = g.grow * ppu, rings = Math.max(1, Math.min(6, Math.ceil(gr / 3)));
      mc.drawImage(a, 0, 0);
      for (let j = 1; j <= rings; j++) {
        for (let i = 0; i < 16; i++) { const t = ((i + (j % 2) / 2) / 16) * Math.PI * 2; mc.drawImage(a, (Math.cos(t) * gr * j) / rings, (Math.sin(t) * gr * j) / rings); }
      }
      freeCanvas(a);
      src = m;
    }
    bitmap = bitmap && typeof OffscreenCanvas !== 'undefined';
    const o = bitmap ? new OffscreenCanvas(W, H) : document.createElement('canvas');
    if (!bitmap) { o.width = W; o.height = H; }
    const oc = o.getContext('2d');
    oc.globalAlpha = SHADOW_ALPHA[k] || 0.4;
    if (g.blur) oc.filter = 'blur(' + g.blur * ppu + 'px)';
    oc.drawImage(src, 0, 0);
    freeCanvas(src);
    return { canvas: bitmap ? o.transferToImageBitmap() : o, x: x0, y: y0, w: W / ppu, h: H / ppu, px: W * H };
  }
  function rgba(c, a) {
    const n = parseInt(String(c || DT.SHADOW_COLOR).slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  // Hard shadow in the PDF as vector shapes: the shape again in the shadow colour, moved. A filled
  // closed shape becomes one area (its outline grown by half the line width), so the fill and the
  // outline do not darken each other where they overlap.
  function vectorShadow(c, s) {
    const g = DT.shadowGeom(s), col = rgba(s.shadowColor, SHADOW_ALPHA.hard), none = function (v) { return !v || v === 'none'; };
    const t = Object.assign({}, s, { textColor: col, fillOpacity: 1 });
    if (!none(s.stroke)) t.stroke = col;
    if (!none(s.fill)) t.fill = col;
    c.save();
    c.translate(g.dx, g.dy);
    const rings = s.type === 'image' ? [DT.frame(s).map(function (p) { return [p.x, p.y]; })] : DT.silhouetteRings(s);
    if (s.type === 'image' && DT.hasClip(s)) { // free crop (round 35): the outline, inside the crop frame
      c.beginPath();
      rings[0].forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
      c.closePath(); c.clip();
      c.beginPath();
      DT.clipWorld(s).forEach(function (p, i) { if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); });
      c.closePath();
      c.fillStyle = col; c.fill();
      if (c.endClip) c.endClip();
      c.restore();
      return;
    }
    if (rings) {
      c.beginPath();
      for (const r of rings) { r.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); }
      c.fillStyle = col;
      c.fill();
      t.fill = t.stroke = 'none'; // only a label is left to draw
    }
    noHatch = true;
    if (s.type !== 'image') DT.drawShape(c, t, 0);
    noHatch = false;
    c.restore();
  }
  // The shadow of s for an export: into the PNG canvas or the PDF (c.isPdf), ppu = pixels per world
  // unit of the export, clip = the exported area in world units.
  DT.drawShadow = function (c, s, minW, ppu, clip) {
    const k = DT.shadowOf(s);
    if (!k) return;
    // a picture with see-through parts (round 35) gets its shadow as a picture, so it follows what is left of it, as in the PNG
    const clear = s.type === 'image' && (s.whiteKey || DT.keyColorOf(s));
    if (c.isPdf && k === 'hard' && !clear) return vectorShadow(c, s);
    const p = shadowPicture(s, c.isPdf ? Math.min(ppu, 12) : ppu, clip, c.isPdf ? 8e6 : 24e6, minW); // PDF: at most about 300 DPI
    if (!p) return;
    c.save();
    c.imageSmoothingQuality = 'high';
    c.drawImage(p.canvas, p.x, p.y, p.w, p.h);
    c.restore();
    freeCanvas(p.canvas);
  };

  // Shadow pictures of the screen, per shape id: { sig, norm, bx, by, step, clip, pic, used }.
  const shadowCache = new Map();
  let shadowPx = 0, shadowEnd = 0, shadowLate = false;
  const SHADOW_PX = 4e6, SHADOW_CLIP_PX = 8e6, SHADOW_BUDGET = 64e6;
  // a quick fingerprint of a shape (freehand lines and combined shapes: without all their points)
  function sigOf(s) {
    let j;
    if (DT.isPointShape(s) && s.type !== 'poly') { // free shapes (round 20) have few points: all of them
      const p = s.type === 'path' ? s.rings[0] : s.pts, b = DT.aabb(s), m = p[p.length >> 1];
      j = JSON.stringify(Object.assign({}, s, { pts: 0, raw: 0, rings: s.type === 'path' ? s.rings.length : 0 })) + [b.x, b.y, b.w, b.h, p.length, p[0], m].join();
    } else j = JSON.stringify(s) + (s.pipe || s.type === 'conv' ? DT.doc.mmPerUnit : ''); // a pipe's width depends on the scale (round 31), a conveyor's too (round 50)
    return j + '|' + (DT.editingId === s.id) + '|' + (s.type !== 'image' || !!DT.imageSource(s));
  }
  function normOf(s, b) { // the same shape moved to 0,0: equal when only its place changed
    const t = DT.clone(s);
    DT.moveFrom(t, s, -b.x, -b.y);
    delete t.id;
    return sigOf(t) + (DT.editingId === s.id);
  }
  function dropShadow(id) {
    const e = shadowCache.get(id);
    if (!e) return;
    shadowPx -= e.pic.px;
    freeCanvas(e.pic.canvas);
    shadowCache.delete(id);
  }
  function screenShadow(s, view, need, minW, now) {
    const b = DT.aabb(s), pad = DT.shadowPad(s) + inkPad(s);
    if (b.x - pad > view.x + view.w || b.x + b.w + pad < view.x || b.y - pad > view.y + view.h || b.y + b.h + pad < view.y) return;
    const id = s.id || '#draft', sig = sigOf(s);
    let e = shadowCache.get(id);
    if (e && e.sig !== sig) {
      const norm = normOf(s, b);
      if (norm === e.norm) { // only moved: the same picture at the new place
        const dx = b.x - e.bx, dy = b.y - e.by;
        e.pic.x += dx; e.pic.y += dy;
        if (e.clip) { e.clip.x += dx; e.clip.y += dy; }
        e.bx = b.x; e.by = b.y; e.sig = sig;
      } else { dropShadow(id); e = null; }
    }
    const step = Math.pow(2, Math.ceil(Math.log2(need) * 2 - 1e-9) / 2); // in steps of √2, like the plans
    let fits = !!e;
    if (e && e.clip) { // a picture of only a part of a large shadow: does it cover what is in view?
      const vx0 = Math.max(view.x, b.x - pad), vy0 = Math.max(view.y, b.y - pad);
      const vx1 = Math.min(view.x + view.w, b.x + b.w + pad), vy1 = Math.min(view.y + view.h, b.y + b.h + pad);
      fits = e.clip.x <= vx0 && e.clip.y <= vy0 && e.clip.x + e.clip.w >= vx1 && e.clip.y + e.clip.h >= vy1;
    }
    if (!fits || (e.step !== step && !DT.moving())) {
      if (fits && performance.now() > shadowEnd) shadowLate = true; // enough work for this frame: the old one for now
      else {
        const big = (b.w + 2 * pad) * (b.h + 2 * pad) * step * step > SHADOW_PX;
        const clip = big ? { x: view.x - view.w / 4, y: view.y - view.h / 4, w: view.w * 1.5, h: view.h * 1.5 } : null;
        const norm = e ? e.norm : normOf(s, b);
        dropShadow(id);
        const pic = shadowPicture(s, step, clip, big ? SHADOW_CLIP_PX : SHADOW_PX, minW, true);
        if (!pic) return;
        e = { sig: sig, norm: norm, bx: b.x, by: b.y, step: step, clip: clip, pic: pic };
        shadowCache.set(id, e);
        shadowPx += pic.px;
      }
    }
    e.used = now;
    ctx.imageSmoothingQuality = 'low';
    ctx.drawImage(e.pic.canvas, e.pic.x, e.pic.y, e.pic.w, e.pic.h);
  }
  // after a frame: give back the memory of the least recently used shadow pictures over the budget
  function trimShadows(now) {
    if (shadowPx <= SHADOW_BUDGET) return;
    const list = Array.from(shadowCache.entries()).filter(function (x) { return x[1].used !== now; });
    list.sort(function (a, b) { return a[1].used - b[1].used; });
    for (const x of list) { if (shadowPx <= SHADOW_BUDGET * 0.75) break; dropShadow(x[0]); }
  }
  DT.shadowCacheInfo = function () { return { count: shadowCache.size, px: shadowPx }; }; // for tests

  // Handles of a single selected shape, in screen pixels. Used for drawing and for clicking.
  DT.handles = function (s) {
    const out = [];
    if (s.locked || s.type === 'snap') return out; // locked: no moving, resizing or turning; a snap point is only moved
    const hs = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
    if (s.type === 'line' || s.type === 'dim') {
      const a = DT.toScreen({ x: s.x1, y: s.y1 }), b = DT.toScreen({ x: s.x2, y: s.y2 });
      out.push({ id: 'p1', x: a.x, y: a.y }, { id: 'p2', x: b.x, y: b.y });
      if (s.type === 'dim') { // middle of the dimension line: drag it sideways
        const g = DT.dimGeom(s), m = DT.toScreen({ x: (g.a.x + g.b.x) / 2, y: (g.a.y + g.b.y) / 2 });
        out.push({ id: 'off', x: m.x, y: m.y });
      } else if (DT.arcOf(s)) { // middle of a bent line: drag it to bend more or less
        const m = DT.toScreen(DT.lineMid(s));
        out.push({ id: 'bend', x: m.x, y: m.y });
      }
      return out;
    }
    if (s.type === 'conv') { // round 50: the two ends (only the length changes) and a turning handle beside the middle
      const G = DT.convGeom(s), a = DT.toScreen({ x: s.x1, y: s.y1 }), b = DT.toScreen({ x: s.x2, y: s.y2 });
      out.push({ id: 'p1', x: a.x, y: a.y }, { id: 'p2', x: b.x, y: b.y });
      const t = DT.toScreen(G.at(G.L / 2, G.W / 2)), d = DT.rot(0, -1, DT.convLabelRot(G));
      out.push({ id: 'crot', x: t.x + d.x * 24, y: t.y + d.y * 24, tx: t.x, ty: t.y });
      return out;
    }
    if (s.type === 'call') { // round 64: the tip, the text end (the circle's centre, the landing), a note's width beside its text
      const G = DT.callGeom(s), a = DT.toScreen(G.tip), b = DT.toScreen(G.land);
      out.push({ id: 'p1', x: a.x, y: a.y });
      if (!G.circle) out.push({ id: 'p2', x: b.x, y: b.y }); // a circle is its own handle (a dot in its middle would hide the number)
      if (G.grip) { const g = DT.toScreen(G.grip); out.push({ id: 'cw', x: g.x, y: g.y }); }
      return out;
    }
    if (DT.isPointShape(s)) return boxHandles(DT.aabb(s), 'fsize', 'frot'); // on the straight bounding box
    const z = DT.size(s);
    if (s.type === 'box' || DT.isPic(s)) {
      for (const h of hs) {
        const p = DT.toScreen(DT.toWorld(s, { x: (h[0] * z.w) / 2, y: (h[1] * z.h) / 2 }));
        const e = h[0] && h[1] ? null : DT.rot(h[1] ? 1 : 0, h[0] ? 1 : 0, s.rot || 0); // a side handle: along its edge (round 85)
        out.push(Object.assign({ id: 'size', hx: h[0], hy: h[1], x: p.x, y: p.y }, e ? { ux: e.x, uy: e.y } : null));
      }
    }
    if (s.id === DT.cropId) return out; // cropping: the handles move the edges of the crop frame
    const top = DT.toScreen(DT.toWorld(s, { x: 0, y: -z.h / 2 })), d = DT.rot(0, -1, s.rot || 0);
    out.push({ id: 'rot', x: top.x + d.x * 24, y: top.y + d.y * 24, tx: top.x, ty: top.y });
    return out;
  };

  // handles on a straight box b (world units): 8 for the size, one for turning
  function boxHandles(b, size, rot) {
    const out = [];
    for (const h of [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]]) {
      const p = DT.toScreen({ x: b.x + ((h[0] + 1) / 2) * b.w, y: b.y + ((h[1] + 1) / 2) * b.h });
      out.push(Object.assign({ id: size, hx: h[0], hy: h[1], x: p.x, y: p.y }, h[0] && h[1] ? null : { ux: h[1] ? 1 : 0, uy: h[0] ? 1 : 0 })); // a side: along its edge
    }
    const t = DT.toScreen({ x: b.x + b.w / 2, y: b.y });
    out.push({ id: rot, x: t.x, y: t.y - 24, tx: t.x, ty: t.y });
    return out;
  }
  // Round 85: the two handle marks, drawn in screen pixels so they are sharp at 100 / 125 / 150 % ("Sharp at every
  // scaling"): a white fill inside a blue edge of exactly 1 screen pixel, odd sizes centred on the pixel under the point.
  // c is a canvas with the screen transform (device pixel ratio only), x, y in CSS pixels.
  const oddPx = function (n) { return 2 * Math.round((n - 1) / 2) + 1; }; // the nearest odd number of screen pixels
  function handleMark(c, x, y, w, h, ux, uy) {
    const t = c.getTransform(), k = t.a; // screen pixels per CSS pixel
    const L = oddPx(w * k), T = oddPx(h * k);
    let a = Math.atan2(uy, ux);
    const q = Math.round(a / (Math.PI / 2)) * (Math.PI / 2);
    if (Math.abs(a - q) < 0.002) a = q; // along x or y: exactly, so the edges lie on whole pixels
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.translate(Math.floor(x * k + t.e) + 0.5, Math.floor(y * k + t.f) + 0.5); // the middle of the screen pixel under the point
    c.rotate(a);
    c.setLineDash([]);
    c.fillStyle = '#2563eb'; c.fillRect(-L / 2, -T / 2, L, T);
    c.fillStyle = '#fff'; c.fillRect(-L / 2 + 1, -T / 2 + 1, L - 2, T - 2);
    c.restore();
  }
  // A bar: the middle grip of a straight piece of a polyline or pipe (points.js) and the side handle of a selection frame
  // (his wish, round 85: the same look). 13 × 5 CSS px with its edge (12 × 5 drawn with a 1 px line before), along ux, uy.
  DT.GRIP_BAR = { w: 13, h: 5 };
  DT.drawBar = function (c, x, y, ux, uy) { handleMark(c, x, y, DT.GRIP_BAR.w, DT.GRIP_BAR.h, ux, uy); };
  // A square: a corner handle of a selection frame (and a note's width handle), 9 × 9 CSS px with its edge, as before.
  DT.HANDLE_SQUARE = 9;
  DT.drawSquare = function (c, x, y) { handleMark(c, x, y, DT.HANDLE_SQUARE, DT.HANDLE_SQUARE, 1, 0); };

  // Handles around several selected shapes (a group or a multiple selection).
  DT.multiHandles = function () {
    if (DT.selected().some(function (s) { return s.locked; })) return [];
    const b = DT.boundsOf(DT.selected());
    return b ? boxHandles(b, 'msize', 'mrot') : [];
  };

  // locked shape: a small padlock at its top right corner (lines and dimensions: also a dashed line)
  function drawLock(c, s) {
    c.save();
    if (s.type === 'line' || s.type === 'dim') {
      const q = (s.type === 'line' ? DT.linePts(s) : [{ x: s.x1, y: s.y1 }, { x: s.x2, y: s.y2 }]).map(DT.toScreen);
      c.setLineDash([4, 3]);
      c.beginPath();
      q.forEach(function (p, i) { if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); });
      c.stroke();
    }
    const bb = DT.aabb(s), p = DT.toScreen({ x: bb.x + bb.w, y: bb.y }), x = p.x + 4, y = p.y - 18;
    c.setLineDash([]);
    c.fillStyle = '#2563eb';
    c.beginPath(); c.rect(x, y + 6, 12, 9); c.fill();
    c.lineWidth = 2;
    c.beginPath(); c.moveTo(x + 2.5, y + 6); c.lineTo(x + 2.5, y + 4); c.arc(x + 6, y + 4, 3.5, Math.PI, 0); c.lineTo(x + 9.5, y + 6); c.stroke();
    c.restore();
  }

  function drawSelection(c) {
    if (DT.tool === 'node' && DT.points) return DT.points.draw(c); // Edit points (round 20): the points instead of the handles
    if (DT.tool === 'array' && DT.array && DT.array.active()) return DT.array.draw(c); // the array panel (round 22): the originals and the centre
    if (DT.picEdit && DT.picEdit.draw(c)) return; // a free crop being drawn (round 35, picedit.js)
    const sel = DT.selected();
    c.strokeStyle = '#2563eb';
    c.lineWidth = 1;
    for (const s of sel) {
      if (s.locked) drawLock(c, s);
      if (s.type === 'line' || s.type === 'dim' || s.type === 'snap') continue; // a selected snap point is drawn blue
      let f;
      if (DT.isPointShape(s)) {
        const b = DT.aabb(s);
        f = [{ x: b.x, y: b.y }, { x: b.x + b.w, y: b.y }, { x: b.x + b.w, y: b.y + b.h }, { x: b.x, y: b.y + b.h }].map(DT.toScreen);
      } else f = DT.frame(s).map(DT.toScreen);
      c.setLineDash([4, 3]);
      c.beginPath();
      f.forEach(function (p, i) { if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); });
      c.closePath(); c.stroke();
      if (DT.isPic(s) && DT.hasClip(s)) { // the outline of a free crop (round 35)
        c.beginPath();
        DT.clipWorld(s).map(DT.toScreen).forEach(function (p, i) { if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); });
        c.closePath(); c.stroke();
      }
    }
    const crop = DT.cropId && DT.byId(DT.cropId);
    if (crop) { // cropping: thin outline of the whole image, solid crop frame
      const f = DT.fullFrame(crop);
      const fp = [[f.x, f.y], [f.x + f.w, f.y], [f.x + f.w, f.y + f.h], [f.x, f.y + f.h]].map(function (q) { return DT.toScreen(DT.toWorld(crop, { x: q[0], y: q[1] })); });
      c.strokeStyle = 'rgba(37,99,235,.6)';
      c.beginPath();
      fp.forEach(function (p, i) { if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); });
      c.closePath(); c.stroke();
      c.setLineDash([]);
      c.strokeStyle = '#2563eb'; c.lineWidth = 2;
      c.beginPath();
      DT.frame(crop).map(DT.toScreen).forEach(function (p, i) { if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); });
      c.closePath(); c.stroke();
      c.lineWidth = 1;
    }
    c.setLineDash([]);
    if (sel.length > 1) { // one frame around everything selected
      const b = DT.boundsOf(sel), a = DT.toScreen(b), z = DT.view.zoom;
      c.strokeRect(a.x, a.y, b.w * z, b.h * z);
    }
    if (sel.length >= 1 && !DT.editingId) {
      c.fillStyle = '#fff';
      const turn = function (h) { return h.id === 'rot' || h.id === 'frot' || h.id === 'mrot' || h.id === 'crot'; };
      const hs = sel.length === 1 ? DT.handles(sel[0]) : DT.multiHandles();
      for (const h of hs.filter(turn).concat(hs.filter(function (h) { return !turn(h); }))) { // the turning handle's stem first, under the bar it starts at (round 85)
        c.beginPath();
        if (h.id === 'rot' || h.id === 'frot' || h.id === 'mrot' || h.id === 'crot') {
          c.moveTo(h.tx, h.ty); c.lineTo(h.x, h.y); c.stroke();
          c.beginPath(); c.arc(h.x, h.y, 5, 0, Math.PI * 2);
        } else if (h.id === 'size' || h.id === 'fsize' || h.id === 'msize' || h.id === 'cw') {
          if (h.ux !== undefined) DT.drawBar(c, h.x, h.y, h.ux, h.uy); // a side: a bar along its edge (round 85)
          else DT.drawSquare(c, h.x, h.y); // a corner (and a note's width handle): a square
          continue;
        } else {
          c.arc(h.x, h.y, 5, 0, Math.PI * 2);
        }
        c.fill(); c.stroke();
      }
      if (sel.length === 1 && DT.drawGrips) DT.drawGrips(c, sel[0]); // the middle grips of a polyline or pipe (round 32)
    }
    const rd = DT.radiusHandles && DT.radiusHandles(); // the corner radius dots of a rectangle under the mouse (round 28)
    if (rd) {
      c.fillStyle = '#fff'; c.strokeStyle = '#2563eb'; c.lineWidth = 1.5;
      for (const p of rd) { c.beginPath(); c.arc(p.x, p.y, 4, 0, Math.PI * 2); c.fill(); c.stroke(); }
      c.lineWidth = 1;
    }
    if (sel.length > 1) {
      for (const s of sel) {
        if (s.type !== 'line' && s.type !== 'dim') continue;
        for (const h of DT.handles(s)) if (h.id !== 'off') { c.fillStyle = '#2563eb'; c.fillRect(h.x - 3, h.y - 3, 6, 6); }
      }
    }
  }

  // grid lines in screen pixels, through the zero point; every fifth line a little darker
  function drawGrid(c, W, H) {
    if (!DT.gridShown()) return;
    const st = DT.gridStep(), z = DT.view.zoom, o = DT.originOf(), a = DT.fromScreen({ x: 0, y: 0 }), b = DT.fromScreen({ x: W, y: H });
    for (const major of [false, true]) {
      c.strokeStyle = major ? 'rgba(37,99,235,.28)' : 'rgba(37,99,235,.12)';
      c.lineWidth = 1;
      c.beginPath();
      for (let i = Math.ceil((a.x - o.x) / st); o.x + i * st <= b.x; i++) {
        if ((i % 5 === 0) !== major) continue;
        const x = Math.round((o.x + i * st) * z + DT.view.ox) + 0.5;
        c.moveTo(x, 0); c.lineTo(x, H);
      }
      for (let i = Math.ceil((a.y - o.y) / st); o.y + i * st <= b.y; i++) {
        if ((i % 5 === 0) !== major) continue;
        const y = Math.round((o.y + i * st) * z + DT.view.oy) + 0.5;
        c.moveTo(0, y); c.lineTo(W, y);
      }
      c.stroke();
    }
  }

  // Coordinate axes as in Inventor: a faint red X axis and a green Y axis through the zero point (round 17b:
  // 30 % fainter than first built, his wish), across
  // the whole view. Only on screen (exports draw the shapes without this). The Axes toggle is
  // remembered in the browser, like Snap.
  DT.axesOn = true;
  try { DT.axesOn = localStorage.getItem('dt.axes') !== '0'; } catch (e) { /* storage not available */ }
  DT.setAxes = function (on) {
    DT.axesOn = on;
    try { localStorage.setItem('dt.axes', on ? '1' : '0'); } catch (e) { /* ignore */ }
    DT.refresh();
  };
  function drawAxes(c, W, H) {
    const p = DT.toScreen(DT.originOf()), x = Math.round(p.x) + 0.5, y = Math.round(p.y) + 0.5;
    c.lineWidth = 1;
    c.setLineDash([]);
    if (y > 0 && y < H) { c.strokeStyle = 'rgba(220,38,38,.32)'; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    if (x > 0 && x < W) { c.strokeStyle = 'rgba(22,163,74,.42)'; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
  }

  // Construction lines (round 19; solid red since round 19b, his wish): thin lines across the whole view,
  // 1 pixel at every zoom, above plans and shapes (like guides), with a small dot at the first clicked
  // point. Only on screen (exports draw the shapes, not these). The selected one is blue and thicker.
  // pre: the one being placed (dashed).
  const XLINE = '#dc2626';
  function drawXlines(c, W, H, list, pre) {
    const view = { x: 0, y: 0, w: W, h: H };
    c.lineCap = 'butt';
    for (const x of list) {
      const on = x.id === DT.xsel && !pre, a = DT.toScreen(x), seg = DT.xlineSeg({ x: a.x, y: a.y, dx: x.dx, dy: x.dy }, view);
      c.strokeStyle = c.fillStyle = on ? '#2563eb' : XLINE;
      c.lineWidth = on ? 2 : 1;
      c.setLineDash(pre ? [6, 4] : []);
      c.beginPath(); c.moveTo(seg[0].x, seg[0].y); c.lineTo(seg[1].x, seg[1].y); c.stroke();
      c.setLineDash([]);
      c.beginPath(); c.arc(a.x, a.y, on ? 3.5 : 2.5, 0, Math.PI * 2); c.fill();
      if (on) { // selected: two round turning handles, one on each side of the point (round 19d)
        c.fillStyle = '#fff'; c.strokeStyle = '#2563eb'; c.lineWidth = 1.5;
        for (const h of DT.xlineHandles(x)) { const q = DT.toScreen(h); c.beginPath(); c.arc(q.x, q.y, 5, 0, Math.PI * 2); c.fill(); c.stroke(); }
      }
    }
  }

  // Snap points (round 23): a cross in a small circle, the same size at every zoom, with a white edge so it shows
  // on plans and shapes, and its name beside it; selected ones blue. Only on the screen, above the shapes.
  function snapMark(c, p, col, r) {
    c.lineWidth = 3.5; c.strokeStyle = 'rgba(255,255,255,.9)';
    c.beginPath(); c.arc(p.x, p.y, r, 0, Math.PI * 2); c.moveTo(p.x - r - 2, p.y); c.lineTo(p.x + r + 2, p.y); c.moveTo(p.x, p.y - r - 2); c.lineTo(p.x, p.y + r + 2); c.stroke();
    c.lineWidth = 1.5; c.strokeStyle = col;
    c.beginPath(); c.arc(p.x, p.y, r, 0, Math.PI * 2); c.moveTo(p.x - r - 2, p.y); c.lineTo(p.x + r + 2, p.y); c.moveTo(p.x, p.y - r - 2); c.lineTo(p.x, p.y + r + 2); c.stroke();
  }
  function snapName(c, p, text, col) {
    c.font = '11px ' + UI_FONT; c.textBaseline = 'bottom'; c.textAlign = 'left';
    c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineJoin = 'round';
    c.strokeText(text, p.x + DT.SNAP_R + 4, p.y - 3);
    c.fillStyle = col;
    c.fillText(text, p.x + DT.SNAP_R + 4, p.y - 3);
    c.lineJoin = 'miter';
  }
  function drawSnapPts(c, list, W, H) {
    c.setLineDash([]);
    for (const s of list) {
      if (s.type !== 'snap') continue;
      const p = DT.toScreen(s);
      if (p.x < -60 || p.y < -30 || p.x > W + 20 || p.y > H + 30) continue;
      const col = DT.sel.has(s.id) && DT.tool !== 'array' ? '#2563eb' : DT.SNAP_COLOR;
      snapMark(c, p, col, DT.SNAP_R);
      if (s.name) snapName(c, p, s.name, col);
    }
  }

  // what a point snapped to: a small mark (square = corner or end, triangle = middle,
  // circle = centre, cross = on an outline or the grid; a snap point: a larger circle and its name) and guide lines
  function drawSnap(c, sn) {
    c.strokeStyle = '#db2777'; c.lineWidth = 1;
    c.setLineDash([4, 3]);
    for (const g of sn.guides || []) {
      const a = DT.toScreen({ x: g[0], y: g[1] }), b = DT.toScreen({ x: g[2], y: g[3] });
      c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
    }
    c.setLineDash([]);
    for (const g of sn.guides || []) { // round 44: the name of a direction guide ("90°", "straight on" …) at its outer end
      if (!g[4]) continue;
      const a = DT.toScreen({ x: g[0], y: g[1] }), b = DT.toScreen({ x: g[2], y: g[3] }), L = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      c.font = '11px ' + UI_FONT; c.textBaseline = 'middle';
      const ux = (b.x - a.x) / L, uy = (b.y - a.y) / L, w = c.measureText(g[4]).width;
      // beyond the end of the guide, on its outward side; kept inside the canvas
      let x = b.x + ux * 6 + (ux < -0.3 ? -w : Math.abs(ux) <= 0.3 ? -w / 2 : 0), y = b.y + uy * 10;
      x = Math.max(4, Math.min(canvas.clientWidth - w - 4, x)); y = Math.max(10, Math.min(canvas.clientHeight - 10, y));
      c.textAlign = 'left'; c.lineJoin = 'round';
      c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.95)'; c.strokeText(g[4], x, y);
      c.fillStyle = '#db2777'; c.fillText(g[4], x, y);
      c.lineJoin = 'miter'; c.strokeStyle = '#db2777';
    }
    if (!sn.mark) return;
    const p = DT.toScreen(sn.mark), k = sn.mark.k;
    c.lineWidth = 1.5;
    c.beginPath();
    if (k === 'corner' || k === 'end') c.rect(p.x - 5, p.y - 5, 10, 10);
    else if (k === 'cross') { c.rect(p.x - 5, p.y - 5, 10, 10); c.moveTo(p.x - 5, p.y - 5); c.lineTo(p.x + 5, p.y + 5); c.moveTo(p.x + 5, p.y - 5); c.lineTo(p.x - 5, p.y + 5); } // where two outlines cross (round 30d)
    else if (k === 'mid') { c.moveTo(p.x, p.y - 6); c.lineTo(p.x + 6, p.y + 4); c.lineTo(p.x - 6, p.y + 4); c.closePath(); }
    else if (k === 'center') c.arc(p.x, p.y, 5, 0, Math.PI * 2);
    else if (k === 'snap') { // a snap point (round 23): a ring around its mark, and its name
      c.lineWidth = 2; c.arc(p.x, p.y, DT.SNAP_R + 4, 0, Math.PI * 2); c.stroke();
      if (sn.mark.name) { // its name in a small dark box above, clear of the size label at the mouse
        c.font = '11px ' + UI_FONT;
        const w = c.measureText(sn.mark.name).width + 12, x = Math.min(p.x + 12, canvas.clientWidth - w - 4), y = Math.max(2, p.y - 34);
        c.fillStyle = 'rgba(31,41,55,.92)'; c.fillRect(x, y, w, 20);
        c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(sn.mark.name, x + 6, y + 10);
      }
      return;
    } else { c.moveTo(p.x - 5, p.y - 5); c.lineTo(p.x + 5, p.y + 5); c.moveTo(p.x + 5, p.y - 5); c.lineTo(p.x - 5, p.y + 5); }
    c.stroke();
  }

  // The export area (round 24): the window being drawn (filled lightly), or while the Export dialog is open the
  // area it exports (DT.exportFrame, set by io.js), as a blue dashed frame
  function exportFrame(c, r, drawing) {
    const a = DT.toScreen(r), w = r.w * DT.view.zoom, h = r.h * DT.view.zoom;
    c.setLineDash([7, 4]); c.lineWidth = 1.5;
    if (drawing) { c.fillStyle = 'rgba(37,99,235,.07)'; c.fillRect(a.x, a.y, w, h); }
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineDashOffset = 0; c.lineWidth = 3.5; c.strokeRect(a.x, a.y, w, h); // a white edge, visible on dark plans
    c.strokeStyle = '#2563eb'; c.lineWidth = 1.5; c.strokeRect(a.x, a.y, w, h);
    c.setLineDash([]);
  }
  function drawOverlay(c) {
    const o = DT.overlay;
    if (DT.exportFrame) exportFrame(c, DT.exportFrame, false);
    const piece = DT.hoverPiece && DT.hoverPiece();
    if (piece) { // the piece of the selected polyline whose length the bottom bar shows (round 21)
      const q = DT.flatSeg(piece, Math.min(0.02, 0.3 / DT.view.zoom), [piece.a]).map(DT.toScreen);
      c.strokeStyle = 'rgba(37,99,235,.45)'; c.lineWidth = 5; c.lineCap = 'round'; c.setLineDash([]);
      c.beginPath();
      q.forEach(function (p, i) { if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); });
      c.stroke();
      c.lineCap = 'butt';
    }
    if (o.pline) { // the points of a polyline being drawn
      c.fillStyle = '#fff'; c.strokeStyle = '#2563eb'; c.lineWidth = 1; c.setLineDash([]);
      for (const n of o.pline) { const p = DT.toScreen(n); c.beginPath(); c.rect(p.x - 3, p.y - 3, 6, 6); c.fill(); c.stroke(); }
    }
    if (o.cont) { // the + at an end of the selected line: continue it from there
      const p = o.cont;
      c.fillStyle = '#fff'; c.strokeStyle = '#2563eb'; c.lineWidth = 1.5; c.setLineDash([]);
      c.beginPath(); c.arc(p.x, p.y, 7, 0, Math.PI * 2); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(p.x - 3.5, p.y); c.lineTo(p.x + 3.5, p.y); c.moveTo(p.x, p.y - 3.5); c.lineTo(p.x, p.y + 3.5); c.stroke();
    }
    if (o.flash) { // lines left out by Join lines, for a moment (round 21)
      c.strokeStyle = '#ea580c'; c.lineWidth = 2; c.setLineDash([6, 4]);
      for (const id of o.flash) {
        const s = DT.byId(id);
        if (!s) continue;
        const b = DT.aabb(s), a = DT.toScreen({ x: b.x, y: b.y }), z = DT.view.zoom;
        c.strokeRect(a.x - 4, a.y - 4, b.w * z + 8, b.h * z + 8);
      }
      c.setLineDash([]);
    }
    if (o.circ && DT.draft) { // a circle drawn from its centre (round 30): a small cross at the centre, a dashed radius to the mouse
      const m = DT.toScreen(o.circ.c);
      c.strokeStyle = '#2563eb'; c.lineWidth = 1;
      if (o.circ.p) {
        const p = DT.toScreen(o.circ.p);
        c.setLineDash([5, 4]);
        c.beginPath(); c.moveTo(m.x, m.y); c.lineTo(p.x, p.y); c.stroke();
      }
      c.setLineDash([]);
      c.beginPath(); c.moveTo(m.x - 5, m.y); c.lineTo(m.x + 5, m.y); c.moveTo(m.x, m.y - 5); c.lineTo(m.x, m.y + 5); c.stroke();
    }
    if (o.snap) drawSnap(c, o.snap);
    if (o.marquee) {
      const a = DT.toScreen(o.marquee.a), b = DT.toScreen(o.marquee.b);
      c.fillStyle = 'rgba(37,99,235,.08)'; c.strokeStyle = '#2563eb'; c.lineWidth = 1; c.setLineDash([]);
      c.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
      c.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
    }
    if (o.calib) {
      const a = DT.toScreen(o.calib.a), b = DT.toScreen(o.calib.b);
      c.strokeStyle = '#dc2626'; c.fillStyle = '#dc2626'; c.lineWidth = 2; c.setLineDash([]);
      c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
      for (const p of [a, b]) { c.beginPath(); c.arc(p.x, p.y, 4, 0, Math.PI * 2); c.fill(); }
    }
    if (o.real) { // "Resize": dashed line between the two points
      const a = DT.toScreen(o.real.a), b = DT.toScreen(o.real.b);
      c.strokeStyle = '#dc2626'; c.fillStyle = '#dc2626'; c.lineWidth = 2; c.setLineDash([7, 4]);
      c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
      c.setLineDash([]);
      for (const p of [a, b]) { c.beginPath(); c.arc(p.x, p.y, 4, 0, Math.PI * 2); c.fill(); }
    }
    if (o.rot) { // "Rotate by reference" (round 59): where the reference was (dashed), where it points now, the turn as an arc
      const a = DT.toScreen(o.rot.a), r0 = DT.toScreen(o.rot.r0), r = DT.toScreen(o.rot.r), z = DT.view.zoom;
      const L = Math.hypot(r0.x - a.x, r0.y - a.y) || 1, far = Math.max(L, o.rot.far * z), t0 = Math.atan2(r0.y - a.y, r0.x - a.x), t1 = t0 + (o.rot.deg * Math.PI) / 180;
      c.strokeStyle = '#dc2626'; c.fillStyle = '#dc2626'; c.lineWidth = 1.5; c.setLineDash([7, 4]);
      c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(r0.x, r0.y); c.stroke();
      c.setLineDash([]); c.lineWidth = 2;
      c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(a.x + Math.cos(t1) * far, a.y + Math.sin(t1) * far); c.stroke();
      if (Math.abs(o.rot.deg) > 0.005) { const R = Math.max(16, Math.min(40, L)); c.lineWidth = 1.5; c.beginPath(); c.arc(a.x, a.y, R, t0, t1, o.rot.deg < 0); c.stroke(); }
      c.beginPath(); c.arc(a.x, a.y, 4, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(r.x, r.y, 4, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fff'; c.lineWidth = 1.5;
      c.beginPath(); c.arc(r0.x, r0.y, 3.5, 0, Math.PI * 2); c.fill(); c.stroke();
    }
    if (o.fac) { // "Resize by a factor" (round 60): the selection's frame before (dashed) and the point that stays put
      const p = DT.toScreen({ x: o.fac.b0.x, y: o.fac.b0.y }), q = DT.toScreen({ x: o.fac.b0.x + o.fac.b0.w, y: o.fac.b0.y + o.fac.b0.h }), a = DT.toScreen(o.fac.a);
      c.strokeStyle = '#dc2626'; c.fillStyle = '#dc2626'; c.lineWidth = 1; c.setLineDash([6, 4]);
      c.strokeRect(Math.round(Math.min(p.x, q.x)) + 0.5, Math.round(Math.min(p.y, q.y)) + 0.5, Math.round(Math.abs(q.x - p.x)), Math.round(Math.abs(q.y - p.y)));
      c.setLineDash([]);
      c.beginPath(); c.arc(a.x, a.y, 4, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(a.x, a.y, 1.5, 0, Math.PI * 2); c.fill();
    }
    if (o.cut) { // frame for cutting a piece out of the background plan
      const a = DT.toScreen(o.cut.a), b = DT.toScreen(o.cut.b);
      c.fillStyle = 'rgba(234,88,12,.08)'; c.strokeStyle = '#ea580c'; c.lineWidth = 1.5; c.setLineDash([6, 4]);
      c.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
      c.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
      c.setLineDash([]);
    }
    if (o.exwin) exportFrame(c, { x: Math.min(o.exwin.a.x, o.exwin.b.x), y: Math.min(o.exwin.a.y, o.exwin.b.y), w: Math.abs(o.exwin.b.x - o.exwin.a.x), h: Math.abs(o.exwin.b.y - o.exwin.a.y) }, true);
    if (o.measure) { // measuring tool: line with end marks and the distance in the middle
      const a = DT.toScreen(o.measure.a), b = DT.toScreen(o.measure.b);
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = (-(b.y - a.y) / len) * 7, ny = ((b.x - a.x) / len) * 7;
      c.strokeStyle = '#dc2626'; c.lineWidth = 1.5; c.setLineDash([]);
      c.beginPath();
      c.moveTo(a.x, a.y); c.lineTo(b.x, b.y);
      c.moveTo(a.x - nx, a.y - ny); c.lineTo(a.x + nx, a.y + ny);
      c.moveTo(b.x - nx, b.y - ny); c.lineTo(b.x + nx, b.y + ny);
      c.stroke();
      const text = DT.fmt(Math.hypot(o.measure.b.x - o.measure.a.x, o.measure.b.y - o.measure.a.y));
      c.font = 'bold 12px ' + UI_FONT;
      const w = c.measureText(text).width + 14, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      c.fillStyle = '#dc2626';
      c.fillRect(mx - w / 2, my - 11, w, 22);
      c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.textAlign = 'center';
      c.fillText(text, mx, my);
    }
    if (o.label) {
      c.font = '11px ' + UI_FONT;
      const w = c.measureText(o.label.text).width + 12;
      const x = Math.min(o.label.x + 14, canvas.clientWidth - w - 4), y = o.label.y + 14;
      c.fillStyle = 'rgba(31,41,55,.92)';
      c.fillRect(x, y, w, 20);
      c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.textAlign = 'left';
      c.fillText(o.label.text, x + 6, y + 10);
    }
  }

  // ---------- plans ----------
  // Time of the last view change or drag on the canvas. While the user moves (and STILL_MS after),
  // plans are drawn with cheaper smoothing and pdf.js waits with new sharp pictures (plan.js).
  DT.STILL_MS = 250;
  DT.lastMove = 0;
  DT.moving = function () { return performance.now() - DT.lastMove < DT.STILL_MS; };
  let stillTimer = 0;
  function moved() {
    DT.lastMove = performance.now();
    clearTimeout(stillTimer);
    stillTimer = setTimeout(DT.requestRender, DT.STILL_MS + 20); // once more in full quality
  }
  canvas.addEventListener('pointermove', function (e) { if (e.buttons) moved(); });
  DT.noteMove = moved; // round 59: Rotate by reference turns the selection with the mouse but no button held: plans draw as while dragging

  // A plan picture halved again and again (each half averages 2 x 2 pixels and takes a few
  // ms), so the screen never shrinks a huge picture: with 'high' smoothing the browser's cost grows
  // with the size of the source (about 0.2 s per frame for a 40 megapixel plan), and 'low'
  // smoothing that shrinks by more than about 1.4 loses thin lines. 'high' only for small sources.
  const HIGH_PIXELS = 12e6;
  function level(pic, k) {
    const lv = pic.levels || (pic.levels = [pic.canvas]);
    while (lv.length <= k) {
      const s = lv[lv.length - 1], c = document.createElement('canvas');
      c.width = Math.max(1, Math.ceil(s.width / 2)); c.height = Math.max(1, Math.ceil(s.height / 2));
      const cx = c.getContext('2d');
      cx.imageSmoothingQuality = 'low';
      cx.drawImage(s, 0, 0, c.width, c.height);
      lv.push(c);
    }
    return lv[k];
  }
  // s = screen pixels per pixel of the picture
  function drawBgPic(ctx, p, s, still) {
    let k = Math.max(0, Math.round(-Math.log2(s))), q = 'low'; // shrunk or enlarged by at most 1.4
    if (still) { // smallest copy that is not enlarged, if it is small enough for 'high'
      const kh = Math.max(0, Math.floor(-Math.log2(s) + 1e-9));
      if (p.canvas.width * p.canvas.height / Math.pow(4, kh) <= HIGH_PIXELS) { k = kh; q = 'high'; }
    }
    ctx.imageSmoothingQuality = q;
    ctx.drawImage(level(p, k), p.x, p.y, p.w, p.h);
  }
  // A plan: white page, the whole-page picture, then the sharper pictures of regions the user
  // zoomed into (plan.js), sharpest last, then faded towards white. faint: the whole page at 30 %
  // behind a plan being cropped. ctx: the screen's context, or (round 81, a PDF page as an Object,
  // drawn by DT.drawShape at its place in the order) the one DT.drawShape draws into; W, H its pixels.
  function drawPlan(ctx, s, W, H, faint) {
    const rec = DT.doc.plans[s.src];
    if (!rec) return;
    const pm = DT.planMatrix(s), r = DT.planClip(s, faint), e = 1e-6;
    ctx.save();
    ctx.transform(pm.a, pm.b, pm.c, pm.d, pm.e, pm.f);
    ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
    if (!faint && DT.hasClip(s)) { DT.planClipPath(ctx, s); ctx.clip(); } // free crop (round 35)
    if (faint) ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#fff';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    const base = DT.planBase(s), m = ctx.getTransform(), v = base && DT.planVisiblePart(m, r, W, H);
    if (v) {
      const ppm = DT.planScaleOf(m), pics = [base];
      if (ppm > base.ppm) {
        for (const d of DT.planDetails) if (d.key === base.key && d.x < v.x1 && d.x + d.w > v.x0 && d.y < v.y1 && d.y + d.h > v.y0) pics.push(d);
      }
      // a picture that covers all of the visible part hides everything less sharp
      let from = 0;
      for (let i = pics.length - 1; i > 0; i--) {
        const d = pics[i];
        if (d.x <= v.x0 + e && d.y <= v.y0 + e && d.x + d.w >= v.x1 - e && d.y + d.h >= v.y1 - e) { from = i; break; }
      }
      const still = !DT.moving(), now = performance.now();
      for (let i = from; i < pics.length; i++) { pics[i].used = now; drawBgPic(ctx, pics[i], ppm / pics[i].ppm, still); }
    }
    // Fade the plan as one piece: white over it. On the white page this equals drawing it
    // see-through, without the softer whole-page picture showing beside the sharp lines.
    const o = s.opacity == null ? 1 : s.opacity;
    if (o < 1 && !faint) {
      ctx.globalAlpha = 1 - o;
      ctx.fillStyle = '#fff';
      ctx.fillRect(r.x, r.y, r.w, r.h);
    }
    ctx.restore();
  }

  // Copy style (round 24b, his wish): the object a click would give the style to (tools.js DT.brushHover) is drawn
  // over in see-through blue: its own lines thickened (no fill, no label), text, pictures and plans as their frame
  function drawBrushHover(c, z) {
    const s = DT.brushHover && DT.byId(DT.brushHover);
    if (!s) return;
    c.save();
    c.globalAlpha = 0.55;
    if (s.type === 'text' || DT.isPic(s)) {
      c.strokeStyle = '#2563eb'; c.lineWidth = 3 / z; c.setLineDash([]);
      c.beginPath();
      DT.frame(s).forEach(function (p, i) { if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); });
      c.closePath(); c.stroke();
    } else {
      DT.drawShape(c, Object.assign(DT.clone(s), { stroke: '#2563eb', strokeOpacity: 1, textColor: '#2563eb', fill: 'none', hatch: '', dash: 'solid', shadow: '',
        text: s.type === 'dim' ? s.text : '', strokeWidth: (s.strokeWidth || 0) + 3 / z }), 1 / z);
    }
    c.restore();
  }

  // Round 55: the shapes as they are now behind a preview's result, all at FAINT opacity as one picture (drawn into a
  // canvas of their own first, so each shape's own opacity stays as it is and overlaps do not add up). No shadows.
  let ghostCanvas = null;
  function drawGhosts(list, W, H, dpr, minW) {
    const pw = Math.round(W * dpr), ph = Math.round(H * dpr);
    if (!ghostCanvas) ghostCanvas = document.createElement('canvas');
    if (ghostCanvas.width !== pw || ghostCanvas.height !== ph) { ghostCanvas.width = pw; ghostCanvas.height = ph; }
    const g = ghostCanvas.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, pw, ph);
    g.setTransform(ctx.getTransform());
    onScreen = true;
    for (const s of list) { if (DT.isPlan(s)) continue; DT.drawShape(g, s, minW); }
    onScreen = false;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = DT.preview.FAINT;
    ctx.drawImage(ghostCanvas, 0, 0);
    ctx.restore();
  }

  let viewKey = '';
  function render() {
    const dpr = window.devicePixelRatio || 1, v = DT.view;
    const W = stage.clientWidth, H = stage.clientHeight;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const key = [v.zoom, v.ox, v.oy, W, H].join();
    if (key !== viewKey) { viewKey = key; moved(); if (DT.onViewChange) DT.onViewChange(); }
    if (!DT.isPlan) return; // a frame before plan.js has loaded (slow reload); the start of the app draws again
    if (!DT.fontsReady) return; // round 67: not before the drawing's font (Arimo) has loaded (core-text.js DT.fontsLoaded draws again)
    const pv = DT.preview && DT.preview.list(); // round 55: the result a Combine / Align option would give (preview.js)
    const all = pv ? pv.shapes : DT.doc.shapes;
    const plans = all.filter(DT.isPlan);
    ctx.fillStyle = plans.length ? '#d1d5db' : '#ffffff';
    ctx.fillRect(0, 0, W, H);

    ctx.setTransform(dpr * v.zoom, 0, 0, dpr * v.zoom, dpr * v.ox, dpr * v.oy);
    for (const s of plans) { // always below everything else (DT.plansFirst)
      if (s.id === DT.cropId) drawPlan(ctx, s, W * dpr, H * dpr, true);
      drawPlan(ctx, s, W * dpr, H * dpr, false);
    }
    if (DT.gridShown() || DT.axesOn) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawGrid(ctx, W, H);
      if (DT.axesOn) drawAxes(ctx, W, H);
      ctx.setTransform(dpr * v.zoom, 0, 0, dpr * v.zoom, dpr * v.ox, dpr * v.oy);
    }
    const minW = 1 / v.zoom, now = performance.now(), view = { x: -v.ox / v.zoom, y: -v.oy / v.zoom, w: W / v.zoom, h: H / v.zoom };
    hatchView = view; hatchZoom = v.zoom; // round 53: hatches only where they are seen
    shadowEnd = now + 12; shadowLate = false; // at most about 12 ms per frame for shadows made again after a zoom
    let list = DT.tool === 'array' && DT.array && DT.array.active() ? DT.array.list() : all; // the array panel: with its preview (round 22)
    if (DT.draft) list = list.concat([DT.draft]);
    if (DT.plHide) list = list.filter(function (s) { return s.id !== DT.plHide || s === DT.draft; }); // a line being continued: only its draft (round 21)
    // Shadows are drawn in batches: the shadows of a run of shapes first, then the shapes. The graphics
    // card is much slower when pictures and lines take turns (measured: 600 shapes with shadows 41 ms per
    // frame one by one, 24 ms in one batch, 21 ms without shadows). A shape starts a new run when its
    // shadow would fall on a shape of the run below it, so what lies on top of what is unchanged.
    let batch = [], under = [];
    const flush = function () {
      for (const s of batch) if (DT.shadowOf(s)) screenShadow(s, view, v.zoom * dpr, minW, now);
      for (const s of batch) {
        if (s.id === DT.cropId && s.type === 'image') drawCropBack(ctx, s);
        else if (s.id === DT.cropId && s.type === 'plan') drawPlan(ctx, s, W * dpr, H * dpr, true); // a PDF page as an Object (round 81)
        onScreen = true;
        DT.drawShape(ctx, s, minW);
        onScreen = false;
      }
      batch = []; under = [];
    };
    const shadows = list.some(DT.shadowOf);
    for (const s of list) {
      if (pv && s === pv.first) { flush(); drawGhosts(pv.ghosts, W, H, dpr, minW); } // the shapes as they are now, faint, behind the result
      if (!shadows) { batch.push(s); continue; }
      // tighter than inkPad: half the line (lines and open polylines: their arrowheads, also a dot around the end), a blur
      // fades out within 2.5 sigma
      const heads = s.type === 'line' || (s.type === 'poly' && !s.closed && (s.arrowStart || s.arrowEnd));
      const b = DT.aabb(s), e = (s.strokeWidth || 0) * (heads ? 2 : 0.5) + (heads ? 1.5 : 0);
      if (DT.shadowOf(s) && under.length) {
        const g = DT.shadowGeom(s), p = e + g.grow + g.blur * 2.5;
        const x0 = b.x + g.dx - p, y0 = b.y + g.dy - p, x1 = b.x + b.w + g.dx + p, y1 = b.y + b.h + g.dy + p;
        for (const r of under) if (r[0] < x1 && r[2] > x0 && r[1] < y1 && r[3] > y0) { flush(); break; }
      }
      batch.push(s);
      under.push([b.x - e, b.y - e, b.x + b.w + e, b.y + b.h + e]);
    }
    flush();
    if (!pv) drawBrushHover(ctx, v.zoom);
    if (DT.picEdit) DT.picEdit.drawFill(ctx); // Pick areas (round 42): the area a click would fill or empty, faintly
    trimShadows(now);
    if (shadowLate) DT.requestRender();

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (DT.doc.xlines && DT.doc.xlines.length) drawXlines(ctx, W, H, DT.doc.xlines);
    if (DT.overlay.xline) drawXlines(ctx, W, H, DT.overlay.xline, true);
    drawSnapPts(ctx, list, W, H);
    drawPipeMarks(ctx, list); // round 31
    if (!pv) drawSelection(ctx); // a preview shows the result alone, no handles at the old places
    drawOverlay(ctx);
    if (DT.trim) DT.trim.draw(ctx); // Cut, Extend, Offset (round 39): the red piece, the dashed growth or copy
    if (DT.segType) DT.segType.place(); // round 43: the Distance box of a piece moved with a click on its middle grip
    if (DT.placeTypeIn) DT.placeTypeIn(); // the boxes of typed sizes follow the shape being drawn (round 28, tools.js)
  }

  let queued = false;
  DT.requestRender = function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; render(); });
  };

  // ---------- view ----------
  DT.zoomAt = function (sp, factor) {
    const v = DT.view, z = Math.max(0.02, Math.min(400, v.zoom * factor)), k = z / v.zoom;
    v.ox = sp.x - (sp.x - v.ox) * k;
    v.oy = sp.y - (sp.y - v.oy) * k;
    v.zoom = z;
    DT.refresh();
  };
  DT.fit = function () {
    const b = DT.contentBounds(DT.doc.shapes, true) || { x: 0, y: 0, w: 420, h: 297 };
    const W = stage.clientWidth, H = stage.clientHeight, pad = 30;
    const z = Math.max(0.02, Math.min(400, Math.min((W - 2 * pad) / b.w, (H - 2 * pad) / b.h)));
    DT.view.zoom = z;
    DT.view.ox = (W - b.w * z) / 2 - b.x * z;
    DT.view.oy = (H - b.h * z) / 2 - b.y * z;
    DT.refresh();
  };

  new ResizeObserver(DT.requestRender).observe(stage);
})();
