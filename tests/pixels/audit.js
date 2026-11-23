// tests/pixels/audit.js: is the interface sharp and centred at 100 / 125 / 150 %, light and dark? (round 52)
//
//   node tests/pixels/audit.js                    all screens, 100 / 125 / 150 %, light and dark (about 15 minutes)
//   node tests/pixels/audit.js 1.5 dark text,pipe  only these scalings, modes and screens
//
// Opens index.html from file:// in a new headless Edge per scaling (--force-device-scale-factor, its own profile, deleted
// afterwards), opens each screen (the bars, every click menu, every hover panel, Crop, the right-click menu, the colour picker
// in Hex / RGB / OKLCH, two dialogs), takes one screen image and measures every control on it (page-audit.js). Writes
// report.json and one PNG per screen to a folder in the system's temp folder (printed at the end; nothing in the project),
// then prints the summary (summary.js). Needs Node 22+ (WebSocket, fetch) and Edge. See README.md and docs/testing.md.
const { launch, sleep } = require('./cdp.js');
const fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.resolve(__dirname, '..', '..');
const URL = process.env.DTURL || 'file:///' + path.join(ROOT, 'index.html').replace(/\\/g, '/').split('/').map(encodeURIComponent).join('/').replace(/^([A-Za-z])%3A/, '$1:');
const OUT = process.env.DTOUT || path.join(os.tmpdir(), 'dtool-pixels', new Date().toISOString().replace(/[:.]/g, '-'));
const PAGE = fs.readFileSync(path.join(__dirname, 'page-audit.js'), 'utf8');
const scales = (process.argv[2] || '1,1.25,1.5').split(',').map(Number);
const themes = (process.argv[3] || 'light,dark').split(',');

const HOVER = { free: 'freePop', dim: 'dimPop', cloud: 'cloudPop', arrow: 'arrowPop', ellipse: 'ellipsePop', rect: 'rectPop', poly: 'polyPop', pipe: 'pipePop', conv: 'convPop', call: 'callPop', xline: 'xlinePop' }; // call: round 64
const CLICK = { text: ['btnTextColor', 'textPop'], shadow: ['btnShadow', 'shadowPop'], hatch: ['btnHatch', 'hatchPop'], align: ['btnAlign', 'alignPop'], combine: ['btnCombine', 'combinePop'],
  resize: ['btnRealSize', 'resizePop'], textH: ['btnTextH', 'textHPop'], unit: ['btnUnit', 'unitPop'], bg: ['btnBg', 'bgPop'], lines: ['btnLines', 'picColorPop'], fill: ['btnFill', 'fillPop'] };
// the dialogs: opened as they are (showModal); dlgPipes through the pipe panel's Edit table… (its table is built then)
const DLG = ['dlgScale', 'dlgPlanScale', 'dlgCalib', 'dlgPdfPage', 'dlgSnapName', 'dlgPipes', 'dlgRestore', 'dlgPalReset', 'dlgStyleReset', 'dlgCloseTab', 'dlgExport', 'dlgHelp', 'dlgSetImport', 'dlgSetReset'];
// round 106: the Settings window, one screen per category; Updates and Advanced as in the desktop app (a stand-in for its
// bridge, with an update ready, so the blue dot shows on the gear and on the word Updates)
const SET = { setGeneral: 'general', setUpdates: 'updates', setAdvanced: 'advanced', setAbout: 'about', setUpdatesWeb: 'updates', // setUpdatesWeb: as in Edge (greyed)
  setFiles: 'files', setFilesWeb: 'files' }; // round 108: Files in the app and as in Edge (greyed)
