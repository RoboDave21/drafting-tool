// tests/app-icons/run.js: the icon test (round 124). Every icon the app shows is ChatGPT Astra's drawing, drawn by Astra's
// method, pixel for pixel, at 100 / 125 / 150 %, light and dark.
//
//   node tests/app-icons/run.js                          all of it (about 10 minutes)
//   node tests/app-icons/run.js 1.25 dark bars,text      only these scalings, modes and screens (the screens of tests/pixels/audit.js)
//
// 1. The app's copy js/drafting-icons.js is Astra's file tests/icons/fresh-start/astra/drafting-icons.js, byte for byte.
// 2. Every drawing (all 150): drawn by the app (its markup, js/ui-icons.js) on the surfaces of a button (normal, hovered,
//    active, greyed), and drawn by Astra's own file in a second browser on the same colours; the screen pixels compared.
// 3. Every place: every screen of the pixel test opened as he would (the bars, every menu, panel and dialog; the toolbar's
//    other forms; the Array panel's other arrows), and for every icon shown: its picture on whole screen pixels, N x N screen
//    pixels (one square of the drawing = one screen pixel), the same squares as Astra's file draws for it, and the screen
//    pixels with the picture of Astra's file put in its place compared with the app's.
// A headless Edge per scaling (tests/pixels/cdp.js, its own profile, deleted afterwards). Ends with "All the same" or lists
// every difference; pictures of a difference go to a folder in the system's temp folder (printed).
'use strict';
const { launch, sleep } = require('../pixels/cdp.js');
const AU = require('../pixels/audit.js');
const fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.resolve(__dirname, '..', '..');
const ASTRA = path.join(ROOT, 'tests', 'icons', 'fresh-start', 'astra', 'drafting-icons.js'), COPY = path.join(ROOT, 'js', 'drafting-icons.js');
const OUT = process.env.DTOUT || path.join(os.tmpdir(), 'dtool-app-icons', new Date().toISOString().replace(/[:.]/g, '-'));
const scales = (process.argv[2] || '1,1.25,1.5').split(',').map(Number);
const themes = (process.argv[3] || 'light,dark').split(',');
// the toolbar's other forms (each button shows the form chosen last) and the Array panel's other arrows
const ALT = ['bars:alt1', 'bars:alt2', 'bars:alt3', 'bars:alt4', 'bars:alt5', 'arrRect:flip', 'arrPolar:flip'];
const SCREENS = (process.argv[4] || AU.ALL.concat(ALT).join(',')).split(',');
const SRC = fs.readFileSync(ASTRA, 'utf8');
// on whole screen pixels: within 0.02 screen px, as the pixel test (the browser places boxes in steps of 1/64 px; Astra's
// squares are drawn crisp, so a picture less than half a pixel off still fills the same pixels)
const OFF = 0.02;
const problems = [], log = (p) => { problems.push(p); };

// in the app's page: the original file in a hidden frame (its own element names), the icons of a screen, the swap
const PAGE = `window.__ai = (function () {
  const f = document.createElement('iframe'); f.style.display = 'none'; document.body.appendChild(f);
  f.contentWindow.eval(${JSON.stringify(SRC)});
  f.contentWindow.eval('(' + DT.uiShared.ownDrawings + ')(window.DraftIcons)'); // round 129: the No fill sign, Astra's drawing moved half a pixel where it must be; round 131: the cross at 20 (js/ui-icons.js)
  const cache = {};
  function ref(id, n) { // the squares Astra's file draws for this icon at n x n screen pixels
    const key = id + '-' + n; if (cache[key]) return cache[key];
    const w = f.contentWindow, el = w.DraftIcons.create(id); f.contentDocument.body.appendChild(el);
    const vb = el.querySelector('svg').getAttribute('viewBox'), g = f.contentDocument.getElementById(el.querySelector('use').getAttribute('href').slice(1));
    return (cache[key] = { n: +vb.split(' ')[2], html: g.innerHTML });
  }
  function name(e) { const h = e.closest('button, label, kbd, .k, .fld, [title]') || e.parentElement; return (h.id ? '#' + h.id : '') + ' ' + (h.dataset.tool || h.dataset.k || h.getAttribute('title') || h.textContent || '').trim().slice(0, 40); }
  function collect(roots) {
    const d = devicePixelRatio, out = [];
    document.querySelectorAll(roots.map((r) => r + ' draft-pixel-icon').join(',')).forEach((e) => {
      const s = e.firstElementChild, r = s.getBoundingClientRect();
      if (!r.width || getComputedStyle(e).visibility === 'hidden' || r.right > innerWidth || r.bottom > innerHeight || r.left < 0 || r.top < 0) return;
      const n = +s.getAttribute('viewBox').split(' ')[2], id = e.dataset.icon, R = ref(id, n);
      const use = s.querySelector('use'), g = use && document.getElementById(use.getAttribute('href').slice(1));
      out.push({ id, n, place: name(e), x: r.left * d, y: r.top * d, w: r.width * d, h: r.height * d, refN: R.n, same: !!g && g.innerHTML === R.html });
      e.__k = out.length - 1;
    });
    window.__list = out; return out;
  }
  function swap(on) { // Astra's own squares instead of the app's, in the very same place (and back)
    document.querySelectorAll('draft-pixel-icon').forEach((e) => {
      const s = e.firstElementChild;
      if (on && e.__k != null) {
        const it = window.__list[e.__k], g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.setAttribute('shape-rendering', 'crispEdges'); g.innerHTML = ref(it.id, it.n).html;
        e.__use = s.querySelector('use'); s.replaceChild(g, e.__use);
      } else if (!on && e.__use) { s.replaceChild(e.__use, s.querySelector('g')); e.__use = null; }
      if (!on) e.__k = null;
    });
    return 1;
  }
  async function crops(url, rects) { // the RGBA of each picture on a screen image, as base64
    const im = new Image(); im.src = url; await im.decode();
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
    return rects.map((r) => { const a = x.getImageData(Math.round(r.x), Math.round(r.y), r.n, r.n).data; let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode.apply(null, a.subarray(i, i + 8192)); return btoa(s); });
  }
  return { collect, swap, crops, ref };
})(); 1`;

