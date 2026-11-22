// tests/icons/round-121/tones.js (round 121): the tones tried for the soft lines at 125 / 150 % (measure.js, shots.js).
// R119B.apply(name) turns the open app into the candidate (the name kept from round 119b's cands.js, so its measure.js
// works unchanged); 'app' is the app's own (js/ui-icons-px.js ISOFT_TONE.plain). A tone is given as points [coverage,
// darkness], straight between them; at 100 % nothing is replaced.
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const table = (pts) => { const v = []; for (let i = 0; i <= 20; i++) { const a = i / 20; let k = 1; while (k < pts.length - 1 && pts[k][0] < a) k++; const p = pts[k - 1], q = pts[k]; v.push(+(p[1] + (q[1] - p[1]) * (a - p[0]) / (q[0] - p[0])).toFixed(4)); } return v; };
  const C = {
    app: { name: 'In the app: in proportion, a little stronger, never darker than a crisp line.' },
    r119b: { name: 'Round 119b\'s curve (his pick at 100 %): the faint edge pixels at half.', tone: [[0, 0], [0.3, 0.15], [0.7, 0.75], [1, 1]] },
    lin85: { name: 'In proportion: every pixel 85 % of what the line covers (no curve).', tone: [[0, 0], [1, 0.85]] },
    knee8: { name: 'In proportion, slightly stronger, capped at the crisp tone.', tone: [[0, 0], [0.8, 0.85], [1, 0.85]] },
    knee7: { name: 'In proportion, stronger, capped at the crisp tone.', tone: [[0, 0], [0.7, 0.85], [1, 0.85]] },
    knee6: { name: 'In proportion, stronger still, capped at the crisp tone.', tone: [[0, 0], [0.6, 0.85], [1, 0.85]] }
  };
  function apply(name) {
    const c = C[name] || {};
    ['r121Defs', 'r121Css'].forEach((id) => { const e = document.getElementById(id); if (e) e.remove(); });
    if (c.tone) {
      const s = document.createElementNS(NS, 'svg'); s.id = 'r121Defs'; s.setAttribute('width', '0'); s.setAttribute('height', '0'); s.style.position = 'absolute';
      s.innerHTML = '<filter id="r121T" filterUnits="userSpaceOnUse" x="-50%" y="-50%" width="200%" height="200%" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncA type="table" tableValues="' + table(c.tone).join(' ') + '"/></feComponentTransfer></filter>';
      document.body.appendChild(s);
      const st = document.createElement('style'); st.id = 'r121Css'; st.textContent = ':root:not([data-px="100"]) svg .isoft { filter: url(#r121T) !important; }'; document.head.appendChild(st);
    }
    return name;
  }
  window.R119B = { C: C, PAGE: Object.keys(C), APP: 'app', apply: apply, table: table };
})();
