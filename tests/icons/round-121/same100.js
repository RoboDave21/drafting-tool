// tests/icons/round-121/same100.js (round 121): proves that 100 % did not change. Compares, pixel by pixel, the screen
// images the pixel test writes at 100 % (s1-<theme>-<screen>.png: the bars, every menu, panel and dialog, light and dark)
// of a run before the change with those of a run after it.
//
//   DTOUT=<before folder> node tests/pixels/audit.js 1        (on the old version)
//   DTOUT=<after folder>  node tests/pixels/audit.js 1        (on the new one)
//   node tests/icons/round-121/same100.js <before folder> <after folder>
//
// Prints every image with differing pixels (how many, and the box they lie in) and the total; "0 pixels differ" is the proof.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
// a PNG (8 bit RGB or RGBA, as Edge writes them) as { W, H, D: RGBA bytes }
function png(file) {
  const b = fs.readFileSync(file); let i = 8, W, H, ch, idat = [];
  while (i < b.length) {
    const n = b.readUInt32BE(i), t = b.toString('ascii', i + 4, i + 8), d = b.slice(i + 8, i + 8 + n);
    if (t === 'IHDR') { W = d.readUInt32BE(0); H = d.readUInt32BE(4); if (d[8] !== 8 || (d[9] !== 6 && d[9] !== 2)) throw new Error(file + ': not 8 bit RGB(A)'); ch = d[9] === 6 ? 4 : 3; }
    if (t === 'IDAT') idat.push(d);
    i += 12 + n;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat)), st = W * ch, out = Buffer.alloc(W * H * 4); let prev = Buffer.alloc(st);
  for (let y = 0; y < H; y++) {
    const f = raw[y * (st + 1)], line = Buffer.from(raw.slice(y * (st + 1) + 1, (y + 1) * (st + 1)));
    for (let x = 0; x < st; x++) {
      const a = x >= ch ? line[x - ch] : 0, up = prev[x], c = x >= ch ? prev[x - ch] : 0;
      let p = 0;
      if (f === 1) p = a; else if (f === 2) p = up; else if (f === 3) p = (a + up) >> 1;
      else if (f === 4) { const q = a + up - c, pa = Math.abs(q - a), pb = Math.abs(q - up), pc = Math.abs(q - c); p = pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      line[x] = (line[x] + p) & 255;
    }
    for (let x = 0; x < W; x++) { for (let k = 0; k < 3; k++) out[(y * W + x) * 4 + k] = line[x * ch + k]; out[(y * W + x) * 4 + 3] = ch === 4 ? line[x * ch + 3] : 255; }
    prev = line;
  }
  return { W, H, D: out };
}
module.exports = { png };
if (require.main === module) {
  const [A, B] = process.argv.slice(2).map((p) => path.resolve(p));
  const names = fs.readdirSync(A).filter((n) => /^s1-.*\.png$/.test(n)).sort();
  let total = 0, imgs = 0, missing = 0;
  for (const n of names) {
    if (!fs.existsSync(path.join(B, n))) { console.log('missing after:', n); missing++; continue; }
    const a = png(path.join(A, n)), b = png(path.join(B, n));
    if (a.W !== b.W || a.H !== b.H) { console.log(n + ': size differs', a.W + 'x' + a.H, b.W + 'x' + b.H); total++; continue; }
    let c = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let p = 0; p < a.W * a.H; p++) {
      const q = p * 4;
      if (a.D[q] !== b.D[q] || a.D[q + 1] !== b.D[q + 1] || a.D[q + 2] !== b.D[q + 2]) { c++; const x = p % a.W, y = (p - x) / a.W; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    }
    imgs++;
    if (c) { console.log(n + ': ' + c + ' pixels differ, in x ' + x0 + '..' + x1 + ', y ' + y0 + '..' + y1); total += c; }
  }
  console.log(imgs + ' screen images at 100 % compared (light and dark), ' + total + ' pixels differ' + (missing ? ', ' + missing + ' missing' : '') + '.');
}
