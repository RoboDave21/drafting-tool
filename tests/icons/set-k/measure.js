// tests/icons/set-k/measure.js (round 115a): measures how even an icon's lines are, as headless Edge draws them.
//
//   node tests/icons/set-k/measure.js [--dpr 1] [--ids pipe,hand] [--sets A,I,K] [--profile] [--json file]
//
// For every stroked element of an icon it draws that element alone (black on transparent, so a pixel's alpha is its ink),
// walks the element's centre line (getPointAtLength) in steps of 0.05 screen px, gives every inked pixel to the nearest point
// of the line, and cuts the line into pieces 1 screen px long. Per piece: the peak (the darkest pixel) and the ink per length.
// The pieces are grouped by kind: S = straight, B = bend, with the direction of the line in 15 degree steps (S0 horizontal,
// S90 vertical, B45 a bend where the line runs at 45 degrees). Ends of open lines and sharp corners are left out (1 px).
// Rays: the pixels along a given line through the whole icon (for the clear pixels in a gap), as % ink.
// Used as a module by search scripts: require('./measure.js').session(dpr) -> { analyze(svg, rays), close() }.
// The headless Edge's profile and its own temporary files go to the round folder (DTROUND); delete that folder afterwards.
'use strict';
const fs = require('fs'), path = require('path');
const ROUND = process.env.DTROUND || 'C:/Users/David Grbic/AppData/Local/Temp/claude/drafting-tool-rounds/round-115a';
fs.mkdirSync(ROUND, { recursive: true });
process.env.TEMP = process.env.TMP = ROUND; // cdp.js makes its headless profile in os.tmpdir(): keep it in the round folder
const { launch } = require('../../pixels/cdp.js');
const HERE = __dirname, REPO = path.resolve(HERE, '../../..');
const fileUrl = (p) => 'file:///' + p.replace(/\\/g, '/').replace(/ /g, '%20');

// Set I (third-opinion/set-j.html, copied unchanged) for comparison
const I = {
  pipe: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.05" stroke-linecap="round" stroke-linejoin="round"><path d="M17.3 2.7H13.5A10.8 10.8 0 0 0 2.7 13.5V17.3H10.3V13.5A3.2 3.2 0 0 1 13.5 10.3H17.3Z"/><path d="M18.5 6.5H13.5A7 7 0 0 0 6.5 13.5V18.5" stroke-width="1" stroke-dasharray="7.5 2 2 2 7.5" stroke-linecap="butt" opacity=".85"/></svg>',
  hand: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.03" stroke-linecap="round" stroke-linejoin="round"><path d="M5.3 10.5V6.1a1.55 1.55 0 0 1 3.1 0V4.6a1.55 1.55 0 0 1 3.1 0V5.1a1.55 1.55 0 0 1 3.1 0V7.1a1.55 1.55 0 0 1 3.1 0V12.4a4.9 4.9 0 0 1-4.9 4.9H10.6c-1.65 0-2.95-.52-4.05-1.62L2.8 11.9a1.45 1.45 0 0 1 2.05-2.05L5.3 10.3Z"/><path d="M8.4 6.1v3.7M11.5 5.1v4.7M14.6 7.1v2.7" stroke-width="1" opacity=".9"/></svg>',
  magnet: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.05" stroke-linecap="round" stroke-linejoin="round"><path d="M3.3 2.5v5.5a4.7 4.7 0 0 0 9.4 0V2.5H9.8v5.5a1.8 1.8 0 0 1-3.6 0V2.5Z"/><path d="M3.3 5.5h2.9M9.8 5.5h2.9" stroke-width="1" stroke-linecap="butt"/></svg>',
  undo: '<svg width="18" height="18" viewBox="-1 -1 18 18" fill="none" stroke="currentColor" stroke-width="1.05" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 3.3L2.5 6.3l3 3"/><path d="M2.5 6.3H9.8a3.7 3.7 0 0 1 0 7.4H7.2"/></svg>',
  rotref: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.06" stroke-linecap="round" stroke-linejoin="round"><path d="M2.75 8A5.25 5.25 0 1 1 8 13.25H6.75"/><path d="M8.75 11.25l-2 2 2 2"/><rect x="7" y="7" width="2" height="2" fill="currentColor" stroke="none"/></svg>',
  circle: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.05"><circle cx="10" cy="10" r="6.25"/></svg>',
  oval: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.05"><ellipse cx="10" cy="10" rx="7.25" ry="5.2"/></svg>',
  callout: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.05" stroke-linecap="round" stroke-linejoin="round"><circle cx="12.5" cy="7.35" r="4.35"/><path d="M12.5 5.55v3.85M11.4 6.55l1.1-1" stroke-width="1"/><path d="M9.42 10.43L5.2 14.65"/><rect x="3" y="14" width="3" height="3" fill="currentColor" stroke="none"/></svg>',
  snappt: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 7.5H8.7M13.5 12.3v6.2"/><circle cx="13.5" cy="7.5" r="3.4" class="ipink" stroke-width="1.05"/><path d="M13.5 2.5v10M8.5 7.5h10" class="ipink"/></svg>'
};
// rays in CSS px of the icon box (the same for every set unless a set gives its own): [x0, y0, x1, y1, name]
const RAYS = {
  pipe: [[16, 16, 1, 1, '45deg diagonal through the bend']],
  magnet: [[1, 8, 15, 8, 'across the legs at y 8']],
  hand: [[3, 8, 19, 8, 'across the fingers at y 8']]
};

