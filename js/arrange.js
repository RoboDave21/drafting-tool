'use strict';
/*
 * arrange.js - grouping, aligning and distributing, and combining shapes
 * (unite, minus front, intersect, exclude, divide). The combining uses the Clipper library
 * (lib/clipper.js, global ClipperLib); its results are "path" shapes made of rings of points.
 */
(function () {
  const DT = window.DT;

  // ---------- groups ----------
  // Shapes of a group share the same "group" value. Groups are not nested: grouping shapes
  // that are already in groups makes one new group of all of them.
  DT.groupOf = function (s) {
    if (!s.group) return [s.id];
    return DT.doc.shapes.filter(function (t) { return t.group === s.group; }).map(function (t) { return t.id; });
  };
  DT.expandGroups = function (ids) {
    const groups = new Set();
    for (const s of DT.doc.shapes) if (ids.has(s.id) && s.group) groups.add(s.group);
    const out = new Set(ids);
    for (const s of DT.doc.shapes) if (s.group && groups.has(s.group)) out.add(s.id);
    return out;
  };
  // A selection split into units: each group is one unit, each other shape is one.
  DT.units = function (shapes) {
    const map = new Map(), out = [];
    for (const s of shapes) {
      const k = s.group || s.id;
      if (!map.has(k)) { map.set(k, []); out.push(map.get(k)); }
      map.get(k).push(s);
    }
    return out;
  };

  // ---------- the order things were selected in (round 55, his wish: like PowerPoint's Merge Shapes) ----------
  // Combine and Join lines give their result the style of the object selected FIRST. Every pick gets a number: a click
  // (also Shift / Ctrl + click, the right-click) one for the clicked object (its group mates count just after it); a
  // selection box, Select all or "all of one kind" one number for everything it picked. What was selected some other way
  // (a new or pasted object, Undo) counts as one pick before every later one. The style comes from the object of the
  // lowest number; several of the same number (one box): the top one. The order belongs to the selection itself (a Set),
  // so any other code that makes a new selection starts without one (then the top one wins).
  const ORDER = new WeakMap(); // selection Set -> Map id -> { r: number, click: bool }
  let pickNo = 0;
  DT.pickOrder = function () { return ORDER.get(DT.sel) || null; };
  DT.newPick = function () { return ++pickNo; };
  // ids: picked together; clicked: the id clicked (null for a box); add: added to the selection (Shift); base: the
  // order the selection had before (default the current one); r: the pick's number (default a new one)
  DT.notePick = function (ids, clicked, add, base, r) {
    const these = new Set(ids), m = new Map(), old = base !== undefined ? base : ORDER.get(DT.sel);
    if (r == null) r = ++pickNo;
    if (add) for (const id of DT.sel) if (!these.has(id)) m.set(id, (old && old.get(id)) || { r: 0, click: false });
    for (const id of these) if (DT.sel.has(id)) m.set(id, clicked ? { r: id === clicked ? r : r + 0.5, click: id === clicked } : { r: r, click: false });
    ORDER.set(DT.sel, m);
  };
  // Of shapes (back to front, all selected): the one whose style a combined or joined result gets. clicked: it was
  // picked by a click (not only by a box).
  DT.styleSource = function (shapes) {
    const m = ORDER.get(DT.sel);
    let best = null, bv = Infinity;
    for (const s of shapes) { const o = m && m.get(s.id), v = o ? o.r : Infinity; if (!best || v <= bv) { bv = v; best = s; } } // a tie: the later (higher) one
    const o = m && best && m.get(best.id);
    return { shape: best, clicked: !!(o && o.click) };
  };

  DT.groupSel = function () {
    const sel = DT.selected();
    if (sel.length < 2) return DT.toast('Select at least two shapes to group them.');
    const gid = 'g' + DT.newId();
    const plain = DT.units(sel).length > 1; // grouped with other shapes, an array becomes a plain group (round 22)
    for (const s of sel) { s.group = gid; if (plain) { delete s.arr; delete s.array; } }
    // the group sits where its top shape was, so the members are next to each other
    const sh = DT.doc.shapes, top = sh.indexOf(sel[sel.length - 1]);
    const rest = function (a) { return a.filter(function (s) { return s.group !== gid; }); };
    DT.doc.shapes = rest(sh.slice(0, top)).concat(sel, rest(sh.slice(top + 1)));
    DT.commit();
  };
  DT.ungroupSel = function () {
    let n = 0;
    const centres = new Set(); // the centre snap point of a polar array goes with the array (round 23b, his wish)
    for (const s of DT.selected()) if (s.group) { if (s.arr === -1) centres.add(s.id); delete s.group; delete s.arr; delete s.array; n++; } // an array becomes separate copies (round 22)
    if (centres.size) { DT.doc.shapes = DT.doc.shapes.filter(function (s) { return !centres.has(s.id); }); for (const id of centres) DT.sel.delete(id); }
    if (n) DT.commit();
  };

  // ---------- align and distribute ----------
  function moveUnit(u, dx, dy) { for (const s of u) if (!s.locked) DT.moveFrom(s, s, dx, dy); } // locked shapes stay: the others line up with them
  // What align and distribute move: groups as a whole, like in other programs. When everything
  // selected belongs to one group (members picked with Ctrl + click, or the whole group), the
  // shapes inside it are arranged one by one; the group stays a group.
  DT.alignUnits = function (sel) {
    const us = DT.units(sel);
    return us.length === 1 && sel.length > 1 ? sel.map(function (s) { return [s]; }) : us;
  };

  // how: left, center, right (horizontal) or top, middle, bottom (vertical), within the
  // box around all selected shapes
  DT.align = function (how) {
    const sel = DT.selected(), us = DT.alignUnits(sel);
    if (us.length < 2) return DT.toast('Select at least two shapes or groups to align them.');
    const fixed = sel.filter(function (s) { return s.locked; });
    const all = DT.boundsOf(fixed.length ? fixed : sel); // locked shapes stay, so the others line up with them
    for (const u of us) {
      const b = DT.boundsOf(u);
      const dx = how === 'left' ? all.x - b.x : how === 'center' ? all.x + all.w / 2 - (b.x + b.w / 2) : how === 'right' ? all.x + all.w - (b.x + b.w) : 0;
      const dy = how === 'top' ? all.y - b.y : how === 'middle' ? all.y + all.h / 2 - (b.y + b.h / 2) : how === 'bottom' ? all.y + all.h - (b.y + b.h) : 0;
      moveUnit(u, dx, dy);
    }
    DT.commit();
  };
  // Equal gaps between the shapes; the outermost two stay where they are.
  DT.distribute = function (axis) {
    const us = DT.alignUnits(DT.selected());
    if (us.length < 3) return DT.toast('Select at least three shapes or groups to distribute them.');
    const X = axis === 'x', items = us.map(function (u) { return { u: u, b: DT.boundsOf(u) }; });
    const lo = function (b) { return X ? b.x : b.y; }, len = function (b) { return X ? b.w : b.h; };
    items.sort(function (a, b) { return lo(a.b) + len(a.b) / 2 - (lo(b.b) + len(b.b) / 2); });
    const first = items[0].b, last = items[items.length - 1].b;
    let used = 0;
    for (const it of items) used += len(it.b);
    const gap = (lo(last) + len(last) - lo(first) - used) / (items.length - 1);
    let pos = lo(first) + len(first) + gap;
    for (let i = 1; i < items.length - 1; i++) {
      const d = pos - lo(items[i].b);
      moveUnit(items[i].u, X ? d : 0, X ? 0 : d);
      pos += len(items[i].b) + gap;
    }
    DT.commit();
  };

  // ---------- mirror ----------
  // Mirrors the selection left-right (horiz) or top-bottom around the middle of all of it. As in
  // AutoCAD (MIRRTEXT 0), text only moves to its mirrored place and stays readable; a label inside a
  // shape moves to the mirrored side of it. Pictures are really mirrored (flip), triangles pointing
  // up turn to pointing down (flipY), freehand lines and combined shapes are mirrored point by point.
  const turn = function (a) { return Math.round(((((a % 360) + 540) % 360) - 180) * 10) / 10; };
  const SWAP = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' };
  const FLIP_Y = new Set(['triangle', 'rtriangle', 'pentagon']);
  function mirrorShape(s, m, horiz) {
    if (s.type === 'snap') { const c = m(s.x, s.y); s.x = c[0]; s.y = c[1]; return; } // a snap point (round 23): only its place
    if (s.type === 'line' || s.type === 'dim' || s.type === 'conv' || s.type === 'call') { // a conveyor (round 50): its ends; it stays readable (a callout, round 64: its text too)
      const a = m(s.x1, s.y1), b = m(s.x2, s.y2);
      s.x1 = a[0]; s.y1 = a[1]; s.x2 = b[0]; s.y2 = b[1];
      if (s.type === 'dim') s.offset = -(s.offset || 0); // the dimension line stays on the mirrored side
      if (s.bend) s.bend = -s.bend; // a bent line bulges to the mirrored side
    } else if (DT.isPointShape(s)) {
      DT.mapPts(s, s, function (p) { return m(p[0], p[1]); });
      if (s.type === 'poly') { // a free shape (round 20): its label as in a box
        if (s.rot) s.rot = turn(-s.rot);
        if (horiz && SWAP[s.align]) s.align = SWAP[s.align];
        if (!horiz && SWAP[s.valign]) s.valign = SWAP[s.valign];
      }
    } else {
      const c = m(s.x, s.y);
      s.x = c[0]; s.y = c[1];
      s.rot = turn(-(s.rot || 0));
      if (DT.isPic(s)) {
        s.flip = !s.flip;
        if (!horiz) s.rot = turn(s.rot + 180); // top-bottom = left-right turned by 180°
      } else if (s.type === 'box') {
        if (!horiz && FLIP_Y.has(s.kind)) s.flipY = !s.flipY; // forms that are not the same upside down
        if (horiz && s.kind === 'rtriangle') s.flipX = !s.flipX; // the right angle goes to the other side (round 34)
        if (horiz && SWAP[s.align]) s.align = SWAP[s.align];
        if (!horiz && SWAP[s.valign]) s.valign = SWAP[s.valign];
      }
    }
  }
  DT.mirror = function (horiz) {
    const sel = DT.selected();
    if (!sel.length) return;
    if (sel.some(function (s) { return s.locked; })) return DT.toast('The selection contains locked objects. Unlock them first.');
    if (DT.tool === 'crop') DT.setTool('select');
    const b = DT.boundsOf(sel), cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    const m = horiz ? function (x, y) { return [2 * cx - x, y]; } : function (x, y) { return [x, 2 * cy - y]; };
    for (const s of sel) mirrorShape(s, m, horiz);
    DT.commit();
  };

  // ---------- join lines (round 21, like AutoCAD's JOIN) ----------
  // Lines, arrows, bent lines and polylines whose ends touch (within 4 screen pixels) become one polyline (round 80: with a
  // freehand line among them, one freehand line, see joinFree):
  // pieces are put in order and turned round where needed, curves are kept, the joined points lie where
  // the line joined so far ends. Place in the drawing order and group come from the back-most piece, the style (round 55)
// from the piece selected first (a selection box: the top one);
  // an arrowhead stays where it was at an outer end. Ends that meet again close the line. Pieces that do
  // not touch stay as they are (shown for a moment). One undo step.
  function joinNode(a, b, at) { // a ends one piece, b starts the next; the joined point goes to "at"
    const n = { x: at.x, y: at.y };
    if (a.i) n.i = [a.i[0] + at.x - a.x, a.i[1] + at.y - a.y];
    if (b.o) n.o = [b.o[0] + at.x - b.x, b.o[1] + at.y - b.y];
    if (n.i && n.o) { // smooth where the two curves run on in one line
      const ax = n.x - n.i[0], ay = n.y - n.i[1], bx = n.o[0] - n.x, by = n.o[1] - n.y, la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
      if (la && lb && Math.abs(ax * by - ay * bx) < 1e-3 * la * lb && ax * bx + ay * by > 0) n.smooth = true;
    }
    return n;
  }
  // Round 80: freehand lines join too. With a freehand line among the pieces the result is a freehand line (it keeps the
  // drawn look): its points as they are, the other pieces as points along them (a point one sample from every corner, so
  // corners stay sharp), the smoothing of the first freehand piece; a freehand line has no arrowheads.
  // The order the pieces chain up in: [{ pc, rev (turned round), atEnd (added at the end, else at the start) }], from the
  // back-most piece in both directions.
  function chainOrder(pieces, near) {
    const first = pieces[0], used = new Set([first]), order = [{ pc: first, rev: false, atEnd: true }];
    let S = first.A, E = first.B, grew = true;
    while (grew) {
      grew = false;
      for (const pc of pieces) {
        if (used.has(pc)) continue;
        let st = null;
        if (near(E, pc.A)) { st = { rev: false, atEnd: true }; E = pc.B; }
        else if (near(E, pc.B)) { st = { rev: true, atEnd: true }; E = pc.A; }
        else if (near(S, pc.B)) { st = { rev: false, atEnd: false }; S = pc.A; }
        else if (near(S, pc.A)) { st = { rev: true, atEnd: false }; S = pc.B; }
        if (!st) continue;
        st.pc = pc;
        order.push(st);
        used.add(pc);
        grew = true;
      }
    }
    return order;
  }
  // a piece of a freehand join as points [x, y]: a freehand line its shown and its drawn points, any other line the points
  // along it (curves flattened) with a point one sample from each corner (the curve drawFree draws stays in the corner)
  function freePiece(s, sample) {
    if (s.type === 'free') return { pts: s.pts, raw: s.raw || s.pts };
    const q = DT.polyFlat(DT.toPoly(s), Math.min(0.02, 0.3 / DT.view.zoom))[0], out = [[q[0].x, q[0].y]];
    for (let i = 1; i < q.length; i++) {
      const a = q[i - 1], b = q[i], l = Math.hypot(b.x - a.x, b.y - a.y);
      if (l > 3 * sample) {
        const f = sample / l;
        out.push([a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f], [b.x - (b.x - a.x) * f, b.y - (b.y - a.y) * f]);
      }
      out.push([b.x, b.y]);
    }
    return { pts: out, raw: out };
  }
  const FREE_KEEP = ['group', 'locked', 'sizeRules', 'stroke', 'strokeOpacity', 'strokeWidth', 'autoW', 'dash', 'fill', 'fillOpacity', 'shadow', 'shadowColor', 'shadowDist'];
  // the joined freehand line from the chain order; back: the back-most piece (id, place, group)
  function joinFree(order, back, near) {
    const frees = order.map(function (o) { return o.pc.s; }).filter(function (x) { return x.type === 'free'; });
    const sample = Math.min.apply(null, frees.map(function (x) { return x.sample || 0.5; }));
    let pts = null, raw = null;
    for (const o of order) {
      const f = freePiece(o.pc.s, sample);
      const ap = f.pts.map(function (p) { return [p[0], p[1]]; }), ar = f.raw.map(function (p) { return [p[0], p[1]]; });
      if (o.rev) { ap.reverse(); ar.reverse(); }
      if (!pts) { pts = ap; raw = ar; continue; }
      if (o.atEnd) { pts = pts.concat(ap.slice(1)); raw = raw.concat(ar.slice(1)); } // the joined point stays where the line so far ends (as joinNode)
      else { pts = ap.slice(0, -1).concat(pts); raw = ar.slice(0, -1).concat(raw); }
    }
    const P = function (p) { return { x: p[0], y: p[1] }; };
    const closed = pts.length >= 4 && near(P(pts[0]), P(pts[pts.length - 1])); // the ends meet again
    if (closed) { pts[pts.length - 1] = pts[0].slice(); raw[raw.length - 1] = raw[0].slice(); }
    let res;
    if (back.type === 'free') res = DT.clone(back);
    else {
      res = { id: back.id, type: 'free' };
      for (const k of FREE_KEEP.concat(DT.HATCH_KEYS)) if (back[k] != null) res[k] = DT.clone(back[k]);
    }
    res.smooth = frees[0].smooth || 0;
    return Object.assign(res, { pts: pts, raw: raw, sample: sample, closed: closed });
  }
  let flashTimer = 0;
  const JOIN_LOOK = ['stroke', 'strokeOpacity', 'strokeWidth', 'dash', 'fill', 'fillOpacity', 'shadow', 'shadowColor', 'shadowDist']; // and the hatch (DT.HATCH_KEYS)
  DT.joinLines = function () {
    const sel = DT.selected(), lines = sel.filter(DT.joinable);
    if (lines.length < 2) return DT.toast('Select two or more lines, arrows, bent lines, polylines or freehand lines whose ends touch. Join lines makes one line of them.', 6000);
    if (lines.some(function (s) { return s.locked; })) return DT.toast('The selection contains locked objects. Unlock them first.');
    if (DT.tool !== 'select') DT.setTool('select');
    const free = lines.some(function (s) { return s.type === 'free'; });
    const tol = (free ? 8 : 4) / DT.view.zoom, near = function (p, q) { return Math.hypot(p.x - q.x, p.y - q.y) <= tol; }; // round 80: a freehand end cannot snap, so 8 px
    const pieces = lines.map(function (s) {
      if (s.type === 'free') { const p = s.pts, n = p.length; return { s: s, A: { x: p[0][0], y: p[0][1] }, B: { x: p[n - 1][0], y: p[n - 1][1] }, a0: false, a1: false }; }
      const nodes = DT.toPoly(s).contours[0], A = nodes[0], B = nodes[nodes.length - 1];
      return { s: s, nodes: nodes, A: { x: A.x, y: A.y }, B: { x: B.x, y: B.y }, a0: !!s.arrowStart, a1: !!s.arrowEnd };
    });
    const order = chainOrder(pieces, near), used = new Set(order.map(function (o) { return o.pc; })), first = pieces[0];
    if (used.size < 2) return DT.toast('These lines do not touch at their ends, so nothing was joined. An end must lie on an end (snapping puts it there).', 6000);
    const back = first.s;
    let res, closed, heads = false;
    if (free) { // round 80: one freehand line
      res = joinFree(order, back, near);
      closed = res.closed;
      heads = order.some(function (o) { return o.pc.a0 || o.pc.a1; });
    } else {
      let chain = first.nodes.map(DT.clone), aS = first.a0, aE = first.a1;
      let tS = first.s.arrowType, tE = tS; // the look of the heads kept at the two ends (round 27)
      for (const o of order.slice(1)) {
        const pc = o.pc, add = (o.rev ? DT.reverseNodes(pc.nodes) : pc.nodes).map(DT.clone), S = chain[0], E = chain[chain.length - 1];
        if (o.atEnd) { chain = chain.slice(0, -1).concat([joinNode(E, add[0], E)], add.slice(1)); aE = o.rev ? pc.a0 : pc.a1; tE = pc.s.arrowType; }
        else { chain = add.slice(0, -1).concat([joinNode(add[add.length - 1], S, S)], chain.slice(1)); aS = o.rev ? pc.a1 : pc.a0; tS = pc.s.arrowType; }
      }
      const n = chain.length, curve = chain.some(function (x) { return x.i || x.o; });
      closed = near(chain[0], chain[n - 1]) && (n >= 4 || (n === 3 && curve)); // the ends meet again
      if (closed) chain = [joinNode(chain[n - 1], chain[0], chain[0])].concat(chain.slice(1, -1));
      res = DT.toPoly(back);
      delete res.rot;
      res.contours = [chain];
      res.closed = closed;
      res.arrowStart = !closed && aS; res.arrowEnd = !closed && aE;
      if (res.arrowEnd || res.arrowStart) res.arrowType = (res.arrowEnd ? tE : tS) || 'filled'; // one look for both ends: that of a kept head
    }
    // round 55: the look of the piece selected first (a box: the top one); place, id and group stay the back-most's
    const src = DT.styleSource(pieces.filter(function (pc) { return used.has(pc); }).map(function (pc) { return pc.s; })).shape;
    if (src && src !== back) for (const k of JOIN_LOOK.concat(DT.HATCH_KEYS)) { if (src[k] != null) res[k] = src[k]; else delete res[k]; }
    if (free && src && src.type === 'free') res.smooth = src.smooth || 0; // round 80: the smoothing of the freehand line selected first
    const gone = new Set(), left = [];
    for (const pc of pieces) { if (pc !== first && used.has(pc)) gone.add(pc.s.id); else if (!used.has(pc)) left.push(pc.s.id); }
    DT.doc.shapes = DT.doc.shapes.filter(function (s) { return !gone.has(s.id); });
    DT.doc.shapes[DT.doc.shapes.indexOf(back)] = res;
    DT.sel = new Set([res.id]);
    if (DT.previewing) return DT.commit(); // round 55: a preview (preview.js) shows the result only, no marks, no message
    clearTimeout(flashTimer);
    DT.overlay.flash = left.length ? left : null;
    if (left.length) flashTimer = setTimeout(function () { DT.overlay.flash = null; DT.requestRender(); }, 5000);
    DT.commit();
    DT.toast(used.size + ' lines joined into one' + (closed ? ' closed shape' : free ? ' freehand line' : ' polyline') + '.' + (heads ? ' A freehand line has no arrowheads.' : '') + (left.length ? ' ' + left.length + (left.length === 1 ? ' line does' : ' lines do') +
      ' not touch it at an end and stayed as ' + (left.length === 1 ? 'it was' : 'they were') + ' (marked orange for a moment).' : ''), left.length ? 8000 : 4000);
  };

  // ---------- combining shapes ----------
  // Outline of a closed shape as rings of [x, y] points in world units. Curves become many
  // short straight pieces, at most 0.005 mm (on paper) away from the true curve.
  function arcSteps(r) {
    const tol = 0.005;
    return r <= tol ? 8 : Math.max(16, Math.min(1440, Math.ceil(Math.PI / Math.acos(1 - tol / r))));
  }
  DT.outlineRings = function (s) {
    if (s.type === 'path') return s.rings;
    if (s.type === 'poly') { // a free shape (round 20): its curves as finely as an ellipse
      return DT.polyFlat(s, 0.005).map(function (r) { r.pop(); return r.map(function (p) { return [p.x, p.y]; }); });
    }
    if (s.type === 'free') { // the curve exactly as drawFree draws it
      const p = s.pts, out = [[p[0][0], p[0][1]]];
      let cur = p[0];
      for (let i = 1; i < p.length - 1; i++) {
        const c = p[i], e = [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2];
        for (let k = 1; k <= 4; k++) {
          const t = k / 4, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, d = t * t;
          out.push([a * cur[0] + b * c[0] + d * e[0], a * cur[1] + b * c[1] + d * e[1]]);
        }
        cur = e;
      }
      out.push([p[p.length - 1][0], p[p.length - 1][1]]);
      return [out];
    }
    const w = s.w / 2, h = s.h / 2;
    let loc = [];
    if (s.kind === 'ellipse') {
      const n = arcSteps(Math.max(w, h));
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; loc.push([Math.cos(a) * w, Math.sin(a) * h]); }
    } else if (s.kind === 'round') { // same corner radius as boxPath in render-shapes.js
      const r = DT.cornerR(s), n = Math.max(1, Math.ceil(arcSteps(r) / 4));
      [[w - r, -h + r, -90], [w - r, h - r, 0], [-w + r, h - r, 90], [-w + r, -h + r, 180]].forEach(function (c) {
        for (let i = 0; i <= n; i++) {
          const a = ((c[2] + (90 * i) / n) * Math.PI) / 180;
          loc.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]);
        }
      });
    } else if (s.kind === 'cloud') { // the bumpy outline, each arc as finely as an ellipse
      for (const A of DT.cloudArcs(s)) {
        const n = Math.max(2, Math.ceil((arcSteps(A.r) * (A.a1 - A.a0)) / (Math.PI * 2)));
        for (let i = 0; i < n; i++) { const t = A.a0 + ((A.a1 - A.a0) * i) / n; loc.push([A.cx + A.r * Math.cos(t), A.cy + A.r * Math.sin(t)]); }
      }
    } else loc = DT.roundedPoly(s, function (r, sw) { return Math.max(1, Math.ceil((arcSteps(r) * Math.abs(sw)) / (Math.PI * 2))); }) // rounded polygons (round 34b)
      .map(function (p) { return [p.x, p.y]; });
    return [loc.map(function (p) { const q = DT.toWorld(s, { x: p[0], y: p[1] }); return [q.x, q.y]; })];
  };

  // Clipper works with whole numbers: 1 = 0.1 micrometre on paper.
  const S = 1e4;
  function toClip(rings) { return rings.map(function (r) { return r.map(function (p) { return { X: Math.round(p[0] * S), Y: Math.round(p[1] * S) }; }); }); }
  function fromClip(paths) { return paths.map(function (r) { return r.map(function (p) { return [p.X / S, p.Y / S]; }); }); }
  function run(type, subj, clip, fill) {
    const C = ClipperLib, c = new C.Clipper(), out = new C.Paths();
    c.AddPaths(subj, C.PolyType.ptSubject, true);
    if (clip) c.AddPaths(clip, C.PolyType.ptClip, true);
    c.Execute(type, out, fill || C.PolyFillType.pftNonZero, fill || C.PolyFillType.pftNonZero);
    return out;
  }
  // The area covered by one shape, as outer rings and holes the way Clipper orders them.
  function areaOf(s) {
    const C = ClipperLib;
    return run(C.ClipType.ctUnion, toClip(DT.outlineRings(s)), null, s.type === 'path' || s.type === 'poly' ? C.PolyFillType.pftEvenOdd : C.PolyFillType.pftNonZero);
  }
  // Area of a closed shape in world units squared (holes of combined shapes taken off). Kept per
  // shape until it changes: the status bar asks on every redraw, also while dragging.
  const areas = new WeakMap();
  function polyArea(P) { // shoelace
    let a = 0;
    P.forEach(function (p, i) { const q = P[(i + 1) % P.length]; a += p.x * q.y - q.x * p.y; });
    return Math.abs(a) / 2;
  }
  // what the rounded corners of a polygon take off (round 34b): per corner the kite of the corner and its arc's centre
  // less the arc's sector
  function roundedOff(s, r) {
    let a = 0;
    if (r > 0) for (const c of DT.polyCorners(s)) a += (r * r) / c.tan - (r * r * (Math.PI - 2 * c.half)) / 2;
    return a;
  }
  DT.shapeArea = function (s) {
    if (s.type === 'box' && s.kind === 'cloud') { // the rectangle inside plus a circle segment per bump
      const d = DT.cloudArcs(s);
      let a = 0;
      for (let i = 0; i < d.length; i++) { // polygon of the arc ends (shoelace), then the segments
        const p = d[i], q = d[(i + 1) % d.length];
        const x0 = p.cx + p.r * Math.cos(p.a0), y0 = p.cy + p.r * Math.sin(p.a0), x1 = q.cx + q.r * Math.cos(q.a0), y1 = q.cy + q.r * Math.sin(q.a0);
        const t = p.a1 - p.a0;
        a += (x0 * y1 - x1 * y0) / 2 + (p.r * p.r * (t - Math.sin(t))) / 2;
      }
      return Math.abs(a);
    }
    if (s.type === 'box') { // exact for the box forms (rounded corners as in boxPath)
      const w = s.w, h = s.h, r = DT.cornerR(s);
      return s.kind === 'ellipse' ? (Math.PI * w * h) / 4 : s.kind === 'round' ? w * h - (4 - Math.PI) * r * r :
        DT.POLY_KINDS.has(s.kind) ? polyArea(DT.localPoly(s)) - roundedOff(s, r) : w * h;
    }
    const key = JSON.stringify(s), c = areas.get(s);
    if (c && c.key === key) return c.a;
    let a = 0;
    for (const p of areaOf(s)) a += ClipperLib.Clipper.Area(p);
    a = Math.abs(a) / (S * S);
    areas.set(s, { key: key, a: a });
    return a;
  };
  // Round 133: the middle of a free shape's area (its label's place, core-text.js DT.labelMid), in world units: the
  // centre of gravity of its area (holes taken off). Where that lies outside the shape or close to its edge, the middle of
  // its widest part instead: the place where a rectangle of the label's proportions (ratio = width / height, upright in
  // the label's frame, turned by rot) fits largest, e.g. along the long arm of an L or the bar of a U. "Close": there the
  // rectangle fits less than half as large as at that place. Kept per shape until its points, angle or ratio change.
  const middles = new WeakMap();
  // how large a label rectangle centred at (x, y) fits: half its height (in the squeezed frame, where it is a square: the
  // distance to the outline measured as the larger of the two axes); negative outside (even-odd)
  function boxRoom(x, y, rings) {
    let inside = false, d = Infinity;
    for (const r of rings) {
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const a = r[i], b = r[j];
        if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
        // the smallest of max(|ex|, |ey|) along the side (convex in t: its ends and where |ex| = |ey|)
        const ax = a[0] - x, ay = a[1] - y, dx = b[0] - a[0], dy = b[1] - a[1], ts = [0, 1];
        if (dx !== dy) ts.push((ay - ax) / (dx - dy));
        if (dx !== -dy) ts.push(-(ax + ay) / (dx + dy));
        for (const t of ts) if (t >= 0 && t <= 1) d = Math.min(d, Math.max(Math.abs(ax + t * dx), Math.abs(ay + t * dy)));
      }
    }
    return inside ? d : -d;
  }
  // the place where that square is largest (Mapbox's polylabel, with this room instead of the round distance)
  function widest(rings, x0, y0, w, h) {
    const prec = Math.max(w, h) / 400, cells = [], size = Math.min(w, h);
    const cell = function (x, y, half) { const d = boxRoom(x, y, rings); return { x: x, y: y, h: half, d: d, max: d + half }; };
    if (!(size > 0)) return { x: x0 + w / 2, y: y0 + h / 2, d: 0 };
    for (let x = x0; x < x0 + w; x += size) for (let y = y0; y < y0 + h; y += size) cells.push(cell(x + size / 2, y + size / 2, size / 2));
    let best = cell(x0 + w / 2, y0 + h / 2, 0), n = 0;
    while (cells.length && n++ < 4000) {
      let k = 0;
      for (let i = 1; i < cells.length; i++) if (cells[i].max > cells[k].max) k = i;
      const c = cells.splice(k, 1)[0];
      if (c.d > best.d) best = c;
      if (c.max - best.d <= prec) continue;
      const q = c.h / 2;
      cells.push(cell(c.x - q, c.y - q, q), cell(c.x + q, c.y - q, q), cell(c.x - q, c.y + q, q), cell(c.x + q, c.y + q, q));
    }
    // where it fits as large along a stretch (an arm longer than the label), the middle of that stretch: across, then along
    const lim = best.d - 2 * prec, mid = function (x, y, ux, uy) {
      let a = 0, b = 0;
      while (a < 2000 && boxRoom(x - ux * (a + 1) * prec, y - uy * (a + 1) * prec, rings) >= lim) a++;
      while (b < 2000 && boxRoom(x + ux * (b + 1) * prec, y + uy * (b + 1) * prec, rings) >= lim) b++;
      return { x: x + (ux * (b - a) * prec) / 2, y: y + (uy * (b - a) * prec) / 2 };
    };
    let p = mid(best.x, best.y, 1, 0);
    p = mid(p.x, p.y, 0, 1);
    p = mid(p.x, p.y, 1, 0);
    return { x: p.x, y: p.y, d: best.d };
  }
  DT.areaMiddle = function (s, rot, ratio) {
    if (s.type !== 'poly' || !s.closed) return null;
    rot = rot || 0; ratio = ratio > 0 ? ratio : 1;
    const key = JSON.stringify(s.contours) + '|' + rot + '|' + ratio.toFixed(3), c = middles.get(s);
    if (c && c.key === key) return c.p;
    const rings = fromClip(areaOf(s));
    let a = 0, cx = 0, cy = 0;
    for (const r of rings) {
      for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length], k = p[0] * q[1] - q[0] * p[1]; a += k; cx += (p[0] + q[0]) * k; cy += (p[1] + q[1]) * k; }
    }
    let p = null;
    if (a) {
      p = { x: cx / (3 * a), y: cy / (3 * a) };
      // the label's frame, squeezed so the label is a square: x turned back by rot and divided by the ratio
      const fwd = function (x, y) { const q = DT.rot(x, y, -rot); return [q.x / ratio, q.y]; };
      const sq = rings.map(function (r) { return r.map(function (q) { return fwd(q[0], q[1]); }); });
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const r of sq) for (const q of r) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); }
      const W = widest(sq, x0, y0, x1 - x0, y1 - y0), m = fwd(p.x, p.y);
      if (boxRoom(m[0], m[1], sq) < W.d / 2) { const q = DT.rot(W.x * ratio, W.y, rot); p = { x: q.x, y: q.y, widest: true }; }
    }
    middles.set(s, { key: key, p: p });
    return p;
  };

  // Hard shadows in the PDF (round 18): a filled closed shape (or a text block with a background) as one
  // area, its outline grown by half its line width, in world units. null for shapes without a fill.
  DT.silhouetteRings = function (s) {
    if (!s.fill || s.fill === 'none' || !(DT.isClosed(s) || s.type === 'text')) return null;
    const C = ClipperLib, rings = s.type === 'text' ? [DT.frame(s).map(function (p) { return [p.x, p.y]; })] : null;
    let paths = rings ? toClip(rings) : areaOf(s);
    if (s.stroke && s.stroke !== 'none' && s.strokeWidth > 0) {
      const co = new C.ClipperOffset(2, 0.25 * S * 0.005), out = new C.Paths();
      co.AddPaths(paths, s.kind === 'cloud' || s.type === 'free' ? C.JoinType.jtRound : C.JoinType.jtMiter, C.EndType.etClosedPolygon);
      co.Execute(out, (s.strokeWidth / 2) * S);
      paths = out;
    }
    return fromClip(paths);
  };
  // Splits an area into its separate islands, each an outer ring with its holes.
  function islands(paths) {
    const C = ClipperLib, c = new C.Clipper(), tree = new C.PolyTree(), out = [];
    c.AddPaths(paths, C.PolyType.ptSubject, true);
    c.Execute(C.ClipType.ctUnion, tree, C.PolyFillType.pftNonZero, C.PolyFillType.pftNonZero);
    (function walk(node) {
      for (const outer of node.Childs()) {
        const parts = [outer.Contour()];
        for (const hole of outer.Childs()) { parts.push(hole.Contour()); walk(hole); } // islands inside holes
        out.push(parts);
      }
    })(tree);
    return out;
  }
  // removes points closer than 0.2 micrometres and leftovers too small to see
  function tidy(paths) {
    const C = ClipperLib, out = C.Clipper.CleanPolygons(paths, 2);
    return out.filter(function (r) { return r.length >= 3 && Math.abs(C.Clipper.Area(r)) > 1e3; });
  }
  function concat(list) { return [].concat.apply([], list); }

  // op: unite, minus (the back shape minus all shapes in front of it), intersect, exclude
  // (what is covered an odd number of times), divide (every overlap becomes its own piece).
  // Round 55: the result gets the style of the shape selected first (DT.styleSource; a selection box: the top one). Divide:
  // with a shape picked first by a click every piece gets its style, otherwise each piece that of the top shape over it.
  // What is cut from what never depends on the order (minus: always the back shape minus the others).
  DT.combine = function (op) {
    const C = ClipperLib, CT = C.ClipType;
    const shapes = DT.selected().filter(DT.isClosed); // back to front
    if (shapes.length < 2) return DT.toast('Select at least two closed shapes: rectangles, circles, other forms, closed freehand shapes or already combined shapes.');
    const areas = shapes.map(areaOf), src = DT.styleSource(shapes); // round 55: the style of the one selected first (a box: the top one)
    let pieces; // { paths, from: shape whose style the piece gets }
    if (op === 'divide') {
      pieces = [{ paths: areas[0], from: shapes[0] }];
      for (let i = 1; i < areas.length; i++) {
        const B = areas[i], next = [];
        for (const p of pieces) {
          const inside = run(CT.ctIntersection, p.paths, B), outside = run(CT.ctDifference, p.paths, B);
          if (inside.length) next.push({ paths: inside, from: shapes[i] });
          if (outside.length) next.push({ paths: outside, from: p.from });
        }
        const rest = run(CT.ctDifference, B, concat(pieces.map(function (p) { return p.paths; })));
        if (rest.length) next.push({ paths: rest, from: shapes[i] });
        pieces = next;
      }
      pieces = concat(pieces.map(function (p) {
        return islands(p.paths).map(function (paths) { return { paths: paths, from: p.from }; });
      }));
    } else {
      let res;
      if (op === 'unite') res = run(CT.ctUnion, concat(areas));
      else if (op === 'minus') res = run(CT.ctDifference, areas[0], concat(areas.slice(1)));
      else {
        res = areas[0];
        for (let i = 1; i < areas.length; i++) res = run(op === 'intersect' ? CT.ctIntersection : CT.ctXor, res, areas[i]);
      }
      pieces = [{ paths: res, from: src.shape }];
    }
    if (op === 'divide' && src.clicked) for (const p of pieces) p.from = src.shape; // one object picked first: every piece its style (PowerPoint's Fragment)
    pieces = pieces.map(function (p) { return { paths: tidy(p.paths), from: p.from }; }).filter(function (p) { return p.paths.length; });
    if (!pieces.length) return DT.toast(op === 'intersect' ? 'These shapes do not overlap, so nothing would be left.' : 'Nothing would be left of these shapes.');

    const made = pieces.map(function (p) {
      const f = p.from, m = { id: DT.newId(), type: 'path', rings: fromClip(p.paths),
        stroke: f.stroke || '#111827', strokeWidth: f.strokeWidth, dash: f.dash || 'solid', strokeOpacity: f.strokeOpacity == null ? 1 : f.strokeOpacity,
        fill: f.fill || 'none', fillOpacity: f.fillOpacity == null ? 1 : f.fillOpacity };
      if (f.shadow) { m.shadow = f.shadow; m.shadowColor = f.shadowColor; m.shadowDist = f.shadowDist; }
      if (f.sizeRules) m.sizeRules = f.sizeRules; // round 58
      if (f.autoW && !f.pipe && f.type !== 'conv') m.autoW = true; // round 75: an Auto width stays Auto
      if (DT.hatchOf(f)) for (const k of DT.HATCH_KEYS) if (f[k] != null) m[k] = f[k]; // round 53: and its hatch
      return m;
    });
    if (made.length > 1) { const gid = 'g' + DT.newId(); for (const m of made) m.group = gid; } // the pieces of "divide"
    // the result takes the place of the top shape
    const ids = new Set(shapes.map(function (s) { return s.id; })), sh = DT.doc.shapes;
    const top = sh.indexOf(shapes[shapes.length - 1]);
    const keep = function (a) { return a.filter(function (s) { return !ids.has(s.id); }); };
    DT.doc.shapes = keep(sh.slice(0, top)).concat(made, sh.slice(top + 1));
    DT.sel = new Set(made.map(function (m) { return m.id; }));
    DT.commit();
  };
})();
