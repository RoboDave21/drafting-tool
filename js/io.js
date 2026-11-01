'use strict';
/*
 * io.js - new / open / save of project files (.dtool = JSON), PDF or image as background,
 * export to PNG and PDF. Starts the app at the bottom.
 */
(function () {
  const DT = window.DT;
  const $ = function (id) { return document.getElementById(id); };
  const pdfjs = window.pdfjsLib;
  if (pdfjs) pdfjs.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';

  const PROJECT_TYPE = [{ description: 'Drafting Tool drawing', accept: { 'application/json': ['.dtool'] } }];
  const PAPER = { A4: [210, 297], A3: [297, 420], A2: [420, 594], A1: [594, 841], A0: [841, 1189] };
  const MAX_SIDE = 16000, MAX_PIXELS = 120e6; // browser canvas limits

  function fail(e) {
    if (e && e.name === 'AbortError') return; // user closed a file dialog
    console.error(e);
    DT.toast('Something went wrong: ' + (e && e.message ? e.message : e), 7000);
  }
  function confirmDiscard() { return !DT.dirty || confirm('There are unsaved changes. Discard them?'); }

  function bufToB64(buf) {
    const u = new Uint8Array(buf);
    let s = '';
    for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(s);
  }
  function b64ToBytes(b) {
    const s = atob(b), u = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    return u;
  }

  // ---------- saving files ----------
  // Ask where to save BEFORE slow work starts (the browser only allows the dialog right after a click).
  // id: the browser remembers the last folder per id ('drawings' is shared with Open), so the dialog
  // starts in the folder of the last drawing; with an open file it starts next to that file.
  async function getSaveHandle(name, types, id) {
    if (!window.showSaveFilePicker) return null;
    const o = { suggestedName: name, types: types, id: id };
    if (id === 'drawings' && DT.fileHandle) o.startIn = DT.fileHandle;
    return window.showSaveFilePicker(o);
  }
  async function writeOut(handle, blob, name) {
    if (handle) {
      const w = await handle.createWritable();
      await w.write(blob);
      await w.close();
    } else { // browsers without a save dialog: normal download
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
    }
  }

  // ---------- background ----------
  // The opened PDF page of the current background is kept, so drawing it again is fast.
  let pdfCache = null;
  function getPdfPage(bg) {
    if (!pdfCache || pdfCache.bg !== bg) {
      if (pdfCache) pdfCache.promise.then(function (x) { x.pdf.destroy(); }).catch(function () {});
      const promise = pdfjs.getDocument({ data: b64ToBytes(bg.data) }).promise.then(async function (pdf) {
        return { pdf: pdf, page: await pdf.getPage(bg.page || 1) };
      });
      pdfCache = { bg: bg, promise: promise };
    }
    return pdfCache.promise.then(function (x) { return x.page; });
  }
  // pdf.js draws on the main thread in pieces of about 15 ms, one per screen frame, which makes
  // moving the view jerky. While the user moves or zooms (DT.moving, render.js), the next piece
  // waits until the view has been still for DT.STILL_MS. The old picture stays on screen meanwhile.
  function holdWhileMoving(task) {
    task.onContinue = function (cont) {
      const wait = DT.lastMove + DT.STILL_MS - performance.now();
      if (wait <= 0) cont(); else setTimeout(function () { task.onContinue(cont); }, wait);
    };
    return task;
  }
  async function renderPdf(bg, maxDpi, maxPixels, hold) {
    const page = await getPdfPage(bg), vp1 = page.getViewport({ scale: 1 });
    const scale = Math.min(maxDpi / 72, Math.sqrt(maxPixels / (vp1.width * vp1.height)));
    const vp = page.getViewport({ scale: scale });
    const c = document.createElement('canvas');
    c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
    const cx = c.getContext('2d');
    cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height);
    const task = page.render({ canvasContext: cx, viewport: vp });
    if (hold) holdWhileMoving(task);
    await task.promise;
    return c;
  }

  // Sharp background when zoomed in. Drawing a detailed plan takes about as long for a small
  // part as for a large part, so we draw few, large pictures and keep them:
  //  - DT.bgCanvas: the whole page at limited resolution, always there.
  //  - DT.bgDetails: sharper pictures of regions the user has looked at, kept as long as they
  //    fit in DETAIL_BUDGET; then the one not shown for the longest time is dropped. Each one
  //    covers the visible area plus a wide margin, so moving around needs no new drawing, and
  //    going back to a place and zoom seen before shows the kept picture at once.
  //  - Sharpness comes in fixed steps, like the zoom levels of map tiles: step k is STEP^k times
  //    finer than the whole-page picture. A picture serves while it is at least SOFT times as fine
  //    as the screen, so small zoom changes and zooming out reuse it; a new one is only drawn
  //    when zooming in reaches the next step.
  //  - Before the view reaches the edge of such a picture, the next one is drawn in the
  //    background, so in normal use the plan never turns blurry while moving.
  const BASE_PIXELS = 40e6;
  // pixels (4 bytes each): about 1 GB, less on PCs with little memory (deviceMemory is in GB)
  const DETAIL_BUDGET = (Math.min(8, navigator.deviceMemory || 8) / 8) * 250e6;
  const DETAIL_PIXELS = Math.min(48e6, DETAIL_BUDGET / 2); // one picture
  const STEP = Math.SQRT2, SOFT = 0.85;
  const DETAIL_MARGINS = [1, 0.6, 0.5, 0.3, 0.1]; // around the view, in view sizes, best first
  let detailTimer = 0, detailJob = null;
  DT.bgDetails = [];
  DT.onViewChange = function () {
    clearTimeout(detailTimer);
    detailTimer = setTimeout(ensureDetail, 120);
  };
  function resetDetails() {
    if (detailJob) { detailJob.cancelled = true; if (detailJob.task) detailJob.task.cancel(); detailJob = null; }
    DT.bgDetails = [];
  }
  // How well does picture or running job d serve the need n? Returns -1 if it does not cover the
  // view sharply enough, otherwise the smallest spare margin, measured in view sizes.
  function slack(d, n) {
    if (d.bg !== n.bg || d.ppm < n.ppm * SOFT * 0.999) return -1;
    const vw = n.x1 - n.x0, vh = n.y1 - n.y0, bg = n.bg, e = 0.01;
    const sides = [
      d.x <= e ? Infinity : (n.x0 - d.x) / vw, d.x + d.w >= bg.w - e ? Infinity : (d.x + d.w - n.x1) / vw,
      d.y <= e ? Infinity : (n.y0 - d.y) / vh, d.y + d.h >= bg.h - e ? Infinity : (d.y + d.h - n.y1) / vh
    ];
    const m = Math.min.apply(null, sides);
    return m < -e ? -1 : Math.max(0, m);
  }
  function ensureDetail() {
    const bg = DT.doc.background;
    if (!bg || bg.kind !== 'pdf' || !DT.bgCanvas) return;
    const ppm = DT.view.zoom * (window.devicePixelRatio || 1); // pixels per paper mm on screen
    const base = DT.bgCanvas.width / bg.w, step = Math.ceil(Math.log((ppm * SOFT) / base) / Math.log(STEP) - 1e-9);
    if (step <= 0) return; // the whole-page picture is sharp enough
    const st = $('stage'), a = DT.fromScreen({ x: 0, y: 0 }), b = DT.fromScreen({ x: st.clientWidth, y: st.clientHeight });
    const n = { bg: bg, ppm: ppm, x0: Math.max(0, a.x), y0: Math.max(0, a.y), x1: Math.min(bg.w, b.x), y1: Math.min(bg.h, b.y) };
    if (n.x1 <= n.x0 || n.y1 <= n.y0) return;

    let best = null, bestSlack = -1;
    for (const d of DT.bgDetails) { const k = slack(d, n); if (k > bestSlack) { best = d; bestSlack = k; } }
    if (best && bestSlack >= best.margin * 0.35) return; // sharp, and far enough from the edge of the picture
    if (detailJob && slack(detailJob, n) >= 0) return; // the right picture is already being drawn
    if (detailJob) { detailJob.cancelled = true; if (detailJob.task) detailJob.task.cancel(); }

    // Region to draw: the visible area plus as much margin as the pixel limit allows.
    const vw = n.x1 - n.x0, vh = n.y1 - n.y0, sppm = base * Math.pow(STEP, step);
    let job = null;
    for (const m of DETAIL_MARGINS) {
      const x = Math.max(0, n.x0 - vw * m), y = Math.max(0, n.y0 - vh * m);
      const w = Math.min(bg.w, n.x1 + vw * m) - x, h = Math.min(bg.h, n.y1 + vh * m) - y;
      job = { bg: bg, x: x, y: y, w: w, h: h, ppm: sppm, margin: m };
      if (w * h * sppm * sppm <= DETAIL_PIXELS) break;
    }
    // only on huge screens: off the steps, but never less sharp than the screen needs
    if (job.w * job.h * job.ppm * job.ppm > DETAIL_PIXELS) job.ppm = Math.max(Math.sqrt(DETAIL_PIXELS / (job.w * job.h)), ppm * SOFT);
    detailJob = job;
    runDetail(job);
  }
  async function runDetail(job) {
    const c = document.createElement('canvas');
    try {
      const page = await getPdfPage(job.bg);
      if (job.cancelled) return;
      c.width = Math.ceil(job.w * job.ppm); c.height = Math.ceil(job.h * job.ppm);
      job.w = c.width / job.ppm; job.h = c.height / job.ppm;
      const cx = c.getContext('2d');
      cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height);
      const vp = page.getViewport({ scale: job.ppm * DT.PT_MM, offsetX: -job.x * job.ppm, offsetY: -job.y * job.ppm });
      job.task = holdWhileMoving(page.render({ canvasContext: cx, viewport: vp }));
      await job.task.promise;
    } catch (e) { // cancelled because the view moved far away, or the PDF was replaced
      if (detailJob === job) detailJob = null;
      return;
    }
    if (job.cancelled) return;
    if (detailJob === job) detailJob = null;
    DT.recolorCanvas(c, job.bg.colors, DT.bwLevelOf(job.bg));
    job.task = null; job.canvas = c; job.used = performance.now(); // render.js updates used when shown
    DT.bgDetails.push(job);
    // over the budget: forget the picture that was not shown for the longest time
    const pixels = function (d) { let s = 0; for (const l of d.levels || [d.canvas]) s += l.width * l.height; return s; };
    let total = 0;
    for (const d of DT.bgDetails) total += pixels(d);
    while (total > DETAIL_BUDGET && DT.bgDetails.length > 1) {
      let old = null;
      for (const d of DT.bgDetails) if (d !== job && (!old || d.used < old.used)) old = d;
      total -= pixels(old);
      DT.bgDetails.splice(DT.bgDetails.indexOf(old), 1);
    }
    DT.bgDetails.sort(function (p, q) { return p.ppm - q.ppm; }); // sharpest is painted last
    DT.requestRender();
    ensureDetail(); // the view may have moved on in the meantime
  }

  function loadImage(url) {
    return new Promise(function (resolve, reject) {
      const img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('The image could not be read.')); };
      img.src = url;
    });
  }
  // (Re)creates DT.bgCanvas from doc.background
  let bgImage = null; // a picture background as loaded, before its colours were changed
  async function loadBackground() {
    DT.bgCanvas = null; resetDetails(); bgImage = null;
    const bg = DT.doc.background;
    if (bg) DT.bgCanvas = await baseCanvas(bg);
    DT.onViewChange();
    DT.refresh();
  }
  // the whole background in its chosen colours (Original, Grey, Black and white, Invert)
  async function baseCanvas(bg) {
    if (bg.kind === 'pdf') return DT.recolorCanvas(await renderPdf(bg, 300, BASE_PIXELS, true), bg.colors, DT.bwLevelOf(bg));
    if (!bgImage) bgImage = await loadImage(bg.data);
    if (!bg.colors) return bgImage;
    const c = document.createElement('canvas');
    c.width = bgImage.naturalWidth; c.height = bgImage.naturalHeight;
    c.getContext('2d').drawImage(bgImage, 0, 0);
    return DT.recolorCanvas(c, bg.colors, DT.bwLevelOf(bg));
  }
  // New colours for the background: drawn again, the old picture stays on screen until the new one is ready.
  let colorRun = 0;
  async function setBgColors(colors, level) {
    const bg = DT.doc.background;
    if (!bg) return;
    if (colors != null) bg.colors = colors;
    if (level != null) bg.bwLevel = level;
    DT.dirty = true;
    DT.refresh();
    const run = ++colorRun;
    DT.toast('Changing the colours of the background…', 60000);
    await new Promise(function (r) { setTimeout(r, 30); }); // let the message appear
    try {
      const c = await baseCanvas(bg);
      if (run !== colorRun || DT.doc.background !== bg) return; // changed again in the meantime
      resetDetails();
      DT.bgCanvas = c;
      DT.onViewChange();
      DT.refresh();
      DT.toast('Done.', 1200);
    } catch (e) { fail(e); }
  }

  async function setBackground(file) {
    if (DT.doc.background && !confirm('Replace the current background?')) return;
    let bg;
    if (/\.pdf$/i.test(file.name) || file.type === 'application/pdf') {
      const buf = await file.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data: new Uint8Array(buf.slice(0)) }).promise;
      let n = 1;
      if (pdf.numPages > 1) {
        n = parseInt(prompt('This PDF has ' + pdf.numPages + ' pages. Which page do you want to use?', '1'), 10);
        if (!(n >= 1 && n <= pdf.numPages)) { pdf.destroy(); return; }
      }
      const vp = (await pdf.getPage(n)).getViewport({ scale: 1 });
      pdf.destroy();
      bg = { kind: 'pdf', name: file.name, data: bufToB64(buf), page: n, w: vp.width * DT.PT_MM, h: vp.height * DT.PT_MM };
    } else {
      const url = await new Promise(function (resolve, reject) {
        const r = new FileReader();
        r.onload = function () { resolve(r.result); };
        r.onerror = function () { reject(r.error); };
        r.readAsDataURL(file);
      });
      const img = await loadImage(url);
      bg = { kind: 'image', name: file.name, data: url, w: (img.naturalWidth * 25.4) / 96, h: (img.naturalHeight * 25.4) / 96 };
    }
    DT.toast('Loading background…');
    DT.doc.background = bg;
    DT.dirty = true;
    await loadBackground();
    DT.fit();
    DT.toast(bg.kind === 'pdf' ? 'Background loaded. Now set its scale.' : 'Background loaded.');
    DT.ui.scaleDialog(bg.kind === 'image'); // a picture has no scale to type in: only two points or later
  }
  // The background is not part of undo (it can be large), so this asks first
  function removeBackground() {
    if (!DT.doc.background || !confirm('Remove the background? Your drawing stays. This cannot be undone.')) return;
    DT.doc.background = null;
    DT.dirty = true;
    loadBackground();
  }

  // A part of the background (r in world units) becomes a picture at the same place and size,
  // so it has the real size. A PDF is drawn again for it, sharp enough to be enlarged later;
  // an image background gives its own pixels.
  const CUT_DPI = 600, CUT_PIXELS = 12e6;
  async function cutBackground(r) {
    const bg = DT.doc.background;
    if (!bg || !DT.bgCanvas) return;
    let x = Math.max(0, r.x), y = Math.max(0, r.y), w = Math.min(bg.w, r.x + r.w) - x, h = Math.min(bg.h, r.y + r.h) - y;
    if (!(w > 0 && h > 0)) return DT.toast('Drag the frame over the background plan.');
    DT.toast('Cutting out…', 60000);
    await new Promise(function (res) { setTimeout(res, 30); }); // let the message appear
    try {
      const c = document.createElement('canvas'), cx = c.getContext('2d');
      if (bg.kind === 'pdf') {
        const ppm = Math.min(Math.max(CUT_DPI / 25.4, DT.view.zoom * (window.devicePixelRatio || 1) * 2), Math.sqrt(CUT_PIXELS / (w * h)));
        c.width = Math.max(1, Math.round(w * ppm)); c.height = Math.max(1, Math.round(h * ppm));
        w = c.width / ppm; h = c.height / ppm;
        cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height);
        const page = await getPdfPage(bg);
        await page.render({ canvasContext: cx, viewport: page.getViewport({ scale: ppm * DT.PT_MM, offsetX: -x * ppm, offsetY: -y * ppm }) }).promise;
      } else {
        const img = bgImage, k = img.naturalWidth / bg.w; // pixels per world unit
        const sx = Math.floor(x * k), sy = Math.floor(y * k);
        c.width = Math.max(1, Math.min(img.naturalWidth, Math.ceil((x + w) * k)) - sx);
        c.height = Math.max(1, Math.min(img.naturalHeight, Math.ceil((y + h) * k)) - sy);
        cx.drawImage(img, sx, sy, c.width, c.height, 0, 0, c.width, c.height);
        x = sx / k; y = sy / k; w = c.width / k; h = c.height / k;
      }
      // the piece keeps the plan's own colours; the plan's colour setting goes with it, so it looks the same
      const look = bg.colors ? { colors: bg.colors, bwLevel: DT.bwLevelOf(bg) } : null;
      DT.addPicture(c.toDataURL('image/png'), c.width, c.height, { x: x + w / 2, y: y + h / 2, w: w, h: h }, c, look);
      DT.toast('The piece is now a picture at real size, lying exactly on the plan. Drag it where you need it or copy it.', 7000);
    } catch (e) { fail(e); }
  }

  // ---------- project files ----------
  function newDoc() {
    if (!confirmDiscard()) return;
    DT.doc = DT.newDoc();
    DT.clearImageCache();
    DT.bgCanvas = null; resetDetails(); DT.fileHandle = null; DT.fileName = 'Untitled';
    DT.sel = new Set();
    DT.resetHistory();
    DT.setTool('select');
    DT.fit();
  }

  async function loadProject(file, handle) {
    const obj = JSON.parse(await file.text());
    if (!obj || obj.app !== 'drafting-tool' || !Array.isArray(obj.shapes)) throw new Error('This is not a Drafting Tool file.');
    await loadDoc(obj, file.name.replace(/\.(dtool|json)$/i, ''), handle);
  }
  // also used to restore a crash backup (backup.js)
  async function loadDoc(obj, name, handle) {
    DT.doc = Object.assign(DT.newDoc(), obj);
    DT.clearImageCache();
    DT.migrate(DT.doc);
    DT.syncIds();
    DT.sel = new Set();
    DT.fileHandle = handle || null;
    DT.fileName = name;
    DT.resetHistory();
    DT.setTool('select');
    await loadBackground();
    DT.fit();
  }

  async function open() {
    if (!confirmDiscard()) return;
    try {
      if (window.showOpenFilePicker) {
        const hs = await window.showOpenFilePicker({ types: PROJECT_TYPE, id: 'drawings' });
        await loadProject(await hs[0].getFile(), hs[0]);
      } else {
        $('fileOpen').click();
      }
    } catch (e) { fail(e); }
  }

  async function save(saveAs) {
    try {
      const name = DT.fileName + '.dtool';
      let handle = !saveAs && DT.fileHandle ? DT.fileHandle : await getSaveHandle(name, PROJECT_TYPE, 'drawings');
      await writeOut(handle, new Blob([JSON.stringify(DT.docForSave())],{ type: 'application/json' }), name);
      if (handle) { DT.fileHandle = handle; DT.fileName = handle.name.replace(/\.(dtool|json)$/i, ''); }
      DT.dirty = false;
      DT.refresh();
      DT.toast('Saved.', 1500);
    } catch (e) { fail(e); }
  }

  // Decides by file type what to do with a file. A PDF always becomes the background; a picture
  // only when it comes through Background → Import (asBackground), otherwise it is a normal picture
  // placed at screen point sp (dropped) or in the middle of the view. Resolves with the new picture.
  // handle: a promise of the dropped file's handle, so Save can write straight back to a dropped drawing.
  async function importFile(file, asBackground, sp, handle) {
    try {
      if (/\.(dtool|json)$/i.test(file.name)) {
        if (confirmDiscard()) await loadProject(file, await Promise.resolve(handle).catch(function () { return null; }));
      }
      else if (/\.pdf$/i.test(file.name) || file.type === 'application/pdf') await setBackground(file);
      else if (/^image\//.test(file.type)) {
        if (asBackground) await setBackground(file);
        else return await DT.addPictureFile(file, sp);
      }
      else DT.toast('This file type is not supported. Use a PDF, a picture or a .dtool file.');
    } catch (e) { fail(e); }
  }
  $('fileOpen').onchange = $('fileImport').onchange = function () {
    const f = this.files[0];
    this.value = '';
    if (f) importFile(f, this.id === 'fileImport');
  };
  window.addEventListener('dragover', function (e) { e.preventDefault(); });
  window.addEventListener('drop', function (e) {
    e.preventDefault();
    const f = e.dataTransfer.files[0], r = DT.canvas.getBoundingClientRect();
    // the handle has to be asked for during the drop event itself
    const it = e.dataTransfer.items && e.dataTransfer.items[0];
    const h = it && it.getAsFileSystemHandle ? it.getAsFileSystemHandle() : null;
    if (h) h.catch(function () {}); // only used for drawings
    if (f) importFile(f, false, { x: e.clientX - r.left, y: e.clientY - r.top }, h).then(function (pic) {
      if (pic) DT.toast('Picture added. Use "Resize" to bring it to its real size.', 6000);
    });
  });

  // ---------- export ----------
  function exportArea(mode) {
    const bg = DT.doc.background;
    if (mode === 'page') return bg ? { x: 0, y: 0, w: bg.w, h: bg.h } : null;
    if (mode === 'selection') return DT.contentBounds(DT.selected(), false);
    return DT.contentBounds(DT.doc.shapes, true);
  }

  // Works out sizes from the dialog settings. Returns null if there is nothing to export.
  function exportPlan() {
    const area = exportArea($('exArea').value);
    if (!area) return null;
    const format = $('exFormat').value;
    let dpi = DT.parseNum($('exDpi').value);
    if (!(dpi > 0)) dpi = 300;
    const p = { format: format, area: area, f: 1, note: '' };
    if (format === 'pdf') {
      const paper = $('exPaper').value;
      if (paper === 'area') { p.pw = area.w; p.ph = area.h; }
      else {
        const land = area.w > area.h;
        p.pw = PAPER[paper][land ? 1 : 0]; p.ph = PAPER[paper][land ? 0 : 1];
        if ($('exFit').value === 'fit') p.f = Math.min((p.pw - 20) / area.w, (p.ph - 20) / area.h);
        else if (area.w > p.pw || area.h > p.ph) p.note = ' The drawing is larger than the page and will be cut off.';
      }
      p.iw = area.w * p.f; p.ih = area.h * p.f; // size of the picture on the page in mm
      p.ix = (p.pw - p.iw) / 2; p.iy = (p.ph - p.ih) / 2;
    }
    p.pxPerUnit = (dpi / 25.4) * p.f;
    let W = area.w * p.pxPerUnit, H = area.h * p.pxPerUnit;
    const k = Math.min(1, MAX_SIDE / W, MAX_SIDE / H, Math.sqrt(MAX_PIXELS / (W * H)));
    if (k < 1) {
      p.pxPerUnit *= k; W *= k; H *= k;
      p.note += ' Resolution reduced to ' + Math.round(dpi * k) + ' DPI, the largest this browser can produce for this size.';
    }
    p.W = Math.max(1, Math.round(W)); p.H = Math.max(1, Math.round(H));
    return p;
  }

  function updateExportInfo() {
    const pdf = $('exFormat').value === 'pdf';
    document.querySelectorAll('#dlgExport .pdfOnly').forEach(function (el) { el.style.display = pdf ? '' : 'none'; });
    document.querySelectorAll('#dlgExport .pngOnly').forEach(function (el) { el.style.display = pdf ? 'none' : ''; });
    if (pdf && $('exPaper').value === 'area') $('exFitRow').style.display = 'none';
    const p = exportPlan();
    if (!p) { $('exInfo').textContent = 'There is nothing to export in this area.'; return; }
    if (!pdf && document.activeElement !== $('exPx')) $('exPx').value = p.W;
    const r = function (v) { return Math.round(v); };
    $('exInfo').textContent = pdf
      ? 'Page ' + r(p.pw) + ' × ' + r(p.ph) + ' mm, drawing scale on paper 1:' + parseFloat((DT.doc.mmPerUnit / p.f).toFixed(1)) + '.' +
        ' Shapes and text stay sharp at any zoom; the resolution applies to the background plan.' + p.note
      : 'Image size ' + p.W + ' × ' + p.H + ' pixels.' + p.note;
  }
  for (const id of ['exFormat', 'exArea', 'exPaper', 'exFit', 'exDpi']) {
    $(id).addEventListener('input', updateExportInfo);
    $(id).addEventListener('change', updateExportInfo);
  }
  $('exPx').addEventListener('input', function () { // typing a pixel width sets the DPI
    const area = exportArea($('exArea').value), px = DT.parseNum(this.value);
    if (area && px > 0) $('exDpi').value = parseFloat(((px / area.w) * 25.4).toFixed(2));
    updateExportInfo();
  });

  // planOnly: only the background plan (for the PDF, where the shapes are added as vectors)
  async function renderExport(p, transparent, planOnly) {
    const c = document.createElement('canvas');
    c.width = p.W; c.height = p.H;
    const cx = c.getContext('2d');
    if (!cx) throw new Error('The image is too large for this browser. Use a lower resolution.');
    if (!transparent) { cx.fillStyle = '#fff'; cx.fillRect(0, 0, p.W, p.H); }
    cx.setTransform(p.pxPerUnit, 0, 0, p.pxPerUnit, -p.area.x * p.pxPerUnit, -p.area.y * p.pxPerUnit);
    const bg = DT.doc.background;
    if (bg) {
      let img = DT.bgCanvas;
      if (bg.kind === 'pdf') { // render the plan again, as sharp as the export needs
        try { img = DT.recolorCanvas(await renderPdf(bg, p.pxPerUnit * 25.4, 80e6), bg.colors, DT.bwLevelOf(bg)); } catch (e) { console.warn(e); }
      }
      if (img) { cx.globalAlpha = DT.bgOpacity(); cx.imageSmoothingQuality = 'high'; cx.drawImage(img, 0, 0, bg.w, bg.h); cx.globalAlpha = 1; }
    }
    if (planOnly) return c;
    await DT.imagesReady();
    for (const s of DT.doc.shapes) DT.drawShape(cx, s, 0);
    return c;
  }

  // PDF: the plan as one picture at the chosen resolution, the shapes on top as vector lines and text
  async function exportPdf(p) {
    const doc = new window.jspdf.jsPDF({ unit: 'mm', format: [p.pw, p.ph], orientation: p.pw > p.ph ? 'landscape' : 'portrait', compress: true });
    if (DT.doc.background) {
      const c = await renderExport(p, false, true);
      const jpeg = p.W * p.H > 20e6; // very large pages as JPEG, otherwise the file gets huge
      doc.addImage(c.toDataURL(jpeg ? 'image/jpeg' : 'image/png', 0.92), jpeg ? 'JPEG' : 'PNG', p.ix, p.iy, p.iw, p.ih, undefined, 'FAST');
    }
    await DT.imagesReady();
    const v = DT.pdfCanvas(doc), a = p.area;
    v.translate(p.ix, p.iy); v.scale(p.f, p.f); v.translate(-a.x, -a.y);
    v.beginPath(); v.rect(a.x, a.y, a.w, a.h); v.clip(); // nothing outside the exported area
    for (const s of DT.doc.shapes) DT.drawShape(v, s, 0);
    v.endClip();
    return doc;
  }

  async function exportDialog() {
    try {
      const bg = DT.doc.background, area = $('exArea');
      area.querySelector('[value=page]').disabled = !bg;
      area.querySelector('[value=selection]').disabled = !DT.sel.size;
      if (area.selectedOptions[0].disabled) area.value = 'all';
      if (bg && !exportDialog.used) area.value = 'page';
      exportDialog.used = true;
      updateExportInfo();
      if ((await DT.ui.openDialog($('dlgExport'))) !== 'ok') return;
      const p = exportPlan();
      if (!p) return DT.toast('There is nothing to export.');
      const pdf = p.format === 'pdf', name = DT.fileName + (pdf ? '.pdf' : '.png');
      const handle = await getSaveHandle(name, [pdf
        ? { description: 'PDF', accept: { 'application/pdf': ['.pdf'] } }
        : { description: 'PNG image', accept: { 'image/png': ['.png'] } }], 'exports');
      DT.toast('Exporting…', 60000);
      await new Promise(function (r) { setTimeout(r, 30); }); // let the message appear
      let blob;
      if (pdf) {
        blob = (await exportPdf(p)).output('blob');
      } else {
        const c = await renderExport(p, $('exTransparent').checked);
        blob = await new Promise(function (r) { c.toBlob(r, 'image/png'); });
        if (!blob) throw new Error('The image is too large for this browser. Use a lower resolution.');
      }
      await writeOut(handle, blob, name);
      DT.toast('Exported ' + (handle ? handle.name : name) + '.');
    } catch (e) { fail(e); }
  }

  // ---------- file handed over from Windows ----------
  // A double-click on a .dtool file or Greenshot's "Drafting tool" start windows\DraftingTool.exe
  // (or open-file.ps1). A page opened from file:// cannot be handed a file and cannot read one, but
  // it can load a script: the helper writes the file into inbox/<id>.js and opens index.html?inbox=<id>.
  const MIME = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', bmp: 'image/bmp', webp: 'image/webp', dtool: 'application/json', json: 'application/json' };
  function fromInbox() {
    const m = /[?&]inbox=([\w-]+)/.exec(location.search);
    if (!m) return Promise.resolve();
    history.replaceState(null, '', location.pathname + location.hash); // a reload must not open it again
    return new Promise(function (resolve) {
      const s = document.createElement('script');
      s.src = 'inbox/' + m[1] + '.js';
      s.onload = function () {
        const f = window.DT_INBOX;
        delete window.DT_INBOX;
        s.remove();
        if (!f || f.id !== m[1]) return resolve();
        const ext = (/\.(\w+)$/.exec(f.name) || [])[1] || '';
        importFile(new File([b64ToBytes(f.data)], f.name, { type: MIME[ext.toLowerCase()] || '' })).then(function (pic) {
          if (pic) { // a screenshot (Greenshot): a picture in this new drawing, filling the view, ready to draw on
            DT.sel = new Set();
            DT.fit();
            DT.toast('Screenshot opened as a picture. Draw on it. For real sizes: Scale → Set scale with two points.', 7000);
          }
          resolve();
        });
      };
      s.onerror = function () {
        s.remove();
        DT.toast('The file from Windows is no longer there (it is kept for a few minutes). Open it again.', 7000);
        resolve();
      };
      document.head.appendChild(s);
    });
  }

  DT.io = {
    newDoc: newDoc, open: open, save: save, loadDoc: loadDoc, importFile: importFile, exportDialog: exportDialog, cutBackground: cutBackground, removeBackground: removeBackground,
    importBackground: function () { $('fileImport').click(); }, setBgColors: setBgColors,
    exportPlan: exportPlan, renderExport: renderExport, exportPdf: exportPdf // exposed for testing
  };

  // ---------- start ----------
  DT.setTool('select');
  // fit once the page has its final size
  (function firstFit() {
    if ($('stage').clientWidth > 100) DT.fit(); else requestAnimationFrame(firstFit);
  })();
  DT.io.ready = fromInbox(); // resolves once a file handed over from Windows is open (backup.js waits for it)
})();