const ALL = ['bars', ...Object.keys(CLICK), ...Object.keys(HOVER), 'crop', 'ctx', 'ctxSub', 'ctxConv', 'ctxConvSub', 'ctxPic', 'pickHex', 'pickRgb', 'pickLch', 'arrRect', 'arrPolar', ...DLG, ...Object.keys(SET), 'helpFind', 'selList', 'tip', 'tipLong', 'recent', 'notice']; // notice: round 123 (a notice with a button); tip, tipLong: round 83 (a tooltip: Save with its key caps, Cut over five lines); hatchList (round 53) gone in round 63: the patterns are tiles in the hatch menu
// Round 52b (his wish: anything new must be checked without anyone remembering it): what each screen measures. After a run of
// all screens, every menu, panel and dialog of the page (.pop, dialog) that none of them covers is a PROBLEM: add a screen.
const ROOTS = (n) => n === 'bars' ? ['#topbar', '#stylebar', '#toolbar', '#tabbar'] : CLICK[n] ? ['#' + CLICK[n][1]] : HOVER[n] ? ['#' + HOVER[n]]
  : n === 'crop' ? ['#cropPop'] : n === 'ctx' || n === 'ctxConv' || n === 'ctxPic' ? ['#ctxPop'] : n === 'ctxSub' || n === 'ctxConvSub' ? ['#ctxSub'] : n.startsWith('pick') ? ['.pop.cpick']
  : n === 'arrRect' || n === 'arrPolar' ? ['#arrayPop'] : DLG.includes(n) ? ['dialog#' + n] : n === 'helpFind' ? ['dialog#dlgHelp'] : SET[n] ? ['dialog#dlgSettings'] : n === 'selList' ? ['.pop.selPop'] : n === 'recent' ? ['#recentPop'] : n === 'tip' || n === 'tipLong' ? ['#tip'] : n === 'notice' ? ['#toast'] : [];
const SCENES = (process.argv[4] || process.env.DTSC || ALL.join(',')).split(',');

async function ready(b) {
  for (let i = 0; i < 100; i++) { try { if (await b.evalJs('document.readyState === "complete" && !!(window.DT && DT.ui)')) break; } catch (e) {} await sleep(150); }
  await b.evalJs('document.fonts.ready.then(() => 1)'); await sleep(600);
  await b.evalJs(PAGE);
}
const frames = (b) => b.evalJs('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => r(1), 40))))');
const mouse = (b, x, y) => b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
const rectOf = (b, sel) => b.evalJs('(function(){ const e = document.querySelector(' + JSON.stringify(sel) + '); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()');

// a rectangle drawn with the mouse (selected, so the style bar is not greyed) and a picture far away (for the Image / PDF menus)
async function drawRect(b) {
  await b.evalJs('DT.setTool("rect"); 1');
  const c = await rectOf(b, '#canvas');
  const x0 = c[0] + c[2] * 0.45, y0 = c[1] + c[3] * 0.45;
  await b.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: x0, y: y0, button: 'left', buttons: 1, clickCount: 1 });
  const t0 = Date.now();
  for (let k = 1; k <= 6; k++) { await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x0 + k * 20, y: y0 + k * 12, button: 'left', buttons: 1 }); await sleep(20); }
  await sleep(Math.max(0, 400 - (Date.now() - t0))); // round 102: held at least 0.4 s, a press under 0.25 s is a click (round 101)
  await b.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: x0 + 120, y: y0 + 72, button: 'left', buttons: 0, clickCount: 1 });
  await sleep(200);
  await b.evalJs(`(async function(){ DT.setTool('select');
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 48; const x = cv.getContext('2d'); x.fillStyle = '#c8d4e0'; x.fillRect(0,0,64,48); x.fillStyle = '#334'; x.fillRect(8,8,30,20);
    window.__rect = DT.doc.shapes[DT.doc.shapes.length - 1].id;
    const im = new Image(); im.src = cv.toDataURL(); await im.decode();
    const s = DT.addPicture(cv.toDataURL(), 64, 48, { x: -4000, y: -3000, w: 6400, h: 4800 }, im);
    window.__pic = s.id; DT.sel = new Set([window.__rect]); DT.commit(); return 1; })()`);
}

