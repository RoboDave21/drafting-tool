'use strict';
/*
 * tools-guides.js - the direction guides while drawing (round 44): the guide lines through a point (guideSet: straight
 * on and 90° for each direction, horizontal, vertical) and the directions of the lines, polyline pieces, pipes,
 * conveyors and construction lines a point lies on (piecesAt). They go to DT.snapPoint as ext lines (snap.js). Which
 * tool gets which guides is decided in tools.js (drawGuides, Rotate by reference, a callout's text end). Moved out of
 * tools.js in round 73.
 */
(function () {
  const DT = window.DT, T = DT.toolsShared || (DT.toolsShared = {}); // what tools.js and the tools-*.js files share (round 73)

  const GUIDE_TYPES = new Set(['line', 'poly', 'conv']); // round 57: conveyors too (their outline and centre line)
  let guideMemo = null; // the pieces through the start point, found once per start { p, z, dirs }
  // the ext list: per direction straight on and 90°, then horizontal and vertical; label null (round 78, Edit points):
  // no straight-on line, only 90°, horizontal and vertical
  function guideSet(p, dirs, label) {
    const out = [], seen = [];
    const add = function (ux, uy, lab) {
      if (seen.some(function (v) { return Math.abs(v[0] * uy - v[1] * ux) < 1e-9; })) return; // the same line already
      seen.push([ux, uy]);
      out.push({ a: p, b: { x: p.x + ux, y: p.y + uy }, dir: true, label: lab });
    };
    for (const d of dirs) { if (label) add(d[0], d[1], label); add(-d[1], d[0], '90°'); }
    add(1, 0, 'horizontal'); add(0, 1, 'vertical');
    return out;
  }
  // the directions of the lines, polyline pieces and pipes (outline or centre line) that p lies on, and (round 45) of the
  // construction lines through it
  function piecesAt(p) {
    const z = DT.view.zoom;
    if (guideMemo && guideMemo.p === p && guideMemo.z === z) return guideMemo.dirs;
    const tol = 0.5 / z, dirs = [];
    for (const s of DT.doc.shapes) {
      if (!GUIDE_TYPES.has(s.type) || s.id === DT.plHide || dirs.length >= 6) continue;
      const bb = DT.aabb(s);
      if (p.x < bb.x - tol || p.x > bb.x + bb.w + tol || p.y < bb.y - tol || p.y > bb.y + bb.h + tol) continue;
      // round 57: a conveyor (on its outline or its centre line) gives its own direction, so "straight on" is along it
      const conv = s.type === 'conv', segs = conv ? DT.snapGeom(s).segs.concat([[{ x: s.x1, y: s.y1 }, { x: s.x2, y: s.y2 }]]) : DT.snapGeom(s).segs;
      for (const g of segs) {
        const a = g[0], b = g[1], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
        if (L < 1e-9) continue;
        const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (L * L)));
        if (Math.hypot(a.x + t * dx - p.x, a.y + t * dy - p.y) > tol) continue;
        if (conv) { const l = Math.hypot(s.x2 - s.x1, s.y2 - s.y1); if (l > 1e-9) dirs.push([(s.x2 - s.x1) / l, (s.y2 - s.y1) / l]); break; }
        dirs.push([dx / L, dy / L]);
      }
    }
    for (const x of DT.doc.xlines || []) if (dirs.length < 6 && DT.xlineDist(x, p) <= tol) dirs.push([x.dx, x.dy]); // round 45: a construction line
    guideMemo = { p: p, z: z, dirs: dirs };
    return dirs;
  }

  // for tools.js
  Object.assign(T, { guideSet: guideSet, piecesAt: piecesAt });
})();
