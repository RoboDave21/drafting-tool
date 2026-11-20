// tests/icons/round-119b/table.js (round 119b): measure.js's numbers as tables (Markdown).
//
//   node tests/icons/round-119b/table.js <measure.json> [--ids hand,cloud,pipe] [--js pictures/numbers.js] > tables.md
//
// Per scaling and theme, per way tried: the crisp lines (peak, seen) and the soft lines of every icon together and of the
// icons named (peak, seen, halo): see measure.js for what the numbers mean. "seen / crisp" is how much wider a soft line
// reads than a crisp one (1.00: the same). With --js also the page's numbers (sharpness.html: window.NUM).
'use strict';
const fs = require('fs');
const J = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const IDS = arg('ids', 'hand,cloud,pipe,circle,callout,undo,magnet').split(',');
const n2 = (v) => (isNaN(v) ? '--' : v.toFixed(2));
function agg(list, keep) {
  let L = 0, S = 0, H = 0, P = 0, PL = 0;
  list.filter((e) => !e.whole && keep(e)).forEach((e) => { L += e.len; S += e.seen * e.len; H += e.halo * e.len; if (e.peak != null) { P += e.peak * e.len; PL += e.len; } });
  return { peak: P / PL, seen: S / L, halo: H / L };
}
const out = ['# Round 119b: how sharp and how black the soft icons look', '', 'peak: the darkest pixel along the line (share of the icon colour; the crisp lines are 0.85 by the rule).',
  'seen: how wide the line reads in px (the light the eye adds up across it). halo: the part of it in the faint edge pixels.', 'fog: the whole icon, the share of its seen ink that lies 0.75 px or more away from every line (feathering, and the faint edges of neighbouring lines adding up in the gaps).', '', 'Per icon: peak / seen / halo · fog.', ''];
for (const d of Object.keys(J)) for (const th of Object.keys(J[d])) {
  const R = J[d][th], C = Object.keys(R);
  out.push('## ' + Math.round(d * 100) + ' %, ' + th, '');
  out.push('| | ' + C.join(' | ') + ' |', '|---|' + C.map(() => '---|').join(''));
  const cr = C.map((c) => agg(R[c], (e) => !e.soft)), so = C.map((c) => agg(R[c], (e) => e.soft));
  out.push('| crisp lines: peak / seen | ' + cr.map((a) => n2(a.peak) + ' / ' + n2(a.seen)).join(' | ') + ' |');
  out.push('| **all soft lines: peak / seen / halo** | ' + so.map((a) => '**' + n2(a.peak) + ' / ' + n2(a.seen) + ' / ' + n2(a.halo) + '**').join(' | ') + ' |');
  const even = (c) => { const r = R[c].filter((e) => !e.whole && e.soft && e.peak).map((e) => e.p10 / e.peak).sort((x, y) => x - y); return r.length ? n2(r[Math.floor(r.length / 2)]) + ' / ' + n2(r[Math.floor(r.length * 0.1)]) : '--'; };
  out.push('| evenness along a soft line (its palest piece / its typical one: median / 10th percentile over the lines; low = stepped, pale spots) | ' + C.map(even).join(' | ') + ' |');
  out.push('| soft seen / crisp seen | ' + so.map((a, i) => n2(a.seen / cr[i].seen)).join(' | ') + ' |');
  const fog = (c, id) => { const w = R[c].filter((e) => e.whole && (!id || e.id === id)); return w.length ? w.reduce((s, e) => s + e.fog * e.ink, 0) / w.reduce((s, e) => s + e.ink, 0) : NaN; };
  if (R[C[0]].some((e) => e.whole)) out.push('| **fog, every icon** (share of the seen ink 0.75 px or more off every line) | ' + C.map((c) => '**' + n2(fog(c)) + '**').join(' | ') + ' |');
  IDS.forEach((id) => out.push('| ' + id + ' | ' + C.map((c) => { const a = agg(R[c], (e) => e.soft && e.id === id); return n2(a.peak) + ' / ' + n2(a.seen) + ' / ' + n2(a.halo) + (isNaN(fog(c, id)) ? '' : ' · fog ' + n2(fog(c, id))); }).join(' | ') + ' |'));
  out.push('');
}
process.stdout.write(out.join('\n') + '\n');
if (arg('js')) {
  const NUM = {};
  for (const d of Object.keys(J)) for (const th of Object.keys(J[d])) {
    const R = J[d][th], o = ((NUM[Math.round(d * 100)] = NUM[Math.round(d * 100)] || {})[th] = {});
    Object.keys(R).forEach((c) => { const cr = agg(R[c], (e) => !e.soft), so = agg(R[c], (e) => e.soft); o[c] = [cr.peak, cr.seen, so.peak, so.seen, so.halo].map((v) => +v.toFixed(2)); });
  }
  fs.writeFileSync(arg('js'), '// made by table.js from measure.json: per scaling, theme and way [crisp peak, crisp seen, soft peak, soft seen, soft halo]\nwindow.NUM = ' + JSON.stringify(NUM) + ';\n');
}