// opens a screen as he would (the bars, a menu, a panel, a dialog …) and returns the selectors of what it shows (the icon
// test, tests/app-icons/run.js, opens the same screens)
async function open(b, name) {
  await mouse(b, 900, 700); await sleep(250);
  await b.evalJs('DT.ui.closeHoverPanels(); DT.ui.closePops(); if (DT.colorPicker.isOpen()) DT.colorPicker.close(false); document.querySelectorAll("dialog[open]").forEach(d => d.close()); if (DT.array.active()) DT.array.cancel(); DT.doc.shapes = DT.doc.shapes.filter(s => s.type !== "conv"); delete DT.byId(window.__pic).locked; document.getElementById("toast").style.display = "none"; DT.sel = new Set([window.__rect]); DT.commit(); 1');
  await b.evalJs('(function(){ if (window.__picPos) { Object.assign(DT.byId(window.__pic), window.__picPos); window.__picPos = null; DT.commit(); } return 1; })()'); // ctxPic moved it into view
  await frames(b);
  let roots = [];
  const picSel = 'DT.sel = new Set([window.__pic]); DT.commit(); 1';
  if (name === 'bars') roots = ['#topbar', '#stylebar', '#toolbar', '#tabbar'];
  // round 53: the hatch menu with a hatch on (its rows not greyed) and its own colour; round 63: the pattern tiles in it
  if (name === 'hatch') { await b.evalJs('(function(){ const s = DT.byId(window.__rect); Object.assign(s, { hatch: "ansi31", hatchColor: "#e32824" }); DT.commit(); return 1; })()'); await frames(b); }
  if (CLICK[name]) {
    if (name === 'bg' || name === 'lines' || name === 'fill') { await b.evalJs(picSel); await frames(b); }
    await b.evalJs('document.getElementById(' + JSON.stringify(CLICK[name][0]) + ').click(); 1'); roots = ['#' + CLICK[name][1]];
  }
  if (HOVER[name] || name === 'crop' || name === 'dlgPipes') { // move the mouse straight onto the button, then into its panel (never across the toolbar)
    let btn;
    if (name === 'crop') { await b.evalJs(picSel); await frames(b); btn = '#btnCrop'; }
    else btn = await b.evalJs(`(function(){ const bs = Array.from(document.querySelectorAll('#toolbar button[data-tool]'));
      const want = ${JSON.stringify(name === 'dlgPipes' ? 'pipe' : name)}; const map = { xline: ['xline','snappt'], rect: ['rect','round'], poly: ['triangle','rtriangle','diamond','pentagon','hexagon','octagon'] };
      const b = bs.find(x => (map[want] || [want]).includes(x.dataset.tool)); return b ? '#toolbar button[data-tool=' + b.dataset.tool + ']' : null; })()`);
    const r = await rectOf(b, btn), pop = name === 'crop' ? 'cropPop' : name === 'dlgPipes' ? 'pipePop' : HOVER[name];
    await mouse(b, r[0] + r[2] / 2, r[1] + r[3] / 2); await sleep(500);
    const p = await rectOf(b, '#' + pop);
    if (p) { await mouse(b, p[0] + p[2] - 4, p[1] + 4); await sleep(250); }
    roots = ['#' + pop];
    if (name === 'dlgPipes') { // the pipe table: Edit table… in the pipe panel
      await b.evalJs('(function(){ const e = Array.from(document.querySelectorAll("#pipeMore button")).find(x => /Edit table/.test(x.textContent)); if (e) e.click(); return 1; })()');
      await sleep(300); await mouse(b, 900, 700); await sleep(200); roots = ['dialog#dlgPipes'];
    }
  }
  if (name === 'ctx' || name === 'ctxSub' || name === 'ctxConv' || name === 'ctxConvSub' || name === 'ctxPic') {
    let c = await rectOf(b, '#canvas'), x = c[0] + c[2] * 0.45 + 120, y = c[1] + c[3] * 0.45 + 36; // on the rectangle's right edge: the shape's menu
    if (name === 'ctxPic') { // round 81: a picture's menu (Use as plan), the picture moved into view above the rectangle for it (its menu inside the window)
      const q = await b.evalJs(`(function(){ const s = DT.byId(window.__pic), r = DT.canvas.getBoundingClientRect(), a = DT.fromScreen({ x: r.width * 0.25, y: r.height * 0.3 });
        window.__picPos = { x: s.x, y: s.y, w: s.w, h: s.h }; Object.assign(s, { x: a.x, y: a.y, w: 120 / DT.view.zoom, h: 90 / DT.view.zoom }); DT.sel = new Set(); DT.commit(); return [r.left + r.width * 0.25, r.top + r.height * 0.3]; })()`);
      await frames(b); x = q[0]; y = q[1];
    }
    if (name === 'ctx') { await b.evalJs('(function(){ const s = DT.byId(window.__rect); Object.assign(s, { fill: "#93c5fd", hatch: "ansi31" }); DT.commit(); return 1; })()'); await frames(b); } // round 63: with Remove fill and Remove hatch
    if (name === 'ctxConv' || name === 'ctxConvSub') { // round 57: a conveyor's menu (Reverse direction, Arrows ▸, Hide label) below the rectangle
      const q = await b.evalJs(`(function(){ const r = DT.canvas.getBoundingClientRect(), a = DT.fromScreen({ x: r.width * 0.45, y: r.height * 0.45 + 130 }), e = DT.fromScreen({ x: r.width * 0.45 + 200, y: r.height * 0.45 + 130 });
        const s = DT.makeConv(a, e, DT.toolStyle('conv')); s.id = DT.newId(); DT.doc.shapes.push(s); DT.sel = new Set([s.id]); DT.commit(); return [r.left + r.width * 0.45 + 100, r.top + r.height * 0.45 + 130]; })()`);
      await frames(b); x = q[0]; y = q[1];
    }
    for (let k = 0; k < 3; k++) { // (round 81: again if the menu did not open; seen now and then for ctxPic)
      await b.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'right', buttons: 2, clickCount: 1 });
      await b.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'right', buttons: 0, clickCount: 1 });
      await sleep(300);
      if (await b.evalJs('document.getElementById("ctxPop").classList.contains("open")')) break;
    }
    roots = ['#ctxPop'];
    if (name === 'ctxSub' || name === 'ctxConvSub') { // the mouse onto the first entry with a submenu (a conveyor: Arrows)
      const h = await b.evalJs('(function(){ const e = document.querySelector("#ctxBtns button.hasSub"); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()');
      for (let k = 0; h && k < 3; k++) { // (a second try: the submenu sometimes misses the first move)
        await mouse(b, h[0] + 8, h[1] + h[3] / 2 + k); await sleep(150); await mouse(b, h[0] + h[2] / 2, h[1] + h[3] / 2); await sleep(400);
        if (await b.evalJs('document.getElementById("ctxSub").classList.contains("open")')) break;
      }
      roots = ['#ctxSub'];
    }
  }
  if (name.startsWith('pick')) {
    const f = { pickHex: 'hex', pickRgb: 'rgb', pickLch: 'oklch' }[name];
    await b.evalJs(`(function(){ const w = document.querySelector('#stylebar .sw button.wheel'); DT.colorPicker.open({ anchor: w, value: '#3d6fe5', title: 'Own colour', live(){}, done(){}, cancel(){} });
      const bb = Array.from(document.querySelectorAll('.cpick .cpFmt button')).find(x => x.dataset.v === ${JSON.stringify(f)}); if (bb && !bb.classList.contains('active')) bb.click(); return 1; })()`);
    roots = ['.pop.cpick'];
  }
  if (name === 'arrRect' || name === 'arrPolar') { // the array panel (round 52b: its fields and switches too)
    await b.evalJs(`(function(){ DT.array.start(); if (${JSON.stringify(name)} === 'arrPolar') document.querySelector('#arrTabs button[data-v=polar]').click(); return 1; })()`);
    roots = ['#arrayPop'];
  }
  if (name === 'dlgHelp' || name === 'helpFind') { // round 65: opened with the ? button (help.js fills it), helpFind with a search typed
    await b.evalJs('document.getElementById("btnHelp").click(); 1');
    if (name === 'helpFind') await b.evalJs('(function(){ const f = document.getElementById("helpFind"); f.value = "cut"; f.dispatchEvent(new Event("input")); return 1; })()');
    roots = ['dialog#dlgHelp'];
  } else if (DLG.includes(name) && name !== 'dlgPipes') { await b.evalJs('document.getElementById(' + JSON.stringify(name) + ').showModal(); 1'); roots = ['dialog#' + name]; }
  if (SET[name]) { // round 106: the Settings window (settings.js), the app's pages through a stand-in for its bridge
    await b.evalJs(`(async function(){ const n = ${JSON.stringify(name)};
      const st = { autoCheck: true, hardwareAcceleration: true, reopen: true, recent: 3, gpuNow: true, update: { app: { status: 'none', version: '' }, tool: { status: 'ready', version: '1.0.4' }, running: '1.0.3', shell: '1.0.3', enabled: true, checking: false, lastCheck: Date.now() } };
      await DT.settings.native(n === 'setGeneral' || n === 'setUpdatesWeb' || n === 'setFilesWeb' ? null : { app: 'desktop', version: '1.0.3', settings: { get: async () => st, set: async () => st, theme() {} }, update: { check: async () => st.update, apply() {}, onChange() {} } });
      DT.settings.open(${JSON.stringify(SET[name])}); await new Promise((r) => setTimeout(r, 100)); return 1; })()`);
    roots = ['dialog#dlgSettings', '#btnSettings'];
  }
  if (name === 'recent') { // round 108: the desktop app's recent drawings under Open, with a stand-in list (one not found)
    await b.evalJs(`(function(){ const f = 'C:\\\\Users\\\\David\\\\OneDrive - Biogas\\\\Projects\\\\Plant Nord\\\\Plans';
      DT.recent.show(true, [{ path: f + '\\\\Layout A.dtool', name: 'Layout A', folder: f, exists: true }, { path: 'C:\\\\Plans\\\\Old site.dtool', name: 'Old site', folder: 'C:\\\\Plans', exists: false },
        { path: 'D:\\\\Pipes and pumps for the digester building, version with the second feeding line.dtool', name: 'Pipes and pumps for the digester building, version with the second feeding line', folder: 'D:\\\\', exists: true }]); return 1; })()`);
    roots = ['#recentPop'];
  }
  if (name === 'selList') { // a dropdown of a dialog (the Export dialog's first)
    await b.evalJs('(function(){ document.getElementById("dlgExport").showModal(); const e = document.querySelector("#dlgExport .selBtn"); if (e) e.click(); return 1; })()');
    await sleep(200); roots = ['#dlgExport .pop.selPop.open'];
  }
  if (name === 'tip' || name === 'tipLong') { // round 83: a tooltip, the mouse resting on Save (one line, key caps) or Cut (five lines)
    const r = await rectOf(b, name === 'tip' ? '#btnSave' : '#btnCut');
    await mouse(b, r[0] + r[2] / 2, r[1] + r[3] / 2); await sleep(800);
    roots = ['#tip'];
  }
  if (name === 'notice') { // round 123: a notice with a button, opened as he would: a locked picture alone, Rotate by reference
    await b.evalJs('(function(){ DT.byId(window.__pic).locked = true; DT.sel = new Set([window.__pic]); DT.commit(); return 1; })()'); await frames(b);
    const r = await rectOf(b, '#btnRotRef');
    await b.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: r[0] + r[2] / 2, y: r[1] + r[3] / 2, button: 'left', buttons: 1, clickCount: 1 });
    await b.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r[0] + r[2] / 2, y: r[1] + r[3] / 2, button: 'left', buttons: 0, clickCount: 1 });
    await mouse(b, 900, 300); await sleep(300);
    roots = ['#toast'];
  }
  await b.evalJs('document.activeElement && document.activeElement.blur && document.activeElement.blur(); 1'); // no focus ring
  return roots;
}

