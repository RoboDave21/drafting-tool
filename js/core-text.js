'use strict';
/*
 * core-text.js - the drawing font (Arimo, DT.fontsLoaded), text measuring, label places, the diameter sign (⌀ / ∅ → Ø,
 * DT.fixDia); lengths as text: DT.fmt, DT.parseLen, DT.calc, DT.parseAngle, DT.parseEntry. Moved unchanged out of core.js
 * (round 96); loads right after core.js.
 */
(function () {
  const DT = window.DT;

  const mctx = document.createElement('canvas').getContext('2d');
  // Round 67: the drawing's font is Arimo (lib/ArimoVariable*.woff2, css/style.css), Google's free twin of Arial with the
  // same letter widths; Arial only until it has loaded (nothing is drawn before, see DT.fontsLoaded) or if it cannot load.
  DT.FONT = '"Arimo", Arial, sans-serif';
  // Loads the four looks (regular, bold, italic, bold italic) before the first frame (render.js waits for DT.fontsReady) and
  // before every export (io.js awaits it); a font the page has not used yet would else be drawn in Arial once. Works from file://.
  DT.fontsReady = false;
  DT.fontsLoaded = (function () {
    const done = function () { DT.fontsReady = true; if (DT.requestRender) DT.requestRender(); };
    if (!document.fonts || !document.fonts.load) { done(); return Promise.resolve(); }
    const all = Promise.all(['', 'bold ', 'italic ', 'italic bold '].map(function (st) { return document.fonts.load(st + '100px "Arimo"', 'HØ'); }));
    return Promise.race([all.catch(function () {}), new Promise(function (r) { setTimeout(r, 4000); })]).then(done);
  })();
  // font size (em) in mm from the text height (capital letter height)
  DT.fontMm = function (s) { return (s.textH || 3.5) / DT.CAP; };
  DT.textLines = function (s) { return String(s.text || '').split('\n'); };
  // canvas font at 100px (text is drawn at 100px and scaled, see render-shapes.js)
  DT.fontCss = function (s) { return (s.italic ? 'italic ' : '') + (s.bold ? 'bold ' : '') + '100px ' + DT.FONT; };
  // where the alphabetic baseline lies below the middle of a text line, in font sizes. Until round 67 measured from Arial's
  // canvas 'middle' (0.27578125); Arimo's 'middle' lies elsewhere (0.31), so the value is kept fixed and text is drawn on its
  // alphabetic baseline: every line sits exactly where it did (render-shapes.js drawTextBlock, pdfvector.js).
  DT.TEXT_MID = 0.27578125;
  // Round 67: the diameter signs ⌀ (U+2300) and ∅ (U+2205), which Arimo lacks, become Ø (U+00D8): when typed or pasted into any
  // field (ui.js), and in drawings and clipboards from before (DT.migrateShape), the pipe table (pipe.js)
  DT.DIA_RE = /[⌀∅]/g;
  DT.fixDia = function (t) { return typeof t === 'string' && t.search(DT.DIA_RE) >= 0 ? t.replace(DT.DIA_RE, 'Ø') : t; };
  // left, center or right; text blocks are left-aligned and labels centred unless set otherwise
  DT.alignOf = function (s) { return s.align || (s.type === 'text' ? 'left' : 'center'); };
  // top, middle or bottom of a shape's label inside its box; text blocks fit their text, so always middle
  DT.valignOf = function (s) { return ((s.type === 'box' || s.type === 'poly') && s.valign) || 'middle'; }; // a free shape's label too (round 21b)
  // Space between the frame of a box and its label. A cloud (round 19b, his report "the text reaches into
  // the cloud") keeps its label inside the bumps, with a margin of its own; other forms as before.
  DT.labelPad = function (s) {
    const p = DT.fontMm(s) * 0.3;
    if (s.type !== 'box' || s.kind !== 'cloud') return p;
    const d = DT.cloudDepth(s);
    return p + d + Math.max((s.strokeWidth || 0) * 2, d * 0.5);
  };
  // centre of a box label in shape coordinates (it moves up or down with the vertical alignment)
  DT.labelOffset = function (s) {
    const v = DT.valignOf(s);
    if (v === 'middle') return 0;
    const room = Math.max(0, s.h / 2 - DT.labelPad(s) - DT.textExtent(s).h / 2);
    return v === 'top' ? -room : room;
  };
  // Round 133 (his report: "the labels inside the triangle don't really sit centered"): a middle label sits in the middle
  // of the shape's area, not of its frame. labelMid: that point in the label's frame (DT.labelBox): a box form's area
  // middle (triangles, the right-angled triangle and the pentagon move; symmetrical forms give exactly 0), a free shape's
  // DT.areaMiddle (arrange.js). labelAt: where the label's middle goes, { x, y } in that frame: middle alignment the area
  // middle (x only when centred: a left or right label keeps its side), top and bottom as before (DT.labelOffset).
  DT.labelMid = function (s) {
    if (s.type === 'poly') {
      const f = DT.polyFrame(s), z = DT.textExtent(s), pad = DT.labelPad(s);
      const m = DT.areaMiddle && DT.areaMiddle(s, f.rot || 0, (z.w + 2 * pad) / (z.h + 2 * pad));
      return m ? DT.rot(m.x - f.x, m.y - f.y, -(f.rot || 0)) : { x: 0, y: 0 };
    }
    if (s.type !== 'box' || !DT.POLY_KINDS.has(s.kind)) return { x: 0, y: 0 };
    const P = DT.roundedPoly(s), n = P.length, e = 1e-9 * (s.w + s.h);
    let a = 0, cx = 0, cy = 0;
    for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n], c = p.x * q.y - q.x * p.y; a += c; cx += (p.x + q.x) * c; cy += (p.y + q.y) * c; }
    if (!a) return { x: 0, y: 0 };
    cx /= 3 * a; cy /= 3 * a;
    return { x: Math.abs(cx) < e ? 0 : cx, y: Math.abs(cy) < e ? 0 : cy };
  };
  DT.labelAt = function (s) {
    const lb = DT.labelBox(s);
    if (DT.valignOf(s) !== 'middle') return { x: 0, y: DT.labelOffset(lb) };
    const m = DT.labelMid(s);
    return { x: DT.alignOf(s) === 'center' ? m.x : 0, y: m.y };
  };
  // size of the bare text lines
  DT.textExtent = function (s) {
    const f = DT.fontMm(s);
    mctx.font = DT.fontCss(s);
    let w = 0;
    const lines = DT.textLines(s);
    for (const l of lines) w = Math.max(w, mctx.measureText(l).width);
    return { w: Math.max((w * f) / 100, f * 0.5), h: lines.length * f * 1.25 };
  };
  // size of a text block: the text plus a small margin for its background and border
  DT.measureText = function (s) {
    const t = DT.textExtent(s), pad = DT.fontMm(s) * 0.3;
    return { w: t.w + 2 * pad, h: t.h + 2 * pad };
  };
  DT.textColorOf = function (s) { return s.textColor || (s.stroke && s.stroke !== 'none' ? s.stroke : '#111827'); };

  // ---------- real-world units ----------
  function trim(n, d) { return String(parseFloat(n.toFixed(d))); }
  // world length -> text in the document unit, e.g. "12.5 m". decimals (dimensions): fixed number of
  // places, zeros kept as in CAD ("12.50 m"); missing or null = as many as needed, at most 3 / 2 / 1.
  DT.fmt = function (worldLen, withUnit, decimals) {
    const u = DT.doc.unit, v = (worldLen * DT.doc.mmPerUnit) / DT.UNITS[u];
    const t = decimals >= 0 && decimals !== null ? v.toFixed(decimals) : trim(v, u === 'm' ? 3 : u === 'cm' ? 2 : 1);
    return withUnit === false ? t : t + ' ' + u;
  };
  // world area -> text in the document unit squared, e.g. "52.36 m²"
  DT.fmtArea = function (worldArea) {
    const u = DT.doc.unit, v = (worldArea * DT.doc.mmPerUnit * DT.doc.mmPerUnit) / (DT.UNITS[u] * DT.UNITS[u]);
    const d = (u === 'm' ? 2 : u === 'cm' ? 1 : 0) + (v < 1 ? 2 : 0);
    return trim(v, d) + ' ' + u + '²';
  };
  DT.parseNum = function (str) { return parseFloat(String(str).replace(',', '.').trim()); };
  // A typed calculation (round 17b): numbers with comma or point, each with an optional unit, + - * /
  // and brackets ("38+3", "2 m + 50 cm", "12,5/2"). unitK(u) is the factor of unit u ('' = none given)
  // or NaN where units make no sense. NaN if the text is not a calculation.
  DT.calc = function (str, unitK) {
    const s = String(str).toLowerCase().replace(/\s+/g, '');
    let i = 0;
    const num = function () {
      const m = /^(\d+(?:[.,]\d*)?|[.,]\d+)(mm|cm|m)?/.exec(s.slice(i));
      if (!m) return NaN;
      i += m[0].length;
      return parseFloat(m[1].replace(',', '.')) * unitK(m[2] || '');
    };
    const factor = function () {
      if (s[i] === '-') { i++; return -factor(); }
      if (s[i] === '+') { i++; return factor(); }
      if (s[i] !== '(') return num();
      i++;
      const v = sum();
      if (s[i] !== ')') return NaN;
      i++;
      return v;
    };
    const term = function () {
      let v = factor();
      while (s[i] === '*' || s[i] === '/') { const op = s[i++], w = factor(); v = op === '*' ? v * w : v / w; }
      return v;
    };
    const sum = function () {
      let v = term();
      while (s[i] === '+' || s[i] === '-') { const op = s[i++], w = term(); v = op === '+' ? v + w : v - w; }
      return v;
    };
    const v = s ? sum() : NaN;
    return i === s.length && isFinite(v) ? v : NaN;
  };
  // text typed by the user -> world length. Accepts "12,5", an optional unit ("3.2 m") and calculations.
  DT.parseLen = function (str) {
    const u = DT.doc.unit, v = DT.calc(str, function (k) { return k ? DT.UNITS[k] / DT.UNITS[u] : 1; }); // in the drawing's unit
    return (v * DT.UNITS[u]) / DT.doc.mmPerUnit;
  };
  // an angle in degrees (no units)
  DT.parseAngle = function (str) { return DT.calc(str, function (k) { return k ? NaN : 1; }); };
  // round 110b: the other fields calculate too (his rule: what the field shows is worked out, in every field): a plain number
  // or factor (DT.parsePlain), a size in mm (DT.parseMm: line widths, text heights, the conveyor's sizes; cm and m allowed)
  DT.parsePlain = DT.parseAngle;
  DT.parseMm = function (str) { return DT.calc(str, function (k) { return k === 'cm' ? 10 : k === 'm' ? 1000 : 1; }); };
  // round 110 (his rule): a direction as shown and typed is 0 to under 360, never negative: -20 is 340, 380 is 20, 360 is 0.
  // Rounded to dec decimals first (default 9), so 359.97 shown with 1 decimal is 0, not 360. Amounts (a turn) keep their sign.
  DT.dirAngle = function (v, dec) {
    const k = Math.pow(10, dec == null ? 9 : dec);
    let r = Math.round((((Math.round(v * k) / k) % 360) + 360) % 360 * k) / k;
    if (r >= 360) r -= 360;
    return r || 0; // never -0
  };

  // A typed value of a number field. Round 110b (his rule: "the calculation shouldn't happen with invisible numbers"): only
  // what the field shows is worked out, so "-30" = -30, "+30" = 30, "50-30" = 20 (the cursor after the shown 50), "=-30" = -30
  // (the = is dropped). Until round 110 a "+30" / "-30" typed over the selected value added to or took from the hidden value.
  // now is no longer used (kept so every caller stays as it is).
  DT.parseEntry = function (str, now, parse) {
    const t = String(str).trim();
    return parse(t.charAt(0) === '=' ? t.slice(1) : t);
  };

})();
