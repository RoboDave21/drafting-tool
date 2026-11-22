'use strict';
/*
 * ui-pixels.js - sharp at every scaling (docs/design/guidelines.md): boxes, icons and colour squares on whole screen
 * pixels (placeOnPixels), icons drawn again in screen pixels (pixelIcon), the toolbar height (fitToolbar), every pill
 * evenly in its track (evenPills); snapIcons runs after every change of the bars or a menu.
 */
(function () {
  const DT = window.DT, U = DT.uiShared;
  // from the ui files before this one
  const $ = U.$, toolbar = U.toolbar;

  // the space between the groups of the style bar is the gap of the bar (round 27d), so a wrapped row starts without it
  // (until round 27c ui.js marked the first group of each row, rowStart, to hide its line and padding)

  // Icons on whole screen pixels (round 26c, his report: blurry icons). Text widths put many buttons at half pixels,
  // which would smear the 1 px lines of their icons over two pixels; each icon is moved by the fraction (less than a
  // pixel, the buttons stay where they are). Worked out again after every change of the bars or a menu.
  const statusbar = $('statusbar'), stage = $('stage');
  let snapQueued = false;
  // Round 47 (his report: text in the fields and buttons not in the middle): the fields, buttons, switch options, group
  // words and menu labels themselves too. At 125 % (and 150 % for odd CSS positions) a box edge and the text inside it are
  // rounded to screen pixels separately, so the text landed up to 1 screen px off; on whole screen pixels the box and its
  // text are rounded together. Boxes first (outer, then the size button inside a field), then the icons and colour squares
  // inside them. Also the round 37g fix of the 1/64 px jitter: the move the browser really made is read back (data-ax /
  // data-ay), a box already within 0.02 screen px of a whole pixel is left alone, and the move is asked a little away from
  // zero (the browser places in 1/64 px steps and rounds towards zero).
  const BOX_SEL = '#topbar > button, #topbar > .fld, #stylebar .seg, #stylebar button, #stylebar .fld, #stylebar .grp > label, .pop.open .seg, .pop.open button, .pop.open .fld, .pop.open .plbl, dialog[open] .seg, dialog[open] button, dialog[open] .fld'; // round 52: the switch tracks too (their options inside them come second)
  const SQUARE_SEL = '#stylebar .sw > *, .pop.open .sw > *', ICON_SEL = '#topbar svg, #stylebar svg, #toolbar svg, .pop.open svg';
  // an icon's drawing box in CSS px (its viewBox may be in screen px: the icons drawn for each scaling), kept once it is shown
  // An icon drawn by the icon rule (data-px, its viewBox in screen px): the box of the pixels it inks, each part widened by
  // half its line and taken out to the whole pixels it really darkens (its outline alone put the callout 1 px off the middle
  // at 150 %)
  function inkBox(g) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    g.querySelectorAll('path, circle, ellipse, rect, line, polyline, polygon').forEach(function (e) {
      const r = e.getBBox(), cs = getComputedStyle(e), h = cs.stroke && cs.stroke !== 'none' ? parseFloat(cs.strokeWidth) / 2 : 0;
      let tx = 0, ty = 0; // the moves of every group between the part and the svg (a margin's translate round a group of dots)
      for (let p = e.parentNode; p && p !== g; p = p.parentNode) { const t = p.transform && p.transform.baseVal.consolidate(); if (t) { tx += t.matrix.e; ty += t.matrix.f; } }
      x0 = Math.min(x0, r.x - h + tx); y0 = Math.min(y0, r.y - h + ty); x1 = Math.max(x1, r.x + r.width + h + tx); y1 = Math.max(y1, r.y + r.height + h + ty);
    });
    if (!(x1 > x0)) return g.getBBox();
    x0 = Math.floor(x0 + 0.1); y0 = Math.floor(y0 + 0.1); x1 = Math.ceil(x1 - 0.1); y1 = Math.ceil(y1 - 0.1); // a pixel the line covers less than a tenth of does not count
    return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
  }
  function cssBox(g) {
    const b = g.dataset.px ? inkBox(g) : g.getBBox(), vb = g.viewBox.baseVal, k = vb && vb.width ? g.width.baseVal.value / vb.width : 1;
    const r = { x: b.x * k, y: b.y * k, width: b.width * k, height: b.height * k };
    if (r.width || r.height) g._bb = r;
    return r;
  }
  function placeOnPixels(list, dpr) {
    const plan = [];
    list.forEach(function (g) {
      if (g.classList.contains('picked')) return; // a colour square while it pops (its scale would be measured)
      const r = g.getBoundingClientRect();
      if (!r.width && !r.height) return; // not shown
      const ax = +g.dataset.ax || 0, ay = +g.dataset.ay || 0;
      const fx = r.left * dpr - Math.round(r.left * dpr), fy = r.top * dpr - Math.round(r.top * dpr);
      const icon = g.nodeName === 'svg' && g.parentElement && g.parentElement.matches('button, .fld .k');
      if (!icon && Math.abs(fx) < 0.02 && Math.abs(fy) < 0.02) return;
      const bx = r.left - ax, by = r.top - ay;
      let wx = Math.abs(fx) < 0.02 ? ax : Math.round(bx * dpr) / dpr - bx, wy = Math.abs(fy) < 0.02 ? ay : Math.round(by * dpr) / dpr - by;
      // an icon in a button (round 52): its drawing (getBBox, not its square) centred in the button on whole screen pixels,
      // up and down always, left and right when the icon is all the button shows; a drawing that sits low or high in its
      // grid (the pipe 2 px low) moves by whole screen pixels, at most 4 px.
      // (Round 47 only chose between the two whole pixels next to it.)
      if (icon) {
        const pe = g.parentElement, p = pe.getBoundingClientRect(), bb = g._bb || cssBox(g), vb = g.viewBox.baseVal || { x: 0, y: 0 };
        const col = getComputedStyle(pe).flexDirection === 'column', alone = !pe.textContent.trim() && pe.children.length === 1;
        const place = function (b, w, ink, mid) {
          const t = Math.round((mid - ink) * dpr) / dpr - b;
          return Math.abs(t) <= 4 ? t : w;
        };
        // in a picture tile (column: the icon over its word) the drawing is centred in its own square instead
        if (bb.width && (alone || col)) wx = place(bx, wx, bb.x - vb.x + bb.width / 2, col ? bx + r.width / 2 : p.left + p.width / 2);
        else if (Math.abs(fx) >= 0.02) wx = Math.round(bx * dpr) / dpr - bx;
        if (bb.height) wy = place(by, wy, bb.y - vb.y + bb.height / 2, col ? by + r.height / 2 : p.top + p.height / 2);
        else if (Math.abs(fy) >= 0.02) wy = Math.round(by * dpr) / dpr - by;
        if (Math.abs(wx - ax) < 0.02 / dpr && Math.abs(wy - ay) < 0.02 / dpr) return; // already there
      }
      plan.push([g, bx, by, wx, wy]);
    });
    const away = function (w) { return (w + Math.sign(w) * 0.3 / 64 / dpr).toFixed(5) + 'px'; };
    plan.forEach(function (p) { // a transform would be drawn blurred
      p[0].style.position = 'relative'; p[0].style.left = away(p[3]); p[0].style.top = away(p[4]);
    });
    plan.forEach(function (p) {
      const r = p[0].getBoundingClientRect();
      p[0].dataset.ax = r.left - p[1]; p[0].dataset.ay = r.top - p[2];
    });
  }
  // Icons drawn in screen pixels (round 52, his wish: every icon sharp at 100 / 125 / 150 %). The icons are drawn on a
  // grid of CSS pixels with 1 px lines; at 125 / 150 % a CSS px is 1.25 / 1.5 screen px, so the lines smeared over two
  // pixels. pixelIcon draws each icon again in screen pixels: every coordinate goes through a map per axis that puts the
  // middle of a line (x.5 on the grid) on the middle of a screen pixel and an edge of a filled part (whole numbers) on the
  // edge of a screen pixel, symmetric about the middle of the icon (so a symmetric icon stays symmetric), and in between
  // in proportion (slanted lines, curves); lines are 1 screen px wide (his choice for 150 %: 1 px, crisp and light; 2 px
  // looked bold). At 100 % nothing changes (the grid already is the screen's pixels). The original drawing is kept
  // (_src), so a change of the scaling draws it again from there.
  const axisMap = function (size, d) { return U.pxKit.axisMap(size, d); }; // grid units -> screen px (ui-icons-px.js)
  function mapPath(dd, fx, fy, d) {
    const tok = dd.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) || [], out = [];
    let i = 0, cmd = '', x = 0, y = 0, sx = 0, sy = 0;
    const num = function () { return parseFloat(tok[i++]); }, isNum = function () { return i < tok.length && !/[a-zA-Z]/.test(tok[i]); };
    const P = function (X, Y) { return +fx(X).toFixed(3) + ' ' + +fy(Y).toFixed(3); };
    while (i < tok.length) {
      if (/[a-zA-Z]/.test(tok[i])) cmd = tok[i++];
      const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase();
      if (C === 'Z') { out.push('Z'); x = sx; y = sy; continue; }
      do {
        if (C === 'M' || C === 'L' || C === 'T') {
          let X = num(), Y = num(); if (rel) { X += x; Y += y; }
          out.push(C + P(X, Y)); x = X; y = Y;
          if (C === 'M') { sx = x; sy = y; cmd = rel ? 'l' : 'L'; }
        } else if (C === 'H') { let X = num(); if (rel) X += x; out.push('L' + P(X, y)); x = X; }
        else if (C === 'V') { let Y = num(); if (rel) Y += y; out.push('L' + P(x, Y)); y = Y; }
        else if (C === 'C' || C === 'S' || C === 'Q') {
          const n = C === 'C' ? 3 : 2, a = [];
          for (let k = 0; k < n; k++) { let X = num(), Y = num(); if (rel) { X += x; Y += y; } a.push(P(X, Y)); if (k === n - 1) { x = X; y = Y; } }
          out.push(C + a.join(' '));
        } else if (C === 'A') {
          const rx = num(), ry = num(), rot = num(), la = num(), sw = num(); let X = num(), Y = num(); if (rel) { X += x; Y += y; }
          // round 52b: the radius grows with the ends (they move to whole pixels), so a half circle stays a half circle
          // (with rx * d the ends of the array panel's turn arrow came out wider than its circle: a flat arc, 2 px low)
          const ch = Math.hypot(X - x, Y - y), mc = Math.hypot(fx(X) - fx(x), fy(Y) - fy(y)), k = ch > 0.01 ? mc / ch : d;
          out.push('A' + +(rx * k).toFixed(3) + ' ' + +(ry * k).toFixed(3) + ' ' + rot + ' ' + la + ' ' + sw + ' ' + P(X, Y)); x = X; y = Y;
        } else i++;
      } while (isNum());
    }
    return out.join('');
  }
  // Round 87b (found measuring his report on the Width samples): a straight dashed line (one horizontal or vertical piece,
  // butt ends, dash and gap) with its dash and gap rounded on their own did not fill its length evenly at 125 / 150 %: the
  // Style switch's dotted sample ended with a gap on one side (3 screen px off its middle). Dash and gap are chosen again in
  // whole screen pixels, as near the drawn ones as possible, so the line starts and ends with a dash.
  function fitDashes(e, da) { // da: the drawn dash and gap in screen px (not rounded)
    const m = /^M([\d.-]+) ([\d.-]+)L([\d.-]+) ([\d.-]+)$/.exec(e.getAttribute('d') || '');
    if (!m || da.length !== 2 || (e.getAttribute('stroke-linecap') || e.closest('svg').getAttribute('stroke-linecap')) !== 'butt') return;
    const x0 = +m[1], y0 = +m[2], x1 = +m[3], y1 = +m[4];
    if (x0 !== x1 && y0 !== y1) return;
    const L = Math.round(Math.abs(x1 - x0) + Math.abs(y1 - y0));
    let best = null;
    for (let k = 2; k <= 40; k++) for (let b = Math.max(1, Math.floor(da[1]) - 1); b <= Math.ceil(da[1]) + 1; b++) {
      const a = (L - (k - 1) * b) / k;
      if (a < 1 || a !== Math.round(a)) continue;
      const cost = Math.abs(a - da[0]) + Math.abs(b - da[1]);
      if (!best || cost < best[0]) best = [cost, a, b];
    }
    if (best) e.setAttribute('stroke-dasharray', best[1] + ' ' + best[2]);
  }
  function pixelIcon(g, d) {
    if (g.dataset.px && U.drawPx) { U.drawPx(g, d); return; } // drawn by the icon rule for each scaling (ui-icons-px.js)
    if (g._src == null) { // first time: keep the original drawing
      if (!g.getAttribute('viewBox')) { g._hd = d; return; }
      g._src = g.innerHTML; g._vb = g.getAttribute('viewBox'); g._sw = g.getAttribute('stroke-width');
    } else { g.innerHTML = g._src; g.setAttribute('viewBox', g._vb); if (g._sw != null) g.setAttribute('stroke-width', g._sw); }
    g._hd = d; g._bb = null;
    const vb = g._vb.split(/[\s,]+/).map(Number), w = parseFloat(g.getAttribute('width')), h = parseFloat(g.getAttribute('height'));
    // 100 %, 200 % and every whole scaling (the drawing enlarged by whole pixels: exact, its lines as thick as the icon rule's,
    // round 121), or an icon that is scaled anyway
    if (d === Math.round(d) || !(w === vb[2] && h === vb[3])) return;
    const mx = axisMap(vb[2], d), my = axisMap(vb[3], d);
    const fx = function (u) { return mx(u - vb[0]); }, fy = function (u) { return my(u - vb[1]); };
    g.setAttribute('viewBox', '0 0 ' + vb[2] * d + ' ' + vb[3] * d);
    if (g._sw != null) g.setAttribute('stroke-width', '1');
    g.querySelectorAll('path, rect, circle, ellipse, line, polyline, polygon').forEach(function (e) {
      const a = function (n) { return parseFloat(e.getAttribute(n)) || 0; };
      const sw = e.getAttribute('stroke-width'); if (sw) e.setAttribute('stroke-width', Math.max(1, Math.floor(parseFloat(sw) * d + 0.01)));
      const da = e.getAttribute('stroke-dasharray'); if (da) e.setAttribute('stroke-dasharray', da.split(/[\s,]+/).map(function (v) { return Math.max(1, Math.round(parseFloat(v) * d)); }).join(' '));
      const n = e.nodeName;
      if (n === 'path') { e.setAttribute('d', mapPath(e.getAttribute('d'), fx, fy, d)); if (da) fitDashes(e, da.split(/[\s,]+/).map(function (v) { return parseFloat(v) * d; })); }
      // round 121: a filled part whose straight edge lies on a half number (drawn so at 100 %) moved by data-fx screen px, so the
      // edge lies on a pixel edge at this scaling (the Edit points pointer: without it a pale column beside its upright side)
      if (e.hasAttribute('data-fx')) e.setAttribute('transform', 'translate(' + e.getAttribute('data-fx') + ' 0)');
      else if (n === 'rect') {
        const x0 = fx(a('x')), x1 = fx(a('x') + a('width')), y0 = fy(a('y')), y1 = fy(a('y') + a('height'));
        e.setAttribute('x', x0); e.setAttribute('y', y0); e.setAttribute('width', x1 - x0); e.setAttribute('height', y1 - y0);
        if (e.hasAttribute('rx')) e.setAttribute('rx', a('rx') * d); if (e.hasAttribute('ry')) e.setAttribute('ry', a('ry') * d);
      } else if (n === 'circle' || n === 'ellipse') {
        const rx = n === 'circle' ? a('r') : a('rx'), ry = n === 'circle' ? a('r') : a('ry');
        const x0 = fx(a('cx') - rx), x1 = fx(a('cx') + rx), y0 = fy(a('cy') - ry), y1 = fy(a('cy') + ry);
        e.setAttribute('cx', (x0 + x1) / 2); e.setAttribute('cy', (y0 + y1) / 2);
        if (n === 'circle') e.setAttribute('r', Math.min(x1 - x0, y1 - y0) / 2); else { e.setAttribute('rx', (x1 - x0) / 2); e.setAttribute('ry', (y1 - y0) / 2); }
      } else if (n === 'line') { e.setAttribute('x1', fx(a('x1'))); e.setAttribute('x2', fx(a('x2'))); e.setAttribute('y1', fy(a('y1'))); e.setAttribute('y2', fy(a('y2'))); }
      else {
        const p = (e.getAttribute('points') || '').trim().split(/[\s,]+/).map(Number), o = [];
        for (let k = 0; k + 1 < p.length; k += 2) o.push(+fx(p[k]).toFixed(3) + ',' + +fy(p[k + 1]).toFixed(3));
        e.setAttribute('points', o.join(' '));
      }
    });
    const bb = g.getBBox(); g._bb = { x: bb.x / d, y: bb.y / d, width: bb.width / d, height: bb.height / d }; // in CSS px for placeOnPixels
  }
  // Round 52: the left toolbar's buttons as high as fits (at most 36 px), in whole screen pixels, with as many free pixels
  // above the 20 px icon as below it. They used to shrink by the browser to fractions of a pixel (30.8 px), so no icon
  // could sit exactly in the middle.
  function fitToolbar(d) {
    const bs = Array.from(toolbar.children).filter(function (e) { return e.offsetParent !== null; });
    const n = bs.filter(function (e) { return e.nodeName === 'BUTTON'; }).length;
    if (!n) return;
    const cs = getComputedStyle(toolbar), gap = parseFloat(cs.rowGap) || 0;
    let fixed = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + gap * (bs.length - 1);
    bs.forEach(function (e) { if (e.nodeName === 'HR') { const m = getComputedStyle(e); fixed += e.getBoundingClientRect().height + parseFloat(m.marginTop) + parseFloat(m.marginBottom); } });
    const icon = Math.round(20 * d);
    let px = Math.floor(Math.min(36, (toolbar.parentElement.clientHeight - fixed) / n) * d + 0.001);
    if ((px - icon) % 2) px--;
    px = Math.max(px, icon + 2);
    const v = px / d + 'px';
    if (toolbar.style.getPropertyValue('--tbh') !== v) toolbar.style.setProperty('--tbh', v);
  }
  // Round 52b (his report: in the conveyor panel the Both pill sat closer to the right edge of its track than to the top
  // and bottom, the 1500 pill farther; the triangle panel the same). The options of a switch track had sizes in fractions
  // of a screen pixel (equal shares of the track, the words' widths, the picture tiles' heights), and snapping each one's
  // left / top edge to a whole pixel moved its other edge off, so the last pill of a row (and the lower row of a grid)
  // came out a pixel too close to or too far from the track's edge. Now every option of every shown track gets a width
  // and a height of whole screen pixels, and together they fill the track exactly (a grid: whole-pixel columns and rows
  // between its --g2 padding and gaps), and the track itself is whole screen pixels wide: the grey from the track's edge
  // to the pills is the same on all four sides and between the pills, at every scaling. The pills change by less than a screen pixel; a row that does not fill its track
  // on purpose keeps its length. Back to the natural sizes first, each time (a word or the panel's width may change).
  const TRACK_SEL = '#stylebar .seg, .pop.open .seg, dialog[open] .seg';
  function evenPills(d) {
    const tracks = Array.from(document.querySelectorAll(TRACK_SEL));
    tracks.forEach(function (t) { // 1. back to the natural layout
      if (t.dataset.pg != null) { t.style.gridTemplateColumns = t.style.gridTemplateRows = ''; delete t.dataset.pg; }
      if (t.dataset.pt != null) { t.style.width = t.style.flex = ''; delete t.dataset.pt; }
      Array.from(t.children).forEach(function (o) {
        if (o.dataset.pw != null) { o.style.width = o.style.height = o.style.flex = o.style.minWidth = o.style.minHeight = ''; delete o.dataset.pw; }
        if (o.dataset.ax != null) { o.style.position = o.style.left = o.style.top = ''; delete o.dataset.ax; delete o.dataset.ay; }
      });
    });
    const plan = tracks.map(function (t) { // 2. measure (all at once: one layout)
      const tr = t.getBoundingClientRect(); if (!tr.width || !tr.height) return null;
      const opts = Array.from(t.children).filter(function (o) { return o.nodeName === 'BUTTON' && o.getBoundingClientRect().width > 0; });
      if (!opts.length) return null;
      const cs = getComputedStyle(t);
      return { t: t, tr: tr, cs: cs, grid: cs.display === 'grid' || cs.display === 'inline-grid', opts: opts, rs: opts.map(function (o) { return o.getBoundingClientRect(); }) };
    }).filter(Boolean);
    const R = function (v) { return Math.round(v * d); };
    // edges (CSS px from the track's left / top) -> sizes of whole screen pixels between them, from a to b (screen px)
    const share = function (edges, a, b) {
      const e0 = edges[0], e1 = edges[edges.length - 1], k = e1 > e0 ? (b - a) / (e1 - e0) : 1, out = [];
      let prev = a;
      for (let i = 1; i < edges.length; i++) { const e = i === edges.length - 1 ? b : Math.round(a + (edges[i] - e0) * k); out.push(e - prev); prev = e; }
      return out;
    };
    const px = function (n) { return (n / d).toFixed(5) + 'px'; };
    plan.forEach(function (p) { // 3. write
      const t = p.t, tr = p.tr, cs = p.cs, W = Math.floor(tr.width * d + 0.01);
      // the track itself a whole number of screen pixels wide (a stretched track can end on half a pixel: the array panel's)
      if (tr.width * d - W > 0.01) { t.style.width = px(W); t.style.flex = '0 0 auto'; t.dataset.pt = '1'; } // (a track that grows in a row, the colour picker's Hex / RGB / OKLCH, keeps that width)
      if (p.grid) {
        const pl = R(parseFloat(cs.paddingLeft) || 0), pr = R(parseFloat(cs.paddingRight) || 0), pt = R(parseFloat(cs.paddingTop) || 0);
        const gx = R(parseFloat(cs.columnGap) || 0), gy = R(parseFloat(cs.rowGap) || 0);
        const cols = cs.gridTemplateColumns.split(' ').map(parseFloat), rows = cs.gridTemplateRows.split(' ').map(parseFloat);
        if (cols.some(isNaN) || rows.some(isNaN)) return;
        const inner = W - pl - pr - gx * (cols.length - 1), sum = cols.reduce(function (a, b) { return a + b; }, 0);
        const ce = [0]; cols.forEach(function (c) { ce.push(ce[ce.length - 1] + c); });
        const w = share(ce, 0, Math.abs(sum * d + pl + pr + gx * (cols.length - 1) - W) <= 4 * d ? inner : R(sum)); // fills the track (or keeps its length)
        const h = rows.map(function (r) { return R(r); });
        t.style.gridTemplateColumns = w.map(px).join(' '); t.style.gridTemplateRows = h.map(px).join(' '); t.dataset.pg = '1';
        return;
      }
      // a flex track: one row of options, from the first option's left to as far from the right edge (it fills the track),
      // or its own length (it does not)
      const x0 = p.rs[0].left - tr.left, x1 = p.rs[p.rs.length - 1].right - tr.left;
      const a = R(x0), b = Math.abs(x1 - (tr.width - x0)) <= 4 ? W - a : R(x1);
      const edges = [x0]; p.rs.forEach(function (r) { edges.push(r.right - tr.left); });
      const w = share(edges, a, b);
      p.opts.forEach(function (o, i) {
        const hh = R(p.rs[i].height);
        o.style.flex = '0 0 auto'; o.style.minWidth = '0'; o.style.minHeight = '0'; o.style.width = px(w[i]); o.style.height = px(hh); o.dataset.pw = '1';
      });
    });
  }
  function snapIcons() {
    snapQueued = false;
    DT.motion.still(snapNow); // round 87: a menu that is rising is measured at its place at rest
    snapObs.takeRecords(); // round 47: its own moves do not queue it again
  }
  function snapNow() {
    const dpr = window.devicePixelRatio || 1;
    fitToolbar(dpr);
    evenPills(dpr);
    document.querySelectorAll(ICON_SEL + ', .pop.open svg, dialog[open] svg').forEach(function (g) { if (g._hd !== dpr) pixelIcon(g, dpr); });
    const boxes = Array.from(document.querySelectorAll(BOX_SEL)).filter(function (g) {
      return !g.closest('.sw') && (g.dataset.ax != null || getComputedStyle(g).position === 'static');
    });
    const inBox = function (g) { return !!(g.parentElement && g.parentElement.closest(BOX_SEL)); };
    placeOnPixels(boxes.filter(function (g) { return !inBox(g); }), dpr);
    placeOnPixels(boxes.filter(inBox), dpr); // the size button inside the text height field
    // round 45: the colour squares and the wheel too (the rows started at fractions of a pixel: soft, uneven edges)
    placeOnPixels(Array.from(document.querySelectorAll(SQUARE_SEL)), dpr);
    placeOnPixels(Array.from(document.querySelectorAll(ICON_SEL)), dpr); // after the squares: the none sign inside one
  }
  function queueSnap() { if (!snapQueued) { snapQueued = true; requestAnimationFrame(snapIcons); } }
  const snapObs = new MutationObserver(function (recs) { // not for the status bar and the canvas (they change with every mouse move) nor for the icons' own move
    if (recs.some(function (r) { return !statusbar.contains(r.target) && !stage.contains(r.target) && r.target.nodeName !== 'svg'; })) queueSnap();
  });
  snapObs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'open'] }); // round 52: 'open' for the dialogs
  window.addEventListener('resize', queueSnap);
  window.addEventListener('dt-scale', queueSnap); // round 52: another screen scaling (index.html)
  if (document.fonts) document.fonts.ready.then(queueSnap); // the interface font (round 27e) changes the text widths once loaded
  queueSnap();
})();
