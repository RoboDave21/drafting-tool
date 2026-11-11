// tests/icons/set-l/measure.js: the "even weight" measure of round 115b (research, not a test of the app).
// Usage: node tests/icons/set-l/measure.js [page.html] [out.json] [sets, e.g. I,L]
// Opens the page in a headless Edge at 100 / 125 / 150 % (tests/pixels/cdp.js, its profile in %TMP%: run it with TMP set
// to the round folder), takes every icon of window.ICON_SETS, draws it black on transparent at the screen size and reads
// each pixel's coverage (alpha 0..1). Along every outline stroke (stroke width >= 0.9 of the icon's widest, not dashed,
// at least 4 screen px long) it walks in 1 screen px bins: each pixel goes to its nearest stroke sample; per bin the peak
// (the strongest pixel the centre line passes through) and the ink per length (summed coverage / 1 px). Bins near open ends, sharp corners and other
// strokes are left out. Straight bins (turning < 1 degree per px) and bends (grouped by the line's direction: 0, 15, 30,
// 45 degrees from the nearest axis) are reported apart. Gap probes (PROBES below, in CSS px of the 100 % drawing) count
// the clear pixels (coverage < 0.1) between two inked runs.
const path = require('path'), fs = require('fs');
const { launch } = require('../../pixels/cdp.js');

const PROBES = { // [x0, y0, x1, y1] in CSS px; the clear runs strictly inside are reported
  pipe: [[15.5, 0, 15.5, 13], [0, 15.5, 13, 15.5], [3, 3, 11.5, 11.5]],
  hand: [[4, 6.5, 19, 6.5], [4, 8.5, 19, 8.5]],
  magnet: [[0, 4, 16, 4], [0, 8, 16, 8], [8, 6, 8, 16]],
  undo: [[11, 0, 11, 16], [6, 0, 6, 16]],
  redo: [[11, 0, 11, 16], [6, 0, 6, 16]],
  rotref: [[0, 8, 16, 8], [8, 0, 8, 16]],
  circle: [[0, 10, 20, 10], [10, 0, 10, 20]],
  oval: [[0, 10, 20, 10], [10, 0, 10, 20]],
  round: [[0, 10, 20, 10], [10, 0, 10, 20]],
  callout: [[11.5, 0, 11.5, 14], [12.5, 0, 12.5, 14], [6, 7.5, 19, 7.5]],
  snappt: [[0, 7.5, 20, 7.5], [13.5, 0, 13.5, 20]],
  cloud: [[0, 10, 20, 10], [10, 0, 10, 20]],
  free: [[0, 10, 20, 10]]
};

