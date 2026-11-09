// screenshots of compare.html at 100 / 125 / 150 % (headless Edge, forced scale), the 109b section, plus checks
'use strict';
const path = require('path'), fs = require('fs');
const { launch, sleep } = require('C:/Users/David Grbic/Coding/Programs/drafting-tool/tests/pixels/cdp.js');
const url = 'file:///C:/Users/David%20Grbic/Coding/Programs/drafting-tool/tests/icons/compare.html';
const scales = (process.argv[2] || '1,1.25,1.5').split(',').map(Number);
(async () => {
  for (const sc of scales) {
    const b = await launch(sc, 9400 + Math.round(sc * 100), 1500, 1000);
    const errs = [];
    b.handlers.push((d) => { if (d.method === 'Runtime.exceptionThrown') errs.push(JSON.stringify(d.params.exceptionDetails).slice(0, 300)); if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errs.push(JSON.stringify(d.params.args).slice(0, 300)); });
    await b.send('Page.navigate', { url });
    for (let i = 0; i < 100; i++) { await sleep(200); if (await b.evalJs('document.body && document.body.dataset.ready === "1"').catch(() => false)) break; }
    await sleep(300);
    const info = await b.evalJs(`(function(){ const TBL = '#tG', SEC = 'sG';
      const d = devicePixelRatio, out = { dpr: d, scaleWord: document.getElementById('scaleWord').textContent, eScale: document.getElementById('eScale').textContent, off: [] };
      document.querySelectorAll('#tG .box svg, #tGrow .box svg').forEach(function (g) { const r = g.getBoundingClientRect(); const fx = r.left * d - Math.round(r.left * d), fy = r.top * d - Math.round(r.top * d); if (Math.abs(fx) > 0.01 || Math.abs(fy) > 0.01) out.off.push([g.closest('tr').cells[0].textContent.slice(0, 20), fx.toFixed(2), fy.toFixed(2)]); });
      const s = document.getElementById(SEC).getBoundingClientRect(); out.s0 = [s.left, s.top + scrollY, s.width, s.height];
      const r1 = document.getElementById('s1').getBoundingClientRect(); out.s1 = [r1.left, r1.top + scrollY, r1.width, r1.height];
      out.boxes = []; document.querySelectorAll(TBL + ' tr').forEach(function (tr) { Array.prototype.forEach.call(tr.cells, function (td, i) { if (!i) return; td.querySelectorAll('.strip').forEach(function (st, k) { const g = st.querySelector('.box svg'); if (!g) return; const r = g.getBoundingClientRect(); out.boxes.push([tr.cells[0].querySelector('b').textContent, td.querySelector('.vhead b').textContent, k, Math.round(r.left * d), Math.round((r.top + scrollY) * d), Math.round(r.width * d)]); }); }); });
      out.rows = document.querySelectorAll(TBL + ' tr').length; out.cells = document.querySelectorAll(TBL + ' canvas').length;
      return out; })()`);
    fs.writeFileSync(path.join(__dirname, 'boxes-' + Math.round(sc * 100) + '.json'), JSON.stringify(info.boxes)); delete info.boxes;
    console.log(sc, JSON.stringify(info), errs.length ? 'ERRORS ' + errs.join(' | ') : 'no errors');
    const H = Math.ceil(info.s0[1] + info.s0[3] + 10);
    await b.send('Emulation.setDeviceMetricsOverride', { width: 1500, height: H, deviceScaleFactor: 0, mobile: false });
    await sleep(500);
    const shot = await b.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1500, height: H, scale: 1 } });
    fs.writeFileSync(path.join(__dirname, 'shot-' + Math.round(sc * 100) + '.png'), Buffer.from(shot.data, 'base64'));
    await b.close();
  }
})();
