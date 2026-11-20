// tools/icon-editor/collect.js: the list of every icon the app shows, for the icon editor (round 120).
//
//   node tools/icon-editor/collect.js        writes tools/icon-editor/app-icons.js (about a minute)
//
// Opens index.html from file:// in a headless Edge at 100 % (tests/pixels/cdp.js: its own profile, deleted afterwards),
// opens what is built only when used (every form of the left toolbar's buttons through their panels' tiles, the Array panel,
// the colour picker, the Keyboard shortcuts window, the Settings window) and reads every icon (svg) of the page: what it is
// (ICON / TOOL_ICON key, the icon rule's name, or its place), where it is shown (group, the kind of box, its tooltip, the
// icons beside it) and its drawing as the app has it at 100 %. Then an Edge at 125 % and one at 150 % draw every one of
// them again the app's own way (pixelIcon / drawPx, ui-pixels.js) in a holder in the top bar, for the editor's vector views.
// The mouse pointers are not icons (docs/design/pointers.md) and are not read. Run it again after the app's icons change:
// the editor says when its list is older than the app's drawings.
'use strict';
const { launch, sleep } = require('../../tests/pixels/cdp.js');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const URL = 'file:///' + path.join(ROOT, 'index.html').replace(/\\/g, '/').split('/').map(encodeURIComponent).join('/').replace(/^([A-Za-z])%3A/, '$1:');
const OUT = path.join(__dirname, 'app-icons.js');
const log = (s) => console.log(new Date().toISOString().slice(11, 19) + ' ' + s);

async function ready(b) {
  for (let i = 0; i < 100; i++) { try { if (await b.evalJs('document.readyState === "complete" && !!(window.DT && DT.ui)')) break; } catch (e) {} await sleep(150); }
  await b.evalJs('document.fonts.ready.then(() => 1)'); await sleep(600);
}
const frames = (b) => b.evalJs('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => r(1), 60))))');

// a rectangle drawn with the mouse, selected (the Array panel needs a selection)
async function drawRect(b) {
  await b.evalJs('DT.setTool("rect"); 1');
  const c = await b.evalJs('(function(){ const r = document.getElementById("canvas").getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()');
  const x0 = c[0] + c[2] * 0.45, y0 = c[1] + c[3] * 0.45;
  await b.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: x0, y: y0, button: 'left', buttons: 1, clickCount: 1 });
  for (let k = 1; k <= 6; k++) { await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x0 + k * 20, y: y0 + k * 12, button: 'left', buttons: 1 }); await sleep(70); }
  await b.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: x0 + 120, y: y0 + 72, button: 'left', buttons: 0, clickCount: 1 });
  await sleep(200);
  await b.evalJs('(function(){ DT.setTool("select"); const s = DT.doc.shapes[DT.doc.shapes.length - 1]; if (s) { DT.sel = new Set([s.id]); DT.commit(); } return 1; })()');
}

