'use strict';
/*
 * plan.js - plans and PDF pages: shapes of type "plan" hold a PDF page or a picture file; a PDF is
 * drawn again sharply for the part that is on the screen. Round 81: every picture and PDF page has a
 * role the user chooses (right-click: Use as plan / Use as object). A Plan (DT.isPlan) is locked when
 * it gets the role and always lies below all other shapes; an Object lies in the drawing order like any
 * shape. A PDF page as an Object is a "plan" shape with role 'object'; a picture as an Object is a
 * picture (type "image", picture.js), so it keeps see-through and fill. Any number of them.
 *
 * The file data of a plan (PDF as base64, picture as data URL) is stored once in DT.doc.plans[id];
 * plan shapes only hold the id (src), so copies and undo steps stay small. Like pictures, the data is
 * never removed while editing and only the used ones are saved.
 *
 * Coordinates: a plan has its own "source units": paper mm of the PDF page (a picture: its pixels at
 * 96 DPI), with 0,0 at the top left of the whole page. DT.planMatrix(s) maps them to world units.
 * Rendered pictures (whole page and sharper parts) are kept per "look" (source and colours), so
 * copies of a plan share them, and they survive switching between drawings.
 */
(function () {
  const DT = window.DT;
  const pdfjs = window.pdfjsLib;
  if (pdfjs) pdfjs.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
  const FULL = [0, 0, 1, 1];

  // the role Plan (round 81): a "plan" shape without role 'object' (so every plan of an older drawing is a Plan)
  DT.isPlan = function (s) { return !!s && s.type === 'plan' && s.role !== 'object'; };
  DT.isPic = function (s) { return s.type === 'image' || s.type === 'plan'; }; // shapes with the geometry of a picture

  // ---------- plan store ----------
  DT.addPlanSource = function (rec) {
    const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); // unique, also across drawings
    DT.doc.plans[id] = rec;
    return id;
  };
  DT.usedPlans = function (shapes, doc) {
    const out = {}, d = doc || DT.doc;
    for (const s of shapes) if (s.type === 'plan' && d.plans[s.src]) out[s.src] = d.plans[s.src];
    return out;
  };
  DT.hasPlans = function () { return DT.doc.shapes.some(DT.isPlan); };
  // a PDF page, as a Plan or as an Object (its PDF lines and Plan scale work in both roles)
  DT.isPdfPlan = function (s) { const rec = s && s.type === 'plan' && DT.doc.plans[s.src]; return !!rec && rec.kind === 'pdf'; };
  // what the user calls it: 'plan', 'PDF page' or 'image' (messages, the bottom bar)
  DT.picName = function (s) { return DT.isPlan(s) ? 'plan' : s && s.type === 'plan' ? 'PDF page' : 'image'; };
  // a picture is kept per look: file, colours and (PDF) the thinnest line in the plan's own units
  function lookKey(s) {
    return s.src + '|' + (s.colors || '') + (s.colors === 'bw' ? ':' + DT.bwLevelOf(s) : '') + (DT.tintOf(s) ? ':' + DT.tintOf(s) : '') + (DT.isPdfPlan(s) ? '|' + lineSrc(s).toFixed(5) : '');
  }

  // ---------- plan lines ----------
  // PDF plans from CAD often draw every line as a "hairline" (width 0), which the PDF reader makes
  // one pixel wide at any sharpness: a sharp picture for a deep zoom then has much thinner lines on
  // paper than the whole-page picture, and they turn faint when it is shown smaller. Every line of a
  // PDF plan thinner than lineW (mm on the drawing's paper; "PDF lines" in the Lines menu) is drawn
  // that wide, so lines look the same at every zoom, in cut-outs and in exports.
  DT.PLAN_LINE = 0.1;
  DT.PLAN_LINES = [0.05, 0.07, 0.1, 0.13, 0.18, 0.25, 0.35, 0.5]; // the steps of the slider
  DT.planLineOf = function (s) { return s && s.lineW > 0 ? s.lineW : DT.PLAN_LINE; };
  // in the plan's own units (page mm), in steps of 1/20 octave, so small size changes share pictures
  function lineSrc(s) {
    const w = DT.planLineOf(s) / scaleOf(DT.planMatrix(s));
    return Math.pow(2, Math.round(Math.log2(w) * 20) / 20);
  }
  // pdf.js strokes on the canvas context: lines thinner than min pixels are drawn min pixels wide
  function thicken(cx, min) {
    for (const f of ['stroke', 'strokeText']) {
      const orig = cx[f];
      cx[f] = function () {
        const m = cx.getTransform(), k = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)), w = cx.lineWidth;
        if (w * k >= min) return orig.apply(cx, arguments);
        cx.lineWidth = min / k;
        orig.apply(cx, arguments);
        cx.lineWidth = w;
      };
    }
  }

  // Plans always lie below everything else; among themselves they keep their order.
  DT.plansFirst = function () {
    const sh = DT.doc.shapes;
    let ok = true, other = false;
    for (const s of sh) { if (!DT.isPlan(s)) other = true; else if (other) { ok = false; break; } }
    if (!ok) DT.doc.shapes = sh.filter(DT.isPlan).concat(sh.filter(function (s) { return !DT.isPlan(s); }));
  };

  // ---------- geometry ----------
  // source units of plan s -> world units
  DT.planMatrix = function (s) {
    const rec = DT.doc.plans[s.src], f = DT.fullFrame(s, true);
    const m = new DOMMatrix().translateSelf(s.x, s.y).rotateSelf(s.rot || 0);
    if (s.flip) m.scaleSelf(-1, 1);
    return m.translateSelf(f.x, f.y).scaleSelf(f.w / rec.w, f.h / rec.h);
  };
  // the shown part of the plan in source units (whole: also the cropped-away part)
  DT.planClip = function (s, whole) {
    const rec = DT.doc.plans[s.src], c = whole ? FULL : s.crop || FULL;
    return { x: c[0] * rec.w, y: c[1] * rec.h, w: (c[2] - c[0]) * rec.w, h: (c[3] - c[1]) * rec.h };
  };
  // the outline of a free crop (round 35) as a path in source units (the clip points are fractions of the page)
  DT.planClipPath = function (c, s) {
    const rec = DT.doc.plans[s.src];
    c.beginPath();
    s.clip.forEach(function (q, i) { if (i) c.lineTo(q[0] * rec.w, q[1] * rec.h); else c.moveTo(q[0] * rec.w, q[1] * rec.h); });
    c.closePath();
  };
  // the part of rectangle r (source units) that matrix m (source units -> pixels) puts on a W x H canvas
  function visiblePart(m, r, W, H) {
    const inv = m.inverse();
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of [[0, 0], [W, 0], [0, H], [W, H]]) {
      const q = inv.transformPoint(new DOMPoint(p[0], p[1]));
      x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y);
    }
    x0 = Math.max(x0, r.x); y0 = Math.max(y0, r.y); x1 = Math.min(x1, r.x + r.w); y1 = Math.min(y1, r.y + r.h);
    return x1 > x0 && y1 > y0 ? { x0: x0, y0: y0, x1: x1, y1: y1 } : null;
  }
  // pixels per source unit of matrix m
  function scaleOf(m) { return Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)); }
  DT.planVisiblePart = visiblePart;
  DT.planScaleOf = scaleOf;

  // ---------- reading the files ----------
  function b64ToBytes(b) {
    const s = atob(b), u = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    return u;
  }
  DT.b64ToBytes = b64ToBytes;
  // the opened PDF page of each source; pdf.js parses a file only once
  const pages = new Map(); // source id -> promise of { pdf, page }
  function getPage(id, rec) {
    let p = pages.get(id);
    if (!p) {
      p = pdfjs.getDocument({ data: b64ToBytes(rec.data) }).promise.then(async function (pdf) {
        const page = await pdf.getPage(rec.page || 1);
        // A page with a large picture in it (over 10 MB decoded) is normally forgotten by pdf.js
        // 5 s after each drawing; the next sharp picture then reads the whole page and decodes that
        // picture again, which froze the screen for about 3 s (pdf.js reads on the main thread here).
        // Keep it read, like any other page, until the file is closed (DT.prunePlans).
        Object.defineProperty(page, '_maybeCleanupAfterRender', { get: function () { return false; }, set: function () {} });
        return { pdf: pdf, page: page };
      });
      pages.set(id, p);
    }
    return p.then(function (x) { return x.page; });
  }
  const images = new Map(); // source id -> promise of the picture of a picture plan, as loaded
  function getImage(id, rec) {
    let p = images.get(id);
    if (!p) {
      p = new Promise(function (resolve, reject) {
        const img = new Image();
        img.onload = function () { resolve(img); };
        img.onerror = function () { reject(new Error('The image of a plan could not be read.')); };
        img.src = rec.data;
      });
      images.set(id, p);
    }
    return p;
  }

  // pdf.js draws on the main thread in pieces of about 15 ms, which makes moving the view jerky.
  // While the user moves or zooms (DT.moving, render.js), drawing (also its first piece) waits
  // until the view has been still for DT.STILL_MS; the old picture stays on screen meanwhile.
  // When still, at most one piece per screen frame: back to back, the pieces gave the graphics card
  // more lines to draw than it could keep up with, and the next movement then waited 0.3-0.9 s for
  // it (measured with a 211,000-line A0 on an Intel UHD 630). A sharp picture takes about twice as
  // long, the screen never stops.
  function untilStill() {
    return new Promise(function (res) {
      (function check() { const w = DT.lastMove + DT.STILL_MS - performance.now(); if (w <= 0) res(); else setTimeout(check, w + 5); })();
    });
  }
  function holdWhileMoving(task) {
    task.onContinue = function (cont) {
      const wait = DT.lastMove + DT.STILL_MS - performance.now();
      if (wait > 0) setTimeout(function () { task.onContinue(cont); }, wait);
      else requestAnimationFrame(function () { cont(); });
    };
    return task;
  }
  // Draws region r (source units) of a PDF plan at ppm pixels per source unit into a new canvas,
  // no line thinner than lw source units. job: may be cancelled (job.cancelled, job.task.cancel()).
  // exact (export): r fills the canvas exactly, stretched by a fraction of a pixel, so its right and
  // bottom edge do not end inside a pixel that is partly white (a light seam at the edge of the export)
  async function renderRegion(id, rec, r, ppm, lw, hold, job, exact) {
    const page = await getPage(id, rec);
    if (hold) await untilStill(); // also the first piece: it can hold a large picture of the PDF
    if (job && job.cancelled) throw new Error('cancelled');
    const c = document.createElement('canvas'), fit = exact ? Math.round : Math.ceil;
    c.width = Math.max(1, fit(r.w * ppm)); c.height = Math.max(1, fit(r.h * ppm));
    const cx = c.getContext('2d');
    cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height);
    thicken(cx, lw * ppm);
    const o = { canvasContext: cx, viewport: page.getViewport({ scale: ppm * DT.PT_MM, offsetX: -r.x * ppm, offsetY: -r.y * ppm }) };
    if (exact) o.transform = [c.width / (r.w * ppm), 0, 0, c.height / (r.h * ppm), 0, 0];
    const task = page.render(o);
    if (hold) holdWhileMoving(task);
    if (job) job.task = task;
    try { await task.promise; } catch (e) { free(c); throw e; }
    if (job) job.task = null;
    return c;
  }
  // the picture of a picture plan in the colours of s
  async function pictureIn(s, rec) {
    const img = await getImage(s.src, rec);
    if (!s.colors && !DT.tintOf(s)) return img;
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    c.getContext('2d').drawImage(img, 0, 0);
    return DT.recolorCanvas(c, s.colors, DT.bwLevelOf(s), DT.tintOf(s));
  }

  // ---------- pictures on screen ----------
  // Drawing a detailed plan takes about as long for a small part as for a large part, so we draw
  // few, large pictures and keep them:
  //  - one whole-page picture per look ("base"), at most 300 DPI and BASE_PIXELS;
  //  - DT.planDetails: sharper pictures of regions the user has looked at, kept as long as they fit
  //    in the budget; then the one not shown for the longest time is dropped. Each one covers the
  //    visible area plus a wide margin, so moving around needs no new drawing, and going back to a
  //    place and zoom seen before shows the kept picture at once.
  //  - Sharpness comes in fixed steps, like the zoom levels of map tiles: step k is STEP^k times
  //    finer than the whole-page picture. A picture serves while it is at least SOFT times as fine
  //    as the screen, so small zoom changes and zooming out reuse it; a new one is only drawn when
  //    zooming in reaches the next step.
  //  - Before the view reaches the edge of such a picture, the next one is drawn in the background,
  //    so in normal use the plan never turns blurry while moving.
  //  - With several plans in view, the one that fills most of the screen is made sharp first.
  // Memory: pixels at 4 bytes each; about 1 GB for the sharp parts, less on PCs with little memory.
  const BUDGET = (Math.min(8, navigator.deviceMemory || 8) / 8) * 250e6;
  const BASE_PIXELS = 40e6, BASES_PIXELS = 120e6; // one whole page; all whole pages of a drawing
  const DETAIL_PIXELS = Math.min(48e6, BUDGET / 2); // one sharp picture
  const STEP = Math.SQRT2, SOFT = 0.85;
  const DETAIL_MARGINS = [1, 0.6, 0.5, 0.3, 0.1]; // around the view, in view sizes, best first
  const bases = new Map(); // look key -> { key, src, canvas (null while drawn), x, y, w, h, ppm, used, levels }
  DT.planDetails = [];
  let detailTimer = 0, detailJob = null;
  DT.planBusy = function () { return !!detailJob || drawing > 0 || performance.now() - DT.lastMove < 500; }; // for tests: pictures still being drawn
  DT.onViewChange = function () {
    clearTimeout(detailTimer);
    detailTimer = setTimeout(ensureDetail, 120);
  };
  // Gives the memory of a picture that is no longer used (and its halved copies, render.js) back at
  // once. Otherwise it stays taken until the browser cleans up (the graphics card held about 700 MB
  // after some zooming on a large A0).
  function free(p) {
    if (!p) return;
    for (const c of p.levels || [p.canvas || p]) if (c instanceof HTMLCanvasElement) c.width = c.height = 0;
    if (p.levels) p.levels = null;
  }
  function pixels(p) { let n = 0; for (const l of p.levels || (p.canvas ? [p.canvas] : [])) n += (l.naturalWidth || l.width) * (l.naturalHeight || l.height); return n; }
  // the looks of the PDF plans in the drawing
  function looksInUse() {
    const out = new Set();
    for (const s of DT.doc.shapes) if (s.type === 'plan' && DT.doc.plans[s.src]) out.add(lookKey(s));
    return out;
  }

  // Whole-page picture of plan s, started when missing. While the picture in a new look (colours,
  // line width) is drawn, an older one of the same plan is shown; while the plan is being resized by
  // hand (every size is another line width), the new one is only started once the mouse rests.
  // null while nothing is ready.
  let drawing = 0;
  DT.planBase = function (s) {
    const key = lookKey(s);
    let b = bases.get(key), other = null;
    if (!b || !b.canvas) for (const o of bases.values()) if (o.src === s.src && o.canvas && (!other || o.used > other.used)) other = o;
    if (!b && !(other && DT.moving())) b = loadBase(s, key);
    return b && b.canvas ? b : other;
  };
  function loadBase(s, key) {
    const rec = DT.doc.plans[s.src], b = { key: key, src: s.src, canvas: null, x: 0, y: 0, w: rec.w, h: rec.h, ppm: 0, used: performance.now() };
    const colors = s.colors, level = DT.bwLevelOf(s), tint = DT.tintOf(s), look = { src: s.src, colors: colors, bwLevel: level, tint: tint }, lw = rec.kind === 'pdf' ? lineSrc(s) : 0;
    bases.set(key, b);
    if (++drawing === 1) DT.toast('Drawing the plan…', 60000);
    (async function () {
      let c;
      if (rec.kind === 'pdf') {
        const n = Math.max(1, Array.from(looksInUse()).length);
        const ppm = Math.min(300 / 25.4, Math.sqrt(Math.min(BASE_PIXELS, BASES_PIXELS / n) / (rec.w * rec.h)));
        c = DT.recolorCanvas(await renderRegion(s.src, rec, { x: 0, y: 0, w: rec.w, h: rec.h }, ppm, lw, true), colors, level, tint);
      } else c = await pictureIn(look, rec);
      b.canvas = c;
      b.ppm = (c.naturalWidth || c.width) / rec.w;
      b.used = performance.now();
      trimBases();
    })().catch(function (e) {
      console.warn(e);
      if (bases.get(key) === b) { bases.delete(key); free(b); }
      DT.toast('A plan could not be drawn: ' + (e && e.message ? e.message : e), 7000);
    }).then(function () {
      if (--drawing === 0 && document.getElementById('toast').textContent === 'Drawing the plan…') DT.toast('Done.', 800);
      DT.requestRender();
      DT.onViewChange();
    });
    return b;
  }
  // Whole pages of looks no longer in this drawing (other colours, deleted plans, other drawings)
  // are kept for undo and for switching back, as long as all whole pages fit in BASES_PIXELS.
  function trimBases() {
    const keep = looksInUse();
    let total = 0;
    for (const b of bases.values()) total += pixels(b);
    const old = Array.from(bases.values()).filter(function (b) { return b.canvas && !keep.has(b.key); });
    old.sort(function (p, q) { return p.used - q.used; });
    while (total > BASES_PIXELS && old.length) { const b = old.shift(); total -= pixels(b); bases.delete(b.key); free(b); }
  }
  // the budget for sharp pictures shrinks when the whole pages of several plans need much memory
  function detailBudget() {
    let n = 0;
    for (const b of bases.values()) n += pixels(b);
    return Math.max(BUDGET / 2, BUDGET - Math.max(0, n - BASE_PIXELS * 4 / 3));
  }

  // What a PDF plan in view needs: its visible part (source units) and how sharp. null if the
  // whole-page picture is sharp enough or the plan is not in view.
  function viewMatrix() {
    const dpr = window.devicePixelRatio || 1, v = DT.view;
    return new DOMMatrix([dpr * v.zoom, 0, 0, dpr * v.zoom, dpr * v.ox, dpr * v.oy]);
  }
  function need(s) {
    const rec = DT.doc.plans[s.src];
    if (!rec || rec.kind !== 'pdf') return null;
    const base = bases.get(lookKey(s));
    if (!base || !base.canvas) return null;
    const st = document.getElementById('stage'), dpr = window.devicePixelRatio || 1;
    const m = viewMatrix().multiply(DT.planMatrix(s)), ppm = scaleOf(m) * (DT.planSharper || 1); // round 136: as sharp as the presentation window needs
    const step = Math.ceil(Math.log((ppm * SOFT) / base.ppm) / Math.log(STEP) - 1e-9);
    if (step <= 0) return null; // the whole-page picture is sharp enough
    const r = DT.planClip(s), W = st.clientWidth * dpr, H = st.clientHeight * dpr, v = visiblePart(m, r, W, H);
    if (!v) return null;
    // vw, vh: the size of the screen in source units (margins are measured in it, also when only a strip of the plan shows)
    const all = visiblePart(m, { x: -1e9, y: -1e9, w: 2e9, h: 2e9 }, W, H);
    return { key: base.key, src: s.src, rec: rec, colors: s.colors, level: DT.bwLevelOf(s), tint: DT.tintOf(s), lw: lineSrc(s), ppm: ppm, sppm: base.ppm * Math.pow(STEP, step),
      x0: v.x0, y0: v.y0, x1: v.x1, y1: v.y1, vw: all.x1 - all.x0, vh: all.y1 - all.y0, b: r, area: (v.x1 - v.x0) * (v.y1 - v.y0) * ppm * ppm };
  }
  // How well does picture or running job d serve the need n? Returns -1 if it does not cover the
  // view sharply enough, otherwise the smallest spare margin, measured in view sizes.
  function slack(d, n) {
    if (d.key !== n.key || d.ppm < n.ppm * SOFT * 0.999) return -1;
    const vw = n.vw, vh = n.vh, b = n.b, e = 0.01;
    const sides = [
      d.x <= b.x + e ? Infinity : (n.x0 - d.x) / vw, d.x + d.w >= b.x + b.w - e ? Infinity : (d.x + d.w - n.x1) / vw,
      d.y <= b.y + e ? Infinity : (n.y0 - d.y) / vh, d.y + d.h >= b.y + b.h - e ? Infinity : (d.y + d.h - n.y1) / vh
    ];
    const m = Math.min.apply(null, sides);
    return m < -e ? -1 : Math.max(0, m);
  }
  function satisfied(n) {
    let best = null, bestSlack = -1;
    for (const d of DT.planDetails) { const k = slack(d, n); if (k > bestSlack) { best = d; bestSlack = k; } }
    return !!best && bestSlack >= best.margin * 0.35; // sharp, and far enough from the edge of the picture
  }
  function ensureDetail() {
    const needs = [];
    for (const s of DT.doc.shapes) if (s.type === 'plan') { const n = need(s); if (n) needs.push(n); }
    needs.sort(function (p, q) { return q.area - p.area; });
    const open = needs.filter(function (n) { return !satisfied(n); });
    if (detailJob && open.some(function (n) { return slack(detailJob, n) >= 0; })) return; // the right picture is already being drawn
    if (detailJob) { detailJob.cancelled = true; if (detailJob.task) detailJob.task.cancel(); detailJob = null; }
    if (!open.length) return;
    const n = open[0], b = n.b;
    // region to draw: the visible area plus as much margin as the pixel limit allows
    const vw = n.vw, vh = n.vh;
    let job = null;
    for (const m of DETAIL_MARGINS) {
      const x = Math.max(b.x, n.x0 - vw * m), y = Math.max(b.y, n.y0 - vh * m);
      const w = Math.min(b.x + b.w, n.x1 + vw * m) - x, h = Math.min(b.y + b.h, n.y1 + vh * m) - y;
      job = { key: n.key, src: n.src, rec: n.rec, colors: n.colors, level: n.level, tint: n.tint, lw: n.lw, x: x, y: y, w: w, h: h, ppm: n.sppm, margin: m };
      if (w * h * n.sppm * n.sppm <= DETAIL_PIXELS) break;
    }
    // only on huge screens: off the steps, but never less sharp than the screen needs
    if (job.w * job.h * job.ppm * job.ppm > DETAIL_PIXELS) job.ppm = Math.max(Math.sqrt(DETAIL_PIXELS / (job.w * job.h)), n.ppm * SOFT);
    detailJob = job;
    runDetail(job);
  }
  async function runDetail(job) {
    let c;
    try {
      c = await renderRegion(job.src, job.rec, job, job.ppm, job.lw, true, job);
    } catch (e) { // cancelled because the view moved far away, or the plan is gone
      if (detailJob === job) detailJob = null;
      return;
    }
    // Shown only once the view is still, so a new picture never lands in the middle of a movement
    // (the first time it is drawn costs the graphics card a moment).
    await untilStill();
    if (job.cancelled) { free(c); return; }
    if (detailJob === job) detailJob = null;
    job.w = c.width / job.ppm; job.h = c.height / job.ppm;
    DT.recolorCanvas(c, job.colors, job.level, job.tint);
    job.canvas = c; job.used = performance.now(); // render.js updates used when shown
    DT.planDetails.push(job);
    // over the budget: forget the picture that was not shown for the longest time
    const budget = detailBudget();
    let total = 0;
    for (const d of DT.planDetails) total += pixels(d);
    while (total > budget && DT.planDetails.length > 1) {
      let old = null;
      for (const d of DT.planDetails) if (d !== job && (!old || d.used < old.used)) old = d;
      total -= pixels(old);
      DT.planDetails.splice(DT.planDetails.indexOf(old), 1);
      free(old);
    }
    DT.planDetails.sort(function (p, q) { return p.ppm - q.ppm; }); // sharpest is painted last
    DT.requestRender();
    ensureDetail(); // the view may have moved on, or another plan needs a sharp picture
  }

  // Forgets opened files and pictures of plans that are in none of the given drawings (all open
  // drawings); called after opening or closing a drawing.
  DT.prunePlans = function (docs) {
    const keep = new Set();
    for (const d of docs) for (const s of d.shapes) if (s.type === 'plan') keep.add(s.src);
    for (const id of Array.from(pages.keys())) {
      if (keep.has(id)) continue;
      pages.get(id).then(function (x) { x.pdf.destroy(); }).catch(function () {});
      pages.delete(id);
    }
    for (const id of Array.from(images.keys())) if (!keep.has(id)) images.delete(id);
    for (const b of Array.from(bases.values())) if (!keep.has(b.src)) { bases.delete(b.key); free(b); }
    DT.planDetails = DT.planDetails.filter(function (d) { if (!keep.has(d.src)) free(d); return keep.has(d.src); });
    if (detailJob && !keep.has(detailJob.src)) { detailJob.cancelled = true; if (detailJob.task) detailJob.task.cancel(); detailJob = null; }
  };

  // ---------- export ----------
  // Draws plan s into context c, whose transform maps world units to the pixels of a W x H canvas,
  // as sharp as that needs (at most maxPixels). transparent: no white page under it. px (round 81, the
  // PDF export, whose context works in mm on the page): the matrix world units -> pixels of the
  // export's resolution; missing = the transform of c.
  DT.drawPlanExport = async function (c, s, W, H, transparent, maxPixels, px) {
    const rec = DT.doc.plans[s.src];
    if (!rec) return;
    const pm = DT.planMatrix(s), r = DT.planClip(s), m = (px || c.getTransform()).multiply(pm), v = visiblePart(m, r, W, H);
    if (!v) return;
    c.save();
    c.transform(pm.a, pm.b, pm.c, pm.d, pm.e, pm.f);
    let clips = 1;
    c.beginPath(); c.rect(r.x, r.y, r.w, r.h); c.clip();
    if (DT.hasClip(s)) { DT.planClipPath(c, s); c.clip(); clips++; } // free crop (round 35)
    if (!transparent) { c.fillStyle = '#fff'; c.fillRect(r.x, r.y, r.w, r.h); }
    c.globalAlpha = s.opacity == null ? 1 : s.opacity;
    c.imageSmoothingQuality = 'high';
    if (rec.kind === 'pdf') {
      const reg = { x: v.x0, y: v.y0, w: v.x1 - v.x0, h: v.y1 - v.y0 };
      const ppm = Math.min(scaleOf(m) * 1.02, Math.sqrt(maxPixels / (reg.w * reg.h)));
      try {
        const img = DT.recolorCanvas(await renderRegion(s.src, rec, reg, ppm, lineSrc(s), false, null, true), s.colors, DT.bwLevelOf(s), DT.tintOf(s));
        c.drawImage(img, reg.x, reg.y, reg.w, reg.h);
        free(img);
      } catch (e) { console.warn(e); }
    } else {
      c.drawImage(await pictureIn(s, rec), 0, 0, rec.w, rec.h);
    }
    if (c.endClip) while (clips--) c.endClip(); // the PDF ends its clips explicitly (pdfvector.js)
    c.restore();
  };

  // ---------- cutting a piece out of a plan ----------
  // A part of the plan under rectangle r (world units) becomes a picture at the same place and
  // size, so it has the real size. A PDF is drawn again for it, sharp enough to be enlarged later;
  // a picture plan gives its own pixels. The plan picked: the selected one, else the top one under
  // the middle of the frame, else the top one the frame touches.
  const CUT_DPI = 600, CUT_PIXELS = 12e6;
  DT.planUnder = function (r) {
    const plans = DT.doc.shapes.filter(DT.isPlan).reverse();
    const touches = function (s) { const b = DT.aabb(s); return b.x < r.x + r.w && b.x + b.w > r.x && b.y < r.y + r.h && b.y + b.h > r.y; };
    const mid = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
    return plans.find(function (s) { return DT.sel.has(s.id) && touches(s); }) ||
      plans.find(function (s) { return DT.hit(s, mid, 0); }) || plans.find(touches) || null;
  };
  DT.cutPlan = async function (r) {
    const s = DT.planUnder(r), rec = s && DT.doc.plans[s.src];
    if (!rec) return DT.toast('Drag the frame over a plan.');
    // the frame in the plan's own units, inside its shown part
    const m = DT.planMatrix(s), inv = m.inverse(), clip = DT.planClip(s);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h]]) {
      const q = inv.transformPoint(new DOMPoint(p[0], p[1]));
      x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y);
    }
    x0 = Math.max(x0, clip.x); y0 = Math.max(y0, clip.y); x1 = Math.min(x1, clip.x + clip.w); y1 = Math.min(y1, clip.y + clip.h);
    if (!(x1 > x0 && y1 > y0)) return DT.toast('Drag the frame over a plan.');
    DT.toast('Cutting out…', 60000);
    await new Promise(function (res) { setTimeout(res, 30); }); // let the message appear
    try {
      const k = scaleOf(m); // world units per source unit
      let x = x0, y = y0, w = x1 - x0, h = y1 - y0, c;
      if (rec.kind === 'pdf') {
        const ppm = Math.min(Math.max(CUT_DPI / 25.4, DT.view.zoom * (window.devicePixelRatio || 1) * 2) * k, Math.sqrt(CUT_PIXELS / (w * h)));
        c = await renderRegion(s.src, rec, { x: x, y: y, w: w, h: h }, ppm, lineSrc(s), false);
        w = c.width / ppm; h = c.height / ppm;
      } else {
        const img = await getImage(s.src, rec), q = img.naturalWidth / rec.w; // pixels per source unit
        const sx = Math.floor(x * q), sy = Math.floor(y * q);
        c = document.createElement('canvas');
        c.width = Math.max(1, Math.min(img.naturalWidth, Math.ceil((x + w) * q)) - sx);
        c.height = Math.max(1, Math.min(img.naturalHeight, Math.ceil((y + h) * q)) - sy);
        c.getContext('2d').drawImage(img, sx, sy, c.width, c.height, 0, 0, c.width, c.height);
        x = sx / q; y = sy / q; w = c.width / q; h = c.height / q;
      }
      // placed where it was on the plan; it keeps the plan's own colours and takes the plan's colour setting
      const mid = m.transformPoint(new DOMPoint(x + w / 2, y + h / 2));
      const look = { rot: s.rot || 0, flip: !!s.flip };
      if (s.colors) { look.colors = s.colors; look.bwLevel = DT.bwLevelOf(s); }
      if (DT.tintOf(s)) look.tint = DT.tintOf(s);
      DT.addPicture(c.toDataURL('image/png'), c.width, c.height, { x: mid.x, y: mid.y, w: w * k, h: h * k }, c, look);
      DT.toast('The piece is now an image at real size, lying exactly on the plan. Drag it where you need it or copy it.', 7000);
    } catch (e) {
      console.error(e);
      DT.toast('Something went wrong: ' + (e && e.message ? e.message : e), 7000);
    }
  };

  // ---------- importing ----------
  // Reads a PDF (asks for the page of a multi-page PDF) or a picture into a plan record, or null.
  DT.readPlanFile = async function (file) {
    const read = function (how) {
      return new Promise(function (resolve, reject) {
        const r = new FileReader();
        r.onload = function () { resolve(r.result); };
        r.onerror = function () { reject(r.error); };
        r[how](file);
      });
    };
    if (/\.pdf$/i.test(file.name) || file.type === 'application/pdf') {
      const buf = await read('readAsArrayBuffer');
      const pdf = await pdfjs.getDocument({ data: new Uint8Array(buf.slice(0)) }).promise;
      let n = 1;
      if (pdf.numPages > 1) {
        n = await DT.ui.askPdfPage(pdf.numPages); // the app's own question (ui-dialogs.js): the desktop app has no prompt()
        if (!(n >= 1 && n <= pdf.numPages)) { pdf.destroy(); return null; }
      }
      const vp = (await pdf.getPage(n)).getViewport({ scale: 1 });
      pdf.destroy();
      const u = new Uint8Array(buf);
      let b = '';
      for (let i = 0; i < u.length; i += 0x8000) b += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
      return { kind: 'pdf', name: file.name, data: btoa(b), page: n, w: vp.width * DT.PT_MM, h: vp.height * DT.PT_MM };
    }
    const url = await read('readAsDataURL');
    const img = await new Promise(function (resolve, reject) {
      const i = new Image();
      i.onload = function () { resolve(i); };
      i.onerror = function () { reject(new Error('This image could not be read.')); };
      i.src = url;
    });
    return { kind: 'image', name: file.name, data: url, w: (img.naturalWidth * 25.4) / 96, h: (img.naturalHeight * 25.4) / 96 };
  };
  // Adds a plan from a record, centred on world point c (default: top left at 0,0), locked. asObject (round 81):
  // a PDF page as an Object instead (on top of the drawing, not locked), at its paper size at the drawing's scale.
  DT.addPlan = function (rec, c, asObject) {
    const id = DT.addPlanSource(rec);
    const s = { id: DT.newId(), type: 'plan', src: id, x: c ? c.x : rec.w / 2, y: c ? c.y : rec.h / 2, w: rec.w, h: rec.h, rot: 0,
      crop: FULL.slice(), opacity: 1, lockAspect: true, locked: true };
    if (asObject) { s.role = 'object'; delete s.locked; }
    DT.firstOrigin(s);
    DT.doc.shapes.push(s);
    DT.setTool('select');
    DT.sel = new Set([s.id]);
    DT.commit();
    return s;
  };

  // ---------- the role: Use as plan / Use as object (round 81, his decision of 2026-11-07) ----------
  // The geometry (place, size, turn, crop, free crop, mirror) and the colours stay; only the role changes.
  // A picture's own settings (see-through, fill) stay on the shape while it is a plan (unused there), so
  // they come back when it is an object again. One undo step for all of them.
  const PX_MM = 25.4 / 96; // a picture as a plan: its pixels at 96 DPI, as Import has always made them
  DT.canBePlan = function (s) { return !!s && DT.isPic(s) && !DT.isPlan(s); };
  DT.canBeObject = function (s) { return DT.isPlan(s); };
  // to the plans band: locked, below every object (DT.plansFirst puts it on top of the plans already there)
  function toPlan(s) {
    if (s.type === 'image') {
      const im = DT.doc.images[s.img];
      if (!im) return false;
      if (!DT.doc.plans[s.img]) DT.doc.plans[s.img] = { kind: 'image', name: 'Image', data: im.data, w: im.w * PX_MM, h: im.h * PX_MM };
      s.type = 'plan';
      s.src = s.img;
      delete s.img;
    }
    delete s.role;
    delete s.group; // a plan lies in the plans band, apart from the objects it was grouped with
    s.locked = true;
    return true;
  }
  // to an object: unlocked; a picture plan becomes a picture again (with see-through and fill)
  function toObject(s) {
    const rec = DT.doc.plans[s.src];
    if (!rec) return false;
    if (rec.kind === 'pdf') s.role = 'object';
    else {
      if (!DT.doc.images[s.src]) DT.doc.images[s.src] = { data: rec.data, w: Math.round(rec.w / PX_MM), h: Math.round(rec.h / PX_MM) };
      s.type = 'image';
      s.img = s.src;
      delete s.src; delete s.role; delete s.lineW;
    }
    delete s.locked;
    return true;
  }
  // list: the shapes to switch (those that already have the role are left out). Returns the switched ones.
  DT.useAsPlan = function (list) {
    const done = list.filter(DT.canBePlan).filter(toPlan);
    if (!done.length) return done;
    DT.sel = new Set(done.map(function (s) { return s.id; }));
    DT.commit(); // DT.plansFirst moves them into the plans band
    return done;
  };
  DT.useAsObject = function (list) {
    const done = list.filter(DT.canBeObject).filter(toObject);
    if (!done.length) return done;
    const ids = new Set(done.map(function (s) { return s.id; }));
    // just above the plans band, in their order among themselves
    const sh = DT.doc.shapes;
    DT.doc.shapes = sh.filter(DT.isPlan).concat(sh.filter(function (s) { return ids.has(s.id); }), sh.filter(function (s) { return !DT.isPlan(s) && !ids.has(s.id); }));
    DT.sel = ids;
    DT.commit();
    return done;
  };
})();
