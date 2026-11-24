'use strict';
/*
 * height.js - height marks (round 114): two more kinds of the callout tool (callout.js), the level of a floor or a part
 * written beside a symbol, as on civil drawings (finished level).
 *   { id, type: 'call', kind: 'hsec' | 'htop', x1, y1, x2, y2, text, ... the callout's style keys }
 *   form: 'click' (placed with a click: one piece, the symbol on the point, moved only as a whole) | 'line' (placed by
 *     pressing and dragging: two ends joined by a thin line). Decided when it is placed (round 122); missing (drawings
 *     before round 122): the form it shows (DT.heightForm), set by DT.migrateShape.
 *   hsec (section): an open triangle pointing down, its tip on the point, the text to the side away from the point and
 *     raised above the triangle (DIN 1356-1, round 122). x1, y1 = the point; the mark sits at x2 on the same level (y2 is
 *     kept equal to y1: it moves only sideways). The click form has no line (it stands on what was clicked); the line form
 *     one line from the point under the triangle to its outer corner, never under the text (round 134).
 *   htop (top view): a target, a circle with the top-right and bottom-left quarters filled, its centre on the point
 *     x1, y1; the click form has the text beside it, the line form a leader from the target to x2, y2, then a short
 *     shoulder under the text.
 * The height is only text: typed right after placing (DT.heightText writes it +2.75 / ±0.00 / -1.20), then free text.
 * The geometry comes in the callout's form (DT.callGeom calls DT.heightGeom), so the callout's selection, moving, text
 * editing, Text menu and style work for it; render-shapes.js draws it (drawHeight), snap.js snaps through DT.callSnap.
 * The placing (one click, or press and drag) is DT.heightTool below; tools.js hands it the mouse.
 */
