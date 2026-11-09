// the flat-run check: at the top / bottom / left / right of every circle in E, how many fully dark pixels in a row
const src = require('fs').readFileSync('emap.js', 'utf8'); const EMAP = eval('(function(){' + src + 'return EMAP;})()');
const CURVES = { circle1: null, circle2: null, oval1: null, oval2: null, call: [8, 3, 16, 11], snappt1: [10, 4, 16, 10], snappt2: [9, 3, 17, 11], rotref: [2, 2, 13, 13], undo: [10, 6, 13, 13], snap: [3, 9, 12, 12], pipe: null, pan: null, cloud1: null, cloud2: null };
for (const k in CURVES) {
  let M = EMAP[k]; if (M.pink) M = M.pink.map((r, y) => r.split('').map((c, x) => (x === 13 || y === 7) ? '.' : c).join(''));
  const box = CURVES[k] || [0, 0, M.length - 1, M.length - 1];
  const g = (x, y) => +M[y][x] >= (process.argv[2] ? +process.argv[2] : 9);
  let top = 1e9, bot = -1, lef = 1e9, rig = -1;
  for (let y = box[1]; y <= box[3]; y++) for (let x = box[0]; x <= box[2]; x++) if (g(x, y)) { top = Math.min(top, y); bot = Math.max(bot, y); lef = Math.min(lef, x); rig = Math.max(rig, x); }
  const run = (cells) => { let best = 0, c = 0; cells.forEach((v) => { c = v ? c + 1 : 0; best = Math.max(best, c); }); return best; };
  const R = (y) => run(Array.from({ length: box[2] - box[0] + 1 }, (_, i) => g(box[0] + i, y)));
  const C = (x) => run(Array.from({ length: box[3] - box[1] + 1 }, (_, i) => g(x, box[1] + i)));
  console.log(k.padEnd(8), 'top', R(top), 'bottom', R(bot), 'left', C(lef), 'right', C(rig));
}
