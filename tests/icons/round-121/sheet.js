// tests/icons/round-121/sheet.js (round 121): contact sheets of every icon of the app, enlarged, for looking at them icon
// by icon at a scaling.
//
//   node tests/icons/round-121/sheet.js <out folder> <tag> [--dpr 1.25,1.5] [--themes light,dark] [--zoom 8] [--state normal|active]
//          [--css "extra css"] [--js "code run in the page before the sheet is built"] [--pair <an earlier run's tag>] [--app <folder>]
//
// In the real app (file://, headless Edge per scaling) every icon is laid out in a 28 px button over the bar colour, each
// drawn exactly as the app draws it for that scaling (ui-pixels.js pixelIcon / the icon rule's drawPx, centred by
// placeOnPixels): every drawing of the icon rule's table (pxKit.list(), each at its own grid), every icon of ICON / TOOL_ICON,
// and every other svg of the page (panels, dialogs). Writes <tag>-<dpr>-<theme>-<n>.png (pages of 30 icons, enlarged
// --zoom times, nearest neighbour, each with its name; with --pair 12 icons a page, the earlier run's picture of each on its
// left), <tag>-<dpr>-<theme>-true.png (all at true size), -names.json and -faults.json (faults-page.js: the straight lines
// that do not lie on their own pixels). Edge's profile
// and temporary files lie in the out folder and are deleted at the end.
'use strict';
const fs = require('fs'), path = require('path');
const OUT = path.resolve(process.argv[2] || '.'), TAG = process.argv[3] || 'now';
fs.mkdirSync(OUT, { recursive: true });
process.env.TEMP = process.env.TMP = OUT;
const { launch, sleep } = require('../../pixels/cdp.js');
const REPO = path.resolve(__dirname, '../../..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const DPRS = arg('dpr', '1.25,1.5').split(',').map(Number), THEMES = arg('themes', 'light,dark').split(','), ZOOM = +arg('zoom', 8);
const STATE = arg('state', 'normal'), CSS = arg('css', ''), JS = arg('js', ''), PAIR = arg('pair', ''); // pair: an earlier run's tag, shown left of each icon
// --app <folder>: another copy of the app (an earlier commit: git archive <commit> index.html js css lib | tar -x -C <folder>)
const url = 'file:///' + path.join(path.resolve(arg('app', REPO)), 'index.html').split(path.sep).join('/').replace(/ /g, '%20');
const CELL = 28, COLS = 12, PER = 30, PCOLS = 6; // the sheet in the page: COLS across (all of it inside the window); a page of the enlarged pictures: PCOLS across

const PAGE = String.raw`
window.R121S = {
  list() { // [name, svg markup] of every icon, each once
    const U = DT.uiShared, out = [], seen = new Set();
    const add = (name, s, key) => { const k = key || s.replace(/\s+/g, ' '); if (seen.has(k)) return; seen.add(k); out.push([name, s]); };
    const PX = U.pxKit.list(), px = (id, size, name) => add(name || id, U.pxSvg(id, size, 1), 'px:' + id + ':' + size);
    Object.keys(PX).forEach((id) => px(id, PX[id][1]));
    Object.keys(U.TOOL_ICON).forEach((k) => { const v = U.TOOL_ICON[k]; if (v && v.px) px(v.px, 20); else add('tool ' + k, U.svg(v, 20, 20)); });
    Object.keys(U.ICON).forEach((k) => { const v = U.ICON[k]; if (v && v.px) px(v.px, 16); else add('icon ' + k, U.svg(v, 16, 16)); });
    document.querySelectorAll('svg').forEach((g) => {
      if (g.closest('#r121sheet') || g.id === 'isoftTone' || g.closest('#isoftTone') || g.closest('canvas')) return;
      const w = +g.getAttribute('width'), vb = g.getAttribute('viewBox'); if (!w || !vb) return;
      if (g.dataset.px) { px(g.dataset.px, +g.dataset.size, g.dataset.px + ' ' + g.dataset.size); return; }
      const c = g.cloneNode(true); if (g._src != null) { c.innerHTML = g._src; c.setAttribute('viewBox', g._vb); if (g._sw != null) c.setAttribute('stroke-width', g._sw); }
      const host = g.closest('[id]'), lab = (g.closest('button,[title],[data-tool]') || {}).title || (host ? host.id : 'svg');
      add('dom ' + String(lab).slice(0, 18), c.outerHTML);
    });
    return out;
  },
  build(state) {
    let sh = document.getElementById('r121sheet'); if (sh) sh.remove();
    const L = this.list();
    sh = document.createElement('div'); sh.id = 'r121sheet'; sh.className = 'pop open';
    sh.style.cssText = 'position:fixed;left:0;top:0;width:' + (${COLS} * ${CELL}) + 'px;padding:0;border:0;border-radius:0;box-shadow:none;z-index:99999;background:var(--bar);margin:0';
    L.forEach((it, i) => {
      const b = document.createElement('button'); b.className = state === 'active' ? 'active' : '';
      b.style.cssText = 'position:absolute;left:' + (i % ${COLS}) * ${CELL} + 'px;top:' + Math.floor(i / ${COLS}) * ${CELL} + 'px;width:${CELL}px;height:${CELL}px;padding:0;margin:0;border:0;border-radius:0;display:flex;align-items:center;justify-content:center;' +
        'background:' + (state === 'active' ? 'var(--sel-bg)' : 'var(--bar)') + ';--icon-bg:' + (state === 'active' ? 'var(--sel-bg)' : 'var(--bar)') + ';color:' + (state === 'active' ? 'var(--sel)' : 'var(--text)');
      b.innerHTML = it[1]; sh.appendChild(b);
    });
    sh.style.height = Math.ceil(L.length / ${COLS}) * ${CELL} + 'px';
    document.body.appendChild(sh);
    return L.map((x) => x[0]);
  }
};`;

async function frames(b) { await b.evalJs('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => r(1), 60))))'); }

(async () => {
  for (const d of DPRS) {
    const b = await launch(d, 9300 + Math.floor(Math.random() * 600), 1600, 1000);
    try {
      await b.send('Page.navigate', { url });
      for (let i = 0; i < 100; i++) { if (await b.evalJs('!!(window.DT && DT.ui && document.readyState === "complete")').catch(() => false)) break; await sleep(100); }
      await b.evalJs('document.fonts.ready.then(() => 1)'); await sleep(500);
      if (Math.abs(await b.evalJs('devicePixelRatio') - d) > 0.01) throw new Error('devicePixelRatio');
      await b.evalJs(PAGE + '; 1');
      if (CSS) await b.evalJs('(function(){ const s = document.createElement("style"); s.textContent = ' + JSON.stringify(CSS) + '; document.head.appendChild(s); return 1; })()');
      if (JS) await b.evalJs('(function(){ ' + JS + '; return 1; })()');
      for (const th of THEMES) {
        await b.evalJs('document.documentElement.dataset.theme = ' + JSON.stringify(th) + '; 1');
        const names = await b.evalJs('R121S.build(' + JSON.stringify(STATE) + ')');
        await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1500, y: 900, buttons: 0 });
        await sleep(300); await frames(b); await sleep(200);
        const rows = Math.ceil(names.length / COLS), W = COLS * CELL, H = rows * CELL;
        const s = await b.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: W, height: H, scale: 1 } });
        const tag = TAG + '-' + Math.round(d * 100) + '-' + th + (STATE !== 'normal' ? '-' + STATE : '');
        fs.writeFileSync(path.join(OUT, tag + '-true.png'), Buffer.from(s.data, 'base64'));
        // pages of icons, enlarged, with names; with --pair the earlier run's picture of each icon on its left (matched by name)
        let other = null, oNames = null;
        if (PAIR) { const f = path.join(OUT, PAIR + tag.slice(TAG.length)); other = fs.readFileSync(f + '-true.png').toString('base64'); oNames = JSON.parse(fs.readFileSync(f + '-names.json', 'utf8')); }
        const per = PAIR ? 12 : PER, cols = PAIR ? 3 : PCOLS;
        const pages = await b.evalJs('(async function(){ const load = async function (u) { if (!u) return null; const im = new Image(); im.src = "data:image/png;base64," + u; await im.decode(); return im; };' +
          'const im = await load(' + JSON.stringify(s.data) + '), om = await load(' + JSON.stringify(other) + '), ON = ' + JSON.stringify(oNames) + ';' +
          'const N = ' + JSON.stringify(names) + ', d = devicePixelRatio, c = Math.round(' + CELL + ' * d), Z = ' + ZOOM + ', out = [], lab = 18, k2 = om ? 2 : 1, SC = ' + COLS + ', per = ' + per + ', cols = ' + cols + ';' +
          'for (let p = 0; p * per < N.length; p++) { const n = Math.min(per, N.length - p * per), rows = Math.ceil(n / cols), cw = k2 * c * Z + (k2 - 1) * 2;' +
          'const cv = document.createElement("canvas"); cv.width = cols * (cw + 6); cv.height = rows * (c * Z + lab + 6); const x = cv.getContext("2d"); x.imageSmoothingEnabled = false; x.fillStyle = "#ff00ff"; x.fillRect(0, 0, cv.width, cv.height);' +
          'for (let k = 0; k < n; k++) { const i = p * per + k, dx = (k % cols) * (cw + 6), dy = Math.floor(k / cols) * (c * Z + lab + 6);' +
          'x.fillStyle = "#fff"; x.fillRect(dx, dy, cw, lab); x.fillStyle = "#000"; x.font = "13px sans-serif"; x.fillText(N[i] + (om ? "   (left: before, right: now)" : ""), dx + 4, dy + 13);' +
          'const at = function (j) { return [(j % SC) * c, Math.floor(j / SC) * c]; };' +
          'if (om) { const j = ON.indexOf(N[i]); if (j >= 0) { const q = at(j); x.drawImage(om, q[0], q[1], c, c, dx, dy + lab, c * Z, c * Z); } }' +
          'const q = at(i); x.drawImage(im, q[0], q[1], c, c, dx + (k2 - 1) * (c * Z + 2), dy + lab, c * Z, c * Z); }' +
          'out.push(cv.toDataURL().split(",")[1]); } return out; })()');
        pages.forEach((pg, i) => fs.writeFileSync(path.join(OUT, tag + '-' + (i + 1) + '.png'), Buffer.from(pg, 'base64')));
        // the straight lines that do not lie on their own pixels (faults-page.js), per icon
        await b.evalJs(fs.readFileSync(path.join(__dirname, 'faults-page.js'), 'utf8') + '; 1');
        const faults = await b.evalJs('(async function(){ const im = new Image(); im.src = "data:image/png;base64,' + s.data + '"; await im.decode(); const cv = document.createElement("canvas"); cv.width = im.width; cv.height = im.height;' +
          'const x = cv.getContext("2d"); x.drawImage(im, 0, 0); const D = x.getImageData(0, 0, im.width, im.height).data, N = ' + JSON.stringify(names) + ', c = Math.round(' + CELL + ' * devicePixelRatio), o = {};' +
          'N.forEach(function (n, i) { const f = R121F.cell(D, im.width, (i % ' + COLS + ') * c, Math.floor(i / ' + COLS + ') * c, c); if (f.length) o[n] = f; }); return o; })()');
        fs.writeFileSync(path.join(OUT, tag + '-faults.json'), JSON.stringify(faults, null, 1));
        console.log(tag, Object.keys(faults).length, 'icons with a straight line off its pixels');
        fs.writeFileSync(path.join(OUT, tag + '-names.json'), JSON.stringify(names));
        console.log(tag, names.length, 'icons,', pages.length, 'pages');
      }
    } finally { await b.close(); }
  }
})().catch((e) => { console.error(e); process.exit(1); });
