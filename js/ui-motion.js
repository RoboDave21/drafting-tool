'use strict';
/*
 * ui-motion.js - the shared motion system (round 87, his wish: subtle, uniform animations; docs/design/guidelines.md,
 * "Motion"). The timings are the tokens at the top of css/style.css (--motion-fast, --motion-base, --motion-ease,
 * --motion-rise); the fades of menus, panels, tooltips and dialogs and the colour changes of hover and press are pure CSS.
 * This file does the two things CSS cannot:
 * - the pill of a switch track (.seg) slides from the old choice to the new one, whatever changed it (a click, a key, a
 *   refresh after the selection changed): a ghost pill moves under the words while the real one is hidden, then the real
 *   one shows again, so the end state is exactly the still picture;
 * - DT.motion.still(fn) / rect(el): measuring a menu or panel while it rises gives its place at rest, so everything that
 *   is put on whole screen pixels (ui-pixels.js snapIcons, the panels beside the toolbar, submenus, the colour picker, the
 *   tips) lands where it always did.
 * Reduced motion (prefers-reduced-motion: reduce) turns everything off: the tokens are 0 ms and nothing slides.
 */
(function () {
  const DT = window.DT;
  const root = document.documentElement;
  const reduceQ = window.matchMedia('(prefers-reduced-motion: reduce)');

  // a token in ms ('fast' or 'base'); 0 with reduced motion
  function ms(name) {
    if (reduceQ.matches) return 0;
    const v = getComputedStyle(root).getPropertyValue('--motion-' + name).trim();
    return v.endsWith('ms') ? parseFloat(v) : v.endsWith('s') ? parseFloat(v) * 1000 : parseFloat(v) || 0;
  }
  function ease() { return getComputedStyle(root).getPropertyValue('--motion-ease').trim() || 'ease-out'; }

  // ---------- measuring at rest ----------
  // a menu or panel that is rising has a transform for --motion-base ms; while one does, fn runs with every transform of
  // the open menus switched off (an !important rule beats the animation), so it measures the place at rest. The opening
  // animation itself runs on undisturbed.
  function rising() {
    if (!document.getAnimations) return false;
    return document.getAnimations().some(function (a) { return a.animationName === 'dtIn' && a.playState === 'running'; });
  }
  function still(fn) {
    if (!rising()) return fn();
    root.classList.add('dtMeasure');
    try { return fn(); } finally { root.classList.remove('dtMeasure'); }
  }
  function rect(el) { return still(function () { return el.getBoundingClientRect(); }); }
  // a change that must not animate (light / dark: the whole interface at once, not the buttons a moment later)
  function pause(fn) {
    root.classList.add('dtNoMotion');
    try { return fn(); } finally { void document.body.offsetWidth; root.classList.remove('dtNoMotion'); }
  }

  // ---------- the sliding pill ----------
  function padBox(b) { // the option's pill: its padding box (the transparent border is the gap around it), in viewport px
    const r = b.getBoundingClientRect(), cs = getComputedStyle(b);
    const bl = parseFloat(cs.borderLeftWidth) || 0, br = parseFloat(cs.borderRightWidth) || 0, bt = parseFloat(cs.borderTopWidth) || 0, bb = parseFloat(cs.borderBottomWidth) || 0;
    return { l: r.left + bl, t: r.top + bt, w: r.width - bl - br, h: r.height - bt - bb, rad: Math.max(0, (parseFloat(cs.borderTopLeftRadius) || 0) - bl) };
  }
  function shown(e) { return e.isConnected && e.getClientRects().length > 0; }
  function opening(t) { // inside a menu that is just fading in: it appears with its pill in place, nothing slides
    const host = t.closest('.pop, dialog');
    return !!host && host.getAnimations().some(function (a) { return a.playState === 'running'; });
  }
  function done(t, g, to) {
    if (g.parentNode) g.remove();
    if (t.querySelector(':scope > .pillGhost')) return; // a newer slide goes on
    t.classList.add('still');
    t.classList.remove('slide');
    void getComputedStyle(to).backgroundColor; // the real pill back at once (no fade), then the colours may move again
    t.classList.remove('still');
  }
  function slide(t, from, to) {
    const old = t.querySelector(':scope > .pillGhost');
    let s = null;
    if (old) { // a slide still on its way: the new one starts where the ghost is now
      const r = old.getBoundingClientRect();
      s = { l: r.left, t: r.top, w: r.width, h: r.height };
      if (old.anim) old.anim.cancel();
      old.remove();
    }
    const dur = ms('base');
    if (!dur || !shown(t) || !shown(to) || opening(t) || (!s && !shown(from))) { if (old) done(t, old, to); return; }
    if (!s) s = padBox(from);
    const e = padBox(to);
    t.classList.add('slide');
    const g = document.createElement('div');
    g.className = 'pillGhost';
    g.style.borderRadius = e.rad + 'px';
    t.appendChild(g);
    // its containing block: the nearest positioned ancestor (the track itself once ui-pixels.js moved it, else its menu)
    const cb = g.offsetParent;
    let bx = 0, by = 0;
    if (cb && cb !== document.body) {
      const c = cb.getBoundingClientRect();
      bx = c.left + cb.clientLeft - cb.scrollLeft; by = c.top + cb.clientTop - cb.scrollTop;
    }
    const k = function (b) { return { left: b.l - bx + 'px', top: b.t - by + 'px', width: b.w + 'px', height: b.h + 'px' }; };
    Object.assign(g.style, k(e));
    g.anim = g.animate([k(s), k(e)], { duration: dur, easing: ease() });
    g.anim.onfinish = function () { done(t, g, to); };
  }
  // every class change of a switch option: the one that lost .active and the one that got it, per track
  new MutationObserver(function (recs) {
    if (reduceQ.matches) return;
    const first = new Map();
    for (const r of recs) {
      const b = r.target, p = b.parentElement;
      if (b.nodeName !== 'BUTTON' || !p || !p.classList.contains('seg') || first.has(b)) continue;
      first.set(b, r.oldValue || '');
    }
    if (!first.size) return;
    const moves = new Map();
    first.forEach(function (oldCls, b) {
      const was = /(^|\s)active(\s|$)/.test(oldCls), is = b.classList.contains('active');
      if (was === is || b.parentElement === null) return;
      const m = moves.get(b.parentElement) || {};
      m[is ? 'to' : 'from'] = b;
      moves.set(b.parentElement, m);
    });
    moves.forEach(function (m, t) { if (m.from && m.to && m.from.parentElement === t) slide(t, m.from, m.to); });
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });

  DT.motion = { ms: ms, still: still, rect: rect, pause: pause, reduced: function () { return reduceQ.matches; } };
})();
