'use strict';
/*
 * preview.js - live preview on hover (round 55, his wish): while the mouse rests on a Combine option (Unite, Minus front,
 * Intersect, Exclude, Divide, Join lines) or an Align / Distribute button, the drawing shows the real result as it would
 * be, the shapes as they are now faint behind it. Leaving the option puts everything back; a click applies it as usual
 * (one undo step).
 *
 * The preview never touches the drawing: the command runs on copies of the selected shapes (the others are shared, not
 * changed) with DT.commit, DT.toast, DT.refresh and DT.setTool switched off, then the drawing and the selection are put
 * back at once. So there is no undo step, no unsaved mark, nothing for the crash backup, and nothing to clean up: when
 * the menu closes, a key or a mouse button is pressed, the tab changes or the drawing changes, the preview is simply
 * dropped (render.js asks DT.preview.list() on every frame, which checks all that).
 * Loaded after arrange.js and before ui.js, so it keeps the commands as they are before ui.js makes them repeatable
 * with Space (a preview is not "the last command").
 * Round 79 (David, 2026-11-07: "Yes, all of them"): also Mirror, the order buttons and the one-click entries of the
 * right-click menu (Remove fill / hatch, Reverse direction, Make pipe, Shape ▸, the conveyor's Arrows ▸ and label, Apply
 * this style to all). Those pass their own command (a function that finds its objects through DT.selected() when it runs,
 * so it works on the copies) and a key; DT.rememberStyle is switched off too (a preview never changes a tool's memory).
 */
