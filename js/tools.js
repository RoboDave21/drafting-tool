'use strict';
/*
 * tools.js - everything the mouse does on the canvas: drawing, selecting, moving,
 * resizing, rotating, text editing, calibration, plus the edit commands
 * (copy, paste, delete, order).
 */
(function () {
  const DT = window.DT;
  const canvas = DT.canvas;
  const ta = document.getElementById('textedit');

  let drag = null; // what the current mouse drag is doing
  let calibA = null; // first calibration point
  let measA = null; // first point of a running measurement
  let brushStyle = null; // style picked up by "Copy style"
  DT.spaceDown = false;

  function pos(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function pick(wp) {
    const tol = 5 / DT.view.zoom, sh = DT.doc.shapes;
    for (let i = sh.length - 1; i >= 0; i--) if (DT.hit(sh[i], wp, tol)) return sh[i];
    return null;
  }
  function snapAngle(a, b) {
    const r = Math.hypot(b.x - a.x, b.y - a.y), step = Math.PI / 12;
    const ang = Math.round(Math.atan2(b.y - a.y, b.x - a.x) / step) * step;
    return { x: a.x + Math.cos(ang) * r, y: a.y + Math.sin(ang) * r };
  }
  function lineAngle(s) {
    return Math.round(((Math.atan2(s.y2 - s.y1, s.x2 - s.x1) * 180) / Math.PI) * 10) / 10;
  }
  function sizeLabel(s) {
    if (s.type === 'line') return DT.fmt(Math.hypot(s.x2 - s.x1, s.y2 - s.y1)) + '   ' + lineAngle(s) + '°';
    return DT.fmt(s.w, false) + ' × ' + DT.fmt(s.h);
  }

  // Apply style values to one shape; values that make no sense for its type are skipped.
  DT.applyTo = function (s, p) {
    for (const k in p) {
      const v = p[k];
      if (k === 'kind') { if (s.type === 'box') s.kind = v; }
      else if (k === 'stroke') { if (v !== 'none' || s.type !== 'line') s.stroke = v; }
      else if (k === 'strokeWidth' || k === 'dash') s[k] = v;
      else if (k === 'fill' || k === 'fillOpacity' || k === 'fontSize' || k === 'textColor') { if (s.type !== 'line') s[k] = v; }
      else if (k === 'arrowStart' || k === 'arrowEnd') { if (s.type === 'line') s[k] = v; }
    }
  };

  function makeShape(tool, a, b, shift) {
    const st = DT.style;
    const stroke = st.stroke === 'none' ? '#111827' : st.stroke;
    if (tool === 'line' || tool === 'arrow') {
      if (shift) b = snapAngle(a, b);
      return { type: 'line', x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: stroke,
        strokeWidth: st.strokeWidth, dash: st.dash, arrowStart: false, arrowEnd: tool === 'arrow' };
    }
    let w = Math.abs(b.x - a.x), h = Math.abs(b.y - a.y);
    if (shift) w = h = Math.max(w, h);
    return { type: 'box', kind: tool, x: a.x + (Math.sign(b.x - a.x) || 1) * w / 2, y: a.y + (Math.sign(b.y - a.y) || 1) * h / 2,
      w: w, h: h, rot: 0, stroke: st.stroke, strokeWidth: st.strokeWidth, dash: st.dash,
      fill: st.fill, fillOpacity: st.fillOpacity, fontSize: st.fontSize, textColor: st.textColor, text: '' };
  }

  DT.setTool = function (t) {
    if (DT.editingId) ta.blur();
    DT.tool = t;
    calibA = null; measA = null; drag = null;
    DT.draft = null;
    DT.overlay = {};
    if (t !== 'select' && t !== 'pan') DT.sel = new Set(); // style clicks now set the style of the next shape
    canvas.style.cursor = t === 'select' ? 'default' : t === 'pan' ? 'grab' : t === 'text' ? 'text' : 'crosshair';
    DT.refresh();
  };

  DT.startBrush = function () {
    const s = DT.selected()[0];
    if (!s) return DT.toast('Select the shape whose style you want to copy first.');
    brushStyle = {};
    for (const k of ['stroke', 'strokeWidth', 'dash', 'fill', 'fillOpacity', 'fontSize', 'textColor']) if (s[k] != null) brushStyle[k] = s[k];
    DT.setTool('brush');
  };

  // ---------- text editing ----------
  let editOrig = '';
  function placeEditor() {
    const s = DT.byId(DT.editingId);
    if (!s) return;
    const p = DT.toScreen(s), lines = ta.value.split('\n');
    ta.style.left = p.x + 'px';
    ta.style.top = p.y + 'px';
    ta.style.fontSize = Math.max(11, DT.fontMm(s) * DT.view.zoom) + 'px';
    ta.rows = lines.length;
    ta.cols = Math.max(6, Math.max.apply(null, lines.map(function (l) { return l.length; })) + 2);
  }
  DT.startTextEdit = function (s) {
    DT.editingId = s.id;
    editOrig = s.text || '';
    ta.value = editOrig;
    ta.style.display = 'block';
    placeEditor();
    ta.focus();
    ta.select();
    DT.refresh();
  };
  function finishEdit(keep) {
    if (!DT.editingId) return;
    const s = DT.byId(DT.editingId);
    DT.editingId = null;
    ta.style.display = 'none';
    if (s) {
      s.text = keep ? ta.value.replace(/\s+$/, '') : editOrig;
      if (s.type === 'text' && !s.text) {
        DT.doc.shapes.splice(DT.doc.shapes.indexOf(s), 1);
        DT.sel.delete(s.id);
      }
    }
    DT.commit();
  }
  ta.addEventListener('blur', function () { finishEdit(true); });
  ta.addEventListener('input', placeEditor);
  ta.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ta.blur(); }
    else if (e.key === 'Escape') finishEdit(false);
  });

  // ---------- mouse ----------
  function downSelect(e, sp, wp) {
    const sel = DT.selected();
    if (sel.length === 1) {
      const s = sel[0];
      const h = DT.handles(s).find(function (h) { return Math.hypot(h.x - sp.x, h.y - sp.y) <= 8; });
      if (h) {
        if (h.id === 'rot') drag = { mode: 'rotate', s: s };
        else if (h.id === 'size') drag = { mode: 'resize', s: s, o: DT.clone(s), hx: h.hx, hy: h.hy,
          anchor: DT.toWorld(s, { x: (-h.hx * s.w) / 2, y: (-h.hy * s.h) / 2 }) };
        else drag = { mode: 'endpoint', s: s, which: h.id };
        return;
      }
    }
    const hit = pick(wp);
    if (hit) {
      let clickSelect = null;
      if (e.shiftKey) {
        if (DT.sel.has(hit.id)) DT.sel.delete(hit.id); else DT.sel.add(hit.id);
        DT.refresh();
        if (!DT.sel.has(hit.id)) return;
      } else if (!DT.sel.has(hit.id)) {
        DT.sel = new Set([hit.id]);
      } else if (DT.sel.size > 1) {
        clickSelect = hit.id;
      }
      drag = { mode: 'move', a: wp, sp: sp, moved: false, origs: DT.selected().map(DT.clone), clickSelect: clickSelect };
      DT.refresh();
      return;
    }
    if (!e.shiftKey) DT.sel = new Set();
    drag = { mode: 'marquee', a: wp, base: new Set(DT.sel) };
    DT.overlay.marquee = { a: wp, b: wp };
    DT.refresh();
  }

  function finishCalib(b) {
    const a = calibA, dist = Math.hypot(b.x - a.x, b.y - a.y);
    calibA = null; drag = null;
    if (dist <= 0) return;
    DT.overlay = { calib: { a: a, b: b } };
    DT.requestRender();
    DT.ui.askCalibration(dist);
  }

  canvas.addEventListener('mousedown', function (e) { if (e.button === 1) e.preventDefault(); });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  canvas.addEventListener('pointerdown', function (e) {
    if (DT.editingId) ta.blur();
    const sp = pos(e), wp = DT.fromScreen(sp), t = DT.tool;
    if (e.button === 1 || (e.button === 0 && (DT.spaceDown || t === 'pan'))) {
      canvas.setPointerCapture(e.pointerId);
      drag = { mode: 'pan', sx: sp.x, sy: sp.y, ox: DT.view.ox, oy: DT.view.oy };
      canvas.style.cursor = 'grabbing';
      return;
    }
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    if (t === 'select') return downSelect(e, sp, wp);
    if (t === 'brush') {
      const hit = pick(wp);
      if (hit && brushStyle) { DT.applyTo(hit, brushStyle); DT.sel = new Set([hit.id]); DT.commit(); }
      DT.tool = 'select'; canvas.style.cursor = 'default'; DT.refresh();
      return;
    }
    if (t === 'calibrate') {
      if (!calibA) { calibA = wp; drag = { mode: 'calib', sp: sp }; }
      else finishCalib(e.shiftKey ? snapAngle(calibA, wp) : wp);
      return;
    }
    if (t === 'measure') { // drag from point to point, or click the two points one after the other
      if (!measA) { measA = wp; DT.overlay.measure = { a: wp, b: wp }; drag = { mode: 'measure', sp: sp }; }
      else { DT.overlay.measure.b = e.shiftKey ? snapAngle(measA, wp) : wp; measA = null; }
      DT.refresh();
      return;
    }
    if (t === 'text') { drag = { mode: 'text', a: wp }; return; }
    drag = { mode: 'draw', a: wp, sp: sp, moved: false };
    DT.draft = makeShape(t, wp, wp, false);
  });

  canvas.addEventListener('pointermove', function (e) {
    const sp = pos(e);
    let wp = DT.fromScreen(sp);
    if (calibA) {
      if (e.shiftKey) wp = snapAngle(calibA, wp);
      DT.overlay.calib = { a: calibA, b: wp };
      DT.overlay.label = { text: 'At the current scale: ' + DT.fmt(Math.hypot(wp.x - calibA.x, wp.y - calibA.y)), x: sp.x, y: sp.y };
      DT.requestRender();
      return;
    }
    if (measA) {
      DT.overlay.measure.b = e.shiftKey ? snapAngle(measA, wp) : wp;
      DT.refresh();
      return;
    }
    if (!drag) {
      if (DT.tool === 'select' && !DT.spaceDown) canvas.style.cursor = pick(wp) ? 'move' : 'default';
      return;
    }
    const d = drag, s = d.s;
    if (d.mode === 'pan') {
      DT.view.ox = d.ox + sp.x - d.sx;
      DT.view.oy = d.oy + sp.y - d.sy;
    } else if (d.mode === 'draw') {
      if (Math.hypot(sp.x - d.sp.x, sp.y - d.sp.y) > 3) d.moved = true;
      DT.draft = makeShape(DT.tool, d.a, wp, e.shiftKey);
      DT.overlay.label = { text: sizeLabel(DT.draft), x: sp.x, y: sp.y };
    } else if (d.mode === 'move') {
      if (Math.hypot(sp.x - d.sp.x, sp.y - d.sp.y) > 3) d.moved = true;
      if (!d.moved) return;
      let dx = wp.x - d.a.x, dy = wp.y - d.a.y;
      if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
      for (const o of d.origs) {
        const t = DT.byId(o.id);
        if (t.type === 'line') { t.x1 = o.x1 + dx; t.y1 = o.y1 + dy; t.x2 = o.x2 + dx; t.y2 = o.y2 + dy; }
        else { t.x = o.x + dx; t.y = o.y + dy; }
      }
    } else if (d.mode === 'resize') {
      const o = d.o, v = DT.rot(wp.x - d.anchor.x, wp.y - d.anchor.y, -o.rot);
      let nw = d.hx ? Math.abs(v.x) : o.w, nh = d.hy ? Math.abs(v.y) : o.h;
      if (e.shiftKey || o.lockAspect) { // keep the proportions
        if (d.hx && d.hy) {
          const k = Math.max(nw / o.w, nh / o.h);
          nw = o.w * k; nh = o.h * k;
          v.x = (Math.sign(v.x) || d.hx) * nw; v.y = (Math.sign(v.y) || d.hy) * nh;
        } else if (d.hx) nh = (o.h * nw) / o.w;
        else nw = (o.w * nh) / o.h;
      }
      const c = DT.rot(d.hx ? v.x / 2 : 0, d.hy ? v.y / 2 : 0, o.rot);
      s.x = d.anchor.x + c.x; s.y = d.anchor.y + c.y;
      s.w = Math.max(nw, 0.01); s.h = Math.max(nh, 0.01);
      DT.overlay.label = { text: sizeLabel(s), x: sp.x, y: sp.y };
    } else if (d.mode === 'rotate') {
      let a = (Math.atan2(wp.y - s.y, wp.x - s.x) * 180) / Math.PI + 90;
      a = e.shiftKey ? Math.round(a / 15) * 15 : Math.round(a * 10) / 10;
      if (a > 180) a -= 360;
      s.rot = a;
      DT.overlay.label = { text: a + '°', x: sp.x, y: sp.y };
    } else if (d.mode === 'endpoint') {
      const other = d.which === 'p1' ? { x: s.x2, y: s.y2 } : { x: s.x1, y: s.y1 };
      if (e.shiftKey) wp = snapAngle(other, wp);
      if (d.which === 'p1') { s.x1 = wp.x; s.y1 = wp.y; } else { s.x2 = wp.x; s.y2 = wp.y; }
      DT.overlay.label = { text: sizeLabel(s), x: sp.x, y: sp.y };
    } else if (d.mode === 'marquee') {
      DT.overlay.marquee.b = wp;
      const x0 = Math.min(d.a.x, wp.x), x1 = Math.max(d.a.x, wp.x), y0 = Math.min(d.a.y, wp.y), y1 = Math.max(d.a.y, wp.y);
      DT.sel = new Set(d.base);
      for (const t of DT.doc.shapes) {
        const b = DT.aabb(t);
        if (b.x <= x1 && b.x + b.w >= x0 && b.y <= y1 && b.y + b.h >= y0) DT.sel.add(t.id);
      }
    }
    DT.refresh();
  });

  function pointerUp(e) {
    if (!drag) return;
    const d = drag, sp = pos(e), wp = DT.fromScreen(sp);
    drag = null;
    DT.overlay.label = null;
    if (d.mode === 'pan') {
      canvas.style.cursor = DT.tool === 'pan' || DT.spaceDown ? 'grab' : 'default';
    } else if (d.mode === 'measure') {
      if (measA && Math.hypot(sp.x - d.sp.x, sp.y - d.sp.y) > 5) { measA = null; DT.refresh(); }
    } else if (d.mode === 'calib') {
      drag = null;
      if (calibA && Math.hypot(sp.x - d.sp.x, sp.y - d.sp.y) > 5) finishCalib(e.shiftKey ? snapAngle(calibA, wp) : wp);
    } else if (d.mode === 'text') {
      const st = DT.style;
      const s = { id: DT.newId(), type: 'text', x: d.a.x, y: d.a.y, rot: 0, text: '',
        textColor: st.textColor, fontSize: st.fontSize, // a new text block starts without border and background
        stroke: 'none', strokeWidth: st.strokeWidth, dash: st.dash, fill: 'none', fillOpacity: 1 };
      DT.doc.shapes.push(s);
      DT.setTool('select');
      DT.sel = new Set([s.id]);
      DT.startTextEdit(s);
    } else if (d.mode === 'draw') {
      let s = DT.draft;
      const tool = DT.tool;
      if (!d.moved) { // a plain click places a shape of a handy default size
        const k = 50 / DT.view.zoom, a = d.a;
        s = tool === 'line' || tool === 'arrow'
          ? makeShape(tool, { x: a.x - k, y: a.y }, { x: a.x + k, y: a.y }, false)
          : makeShape(tool, { x: a.x - k, y: a.y - k }, { x: a.x + k, y: a.y + k }, false);
      }
      s.id = DT.newId();
      DT.doc.shapes.push(s);
      DT.setTool('select');
      DT.sel = new Set([s.id]);
      DT.commit();
    } else if (d.mode === 'move') {
      if (d.moved) DT.commit();
      else if (d.clickSelect) { DT.sel = new Set([d.clickSelect]); DT.refresh(); }
    } else if (d.mode === 'marquee') {
      DT.overlay.marquee = null;
      DT.refresh();
    } else {
      DT.commit();
    }
  }
  canvas.addEventListener('pointerup', pointerUp);
  canvas.addEventListener('pointercancel', pointerUp);

  canvas.addEventListener('dblclick', function (e) {
    if (DT.tool !== 'select') return;
    const s = pick(DT.fromScreen(pos(e)));
    if (s && s.type !== 'line') { DT.sel = new Set([s.id]); DT.startTextEdit(s); }
  });

  canvas.addEventListener('wheel', function (e) {
    e.preventDefault();
    if (DT.editingId) ta.blur();
    const dy = Math.max(-200, Math.min(200, e.deltaY * (e.deltaMode === 1 ? 33 : 1)));
    DT.zoomAt(pos(e), Math.exp(-dy * 0.0015));
  }, { passive: false });

  // ---------- edit commands ----------
  let clipboard = [], pasteN = 0;
  function addCopies(list, n) {
    const off = (12 * n) / DT.view.zoom, ids = [];
    for (const o of list) {
      const s = DT.clone(o);
      s.id = DT.newId();
      if (s.type === 'line') { s.x1 += off; s.y1 += off; s.x2 += off; s.y2 += off; } else { s.x += off; s.y += off; }
      DT.doc.shapes.push(s);
      ids.push(s.id);
    }
    DT.sel = new Set(ids);
    DT.commit();
  }
  DT.copy = function () { if (DT.sel.size) { clipboard = DT.selected().map(DT.clone); pasteN = 0; } };
  DT.paste = function () { if (clipboard.length) addCopies(clipboard, ++pasteN); };
  DT.duplicate = function () { if (DT.sel.size) addCopies(DT.selected(), 1); };
  DT.deleteSel = function () {
    if (!DT.sel.size) return;
    DT.doc.shapes = DT.doc.shapes.filter(function (s) { return !DT.sel.has(s.id); });
    DT.sel = new Set();
    DT.commit();
  };
  DT.selectAll = function () {
    DT.sel = new Set(DT.doc.shapes.map(function (s) { return s.id; }));
    DT.refresh();
  };
  DT.nudge = function (dx, dy) {
    if (!DT.sel.size) return;
    const k = 1 / DT.view.zoom;
    for (const s of DT.selected()) {
      if (s.type === 'line') { s.x1 += dx * k; s.y1 += dy * k; s.x2 += dx * k; s.y2 += dy * k; }
      else { s.x += dx * k; s.y += dy * k; }
    }
    DT.commit();
  };
  DT.order = function (front) {
    if (!DT.sel.size) return;
    const a = DT.doc.shapes.filter(function (s) { return DT.sel.has(s.id); });
    const b = DT.doc.shapes.filter(function (s) { return !DT.sel.has(s.id); });
    DT.doc.shapes = front ? b.concat(a) : a.concat(b);
    DT.commit();
  };
})();