// ---------- in the app's page ----------
const PAGE = function () {
  const U = DT.uiShared, S = window.__IE = { inst: [], seen: new Set(), table: {} };
  const clean = function (g) {
    const c = g.cloneNode(true);
    ['style', 'data-ax', 'data-ay'].forEach(function (a) { c.removeAttribute(a); });
    return c.outerHTML;
  };
  const inner = function (html) { const t = document.createElement('div'); t.innerHTML = html; const g = t.querySelector('svg'); return g ? g.innerHTML : ''; };
  const gridOf = function (g) {
    const vb = (g.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number), w = parseFloat(g.getAttribute('width'));
    return g.dataset.px ? (U.pxKit.list()[g.dataset.px] || [0, w])[1] : vb.length === 4 ? w + 2 * vb[0] : w;
  };
  // the ICON / TOOL_ICON table: which key draws what (the icon rule's: by name; the others: by their drawing on their grid)
  [['TOOL_ICON', U.TOOL_ICON, 20], ['ICON', U.ICON, 16]].forEach(function (t) {
    Object.keys(t[1]).forEach(function (k) {
      const v = t[1][k], id = v && v.px ? 'px:' + v.px : 'in:' + inner(U.svg(v, t[2], t[2])) + '|' + t[2];
      (S.table[id] = S.table[id] || []).push(t[0] + '.' + k);
    });
  });
  const box = function (g) {
    if (g.closest('#toolbar button')) return 'tool';
    if (g.closest('.fld')) return 'fld';
    if (g.closest('.seg > button')) return g.closest('.seg > button').querySelector('span, b') ? 'tile' : 'seg';
    if (g.closest('.togs > button')) return 'togs';
    if (g.closest('.menu button, .ctxMenu button')) return 'menu';
    if (g.closest('kbd')) return 'kbd';
    if (g.closest('button')) return 'btn';
    return 'plain';
  };
  const group = function (g) {
    if (g.closest('#toolbar')) return 'toolbar';
    if (g.closest('.fld')) return 'fields';
    if (g.closest('#topbar, #stylebar, #tabbar, #statusbar')) return 'bars';
    return 'menus';
  };
  const nameOf = function (g) {
    const b = g.closest('button, kbd'), f = g.closest('.fld');
    let n = b ? b.getAttribute('data-title') || b.getAttribute('title') || '' : '';
    if (!n && b) { const w = b.querySelector('b, span'); n = (w || b).textContent; }
    if (!n && f) { const i = f.querySelector('input'); n = f.getAttribute('data-title') || f.getAttribute('title') || (i && (i.getAttribute('data-title') || i.getAttribute('title'))) || ''; }
    return String(n).trim().replace(/\s+/g, ' ');
  };
  S.scan = function (root, tag) {
    (root || document).querySelectorAll('svg').forEach(function (g) {
      if (g.id === 'isoftTone' || g.closest('#isoftTone') || !g.getAttribute('width') || !g.getAttribute('viewBox')) return;
      const m = clean(g), item = g.closest('button, kbd') || g.closest('.fld') || g.parentElement;
      const row = item.parentElement, items = row ? Array.from(row.children).filter(function (c) { return c.querySelector && c.querySelector('svg'); }) : [item];
      const pop = g.closest('.pop[id], dialog[id], #toolbar, #topbar, #stylebar, #tabbar, #statusbar, #tip');
      const host = row && row.closest('[id]');
      const rec = { m: m, px: g.dataset.px || '', size: parseFloat(g.getAttribute('width')), grid: gridOf(g), inner: g.innerHTML, box: box(g), group: group(g),
        name: nameOf(g), where: pop ? pop.id : '', place: (host ? host.id : '') + (item.dataset.k ? '.' + item.dataset.k : item.dataset.v ? '.' + item.dataset.v : item.dataset.tool ? '.' + item.dataset.tool : item.id ? '.' + item.id : '.' + items.indexOf(item)),
        alone: !item.textContent.trim() && item.children.length === 1, row: items.map(function (c) { const s = c.querySelector('svg'); return s ? clean(s) : ''; }), at: items.indexOf(item), tag: tag || '' };
      const key = m + '\n' + rec.where + '\n' + rec.name + '\n' + rec.place;
      if (S.seen.has(key)) return;
      S.seen.add(key); S.inst.push(rec);
    });
  };
  S.scan(document, 'start');
  return S.inst.length;
};

// the forms of the left toolbar's buttons: every tile of every hover panel of the toolbar clicked once, the toolbar read after each
const FORMS = function () {
  const S = window.__IE, pops = ['freePop', 'dimPop', 'cloudPop', 'arrowPop', 'ellipsePop', 'rectPop', 'polyPop', 'pipePop', 'convPop', 'callPop', 'xlinePop'];
  let n = 0;
  pops.forEach(function (id) {
    const p = document.getElementById(id); if (!p) return;
    p.querySelectorAll('.seg > button').forEach(function (b) {
      try { b.click(); n++; } catch (e) {}
      S.scan(document.getElementById('toolbar'), 'form');
    });
  });
  try { DT.setTool('select'); } catch (e) {}
  return n;
};

