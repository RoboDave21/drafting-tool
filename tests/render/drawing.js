// tests/render/drawing.js: the synthetic test drawing of the render test (round 69). Not part of the app.
// run.js reads this file and runs it inside the page: (function (mmPerUnit, auto) { ... })(100). It builds one object of every
// kind the app has, with the public functions the tools use (DT.newId, DT.makePipe, DT.makeConv, DT.makeCall, DT.combine,
// DT.smoothPts, DT.addPicture, DT.commit), in the open (empty) drawing, and returns what it made.
// Coordinates are world units = mm on paper, so the layout is the same at 1:100 and 1:400; only the real-size things
// (pipes, conveyors, hatches) change with the scale. No plan and no file of David's: the picture is a canvas drawn here.
// Round 75: built as a drawing from before round 75 (its tool memories in mm on paper, Auto off), so 1:100 and 1:400 prove
// that objects without the Auto flags look exactly as before. auto (a scale, e.g. 500): afterwards every object that has a
// line width or a text height gets Auto (pipes and conveyors keep their own Auto width; their labels get Auto text) and the
// drawing its annotation scale; DT.commit sizes them (1.4 m text, 0.2 m lines in the plant at that scale). Round 89 removed
// the annotation scale: the drawing gets the Auto sizes in the plant that give the same mm on paper (1.4 m x mmPerUnit / auto,
// 0.2 m x mmPerUnit / auto: at 1:100 'as at 1:500' = 0.28 m and 0.04 m = 2.8 mm and 0.4 mm), so the reference stays the same.
(function (mmPerUnit, auto) {
  const doc = DT.doc;
  doc.mmPerUnit = mmPerUnit;
  doc.unit = 'm';
  if (DT.cleanToolStyles) doc.toolStyles = DT.cleanToolStyles(null); // the memories of a drawing from before (round 75)
  const add = function (s) { if (!s.id) s.id = DT.newId(); doc.shapes.push(s); return s; };
  const st = { stroke: '#111827', strokeWidth: 0.25, dash: 'solid', fill: 'none', fillOpacity: 1, textH: 1.4, textColor: '#111827',
    bold: false, italic: false, underline: false, sizeRules: 2 };
  const box = function (kind, x, y, w, h, more) {
    return add(Object.assign({ type: 'box', kind: kind, x: x, y: y, w: w, h: h, rot: 0, text: '', align: '', valign: '' }, st, more || {}));
  };
  const line = function (x1, y1, x2, y2, more) {
    return add(Object.assign({ type: 'line', x1: x1, y1: y1, x2: x2, y2: y2, stroke: st.stroke, strokeWidth: st.strokeWidth, dash: 'solid', sizeRules: 2 }, more || {}));
  };
  const hatch = function (key, more) { return Object.assign({ hatch: key }, DT.HATCH_STD, more || {}); };
  const shadow = function (kind, dist, color) { return { shadow: kind, shadowColor: color || DT.SHADOW_COLOR, shadowDist: dist || DT.SHADOW_DIST }; };

  // row A: every box form, with fills, hatches of every pattern, shadows of every kind, labels, mirrored and turned
  box('rect', 20, 20, 24, 16, Object.assign({ fill: '#3571e7', fillOpacity: 0.3, text: 'Tank' }, hatch('ansi31')));
  box('round', 50, 20, 24, 16, Object.assign({ radius: 4, fill: '#f59e0b', text: 'Pump', bold: true }, shadow('soft', 1)));
  box('ellipse', 80, 20, 18, 18, hatch('ansi33', { hatchAngle: 30, hatchColor: '#dc2626' })); // a circle
  box('ellipse', 110, 20, 26, 14, Object.assign({ dash: 'dash' }, hatch('ansi37', { hatchScale: 1.5, hatchOpacity: 0.5, hatchWidth: 0.1, hatchAuto: false }))); // an oval
  box('triangle', 140, 20, 20, 18, { flipY: true, fill: '#22c55e', fillOpacity: 0.5 }); // mirrored top-bottom
  box('rtriangle', 170, 20, 20, 18, { flipX: true, radius: 2 }); // mirrored left-right
  box('diamond', 200, 20, 22, 16, shadow('hard', 0.5, '#dc2626'));
  box('pentagon', 230, 20, 20, 20, { radius: 3, rot: 15, text: 'P1', italic: true }); // turned
  box('hexagon', 260, 20, 22, 20, Object.assign({ fill: '#fde68a' }, hatch('earth')));
  // row B: octagon, cloud, text blocks, a picture, a locked box, a turned box
  box('octagon', 20, 55, 22, 22, Object.assign(hatch('organic'), shadow('glow', 2)));
  box('cloud', 55, 55, 34, 22, { bump: 4, stroke: '#2563eb', strokeWidth: 0.5, text: 'Revision', underline: true });
  add(Object.assign({ type: 'text', x: 100, y: 55, rot: 0, text: 'Biogas plant\nLayout 2026', align: 'center' }, st,
    { textH: 2.5, bold: true, italic: true, underline: true, fill: '#fef3c7', strokeOpacity: 0.6 }));
  add(Object.assign({ type: 'text', x: 140, y: 55, rot: -30, text: 'Turned text', align: 'right' }, st, { textH: 2, stroke: 'none', textColor: '#7c3aed' }));
  const pic = document.createElement('canvas'); pic.width = 64; pic.height = 48; // a small synthetic picture (no file of his)
  const pc = pic.getContext('2d');
  const g = pc.createLinearGradient(0, 0, 64, 48); g.addColorStop(0, '#60a5fa'); g.addColorStop(1, '#fbbf24');
  pc.fillStyle = g; pc.fillRect(0, 0, 64, 48);
  pc.strokeStyle = '#111827'; pc.lineWidth = 2; pc.beginPath(); pc.moveTo(4, 44); pc.lineTo(32, 6); pc.lineTo(60, 44); pc.closePath(); pc.stroke();
  pc.fillStyle = '#fff'; pc.fillRect(26, 28, 12, 16);
  const img = DT.addPicture(pic.toDataURL('image/png'), 64, 48, { x: 180, y: 55, w: 30, h: 22.5 }, pic);
  img.opacity = 0.9; img.rot = 10; DT.sel = new Set();
  box('rect', 220, 55, 20, 14, { locked: true, dash: 'dot', strokeOpacity: 0.5, text: 'Locked' });
  box('rect', 255, 55, 20, 12, { rot: 30, strokeWidth: 0.7 });
  // row C: lines, arrows with every head, dashes, line opacity, a bent line, a polyline, a closed free shape, freehand lines
  line(20, 85, 50, 85);
  line(20, 90, 50, 90, { dash: 'dash', strokeWidth: 0.5 });
  line(20, 95, 50, 95, { dash: 'dot', strokeWidth: 1, strokeOpacity: 0.4 });
  line(60, 85, 95, 85, { arrowStart: true, arrowEnd: true, arrowType: 'filled' });
  line(60, 90, 95, 90, { arrowEnd: true, arrowType: 'open', strokeWidth: 0.35 });
  line(60, 95, 95, 95, { arrowStart: true, arrowEnd: true, arrowType: 'dot' });
  line(105, 85, 140, 95, { bend: 8, arrowEnd: true, arrowType: 'filled', stroke: '#2563eb' });
  const old = line(105, 98, 140, 98, { arrowEnd: true, arrowType: 'filled' }); delete old.sizeRules; // drawn before round 58: the old head rules
  add(Object.assign({ type: 'poly', closed: false, arrowStart: false, arrowEnd: true, arrowType: 'open', strokeWidth: 0.35, stroke: st.stroke, dash: 'solid', sizeRules: 2,
    contours: [[{ x: 150, y: 82 }, { x: 162, y: 95, i: [156, 95], o: [168, 95], smooth: true }, { x: 175, y: 82 }, { x: 185, y: 95 }]] }));
  add(Object.assign({ type: 'poly', closed: true, contours: [[{ x: 195, y: 82 }, { x: 215, y: 82 }, { x: 220, y: 95 }, { x: 200, y: 98 }]], text: 'Silo', align: '', valign: 'bottom' },
    st, { fill: '#bfdbfe' }, hatch('ansi31', { hatchScale: 2 })));
  const blob = [], wave = [];
  for (let i = 0; i < 80; i++) { const a = (i / 80) * Math.PI * 2, r = 8 + Math.sin(a * 5) * 1.5; blob.push([240 + Math.cos(a) * r, 90 + Math.sin(a) * r * 0.8]); }
  for (let i = 0; i <= 70; i++) wave.push([255 + i * 0.5, 90 + Math.sin(i / 6) * 6]);
  const free = function (raw, closed, smooth, more) {
    const s = Object.assign({ type: 'free', raw: raw, sample: 0.5, smooth: smooth, closed: closed, stroke: st.stroke, strokeWidth: st.strokeWidth, dash: 'solid', fill: 'none', fillOpacity: 1 }, more || {});
    s.pts = DT.smoothPts(raw, smooth, 0.5, closed);
    return add(s);
  };
  free(blob, true, 5, { fill: '#fecaca', fillOpacity: 0.6 });
  free(wave, false, 3, { strokeWidth: 0.5, stroke: '#16a34a' });
  // row D: dimensions with every head, pipes with bends and a label, conveyors, callouts
  const dim = function (x1, y1, x2, y2, more) {
    return add(Object.assign({ type: 'dim', x1: x1, y1: y1, x2: x2, y2: y2, offset: 0, text: '', decimals: null, arrowType: 'filled' }, st, more || {}));
  };
  dim(20, 118, 60, 118, { offset: -6 });
  dim(20, 128, 60, 128, { offset: 5, arrowType: 'open', text: '<> total', decimals: 2, fill: '#ffffff' });
  dim(70, 118, 100, 133, { offset: 4, arrowType: 'dot', textH: 2, bold: true });
  const od = dim(70, 138, 100, 138, { offset: -3 }); delete od.sizeRules; // the old dimension rules
  const pl = add(Object.assign({ type: 'poly', closed: false, stroke: st.stroke, strokeWidth: 0.25, dash: 'solid', sizeRules: 2,
    contours: [[{ x: 110, y: 115 }, { x: 130, y: 115 }, { x: 130, y: 130 }, { x: 155, y: 130 }]] }));
  const pipe = DT.makePipe(pl); // as "Make pipe" does: Auto line width
  pipe.pipe = DT.pipeSpec('DN250', '3D', true); DT.setPipeCorner(pipe, 1, '5D'); pipe.bold = true; DT.pipeSyncW(pipe);
  const pl2 = add(Object.assign({ type: 'poly', closed: false, stroke: '#1d4ed8', strokeWidth: 0.3, dash: 'solid', sizeRules: 2, contours: [[{ x: 110, y: 140 }, { x: 155, y: 140 }]] }));
  const pipe2 = DT.makePipe(pl2);
  pipe2.pipe = DT.pipeSpec('DN100', '2D', false); delete pipe2.autoW; pipe2.strokeWidth = 0.3; pipe2.fill = '#dbeafe'; pipe2.fillOpacity = 1; Object.assign(pipe2, hatch('ansi37'));
  const cst = DT.toolStyle('conv');
  const conv = function (x1, y1, x2, y2, c, text) { const s = DT.makeConv({ x: x1, y: y1 }, { x: x2, y: y2 }, cst); Object.assign(s.conv, c); s.text = text; s.sizeRules = 2; return add(s); };
  conv(165, 115, 205, 115, { kind: 'belt', view: 'plan', w: 800, arrows: 'one', motor: 'end', label: true }, 'Belt 1');
  conv(165, 128, 205, 128, { kind: 'belt', view: 'side', w: 800, arrows: 'both', motor: 'end', label: true }, 'Belt 2');
  conv(215, 115, 255, 115, { kind: 'screw', view: 'plan', w: 400, arrows: 'rev', motor: 'end', label: true }, 'Screw 1');
  conv(215, 128, 255, 128, { kind: 'screw', view: 'side', w: 400, h: 500, arrows: 'off', motor: 'start', label: false }, 'Screw 2');
  const call = function (x1, y1, x2, y2, kind, more) { const s = DT.makeCall({ x: x1, y: y1 }, { x: x2, y: y2 }, DT.toolStyle('call'), kind); s.textH = 1.8; s.sizeRules = 2; return add(Object.assign(s, more || {})); };
  call(265, 112, 280, 118, 'circle', { fill: '#fef9c3' });
  call(265, 125, 285, 125, 'line', {});
  call(265, 135, 285, 140, 'note', { text: 'Check the valve\nbefore the start', w: 30, arrowType: 'open', fill: '#ecfccb' });
  call(265, 148, 278, 156, 'circle', { arrowType: 'filled' }); // round 135: the numbers take the note's ends too
  call(288, 150, 304, 150, 'line', { arrowType: 'open' });
  // round 114: height marks, a section mark on its point and one dragged aside (the extension), a top view mark on its point
  // and one with a leader and a background; round 122: each with its form
  call(322, 112, 322, 112, 'hsec', { text: '+2.75', form: 'click' });
  call(350, 125, 330, 125, 'hsec', { text: '-1.20', bold: true, form: 'line' });
  call(322, 140, 322, 140, 'htop', { text: '±0.00', form: 'click' });
  call(325, 157, 335, 149, 'htop', { text: 'FOK +3.10', fill: '#fef9c3', form: 'line' });
  // row E: a group, a combined shape, two arrays, a snap point, construction lines
  box('rect', 25, 165, 14, 10, { group: 'gA', fill: '#e5e7eb' });
  box('ellipse', 45, 165, 10, 10, { group: 'gA' });
  line(25, 175, 45, 165, { group: 'gA', dash: 'dash' });
  const r1 = box('rect', 80, 165, 24, 16, Object.assign({ fill: '#c7d2fe' }, shadow('soft', 0.5)));
  const c1 = box('ellipse', 86, 168, 10, 10, {});
  DT.sel = new Set([r1.id, c1.id]); DT.combine('minus'); // a combined shape with a hole
  const path = DT.byId(Array.from(DT.sel)[0]); Object.assign(path, hatch('earth', { hatchScale: 1.5, hatchColor: '#92400e' })); DT.sel = new Set();
  const tri = { kind: 'rect', cols: 3, rows: 2, dx: 12, dy: 12, gap: false };
  for (let k = 0; k < 6; k++) { // a rectangular array as array.js lays it out (the original holds the settings)
    const s = box('triangle', 125 + (k % 3) * tri.dx, 160 + Math.floor(k / 3) * tri.dy, 8, 8, { group: 'gArr', arr: k, fill: '#fdba74', fillOpacity: 0.8 });
    if (k === 0) s.array = tri;
  }
  const pol = { kind: 'polar', count: 6, fill: 360, cx: 185, cy: 170, turn: true };
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2, s = box('rect', 185 + Math.cos(a) * 10, 170 - Math.sin(a) * 10, 6, 3, { group: 'gPol', arr: k, rot: -k * 60, fill: '#99f6e4' });
    if (k === 0) s.array = pol;
  }
  add({ type: 'snap', x: 185, y: 170, group: 'gPol', arr: -1 }); // the centre snap point of the polar array (screen only)
  add({ type: 'snap', x: 220, y: 170, name: 'Inlet' });
  // round 81: a PDF page as an Object between two shapes (a small page made here with jsPDF, no file of his): the red box
  // below it is covered by its white page, the blue box above it shows
  box('rect', 247, 166, 14, 10, { fill: '#dc2626' });
  const jp = new window.jspdf.jsPDF({ unit: 'mm', format: [24, 16], orientation: 'landscape', compress: true });
  jp.setFillColor(0, 160, 0); jp.rect(2, 2, 9, 6, 'F');
  jp.setLineWidth(0.2); jp.circle(17, 7, 4); jp.line(2, 13, 22, 13);
  const u8 = new Uint8Array(jp.output('arraybuffer'));
  let b64 = '';
  for (let i = 0; i < u8.length; i += 0x8000) b64 += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  const src = DT.addPlanSource({ kind: 'pdf', name: 'test.pdf', data: btoa(b64), page: 1, w: 24, h: 16 });
  add({ type: 'plan', role: 'object', src: src, x: 258, y: 170, w: 24, h: 16, rot: 0, crop: [0, 0, 1, 1], opacity: 1, lockAspect: true });
  box('rect', 268, 174, 12, 8, { fill: '#2563eb', fillOpacity: 0.8 });
  doc.xlines.push({ id: DT.newId(), x: 10, y: 10, dx: 1, dy: 0 }, { id: DT.newId(), x: 10, y: 10, dx: Math.SQRT1_2, dy: Math.SQRT1_2 }); // never exported
  doc.grid = { show: true, size: 1000 };
  doc.origin = { x: 10, y: 190 };
  if (auto) { // round 75: every object in Auto; round 89: the drawing's Auto sizes in the plant (were the annotation scale)
    doc.autoText = 1400 * mmPerUnit / auto; doc.autoLine = 200 * mmPerUnit / auto;
    for (const s of doc.shapes) {
      if (s.strokeWidth != null && DT.accepts(s, 'autoW') && !s.pipe && s.type !== 'conv') s.autoW = true;
      if (s.textH != null && DT.accepts(s, 'textAuto')) s.textAuto = true;
    }
  }
  DT.commit();
  DT.fit();
  const types = {};
  for (const s of doc.shapes) { const t = s.pipe ? 'pipe' : s.type === 'box' ? 'box:' + s.kind : s.type === 'conv' ? 'conv:' + s.conv.kind + ':' + s.conv.view : s.type === 'call' ? 'call:' + s.kind : s.type; types[t] = (types[t] || 0) + 1; }
  return { shapes: doc.shapes.length, xlines: doc.xlines.length, types: types };
})
