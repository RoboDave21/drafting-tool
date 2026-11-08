// tests/render/run.js: the render regression test (round 69): the same drawing must render to the same pixels and save to
// the same file before and after a change that should change nothing (the safety net for moving code between files).
//
//   node tests/render/run.js             compare with tests/render/reference.json (stores one if there is none yet)
//   node tests/render/run.js --update    store new reference hashes after an agreed rendering change (prints what changed)
//   node tests/render/run.js --no-pdf    leave the PDF check out (quicker)
//   set DTURL=http://localhost:8765/index.html & node tests/render/run.js    from the test server instead of file://
//
// A headless Edge with its own profile (tests/pixels/cdp.js, deleted afterwards) opens the app, drawing.js builds the test
// drawing by code (one object of every kind), once at 1:100 and once at 1:400. For each: (1) the pixel check: the drawing
// rendered with DT.io.renderExport at a fixed 8 px/mm, a SHA-256 of every pixel against the stored hash; a failure writes
// the new picture and a diff picture (red where it differs) into the output folder and says how many pixels differ;
// (2) the file check: saved as the .dtool text (DT.docForSave, as Save does), opened again (DT.io.loadDoc, as Open does,
// through DT.migrate), saved once more: the two texts must be equal and the reopened drawing must render to the same hash;
// (3) the PDF check: the vector PDF (DT.io.exportPdf) rendered back with pdf.js at the picture's size against the PNG:
// fewer than PDF_MAX of the pixels may differ by more than 40 (edge smoothing differs; a missing object or a moved line
// does not pass). Reference pictures go to tests/render/out/ (ignored by Git; DTOUT for another folder, e.g. the round folder).
// The rendering is deterministic in one Edge version; a new Edge may smooth text differently (then the hashes change
// everywhere at once: look at the diff pictures, then --update). Never saves a file, never touches his drawings.
const { launch, sleep } = require('../pixels/cdp.js');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const URL = process.env.DTURL || 'file:///' + path.join(ROOT, 'index.html').replace(/\\/g, '/').split('/').map(encodeURIComponent).join('/').replace(/^([A-Za-z])%3A/, '$1:');
const OUT = process.env.DTOUT || path.join(__dirname, 'out');
const REF = path.join(__dirname, 'reference.json');
const UPDATE = process.argv.includes('--update'), NO_PDF = process.argv.includes('--no-pdf');
// 1:100 and 1:400: pipes, conveyors and hatches follow the scale; round 75: 'auto' = the same drawing at 1:100 with every
// object in Auto (1.4 m text, 0.2 m lines in the plant) and the annotation scale 1:500 (2.8 mm text, 0.4 mm lines); round 89:
// the same mm through the drawing's Auto sizes in the plant (0.28 m, 0.04 m), the annotation scale is gone. At 1:400
// the fine hatches fell on another sub-pixel phase of the bigger picture and the PDF check differed by 0.8 % (0.18 % without them).
const SCALES = [100, 400, 'auto'];
const PPU = 8; // pixels per mm on paper (about 203 DPI)
const PDF_MAX = 0.5; // % of pixels that may differ between the PDF rendered back and the PNG
const DRAWING = fs.readFileSync(path.join(__dirname, 'drawing.js'), 'utf8');
let fails = 0, passes = 0;
function check(ok, what) { if (ok) passes++; else fails++; console.log((ok ? '  ok   ' : '  FAIL ') + what); }
function writePng(file, b64) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.from(b64, 'base64')); return file; }

