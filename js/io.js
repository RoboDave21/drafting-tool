'use strict';
/*
 * io.js - new / open / save of project files (.dtool = JSON), importing plans (the drawing of plans
 * is in plan.js), export to PNG and PDF. Starts the app at the bottom.
 */
(function () {
  const DT = window.DT;
  const $ = function (id) { return document.getElementById(id); };

  // the desktop app's bridge (electron/preload.js): Open and Save through the Windows dialogs, by the file's path
  const N = window.dtNative && window.dtNative.files ? window.dtNative.files : null;
  const PROJECT_TYPE = [{ description: 'Drafting Tool drawing', accept: { 'application/json': ['.dtool'] } }];
  const PAPER = { A4: [210, 297], A3: [297, 420], A2: [420, 594], A1: [594, 841], A0: [841, 1189] };
  const MAX_SIDE = 16000, MAX_PIXELS = 120e6; // browser canvas limits

  function fail(e) {
    if (e && e.name === 'AbortError') return; // user closed a file dialog
    console.error(e);
    DT.toast('Something went wrong: ' + (e && e.message ? e.message : e), 7000);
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

  // ---------- plans ----------
  // Round 81 (his decision): how a file comes in decides nothing. A PDF page or a picture that comes into an
  // empty drawing (no objects at all) becomes a Plan: locked, below everything, its top left corner at 0,0,
  // then the scale question: a typed scale becomes the drawing scale, "two points" sets it. Anything else
  // becomes an Object (importFile): a PDF page centred on screen point sp (dropped) or the view, at its
  // paper size at the drawing's scale, without a question; a picture as large as it was on the screen.
  async function importPlan(file) {
    const rec = await DT.readPlanFile(file);
    if (!rec) return;
    const s = DT.addPlan(rec, null);
    DT.fit();
    DT.toast(rec.kind === 'pdf' ? 'Plan loaded. Now set its scale.' : 'Plan loaded.');
    await planScale(s, true);
  }
  async function importPdfObject(file, sp) {
    const rec = await DT.readPlanFile(file);
    if (!rec) return;
    DT.addPlan(rec, DT.fromScreen(sp || { x: DT.canvas.clientWidth / 2, y: DT.canvas.clientHeight / 2 }), true);
    DT.toast('PDF page added as an object, at its paper size at the drawing scale. Right-click → Use as plan lays it under everything.', 7000);
  }
  // again: asked later through Resize > Plan scale (shows the plan's current scale, never changes
  // the drawing scale)
  async function planScale(s, empty, again) {
    const pdf = DT.doc.plans[s.src].kind === 'pdf', dlg = $('dlgPlanScale');
    const nice = function (n) { return parseFloat(n.toFixed(n < 10 ? 2 : 1)); };
    const now = DT.doc.mmPerUnit * DT.planScaleOf(DT.planMatrix(s)); // the scale the plan is shown at now
    dlg.classList.toggle('pic', !pdf);
    dlg.classList.toggle('again', !!again);
    $('planScaleCancel').textContent = again ? 'Cancel' : 'Later';
    $('planScaleNow').textContent = nice(now);
    $('planScaleDoc').textContent = nice(DT.doc.mmPerUnit);
    $('planScaleN').value = nice(again ? now : DT.doc.mmPerUnit);
    const r = await DT.ui.openDialog(dlg);
    if (r === 'two') {
      DT.sel = new Set([s.id]);
      if (empty) { DT.setTool('calibrate'); DT.toast('Click both ends of a distance whose real length you know.', 6000); }
      else DT.startRealSize(true);
      return;
    }
    const n = DT.parseNum($('planScaleN').value);
    if (r !== 'ok' || !(n > 0) || !DT.byId(s.id)) return;
    if (empty) { DT.doc.mmPerUnit = n; DT.commit(); return; }
    const k = again ? n / now : n / DT.doc.mmPerUnit; // this plan's paper mm in the drawing's paper mm
    if (again && Math.abs(nice(now) - n) < 1e-9) return; // unchanged
    DT.scaleShape(s, DT.clone(s), s.x, s.y, k, k);
    DT.commit();
    if (Math.abs(k - 1) > 1e-9) DT.toast('The plan was ' + (k > 1 ? 'enlarged' : 'reduced') + ' to its real size at the drawing scale 1:' + nice(DT.doc.mmPerUnit) + '.', 6000);
  }

  // ---------- project files ----------
  // a new drawing opens in a new tab (tabs.js)
  function newDoc() { DT.tabs.add(); }

  // path: where the drawing is on the disk (the desktop app; Ctrl+S writes back there)
  async function loadProject(file, handle, path) {
    const obj = JSON.parse(await file.text());
    if (!obj || obj.app !== 'drafting-tool' || !Array.isArray(obj.shapes)) throw new Error('This is not a Drafting Tool file.');
    await loadDoc(obj, file.name.replace(/\.(dtool|json)$/i, ''), handle, path);
  }
  // Opens a drawing in a new tab (or in the active one if it is an untouched new drawing).
  // Also used to restore a crash backup (backup.js).
  async function loadDoc(obj, name, handle, path) {
    DT.tabs.fresh();
    DT.doc = Object.assign(DT.newDoc(), obj);
    DT.migrate(DT.doc);
    DT.syncIds();
    DT.plansFirst();
    DT.prunePlans(DT.tabs.docs());
    DT.sel = new Set();
    DT.fileHandle = handle || null;
    DT.filePath = path || null;
    DT.fileName = name;
    DT.resetHistory();
    DT.setTool('select');
    DT.fit();
  }

  // the desktop app: a drawing read by its path ({ path, name, data } from electron/files.js). One that is open already
  // is shown instead of opening it twice.
  async function openRead(r) {
    if (!r) return;
    if (r.error) { DT.toast(r.error, 7000); return; }
    if (r.missing) { DT.toast('Not found: ' + r.path, 7000); return; }
    const t = DT.tabs.withPath(r.path);
    if (t) { DT.tabs.switchTo(t); DT.refresh(); return; }
    await loadProject(new File([r.data], r.name, { type: 'application/json' }), null, r.path);
  }
  async function open() {
    try {
      if (N) await openRead(await N.open());
      else if (window.showOpenFilePicker) {
        const hs = await window.showOpenFilePicker({ types: PROJECT_TYPE, id: 'drawings' });
        await loadProject(await hs[0].getFile(), hs[0]);
      } else {
        $('fileOpen').click();
      }
    } catch (e) { fail(e); }
  }

  // The desktop app saves by the drawing's path: Ctrl+S straight back into the opened, double-clicked or saved file;
  // Save as (or a new drawing) through the Windows Save window, which starts next to the file or in the last folder.
  async function saveNative(saveAs) {
    let p = !saveAs && DT.filePath;
    if (!p) p = await N.saveDialog(DT.fileName, DT.filePath);
    if (!p) return false; // cancelled
    const r = await N.write(p, JSON.stringify(DT.docForSave()));
    if (!r || r.error) { DT.toast('Not saved. ' + (r ? r.error : ''), 9000); return false; }
    DT.filePath = r.path; DT.fileHandle = null; DT.fileName = r.name.replace(/\.(dtool|json)$/i, '');
    DT.dirty = false;
    DT.refresh();
    DT.toast('Saved.', 1500);
    return true;
  }
  async function save(saveAs) {
    try {
      if (N && (saveAs || DT.filePath || !DT.fileHandle)) return await saveNative(saveAs); // a file handle from an older backup: written as before
      const name = DT.fileName + '.dtool';
      let handle = !saveAs && DT.fileHandle ? DT.fileHandle : await getSaveHandle(name, PROJECT_TYPE, 'drawings');
      await writeOut(handle, new Blob([JSON.stringify(DT.docForSave())],{ type: 'application/json' }), name);
      if (handle) { DT.fileHandle = handle; DT.fileName = handle.name.replace(/\.(dtool|json)$/i, ''); }
      DT.dirty = false;
      DT.refresh();
      DT.toast('Saved.', 1500);
      return true;
    } catch (e) { fail(e); return false; }
  }

  // Decides by file type what to do with a file (Import, a drop, Ctrl+V, Greenshot, Open). A drawing opens; a
  // PDF page or a picture becomes a Plan in an empty drawing, else an Object (round 81) placed at screen point
  // sp (dropped) or in the middle of the view. Resolves with the new picture when one became an Object.
  // handle: a promise of the dropped file's handle, so Save can write straight back to a dropped drawing.
  async function importFile(file, sp, handle) {
    try {
      const pdf = /\.pdf$/i.test(file.name) || file.type === 'application/pdf';
      if (/\.(dtool|json)$/i.test(file.name)) {
        const p = N ? N.pathOf(file) : ''; // the desktop app: a dropped drawing saves back by its path
        const t = p && DT.tabs.withPath(p);
        if (t) { DT.tabs.switchTo(t); DT.refresh(); return; }
        await loadProject(file, p ? null : await Promise.resolve(handle).catch(function () { return null; }), p || null);
        if (p) N.opened(p);
      }
      else if (!pdf && !/^image\//.test(file.type)) DT.toast('This file type is not supported. Use a PDF, an image or a .dtool file.');
      else if (!DT.doc.shapes.length) await importPlan(file);
      else if (pdf) await importPdfObject(file, sp);
      else return await DT.addPictureFile(file, sp);
    } catch (e) { fail(e); }
  }
  DT.importFile = importFile; // round 81: Ctrl+V and Paste of a screenshot come here too (picture.js)
  DT.PIC_ADDED = 'Image added as an object. Right-click → Use as plan lays it under everything; Resize brings it to its real size.';
  $('fileOpen').onchange = $('fileImport').onchange = function () {
    const f = this.files[0];
    this.value = '';
    if (f) importFile(f).then(function (pic) { if (pic) DT.toast(DT.PIC_ADDED, 7000); });
  };
  window.addEventListener('dragover', function (e) { e.preventDefault(); });
  window.addEventListener('drop', function (e) {
    e.preventDefault();
    const f = e.dataTransfer.files[0], r = DT.canvas.getBoundingClientRect();
    // the handle has to be asked for during the drop event itself
    const it = e.dataTransfer.items && e.dataTransfer.items[0];
    const h = it && it.getAsFileSystemHandle ? it.getAsFileSystemHandle() : null;
    if (h) h.catch(function () {}); // only used for drawings
    if (f) importFile(f, { x: e.clientX - r.left, y: e.clientY - r.top }, h).then(function (pic) {
      if (pic) DT.toast(DT.PIC_ADDED, 7000);
    });
  });

  // ---------- export ----------
  // "Plan": the selected plans, else the plan that fills most of the view
  function exportPlans() {
    const sel = DT.selected().filter(DT.isPlan);
    if (sel.length) return sel;
    const a = DT.fromScreen({ x: 0, y: 0 }), b = DT.fromScreen({ x: DT.canvas.clientWidth, y: DT.canvas.clientHeight });
    let best = null, most = 0;
    for (const s of DT.doc.shapes) {
      if (!DT.isPlan(s)) continue;
      const r = DT.aabb(s), w = Math.min(b.x, r.x + r.w) - Math.max(a.x, r.x), h = Math.min(b.y, r.y + r.h) - Math.max(a.y, r.y);
      const area = Math.max(0, w) * Math.max(0, h);
      if (!best || area > most) { best = s; most = area; }
    }
    return best ? [best] : [];
  }
  // Round 24: "Window" is a rectangle drawn on the drawing (DT.doc.exportWin, saved with it), exported exactly,
  // without a margin. Without dimensions (DT.doc.exportDims false, also saved with the drawing) the whole
  // drawing and the selection are measured without them, so no empty strip is left where they were.
  function exportWin() {
    const w = DT.doc.exportWin;
    return w && w.w > 0 && w.h > 0 ? { x: w.x, y: w.y, w: w.w, h: w.h } : null;
  }
  function withDims() { return $('exDims').checked; }
  function exported(s) { return withDims() || s.type !== 'dim'; }
  function exportArea(mode) {
    if (mode === 'page') return DT.boundsOf(exportPlans());
    if (mode === 'window') return exportWin();
    if (mode === 'selection') return DT.contentBounds(DT.selected().filter(exported));
    return DT.contentBounds(DT.doc.shapes.filter(exported));
  }

  // Works out sizes from the dialog settings. Returns null if there is nothing to export.
  function exportPlan() {
    const area = exportArea($('exArea').value);
    if (!area) return null;
    const format = $('exFormat').value;
    let dpi = DT.parseNum($('exDpi').value);
    if (!(dpi > 0)) dpi = 300;
    const p = { format: format, area: area, f: 1, note: '', dims: withDims() };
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
    // the area fills the picture exactly: no strip of white (or of the plan cut off) at the right and
    // bottom from rounding to whole pixels (round 19, "Plan" must be exactly the plan)
    p.sx = p.W / area.w; p.sy = p.H / area.h;
    return p;
  }

  function updateExportInfo() {
    const pdf = $('exFormat').value === 'pdf';
    document.querySelectorAll('#dlgExport .pdfOnly').forEach(function (el) { el.style.display = pdf ? '' : 'none'; });
    document.querySelectorAll('#dlgExport .pngOnly').forEach(function (el) { el.style.display = pdf ? 'none' : ''; });
    if (pdf && $('exPaper').value === 'area') $('exFitRow').style.display = 'none';
    const win = exportWin();
    $('exWinSize').textContent = win ? 'Window ' + DT.fmt(win.w, false) + ' × ' + DT.fmt(win.h) : 'No window drawn yet';
    const p = exportPlan();
    DT.exportFrame = p && $('dlgExport').open ? p.area : null; // the area as a dashed frame on the drawing
    DT.requestRender();
    if (!p) { $('exInfo').textContent = 'There is nothing to export in this area.'; return; }
    if (!pdf && document.activeElement !== $('exPx')) $('exPx').value = p.W;
    const r = function (v) { return Math.round(v); };
    const dims = p.dims ? '' : ' Without dimensions.';
    $('exInfo').textContent = pdf
      ? 'Page ' + r(p.pw) + ' × ' + r(p.ph) + ' mm, drawing scale on paper 1:' + parseFloat((DT.doc.mmPerUnit / p.f).toFixed(1)) + '.' +
        ' Shapes and text stay sharp at any zoom; the resolution applies to the plans.' + dims + p.note
      : 'Image size ' + p.W + ' × ' + p.H + ' pixels.' + dims + p.note;
  }
  for (const id of ['exFormat', 'exArea', 'exPaper', 'exFit', 'exDpi', 'exDims']) {
    $(id).addEventListener('input', updateExportInfo);
    $(id).addEventListener('change', updateExportInfo);
  }
  // "Window" chosen with none drawn yet, or "Draw window…": the dialog steps aside for drawing it (exportDialog)
  $('exArea').addEventListener('change', function () {
    if (this.value === 'window' && !exportWin()) $('dlgExport').close('window');
    else if (this.value !== 'window') lastArea = this.value;
  });
  $('exDrawWin').onclick = function () { $('dlgExport').close('window'); };
  $('exDims').addEventListener('change', function () { // remembered per drawing (saved with it)
    if (this.checked) delete DT.doc.exportDims; else DT.doc.exportDims = false;
    DT.dirty = true;
  });
  let lastArea = 'all'; // the area to go back to when drawing the first window is cancelled
  const areaOf = new WeakMap(); // drawing -> the export area last chosen for it (while the tool is open)
  $('exPx').addEventListener('input', function () { // typing a pixel width sets the DPI
    const area = exportArea($('exArea').value), px = DT.parseNum(this.value);
    if (area && px > 0) $('exDpi').value = parseFloat(((px / area.w) * 25.4).toFixed(2));
    updateExportInfo();
  });

  // planOnly: only the plans (for the PDF, where the shapes are added as vectors)
  async function renderExport(p, transparent, planOnly) {
    await DT.fontsLoaded; // round 67: never a picture with the fallback font
    const c = document.createElement('canvas');
    c.width = p.W; c.height = p.H;
    const cx = c.getContext('2d');
    if (!cx) throw new Error('The image is too large for this browser. Use a lower resolution.');
    if (!transparent) { cx.fillStyle = '#fff'; cx.fillRect(0, 0, p.W, p.H); }
    cx.setTransform(p.sx, 0, 0, p.sy, -p.area.x * p.sx, -p.area.y * p.sy);
    // the plans, drawn again as sharp as the export needs (only the part inside the area)
    for (const s of DT.doc.shapes) if (DT.isPlan(s)) await DT.drawPlanExport(cx, s, p.W, p.H, transparent, 80e6);
    if (planOnly) return c;
    await DT.imagesReady();
    const list = DT.doc.shapes.filter(function (s) { return !(p.dims === false && s.type === 'dim'); }); // exported without dimensions (round 24)
    for (const s of list) {
      if (s.type === 'plan') { if (!DT.isPlan(s)) await DT.drawPlanExport(cx, s, p.W, p.H, false, 80e6); continue; } // a PDF page as an Object (round 81): with its white page, at its place
      DT.hatchIslands.begin(list); // round 133: the texts' gaps in the hatches (again after each await: the screen draws in between)
      DT.drawShadow(cx, s, 0, p.pxPerUnit, p.area); DT.drawShape(cx, s, 0);
    }
    DT.hatchIslands.end();
    return c;
  }

  // PDF: the plan as one picture at the chosen resolution, the shapes on top as vector lines and text
  async function exportPdf(p) {
    await DT.fontsLoaded;
    // round 67: the static Arimo files for the PDF, loaded on the first PDF export (lib/arimo-pdf.js); missing: Helvetica
    if (!(await DT.loadPdfFonts())) DT.toast('The font file lib/arimo-pdf.js is missing: the PDF uses Helvetica.', 6000);
    const doc = new window.jspdf.jsPDF({ unit: 'mm', format: [p.pw, p.ph], orientation: p.pw > p.ph ? 'landscape' : 'portrait', compress: true });
    const a0 = p.area;
    if (DT.doc.shapes.some(function (s) { const b = DT.aabb(s); return DT.isPlan(s) && b.x < a0.x + a0.w && b.x + b.w > a0.x && b.y < a0.y + a0.h && b.y + b.h > a0.y; })) {
      const c = await renderExport(p, false, true);
      const jpeg = p.W * p.H > 20e6; // very large pages as JPEG, otherwise the file gets huge
      doc.addImage(c.toDataURL(jpeg ? 'image/jpeg' : 'image/png', 0.92), jpeg ? 'JPEG' : 'PNG', p.ix, p.iy, p.iw, p.ih, undefined, 'FAST');
    }
    await DT.imagesReady();
    const v = DT.pdfCanvas(doc), a = p.area;
    v.translate(p.ix, p.iy); v.scale(p.f, p.f); v.translate(-a.x, -a.y);
    v.beginPath(); v.rect(a.x, a.y, a.w, a.h); v.clip(); // nothing outside the exported area
    const px = new DOMMatrix([p.sx, 0, 0, p.sy, -a.x * p.sx, -a.y * p.sy]); // world -> pixels at the chosen resolution, as in renderExport
    const list = DT.doc.shapes.filter(function (s) { return !(p.dims === false && s.type === 'dim'); });
    for (const s of list) {
      if (s.type === 'plan') { if (!DT.isPlan(s)) await DT.drawPlanExport(v, s, p.W, p.H, false, 80e6, px); continue; } // a PDF page as an Object (round 81): a picture at its place
      DT.hatchIslands.begin(list); // round 133, as in renderExport
      DT.drawShadow(v, s, 0, p.pxPerUnit, a); DT.drawShape(v, s, 0);
    }
    DT.hatchIslands.end();
    v.endClip();
    return doc;
  }

  async function exportDialog() {
    try {
      const bg = DT.hasPlans(), area = $('exArea');
      area.querySelector('[value=page]').disabled = !bg;
      area.querySelector('[value=selection]').disabled = !DT.sel.size;
      // the area last used for this drawing; at first its window if it has one, else the plan, else everything
      area.value = areaOf.get(DT.doc) || (exportWin() ? 'window' : bg ? 'page' : 'all');
      lastArea = area.value === 'window' ? (bg ? 'page' : 'all') : area.value;
      const back = function () { return area.querySelector('[value=' + lastArea + ']').disabled ? (bg ? 'page' : 'all') : lastArea; };
      if (area.selectedOptions[0].disabled || (area.value === 'window' && !exportWin())) area.value = back();
      $('exDims').checked = DT.doc.exportDims !== false; // per drawing
      // "Window": the dialog steps aside while it is drawn on the drawing, then comes back with it (round 24)
      let r;
      for (;;) {
        const shown = DT.ui.openDialog($('dlgExport'));
        updateExportInfo(); // once it is open: also the dashed frame of the area
        r = await shown;
        DT.exportFrame = null;
        DT.requestRender();
        if (r !== 'window') break;
        const sel = new Set(DT.sel), win = await DT.drawExportWin();
        if (win) { DT.doc.exportWin = win; DT.dirty = true; }
        DT.sel = new Set(Array.from(sel).filter(DT.byId)); // "Selected shapes" still means what was selected
        DT.refresh();
        area.value = exportWin() ? 'window' : back();
      }
      areaOf.set(DT.doc, area.value);
      if (r !== 'ok') return;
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

  // ---------- files handed over by Windows (the desktop app) ----------
  // A double-clicked .dtool, a Greenshot screenshot or a file dropped on the app's icon (electron/files.js): each in a
  // new tab (or the active one if it is an untouched new drawing). A drawing that is open already is shown; a PDF or a
  // picture becomes the Plan of its new drawing (round 81), as a dropped one does in an empty drawing.
  const MIME = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', bmp: 'image/bmp', webp: 'image/webp', dtool: 'application/json', json: 'application/json' };
  let handing = Promise.resolve(), started = false;
  function takeHanded() {
    if (!N || !started) return handing;
    handing = handing.then(function () { return N.take(); }).then(async function (list) {
      for (const f of list || []) {
        if (f.error) { DT.toast(f.name + ': ' + f.error, 7000); continue; }
        if (f.path) { await openRead(f).catch(fail); continue; }
        const ext = ((/\.(\w+)$/.exec(f.name) || [])[1] || '').toLowerCase();
        DT.tabs.fresh();
        await importFile(new File([f.data], f.name, { type: MIME[ext] || '' }));
      }
    }).catch(fail);
    return handing;
  }
  if (N) N.onHanded(takeHanded);

  // file dialogs and saving: meanwhile this window does not hand its drawings to another one (tabs.js)
  function busy(fn) {
    return async function () {
      DT.busy++;
      try { return await fn.apply(this, arguments); } finally { DT.busy--; }
    };
  }
  DT.io = {
    newDoc: newDoc, open: busy(open), save: busy(save), loadDoc: loadDoc, importFile: importFile, exportDialog: busy(exportDialog),
    openRead: openRead, // the desktop app: a recent or reopened drawing (ui-recent.js, backup.js)
    // after the start (backup.js): the files Windows handed over come in now and whenever they arrive
    handed: function () { started = true; return takeHanded(); },
    importPlan: function () { $('fileImport').click(); },
    planScale: function (s) { return planScale(s, false, true); }, // Resize > Plan scale
    firstPlanScale: function (s) { return planScale(s, true); }, // round 81: Use as plan on the only thing in the drawing
    exportPlan: exportPlan, renderExport: renderExport, exportPdf: exportPdf // exposed for testing
  };

  // ---------- start ----------
  DT.setTool('select');
  // fit once the page has its final size
  (function firstFit() {
    if ($('stage').clientWidth > 100) DT.fit(); else requestAnimationFrame(firstFit);
  })();
})();
