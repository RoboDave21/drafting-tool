'use strict';
/*
 * pdfvector.js - draws shapes into a jsPDF page as real vector lines and text.
 *
 * DT.pdfCanvas(doc) returns an object that looks like a canvas 2D context, so DT.drawShape (the same
 * code that draws the screen) can draw into the PDF. It knows only what drawShape uses: transforms,
 * paths with lines, curves, rectangles, ellipses and rounded corners, fill (also even-odd), stroke,
 * dashes, transparency, text and pictures. Coordinates are page millimetres, y downwards, like the
 * canvas; they are converted to PDF points (y upwards) when written.
 * Text (round 67): Arimo, the drawing's font, embedded in the PDF (the static files in lib/arimo-pdf.js, loaded on the first
 * PDF export by DT.loadPdfFonts; jsPDF embeds only the letters used), so every character Arimo has stays real, searchable
 * text. A line with a character Arimo lacks becomes a sharp picture. Without the font file: the PDF's built-in Helvetica (the
 * same widths), which knows Western European characters only.
 */
(function () {
  const DT = window.DT;

  // Round 67: the static Arimo fonts for the PDF (about 2.6 MB of base64), loaded only when a PDF is exported, with a <script>
  // tag (works from file://, fetch would not). Resolves true when they are there.
  let fontsPending = null;
  DT.loadPdfFonts = function () {
    if (window.DT_ARIMO_PDF) return Promise.resolve(true);
    if (!fontsPending) {
      fontsPending = new Promise(function (resolve) {
        const sc = document.createElement('script');
        sc.src = 'lib/arimo-pdf.js';
        sc.onload = function () { resolve(!!window.DT_ARIMO_PDF); };
        sc.onerror = function () { fontsPending = null; sc.remove(); resolve(false); };
        document.head.appendChild(sc);
      });
    }
    return fontsPending;
  };
  const mctx = document.createElement('canvas').getContext('2d'); // measures with the screen's font (round 67)
  // adds one style of Arimo to a jsPDF document the first time a text uses it (an unused style would still cost about 28 KB);
  // jsPDF embeds only the letters used. False: no font file (or it failed), so Helvetica.
  function addArimo(doc, st) {
    const F = window.DT_ARIMO_PDF;
    if (!F || !F[st]) return false;
    doc.dtArimo = doc.dtArimo || {};
    if (doc.dtArimo[st] == null) {
      try { doc.addFileToVFS('Arimo-' + st + '.ttf', F[st]); doc.addFont('Arimo-' + st + '.ttf', 'Arimo', st, undefined, 'Identity-H'); doc.dtArimo[st] = true; } catch (e) { doc.dtArimo[st] = false; }
    }
    return doc.dtArimo[st];
  }
  // true when the font now set has every character of the text (characters outside the Basic Multilingual Plane: never)
  function fontHas(doc, text) {
    const meta = doc.getFont().metadata, map = meta && meta.cmap && meta.cmap.unicode && meta.cmap.unicode.codeMap;
    if (!map) return false;
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      if (c >= 0xd800 && c <= 0xdfff) return false;
      if (!map[c]) return false;
    }
    return true;
  }

  // characters the PDF's built-in fonts have (Windows Western European; only used without the Arimo file)
  const PDF_CHARS = /^[\x20-\x7e\xa0-\xff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]*$/;

  function parseColor(v) {
    v = String(v || '#000000').trim();
    let m = /^#([0-9a-f]{6})$/i.exec(v);
    if (m) { const n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1]; }
    m = /^#([0-9a-f]{3})$/i.exec(v);
    if (m) return [0, 1, 2].map(function (i) { return parseInt(m[1][i] + m[1][i], 16); }).concat([1]);
    m = /^rgba?\(([^)]*)\)$/i.exec(v);
    if (m) { const p = m[1].split(',').map(parseFloat); return [p[0], p[1], p[2], p[3] == null ? 1 : p[3]]; }
    return [0, 0, 0, 1];
  }
  const num = function (v) { return (Math.round(v * 1000) / 1000).toString(); };
  const rgb = function (c) { return num(c[0] / 255) + ' ' + num(c[1] / 255) + ' ' + num(c[2] / 255); };

  DT.pdfCanvas = function (doc) {
    const k = doc.internal.scaleFactor, H = doc.internal.pageSize.getHeight();
    const out = function (s) { doc.internal.write(s); };
    let m = [1, 0, 0, 1, 0, 0]; // canvas matrix: x' = a x + c y + e, y' = b x + d y + f
    let path = [], cur = null, start = null, alpha = -1;
    const stack = [];
    const ctx = {
      isPdf: true, // shadows: hard ones as vectors, soft ones as pictures (render.js DT.drawShadow)
      strokeStyle: '#000000', fillStyle: '#000000', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter',
      globalAlpha: 1, font: '10px ' + DT.FONT, textAlign: 'left', textBaseline: 'alphabetic', imageSmoothingQuality: 'low'
    };
    let dash = [];

    function tr(x, y) { return { x: m[0] * x + m[2] * y + m[4], y: m[1] * x + m[3] * y + m[5] }; }
    function pt(p) { return num(p.x * k) + ' ' + num((H - p.y) * k); } // page mm -> PDF points
    function scaleOf() { return Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])); }
    function mul(n) { // m = m x n
      m = [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
        m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
    }
    function setAlpha(a) {
      a = Math.max(0, Math.min(1, a));
      if (a === alpha) return;
      alpha = a;
      doc.setGState(new doc.GState({ opacity: a, 'stroke-opacity': a }));
    }
    function cubic(x1, y1, x2, y2, x, y) { // local coordinates
      path.push(pt(tr(x1, y1)) + ' ' + pt(tr(x2, y2)) + ' ' + pt(tr(x, y)) + ' c');
      cur = { x: x, y: y };
    }
    // circular arc around (cx, cy) from angle a0 to a1 (radians), as cubic curves of at most 90°
    function arc(cx, cy, r, a0, a1) {
      const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / (Math.PI / 2) - 1e-9)), da = (a1 - a0) / n;
      const t = (4 / 3) * Math.tan(da / 4);
      for (let i = 0; i < n; i++) {
        const s = a0 + i * da, e = s + da;
        const x0 = cx + r * Math.cos(s), y0 = cy + r * Math.sin(s), x3 = cx + r * Math.cos(e), y3 = cy + r * Math.sin(e);
        cubic(x0 - t * r * Math.sin(s), y0 + t * r * Math.cos(s), x3 + t * r * Math.sin(e), y3 - t * r * Math.cos(e), x3, y3);
      }
    }

    ctx.save = function () {
      stack.push({ m: m.slice(), dash: dash.slice(), st: [ctx.strokeStyle, ctx.fillStyle, ctx.lineWidth, ctx.lineCap, ctx.lineJoin, ctx.globalAlpha, ctx.font, ctx.textAlign, ctx.textBaseline] });
    };
    ctx.restore = function () {
      const s = stack.pop();
      if (!s) return;
      m = s.m; dash = s.dash;
      ctx.strokeStyle = s.st[0]; ctx.fillStyle = s.st[1]; ctx.lineWidth = s.st[2]; ctx.lineCap = s.st[3]; ctx.lineJoin = s.st[4];
      ctx.globalAlpha = s.st[5]; ctx.font = s.st[6]; ctx.textAlign = s.st[7]; ctx.textBaseline = s.st[8];
    };
    ctx.translate = function (x, y) { mul([1, 0, 0, 1, x, y]); };
    ctx.scale = function (x, y) { mul([x, 0, 0, y, 0, 0]); };
    ctx.rotate = function (a) { const c = Math.cos(a), s = Math.sin(a); mul([c, s, -s, c, 0, 0]); };
    ctx.setTransform = function (a, b, c, d, e, f) { m = [a, b, c, d, e, f]; };
    ctx.transform = function (a, b, c, d, e, f) { mul([a, b, c, d, e, f]); }; // round 81: a PDF page as an Object (plan.js DT.drawPlanExport)
    ctx.setLineDash = function (d) { dash = d.slice(); };

    ctx.beginPath = function () { path = []; cur = start = null; };
    ctx.moveTo = function (x, y) { path.push(pt(tr(x, y)) + ' m'); cur = start = { x: x, y: y }; };
    ctx.lineTo = function (x, y) {
      if (!cur) return ctx.moveTo(x, y);
      path.push(pt(tr(x, y)) + ' l'); cur = { x: x, y: y };
    };
    ctx.closePath = function () { if (cur) { path.push('h'); cur = start; } };
    ctx.quadraticCurveTo = function (qx, qy, x, y) {
      if (!cur) ctx.moveTo(qx, qy);
      const p = cur;
      cubic(p.x + (2 / 3) * (qx - p.x), p.y + (2 / 3) * (qy - p.y), x + (2 / 3) * (qx - x), y + (2 / 3) * (qy - y), x, y);
    };
    ctx.bezierCurveTo = function (x1, y1, x2, y2, x, y) { if (!cur) ctx.moveTo(x1, y1); cubic(x1, y1, x2, y2, x, y); };
    ctx.rect = function (x, y, w, h) {
      ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath();
    };
    ctx.ellipse = function (cx, cy, rx, ry, rot, a0, a1) { // full ellipses only (all that drawShape uses)
      ctx.save();
      ctx.translate(cx, cy); ctx.rotate(rot || 0); ctx.scale(rx, ry);
      const p = tr(1, 0);
      path.push(pt(p) + ' m');
      cur = start = { x: 1, y: 0 };
      arc(0, 0, 1, a0 || 0, a1 == null ? Math.PI * 2 : a1);
      path.push('h');
      ctx.restore();
      cur = start = null;
    };
    ctx.arc = function (cx, cy, r, a0, a1, ccw) { // ccw (anticlockwise): the bends of pipes (round 31)
      const x = cx + r * Math.cos(a0), y = cy + r * Math.sin(a0);
      if (cur) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      let e = a1;
      if (ccw) {
        while (e > a0) e -= Math.PI * 2;
        return arc(cx, cy, r, a0, Math.max(e, a0 - Math.PI * 2));
      }
      while (e < a0) e += Math.PI * 2;
      arc(cx, cy, r, a0, Math.min(e, a0 + Math.PI * 2));
    };
    // rounded corner as in the canvas: line to where the circle touches, then the arc
    ctx.arcTo = function (x1, y1, x2, y2, r) {
      if (!cur) return ctx.moveTo(x1, y1);
      const p = cur, ax = p.x - x1, ay = p.y - y1, bx = x2 - x1, by = y2 - y1;
      const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
      const cross = ax * by - ay * bx;
      if (!r || !la || !lb || Math.abs(cross) < 1e-12) return ctx.lineTo(x1, y1);
      const ang = Math.acos(Math.max(-1, Math.min(1, (ax * bx + ay * by) / (la * lb)))); // angle at the corner
      const dist = r / Math.tan(ang / 2);
      const t0 = { x: x1 + (ax / la) * dist, y: y1 + (ay / la) * dist }, t1 = { x: x1 + (bx / lb) * dist, y: y1 + (by / lb) * dist };
      const bis = { x: ax / la + bx / lb, y: ay / la + by / lb }, bl = Math.hypot(bis.x, bis.y), cd = r / Math.sin(ang / 2);
      const c = { x: x1 + (bis.x / bl) * cd, y: y1 + (bis.y / bl) * cd };
      ctx.lineTo(t0.x, t0.y);
      const s = Math.atan2(t0.y - c.y, t0.x - c.x);
      let e = Math.atan2(t1.y - c.y, t1.x - c.x), d = e - s;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      arc(c.x, c.y, r, s, s + d);
    };

    function strokeState() {
      const c = parseColor(ctx.strokeStyle), s = scaleOf();
      setAlpha(ctx.globalAlpha * c[3]);
      out(rgb(c) + ' RG');
      out(num(ctx.lineWidth * s * k) + ' w');
      out((ctx.lineCap === 'round' ? 1 : ctx.lineCap === 'square' ? 2 : 0) + ' J');
      out((ctx.lineJoin === 'round' ? 1 : ctx.lineJoin === 'bevel' ? 2 : 0) + ' j');
      out('[' + dash.map(function (v) { return num(v * s * k); }).join(' ') + '] 0 d');
    }
    ctx.fill = function (rule) {
      if (!path.length) return;
      const c = parseColor(ctx.fillStyle);
      setAlpha(ctx.globalAlpha * c[3]);
      out(rgb(c) + ' rg');
      out(path.join('\n'));
      out(rule === 'evenodd' ? 'f*' : 'f');
    };
    ctx.stroke = function () {
      if (!path.length) return;
      strokeState();
      out(path.join('\n'));
      out('S');
    };
    ctx.fillRect = function (x, y, w, h) {
      const keep = path;
      path = [];
      ctx.rect(x, y, w, h);
      ctx.fill();
      path = keep;
    };
    ctx.strokeRect = function (x, y, w, h) {
      const keep = path;
      path = [];
      ctx.rect(x, y, w, h);
      ctx.stroke();
      path = keep;
    };
    // everything after this is cut off outside the current path (until the matching endClip)
    // Round 53: Q brings back the transparency from before q, but jsPDF still thinks the one set inside is active (it skips a
    // GState equal to the one it set last): so the transparency of before is set again, which also tells jsPDF (a fill at 25 %
    // followed by a hatch at 100 % drew the outline after it at 25 %).
    const clipAlpha = [];
    ctx.clip = function (rule) { clipAlpha.push(alpha); out('q'); out(path.join('\n')); out(rule === 'evenodd' ? 'W* n' : 'W n'); path = []; }; // even-odd: holes of combined shapes (round 53)
    ctx.endClip = function () { out('Q'); const a = clipAlpha.pop(); alpha = -1; setAlpha(a == null || a < 0 ? 1 : a); };

    // Arimo (round 67; without its file Helvetica, italic = Helvetica-Oblique) in the weight and slant of the canvas font
    const arimo = !!window.DT_ARIMO_PDF;
    let onArimo = false; // the font set last is Arimo (a style that failed to embed: Helvetica)
    function setFont() {
      const b = /\bbold\b/.test(ctx.font), i = /\bitalic\b/.test(ctx.font), st = b && i ? 'bolditalic' : b ? 'bold' : i ? 'italic' : 'normal';
      onArimo = arimo && addArimo(doc, st);
      doc.setFont(onArimo ? 'Arimo' : 'helvetica', st);
    }
    // Round 67: with Arimo the widths come from the screen's own font (the same file's widths, with its kerning: AV, Ty, Wa
    // ... sit closer), so a line is exactly as wide in the PDF as on the screen (before, the PDF had no kerning and a text could
    // run past its frame); an underline gets the same width too
    function screenW(t) { mctx.font = ctx.font; return mctx.measureText(t).width; } // in the current px units
    ctx.measureText = function (t) {
      if (arimo) return { width: screenW(String(t)) };
      setFont(); return { width: doc.getStringUnitWidth(String(t)) * (parseFloat(/([\d.]+)px/.exec(ctx.font)[1]) || 10) };
    };
    ctx.fillText = function (text, x, y) {
      text = String(text);
      if (!text) return;
      const px = parseFloat(/([\d.]+)px/.exec(ctx.font)[1]) || 10;
      const s = scaleOf(), size = px * s; // font size on the page in mm
      if (!(size > 0)) return;
      setFont();
      if (onArimo ? !fontHas(doc, text) : !PDF_CHARS.test(text)) return textPicture(text, x, y, px, s);
      doc.setFontSize((size * 72) / 25.4);
      const c = parseColor(ctx.fillStyle);
      setAlpha(ctx.globalAlpha * c[3]);
      doc.setTextColor(c[0], c[1], c[2]);
      const ux = m[0] / s, uy = m[1] / s, dx = m[2] / s, dy = m[3] / s; // text direction and "down" on the page
      const w = onArimo ? (screenW(text) / px) * size : doc.getStringUnitWidth(text) * size;
      const along = ctx.textAlign === 'center' ? -w / 2 : ctx.textAlign === 'right' || ctx.textAlign === 'end' ? -w : 0;
      const down = ctx.textBaseline === 'middle' ? DT.TEXT_MID * size : ctx.textBaseline === 'top' ? 0.75 * size : 0;
      const p = tr(x, y), q = { x: p.x + ux * along + dx * down, y: p.y + uy * along + dy * down };
      if (onArimo) return kernedText(text, q, [ux, uy, dx, dy], size, px, c);
      const angle = (-Math.atan2(uy, ux) * 180) / Math.PI;
      doc.text(text, q.x, q.y, angle ? { angle: angle } : undefined);
    };
    // One text object with the kerning of the screen: each letter's place is the screen's (the width of the text before it),
    // the differences to the font's plain widths written as TJ adjustments (thousandths of the font size). One line stays one
    // piece of searchable text (jsPDF's pdfEscape16 picks the glyphs, notes them for the embedded subset and for copying text).
    function kernedText(text, q, dir, size, px, c) {
      const f = doc.getFont(), parts = [];
      let pdfAt = 0, run = '';
      for (let i = 0; i < text.length; i++) {
        // where the screen puts this letter (with the kerning to the one before it), in thousandths of the size
        const at = i ? ((screenW(text.slice(0, i + 1)) - screenW(text[i])) / px) * 1000 : 0;
        const adj = Math.round((pdfAt - at) * 100) / 100;
        if (i > 0 && Math.abs(adj) >= 0.5) { parts.push('<' + run + '>', num(adj)); run = ''; pdfAt = at; }
        run += doc.pdfEscape16(text[i], f);
        pdfAt += doc.getStringUnitWidth(text[i]) * 1000;
      }
      parts.push('<' + run + '>');
      const X = q.x * k, Y = (H - q.y) * k;
      out('BT');
      out('/' + f.id + ' ' + num((size * 72) / 25.4) + ' Tf');
      out(rgb(c) + ' rg');
      // text space: x along the line, y up from the baseline (the page's y points down, the PDF's up)
      out([dir[0], -dir[1], -dir[2], dir[3]].map(num).join(' ') + ' ' + num(X) + ' ' + num(Y) + ' Tm');
      out('[' + parts.join(' ') + '] TJ');
      out('ET');
    }

    // A line with characters the PDF font does not have (round 67: Arimo lacks e.g. ✓ ⌀ ∅ and emoji) becomes a sharp picture
    // of about 600 DPI, drawn with the same font as on screen.
    function textPicture(text, x, y, px, s) {
      const g0 = document.createElement('canvas').getContext('2d');
      g0.font = ctx.font;
      const w = g0.measureText(text).width, h = px * 1.25; // in the current coordinates
      const ppu = Math.min(24 * s, 8000 / w, 8000 / h); // pixels per unit (24 per mm on the page)
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.ceil(w * ppu)); c.height = Math.max(1, Math.ceil(h * ppu));
      const g = c.getContext('2d');
      g.scale(ppu, ppu);
      g.font = ctx.font; g.fillStyle = ctx.fillStyle; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
      g.fillText(text, 0, h / 2 + DT.TEXT_MID * px); // round 67: on the baseline of the line's middle (DT.TEXT_MID)
      const left = ctx.textAlign === 'center' ? x - w / 2 : ctx.textAlign === 'right' || ctx.textAlign === 'end' ? x - w : x;
      const top = ctx.textBaseline === 'middle' ? y - h / 2 : ctx.textBaseline === 'top' ? y : y - px * (DT.TEXT_MID + 0.625);
      ctx.drawImage(c, left, top, c.width / ppu, c.height / ppu);
    }

    // picture: the given part of image im into the rectangle dx, dy, dw, dh of the current coordinates
    ctx.drawImage = function (im) {
      const a = arguments;
      let sx = 0, sy = 0, sw = im.naturalWidth || im.width, sh = im.naturalHeight || im.height, x, y, w, h;
      if (a.length >= 9) { sx = a[1]; sy = a[2]; sw = a[3]; sh = a[4]; x = a[5]; y = a[6]; w = a[7]; h = a[8]; }
      else { x = a[1]; y = a[2]; w = a.length >= 5 ? a[3] : sw; h = a.length >= 5 ? a[4] : sh; }
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(sw)); c.height = Math.max(1, Math.round(sh));
      c.getContext('2d').drawImage(im, sx, sy, sw, sh, 0, 0, c.width, c.height);
      // jsPDF places the image on the unit square at the bottom left of the page (1 mm = k points);
      // the matrix written before it moves that square onto the picture's place
      const toPt = function (q) { return { x: q.x * k, y: (H - q.y) * k }; };
      const o = toPt(tr(x, y + h)), ex = toPt(tr(x + w, y + h)), ey = toPt(tr(x, y));
      setAlpha(ctx.globalAlpha);
      out('q');
      out([(ex.x - o.x) / k, (ex.y - o.y) / k, (ey.x - o.x) / k, (ey.y - o.y) / k, o.x, o.y].map(num).join(' ') + ' cm');
      doc.addImage(c, 'PNG', 0, H - 1, 1, 1, undefined, 'FAST');
      out('Q');
    };

    return ctx;
  };
})();
