'use strict';
// The small update package (docs/testing.md, "The desktop app"): the tool files (index.html, js, css, lib) as a plain zip
// without any program in it, and tool.json beside it with the version, the size and the SHA-512 of the zip.
// The release build packs it (node toolpack.js pack ...); the app checks and unpacks it (updater.js). Plain Node, no
// dependency: the zip is written and read here, deflated with zlib, every entry checked against its CRC-32.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const FOLDERS = ['index.html', 'js', 'css', 'lib']; // what the page loads (a new folder the page loads goes here too)
const FILE = function (v) { return 'Drafting-Tool-Files-' + v + '.zip'; };
const MANIFEST = 'tool.json';

const CRC = (function () {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c; }
  return t;
})();
function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function sha512(buf) { return crypto.createHash('sha512').update(buf).digest('hex'); }

// "1.0.10" > "1.0.9"; anything not x.y.z counts as 0.0.0
function cmp(a, b) {
  const p = function (v) { const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(String(v || '')); return m ? m.slice(1).map(Number) : [0, 0, 0]; };
  const x = p(a), y = p(b);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
  return 0;
}

function list(root) {
  const out = [];
  (function walk(rel) {
    const abs = path.join(root, rel);
    if (fs.statSync(abs).isDirectory()) fs.readdirSync(abs).sort().forEach(function (n) { walk(rel ? rel + '/' + n : n); });
    else out.push(rel);
  })('');
  return out;
}

// the zip of the given files under root ('/' in names, deflated, fixed date so the same files give the same zip)
function zip(root, names) {
  const parts = [], central = [];
  let off = 0;
  names.forEach(function (name) {
    const data = fs.readFileSync(path.join(root, name)), comp = zlib.deflateRawSync(data, { level: 9 });
    const n = Buffer.from(name, 'utf8'), crc = crc32(data);
    const h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(8, 8);
    h.writeUInt16LE(0, 10); h.writeUInt16LE(0x5A21, 12); // 2025-01-01
    h.writeUInt32LE(crc, 14); h.writeUInt32LE(comp.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(n.length, 26);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(8, 10);
    c.writeUInt16LE(0, 12); c.writeUInt16LE(0x5A21, 14);
    c.writeUInt32LE(crc, 16); c.writeUInt32LE(comp.length, 20); c.writeUInt32LE(data.length, 24); c.writeUInt16LE(n.length, 28);
    c.writeUInt32LE(off, 42);
    parts.push(h, n, comp); central.push(c, n);
    off += 30 + n.length + comp.length;
  });
  const cd = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(names.length, 8); end.writeUInt16LE(names.length, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  return Buffer.concat(parts.concat([cd, end]));
}

// unpacks a zip made by zip() into dest (which must not exist yet); throws on anything unexpected
function unzip(buf, dest) {
  const e = buf.length - 22;
  if (e < 0 || buf.readUInt32LE(e) !== 0x06054b50) throw new Error('not a tool package');
  const count = buf.readUInt16LE(e + 10);
  let p = buf.readUInt32LE(e + 16);
  fs.mkdirSync(dest, { recursive: false });
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('broken package directory');
    const method = buf.readUInt16LE(p + 10), crc = buf.readUInt32LE(p + 16), clen = buf.readUInt32LE(p + 20), size = buf.readUInt32LE(p + 24);
    const nlen = buf.readUInt16LE(p + 28), xlen = buf.readUInt16LE(p + 30), klen = buf.readUInt16LE(p + 32), at = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nlen);
    p += 46 + nlen + xlen + klen;
    // only plain relative paths inside the package
    if (!/^[A-Za-z0-9._@+-]+(\/[A-Za-z0-9._@+-]+)*$/.test(name) || name.split('/').some(function (s) { return s === '..' || s === '.'; })) {
      throw new Error('unexpected name in package: ' + name);
    }
    if (buf.readUInt32LE(at) !== 0x04034b50) throw new Error('broken package entry');
    const start = at + 30 + buf.readUInt16LE(at + 26) + buf.readUInt16LE(at + 28), raw = buf.subarray(start, start + clen);
    const data = method === 8 ? zlib.inflateRawSync(raw) : method === 0 ? raw : null;
    if (!data || data.length !== size || crc32(data) !== crc) throw new Error('damaged file in package: ' + name);
    const out = path.join(dest, name);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, data);
  }
  if (!fs.existsSync(path.join(dest, 'index.html'))) throw new Error('package without index.html');
}

// the release build: node toolpack.js pack <project folder> <out folder> <version> <installer version it needs>
function pack(root, outDir, version, shell) {
  const names = [];
  FOLDERS.forEach(function (f) { list(path.join(root, f)).forEach(function (n) { names.push(n ? f + '/' + n : f); }); });
  if (names.some(function (n) { return /\.(exe|dll|bat|cmd|ps1|msi|com|scr|vbs)$/i.test(n); })) throw new Error('a program file in the tool files');
  const buf = zip(root, names), file = FILE(version);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, file), buf);
  const m = { version: version, shell: shell, file: file, size: buf.length, sha512: sha512(buf), files: names.length };
  fs.writeFileSync(path.join(outDir, MANIFEST), JSON.stringify(m, null, 2) + '\n');
  return m;
}

if (require.main === module) {
  const a = process.argv.slice(2);
  if (a[0] !== 'pack' || a.length !== 5) { console.log('node toolpack.js pack <project folder> <out folder> <version> <installer version>'); process.exit(1); }
  const m = pack(path.resolve(a[1]), path.resolve(a[2]), a[3], a[4]);
  console.log(m.file + ': ' + m.files + ' files, ' + m.size + ' bytes, needs the app ' + m.shell);
}

module.exports = { pack: pack, unzip: unzip, sha512: sha512, cmp: cmp, FILE: FILE, MANIFEST: MANIFEST };
