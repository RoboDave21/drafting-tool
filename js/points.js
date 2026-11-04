'use strict';
/*
 * points.js - the "Edit points" tool (round 20, like Illustrator's white arrow, Figma's vector edit mode and
 * PowerPoint's "Edit points"): the points (corners and joining points) of one shape are shown as small
 * squares; they can be selected (click, Shift + click, a frame), moved (mouse, arrow keys, X / Y fields),
 * added (click on an edge) and removed (Delete). A double-click turns a corner into a smooth point with
 * two handles that bend the curve, and back. On its first change a shape becomes a free shape (type
 * 'poly', core.js) with exactly its look. tools.js passes the mouse to this file while the tool is active.
 */
(function () {
  const DT = window.DT;
  const canvas = DT.canvas;
  let ed = null; // { id: the shape being edited, sel: Set of points 'contour:index' }
  let pd = null; // what the current mouse drag does here
  let cache = { sig: '', poly: null }; // the shape as a free shape, for showing it before its first change
  DT.points = {};

  function key(c, i) { return c + ':' + i; }
  function parse(k) { const a = k.split(':'); return { c: +a[0], i: +a[1] }; }
  // the shape being edited as a free shape: itself, or (before its first change) a converted copy
  function view() {
    const s = ed && DT.byId(ed.id);
    if (!s) return null;
    if (s.type === 'poly') return s;
    const sig = JSON.stringify(s);
    if (cache.sig !== sig) cache = { sig: sig, poly: DT.toPoly(s) };
    return cache.poly;
  }
  // the first change: the shape in the drawing becomes the free shape (same id and place in the order)
  function real() {
    const s = DT.byId(ed.id);
    if (s.type === 'poly') return s;
    const p = view();
    DT.doc.shapes[DT.doc.shapes.indexOf(s)] = p;
    cache = { sig: '', poly: null };
    return p;
  }
  // end of a change: a free shape that is only a straight piece becomes a line again; one undo step
  function finish() {
    const p = DT.byId(ed.id), t = p && DT.polyTidy(p);
    if (t && t !== p) DT.doc.shapes[DT.doc.shapes.indexOf(p)] = t;
    DT.snapExtra = null;
    DT.commit();
  }
  function nodeOf(p, k) { const q = parse(k), r = p.contours[q.c]; return r && r[q.i]; }
  function valid(p) { // forget selected points that no longer exist (after Undo)
    if (!p) return;
    for (const k of Array.from(ed.sel)) if (!nodeOf(p, k)) ed.sel.delete(k);
  }

  // ---------- starting and ending ----------
  function start(s) {
    ed = { id: s.id, sel: new Set() };
    DT.sel = new Set([s.id]);
    DT.refresh();
  }
  // Edit points of shape s (tool button with a shape selected, right-click menu, Enter)
  DT.editPoints = function (s) {
    if (!DT.canEditPoints(s)) return DT.toast('Points can be edited on shapes, lines, freehand lines and combined shapes.');
    if (s.locked) return DT.toast('This object is locked. Unlock it first (Lock).');
    DT.sel = new Set([s.id]);
    if (DT.tool !== 'node') DT.setTool('node'); else start(s);
  };
  // called by DT.setTool: the tool takes a single selected shape that can be edited
  DT.points.begin = function () {
    ed = null; pd = null;
    const sel = DT.selected();
    if (sel.length === 1 && DT.canEditPoints(sel[0]) && !sel[0].locked) start(sel[0]);
    else DT.sel = new Set();
  };
  DT.points.stop = function () { ed = null; pd = null; hoverK = null; DT.snapExtra = null; };
  DT.points.active = function () { return DT.tool === 'node' && !!ed && !!DT.byId(ed.id); };
  DT.points.editing = function () { return DT.points.active() ? ed.id : null; }; // id of the shape whose points are shown
  DT.afterRestore = function () {
    if (!ed) return;
    if (!DT.byId(ed.id)) { ed = null; return; }
    valid(view());
  };

  // ---------- finding things under the mouse (screen pixels) ----------
  // the handles that are shown: those of the selected points and, on the pieces next to them, those of
  // their neighbours (as in Illustrator), so a curve can be bent from either end
  function shownHandles(p) {
    const out = [], seen = new Set();
    const add = function (c, i, side) {
      const n = p.contours[c][i], h = n && n[side], k = key(c, i) + side;
      if (!h || seen.has(k) || Math.hypot(h[0] - n.x, h[1] - n.y) < 1e-9) return;
      seen.add(k);
      out.push({ k: key(c, i), side: side, x: h[0], y: h[1], nx: n.x, ny: n.y });
    };
    for (const k of ed.sel) {
      const q = parse(k), r = p.contours[q.c];
      if (!r || !r[q.i]) continue;
      const n = r.length, prev = q.i > 0 ? q.i - 1 : p.closed ? n - 1 : -1, next = q.i < n - 1 ? q.i + 1 : p.closed ? 0 : -1;
      add(q.c, q.i, 'i'); add(q.c, q.i, 'o');
      if (prev >= 0) add(q.c, prev, 'o');
      if (next >= 0) add(q.c, next, 'i');
    }
    return out;
  }
  function handleAt(p, sp) {
    let best = null, bd = 8;
    for (const h of shownHandles(p)) { const q = DT.toScreen(h), d = Math.hypot(q.x - sp.x, q.y - sp.y); if (d <= bd) { bd = d; best = h; } }
    return best;
  }
  function nodeAt(p, sp) {
    let best = null, bd = 8;
    p.contours.forEach(function (r, c) {
      r.forEach(function (n, i) { const q = DT.toScreen(n), d = Math.hypot(q.x - sp.x, q.y - sp.y); if (d <= bd || (d === bd && ed.sel.has(key(c, i)))) { bd = d; best = key(c, i); } });
    });
    return best;
  }
  // the nearest place on an edge within 5 pixels: contour, piece, t along it and the point
  function edgeAt(p, wp) {
    const tol = 5 / DT.view.zoom;
    let best = null, bd = tol;
    p.contours.forEach(function (r, c) {
      DT.polySegs(r, p.closed).forEach(function (g, k) {
        const n = g.curve ? 40 : 1;
        let a = g.a;
        for (let j = 1; j <= n; j++) {
          const b = g.curve ? DT.bezAt(g, j / n) : g.b, dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
          const u = l2 ? Math.max(0, Math.min(1, ((wp.x - a.x) * dx + (wp.y - a.y) * dy) / l2)) : 0;
          const d = Math.hypot(wp.x - (a.x + u * dx), wp.y - (a.y + u * dy));
          if (d <= bd) { bd = d; best = { c: c, k: k, t: (j - 1 + u) / n }; }
          a = b;
        }
      });
    });
    if (!best) return null;
    const g = DT.polySegs(p.contours[best.c], p.closed)[best.k];
    best.t = Math.max(0.001, Math.min(0.999, best.t));
    best.pt = DT.bezAt(g, best.t);
    if (!g.curve) best.pt = { x: g.a.x + (g.b.x - g.a.x) * best.t, y: g.a.y + (g.b.y - g.a.y) * best.t };
    return best;
  }
  // the topmost shape under the mouse (plans count as empty canvas)
  function pick(wp) {
    const tol = 5 / DT.view.zoom, sh = DT.doc.shapes;
    for (let i = sh.length - 1; i >= 0; i--) if (!DT.isPlan(sh[i]) && DT.hit(sh[i], wp, tol)) return sh[i];
    return null;
  }

  // ---------- changes ----------
  // a new point on edge e (from edgeAt), without changing the look; returns its key
  function insert(p, e) {
    const r = p.contours[e.c], g = DT.polySegs(r, p.closed)[e.k], a = r[g.ia], b = r[g.ib];
    const far = function (q, n) { return Math.hypot(q.x - n.x, q.y - n.y) > 1e-9; };
    let n;
    if (g.curve) {
      const h = DT.bezSplit(g, e.t);
      if (a.o || far(h[0].c1, a)) a.o = [h[0].c1.x, h[0].c1.y];
      if (b.i || far(h[1].c2, b)) b.i = [h[1].c2.x, h[1].c2.y];
      n = { x: h[0].b.x, y: h[0].b.y, i: [h[0].c2.x, h[0].c2.y], o: [h[1].c1.x, h[1].c1.y], smooth: true };
    } else n = { x: e.pt.x, y: e.pt.y };
    r.splice(g.ia + 1, 0, n);
    return key(e.c, g.ia + 1);
  }
  // removes the selected points; a closed shape keeps at least 3 points, a line at least 2; all points of
  // one contour of several (a hole) remove that contour
  function remove() {
    const p = view();
    if (!p || !ed.sel.size) return;
    const by = p.contours.map(function () { return new Set(); });
    for (const k of ed.sel) { const q = parse(k); if (by[q.c]) by[q.c].add(q.i); }
    const min = p.closed ? 3 : 2, keep = [];
    for (let c = 0; c < p.contours.length; c++) {
      const left = p.contours[c].length - by[c].size;
      if (left === 0 && p.contours.length > 1) continue; // a whole hole or part
      if (left < min) return DT.toast(p.closed ? 'A closed shape needs at least 3 points.' : 'A line needs at least 2 points.');
      keep.push(c);
    }
    if (!keep.length) return DT.toast('A closed shape needs at least 3 points.');
    const q = real();
    q.contours = keep.map(function (c) { return q.contours[c].filter(function (n, i) { return !by[c].has(i); }); });
    ed.sel.clear();
    finish();
  }
  // corner <-> smooth point (double-click): a smooth point gets two handles in one line, along its neighbours
  function toggle(k) {
    if (DT.isPipe(view())) return DT.toast('A pipe has no curves: its bends come from its corners. Right-click a corner for another bend.'); // round 31
    const p = real(), n = nodeOf(p, k);
    if (!n) return;
    if (n.i || n.o) { delete n.i; delete n.o; delete n.smooth; }
    else {
      const q = parse(k), r = p.contours[q.c], len = r.length;
      const prev = q.i > 0 ? r[q.i - 1] : p.closed ? r[len - 1] : null, next = q.i < len - 1 ? r[q.i + 1] : p.closed ? r[0] : null;
      const a = prev || n, b = next || n;
      let dx = b.x - a.x, dy = b.y - a.y;
      const l = Math.hypot(dx, dy);
      if (!l) return;
      dx /= l; dy /= l;
      if (prev) { const d = Math.hypot(n.x - prev.x, n.y - prev.y) / 3; n.i = [n.x - dx * d, n.y - dy * d]; }
      if (next) { const d = Math.hypot(next.x - n.x, next.y - n.y) / 3; n.o = [n.x + dx * d, n.y + dy * d]; }
      n.smooth = true;
    }
    finish();
  }
  // Split line here (round 21): a polyline becomes two at point k (both keep its style; the second part is a
  // new object, selected afterwards); a closed shape is opened there instead (an open line from k round to k).
  // One undo step, so lines joined by mistake can be taken apart again later without Undo.
  function split(k) {
    const p = real(), q = parse(k), r = p.contours[q.c];
    if (p.contours.length !== 1 || !r) return;
    const bare = function (n, side) { const m = DT.clone(n); delete m[side]; delete m.smooth; return m; }; // an end has a handle on one side only
    if (p.closed) {
      const ring = r.slice(q.i).concat(r.slice(0, q.i));
      p.contours = [[bare(ring[0], 'i')].concat(ring.slice(1), [bare(r[q.i], 'o')])];
      p.closed = false;
      p.arrowStart = p.arrowEnd = false;
      ed.sel = new Set([key(0, 0)]);
      finish();
      return DT.toast('The shape is open at this point now: its two ends lie on top of each other there.');
    }
    if (q.i <= 0 || q.i >= r.length - 1) return;
    const t = DT.clone(p);
    t.id = DT.newId();
    p.contours = [r.slice(0, q.i).concat([bare(r[q.i], 'o')])];
    t.contours = [[bare(r[q.i], 'i')].concat(r.slice(q.i + 1).map(DT.clone))];
    p.arrowEnd = false; t.arrowStart = false; // an arrowhead stays at its own end
    const sh = DT.doc.shapes, at = sh.indexOf(p);
    sh.splice(at, 1, DT.polyTidy(p), DT.polyTidy(t)); // a part that is one straight piece is a line again
    DT.setTool('select');
    DT.sel = new Set([t.id]);
    DT.commit();
    DT.toast('Split into two lines. The second part is selected.');
  }
  // moves the selected points (and their handles) of free shape p by dx, dy from their places in orig
  function shift(p, orig, keys, dx, dy) {
    for (const k of keys) {
      const q = parse(k), o = orig[q.c][q.i], n = p.contours[q.c][q.i];
      n.x = o.x + dx; n.y = o.y + dy;
      if (o.i) n.i = [o.i[0] + dx, o.i[1] + dy];
      if (o.o) n.o = [o.o[0] + dx, o.o[1] + dy];
    }
  }
  // arrow keys and the X / Y fields
  DT.points.moveBy = function (dx, dy) {
    if (!DT.points.active() || !ed.sel.size) return false;
    const p = real();
    shift(p, DT.clone(p.contours), Array.from(ed.sel), dx, dy);
    finish();
    return true;
  };
  // what X and Y show: the selected point, or the bottom left of the selected points; null if none
  DT.points.ref = function () {
    const p = DT.points.active() && view();
    if (!p || !ed.sel.size) return null;
    let x0 = Infinity, y1 = -Infinity;
    for (const k of ed.sel) { const n = nodeOf(p, k); if (n) { x0 = Math.min(x0, n.x); y1 = Math.max(y1, n.y); } }
    return x0 < Infinity ? { x: x0, y: y1 } : null;
  };
  DT.points.remove = function () { if (DT.points.active()) remove(); };
  DT.points.selectAll = function () {
    const p = DT.points.active() && view();
    if (!p) return;
    p.contours.forEach(function (r, c) { r.forEach(function (n, i) { ed.sel.add(key(c, i)); }); });
    DT.refresh();
  };
  // the bottom bar: the points, the length of a line (round 21) and of the piece under the mouse or between two
  // selected neighbours
  let hoverK = null; // 'contour:piece' of the edge under the mouse
  function pieceOf(p, k) { if (!k) return null; const q = parse(k), r = p.contours[q.c]; return r ? DT.polySegs(r, p.closed)[q.i] : null; }
  DT.points.info = function () {
    const p = DT.points.active() && view();
    if (!p) return 'Edit points: click a shape or line.';
    let n = 0;
    for (const r of p.contours) n += r.length;
    let t = 'Edit points: ' + (ed.sel.size ? ed.sel.size + ' of ' + n + ' points selected' : n + ' points');
    if (!p.closed) t += ', length ' + DT.fmt(DT.pathLen(p));
    let g = pieceOf(p, hoverK);
    if (!g && ed.sel.size === 2) { // two neighbours selected: the piece between them
      const ks = Array.from(ed.sel).map(parse), r = p.contours[ks[0].c], m = r ? r.length : 0;
      if (ks[0].c === ks[1].c && m) {
        const a = Math.min(ks[0].i, ks[1].i), b = Math.max(ks[0].i, ks[1].i);
        if (b - a === 1) g = DT.polySegs(r, p.closed)[a];
        else if (p.closed && a === 0 && b === m - 1) g = DT.polySegs(r, true)[m - 1];
      }
    }
    if (g) t += ', this segment ' + DT.fmt(DT.segLen(g));
    return t;
  };

  // ---------- mouse ----------
  function snap(e, p) {
    if (!DT.snapOn || e.altKey) { DT.overlay.snap = null; return p; }
    return DT.snapPoint(p, [ed.id]);
  }
  function snapAngle(a, b) {
    const r = Math.hypot(b.x - a.x, b.y - a.y), step = Math.PI / 12;
    const ang = Math.round(Math.atan2(b.y - a.y, b.x - a.x) / step) * step;
    return { x: a.x + Math.cos(ang) * r, y: a.y + Math.sin(ang) * r };
  }
  // a drag of the selected points, grabbed at point k
  function nodeDrag(p, k, wp, sp) {
    const q = parse(k), n = nodeOf(p, k), r = p.contours[q.c], len = r.length, nb = [];
    for (const j of [q.i - 1, q.i + 1]) { // the neighbours that stay where they are (Shift: 15° steps from them)
      const i = p.closed ? (j + len) % len : j;
      if (i >= 0 && i < len && i !== q.i && !ed.sel.has(key(q.c, i))) nb.push({ x: r[i].x, y: r[i].y });
    }
    const extra = []; // the points that stay are snap targets
    p.contours.forEach(function (rr, c) { rr.forEach(function (m, i) { if (!ed.sel.has(key(c, i))) extra.push({ x: m.x, y: m.y, k: 'corner' }); }); });
    return { mode: 'nodes', keys: Array.from(ed.sel), grab: { x: n.x, y: n.y }, nb: nb, extra: extra, a: wp, sp: sp, moved: false };
  }
  DT.points.down = function (e, sp, wp) {
    pd = null;
    const cm = !e.shiftKey && DT.contAt(sp);
    if (cm && cm.on) { hoverK = null; return DT.continueLine(cm.s, cm.which, sp); } // the + at an end: continue the line (round 21)
    DT.overlay.cont = null;
    const p = DT.points.active() && view();
    if (p) {
      const h = handleAt(p, sp);
      if (h) { pd = { mode: 'handle', k: h.k, side: h.side, sp: sp, moved: false }; return; }
      const k = nodeAt(p, sp);
      if (k) {
        if (e.shiftKey) { // Shift + click: add or remove this point from the selection
          if (ed.sel.has(k)) { ed.sel.delete(k); DT.refresh(); return; }
          ed.sel.add(k);
        } else if (!ed.sel.has(k)) ed.sel = new Set([k]);
        pd = nodeDrag(p, k, wp, sp);
        DT.refresh();
        return;
      }
      const g = edgeAt(p, wp);
      if (g) { // a new point on the edge; dragging moves it at once
        const q = real(), nk = insert(q, g);
        ed.sel = new Set([nk]);
        pd = nodeDrag(q, nk, wp, sp);
        pd.inserted = true;
        DT.overlay.nodeAdd = null;
        DT.refresh();
        return;
      }
    }
    pd = { mode: 'marquee', a: wp, sp: sp, base: e.shiftKey && ed ? new Set(ed.sel) : new Set(), hit: pick(wp), moved: false };
  };
  DT.points.move = function (e, sp, wp) {
    if (!pd) return hover(e, sp, wp);
    const d = pd;
    if (Math.hypot(sp.x - d.sp.x, sp.y - d.sp.y) > 3) d.moved = true;
    if (!d.moved) return;
    if (d.mode === 'nodes') {
      const p = real();
      if (!d.orig) { d.orig = DT.clone(p.contours); DT.snapExtra = d.extra; }
      let t = { x: d.grab.x + wp.x - d.a.x, y: d.grab.y + wp.y - d.a.y };
      if (e.shiftKey) { // 15° steps from the nearer neighbour (or from where it was)
        const from = d.nb.length ? d.nb : [d.grab];
        let best = null;
        for (const f of from) { const c = snapAngle(f, t), dd = Math.hypot(c.x - t.x, c.y - t.y); if (!best || dd < best.d) best = { p: c, d: dd, f: f }; }
        t = DT.snapAlong(best.f, best.p, [ed.id], e.altKey); // and along that direction onto outlines and points (round 30d)
      } else t = snap(e, t);
      shift(p, d.orig, d.keys, t.x - d.grab.x, t.y - d.grab.y);
      const c = DT.coordOf(t);
      DT.overlay.label = { text: 'X ' + DT.fmt(c.x, false) + '   Y ' + DT.fmt(c.y), x: sp.x, y: sp.y };
    } else if (d.mode === 'handle') { // bends the curve; a smooth point turns its other handle along, Alt breaks it
      const p = real(), n = nodeOf(p, d.k);
      if (!n) return;
      if (!d.extra) { d.extra = true; DT.snapExtra = []; }
      const h = e.shiftKey ? DT.snapAlong(n, snapAngle(n, wp), [ed.id], e.altKey) : snap(e, wp);
      n[d.side] = [h.x, h.y];
      const other = d.side === 'i' ? 'o' : 'i';
      if (e.altKey) delete n.smooth;
      else if (n.smooth && n[other]) {
        const ux = n.x - h.x, uy = n.y - h.y, l = Math.hypot(ux, uy), ol = Math.hypot(n[other][0] - n.x, n[other][1] - n.y);
        if (l > 1e-9) n[other] = [n.x + (ux / l) * ol, n.y + (uy / l) * ol];
      }
    } else if (d.mode === 'marquee') {
      DT.overlay.marquee = { a: d.a, b: wp };
      const p = DT.points.active() && view();
      if (p) {
        const x0 = Math.min(d.a.x, wp.x), x1 = Math.max(d.a.x, wp.x), y0 = Math.min(d.a.y, wp.y), y1 = Math.max(d.a.y, wp.y);
        ed.sel = new Set(d.base);
        p.contours.forEach(function (r, c) { r.forEach(function (n, i) { if (n.x >= x0 && n.x <= x1 && n.y >= y0 && n.y <= y1) ed.sel.add(key(c, i)); }); });
      }
    }
    DT.refresh();
  };
  DT.points.up = function (e) {
    const d = pd;
    pd = null;
    DT.overlay.label = null;
    DT.overlay.snap = null;
    DT.overlay.marquee = null;
    if (!d) return;
    if (d.mode === 'nodes' || d.mode === 'handle') {
      if (d.moved || d.inserted) finish(); else DT.refresh();
      return;
    }
    // marquee: a click without a frame
    if (d.moved) return DT.refresh();
    const hit = d.hit;
    if (hit && ed && hit.id === ed.id) { if (!e.shiftKey) ed.sel.clear(); DT.refresh(); } // inside the shape: no points selected
    else if (hit && !DT.canEditPoints(hit)) DT.toast('Points can be edited on shapes, lines, freehand lines and combined shapes. Text, dimensions and pictures have none.');
    else if (hit && hit.locked) DT.toast('This object is locked. Unlock it first (Lock).');
    else if (hit) start(hit); // another shape: edit its points
    else { DT.setTool('select'); DT.sel = new Set(); DT.refresh(); } // empty canvas: Edit points ends
  };
  function hover(e, sp, wp) {
    if (DT.spaceDown) return;
    const p = DT.points.active() && view();
    let cur = 'default', add = null, over = null;
    const cont = DT.contHover(sp); // the + at an end of a line: continue it (round 21)
    if (cont) cur = 'pointer';
    else if (p && (handleAt(p, sp) || nodeAt(p, sp))) cur = 'move';
    else if (p && (add = edgeAt(p, wp))) cur = 'crosshair';
    else {
      const h = pick(wp);
      if (h && (!ed || h.id !== ed.id) && DT.canEditPoints(h) && !h.locked) { over = h.id; cur = 'pointer'; }
    }
    canvas.style.cursor = cur;
    const was = DT.overlay.nodeAdd, wasOver = DT.overlay.nodeHover, k = add ? key(add.c, add.k) : null;
    DT.overlay.nodeAdd = add && add.pt;
    DT.overlay.nodeHover = over;
    if (k !== hoverK) { hoverK = k; DT.refresh(); } // the bottom bar shows the length of that piece
    else if (was || add || wasOver !== over) DT.requestRender();
  }
  DT.points.leave = function () {
    if (hoverK) { hoverK = null; DT.refresh(); }
    if (DT.overlay.nodeAdd || DT.overlay.nodeHover) { DT.overlay.nodeAdd = DT.overlay.nodeHover = null; DT.requestRender(); }
  };
  DT.points.dblclick = function (sp) {
    const p = DT.points.active() && view(), k = p && nodeAt(p, sp);
    if (k) { ed.sel = new Set([k]); toggle(k); }
  };
  // right-click: a menu for the point or edge under the mouse
  DT.points.menu = function (e, sp, wp) {
    const p = DT.points.active() && view(), items = [];
    const done = ['Finish editing points', 'Esc', true, function () { DT.setTool('select'); }];
    if (p) {
      const k = nodeAt(p, sp), g = !k && edgeAt(p, wp);
      const one = p.contours.length === 1, q = k && parse(k), last = p.contours[0].length - 1;
      if (k) {
        if (!ed.sel.has(k)) ed.sel = new Set([k]);
        const n = nodeOf(p, k), many = ed.sel.size > 1;
        items.push([many ? 'Remove points' : 'Remove point', 'Del', true, remove]);
        if (DT.isPipe(p)) { // round 31: the bend of this corner instead of curves
          if (q.i > 0 && q.i < last && !many) items.push.apply(items, DT.pipeCornerItems(p, q.i));
        } else items.push([n.i || n.o ? 'Make corner' : 'Make smooth', 'Double-click', !many, function () { toggle(k); }]);
        if (one && p.closed) items.push(['Open the shape here', '', true, function () { split(k); }]); // round 21
        else if (one) items.push(['Split line here', '', q.i > 0 && q.i < last, function () { split(k); }]);
        items.push(null);
      } else if (g) {
        items.push(['Add point here', 'Click', true, function () { const q = real(); ed.sel = new Set([insert(q, g)]); finish(); }]);
        if (one && !p.closed) items.push(['Split line here', '', true, function () { split(insert(real(), g)); }]);
        items.push(null);
      }
    }
    items.push(done);
    DT.refresh();
    DT.ui.menu(e.clientX, e.clientY, items);
  };

  // ---------- drawing (render.js calls this instead of the selection handles) ----------
  function outline(c, s) { // thin outline of any shape that can be edited
    let lines;
    if (s.type === 'poly') lines = DT.polyFlat(s);
    else if (s.type === 'line') lines = [DT.linePts(s)];
    else lines = DT.outlineRings(s).map(function (r) { const q = r.map(function (p) { return { x: p[0], y: p[1] }; }); if (DT.isClosed(s)) q.push(q[0]); return q; });
    c.beginPath();
    for (const l of lines) l.forEach(function (p, i) { const q = DT.toScreen(p); if (i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); });
    c.stroke();
  }
  DT.points.draw = function (c) {
    c.save();
    c.setLineDash([]);
    c.strokeStyle = '#2563eb';
    c.lineWidth = 1;
    const hov = DT.overlay.nodeHover && DT.byId(DT.overlay.nodeHover);
    if (hov) { c.globalAlpha = 0.7; outline(c, hov); c.globalAlpha = 1; }
    const p = DT.points.active() && view();
    if (p) {
      outline(c, p);
      for (const h of shownHandles(p)) { // handle lines and round handles
        const a = DT.toScreen({ x: h.nx, y: h.ny }), b = DT.toScreen(h);
        c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
        c.fillStyle = '#fff';
        c.beginPath(); c.arc(b.x, b.y, 3.5, 0, Math.PI * 2); c.fill(); c.stroke();
      }
      p.contours.forEach(function (r, ci) { // the points: white squares, the selected ones filled blue
        r.forEach(function (n, i) {
          const q = DT.toScreen(n), on = ed.sel.has(key(ci, i)), smooth = n.smooth;
          c.fillStyle = on ? '#2563eb' : '#fff';
          c.beginPath();
          if (smooth) c.arc(q.x, q.y, 4, 0, Math.PI * 2); else c.rect(q.x - 3.5, q.y - 3.5, 7, 7); // smooth points round, corners square
          c.fill(); c.stroke();
        });
      });
    }
    const add = DT.overlay.nodeAdd;
    if (add) { // where a click adds a point: a small circle with a plus
      const q = DT.toScreen(add);
      c.fillStyle = '#fff';
      c.beginPath(); c.arc(q.x, q.y, 6, 0, Math.PI * 2); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(q.x - 3, q.y); c.lineTo(q.x + 3, q.y); c.moveTo(q.x, q.y - 3); c.lineTo(q.x, q.y + 3); c.stroke();
    }
    c.restore();
  };
})();
