// tests/icons/round-121/measure.js (round 121, a copy of round 119b's measure.js with the tones of tones.js): how sharp and how black every icon drawn by the icon rule looks, in the
// real app's colours, per way tried (cands.js).
//
//   node tests/icons/round-119b/measure.js <out folder> [--dpr 1,1.25,1.5] [--themes light,dark] [--cands before,r119,...]
//          [--ids hand,cloud] [--json file]
//
// In the real app (file://, headless Edge per scaling) a sheet of every drawing of js/ui-icons-px.js (bars, menus and
// panels; not the opacity squares) is laid on whole screen pixels over the bar colour, each stroked element of an icon in a
// copy of its own (the others hidden), and photographed. Per element, along its centre line in pieces of 1 screen px:
//   peak  the darkest pixel of each piece, as a share of the icon colour over the surface (round 119's black level), median;
//   seen  how much ink the eye adds up across the line, per px of line: each pixel's contrast in light (linear luminance,
//         which is what the eye adds up over a thin line), summed, divided by the line's length: "how wide the line reads";
//   halo  the part of "seen" that lies outside the darkest pixel of each piece: the feathering, the blur number (about 0
//         for a crisp line, high for a line whose faint edge pixels show);
//   p10   the palest piece's peak (10th percentile): with peak, how even the line is along its length.
// Soft elements (class isoft) and crisp ones are reported apart. Each icon also whole: "fog", the share of its seen ink
// 0.75 px or more away from every line (did not tell the ways apart: kept for the record). Edge's profile and temporary files lie in the out folder
// and are deleted at the end.
'use strict';
const fs = require('fs'), path = require('path');
const OUT = path.resolve(process.argv[2] || '.');
fs.mkdirSync(OUT, { recursive: true });
process.env.TEMP = process.env.TMP = OUT;
const { launch, sleep } = require('../../pixels/cdp.js');
const REPO = path.resolve(__dirname, '../../..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const DPRS = arg('dpr', '1,1.25,1.5').split(',').map(Number), THEMES = arg('themes', 'light,dark').split(',');
const CANDS = arg('cands', 'app,r119b,lin85,knee8,knee7,knee6').split(','), IDS = arg('ids', '') ? arg('ids').split(',') : null;
const url = 'file:///' + path.join(REPO, 'index.html').split(path.sep).join('/').replace(/ /g, '%20');

const PAGE = String.raw`
window.R119M = {
  // the sheet: every icon, each stroked element alone in a copy; cells on whole screen pixels
  build(ids) {
    const U = DT.uiShared, d = devicePixelRatio, list = ids || Object.keys(U.pxKit.list()).filter((k) => k !== 'opacity');
    let sh = document.getElementById('r119bSheet'); if (sh) sh.remove();
    sh = document.createElement('div'); sh.id = 'r119bSheet';
    sh.style.cssText = 'position:fixed;left:0;top:0;width:1600px;height:1000px;z-index:99999;background:var(--bar);color:var(--text)';
    document.body.appendChild(sh);
    const cells = []; let k = 0; const step = 40, cols = Math.floor(1560 / step);
    list.forEach((id) => {
      const svg = U.pxSvg(id, null, d), tmp = document.createElement('div'); tmp.innerHTML = svg;
      const n = tmp.querySelectorAll('path,circle,ellipse,rect,line,polyline,polygon').length;
      for (let e = -1; e < n; e++) {
        const cell = document.createElement('div'), x = Math.round((8 + (k % cols) * step) * d) / d, y = Math.round((8 + Math.floor(k / cols) * step) * d) / d;
        cell.style.cssText = 'position:absolute;left:' + x + 'px;top:' + y + 'px;line-height:0';
        cell.innerHTML = svg; sh.appendChild(cell);
        const els = cell.querySelectorAll('path,circle,ellipse,rect,line,polyline,polygon');
        if (e < 0) { cells.push({ id, e, cell, whole: true, els: Array.from(els) }); k++; continue; }
        els.forEach((q, i) => { if (i !== e) q.setAttribute('visibility', 'hidden'); });
        const el = els[e], cs = getComputedStyle(el);
        const stroked = cs.stroke !== 'none' && parseFloat(cs.strokeWidth) > 0;
        const colour = el.closest('.ired,.igreen,.ipink,.itone,.ifill');
        if (!stroked || colour) { cell.remove(); continue; }
        cells.push({ id, e, cell, el, soft: !!el.closest('.isoft') });
        k++;
      }
    });
    this.cells = cells;
    return cells.length;
  },
  async analyze(png) {
    const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
    const W = img.width, H = img.height, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0); const D = cx.getImageData(0, 0, W, H).data, d = devicePixelRatio;
    const sh = document.getElementById('r119bSheet'), cs = getComputedStyle(sh);
    const rgb = (s) => s.match(/[\d.]+/g).slice(0, 3).map(Number);
    const bg = rgb(cs.backgroundColor), ink = rgb(cs.color);
    const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    const Y = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
    const Ybg = Y(bg), Yink = Y(ink), dv = ink.map((v, i) => v - bg[i]), dd = dv.reduce((s, v) => s + v * v, 0);
    const A = (x, y) => { const p = (y * W + x) * 4, c = [D[p], D[p + 1], D[p + 2]]; return Math.max(0, c.reduce((s, v, i) => s + (v - bg[i]) * dv[i], 0) / dd); }; // share of the icon colour (srgb numbers)
    const S = (x, y) => { const p = (y * W + x) * 4; return Math.max(0, (Y([D[p], D[p + 1], D[p + 2]]) - Ybg) / (Yink - Ybg)); }; // share in light
    const res = [];
    const line = (el) => { const M = el.getScreenCTM(), L = el.getTotalLength(), sc = Math.hypot(M.a, M.b) * d, N = Math.max(2, Math.ceil(L * sc / 0.1)), P = [];
      for (let i = 0; i <= N; i++) { const p = el.getPointAtLength(i * L / N); P.push([(M.a * p.x + M.c * p.y + M.e) * d, (M.b * p.x + M.d * p.y + M.f) * d]); } return P; };
    for (const c of this.cells) {
      if (c.whole) {
        // the whole icon: the share of its seen ink that lies 0.75 px or more from every centre line (the feathering, the
        // faint edges of neighbouring lines adding up in the gaps between them); filled parts (crisp, whole pixels) left out
        const P = [].concat(...c.els.filter((q) => { const cs = getComputedStyle(q); return cs.stroke !== 'none' && parseFloat(cs.strokeWidth) > 0 && !q.closest('.ired,.igreen,.ipink'); }).map(line));
        if (!P.length) continue;
        const r = c.cell.querySelector('svg').getBoundingClientRect(), X0 = Math.max(0, Math.floor(r.left * d) - 2), Y0 = Math.max(0, Math.floor(r.top * d) - 2), X1 = Math.min(W - 1, Math.ceil(r.right * d) + 2), Y1 = Math.min(H - 1, Math.ceil(r.bottom * d) + 2);
        const bw = X1 - X0 + 1, best = new Float32Array(bw * (Y1 - Y0 + 1)).fill(99);
        P.forEach((p) => { for (let y = Math.max(Y0, Math.floor(p[1] - 2.5)); y <= Math.min(Y1, Math.ceil(p[1] + 2.5)); y++) for (let x = Math.max(X0, Math.floor(p[0] - 2.5)); x <= Math.min(X1, Math.ceil(p[0] + 2.5)); x++) { const q = (p[0] - x - 0.5) ** 2 + (p[1] - y - 0.5) ** 2, j = (y - Y0) * bw + x - X0; if (q < best[j]) best[j] = q; } });
        let all = 0, fog = 0, mid = 0;
        for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const a = A(x, y); if (a < 0.02) continue; const s = S(x, y), q = best[(y - Y0) * bw + x - X0]; all += s; if (q >= 0.5625 && a < 0.8) fog += s; if (a > 0.15 && a < 0.6) mid++; }
        res.push({ id: c.id, whole: true, fog: +(fog / all).toFixed(3), ink: +all.toFixed(1), mid: mid });
        continue;
      }
      const el = c.el, M = el.getScreenCTM(), L = el.getTotalLength(), sc = Math.hypot(M.a, M.b) * d;
      const N = Math.max(2, Math.ceil(L * sc / 0.05)), P = [];
      for (let i = 0; i <= N; i++) { const p = el.getPointAtLength(i * L / N); P.push([(M.a * p.x + M.c * p.y + M.e) * d, (M.b * p.x + M.d * p.y + M.f) * d, i * L * sc / N]); }
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; P.forEach((p) => { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
      x0 = Math.max(0, Math.floor(x0 - 3)); y0 = Math.max(0, Math.floor(y0 - 3)); x1 = Math.min(W - 1, Math.ceil(x1 + 3)); y1 = Math.min(H - 1, Math.ceil(y1 + 3));
      // every pixel near the line goes to its nearest point of the centre line (within 2 px)
      const bw = x1 - x0 + 1, bh = y1 - y0 + 1, best = new Float32Array(bw * bh).fill(4), bi = new Int32Array(bw * bh).fill(-1);
      P.forEach((p, i) => { for (let y = Math.max(y0, Math.floor(p[1] - 2.5)); y <= Math.min(y1, Math.ceil(p[1] + 2.5)); y++) for (let x = Math.max(x0, Math.floor(p[0] - 2.5)); x <= Math.min(x1, Math.ceil(p[0] + 2.5)); x++) { const q = (p[0] - x - 0.5) ** 2 + (p[1] - y - 0.5) ** 2, j = (y - y0) * bw + x - x0; if (q < best[j]) { best[j] = q; bi[j] = i; } } });
      const peaks = new Map(); let seen = 0, n = 0;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const j = (y - y0) * bw + x - x0; if (bi[j] < 0) continue;
        const a = A(x, y); if (a < 0.02) continue;
        const s = S(x, y); seen += s; n++;
        const at = P[bi[j]][2], piece = Math.floor(at); if (at < 0.8 || at > L * sc - 0.8) continue; // the pieces: not the ends
        const o = peaks.get(piece); if (!o || a > o[0]) peaks.set(piece, [a, s]);
      }
      // the core: the darkest pixel of each piece; the halo: all the rest
      let core = 0, cl = 0; peaks.forEach((v) => { core += v[1]; cl++; });
            const pk = Array.from(peaks.values()).map((v) => v[0]).sort((a, b) => a - b), len = L * sc;
      res.push({ id: c.id, e: c.e, soft: c.soft, len: +len.toFixed(2), peak: pk.length ? +pk[Math.floor((pk.length - 1) / 2)].toFixed(3) : null, p10: pk.length ? +pk[Math.floor(pk.length * 0.1)].toFixed(3) : null, seen: +(seen / len).toFixed(3), halo: +((seen - core / Math.max(1, cl) * len) / len).toFixed(3), core: +(core / Math.max(1, cl)).toFixed(3) });
    }
    return res;
  }
};`;

(async () => {
  const all = {};
  for (const d of DPRS) {
    const b = await launch(d, 9300 + Math.floor(Math.random() * 600), 1600, 1000);
    try {
      await b.send('Page.navigate', { url });
      for (let i = 0; i < 100; i++) { if (await b.evalJs('!!(window.DT && DT.ui && document.readyState === "complete")').catch(() => false)) break; await sleep(100); }
      await sleep(400);
      if (Math.abs(await b.evalJs('devicePixelRatio') - d) > 0.01) throw new Error('devicePixelRatio');
      await b.evalJs(fs.readFileSync(path.join(__dirname, 'tones.js'), 'utf8') + '\n' + PAGE + '; 1');
      for (const th of THEMES) {
        await b.evalJs('document.documentElement.dataset.theme = ' + JSON.stringify(th) + '; 1');
        for (const c of CANDS) {
          await b.evalJs('R119B.apply(' + JSON.stringify(c) + ')');
          const n = await b.evalJs('R119M.build(' + JSON.stringify(IDS) + ')');
          await b.evalJs('R119B.apply(' + JSON.stringify(c) + ')'); await sleep(250);
          const s = await b.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 1600, height: 1000, scale: 1 } });
          const r = await b.evalJs('R119M.analyze(' + JSON.stringify(s.data) + ')');
          ((all[d] = all[d] || {})[th] = all[d][th] || {})[c] = r;
          process.stdout.write(d + ' ' + th + ' ' + c + ' ' + n + ' elements\n');
        }
        await b.evalJs('R119B.apply("app"); document.getElementById("r119bSheet").remove(); 1');
      }
    } finally { await b.close(); }
  }
  fs.writeFileSync(arg('json', path.join(OUT, 'measure.json')), JSON.stringify(all));
  console.log('written', arg('json', path.join(OUT, 'measure.json')));
})().catch((e) => { console.error(e); process.exit(1); });
