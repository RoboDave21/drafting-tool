// tests/icons/round-121/shots.js (round 121): pictures of the real app's bars for scalings.html, one row per version:
// 1 before this round (a copy of the app at an earlier commit, --before), 2 now (the app as it is), 3 now with every line a
// little thicker at 150 % (the stroke width THICK, css only). Built like round 119b's shots.js.
//
//   node tests/icons/round-121/shots.js <out folder> --before <folder with that copy's index.html> [--dpr 1,1.25,1.5]
//          [--themes light,dark]
//
// Per scaling and theme: sh-<dpr>-<theme>-toolbars.png (the rows' left toolbars side by side), sh-<dpr>-<theme>-bars.png
// (their top and style bars one under the other), sh-<dpr>-<theme>-icons.png (the enlarged icons' buttons, a row per
// version, at true size: the page enlarges them) and pictures.js (where each piece lies). Edge's profile and temporary
// files lie in the out folder and are deleted at the end.
'use strict';
const fs = require('fs'), path = require('path');
const OUT = path.resolve(process.argv[2] || '.');
fs.mkdirSync(OUT, { recursive: true });
process.env.TEMP = process.env.TMP = OUT;
const { launch, sleep } = require('../../pixels/cdp.js');
const REPO = path.resolve(__dirname, '../../..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const DPRS = arg('dpr', '1,1.25,1.5').split(',').map(Number), THEMES = arg('themes', 'light,dark').split(',');
const BEFORE = arg('before', '');
if (!BEFORE) throw new Error('--before <folder>: a copy of the app before this round (git archive <commit> index.html js css lib)');
const GAP = 12; // CSS px between the pieces
// the stroke width of row 3 at 150 % (screen px; the lines of rows 1 and 2 are 1 to 1.1)
const THICK = 1.4;
const fileUrl = (dir) => 'file:///' + path.join(dir, 'index.html').split(path.sep).join('/').replace(/ /g, '%20');
const ROWS = [
  { key: 'before', name: 'Before this round: the 100 % tricks at 125 and 150 % too (walls between pixels, the tone curve).', url: fileUrl(path.resolve(BEFORE)) },
  { key: 'clean', name: 'Clean, lines as wide as now: every straight line on whole pixels, the plain tone (in the app).', url: fileUrl(REPO) },
  { key: 'thick', name: 'Clean, every line a little thicker at 150 % (' + THICK + ' screen px instead of 1).', url: fileUrl(REPO),
    css: ':root[data-px="150"] svg :is(path, circle, ellipse, rect, line, polyline, polygon) { stroke-width: ' + THICK + 'px; }' }
];
const APP = 'clean';
// the icons shown enlarged: [name, the svg in the app]
const ICONS = [['hand', '[data-tool=pan] svg'], ['freehand', '[data-tool=free] svg'], ['cloud', '[data-tool=cloud] svg'], ['pipe', '[data-tool=pipe] svg'],
  ['circle', '[data-tool=ellipse] svg'], ['rectangle', '[data-tool=rect] svg'], ['callout', '[data-tool=call] svg']];
const MANIFEST = {};

async function grab(b, sel, pad) {
  const r = await b.evalJs('(function(){ const e = document.querySelector(' + JSON.stringify(sel) + '); if (!e) return null; const r = e.getBoundingClientRect(), d = devicePixelRatio, p = ' + (pad || 0) + ', x = Math.floor((r.left - p) * d) / d, y = Math.floor((r.top - p) * d) / d; return [x, y, Math.ceil((r.right + p) * d) / d - x, Math.ceil((r.bottom + p) * d) / d - y]; })()');
  if (!r) throw new Error('not found: ' + sel); // (the clip on whole screen pixels: a clip at a fraction of a pixel is resampled, soft)
  const s = await b.send('Page.captureScreenshot', { format: 'png', clip: { x: r[0], y: r[1], width: r[2], height: r[3], scale: 1 } });
  return s.data;
}
// pictures put together in the page: rows of pieces (each row: a list of base64 pngs), side by side or one under the other
async function sheet(b, rows, across) {
  return b.evalJs('(async function(){ const R = ' + JSON.stringify(rows) + ', g = ' + Math.round(GAP * (await b.evalJs('devicePixelRatio'))) + ', across = ' + !!across + ';' +
    'const im = await Promise.all(R.map(function (row) { return Promise.all(row.map(async function (u) { const i = new Image(); i.src = "data:image/png;base64," + u; await i.decode(); return i; })); }));' +
    'const rowW = im.map(function (r) { return r.reduce(function (s, i, k) { return s + i.width + (k ? g : 0); }, 0); }), rowH = im.map(function (r) { return Math.max.apply(null, r.map(function (i) { return i.height; })); });' +
    'const c = document.createElement("canvas"); if (across) { c.width = rowW.reduce(function (s, w, k) { return s + w + (k ? g : 0); }, 0); c.height = Math.max.apply(null, rowH); } else { c.width = Math.max.apply(null, rowW); c.height = rowH.reduce(function (s, h, k) { return s + h + (k ? g : 0); }, 0); }' +
    'const x = c.getContext("2d"), at = []; let o = 0;' +
    'im.forEach(function (r, i) { let p = 0; const cells = []; r.forEach(function (q) { if (across) { x.drawImage(q, o, 0); cells.push([o, 0, q.width, q.height]); } else { x.drawImage(q, p, o); cells.push([p, o, q.width, q.height]); p += q.width + g; } }); at.push(cells); o += (across ? rowW[i] : rowH[i]) + g; });' +
    'return { png: c.toDataURL().split(",")[1], at: at }; })()');
}
const mouse = (b, x, y) => b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, buttons: 0 });

