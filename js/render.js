'use strict';
/*
 * render.js - draws the document: the canvas, toScreen / fromScreen, shadows, moving / still, plans on the screen, the
 * ghosts of Copy style and the live preview, render() (the frame), zoom and fit. The objects are drawn by
 * render-shapes.js (DT.drawShape, the same for the screen and the export), the marks on the screen by render-marks.js;
 * both load after this file and share its names through R (DT.renderShared, round 98).
 */
(function () {
  const DT = window.DT;
  // labels of the interface drawn on the canvas (sizes at the mouse, snap point names): the interface font (round 27e;
  // a canvas knows no font-size-adjust, so they are 1 px smaller than before: as tall as Segoe UI's were)
  const UI_FONT = '"Inter", "Segoe UI", Arial, sans-serif';
  const canvas = document.getElementById('canvas');
  const stage = document.getElementById('stage');
  const ctx = canvas.getContext('2d');
  DT.canvas = canvas;
  // The render state the render files share (round 98): render.js sets it, render-shapes.js reads it.
  const R = DT.renderShared = {
    onScreen: false, // true while render() draws the shapes on the screen (not exports, shadow pictures, previews of Copy style)
    noHatch: false, hatchView: null, hatchZoom: 0, // the hatch (render-shapes.js hatchIn): none in shadow pictures; on the screen only the part in view
    clean: false // round 136: true while DT.drawClean draws the presentation window (no screen helpers)
  };
  // in the files that load after this one (round 98)
  function drawCropBack() { return R.drawCropBack.apply(this, arguments); } // in render-shapes.js
  function drawPipeMarks() { return R.drawPipeMarks.apply(this, arguments); } // in render-shapes.js
  function drawSelection() { return R.drawSelection.apply(this, arguments); } // in render-marks.js
  function drawGrid() { return R.drawGrid.apply(this, arguments); } // in render-marks.js
  function drawAxes() { return R.drawAxes.apply(this, arguments); } // in render-marks.js
  function drawXlines() { return R.drawXlines.apply(this, arguments); } // in render-marks.js
  function drawSnapPts() { return R.drawSnapPts.apply(this, arguments); } // in render-marks.js
  function drawOverlay() { return R.drawOverlay.apply(this, arguments); } // in render-marks.js

  DT.toScreen = function (p) { return { x: p.x * DT.view.zoom + DT.view.ox, y: p.y * DT.view.zoom + DT.view.oy }; };
  DT.fromScreen = function (p) { return { x: (p.x - DT.view.ox) / DT.view.zoom, y: (p.y - DT.view.oy) / DT.view.zoom }; };

  // ---------- shadows (round 18) ----------
  // Soft (blurred, to the bottom right), hard (a sharp copy of the outline, to the bottom right) and glow
  // (soft, all around). A shadow is drawn just before its shape, as a picture: the shape is drawn as it
  // is, turned into the shadow colour (so a fill and its outline do not darken each other), grown
  // (glow), blurred and faded. On the screen these pictures are kept per shape and only made again
  // when the shape changes (not when it is only moved) or the zoom changes by a step, so moving
  // around stays as fast as without shadows. The PDF gets hard shadows as vector shapes.
  // round 38: soft 0.35 (was 0.4) with its wider blur, glow 0.5 (was 0.65: a dark smudge around text and filled shapes)
  const SHADOW_ALPHA = { soft: 0.35, hard: 0.35, glow: 0.5 };
  // how far the drawn shape can reach beyond its bounding box (line width, arrowheads, labels)
  function inkPad(s) { return (s.strokeWidth || 0) * 2 + 2 + (s.text ? DT.fontMm(s) : 0); }
  function freeCanvas(c) { if (c.close) c.close(); else c.width = c.height = 0; }
  // The shadow of s as a picture { canvas, x, y, w, h (its place in world units), px }, at ppu pixels per
  // world unit (fewer if it would have more than maxPx pixels), only the part inside the world
  // rectangle clip (null = all). null if nothing is left. bitmap: an ImageBitmap for the screen (drawn
  // without being copied to the graphics card again in every frame; small canvases are).
  function shadowPicture(s, ppu, clip, maxPx, minW, bitmap) {
    const k = DT.shadowOf(s), g = DT.shadowGeom(s), b = DT.aabb(s), e = inkPad(s) + g.grow + g.blur * 3;
    let x0 = b.x + g.dx - e, y0 = b.y + g.dy - e, x1 = b.x + b.w + g.dx + e, y1 = b.y + b.h + g.dy + e;
    if (clip) { x0 = Math.max(x0, clip.x); y0 = Math.max(y0, clip.y); x1 = Math.min(x1, clip.x + clip.w); y1 = Math.min(y1, clip.y + clip.h); }
    if (!(x1 > x0 && y1 > y0)) return null;
    ppu = Math.min(ppu, Math.sqrt(maxPx / ((x1 - x0) * (y1 - y0))));
    const W = Math.max(1, Math.ceil((x1 - x0) * ppu)), H = Math.max(1, Math.ceil((y1 - y0) * ppu));
    const a = document.createElement('canvas');
    a.width = W; a.height = H;
    const ac = a.getContext('2d');
    ac.setTransform(ppu, 0, 0, ppu, (g.dx - x0) * ppu, (g.dy - y0) * ppu);
    R.noHatch = true; // round 53: a shadow is the shape's outline and fill, not its hatch lines
    DT.drawShape(ac, s, minW);
    R.noHatch = false;
    ac.setTransform(1, 0, 0, 1, 0, 0);
    ac.globalCompositeOperation = 'source-in'; // everything drawn, in one colour
    ac.fillStyle = s.shadowColor || DT.SHADOW_COLOR;
    ac.fillRect(0, 0, W, H);
    let src = a;
    if (g.grow) { // glow: the silhouette grown on all sides (copies around it), then blurred
      const m = document.createElement('canvas');
      m.width = W; m.height = H;
      const mc = m.getContext('2d'), gr = g.grow * ppu, rings = Math.max(1, Math.min(6, Math.ceil(gr / 3)));
      mc.drawImage(a, 0, 0);
      for (let j = 1; j <= rings; j++) {
        for (let i = 0; i < 16; i++) { const t = ((i + (j % 2) / 2) / 16) * Math.PI * 2; mc.drawImage(a, (Math.cos(t) * gr * j) / rings, (Math.sin(t) * gr * j) / rings); }
      }
      freeCanvas(a);
      src = m;
    }
    bitmap = bitmap && typeof OffscreenCanvas !== 'undefined';
    const o = bitmap ? new OffscreenCanvas(W, H) : document.createElement('canvas');
    if (!bitmap) { o.width = W; o.height = H; }
    const oc = o.getContext('2d');
    oc.globalAlpha = SHADOW_ALPHA[k] || 0.4;
    if (g.blur) oc.filter = 'blur(' + g.blur * ppu + 'px)';
    oc.drawImage(src, 0, 0);
    freeCanvas(src);
    return { canvas: bitmap ? o.transferToImageBitmap() : o, x: x0, y: y0, w: W / ppu, h: H / ppu, px: W * H };
  }
  function rgba(c, a) {
    const n = parseInt(String(c || DT.SHADOW_COLOR).slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  // Hard shadow in the PDF as vector shapes: the shape again in the shadow colour, moved. A filled
  // closed shape becomes one area (its outline grown by half the line width), so the fill and the
  // outline do not darken each other where they overlap.
  function vectorShadow(c, s) {
    const g = DT.shadowGeom(s), col = rgba(s.shadowColor, SHADOW_ALPHA.hard), none = function (v) { return !v || v === 'none'; };
    const t = Object.assign({}, s, { textColor: col, fillOpacity: 1 });
    if (!none(s.stroke)) t.stroke = col;
    if (!none(s.fill)) t.fill = col;
    c.save();
    c.translate(g.dx, g.dy);
    const rings = s.type === 'image' ? [DT.frame(s).map(function (p) { return [p.x, p.y]; })] : DT.silhouetteRings(s);
    if (s.type === 'image' && DT.hasClip(s)) { // free crop (round 35): the outline, inside the crop frame
      c.beginPath();
      rings[0].forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
      c.closePath(); c.clip();
      c.beginPath();
      DT.clipWorld(s).forEach(function (p, i) { if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); });
      c.closePath();
      c.fillStyle = col; c.fill();
      if (c.endClip) c.endClip();
      c.restore();
      return;
    }
    if (rings) {
      c.beginPath();
      for (const r of rings) { r.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); }
      c.fillStyle = col;
      c.fill();
      t.fill = t.stroke = 'none'; // only a label is left to draw
    }
    R.noHatch = true;
    if (s.type !== 'image') DT.drawShape(c, t, 0);
    R.noHatch = false;
    c.restore();
  }
  // The shadow of s for an export: into the PNG canvas or the PDF (c.isPdf), ppu = pixels per world
  // unit of the export, clip = the exported area in world units.
  DT.drawShadow = function (c, s, minW, ppu, clip) {
    const k = DT.shadowOf(s);
    if (!k) return;
    // a picture with see-through parts (round 35) gets its shadow as a picture, so it follows what is left of it, as in the PNG
    const clear = s.type === 'image' && (s.whiteKey || DT.keyColorOf(s));
    if (c.isPdf && k === 'hard' && !clear) return vectorShadow(c, s);
    const p = shadowPicture(s, c.isPdf ? Math.min(ppu, 12) : ppu, clip, c.isPdf ? 8e6 : 24e6, minW); // PDF: at most about 300 DPI
    if (!p) return;
    c.save();
    c.imageSmoothingQuality = 'high';
    c.drawImage(p.canvas, p.x, p.y, p.w, p.h);
    c.restore();
    freeCanvas(p.canvas);
  };

  // Shadow pictures of the screen, per shape id: { sig, norm, bx, by, step, clip, pic, used }, in a store per window
  // (round 136: the presentation window keeps its own, at its own zoom): { map, px, end (the frame's time for making
  // pictures), late (one was left for the next frame) }.
  const shadowStore = function () { return { map: new Map(), px: 0, end: 0, late: false }; };
  const shadows0 = shadowStore();
  const SHADOW_PX = 4e6, SHADOW_CLIP_PX = 8e6, SHADOW_BUDGET = 64e6;
  // a quick fingerprint of a shape (freehand lines and combined shapes: without all their points)
  function sigOf(s) {
    let j;
    if (DT.isPointShape(s) && s.type !== 'poly') { // free shapes (round 20) have few points: all of them
      const p = s.type === 'path' ? s.rings[0] : s.pts, b = DT.aabb(s), m = p[p.length >> 1];
      j = JSON.stringify(Object.assign({}, s, { pts: 0, raw: 0, rings: s.type === 'path' ? s.rings.length : 0 })) + [b.x, b.y, b.w, b.h, p.length, p[0], m].join();
    } else j = JSON.stringify(s) + (s.pipe || s.type === 'conv' ? DT.doc.mmPerUnit : ''); // a pipe's width depends on the scale (round 31), a conveyor's too (round 50)
    return j + '|' + (DT.editingId === s.id) + '|' + (s.type !== 'image' || !!DT.imageSource(s));
  }
  function normOf(s, b) { // the same shape moved to 0,0: equal when only its place changed
    const t = DT.clone(s);
    DT.moveFrom(t, s, -b.x, -b.y);
    delete t.id;
    return sigOf(t) + (DT.editingId === s.id);
  }
  function dropShadow(st, id) {
    const e = st.map.get(id);
    if (!e) return;
    st.px -= e.pic.px;
    freeCanvas(e.pic.canvas);
    st.map.delete(id);
  }
  function screenShadow(st, c, s, view, need, minW, now) {
    const b = DT.aabb(s), pad = DT.shadowPad(s) + inkPad(s);
    if (b.x - pad > view.x + view.w || b.x + b.w + pad < view.x || b.y - pad > view.y + view.h || b.y + b.h + pad < view.y) return;
    const id = s.id || '#draft', sig = sigOf(s);
    let e = st.map.get(id);
    if (e && e.sig !== sig) {
      const norm = normOf(s, b);
      if (norm === e.norm) { // only moved: the same picture at the new place
        const dx = b.x - e.bx, dy = b.y - e.by;
        e.pic.x += dx; e.pic.y += dy;
        if (e.clip) { e.clip.x += dx; e.clip.y += dy; }
        e.bx = b.x; e.by = b.y; e.sig = sig;
      } else { dropShadow(st, id); e = null; }
    }
    const step = Math.pow(2, Math.ceil(Math.log2(need) * 2 - 1e-9) / 2); // in steps of √2, like the plans
    let fits = !!e;
    if (e && e.clip) { // a picture of only a part of a large shadow: does it cover what is in view?
      const vx0 = Math.max(view.x, b.x - pad), vy0 = Math.max(view.y, b.y - pad);
      const vx1 = Math.min(view.x + view.w, b.x + b.w + pad), vy1 = Math.min(view.y + view.h, b.y + b.h + pad);
      fits = e.clip.x <= vx0 && e.clip.y <= vy0 && e.clip.x + e.clip.w >= vx1 && e.clip.y + e.clip.h >= vy1;
    }
    if (!fits || (e.step !== step && !DT.moving())) {
      if (fits && performance.now() > st.end) st.late = true; // enough work for this frame: the old one for now
      else {
        const big = (b.w + 2 * pad) * (b.h + 2 * pad) * step * step > SHADOW_PX;
        const clip = big ? { x: view.x - view.w / 4, y: view.y - view.h / 4, w: view.w * 1.5, h: view.h * 1.5 } : null;
        const norm = e ? e.norm : normOf(s, b);
        dropShadow(st, id);
        const pic = shadowPicture(s, step, clip, big ? SHADOW_CLIP_PX : SHADOW_PX, minW, true);
        if (!pic) return;
        e = { sig: sig, norm: norm, bx: b.x, by: b.y, step: step, clip: clip, pic: pic };
        st.map.set(id, e);
        st.px += pic.px;
      }
    }
    e.used = now;
    c.imageSmoothingQuality = 'low';
    c.drawImage(e.pic.canvas, e.pic.x, e.pic.y, e.pic.w, e.pic.h);
  }
  // after a frame: give back the memory of the least recently used shadow pictures over the budget (budget 0: all)
  function trimShadows(st, now, budget) {
    if (budget == null) budget = SHADOW_BUDGET;
    if (st.px <= budget && budget) return;
    const list = Array.from(st.map.entries()).filter(function (x) { return budget === 0 || x[1].used !== now; });
    list.sort(function (a, b) { return a[1].used - b[1].used; });
    for (const x of list) { if (budget && st.px <= budget * 0.75) break; dropShadow(st, x[0]); }
  }
  DT.shadowCacheInfo = function () { return { count: shadows0.map.size, px: shadows0.px }; }; // for tests

  // ---------- plans ----------
  // Time of the last view change or drag on the canvas. While the user moves (and STILL_MS after),
  // plans are drawn with cheaper smoothing and pdf.js waits with new sharp pictures (plan.js).
  DT.STILL_MS = 250;
  DT.lastMove = 0;
  DT.moving = function () { return performance.now() - DT.lastMove < DT.STILL_MS; };
  let stillTimer = 0;
  function moved() {
    DT.lastMove = performance.now();
    clearTimeout(stillTimer);
    stillTimer = setTimeout(DT.requestRender, DT.STILL_MS + 20); // once more in full quality
  }
  canvas.addEventListener('pointermove', function (e) { if (e.buttons) moved(); });
  DT.noteMove = moved; // round 59: Rotate by reference turns the selection with the mouse but no button held: plans draw as while dragging

  // A plan picture halved again and again (each half averages 2 x 2 pixels and takes a few
  // ms), so the screen never shrinks a huge picture: with 'high' smoothing the browser's cost grows
  // with the size of the source (about 0.2 s per frame for a 40 megapixel plan), and 'low'
  // smoothing that shrinks by more than about 1.4 loses thin lines. 'high' only for small sources.
  const HIGH_PIXELS = 12e6;
  function level(pic, k) {
    const lv = pic.levels || (pic.levels = [pic.canvas]);
    while (lv.length <= k) {
      const s = lv[lv.length - 1], c = document.createElement('canvas');
      c.width = Math.max(1, Math.ceil(s.width / 2)); c.height = Math.max(1, Math.ceil(s.height / 2));
      const cx = c.getContext('2d');
      cx.imageSmoothingQuality = 'low';
      cx.drawImage(s, 0, 0, c.width, c.height);
      lv.push(c);
    }
    return lv[k];
  }
  // s = screen pixels per pixel of the picture
  function drawBgPic(ctx, p, s, still) {
    let k = Math.max(0, Math.round(-Math.log2(s))), q = 'low'; // shrunk or enlarged by at most 1.4
    if (still) { // smallest copy that is not enlarged, if it is small enough for 'high'
      const kh = Math.max(0, Math.floor(-Math.log2(s) + 1e-9));
      if (p.canvas.width * p.canvas.height / Math.pow(4, kh) <= HIGH_PIXELS) { k = kh; q = 'high'; }
    }
    ctx.imageSmoothingQuality = q;
    ctx.drawImage(level(p, k), p.x, p.y, p.w, p.h);
  }
  // A plan: white page, the whole-page picture, then the sharper pictures of regions the user
  // zoomed into (plan.js), sharpest last, then faded towards white. faint: the whole page at 30 %
  // behind a plan being cropped. ctx: the screen's context, or (round 81, a PDF page as an Object,
  // drawn by DT.drawShape at its place in the order) the one DT.drawShape draws into; W, H its pixels.
  function drawPlan(ctx, s, W, H, faint) {
    const rec = DT.doc.plans[s.src];
    if (!rec) return;
    const pm = DT.planMatrix(s), r = DT.planClip(s, faint), e = 1e-6;
    ctx.save();
    ctx.transform(pm.a, pm.b, pm.c, pm.d, pm.e, pm.f);
    ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
    if (!faint && DT.hasClip(s)) { DT.planClipPath(ctx, s); ctx.clip(); } // free crop (round 35)
    if (faint) ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#fff';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    const base = DT.planBase(s), m = ctx.getTransform(), v = base && DT.planVisiblePart(m, r, W, H);
    if (v) {
      const ppm = DT.planScaleOf(m), pics = [base];
      if (ppm > base.ppm) {
        for (const d of DT.planDetails) if (d.key === base.key && d.x < v.x1 && d.x + d.w > v.x0 && d.y < v.y1 && d.y + d.h > v.y0) pics.push(d);
      }
      // a picture that covers all of the visible part hides everything less sharp
      let from = 0;
      for (let i = pics.length - 1; i > 0; i--) {
        const d = pics[i];
        if (d.x <= v.x0 + e && d.y <= v.y0 + e && d.x + d.w >= v.x1 - e && d.y + d.h >= v.y1 - e) { from = i; break; }
      }
      const still = !DT.moving(), now = performance.now();
      for (let i = from; i < pics.length; i++) { pics[i].used = now; drawBgPic(ctx, pics[i], ppm / pics[i].ppm, still); }
    }
    // Fade the plan as one piece: white over it. On the white page this equals drawing it
    // see-through, without the softer whole-page picture showing beside the sharp lines.
    const o = s.opacity == null ? 1 : s.opacity;
    if (o < 1 && !faint) {
      ctx.globalAlpha = 1 - o;
      ctx.fillStyle = '#fff';
      ctx.fillRect(r.x, r.y, r.w, r.h);
    }
    ctx.restore();
  }

  // Copy style (round 24b, his wish): the object a click would give the style to (tools.js DT.brushHover) is drawn
  // over in see-through blue: its own lines thickened (no fill, no label), text, pictures and plans as their frame
  function drawBrushHover(c, z) {
    const s = DT.brushHover && DT.byId(DT.brushHover);
    if (!s) return;
    c.save();
    c.globalAlpha = 0.55;
    if (s.type === 'text' || DT.isPic(s)) {
      c.strokeStyle = '#2563eb'; c.lineWidth = 3 / z; c.setLineDash([]);
      c.beginPath();
      DT.frame(s).forEach(function (p, i) { if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); });
      c.closePath(); c.stroke();
    } else {
      DT.drawShape(c, Object.assign(DT.clone(s), { stroke: '#2563eb', strokeOpacity: 1, textColor: '#2563eb', fill: 'none', hatch: '', dash: 'solid', shadow: '',
        text: s.type === 'dim' ? s.text : '', strokeWidth: (s.strokeWidth || 0) + 3 / z }), 1 / z);
    }
    c.restore();
  }

  // Round 55: the shapes as they are now behind a preview's result, all at FAINT opacity as one picture (drawn into a
  // canvas of their own first, so each shape's own opacity stays as it is and overlaps do not add up). No shadows.
  let ghostCanvas = null;
  function drawGhosts(list, W, H, dpr, minW) {
    const pw = Math.round(W * dpr), ph = Math.round(H * dpr);
    if (!ghostCanvas) ghostCanvas = document.createElement('canvas');
    if (ghostCanvas.width !== pw || ghostCanvas.height !== ph) { ghostCanvas.width = pw; ghostCanvas.height = ph; }
    const g = ghostCanvas.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, pw, ph);
    g.setTransform(ctx.getTransform());
    R.onScreen = true;
    const was = DT.hatchIslands.swap(list); // round 133: the texts' gaps in the hatches among these shapes
    for (const s of list) { if (DT.isPlan(s)) continue; DT.drawShape(g, s, minW); }
    DT.hatchIslands.begin(was);
    R.onScreen = false;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = DT.preview.FAINT;
    ctx.drawImage(ghostCanvas, 0, 0);
    ctx.restore();
  }

  let viewKey = '';
  function render() {
    const dpr = window.devicePixelRatio || 1, v = DT.view;
    const W = stage.clientWidth, H = stage.clientHeight;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const key = [v.zoom, v.ox, v.oy, W, H].join();
    if (key !== viewKey) { viewKey = key; moved(); if (DT.onViewChange) DT.onViewChange(); }
    if (!DT.isPlan) return; // a frame before plan.js has loaded (slow reload); the start of the app draws again
    if (!DT.fontsReady) return; // round 67: not before the drawing's font (Arimo) has loaded (core-text.js DT.fontsLoaded draws again)
    const pv = DT.preview && DT.preview.list(); // round 55: the result a Combine / Align option would give (preview.js)
    const all = pv ? pv.shapes : DT.doc.shapes;
    const plans = all.filter(DT.isPlan);
    ctx.fillStyle = plans.length ? '#d1d5db' : '#ffffff';
    ctx.fillRect(0, 0, W, H);

    ctx.setTransform(dpr * v.zoom, 0, 0, dpr * v.zoom, dpr * v.ox, dpr * v.oy);
    for (const s of plans) { // always below everything else (DT.plansFirst)
      if (s.id === DT.cropId) drawPlan(ctx, s, W * dpr, H * dpr, true);
      drawPlan(ctx, s, W * dpr, H * dpr, false);
    }
    if (DT.gridShown() || DT.axesOn) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawGrid(ctx, W, H);
      if (DT.axesOn) drawAxes(ctx, W, H);
      ctx.setTransform(dpr * v.zoom, 0, 0, dpr * v.zoom, dpr * v.ox, dpr * v.oy);
    }
    let list = DT.tool === 'array' && DT.array && DT.array.active() ? DT.array.list() : all; // the array panel: with its preview (round 22)
    if (DT.draft) list = list.concat([DT.draft]);
    if (DT.plHide) list = list.filter(function (s) { return s.id !== DT.plHide || s === DT.draft; }); // a line being continued: only its draft (round 21)
    const now = performance.now();
    drawList(ctx, list, { v: v, W: W, H: H, dpr: dpr, now: now, st: shadows0, pv: pv, clean: false });
    if (!pv) drawBrushHover(ctx, v.zoom);
    if (DT.picEdit) DT.picEdit.drawFill(ctx); // Pick areas (round 42): the area a click would fill or empty, faintly
    trimShadows(shadows0, now);
    if (shadows0.late) DT.requestRender();

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (DT.doc.xlines && DT.doc.xlines.length) drawXlines(ctx, W, H, DT.doc.xlines);
    if (DT.overlay.xline) drawXlines(ctx, W, H, DT.overlay.xline, true);
    drawSnapPts(ctx, list, W, H);
    drawPipeMarks(ctx, list); // round 31
    if (!pv) drawSelection(ctx); // a preview shows the result alone, no handles at the old places
    drawOverlay(ctx);
    if (DT.trim) DT.trim.draw(ctx); // Cut, Extend, Offset (round 39): the red piece, the dashed growth or copy
    if (DT.segType) DT.segType.place(); // round 43: the Distance box of a piece moved with a click on its middle grip
    if (DT.placeTypeIn) DT.placeTypeIn(); // the boxes of typed sizes follow the shape being drawn (round 28, tools.js)
  }

  // The objects of list (the plans are drawn before) into c, set to the view v { zoom, ox, oy } at dpr: the screen
  // (render) and the presentation window (DT.drawClean). o: { v, W, H (CSS px), dpr, now, st (the shadow store), pv (the
  // live preview), clean (the presentation window: no crop backgrounds, no screen helpers) }.
  function drawList(c, list, o) {
    const v = o.v, dpr = o.dpr, W = o.W, H = o.H, now = o.now, pv = o.pv;
    const minW = 1 / v.zoom, view = { x: -v.ox / v.zoom, y: -v.oy / v.zoom, w: W / v.zoom, h: H / v.zoom };
    R.hatchView = view; R.hatchZoom = v.zoom; // round 53: hatches only where they are seen
    o.st.end = now + 12; o.st.late = false; // at most about 12 ms per frame for shadows made again after a zoom
    // Shadows are drawn in batches: the shadows of a run of shapes first, then the shapes. The graphics
    // card is much slower when pictures and lines take turns (measured: 600 shapes with shadows 41 ms per
    // frame one by one, 24 ms in one batch, 21 ms without shadows). A shape starts a new run when its
    // shadow would fall on a shape of the run below it, so what lies on top of what is unchanged.
    let batch = [], under = [];
    const flush = function () {
      for (const s of batch) if (DT.shadowOf(s)) screenShadow(o.st, c, s, view, v.zoom * dpr, minW, now);
      for (const s of batch) {
        if (!o.clean && s.id === DT.cropId && s.type === 'image') drawCropBack(c, s);
        else if (!o.clean && s.id === DT.cropId && s.type === 'plan') drawPlan(c, s, W * dpr, H * dpr, true); // a PDF page as an Object (round 81)
        R.onScreen = true;
        DT.drawShape(c, s, minW);
        R.onScreen = false;
      }
      batch = []; under = [];
    };
    const shadows = list.some(DT.shadowOf);
    DT.hatchIslands.begin(list); // round 133: the hatches keep out of the texts on them (text-islands.js), measured once per frame
    for (const s of list) {
      if (pv && s === pv.first) { flush(); drawGhosts(pv.ghosts, W, H, dpr, minW); } // the shapes as they are now, faint, behind the result
      if (!shadows) { batch.push(s); continue; }
      // tighter than inkPad: half the line (lines and open polylines: their arrowheads, also a dot around the end), a blur
      // fades out within 2.5 sigma
      const heads = s.type === 'line' || (s.type === 'poly' && !s.closed && (s.arrowStart || s.arrowEnd));
      const b = DT.aabb(s), e = (s.strokeWidth || 0) * (heads ? 2 : 0.5) + (heads ? 1.5 : 0);
      if (DT.shadowOf(s) && under.length) {
        const g = DT.shadowGeom(s), p = e + g.grow + g.blur * 2.5;
        const x0 = b.x + g.dx - p, y0 = b.y + g.dy - p, x1 = b.x + b.w + g.dx + p, y1 = b.y + b.h + g.dy + p;
        for (const r of under) if (r[0] < x1 && r[2] > x0 && r[1] < y1 && r[3] > y0) { flush(); break; }
      }
      batch.push(s);
      under.push([b.x - e, b.y - e, b.x + b.w + e, b.y + b.h + e]);
    }
    flush();
    DT.hatchIslands.end();
  }

  // Round 136: the clean drawing for the presentation window (js/present.js), as an export shows it: white paper, the
  // plans and every object of the drawing; no grid, axes, construction lines, snap points, pipe centre lines, selection,
  // marks, previews or drafts; the text being edited as it stands. c: the window's canvas context; W, H its CSS px;
  // v its view { zoom, ox, oy }. Shadows in their own store (another zoom than the screen's). Returns true when a shadow
  // picture was left for the next frame.
  const shadowsClean = shadowStore();
  DT.drawClean = function (c, W, H, dpr, v) {
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, W, H);
    if (!DT.isPlan || !DT.fontsReady) return false;
    const list = DT.doc.shapes, editing = DT.editingId, now = performance.now();
    c.setTransform(dpr * v.zoom, 0, 0, dpr * v.zoom, dpr * v.ox, dpr * v.oy);
    for (const s of list) if (DT.isPlan(s)) drawPlan(c, s, W * dpr, H * dpr, false);
    DT.editingId = null; R.clean = true; // the edited text as it stands (the screen shows its editor instead)
    try { drawList(c, list, { v: v, W: W, H: H, dpr: dpr, now: now, st: shadowsClean, pv: null, clean: true }); }
    finally { DT.editingId = editing; R.clean = false; }
    trimShadows(shadowsClean, now);
    return shadowsClean.late;
  };
  DT.drawClean.free = function () { trimShadows(shadowsClean, 0, 0); }; // the window closed: its shadow pictures go

  let queued = false;
  DT.requestRender = function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; render(); if (DT.present) DT.present.frame(); }); // round 136: the presentation window follows
  };

  // ---------- view ----------
  // the zoom limits, screen px per paper mm: round 137 (his wish: the zoom field fits 4 digits) 1 % to 9999 % of the paper
  // size (100 % = 96 px per inch), so every zoom shows as a whole per cent of at most 4 digits
  const PX_MM = 96 / 25.4;
  DT.ZOOM_PCT = [1, 9999];
  DT.ZOOM = [DT.ZOOM_PCT[0] / 100 * PX_MM, DT.ZOOM_PCT[1] / 100 * PX_MM];
  const zoomIn = function (z) { return Math.max(DT.ZOOM[0], Math.min(DT.ZOOM[1], z)); };
  // a view kept from before (another tab, a crash backup, a reload) with a zoom outside the limits: the nearest limit,
  // around the middle of the view
  DT.keepZoom = function () {
    const v = DT.view, z = zoomIn(v.zoom);
    if (z === v.zoom) return;
    const r = DT.canvas.getBoundingClientRect(), W = r.width / 2, H = r.height / 2, k = z / v.zoom; // as DT.zoomPct
    v.ox = W - (W - v.ox) * k; v.oy = H - (H - v.oy) * k; v.zoom = z;
  };
  DT.zoomAt = function (sp, factor) {
    const v = DT.view, z = zoomIn(v.zoom * factor), k = z / v.zoom;
    v.ox = sp.x - (sp.x - v.ox) * k;
    v.oy = sp.y - (sp.y - v.oy) * k;
    v.zoom = z;
    DT.refresh();
  };
  DT.fit = function () {
    const b = DT.contentBounds(DT.doc.shapes, true) || { x: 0, y: 0, w: 420, h: 297 };
    const W = stage.clientWidth, H = stage.clientHeight, pad = 30;
    const z = zoomIn(Math.min((W - 2 * pad) / b.w, (H - 2 * pad) / b.h));
    DT.view.zoom = z;
    DT.view.ox = (W - b.w * z) / 2 - b.x * z;
    DT.view.oy = (H - b.h * z) / 2 - b.y * z;
    DT.refresh();
  };

  // round 135: the zoom in % of the paper size (100 % = the paper's real size at 96 px per inch), as the zoom field shows it:
  // whole per cent (round 137: no decimals, 1 to 9999); DT.zoomPct(p) zooms to p % around the middle of the view, within the limits
  DT.zoomText = function () {
    const p = (DT.view.zoom / PX_MM) * 100;
    return String(Math.max(DT.ZOOM_PCT[0], Math.min(DT.ZOOM_PCT[1], Math.round(p))));
  };
  DT.zoomPct = function (p) {
    const r = DT.canvas.getBoundingClientRect(); // the middle of the view, as the canvas's mouse positions count
    DT.zoomAt({ x: r.width / 2, y: r.height / 2 }, zoomIn((p / 100) * PX_MM) / DT.view.zoom);
  };

  new ResizeObserver(DT.requestRender).observe(stage);
  Object.assign(R, { UI_FONT: UI_FONT, drawPlan: drawPlan }); // for render-shapes.js and render-marks.js
})();
