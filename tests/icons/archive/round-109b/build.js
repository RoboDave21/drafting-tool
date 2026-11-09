// builds the E pixel maps (digits 0-9 = alpha n/9, '.' = 0) and prints them as JS for compare.html
'use strict';
function grid(N) { return Array.from({ length: N }, () => new Array(N).fill(0)); }
function put(M, x, y, v) { if (y >= 0 && y < M.length && x >= 0 && x < M.length) M[y][x] = Math.max(M[y][x], v); }
// a list of [x, y, v] in one quadrant, mirrored about the centre c2 / 2 (c2: twice the centre, in pixel-edge units)
function sym4(M, cx2, cy2, list) { list.forEach(([x, y, v]) => { const X = cx2 - 1 - x, Y = cy2 - 1 - y; put(M, x, y, v); put(M, X, y, v); put(M, x, Y, v); put(M, X, Y, v); }); }
function rows(M, ...s) { s.forEach(([y, str]) => { for (let x = 0; x < str.length; x++) if (str[x] !== '.') put(M, x, y, +str[x]); }); }
function hline(M, x0, x1, y, v) { for (let x = x0; x <= x1; x++) put(M, x, y, v || 9); }
function vline(M, x, y0, y1, v) { for (let y = y0; y <= y1; y++) put(M, x, y, v || 9); }
// a 45° stroke: each pixel with light pixels left and right, like the soft line ("393")
function diag(M, pts) { pts.forEach(([x, y]) => { put(M, x, y, 9); put(M, x - 1, y, 3); put(M, x + 1, y, 3); }); }
function out(M) { return M.map(r => r.map(v => v ? String(v) : '.').join('')); }
// odd circles on a pixel centre (cx, cy): the classic shapes with soft shoulders
function circle7(M, cx, cy) { sym4(M, 2 * cx + 1, 2 * cy + 1, [[cx - 1, cy - 3, 9], [cx, cy - 3, 9], [cx - 2, cy - 3, 2], [cx - 2, cy - 2, 9], [cx - 3, cy - 2, 2], [cx - 3, cy - 1, 9], [cx - 3, cy, 9]]); }
function circle9(M, cx, cy) { sym4(M, 2 * cx + 1, 2 * cy + 1, [[cx - 1, cy - 4, 9], [cx, cy - 4, 9], [cx - 2, cy - 4, 4], [cx - 2, cy - 3, 9], [cx - 3, cy - 3, 9], [cx - 3, cy - 2, 9], [cx - 4, cy - 2, 4], [cx - 4, cy - 1, 9], [cx - 4, cy, 9]]); }

