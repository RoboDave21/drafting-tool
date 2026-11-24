'use strict';
/*
 * ui-room.js - even room (round 129, his rule: "the same border around all of the icons"): every grey box gives the thing
 * at its left edge as much free room to that edge as the thing has above and below itself, the thing at its right edge the
 * same; the small menu arrow takes the room of the left side before it and after it (three equal spaces). The box is
 * sized around its content (the content is not nudged), in whole screen pixels at every scaling, and never narrower than
 * high; boxes with the same data-room-group all as wide as the widest of them (round 144b: New, Open, Save, Save as).
 * Worked out in screen pixels from what is really drawn: an icon's squares (js/drafting-icons.js keeps each drawing
 * as runs of screen pixels), a word's letters drawn once on a canvas at the same size and fraction of a pixel. Called by
 * ui-pixels.js snapNow before the boxes are put on whole pixels. The rule: docs/design/guidelines.md, "Even room".
 */
(function () {
  const DT = window.DT, U = DT.uiShared;
  // the boxes that follow the rule; not: the left toolbar (every button one square, css/menus.css), the tabs (their own rules, css/bars.css), the colour squares, the switch pills
  // (css/bars.css), the field's list button (it is the field's menu arrow). Rows as wide as their menu (ROWS) keep their
  // width: their padding gives the rooms (the right side only where something stands at the right end: a shortcut)
  const ROOM_SEL = '#topbar > button, #topbar > .fld, #stylebar button:not(.chev), #stylebar .fld, .pop.open button:not(.chev), .pop.open .fld, ' +
    'dialog[open] button:not(.chev), dialog[open] .fld, dialog[open] input.num, #toast button';
  const SKIP = '.sw, .seg, .cpStrip, .cpWas'; // (the colour picker's before / now strip: a colour, not a box with content)
  const ROWS = '.menu button, .sizeList button, #setCats button';
  const INK = 0.4; // a pixel counts as ink from 40 % of the strongest, as tests/pixels measures (a half-covered edge does not)

  // an icon's ink: the squares of its drawing at this scaling with at least 40 % of the strongest opacity, [x0, y0, x1, y1]
  const iconInk = {};
  function inkOfIcon(svg) {
    const use = svg && svg.firstElementChild, id = use && use.localName === 'use' && use.getAttribute('href');
    if (id && iconInk[id]) return iconInk[id];
    const g = id ? document.getElementById(id.slice(1)) : use; // (the icon test puts the squares themselves in its place)
    if (!g) return null;
    const paths = Array.from(g.querySelectorAll('path')), op = function (p) { return +p.getAttribute('fill-opacity') || 0; };
    const max = Math.max.apply(null, paths.map(op).concat(0));
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    paths.forEach(function (p) {
      if (op(p) < INK * max) return;
      const re = /M(\d+) (\d+)h(\d+)/g, s = p.getAttribute('d'); let m;
      while ((m = re.exec(s))) { const x = +m[1], y = +m[2]; x0 = Math.min(x0, x); x1 = Math.max(x1, x + +m[3]); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
    });
    const ink = x1 < 0 ? null : [x0, y0, x1, y1];
    if (id) iconInk[id] = ink;
    return ink;
  }

  // a word drawn on a canvas at its real size in screen px, from the same fraction of a pixel: its ink [left, right] in
  // screen px from the whole pixel it starts in; the height of its capitals: an H drawn the same way
  const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
  const textCache = {}, capCache = {}, metricCache = {}, usedCache = {};
  function draw(txt, font, x, align) {
    cx.font = font; const m = cx.measureText(txt), W = Math.ceil(m.width) + 24, H = Math.ceil((m.fontBoundingBoxAscent + m.fontBoundingBoxDescent) * 1.5) + 8;
    if (cv.width < W) cv.width = W; if (cv.height < H) cv.height = H;
    cx.clearRect(0, 0, cv.width, cv.height); cx.font = font; cx.fillStyle = '#000'; cx.textBaseline = 'alphabetic'; cx.textAlign = align || 'left';
    cx.fillText(txt, x < 0 ? W + x : x, Math.ceil(m.fontBoundingBoxAscent) + 4);
    return { D: cx.getImageData(0, 0, W, H).data, W: W, H: H };
  }
  // the outer ink columns of a word: its left drawn from the fraction where the screen's word starts, its right from the
  // fraction where it ends (the screen spaces the letters a little differently from the canvas). The screen draws the
  // edges of letters a little darker than the canvas: from 25 % here counts as the pixel test's 40 % (measured: 0 or
  // 1 px apart at 100 / 125 / 150 %). With each edge how clearly it is one: the edge column's ink above that level and the
  // column beside it below it (the smaller of the two, 0 to 1; a letter's soft edge near the level counts in light mode and
  // not in dark, so the word is placed where its edges are clear)
  const INK_TEXT = 0.25;
  function cols(r) {
    const col = new Float32Array(r.W); let max = 0;
    for (let y = 0; y < r.H; y++) for (let x = 0; x < r.W; x++) { const a = r.D[(y * r.W + x) * 4 + 3]; if (a > col[x]) col[x] = a; if (a > max) max = a; }
    let a = -1, b = -1;
    for (let x = 0; x < r.W; x++) if (col[x] >= INK_TEXT * max) { if (a < 0) a = x; b = x + 1; }
    const f = function (x) { return x >= 0 && x < r.W ? col[x] / max : 0; };
    return [a, b, r.W, Math.min(f(a) - INK_TEXT, INK_TEXT - f(a - 1)), Math.min(f(b - 1) - INK_TEXT, INK_TEXT - f(b))];
  }
  function textInk(txt, font, pl, pr) {
    pl = Math.round(pl * 64) / 64; pr = Math.round(pr * 64) / 64;
    const k = font + '|' + pl + '|' + pr + '|' + txt; if (textCache[k] !== undefined) return textCache[k];
    const a = cols(draw(txt, font, 8 + pl, 'left')), b = cols(draw(txt, font, -9 + pr, 'right'));
    return (textCache[k] = a[0] < 0 || b[0] < 0 ? null : [a[0] - 8, b[1] - (b[2] - 9), a[3], b[4]]);
  }
  function capPx(font) {
    if (capCache[font] !== undefined) return capCache[font];
    const r = draw('H', font, 8, 'left'), rows = [];
    for (let y = 0; y < r.H; y++) { let m = 0; for (let x = 0; x < r.W; x++) m = Math.max(m, r.D[(y * r.W + x) * 4 + 3]); rows.push(m); }
    const max = Math.max.apply(null, rows);
    return (capCache[font] = rows.filter(function (m) { return m >= INK * max; }).length);
  }
  function metric(fam, wt) { // ascent and descent per px of font size (where the base line lies in a line of text)
    const k = fam + '|' + wt; if (metricCache[k]) return metricCache[k];
    cx.font = wt + ' 100px ' + fam; const m = cx.measureText('H');
    return (metricCache[k] = [m.fontBoundingBoxAscent / 100, m.fontBoundingBoxDescent / 100]);
  }
  // the interface font with its two letter forms (cv05, cv08: css/style.css), for the canvas, which has no font-feature-settings
  // (InterRoomT: with equal-width digits, for fields and the other places with font-variant-numeric: tabular-nums)
  let face = null;
  if (window.FontFace && document.fonts) {
    const f1 = new FontFace('InterRoom', 'url(lib/InterVariable.woff2)', { weight: '100 900', featureSettings: '"cv05", "cv08"' });
    const f2 = new FontFace('InterRoomT', 'url(lib/InterVariable.woff2)', { weight: '100 900', featureSettings: '"cv05", "cv08", "tnum"' });
    face = {};
    Promise.all([f1.load(), f2.load()]).then(function (f) { f.forEach(function (x) { document.fonts.add(x); }); face.ok = true; document.body.classList.add('roomFont'); }, function () { face = null; });
  }
  const canvasFamily = function (cs) {
    return face && face.ok ? cs.fontFamily.replace(/^\s*"?Inter"?\s*(,|$)/, (/tabular/.test(cs.fontVariantNumeric) ? 'InterRoomT' : 'InterRoom') + '$1') : cs.fontFamily;
  };
  // the font size as drawn (body has font-size-adjust), from the width of the digits on a hidden line (the canvas knows no
  // font-size-adjust); h: how high the line of text is
  function usedSize(cs) {
    const k = cs.fontFamily + '|' + cs.fontWeight + '|' + cs.fontSize + '|' + cs.fontSizeAdjust + '|' + cs.fontStyle + '|' + cs.fontVariantNumeric; if (usedCache[k]) return usedCache[k];
    const s = document.createElement('span'); s.textContent = '0123456789';
    s.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;line-height:normal';
    ['fontFamily', 'fontWeight', 'fontSize', 'fontSizeAdjust', 'fontStyle', 'fontFeatureSettings', 'fontVariantNumeric'].forEach(function (p) { s.style[p] = cs[p]; });
    document.body.appendChild(s); const rg = document.createRange(); rg.selectNodeContents(s.firstChild); const q = rg.getBoundingClientRect(); s.remove();
    const size = parseFloat(cs.fontSize), fam = canvasFamily(cs);
    cx.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + size + 'px ' + fam; const w = cx.measureText('0123456789').width;
    return (usedCache[k] = { size: size * q.width / w, h: q.height, fam: fam });
  }

  // the content of a box from left to right (icons, words, a field's value, the menu arrow), in screen px from the box's
  // painted left / top edge, as it will be once the box is on whole pixels
  function items(box, r, d, pl, pt) {
    const out = [];
    const relX = function (x) { return (x - r.left) * d - pl; }, relY = function (y) { return (y - r.top) * d - pt; };
    const word = function (txt, left, right, top, h, cs, kind) { // left, right, top, h: the line box of the text
      const u = usedSize(cs), fm = metric(cs.fontFamily, cs.fontWeight);
      const font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + (u.size * d) + 'px ' + u.fam;
      const it = { t: kind, o: relX(left), e: relX(right), txt: txt, font: font };
      const q = at(it, 0); if (!q) return;
      const base = Math.round(relY(top)) + Math.round(h * d * fm[0] / (fm[0] + fm[1])); // the line's top on whole pixels, then its ascent (measured at 100 / 125 / 150 %)
      out.push(Object.assign(it, { x0: q.x0, x1: q.x1, y0: base - capPx(font), y1: base }));
    };
    const textOf = function (c, cs, kind) { // a text node on one line
      const v = c.textContent, a = v.search(/\S/); if (a < 0) return null;
      const rg = document.createRange(); rg.setStart(c, a); rg.setEnd(c, v.replace(/\s+$/, '').length);
      const rs = Array.from(rg.getClientRects()).filter(function (q) { return q.width > 0; });
      if (!rs.length || rs.some(function (q) { return Math.abs(q.top - rs[0].top) > 1; })) return null; // a word over two lines is not a box of this rule (a name cut with … is one line)
      const right = Math.min(Math.max.apply(null, rs.map(function (q) { return q.right; })), c.parentElement.getBoundingClientRect().right);
      const n = out.length; word(v.trim(), rs[0].left, right, rs[0].top, rs[0].height, cs, kind);
      return out.length > n ? out.pop() : null;
    };
    const walk = function (n, arrow) {
      for (const c of n.childNodes) {
        if (c.nodeType === 3) {
          const cs = getComputedStyle(c.parentElement); if (cs.visibility === 'hidden') continue;
          const it = textOf(c, cs, arrow ? 'arrow' : 'text'); if (it) out.push(it);
          continue;
        }
        if (c.nodeType !== 1) continue;
        const cs = getComputedStyle(c); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        if (c.classList.contains('selLbls')) { // a dropdown's choices in one cell, only the chosen one shown: as wide as the widest
          let shown = null, wide = null;
          Array.from(c.children).forEach(function (sp) {
            const t = Array.from(sp.childNodes).find(function (x) { return x.nodeType === 3; }); if (!t) return;
            const it = textOf(t, getComputedStyle(sp), 'text'); if (!it) return;
            if (!sp.classList.contains('off')) shown = it;
            if (!wide || it.x1 > wide.x1) wide = it;
          });
          if (shown) { shown.wide = wide; shown.x1 = wide.x1; out.push(shown); }
          continue;
        }
        if (c.localName === 'draft-pixel-icon') {
          const svg = c.firstElementChild, ink = inkOfIcon(svg); if (!ink) continue;
          const q = svg.getBoundingClientRect(), xr = relX(q.left - (+c.dataset.ax || 0)), x = Math.round(xr), y = Math.round(relY(q.top)); // (where it is before ui-pixels.js moves it onto whole pixels)
          out.push({ t: arrow ? 'arrow' : 'icon', x0: x + ink[0], x1: x + ink[2], y0: y + ink[1], y1: y + ink[3], xr: xr, ix: ink });
          continue;
        }
        if (c.localName === 'input') { // a field's value: its digits counted as a 0, so the room never changes with the value
          const q = c.getBoundingClientRect(), u = usedSize(cs), lh = parseFloat(cs.lineHeight) || q.height;
          const x0 = q.left + parseFloat(cs.paddingLeft); cx.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + u.size + 'px ' + u.fam;
          word('0', x0, x0 + cx.measureText('0').width, q.top + parseFloat(cs.paddingTop) + (lh - u.h) / 2, u.h, cs, 'value');
          continue;
        }
        walk(c, arrow || c.classList.contains('chev') || (c.classList.contains('kb') && !!c.querySelector('draft-pixel-icon'))); // the field's list button, a submenu's arrow
      }
    };
    if (box.localName === 'input') { // a dialog's field: the value stands at its right end
      const cs = getComputedStyle(box), u = usedSize(cs), x1 = r.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight);
      cx.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + u.size + 'px ' + u.fam;
      word('0', x1 - cx.measureText('0').width, x1, r.top + (r.height - u.h) / 2, u.h, cs, 'text');
      if (out.length) out[0].input = true;
      return out;
    }
    walk(box, false);
    if (box.classList.contains('menuBtn')) { // the menu arrow: a border triangle (8 x 4 CSS px) at the end of the content
      const cs = getComputedStyle(box), a = getComputedStyle(box, '::after'), w = parseFloat(a.borderLeftWidth) + parseFloat(a.borderRightWidth);
      let end = r.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft); // where the content before it ends
      box.childNodes.forEach(function (c) {
        const q = c.nodeType === 3 ? (function () { const rg = document.createRange(); rg.selectNodeContents(c); return rg.getBoundingClientRect(); })() : c.nodeType === 1 ? c.getBoundingClientRect() : null;
        if (q && q.width) end = Math.max(end, q.right);
      });
      const flex = /flex/.test(cs.display), x0 = end + (flex && box.childNodes.length ? parseFloat(cs.columnGap) || 0 : 0) + (parseFloat(a.marginLeft) || 0);
      out.push({ t: 'arrow', x0: relX(x0), x1: relX(x0 + w), after: true });
    }
    out.sort(function (p, q) { return p.x0 - q.x0; });
    return out;
  }

  // a thing moved right by s screen px: its ink edges, and for a word how clear they are (an icon's picture is put on the
  // nearest whole pixels, ui-pixels.js)
  function at(it, s) {
    if (it.xr != null) { const x = Math.round(it.xr + s - 1e-3); return { x0: x + it.ix[0], x1: x + it.ix[2], mL: 1, mR: 1 }; } // an icon: on the nearest whole pixel
    if (it.txt == null) { const n = it.t === 'arrow' && it.after ? s : Math.round(s); return { x0: it.x0 + n, x1: it.x1 + n, mL: 1, mR: 1 }; }
    if (it.wide && it.wide !== it) { const a = at(Object.assign({}, it, { wide: null }), s), b = at(it.wide, s); return a && b && { x0: a.x0, x1: b.x1, mL: a.mL, mR: b.mR }; }
    let o = it.o + s, e = it.e + s;
    if (it.t === 'value') { const c = Math.ceil(o - 1e-3); e += c - o; o = c; } // a field's value starts on the next whole pixel (measured)
    const wl = Math.floor(o + 1e-6), wr = Math.floor(e + 1e-6), ink = textInk(it.txt, it.font, o - wl, e - wr);
    return ink && { x0: wl + ink[0], x1: wr + ink[1], mL: ink[2], mR: ink[3] };
  }
  // the fraction of a pixel (less than half) to move by so that the edges that matter are clear; none if they are already
  const STEPS = [0]; for (let k = 1; k <= 8; k++) { STEPS.push(-k / 16); if (k < 8) STEPS.push(k / 16); }
  function clearest(score) {
    let best = 0, bv = score(0);
    STEPS.forEach(function (s) { const v = score(s); if (v > bv + 0.05) { bv = v; best = s; } });
    return best;
  }
  // what to change: how far the content moves (screen px), the space before the arrow, the box's new width
  function measure(box, d) {
    const r = box.getBoundingClientRect(); if (!r.width || !r.height) return null;
    const cs = getComputedStyle(box), clip = cs.backgroundClip === 'padding-box';
    const pl = clip ? parseFloat(cs.borderLeftWidth) * d : 0, pt = clip ? parseFloat(cs.borderTopWidth) * d : 0;
    const W = Math.round(r.width * d - 2 * pl), H = Math.round(r.height * d - 2 * pt);
    const its = items(box, r, d, pl, pt); if (!its.length) return null;
    let first = its[0]; const last = its[its.length - 1];
    if (first.txt != null) first = its.filter(function (q) { return q.txt != null && Math.abs(q.o - its[0].o) < 1.5 * d; }).reduce(function (a, b) { return a.y0 <= b.y0 ? a : b; }); // the top line of a stack
    if (first.t === 'arrow') return null;
    if (first.input) { // a dialog's field keeps its width: only its right side, by its padding
      const q = { box: box, cs: cs, d: d, W: W, H: H, gap: 0, field: true, shift: 0 };
      const m = -clearest(function (s) { const a = at(first, s); return a ? a.mR : -1; });
      q.dr = m + (Math.min(first.y0, H - first.y1) - (W - at(first, -m).x1));
      return q;
    }
    // a flat thing alone (a line sample, a dash pattern, an arrowhead: at most 0.6 as high as wide) takes, like the menu
    // arrow, the room of the opposite side: it stays centred
    if (its.length === 1 && first.t === 'icon' && first.y1 - first.y0 <= 0.6 * (first.x1 - first.x0)) return null;
    const room = function (it) { return Math.min(it.y0, H - it.y1); };
    const word = function (it) { return it && it.txt != null; };
    // lines of text one over the other at the left edge (a name over its folder) are one thing: from the top of the first
    // to the base line of the last
    const stack = [first].concat(its.filter(function (q) { return q !== first && q.txt != null && first.txt != null && Math.abs(q.o - first.o) < 1.5 * d && q.y0 > first.y1 - 2; }));
    const lastLine = stack[stack.length - 1];
    const field = box.classList.contains('fld') || box.matches(ROWS), arrow = last.t === 'arrow' && its.length > 1;
    let L = stack.length > 1 ? Math.min(first.y0, H - lastLine.y1) : room(first);
    // a button with an icon at one end and a word at the other: both ends the word's room (the larger), so the two sides are
    // the same (his wish, round 130: Lock); a box with data-room-min: at least that many px at each side and before its arrow
    const iconWord = !field && !arrow && its.length > 1 && ((first.t === 'icon' && word(last)) || (word(first) && last.t === 'icon'));
    if (iconWord) L = Math.max(L, room(last));
    if (+box.dataset.roomMin) L = Math.max(L, Math.round(+box.dataset.roomMin * d));
    const end = arrow ? its[its.length - 2] : last; // the thing that ends the content (before the arrow)
    const p = { box: box, cs: cs, d: d, W: W, H: H, gap: 0, field: field, arrow: arrow ? (last.after ? 'after' : 'chev') : null };
    // the left side: the first thing L from the edge, its edges clear
    const dl = clearest(function (s) {
      const q = at(first, s);
      if (its.some(function (it) { return it.xr != null && at(it, s).half; })) return -2; // an icon on a half pixel: not there
      return Math.min(q ? (word(first) ? q.mL : 1) : -1, !field && word(end) ? ((at(end, s) || {}).mR || -1) : 1);
    });
    // an icon first: moved so that its picture starts on a whole pixel exactly (nothing left to round, so the same every time)
    p.shift = first.xr != null ? L - first.ix[0] - first.xr : dl + (L - Math.min.apply(null, stack.map(function (q) { return at(q, dl).x0; })));
    if (field && box.matches(ROWS) && !(cs.justifyContent === 'space-between' && its.length > 1 && last.x0 > W / 2)) { p.dr = 0; return p; } // a row: only its left side, unless a shortcut or an arrow stands at its right end
    if (!field) {
      const e = at(end, p.shift);
      if (arrow) {
        const a = at(last, p.shift);
        p.gap = e.x1 + L - a.x0; // the arrow starts on a whole pixel, L after the thing before it
        p.right = a.x0 + p.gap + (last.x1 - last.x0) + L; // where the box ends (screen px)
      } else p.right = e.x1 + ((its.length === 1 && first.t === 'icon') || iconWord || +box.dataset.roomMin ? L : room(last));
      return p;
    }
    // a field keeps its width: the unit (and the list button) keep their place at the right end; the unit moves left by G
    // when the padding on the right (or the list button's space before it) grows by G
    const R = arrow ? L : room(last);
    if (last.t === 'value' || its.length === 1) { p.dr = 0; return p; } // nothing at its right end (a count, a colour code, a search): only its left side
    if (arrow) {
      p.dr = R - (W - last.x1); // the list button R from the edge
      const m = word(end) ? -clearest(function (s) { const q = at(end, s); return q ? q.mR : -1; }) : 0;
      p.gap = box.matches(ROWS) ? 0 : m + (L - (last.x0 - at(end, -m).x1)); // and L after the unit (a row: the arrow at its end)
    } else {
      const m = word(last) ? -clearest(function (s) { const q = at(last, s); return q ? q.mR : -1; }) : 0;
      p.dr = m + (R - (W - at(last, -m).x1));
    }
    return p;
  }
  const px = function (n) { return (Math.round(n * 1e4) / 1e4) + 'px'; };
  // sets the styles; true when something changed
  function set(el, props) {
    let ch = false;
    Object.keys(props).forEach(function (k) {
      const v = el.style.getPropertyValue(k).trim(), a = parseFloat(v), b = parseFloat(props[k]);
      if (v === props[k] || (/px$/.test(v) && /px$/.test(props[k]) && Math.abs(a - b) < 1e-3)) return; // (the browser keeps 6 digits)
      el.style.setProperty(k, props[k]); ch = true;
    });
    return ch;
  }
  function write(p) {
    const b = p.box, d = p.d, cs = p.cs;
    let ch;
    if (p.field) { // a field keeps its width (docs/design/fields.md): its letter and its unit move instead
      if (Math.abs(p.shift) < 0.01 && Math.abs(p.dr) < 0.01 && Math.abs(p.gap) < 0.01) return false; // already so
      ch = set(b, { 'padding-left': px(parseFloat(cs.paddingLeft) + p.shift / d), 'padding-right': px(parseFloat(cs.paddingRight) + p.dr / d) });
      if (p.gap) { const c = b.querySelector('.chev'); if (c) ch = set(c, { 'margin-left': px((parseFloat(getComputedStyle(c).marginLeft) || 0) + p.gap / d) }) || ch; }
    } else {
      let W = Math.round(p.right), extra = 0;
      if (W < p.H) { extra = p.H - W; W = p.H; } // never narrower than high: the rest on both sides, an odd pixel on the right
      if (W < (p.minW || 0)) { extra += p.minW - W; W = p.minW; } // a group: as wide as its widest, the rest on both sides too
      const pad = cs.backgroundClip === 'padding-box' ? parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth) : 0;
      const props = { 'box-sizing': 'border-box', 'min-width': '0px', 'justify-content': 'flex-start', 'text-align': 'left', 'padding-right': '0px',
        'padding-left': px(parseFloat(cs.paddingLeft) + (p.shift + Math.floor(extra / 2)) / d), width: px(W / d + pad) };
      if (p.arrow === 'after') props['--ag'] = px((parseFloat(getComputedStyle(b, '::after').marginLeft) || 0) + p.gap / d);
      ch = set(b, props);
    }
    if (ch) { b.dataset.room = '1'; p.changed = true; }
    return ch;
  }
  // a box whose content, classes and own sizes are as when it was last worked out is left alone (the bars are refreshed often)
  const seen = new WeakMap();
  const sig = function (b, d) { return d + '|' + b.getClientRects().length + '|' + b.className + '|' + b.innerHTML + '|' + b.style.cssText.replace(/(^|;)\s*(position|left|top):[^;]*/g, ''); };
  U.evenRoom = function (d) {
    if (face && !face.ok) return; // until the canvas has the interface font (then body gets roomFont, which snaps again)
    const all = Array.from(document.querySelectorAll(ROOM_SEL)).filter(function (b) { return !b.closest(SKIP); });
    let boxes = all.filter(function (b) { return seen.get(b) !== sig(b, d); });
    const groups = new Set(boxes.map(function (b) { return b.dataset.roomGroup; }).filter(Boolean));
    if (groups.size) boxes = all.filter(function (b) { return boxes.indexOf(b) >= 0 || groups.has(b.dataset.roomGroup); }); // a group is worked out together
    const plan = boxes.map(function (b) { return measure(b, d) || { box: b }; });
    groups.forEach(function (g) { // the widest member's width (never narrower than high) for all
      const ps = plan.filter(function (p) { return p.cs && !p.field && p.box.dataset.roomGroup === g; });
      const w = Math.max.apply(null, ps.map(function (p) { return Math.max(Math.round(p.right), p.H); }));
      ps.forEach(function (p) { p.minW = w; });
    });
    plan.forEach(function (p) { if (!p.cs || !write(p)) seen.set(p.box, sig(p.box, d)); }); // a box that changed is looked at again next time
    if (plan.some(function (p) { return p.changed; })) requestAnimationFrame(function () { document.body.classList.toggle('roomAgain'); }); // (snaps again)
  };
  U.evenRoom.measure = measure; U.evenRoom.items = items; // for the tests
})();
