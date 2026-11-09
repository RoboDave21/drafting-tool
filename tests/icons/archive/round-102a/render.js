// round 102a: renders the bars at icon line weights 1 / 1.5 / 2 px, 100 / 125 / 150 %, light and dark; writes pieces.json
process.env.TMP = process.env.TEMP = __dirname; // the headless profiles go into the round folder (deleted by close())
const P = 'C:/Users/David Grbic/Coding/Programs/drafting-tool';
const { launch, sleep } = require(P + '/tests/pixels/cdp.js');
const fs = require('fs'), path = require('path');
const URL = 'file:///' + P.split('/').map(encodeURIComponent).join('/').replace(/^([A-Za-z])%3A/, '$1:') + '/index.html';
const HELP = fs.readFileSync(path.join(__dirname, 'page-weight.js'), 'utf8');
const SCALES = (process.argv[2] || '1,1.25,1.5').split(',').map(Number), THEMES = (process.argv[3] || 'light,dark').split(','), WEIGHTS = [1, 1.5, 2];
const BARS = '#topbar svg, #stylebar svg, #toolbar svg';
const CROPS = [['Pipe', '#toolbar button[data-tool=pipe] svg'], ['Freehand', '#toolbar button[data-tool=free] svg'], ['Rectangle', '#toolbar button[data-tool=rect] svg, #toolbar button[data-tool=round] svg'],
  ['Dimension', '#toolbar button[data-tool=dim] svg'], ['Offset', '#btnOffset svg'], ['Align', '#btnAlign svg'], ['Opacity field', '#stylebar .opk svg']];
const frames = (b) => b.evalJs('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => r(1), 60))))');
const mouse = (b, x, y) => b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
async function ready(b) {
  for (let i = 0; i < 100; i++) { try { if (await b.evalJs('document.readyState === "complete" && !!(window.DT && DT.ui)')) break; } catch (e) {} await sleep(150); }
  await b.evalJs('document.fonts.ready.then(() => 1)'); await sleep(700); await b.evalJs(HELP);
}
async function drawRect(b) { // a selected rectangle, so the style bar is not greyed (as the pixel test does)
  await b.evalJs('DT.setTool("rect"); 1');
  const c = await b.evalJs('(function(){ const r = document.getElementById("canvas").getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()');
  const x0 = c[0] + c[2] * 0.45, y0 = c[1] + c[3] * 0.45;
  await b.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: x0, y: y0, button: 'left', buttons: 1, clickCount: 1 });
  for (let k = 1; k <= 6; k++) { await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x0 + k * 20, y: y0 + k * 12, button: 'left', buttons: 1 }); await sleep(80); }
  await b.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: x0 + 120, y: y0 + 72, button: 'left', buttons: 0, clickCount: 1 });
  await sleep(200); console.log(await b.evalJs('JSON.stringify([DT.tool, DT.doc.shapes.length, document.querySelectorAll("dialog[open]").length, document.elementFromPoint(' + x0 + ',' + y0 + ').id])')); await b.evalJs('DT.setTool("select"); DT.sel = new Set([DT.doc.shapes[DT.doc.shapes.length - 1].id]); DT.commit(); 1');
}
const rectsOf = (b, sels) => b.evalJs('(' + JSON.stringify(sels) + ').map(s => { const e = Array.from(document.querySelectorAll(s)).find(x => x.getBoundingClientRect().width); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })');
const scr = (r, s, m) => { const x0 = Math.floor((r[0] - m) * s), y0 = Math.floor((r[1] - m) * s); return [x0, y0, Math.ceil((r[0] + r[2] + m) * s) - x0, Math.ceil((r[1] + r[3] + m) * s) - y0]; };
async function weighted(b, sel, W) { // the app's own redraw for the scaling, then the weight
  await b.evalJs('__W.prep(' + JSON.stringify(sel) + ', ' + W + ')'); await frames(b); await sleep(150); await frames(b);
  return b.evalJs('__W.widen(' + JSON.stringify(sel) + ', ' + W + ')');
}
const shot = async (b) => 'data:image/png;base64,' + (await b.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })).data;
const MEASURE = `(async function(main, g){ const p = await __W.pixels(main), s = devicePixelRatio;
  const y = Math.round(620 * s), cal = __W.profile(p, y, Math.floor(296 * s), Math.ceil(306 * s), 255, 0);
  const ri = g.rectIcon, yy = Math.floor((ri[1] + ri[3] / 2) * s), x0 = Math.floor(ri[0] * s) + 1, x1 = Math.ceil((ri[0] + 7) * s);
  const bgL = __W.lum(p, (yy * p.w + x0) * 4); const m = g.iconColor.match(/\\d+/g); const inkL = 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2];
  const edge = __W.profile(p, yy, x0, x1, bgL, inkL);
  const i = (Math.round(50 * s) * p.w + Math.round(1350 * s)) * 4; const barPx = [p.d[i], p.d[i + 1], p.d[i + 2]];
  return { w: p.w, h: p.h, cal, edge, barPx }; })`;

