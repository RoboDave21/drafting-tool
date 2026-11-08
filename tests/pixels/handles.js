// tests/pixels/handles.js: are the handles of a selection sharp, centred and grabbed as before at 100 / 125 / 150 %? (round 85)
//
//   node tests/pixels/handles.js                 100 / 125 / 150 %, light and dark
//   node tests/pixels/handles.js 1.25 dark       only these
//
// The pixel test (audit.js) measures the controls of the bars; the handles are drawn on the canvas, so this script measures
// them: a rectangle, a circle, a triangle, a polyline, a picture, a text, a rectangle turned 90° and 30°, and two shapes
// selected together, all drawn with the mouse (the picture added as audit.js does), in a new headless Edge per scaling
// (cdp.js, its own profile, deleted afterwards). For every mark (the corner squares, the side bars, the middle grips):
//   - drawn alone on a clear canvas at the same place (DT.drawBar / DT.drawSquare): every pixel fully drawn (no soft edge),
//     an edge of exactly 1 screen pixel in blue, white inside, the size in screen pixels, centred on the handle's point
//     within half a screen pixel, a bar lying along its edge;
//   - the app's canvas shows exactly those pixels there (nothing drawn over it, nothing blurred), the canvas itself on whole
//     screen pixels;
//   - with the mouse: over each side bar the resize pointer across its edge, a drag of 24 px outwards changes that side only,
//     the bar's end (6 px along the edge) still grabs, 9 px beside the point nothing does (the hit area of 8 px, as before).
// Writes report.json and screen images (four selections per scaling and mode) to DTOUT (default: a folder in the system's temp folder) and prints
// PROBLEM lines (exit code 1) or "all handles passed".
const { launch, sleep } = require('./cdp.js');
const fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.resolve(__dirname, '..', '..');
const URL = process.env.DTURL || 'file:///' + path.join(ROOT, 'index.html').replace(/\\/g, '/').split('/').map(encodeURIComponent).join('/').replace(/^([A-Za-z])%3A/, '$1:');
const OUT = process.env.DTOUT || path.join(os.tmpdir(), 'dtool-handles', new Date().toISOString().replace(/[:.]/g, '-'));
fs.mkdirSync(OUT, { recursive: true });
const scales = (process.argv[2] || '1,1.25,1.5').split(',').map(Number);
const themes = (process.argv[3] || 'light,dark').split(',');

const frames = (b) => b.evalJs('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => r(1), 40))))');
const ev = (b, type, x, y, extra) => b.send('Input.dispatchMouseEvent', Object.assign({ type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 }, extra || {}));
const move = (b, x, y, held) => b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: held ? 'left' : 'none', buttons: held ? 1 : 0 });
const key = async (b, k, code, vk) => { await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: vk }); await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk }); };
async function drag(b, x0, y0, x1, y1) {
  await move(b, x0, y0); await sleep(30);
  await ev(b, 'mousePressed', x0, y0);
  for (let k = 1; k <= 6; k++) { await move(b, x0 + ((x1 - x0) * k) / 6, y0 + ((y1 - y0) * k) / 6, true); await sleep(20); }
  await ev(b, 'mouseReleased', x1, y1); await sleep(120);
}
async function click(b, x, y) { await move(b, x, y); await sleep(20); await ev(b, 'mousePressed', x, y); await ev(b, 'mouseReleased', x, y); await sleep(60); }

async function ready(b) {
  for (let i = 0; i < 100; i++) { try { if (await b.evalJs('document.readyState === "complete" && !!(window.DT && DT.ui && DT.drawBar)')) break; } catch (e) {} await sleep(150); }
  await b.evalJs('document.fonts.ready.then(() => 1)'); await sleep(600);
}