// helpers inside the page (window.__rt): the export plan, rendering and hashing, the diff, the PDF rendered back, save and open
const HELPERS = `(function () {
  const rt = window.__rt = {};
  const hex = function (buf) { return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join(''); };
  rt.hash = async function (data) {
    if (window.crypto && crypto.subtle) return hex(await crypto.subtle.digest('SHA-256', data.buffer));
    let h1 = 0x811c9dc5, h2 = 0x01000193; // FNV-1a twice, if the page has no crypto.subtle
    for (let i = 0; i < data.length; i++) { h1 = Math.imul(h1 ^ data[i], 0x01000193) >>> 0; h2 = Math.imul(h2 ^ data[i], 0x01000193) >>> 0; }
    return 'fnv-' + h1.toString(16) + h2.toString(16);
  };
  // the export settings for the whole drawing at ppu pixels per mm (as io.js exportPlan makes them, without the dialog)
  rt.plan = function (ppu) {
    const area = DT.contentBounds(DT.doc.shapes);
    const W = Math.max(1, Math.round(area.w * ppu)), H = Math.max(1, Math.round(area.h * ppu));
    return { format: 'png', area: area, f: 1, note: '', dims: true, pxPerUnit: ppu, W: W, H: H, sx: W / area.w, sy: H / area.h,
      pw: area.w, ph: area.h, iw: area.w, ih: area.h, ix: 0, iy: 0 };
  };
  rt.render = async function (p) {
    const c = await DT.io.renderExport(p, false);
    rt.last = c;
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    return { hash: await rt.hash(d), W: c.width, H: c.height };
  };
  rt.png = function () { return rt.last.toDataURL('image/png').split(',')[1]; };
  const load = function (b64) { return new Promise(function (r, j) { const im = new Image(); im.onload = function () { r(im); }; im.onerror = j; im.src = 'data:image/png;base64,' + b64; }); };
  // compares a canvas with the last render: how many pixels differ by more than tol in any channel, and a diff picture
  const compare = function (c, tol) {
    const W = rt.last.width, H = rt.last.height, a = rt.last.getContext('2d').getImageData(0, 0, W, H).data, b = c.getContext('2d').getImageData(0, 0, W, H).data;
    const d = document.createElement('canvas'); d.width = W; d.height = H;
    const dc = d.getContext('2d'), out = dc.createImageData(W, H), o = out.data;
    let n = 0;
    const where = []; // the first differing pixels, as x, y and the two values (helps to see which object changed)
    for (let i = 0; i < a.length; i += 4) {
      const diff = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]), Math.abs(a[i + 3] - b[i + 3])) > tol;
      if (diff) {
        n++; o[i] = 255; o[i + 1] = 0; o[i + 2] = 0; o[i + 3] = 255;
        if (where.length < 8) where.push([(i / 4) % W, Math.floor(i / 4 / W), [a[i], a[i + 1], a[i + 2]].join(','), [b[i], b[i + 1], b[i + 2]].join(',')]);
      }
      else { const v = 255 - Math.round((255 - (a[i] + a[i + 1] + a[i + 2]) / 3) * 0.25); o[i] = o[i + 1] = o[i + 2] = v; o[i + 3] = 255; } // the picture faded
    }
    dc.putImageData(out, 0, 0);
    return { count: n, total: W * H, where: where, diff: d.toDataURL('image/png').split(',')[1] };
  };
  rt.diff = async function (refB64) {
    const im = await load(refB64);
    if (im.width !== rt.last.width || im.height !== rt.last.height) return { count: -1, total: 0, size: im.width + ' x ' + im.height };
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0);
    return compare(c, 0);
  };
  // the vector PDF rendered back with pdf.js at the picture's size, against the last render
  // pdf.js draws every line at least one pixel wide and dark, so hairlines (dense hatches at 1:400) would come back far too
  // heavy at the picture's size: the page is rendered k times larger (whole pixels) and scaled down, as a printer would see it
  rt.pdf = async function (p) {
    const doc = await DT.io.exportPdf(Object.assign({}, p, { format: 'pdf' }));
    const buf = doc.output('arraybuffer'), bytes = buf.byteLength; // pdf.js takes the buffer over (its length reads 0 afterwards)
    const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
    const page = await pdf.getPage(1), vp = page.getViewport({ scale: 1 });
    const k = Math.max(1, Math.min(3, Math.floor(Math.sqrt(40e6 / (p.W * p.H)))));
    const big = document.createElement('canvas'); big.width = p.W * k; big.height = p.H * k;
    const bx = big.getContext('2d'); bx.fillStyle = '#fff'; bx.fillRect(0, 0, big.width, big.height);
    await page.render({ canvasContext: bx, viewport: vp, transform: [big.width / vp.width, 0, 0, big.height / vp.height, 0, 0], background: 'rgba(0,0,0,0)' }).promise;
    const c = document.createElement('canvas'); c.width = p.W; c.height = p.H;
    const cx = c.getContext('2d'); cx.imageSmoothingQuality = 'high'; cx.drawImage(big, 0, 0, p.W, p.H);
    big.width = big.height = 0;
    const r = compare(c, 40);
    r.pdfPng = c.toDataURL('image/png').split(',')[1];
    r.bytes = bytes; r.k = k;
    return r;
  };
  // save (as Save does), open again (as Open does), save once more
  rt.saveOpen = async function (name) {
    const t1 = JSON.stringify(DT.docForSave());
    await DT.io.loadDoc(JSON.parse(t1), name);
    const t2 = JSON.stringify(DT.docForSave());
    let at = -1;
    if (t1 !== t2) { at = 0; while (at < t1.length && t1[at] === t2[at]) at++; }
    return { same: t1 === t2, len1: t1.length, len2: t2.length, at: at, a: at >= 0 ? t1.slice(Math.max(0, at - 60), at + 80) : '', b: at >= 0 ? t2.slice(Math.max(0, at - 60), at + 80) : '' };
  };
})()`;