(async () => {
  const out = fs.existsSync(path.join(__dirname, 'pieces.json')) ? JSON.parse(fs.readFileSync(path.join(__dirname, 'pieces.json'))) : {};
  let port = 9711;
  for (const s of SCALES) {
    const b = await launch(s, port++, 1600, 1000);
    try {
      await b.send('Page.navigate', { url: URL }); await ready(b);
      await b.send('Page.startScreencast', { format: 'jpeg', quality: 10, maxWidth: 200, maxHeight: 200, everyNthFrame: 1 }).catch(() => {});
      for (const th of THEMES) {
        await b.evalJs('localStorage.setItem("dt.theme", ' + JSON.stringify(th) + '); DT.dirty = false; DT.tabs && DT.tabs.all().forEach(t => t.dirty = false); location.reload(); 1').catch(() => {});
        await sleep(1000); await ready(b);
        const dpr = await b.evalJs('devicePixelRatio'); if (Math.abs(dpr - s) > 1e-6) throw new Error('devicePixelRatio ' + dpr);
        await drawRect(b); await mouse(b, 1000, 650); await frames(b);
        // a 1 CSS px black line at x 300.3 on a white patch: how many screen pixels does the browser give it?
        await b.evalJs('(function(){ const d = document.createElement("div"); d.id = "calib"; d.style.cssText = "position:fixed;left:280px;top:600px;width:60px;height:40px;background:#fff;z-index:99999"; const l = document.createElement("div"); l.style.cssText = "position:absolute;left:20.3px;top:0;width:1px;height:40px;background:#000"; d.appendChild(l); document.body.appendChild(d); return 1; })()');
        for (const W of WEIGHTS) {
          const key = s + '-' + th + '-' + W;
          await mouse(b, 1000, 650);
          await b.evalJs('DT.ui.closePops(); 1'); await frames(b);
          const st = await weighted(b, BARS, W);
          await b.evalJs('document.activeElement && document.activeElement.blur && document.activeElement.blur(); 1'); await frames(b); await sleep(200);
          const main = await shot(b);
          const geo = await b.evalJs(`(function(){ const R = s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; };
            const hrs = Array.from(document.querySelectorAll('#toolbar hr')).map(h => { const r = h.getBoundingClientRect(); return r.top + r.height / 2; });
            const btns = Array.from(document.querySelectorAll('#toolbar > *')).filter(e => e.offsetParent !== null).map(e => { const r = e.getBoundingClientRect(); return [r.top, r.bottom]; });
            const cs = getComputedStyle(document.documentElement), g = n => cs.getPropertyValue(n).trim();
            const rs = document.querySelector('#toolbar button[data-tool=rect] svg, #toolbar button[data-tool=round] svg'), rr = rs.getBoundingClientRect();
            return { top: R('#topbar'), style: R('#stylebar'), tool: R('#toolbar'), hrs, btns, tok: { bar: g('--bar'), text: g('--text'), tone: g('--icon-tone') }, iconColor: getComputedStyle(rs).color, rectIcon: [rr.left, rr.top, rr.width, rr.height], inner: innerWidth }; })()`);
          const cr = await rectsOf(b, CROPS.map((c) => c[1]));
          const meas = await b.evalJs(MEASURE + '(' + JSON.stringify(main) + ', ' + JSON.stringify(geo) + ')');
          const T = geo.tool, top = geo.top, sty = geo.style;
          const barsR = [0, Math.round(top[1] * s), Math.round(top[2] * s), Math.round((sty[1] + sty[3]) * s) - Math.round(top[1] * s)];
          const lastB = geo.btns[geo.btns.length - 1][1];
          const tb0 = Math.round(T[1] * s), tb1 = Math.min(Math.round((lastB + 6) * s), Math.round((T[1] + T[3]) * s));
          const mid = (T[1] + lastB) / 2, cutCss = geo.hrs.reduce((a, h) => Math.abs(h - mid) < Math.abs(a - mid) ? h : a, geo.hrs[0]), cut = Math.round(cutCss * s);
          const toolA = [0, tb0, Math.round(T[2] * s), cut - tb0], toolB = [0, cut, Math.round(T[2] * s), tb1 - cut];
          const cropR = cr.map((r) => r ? scr(r, s, 2) : [0, 0, 1, 1]);
          const imgs = await b.evalJs('__W.crops(' + JSON.stringify(main) + ', ' + JSON.stringify([barsR, toolA, toolB].concat(cropR)) + ')');
          const list = st.list.map((it) => ({ key: it.key, asis: it.asis, r: [it.r[0] * s, it.r[1] * s, it.r[2] * s, it.r[3] * s] }));
          // the Align menu and the Text menu (its alignment icons), each opened with a click
          const menus = [];
          for (const [btn, pop, filt] of [['btnAlign', 'alignPop', ''], ['btnTextColor', 'textPop', 'align']]) {
            await b.evalJs('DT.ui.closePops(); document.getElementById(' + JSON.stringify(btn) + ').click(); 1'); await frames(b); await sleep(250); await frames(b);
            const sel = '#' + pop + ' svg';
            const mst = await weighted(b, sel, W);
            await mouse(b, 1000, 650); await frames(b); await sleep(150);
            const rs = await b.evalJs(`Array.from(document.querySelectorAll(${JSON.stringify(sel)})).filter(g => g.getBoundingClientRect().width && (${JSON.stringify(filt)} === '' || /M2\\.5 3\\.5h11|height="14" rx="1\\.5"/.test(g._orig || ''))).map(g => { const r = g.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })`);
            const ms = await shot(b);
            const pieces = await b.evalJs('__W.crops(' + JSON.stringify(ms) + ', ' + JSON.stringify(rs.map((r) => scr(r, s, 2))) + ')');
            menus.push({ name: pop, n: rs.length, st: { icons: mst.icons, widened: mst.widened, refs: mst.refs, asis: mst.asis, softFills: mst.softFills }, pieces });
            if (W === 2 && th === 'light') fs.writeFileSync(path.join(__dirname, 'menu-' + s + '-' + pop + '.png'), Buffer.from(ms.split(',')[1], 'base64'));
          }
          await b.evalJs('DT.ui.closePops(); 1');
          fs.writeFileSync(path.join(__dirname, 'shot-' + key + '.png'), Buffer.from(main.split(',')[1], 'base64'));
          out[key] = { s, th, W, dpr, geo, meas, st: { icons: st.icons, widened: st.widened, refs: st.refs, thick: st.thick, shifted: st.shifted, softFills: st.softFills, asis: st.asis },
            list, cut, tb0, barsR, bars: imgs[0], toolA: imgs[1], toolB: imgs[2], crops: imgs.slice(3).map((u, i) => ({ name: CROPS[i][0], u })), menus };
          console.log(key, 'icons', st.icons, 'widened', st.widened, 'refs', st.refs, 'thick', st.thick, 'as is', st.asis.join('|'), 'cal', meas.cal.filter((v) => v > 0.03).join(' '), 'edge', meas.edge.join(' '), 'bar', meas.barPx.join(','), geo.tok.bar, geo.tok.text, 'menus', menus.map((m) => m.n + '/' + m.st.refs + '/' + m.st.asis.length).join(' '));
        }
      }
    } finally { await b.close(); }
  }
  fs.writeFileSync(path.join(__dirname, 'pieces.json'), JSON.stringify(out));
})().catch((e) => { console.error(e); process.exit(1); });
