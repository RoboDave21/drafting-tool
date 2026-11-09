
  // ---------- round 109b: E, pixel maps drawn by hand for 100 % ----------
  // Each map is one row of text per screen pixel at 100 %: '.' empty, 1 to 9 the share of the icon's colour (9 = full, 4 = 4/9).
  // Drawn in currentColor (the pink layer in --icon-pink), so the same map works light and dark. Rule: every line, straight or
  // curved, one fully dark pixel per step; a lighter neighbour only where the curve leans towards it; at the top / bottom /
  // left / right of a circle at most 3 dark pixels in a row, with lighter shoulders.
@@EMAP@@
  function mapSvg(m) { // a map (or { grey, pink }) as an svg of whole-pixel rectangles, one screen pixel each at 100 %
    const layers = Array.isArray(m) ? [[m, '']] : [[m.grey, ''], [m.pink, ' class="epink"']], N = layers[0][0].length;
    let body = '';
    layers.forEach(function (L) {
      L[0].forEach(function (row, y) {
        for (let x = 0; x < row.length;) {
          const c = row[x]; let n = 1;
          while (row[x + n] === c) n++;
          if (c !== '.') body += '<rect x="' + x + '" y="' + y + '" width="' + n + '" height="1"' + (c === '9' ? '' : ' fill-opacity="' + (+c / 9).toFixed(3) + '"') + L[1] + '/>';
          x += n;
        }
      });
    });
    return '<svg width="' + N + '" height="' + N + '" viewBox="0 0 ' + N + ' ' + N + '" fill="currentColor" stroke="none" shape-rendering="crispEdges">' + body + '</svg>';
  }
  const E_OK = pct === 100; // E is drawn for 100 %; at 125 / 150 % its cells show B
  document.getElementById('eScale').textContent = E_OK ? 'This screen is at 100 %: the E columns show E.' :
    'This screen is not at 100 %: E is drawn for 100 % only, so the E columns show B here. Look at E on your work PC.';
  const circleB = svg('<circle cx="10" cy="10" r="6.5"/>', 20, 20);
  const OP_B = opacityWith('soft15');
  const ROWS_E = [ // name, where, bar colour, B, the E variants [letter, words, map]
    { name: 'Pipe', note: 'toolbar', bg: 'bar', B: svg(plain(TOOL_ICON.pipe), 20, 20), E: [['E', 'pixel-tuned', EMAP.pipe]] },
    { name: 'Move view (hand)', note: 'toolbar', bg: 'bar', B: T20('pan'), E: [['E', 'pixel-tuned', EMAP.pan]] },
    { name: 'Undo', note: 'top bar', bg: 'btn', B: svg(ICON.undo, 18), E: [['E', 'pixel-tuned', EMAP.undo]] },
    { name: 'Rotate by reference', note: 'style bar, Modify', bg: 'btn', B: I16('rotref'), E: [['E', 'pixel-tuned', EMAP.rotref]] },
    { name: 'Circle', note: 'toolbar, no centre dot', bg: 'bar', B: circleB, E: [['E1', '14 px, centred', EMAP.circle1], ['E2', '13 px, ½ px off the middle', EMAP.circle2]] },
    { name: 'Oval', note: 'toolbar', bg: 'bar', B: T20('oval'), E: [['E1', '16 × 12, centred', EMAP.oval1], ['E2', '15 × 11, ½ px off the middle', EMAP.oval2]] },
    { name: 'Callout', note: 'toolbar', bg: 'bar', B: T20('call'), E: [['E', 'pixel-tuned', EMAP.call]] },
    { name: 'Snap point', note: 'toolbar (pink circle)', bg: 'bar', B: T20('snappt'), E: [['E1', 'circle 7 px', EMAP.snappt1], ['E2', 'circle 9 px', EMAP.snappt2]] },
    { name: 'Snap (magnet)', note: 'top bar', bg: 'btn', B: I16('snap'), E: [['E', 'pixel-tuned', EMAP.snap]] },
    { name: 'Cloud', note: 'toolbar', bg: 'bar', B: T20('cloud'), E: [['E1', 'dark dips, centred', EMAP.cloud1], ['E2', 'equal dips, ½ px left', EMAP.cloud2]] },
    { name: 'Opacity', note: 'Line / Fill fields', bg: 'field', small: true, B: OP_B, A: U.opacityIcon(d),
      E: [['E1', 'sharp dot, soft around', EMAP.op1], ['E2', 'the same, softer and rounder', EMAP.op2], ['E3', 'squares 2 px', EMAP.op3], ['E4', 'squares fading', EMAP.op4]] }
  ];
  ROWS_E.forEach(function (r) {
    const tr = el('tr'); tr.appendChild(nameCell(r));
    const cols = (r.A ? [['A', 'today', r.A]] : []).concat([['B', r.A ? 'soft (109a B)' : 'soft vector', r.B]]).concat(r.E.map(function (v) {
      return E_OK ? v.concat([mapSvg(v[2])]) : [v[0], 'shows B here', null, r.B];
    }));
    cols.forEach(function (v) {
      const td = el('td'); td.appendChild(head(v[0], v[1]));
      td.appendChild(sample(v.length > 3 ? v[3] : v[2], r.bg, r.small)); tr.appendChild(td);
    });
    document.getElementById('t0').appendChild(tr);
  });
  // the strips: the icons side by side at true size, as in the toolbar and the top bar
  const pick = function (name, k) { const r = ROWS_E.find(function (x) { return x.name === name; }); if (!E_OK || k === 'B') return r.B; return mapSvg((r.E[k === 'E2' && r.E[1] ? 1 : 0])[2]); };
  const STRIP_T = ['Line', 'Bent line', 'Pipe', 'Move view (hand)', 'Circle', 'Oval', 'Cloud', 'Callout', 'Snap point'], STRIP_B = ['Undo', 'Snap (magnet)', 'Rotate by reference'];
  ['B', 'E1', 'E2'].forEach(function (L) {
    const tr = el('tr'); tr.appendChild(el('td', 'name', '<b>' + L + '</b><span>' + (L === 'B' ? 'soft vector' : E_OK ? (L === 'E1' ? 'E, E1 where there are two' : 'E, E2 where there are two') : 'shows B (not 100 %)') + '</span>'));
    const cell = el('td');
    THEMES.forEach(function (th) {
      const s = el('div', 'strip ' + th), row = el('div', 'row'), row2 = el('div', 'row');
      STRIP_T.forEach(function (n) {
        const b = el('div', 'box bg-bar');
        b.innerHTML = n === 'Line' ? T20('line') : n === 'Bent line' ? T20('arc') : pick(n, L);
        row.appendChild(b);
      });
      STRIP_B.forEach(function (n) { const b = el('div', 'box bg-btn'); b.innerHTML = pick(n, L); row2.appendChild(b); });
      row2.style.marginLeft = '12px';
      s.appendChild(row); s.appendChild(row2); cell.appendChild(s);
    });
    tr.appendChild(cell);
    document.getElementById('t0row').appendChild(tr);
  });