// the app at url, a rectangle drawn with the mouse and selected (as the pixel test does: every icon of the bars shown, not greyed)
async function open(b, url, css) {
  // the drawn rectangle makes the page ask "Leave site?" on the next navigation: answered yes (nothing is saved)
  if (!b.leaveOk) { b.leaveOk = true; b.handlers.push((m) => { if (m.method === 'Page.javascriptDialogOpening') b.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {}); }); }
  await b.send('Page.navigate', { url });
  await sleep(300);
  for (let i = 0; i < 100; i++) { if (await b.evalJs('!!(window.DT && DT.ui && document.readyState === "complete")').catch(() => false)) break; await sleep(100); }
  await b.evalJs('document.fonts.ready.then(() => 1)'); await sleep(400);
  if (css) await b.evalJs('(function(){ const s = document.createElement("style"); s.textContent = ' + JSON.stringify(css) + '; document.head.appendChild(s); return 1; })()');
  await b.evalJs('DT.setTool("rect"); 1');
  const c = await b.evalJs('(function(){ const r = document.getElementById("canvas").getBoundingClientRect(); return [r.left + r.width * 0.45, r.top + r.height * 0.45]; })()');
  await b.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: c[0], y: c[1], button: 'left', buttons: 1, clickCount: 1 });
  for (let k = 1; k <= 6; k++) { await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: c[0] + k * 20, y: c[1] + k * 12, button: 'left', buttons: 1 }); await sleep(80); }
  await b.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: c[0] + 120, y: c[1] + 72, button: 'left', buttons: 0, clickCount: 1 });
  await sleep(200); await b.evalJs('DT.setTool("select"); 1'); await sleep(200);
}

(async () => {
  for (const d of DPRS) {
    const b = await launch(d, 9300 + Math.floor(Math.random() * 600), 1600, 1000);
    try {
      const pics = {}; // theme -> per row
      for (const row of ROWS) {
        await open(b, row.url, row.css);
        if (Math.abs(await b.evalJs('devicePixelRatio') - d) > 0.01) throw new Error('devicePixelRatio');
        for (const th of THEMES) {
          await b.evalJs('document.documentElement.dataset.theme = ' + JSON.stringify(th) + '; 1');
          await mouse(b, 900, 700); await sleep(400);
          const pic = {};
          for (const bar of ['topbar', 'stylebar', 'toolbar']) pic[bar] = await grab(b, '#' + bar);
          pic.icons = [];
          for (const ic of ICONS) pic.icons.push(await grab(b, ic[1], 2));
          (pics[th] = pics[th] || []).push(pic);
        }
      }
      for (const th of THEMES) {
        const P = pics[th], tag = 'sh-' + Math.round(d * 100) + '-' + th, T = await sheet(b, P.map((p) => [p.toolbar]), true);
        // the bars: the top bar over the style bar in one piece per row
        const B2 = await b.evalJs('(async function(){ const R = ' + JSON.stringify(P.map((p) => [p.topbar, p.stylebar])) + ', g = ' + Math.round(GAP * d) + '; const im = await Promise.all(R.map(function (r) { return Promise.all(r.map(async function (u) { const i = new Image(); i.src = "data:image/png;base64," + u; await i.decode(); return i; })); }));' +
          'const W = Math.max.apply(null, im.map(function (r) { return Math.max(r[0].width, r[1].width); })), hb = im[0][0].height + im[0][1].height, c = document.createElement("canvas"); c.width = W; c.height = im.length * hb + (im.length - 1) * g; const x = c.getContext("2d"), rows = [];' +
          'im.forEach(function (r, i) { const y = i * (hb + g); x.drawImage(r[0], 0, y); x.drawImage(r[1], 0, y + r[0].height); rows.push(y); }); return { png: c.toDataURL().split(",")[1], rows: rows, rowH: hb, w: W }; })()');
        const I = await sheet(b, P.map((p) => p.icons), false);
        fs.writeFileSync(path.join(OUT, tag + '-toolbars.png'), Buffer.from(T.png, 'base64'));
        fs.writeFileSync(path.join(OUT, tag + '-bars.png'), Buffer.from(B2.png, 'base64'));
        fs.writeFileSync(path.join(OUT, tag + '-icons.png'), Buffer.from(I.png, 'base64'));
        ((MANIFEST[Math.round(d * 100)] = MANIFEST[Math.round(d * 100)] || {})[th] = { cols: T.at.map((r) => r[0][0]), colW: T.at[0][0][2], rows: B2.rows, rowH: B2.rowH, barW: B2.w, icons: I.at });
        console.log(tag);
      }
    } finally { await b.close(); }
  }
  const names = {}; ROWS.forEach((r) => { names[r.key] = r.name; });
  fs.writeFileSync(path.join(OUT, 'pictures.js'), '// made by shots.js: the rows and where each piece lies in the pictures (screen px)\nwindow.SH = ' +
    JSON.stringify({ cands: ROWS.map((r) => r.key), names: names, app: APP, thick: THICK, icons: ICONS.map((i) => i[0]), at: MANIFEST }) + ';\n');
  console.log('pictures in ' + OUT);
})().catch((e) => { console.error(e); process.exit(1); });
