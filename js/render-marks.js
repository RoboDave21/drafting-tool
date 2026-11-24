'use strict';
/*
 * render-marks.js - the marks on the screen, never exported: the handles (DT.handles, DT.multiHandles, DT.drawBar,
 * DT.drawSquare), the lock mark, the selection, the grid, the axes, construction lines, snap points and snap marks, the
 * export frame and the overlay (marquee, sizes at the mouse, measuring, guides). Moved unchanged out of render.js
 * (round 98); loads after render-shapes.js, before snap.js.
 */
(function () {
  const DT = window.DT;
  const canvas = DT.canvas;
  const R = DT.renderShared, UI_FONT = R.UI_FONT; // render.js (round 98)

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
      if (G.form === 'click') { out.push({ id: 'p1', x: a.x, y: a.y }); return out; } // round 122: one piece; round 122d: a dot on its point moves it whole (snapping)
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

  // Snap points (round 23): a cross in a small circle with a white edge so it shows on plans and shapes, and its name
  // beside it; selected ones blue. Only on the screen, above the shapes. Round 144: sized in the drawing (DT.snapLook,
  // core-geom.js): the ring r, its arms a third of r beyond it, the lines 1.5 px at the old size (16 px tall) and in step
  // with it, at least 1 px; a small mark is a dot at least DT.SNAP_DOT px across.
  function snapMark(c, p, col, L) {
    const r = L.r;
    if (L.dot) { // a whole number of screen pixels across, centred on them (an even size on a pixel corner, an odd on a pixel's middle)
      const d = window.devicePixelRatio || 1, D = Math.max(2, Math.round(2 * r * d)), k = D % 2 ? 0.5 : 0;
      const x = (Math.round(p.x * d - k) + k) / d, y = (Math.round(p.y * d - k) + k) / d, rr = D / d / 2;
      if (D <= 3) { // so small a round dot would only be pale pixels: whole pixels, full colour, a faint white pixel around
        c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(x - rr - 1 / d, y - rr - 1 / d, 2 * rr + 2 / d, 2 * rr + 2 / d);
        c.fillStyle = col; c.fillRect(x - rr, y - rr, 2 * rr, 2 * rr);
        return;
      }
      c.beginPath(); c.arc(x, y, rr + 0.5, 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,.9)'; c.fill(); // a half-pixel white edge
      c.beginPath(); c.arc(x, y, rr, 0, Math.PI * 2); c.fillStyle = col; c.fill();
      return;
    }
    const a = (r * 4) / 3, lw = Math.max(1, (L.h * 1.5) / 16);
    const path = function () { c.beginPath(); c.arc(p.x, p.y, r, 0, Math.PI * 2); c.moveTo(p.x - a, p.y); c.lineTo(p.x + a, p.y); c.moveTo(p.x, p.y - a); c.lineTo(p.x, p.y + a); };
    c.lineWidth = (lw * 7) / 3; c.strokeStyle = 'rgba(255,255,255,.9)'; path(); c.stroke();
    c.lineWidth = lw; c.strokeStyle = col; path(); c.stroke();
  }
  // A snap point's name: its capital L.cap px (round 144: half the Auto text in the drawing; it was 13 px on the screen),
  // its font size, start and base line on whole screen pixels, so it stays as crisp as it can at every scaling
  const onPx = function (v) { const d = window.devicePixelRatio || 1; return Math.round(v * d) / d; };
  const SNAP_NAME_PX = 13;
  // round 134: the canvas draws text at its own size (css/menus.css, font-size-adjust none, so the drawing's text is as large
  // as on paper); the interface's letters on it are scaled as the bars' (font-size-adjust 0.5): uiPx(n), measured once
  // Inter has loaded, against a hidden canvas that keeps the page's setting
  let uiK = 0;
  const uiPx = function (n) {
    if (!uiK) {
      const a = document.createElement('canvas'), m = 'HOxghn 0123456789 Name';
      a.width = a.height = 1; a.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;visibility:hidden';
      document.body.appendChild(a);
      const g = a.getContext('2d'), c = canvas.getContext('2d');
      g.font = '100px ' + UI_FONT; c.save(); c.font = '100px ' + UI_FONT;
      const k = g.measureText(m).width / c.measureText(m).width;
      c.restore(); a.remove();
      if (!(k > 0.5 && k < 1.5)) return n;
      if (document.fonts && document.fonts.check && document.fonts.check('100px "Inter"')) uiK = k; else return n * k;
    }
    return n * uiK;
  };
  const snapFont = function () { return uiPx(onPx(SNAP_NAME_PX)) + 'px ' + UI_FONT; }; // the snap hint's box: screen-sized
  // Inter's capital as a share of the font size on this canvas, measured once Inter has loaded, into DT.UI_CAP (core-geom.js)
  let capK = 0;
  const interCap = function (c) {
    if (capK || !(document.fonts && document.fonts.check && document.fonts.check('100px "Inter"'))) return;
    c.save(); c.font = '100px ' + UI_FONT; const m = c.measureText('H'); c.restore();
    const k = m.actualBoundingBoxAscent / 100;
    if (k > 0.5 && k < 0.9) DT.UI_CAP = capK = k; else capK = DT.UI_CAP;
  };
  function snapName(c, p, text, col, L) {
    const f = onPx(L.f);
    c.font = f + 'px ' + UI_FONT; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    // beside the mark as before (4 px after the ring of the old 16 px mark, the base line a ring's radius above the point); by a
    // small mark at least a third of the capital away, so the letters stay clear of the point
    const g = Math.max(L.r, L.cap / 3), x = onPx(p.x + (L.dot ? L.r : (L.r * 4) / 3) + Math.max(L.r / 3, L.cap / 4)), y = onPx(p.y - g);
    c.lineWidth = Math.min(3, Math.max(2, (f * 3) / 13)); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineJoin = 'round';
    c.strokeText(text, x, y);
    c.fillStyle = col;
    c.fillText(text, x, y);
    c.lineJoin = 'miter';
  }
  function drawSnapPts(c, list, W, H) {
    c.setLineDash([]);
    interCap(c);
    const L = DT.snapLook(), m = L.h + 4, mx = m + (L.name ? L.f * 26 : 0); // the farthest a mark or a 40-letter name reaches
    for (const s of list) {
      if (s.type !== 'snap') continue;
      const p = DT.toScreen(s);
      if (p.x < -mx || p.y < -m || p.x > W + m || p.y > H + m + L.cap) continue;
      const col = DT.sel.has(s.id) && DT.tool !== 'array' ? '#2563eb' : DT.SNAP_COLOR;
      snapMark(c, p, col, L);
      if (s.name && L.name) snapName(c, p, s.name, col, L);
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
      c.font = uiPx(11) + 'px ' + UI_FONT; c.textBaseline = 'middle';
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
      const L = DT.snapLook();
      c.lineWidth = 2; c.arc(p.x, p.y, L.r + 4, 0, Math.PI * 2); c.stroke();
      if (sn.mark.name) { // its name in a small dark box above, clear of the size label at the mouse
        c.font = snapFont(); // the bars' 13 px (the most a name beside the point grows to, round 144), in a box 24 px high like a tooltip, on whole screen pixels
        const w = onPx(c.measureText(sn.mark.name).width + 16), x = onPx(Math.min(p.x + 12, canvas.clientWidth - w - 4)), y = onPx(Math.max(2, p.y - (L.name ? Math.max(L.r, L.cap / 3) + L.cap : L.r) - 30)); // its bottom 6 px above the top of the name beside the point (or the mark)
        c.fillStyle = 'rgba(31,41,55,.92)'; c.fillRect(x, y, w, 24);
        c.fillStyle = '#fff'; c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.fillText(sn.mark.name, x + 8, y + 17);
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
      c.font = 'bold ' + uiPx(12) + 'px ' + UI_FONT;
      const w = c.measureText(text).width + 14, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      c.fillStyle = '#dc2626';
      c.fillRect(mx - w / 2, my - 11, w, 22);
      c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.textAlign = 'center';
      c.fillText(text, mx, my);
    }
    if (o.label) {
      c.font = uiPx(11) + 'px ' + UI_FONT;
      const w = c.measureText(o.label.text).width + 12;
      const x = Math.min(o.label.x + 14, canvas.clientWidth - w - 4), y = o.label.y + 14;
      c.fillStyle = 'rgba(31,41,55,.92)';
      c.fillRect(x, y, w, 20);
      c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.textAlign = 'left';
      c.fillText(o.label.text, x + 6, y + 10);
    }
  }

  Object.assign(R, { drawSelection: drawSelection, drawGrid: drawGrid, drawAxes: drawAxes, drawXlines: drawXlines,
    drawSnapPts: drawSnapPts, drawOverlay: drawOverlay }); // for render() in render.js
})();
