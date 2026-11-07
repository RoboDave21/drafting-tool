'use strict';
/*
 * trim.js - round 39: three drafting tools. Cut (like AutoCAD's quick TRIM: every other object is a cutting edge; the
 * piece under the mouse up to the next crossings shows red, a click removes it, a drag cuts every piece it crosses),
 * Extend (the end nearer the mouse grows to the next object, shown dashed) and Offset (a parallel copy at a typed
 * distance on the clicked side). Shift swaps Cut and Extend. tools.js passes the mouse here while one of them is
 * active ('cut', 'extend', 'offset'); the geometry is in trimgeom.js (DT.geom).
 */
(function () {
  const DT = window.DT, G = DT.geom, canvas = DT.canvas;
  const TOOLS = ['cut', 'extend', 'offset'];
  const TOL = 6; // screen px: how near the mouse must be to a line
  const T = DT.trim = {};
  T.owns = function (t) { return TOOLS.indexOf(t) >= 0; };

  let mouse = null; // the last mouse position on the canvas: { sp, wp, alt }
  let shift = false;
  let hover = null; // what a click would do: { mode: 'cut', id, piece, locked } or { mode: 'extend', id, res, locked }
  let stroke = null; // a drag: { pts (world), sp, last, moved, mode, items }
  let off = null; // Offset once the object is clicked: { id, at (world), text, fresh, m, d, res }
  let note = ''; // a hint for the bottom bar instead of the tool's own (nothing ahead, locked)

  // the distance of the last offset, in real mm (kept in the browser, like the other tool choices)
  function lastDist() { try { const v = parseFloat(localStorage.getItem('dt.offset')); return v > 0 ? v : 0; } catch (e) { return 0; } }
  function keepDist(world) { try { localStorage.setItem('dt.offset', String(world * DT.doc.mmPerUnit)); } catch (e) { /* this window only */ } }

  function mode() { // what the mouse does now: Shift swaps Cut and Extend
    if (DT.tool === 'offset') return 'offset';
    const cut = DT.tool === 'cut';
    return shift === cut ? 'extend' : 'cut';
  }
  T.reset = function () { hover = null; stroke = null; off = null; note = ''; };
  T.busy = function () { return !!(stroke || off); };
  T.note = function () { return T.owns(DT.tool) ? note : ''; };
  // which hint of ui.js the bottom bar shows (Shift swaps Cut and Extend; Offset has a second step)
  T.hintKey = function () {
    if (!T.owns(DT.tool)) return null;
    if (DT.tool === 'offset') return off ? 'offsetside' : 'offset';
    return mode();
  };

  // ---------- pointers: white with a black edge like the others (tools-pointers.js); a pick box with a small sign ----------
  function cursor(parts, fallback) {
    const box = [{ l: [11.5, 11.5, 20.5, 11.5, 1] }, { l: [20.5, 11.5, 20.5, 20.5, 1] }, { l: [20.5, 20.5, 11.5, 20.5, 1] }, { l: [11.5, 20.5, 11.5, 11.5, 1] }];
    const all = box.concat(parts), set = [1, 1.25, 1.5, 2, 3].map(function (k) { return 'url("data:image/svg+xml,' + encodeURIComponent(DT.cursorSvg(all, k)) + '") ' + k + 'x'; }).join(', ');
    for (const f of ['image-set', '-webkit-image-set']) { const v = f + '(' + set + ') 16 16, ' + fallback; if (window.CSS && CSS.supports('cursor', v)) return v; }
    return 'url("data:image/svg+xml,' + encodeURIComponent(DT.cursorSvg(all, 1)) + '") 16 16, ' + fallback;
  }
  const ring = function (cx, cy, r) { return [{ a: [cx, cy, r, 0, 180, 1.2] }, { a: [cx, cy, r, 180, 359.9, 1.2] }]; };
  // Cut: scissors below the box; Extend: an arrow up to a bar; Offset: two parallel lines
  const CUT_CURSOR = cursor([{ l: [27, 25.5, 23.5, 19, 1.2] }, { l: [23.5, 25.5, 27, 19, 1.2] }].concat(ring(22.6, 28, 2), ring(27.9, 28, 2)), 'crosshair');
  const EXTEND_CURSOR = cursor([{ l: [20.5, 26.5, 27, 26.5, 1.2] }, { p: [[29, 26.5], [26, 23.8], [26, 29.2]] }, { l: [30.5, 22.5, 30.5, 30.5, 1.2] }], 'crosshair');
  const OFFSET_CURSOR = cursor([{ l: [21.5, 29.5, 29.5, 21.5, 1.2] }, { l: [21.5, 24.5, 24.5, 21.5, 1.2] }], 'crosshair');
  T.CURSORS = { cut: CUT_CURSOR, extend: EXTEND_CURSOR, offset: OFFSET_CURSOR }; // for tests

  // ---------- what is under the mouse ----------
  function hasLine(s) { return s.type === 'line' || (s.stroke && s.stroke !== 'none'); }
  function cuttable(s) { return (s.type === 'line' || s.type === 'free' || s.type === 'box' || s.type === 'conv' || (s.type === 'poly' && s.contours.length === 1)) && hasLine(s); } // round 43: pipes too; round 57: conveyors
  function near(s, wp, pad) {
    const b = DT.aabb(s);
    return wp.x >= b.x - pad && wp.x <= b.x + b.w + pad && wp.y >= b.y - pad && wp.y <= b.y + b.h + pad;
  }
  // the line or shape outline nearest to the mouse (within TOL px); the topmost when equally near
  function lineAt(wp, ok, endPad) {
    const tol = TOL / DT.view.zoom, sh = DT.doc.shapes;
    let best = null;
    for (let i = sh.length - 1; i >= 0; i--) {
      const s = sh[i];
      if (!ok(s)) continue;
      const ph = s.pipe ? DT.pipeGeom(s).h : s.type === 'conv' ? DT.convGeom(s).W / 2 : 0; // round 43: a pipe is found anywhere on its body (its chain is the centre line); round 57: a conveyor too
      const pad = tol + ph + (s.strokeWidth || 0) / 2;
      if (!near(s, wp, Math.max(pad, endPad || 0))) continue;
      const q = G.nearest(s, wp);
      if (!q) continue;
      let d = q.d <= pad ? q.d : Infinity;
      // on a pipe's body a thin line lying within reach still wins (the pipe can be pointed at anywhere else)
      if ((s.pipe || s.type === 'conv') && d < Infinity) d = tol * 0.999 + Math.max(0, d - ph - (s.strokeWidth || 0) / 2);
      if (endPad && d === Infinity) { // Extend: also just beyond an end
        const ch = G.chain(s), a = G.at(ch.prims[0], 0), b = G.at(ch.prims[ch.prims.length - 1], 1);
        const e = Math.min(Math.hypot(a.x - wp.x, a.y - wp.y), Math.hypot(b.x - wp.x, b.y - wp.y));
        if (e <= endPad) d = pad + e;
      }
      if (d < Infinity && (!best || d < best.d - 1e-12)) best = { s: s, d: d };
    }
    return best && best.s;
  }
  function lockedNote(what) { return 'This object is locked: it is not ' + what + ', but it still counts as an edge. Unlock it first (Lock).'; }
  const NOTHING = 'Nothing lies ahead of this end, so it cannot be extended.';
  function update() {
    const was = note;
    hover = null; note = '';
    if (mouse && !stroke && DT.tool !== 'offset') {
      const m = mode(), wp = mouse.wp;
      if (m === 'cut') {
        const s = lineAt(wp, cuttable);
        if (s) {
          hover = { mode: 'cut', id: s.id, piece: G.cutPiece(s, wp), locked: !!s.locked };
          if (s.locked) note = lockedNote('cut');
        }
      } else {
        const s = lineAt(wp, function (x) { return G.extendable(x) && hasLine(x); }, 14 / DT.view.zoom);
        if (s) {
          const which = G.nearEnd(s, wp), r = G.extend(s, which);
          hover = { mode: 'extend', id: s.id, res: r, locked: !!s.locked };
          if (s.locked) note = lockedNote('extended');
          else if (r && r.none) note = NOTHING;
        }
      }
    }
    if (DT.tool !== 'offset') canvas.style.cursor = mode() === 'cut' ? CUT_CURSOR : EXTEND_CURSOR;
    if (note !== was) DT.refresh(); else DT.requestRender();
  }
  // Shift pressed or let go without moving the mouse: the other tool at once
  function setShift(on) {
    if (shift === on || !T.owns(DT.tool)) return;
    shift = on;
    if (DT.tool === 'offset') return;
    if (stroke) { stroke.mode = mode(); strokeItems(); DT.requestRender(); } else update();
    DT.refresh();
  }
  window.addEventListener('keyup', function (e) { if (e.key === 'Shift') setShift(false); });
  window.addEventListener('blur', function () { setShift(false); });

  // ---------- doing it ----------
  // shapes replaced by what stays of them (results: [{ s, list }], computed first, so all are cut against the drawing as
  // it was); one undo step
  function replace(results) {
    for (const r of results) {
      const i = DT.doc.shapes.indexOf(r.s);
      if (i >= 0) Array.prototype.splice.apply(DT.doc.shapes, [i, 1].concat(r.list));
    }
    DT.sel = new Set();
    DT.commit();
  }
  function click() {
    if (!hover) return;
    const s = DT.byId(hover.id);
    if (!s) return;
    if (hover.locked) return DT.toast(lockedNote(hover.mode === 'cut' ? 'cut' : 'extended'));
    if (hover.mode === 'cut') {
      const list = G.cutAway(s, [hover.piece.iv]);
      if (list) replace([{ s: s, list: list }]);
    } else {
      const r = hover.res;
      if (!r) return;
      if (r.none) return DT.toast(NOTHING);
      replace([{ s: s, list: [r.shape] }]);
    }
  }
  // the pieces a stroke would cut, or the ends it would extend (drawn while dragging)
  function strokeItems() {
    const st = stroke, pts = st.pts, items = [];
    if (pts.length < 2) { st.items = items; return; }
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of pts) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
    for (const s of DT.doc.shapes) {
      const b = DT.aabb(s), pad = (s.strokeWidth || 0) / 2;
      if (b.x - pad > x1 || b.x + b.w + pad < x0 || b.y - pad > y1 || b.y + b.h + pad < y0) continue;
      if (st.mode === 'cut') {
        if (!cuttable(s)) continue;
        const ps = G.strokePieces(s, pts);
        if (ps.length) items.push({ mode: 'cut', id: s.id, pieces: ps, locked: !!s.locked });
      } else {
        if (!G.extendable(s) || !hasLine(s)) continue;
        const hits = G.strokeHits(s, pts);
        if (!hits.length) continue;
        const r = G.extend(s, G.nearEnd(s, hits[0]));
        items.push({ mode: 'extend', id: s.id, res: r, locked: !!s.locked });
      }
    }
    st.items = items;
  }
  function doStroke(st) {
    const results = [], made = []; // made: conveyors cut so far by this stroke (round 57: their new numbers differ)
    let locked = 0, none = 0;
    for (const it of st.items) {
      const s = DT.byId(it.id);
      if (!s) continue;
      if (it.locked) { locked++; continue; }
      if (it.mode === 'cut') { const list = G.cutAway(s, it.pieces.map(function (p) { return p.iv; }), made); if (list) { results.push({ s: s, list: list }); for (const x of list) if (x.type === 'conv' && x.id !== s.id) made.push(x); } }
      else if (it.res && !it.res.none) results.push({ s: s, list: [it.res.shape] });
      else none++;
    }
    if (results.length) replace(results);
    if (locked) DT.toast(locked + (locked === 1 ? ' locked object was' : ' locked objects were') + ' left as they are (they still count as edges).');
    else if (none && !results.length) DT.toast(NOTHING);
  }

  // ---------- Offset ----------
  function offTarget(wp) {
    const tol = 5 / DT.view.zoom, sh = DT.doc.shapes;
    for (let i = sh.length - 1; i >= 0; i--) if (G.offsettable(sh[i]) && DT.hit(sh[i], wp, tol)) return sh[i];
    const xl = DT.doc.xlines || []; // round 66: construction lines too (objects first, so a line lying on one stays reachable)
    for (let i = xl.length - 1; i >= 0; i--) if (DT.xlineDist(xl[i], wp) <= tol) return xl[i];
    return null;
  }
  // round 66: Offset of a construction line: the same endless line, its point moved d to the side of m (null: m on the line)
  function xlineOffset(x, m, d) {
    const side = (m.x - x.x) * -x.dy + (m.y - x.y) * x.dx;
    if (!side) return null;
    const k = side > 0 ? d : -d, c = DT.clone(x);
    delete c.id; delete c.x2; delete c.y2; // a round-19 line's old second point is not part of it
    c.x = x.x - x.dy * k; c.y = x.y + x.dx * k;
    return { xline: c };
  }
  function offObj(id) { return DT.byId(id) || DT.xlineById(id); }
  function typedDist() {
    const t = off && off.text != null ? String(off.text).trim() : '';
    if (!t) return null;
    const v = DT.parseLen(t);
    return v > 0 ? v : null;
  }
  function offMove() {
    if (!mouse) return;
    if (!off) {
      const s = offTarget(mouse.wp), id = s ? s.id : null;
      if (id !== DT.brushHover) DT.brushHover = id;
      canvas.style.cursor = OFFSET_CURSOR;
      DT.requestRender();
      return;
    }
    const s = offObj(off.id);
    if (!s) { off = null; DT.brushHover = null; DT.refresh(); return; }
    const isX = !DT.byId(off.id);
    const typed = typedDist();
    let m = mouse.wp;
    if (typed == null && DT.snapOn && !mouse.alt) m = DT.snapPoint(m, [off.id]); // the copy through the mouse: it snaps
    else DT.overlay.snap = null;
    off.m = m;
    off.d = typed != null ? typed : isX ? DT.xlineDist(s, m) : G.distTo(s, m);
    off.res = off.d > 0 ? (isX ? xlineOffset(s, m, off.d) : G.offset(s, m, off.d)) : null;
    canvas.style.cursor = 'crosshair';
    DT.requestRender();
  }
  function startOffset(s, wp) {
    const d = lastDist();
    off = { id: s.id, at: wp, text: d ? DT.fmt(d / DT.doc.mmPerUnit, false) : '', fresh: true, m: null, d: 0, res: null };
    DT.brushHover = s.id;
    offMove();
    DT.refresh();
  }
  function makeOffset() {
    const s = off && offObj(off.id), r = off && off.res;
    if (!s) { off = null; return DT.refresh(); }
    if (!r || r.err) return DT.toast(r ? r.err : 'Type the distance, or move the mouse to where the copy should go.');
    if (r.xline) { r.xline.id = DT.newId(); DT.doc.xlines.splice(DT.doc.xlines.indexOf(s) + 1, 0, r.xline); } // round 66
    else DT.doc.shapes.splice(DT.doc.shapes.indexOf(s) + 1, 0, r.shape); // just above the original
    keepDist(off.d);
    off = null;
    DT.brushHover = null; DT.overlay.snap = null;
    DT.sel = new Set();
    DT.commit();
    offMove();
  }
  function endOffset() { off = null; DT.brushHover = null; DT.overlay.snap = null; offMove(); DT.refresh(); }

  // ---------- mouse (from tools.js) ----------
  function at(e, sp, wp) { mouse = { sp: sp, wp: wp, alt: e.altKey }; shift = e.shiftKey; }
  T.down = function (e, sp, wp) {
    at(e, sp, wp);
    if (DT.tool === 'offset') {
      if (off) return makeOffset();
      const s = offTarget(wp);
      if (s) startOffset(s, wp);
      return;
    }
    stroke = { pts: [wp], sp: sp, last: sp, moved: false, mode: mode(), items: [] };
  };
  T.move = function (e, sp, wp) {
    at(e, sp, wp);
    if (DT.tool === 'offset') return offMove();
    if (stroke) {
      if (!stroke.moved && Math.hypot(sp.x - stroke.sp.x, sp.y - stroke.sp.y) > 4) { stroke.moved = true; hover = null; note = ''; }
      stroke.mode = mode();
      if (stroke.moved && Math.hypot(sp.x - stroke.last.x, sp.y - stroke.last.y) >= 2) { stroke.pts.push(wp); stroke.last = sp; strokeItems(); }
      stroke.mouse = wp;
      DT.requestRender();
      return;
    }
    update();
  };
  T.up = function (e, sp, wp) {
    if (!stroke) return;
    at(e, sp, wp);
    const st = stroke;
    stroke = null;
    if (st.moved) {
      st.pts.push(wp); st.mode = mode();
      stroke = st; strokeItems(); stroke = null;
      doStroke(st);
    } else { update(); click(); }
    update();
  };
  T.leave = function () {
    mouse = null;
    if (stroke) return;
    hover = null;
    if (DT.tool === 'offset' && !off) DT.brushHover = null;
    if (note) { note = ''; DT.refresh(); } else DT.requestRender();
  };
  // a right-click ends the tool (like Enter)
  T.menu = function () { if (off) endOffset(); else DT.setTool('select'); };

  // ---------- keys (from ui.js) ----------
  T.key = function (e) {
    if (!T.owns(DT.tool)) return false;
    const k = e.key;
    if (k === 'Shift') { setShift(true); return false; }
    if (DT.tool !== 'offset' || !off) {
      if (k === 'Escape' && stroke) { stroke = null; update(); return true; }
      if (k === 'Enter') { DT.setTool('select'); return true; }
      return false; // Esc: Select, as everywhere
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return false;
    if (k === 'Escape') { endOffset(); return true; }
    if (k === 'Enter') { makeOffset(); return true; }
    if (k === 'Backspace' || k === 'Delete') { off.text = off.fresh ? '' : String(off.text).slice(0, -1); off.fresh = false; offMove(); return true; }
    if (k.length !== 1 || k === ' ') return false; // Space still moves the view
    const cur = off.fresh ? '' : String(off.text);
    if (cur ? /[0-9.,+\-*/()mc]/i.test(k) : /[0-9.,]/.test(k)) { off.text = cur + k.toLowerCase(); off.fresh = false; offMove(); }
    return true; // while the distance is asked, letters do not switch the tool
  };

  // ---------- drawing (render.js, on the screen, after everything else) ----------
  const field = document.getElementById('offsetIn');
  function trace(c, prims, z) {
    const pts = G.flatPts(prims, 0.25 / z);
    c.beginPath();
    pts.forEach(function (p, i) { const q = DT.toScreen(p); if (i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); });
  }
  function drawCut(c, id, pieces, z) {
    const s = DT.byId(id);
    if (!s) return;
    c.strokeStyle = 'rgba(220,38,38,.85)'; c.lineWidth = Math.max(3, (s.strokeWidth || 0) * z + 3); c.lineCap = c.lineJoin = 'round';
    if (s.pipe || s.type === 'conv') { // round 43: the piece of pipe that goes, as wide as the pipe, with straight ends like the pipe's (round 57: a conveyor's too)
      const hw = s.pipe ? DT.pipeGeom(s).h : DT.convGeom(s).W / 2;
      c.strokeStyle = 'rgba(220,38,38,.5)'; c.lineWidth = Math.max(3, (2 * hw + (s.strokeWidth || 0)) * z + 2); c.lineCap = 'butt';
    }
    c.setLineDash([]);
    for (const p of pieces) { trace(c, p.prims, z); c.stroke(); }
  }
  function drawExtend(c, res, z) {
    if (!res || res.none) return;
    c.lineCap = 'butt';
    if (res.h) { // round 43: a pipe's growth: its outline dashed (both walls and the new end)
      const a = res.add.a, b = res.add.b, l = Math.hypot(b.x - a.x, b.y - a.y);
      if (l > 1e-12) {
        const nx = (-(b.y - a.y) / l) * res.h, ny = ((b.x - a.x) / l) * res.h;
        const q = [{ x: a.x + nx, y: a.y + ny }, { x: b.x + nx, y: b.y + ny }, { x: b.x - nx, y: b.y - ny }, { x: a.x - nx, y: a.y - ny }].map(DT.toScreen);
        c.beginPath(); c.moveTo(q[0].x, q[0].y); c.lineTo(q[1].x, q[1].y); c.lineTo(q[2].x, q[2].y); c.lineTo(q[3].x, q[3].y);
        c.strokeStyle = '#fff'; c.lineWidth = 3.5; c.setLineDash([]); c.stroke();
        c.strokeStyle = '#2563eb'; c.lineWidth = 1.5; c.setLineDash([6, 4]); c.stroke();
      }
    }
    c.strokeStyle = '#fff'; c.lineWidth = 4; c.setLineDash([]); trace(c, [res.add], z); c.stroke(); // a white edge, so it shows on dark plans
    c.strokeStyle = '#2563eb'; c.lineWidth = 2; c.setLineDash([6, 4]); trace(c, [res.add], z); c.stroke();
    const q = DT.toScreen(res.p);
    c.setLineDash([]); c.fillStyle = '#fff'; c.lineWidth = 1.5;
    c.beginPath(); c.arc(q.x, q.y, 3.5, 0, Math.PI * 2); c.fill(); c.stroke();
  }
  function outlineOf(s) { // the pieces of an offset copy, for its dashed preview
    if (s.pipe) { const o = DT.pipeOutline(DT.pipeGeom(s)); if (o.length) o.push(o[0]); return [o]; } // round 43: the pipe's outline
    if (s.type === 'path') return s.rings.map(function (r) { return r.map(function (p) { return { x: p[0], y: p[1] }; }); });
    const ch = G.chainOf(s);
    if (!ch) return [];
    const pts = G.flatPts(ch.prims, 0.25 / DT.view.zoom);
    if (ch.closed && pts.length) pts.push(pts[0]);
    return [pts];
  }
  T.draw = function (c) {
    if (!T.owns(DT.tool)) { field.classList.remove('show'); return; }
    const z = DT.view.zoom;
    c.save();
    if (stroke && stroke.moved) {
      for (const it of stroke.items) {
        if (it.locked) continue;
        if (it.mode === 'cut') drawCut(c, it.id, it.pieces, z); else drawExtend(c, it.res, z);
      }
      const pts = stroke.pts.concat(stroke.mouse ? [stroke.mouse] : []); // the stroke itself, thin
      c.lineWidth = 1; c.setLineDash([4, 3]); c.lineCap = 'butt';
      c.strokeStyle = stroke.mode === 'cut' ? '#dc2626' : '#2563eb';
      c.beginPath();
      pts.forEach(function (p, i) { const q = DT.toScreen(p); if (i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); });
      c.stroke();
    } else if (hover && !hover.locked) {
      if (hover.mode === 'cut') drawCut(c, hover.id, [hover.piece], z); else drawExtend(c, hover.res, z);
    }
    const hx = DT.brushHover && !DT.byId(DT.brushHover) && DT.xlineById(DT.brushHover);
    if (hx) xlineTrace(c, hx, '#2563eb', 2, null); // round 66: the construction line a click takes (or took), blue like a selected one
    if (off && off.res && off.res.xline) { xlineTrace(c, off.res.xline, '#fff', 3.5, null); xlineTrace(c, off.res.xline, '#2563eb', 1.5, [6, 4]); }
    if (off && off.res && off.res.shape) { // the copy, dashed
      c.lineCap = 'butt'; c.setLineDash([6, 4]);
      for (const pts of outlineOf(off.res.shape)) {
        c.beginPath();
        pts.forEach(function (p, i) { const q = DT.toScreen(p); if (i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); });
        c.strokeStyle = '#fff'; c.lineWidth = 3.5; c.setLineDash([]); c.stroke();
        c.strokeStyle = '#2563eb'; c.lineWidth = 1.5; c.setLineDash([6, 4]); c.stroke();
      }
    }
    c.restore();
    placeField();
  };
  function xlineTrace(c, x, col, lw, dash) { // a construction line across the whole view, in screen pixels
    const a = DT.toScreen(x), seg = DT.xlineSeg({ x: a.x, y: a.y, dx: x.dx, dy: x.dy }, { x: 0, y: 0, w: canvas.clientWidth, h: canvas.clientHeight });
    c.strokeStyle = col; c.lineWidth = lw; c.setLineDash(dash || []);
    c.beginPath(); c.moveTo(seg[0].x, seg[0].y); c.lineTo(seg[1].x, seg[1].y); c.stroke();
    c.setLineDash([]);
  }
  // the distance field of Offset, next to where the object was clicked (like the typed sizes of round 28)
  function placeField() {
    if (!off) { field.classList.remove('show'); return; }
    const typed = typedDist() != null && !off.fresh, txt = off.text && String(off.text).trim();
    const html = '<span class="k">Distance</span><span class="v ' + (typed ? 'typed' : 'mouse') + '"></span><span class="u">' + DT.doc.unit + '</span>';
    if (field.dataset.html !== html) { field.innerHTML = html; field.dataset.html = html; }
    field.querySelector('.v').textContent = txt || (off.d > 0 ? DT.fmt(off.d, false) : '0');
    field.classList.add('on', 'show');
    const q = DT.toScreen(off.at), W = canvas.clientWidth, H = canvas.clientHeight;
    field.style.left = Math.round(Math.max(4, Math.min(W - field.offsetWidth - 4, q.x + 14))) + 'px';
    field.style.top = Math.round(Math.max(4, Math.min(H - field.offsetHeight - 4, q.y + 14))) + 'px';
  }
})();
