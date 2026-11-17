// tests/icons/round-119/measure-tones.js (round 119): how dark each line of every icon drawn by the icon rule comes out.
//
//   node tests/icons/round-119/measure-tones.js [--dpr 1,1.25,1.5] [--ids pipe,hand] [--json file]
//
// Every element of the drawing alone, black on transparent (tests/icons/set-k/measure.js): along its line, in pieces of
// 1 screen px, the darkest pixel (its "peak", 1 = a pixel fully inked). Per element: its tone class (isoft = a soft line,
// imark = a detail, none = a crisp line), the median peak of its straight pieces (S) and of its bends (B). A crisp line
// should show about 1; a soft one about 0.75 to 0.85 (docs/design/icons.md, "One black level").
'use strict';
const path = require('path');
process.env.DTROUND = process.env.DTROUND || 'C:/Users/David Grbic/AppData/Local/Temp/claude/drafting-tool-rounds/round-119';
const M = require('../set-k/measure.js');
const REPO = path.resolve(__dirname, '../../..');
const fileUrl = (p) => 'file:///' + p.split(path.sep).join('/').replace(/ /g, '%20');
const med = (a) => { if (!a.length) return NaN; const s = a.slice().sort((x, y) => x - y); return s[Math.floor((s.length - 1) / 2)]; };

async function measureDpr(dpr, ids) {
  const s = await M.session(dpr);
  try {
    await s.evalJs('(async function () { for (const f of ["ui-icons-px.js", "ui-icons-bars.js", "ui-icons-menus.js"]) await new Promise(function (r, j) { const e = document.createElement("script"); e.src = ' +
      JSON.stringify(fileUrl(path.join(REPO, 'js'))) + ' + "/" + f; e.onload = r; e.onerror = j; document.body.appendChild(e); }); return true; })()');
    const all = await s.evalJs('Object.keys(DT.uiShared.pxKit.list ? DT.uiShared.pxKit.list() : {})');
    const list = ids || all;
    const out = {};
    for (const id of list) {
      const svg = await s.evalJs('DT.uiShared.pxSvg(' + JSON.stringify(id) + ', null, ' + dpr + ')');
      // the class of each element (and its group's) in document order, as measure.js walks them
      const cls = await s.evalJs('(function () { const h = document.createElement("div"); h.innerHTML = ' + JSON.stringify(svg) + '; return Array.from(h.querySelectorAll("path,circle,ellipse,rect,line,polyline,polygon")).map(function (e) { let c = ""; for (let p = e; p && p.nodeName !== "svg"; p = p.parentNode) c += " " + (p.getAttribute("class") || ""); return c.trim(); }); })()');
      const r = await s.analyze(svg);
      let k = 0;
      out[id] = r.elements.map((el) => {
        const S = [], B = [];
        Object.keys(el.groups).forEach((g) => el.groups[g].forEach((x) => (g[0] === 'S' ? S : B).push(x.peak)));
        return { el: el.el, sw: el.sw, S: med(S), B: med(B), nS: S.length, nB: B.length, all: med(S.concat(B)) };
      });
      // the classes: measure.js lists only stroked elements; match them by walking the svg again
      const stroked = await s.evalJs('(function () { const h = document.getElementById("host"); h.innerHTML = ' + JSON.stringify(svg) + '; return Array.from(h.querySelectorAll("path,circle,ellipse,rect,line,polyline,polygon")).map(function (e) { const cs = getComputedStyle(e); return cs.stroke !== "none" && parseFloat(cs.strokeWidth) > 0; }); })()');
      const sc = cls.filter((c, i) => stroked[i]);
      out[id].forEach((e, i) => { e.cls = sc[i] || ''; });
      k++;
    }
    return out;
  } finally { await s.close(); }
}

async function main() {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
  const dprs = arg('dpr', '1,1.25,1.5').split(',').map(Number), ids = arg('ids') ? arg('ids').split(',') : null;
  const res = {};
  for (const d of dprs) res[d] = await measureDpr(d, ids);
  const p = (v) => (isNaN(v) ? ' --' : String(Math.round(v * 100)).padStart(3));
  const names = Object.keys(res[dprs[0]]);
  for (const id of names) {
    console.log('== ' + id);
    dprs.forEach((d) => {
      console.log('  ' + String(d * 100).padStart(3) + ' %  ' + res[d][id].map((e) => (e.cls ? e.cls.replace(/\s+/g, '.') : 'crisp') + ' ' + e.el.replace(/\..*/, '') + ' S' + p(e.S).trim() + '/B' + p(e.B).trim()).join(' | '));
    });
  }
  if (arg('json')) require('fs').writeFileSync(arg('json'), JSON.stringify(res, null, 1));
}
main().catch((e) => { console.error(e); process.exit(1); });
