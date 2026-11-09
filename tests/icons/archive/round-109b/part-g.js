
  // ---------- round 109d: G, the second opinion's set ----------
  // G is drawn from the icon's own svg, rendered the ordinary way by the browser at every scaling (not redrawn per scaling
  // by ui-pixels.js: the svg is added afterwards with _hd set), one continuous outline of one width (uniform() above):
  // G1 1 px, G2 1.25 px, G3 1 px with every line a quarter pixel up and left of the pixel centre (filled dots stay).
  // Circle and oval: centreline radius 6 / 7 x 5 instead of 6.5 / 7.5 x 5.5. Pipe: the centre line one dashed path through
  // the bend. Cloud: the valleys half a pixel deeper. Opacity: Figma's measured icon and six larger round dots.
  const toEl = function (html) { const t = document.createElement('div'); t.innerHTML = html; return t.firstChild; };
  const PIPE_G = '<path d="M17.5 2.5H13.5A11 11 0 0 0 2.5 13.5V17.5H10.5V13.5A3 3 0 0 1 13.5 10.5H17.5Z"/>' +
    '<path d="M19 6.5H13.5A7 7 0 0 0 6.5 13.5V19" stroke-dasharray="2 1 1 1 12 1 1 1 2" stroke-linecap="butt"/>'; // 22 px long
  // the toolbar cloud with its valleys moved in by e and each bump half a pixel... deeper by e (the bump tops stay)
  function cloudDeep(e) {
    const s = { w: 15, h: 11, bump: 3 }, A = DT.cloudArcs(s), dep = DT.cloudDepth(s), iw = s.w / 2 - dep, ih = s.h / 2 - dep, c = 10;
    const mv = function (x, y) { return [x * (iw - e) / iw, y * (ih - e) / ih]; };
    let dd = '';
    A.forEach(function (a, i) {
      const p0 = mv(a.cx + a.r * Math.cos(a.a0), a.cy + a.r * Math.sin(a.a0)), p1 = mv(a.cx + a.r * Math.cos(a.a1), a.cy + a.r * Math.sin(a.a1));
      const ch = Math.hypot(a.r * Math.cos(a.a1) - a.r * Math.cos(a.a0), a.r * Math.sin(a.a1) - a.r * Math.sin(a.a0));
      const h = a.r - Math.sqrt(Math.max(0, a.r * a.r - ch * ch / 4)) + e, c2 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      const r = (c2 * c2 / 4 + h * h) / (2 * h), f = function (v) { return (c + v).toFixed(2); };
      if (!i) dd += 'M' + f(p0[0]) + ' ' + f(p0[1]);
      dd += 'A' + r.toFixed(2) + ' ' + r.toFixed(2) + ' 0 ' + (h > c2 / 2 ? 1 : 0) + ' 1 ' + f(p1[0]) + ' ' + f(p1[1]);
    });
    return '<path d="' + dd + 'z"/>';
  }
  // opacity like Figma's, as measured live: an 11 px frame (1 px, outer corner 2), ten round 1 px dots at 2 px pitch in a
  // 1 + 2 + 3 + 4 staircase, frame and dots one colour; drawn in CSS px, scaled by the browser
  function opacityFigmaExact() {
    let dots = '';
    for (let j = 0; j < 4; j++) for (let i = 0; i <= j; i++) dots += '<circle cx="' + (9.5 - 2 * i) + '" cy="' + (3.5 + 2 * j) + '" r=".5"/>';
    return '<svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor" stroke-width="1"><rect x="1.5" y="1.5" width="10" height="10" rx="1.5"/>' +
      '<g fill="currentColor" stroke="none">' + dots + '</g></svg>';
  }
  // six larger round dots (1 + 2 + 3), drawn in screen px: diameter 1.8 / 2.25 / 2.7, pitch 3 / 4 / 5, frame 12 / 15 / 18
  function opacitySix() {
    const k = d < 1.1 ? 0 : d < 1.4 ? 1 : 2, D = [1.8, 2.25, 2.7][k], p = [3, 4, 5][k], F = [12, 15, 18][k], S = 13 * d, m = F / 2;
    let dots = '';
    [[2, 0], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]].forEach(function (q) { dots += '<circle cx="' + (m + (q[0] - 1) * p) + '" cy="' + (m + (q[1] - 1) * p) + '" r="' + D / 2 + '"/>'; });
    return '<svg width="13" height="13" viewBox="0 0 ' + S + ' ' + S + '" fill="none" stroke="currentColor" stroke-width="1"><rect x=".5" y=".5" width="' + (F - 1) + '" height="' + (F - 1) + '" rx="' + 2 * d + '"/>' +
      '<g fill="currentColor" stroke="none">' + dots + '</g></svg>';
  }
  const G1 = ['G1', '1 px, one outline', 1, 0], G2 = ['G2', '1.25 px', 1.25, 0], G3 = ['G3', '1 px, ¼ px off centre', 1, -0.25];
  const gv = function (v, src, word) { return [v[0], word || v[1], src, v[2], v[3]]; };
  const ROWS_G = [
    { name: 'Pipe', note: 'toolbar', bg: 'bar', B: svg(plain(TOOL_ICON.pipe), 20, 20), G: [G1, G2, G3].map(function (v) { return gv(v, svg(PIPE_G, 20, 20)); }) },
    { name: 'Move view (hand)', note: 'toolbar', bg: 'bar', B: T20('pan'), G: [G1, G2, G3].map(function (v) { return gv(v, T20('pan')); }) },
    { name: 'Snap (magnet)', note: 'top bar', bg: 'btn', B: I16('snap'), G: [G1, G2, G3].map(function (v) { return gv(v, I16('snap')); }) },
    { name: 'Undo', note: 'top bar', bg: 'btn', B: svg(ICON.undo, 18), G: [G1, G2, G3].map(function (v) { return gv(v, svg(ICON.undo, 18)); }) },
    { name: 'Rotate by reference', note: 'style bar, Modify', bg: 'btn', B: I16('rotref'), G: [G1, G2, G3].map(function (v) { return gv(v, I16('rotref')); }) },
    { name: 'Circle', note: 'toolbar, no centre dot', bg: 'bar', B: circleB, G: [gv(G1, svg('<circle cx="10" cy="10" r="6"/>', 20, 20), 'radius 6, 1 px'),
      gv(G2, svg('<circle cx="10" cy="10" r="6"/>', 20, 20), 'radius 6, 1.25 px'), gv(G2, circleB, 'radius 6.5, 1.25 px').map(function (x, i) { return i ? x : 'G4'; })] },
    { name: 'Oval', note: 'toolbar', bg: 'bar', B: T20('oval'), G: [gv(G1, svg('<ellipse cx="10" cy="10" rx="7" ry="5"/>', 20, 20), '7 × 5, 1 px'),
      gv(G2, svg('<ellipse cx="10" cy="10" rx="7" ry="5"/>', 20, 20), '7 × 5, 1.25 px'), gv(G2, T20('oval'), 'as today, 1.25 px').map(function (x, i) { return i ? x : 'G4'; })] },
    { name: 'Callout', note: 'toolbar', bg: 'bar', B: T20('call'), G: [G1, G2, G3].map(function (v) { return gv(v, T20('call')); }) },
    { name: 'Snap point', note: 'toolbar', bg: 'bar', B: T20('snappt'), G: [G1, G2].map(function (v) { return gv(v, T20('snappt')); }) },
    { name: 'Cloud', note: 'toolbar', bg: 'bar', B: T20('cloud'), G: [gv(G1, svg(cloudDeep(0.5), 20, 20), 'valleys ½ px deeper, 1 px'), gv(G2, svg(cloudDeep(0.5), 20, 20), 'valleys ½ px deeper, 1.25 px')] }
  ];
  const laterG = [];
  function sameDiv() { return el('div', 'same', ''); }
  ROWS_G.forEach(function (r) {
    const tr = el('tr'); tr.appendChild(nameCell(r));
    const tdB = el('td'); tdB.appendChild(head('B', 'today, redrawn per scaling')); tdB.appendChild(sameDiv()); tdB.appendChild(sample(r.B, r.bg)); tr.appendChild(tdB);
    r.G.forEach(function (v) {
      const td = el('td'); td.appendChild(head(v[0], v[1])); td.appendChild(sameDiv()); const s = sample(null, r.bg); td.appendChild(s); tr.appendChild(td);
      laterG.push([s, v[2], v[3], v[4]]);
    });
    document.getElementById('tG').appendChild(tr);
  });
  (function () { // opacity
    const r = { name: 'Opacity', note: 'Line / Fill fields', bg: 'field' }, tr = el('tr'); tr.appendChild(nameCell(r));
    [['A', 'today', U.opacityIcon(d), true], ['P1', 'Figma\'s, as measured: 10 round dots', opacityFigmaExact()], ['P2', '6 larger round dots', opacitySix()]].forEach(function (v) {
      const td = el('td'); td.appendChild(head(v[0], v[1])); td.appendChild(sameDiv());
      const s = sample(v[3] ? v[2] : null, r.bg, true); td.appendChild(s); tr.appendChild(td);
      if (!v[3]) laterG.push([s, v[2], 0, 0, true]);
    });
    document.getElementById('tG').appendChild(tr);
  })();
  // the strips: the approved icons as they are in every row, the others in that row's letter (B where a row has no such letter)
  const STRIP_G = ['Line', 'Arrow', 'Bent line', 'Edit points', 'Freehand', 'Pipe', 'Move view (hand)', 'Circle', 'Oval', 'Cloud', 'Callout', 'Snap point'], STRIP_G2 = ['Undo', 'Snap (magnet)', 'Rotate by reference'];
  const REF_G = { 'Line': T20('line'), 'Arrow': T20('arrow'), 'Bent line': T20('arc'), 'Edit points': T20('node'), 'Freehand': svg(plainFree(TOOL_ICON.free), 20, 20) };
  const laterGS = [];
  ['B', 'G1', 'G2', 'G3'].forEach(function (L) {
    const tr = el('tr'); tr.appendChild(el('td', 'name', '<b>' + L + '</b><span>' + { B: 'today', G1: '1 px, one outline', G2: '1.25 px', G3: '1 px, ¼ px off centre' }[L] + '</span>'));
    const cell = el('td');
    THEMES.forEach(function (th) {
      const s = el('div', 'strip ' + th), row = el('div', 'row'), row2 = el('div', 'row');
      STRIP_G.forEach(function (n) { const b = el('div', 'box bg-bar'); row.appendChild(b); if (REF_G[n]) b.innerHTML = REF_G[n]; else laterGS.push([b, n, L]); });
      STRIP_G2.forEach(function (n) { const b = el('div', 'box bg-btn'); row2.appendChild(b); laterGS.push([b, n, L]); });
      row2.style.marginLeft = '12px';
      s.appendChild(row); s.appendChild(row2); cell.appendChild(s);
    });
    tr.appendChild(cell);
    document.getElementById('tGrow').appendChild(tr);
  });
  function makeG() {
    laterG.forEach(function (x) {
      x[0].querySelectorAll('.box').forEach(function (b) {
        const g = x[4] ? toEl(x[1]) : uniform(toEl(x[1]), x[2], x[3]);
        g._hd = d; b.appendChild(g);
      });
    });
    const rowsG = document.getElementById('tG').rows;
    laterGS.forEach(function (x) {
      const r = Array.prototype.find.call(rowsG, function (row) { return row.cells[0].querySelector('b').textContent === x[1]; });
      let td = Array.prototype.find.call(r.cells, function (c) { const h = c.querySelector('.vhead b'); return h && h.textContent === x[2]; }) || r.cells[1];
      const g = td.querySelector('.box svg').cloneNode(true);
      g.removeAttribute('style'); delete g.dataset.ax; delete g.dataset.ay; g._hd = d;
      x[0].appendChild(g);
    });
  }
