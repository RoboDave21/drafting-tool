// Hinted rasterizer for 1 px icon strokes at 100 %: one full core pixel per step along the major axis, a light neighbour
// only where the true curve leans towards it, extra ink on slants so ink per length stays ~1. Prints digit maps (0-9).
'use strict';
function parse(d) {
  const tok = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g), segs = [];
  let i = 0, cmd = '', x = 0, y = 0, sx = 0, sy = 0;
  const n = () => parseFloat(tok[i++]), isN = () => i < tok.length && !/[a-zA-Z]/.test(tok[i]);
  while (i < tok.length) {
    if (/[a-zA-Z]/.test(tok[i])) cmd = tok[i++];
    const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase();
    if (C === 'Z') { segs.push(['L', x, y, sx, sy]); x = sx; y = sy; continue; }
    do {
      const ox = rel ? x : 0, oy = rel ? y : 0;
      if (C === 'M') { x = n() + ox; y = n() + oy; sx = x; sy = y; cmd = rel ? 'l' : 'L'; break; }
      if (C === 'L') { const X = n() + ox, Y = n() + oy; segs.push(['L', x, y, X, Y]); x = X; y = Y; }
      else if (C === 'H') { const X = n() + ox; segs.push(['L', x, y, X, y]); x = X; }
      else if (C === 'V') { const Y = n() + oy; segs.push(['L', x, y, x, Y]); y = Y; }
      else if (C === 'C') { const a = [n() + ox, n() + oy, n() + ox, n() + oy, n() + ox, n() + oy]; segs.push(['C', x, y].concat(a)); x = a[4]; y = a[5]; }
      else if (C === 'S') { const a = [n() + ox, n() + oy, n() + ox, n() + oy]; const p = segs[segs.length - 1]; const c1 = p && p[0] === 'C' ? [2 * x - p[5], 2 * y - p[6]] : [x, y]; segs.push(['C', x, y, c1[0], c1[1]].concat(a)); x = a[2]; y = a[3]; }
      else if (C === 'A') { const rx = n(), ry = n(), rot = n(), la = n(), sw = n(), X = n() + ox, Y = n() + oy; segs.push(['A', x, y, rx, ry, rot, la, sw, X, Y]); x = X; y = Y; }
      else throw new Error('cmd ' + C);
    } while (isN());
  }
  return segs;
}
function arcCentre(x1, y1, rx, ry, la, sw, x2, y2) { // rot 0 only
  const dx = (x1 - x2) / 2, dy = (y1 - y2) / 2;
  let L = dx * dx / (rx * rx) + dy * dy / (ry * ry); if (L > 1) { rx *= Math.sqrt(L); ry *= Math.sqrt(L); }
  const s = (la !== sw ? 1 : -1) * Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * dy * dy - ry * ry * dx * dx) / (rx * rx * dy * dy + ry * ry * dx * dx)));
  const cx = s * rx * dy / ry + (x1 + x2) / 2, cy = -s * ry * dx / rx + (y1 + y2) / 2;
  const a0 = Math.atan2((y1 - cy) / ry, (x1 - cx) / rx); let a1 = Math.atan2((y2 - cy) / ry, (x2 - cx) / rx);
  if (sw && a1 < a0) a1 += 2 * Math.PI; if (!sw && a1 > a0) a1 -= 2 * Math.PI;
  return { cx, cy, rx, ry, a0, a1 };
}
function samples(d, step) { // points along the path, one polyline per subpath piece
  const out = [];
  for (const s of parse(d)) {
    const pts = [];
    if (s[0] === 'L') { const L = Math.hypot(s[3] - s[1], s[4] - s[2]), N = Math.max(1, Math.ceil(L / step)); for (let k = 0; k <= N; k++) pts.push([s[1] + (s[3] - s[1]) * k / N, s[2] + (s[4] - s[2]) * k / N]); }
    else if (s[0] === 'C') { const N = 4000; for (let k = 0; k <= N; k++) { const t = k / N, u = 1 - t; pts.push([u * u * u * s[1] + 3 * u * u * t * s[3] + 3 * u * t * t * s[5] + t * t * t * s[7], u * u * u * s[2] + 3 * u * u * t * s[4] + 3 * u * t * t * s[6] + t * t * t * s[8]]); } }
    else { const a = arcCentre(s[1], s[2], s[3], s[4], s[6], s[7], s[8], s[9]), N = 4000; for (let k = 0; k <= N; k++) { const t = a.a0 + (a.a1 - a.a0) * k / N; pts.push([a.cx + a.rx * Math.cos(t), a.cy + a.ry * Math.sin(t)]); } }
    out.push(pts);
  }
  return out;
}
// rasterize: walk the polyline; at each crossing of a pixel-centre line of the major axis, emit core + neighbour
function raster(paths, N, o) {
  o = Object.assign({ K: 0.6, slope: 1, cap: 0.6, min: 0.12 }, o || {});
  const M = Array.from({ length: N }, () => new Array(N).fill(0));
  const put = (x, y, v) => { if (x >= 0 && y >= 0 && x < N && y < N) M[y][x] = Math.max(M[y][x], v); };
  for (const d of [].concat(paths)) for (const pts of samples(d, 0.002)) {
    for (let k = 0; k < pts.length; k++) {
      const p = pts[k], q = pts[k + 1] || p, r = pts[k - 1] || p;
      const tx = (q[0] - r[0]), ty = (q[1] - r[1]);
      const xm = Math.abs(tx) >= Math.abs(ty) * (1 - 1e-6);
      const a = xm ? 0 : 1, b = 1 - a; // a: major axis
      // crossing of a centre line c + 0.5 between p and q (or exact at p)
      const c0 = p[a] - 0.5, c1 = q[a] - 0.5;
      let cross = null;
      if (Math.abs(c0 - Math.round(c0)) < 1e-9) cross = [Math.round(c0), p[b]];
      else if (k + 1 < pts.length && Math.floor(c0) !== Math.floor(c1)) { const c = Math.max(Math.floor(c0), Math.floor(c1)); const t = (c - c0) / (c1 - c0); cross = [c, p[b] + (q[b] - p[b]) * t]; }
      if (!cross) continue;
      const col = cross[0], v = cross[1], row = Math.floor(v), e = v - (row + 0.5);
      const m = Math.abs(xm ? ty / (tx || 1e-9) : tx / (ty || 1e-9));
      const extra = Math.min(o.cap, (Math.sqrt(1 + m * m) - 1) * o.slope + o.K * Math.abs(e));
      const at = (rr, val) => xm ? put(col, rr, val) : put(rr, col, val);
      at(row, 1);
      if (extra >= o.min) {
        if (Math.abs(e) < 0.08) { at(row - 1, extra / 2); at(row + 1, extra / 2); }
        else at(row + Math.sign(e), extra);
      }
    }
  }
  return M;
}
const show = (M) => M.map(r => r.map(v => v < 0.05 ? '.' : String(Math.min(9, Math.round(v * 9)))).join('')).join('\n');
module.exports = { raster, show, parse, samples };
if (require.main === module) {
  const P = {
    circle: ['M3.5 10A6.5 6.5 0 1 1 16.5 10A6.5 6.5 0 1 1 3.5 10'],
    oval: ['M2.5 10A7.5 5.5 0 1 1 17.5 10A7.5 5.5 0 1 1 2.5 10'],
    rotref: ['M2.5 8A5.5 5.5 0 1 1 8 13.5H6.5', 'M8.5 11.5l-2 2 2 2'],
    undo: ['M5.5 3.5l-3 3 3 3', 'M2.5 6.5H10a3.5 3.5 0 0 1 0 7H7.5'],
    pipe: ['M17.5 2.5H13.5A11 11 0 0 0 2.5 13.5V17.5H10.5V13.5A3 3 0 0 1 13.5 10.5H17.5Z', 'M14 6.5H13.5A7 7 0 0 0 6.5 13.5V14'],
    pan: ['M5.5 10.7V6A1.5 1.5 0 0 1 8.5 6V4.5A1.5 1.5 0 0 1 11.5 4.5V5A1.5 1.5 0 0 1 14.5 5V7A1.5 1.5 0 0 1 17.5 7V12.5A5 5 0 0 1 12.5 17.5H10.5C8.9 17.5 7.6 17 6.5 15.9L2.6 12A1.5 1.5 0 0 1 4.7 9.9Z', 'M8.5 6V10.5M11.5 5V10.5M14.5 7V10.5'],
    call: ['M8.5 7.5A4 4 0 1 1 16.5 7.5A4 4 0 1 1 8.5 7.5', 'M12.5 5.5v4M11.5 6.5l1-1M9.5 10.5l-4 4'],
    snap: ['M3.5 2.5v5.5a4.5 4.5 0 0 0 9 0V2.5h-3v5.5a1.5 1.5 0 0 1-3 0V2.5z', 'M3.5 5.5h3M9.5 5.5h3'],
    snappt: ['M10 7.5A3.5 3.5 0 1 1 17 7.5A3.5 3.5 0 1 1 10 7.5']
  };
  const which = process.argv[2], o = process.argv[3] ? JSON.parse(process.argv[3]) : {};
  for (const k of Object.keys(P)) if (!which || which === k) { console.log(k); console.log(show(raster(P[k], k === 'rotref' || k === 'undo' || k === 'snap' ? 16 : 20, o))); console.log(); }
}
