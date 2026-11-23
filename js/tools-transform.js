'use strict';
/*
 * tools-transform.js - setting the scale with two points (calibration), Resize with two points and Resize by a factor,
 * Rotate by reference (turning point, reference point, then live with guides). Moved unchanged out of tools.js
 * (round 94); loads after tools-typein.js.
 */
(function () {
  const DT = window.DT;
  const T = DT.toolsShared;
  const guideSet = T.guideSet; // tools-guides.js
  const S = T.S, snapPt = T.snapPt; // tools-base.js (round 93)
  const tiKind = T.tiKind, tiState = T.tiState, typedVal = T.typedVal; // tools-typein.js (round 94)

  function finishCalib(b) {
    const a = S.calibA, dist = Math.hypot(b.x - a.x, b.y - a.y);
    S.calibA = null; S.drag = null;
    if (dist <= 0) return;
    DT.overlay = { calib: { a: a, b: b } };
    DT.requestRender();
    DT.ui.askCalibration(dist);
  }

  // "Resize": two clicks on a distance of known real length in the selection, then the
  // selection is scaled around the first point so that this distance gets the typed length.
  // The drawing scale stays as it is.
  // anyway: also when locked (a plan right after it was imported)
  DT.startRealSize = function (anyway) {
    if (!DT.sel.size) return DT.toast('Select what you want to resize first.');
    if (!anyway && DT.selected().some(function (s) { return s.locked; })) return DT.toast('The selection contains locked objects. Unlock them first.');
    DT.setTool('realsize');
    DT.toast('Click both ends of a distance whose real length you know, for example a dimension or a scale bar.', 6000);
  };
  // Round 80 (his answer A6, "Yes, box at the mouse"): after the second point a box at the mouse shows the distance and takes
  // its real length (the drawing's unit, DT.parseLen: 12, 12.5 m, 1250 cm, calculations); the selection changes size around
  // the first point as it is typed, Enter or a click applies it as one undo step, Esc puts everything back. The dialog is gone;
  // the rest is Resize by a factor's (facJob, facShow, facApply), the factor being the typed length / the distance.
  DT.realStep = function () { return DT.tool !== 'realsize' ? 0 : S.facJob ? 3 : S.realA ? 2 : 1; }; // the bottom bar's hint
  function finishReal(b, sp) {
    const a = S.realA, dist = Math.hypot(b.x - a.x, b.y - a.y);
    S.drag = null;
    if (dist * DT.view.zoom < 1) return; // the same point again: wait for another one
    S.realA = null;
    facBegin(a, sp, { dist: dist, b: { x: b.x, y: b.y } });
  }
  // "Rotate by reference" (round 59, his wish; replaces Straighten of round 17): click 1 = the turning point, click 2 = the
  // reference point (both snap, Shift 15° steps, Alt free); then the selection turns live with the mouse around the turning
  // point: the direction turning point -> reference point turns to the direction turning point -> mouse. Guides from the
  // turning point like the line tool's (round 44): straight on (no turn), 90°, horizontal, vertical; every other snap point
  // still counts (not the selection itself: it moves). Shift: the turn in 15° steps, Alt: free, a typed angle (anticlockwise,
  // like the line tool's angle box; Enter places it). Click 3 places it as one undo step; Esc puts everything back. Several
  // objects and groups. Round 123 (agreed with him: a locked plan must never turn by accident): locked objects in the
  // selection stay where they are, as when moving; with only locked plans or images selected nothing starts, a notice offers
  // `Turn it anyway` (anyway = true: they turn and stay locked); other locked objects only: unlock them first.
  let rotAll = false; // the selection's locked plans and images turn too (the notice's button)
  DT.startRotRef = function (anyway) {
    if (!DT.sel.size) return DT.toast('Select what you want to rotate first.');
    const sel = DT.selected(), locked = sel.filter(function (s) { return s.locked; });
    if (!anyway && locked.length === sel.length) {
      if (!locked.every(DT.isPic)) return DT.toast('The selection contains locked objects. Unlock them first.');
      const names = Array.from(new Set(locked.map(DT.picName))), one = locked.length === 1;
      const what = one ? 'the locked ' + names[0] + ' is' : 'locked ' + names.map(function (n) { return n === 'image' ? 'images' : n + 's'; }).join(' and ') + ' are';
      const ids = sel.map(function (s) { return s.id; }).join();
      return DT.toast('Only ' + what + ' selected.', 10000, { label: one ? 'Turn it anyway' : 'Turn them anyway', run: function () {
        if (DT.selected().map(function (s) { return s.id; }).join() === ids) DT.startRotRef(true); else DT.startRotRef(); // the selection changed meanwhile: as a new start
      } });
    }
    rotAll = !!anyway;
    DT.setTool('rotref');
    DT.toast('Click the turning point, then the point that should turn (for example the end of a wall).', 6000);
  };
  DT.rotStep = function () { return DT.tool !== 'rotref' || !S.rotJob ? 0 : S.rotJob.r ? 2 : 1; }; // the bottom bar's hint (ui.js)
  function normDeg(d) { return (((d % 360) + 540) % 360) - 180; } // -180 .. 180
  function rotBegin(r) { // the reference point is placed: from now on the selection turns with the mouse
    const a = S.rotJob.a;
    if (Math.hypot(r.x - a.x, r.y - a.y) * DT.view.zoom < 2) return; // the same point again: wait for another one
    const sel = DT.selected().filter(function (s) { return rotAll || !s.locked; }); // round 123: locked ones stay, unless Turn it anyway
    Object.assign(S.rotJob, { r: { x: r.x, y: r.y }, base: Math.atan2(r.y - a.y, r.x - a.x), origs: sel.map(DT.clone), ids: new Set(sel.map(function (x) { return x.id; })),
      doc: DT.doc, md: 0, mq: { x: r.x, y: r.y }, sp: DT.toScreen(r), deg: 0 });
    DT.overlay.real = null;
    rotShow();
  }
  function rotRestore() { // the selection exactly as it was before the turn
    for (const o of S.rotJob.origs) {
      const s = DT.byId(o.id);
      if (!s) continue;
      for (const k of Object.keys(s)) if (!(k in o)) delete s[k];
      Object.assign(s, DT.clone(o));
    }
  }
  // the turn for the mouse at wp (degrees, clockwise on the screen as DT.rotateShape takes it) and the point it aims at
  function rotAim(e, wp) {
    const a = S.rotJob.a;
    let q = wp;
    if (e.shiftKey) DT.overlay.snap = null;
    else q = snapPt(e, wp, S.rotJob.ids, guideSet(a, [[Math.cos(S.rotJob.base), Math.sin(S.rotJob.base)]], 'straight on'));
    if (Math.hypot(q.x - a.x, q.y - a.y) * DT.view.zoom < 1) return null; // on the turning point: no direction
    let deg = normDeg(((Math.atan2(q.y - a.y, q.x - a.x) - S.rotJob.base) * 180) / Math.PI);
    if (e.shiftKey) deg = normDeg(Math.round(deg / 15) * 15); // round 59: steps of the turn, so 15°, 30°, 45° ... exactly
    if (Math.abs(deg) < 1e-9) deg = 0;
    return { deg: deg, q: q };
  }
  function rotMouse(e, sp, wp) {
    const m = rotAim(e, wp);
    if (m) { S.rotJob.md = m.deg; S.rotJob.mq = m.q; }
    S.rotJob.sp = sp;
  }
  // the turn now: a typed angle decides alone (anticlockwise positive, like the line tool's angle box), else the mouse
  function rotDeg() { const v = typedVal(0); return tiKind() === 'rot' && v != null ? normDeg(-v) : S.rotJob.md; }
  function rotText(deg) {
    const v = Math.abs(deg);
    return v < 0.005 ? 'No turn' : 'Turns ' + parseFloat(v.toFixed(v < 10 ? 2 : 1)) + '° ' + (deg > 0 ? 'clockwise' : 'counter-clockwise');
  }
  // the selection turned by the current angle, with the arc, the reference line and the turn at the mouse
  function rotShow() {
    const j = S.rotJob, deg = rotDeg(), a = j.a;
    j.deg = deg;
    for (const o of j.origs) { const s = DT.byId(o.id); if (s) DT.rotateShape(s, o, a, deg); }
    if (DT.noteMove) DT.noteMove(); // a plan turning: cheaper smoothing and no new sharp pictures until the mouse rests, as when dragging
    const q = DT.rot(j.r.x - a.x, j.r.y - a.y, deg);
    if (typedVal(0) != null) DT.overlay.snap = null; // a typed angle: the mouse no longer aims
    DT.overlay.rot = { a: a, r0: j.r, r: { x: a.x + q.x, y: a.y + q.y }, deg: deg, far: Math.hypot(j.mq.x - a.x, j.mq.y - a.y) };
    DT.overlay.label = { text: rotText(deg), x: j.sp.x, y: j.sp.y + 28 }; // under the angle box, which sits at the mouse (placeTypeIn)
    DT.refresh();
  }
  function rotFinish() {
    const deg = S.rotJob.deg;
    if (deg === 0) rotRestore(); // no turn: exactly as before, no undo step
    S.rotJob.origs = null; // placed: setTool must not put it back
    S.rotJob = null; S.drag = null;
    DT.setTool('select'); // the selection stays
    if (deg === 0) return DT.toast('Not turned.');
    DT.commit();
    DT.toast('Turned by ' + parseFloat(Math.abs(deg).toFixed(3)) + '°' + (deg > 0 ? ' clockwise.' : ' counter-clockwise.'));
  }
  // "Resize by a factor" (round 60, his wish: "often I just want it twice as big"; his pick of three options): click the point
  // that stays put (it snaps, Alt free) or Enter = the middle of the selection; then a box at the mouse takes the factor (2, 0.5,
  // 150 %), the selection follows as it is typed, Enter (or a click) applies it as one undo step, Esc puts everything back. Typed
  // only: the mouse does not scale. Not for locked objects (as With two points); several objects and groups scale together.
  DT.startScaleFactor = function () {
    if (!DT.sel.size) return DT.toast('Select what you want to resize first.');
    if (DT.selected().some(function (s) { return s.locked; })) return DT.toast('The selection contains locked objects. Unlock them first.');
    DT.setTool('scalef');
    DT.toast('Click the point that stays put, or press Enter for the middle. Then type the factor: 2 = double, 0.5 = half.', 6000);
  };
  DT.facStep = function () { return DT.tool !== 'scalef' ? 0 : S.facJob ? 2 : 1; }; // the bottom bar's hint (ui.js)
  DT.facMiddle = function () { // Enter before the click: around the middle of the selection
    if (DT.tool !== 'scalef' || S.facJob) return false;
    const b = DT.boundsOf(DT.selected());
    if (!b) return false;
    const m = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
    facBegin(m, S.facMouse || DT.toScreen(m));
    return true;
  };
  function facBegin(a, sp, two) { // the point that stays put is known: from now on the box takes the factor (two: the length, round 80)
    const sel = DT.selected();
    if (!sel.length) { DT.setTool('select'); return DT.toast('Select what you want to resize first.'); }
    S.facJob = Object.assign({ a: { x: a.x, y: a.y }, origs: sel.map(DT.clone), doc: DT.doc, sp: sp, k: 1, b0: DT.boundsOf(sel) }, two || {});
    DT.overlay.snap = null;
    facShow();
  }
  function facRestore() { // the selection exactly as it was before (as rotRestore)
    for (const o of S.facJob.origs) {
      const s = DT.byId(o.id);
      if (!s) continue;
      for (const k of Object.keys(s)) if (!(k in o)) delete s[k];
      Object.assign(s, DT.clone(o));
    }
  }
  // the typed factor: null = nothing typed, NaN = not a factor (0, negative, letters); "150 %" = 1.5, "1/3", "2,5" work
  function facParse(txt) {
    if (!txt) return null;
    let t = String(txt).replace(/\s+/g, ''), pc = false;
    if (/%$/.test(t)) { pc = true; t = t.slice(0, -1); }
    if (t.indexOf('%') >= 0) return NaN;
    const v = DT.calc(t, function (k) { return k ? NaN : 1; }) / (pc ? 100 : 1);
    return isFinite(v) && v > 0 ? v : NaN;
  }
  // round 80, With two points: the factor from the typed real length of the distance (null = nothing typed, NaN = not a length)
  function facValue() {
    const t = tiState(), txt = t && t.text[0];
    if (!S.facJob.dist) return facParse(txt);
    if (!txt) return null;
    const v = DT.parseLen(txt);
    return isFinite(v) && v > 0 ? v / S.facJob.dist : NaN;
  }
  function facNum(k) { return String(parseFloat(k.toPrecision(4))); }
  function facText(k) {
    const two = S.facJob && S.facJob.dist;
    if (k == null) return two ? 'Type the real length of this distance (Enter: apply)' : 'Type the factor: 2 = double, 0.5 = half, 150 % (Enter: apply)';
    if (!(k > 0)) return two ? 'Not a length: type for example 12, 12.5 m or 1250 cm' : 'Not a factor: type for example 2, 0.5 or 150 %';
    if (k === 1) return 'Same size';
    return k > 1 ? 'Enlarges ' + facNum(k) + ' times' : 'Reduces to ' + facNum(k * 100) + ' %';
  }
  // the selection at the typed factor around the point that stays put (from the copies taken at the start, so nothing drifts)
  function facShow() {
    const j = S.facJob, v = facValue(), k = v > 0 ? v : 1, a = j.a;
    if (k === 1) facRestore();
    else for (const o of j.origs) { const s = DT.byId(o.id); if (s) DT.scaleShape(s, o, a.x, a.y, k, k); }
    j.k = k;
    if (DT.noteMove) DT.noteMove(); // a plan changing size: cheaper smoothing until it rests, as when dragging
    DT.overlay.fac = { a: a, b0: j.b0 };
    if (j.dist) DT.overlay.real = { a: a, b: { x: a.x + (j.b.x - a.x) * k, y: a.y + (j.b.y - a.y) * k } }; // round 80: the distance at its new length
    DT.overlay.label = { text: facText(v), x: j.sp.x, y: j.sp.y + 28 }; // under the factor box, which sits at the mouse (placeTypeIn)
    DT.refresh();
  }
  function facApply() { // Enter or a click: the typed factor counts; nothing typed or a wrong value: a hint, it waits
    const v = facValue();
    if (!(v > 0)) { DT.toast(S.facJob.dist ? 'Type the real length of this distance, for example 12, 12.5 m or 1250 cm, then Enter.' : 'Type the factor, for example 2 (double), 0.5 (half) or 150 %, then Enter.'); return; }
    facShow();
    const k = S.facJob.k;
    if (k === 1) facRestore(); // the same size: exactly as before, no undo step
    S.facJob.origs = null; // applied: setTool must not put it back
    S.facJob = null;
    DT.setTool('select'); // the selection stays
    if (k === 1) return DT.toast('Not resized.');
    DT.commit();
    DT.toast(k > 1 ? 'Enlarged ' + facNum(k) + ' times.' : 'Reduced to ' + facNum(k * 100) + ' %.');
  }
  Object.assign(T, { finishCalib: finishCalib, finishReal: finishReal, rotBegin: rotBegin, rotRestore: rotRestore,
    rotMouse: rotMouse, rotShow: rotShow, rotFinish: rotFinish, facBegin: facBegin, facRestore: facRestore,
    facShow: facShow, facApply: facApply }); // for tools-typein.js and tools.js
})();
