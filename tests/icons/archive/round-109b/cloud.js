global.window = global; global.DT = {};
require('C:/Users/David Grbic/Coding/Programs/drafting-tool/js/core-geom.js');
const A = DT.cloudArcs({ w: 15, h: 11, bump: 3 }), c = 10;
const at = (a, t) => (c + a.cx + a.r * Math.cos(t)).toFixed(2) + ' ' + (c + a.cy + a.r * Math.sin(t)).toFixed(2);
const d = 'M' + at(A[0], A[0].a0) + A.map(a => 'A' + a.r.toFixed(2) + ' ' + a.r.toFixed(2) + ' 0 0 1 ' + at(a, a.a1)).join('') + 'z';
console.log(d); A.forEach(a => console.log((c + a.cx).toFixed(2), (c + a.cy).toFixed(2), a.r.toFixed(2)));
const g = require('./gen.js'); console.log(g.show(g.raster([d], 20)));