const E = {};
// circle 14 px, centred (E1): flats of 2 dark pixels with soft shoulders
{ const M = grid(20); sym4(M, 20, 20, [[7, 3, 4], [8, 3, 6], [9, 3, 9], [5, 4, 3], [6, 5, 2], [6, 4, 9], [7, 4, 9], [8, 4, 4], [4, 5, 3], [5, 6, 2], [5, 5, 9], [4, 6, 9], [3, 7, 4], [4, 7, 9], [3, 8, 6], [4, 8, 4], [3, 9, 9]]); E.circle1 = out(M); }
// circle 13 px on a pixel centre (E2): flats of 3, half a pixel right and low of the middle
{ const M = grid(20); sym4(M, 21, 21, [[7, 4, 2], [8, 4, 7], [9, 4, 9], [10, 4, 9], [6, 5, 4], [7, 5, 9], [8, 5, 3], [5, 6, 4], [6, 6, 9], [4, 7, 2], [5, 7, 9], [4, 8, 7], [5, 8, 3], [4, 9, 9], [4, 10, 9]]); E.circle2 = out(M); }
// oval 16 x 12 centred (E1)
{ const M = grid(20); sym4(M, 20, 20, [[6, 4, 3], [7, 4, 5], [8, 4, 7], [9, 4, 9], [4, 5, 2], [5, 5, 9], [6, 5, 9], [7, 5, 4], [3, 6, 3], [4, 6, 9], [2, 7, 2], [3, 7, 9], [2, 8, 7], [3, 8, 3], [2, 9, 9]]); E.oval1 = out(M); }
// oval 15 x 11 on a pixel centre (E2)
{ const M = grid(20), cx = 10, cy = 10; sym4(M, 21, 21, [[cx - 3, cy - 5, 4], [cx - 2, cy - 5, 7], [cx - 1, cy - 5, 9], [cx, cy - 5, 9], [cx - 2, cy - 4, 2], [cx - 3, cy - 4, 9], [cx - 4, cy - 4, 9], [cx - 5, cy - 4, 9], [cx - 5, cy - 3, 4], [cx - 6, cy - 3, 9], [cx - 6, cy - 2, 9], [cx - 7, cy - 2, 4], [cx - 7, cy - 1, 9], [cx - 7, cy, 9]]); E.oval2 = out(M); }
// rotate by reference (16)
{ const M = grid(16); rows(M,
  [2, '.....479974.....'], [3, '....992..299....'], [4, '...93......39...'], [5, '..49........94..'], [6, '..72........27..'],
  [7, '..9....99....9..'], [8, '..9....99....9..'], [9, '............27..'], [10, '............94..'], [11, '.......393.39...'],
  [12, '......393299....'], [13, '......99974.....'], [14, '......393.......'], [15, '.......393......']); E.rotref = out(M); }
// undo (16)
{ const M = grid(16); rows(M,
  [3, '....393.........'], [4, '...393..........'], [5, '..393...........'], [6, '..9999999998....'], [7, '..393......39...'],
  [8, '...393......37..'], [9, '....393......9..'], [10, '.............9..'], [11, '............37..'], [12, '...........39...'],
  [13, '.......99998....']); E.undo = out(M); }
// snap, the magnet (16)
{ const M = grid(16); rows(M,
  [2, '...9999..9999...'], [3, '...9..9..9..9...'], [4, '...9..9..9..9...'], [5, '...9999..9999...'], [6, '...9..9..9..9...'],
  [7, '...9..9..9..9...'], [8, '...9..9..9..9...'], [9, '...82.3993.28...'], [10, '...29......92...'], [11, '.....93..39.....'],
  [12, '.....279972.....']); E.snap = out(M); }
// pipe (20)
{ const M = grid(20); rows(M,
  [2, '.........299999999..'], [3, '.......2994......9..'], [4, '......992........9..'], [5, '.....94..........9..'],
  [6, '....94....3999.9.99.'], [7, '...29....993.....9..'], [8, '...92...92.......9..'], [9, '..29...92........9..'],
  [10, '..94..39...2999999..'], [11, '..9...93..29........'], [12, '..9...9...9.........'], [13, '..9...9...9.........'],
  [14, '..9.......9.........'], [15, '..9...9...9.........'], [16, '..9.......9.........'], [17, '..999999999.........'],
  [18, '......9.............']); E.pipe = out(M); }
// move view, the hand (20)
{ const M = grid(20); rows(M,
  [2, '........3993........'], [3, '........9..9993.....'], [4, '.....3999..9..9.....'], [5, '.....9..9..9..9993..'],
  [6, '.....9..9..9..9..9..'], [7, '.....9..9..9..9..9..'], [8, '.....9..9..9..9..9..'], [9, '..3999..9..9..9..9..'],
  [10, '..9..9..9..9..9..9..'], [11, '..9..............9..'], [12, '...9.............9..'], [13, '....9............9..'],
  [14, '.....9..........47..'], [15, '......9.........9...'], [16, '.......92.....49....'], [17, '.......49999997.....']);
  diag(M, [[3, 12], [4, 13], [5, 14], [6, 15]]); E.pan = out(M); }
// callout (20): a 9 px circle on the pixel centre 12 / 7, the 1, the leader, the dot
{ const M = grid(20); circle9(M, 12, 7); vline(M, 12, 5, 9); put(M, 11, 6, 9); put(M, 9, 10, 9); diag(M, [[8, 11], [7, 12], [6, 13]]);
  for (let y = 14; y <= 16; y++) hline(M, 3, 5, y); E.call = out(M); }
