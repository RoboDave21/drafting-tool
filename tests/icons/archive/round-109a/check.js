// round 109a: open tests/icons/compare.html from file:// in headless Edge at 100 / 125 / 150 %, screenshot it, and measure
// whether B / C / D differ from A in the enlarged pixels
const path = require('path'), fs = require('fs');
const REPO = 'C:/Users/David Grbic/Coding/Programs/drafting-tool';
const { launch } = require(REPO + '/tests/pixels/cdp.js');
const url = 'file:///' + REPO.replace(/ /g, '%20') + '/tests/icons/compare.html';
(async () => {
  const scales = (process.argv[2] || '1,1.25,1.5').split(',').map(Number);
  for (const s of scales) {
    const b = await launch(s, 9300 + Math.round(s * 100), 1700, 1200);
    const errs = [];
    b.handlers.push((m) => { if (m.method === 'Runtime.exceptionThrown') errs.push(JSON.stringify(m.params.exceptionDetails).slice(0, 400)); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errs.push(JSON.stringify(m.params.args).slice(0, 300)); });
    await b.send('Page.navigate', { url });
    let ok = false;
    for (let i = 0; i < 60 && !ok; i++) { await new Promise((r) => setTimeout(r, 250)); ok = await b.evalJs('document.body && document.body.dataset.ready === "1"').catch(() => false); }
    const info = await b.evalJs(`(function(){
      const out = { dpr: devicePixelRatio, rows: [] };
      document.querySelectorAll('section table tr').forEach(function (tr) {
        const name = tr.cells[0].querySelector('b') ? tr.cells[0].querySelector('b').textContent : '';
        const cvs = []; for (let i = 1; i < tr.cells.length; i++) { const c = tr.cells[i].querySelector('canvas'); cvs.push(c); }
        if (!cvs[0]) return;
        let px = function (c) { try { return c.getContext('2d').getImageData(0, 0, c.width, c.height).data; } catch (e) { return null; } };
        const a = px(cvs[0]); const diffs = cvs.slice(1).map(function (c) { const b = c && px(c); if (!a || !b) return 'n/a'; if (a.length !== b.length) return 'size'; let n = 0; for (let k = 0; k < a.length; k += 4) if (Math.abs(a[k]-b[k]) + Math.abs(a[k+1]-b[k+1]) + Math.abs(a[k+2]-b[k+2]) > 6) n++; return n; });
        // share of ink in fully drawn pixels (A, light)
        out.rows.push(name + ' ' + cvs[0].width + 'px: differing from A: ' + diffs.join(' / ') + '  same-label: ' + Array.from(tr.querySelectorAll('.same')).map(function(e){return e.textContent?'Y':'-';}).join(''));
      });
      out.misplaced = Array.from(document.querySelectorAll('canvas.big, #topbar svg')).filter(function (e) { const r = e.getBoundingClientRect(); return Math.abs(r.left * devicePixelRatio - Math.round(r.left * devicePixelRatio)) > 0.02 || Math.abs(r.top * devicePixelRatio - Math.round(r.top * devicePixelRatio)) > 0.02; }).length;
      out.h = document.documentElement.scrollHeight; out.w = document.documentElement.scrollWidth;
      return out; })()`);
    console.log('scale', s, 'ready', ok, JSON.stringify({ dpr: info.dpr, misplaced: info.misplaced, w: info.w, h: info.h }));
    info.rows.forEach((r) => console.log('  ' + r));
    if (errs.length) console.log('  ERRORS', errs);
    for (const th of ['top']) {
      await b.send('Emulation.setDeviceMetricsOverride', { width: 1700, height: info.h, deviceScaleFactor: 0, mobile: false });
      await new Promise((r) => setTimeout(r, 400));
      const shot = await b.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
      fs.writeFileSync(path.join(__dirname, 'page-' + Math.round(s * 100) + '.png'), Buffer.from(shot.data, 'base64'));
    }
    await b.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