(function () {
  const DT = window.DT;

  DT.HEIGHT_KINDS = ['hsec', 'htop'];
  DT.isHeightKind = function (k) { return k === 'hsec' || k === 'htop'; };
  DT.isHeight = function (s) { return !!s && s.type === 'call' && DT.isHeightKind(s.kind); };
  // round 122: its form, 'click' (one piece) or 'line' (two ends joined by a line); a mark without one (saved before round
  // 122) has the form it shows: a section mark whose level line does not reach its point, a top view mark whose text end
  // lies outside its target, are the line form
  DT.heightForm = function (s) {
    if (s.form === 'click' || s.form === 'line') return s.form;
    const cap = s.textH || DT.TEXT_H;
    if (s.kind === 'hsec') return Math.abs(s.x2 - s.x1) > (1.25 * cap) / Math.sqrt(3) + 0.4 * cap + 1e-9 ? 'line' : 'click';
    return Math.hypot(s.x2 - s.x1, s.y2 - s.y1) > 0.7 * cap + 1e-9 ? 'line' : 'click';
  };

  // ---------- the typed height ----------
  // A number typed after placing (metres; a comma or a point; a sign, ± or a trailing m allowed) becomes the height with
  // a sign and two decimals: 2.75 → +2.75, 0 → ±0.00, -1.2 → -1.20. Anything else stays as typed.
  DT.heightText = function (t) {
    const m = /^\s*([+\-±]?)\s*(\d+(?:[.,]\d*)?|[.,]\d+)\s*(?:m)?\s*$/i.exec(String(t || ''));
    if (!m) return String(t || '');
    let v = Math.round(parseFloat(m[2].replace(',', '.')) * 100) / 100;
    if (m[1] === '-') v = -v;
    if (!(Math.abs(v) >= 0.005)) return '±0.00';
    return (v > 0 ? '+' : '-') + Math.abs(v).toFixed(2);
  };

  // ---------- geometry ----------
  // In the callout's form (callout.js DT.callGeom): tip (the point), land (where the mark or the text sits), dir, f, cap,
  // lines, align, box (the mark: symbol and text), bg (the background, Fill), bar (the level line or the shoulder), lead,
  // head 0; plus height: true, form, tri (the triangle: tip, top left, top right), target ({ c, r }).
  DT.heightGeom = function (s) {
    const cap = s.textH || DT.TEXT_H, f = cap / DT.CAP, pad = 0.25 * f;
    const tip = { x: s.x1, y: s.y1 }, dir = s.x2 >= s.x1 ? 1 : -1;
    const t = String(s.text || '').replace(/\s*\n\s*/g, ' '), tw = Math.max(DT.callTextW(s, t), 0.5 * f);
    const form = DT.heightForm(s);
    const G = { kind: s.kind, height: true, form: form, tip: tip, dir: dir, f: f, cap: cap, head: 0, lines: [], lead: null };
    if (s.kind === 'hsec') {
      const land = { x: s.x2, y: s.y1 }, th = 1.25 * cap, hs = th / Math.sqrt(3), g = 0.3 * cap; // equilateral, 1.25 text heights high
      // round 122b (his report: the point stuck out under the line, worse with thicker lines): a sharp 60 degree corner of a
      // line sw wide reaches sw past its point, so the triangle sits sw higher: its drawn point ends on the point (the middle
      // of its line); its top edge reaches 1.5 sw above the path, its corners 0.87 sw beside it
      const sw = s.strokeWidth || 0, ty = land.y - sw, y = land.y;
      const tx = land.x + dir * (hs + 0.87 * sw + g), base = ty - th - sw / 2 - g; // round 122 (DIN, his pick B1 / B2): the height beyond the corner, raised above the triangle
      if (form === 'click') G.tip = land; // one piece: its point is the triangle's tip
      G.land = land;
      G.tri = [{ x: land.x, y: ty }, { x: land.x - hs, y: ty - th }, { x: land.x + hs, y: ty - th }];
      G.align = dir > 0 ? 'left' : 'right';
      G.lines.push({ text: t, x: tx, y: base, w: tw });
      // round 122c (his wish): the click form is the triangle and its height alone, standing on what was clicked; the line form
      // has one line from the point (at least a little behind the triangle) to the triangle's outer corner, where it ends
      // (round 134, his wish: "until the most right tip of the triangle", never under the text): the corner's drawn tip, a
      // sharp 60 degree corner reaching 0.87 line widths past its point
      const back = land.x - dir * (hs + 0.4 * cap), end = land.x + dir * (hs + 0.87 * sw);
      G.bar = form === 'line' ? [{ x: (tip.x - back) * dir < 0 ? tip.x : back, y: y }, { x: end, y: y }] : null;
      const sx0 = Math.min(land.x - hs - sw, tx, tx + dir * tw), sx1 = Math.max(land.x + hs + sw, tx, tx + dir * tw);
      const x0 = G.bar ? Math.min(G.bar[0].x, sx0) : sx0, x1 = G.bar ? Math.max(G.bar[0].x, sx1) : sx1, top = base - cap;
      G.box = { x: sx0, y: top, w: sx1 - sx0, h: y - top };
      G.bg = { x: x0 - pad, y: top - pad, w: x1 - x0 + 2 * pad, h: y - top + 2 * pad };
      return G;
    }
    // htop: the target on the point; the text beside it, or on a shoulder at the end of a leader
    const r = 0.7 * cap, land = { x: s.x2, y: s.y2 }, d = Math.hypot(land.x - tip.x, land.y - tip.y);
    G.target = { c: tip, r: r };
    G.land = land;
    if (form === 'click' || d <= r + 1e-9) { // the click form (or the text end inside the target): the text right beside the target, in its middle
      const tx = tip.x + dir * (r + 0.4 * cap), base = tip.y + cap / 2;
      G.align = dir > 0 ? 'left' : 'right';
      G.lines.push({ text: t, x: tx, y: base, w: tw });
      const x0 = Math.min(tip.x - r, tx, tx + dir * tw), x1 = Math.max(tip.x + r, tx, tx + dir * tw), top = Math.min(tip.y - r, base - cap), bot = Math.max(tip.y + r, base);
      G.box = { x: x0, y: top, w: x1 - x0, h: bot - top };
      G.bg = { x: x0 - pad, y: top - pad, w: x1 - x0 + 2 * pad, h: bot - top + 2 * pad };
      return G;
    }
    const m = 0.3 * f, L = tw + 2 * m, gap = 0.35 * f; // a shoulder as the callout's number on a line
    G.bar = [land, { x: land.x + dir * L, y: land.y }];
    G.align = 'center';
    G.lines.push({ text: t, x: land.x + (dir * L) / 2, y: land.y - gap, w: tw });
    G.lead = [{ x: tip.x + ((land.x - tip.x) * r) / d, y: tip.y + ((land.y - tip.y) * r) / d }, land];
    const top = land.y - gap - f;
    G.box = { x: Math.min(land.x, land.x + dir * L), y: top, w: L, h: land.y - top };
    G.bg = { x: G.box.x - pad, y: top - pad, w: L + 2 * pad, h: land.y - top + 2 * pad };
    return G;
  };
  // everything it covers (DT.aabb through DT.callBox)
  DT.heightBox = function (s, G) {
    G = G || DT.heightGeom(s);
    const e = (s.strokeWidth || 0) / 2, b = G.bg;
    let x0 = b.x, y0 = b.y, x1 = b.x + b.w, y1 = b.y + b.h;
    const add = function (p, k) { x0 = Math.min(x0, p.x - k); y0 = Math.min(y0, p.y - k); x1 = Math.max(x1, p.x + k); y1 = Math.max(y1, p.y + k); };
    if (G.target) add(G.target.c, G.target.r + e);
    if (G.bar) { add(G.bar[0], e); add(G.bar[1], e); }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  };
  DT.heightHit = function (s, p, tol) {
    const G = DT.heightGeom(s), sw = (s.strokeWidth || 0) / 2, b = G.bg;
    if (G.target && Math.hypot(p.x - G.target.c.x, p.y - G.target.c.y) <= G.target.r + tol + sw) return true;
    if (p.x >= b.x - tol && p.x <= b.x + b.w + tol && p.y >= b.y - tol && p.y <= b.y + b.h + tol) return true;
    for (const q of [G.bar, G.lead]) if (q && DT.distSeg(p, q[0], q[1]) <= tol + sw) return true;
    return false;
  };
  // round 122: which end a press moves ('p1' the point, 'p2' the mark; null: the whole mark). The click form is one piece
  // (null everywhere). The line form: the height, for a section mark its triangle too, the mark (a section mark sideways);
  // a top view mark's target its point; the lines the whole mark.
  DT.heightEndAt = function (s, p, t) {
    const G = DT.heightGeom(s);
    if (G.form === 'click') return null;
    const l = G.lines[0], x0 = G.align === 'left' ? l.x : G.align === 'right' ? l.x - l.w : l.x - l.w / 2;
    if (p.x >= x0 - t && p.x <= x0 + l.w + t && p.y >= l.y - G.f - t && p.y <= l.y + 0.25 * G.f + t) return 'p2';
    if (G.tri) { const a = G.tri[1], b = G.tri[2]; if (p.x >= a.x - t && p.x <= b.x + t && p.y >= a.y - t && p.y <= G.land.y - t) return 'p2'; }
    if (G.target && Math.hypot(p.x - G.target.c.x, p.y - G.target.c.y) <= G.target.r + t) return 'p1';
    return null;
  };
  // snap points: the point (an end of the level line, the target's centre), the mark's tip or the leader's end, the far
  // ends of the lines; the lines and the target's circle as pieces
  DT.heightSnap = function (s, P, segs) {
    const G = DT.heightGeom(s);
    P(G.tip, G.target ? 'center' : 'end');
    if ((G.kind === 'hsec' && G.form === 'line') || G.lead) P(G.land, 'end');
    if (G.bar) { segs.push([G.bar[0], G.bar[1]]); P(G.bar[1], 'end'); if (G.kind === 'hsec') P(G.bar[0], 'end'); }
    if (G.lead) segs.push([G.lead[0], G.lead[1]]);
    if (G.target) {
      const n = 32, c = G.target.c, r = G.target.r;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2;
        segs.push([{ x: c.x + r * Math.cos(a), y: c.y + r * Math.sin(a) }, { x: c.x + r * Math.cos(b), y: c.y + r * Math.sin(b) }]);
      }
    }
  };
  DT.heightInfo = function (s) {
    const t = String(s.text || '').replace(/\s*\n\s*/g, ' ');
    return (s.kind === 'hsec' ? 'Height mark, section' : 'Height mark, top view') + (t ? ' "' + (t.length > 40 ? t.slice(0, 40) + '…' : t) + '"' : '')
      + (DT.heightForm(s) === 'click' ? '. Drag to move it (the dot snaps), double-click to change it.' // round 122d: short (his wish)
        : s.kind === 'hsec' ? '. The dot moves the point, the height slides the mark, the line moves both.'
          : '. The target moves the point, the height its end, the line both.');
  };

  // ---------- placing (tools.js hands the mouse over while the Callout tool places a height mark) ----------
  // A click places it on the point (the click form); a press and drag places the mark where the button comes up (a section
  // mark only sideways; the line form), unless it comes up so near the point that no line would show (then the click form
  // on the point). Then its text opens for the height; the undo step comes when the text is finished (an empty one goes).
  function T() { return DT.toolsShared; }
  function markPoint(e, a, wp) {
    const t = T(), b = e.shiftKey ? t.snapAngle(a, wp) : t.snapDraw(e, wp);
    return DT.callStyle.kind === 'hsec' ? { x: b.x, y: a.y } : b;
  }
  function place(s, d, b) { // the mark's text end at b, its form from how it was placed (round 122)
    s.x2 = b.x; s.y2 = b.y; s.form = 'line';
    if (b === d.a || DT.heightForm({ kind: s.kind, textH: s.textH, x1: s.x1, y1: s.y1, x2: b.x, y2: b.y }) === 'click') { s.x2 = d.a.x; s.y2 = d.a.y; s.form = 'click'; }
  }
  DT.heightTool = {
    down: function (e, sp, sw) {
      const S = T().S;
      S.callA = sw;
      DT.sel = new Set();
      DT.draft = T().withShadow(DT.makeCall(sw, sw, DT.style));
      DT.draft.form = 'click';
      S.drag = { mode: 'heightpt', sp: sp, a: sw };
      DT.refresh();
    },
    move: function (e, sp, wp) {
      const d = T().S.drag;
      if (DT.draft) place(DT.draft, d, T().isDrag(d, sp, 5) ? markPoint(e, d.a, wp) : d.a);
      DT.requestRender();
    },
    up: function (e, sp, wp, d) {
      const S = T().S, s = DT.draft;
      if (!s) return;
      place(s, d, T().isDrag(d, sp, 5) ? markPoint(e, d.a, wp) : d.a);
      s.id = DT.newId();
      DT.doc.shapes.push(s);
      S.callA = null; DT.draft = null; DT.overlay.snap = null; DT.overlay.label = null;
      DT.sel = new Set([s.id]);
      S.callNew = s.id;
      DT.startTextEdit(s);
    }
  };
})();
