// tests/icons/round-119/shots.js (round 119): pictures of the real app's bars and panels for the black-level page and for
// checking icons enlarged.
//
//   node tests/icons/round-119/shots.js <out folder> [--dpr 1,1.25,1.5] [--themes light,dark] [--tones today:0.85:0.85,...]
//          [--panels xline,call,conv,...] [--zoom 8] [--compose]
//
// Per scaling and theme, per tone setting (name:crisp:curve, the two numbers of css/style.css --icon-crisp and
// --icon-curve), it saves <name>-<dpr>-<theme>-topbar / stylebar / toolbar .png at true size; with --panels the hover
// panels named (their toolbar button hovered) as panel-<name>-<dpr>-<theme>.png; with --zoom every picture also enlarged
// (nearest neighbour) as ...-x8.png; with --compose, per scaling and theme, the tone settings' toolbars side by side
// (bl-<dpr>-<theme>-toolbars.png) and their top and style bars one under the other (bl-<dpr>-<theme>-bars.png), and the
// places of the pieces in pictures.js (black-level.html reads it). Edge's profile and temporary files lie in the out folder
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
const TONES = arg('tones', 'app::').split(',').map((t) => t.split(':'));
const PANELS = arg('panels', '') ? arg('panels').split(',') : [];
const ZOOM = +arg('zoom', 0), COMPOSE = process.argv.includes('--compose'), MANIFEST = {};
const GAP = 12; // CSS px between the pieces
const url = 'file:///' + path.join(REPO, 'index.html').split(path.sep).join('/').replace(/ /g, '%20');

async function shot(b, sel, file) {
  const r = await b.evalJs('(function(){ const e = document.querySelector(' + JSON.stringify(sel) + '); if (!e) return null; const r = e.getBoundingClientRect(), d = devicePixelRatio, x = Math.floor(r.left * d) / d, y = Math.floor(r.top * d) / d; return [x, y, Math.ceil(r.right * d) / d - x, Math.ceil(r.bottom * d) / d - y]; })()');
  if (!r) return null; // (the clip on whole screen pixels: a clip at a fraction of a pixel is resampled, soft)
  const s = await b.send('Page.captureScreenshot', { format: 'png', clip: { x: r[0], y: r[1], width: r[2], height: r[3], scale: 1 } });
  fs.writeFileSync(path.join(OUT, file + '.png'), Buffer.from(s.data, 'base64'));
  if (ZOOM) {
    const z = await b.evalJs('(async function(){ const im = new Image(); im.src = "data:image/png;base64,' + s.data + '"; await im.decode(); const c = document.createElement("canvas"); c.width = im.width * ' + ZOOM + '; c.height = im.height * ' + ZOOM + '; const x = c.getContext("2d"); x.imageSmoothingEnabled = false; x.drawImage(im, 0, 0, c.width, c.height); return c.toDataURL().split(",")[1]; })()');
    fs.writeFileSync(path.join(OUT, file + '-x' + ZOOM + '.png'), Buffer.from(z, 'base64'));
  }
  return r;
}
// the settings' pictures of one scaling and theme put together (in the page, from the files just saved)
async function compose(b, d, th) {
  const g = Math.round(GAP * d), load = (f) => 'data:image/png;base64,' + fs.readFileSync(path.join(OUT, f)).toString('base64');
  const files = TONES.map((t) => ['topbar', 'stylebar', 'toolbar'].map((bar) => load(t[0] + '-' + d * 100 + '-' + th + '-' + bar + '.png')));
  const r = await b.evalJs('(async function(){ const F = ' + JSON.stringify(files) + ', g = ' + g + ';' +
    'const im = await Promise.all(F.map(function (row) { return Promise.all(row.map(async function (u) { const i = new Image(); i.src = u; await i.decode(); return i; })); }));' +
    'const W = Math.max.apply(null, im.map(function (r) { return Math.max(r[0].width, r[1].width); })), bars = document.createElement("canvas"), tools = document.createElement("canvas");' +
    'const hb = im[0][0].height + im[0][1].height; bars.width = W; bars.height = im.length * hb + (im.length - 1) * g; tools.width = im.length * im[0][2].width + (im.length - 1) * g; tools.height = im[0][2].height;' +
    'const xb = bars.getContext("2d"), xt = tools.getContext("2d"), rows = [], cols = [];' +
    'im.forEach(function (r, i) { const y = i * (hb + g); xb.drawImage(r[0], 0, y); xb.drawImage(r[1], 0, y + r[0].height); rows.push(y); const x = i * (r[2].width + g); xt.drawImage(r[2], x, 0); cols.push(x); });' +
    'return { bars: bars.toDataURL().split(",")[1], tools: tools.toDataURL().split(",")[1], rows: rows, rowH: hb, cols: cols, colW: im[0][2].width }; })()');
  fs.writeFileSync(path.join(OUT, 'bl-' + d * 100 + '-' + th + '-bars.png'), Buffer.from(r.bars, 'base64'));
  fs.writeFileSync(path.join(OUT, 'bl-' + d * 100 + '-' + th + '-toolbars.png'), Buffer.from(r.tools, 'base64'));
  ((MANIFEST[d * 100] = MANIFEST[d * 100] || {})[th] = { rows: r.rows, rowH: r.rowH, cols: r.cols, colW: r.colW });
}
async function mouse(b, x, y) { await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, buttons: 0 }); }

