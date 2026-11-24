'use strict';
/*
 * callout.js - callouts (round 64): position numbers and notes with a leader, placed with two clicks.
 *   { id, type: 'call', kind: 'circle' | 'line' | 'note',
 *     x1, y1,     // the tip on the object: the leader's end (a dot or an arrowhead, arrowType)
 *     x2, y2,     // circle: the circle's centre; line, note: the landing, the end of the line under the text nearest the tip
 *     w,          // note: the wrap width in mm on paper (the text wraps at it; missing = DT.CALL_W)
 *     text, textH, textColor, bold, italic, underline,          // the number or the note and its text style
 *     stroke, strokeOpacity, strokeWidth,                        // the leader, the circle and the line under the text
 *     arrowType,  // the leader's end, 'filled' | 'open' | 'dot': a note's missing = filled; a number's missing = dot (round 135; a
 *                 // number of a drawing before version 7 always had a dot: DT.callArrowUpgrade); a height mark has none
 *     fill, fillOpacity, shadow …, sizeRules }                    // fill: the inside of the circle, the background of the text
 * The text keeps its size and stays upright (moving, turning and resizing only move the two points). The line under the
 * text goes away from the tip: to the right when the landing is right of the tip, else to the left. A number in a circle
 * grows the circle to fit it. The geometry is worked out here (DT.callGeom, in world units = mm on paper); render-shapes.js draws
 * it, snap.js snaps to it, tools.js draws and edits it, ui.js holds the panel.
 */
(function () {
  const DT = window.DT;

  DT.CALL_KINDS = ['circle', 'line', 'note'];
  DT.CALL_W = 40; // the wrap width of a new note, mm on paper (about 25 characters at 1.4 mm)
  DT.CALL_MIN_W = 4; // the narrowest a note can be made with its width handle, in font sizes
  // the kind of the next callout: DT.callStyle, kept in the drawing since round 77 (core.js DT.toolChoices); the toolbar
  // button shows it
  DT.isCall = function (s) { return !!s && s.type === 'call'; };
  DT.callIsNum = function (s) { return DT.isCall(s) && (s.kind === 'circle' || s.kind === 'line'); }; // not notes, not height marks (round 114)

  // ---------- the next free number ----------
  // One more than the highest number of the position numbers (circle and line) in the drawing; a text that starts with a
  // number counts with it ("12a" counts as 12), other texts not. skip: a callout not to count; extra: ones not yet in it.
  const NUM_RE = /^\s*(\d+)/;
  DT.callNum = function (t) { const m = NUM_RE.exec(String(t || '')); return m ? +m[1] : null; };
  DT.callAutoNum = function (t) { return /^\s*\d+\s*$/.test(String(t || '')); }; // a plain number (a copy gets the next one)
  DT.callNextNum = function (skip, extra) {
    let n = 0;
    for (const s of DT.doc.shapes.concat(extra || [])) {
      if (!DT.callIsNum(s) || s === skip) continue;
      const v = DT.callNum(s.text);
      if (v != null && v < 1e9) n = Math.max(n, v);
    }
    return String(n + 1);
  };

  // ---------- text ----------
  const mctx = document.createElement('canvas').getContext('2d');
  function textW(s, t) { mctx.font = DT.fontCss(s); return (mctx.measureText(t).width * DT.fontMm(s)) / 100; }
  DT.callTextW = textW;
  // the lines of a note wrapped at width W (mm on paper): at the spaces, a word longer than W is broken; Enter starts a new line
  function wrap(s, W) {
    const out = [];
    for (const para of String(s.text || '').split('\n')) {
      const words = para.split(/(\s+)/);
      let line = '';
      for (const w of words) {
        if (!w) continue;
        const next = line + w;
        if (!line || textW(s, next.replace(/\s+$/, '')) <= W || /^\s+$/.test(w)) { line = next; }
        else { out.push(line.replace(/\s+$/, '')); line = w; }
        while (textW(s, line.replace(/\s+$/, '')) > W && line.length > 1) { // a single word longer than the width: break it
          let k = line.length - 1;
          while (k > 1 && textW(s, line.slice(0, k)) > W) k--;
          out.push(line.slice(0, k)); line = line.slice(k);
        }
      }
      out.push(line.replace(/\s+$/, ''));
    }
    return out;
  }
  // the text of a number on one line (Shift+Enter in the editor would give two)
  function numText(s) { return String(s.text || '').replace(/\s*\n\s*/g, ' '); }

  // ---------- geometry ----------
  // Everything in world units. G: { kind, tip, land, dir (+1 the text to the right of the landing, -1 to the left), f (font
  // size), cap, lines: [{ text, x, y (baseline), w }], align, circle: { c, r }, bar: [a, b] (the line under the text),
  // lead: [from, to] (to = the tip) or null, head (the size of the dot or arrowhead), box (the text area with the line,
  // { x, y, w, h }), bg (the background: the circle, or a rectangle), wrap (the note's width), grip (its width handle) }
  DT.callGeom = function (s) {
    if (DT.isHeightKind(s.kind)) return DT.heightGeom(s); // round 114: height marks (height.js)
    const cap = s.textH || DT.TEXT_H, f = cap / DT.CAP, w = s.strokeWidth || 0.25, gap = 0.35 * f, pad = 0.25 * f;
    const tip = { x: s.x1, y: s.y1 }, land = { x: s.x2, y: s.y2 };
    const dir = s.x2 >= s.x1 ? 1 : -1;
    const head = DT.headLen(s, w), G = { kind: s.kind, tip: tip, land: land, dir: dir, f: f, cap: cap, head: head, lines: [] };
    if (s.kind === 'circle') {
      const t = numText(s), tw = textW(s, t), r = Math.max(1.25 * cap, tw / 2 + 0.55 * cap);
      G.circle = { c: land, r: r };
      G.align = 'center';
      G.lines.push({ text: t, x: land.x, y: land.y + cap / 2, w: tw });
      const d = Math.hypot(tip.x - land.x, tip.y - land.y);
      G.lead = d > r + 1e-9 ? [{ x: land.x + ((tip.x - land.x) * r) / d, y: land.y + ((tip.y - land.y) * r) / d }, tip] : null;
      G.box = { x: land.x - r, y: land.y - r, w: 2 * r, h: 2 * r };
      G.bg = G.circle;
    } else if (s.kind === 'line') {
      const t = numText(s), tw = Math.max(textW(s, t), 0.5 * f), m = 0.3 * f, L = tw + 2 * m;
      G.bar = [land, { x: land.x + dir * L, y: land.y }];
      G.align = 'center';
      G.lines.push({ text: t, x: land.x + (dir * L) / 2, y: land.y - gap, w: tw });
      G.lead = [land, tip];
      const top = land.y - gap - f;
      G.box = { x: Math.min(land.x, land.x + dir * L), y: top, w: L, h: land.y - top };
      G.bg = { x: G.box.x - pad, y: top - pad, w: L + 2 * pad, h: land.y - top + 2 * pad };
    } else { // a note: the text wraps at its width, the line under it spans exactly the text
      const W = Math.max(DT.CALL_MIN_W * f, s.w > 0 ? s.w : DT.CALL_W), list = wrap(s, W), lh = f * 1.25;
      let tw = 0;
      const n = list.length;
      list.forEach(function (t, i) {
        const lw = textW(s, t);
        tw = Math.max(tw, lw);
        G.lines.push({ text: t, x: land.x, y: land.y - gap - (n - 1 - i) * lh, w: lw });
      });
      if (!(tw > 0)) tw = 0.5 * f; // nothing typed yet: a short line
      G.align = dir > 0 ? 'left' : 'right';
      G.bar = [land, { x: land.x + dir * tw, y: land.y }];
      G.lead = [land, tip];
      G.wrap = W;
      const top = land.y - gap - (n - 1) * lh - f;
      G.box = { x: Math.min(land.x, land.x + dir * tw), y: top, w: tw, h: land.y - top };
      G.bg = { x: G.box.x - pad, y: top - pad, w: tw + 2 * pad, h: land.y - top + 2 * pad };
      G.grip = { x: land.x + dir * W, y: top + (land.y - top) / 2 };
    }
    if (G.lead && Math.hypot(G.lead[1].x - G.lead[0].x, G.lead[1].y - G.lead[0].y) < 1e-9) G.lead = null;
    return G;
  };
  // the leader as a line, for drawing (render-shapes.js drawLine draws its dot or arrowhead at the tip)
  DT.callLeader = function (s, G) {
    G = G || DT.callGeom(s);
    if (!G.lead || G.height) return null;
    return { type: 'line', x1: G.lead[0].x, y1: G.lead[0].y, x2: G.lead[1].x, y2: G.lead[1].y, stroke: s.stroke, strokeOpacity: s.strokeOpacity,
      strokeWidth: s.strokeWidth, dash: 'solid', arrowEnd: true, arrowType: DT.callArrow(s), sizeRules: s.sizeRules };
  };
  // the frame of the text part (the circle's square), for the selection and the text editor
  DT.callFrame = function (s) {
    const b = DT.callGeom(s).box;
    return [{ x: b.x, y: b.y }, { x: b.x + b.w, y: b.y }, { x: b.x + b.w, y: b.y + b.h }, { x: b.x, y: b.y + b.h }];
  };
  DT.callBox = function (s) {
    if (DT.isHeight(s)) return DT.heightBox(s);
    const G = DT.callGeom(s), b = G.bg.r ? { x: G.bg.c.x - G.bg.r, y: G.bg.c.y - G.bg.r, w: 2 * G.bg.r, h: 2 * G.bg.r } : G.bg;
    const e = G.head * 0.5 + (s.strokeWidth || 0);
    let x0 = Math.min(b.x, G.tip.x - e), y0 = Math.min(b.y, G.tip.y - e), x1 = Math.max(b.x + b.w, G.tip.x + e), y1 = Math.max(b.y + b.h, G.tip.y + e);
    if (G.bar) for (const p of G.bar) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y + (s.strokeWidth || 0)); }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  };
  DT.callHit = function (s, p, tol) {
    if (DT.isHeight(s)) return DT.heightHit(s, p, tol);
    const G = DT.callGeom(s), sw = (s.strokeWidth || 0) / 2;
    if (G.circle) { if (Math.hypot(p.x - G.circle.c.x, p.y - G.circle.c.y) <= G.circle.r + tol + sw) return true; }
    else { const b = G.bg; if (p.x >= b.x - tol && p.x <= b.x + b.w + tol && p.y >= b.y - tol && p.y <= b.y + b.h + tol) return true; }
    if (G.lead && DT.distSeg(p, G.lead[0], G.lead[1]) <= tol + sw) return true;
    return Math.hypot(p.x - G.tip.x, p.y - G.tip.y) <= tol + G.head * 0.4;
  };
  // the snap points and pieces of a callout (snap.js): the tip, the landing (the circle's centre), the far end of the line
  // under the text; the leader, the line and the circle as outline pieces
  DT.callSnap = function (s, P, segs) {
    if (DT.isHeight(s)) return DT.heightSnap(s, P, segs);
    const G = DT.callGeom(s);
    P(G.tip, 'end');
    P(G.land, G.circle ? 'center' : 'end');
    if (G.bar) { P(G.bar[1], 'end'); segs.push([G.bar[0], G.bar[1]]); }
    if (G.lead) segs.push([G.lead[0], G.lead[1]]);
    if (G.circle) {
      const n = 48, c = G.circle.c, r = G.circle.r;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2;
        segs.push([{ x: c.x + r * Math.cos(a), y: c.y + r * Math.sin(a) }, { x: c.x + r * Math.cos(b), y: c.y + r * Math.sin(b) }]);
      }
    }
  };

  // ---------- making and changing ----------
  // a new callout of the kind chosen in the panel, in the style the tool remembers (st), from the tip a to the text at b
  DT.makeCall = function (a, b, st, kind) {
    kind = kind || DT.callStyle.kind;
    const s = { type: 'call', kind: kind, x1: a.x, y1: a.y, x2: b.x, y2: b.y, text: kind === 'note' || DT.isHeightKind(kind) ? '' : DT.callNextNum(),
      stroke: st.stroke === 'none' ? '#111827' : st.stroke, strokeWidth: st.strokeWidth, fill: st.fill, fillOpacity: st.fillOpacity,
      textH: st.textH, textColor: st.textColor, bold: st.bold, italic: st.italic, underline: st.underline };
    if (kind === 'note') s.w = DT.CALL_W;
    if (!DT.isHeightKind(kind)) s.arrowType = DT.callArrowMemory(kind, st);
    return s;
  };
  // round 135 (his wish): the end of a callout's leader. A note: its arrowType (missing = filled); the number in a circle and
  // the number on a line: theirs (missing = dot); a height mark: none. Each of the three remembers its own last end, per
  // drawing: the note in the callout tool's style (st.arrowType), the numbers in the tool choices (circleHead, lineHead).
  DT.callArrow = function (s) {
    if (DT.isHeight(s)) return undefined;
    return s.kind === 'note' ? s.arrowType || 'filled' : s.arrowType || 'dot';
  };
  DT.callArrowMemory = function (kind, st) {
    if (kind === 'note') return (st || DT.toolStyle('call')).arrowType || 'filled';
    return kind === 'circle' || kind === 'line' ? DT.callStyle[kind + 'Head'] || 'dot' : undefined;
  };
  DT.setCallArrowMemory = function (kind, v) {
    if (kind === 'note') DT.toolStyle('call').arrowType = v;
    else if (kind === 'circle' || kind === 'line') DT.callStyle[kind + 'Head'] = v;
  };
  // a number in a drawing (or a clipboard) before version 7 drew a dot whatever arrowType it carried (a note's, kept when it
  // was changed into a number): it keeps its dot
  DT.callArrowUpgrade = function (s, v) {
    if (v >= 7 || s.type !== 'call' || (s.kind !== 'circle' && s.kind !== 'line')) return;
    delete s.arrowType;
  };
  // another kind for a callout (the panel with callouts selected): the text stays; a note gets its width; the end is the one
  // the new kind remembers (round 135)
  DT.setCallKind = function (s, kind, st) {
    if (s.kind === kind) return;
    s.kind = kind;
    if (kind === 'note') { if (!(s.w > 0)) s.w = DT.CALL_W; }
    else s.text = numText(s);
    if (DT.isHeightKind(kind)) delete s.arrowType; else s.arrowType = DT.callArrowMemory(kind, st); // round 135: the end the new kind remembers
    if (kind === 'hsec') s.y2 = s.y1; // round 114: a section mark sits on the level of its point
  };
  // the bottom bar
  DT.callInfo = function (s) {
    if (DT.isHeight(s)) return DT.heightInfo(s);
    const name = s.kind === 'circle' ? 'Position number in a circle' : s.kind === 'line' ? 'Position number on a line' : 'Note with an arrow';
    const t = String(s.text || '').replace(/\s*\n\s*/g, ' ');
    return name + (t ? ' "' + (t.length > 40 ? t.slice(0, 40) + '…' : t) + '"' : '') + '. Double-click to change the text; drag the tip or the text to move that end'
      + (s.kind === 'note' ? ', the handle beside the text for its width.' : '.');
  };
})();