// the right-click menu of the rectangle and its Shape submenu, then a conveyor's menu and its Arrows submenu (built when opened)
async function ctxMenus(b) {
  const mouse = (x, y) => b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  const right = async (x, y) => {
    for (let k = 0; k < 3; k++) {
      await b.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'right', buttons: 2, clickCount: 1 });
      await b.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'right', buttons: 0, clickCount: 1 });
      await sleep(300);
      if (await b.evalJs('document.getElementById("ctxPop").classList.contains("open")')) return true;
    }
    return false;
  };
  const subs = async (tag) => { // every entry with a submenu, one after the other
    const n = await b.evalJs('document.querySelectorAll("#ctxBtns button.hasSub").length');
    for (let i = 0; i < n; i++) {
      const h = await b.evalJs('(function(){ const e = document.querySelectorAll("#ctxBtns button.hasSub")[' + i + ']; if (!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()');
      if (!h) continue;
      await mouse(h[0] + 8, h[1] + h[3] / 2); await sleep(150); await mouse(h[0] + h[2] / 2, h[1] + h[3] / 2); await sleep(400);
      await b.evalJs('__IE.scan(document.getElementById("ctxSub"), ' + JSON.stringify(tag + ' sub') + '); 1');
    }
  };
  const c = await b.evalJs('(function(){ const r = document.getElementById("canvas").getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()');
  await b.evalJs('(function(){ const s = DT.doc.shapes.find(x => x.type === "box"); if (s) { DT.sel = new Set([s.id]); DT.commit(); } return 1; })()'); await frames(b);
  if (await right(c[0] + c[2] * 0.45 + 120, c[1] + c[3] * 0.45 + 36)) { await b.evalJs('__IE.scan(document.getElementById("ctxPop"), "ctx"); 1'); await subs('ctx'); log('right-click menu of a shape read'); }
  else log('right-click menu did not open');
  await b.evalJs('DT.ui.closePops(); 1'); await mouse(5, 500); await sleep(200);
  const q = await b.evalJs(`(function(){ const r = DT.canvas.getBoundingClientRect(), a = DT.fromScreen({ x: r.width * 0.45, y: r.height * 0.45 + 130 }), e = DT.fromScreen({ x: r.width * 0.45 + 200, y: r.height * 0.45 + 130 });
    const s = DT.makeConv(a, e, DT.toolStyle('conv')); s.id = DT.newId(); DT.doc.shapes.push(s); DT.sel = new Set([s.id]); DT.commit(); return [r.left + r.width * 0.45 + 100, r.top + r.height * 0.45 + 130]; })()`);
  await frames(b);
  if (await right(q[0], q[1])) { await b.evalJs('__IE.scan(document.getElementById("ctxPop"), "ctx conveyor"); 1'); await subs('ctx conveyor'); log('right-click menu of a conveyor read'); }
  else log('right-click menu of the conveyor did not open');
  await b.evalJs('DT.ui.closePops(); 1');
}

async function at100() {
  const b = await launch(1, 9300 + Math.floor(Math.random() * 300), 1600, 1000);
  try {
    await b.send('Page.navigate', { url: URL }); await ready(b);
    if (await b.evalJs('devicePixelRatio') !== 1) throw new Error('not at 100 %');
    await drawRect(b);
    log('icons on the page: ' + await b.evalJs('(' + PAGE + ')()'));
    log('toolbar forms clicked: ' + await b.evalJs('(' + FORMS + ')()'));
    const open = [
      ['array', '(function(){ const s = DT.doc.shapes.find(x => x.type === "box"); if (s) { DT.sel = new Set([s.id]); DT.commit(); } DT.array.start(); return 1; })()', '#arrayPop.open'],
      ['array directions', '(async function(){ const w = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 60))); for (const id of ["arrDirX", "arrDirY"]) { const x = document.getElementById(id); if (!x) continue; x.click(); await w(); __IE.scan(document.getElementById("arrayPop"), "array"); x.click(); await w(); } return 1; })()', '#arrayPop.open'],
      ['array polar', '(function(){ const t = document.querySelector("#arrTabs button[data-v=polar]"); if (t) t.click(); return 1; })()', '#arrayPop.open'],
      ['array polar directions', '(async function(){ const w = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 60))); const x = document.getElementById("arrDirA"); if (x) { x.click(); await w(); __IE.scan(document.getElementById("arrayPop"), "array"); x.click(); await w(); } return 1; })()', '#arrayPop.open'],
      ['array end', 'DT.array.cancel(); 1', null],
      ['colour picker', '(function(){ const w = document.querySelector("#stylebar .sw button.wheel"); DT.colorPicker.open({ anchor: w, value: "#3d6fe5", title: "Own colour", live(){}, done(){}, cancel(){} }); return 1; })()', '.pop.cpick.open'],
      ['colour picker end', 'DT.colorPicker.close(false); 1', null],
      ['help', 'document.getElementById("btnHelp").click(); 1', 'dialog#dlgHelp[open]'],
      ['help end', 'document.querySelectorAll("dialog[open]").forEach(d => d.close()); 1', null],
      ['settings', 'DT.settings.open("general"); 1', 'dialog#dlgSettings[open]'],
      ['settings end', 'document.querySelectorAll("dialog[open]").forEach(d => d.close()); 1', null]
    ];
    for (const o of open) {
      try {
        await b.evalJs(o[1]); await frames(b); await sleep(150);
        if (o[2]) log(o[0] + ': ' + await b.evalJs('(function(){ const n = __IE.inst.length; __IE.scan(document, ' + JSON.stringify(o[0]) + '); return (document.querySelector(' + JSON.stringify(o[2]) + ') ? "open, " : "not open, ") + (__IE.inst.length - n) + " new"; })()'));
      } catch (e) { log('could not open ' + o[0] + ': ' + e.message.slice(0, 160)); }
    }
    await ctxMenus(b);
    const res = JSON.parse(await b.evalJs('JSON.stringify({ inst: __IE.inst, table: __IE.table, px: Object.keys(DT.uiShared.pxKit.list()).map(k => [k, DT.uiShared.pxKit.list()[k][1], DT.uiShared.pxSvg(k, DT.uiShared.pxKit.list()[k][1], 1)]),' +
      ' tables: { TOOL_ICON: Object.keys(DT.uiShared.TOOL_ICON).map(k => [k, DT.uiShared.svg(DT.uiShared.TOOL_ICON[k], 20, 20)]), ICON: Object.keys(DT.uiShared.ICON).map(k => [k, DT.uiShared.svg(DT.uiShared.ICON[k], 16)]) } })'));
    return res;
  } finally { await b.close(); }
}