async function scene(b, name) {
  const roots = await open(b, name);
  await frames(b); await sleep(250); await frames(b);
  const list = JSON.parse(await b.evalJs('JSON.stringify(AUD.collect(' + JSON.stringify(roots) + '))'));
  const shot = await b.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  const url = JSON.stringify('data:image/png;base64,' + shot.data);
  const res = JSON.parse(await b.evalJs('AUD.analyze(' + url + ').then(JSON.stringify)'));
  const rings = JSON.parse(await b.evalJs('AUD.rings(' + url + ', ' + JSON.stringify(roots) + ').then(JSON.stringify)'));
  const marks = JSON.parse(await b.evalJs('JSON.stringify(AUD.iconPlace(' + JSON.stringify(roots) + '))')); // round 124: every icon on whole pixels, at its own size
  // round 52b: every pill of every track at once, measured from the track's edges (page-audit.js AUD.tracks)
  await b.evalJs('AUD.pillsOn(true)'); await frames(b); await sleep(120); await frames(b);
  const shot2 = await b.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  const tracks = JSON.parse(await b.evalJs('AUD.tracks(' + JSON.stringify('data:image/png;base64,' + shot2.data) + ', ' + JSON.stringify(roots) + ').then(JSON.stringify)'));
  await b.evalJs('AUD.pillsOn(false)'); await frames(b);
  const fields = JSON.parse(await b.evalJs('JSON.stringify(AUD.fields(' + JSON.stringify(roots) + '))')); // round 54
  // round 84 (a hover panel low in the toolbar reached below the window): every opened menu, panel or dialog inside the window
  const outside = JSON.parse(await b.evalJs('JSON.stringify(' + JSON.stringify(roots) + '.map(s => document.querySelector(s)).filter(e => e && e.offsetParent !== null || e && getComputedStyle(e).position === "fixed").map(e => { const r = e.getBoundingClientRect(); return { kind: "outside the window", name: (e.nodeName === "DIALOG" ? "dialog#" : "#") + e.id, l: r.left, t: r.top, r: innerWidth - r.right, b: innerHeight - r.bottom }; }).filter(o => o.l < -0.5 || o.t < -0.5 || o.r < -0.5 || o.b < -0.5))'));
  const blurry = JSON.parse(await b.evalJs('JSON.stringify(AUD.samples(' + JSON.stringify(roots) + '))')); // round 87b: the line width samples
  let tabRow = [];
  if (name === 'bars') { // round 126: the mouse on the active tab's x (its tooltip hidden for the picture), its square and the name against the tab
    const x = await rectOf(b, '#tabbar .tab.active .x');
    await b.evalJs('document.getElementById("tip").style.visibility = "hidden"; 1');
    await mouse(b, x[0] + x[2] / 2 - 30, x[1] + x[3] / 2); await mouse(b, x[0] + x[2] / 2, x[1] + x[3] / 2); await frames(b); await sleep(150); await frames(b);
    const shot3 = await b.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    tabRow = JSON.parse(await b.evalJs('AUD.tabRow(' + JSON.stringify('data:image/png;base64,' + shot3.data) + ').then(JSON.stringify)'));
    const p = await rectOf(b, '#tabNew'); // round 126c (his report: the +'s hover fill looked off): the mouse on the +
    await mouse(b, p[0] + p[2] / 2 + 3, p[1] + p[3] + 40); await mouse(b, p[0] + p[2] / 2 + 3, p[1] + p[3] / 2); await frames(b); await sleep(150); await frames(b);
    const shot4 = await b.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    tabRow = tabRow.concat(JSON.parse(await b.evalJs('AUD.plusFill(' + JSON.stringify('data:image/png;base64,' + shot4.data) + ').then(JSON.stringify)')));
    await mouse(b, 900, 700); await b.evalJs('document.getElementById("tip").style.visibility = ""; 1');
  }
  return { list, res, rings, tracks, fields: fields.concat(outside, blurry, marks, tabRow), png: shot.data, png2: shot2.data };
}