const PAGE_JS = String.raw`
window.KM = {
  async analyze(svgStr, dpr, rays) {
    const host = document.getElementById('host');
    host.innerHTML = svgStr;
    const svg = host.querySelector('svg');
    const W = parseFloat(svg.getAttribute('width')), H = parseFloat(svg.getAttribute('height'));
    const n = Math.ceil(W * dpr - 0.01), m = Math.ceil(H * dpr - 0.01); // (round 119: a 13 px icon is 16.25 screen px at 125 %: drawn 1:1, not squeezed into 16)
    const els = Array.from(svg.querySelectorAll('path,circle,ellipse,rect,line,polyline,polygon'));
    const info = els.map(function (e) {
      const cs = getComputedStyle(e);
      return { e: e, stroke: cs.stroke !== 'none' && parseFloat(cs.strokeWidth) > 0 && cs.visibility !== 'hidden', sw: parseFloat(cs.strokeWidth), dash: cs.strokeDasharray, dashOff: parseFloat(cs.strokeDashoffset) || 0 };
    });
    async function raster(only) {
      const c = svg.cloneNode(true);
      c.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      c.setAttribute('width', W * dpr); c.setAttribute('height', H * dpr);
      c.setAttribute('style', 'color:#000');
      if (only != null) Array.from(c.querySelectorAll('path,circle,ellipse,rect,line,polyline,polygon')).forEach(function (e, i) { if (i !== only) e.setAttribute('visibility', 'hidden'); });
      const img = new Image();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c));
      await img.decode();
      const cv = document.createElement('canvas'); cv.width = n; cv.height = m;
      const x = cv.getContext('2d'); x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, n, m).data, a = new Float32Array(n * m);
      for (let i = 0; i < n * m; i++) a[i] = d[i * 4 + 3] / 255;
      return a;
    }
    const out = { n: n, elements: [], rays: [] };
    for (let k = 0; k < info.length; k++) {
      const it = info[k];
      if (!it.stroke) continue;
      const e = it.e, M = e.getCTM();
      const L = e.getTotalLength();
      const sc = Math.hypot(M.a, M.b) * dpr; // screen px per user unit
      const N = Math.max(2, Math.ceil(L * sc / 0.05)), stepU = L / N, step = stepU * sc;
      let dash = null;
      if (it.dash && it.dash !== 'none') { dash = it.dash.split(/[ ,]+/).map(parseFloat).filter(function (v) { return !isNaN(v); }); if (dash.length % 2) dash = dash.concat(dash); }
      const dashTot = dash ? dash.reduce(function (s, v) { return s + v; }, 0) : 0;
      const on = function (l) {
        if (!dash) return true;
        let t = ((l + it.dashOff) % dashTot + dashTot) % dashTot;
        for (let i = 0; i < dash.length; i++) { if (t < dash[i]) return i % 2 === 0; t -= dash[i]; }
        return true;
      };
      const P = [];
      for (let i = 0; i <= N; i++) {
        const p = e.getPointAtLength(i * stepU);
        P.push({ x: (M.a * p.x + M.c * p.y + M.e) * dpr, y: (M.b * p.x + M.d * p.y + M.f) * dpr, on: on(i * stepU), s: i * step });
      }
      // runs: a jump (new subpath) or a dash gap ends a run
      const runs = []; let cur = [];
      for (let i = 0; i < P.length; i++) {
        if (i > 0 && Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y) > 3 * step) { if (cur.length) runs.push(cur); cur = []; }
        if (!P[i].on) { if (cur.length) runs.push(cur); cur = []; P[i].run = -1; continue; }
        cur.push(i);
      }
      if (cur.length) runs.push(cur);
      // a closed element: the first and last run join
      const closed = /circle|ellipse|rect|polygon/.test(e.nodeName) || /z\s*$/i.test(e.getAttribute('d') || '');
      // tangent and curvature
      const ang = function (i, j) { return Math.atan2(P[j].y - P[i].y, P[j].x - P[i].x); };
      const w = Math.max(1, Math.round(0.25 / step)), w2 = Math.max(1, Math.round(0.6 / step));
      runs.forEach(function (r, ri) {
        const len = r.length;
        r.forEach(function (idx, q) {
          const a0 = r[Math.max(0, q - w)], a1 = r[Math.min(len - 1, q + w)];
          P[idx].t = ang(a0, a1);
          P[idx].run = ri; P[idx].q = q;
        });
        r.forEach(function (idx, q) {
          const b0 = r[Math.max(0, q - w2)], b1 = r[Math.min(len - 1, q + w2)];
          let dth = P[b1].t - P[b0].t; while (dth > Math.PI) dth -= 2 * Math.PI; while (dth < -Math.PI) dth += 2 * Math.PI;
          const ds = P[b1].s - P[b0].s || 1;
          P[idx].k = dth / ds;
        });
      });
      // corners: a jump of direction between neighbours; excluded zone 0.8 px around them and 1 px at open ends
      const excl = new Uint8Array(P.length);
      runs.forEach(function (r) {
        for (let q = 1; q < r.length; q++) {
          let dth = Math.atan2(P[r[q]].y - P[r[q - 1]].y, P[r[q]].x - P[r[q - 1]].x) - (q > 1 ? Math.atan2(P[r[q - 1]].y - P[r[q - 2]].y, P[r[q - 1]].x - P[r[q - 2]].x) : Math.atan2(P[r[q]].y - P[r[q - 1]].y, P[r[q]].x - P[r[q - 1]].x));
          while (dth > Math.PI) dth -= 2 * Math.PI; while (dth < -Math.PI) dth += 2 * Math.PI;
          if (Math.abs(dth) > 0.2) { const s0 = P[r[q]].s; r.forEach(function (idx) { if (Math.abs(P[idx].s - s0) < 0.8) excl[idx] = 1; }); }
        }
        const sA = P[r[0]].s, sB = P[r[r.length - 1]].s;
        const isWhole = closed && runs.length === 1;
        if (!isWhole) r.forEach(function (idx) { if (P[idx].s - sA < 1 || sB - P[idx].s < 1) excl[idx] = 1; });
      });
      P.forEach(function (p, i) { if (p.run == null || p.run < 0) excl[i] = 1; });
      // the pixels of this element alone
      const A = await raster(k);
      const binOf = new Int32Array(P.length).fill(-1);
      const bins = [];
      runs.forEach(function (r) {
        const s0 = P[r[0]].s, nb = Math.max(1, Math.round((P[r[r.length - 1]].s - s0) / 1));
        const len = (P[r[r.length - 1]].s - s0) / nb; // bins of about 1 px, the run cut evenly
        const base = bins.length;
        for (let b = 0; b < nb; b++) bins.push({ peak: 0, ink: 0, cnt: 0, ok: true, k: 0, t: [], len: len });
        r.forEach(function (idx) {
          const b = base + Math.min(nb - 1, Math.floor((P[idx].s - s0) / len));
          binOf[idx] = b; const B = bins[b];
          B.cnt++; if (excl[idx]) B.ok = false; B.k += Math.abs(P[idx].k); B.t.push(P[idx].t);
        });
      });
      // ink: every inked pixel to the nearest point of the line; peak: per point the darkest pixel within 0.75 px along and
      // 1.2 px across the line (so a 45 degree line through pixel centres always sees its centre pixel), averaged per piece
      const inked = [];
      for (let py = 0; py < m; py++) for (let px = 0; px < n; px++) {
        const v = A[py * n + px]; if (v < 0.004) continue;
        const cx = px + 0.5, cy = py + 0.5;
        inked.push([cx, cy, v]);
        let best = -1, bd = 1e9;
        for (let i = 0; i < P.length; i++) { const dx = P[i].x - cx, dy = P[i].y - cy, dd = dx * dx + dy * dy; if (dd < bd) { bd = dd; best = i; } }
        const b = binOf[best]; if (b < 0) continue;
        bins[b].ink += v;
      }
      P.forEach(function (p, i) {
        const b = binOf[i]; if (b < 0) return;
        const tx = Math.cos(p.t), ty = Math.sin(p.t);
        let pk = 0;
        for (let j = 0; j < inked.length; j++) {
          const dx = inked[j][0] - p.x, dy = inked[j][1] - p.y, along = dx * tx + dy * ty, across = -dx * ty + dy * tx;
          if (Math.abs(along) <= 0.75 && Math.abs(across) <= 1.2 && inked[j][2] > pk) pk = inked[j][2];
        }
        bins[b].peak += pk;
      });
      bins.forEach(function (B) { if (B.cnt) B.peak /= B.cnt; });
      const res = { el: e.nodeName + (e.getAttribute('class') ? '.' + e.getAttribute('class') : ''), sw: +(it.sw * sc).toFixed(3), groups: {}, profile: [] };
      bins.forEach(function (B) {
        if (!B.ok || B.cnt < 3) { res.profile.push(null); return; }
        const kk = B.k / B.cnt, straight = kk < 0.02;
        const t = B.t[Math.floor(B.t.length / 2)];
        let deg = ((t * 180 / Math.PI) % 180 + 180) % 180;
        let bin = Math.round(deg / 15) * 15 % 180;
        const lab = (straight ? 'S' : 'B') + bin;
        (res.groups[lab] = res.groups[lab] || []).push({ peak: B.peak, ink: B.ink / B.len, rawInk: B.ink, len: B.len });
        res.profile.push({ lab: lab, peak: B.peak, ink: B.ink / B.len });
      });
      out.elements.push(res);
    }
    if (rays && rays.length) {
      const A = await raster(null);
      rays.forEach(function (r) {
        const x0 = r[0] * dpr, y0 = r[1] * dpr, x1 = r[2] * dpr, y1 = r[3] * dpr, L = Math.hypot(x1 - x0, y1 - y0);
        const seq = []; let last = -1;
        for (let s = 0; s <= L; s += 0.02) {
          const x = Math.floor(x0 + (x1 - x0) * s / L), y = Math.floor(y0 + (y1 - y0) * s / L);
          if (x < 0 || y < 0 || x >= n || y >= m) continue;
          const id = y * n + x; if (id === last) continue; last = id;
          seq.push(Math.round(A[id] * 100));
        }
        // the strokes the ray crosses: every pixel within 0.75 px of the ray, projected on it; a stroke is a run of ink,
        // its middle the ink-weighted centroid (so the distances between strokes and the clear gaps can be compared)
        const pts = [], ux = (x1 - x0) / L, uy = (y1 - y0) / L;
        for (let py = 0; py < m; py++) for (let px = 0; px < n; px++) {
          const v = A[py * n + px]; if (v < 0.03) continue;
          const dx = px + 0.5 - x0, dy = py + 0.5 - y0, al = dx * ux + dy * uy, ac = -dx * uy + dy * ux;
          if (Math.abs(ac) <= 0.75 && al >= 0 && al <= L) pts.push([al, v]);
        }
        pts.sort(function (a, b) { return a[0] - b[0]; });
        const strokes = []; let cs = null;
        pts.forEach(function (q) {
          if (!cs || q[0] - cs.last > 1.05) { cs = { sw: 0, s: 0, last: q[0], first: q[0], pk: 0 }; strokes.push(cs); }
          cs.sw += q[1]; cs.s += q[0] * q[1]; cs.last = q[0]; cs.pk = Math.max(cs.pk, q[1]);
        });
        out.rays.push({ name: r[4] || '', seq: seq, strokes: strokes.map(function (k) { return { at: +(k.s / k.sw).toFixed(2), ink: +k.sw.toFixed(2), pk: +k.pk.toFixed(2), from: +k.first.toFixed(2), to: +k.last.toFixed(2) }; }) });
      });
    }
    return out;
  }
};`;