// the objects, each drawn with the mouse; returns their ids by name (CSS px offsets inside the canvas)
async function build(b) {
  const c = await b.evalJs('(function(){ const r = document.getElementById("canvas").getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()');
  const at = (x, y) => [c[0] + x, c[1] + y];
  const ids = {};
  const last = () => b.evalJs('DT.doc.shapes[DT.doc.shapes.length - 1].id');
  const tool = (t) => b.evalJs('DT.setTool(' + JSON.stringify(t) + '); 1');
  await b.evalJs('DT.snapOn = false; 1');
  await tool('rect'); await drag(b, ...at(80, 140), ...at(240, 240)); ids.rect = await last();
  await tool('ellipse'); await drag(b, ...at(390, 200), ...at(440, 250)); ids.circle = await last(); // drawn from its middle
  await tool('triangle'); await drag(b, ...at(540, 140), ...at(680, 260)); ids.triangle = await last();
  await tool('pline'); for (const p of [[80, 360], [240, 360], [240, 480], [380, 480]]) await click(b, ...at(p[0], p[1]));
  await key(b, 'Enter', 'Enter', 13); await sleep(100); ids.polyline = await last();
  await tool('rect'); await drag(b, ...at(480, 380), ...at(620, 460)); ids.rect90 = await last();
  await tool('rect'); await drag(b, ...at(740, 380), ...at(880, 460)); ids.rect30 = await last();
  await b.evalJs(`(function(){ DT.byId(${JSON.stringify(ids.rect90)}).rot = 90; DT.byId(${JSON.stringify(ids.rect30)}).rot = 30; DT.commit(); return 1; })()`);
  await tool('text'); await click(b, ...at(800, 160)); await sleep(150);
  await b.send('Input.insertText', { text: 'Text' }); await sleep(60);
  await key(b, 'Enter', 'Enter', 13); await sleep(100); ids.text = await last(); // Enter keeps the text (Esc would drop it)
  await tool('select');
  ids.picture = await b.evalJs(`(async function(){ const cv = document.createElement('canvas'); cv.width = 64; cv.height = 48; const x = cv.getContext('2d');
    x.fillStyle = '#c8d4e0'; x.fillRect(0, 0, 64, 48); x.fillStyle = '#334'; x.fillRect(8, 8, 30, 20);
    const im = new Image(); im.src = cv.toDataURL(); await im.decode();
    const v = DT.view, w0 = 120 / v.zoom; // 120 px wide, at 80, 480 in the canvas
    const s = DT.addPicture(cv.toDataURL(), 64, 48, { x: (80 - v.ox) / v.zoom, y: (560 - v.oy) / v.zoom, w: w0, h: w0 * 0.75 }, im);
    DT.commit(); return s.id; })()`);
  return { c, ids };
}

// measures the marks of the current selection (in the page)
const MEASURE = `(function(){
  const cv = document.getElementById('canvas'), k = devicePixelRatio, r = cv.getBoundingClientRect(), out = [];
  const sel = DT.selected(), hs = (sel.length === 1 ? DT.handles(sel[0]) : DT.multiHandles())
    .filter(h => h.id === 'size' || h.id === 'fsize' || h.id === 'msize').map(h => Object.assign({ kind: h.ux !== undefined ? 'bar' : 'square' }, h));
  if (sel.length === 1) for (const g of DT.segGrips(sel[0])) { const q = DT.toScreen(g); hs.push({ kind: 'grip', x: q.x, y: q.y, ux: g.ux, uy: g.uy }); }
  const app = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, W = cv.width;
  const off = document.createElement('canvas'); off.width = cv.width; off.height = cv.height;
  const o = off.getContext('2d', { willReadFrequently: true }); o.setTransform(k, 0, 0, k, 0, 0);
  const onPx = Math.abs(r.left * k - Math.round(r.left * k)) < 0.02 && Math.abs(r.top * k - Math.round(r.top * k)) < 0.02;
  for (const h of hs) {
    o.clearRect(0, 0, W, cv.height);
    if (h.kind === 'square') DT.drawSquare(o, h.x, h.y); else DT.drawBar(o, h.x, h.y, h.ux, h.uy);
    const R = 16 * k, X0 = Math.max(0, Math.floor(h.x * k - R)), Y0 = Math.max(0, Math.floor(h.y * k - R)), X1 = Math.min(W - 1, Math.ceil(h.x * k + R)), Y1 = Math.min(cv.height - 1, Math.ceil(h.y * k + R));
    const D = o.getImageData(0, 0, W, cv.height).data;
    let bx0 = 1e9, by0 = 1e9, bx1 = -1, by1 = -1, soft = 0, wrong = 0, diff = 0, ink = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const i = (y * W + x) * 4; if (!D[i + 3]) continue;
      ink++; sx += x + 0.5; sy += y + 0.5; sxx += (x + 0.5) ** 2; syy += (y + 0.5) ** 2; sxy += (x + 0.5) * (y + 0.5);
      if (D[i + 3] !== 255) soft++;
      bx0 = Math.min(bx0, x); by0 = Math.min(by0, y); bx1 = Math.max(bx1, x); by1 = Math.max(by1, y);
      if (D[i + 3] === 255 && (Math.abs(app[i] - D[i]) > 2 || Math.abs(app[i + 1] - D[i + 1]) > 2 || Math.abs(app[i + 2] - D[i + 2]) > 2)) diff++;
    }
    const axis = h.kind === 'square' ? null : Math.abs(Math.atan2(h.uy, h.ux) % (Math.PI / 2)) < 0.01 || Math.abs(Math.abs(Math.atan2(h.uy, h.ux) % (Math.PI / 2)) - Math.PI / 2) < 0.01;
    let edge = null;
    if (h.kind === 'square' || axis) { // the ring exactly 1 px blue, the inside white
      for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) {
        const i = (y * W + x) * 4, ring = x === bx0 || x === bx1 || y === by0 || y === by1;
        const blue = D[i] === 37 && D[i + 1] === 99 && D[i + 2] === 235, white = D[i] === 255 && D[i + 1] === 255 && D[i + 2] === 255;
        if (D[i + 3] !== 255 || (ring ? !blue : !white)) wrong++;
      }
      edge = { w: bx1 - bx0 + 1, h: by1 - by0 + 1 };
    }
    // the long axis of the ink (its main direction) against the edge's direction
    const mx = sx / ink, my = sy / ink, cxx = sxx / ink - mx * mx, cyy = syy / ink - my * my, cxy = sxy / ink - mx * my;
    const along = 0.5 * Math.atan2(2 * cxy, cxx - cyy), dirErr = h.kind === 'square' ? 0 : Math.abs(Math.sin(along - Math.atan2(h.uy, h.ux)));
    out.push({ kind: h.kind, hx: h.hx, hy: h.hy, x: +h.x.toFixed(2), y: +h.y.toFixed(2), size: edge, axis, soft, wrong, diff,
      offX: +((bx0 + bx1 + 1) / 2 - h.x * k).toFixed(2), offY: +((by0 + by1 + 1) / 2 - h.y * k).toFixed(2), dirErr: +dirErr.toFixed(3), onPx });
  }
  return JSON.stringify(out);
})()`;