// every drawing again at scaling d, the app's own way: in a holder in the top bar, then the redraw read back
async function atScale(d, markups) {
  const b = await launch(d, 9300 + Math.floor(Math.random() * 300), 1600, 1000);
  try {
    await b.send('Page.navigate', { url: URL }); await ready(b);
    const dpr = await b.evalJs('devicePixelRatio');
    if (Math.abs(dpr - d) > 0.001) throw new Error('scaling ' + dpr + ' instead of ' + d);
    const out = JSON.parse(await b.evalJs(`(async function () {
      const L = ${JSON.stringify(markups)}, h = document.createElement('div');
      h.style.cssText = 'position: fixed; left: 0; top: 0; width: 1500px; display: flex; flex-wrap: wrap; gap: 4px; z-index: 99999; background: var(--bar)';
      h.innerHTML = L.map(function (m) { return '<span style="display: inline-flex">' + m + '</span>'; }).join('');
      document.getElementById('topbar').appendChild(h);
      window.dispatchEvent(new Event('resize'));
      for (let i = 0; i < 6; i++) await new Promise(r => requestAnimationFrame(() => setTimeout(r, 30)));
      const gs = h.querySelectorAll(':scope > span > svg');
      const res = Array.from(gs).map(function (g) { const c = g.cloneNode(true); ['style', 'data-ax', 'data-ay'].forEach(function (a) { c.removeAttribute(a); }); return { m: c.outerHTML, hd: g._hd || 0 }; });
      h.remove(); return JSON.stringify(res); })()`));
    const notDrawn = out.filter((o) => o.hd !== d).length;
    if (notDrawn) log(notDrawn + ' icons not drawn again at ' + d);
    return out.map((o) => o.m);
  } finally { await b.close(); }
}

