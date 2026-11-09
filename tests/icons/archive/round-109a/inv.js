const fs = require('fs'), R = 'C:/Users/David Grbic/Coding/Programs/drafting-tool/js/';
global.window = global; global.DT = { uiShared: {} };
eval(fs.readFileSync(R + 'core-geom.js', 'utf8')); eval(fs.readFileSync(R + 'ui-icons.js', 'utf8'));
function kind(s) {
  const k = [];
  const paths = [...s.matchAll(/<path[^>]*d="([^"]+)"[^>]*>/g)];
  let curve = /<circle|<ellipse| rx="[1-9]/.test(s.replace(/<circle[^>]*fill="currentColor"[^>]*>/g, '')), slant = false;
  paths.forEach(m => { const d = m[1]; if (/[CcSsQqAa]/.test(d)) curve = true;
    // slanted: l/L with both deltas non-zero (rough)
    const t = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)/g); let c = '', x = 0, y = 0, i = 0;
    while (i < t.length) { if (/[a-zA-Z]/.test(t[i])) { c = t[i++]; if (/z/i.test(c)) continue; }
      const C = c.toUpperCase(), rel = c !== C;
      if (C === 'M' || C === 'L') { const X = +t[i++] + (rel ? x : 0), Y = +t[i++] + (rel ? y : 0); if (C === 'L' && X !== x && Y !== y) slant = true; x = X; y = Y; if (C === 'M') c = rel ? 'l' : 'L'; }
      else if (C === 'H') { x = +t[i++] + (rel ? x : 0); } else if (C === 'V') { y = +t[i++] + (rel ? y : 0); }
      else { const n = { C: 6, S: 4, Q: 4, T: 2, A: 7 }[C] || 1; const a = t.slice(i, i + n).map(Number); i += n; x = a[n - 2] + (rel ? x : 0); y = a[n - 1] + (rel ? y : 0); } }
  });
  if (curve) k.push('curve'); if (slant) k.push('slant'); if (!curve && !slant) k.push('straight');
  if (/fill="currentColor"[^>]*stroke="none"|<rect[^>]*width="[123](\.\d)?" height="[123](\.\d)?"[^>]*fill="currentColor"|r="1(\.\d+)?" fill/.test(s)) k.push('dots');
  if (/dasharray/.test(s)) k.push('dashes' + (/dasharray="[^"]*\.5/.test(s) ? '(1.5)' : ''));
  if (/itone|ifill/.test(s)) k.push('grey/white inside');
  if (/crispEdges/.test(s)) k.push('crispEdges');
  if (/filter=/.test(s)) k.push('blur');
  return k.join(', ');
}
console.log('ICON'); for (const n in U = DT.uiShared, DT.uiShared.ICON) {} 
for (const [n, s] of Object.entries(DT.uiShared.ICON)) console.log(n.padEnd(10), kind(s));
console.log('TOOL_ICON'); for (const [n, s] of Object.entries(DT.uiShared.TOOL_ICON)) console.log(n.padEnd(10), kind(s));
