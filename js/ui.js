'use strict';
/*
 * ui.js - toolbar, the always-visible style bar, size fields, dialogs for scale and
 * calibration, keyboard shortcuts. DT.ui.refresh() syncs all controls with the selection.
 */
(function () {
  const DT = window.DT;
  const $ = function (id) { return document.getElementById(id); };
  const svg = function (inner, size) {
    return '<svg width="' + (size || 20) + '" height="' + (size || 20) + '" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + inner + '</svg>';
  };

  const ICON = {
    select: '<path d="M5 3l10 7-4.5 1 2.5 5-2 1-2.5-5L5 15z"/>',
    pan: '<path d="M10 2v16M2 10h16M10 2L7.5 4.5M10 2l2.5 2.5M10 18l-2.5-2.5M10 18l2.5-2.5M2 10l2.5-2.5M2 10l2.5 2.5M18 10l-2.5-2.5M18 10l-2.5 2.5"/>',
    rect: '<rect x="3" y="5" width="14" height="10"/>',
    round: '<rect x="3" y="5" width="14" height="10" rx="3.5"/>',
    ellipse: '<circle cx="10" cy="10" r="7"/>',
    triangle: '<path d="M10 3l7 13H3z"/>',
    diamond: '<path d="M10 2l7 8-7 8-7-8z"/>',
    line: '<path d="M3 17L17 3"/>',
    arrow: '<path d="M3 17L17 3M17 3h-6M17 3v6"/>',
    text: '<path d="M4 4h12M10 4v13"/>',
    free: '<path d="M3 15c2-6 4-8 6-5s3 4 5 0 2-6 3-6"/>',
    dim: '<path d="M3 5v10M17 5v10M3 10h14M3 10l3-2M3 10l3 2M17 10l-3-2M17 10l-3 2"/>',
    measure: '<path d="M2.5 13.5l11-11 4 4-11 11zM6 10l1.5 1.5M8.5 7.5l2 2M11 5l1.5 1.5"/>'
  };
  const TOOLS = [
    ['select', 'Select and move (V)', 'v'], ['pan', 'Move the view (H, or hold Space)', 'h'], null,
    ['rect', 'Rectangle (R)', 'r'], ['round', 'Rounded rectangle', ''], ['ellipse', 'Circle / ellipse (C)', 'c'],
    ['triangle', 'Triangle', ''], ['diamond', 'Diamond', ''], null,
    ['line', 'Line (L)', 'l'], ['arrow', 'Arrow (A)', 'a'], ['free', 'Freehand line (P)', 'p'], null,
    ['text', 'Text (T)', 't'], null,
    ['dim', 'Dimension (D)', 'd'], ['measure', 'Measure a distance (M)', 'm']
  ];
  const HINTS = {
    select: 'Click a shape to select it. Drag to move. Double-click to type a label.',
    pan: 'Drag to move the view.',
    text: 'Click where the text should go.',
    line: 'Drag to draw. Hold Shift for 15° steps.',
    arrow: 'Drag to draw. Hold Shift for 15° steps.',
    free: 'Hold the mouse button and draw. End where you started to get a closed shape that can be filled.',
    dim: 'Click the first point and the second point (or drag between them), then move the mouse to place the dimension line and click. Shift: 15\u00b0 steps.',
    measure: 'Drag from one point to another, or click both points. Hold Shift for 15\u00b0 steps. The measurement is not part of the drawing.',
    calibrate: 'Click the first end of a distance you know, then the second end.',
    brush: 'Click the shape that should get the copied style.'
  };
  const PALETTE = ['#111827', '#6b7280', '#ffffff', '#dc2626', '#ea580c', '#facc15', '#16a34a', '#0d9488', '#2563eb', '#7c3aed', '#92400e'];
  const WIDTHS = [0.25, 0.5, 1, 2, 3];
  const FONT_SIZES = [6, 8, 10, 12, 14, 18, 24, 36, 48, 72];

  // One colour of the user's own choice, shared by the line, fill and text colour rows.
  let custom = '#0ea5e9';
  try { custom = localStorage.getItem('dt.custom') || custom; } catch (e) { /* storage not available */ }

  // Change the style: applies to the selection and becomes the style of the next shape.
  function apply(patch, commit) {
    for (const k in patch) if (k in DT.style) DT.style[k] = patch[k];
    for (const s of DT.selected()) DT.applyTo(s, patch);
    if (commit === false) DT.refresh(); else DT.commit();
  }

  // ---------- build the bars ----------
  const toolbar = $('toolbar');
  for (const t of TOOLS) {
    if (!t) { toolbar.appendChild(document.createElement('hr')); continue; }
    const b = document.createElement('button');
    b.dataset.tool = t[0]; b.title = t[1]; b.innerHTML = svg(ICON[t[0]]);
    b.onclick = function () { DT.setTool(t[0]); };
    toolbar.appendChild(b);
  }

  function addBtn(parent, html, title, data, onclick) {
    const b = document.createElement('button');
    b.innerHTML = html; b.title = title; b.dataset.v = data; b.onclick = onclick;
    parent.appendChild(b);
    return b;
  }
  for (const k of DT.KINDS) addBtn($('kindBtns'), svg(ICON[k], 16), 'Change the selected shape to this form', k, function () { apply({ kind: k }); });
  WIDTHS.forEach(function (w, i) {
    addBtn($('widthBtns'), svg('<path stroke-width="' + [1, 1.6, 2.6, 4, 6][i] + '" stroke-linecap="butt" d="M2 10h16"/>', 16), w + ' mm', w, function () { apply({ strokeWidth: w }); });
  });
  [['solid', ''], ['dash', '5 3'], ['dot', '0.1 3.5']].forEach(function (d) {
    addBtn($('dashBtns'), svg('<path stroke-width="2" stroke-dasharray="' + d[1] + '" d="M2 10h16"/>', 16), d[0], d[0], function () { apply({ dash: d[0] }); });
  });
  addBtn($('endBtns'), svg('<path d="M3 10h14"/>', 16), 'No arrowheads', 'none', function () { apply({ arrowStart: false, arrowEnd: false }); });
  addBtn($('endBtns'), svg('<path d="M3 10h14M17 10l-4-3.5M17 10l-4 3.5"/>', 16), 'Arrowhead at the end', 'end', function () { apply({ arrowStart: false, arrowEnd: true }); });
  addBtn($('endBtns'), svg('<path d="M3 10h14M17 10l-4-3.5M17 10l-4 3.5M3 10l4-3.5M3 10l4 3.5"/>', 16), 'Arrowheads at both ends', 'both', function () { apply({ arrowStart: true, arrowEnd: true }); });
  $('fontSize').add(new Option('', ''));
  $('fontSize').options[0].hidden = true;
  for (const f of FONT_SIZES) $('fontSize').add(new Option(f + ' pt', f));
  $('btnLock').innerHTML = svg('<rect x="4.5" y="9" width="11" height="8" rx="1.5"/><path d="M7 9V6.5a3 3 0 0 1 6 0V9"/>', 16);

  function setCustom(c) {
    custom = c.toLowerCase();
    document.querySelectorAll('.sw button.custom').forEach(function (b) { b.dataset.v = custom; b.style.background = custom; });
    document.querySelectorAll('.sw input[type=color]').forEach(function (i) { if (i !== document.activeElement) i.value = custom; });
  }
  // A row of colour buttons: optional "none", the fixed palette, the own colour and its picker.
  function buildSwatches(box, key, allowNone, onPick) {
    const mk = function (c) {
      const b = document.createElement('button');
      b.dataset.v = c;
      if (c === 'none') { b.className = 'none'; b.title = key === 'fill' ? 'No fill' : 'No line'; } else { b.style.background = c; b.title = c; }
      b.onclick = function () { const p = {}; p[key] = b.dataset.v; apply(p); if (onPick) onPick(); };
      box.appendChild(b);
      return b;
    };
    if (allowNone) mk('none');
    PALETTE.forEach(mk);
    const own = mk(custom);
    own.classList.add('custom');
    own.title = 'Your own colour. Change it with the colour picker next to it.';
    const inp = document.createElement('input');
    inp.type = 'color'; inp.value = custom; inp.title = 'Choose your own colour';
    inp.oninput = function () { setCustom(inp.value); const p = {}; p[key] = custom; apply(p, false); };
    inp.onchange = function () {
      setCustom(inp.value);
      try { localStorage.setItem('dt.custom', custom); } catch (e) { /* ignore */ }
      const p = {}; p[key] = custom; apply(p);
    };
    box.appendChild(inp);
  }
  buildSwatches($('strokeSw'), 'stroke', true);
  buildSwatches($('fillSw'), 'fill', true);

  // text colour: a small menu that opens under the "A" button
  const textPop = $('textPop');
  buildSwatches($('textSw'), 'textColor', false, function () { textPop.classList.remove('open'); });
  $('btnTextColor').onclick = function () {
    const r = this.getBoundingClientRect();
    textPop.style.left = r.left + 'px';
    textPop.style.top = r.bottom + 4 + 'px';
    textPop.classList.toggle('open');
  };
  document.addEventListener('mousedown', function (e) {
    if (!textPop.contains(e.target) && !$('btnTextColor').contains(e.target)) textPop.classList.remove('open');
  });

  // ---------- style and size fields ----------
  $('widthIn').onchange = function () {
    const v = DT.parseNum(this.value);
    if (v > 0) apply({ strokeWidth: Math.min(20, Math.max(0.05, v)) }); else DT.refresh();
  };
  $('fillOpacity').oninput = function () { apply({ fillOpacity: parseFloat(this.value) }, false); };
  $('fillOpacity').onchange = function () { apply({ fillOpacity: parseFloat(this.value) }); this.blur(); };
  // ---------- freehand options: a small panel next to the freehand tool ----------
  // It shows only while the mouse rests on the tool button or on the panel itself (the user found a
  // panel that stays open distracting). With a freehand line selected it shows and changes that line.
  const freePop = $('freePop'), freeBtn = document.querySelector('#toolbar [data-tool=free]');
  let freeHover = false, freeHoverTimer = 0;
  function freeHoverOn() { clearTimeout(freeHoverTimer); freeHover = true; refreshFreePop(); }
  function freeHoverOff() { freeHoverTimer = setTimeout(function () { freeHover = false; refreshFreePop(); }, 350); }
  freeBtn.addEventListener('mouseenter', freeHoverOn);
  freeBtn.addEventListener('mouseleave', freeHoverOff);
  freePop.addEventListener('mouseenter', freeHoverOn);
  freePop.addEventListener('mouseleave', freeHoverOff);

  // example stroke with mouse shake, drawn as it was drawn (grey) and smoothed (dark)
  const SAMPLE = (function () {
    const pts = [];
    let seed = 7;
    for (let i = 0; i <= 90; i++) {
      seed = (seed * 16807) % 2147483647;
      pts.push([5 + i * 1.55, 22 + Math.sin(i / 11) * 11 + (seed / 2147483647 - 0.5) * 5]);
    }
    return pts;
  })();
  function drawSmoothPreview(strength) {
    const c = $('smoothPreview'), cx = c.getContext('2d'), dpr = window.devicePixelRatio || 1;
    if (c.width !== 150 * dpr) { c.width = 150 * dpr; c.height = 44 * dpr; }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, 150, 44);
    const line = function (pts, color, w) {
      cx.beginPath();
      pts.forEach(function (p, i) { if (i) cx.lineTo(p[0], p[1]); else cx.moveTo(p[0], p[1]); });
      cx.strokeStyle = color; cx.lineWidth = w; cx.lineJoin = cx.lineCap = 'round'; cx.stroke();
    };
    line(SAMPLE, '#d1d5db', 1.2);
    line(DT.smoothPts(SAMPLE, strength, 1.5, false), '#111827', 1.8);
  }
  function refreshFreePop() {
    const selFree = DT.selected().filter(function (x) { return x.type === 'free'; });
    const show = freeHover;
    freePop.classList.toggle('open', show);
    if (!show) return;
    const r = freeBtn.getBoundingClientRect();
    freePop.style.left = r.right + 10 + 'px';
    freePop.style.top = Math.max(4, Math.min(r.top - 8, window.innerHeight - freePop.offsetHeight - 4)) + 'px'; // stay inside the window
    const v = selFree.length ? selFree[0].smooth || 0 : DT.style.smooth;
    setVal($('smoothIn'), v);
    $('smoothVal').textContent = v;
    drawSmoothPreview(v);
  }
  $('smoothIn').oninput = function () {
    const v = parseFloat(this.value);
    $('smoothVal').textContent = v;
    drawSmoothPreview(v);
    apply({ smooth: v }, false);
  };
  $('smoothIn').onchange = function () { apply({ smooth: parseFloat(this.value) }); this.blur(); };
  $('fontSize').onchange = function () { if (this.value) apply({ fontSize: parseFloat(this.value) }); this.blur(); };
  $('fontSizeIn').onchange = function () {
    const v = DT.parseNum(this.value);
    if (v > 0) apply({ fontSize: Math.min(500, Math.max(1, v)) }); else DT.refresh();
  };

  function single() { const s = DT.selected(); return s.length === 1 ? s[0] : null; }
  function lineLen(s) { return Math.hypot(s.x2 - s.x1, s.y2 - s.y1); }
  function lineAng(s) { return (Math.atan2(s.y2 - s.y1, s.x2 - s.x1) * 180) / Math.PI; }
  function setLine(s, len, ang) {
    const a = (ang * Math.PI) / 180;
    s.x2 = s.x1 + Math.cos(a) * len; s.y2 = s.y1 + Math.sin(a) * len;
  }
  $('geoW').onchange = function () {
    const s = single(), v = DT.parseLen(this.value);
    if (s && v > 0) {
      if (s.type === 'line') setLine(s, v, lineAng(s));
      else if (s.type === 'box') { if (s.lockAspect) s.h = (s.h * v) / s.w; s.w = v; }
      else if (s.type === 'free') scaleFree(s, v, null);
    }
    DT.commit();
  };
  $('geoH').onchange = function () {
    const s = single(), v = DT.parseLen(this.value);
    if (s && s.type === 'box' && v > 0) { if (s.lockAspect) s.w = (s.w * v) / s.h; s.h = v; }
    else if (s && s.type === 'free' && v > 0) scaleFree(s, null, v);
    DT.commit();
  };
  // freehand line: scale around its centre to the typed width or height
  function scaleFree(s, w, h) {
    const b = DT.aabb(s);
    let sx = w && b.w ? w / b.w : 1, sy = h && b.h ? h / b.h : 1;
    if (s.lockAspect) { if (w) sy = sx; else sx = sy; }
    DT.scalePts(s, s, b.x + b.w / 2, b.y + b.h / 2, sx, sy);
  }
  // proportion lock: stored on the shape, so each shape remembers it
  $('btnLock').onclick = function () {
    const boxes = DT.selected().filter(function (x) { return x.type === 'box' || x.type === 'free'; });
    if (!boxes.length) return;
    const on = !boxes[0].lockAspect;
    for (const b of boxes) b.lockAspect = on;
    DT.commit();
  };
  $('geoA').onchange = function () {
    const s = single(), v = DT.parseNum(this.value);
    if (s && !isNaN(v)) { if (s.type === 'line') setLine(s, lineLen(s), v); else s.rot = v; }
    DT.commit();
  };

  $('btnFront').onclick = function () { DT.order(true); };
  $('btnBack').onclick = function () { DT.order(false); };
  $('btnBrush').onclick = function () { DT.startBrush(); };

  // ---------- top bar ----------
  $('btnNew').onclick = function () { DT.io.newDoc(); };
  $('btnOpen').onclick = function () { DT.io.open(); };
  $('btnSave').onclick = function () { DT.io.save(false); };
  $('btnSaveAs').onclick = function () { DT.io.save(true); };
  $('btnImport').onclick = function () { DT.io.importBackground(); };
  $('btnExport').onclick = function () { DT.io.exportDialog(); };
  $('btnUndo').onclick = function () { DT.undo(); };
  $('btnRedo').onclick = function () { DT.redo(); };
  $('btnFit').onclick = function () { DT.fit(); };
  $('btnHelp').onclick = function () { $('dlgHelp').showModal(); };
  $('unitSel').onchange = function () { DT.doc.unit = this.value; this.blur(); DT.commit(); };

  // ---------- dialogs ----------
  // Opens a dialog and resolves with 'ok' or 'cancel' when it closes.
  function openDialog(dlg) {
    return new Promise(function (resolve) {
      dlg.returnValue = '';
      dlg.addEventListener('close', function () { resolve(dlg.returnValue || 'cancel'); }, { once: true });
      dlg.showModal();
    });
  }
  document.querySelectorAll('dialog .cancel').forEach(function (b) {
    b.onclick = function () { b.closest('dialog').close('cancel'); };
  });

  function scaleText() { return String(parseFloat(DT.doc.mmPerUnit.toFixed(DT.doc.mmPerUnit < 10 ? 2 : 1))); }
  function scaleDialog() {
    $('scaleN').value = scaleText();
    return openDialog($('dlgScale')).then(function (r) {
      if (r !== 'ok') return;
      const n = DT.parseNum($('scaleN').value);
      if (n > 0) { DT.doc.mmPerUnit = n; DT.commit(); }
    });
  }
  $('btnScale').onclick = scaleDialog;
  $('btnCalibrate').onclick = function () {
    $('dlgScale').close('calib');
    DT.setTool('calibrate');
  };

  function askCalibration(dist) {
    $('calibLen').value = '';
    $('calibUnit').value = DT.doc.unit;
    openDialog($('dlgCalib')).then(function (r) {
      const v = DT.parseNum($('calibLen').value);
      if (r === 'ok' && v > 0) {
        DT.doc.mmPerUnit = (v * DT.UNITS[$('calibUnit').value]) / dist;
        DT.toast('Scale set to 1:' + scaleText());
      }
      DT.setTool('select');
      DT.commit();
    });
  }

  let toastTimer = 0;
  DT.toast = function (msg, ms) {
    const t = $('toast');
    t.textContent = msg;
    t.style.display = 'block';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.style.display = 'none'; }, ms || 4000);
  };

  // ---------- keep all controls in sync ----------
  function setVal(el, v) { if (document.activeElement !== el) el.value = v; }
  function mark(box, v) {
    box.querySelectorAll('button').forEach(function (b) { b.classList.toggle('active', b.dataset.v === String(v)); });
  }
  function refresh() {
    const sel = DT.selected(), s = sel[0] || null, one = sel.length === 1 ? s : null;
    const val = function (k) { return s && s[k] != null ? s[k] : DT.style[k]; };

    document.querySelectorAll('#toolbar button').forEach(function (b) { b.classList.toggle('active', b.dataset.tool === DT.tool); });

    for (const pair of [['strokeSw', 'stroke'], ['fillSw', 'fill'], ['textSw', 'textColor']]) {
      const c = String(s && s.type === 'line' && pair[1] === 'fill' ? 'none' : val(pair[1])).toLowerCase();
      mark($(pair[0]), c);
      if (pair[1] === 'textColor') $('textColorA').style.borderBottomColor = c;
    }
    setVal($('fillOpacity'), val('fillOpacity'));
    mark($('widthBtns'), val('strokeWidth'));
    setVal($('widthIn'), val('strokeWidth'));
    mark($('dashBtns'), val('dash'));
    setVal($('fontSizeIn'), parseFloat(Number(val('fontSize')).toFixed(1)));
    $('fontSize').value = FONT_SIZES.indexOf(val('fontSize')) >= 0 ? val('fontSize') : '';

    const hasBox = sel.some(function (x) { return x.type === 'box'; });
    const line = sel.find(function (x) { return x.type === 'line'; });
    $('gKind').classList.toggle('off', !hasBox);
    mark($('kindBtns'), s && s.type === 'box' ? s.kind : '');
    $('gEnds').classList.toggle('off', !line);
    refreshFreePop();
    mark($('endBtns'), !line ? '' : line.arrowStart && line.arrowEnd ? 'both' : line.arrowEnd ? 'end' : 'none');

    const w = $('geoW'), h = $('geoH'), a = $('geoA');
    $('gGeo').classList.toggle('off', !one);
    const tp = one ? one.type : '';
    const lockable = sel.some(function (x) { return x.type === 'box' || x.type === 'free'; });
    w.disabled = !one || tp === 'text' || tp === 'dim';
    h.disabled = tp !== 'box' && tp !== 'free';
    a.disabled = !one || tp === 'dim' || tp === 'free';
    $('geoWLabel').textContent = tp === 'line' || tp === 'dim' ? 'L' : 'W';
    $('btnLock').disabled = !lockable;
    $('btnLock').classList.toggle('active', !!(s && (s.type === 'box' || s.type === 'free') && s.lockAspect));
    $('geoUnit').textContent = DT.doc.unit;
    if (!one) { w.value = h.value = a.value = ''; }
    else if (tp === 'line' || tp === 'dim') {
      setVal(w, DT.fmt(lineLen(one), false)); h.value = '';
      if (tp === 'dim') a.value = ''; else setVal(a, parseFloat(lineAng(one).toFixed(1)));
    } else if (tp === 'free') {
      const z = DT.size(one);
      setVal(w, DT.fmt(z.w, false)); setVal(h, DT.fmt(z.h, false)); a.value = '';
    } else {
      const z = DT.size(one);
      setVal(w, DT.fmt(z.w, false)); setVal(h, DT.fmt(z.h, false));
      setVal(a, parseFloat((one.rot || 0).toFixed(1)));
    }

    $('btnUndo').disabled = !DT.canUndo();
    $('btnRedo').disabled = !DT.canRedo();
    $('zoomLabel').textContent = Math.round((DT.view.zoom / (96 / 25.4)) * 100) + '%';
    $('btnScale').textContent = 'Scale 1:' + scaleText();
    setVal($('unitSel'), DT.doc.unit);
    $('fileName').textContent = DT.fileName + (DT.dirty ? ' *' : '');
    document.title = DT.fileName + (DT.dirty ? ' * ' : ' ') + '– Drafting Tool';
    $('btnBrush').classList.toggle('active', DT.tool === 'brush');

    $('hint').textContent = HINTS[DT.tool] || 'Drag to draw. Hold Shift for a square or circle. A single click places a default size.';
    let info = '';
    if (one && one.type === 'line') info = 'Length ' + DT.fmt(lineLen(one));
    else if (one && one.type === 'dim') info = 'Dimension ' + DT.fmt(lineLen(one));
    else if (one) { const z = DT.size(one); info = DT.fmt(z.w, false) + ' × ' + DT.fmt(z.h); }
    else if (sel.length > 1) info = sel.length + ' shapes selected';
    const me = DT.overlay.measure;
    if (me) {
      const dx = me.b.x - me.a.x, dy = me.b.y - me.a.y;
      info = 'Distance ' + DT.fmt(Math.hypot(dx, dy)) + '   horizontal ' + DT.fmt(Math.abs(dx)) + '   vertical ' + DT.fmt(Math.abs(dy)) +
        '   angle ' + parseFloat(((Math.atan2(-dy, dx) * 180) / Math.PI).toFixed(1)) + '\u00b0';
    }
    $('selInfo').textContent = info;
  }

  DT.ui = { refresh: refresh, askCalibration: askCalibration, scaleDialog: scaleDialog, openDialog: openDialog };

  // ---------- keyboard ----------
  // Buttons must not keep the keyboard focus, otherwise Space and Enter would press them again.
  document.addEventListener('click', function (e) {
    const b = e.target.closest('button');
    if (b && !b.closest('dialog')) b.blur();
  });

  const TOOL_KEYS = { v: 'select', h: 'pan', r: 'rect', c: 'ellipse', o: 'ellipse', l: 'line', a: 'arrow', t: 'text', m: 'measure', p: 'free', d: 'dim' };
  window.addEventListener('keydown', function (e) {
    if (document.querySelector('dialog[open]')) return;
    const t = e.target, k = e.key.length === 1 ? e.key.toLowerCase() : e.key, ctrl = e.ctrlKey || e.metaKey;
    if (t.tagName === 'TEXTAREA') return;
    if (t.tagName === 'SELECT' || (t.tagName === 'INPUT' && t.type === 'text')) {
      if (k === 'Enter' || k === 'Escape') t.blur();
      return;
    }
    let used = true;
    if (ctrl) {
      if (k === 'z') { if (e.shiftKey) DT.redo(); else DT.undo(); }
      else if (k === 'y') DT.redo();
      else if (k === 'c') DT.copy();
      else if (k === 'v') DT.paste();
      else if (k === 'x') { DT.copy(); DT.deleteSel(); }
      else if (k === 'd') DT.duplicate();
      else if (k === 'a') DT.selectAll();
      else if (k === 's') DT.io.save(e.shiftKey);
      else if (k === 'o') DT.io.open();
      else if (k === 'e') DT.io.exportDialog();
      else used = false;
    } else if (k === ' ') {
      if (!DT.spaceDown) { DT.spaceDown = true; DT.canvas.style.cursor = 'grab'; }
    } else if (TOOL_KEYS[k]) DT.setTool(TOOL_KEYS[k]);
    else if (k === 'f') DT.fit();
    else if (k === 'Delete' || k === 'Backspace') DT.deleteSel();
    else if (k === 'Escape') { DT.setTool('select'); DT.sel = new Set(); DT.refresh(); }
    else if (k === 'PageUp') DT.order(true);
    else if (k === 'PageDown') DT.order(false);
    else if (k.indexOf('Arrow') === 0) {
      const n = e.shiftKey ? 10 : 1;
      DT.nudge(k === 'ArrowLeft' ? -n : k === 'ArrowRight' ? n : 0, k === 'ArrowUp' ? -n : k === 'ArrowDown' ? n : 0);
    } else used = false;
    if (used) e.preventDefault();
  });
  window.addEventListener('keyup', function (e) {
    if (e.key === ' ' && DT.spaceDown) {
      DT.spaceDown = false;
      DT.canvas.style.cursor = DT.tool === 'pan' ? 'grab' : DT.tool === 'select' ? 'default' : 'crosshair';
      e.preventDefault();
    }
  });
  window.addEventListener('beforeunload', function (e) {
    if (DT.dirty) { e.preventDefault(); e.returnValue = ''; }
  });
})();
