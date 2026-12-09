'use strict';
/*
 * ui-tips.js - tooltips in the app's own design (round 83): one shared system for the tip of every control.
 *
 * The text stays where it always was: index.html writes title="…", the scripts set el.title = …. This file keeps it in the
 * attribute data-title instead (HTMLElement.title reads and writes that from now on; a title attribute that appears anyway,
 * from HTML put in by a script, is moved at once), so the browser never shows its own tip. DT.tips shows ours:
 * - the tip of the nearest element under the mouse that has a text, as the browser did;
 * - after DELAY ms of rest on it; while a tip is visible (or was hidden less than WARM ms ago by leaving), the next
 *   control shows its tip at once, like the hover panels;
 * - hidden at once on leaving, a mouse button, a key, the wheel, and when a hover panel, click menu, right-click menu or
 *   the colour picker opens (ui-popups.js, colorpick.js: DT.tips.hide()); that control then shows none until the mouse
 *   leaves it;
 * - a button with a hover panel (round 83b, his wish: they get a tip too) always waits the full delay, so its tip never
 *   flashes before the panel; its own panel opening (after 0.15 s) does not end it;
 * - none for touch, none while a mouse button is held (dragging on the canvas, a slider, a selection frame);
 * - below the control, centred on it; above when there is no room below or below would cover an open menu or panel;
 *   a panel button: below or above it, else just past its panel, never over it (round 100); a control inside an open menu or panel: beside
 *   that panel, level with the control, on the side with room (round 100); never over the left toolbar: its buttons' tips
 *   right of it, level with the button, every other tip that would reach over it moved right of it (round 137); none when nothing is free; always inside the
 *   window; on whole screen pixels, its width a multiple of 4 px
 *   (docs/design/guidelines.md, "Tooltips");
 * - the control's keyboard shortcut as key caps after the text: help.js DT.help.keysFor(el), from the list of the Keyboard
 *   shortcuts window (its rows name the controls they belong to), never a second list.
 */