module.exports = { open, ready, drawRect, frames, mouse, ALL, URL };
if (require.main === module) (async () => {
  fs.mkdirSync(OUT, { recursive: true });
  let port = +(process.env.DTPORT || 9633);
  const report = [];
  for (const sc of scales) {
    const b = await launch(sc, port++, 1600, +(process.env.DTH || 1100));
    b.handlers.push((d) => { if (d.method === 'Runtime.exceptionThrown') { const x = d.params.exceptionDetails; report.push({ scale: sc, theme: '-', scene: '-', kind: 'script error', name: (x.exception && x.exception.description || x.text || '').split(/\r?\n/)[0].slice(0, 150) }); } });
    try {
      await b.send('Page.navigate', { url: URL }); await ready(b);
      // keeps headless Edge drawing frames (it sometimes stops: docs/testing.md, round 37g)
      await b.send('Page.startScreencast', { format: 'jpeg', quality: 10, maxWidth: 200, maxHeight: 200, everyNthFrame: 1 }).catch(() => {});
      for (const th of themes) {
        await b.evalJs('localStorage.setItem("dt.theme", ' + JSON.stringify(th) + '); DT.tabs && DT.tabs.all().forEach(t => t.dirty = false); DT.dirty = false; location.reload(); 1').catch(() => {});
        await sleep(900); await ready(b);
        const dpr = await b.evalJs('devicePixelRatio'); if (Math.abs(dpr - sc) > 1e-6) throw new Error('wrong browser: devicePixelRatio ' + dpr + ' for ' + sc + ' (another Edge on the same port?)');
        await drawRect(b);
        for (const sn of SCENES) {
          let r;
          try { r = await scene(b, sn); } catch (e) { console.log('screen failed:', sn, e.message); continue; }
          r.res.forEach((x) => report.push(Object.assign({ scale: sc, theme: th, scene: sn }, x)));
          r.rings.forEach((x) => report.push(Object.assign({ scale: sc, theme: th, scene: sn }, x)));
          r.tracks.forEach((x) => report.push(Object.assign({ scale: sc, theme: th, scene: sn }, x)));
          r.fields.forEach((x) => report.push(Object.assign({ scale: sc, theme: th, scene: sn }, x)));
          if (r.tracks.length) fs.writeFileSync(path.join(OUT, `s${sc}-${th}-${sn}-pills.png`), Buffer.from(r.png2, 'base64'));
          fs.writeFileSync(path.join(OUT, `s${sc}-${th}-${sn}.png`), Buffer.from(r.png, 'base64'));
          process.stdout.write(`${sc * 100} % ${th} ${sn}: ${r.res.length}   \r`);
        }
        if (ALL.every((n) => SCENES.includes(n))) { // every menu, panel and dialog covered by a screen?
          const sel = [].concat(...ALL.map(ROOTS));
          const miss = JSON.parse(await b.evalJs('JSON.stringify(Array.from(document.querySelectorAll(".pop, dialog")).filter(e => !' + JSON.stringify(sel) + '.some(s => e.matches(s))).map(e => e.id ? (e.nodeName === "DIALOG" ? "dialog#" : "#") + e.id : "." + Array.from(e.classList).join(".")))'));
          Array.from(new Set(miss)).forEach((m) => report.push({ scale: sc, theme: th, scene: '-', kind: 'not tested', name: m }));
        }
        await b.evalJs('DT.tabs && DT.tabs.all().forEach(t => t.dirty = false); DT.dirty = false; 1').catch(() => {});
      }
    } finally { await b.close(); }
  }
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report));
  console.log('\nScreen images and report.json: ' + OUT + '\n');
  require('./summary.js')(report);
})().catch((e) => { console.error(e); process.exit(1); });