const med = (a) => { if (!a.length) return NaN; const s = a.slice().sort((x, y) => x - y); return s[Math.floor((s.length - 1) / 2)]; };
const pct = (v) => (isNaN(v) ? ' --' : String(Math.round(v * 100)).padStart(3));

// summary of one analysis: per element and group, the median peak and ink; over the icon, straight against bend
function summarize(r) {
  const S = [], B = [], Bi = [], Si = [], lines = [];
  r.elements.forEach((el) => {
    const gs = Object.keys(el.groups).sort((a, b) => (a[0] === b[0] ? parseInt(a.slice(1)) - parseInt(b.slice(1)) : a < b ? 1 : -1));
    lines.push('  ' + el.el.padEnd(14) + ' w' + el.sw.toFixed(2) + '  ' + gs.map((g) => {
      const v = el.groups[g];
      v.forEach((x) => { (g[0] === 'S' ? S : B).push(x.peak); (g[0] === 'S' ? Si : Bi).push(x); });
      const ink = v.reduce((a, x) => a + x.rawInk, 0) / v.reduce((a, x) => a + x.len, 0);
      return g + ':' + pct(med(v.map((x) => x.peak))).trim() + '/' + pct(ink).trim() + '(' + v.length + ')';
    }).join(' '));
  });
  const all = S.concat(B).sort((a, b) => a - b);
  const q = (p) => all.length ? all[Math.min(all.length - 1, Math.floor(p * all.length))] : NaN;
  return {
    lines, straightPeak: med(S), bendPeak: med(B), straightInk: Si.reduce((a, x) => a + x.rawInk, 0) / Si.reduce((a, x) => a + x.len, 0), bendInk: Bi.reduce((a, x) => a + x.rawInk, 0) / Bi.reduce((a, x) => a + x.len, 0),
    bendP10: (() => { const b = B.slice().sort((x, y) => x - y); return b.length ? b[Math.floor(0.1 * b.length)] : NaN; })(),
    bendP90: (() => { const b = B.slice().sort((x, y) => x - y); return b.length ? b[Math.floor(0.9 * b.length)] : NaN; })(),
    p10: q(0.1), p90: q(0.9), nS: S.length, nB: B.length
  };
}
function headline(s) {
  return 'straight peak ' + pct(s.straightPeak) + ' ink ' + pct(s.straightInk) + ' | bend peak ' + pct(s.bendPeak) + ' (P10 ' + pct(s.bendP10).trim() + ', P90 ' + pct(s.bendP90).trim() + ') ink ' + pct(s.bendInk) + ' | all P10-P90 ' + pct(s.p10).trim() + '-' + pct(s.p90).trim();
}