const ANALYSE = function (size, dpr, svgStr, probes) {
  return (async function () {
    const N = Math.ceil(size * dpr - 1e-6), S = size * dpr;
    const prep = function (str) {
      if (str.indexOf('xmlns=') < 0) str = str.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
      const d = new DOMParser().parseFromString(str, 'image/svg+xml').documentElement;
      d.setAttribute('width', S); d.setAttribute('height', S); d.setAttribute('style', 'color:#000');
      const st = document.createElementNS('http://www.w3.org/2000/svg', 'style');
      st.textContent = '.ipink,.accent{stroke:#000}.ipink-fill,.epink{fill:#000}.ifill{fill:none}.itone{fill:#000}';
      d.insertBefore(st, d.firstChild);
      return d;
    };
    const src = prep(svgStr);
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(src));
    await img.decode();
    const cv = document.createElement('canvas'); cv.width = cv.height = N;
    const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0);
    const data = cx.getImageData(0, 0, N, N).data, A = new Float32Array(N * N);
    for (let i = 0; i < N * N; i++) A[i] = data[i * 4 + 3] / 255;
    // geometry from a live copy
    const host = document.createElement('div'); host.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden';
    const live = prep(svgStr); host.appendChild(live); document.body.appendChild(host);
    const els = Array.from(live.querySelectorAll('path, circle, ellipse, rect, line, polyline, polygon'));
    const strokes = [], blobs = [];
    els.forEach(function (el) {
      const cs = getComputedStyle(el), m = el.getCTM();
      const scale = Math.hypot(m.a, m.b);
      if (cs.fill !== 'none' && cs.stroke === 'none') { const b = el.getBBox(); const p0 = new DOMPoint(b.x, b.y).matrixTransform(m), p1 = new DOMPoint(b.x + b.width, b.y + b.height).matrixTransform(m); blobs.push([p0.x - 0.6, p0.y - 0.6, p1.x + 0.6, p1.y + 0.6]); }
      if (cs.stroke === 'none' || +cs.strokeOpacity === 0) return;
      const len = el.getTotalLength() * scale; if (!(len > 0)) return;
      const n = Math.max(2, Math.ceil(len / 0.2)), pts = [];
      for (let k = 0; k <= n; k++) { const p = el.getPointAtLength(el.getTotalLength() * k / n).matrixTransform(m); pts.push([p.x, p.y]); }
      const closed = Math.hypot(pts[0][0] - pts[n][0], pts[0][1] - pts[n][1]) < 0.05;
      strokes.push({ sw: parseFloat(cs.strokeWidth) * scale, dashed: cs.strokeDasharray !== 'none', len: len, pts: pts, closed: closed, step: len / n });
    });
    host.remove();
    const maxSw = Math.max.apply(null, strokes.map(function (s) { return s.sw; }).concat([0]));
    // nearest sample for each inked pixel
    const owner = new Int32Array(N * N).fill(-1), all = [];
    strokes.forEach(function (s, si) { s.pts.forEach(function (p, k) { all.push([p[0], p[1], si, k]); }); });
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const a = A[y * N + x]; if (a < 0.02) continue;
      const px = x + 0.5, py = y + 0.5;
      if (blobs.some(function (b) { return px > b[0] && px < b[2] && py > b[1] && py < b[3]; })) continue;
      let best = -1, bd = 1e9;
      for (let i = 0; i < all.length; i++) { const d = (all[i][0] - px) ** 2 + (all[i][1] - py) ** 2; if (d < bd) { bd = d; best = i; } }
      if (best >= 0 && Math.sqrt(bd) <= strokes[all[best][2]].sw / 2 + 1.1) owner[y * N + x] = best;
    }
    const bins = [];
    strokes.forEach(function (s, si) {
      if (s.dashed || s.sw < 0.9 * maxSw || s.len < 4) return;
      const per = Math.max(1, Math.round(1 / s.step)), nb = Math.floor((s.pts.length - 1) / per);
      for (let b = 0; b < nb; b++) {
        const k0 = b * per, k1 = k0 + per;
        const at = (k0 + k1) / 2 * s.step;
        if (!s.closed && (at < 1.5 || at > s.len - 1.5)) continue;
        const ang = function (k) { const p = s.pts[Math.max(0, k - 1)], q = s.pts[Math.min(s.pts.length - 1, k + 1)]; return Math.atan2(q[1] - p[1], q[0] - p[0]); };
        let turn = Math.abs(ang(k1) - ang(k0)); if (turn > Math.PI) turn = 2 * Math.PI - turn;
        if (turn > 0.5) continue; // a sharp corner
        // near another stroke?
        const mid = s.pts[Math.round((k0 + k1) / 2)];
        let near = false;
        strokes.forEach(function (o, oi) { if (oi === si || near) return; o.pts.forEach(function (p) { if (!near && Math.hypot(p[0] - mid[0], p[1] - mid[1]) < (s.sw + o.sw) / 2 + 1.2) near = true; }); });
        if (near) continue;
        let peak = 0, ink = 0;
        for (let i = 0; i < N * N; i++) { const o = owner[i]; if (o < 0) continue; const w = all[o]; if (w[2] === si && w[3] >= k0 && w[3] < k1) ink += A[i]; }
        for (let k = k0; k < k1; k++) { const p = s.pts[k], x = Math.floor(p[0]), y = Math.floor(p[1]); if (x >= 0 && y >= 0 && x < N && y < N && A[y * N + x] > peak) peak = A[y * N + x]; }
        let dir = Math.abs(ang(Math.round((k0 + k1) / 2)) * 180 / Math.PI) % 90; dir = Math.min(dir, 90 - dir);
        const deg = turn * 180 / Math.PI / (per * s.step);
        bins.push({ straight: deg < 1, dir: dir, peak: peak, ink: ink / (per * s.step) });
      }
    });
    const med = function (v) { if (!v.length) return null; const s = v.slice().sort(function (a, b) { return a - b; }); return +s[Math.floor(s.length / 2)].toFixed(2); };
    const min = function (v) { return v.length ? +Math.min.apply(null, v).toFixed(2) : null; };
    const st = bins.filter(function (b) { return b.straight; }), be = bins.filter(function (b) { return !b.straight; });
    const byDir = {};
    [0, 15, 30, 45].forEach(function (d) { const v = be.filter(function (b) { return Math.abs(b.dir - d) <= 7.5; }); if (v.length) byDir[d] = { minPeak: min(v.map(function (b) { return b.peak; })), medPeak: med(v.map(function (b) { return b.peak; })), medInk: med(v.map(function (b) { return b.ink; })), n: v.length }; });
    // gap probes: clear distance (px) between inked runs
    const gaps = (probes || []).map(function (p) {
      const x0 = p[0] * dpr, y0 = p[1] * dpr, x1 = p[2] * dpr, y1 = p[3] * dpr, L = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(L / 0.1);
      const seq = [];
      for (let k = 0; k <= n; k++) { const x = Math.floor(x0 + (x1 - x0) * k / n), y = Math.floor(y0 + (y1 - y0) * k / n); seq.push(x >= 0 && y >= 0 && x < N && y < N ? A[y * N + x] : 0); }
      const runs = []; let inked = false, start = -1;
      for (let k = 0; k <= n; k++) {
        const a = seq[k];
        if (a >= 0.3) { if (inked && start >= 0) runs.push(+((k - start) * L / n).toFixed(1)); inked = true; start = -1; }
        else if (a < 0.1) { if (inked && start < 0) start = k; }
        else if (start >= 0) { /* faint pixel ends the clear run */ runs.push(+((k - start) * L / n).toFixed(1)); start = -1; }
      }
      return runs.filter(function (r) { return r > 0.05; });
    });
    let total = 0; for (let i = 0; i < N * N; i++) total += A[i];
    return { straight: { medPeak: med(st.map(function (b) { return b.peak; })), medInk: med(st.map(function (b) { return b.ink; })), n: st.length },
      bend: { minPeak: min(be.map(function (b) { return b.peak; })), medPeak: med(be.map(function (b) { return b.peak; })), medInk: med(be.map(function (b) { return b.ink; })), n: be.length },
      byDir: byDir, gaps: gaps, totalInk: +total.toFixed(1), maxSw: +maxSw.toFixed(2) };
  })();
};

