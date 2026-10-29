'use strict';
/*
 * render.js - draws the document. DT.drawShape is used for the screen and for export,
 * so both always look the same.
 */
(function () {
  const DT = window.DT;
  const canvas = document.getElementById('canvas');
  const stage = document.getElementById('stage');
  const ctx = canvas.getContext('2d');
  DT.canvas = canvas;

  DT.toScreen = function (p) { return { x: p.x * DT.view.zoom + DT.view.ox, y: p.y * DT.view.zoom + DT.view.oy }; };
  DT.fromScreen = function (p) { return { x: (p.x - DT.view.ox) / DT.view.zoom, y: (p.y - DT.view.oy) / DT.view.zoom }; };

  function setStroke(c, s, minW) {
    const w = Math.max(s.strokeWidth, minW || 0);
    c.strokeStyle = s.stroke;
    c.lineWidth = w;
    c.lineJoin = 'miter';
    c.lineCap = s.dash === 'dot' ? 'round' : 'butt';
    c.setLineDash(s.dash === 'dash' ? [w * 4, w * 2.5] : s.dash === 'dot' ? [0.001, w * 2] : []);
    return w;
  }

  function boxPath(c, s) {
    const w = s.w, h = s.h, x = -w / 2, y = -h / 2;
    c.beginPath();
    if (s.kind === 'ellipse') {
      c.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
    } else if (s.kind === 'round') {
      const r = Math.min(w, h) * 0.2;
      c.moveTo(x + r, y);
      c.arcTo(x + w, y, x + w, y + h, r);
      c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r);
      c.arcTo(x, y, x + w, y, r);
      c.closePath();
    } else if (s.kind === 'triangle') {
      c.moveTo(0, y); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.closePath();
    } else if (s.kind === 'diamond') {
      c.moveTo(0, y); c.lineTo(x + w, 0); c.lineTo(0, y + h); c.lineTo(x, 0); c.closePath();
    } else {
      c.rect(x, y, w, h);
    }
  }

  // Text is drawn at a 100px font and scaled down, which keeps tiny sizes exact.
  function drawTextBlock(c, s, align) {
    const lines = DT.textLines(s), f = DT.fontMm(s), k = f / 100, z = DT.textExtent(s);
    c.save();
    c.scale(k, k);
    c.font = '100px ' + DT.FONT;
    c.fillStyle = DT.textColorOf(s);
    c.textBaseline = 'middle';
    c.textAlign = align;
    const x = align === 'center' ? 0 : -z.w / 2 / k;
    for (let i = 0; i < lines.length; i++) {
      c.fillText(lines[i], x, (-z.h / 2 + (i + 0.5) * f * 1.25) / k);
    }
    c.restore();
  }

  function drawLine(c, s, minW) {
    const dx = s.x2 - s.x1, dy = s.y2 - s.y1, len = Math.hypot(dx, dy);
    if (!len) return;
    const w = setStroke(c, s, minW);
    const ux = dx / len, uy = dy / len;
    const head = Math.min(len * 0.5, w * 4 + 1.5), half = head * 0.36;
    let ax = s.x1, ay = s.y1, bx = s.x2, by = s.y2;
    if (s.arrowStart) { ax += ux * head * 0.9; ay += uy * head * 0.9; }
    if (s.arrowEnd) { bx -= ux * head * 0.9; by -= uy * head * 0.9; }
    c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
    c.fillStyle = s.stroke;
    const tip = function (px, py, dir) {
      const qx = px - ux * head * dir, qy = py - uy * head * dir;
      c.beginPath();
      c.moveTo(px, py);
      c.lineTo(qx - uy * half, qy + ux * half);
      c.lineTo(qx + uy * half, qy - ux * half);
      c.closePath(); c.fill();
    };
    if (s.arrowEnd) tip(s.x2, s.y2, 1);
    if (s.arrowStart) tip(s.x1, s.y1, -1);
  }

  // filled arrowhead with its tip at (px, py), pointing in direction (ux, uy)
  function arrowHead(c, px, py, ux, uy, head) {
    const half = head * 0.36, qx = px - ux * head, qy = py - uy * head;
    c.beginPath();
    c.moveTo(px, py);
    c.lineTo(qx - uy * half, qy + ux * half);
    c.lineTo(qx + uy * half, qy - ux * half);
    c.closePath(); c.fill();
  }

  // Dimension: extension lines, dimension line with arrowheads, text above the line.
  function drawDim(c, s, minW) {
    const g = DT.dimGeom(s);
    if (!g.len) return;
    const w = setStroke(c, { stroke: s.stroke, strokeWidth: s.strokeWidth, dash: 'solid' }, minW);
    const o = s.offset || 0, sg = o < 0 ? -1 : 1, gap = Math.min(1, Math.abs(o) * 0.3), over = 1.5;
    const head = Math.min(g.len * 0.3, w * 4 + 1.5);
    c.beginPath();
    if (Math.abs(o) > gap) { // from just off the measured point to just beyond the dimension line
      for (const p of [[s.x1, s.y1, g.a], [s.x2, s.y2, g.b]]) {
        c.moveTo(p[0] + g.nx * gap * sg, p[1] + g.ny * gap * sg);
        c.lineTo(p[2].x + g.nx * over * sg, p[2].y + g.ny * over * sg);
      }
    }
    c.moveTo(g.a.x + g.ux * head * 0.9, g.a.y + g.uy * head * 0.9);
    c.lineTo(g.b.x - g.ux * head * 0.9, g.b.y - g.uy * head * 0.9);
    c.stroke();
    c.fillStyle = s.stroke;
    arrowHead(c, g.a.x, g.a.y, -g.ux, -g.uy, head);
    arrowHead(c, g.b.x, g.b.y, g.ux, g.uy, head);
    if (s.id === DT.editingId) return;
    const lab = DT.dimLabel(s);
    c.translate(lab.x, lab.y);
    c.rotate((lab.rot * Math.PI) / 180);
    if (s.fill && s.fill !== 'none') { // background behind the text
      c.globalAlpha = s.fillOpacity == null ? 1 : s.fillOpacity;
      c.fillStyle = s.fill;
      c.fillRect(-lab.w / 2, -lab.h / 2, lab.w, lab.h);
      c.globalAlpha = 1;
    }
    drawTextBlock(c, { text: DT.dimText(s), fontSize: s.fontSize, textColor: DT.textColorOf(s) }, 'center');
  }

  // Freehand line: a smooth curve through the midpoints between the recorded points.
  function drawFree(c, s, minW) {
    const p = s.pts;
    if (!p || p.length < 2) return;
    c.beginPath();
    c.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length - 1; i++) {
      c.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
    }
    c.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
    if (s.closed) {
      c.closePath();
      if (s.fill && s.fill !== 'none') {
        c.globalAlpha = s.fillOpacity == null ? 1 : s.fillOpacity;
        c.fillStyle = s.fill;
        c.fill();
        c.globalAlpha = 1;
      }
    }
    if (s.stroke && s.stroke !== 'none') {
      setStroke(c, s, minW);
      c.lineJoin = 'round';
      if (s.dash === 'solid') c.lineCap = 'round';
      c.stroke();
    }
  }

  // c must already be set up so that 1 unit = 1 world unit. minW keeps hairlines visible on screen.
  DT.drawShape = function (c, s, minW) {
    c.save();
    if (s.type === 'line') {
      drawLine(c, s, minW);
    } else if (s.type === 'dim') {
      drawDim(c, s, minW);
    } else if (s.type === 'free') {
      drawFree(c, s, minW);
    } else {
      c.translate(s.x, s.y);
      c.rotate(((s.rot || 0) * Math.PI) / 180);
      if (s.type === 'text') { // background and border of a text block
        const z = DT.size(s);
        c.beginPath();
        c.rect(-z.w / 2, -z.h / 2, z.w, z.h);
      } else {
        boxPath(c, s);
      }
      if (s.fill && s.fill !== 'none') {
        c.globalAlpha = s.fillOpacity == null ? 1 : s.fillOpacity;
        c.fillStyle = s.fill;
        c.fill();
        c.globalAlpha = 1;
      }
      if (s.stroke && s.stroke !== 'none') { setStroke(c, s, minW); c.stroke(); }
      if (s.text && s.id !== DT.editingId) drawTextBlock(c, s, s.type === 'text' ? 'left' : 'center');
    }
    c.restore();
  };

  // Handles of a single selected shape, in screen pixels. Used for drawing and for clicking.
  DT.handles = function (s) {
    const out = [];
    const hs = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
    if (s.type === 'line' || s.type === 'dim') {
      const a = DT.toScreen({ x: s.x1, y: s.y1 }), b = DT.toScreen({ x: s.x2, y: s.y2 });
      out.push({ id: 'p1', x: a.x, y: a.y }, { id: 'p2', x: b.x, y: b.y });
      if (s.type === 'dim') { // middle of the dimension line: drag it sideways
        const g = DT.dimGeom(s), m = DT.toScreen({ x: (g.a.x + g.b.x) / 2, y: (g.a.y + g.b.y) / 2 });
        out.push({ id: 'off', x: m.x, y: m.y });
      }
      return out;
    }
    if (s.type === 'free') { // freehand: handles on the straight bounding box
      const bb = DT.aabb(s);
      for (const h of hs) {
        const p = DT.toScreen({ x: bb.x + ((h[0] + 1) / 2) * bb.w, y: bb.y + ((h[1] + 1) / 2) * bb.h });
        out.push({ id: 'fsize', hx: h[0], hy: h[1], x: p.x, y: p.y });
      }
      const t = DT.toScreen({ x: bb.x + bb.w / 2, y: bb.y });
      out.push({ id: 'frot', x: t.x, y: t.y - 24, tx: t.x, ty: t.y });
      return out;
    }
    const z = DT.size(s);
    if (s.type === 'box') {
      for (const h of hs) {
        const p = DT.toScreen(DT.toWorld(s, { x: (h[0] * z.w) / 2, y: (h[1] * z.h) / 2 }));
        out.push({ id: 'size', hx: h[0], hy: h[1], x: p.x, y: p.y });
      }
    }
    const top = DT.toScreen(DT.toWorld(s, { x: 0, y: -z.h / 2 })), d = DT.rot(0, -1, s.rot || 0);
    out.push({ id: 'rot', x: top.x + d.x * 24, y: top.y + d.y * 24, tx: top.x, ty: top.y });
    return out;
  };

  function drawSelection(c) {
    const sel = DT.selected();
    c.strokeStyle = '#2563eb';
    c.lineWidth = 1;
    for (const s of sel) {
      if (s.type === 'line' || s.type === 'dim') continue;
      let f;
      if (s.type === 'free') {
        const b = DT.aabb(s);
        f = [{ x: b.x, y: b.y }, { x: b.x + b.w, y: b.y }, { x: b.x + b.w, y: b.y + b.h }, { x: b.x, y: b.y + b.h }].map(DT.toScreen);
      } else f = DT.frame(s).map(DT.toScreen);
      c.setLineDash([4, 3]);
      c.beginPath();
      f.forEach(function (p, i) { if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); });
      c.closePath(); c.stroke();
    }
    c.setLineDash([]);
    if (sel.length === 1 && !DT.editingId) {
      c.fillStyle = '#fff';
      for (const h of DT.handles(sel[0])) {
        c.beginPath();
        if (h.id === 'rot' || h.id === 'frot') {
          c.moveTo(h.tx, h.ty); c.lineTo(h.x, h.y); c.stroke();
          c.beginPath(); c.arc(h.x, h.y, 5, 0, Math.PI * 2);
        } else if (h.id === 'size' || h.id === 'fsize') {
          c.rect(h.x - 4, h.y - 4, 8, 8);
        } else {
          c.arc(h.x, h.y, 5, 0, Math.PI * 2);
        }
        c.fill(); c.stroke();
      }
    } else {
      for (const s of sel) {
        if (s.type !== 'line' && s.type !== 'dim') continue;
        for (const h of DT.handles(s)) if (h.id !== 'off') { c.fillStyle = '#2563eb'; c.fillRect(h.x - 3, h.y - 3, 6, 6); }
      }
    }
  }

  function drawOverlay(c) {
    const o = DT.overlay;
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
      c.font = 'bold 13px "Segoe UI", Arial, sans-serif';
      const w = c.measureText(text).width + 14, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      c.fillStyle = '#dc2626';
      c.fillRect(mx - w / 2, my - 11, w, 22);
      c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.textAlign = 'center';
      c.fillText(text, mx, my);
    }
    if (o.label) {
      c.font = '12px "Segoe UI", Arial, sans-serif';
      const w = c.measureText(o.label.text).width + 12;
      const x = Math.min(o.label.x + 14, canvas.clientWidth - w - 4), y = o.label.y + 14;
      c.fillStyle = 'rgba(31,41,55,.92)';
      c.fillRect(x, y, w, 20);
      c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.textAlign = 'left';
      c.fillText(o.label.text, x + 6, y + 10);
    }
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
    if (key !== viewKey) { viewKey = key; if (DT.onViewChange) DT.onViewChange(); }
    const bg = DT.doc.background;
    ctx.fillStyle = bg ? '#d1d5db' : '#ffffff';
    ctx.fillRect(0, 0, W, H);

    ctx.setTransform(dpr * v.zoom, 0, 0, dpr * v.zoom, dpr * v.ox, dpr * v.oy);
    if (bg) {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, bg.w, bg.h);
      if (DT.bgCanvas) {
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(DT.bgCanvas, 0, 0, bg.w, bg.h);
        // sharper pictures of regions the user zoomed into, see io.js
        if (dpr * v.zoom > DT.bgCanvas.width / bg.w) {
          for (const d of DT.bgDetails || []) if (d.bg === bg) ctx.drawImage(d.canvas, d.x, d.y, d.w, d.h);
        }
      }
    }
    const minW = 1 / v.zoom;
    for (const s of DT.doc.shapes) DT.drawShape(ctx, s, minW);
    if (DT.draft) DT.drawShape(ctx, DT.draft, minW);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawSelection(ctx);
    drawOverlay(ctx);
  }

  let queued = false;
  DT.requestRender = function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; render(); });
  };

  // ---------- view ----------
  DT.zoomAt = function (sp, factor) {
    const v = DT.view, z = Math.max(0.02, Math.min(400, v.zoom * factor)), k = z / v.zoom;
    v.ox = sp.x - (sp.x - v.ox) * k;
    v.oy = sp.y - (sp.y - v.oy) * k;
    v.zoom = z;
    DT.refresh();
  };
  DT.fit = function () {
    const b = DT.contentBounds(DT.doc.shapes, true) || { x: 0, y: 0, w: 420, h: 297 };
    const W = stage.clientWidth, H = stage.clientHeight, pad = 30;
    const z = Math.max(0.02, Math.min(400, Math.min((W - 2 * pad) / b.w, (H - 2 * pad) / b.h)));
    DT.view.zoom = z;
    DT.view.ox = (W - b.w * z) / 2 - b.x * z;
    DT.view.oy = (H - b.h * z) / 2 - b.y * z;
    DT.refresh();
  };

  new ResizeObserver(DT.requestRender).observe(stage);
})();