async function session(dpr, port) {
  port = port || 9400 + Math.floor(Math.random() * 400);
  const b = await launch(dpr, port, 1400, 1400);
  const page = path.join(ROUND, 'measure-page.html');
  const setL = path.join(HERE, '../set-l/set-l.js');
  fs.writeFileSync(page, '<!doctype html><meta charset="utf-8"><body><div id="host" style="position:absolute;left:10px;top:10px"></div>' +
    '<div id="topbar" hidden></div><div id="statusbar" hidden></div><div id="stage" hidden></div><div id="toolbarStub" hidden></div>' +
    '<script>window.DT = {};</script><script src="' + fileUrl(path.join(REPO, 'js/core-geom.js')) + '"></script>' +
    '<script>DT.uiShared = { $: function (id) { return document.getElementById(id); }, toolbar: document.getElementById("toolbarStub") }; DT.motion = { still: function (f) { f(); } };</script>' +
    '<script src="' + fileUrl(path.join(REPO, 'js/ui-icons.js')) + '"></script>' +
    '<script src="' + fileUrl(path.join(HERE, 'set-k.js')) + '"></script>' +
    (fs.existsSync(setL) ? '<script src="' + fileUrl(setL) + '"></script>' : '') + '</body>');
  await b.send('Page.navigate', { url: fileUrl(page) });
  for (let i = 0; i < 50; i++) { if (await b.evalJs('document.readyState === "complete" && !!window.DT && !!DT.uiShared.ICON').catch(() => false)) break; await new Promise((r) => setTimeout(r, 100)); }
  await b.evalJs(PAGE_JS);
  const realDpr = await b.evalJs('devicePixelRatio');
  if (Math.abs(realDpr - dpr) > 0.01) throw new Error('devicePixelRatio ' + realDpr + ' instead of ' + dpr);
  return {
    b,
    analyze: (svg, rays) => b.evalJs('KM.analyze(' + JSON.stringify(svg) + ', ' + dpr + ', ' + JSON.stringify(rays || []) + ')'),
    evalJs: b.evalJs,
    close: () => b.close()
  };
}