const expect = (kind, k) => { const odd = (n) => 2 * Math.round((n - 1) / 2) + 1; return kind === 'square' ? [odd(9 * k), odd(9 * k)] : [odd(13 * k), odd(5 * k)]; };

(async () => {
  const report = [], problems = [];
  let port = +(process.env.DTPORT || 9733);
  for (const sc of scales) {
    const b = await launch(sc, port++, 1600, 1000);
    try {
      b.handlers.push((d) => { if (d.method === 'Runtime.exceptionThrown') problems.push(sc + ' script error ' + JSON.stringify(d.params.exceptionDetails).slice(0, 200)); });
      for (const th of themes) {
        await b.send('Page.navigate', { url: 'about:blank' }); await sleep(200);
        await b.send('Page.navigate', { url: URL }); await ready(b);
        await b.evalJs('localStorage.setItem("dt.theme", ' + JSON.stringify(th) + '); DT.dirty = false; location.reload(); 1').catch(() => {});
        await sleep(400); await ready(b);
        const k = await b.evalJs('devicePixelRatio');
        if (Math.abs(k - sc) > 1e-6) problems.push(`${sc} ${th}: devicePixelRatio ${k}`);
        const { ids } = await build(b);
        for (const name of [...Object.keys(ids), 'multi']) {
          const selIds = name === 'multi' ? [ids.rect, ids.circle] : [ids[name]];
          await b.evalJs('DT.setTool("select"); DT.sel = new Set(' + JSON.stringify(selIds) + '); DT.requestRender(); 1'); await frames(b);
          let marks = JSON.parse(await b.evalJs(MEASURE)), tries = 1;
          while (marks.some((m) => m.diff) && tries < 4) { await frames(b); await sleep(200); marks = JSON.parse(await b.evalJs(MEASURE)); tries++; } // a frame drawn late
          const type = await b.evalJs('DT.byId(' + JSON.stringify(selIds[0]) + ').type');
          if (name === 'text' && type !== 'text') problems.push(`${sc} ${th} text: no text was made (the last object is a ${type})`);
          const bars = marks.filter((m) => m.kind === 'bar').length, sq = marks.filter((m) => m.kind === 'square').length, grips = marks.filter((m) => m.kind === 'grip').length;
          report.push({ scale: sc, theme: th, object: name, squares: sq, bars, grips, tries, marks });
          if (['rect', 'polyline', 'rect30', 'multi'].includes(name)) { // a screen image to look at
            const shot = await b.send('Page.captureScreenshot', { format: 'png' });
            fs.writeFileSync(path.join(OUT, `handles-${sc}-${th}-${name}.png`), Buffer.from(shot.data, 'base64'));
          }
          const wantBars = name === 'text' ? 0 : 4, wantSq = name === 'text' ? 0 : 4;
          if (bars !== wantBars || sq !== wantSq) problems.push(`${sc} ${th} ${name}: ${sq} squares, ${bars} bars (expected ${wantSq}, ${wantBars})`);
          if (name === 'polyline' && grips !== 3) problems.push(`${sc} ${th} ${name}: ${grips} middle grips (expected 3)`);
          for (const m of marks) {
            const id = `${sc} ${th} ${name} ${m.kind}${m.hx !== undefined ? ' ' + m.hx + ',' + m.hy : ''}`;
            if (!m.onPx) problems.push(id + ': the canvas is not on whole screen pixels');
            if (m.diff) problems.push(id + `: ${m.diff} pixels on the canvas differ from the mark drawn alone`);
            if (m.kind !== 'square' && m.dirErr > 0.05) problems.push(id + `: the bar does not lie along its edge (${m.dirErr})`);
            if (m.size) { // along x or y: sharp, exact size, centred
              if (m.soft || m.wrong) problems.push(id + `: ${m.soft} soft pixels, ${m.wrong} pixels not blue edge / white inside`);
              const e = expect(m.kind, k), horiz = m.kind === 'square' || m.size.w >= m.size.h;
              const got = horiz ? [m.size.w, m.size.h] : [m.size.h, m.size.w];
              if (got[0] !== e[0] || got[1] !== e[1]) problems.push(id + `: ${got.join(' x ')} screen px, expected ${e.join(' x ')}`);
              if (Math.abs(m.offX) > 0.5 || Math.abs(m.offY) > 0.5) problems.push(id + `: off its point by ${m.offX}, ${m.offY} screen px`);
            }
          }
        }
        // the mouse on the side bars of the rectangle: pointer, a drag, the bar's end, beside it
        for (const side of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          await b.evalJs('DT.setTool("select"); DT.sel = new Set([' + JSON.stringify(ids.rect) + ']); DT.requestRender(); 1'); await frames(b);
          const h = JSON.parse(await b.evalJs(`(function(){ const r = document.getElementById('canvas').getBoundingClientRect(), s = DT.byId(${JSON.stringify(ids.rect)});
            const h = DT.handles(s).find(h => h.hx === ${side[0]} && h.hy === ${side[1]}); return JSON.stringify({ x: h.x + r.left, y: h.y + r.top, w: s.w, h: s.h, z: DT.view.zoom }); })()`));
          const id = `${sc} ${th} rect side ${side.join(',')}`;
          const cur = async (x, y) => { await move(b, x, y); await sleep(40); return b.evalJs('document.getElementById("canvas").style.cursor'); };
          const mid = await cur(h.x, h.y), end = await cur(h.x + side[1] * 6, h.y + side[0] * 6), beside = await cur(h.x + side[1] * 9, h.y + side[0] * 9);
          const isResize = (c) => c && c !== 'default' && c !== 'move' && !/crosshair/.test(c);
          if (!isResize(mid)) problems.push(id + ': no resize pointer on the bar (' + mid + ')');
          if (end !== mid) problems.push(id + ': the bar\'s end does not grab like its middle');
          if (beside === mid) problems.push(id + ': 9 px beside the point still grabs');
          await drag(b, h.x, h.y, h.x + side[0] * 24, h.y + side[1] * 24);
          const z = JSON.parse(await b.evalJs(`JSON.stringify((function(){ const s = DT.byId(${JSON.stringify(ids.rect)}); return { w: s.w, h: s.h }; })())`));
          const dw = (z.w - h.w) * h.z, dh = (z.h - h.h) * h.z;
          if (side[0] ? Math.abs(dw - 24) > 1 || Math.abs(dh) > 0.01 : Math.abs(dh - 24) > 1 || Math.abs(dw) > 0.01) problems.push(id + `: a 24 px drag changed the size by ${dw.toFixed(2)} x ${dh.toFixed(2)} px`);
          report.push({ scale: sc, theme: th, object: 'rect side ' + side.join(','), pointer: mid, pointerEnd: end, pointerBeside: beside, dw: +dw.toFixed(2), dh: +dh.toFixed(2) });
          await b.evalJs('DT.undo(); 1'); await frames(b);
        }
        await b.evalJs('DT.dirty = false; DT.tabs && DT.tabs.all().forEach(t => t.dirty = false); 1');
      }
    } finally { await b.close(); }
  }
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 1));
  const counts = report.filter((r) => r.marks).reduce((a, r) => a + r.marks.length, 0);
  console.log(`${counts} marks measured, ${scales.length * themes.length * 4} side drags; output: ${OUT}`);
  if (problems.length) { problems.forEach((p) => console.log('PROBLEM ' + p)); process.exitCode = 1; } else console.log('all handles passed');
})().catch((e) => { console.error(e); process.exitCode = 2; });
