'use strict';
/*
 * ui-fields.js - the number fields of the bars: the line width and opacity fields, the size and position fields (W, H,
 * R, X, Y, angle) and what typing does in them, the Up / Down keys and the wheel in every number field (nextValue,
 * stepField, stepper and the steps of each field), setVal. Every field follows docs/design/fields.md.
 */
(function () {
  const DT = window.DT, U = DT.uiShared;
  // from the ui files before this one
  const $ = U.$, TEXT_HEIGHTS = U.TEXT_HEIGHTS, apply = U.apply;

  let stepEl = null; // the number field being stepped with the wheel or Up / Down (round 27): refresh shows its new value
  function setVal(el, v) { if (document.activeElement !== el || el === stepEl) el.value = v; }

  // ---------- style and size fields ----------
  $('widthIn').onchange = function () {
    const v = DT.parseMm(this.value);
    if (v > 0) apply({ strokeWidth: Math.min(20, Math.max(0.05, Math.round(v * 100) / 100)), autoW: false }); else DT.refresh(); // round 43b: 2 decimals
  };
  // opacity fields in % (round 27, they were sliders): typed, or stepped with Up / Down (1 %, round 41) and the wheel (5 %); stored 0.1 to 1
  const pctOf = function (t) { return DT.calc(String(t).replace(/%/g, ''), function (u) { return u ? NaN : 1; }); };
  function opacityTyped(el) {
    const v = typed(el, DT.parseNum(el.dataset.now), pctOf);
    if (!isFinite(v)) return NaN;
    const p = Math.min(100, Math.max(10, Math.round(v))); // whole per cent only (round 37b, his wish)
    el.value = el.dataset.now = String(p); // shows what counts (150 = 100). The % is the unit after it (round 37b)
    return p / 100;
  }
  $('fillOpacity').onchange = function () {
    const v = opacityTyped(this);
    if (!isNaN(v)) apply({ fillOpacity: v }); else DT.refresh();
  };
  $('lineOpacity').onchange = function () { // round 54: the line opacity, exactly like the fill's
    const v = opacityTyped(this);
    if (!isNaN(v)) apply({ strokeOpacity: v }); else DT.refresh();
  };

  // round 135 (his wish): the zoom typed or stepped, in % of the paper size, around the middle of the view; a value outside
  // the zoom limits goes to the limit. Not part of the drawing: no undo step, the drawing is not changed.
  $('zoomIn').onchange = function () {
    const v = typed(this, DT.parseNum(this.dataset.now), pctOf);
    if (isFinite(v)) DT.zoomPct(v); else DT.refresh(); // 0 or below: the smallest zoom
    this.value = this.dataset.now = DT.zoomText(); // shows what counts (20000 shows the largest zoom, 9999)
    delete this.dataset.orig; // taken: Esc no longer brings back the zoom from before
  };

  function single() { const s = DT.selected(); return s.length === 1 ? s[0] : null; }
  function lineLen(s) { return Math.hypot(s.x2 - s.x1, s.y2 - s.y1); }
  // round 74 (his rule, the Einheitskreis): every angle he sees or types counts counter-clockwise, 0° to the right, 90° up.
  // The drawing keeps its own numbers (world y points down, so a shape's `rot` turns clockwise on the screen); only the
  // fields and labels show them with the sign turned (shownRot, rotOfShown).
  function lineAng(s) { return DT.dirAngle((Math.atan2(s.y1 - s.y2, s.x2 - s.x1) * 180) / Math.PI); } // Y up, 0 .. under 360 (round 110)
  function setLine(s, len, ang) {
    const a = (ang * Math.PI) / 180;
    s.x2 = s.x1 + Math.cos(a) * len; s.y2 = s.y1 - Math.sin(a) * len;
  }
  function shownRot(rot) { return DT.dirAngle(-(rot || 0)); } // a shape's rot as shown: 0 .. under 360 (round 110; was -180 < v <= 180)
  function rotOfShown(v) { let r = -v || 0; while (r > 180) r -= 360; while (r <= -180) r += 360; return r || 0; } // stored as before: -180 < rot <= 180
  // Number fields of the bars. A click selects the whole value, so typing replaces it (round 17b: the
  // cursor landed in front of the number, and "+3" became "+34"). Round 110b: what the field shows is worked out, never a
  // hidden value: "-500" = -500 (also typed over the selected value), "38+3" = 41 with the cursor after the shown 38
  // (DT.parseEntry).
  ['geoW', 'geoH', 'geoR', 'geoX', 'geoY', 'geoA', 'convWIn', 'convHIn', 'widthIn', 'textHIn', 'gridSize', 'fillOpacity', 'lineOpacity', 'picOpacity',
    'keyTol', 'inFillOpacity', 'bwLevelIn', 'planLineIn', 'inGapIn', 'hatchAngle', 'hatchScale', 'hatchOpacity', 'hatchWidth', 'zoomIn'].forEach(function (id) { // round 35, 35c; the hatch: round 53; the zoom: round 135
    const el = $(id);
    let focusing = false;
    el.addEventListener('mousedown', function () { focusing = document.activeElement !== el; });
    el.addEventListener('mouseup', function (e) { if (focusing) { e.preventDefault(); el.select(); } focusing = false; });
    el.addEventListener('focus', function () { el.select(); el.dataset.fresh = ''; el.dataset.now = el.value; });
    el.addEventListener('beforeinput', function () {
      if (el.dataset.fresh === '') el.dataset.fresh = el.selectionStart === 0 && el.selectionEnd === el.value.length ? '1' : '0';
    });
    el.addEventListener('input', function () { if (!el.value) el.dataset.fresh = '1'; });
  });
  function typed(el, now, parse) {
    return el.dataset.fresh === '0' ? parse(el.value) : DT.parseEntry(el.value, now, parse);
  }
  // an open polyline (round 21): its size field is L, the length along it
  function openPoly(s) { return !!s && s.type === 'poly' && !s.closed; }
  function selWidth(s) {
    if (!s) return DT.sel.size > 1 ? DT.boundsOf(DT.selected()).w : 0;
    return s.type === 'line' ? DT.lineLen(s) : s.type === 'dim' || s.type === 'conv' ? lineLen(s) : openPoly(s) ? DT.pathLen(s) : DT.size(s).w;
  }
  function selHeight(s) { return s ? DT.size(s).h : DT.sel.size > 1 ? DT.boundsOf(DT.selected()).h : 0; }
  $('geoW').onchange = function () {
    const s = single(), v = typed(this, selWidth(s), DT.parseLen);
    if (!s && DT.sel.size > 1 && v > 0) scaleSel(v, null);
    if (s && v > 0) {
      if (s.type === 'line' && DT.arcOf(s)) { const k = v / DT.lineLen(s); setLine(s, lineLen(s) * k, lineAng(s)); s.bend *= k; } // arc: L is its length
      else if (s.type === 'line' || s.type === 'conv') setLine(s, v, lineAng(s)); // a conveyor (round 50): its length from the start
      else if (openPoly(s)) { // the whole polyline larger or smaller around its first point, every piece by the same factor
        const n = s.contours[0][0];
        for (let i = 0; i < (s.pipe ? 8 : 1); i++) { // a pipe's bends keep their radius: a few steps until the length fits (round 31)
          const k = v / (DT.pathLen(s) || v);
          if (Math.abs(k - 1) < 1e-9) break;
          DT.scalePts(s, DT.clone(s), n.x, n.y, k, k);
        }
      }
      else if (s.type === 'box' || DT.isPic(s)) { if (s.lockAspect) s.h = (s.h * v) / s.w; s.w = v; }
      else if (DT.isPointShape(s)) scaleFree(s, v, null);
    }
    DT.commit();
  };
  $('geoH').onchange = function () {
    const s = single(), v = typed(this, selHeight(s), DT.parseLen);
    if (!s && DT.sel.size > 1 && v > 0) scaleSel(null, v);
    if (s && (s.type === 'box' || DT.isPic(s)) && v > 0) { if (s.lockAspect) s.w = (s.w * v) / s.h; s.h = v; }
    else if (s && DT.isPointShape(s) && v > 0) scaleFree(s, null, v);
    DT.commit();
  };
  // several shapes: scale all of them around their common centre to the typed width or height;
  // the lock keeps the proportions when all lockable shapes in the selection are locked
  function lockables(sel) { return sel.filter(function (x) { return x.type === 'box' || DT.isPic(x) || DT.isPointShape(x); }); }
  function allLocked(sel) { const l = lockables(sel); return l.length > 0 && l.every(function (x) { return x.lockAspect; }); }
  function scaleSel(w, h) {
    const sel = DT.selected(), b = DT.boundsOf(sel);
    let sx = w && b.w ? w / b.w : 1, sy = h && b.h ? h / b.h : 1;
    if (allLocked(sel)) { if (w) sy = sx; else sx = sy; }
    for (const s of sel) DT.scaleShape(s, DT.clone(s), b.x + b.w / 2, b.y + b.h / 2, sx, sy);
  }
  // freehand line or combined shape: scale around its centre to the typed width or height
  function scaleFree(s, w, h) {
    const b = DT.aabb(s);
    let sx = w && b.w ? w / b.w : 1, sy = h && b.h ? h / b.h : 1;
    if (s.lockAspect) { if (w) sy = sx; else sx = sy; }
    DT.scalePts(s, s, b.x + b.w / 2, b.y + b.h / 2, sx, sy);
  }
  // proportion lock: stored on the shape, so each shape remembers it
  $('btnLock').onclick = function () {
    const sel = DT.selected(), boxes = lockables(sel);
    if (!boxes.length) return;
    const on = sel.length > 1 ? !allLocked(sel) : !boxes[0].lockAspect;
    for (const b of boxes) b.lockAspect = on;
    DT.commit();
  };
  // corner radius of the selected rectangles (round 17e): more than 0 makes them rounded, 0 makes them sharp;
  // round 34b: also the polygon forms of the Triangle button, which keep their kind (only "radius" changes)
  function cornerBoxes() { return DT.selected().filter(function (x) { return x.type === 'box' && (x.kind === 'rect' || x.kind === 'round' || DT.POLY_KINDS.has(x.kind)); }); }
  $('geoR').onchange = function () {
    const boxes = cornerBoxes(), v = boxes.length ? typed(this, DT.cornerR(boxes[0]), DT.parseLen) : NaN;
    if (!isNaN(v)) {
      for (const b of boxes) {
        if (DT.POLY_KINDS.has(b.kind)) { if (v > 0) b.radius = v; else delete b.radius; }
        else if (v > 0) { b.kind = 'round'; b.radius = v; } else { b.kind = 'rect'; delete b.radius; }
      }
    }
    DT.commit();
  };
  // the selected construction line (round 19b: its X, Y and angle can be typed like those of a shape)
  function selXline() { return !DT.sel.size && DT.xsel ? DT.xlineById(DT.xsel) : null; }
  function xlineAng(x) { return ((Math.atan2(-x.dy, x.dx) * 180) / Math.PI + 360) % 180; } // Y up, 0..180
  $('geoA').onchange = function () {
    const xs = selXline();
    if (xs) { // turns it around its point
      const v = typed(this, xlineAng(xs), DT.parseAngle);
      if (!isNaN(v)) { const a = (v * Math.PI) / 180; xs.dx = Math.cos(a); xs.dy = -Math.sin(a); delete xs.x2; delete xs.y2; }
      return DT.commit();
    }
    const s = single(), ln = s && (s.type === 'line' || s.type === 'conv'), v = s ? typed(this, ln ? lineAng(s) : shownRot(s.rot), DT.parseAngle) : NaN;
    if (s && !isNaN(v)) { if (ln) setLine(s, lineLen(s), v); else s.rot = rotOfShown(v); } // round 74: counter-clockwise
    DT.commit();
  };
  // X and Y: moves the selection so that its reference point (DT.refPoint) gets the typed position;
  // locked objects stay where they are, as when nudging. A construction line moves by its point.
  function moveSelTo(axis, el) {
    const xs = selXline();
    if (xs) {
      const now = DT.coordOf(xs), v = typed(el, now[axis], DT.parseLen);
      if (!isNaN(v)) DT.moveXline(xs, axis === 'x' ? v - now.x : 0, axis === 'y' ? now.y - v : 0);
      return DT.commit();
    }
    const np = DT.points.ref(); // Edit points (round 20): the selected points move
    if (np) {
      const now = DT.coordOf(np), v = typed(el, now[axis], DT.parseLen);
      if (!isNaN(v) && DT.points.moveBy(axis === 'x' ? v - now.x : 0, axis === 'y' ? now.y - v : 0)) return;
      return DT.refresh();
    }
    const sel = DT.selected(), p = sel.length && DT.refPoint(sel);
    if (p) {
      const now = DT.coordOf(p), v = typed(el, now[axis], DT.parseLen);
      if (!isNaN(v)) {
        const dx = axis === 'x' ? v - now.x : 0, dy = axis === 'y' ? now.y - v : 0; // Y goes up, world y down
        for (const s of sel) if (!s.locked) DT.moveFrom(s, s, dx, dy);
      }
    }
    DT.commit();
  }
  $('geoX').onchange = function () { moveSelTo('x', this); };
  $('geoY').onchange = function () { moveSelTo('y', this); };

  // ---------- up / down keys and the mouse wheel in number fields (round 27) ----------
  // Once a field has the focus, Up / Down and the wheel over it step its value (Shift: bigger steps); the wheel over a
  // field without the focus does nothing, over the drawing it zooms as always. A step works from the number the field
  // shows, so 2.35 m + 1 = 3.35 m and back exactly 2.35 m (rounded to 9 places against floating-point noise). spec:
  // step, big (the step with Shift, default 10 steps), min, max (numbers or functions; a step beyond them stops there),
  // pos (only more than 0), list (step through these values instead), run(el) (applies the field's text; default its
  // change handler, live: one undo step for a burst of steps), commit (false: no undo step, the array panel), wheel (the
  // wheel's step when it differs from Up / Down, round 41: the % fields; it goes to the next multiple of it, 37 -> 40 / 35).
  let burst = null; // { el, t }: steps in a row on one field, one undo step when they end
  function endBurst() {
    if (!burst) return;
    clearTimeout(burst.t); burst = null;
    DT.commit();
  }
  function runLive(el) { // the field's change handler with the drawing redrawn but no undo step yet
    const c = DT.commit;
    stepEl = el; DT.commit = DT.refresh;
    try { el.onchange(); } finally { DT.commit = c; stepEl = null; }
    el.dataset.now = el.value;
  }
  function limit(v) { return typeof v === 'function' ? v() : v; }
  function nextValue(spec, v, dir, shift, wheel) {
    if (spec.list && (wheel || !spec.step)) { // round 66: a list with its own `step` (text height): the list on the wheel only
      const l = spec.list.filter(function (x) { return dir > 0 ? x > v + 1e-9 : x < v - 1e-9; });
      return l.length ? l[dir > 0 ? 0 : l.length - 1] : null;
    }
    const min = limit(spec.min), max = limit(spec.max);
    // round 43c: a field with `keep` steps by `wheel` on the wheel and by `step` on the keys, both keeping its decimals;
    // Shift ten times each (`wheelBig` / `big`); round 89: a field without `keep` may have its own Shift + wheel step (`wheelBig`)
    const st = wheel && spec.keep ? (shift ? spec.wheelBig || spec.wheel * 10 : spec.wheel) : wheel && shift && spec.wheelBig ? spec.wheelBig : shift ? spec.big || spec.step * 10 : spec.step;
    let n = Math.round((v + dir * st) * 1e9) / 1e9;
    if (wheel && spec.wheel && !shift && !spec.keep) { // round 41: on the wheel's grid, so values come back to round numbers
      const w = spec.wheel, k = v / w;
      n = Math.round((dir > 0 ? Math.floor(k + 1e-9) + 1 : Math.ceil(k - 1e-9) - 1) * w * 1e9) / 1e9;
    }
    if (spec.grid && !(wheel && spec.wheel && !shift)) { // round 43b: on whole 0.01 mm (a value between goes to the next one first)
      const g = spec.grid, k = v / g, on = Math.abs(k - Math.round(k)) < 1e-6;
      if (!on && !shift) n = (dir > 0 ? Math.ceil(k) : Math.floor(k)) * g;
      n = Math.round(Math.round(n / g) * g * 1e9) / 1e9;
    }
    if (spec.wrap) n = DT.dirAngle(n); // round 110: a direction goes round, 359.9 + 0.1 = 0, 0 - 0.1 = 359.9
    if (max != null && n > max) { if (v >= max) return null; n = max; }
    if (min != null && n < min) { if (v <= min) return null; n = min; }
    if (spec.pos && n <= 0) return null;
    return n;
  }
  function stepField(el, spec, dir, shift, wheel) {
    if (el.disabled || el.readOnly || document.activeElement !== el) return; // read-only: the size of a shape being drawn
    const run = spec.run || runLive, live = spec.commit !== false;
    const later = function () { // the undo step comes when the steps stop (or the field loses the focus)
      if (!live) return;
      if (!burst) burst = { el: el, t: 0 };
      clearTimeout(burst.t);
      burst.t = setTimeout(endBurst, 800);
    };
    if (burst && burst.el !== el) endBurst();
    if (!/^\s*-?(\d+([.,]\d*)?|[.,]\d+)\s*%?\s*$/.test(el.value)) { run(el); later(); } // a typed entry ("+3", "4+3") counts first; "100%" is a plain value
    const v = DT.parseNum(el.value);
    if (!isFinite(v)) return;
    const n = nextValue(spec, v, dir, shift, wheel);
    if (n === null || n === v) return;
    el.value = String(n);
    el.dataset.fresh = '0'; // the plain number, not "+n"
    delete el.dataset.orig; // round 54: after a step Esc keeps the stepped value
    run(el);
    el.dataset.fresh = '';
    el.select(); // typing still replaces the value
    later();
  }
  // round 54: the value a number field showed before typing started, for Esc (docs/design/fields.md); a step or leaving
  // the field makes the shown value count
  document.addEventListener('beforeinput', function (e) {
    const t = e.target;
    if (t.tagName === 'INPUT' && t.closest('.fld') && t.dataset.orig == null) t.dataset.orig = t.value;
  }, true);
  document.addEventListener('focusout', function (e) { if (e.target.dataset) delete e.target.dataset.orig; }, true);
  function stepper(el, spec) {
    let acc = 0;
    el.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      e.preventDefault(); // no cursor move, no nudging
      stepField(el, spec, e.key === 'ArrowUp' ? 1 : -1, e.shiftKey);
    });
    el.addEventListener('blur', endBurst);
    // the wheel over the whole field box (letter and unit too); Shift turns a wheel sideways in Windows (deltaX)
    (el.closest('.fld') || el).addEventListener('wheel', function (e) {
      if (document.activeElement !== el || el.disabled) return;
      e.preventDefault();
      const d = e.deltaY || e.deltaX;
      if (!d) return;
      if (e.deltaMode || Math.abs(d) >= 50) acc = d; // a mouse: one step per notch
      else { acc += d; if (Math.abs(acc) < 50) return; } // a touchpad: small amounts add up
      const dir = acc < 0 ? 1 : -1; // wheel up = more
      acc = 0;
      stepField(el, spec, dir, e.shiftKey, true);
    }, { passive: false });
  }
  // the drawing's unit: 1 m, 1 cm or 1 mm per step; the corner radius at most half the shorter side (a polygon: DT.maxCornerR)
  // round 43c, his wish: the wheel 1 unit (rough, as before), Up / Down 0.1 unit (fine); Shift 10 units / 1 unit; the decimals stay
  const FINE = { step: 0.1, big: 1, wheel: 1, wheelBig: 10, keep: true };
  const UNIT_STEP = Object.assign({}, FINE);
  stepper($('geoW'), Object.assign({ pos: true }, FINE));
  stepper($('geoH'), Object.assign({ pos: true }, FINE));
  stepper($('geoR'), Object.assign({ min: 0, max: function () {
    const b = cornerBoxes();
    return b.length ? Math.min.apply(null, b.map(DT.maxCornerR)) * DT.doc.mmPerUnit / DT.UNITS[DT.doc.unit] : null;
  } }, FINE));
  stepper($('geoX'), UNIT_STEP);
  stepper($('geoY'), UNIT_STEP);
  // round 74 (docs/design/fields.md, his wish): every angle field steps 0.1° per key (fine) and 1° per wheel notch (rough),
  // keeping the decimals; Shift ten times (keys 1°, wheel 10°), like Size and Position. Round 54 to 73: 1° / 15°.
  // Round 110: a direction (the Position angle, the hatch Angle) goes round at 360 (`wrap`).
  const ANGLE = { step: 0.1, big: 1, wheel: 1, wheelBig: 10, keep: true, wrap: true };
  stepper($('geoA'), ANGLE);
  stepper($('widthIn'), { step: 0.01, wheel: 0.1, big: 1, min: 0.05, max: 20, grid: 0.01 }); // round 43b, his wish: Up / Down 0.01 mm (fine), the wheel 0.1 mm (rough, to the next 0.1); Shift 1 mm
  // round 66, his wish: the wheel walks the list (0.7, 1.0, 1.2, 1.4 …), Up / Down 0.1 mm (fine; first agreed 0.01, then his
  // change to 0.1 in the same round), Shift + Up / Down 1 mm; a typed value between (1.45) goes to the next 0.1 first
  stepper($('textHIn'), { list: TEXT_HEIGHTS, step: 0.1, big: 1, grid: 0.1, min: 0.3, max: 150 });
  stepper($('gridSize'), Object.assign({ pos: true }, FINE));
  // the % fields (round 41, his wish): Up / Down 1 %, the wheel 5 % (to the next multiple of 5); Shift as before
  stepper($('fillOpacity'), { step: 1, wheel: 5, big: 25, min: 10, max: 100 });
  stepper($('lineOpacity'), { step: 1, wheel: 5, big: 25, min: 10, max: 100 }); // round 54
  stepper($('picOpacity'), { step: 1, wheel: 5, big: 25, min: 10, max: 100 });
  stepper($('inFillOpacity'), { step: 1, wheel: 5, big: 25, min: 10, max: 100 }); // round 35
  stepper($('keyTol'), { step: 1, wheel: 5, big: 5, min: 0, max: 60 });
  stepper($('bwLevelIn'), { step: 1, wheel: 5, big: 25, min: 5, max: 95 }); // round 35c: fields instead of sliders
  stepper($('planLineIn'), { list: DT.PLAN_LINES });
  stepper($('inGapIn'), { step: 1, big: 5, min: 0, max: DT.IN_GAPS });
  // round 53, the hatch: angle 1° (the wheel to the next 15°), scale 0.1 (the wheel 0.5), opacity as the % fields, width as the bar's
  stepper($('hatchAngle'), ANGLE);
  stepper($('hatchScale'), { step: 0.1, wheel: 0.5, big: 1, min: DT.HATCH_SCALE[0], max: DT.HATCH_SCALE[1], grid: 0.01 });
  stepper($('hatchOpacity'), { step: 1, wheel: 5, big: 25, min: 10, max: 100 });
  // round 135: the zoom, Up / Down 1 %, the wheel 10 % (to the next multiple of 10); Shift 10 % / 100 %; no undo step
  stepper($('zoomIn'), { step: 1, wheel: 10, big: 10, wheelBig: 100, min: function () { return DT.ZOOM_PCT[0]; }, max: function () { return DT.ZOOM_PCT[1]; }, commit: false });
  stepper($('hatchWidth'), { step: 0.01, wheel: 0.1, big: 1, min: DT.HATCH_WIDTH[0], max: DT.HATCH_WIDTH[1], grid: 0.01 });

  // for the other ui files
  Object.assign(U, { allLocked: allLocked, cornerBoxes: cornerBoxes, lineAng: lineAng, lineLen: lineLen,
    lockables: lockables, opacityTyped: opacityTyped, openPoly: openPoly, pctOf: pctOf, selXline: selXline,
    setVal: setVal, shownRot: shownRot, single: single, stepper: stepper, typed: typed, xlineAng: xlineAng });
})();