// today's icons (A) as raw svgs on their grid (at 100 % the app shows them so; at 125 / 150 % pixelIcon redraws them)
const A_SRC = {
  pipe: ['TOOL_ICON', 'pipe', 20, 20], hand: ['TOOL_ICON', 'pan', 20, 20], circle: ['TOOL_ICON', 'circle', 20, 20], oval: ['TOOL_ICON', 'oval', 20, 20],
  round: ['TOOL_ICON', 'round', 20, 20], free: ['TOOL_ICON', 'free', 20, 20], callout: ['TOOL_ICON', 'call', 20, 20], snappt: ['TOOL_ICON', 'snappt', 20, 20],
  cloud: ['TOOL_ICON', 'cloud', 20, 20], magnet: ['ICON', 'snap', 16, 16], undo: ['ICON', 'undo', 18, 16], redo: ['ICON', 'redo', 18, 16], rotref: ['ICON', 'rotref', 16, 16],
  arc: ['TOOL_ICON', 'arc', 20, 20], node: ['TOOL_ICON', 'node', 20, 20]
};

async function main() {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
  const dpr = parseFloat(arg('dpr', '1'));
  const sets = arg('sets', 'A,I,K').split(',');
  const showProfile = process.argv.includes('--profile');
  const s = await session(dpr);
  try {
    const kIds = await s.evalJs('window.ICON_SETS && ICON_SETS.K ? Object.keys(ICON_SETS.K.icons) : []');
    const ids = arg('ids', kIds.concat(['arc', 'node']).join(',')).split(',');
    const json = {};
    for (const id of ids) {
      console.log('== ' + id + ' at ' + dpr * 100 + ' %');
      for (const set of sets) {
        let svg = null;
        if (set === 'A' && A_SRC[id]) { const a = A_SRC[id]; svg = await s.evalJs('DT.uiShared.svg(DT.uiShared.' + a[0] + '.' + a[1] + ', ' + a[2] + ', ' + a[3] + ')'); }
        else if (set === 'I' && I[id]) svg = I[id];
        else if (set === 'K' || set === 'L' || set === 'Kalt') {
          const key = set === 'Kalt' ? 'K' : set, part = set === 'Kalt' ? 'alt' : 'icons';
          svg = await s.evalJs('(function () { const S = window.ICON_SETS && ICON_SETS.' + key + '; const f = S && S.' + part + ' && S.' + part + '[' + JSON.stringify(id) + ']; return f ? f(' + dpr + ') : null; })()');
        }
        if (!svg) continue;
        const r = await s.analyze(svg, RAYS[id]);
        const sm = summarize(r);
        json[id + '/' + set] = { summary: sm, rays: r.rays };
        console.log(' ' + set.padEnd(4) + headline(sm));
        sm.lines.forEach((l) => console.log('   ' + l));
        r.rays.forEach((ry) => {
          console.log('    ray ' + ry.name + ': ' + ry.seq.join(' '));
          const st = ry.strokes;
          console.log('      strokes at ' + st.map((k) => k.at.toFixed(2) + ' (pk ' + Math.round(k.pk * 100) + ')').join(', ') + ' | spacing ' + st.slice(1).map((k, i) => (k.at - st[i].at).toFixed(2)).join(' ') + ' | clear ' + st.slice(1).map((k, i) => (k.from - st[i].to).toFixed(2)).join(' '));
        });
        if (showProfile) r.elements.forEach((el) => console.log('    profile ' + el.el + ': ' + el.profile.map((p) => (p ? Math.round(p.peak * 100) : '.')).join(' ')));
      }
    }
    if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify(json, null, 1));
  } finally { await s.close(); }
}
module.exports = { session, summarize, headline, I, RAYS, ROUND };
if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });
