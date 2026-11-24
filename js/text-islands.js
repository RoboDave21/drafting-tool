'use strict';
/*
 * text-islands.js - round 133, his wish: "the hatch should run around the text and never through it", like AutoCAD's text
 * islands. Every text gets a rectangle around its letters (the same free room on all four sides, a quarter of the letter
 * height; several lines one rectangle; turned with the text) that a hatch leaves out: a shape's own label (box forms, free
 * shapes, pipes, conveyors) and every text lying on top of it in the order (text blocks, dimension numbers, callouts,
 * height marks, other shapes' labels). Only the hatch: fill and outline stay. render-shapes.js hatchIn cuts them out
 * (DT.hatchIslands.cut), on the screen, in the PNG and in the PDF. Loads after hatch.js; used while drawing only.
 */
(function () {
  const DT = window.DT;
  const mctx = document.createElement('canvas').getContext('2d');
  const ROOM = 0.25; // the free room around the letters, in letter heights (the capital, DT.CAP of the font size)

  // the ink of a capital H per font (the top of the rectangle is never lower than a capital's top)
  const capOf = {};
  function capTop(font) {
    if (capOf[font] == null) { mctx.font = font; capOf[font] = mctx.measureText('H').actualBoundingBoxAscent || DT.CAP * 100; }
    return capOf[font];
  }
  // The rectangle around the letters of lines [{ text, x, y }] (x: the alignment point, y: the baseline, both in the text's
  // frame), font size f, alignment align, s: bold / italic / underline. Null when there are no letters.
  function inkOf(s, lines, f, align) {
    const font = DT.fontCss(s), k = f / 100, cap = capTop(font);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    mctx.font = font;
    mctx.textAlign = 'left';
    for (const l of lines) {
      if (!l.text || !/\S/.test(l.text)) continue;
      const m = mctx.measureText(l.text), w = m.width;
      const start = align === 'center' ? -w / 2 : align === 'right' ? -w : 0; // in 100 px units, from the alignment point
      const left = start - (m.actualBoundingBoxLeft || 0), right = start + (m.actualBoundingBoxRight || w);
      const up = Math.max(m.actualBoundingBoxAscent || 0, cap), down = Math.max(m.actualBoundingBoxDescent || 0, s.underline ? 17 : 0);
      x0 = Math.min(x0, l.x + left * k); x1 = Math.max(x1, l.x + right * k);
      y0 = Math.min(y0, l.y - up * k); y1 = Math.max(y1, l.y + down * k);
    }
    if (!(x1 > x0)) return null;
    const g = ROOM * f * DT.CAP;
    return { x0: x0 - g, y0: y0 - g, x1: x1 + g, y1: y1 + g };
  }
  // the lines of a text block as render-shapes.js drawTextBlock draws them (half: the half width they align in, dy: down)
  function blockLines(b, half, dy) {
    const lines = DT.textLines(b), f = DT.fontMm(b), z = DT.textExtent(b), align = DT.alignOf(b);
    const x = align === 'center' ? 0 : align === 'left' ? -half : half;
    return { f: f, align: align, lines: lines.map(function (t, i) { return { text: t, x: x, y: (dy || 0) - z.h / 2 + (i + 0.5) * f * 1.25 + DT.TEXT_MID * f }; }) };
  }
  // a rectangle r in the frame (x, y, rot) as a ring of world points
  function ring(r, fr) {
    if (!r) return null;
    return [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]].map(function (p) {
      const q = DT.rot(p[0], p[1], fr.rot || 0);
      return [fr.x + q.x, fr.y + q.y];
    });
  }
  function blockRing(b, half, dy, fr, dx) {
    const L = blockLines(b, half, dy);
    if (dx) L.lines.forEach(function (l) { l.x += dx; });
    return ring(inkOf(b, L.lines, L.f, L.align), fr);
  }
  const styleOf = function (s, text) { return { text: text, textH: s.textH, bold: s.bold, italic: s.italic, underline: s.underline, align: 'center' }; };

  // The rectangles (rings of world points) around the texts of s, as drawn now; while s is being typed in, its typed text.
  // Kept per object until anything it is drawn from changes (measuring text on every frame cost several ms on a large plan).
  const kept = new WeakMap();
  const BOX_KEYS = ['x', 'y', 'w', 'h', 'rot', 'kind', 'text', 'textH', 'bold', 'italic', 'underline', 'align', 'valign', 'flipX', 'flipY', 'radius', 'bump', 'strokeWidth'];
  DT.textIslands = function (s) {
    if (!s || s.type === 'snap' || s.type === 'plan' || s.type === 'image') return [];
    const typing = s.id != null && s.id === DT.editingId && DT.editingText && s.type !== 'call';
    if (!typing && !s.text && (s.type === 'box' || s.type === 'text' || (s.type === 'poly' && !s.pipe))) return [];
    const d = DT.doc, key = (typing ? DT.editingText() : '') + '|' + d.mmPerUnit + d.unit + '|' +
      (s.type === 'box' || s.type === 'text' ? BOX_KEYS.map(function (k) { return s[k]; }).join('|') : JSON.stringify(s));
    const c = kept.get(s);
    if (c && c.key === key) return c.rings;
    const rings = measure(typing ? Object.assign({}, s, { text: DT.editingText() }) : s);
    kept.set(s, { key: key, rings: rings });
    return rings;
  };
  function measure(s) {
    let r = null;
    if (s.type === 'text') {
      if (s.text) r = blockRing(s, DT.textExtent(s).w / 2, 0, s);
    } else if (s.type === 'box' || (s.type === 'poly' && s.closed && !s.pipe)) {
      if (s.text) {
        const lb = DT.labelBox(s), at = DT.labelAt(s);
        r = blockRing(lb, Math.max(0, lb.w / 2 - DT.labelPad(lb)), at.y, lb, at.x);
      }
    } else if (s.type === 'poly' && s.pipe) {
      const G = DT.pipeGeom(s);
      if (G.label) r = blockRing(styleOf(s, G.label.text), 0, 0, G.label);
    } else if (s.type === 'conv') {
      const G = DT.convGeom(s);
      if (G.label) r = blockRing(styleOf(s, G.label.text), 0, 0, G.label);
    } else if (s.type === 'dim') {
      if (!DT.dimGeom(s).len) return [];
      const L = DT.dimLayout(s), lines = [];
      for (const l of L.lines) lines.push({ text: l.text, x: 0, y: -l.d + DT.TEXT_MID * L.f });
      r = ring(inkOf(s, lines, L.f, 'center'), { x: L.mid.x, y: L.mid.y, rot: L.rot });
    } else if (s.type === 'call') {
      const G = DT.callGeom(s);
      r = ring(inkOf(s, G.lines, G.f, G.align), { x: 0, y: 0, rot: 0 });
    }
    return r ? [r] : [];
  };

  // ----- one drawing pass: the screen frame, the PNG, the PDF -----
  // begin(list): the objects drawn in this pass in their order; the rectangles are measured once per pass, when the first
  // hatch needs them. Without a pass (anything else that draws) they are measured from the drawing each time.
  // The texts are sorted into a grid of square cells (about four texts wide), so each hatch looks only at the texts near it.
  let src = null, built = null, stamp = 0;
  function build(list) {
    const out = [], ord = new Map();
    let sum = 0;
    list.forEach(function (t, i) {
      ord.set(t, i);
      const rings = DT.textIslands(t);
      if (!rings.length) return;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const r of rings) for (const p of r) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
      out.push({ i: i, rings: rings, x0: x0, y0: y0, x1: x1, y1: y1, seen: 0 });
      sum += Math.max(x1 - x0, y1 - y0);
    });
    const G = out.length ? Math.max(1e-6, (4 * sum) / out.length) : 1, cells = new Map(), wide = [];
    for (const it of out) {
      const a = Math.floor(it.x0 / G), b = Math.floor(it.x1 / G), c = Math.floor(it.y0 / G), e = Math.floor(it.y1 / G);
      if ((b - a + 1) * (e - c + 1) > 64) { wide.push(it); continue; }
      for (let x = a; x <= b; x++) for (let y = c; y <= e; y++) { const k = x + ',' + y; let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(it); }
    }
    return { order: ord, G: G, cells: cells, wide: wide, n: out.length };
  }
  // the rectangles that keep the hatch of s out: its own label and the texts after it in the order that reach its area
  function islandsFor(s) {
    let B = built;
    if (!src) B = build(DT.doc.shapes);
    else if (!B) B = built = build(src);
    const at = B.order.get(s);
    if (at == null) return DT.textIslands(s); // a copy drawn on its own: only its label
    if (!B.n) return [];
    const b = DT.aabb(s), out = [], G = B.G, me = ++stamp;
    const take = function (it) {
      if (it.seen === me || it.i < at) return;
      it.seen = me;
      if (it.i > at && (it.x1 < b.x || it.x0 > b.x + b.w || it.y1 < b.y || it.y0 > b.y + b.h)) return;
      for (const r of it.rings) out.push(r);
    };
    const a = Math.floor(b.x / G), e = Math.floor((b.x + b.w) / G), c = Math.floor(b.y / G), f = Math.floor((b.y + b.h) / G);
    if ((e - a + 1) * (f - c + 1) > B.cells.size) B.cells.forEach(function (l) { l.forEach(take); }); // a shape over most of the drawing
    else for (let x = a; x <= e; x++) for (let y = c; y <= f; y++) { const l = B.cells.get(x + ',' + y); if (l) l.forEach(take); }
    B.wide.forEach(take);
    return out;
  }
  // signed area of a ring of [x, y]
  function area(r) { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; }
  // several rectangles as one area (overlapping ones joined, Clipper): outer rings and holes, holes turning the other way
  const K = 1e4;
  function union(rings) {
    if (rings.length < 2 || !window.ClipperLib) return rings;
    const C = ClipperLib, c = new C.Clipper(), out = new C.Paths();
    c.AddPaths(rings.map(function (r) { return r.map(function (p) { return { X: Math.round(p[0] * K), Y: Math.round(p[1] * K) }; }); }), C.PolyType.ptSubject, true);
    c.Execute(C.ClipType.ctUnion, out, C.PolyFillType.pftNonZero, C.PolyFillType.pftNonZero);
    return out.map(function (r) { return r.map(function (p) { return [p.X / K, p.Y / K]; }); });
  }

  DT.hatchIslands = {
    begin: function (list) { if (list && list === src && built) return; src = list || null; built = null; }, // the same pass goes on
    end: function () { src = built = null; },
    swap: function (list) { const was = src; this.begin(list); return was; }, // another pass inside one (the preview's ghosts)
    of: islandsFor,
    // Called inside the hatch's clip: one more clip that leaves the rectangles out. rot: the box's frame (c is turned by
    // it, its origin the box's middle), null: c is the world frame; view: the part on the screen (nothing to do outside it).
    // Returns the number of clips added (the PDF ends each).
    cut: function (c, s, rot, view) {
      if (view) { const b = DT.aabb(s); if (b.x > view.x + view.w || b.y > view.y + view.h || b.x + b.w < view.x || b.y + b.h < view.y) return 0; } // not on the screen
      const rings = union(islandsFor(s));
      if (!rings.length) return 0;
      let big = 0, sign = 1;
      for (const r of rings) { const a = area(r); if (Math.abs(a) > big) { big = Math.abs(a); sign = Math.sign(a) || 1; } }
      const loc = rot != null ? function (p) { const q = DT.rot(p[0] - s.x, p[1] - s.y, -rot); return [q.x, q.y]; } : function (p) { return p; };
      // a frame round all of the shape turning against the outer rings: inside an outer ring the turns add up to 0 (left
      // out), in its holes and outside it they do not (nonzero rule); an outer ring is the largest one's way round
      const b = DT.aabb(s), e = Math.max(b.w, b.h) + 1;
      let F = [[b.x - e, b.y - e], [b.x + b.w + e, b.y - e], [b.x + b.w + e, b.y + b.h + e], [b.x - e, b.y + b.h + e]];
      if (rot != null) { const lc = loc([s.x, s.y]), m = Math.hypot(b.w, b.h) + e; F = [[lc[0] - m, lc[1] - m], [lc[0] + m, lc[1] - m], [lc[0] + m, lc[1] + m], [lc[0] - m, lc[1] + m]]; }
      else F = F.slice();
      if (Math.sign(area(F)) === sign) F.reverse();
      c.beginPath();
      F.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
      c.closePath();
      for (const r of rings) {
        r.forEach(function (p, i) { const q = loc(p); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); });
        c.closePath();
      }
      c.clip('nonzero');
      return 1;
    }
  };
})();