(async function () {
  const t0 = Date.now();
  // software drawing: with the graphics card a few blended pixels came out one level different from run to run
  const b = await launch(1, Number(process.env.DTPORT || 9833), 1600, 1000, ['--disable-gpu', '--disable-accelerated-2d-canvas']);
  const errors = [];
  b.handlers.push((d) => { if (d.method === 'Runtime.exceptionThrown') errors.push(JSON.stringify(d.params.exceptionDetails).slice(0, 300)); });
  const ref = fs.existsSync(REF) ? JSON.parse(fs.readFileSync(REF, 'utf8')) : { drawings: {} };
  const next = { edge: '', ppu: PPU, drawings: {} };
  let changed = [];
  try {
    await b.send('Page.navigate', { url: URL });
    for (let i = 0; i < 100; i++) { try { if (await b.evalJs('document.readyState === "complete" && !!(window.DT && DT.ui && DT.io)')) break; } catch (e) {} await sleep(150); }
    await sleep(500);
    await b.send('Page.startScreencast', { format: 'jpeg', quality: 10, maxWidth: 200, everyNthFrame: 1 }).catch(() => {}); // keeps a headless page drawing
    const js = (e) => b.evalJs(e);
    await js(HELPERS);
    next.edge = (await js('navigator.userAgent')).match(/Edg\/[\d.]+/)?.[0] || '';
    if (ref.edge && next.edge && ref.edge !== next.edge) console.log('Note: the reference was made with ' + ref.edge + ', this is ' + next.edge + ' (text may be smoothed differently).');
    fs.mkdirSync(OUT, { recursive: true });

    for (const mm of SCALES) {
      const auto = mm === 'auto', name = auto ? 'auto-1-100-at-500' : '1-' + mm;
      console.log(auto ? 'Drawing at 1:100, every object in Auto, Auto sizes 0.28 m / 0.04 m (as 1.4 m / 0.2 m at 1:500)' : 'Drawing at 1:' + mm);
      await js('DT.tabs.add(); 1'); // a fresh drawing
      const made = await js('(' + DRAWING + ')(' + (auto ? '100, 500' : mm) + ')');
      check(made.shapes >= 50 && made.xlines === 2, 'built ' + made.shapes + ' objects of ' + Object.keys(made.types).length + ' kinds, ' + made.xlines + ' construction lines');
      const p = await js('JSON.stringify(__rt.plan(' + PPU + '))');
      const r1 = await js('__rt.render(' + p + ')');
      console.log('  rendered ' + r1.W + ' x ' + r1.H + ' px, hash ' + r1.hash.slice(0, 16) + '…');
      next.drawings[name] = { hash: r1.hash, W: r1.W, H: r1.H, shapes: made.shapes };
      const old = ref.drawings[name], refPng = path.join(OUT, 'ref-' + name + '.png');
      if (!old) {
        console.log('  no reference stored yet for ' + name + ': storing this one');
        writePng(refPng, await js('__rt.png()'));
        changed.push(name + ' (new)');
      } else if (old.hash === r1.hash && old.W === r1.W && old.H === r1.H) {
        check(true, 'pixels equal to the reference');
        if (!fs.existsSync(refPng)) writePng(refPng, await js('__rt.png()'));
      } else {
        let how = old.W !== r1.W || old.H !== r1.H ? 'the size changed: ' + old.W + ' x ' + old.H + ' before, ' + r1.W + ' x ' + r1.H + ' now' : '';
        const newPng = writePng(path.join(OUT, name + '-new.png'), await js('__rt.png()'));
        if (fs.existsSync(refPng)) {
          const d = await js('__rt.diff(' + JSON.stringify(fs.readFileSync(refPng).toString('base64')) + ')');
          if (d.count >= 0) {
            writePng(path.join(OUT, name + '-diff.png'), d.diff);
            how = how || d.count + ' of ' + d.total + ' pixels differ (' + (100 * d.count / d.total).toFixed(3) + ' %), the first at ' + d.where.map((w) => w[0] + ',' + w[1] + ' (' + w[2] + ' → ' + w[3] + ')').join('; ') + '; diff ' + path.join(OUT, name + '-diff.png');
          }
        } else how = how || 'no reference picture in ' + OUT + ' for a diff';
        check(UPDATE, 'pixels ' + (UPDATE ? 'changed (reference updated): ' : 'differ from the reference: ') + how + '; new picture ' + newPng);
        changed.push(name + ' (' + how.split(';')[0] + ')');
        if (UPDATE) writePng(refPng, await js('__rt.png()'));
      }
      // the file check
      const so = await js('__rt.saveOpen(' + JSON.stringify('render-test-' + name) + ')');
      check(so.same, so.same ? 'saved, opened and saved again: the same file (' + so.len1 + ' characters)' : 'the file differs after opening and saving again at character ' + so.at + ':\n         before: …' + so.a + '…\n         after:  …' + so.b + '…');
      const r2 = await js('__rt.render(' + p + ')');
      check(r2.hash === r1.hash, 'the reopened drawing renders to the same pixels');
      // the PDF check
      if (!NO_PDF) {
        const pd = await js('__rt.pdf(' + p + ')');
        const pct = 100 * pd.count / pd.total;
        const ok = pct < PDF_MAX;
        check(ok, 'PDF rendered back against the PNG: ' + pct.toFixed(3) + ' % of the pixels differ (limit ' + PDF_MAX + ' %), ' + Math.round(pd.bytes / 1024) + ' KB');
        if (!ok) { writePng(path.join(OUT, name + '-pdf.png'), pd.pdfPng); writePng(path.join(OUT, name + '-pdf-diff.png'), pd.diff); console.log('         pictures: ' + path.join(OUT, name + '-pdf.png') + ', ' + path.join(OUT, name + '-pdf-diff.png')); }
      }
    }
    check(errors.length === 0, 'no errors in the page' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await js('DT.tabs.all().forEach(t => t.dirty = false); DT.dirty = false; 1').catch(() => {});
  } catch (e) {
    fails++; console.log('  FAIL the test stopped: ' + e.message);
  } finally {
    await b.close();
  }
  const store = !fs.existsSync(REF) || UPDATE || (changed.length && changed.every((c) => c.endsWith('(new)')) && !fails);
  if (store && Object.keys(next.drawings).length === SCALES.length) {
    if (ref.drawings && Object.keys(ref.drawings).length) for (const k in ref.drawings) if (!next.drawings[k]) next.drawings[k] = ref.drawings[k];
    fs.writeFileSync(REF, JSON.stringify(next, null, 2) + '\n');
    console.log((changed.length ? 'Reference updated: ' + changed.join(', ') : 'Reference stored') + ' in ' + REF);
  } else if (changed.length && !UPDATE) console.log('Not updated. If the change was agreed: node tests/render/run.js --update');
  console.log((fails ? fails + ' failed, ' + passes + ' passed' : 'All passed (' + passes + ' checks)') + ', ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');
  process.exitCode = fails ? 1 : 0;
})();