// part 2: a sheet of every drawing on the surfaces of a button; the same sheet built from Astra's own file
const SHEET = (own) => `(function (C) {
  const ids = Object.keys(DraftIcons.drawings), states = ['normal', 'hover', 'active', 'greyed'], d = devicePixelRatio;
  const old = document.getElementById('__sheet'); if (old) old.remove();
  const host = document.createElement('div'); host.id = '__sheet';
  host.style.cssText = 'position:fixed;left:0;top:0;width:1600px;height:1100px;z-index:2147483647;background:' + C.bar + ';--icon-live:' + C.live + ';--icon-red:' + C.red + ';--icon-green:' + C.green + ';--icon-tone:' + C.tone + ';--icon-pink:' + C.pink + ';--icon-dark:' + C.dark;
  const out = [];
  ids.forEach((id, i) => states.forEach((st, j) => {
    const k = i * 4 + j, c = document.createElement('div');
    c.style.cssText = 'position:absolute;left:' + ((k % 36) * 40 + 8) + 'px;top:' + (Math.floor(k / 36) * 40 + 8) + 'px;width:40px;height:40px;display:grid;place-items:center;color:' + C.text +
      ';background:' + (st === 'hover' ? C.hover : st === 'active' ? C.active : C.bar) + (st === 'greyed' ? ';opacity:' + C.dis : '');
    ${own ? "c.innerHTML = DT.uiShared.svg(id);" : "c.appendChild(DraftIcons.create(id));"}
    host.appendChild(c); out.push({ id, st, c });
  }));
  document.body.appendChild(host);
  return new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => {
    const list = out.map((o) => { // the picture on whole screen pixels, as near as it is
      const e = o.c.firstElementChild, s = e.firstElementChild, r = s.getBoundingClientRect();
      e.style.left = (Math.round(r.left * d) / d - r.left) + 'px'; e.style.top = (Math.round(r.top * d) / d - r.top) + 'px';
      return { e, id: o.id, st: o.st };
    }).map((o) => { const r = o.e.firstElementChild.getBoundingClientRect(); return { id: o.id, st: o.st, x: r.left * d, y: r.top * d, n: +o.e.firstElementChild.getAttribute('viewBox').split(' ')[2] }; });
    requestAnimationFrame(() => requestAnimationFrame(() => res(list)));
  })));
})`;
// the app's colours, as it shows them (the reference sheet takes the same numbers)
const COLOURS = `(function () { const p = document.createElement('div'); document.body.appendChild(p); const cs = getComputedStyle(document.documentElement);
  const col = (v) => { p.style.color = v; return getComputedStyle(p).color; };
  const C = { bar: col('var(--bar)'), hover: col('var(--btn-hover)'), active: col('var(--sel-bg)'), text: col('var(--text)'), live: 'rgb(37, 99, 235)',
    red: col('var(--icon-red)'), green: col('var(--icon-green)'), tone: col('var(--icon-tone)'), pink: col('var(--icon-pink)'), dark: cs.getPropertyValue('--icon-dark').trim(), dis: cs.getPropertyValue('--dis').trim() };
  p.remove(); return JSON.stringify(C); })()`;

