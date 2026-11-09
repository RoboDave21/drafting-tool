
  // ---------- round 109c: F, one weight for every line of an icon ----------
  // F is the soft drawing B (as ui-pixels.js drew it for this screen) with every stroked line of the icon, straight or
  // curved, given the same width w (screen px), and, where shift > 0, all lines moved shift px right and down, so no straight
  // line sits exactly on the pixel grid: then straight lines get the same soft edge as the curves (Figma's look). Filled dots
  // stay as they are. Works at every scaling.
  const F_VARIANTS = [['F1', '1.25 px, ¼ px off the grid', 1.25, 0.25], ['F2', '1.5 px, ¼ px off the grid', 1.5, 0.25], ['F3', '1.25 px on the grid', 1.25, 0]];
  function uniform(src, w, shift) {
    const g = src.cloneNode(true);
    g.removeAttribute('style'); delete g.dataset.ax; delete g.dataset.ay;
    const wrap = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    if (shift) wrap.setAttribute('transform', 'translate(' + shift + ' ' + shift + ')');
    Array.prototype.slice.call(g.querySelectorAll('path, circle, ellipse, rect, line, polyline, polygon')).forEach(function (e) {
      const st = e.getAttribute('stroke'), f = e.getAttribute('fill');
      if (st === 'none' || (f && f !== 'none' && !e.getAttribute('class'))) return; // a filled dot: as it is
      e.setAttribute('stroke-width', w); e.removeAttribute('shape-rendering');
      wrap.appendChild(e);
    });
    g.appendChild(wrap); g._hd = d;
    return g;
  }
  // the opacity icon like Figma's: a rounded square, a staircase of 1 + 2 + 3 + 4 small dots towards the lower right, for
  // this scaling in screen px (dots 1 px at 100 %, 2 px at 125 / 150 %), dots in the icon colour (alpha a)
  function opacityFigma(a) {
    const S = 13 * d, s = d < 1.2 ? 1 : 2;
    let best = null;
    for (let F = Math.floor(S + 0.01); F >= Math.floor(S) - 3; F--) for (let p = 2 * s; p <= 2 * s + 1; p++) {
      const free = F - 2 - (3 * p + s); if (free < 2 || free % 2) continue;
      const cost = (Math.floor(S) - F) + (p - 2 * s) * 0.5 + Math.abs(free / 2 - 2) * 0.3;
      if (!best || cost < best[0]) best = [cost, F, p, free / 2];
    }
    const F = best[1], p = best[2], m = best[3], at = function (k) { return 1 + m + k * p; };
    let dots = '';
    for (let j = 0; j < 4; j++) for (let i = 3 - j; i < 4; i++) dots += '<rect x="' + at(i) + '" y="' + at(j) + '" width="' + s + '" height="' + s + '"/>';
    return '<svg width="13" height="13" viewBox="0 0 ' + S + ' ' + S + '" fill="none" stroke="currentColor" stroke-width="1">' +
      '<rect x=".5" y=".5" width="' + (F - 1) + '" height="' + (F - 1) + '" rx="' + 2 * d + '"/><g fill="currentColor" fill-opacity="' + a + '" stroke="none">' + dots + '</g></svg>';
  }
  const ROWS_F = [
    { name: 'Pipe', note: 'toolbar', bg: 'bar', B: svg(plain(TOOL_ICON.pipe), 20, 20) },
    { name: 'Move view (hand)', note: 'toolbar', bg: 'bar', B: T20('pan') },
    { name: 'Undo', note: 'top bar', bg: 'btn', B: svg(ICON.undo, 18) },
    { name: 'Rotate by reference', note: 'style bar, Modify', bg: 'btn', B: I16('rotref') },
    { name: 'Circle', note: 'toolbar, no centre dot', bg: 'bar', B: circleB },
    { name: 'Oval', note: 'toolbar', bg: 'bar', B: T20('oval') },
    { name: 'Callout', note: 'toolbar', bg: 'bar', B: T20('call') },
    { name: 'Snap point', note: 'toolbar', bg: 'bar', B: T20('snappt') },
    { name: 'Snap (magnet)', note: 'top bar', bg: 'btn', B: I16('snap') },
    { name: 'Cloud', note: 'toolbar', bg: 'bar', B: T20('cloud') },
    { name: 'Freehand', note: 'toolbar (you liked B)', bg: 'bar', B: svg(plainFree(TOOL_ICON.free), 20, 20) },
    { name: 'Bent line', note: 'toolbar (you liked B)', bg: 'bar', B: T20('arc') }
  ];
  const laterF = []; // [strip set, the B row, w, shift], made once ui-pixels.js has drawn B
  ROWS_F.forEach(function (r) {
    const tr = el('tr'); tr.appendChild(nameCell(r));
    const tdB = el('td'); tdB.appendChild(head('B', 'soft (today\'s drawing)')); tdB.appendChild(sample(r.B, r.bg)); tr.appendChild(tdB);
    F_VARIANTS.forEach(function (v) {
      const td = el('td'); td.appendChild(head(v[0], v[1])); const s = sample(null, r.bg); td.appendChild(s); tr.appendChild(td);
      laterF.push([s, tr, v[2], v[3]]);
    });
    document.getElementById('tF').appendChild(tr);
  });
  (function () { // opacity
    const r = { name: 'Opacity', note: 'Line / Fill fields', bg: 'field' }, tr = el('tr'); tr.appendChild(nameCell(r));
    [['A', 'today', U.opacityIcon(d)], ['O1', 'like Figma: 1 + 2 + 3 + 4 dots', opacityFigma(1)], ['O2', 'the same, dots lighter', opacityFigma(0.6)]].forEach(function (v) {
      const td = el('td'); td.appendChild(head(v[0], v[1])); td.appendChild(sample(v[2], r.bg, true)); tr.appendChild(td);
    });
    document.getElementById('tF').appendChild(tr);
  })();
  // the strips: B and each F side by side (line and arrow have no curves: they stay as they are in every row)
  const STRIP_F = ['Line', 'Arrow', 'Bent line', 'Freehand', 'Pipe', 'Move view (hand)', 'Circle', 'Oval', 'Cloud', 'Callout', 'Snap point'], STRIP_F2 = ['Undo', 'Snap (magnet)', 'Rotate by reference'];
  const laterFS = [];
  [['B', 'soft (today)', 0, 0]].concat(F_VARIANTS).forEach(function (v) {
    const tr = el('tr'); tr.appendChild(el('td', 'name', '<b>' + v[0] + '</b><span>' + v[1] + '</span>'));
    const cell = el('td');
    THEMES.forEach(function (th) {
      const s = el('div', 'strip ' + th), row = el('div', 'row'), row2 = el('div', 'row');
      STRIP_F.forEach(function (n) {
        const b = el('div', 'box bg-bar'); row.appendChild(b);
        if (n === 'Line' || n === 'Arrow') b.innerHTML = T20(n === 'Line' ? 'line' : 'arrow'); else laterFS.push([b, n, v[2], v[3], th]);
      });
      STRIP_F2.forEach(function (n) { const b = el('div', 'box bg-btn'); row2.appendChild(b); laterFS.push([b, n, v[2], v[3], th]); });
      row2.style.marginLeft = '12px';
      s.appendChild(row); s.appendChild(row2); cell.appendChild(s);
    });
    tr.appendChild(cell);
    document.getElementById('tFrow').appendChild(tr);
  });
  function makeF() {
    laterF.forEach(function (x) {
      const src = x[1].cells[1].querySelector('.box svg');
      x[0].querySelectorAll('.box').forEach(function (b) { b.appendChild(uniform(src, x[2], x[3])); });
    });
    const rowsF = document.getElementById('tF').rows;
    laterFS.forEach(function (x) {
      const r = Array.prototype.find.call(rowsF, function (row) { return row.cells[0].querySelector('b').textContent === x[1]; });
      const src = r.cells[1].querySelector('.box svg');
      const g = x[2] ? uniform(src, x[2], x[3]) : src.cloneNode(true);
      g.removeAttribute('style'); delete g.dataset.ax; delete g.dataset.ay; g._hd = d;
      x[0].appendChild(g);
    });
  }
