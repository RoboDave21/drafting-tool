// how Edge shades a soft 1 px line (the B look) at 100 %: alpha per pixel as digits
const { launch } = require('C:/Users/David Grbic/Coding/Programs/drafting-tool/tests/pixels/cdp.js');
const SV = { line: '<path d="M3.5 16.5l13-13"/>', chev: '<path d="M5.5 3.5l-3 3 3 3"/>', arc: '<path d="M3.5 16.5C3.5 8.5 8.5 3.5 16.5 3.5"/>' };
(async () => {
  const b = await launch(1, 9555, 400, 300);
  let r;
  try {
    await b.send('Page.navigate', { url: 'about:blank' });
    r = await b.evalJs('(async function(){ const svgs = ' + JSON.stringify(SV) + ', out = {};' +
      'for (const k in svgs) { const s = \'<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#000" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">\' + svgs[k] + \'</svg>\';' +
      'const img = new Image(); img.src = "data:image/svg+xml," + encodeURIComponent(s); await img.decode();' +
      'const c = document.createElement("canvas"); c.width = c.height = 20; const x = c.getContext("2d"); x.drawImage(img, 0, 0);' +
      'const d = x.getImageData(0, 0, 20, 20).data, rows = [];' +
      'for (let y = 0; y < 20; y++) { let q = ""; for (let i = 0; i < 20; i++) { const a = d[(y * 20 + i) * 4 + 3] / 255; q += a < 0.03 ? "." : String(Math.min(9, Math.round(a * 9))); } rows.push(q); }' +
      'out[k] = rows; } return out; })()');
  } finally { await b.close(); }
  for (const k in r) console.log(k + '\n' + r[k].join('\n') + '\n');
})();