const shot = async (b) => 'data:image/png;base64,' + (await b.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })).data;
const diffCount = (a, b) => { const x = Buffer.from(a, 'base64'), y = Buffer.from(b, 'base64'); let n = 0; for (let i = 0; i < x.length; i += 4) if (x[i] !== y[i] || x[i + 1] !== y[i + 1] || x[i + 2] !== y[i + 2]) n++; return x.length === y.length ? n : -1; };
const ALTJS = (i) => `(function(){ DT.setTool(['round','round','round','round','round'][${i}]); DT.setTool(['rtriangle','diamond','pentagon','hexagon','octagon'][${i}]);
  DT.setEllipseMode(${i} % 2 ? 'circle' : 'oval'); DT.convStyle.kind = 'screw'; DT.callStyle.kind = ['line','note','hsec','htop','line'][${i}];
  DT.setTool('snappt'); DT.setTool('select'); DT.refresh(); return 1; })()`;
const RESET = `(function(){ DT.setTool('rect'); DT.setTool('triangle'); DT.setEllipseMode('circle'); DT.convStyle.kind = 'belt'; DT.callStyle.kind = 'circle'; DT.setTool('xline'); DT.setTool('select'); DT.refresh(); return 1; })()`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (!fs.readFileSync(COPY).equals(fs.readFileSync(ASTRA))) log({ kind: 'not Astra\'s file', name: 'js/drafting-icons.js differs from ' + path.relative(ROOT, ASTRA) });
  const seen = new Set(); let places = 0, sheets = 0, all = [];
  let port = +(process.env.DTPORT || 9733);
  for (const sc of scales) {
    const b = await launch(sc, port++, 1600, 1100), rb = await launch(sc, port++, 1600, 1100);
    b.handlers.push((d) => { if (d.method === 'Runtime.exceptionThrown') log({ scale: sc, kind: 'script error', name: (d.params.exceptionDetails.exception || {}).description || d.params.exceptionDetails.text }); });
    try {
      await b.send('Page.navigate', { url: AU.URL }); await AU.ready(b);
      await b.send('Page.startScreencast', { format: 'jpeg', quality: 10, maxWidth: 200, maxHeight: 200, everyNthFrame: 1 }).catch(() => {});
      await rb.send('Page.navigate', { url: 'about:blank' }); await sleep(300); await rb.evalJs(SRC + '; 1'); await rb.evalJs('(' + await b.evalJs('String(DT.uiShared.ownDrawings)') + ')(window.DraftIcons); 1'); all = JSON.parse(await rb.evalJs('JSON.stringify(Object.keys(DraftIcons.drawings))'));
      for (const th of themes) {
        await b.evalJs('localStorage.setItem("dt.theme", ' + JSON.stringify(th) + '); DT.tabs && DT.tabs.all().forEach(t => t.dirty = false); DT.dirty = false; location.reload(); 1').catch(() => {});
        await sleep(900); await AU.ready(b);
        const dpr = await b.evalJs('devicePixelRatio'); if (Math.abs(dpr - sc) > 1e-6) throw new Error('wrong browser: devicePixelRatio ' + dpr + ' for ' + sc);
        await b.evalJs(PAGE);
        // 2. every drawing, the app's against Astra's own
        const C = JSON.parse(await b.evalJs(COLOURS));
        const la = await b.evalJs(SHEET(true) + '(' + JSON.stringify(C) + ').then(l => JSON.stringify(l))').then(JSON.parse);
        const ia = await b.evalJs('__ai.crops(' + JSON.stringify(await shot(b)) + ', ' + JSON.stringify(la) + ')');
        await b.evalJs('document.getElementById("__sheet").remove(); 1');
        const lr = await rb.evalJs(SHEET(false) + '(' + JSON.stringify(C) + ').then(l => JSON.stringify(l))').then(JSON.parse);
        const ir = await b.evalJs('__ai.crops(' + JSON.stringify(await shot(rb)) + ', ' + JSON.stringify(lr) + ')');
        la.forEach((a, i) => {
          const r = lr[i]; sheets++;
          const off = [a.x, a.y].some((v) => Math.abs(v - Math.round(v)) > OFF);
          if (a.n !== r.n || off) log({ scale: sc, theme: th, kind: 'sheet: picture', name: a.id + ' ' + a.st, where: 'n ' + a.n + ' / ' + r.n + (off ? ', off its pixels' : '') });
          else { const n = diffCount(ia[i], ir[i]); if (n) log({ scale: sc, theme: th, kind: 'sheet: pixels differ', name: a.id + ' ' + a.st, where: n + ' of ' + a.n * a.n }); }
        });
        // 3. every place
        await AU.drawRect(b);
        for (const sn of SCREENS) {
          const [base, alt] = sn.split(':');
          let roots;
          try {
            if (alt && alt.startsWith('alt')) { await b.evalJs(ALTJS(+alt.slice(3) - 1)); await AU.frames(b); }
            roots = await AU.open(b, base);
            if (alt === 'flip') { // the other direction of each arrow: a click on each
              await b.evalJs('(function(){ ["arrDirX","arrDirY","arrDirA"].forEach(function (i) { const e = document.getElementById(i); if (e && e.offsetParent) e.click(); }); return 1; })()');
            }
            await AU.frames(b); await sleep(200); await AU.frames(b);
          } catch (e) { log({ scale: sc, theme: th, scene: sn, kind: 'screen failed', name: e.message }); continue; }
          const list = await b.evalJs('JSON.stringify(__ai.collect(' + JSON.stringify(roots) + '))').then(JSON.parse);
          if (list.length) {
            const rects = list.map((x) => ({ x: x.x, y: x.y, n: x.n }));
            const s1 = await b.evalJs('__ai.crops(' + JSON.stringify(await shot(b)) + ', ' + JSON.stringify(rects) + ')');
            await b.evalJs('__ai.swap(true)'); await AU.frames(b);
            const u2 = await shot(b);
            await b.evalJs('__ai.swap(false)'); await AU.frames(b);
            const s2 = await b.evalJs('__ai.crops(' + JSON.stringify(u2) + ', ' + JSON.stringify(rects) + ')');
            let bad = false;
            list.forEach((x, i) => {
              places++; seen.add(x.id);
              const off = [x.x, x.y].some((v) => Math.abs(v - Math.round(v)) > OFF), size = Math.abs(x.w - x.n) > 0.01 || Math.abs(x.h - x.n) > 0.01;
              const w = { scale: sc, theme: th, scene: sn, name: x.id + ' (' + x.place + ')' };
              if (off) log(Object.assign({ kind: 'icon off its pixels', where: x.x.toFixed(2) + ', ' + x.y.toFixed(2) }, w));
              if (size || x.n !== x.refN) log(Object.assign({ kind: 'icon not its size', where: x.w.toFixed(2) + ' x ' + x.h.toFixed(2) + ' screen px, Astra ' + x.refN }, w));
              if (!x.same) log(Object.assign({ kind: 'not Astra\'s squares', where: '' }, w));
              const n = diffCount(s1[i], s2[i]); if (n) { bad = true; log(Object.assign({ kind: 'pixels differ', where: n + ' of ' + x.n * x.n }, w)); }
            });
            if (bad) fs.writeFileSync(path.join(OUT, `s${sc}-${th}-${sn.replace(':', '-')}.png`), Buffer.from(u2.split(',')[1], 'base64'));
          }
          if (alt && alt.startsWith('alt')) await b.evalJs(RESET);
          process.stdout.write(`${sc * 100} % ${th} ${sn}: ${list.length} icons        \r`);
        }
        await b.evalJs('DT.tabs && DT.tabs.all().forEach(t => t.dirty = false); DT.dirty = false; 1').catch(() => {});
      }
    } finally { await b.close(); await rb.close(); }
  }
  console.log('\n');
  console.log('Drawings on the sheet: ' + sheets + ' compared (' + scales.length + ' scalings x ' + themes.length + ' modes x ' + all.length + ' drawings x normal / hovered / active / greyed).');
  console.log('Icons in their places: ' + places + ' compared; drawings seen in a place: ' + seen.size + ' of ' + all.length +
    (seen.size < all.length ? ' (not reached: ' + all.filter((x) => !seen.has(x)).join(', ') + ')' : ''));
  if (!problems.length) console.log('All the same: every icon is Astra\'s drawing, pixel for pixel.');
  else {
    console.log(problems.length + ' differences:');
    problems.slice(0, 80).forEach((p) => console.log('  ' + [p.scale && p.scale * 100 + ' %', p.theme, p.scene, p.kind, p.name, p.where].filter(Boolean).join(' | ')));
    console.log('Screen images of the differences: ' + OUT);
    process.exitCode = 1;
  }
})().catch((e) => { console.error(e); process.exit(1); });