async function run() {
  const page = path.resolve(process.argv[2] || path.join(__dirname, 'set-l.html'));
  const out = process.argv[3] || null, only = process.argv[4] ? process.argv[4].split(',') : null;
  const result = {};
  for (const [i, dpr] of (process.env.DPRS ? process.env.DPRS.split(',').map(Number) : [1, 1.25, 1.5]).entries()) {
    const b = await launch(dpr, 9431 + i, 1200, 900);
    try {
      await b.send('Page.navigate', { url: 'file:///' + page.replace(/\\/g, '/') + '?measure' });
      for (let k = 0; k < 50 && !(await b.evalJs('!!(window.ICON_SETS && document.readyState === "complete" && (window.L_READY || !document.getElementById("holder")))')); k++) await new Promise((r) => setTimeout(r, 100));
      const real = await b.evalJs('window.devicePixelRatio');
      console.error('scaling asked', dpr, 'got', real);
      if (Math.abs(real - dpr) > 0.01) throw new Error('wrong scaling ' + real);
      const list = await b.evalJs(`(function () { const o = []; Object.keys(window.ICON_SETS).forEach(function (k) { const s = ICON_SETS[k]; Object.keys(s.icons).forEach(function (id) { if (id === 'opacity') return; o.push([k, id]); }); }); return o; })()`);
      for (const [set, id] of list) {
        if (only && !only.includes(set)) continue;
        const r = await b.evalJs(`(async function () { const s = ICON_SETS[${JSON.stringify(set)}].icons[${JSON.stringify(id)}](${real}); const size = +(/width="([\\d.]+)"/.exec(s)[1]); return await (${ANALYSE.toString()})(size, ${real}, s, ${JSON.stringify(PROBES[id] || [])}); })()`);
        ((result[set] = result[set] || {})[id] = result[set][id] || {})[dpr] = r;
      }
    } finally { await b.close(); }
  }
  const txt = JSON.stringify(result, null, 1);
  if (out) fs.writeFileSync(out, txt); else console.log(txt);
  // a short table: per icon and scaling, straight peak / bend min peak / bend median peak / ink straight / ink bend
  for (const set of Object.keys(result)) for (const id of Object.keys(result[set])) {
    console.log(set.padEnd(6), id.padEnd(8), [1, 1.25, 1.5].map((d) => { const r = result[set][id][d]; if (!r) return ''; return `${d}: st ${r.straight.medPeak}/${r.straight.medInk} bend min ${r.bend.minPeak} med ${r.bend.medPeak}/${r.bend.medInk} gaps ${JSON.stringify(r.gaps)}`; }).join(' | '));
  }
}
if (require.main === module) run().catch((e) => { console.error(e); process.exit(1); });
module.exports = { ANALYSE, PROBES };
