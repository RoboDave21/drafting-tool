'use strict';
/*
 * ui-pixels.js - sharp at every scaling (docs/design/guidelines.md): boxes, icons and colour squares on whole screen
 * pixels (placeOnPixels; an icon's picture, drawn for the scaling by js/drafting-icons.js, centred), the toolbar height (fitToolbar), every pill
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
  const BOX_SEL = '#topbar > button, #topbar > .fld, #toolbar > button, #stylebar .seg, #stylebar button, #stylebar .fld, #stylebar .grp > label, .pop.open .seg, .pop.open button, .pop.open .fld, .pop.open .plbl, dialog[open] .seg, dialog[open] button, dialog[open] .fld'; // round 52: the switch tracks too (their options inside them come second)
  const SQUARE_SEL = '#stylebar .sw > *, .pop.open .sw > *', ICON_SEL = '#tabbar:not(.dragging) .tab > draft-pixel-icon, #topbar draft-pixel-icon, #stylebar draft-pixel-icon, #toolbar draft-pixel-icon, .pop.open draft-pixel-icon, dialog[open] draft-pixel-icon'; // round 129c: the windows' icons too (their fields and buttons are sized by ui-room.js after help.js placed them)
  function placeOnPixels(list, dpr) {
    const plan = [];
    list.forEach(function (g) {
      if (g.classList.contains('picked')) return; // a colour square while it pops (its scale would be measured)
      const r = rectOf(g);
      if (!r.width && !r.height) return; // not shown
      const ax = +g.dataset.ax || 0, ay = +g.dataset.ay || 0;
      const fx = r.left * dpr - Math.round(r.left * dpr), fy = r.top * dpr - Math.round(r.top * dpr);
      const icon = g.localName === 'draft-pixel-icon' && g.parentElement && g.parentElement.matches('button, .fld .k, #tabbar .tab'); // round 141: the presented tab's icon, in the middle of the tab's height
      if (!icon && Math.abs(fx) < 0.02 && Math.abs(fy) < 0.02) return;
      const bx = r.left - ax, by = r.top - ay;
      let wx = Math.abs(fx) < 0.02 ? ax : Math.round(bx * dpr) / dpr - bx, wy = Math.abs(fy) < 0.02 ? ay : Math.round(by * dpr) / dpr - by;
      // an icon in a button (round 52): its picture (N x N screen px, js/drafting-icons.js) centred in the button on whole
      // screen pixels, up and down always, left and right when the icon is all the button shows (at most 4 px from where it
      // is); in a picture tile (column: the icon over its word) on the whole pixels nearest to where it is
      if (icon) {
        const pe = g.parentElement, p = pe.getBoundingClientRect();
        const col = getComputedStyle(pe).flexDirection === 'column', alone = !pe.textContent.trim() && pe.children.length === 1 && !pe.dataset.room; // round 129: a box sized by ui-room.js keeps its icon where its rule put it
        const place = function (b, w, half, mid) {
          const t = Math.round((mid - half) * dpr) / dpr - b;
          return Math.abs(t) <= 4 ? t : w;
        };
        if (alone && !col) wx = place(bx, wx, r.width / 2, p.left + p.width / 2);
        else if (Math.abs(fx) >= 0.02) wx = Math.round(bx * dpr) / dpr - bx;
        if (!col) wy = place(by, wy, r.height / 2, p.top + p.height / 2);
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
      const r = rectOf(p[0]);
      p[0].dataset.ax = r.left - p[1]; p[0].dataset.ay = r.top - p[2];
    });
  }
  // an icon is placed by its picture (its svg, centred in its square by js/drafting-icons.js), every other box by itself
  function rectOf(g) { return (g.localName === 'draft-pixel-icon' && g.firstElementChild || g).getBoundingClientRect(); }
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
    U.evenRoom(dpr); // round 129: every box sized around its content (ui-room.js)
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
    if (recs.some(function (r) { return !statusbar.contains(r.target) && !stage.contains(r.target) && r.target.nodeName !== 'svg' && r.target.localName !== 'draft-pixel-icon'; })) queueSnap();
  });
  snapObs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'open'] }); // round 52: 'open' for the dialogs
  window.addEventListener('resize', queueSnap);
  window.addEventListener('dt-scale', queueSnap); // round 52: another screen scaling (index.html)
  window.addEventListener('draft-icons-scalechange', queueSnap); // the icons drawn again for it (js/drafting-icons.js)
  if (document.fonts) document.fonts.ready.then(queueSnap); // the interface font (round 27e) changes the text widths once loaded
  queueSnap();
})();