// snap point (20): grey lines, a pink circle and cross (two layers); E1 circle 7 px, E2 circle 9 px
for (const k of [1, 2]) {
  const G = grid(20), P = grid(20);
  hline(G, 2, 7, 7); vline(G, 13, 13, 18);
  if (k === 1) circle7(P, 13, 7); else circle9(P, 13, 7);
  vline(P, 13, 2, 12); hline(P, 8, 18, 7);
  E['snappt' + k] = { grey: out(G), pink: out(P) };
}
// cloud (20): E1 symmetric (the middle dip 2 px), E2 every dip 1 px (half a pixel left of the middle)
{ const M = grid(20); rows(M, [4, '....99.99..99.99....'], [5, '...9..9..99..9..9...'], [6, '..9..............9..'], [7, '..9..............9..'], [8, '...9............9...'], [9, '..9..............9..']);
  for (let y = 10; y < 20; y++) M[y] = M[19 - y].slice(); E.cloud1 = out(M); }
{ const M = grid(20); rows(M, [4, '....99.99.99.99.....'], [5, '...9..9..9..9..9....'], [6, '..9.............9...'], [7, '..9.............9...'], [8, '...9...........9....'], [9, '..9.............9...']);
  for (let y = 10; y < 20; y++) M[y] = M[19 - y].slice(); E.cloud2 = out(M); }
// opacity: frame 13 (E1, E2) or 12 (E3, E4)
function frame(N) { const M = grid(N); hline(M, 2, N - 3, 0); hline(M, 2, N - 3, N - 1); vline(M, 0, 2, N - 3); vline(M, N - 1, 2, N - 3);
  sym4(M, N, N, [[1, 1, 9], [1, 0, 3], [0, 1, 3]]); return M; }
const STAIR = [[2, 0], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]];
for (const [k, arm, corner] of [['op1', 2, 0]]) { const M = frame(13);
  STAIR.forEach(([i, j]) => { const x = 3 + 3 * i, y = 3 + 3 * j; put(M, x, y, 9); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => put(M, x + a, y + b, arm)); if (corner) [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([a, b]) => put(M, x + a, y + b, corner)); });
  E[k] = out(M); }
// E2: his idea read for the whole icon: a 3 x 3 field of 2 px dots, the middle one sharp, the others soft around it
{ const M = frame(12); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const v = i === 1 && j === 1 ? 9 : 4, x = 2 + 3 * i, y = 2 + 3 * j;
  put(M, x, y, v); put(M, x + 1, y, v); put(M, x, y + 1, v); put(M, x + 1, y + 1, v); } E.op2 = out(M); }
for (const [k, tone] of [['op3', () => 9], ['op4', (i, j) => [5, 7, 9][Math.max(0, i + j - 2)]]]) { const M = frame(12);
  STAIR.forEach(([i, j]) => { const v = tone(i, j), x = 2 + 3 * i, y = 2 + 3 * j; put(M, x, y, v); put(M, x + 1, y, v); put(M, x, y + 1, v); put(M, x + 1, y + 1, v); });
  E[k] = out(M); }

const lit = (r) => "[\n" + r.map(x => "      '" + x + "'").join(',\n') + "\n    ]";
const txt = '  const EMAP = {\n' + Object.keys(E).map(k => { const v = E[k];
  return '    ' + k + ': ' + (Array.isArray(v) ? lit(v) : '{ grey: ' + lit(v.grey) + ', pink: ' + lit(v.pink) + ' }'); }).join(',\n') + '\n  };\n';
require('fs').writeFileSync(__dirname + '/emap.js', txt);
for (const k in E) { console.log(k); const v = E[k]; if (Array.isArray(v)) console.log(v.join('\n')); else { console.log(v.grey.map((r, i) => r + '   ' + v.pink[i]).join('\n')); } console.log(); }