(function () {
  const DT = window.DT;
  const DELAY = 500, WARM = 300, GAP = 4, EDGE = 4;

  // ---------- the text: title -> data-title ----------
  const native = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'title');
  Object.defineProperty(HTMLElement.prototype, 'title', {
    configurable: true, enumerable: native.enumerable,
    get: function () { const t = this.getAttribute('data-title'); return t != null ? t : native.get.call(this); },
    set: function (v) { this.setAttribute('data-title', String(v)); if (this.hasAttribute('title')) this.removeAttribute('title'); }
  });
  function moveTitle(el) {
    if (!el.hasAttribute || !el.hasAttribute('title')) return;
    el.setAttribute('data-title', el.getAttribute('title'));
    el.removeAttribute('title');
  }
  document.querySelectorAll('[title]').forEach(moveTitle);
  new MutationObserver(function (list) {
    for (const m of list) {
      if (m.type === 'attributes') { moveTitle(m.target); continue; }
      for (const n of m.addedNodes) if (n.nodeType === 1) { moveTitle(n); n.querySelectorAll('[title]').forEach(moveTitle); }
    }
  }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['title'] });

  // ---------- the tip ----------
  const tip = document.createElement('div');
  tip.id = 'tip'; tip.setAttribute('role', 'tooltip');
  document.body.appendChild(tip);

  let cur = null;      // the control under the mouse that has a tip
  let shown = false, timer = 0;
  let warmTill = 0;    // until then the next control shows its tip without the delay
  let done = null;     // the control whose tip a click, key or menu ended: none again until the mouse leaves it
  let rest = null;     // where the mouse rests (moving starts the delay again)
  const PANEL = new WeakMap(); // button -> its hover panel (ui-popups.js hoverPanel): its tip always waits, so it never flashes before the panel

  function ctlOf(t) {
    const c = t && t.closest ? t.closest('[data-title]') : null;
    return c && c.getAttribute('data-title') ? c : null; // an empty text hides the tips around it, as the browser's did
  }
  // end: a click, key or menu (the control shows none until left, the next one waits again); else leaving (the next one
  // shows at once). keep: the button whose own hover panel opens: its tip waits on (round 83b)
  function hide(end, keep) {
    if (keep && cur === keep) { if (shown) { tip.classList.remove('show'); shown = false; } return; }
    clearTimeout(timer); timer = 0;
    if (shown) { tip.classList.remove('show'); shown = false; if (!end) warmTill = performance.now() + WARM; }
    if (end) { warmTill = 0; done = cur; }
  }
  function visible(c) { return c.isConnected && c.getClientRects().length > 0; }
  // would the tip at x, y cover an open menu or panel (other than the one the control c is in; c null: any)?
  function covers(x, y, w, h, c) {
    for (const p of document.querySelectorAll('.pop.open')) {
      if ((c && p.contains(c)) || !p.getClientRects().length) continue;
      const r = DT.motion.rect(p);
      if (x < r.right && x + w > r.left && y < r.bottom && y + h > r.top) return true;
    }
    return false;
  }
  function fill(text, keys) {
    tip.textContent = '';
    const t = document.createElement('span');
    t.className = 'tTxt'; t.textContent = text;
    tip.appendChild(t);
    if (!keys) return;
    const k = document.createElement('span');
    k.className = 'tKeys';
    keys.split(' + ').forEach(function (key, i) {
      if (i) { const p = document.createElement('span'); p.className = 'tPlus'; p.textContent = '+'; k.appendChild(p); }
      const b = document.createElement('kbd'); b.textContent = key; k.appendChild(b);
    });
    tip.appendChild(k);
  }
  // now: at once, without the fade (round 87: the next control while a tip is visible, like the hover panels)
  function show(now) {
    clearTimeout(timer); timer = 0;
    const c = cur;
    if (!c || done === c || !visible(c)) return;
    const text = c.getAttribute('data-title');
    if (!text) return;
    fill(text, DT.help && DT.help.keysFor ? DT.help.keysFor(c) : '');
    const host = c.closest('dialog[open]') || document.body; // a modal dialog lies above everything else: the tip goes into it
    if (tip.parentNode !== host) host.appendChild(tip);
    tip.style.width = ''; tip.style.left = '0px'; tip.style.top = '0px';
    tip.classList.toggle('now', now === true);
    tip.classList.add('show');
    const d = window.devicePixelRatio || 1, px = function (v) { return Math.round(v * d) / d; };
    const w = Math.ceil(tip.getBoundingClientRect().width / 4 - 0.001) * 4; // whole screen pixels at 100 / 125 / 150 %
    tip.style.width = w + 'px';
    const h = tip.offsetHeight, r = DT.motion.rect(c), W = window.innerWidth, H = window.innerHeight;
    let x = px(Math.max(EDGE, Math.min(r.left + r.width / 2 - w / 2, W - EDGE - w)));
    if (x + w > W - EDGE) x = Math.floor((W - EDGE - w) * d) / d; // rounded, it still stays inside
    if (x < EDGE) x = Math.ceil(EDGE * d) / d;
    const below = px(r.bottom + GAP), above = px(r.top - GAP - h);
    // round 137 (his wish: "The tooltips should never cover the left toolbar"): a tip never lies over the left toolbar; one
    // that would starts 4 px right of it (clear), on whole screen pixels
    const bar = document.getElementById('toolbar'), T = bar && bar.getClientRects().length ? bar.getBoundingClientRect() : null;
    const clear = T ? Math.ceil((T.right + GAP) * d - 0.001) / d : 0;
    const onBar = function (xs, ys) { return !!T && xs < T.right && xs + w > T.left && ys < T.bottom && ys + h > T.top; };
    const off = function (xs, ys) { return onBar(xs, ys) ? Math.max(xs, clear) : xs; };
    const fits = function (xs, ys) { return xs >= EDGE && xs + w <= W - EDGE && ys >= EDGE && ys + h <= H - EDGE && !covers(xs, ys, w, h, null) && !onBar(xs, ys); };
    const p = PANEL.get(c), q = p && p.classList.contains('open') ? DT.motion.rect(p) : null;
    const box = q ? null : c.closest('.pop.open');
    const pastTop = q ? px(q.top - GAP - h) : 0, pastBottom = q ? px(q.bottom + GAP) : 0;
    const past = q ? (r.top - pastTop - h <= pastBottom - r.bottom ? [pastTop, pastBottom] : [pastBottom, pastTop]) : [];
    let y;
    if (T && bar.contains(c)) {
      // round 137: a button of the left toolbar: its tip right of the toolbar, level with the button (his words: "they
      // should always stay right of the toolbar"); while its hover panel lies there, just past the panel's nearer edge
      // (his choice of round 100); none when nothing fits
      x = clear;
      y = [px(Math.max(EDGE, Math.min(H - EDGE - h, r.top + r.height / 2 - h / 2)))].concat(past).find(function (v) { return fits(x, v); });
      if (y === undefined) { tip.classList.remove('show'); return; }
    } else if (q) {
      // round 100 (his complaint: tips lay over the panels): a button whose own hover panel is open: below or above the
      // button, never beside or over its panel; where the panel reaches past the button (the left toolbar's start 8 px
      // above it; near the window's bottom they are pushed up), just past the panel's nearer edge (his choice); none
      // when nothing fits
      y = [below, above].concat(past).find(function (v) { return fits(off(x, v), v); });
      if (y === undefined) { tip.classList.remove('show'); return; }
      x = off(x, y);
    } else if (box) {
      // round 100: a control inside an open menu or panel: beside it, level with the control, on the side with room;
      // never over it or another open one; none when neither side has room
      const b = DT.motion.rect(box), yb = px(Math.max(EDGE, Math.min(H - EDGE - h, r.top + r.height / 2 - h / 2)));
      const side = [px(b.right + GAP), px(b.left - GAP - w)].find(function (xs) { return fits(xs, yb); });
      if (side === undefined) { tip.classList.remove('show'); return; }
      x = side; y = yb;
    } else {
      const xb = off(x, below), xa = off(x, above); // round 137: moved right of the left toolbar where it would cover it
      const roomB = below + h <= H - EDGE && xb + w <= W - EDGE, roomA = above >= EDGE && xa + w <= W - EDGE;
      const coverB = covers(xb, below, w, h, c), coverA = covers(xa, above, w, h, c);
      if (roomB && !coverB) { x = xb; y = below; }
      else if (roomA && !coverA) { x = xa; y = above; }
      else if (!coverB && !coverA) { y = px(Math.max(EDGE, Math.min(H - EDGE - h, H - r.bottom >= r.top ? below : above))); x = off(x, y); } // a very long tip: the side with more room
      else { tip.classList.remove('show'); return; }
    }
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
    shown = true;
  }

  // ---------- the mouse, keys ----------
  document.addEventListener('pointerover', function (e) {
    if (e.pointerType === 'touch') { hide(false); cur = null; return; }
    const c = ctlOf(e.target);
    if (c === cur) return;
    hide(false);
    cur = c;
    if (done !== c) done = null;
    if (!c || e.buttons) return;
    rest = { x: e.clientX, y: e.clientY };
    if (performance.now() < warmTill && !PANEL.has(c)) show(true); else timer = setTimeout(show, DELAY);
  }, true);
  document.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    if (e.buttons) { if (shown || timer) hide(true); return; } // dragging
    if (shown) { if (!visible(cur)) { hide(false); cur = null; } return; } // its menu closed under the mouse
    if (!cur || done === cur) return;
    if (rest && Math.abs(e.clientX - rest.x) + Math.abs(e.clientY - rest.y) < 3) return;
    rest = { x: e.clientX, y: e.clientY };
    clearTimeout(timer); timer = setTimeout(show, DELAY); // the delay counts from where the mouse rests
  }, true);
  document.addEventListener('pointerout', function (e) { if (!e.relatedTarget) { hide(false); cur = null; } }, true); // out of the window
  document.addEventListener('pointerdown', function () { hide(true); }, true);
  window.addEventListener('keydown', function () { hide(true); }, true);
  window.addEventListener('wheel', function () { hide(true); }, { capture: true, passive: true });
  window.addEventListener('scroll', function () { hide(false); }, true);
  // (not on resize: headless Edge sends those by itself); round 145: the clicked control's tip comes back too (another
  // window took the focus, e.g. the presentation window opened by the click: its blue button's tip shows on the next rest)
  window.addEventListener('blur', function () { hide(false); cur = null; done = null; });

  DT.tips = {
    hide: function (keep) { hide(true, keep); }, // a hover panel or menu opens (keep: the button of that panel, round 83b)
    panel: function (btn, pop) { PANEL.set(btn, pop); }, // a button with a hover panel (ui-popups.js)
    state: function () { return { shown: shown, text: shown ? tip.textContent : '', pending: !!timer }; } // for tests
  };
})();