(function () {
  const DT = window.DT;
  const RAW = { combine: DT.combine, joinLines: DT.joinLines, align: DT.align, distribute: DT.distribute,
    mirror: DT.mirror, order: DT.order, orderStep: DT.orderStep }; // round 79: Mirror and the order buttons
  // like the hover panels (round 49): nothing shown, the mouse must rest REST ms on an option (a quick sweep shows
  // nothing); a preview shown, the next option takes over after SWITCH ms (the old one stays until then, no flicker)
  const REST = 150, SWITCH = 60, FAINT = 0.3;
  // Combining many shapes takes long (measured: Divide of 20 overlapping circles 0.22 s, of 30 0.57 s, of 100 boxes 0.5 s;
  // Align of 400 shapes in a drawing of 3400 under 10 ms), and a hover must never block the window: Combine shows its
  // preview for at most MAX_COMBINE closed shapes, and once a preview took more than SLOW ms no further one is worked out
  // for that selection (the click still works as always).
  const MAX_COMBINE = 20, SLOW = 300;
  let slow = false;
  let cur = null; // { btn, key, shapes, ghosts, first, stamp }
  let waitBtn = null, waitT = 0;
  const cache = new Map(); // key -> result while the drawing and selection stay the same
  let cacheStamp = null;

  // what the preview was made from: when any of it changes, it is out of date
  function stamp() { const h = DT.getHistory(); return [DT.doc, DT.doc.shapes, DT.sel, DT.sel.size, h, h.idx, h.stack.length, DT.tool]; }
  function same(a, b) { return !!a && !!b && a.length === b.length && a.every(function (v, i) { return v === b[i]; }); }

  // runs fn(arg) on copies (fn: a name in RAW or a function); returns { shapes, ghosts, first } or null when it would change
  // nothing (or refuse). touches(s): the shapes the command may change, copied first (default: the selected ones; Apply
  // this style to all changes shapes that are not selected)
  function simulate(fn, arg, touches) {
    const doc = DT.doc, shapes0 = doc.shapes, sel0 = DT.sel;
    const copy = touches || function (s) { return sel0.has(s.id); };
    const work = shapes0.map(function (s) { return copy(s) ? DT.clone(s) : s; });
    const keep = { commit: DT.commit, toast: DT.toast, refresh: DT.refresh, setTool: DT.setTool, rememberStyle: DT.rememberStyle };
    let done = false, out = null;
    DT.commit = function () { done = true; };
    DT.toast = DT.refresh = DT.setTool = DT.rememberStyle = function () {};
    DT.previewing = true;
    doc.shapes = work;
    try {
      (typeof fn === 'function' ? fn : RAW[fn])(arg);
      if (done) out = doc.shapes;
    } catch (e) { console.warn('preview', e); out = null; } finally {
      doc.shapes = shapes0; DT.sel = sel0;
      for (const k in keep) DT[k] = keep[k];
      DT.previewing = false;
    }
    if (!out) return null;
    // the faint ones: the copied shapes that are gone or changed; the result shows them behind its first changed shape
    const was = new Map(), now = new Map();
    for (const s of shapes0) if (copy(s)) was.set(s.id, s);
    for (const s of out) now.set(s.id, s);
    const ghosts = [], changed = new Set();
    for (const s of shapes0) {
      if (!was.has(s.id)) continue;
      const t = now.get(s.id);
      if (!t || JSON.stringify(t) !== JSON.stringify(s)) { ghosts.push(s); if (t) changed.add(t); }
    }
    const old = new Set(shapes0), first = out.find(function (s) { return changed.has(s) || (!was.has(s.id) && !old.has(s)); });
    if (!ghosts.length && out.length === shapes0.length && out.some(function (s, i) { return s.id !== shapes0[i].id; }))
      return { shapes: out, ghosts: [], first: null }; // round 79: only the order changed (the same shapes, nothing faint)
    if (!ghosts.length || !first) return null;
    return { shapes: out, ghosts: ghosts, first: first };
  }

  function show(btn, key, fn, arg, touches) {
    const st = stamp();
    if (!same(st, cacheStamp)) { cache.clear(); cacheStamp = st; slow = false; }
    if (!cache.has(key)) {
      if (slow || (fn === 'combine' && DT.selected().filter(DT.isClosed).length > MAX_COMBINE)) return;
      const t0 = performance.now();
      cache.set(key, simulate(fn, arg, touches));
      if (performance.now() - t0 > SLOW) slow = true;
    }
    const r = cache.get(key);
    cur = r ? { btn: btn, key: key, shapes: r.shapes, ghosts: r.ghosts, first: r.first, stamp: st } : null;
    DT.requestRender();
  }
  function clear() {
    clearTimeout(waitT); waitBtn = null;
    if (!cur) return;
    cur = null;
    DT.requestRender();
  }
  function usable(btn) { return !btn.disabled && btn.matches(':hover') && btn.offsetParent !== null; }

  DT.preview = {
    // btn shows the result of RAW[fn](arg) while the mouse rests on it. Round 79: fn may be the command itself (a function
    // that finds its objects through DT.selected() when it runs); arg is then its key (a different result, a different
    // key), touches(s) optional: the shapes it may change when they are not only the selected ones.
    attach: function (btn, fn, arg, touches) {
      const key = typeof fn === 'function' ? 'own:' + arg : fn + ':' + arg;
      if (typeof fn === 'function') arg = undefined;
      btn.addEventListener('mouseenter', function () {
        clearTimeout(waitT);
        if (btn.disabled || DT.previewing) return;
        waitBtn = btn;
        waitT = setTimeout(function () { if (waitBtn === btn && usable(btn)) { waitBtn = null; show(btn, key, fn, arg, touches); } }, cur ? SWITCH : REST);
      });
      btn.addEventListener('mouseleave', function (e) {
        if (waitBtn === btn) { clearTimeout(waitT); waitBtn = null; }
        if (!cur) return;
        const to = e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('button');
        if (to && to.dataset.preview) return; // on to the next option: this one stays until that one shows (no flicker)
        clear(); // round 79: also when the mouse only crossed this option on its way off (the shown one belongs to the one before)
      });
      btn.dataset.preview = key;
    },
    // what render.js draws instead of the drawing, or null (the preview dropped when it no longer fits)
    list: function () {
      if (!cur) return null;
      if (!same(stamp(), cur.stamp) || !usable(cur.btn)) { cur = null; return null; }
      return cur;
    },
    active: function () { return !!cur; },
    simulate: simulate, // for tests: what a command would give, without changing anything
    clear: clear,
    FAINT: FAINT
  };
  // anything else the user does ends it first (a click on the option itself runs the real command right after)
  window.addEventListener('pointerdown', clear, true);
  window.addEventListener('keydown', clear, true);
  window.addEventListener('blur', clear);
  document.addEventListener('visibilitychange', clear);
})();
