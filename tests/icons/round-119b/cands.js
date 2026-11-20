// tests/icons/round-119b/cands.js (round 119b): the ways tried to make the rounded icons sharp at the even black level.
// Loaded into the real app by measure.js and shots.js (headless Edge): R119B.apply(name) turns the open app into the
// candidate (back to the app's own with R119B.apply('app')). The app itself holds only the one in use, APP (js/ui-icons-px.js
// ISOFT_TONE).
//
// The soft lines (class isoft) are drawn in the full icon colour; a filter maps how much of a pixel the line covers (its
// coverage, 0 .. 1) to how dark the pixel is drawn (0 .. 1 of the icon colour over the surface): the "tone curve". Round 119
// is the straight curve v = a (every pixel of a soft line one tone stronger, the faint edge pixels too); before round 119
// it was v = 0.85 a. A curve is given as points [coverage, darkness], straight between them.
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  // the curve as the 21 values of an feFuncA table (coverage 0, 0.05 .. 1)
  const table = (pts) => { const v = []; for (let i = 0; i <= 20; i++) { const a = i / 20; let k = 1; while (k < pts.length - 1 && pts[k][0] < a) k++; const p = pts[k - 1], q = pts[k]; v.push(+(p[1] + (q[1] - p[1]) * (a - p[0]) / (q[0] - p[0])).toFixed(4)); } return v; };
  // the page's candidates (sharpness.html numbers them in this order: PAGE), then the ways dropped (kept to measure them again)
  const STEEPER = [[0, 0], [0.3, 0.15], [0.7, 0.75], [1, 1]];
  const C = {
    before: { name: 'Before round 119: every line at 85 % of the icon colour (the rounded icons paler than the straight ones).', curve: 0.85 },
    r119: { name: 'Round 119 (in the app until now): the rounded lines at the full icon colour, their faint edge pixels stronger too.' },
    core: { name: 'Your idea: the faint edge pixels as before round 119, only the pixels that carry the line stronger.', light: [[0, 0], [0.4, 0.34], [0.8, 0.8], [1, 1]] },
    steep: { name: 'A steeper curve: the faint edge pixels fainter than before round 119 (70 %), the pixels that carry the line full.', light: [[0, 0], [0.3, 0.21], [0.75, 0.75], [1, 1]] },
    steeper: { name: 'Steeper still: the faint edge pixels at half, the pixels that carry the line full or a little stronger.', light: STEEPER },
    // the straights of the pipe and the hand on pixel centres (one pixel carries them, crisp) and the bends between them soft,
    // with the steeper curve capped at 0.85: a fully covered pixel of a soft line is as dark as a crisp line's
    geo: { name: 'As 5, and the straight walls of the pipe and the fingers of the hand moved onto whole pixels (crisp, like the rectangle).', light: [[0, 0], [0.3, 0.15], [0.7, 0.75], [0.85, 0.85], [1, 0.85]],
      geo: { pipe: [{ ao: 2.5, ai: 10.5, bo: 2.5, bi: 10.5 }, { ao: 3.5, ai: 13.5, bo: 3.5, bi: 13.5 }, { ao: 3.5, ai: 15.5, bo: 3.5, bi: 15.5 }],
        hand: [{ x0: 5.5, p: 3 }, { x0: 6.5, p: 4 }, { x0: 7.5, p: 5 }] } },
    apartLD: { name: 'Light and dark apart: in light mode the steepest curve (the faint edge pixels at a third), in dark mode round 119 unchanged.', light: [[0, 0], [0.3, 0.1], [0.65, 0.72], [1, 1]], dark: null },
    // dropped: knee (no sharper than 3), thin (pale: the peak fell to 0.68), steepest in both modes (as 7 in light, nothing
    // gained in dark)
    knee: { name: 'The edge pixels as before, the carrying pixels exactly as black as a straight line (never blacker).', light: [[0, 0], [0.45, 0.3825], [0.8, 0.85], [1, 0.85]] },
    thin: { name: 'A thinner rounded line (85 % of its width) at the full icon colour.', width: 0.85 },
    steepest: { name: 'Steepest in both modes: the faint edge pixels at a third.', light: [[0, 0], [0.3, 0.1], [0.65, 0.72], [1, 1]] }
  };
  const PAGE = ['before', 'r119', 'core', 'steep', 'steeper', 'geo', 'apartLD'], APP = 'steeper';
  function defs(id, pts) {
    let s = document.getElementById('r119bDefs');
    if (!s) { s = document.createElementNS(NS, 'svg'); s.id = 'r119bDefs'; s.setAttribute('width', '0'); s.setAttribute('height', '0'); s.setAttribute('aria-hidden', 'true'); s.style.position = 'absolute'; document.body.appendChild(s); }
    s.innerHTML += '<filter id="' + id + '" filterUnits="userSpaceOnUse" x="-50%" y="-50%" width="200%" height="200%" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncA type="table" tableValues="' + table(pts).join(' ') + '"/></feComponentTransfer></filter>';
  }
  function apply(name) {
    const c = C[name] || {}, root = document.documentElement.style;
    ['r119bDefs', 'r119bCss'].forEach((id) => { const e = document.getElementById(id); if (e) e.remove(); });
    if (c.curve != null) root.setProperty('--icon-curve', String(c.curve)); else root.removeProperty('--icon-curve');
    let css = '';
    const dark = c.dark === undefined ? c.light : c.dark;
    // (every candidate but 'app' replaces the app's own curve, css/menus.css: its own, or none = the straight line of round 119)
    if (name !== 'app') {
      if (c.light) defs('r119bL', c.light);
      if (dark) defs('r119bD', dark);
      css += ':root:not([data-theme="dark"]) svg .isoft { filter: ' + (c.light ? 'url(#r119bL)' : 'none') + '; }\n';
      css += ':root[data-theme="dark"] svg .isoft { filter: ' + (dark ? 'url(#r119bD)' : 'none') + '; }\n';
    }
    if (c.width) css += 'svg .isoft { stroke-width: var(--r119b-w); }\n';
    // a thinner soft line: each soft element's own width times the factor (set per element, as css cannot read the attribute)
    document.querySelectorAll('svg .isoft, svg.isoft').forEach((e) => {
      if (!c.width) { e.style.removeProperty('--r119b-w'); return; }
      const sw = parseFloat(getComputedStyle(e).strokeWidth) || 1; e.style.removeProperty('--r119b-w'); e.style.setProperty('--r119b-w', (sw * c.width).toFixed(3) + 'px');
    });
    // other drawing values for some icons: each drawing wrapped with its values per scaling, every svg of it drawn again
    const U = DT.uiShared, K = U.pxKit, orig = window.R119B.orig;
    Object.keys(orig).forEach((id) => { if (!(c.geo && c.geo[id])) { const o = {}; o[id] = orig[id]; U.pxAdd(o); delete orig[id]; } });
    if (c.geo) Object.keys(c.geo).forEach((id) => {
      const list = K.list(); if (!orig[id]) orig[id] = list[id];
      const fn = orig[id][0], vals = c.geo[id], o = {};
      o[id] = [function (d, p) { return fn(d, Object.assign({}, vals[K.lvl(d)], p || {})); }, orig[id][1]]; U.pxAdd(o);
    });
    document.querySelectorAll('svg[data-px]').forEach((g) => { if (g.closest('#r119bSheet')) return; U.drawPx(g, devicePixelRatio); });
    window.dispatchEvent(new Event('resize'));
    if (css) { const st = document.createElement('style'); st.id = 'r119bCss'; st.textContent = css; document.head.appendChild(st); }
    return name;
  }
  window.R119B = { C: C, PAGE: PAGE, APP: APP, apply: apply, table: table, orig: (window.R119B && window.R119B.orig) || {} };
})();