(async () => {
  for (const d of DPRS) {
    const b = await launch(d, 9300 + Math.floor(Math.random() * 600), 1600, 1000);
    try {
      await b.send('Page.navigate', { url });
      for (let i = 0; i < 100; i++) { if (await b.evalJs('!!(window.DT && DT.ui && document.readyState === "complete")').catch(() => false)) break; await sleep(100); }
      await sleep(400);
      if (Math.abs(await b.evalJs('devicePixelRatio') - d) > 0.01) throw new Error('devicePixelRatio');
      // a rectangle drawn with the mouse and selected (as the pixel test does), so every icon of the bars is shown and not greyed
      await b.evalJs('DT.setTool("rect"); 1');
      const c = await b.evalJs('(function(){ const r = document.getElementById("canvas").getBoundingClientRect(); return [r.left + r.width * 0.45, r.top + r.height * 0.45]; })()');
      await b.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: c[0], y: c[1], button: 'left', buttons: 1, clickCount: 1 });
      for (let k = 1; k <= 6; k++) { await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: c[0] + k * 20, y: c[1] + k * 12, button: 'left', buttons: 1 }); await sleep(70); }
      await b.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: c[0] + 120, y: c[1] + 72, button: 'left', buttons: 0, clickCount: 1 });
      await sleep(200); await b.evalJs('DT.setTool("select"); 1'); await sleep(200);
      for (const th of THEMES) {
        await b.evalJs('document.documentElement.dataset.theme = ' + JSON.stringify(th) + '; 1');
        for (const t of TONES) {
          await b.evalJs('(function(){ const s = document.documentElement.style; ' + (t[1] ? 's.setProperty("--icon-crisp", "' + t[1] + '"); ' : 's.removeProperty("--icon-crisp"); ') + (t[2] ? 's.setProperty("--icon-curve", "' + t[2] + '"); ' : 's.removeProperty("--icon-curve"); ') + 'return 1; })()');
          await mouse(b, 900, 700); await sleep(300);
          const tag = t[0] + '-' + d * 100 + '-' + th;
          for (const bar of ['topbar', 'stylebar', 'toolbar']) await shot(b, '#' + bar, tag + '-' + bar);
          for (const p of PANELS) {
            const btn = await b.evalJs('(function(){ const map = { xline: ["xline","snappt","xcross"], rect: ["rect","round"], call: ["call","callLine","callNote","hsec","htop"], conv: ["conv","screw"] }; const bs = Array.from(document.querySelectorAll("#toolbar button[data-tool]")); const e = bs.find(x => (map[' + JSON.stringify(p) + '] || [' + JSON.stringify(p) + ']).includes(x.dataset.tool)); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()');
            if (!btn) { console.log('no button for', p); continue; }
            await mouse(b, btn[0], btn[1]); await sleep(600);
            await shot(b, '#' + p + 'Pop', 'panel-' + p + '-' + d * 100 + '-' + th);
            await mouse(b, 900, 700); await sleep(300);
          }
        }
        if (COMPOSE) await compose(b, d, th);
      }
    } finally { await b.close(); }
  }
  if (COMPOSE) {
    fs.writeFileSync(path.join(OUT, 'pictures.js'), '// made by shots.js --compose: the tone settings and where each piece lies in the pictures (screen px)\nwindow.BL = ' + JSON.stringify({ tones: TONES, at: MANIFEST }) + ';\n');
    for (const t of TONES) for (const d of DPRS) for (const th of THEMES) for (const bar of ['topbar', 'stylebar', 'toolbar']) fs.rmSync(path.join(OUT, t[0] + '-' + d * 100 + '-' + th + '-' + bar + '.png'), { force: true });
  }
  console.log('pictures in ' + OUT);
})().catch((e) => { console.error(e); process.exit(1); });
