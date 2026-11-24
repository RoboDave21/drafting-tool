'use strict';
/*
 * render-shapes.js - draws every kind of object: DT.drawShape, used for the screen, the PNG and the PDF, so they always
 * look the same, and what it draws: line opacity, hatches, box outlines, text blocks, lines and bent lines, arrowheads,
 * dimensions, freehand, combined and free shapes, polylines, pictures, the crop backdrop, pipes, conveyors, callouts,
 * the pipe centre line. Moved unchanged out of render.js (round 98); loads after render.js, before render-marks.js.
 */
(function () {
  const DT = window.DT;
  const R = DT.renderShared; // the render state (render.js, round 98)
  const drawPlan = R.drawPlan; // plans on the screen: render.js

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
  // (null: c is the world frame). On the screen only the part in view is drawn (R.hatchView), never in shadows.
  function hatchIn(c, s, minW, trace, rule, rot) {
    if (R.noHatch || !DT.hatchOf(s)) return;
    c.save();
    trace();
    c.clip(rule || 'nonzero');
    const cuts = DT.hatchIslands.cut(c, s, rot, R.onScreen ? R.hatchView : null); // round 133: the texts' rectangles left out (text-islands.js)
    DT.drawHatch(c, s, { minW: minW, local: rot != null, view: R.onScreen ? R.hatchView : null, zoom: R.hatchZoom });
    if (c.endClip) for (let i = 0; i <= cuts; i++) c.endClip(); // the PDF ends its clips explicitly (pdfvector.js)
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
      const lb = DT.labelBox(s), at = DT.labelAt(s); // round 133: in the middle of its area
      c.translate(lb.x, lb.y);
      c.rotate((lb.rot * Math.PI) / 180);
      c.translate(at.x, 0);
      drawTextBlock(c, lb, Math.max(0, lb.w / 2 - DT.labelPad(lb)), at.y);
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
    if (R.onScreen && !R.clean) { // the centre line (round 31b, his wish): a helper on the screen only, in the colour of snap points, never exported nor presented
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
    if (G.height) { if (s.stroke && s.stroke !== 'none') drawHeight(c, s, G, minW); } // round 114
    else if (s.stroke && s.stroke !== 'none') {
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

  // A height mark (round 114, height.js DT.heightGeom), its lines and symbol in the line colour: a section mark its line (the
  // line form only, round 122c) and the open triangle; a top view mark the leader and the shoulder as
  // one line, then the target (white inside with the Fill over it; the top-right and bottom-left quarters filled).
  function drawHeight(c, s, G, minW) {
    const w = setStroke(c, { stroke: s.stroke, strokeOpacity: s.strokeOpacity, strokeWidth: s.strokeWidth, dash: 'solid' }, minW);
    const fill = s.fill && s.fill !== 'none' ? s.fill : null, fo = s.fillOpacity == null ? 1 : s.fillOpacity;
    const inside = function () { c.globalAlpha = 1; c.fillStyle = '#ffffff'; c.fill(); if (fill) { c.globalAlpha = fo; c.fillStyle = fill; c.fill(); } }; // white paper, the Fill over it
    c.lineCap = 'butt'; c.lineJoin = 'miter';
    if (G.bar || G.lead) {
      c.beginPath();
      if (G.bar) { // round 134: a section mark's line ends at the triangle's outer corner, drawn wider on the screen: so does the corner
        const out = G.tri ? 0.87 * Math.max(0, w - (s.strokeWidth || 0)) * Math.sign(G.bar[1].x - G.bar[0].x) : 0;
        c.moveTo(G.bar[1].x + out, G.bar[1].y); c.lineTo(G.bar[0].x, G.bar[0].y);
      }
      if (G.lead) { if (!G.bar) c.moveTo(G.lead[1].x, G.lead[1].y); c.lineTo(G.lead[0].x, G.lead[0].y); }
      c.stroke();
    }
    const a = c.globalAlpha;
    if (G.tri) { // round 122b: drawn wider than its width (a hairline on the screen), it sits higher by the difference: its point stays in the line
      const up = Math.max(0, w - (s.strokeWidth || 0));
      c.beginPath(); c.moveTo(G.tri[0].x, G.tri[0].y - up); c.lineTo(G.tri[1].x, G.tri[1].y - up); c.lineTo(G.tri[2].x, G.tri[2].y - up); c.closePath();
      inside();
      c.globalAlpha = a; c.stroke();
    }
    if (G.target) {
      const p = G.target.c, r = G.target.r;
      c.beginPath(); c.arc(p.x, p.y, r, 0, Math.PI * 2); inside();
      c.globalAlpha = a; c.fillStyle = s.stroke;
      c.beginPath(); c.moveTo(p.x, p.y); c.arc(p.x, p.y, r, -Math.PI / 2, 0); c.closePath();
      c.moveTo(p.x, p.y); c.arc(p.x, p.y, r, Math.PI / 2, Math.PI); c.closePath();
      c.fill();
      c.beginPath(); c.arc(p.x, p.y, r, 0, Math.PI * 2); c.stroke();
    }
    c.globalAlpha = 1;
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
      if (R.onScreen && !DT.isPlan(s)) drawPlan(c, s, c.canvas.width, c.canvas.height, false);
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
        const at = s.type === 'box' ? DT.labelAt(s) : { x: 0, y: 0 }; // round 133: a label in the middle of the box form's area
        if (at.x) c.translate(at.x, 0);
        drawTextBlock(c, s, s.type === 'text' ? DT.textExtent(s).w / 2 : Math.max(0, s.w / 2 - DT.labelPad(s)), at.y);
      }
    }
    c.restore();
  };

  Object.assign(R, { drawCropBack: drawCropBack, drawPipeMarks: drawPipeMarks }); // for render() in render.js
})();
