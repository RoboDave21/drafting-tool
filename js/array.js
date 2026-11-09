'use strict';
/*
 * array.js - arrays (round 22): copies of the selection in columns and rows (rectangular) or around a
 * centre (polar), set in a small panel with a live preview on the canvas, like AutoCAD's ARRAY.
 * While the panel is open the tool is 'array': the drawing can be zoomed and moved, a click only picks
 * the centre (after "Pick centre"), OK / Enter makes the copies (one undo step), Cancel / Esc nothing.
 * The result is one group whose members know their item number (arr: 0 = the original); the originals
 * also keep the settings (array), so "Edit array…" lays the copies out again from the original.
 */
(function () {
  const DT = window.DT;
  const $ = function (id) { return document.getElementById(id); };
  const MAX_COPIES = 1000, MAX_OBJECTS = 5000; // more would make the drawing slow; a message says so
  const pop = $('arrayPop');
  // job: { src: ids of the originals, gid: the array being edited (null: a new one), old: ids of its copies
  // (hidden while editing), sel0: the selection before, set: the settings, dirX / dirY / dirA: directions
  // (kept when a spacing is 0), picking: "Pick centre" is on, sig / copies: the preview }
  let job = null;
  let where = null; // where the panel was dragged to (kept while the window is open)
  let lastSet = null; // the settings of the last array made: Space (repeat, round 23) starts the next one with them

  // ---------- settings ----------
  // kind 'rect': cols, rows, dx, dy (world, signed; dy < 0 = rows go up), gap (fields show the gap
  // between copies instead of the spacing); kind 'polar': count, fill (degrees, > 0 = counter-clockwise,
  // 360 = a full circle), cx, cy (centre, from the middle of the originals, world), turn (copies turn).
  // Both kinds are kept, so switching the tab keeps the other one's values.
  function srcShapes() { return job ? job.src.map(DT.byId).filter(Boolean) : []; }
  function middle(src) { const b = DT.boundsOf(src); return b ? { x: b.x + b.w / 2, y: b.y + b.h / 2 } : { x: 0, y: 0 }; }
  function niceGap(v) { // a round real distance near v: 1, 2 or 5 times a power of ten
    const r = v * DT.doc.mmPerUnit;
    if (!(r > 0)) return 10 / DT.doc.mmPerUnit;
    const p = Math.pow(10, Math.floor(Math.log10(r))), m = r / p;
    return ((m < 2 ? 1 : m < 5 ? 2 : 5) * p) / DT.doc.mmPerUnit;
  }
  function defaults(src) {
    const b = DT.boundsOf(src), size = Math.max(b.w, b.h), gap = niceGap(size / 4);
    const round = function (v) { return Math.ceil((v + gap) / gap - 1e-9) * gap; }; // at least that gap, a round spacing
    const radius = Math.ceil((size * 1.2) / gap - 1e-9) * gap || gap; // a round diameter
    return { kind: 'rect', cols: 3, rows: 1, dx: round(b.w), dy: -round(b.h), gap: false, // side by side; rows go up (Y up)
      count: 6, fill: 360, cx: 0, cy: radius, turn: true }; // centre below: the original at the top of the circle
  }
  function items(st) { return st.kind === 'rect' ? st.cols * st.rows : st.count; }
  // the angle between neighbours, counter-clockwise positive: a full circle shares it out, an arc has a copy at both ends
  function stepOf(st) {
    const a = Math.max(-360, Math.min(360, st.fill));
    return Math.abs(a) >= 360 - 1e-9 ? ((a < 0 ? -1 : 1) * 360) / st.count : a / Math.max(1, st.count - 1);
  }
  function centreOf(st, src) { const m = middle(src); return { x: m.x + st.cx, y: m.y + st.cy }; }
  function problem(st, n) {
    const k = items(st) - 1;
    if (k > MAX_COPIES) return 'Too many copies: at most ' + MAX_COPIES + ' in one array.';
    if (k * n > MAX_OBJECTS) return 'Too many objects: at most ' + MAX_OBJECTS + ' copied objects in one array (' + k + ' copies of ' + n + ').';
    return '';
  }

  // The copies (not the originals) for the settings st. id(k, j): id of copy j of item k (preview), else new ids.
  function build(src, st, id) {
    const m = middle(src), out = [];
    const add = function (k, place) {
      src.forEach(function (o, j) {
        const s = DT.clone(o);
        s.id = id ? id(k, j) : DT.newId();
        delete s.locked; // copies can be moved, like pasted ones
        delete s.array;
        s.arr = k;
        place(s, o);
        out.push(s);
      });
    };
    if (st.kind === 'rect') {
      for (let r = 0; r < st.rows; r++) {
        for (let c = 0; c < st.cols; c++) {
          if (r || c) add(r * st.cols + c, function (s, o) { DT.moveFrom(s, o, c * st.dx, r * st.dy); });
        }
      }
    } else {
      const C = centreOf(st, src), step = stepOf(st);
      for (let k = 1; k < st.count; k++) {
        const deg = -k * step; // world angles turn clockwise on the screen (y down); the settings count counter-clockwise (Y up)
        add(k, function (s, o) {
          if (st.turn) DT.rotateShape(s, o, C, deg);
          else { const q = DT.rot(m.x - C.x, m.y - C.y, deg); DT.moveFrom(s, o, C.x + q.x - m.x, C.y + q.y - m.y); }
        });
      }
    }
    return out;
  }

  // ---------- arrays in the drawing ----------
  // The members of the array s belongs to (its group), or null when s is not in an array (any more):
  // every member must still know its item number and an original must hold the settings. A polar array
  // also has a snap point at its centre (round 23, arr: -1), made and placed by OK, never copied.
  const member = function (t) { return t.arr >= 0 || t.arr === -1; };
  DT.arrayOf = function (s) {
    if (!s || !s.group || !member(s)) return null;
    const m = DT.doc.shapes.filter(function (t) { return t.group === s.group; });
    if (!m.every(member) || !m.some(function (t) { return t.arr === 0 && t.array; })) return null;
    return m;
  };
  // a point that turns with the shape (for finding the centre of a polar array again)
  function anchor(s) {
    if (s.type === 'line' || s.type === 'dim' || s.type === 'conv' || s.type === 'call') return { x: s.x1, y: s.y1 };
    if (s.type === 'free') return { x: s.pts[0][0], y: s.pts[0][1] };
    if (s.type === 'path') return { x: s.rings[0][0][0], y: s.rings[0][0][1] };
    if (s.type === 'poly') return { x: s.contours[0][0].x, y: s.contours[0][0].y };
    return { x: s.x, y: s.y };
  }
  // The spacing or the centre as the copies lie now, if they still form the array (the whole array moved,
  // resized, turned or pasted at another scale); otherwise (for example the original alone was moved) the
  // stored settings stay. Checked with the first and the last copy.
  function measure(st, src, m) {
    const item = function (k) { const a = m.filter(function (t) { return t.arr === k; }); return a.length === src.length ? a : null; };
    const c0 = middle(src), tol = 1e-3 * Math.max(1, DT.boundsOf(m).w, DT.boundsOf(m).h);
    const near = function (p, q) { return Math.hypot(p.x - q.x, p.y - q.y) <= tol; };
    if (st.kind === 'rect') {
      const a = st.cols > 1 && item(1), z = st.cols > 1 && item(st.cols - 1);
      if (a && z) {
        const d = middle(a).x - c0.x, mz = middle(z);
        if (near(mz, { x: c0.x + (st.cols - 1) * d, y: c0.y })) st.dx = d;
      }
      const b = st.rows > 1 && item(st.cols), y = st.rows > 1 && item((st.rows - 1) * st.cols);
      if (b && y) {
        const d = middle(b).y - c0.y, my = middle(y);
        if (near(my, { x: c0.x, y: c0.y + (st.rows - 1) * d })) st.dy = d;
      }
      return;
    }
    const a = st.count > 1 && item(1), z = st.count > 1 && item(st.count - 1);
    if (!a || !z) return;
    const pt = function (it) { return st.turn ? anchor(it[0]) : middle(it); };
    const p0 = st.turn ? anchor(src[0]) : c0, p1 = pt(a);
    const t = (-stepOf(st) * Math.PI) / 180, co = Math.cos(t), si = Math.sin(t);
    const det = 2 - 2 * co; // p1 = C + R (p0 - C)  =>  (I - R) C = p1 - R p0
    if (det < 1e-9) return;
    const rx = p1.x - (co * p0.x - si * p0.y), ry = p1.y - (si * p0.x + co * p0.y);
    const C = { x: ((1 - co) * rx - si * ry) / det, y: (si * rx + (1 - co) * ry) / det };
    const q = DT.rot(p0.x - C.x, p0.y - C.y, -(st.count - 1) * stepOf(st));
    if (near(pt(z), { x: C.x + q.x, y: C.y + q.y })) { st.cx = C.x - c0.x; st.cy = C.y - c0.y; }
  }

  // ---------- starting and ending ----------
  // The Array button, Shift+A, the right-click menu: a new array of the selection, or, when the selection is
  // exactly one array, that array again.
  // again: Space (round 23): a new array starts with the settings of the last one made
  function start(again) {
    if (job) return;
    if (DT.remember) DT.remember('Array', function () { start(true); });
    const sel = DT.selected();
    if (!sel.length) return DT.toast('Select what you want to copy first, then choose Array.');
    const m = DT.arrayOf(sel[0]);
    if (m && m.length === sel.length && m.every(function (s) { return DT.sel.has(s.id); })) return edit(sel[0]);
    begin(sel, null, [], again === true && lastSet ? DT.clone(lastSet) : null);
  }
  function edit(s) {
    if (DT.remember) DT.remember('Array', function () { start(true); });
    const m = DT.arrayOf(s);
    if (!m) return start();
    const src = m.filter(function (t) { return t.arr === 0; });
    const st = Object.assign(defaults(src), DT.clone(src.find(function (t) { return t.array; }).array));
    measure(st, src, m);
    begin(src, s.group, m.filter(function (t) { return t.arr !== 0; }).map(function (t) { return t.id; }), st); // the copies and the centre point
  }
  function begin(src, gid, old, st) {
    if (src.some(DT.isPlan)) return DT.toast('Plans cannot be put into an array. Copy a plan with Ctrl+D, or right-click it: Use as object.');
    const sel0 = new Set(DT.sel);
    DT.setTool('array');
    st = st || defaults(src);
    job = { src: src.map(function (s) { return s.id; }), gid: gid, old: new Set(old), sel0: sel0, set: st,
      dirX: st.dx < 0 ? -1 : 1, dirY: st.dy > 0 ? 1 : -1, dirA: st.fill < 0 ? -1 : 1, picking: false, sig: null, copies: [] };
    DT.sel = new Set(job.src);
    pop.classList.add('open');
    if (where) place(where.x, where.y);
    else { const r = $('stage').getBoundingClientRect(); place(r.right - pop.offsetWidth - 16, r.top + 12); }
    show();
    DT.refresh();
    const first = $(st.kind === 'rect' ? 'arrCols' : 'arrCount');
    first.focus();
  }
  function place(x, y) {
    x = Math.max(4, Math.min(x, window.innerWidth - pop.offsetWidth - 4));
    y = Math.max(4, Math.min(y, window.innerHeight - pop.offsetHeight - 4));
    pop.style.left = x + 'px'; pop.style.top = y + 'px';
  }
  function close() { // the panel goes, nothing in the drawing changes
    job = null;
    pop.classList.remove('open');
    if (document.activeElement && pop.contains(document.activeElement)) document.activeElement.blur();
    forget();
    DT.overlay.snap = null;
  }
  function cancel() {
    if (!job) return;
    const sel0 = job.sel0;
    close();
    DT.setTool('select');
    DT.sel = new Set(Array.from(sel0).filter(function (id) { return DT.byId(id); }));
    DT.refresh();
  }
  function ok() {
    if (!job) return;
    readFocused();
    const src = srcShapes(), st = job.set;
    if (!src.length) return cancel();
    if (problem(st, src.length) || (!job.gid && items(st) < 2)) return;
    const gid = job.gid || 'g' + DT.newId(), copies = build(src, st);
    if (st.kind === 'polar') { // a snap point at the centre (round 23); an edited array keeps its point (id, name)
      const was = Array.from(job.old).map(DT.byId).find(function (t) { return t && t.arr === -1; }), C = centreOf(st, src);
      const c = { id: was ? was.id : DT.newId(), type: 'snap', x: C.x, y: C.y, arr: -1 }; // no name (round 23b, his wish: it is clear what it is)
      if (was && was.name) c.name = was.name;
      copies.push(c);
    }
    const mine = new Set(job.src.concat(Array.from(job.old)));
    const sh = DT.doc.shapes, top = Math.max.apply(null, src.map(function (s) { return sh.indexOf(s); }));
    const rest = sh.filter(function (s) { return !mine.has(s.id); });
    const before = sh.slice(0, top).filter(function (s) { return !mine.has(s.id); }).length; // where the top original was, like grouping
    const saved = DT.clone(st);
    lastSet = DT.clone(st);
    for (const s of src) { s.group = gid; s.arr = 0; s.array = DT.clone(saved); }
    for (const s of copies) s.group = gid;
    DT.doc.shapes = rest.slice(0, before).concat(src, copies, rest.slice(before));
    close();
    DT.setTool('select');
    DT.sel = new Set(src.concat(copies).map(function (s) { return s.id; }));
    DT.commit();
  }

  // ---------- the preview ----------
  // What render.js draws while the panel is open: the drawing with the copies of the preview right above
  // the top original, and without the old copies of an array being edited.
  function list() {
    const src = srcShapes();
    if (!src.length) return DT.doc.shapes;
    const sig = JSON.stringify(src) + JSON.stringify(job.set);
    if (sig !== job.sig) {
      job.sig = sig;
      job.err = problem(job.set, src.length);
      job.copies = job.err ? [] : build(src, job.set, function (k, j) { return '~a' + k + '.' + j; });
      info();
    }
    const top = src.reduce(function (a, s) { return DT.doc.shapes.indexOf(s) > DT.doc.shapes.indexOf(a) ? s : a; });
    const out = [];
    for (const s of DT.doc.shapes) {
      if (job.old.has(s.id)) continue;
      out.push(s);
      if (s === top) for (const c of job.copies) out.push(c);
    }
    return out;
  }
  // instead of the selection handles: a dashed frame around the originals; for a polar array its centre
  // (red cross) and the circle or arc the copies go along
  function draw(c) {
    const src = srcShapes(), b = DT.boundsOf(src);
    if (!b) return;
    const a = DT.toScreen(b), z = DT.view.zoom;
    c.strokeStyle = '#2563eb'; c.lineWidth = 1; c.setLineDash([4, 3]);
    c.strokeRect(a.x, a.y, b.w * z, b.h * z);
    c.setLineDash([]);
    if (job.set.kind !== 'polar') return;
    const C = DT.toScreen(centreOf(job.set, src)), m = DT.toScreen(middle(src));
    const r = Math.hypot(m.x - C.x, m.y - C.y), a0 = Math.atan2(m.y - C.y, m.x - C.x);
    const sweep = (Math.min(360, Math.abs(job.set.fill)) * Math.PI) / 180, ccw = job.set.fill > 0;
    if (r > 2) {
      c.strokeStyle = 'rgba(37,99,235,.55)'; c.setLineDash([6, 4]);
      c.beginPath(); c.arc(C.x, C.y, r, a0, ccw ? a0 - sweep : a0 + sweep, ccw); c.stroke();
      c.setLineDash([]);
    }
    c.strokeStyle = '#dc2626'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(C.x - 8, C.y); c.lineTo(C.x + 8, C.y); c.moveTo(C.x, C.y - 8); c.lineTo(C.x, C.y + 8); c.stroke();
    c.beginPath(); c.arc(C.x, C.y, 4, 0, Math.PI * 2); c.stroke();
    c.lineWidth = 1;
  }

  // ---------- the canvas while the panel is open: zoom and move as always, a click picks the centre ----------
  function snapped(e, wp) {
    if (!DT.snapOn || e.altKey) { DT.overlay.snap = null; return wp; }
    return DT.snapPoint(wp);
  }
  function setPicking(on) {
    job.picking = on;
    $('arrPick').classList.toggle('active', on);
    DT.canvas.style.cursor = on ? 'crosshair' : 'default';
    if (!on) DT.overlay.snap = null;
    DT.refresh();
  }
  function down(e, sp, wp) {
    if (!job || !job.picking) return;
    const p = snapped(e, wp), m = middle(srcShapes());
    job.set.cx = p.x - m.x; job.set.cy = p.y - m.y;
    setPicking(false);
    show();
  }
  function move(e, sp, wp) {
    if (!job || !job.picking) return;
    snapped(e, wp);
    DT.requestRender();
  }
  // keys while the panel is open and no field of it has the focus: Esc, Enter; Space, F and the wheel
  // still move the view; everything else waits until the array is made or cancelled.
  function key(e) {
    const k = e.key;
    if (k === 'Escape') { e.preventDefault(); if (job.picking) setPicking(false); else cancel(); return true; }
    if (k === 'Enter') { e.preventDefault(); ok(); return true; }
    if (k === ' ' || k === 'Alt' || k === 'Shift' || k === 'Control' || ((k === 'f' || k === 'F') && !e.ctrlKey)) return false;
    e.preventDefault();
    return true;
  }

  // ---------- the fields of the panel ----------
  // Every field shows a value of the settings; typing changes the preview at once. As in the style bar a click
  // selects the value; only what the field shows is worked out ("-2" is -2, round 110b), calculations and units work.
  // Spacing, gap and angle are shown without a sign; their direction is the arrow button next to them
  // (typing a negative value turns it round).
  const count = function (t) { const v = DT.calc(t, function (u) { return u ? NaN : 1; }); return Math.round(v); };
  const len = function (t) { return DT.parseLen(t); };
  const box = function () { return DT.boundsOf(srcShapes()) || { w: 0, h: 0 }; };
  const FIELDS = {
    arrCols: { parse: count, keys: ['cols'], get: function (st) { return st.cols; }, set: function (st, v) { if (!(v >= 1)) return false; st.cols = v; } },
    arrRows: { parse: count, keys: ['rows'], get: function (st) { return st.rows; }, set: function (st, v) { if (!(v >= 1)) return false; st.rows = v; } },
    arrCount: { parse: count, keys: ['count'], get: function (st) { return st.count; }, set: function (st, v) { if (!(v >= 1)) return false; st.count = v; } },
    arrDx: { parse: len, len: true, keys: ['dx'], dir: 'dirX',
      get: function (st) { return Math.abs(st.dx) - (st.gap ? box().w : 0); },
      set: function (st, v) { const d = v + (st.gap ? box().w : 0); if (d < 0) job.dirX = -job.dirX; st.dx = job.dirX * Math.abs(d); } },
    arrDy: { parse: len, len: true, keys: ['dy'], dir: 'dirY',
      get: function (st) { return Math.abs(st.dy) - (st.gap ? box().h : 0); },
      set: function (st, v) { const d = v + (st.gap ? box().h : 0); if (d < 0) job.dirY = -job.dirY; st.dy = job.dirY * Math.abs(d); } },
    arrFill: { parse: DT.parseAngle, angle: true, keys: ['fill'], dir: 'dirA',
      get: function (st) { return Math.abs(st.fill); },
      set: function (st, v) { if (!v) return false; if (v < 0) job.dirA = -job.dirA; st.fill = job.dirA * Math.min(360, Math.abs(v)); } },
    // the circle through the middle of the originals (round 22b, his wish): typing it moves the centre towards or
    // away from them along the same line; the originals stay where they are
    arrDiam: { parse: len, len: true, keys: ['cx', 'cy'],
      get: function (st) { return 2 * Math.hypot(st.cx, st.cy); },
      set: function (st, v) {
        if (!(v > 0)) return false;
        const r = Math.hypot(st.cx, st.cy);
        if (r < 1e-9) { st.cx = 0; st.cy = v / 2; } else { st.cx *= v / 2 / r; st.cy *= v / 2 / r; }
      } },
    arrCx: { parse: len, len: true, keys: ['cx'],
      get: function (st) { return DT.coordOf(centreOf(st, srcShapes())).x; },
      set: function (st, v) { st.cx = DT.originOf().x + v - middle(srcShapes()).x; } },
    arrCy: { parse: len, len: true, keys: ['cy'],
      get: function (st) { return DT.coordOf(centreOf(st, srcShapes())).y; },
      set: function (st, v) { st.cy = DT.originOf().y - v - middle(srcShapes()).y; } }
  };
  // how the fields step (DT.ui.stepper): spacing and gap not below 0 (typing a negative value still turns them round).
  // Round 54 (his wish: like the other fields, docs/design/fields.md): the counts by 1 (whole numbers only, Shift 10); the
  // distances like Size and Position: the wheel 1 unit, Up / Down 0.1 unit, Shift 10 / 1, the decimals kept; the angle like
  // the angle fields: round 74, 0.1° per key, 1° per wheel notch, Shift 1° / 10° (rounds 54 to 73: 1° / 15°).
  const DIST = { step: 0.1, big: 1, wheel: 1, wheelBig: 10, keep: true }, ANGLE = DIST;
  const STEPS = { arrCols: { step: 1, min: 1 }, arrRows: { step: 1, min: 1 }, arrCount: { step: 1, min: 1 },
    arrDx: Object.assign({ min: 0 }, DIST), arrDy: Object.assign({ min: 0 }, DIST), arrFill: Object.assign({ min: 1, max: 360 }, ANGLE),
    arrDiam: Object.assign({ pos: true }, DIST), arrCx: DIST, arrCy: DIST };
  function text(f, v) {
    if (f.len) return DT.fmt(v, false);
    if (f.angle) return String(Math.round(v * 1e4) / 1e4);
    return String(v);
  }
  // the value typed into el, from the value it showed when it got the focus (same rules as the style bar)
  function typedValue(el) {
    const f = FIELDS[el.id];
    return el.dataset.fresh === '0' ? f.parse(el.value) : DT.parseEntry(el.value, Number(el.dataset.now), f.parse);
  }
  // the field's own setting as it was when the field got the focus, then the typed value on top (an
  // unfinished entry such as "+" changes nothing)
  function apply(el) {
    const f = FIELDS[el.id], base = JSON.parse(el.dataset.base);
    const back = function () { for (const k of f.keys) job.set[k] = base.vals[k]; if (f.dir) job[f.dir] = base.dir; };
    back();
    const v = typedValue(el);
    if (isFinite(v) && f.set(job.set, v) !== false) return true;
    back();
    return false;
  }
  function mark(el) { // remembers what the field showed and its setting, for the next typing
    const f = FIELDS[el.id], vals = {};
    for (const k of f.keys) vals[k] = job.set[k];
    el.dataset.now = f.get(job.set);
    el.dataset.base = JSON.stringify({ vals: vals, dir: f.dir ? job[f.dir] : 0 });
  }
  function readFocused() { const el = document.activeElement; if (el && FIELDS[el.id] && job && el.dataset.base) apply(el); }
  function forget() { for (const id in FIELDS) { delete $(id).dataset.base; delete $(id).dataset.now; } }
  Object.keys(FIELDS).forEach(function (id) {
    const el = $(id);
    let focusing = false;
    el.addEventListener('mousedown', function () { focusing = document.activeElement !== el; });
    el.addEventListener('mouseup', function (e) { if (focusing) { e.preventDefault(); el.select(); } focusing = false; });
    el.addEventListener('focus', function () {
      if (!job) return;
      mark(el);
      el.dataset.fresh = '';
      el.select();
    });
    el.addEventListener('beforeinput', function () {
      if (el.dataset.fresh === '') el.dataset.fresh = el.selectionStart === 0 && el.selectionEnd === el.value.length ? '1' : '0';
    });
    el.addEventListener('input', function () { // the preview follows the typing; an unfinished entry ("+") changes nothing
      if (!el.value) el.dataset.fresh = '1';
      if (!job) return;
      if (!el.dataset.base) mark(el); // no focus event (the window was not active): from the value it shows
      apply(el);
      showDirs(job.set);
      DT.requestRender();
    });
    el.addEventListener('change', function () { if (job) { show(); el.value = text(FIELDS[id], FIELDS[id].get(job.set)); mark(el); } }); // an entry that did not count shows the value again
    el.addEventListener('blur', function () { delete el.dataset.base; }); // the next typing starts from what it shows then
    // Up / Down and the mouse wheel step the value (round 27, as in the style bar; the steps of round 54 in STEPS).
    // The preview follows; nothing is in the drawing before OK.
    DT.ui.stepper(el, Object.assign({ commit: false, run: function () {
      if (!job) return;
      el.dispatchEvent(new Event('input'));
      el.dispatchEvent(new Event('change'));
    } }, STEPS[id]));
  });
  const ICON_DIR = { // 16 px grid with 1 px lines, like the icons in ui.js (round 26c)
    right: '<path d="M2.5 8.5h11M10 5l3.5 3.5L10 12"/>', left: '<path d="M13.5 8.5h-11M6 5L2.5 8.5 6 12"/>',
    up: '<path d="M8.5 13.5v-11M5 6l3.5-3.5L12 6"/>', down: '<path d="M8.5 2.5v11M5 10l3.5 3.5L12 10"/>',
    // round 22b (his feedback "looks a bit weird"): an arc over the top around a centre dot, a filled head at its end
    // round 52b: the drawing in the middle of its 16 px square (it sat 1 px low and 1 px to the side, so at 125 / 150 % it
    // landed 1.5 screen px low in its button)
    cw: '<path d="M2 9.5a5 5 0 0 1 10 0"/><path d="M10 8.5h4l-2 3z" fill="currentColor"/><circle cx="7" cy="9.5" r="1" fill="currentColor" stroke="none"/>',
    ccw: '<path d="M14 9.5a5 5 0 0 0-10 0"/><path d="M2 8.5h4l-2 3z" fill="currentColor"/><circle cx="9" cy="9.5" r="1" fill="currentColor" stroke="none"/>'
  };
  const icon = function (k) { return '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">' + ICON_DIR[k] + '</svg>'; };
  function setDir(id, k, title) { // only when it changes: a new icon under the mouse between press and release would lose the click
    const b = $(id);
    if (b.dataset.k !== k) { b.dataset.k = k; b.innerHTML = icon(k); }
    b.title = title;
  }
  function showDirs(st) {
    setDir('arrDirX', job.dirX < 0 ? 'left' : 'right', job.dirX < 0 ? 'Columns go to the left. Click: to the right' : 'Columns go to the right. Click: to the left');
    setDir('arrDirY', job.dirY > 0 ? 'down' : 'up', job.dirY > 0 ? 'Rows go down. Click: up' : 'Rows go up. Click: down');
    setDir('arrDirA', st.fill < 0 ? 'cw' : 'ccw', st.fill < 0 ? 'Clockwise. Click: counter-clockwise' : 'Counter-clockwise. Click: clockwise');
  }
  // all fields, tabs and buttons from the settings (the field being typed in keeps its text)
  function show() {
    if (!job) return;
    const st = job.set;
    for (const id in FIELDS) {
      const el = $(id);
      if (document.activeElement !== el) el.value = text(FIELDS[id], FIELDS[id].get(st));
    }
    $('arrTabs').querySelectorAll('button').forEach(function (b) { b.classList.toggle('active', b.dataset.v === st.kind); });
    $('arrGapSeg').querySelectorAll('button').forEach(function (b) { b.classList.toggle('active', (b.dataset.v === '1') === !!st.gap); });
    $('arrRect').style.display = st.kind === 'rect' ? '' : 'none';
    $('arrPolar').style.display = st.kind === 'polar' ? '' : 'none';
    $('arrDxK').textContent = st.gap ? 'Gap X' : 'X';
    $('arrDyK').textContent = st.gap ? 'Gap Y' : 'Y';
    $('arrTurn').checked = !!st.turn;
    $('arrPick').classList.toggle('active', job.picking);
    $('arrTitle').textContent = job.gid ? 'Edit array' : 'Array';
    pop.querySelectorAll('.unitLen').forEach(function (u) { u.textContent = DT.doc.unit; });
    showDirs(st);
    info();
    DT.requestRender();
  }
  // the line under the fields: what will be made, or why not
  function info() {
    if (!job) return;
    const st = job.set, n = srcShapes().length, k = items(st), err = problem(st, n);
    let t;
    if (err) t = err;
    else if (k < 2) t = job.gid ? 'Only the original: OK removes the copies.' : 'Only the original: nothing to copy yet.';
    else if (st.kind === 'rect') t = st.cols + ' × ' + st.rows + ' = ' + k + ' (the original and ' + (k - 1) + (k === 2 ? ' copy' : ' copies') + ')';
    else t = k + ' around the centre, ' + Math.round(Math.abs(stepOf(st)) * 100) / 100 + '° apart (the original and ' + (k - 1) + (k === 2 ? ' copy' : ' copies') + ')';
    if (!err && k > 1 && n > 1) t += ', ' + n + ' objects each';
    $('arrInfo').textContent = t;
    $('arrInfo').classList.toggle('bad', !!err);
    $('arrOk').disabled = !!err || (!job.gid && k < 2);
  }
  function change(fn) { // a click on a tab, toggle or button of the panel
    if (!job) return;
    readFocused();
    fn(job.set);
    const el = document.activeElement;
    if (el && FIELDS[el.id]) { el.value = text(FIELDS[el.id], FIELDS[el.id].get(job.set)); mark(el); el.dataset.fresh = ''; }
    show();
  }
  $('arrTabs').querySelectorAll('button').forEach(function (b) {
    b.onclick = function () { change(function (st) { st.kind = b.dataset.v; if (st.kind !== 'polar' && job.picking) setPicking(false); }); };
  });
  $('arrGapSeg').querySelectorAll('button').forEach(function (b) { b.onclick = function () { change(function (st) { st.gap = b.dataset.v === '1'; }); }; });
  $('arrDirX').onclick = function () { change(function (st) { job.dirX = -job.dirX; st.dx = -st.dx; }); };
  $('arrDirY').onclick = function () { change(function (st) { job.dirY = -job.dirY; st.dy = -st.dy; }); };
  $('arrDirA').onclick = function () { change(function (st) { job.dirA = -job.dirA; st.fill = -st.fill; }); };
  $('arrTurn').onchange = function () { change(function (st) { st.turn = $('arrTurn').checked; }); };
  $('arrPick').onclick = function () { change(function () { setPicking(!job.picking); }); };
  $('arrOk').onclick = ok;
  $('arrCancel').onclick = cancel;
  $('arrClose').onclick = cancel;
  // Enter = OK, Esc = Cancel (or stops picking the centre), also inside the fields
  pop.addEventListener('keydown', function (e) {
    if (!job) return;
    if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); ok(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (job.picking) setPicking(false); else cancel(); }
  });
  // the panel can be dragged by its title
  $('arrHead').addEventListener('pointerdown', function (e) {
    if (e.target.closest('button')) return;
    const r = DT.motion.rect(pop), dx = e.clientX - r.left, dy = e.clientY - r.top;
    const mv = function (ev) { place(ev.clientX - dx, ev.clientY - dy); where = { x: parseFloat(pop.style.left), y: parseFloat(pop.style.top) }; };
    const up = function () { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
    e.preventDefault();
  });
  window.addEventListener('resize', function () { if (job) place(parseFloat(pop.style.left), parseFloat(pop.style.top)); });

  // Undo or Redo while the panel is open: the array is cancelled (nothing was made yet)
  const undo0 = DT.undo, redo0 = DT.redo;
  DT.undo = function () { if (job) cancel(); else undo0(); };
  DT.redo = function () { if (job) cancel(); else redo0(); };

  DT.array = {
    start: start, edit: edit, ok: ok, cancel: cancel, list: list, draw: draw, down: down, move: move, key: key,
    active: function () { return !!job; },
    picking: function () { return !!(job && job.picking); },
    stop: function () { if (job) close(); }, // another tool, tab or drawing: the panel goes without making anything
    settings: function () { return job && DT.clone(job.set); } // for tests
  };
})();