(async function main() {
  log('100 %');
  const r = await at100();
  // ---------- the drawings: one per icon, however many places show it ----------
  const ident = (i) => i.px ? 'px:' + i.px : 'in:' + i.inner + '|' + i.grid;
  const tableKeys = r.table;
  const pxGrid = {}; r.px.forEach((p) => { pxGrid[p[0]] = p[1]; });
  // the table entries and the icon rule's drawings no screen showed: still icons of the app (a form not reached, a key cap)
  const found = new Set(r.inst.map(ident));
  const addMissing = (id, m, px, size, grid, grp, nm) => {
    if (found.has(id)) return; found.add(id);
    const t = m.replace(/^[\s\S]*?<svg[^>]*>|<\/svg>\s*$/g, '');
    r.inst.push({ m, px, size, grid, inner: null, box: grp === 'toolbar' ? 'tool' : 'btn', group: grp, name: nm, where: '', place: '', alone: true, row: [m], at: 0, tag: 'table', missing: true, _id: id });
  };
  r.tables.TOOL_ICON.forEach((e) => { const k = e[0], keyId = Object.keys(tableKeys).find((id) => tableKeys[id].includes('TOOL_ICON.' + k)); addMissing(keyId, e[1], keyId.startsWith('px:') ? keyId.slice(3) : '', 20, 20, 'toolbar', k); });
  r.tables.ICON.forEach((e) => { const k = e[0], keyId = Object.keys(tableKeys).find((id) => tableKeys[id].includes('ICON.' + k)); addMissing(keyId, e[1], keyId.startsWith('px:') ? keyId.slice(3) : '', 16, 16, 'menus', k); });
  r.px.forEach((p) => addMissing('px:' + p[0], p[2], p[0], p[1], p[1], p[1] === 13 ? 'fields' : 'menus', p[0]));
  const D = new Map();
  const shownIds = new Set(r.inst.filter((i) => !i.missing).map((i) => i._id || ident(i)));
  const unused = [];
  r.inst = r.inst.filter((i) => { if (!i.missing || shownIds.has(i._id)) return true; unused.push((tableKeys[i._id] || ['px.' + i.px]).join(' = ')); return false; });
  r.inst.forEach((i) => {
    const id = i._id || ident(i);
    if (!D.has(id)) {
      const keys = tableKeys[id] || [];
      const tool = keys.filter((k) => k.startsWith('TOOL_ICON.')), ic = keys.filter((k) => k.startsWith('ICON.'));
      // its key: the toolbar's for a toolbar icon, else the 16 px table's; the icon rule's name; else its place in the app
      const key = (i.group === 'toolbar' ? tool[0] || ic[0] : ic[0] || tool[0]) || (i.px ? 'px.' + i.px : i.place.replace(/^\./, '') || 'icon');
      D.set(id, { key, aliases: keys.filter((k) => k !== key), px: i.px || '', grid: i.grid, inst: [] });
    }
    D.get(id).inst.push(i);
  });
  // unique keys (two drawings at the same place: a number added)
  const used = {};
  D.forEach((d) => { let k = d.key, n = 2; while (used[k]) k = d.key + '-' + n++; used[k] = 1; d.key = k; });
  const byMarkup = new Map(); D.forEach((d) => d.inst.forEach((i) => { if (!byMarkup.has(i.m)) byMarkup.set(i.m, d.key); }));
  const markups = Array.from(new Set(r.inst.map((i) => i.m)));
  const M = markups.map((m) => ({ '1': m }));
  for (const d of [1.25, 1.5]) { log(d * 100 + ' %'); const again = await atScale(d, markups); again.forEach((m, k) => { M[k][String(d)] = m; }); }
  const mIdx = new Map(markups.map((m, k) => [m, k]));
  const icons = [];
  D.forEach((d) => {
    icons.push({ key: d.key, aliases: d.aliases, px: d.px, grid: d.grid, name: d.inst.find((i) => i.name) ? d.inst.find((i) => i.name).name : d.key,
      shown: d.inst.map((i) => ({ group: i.group, size: i.size, box: i.box, name: i.name, where: i.where, place: i.place, alone: i.alone, m: mIdx.get(i.m),
        row: i.row.map((m) => byMarkup.get(m) || ''), at: i.at, missing: !!i.missing })) });
  });
  const groups = {}; icons.forEach((ic) => ic.shown.forEach((s) => { groups[s.group] = (groups[s.group] || 0) + 1; }));
  const head = '// tools/icon-editor/app-icons.js: every icon the app shows, read from the app by collect.js (' + new Date().toISOString().slice(0, 10) + '). Do not edit by hand:\n' +
    '// run node tools/icon-editor/collect.js again after the app\'s icons change. APP_ICONS.icons: key, other keys, name, its drawing\'s grid, where it is shown\n' +
    '// (group, size, kind of box, the icons beside it); APP_ICONS.svg: each drawing as the app draws it at 100 / 125 / 150 % ("1", "1.25", "1.5").\n';
  const body = 'window.APP_ICONS = {\n"made": ' + JSON.stringify(new Date().toISOString()) + ',\n"icons": [\n' + icons.map((x) => JSON.stringify(x)).join(',\n') + '\n],\n"unused": ' + JSON.stringify(unused) + ',\n"svg": [\n' + M.map((x) => JSON.stringify(x)).join(',\n') + '\n]\n};\n';
  fs.writeFileSync(OUT, head + body);
  log('written: ' + OUT + ' (' + icons.length + ' icons, ' + M.length + ' drawings; places per group ' + JSON.stringify(groups) + ', never shown by the app, left out: ' + unused.join(', ') + ')');
})().catch((e) => { console.error(e); process.exitCode = 1; });
