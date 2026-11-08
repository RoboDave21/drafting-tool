'use strict';
/*
 * ui-panels.js - the hover panels next to the left toolbar (round 49 rules, hoverPanel in ui-popups.js): freehand,
 * dimension, cloud, arrowheads, circle or oval, the Rectangle and polygon forms, pipes (with the pipe table window),
 * conveyors, callouts, construction lines; panelTool.
 */
(function () {
  const DT = window.DT, U = DT.uiShared;
  // from the ui files before this one
  const $ = U.$, ICON = U.ICON, TOOL_ICON = U.TOOL_ICON, addBtn = U.addBtn, apply = U.apply, cloudIcon = U.cloudIcon,
    hoverPanel = U.hoverPanel, mark = U.mark, rowOff = U.rowOff, setVal = U.setVal, stepper = U.stepper, svg = U.svg,
    typed = U.typed;
  // from the ui files after this one, looked up when called
  function openDialog() { return U.openDialog.apply(this, arguments); }

  // Hover panels of the left toolbar in one step (round 29, his report: after picking a bump size he still had to click the
  // cloud tool before he could draw). Picking an option with no matching object selected also takes the tool, so the next
  // click or drag on the canvas draws with it. With matching objects selected the option changes them and the tool stays
  // (Select), so several options can be tried on the same object; the next ones get the option as well.
  // Round 84: a hover panel beside its toolbar button, inside the window (4 px from its edges), its top 8 px above the
  // button's. Called at the END of each refresh…Pop, after its notes and texts are filled in: placed first, a note filled in
  // afterwards made the panel a line taller than measured, so a panel low in the toolbar (Dimension, Helpers) reached below
  // the window. grid: an element put on whole screen pixels (the pipe and conveyor size grids, round 43e).
  function placeSide(pop, btn, grid) {
    const r = btn.getBoundingClientRect(), left = r.right + 10, top = Math.max(4, Math.min(r.top - 8, window.innerHeight - pop.offsetHeight - 4));
    pop.style.left = left + 'px'; pop.style.top = top + 'px';
    if (!grid) return;
    const k = window.devicePixelRatio || 1, g = DT.motion.rect(grid), px = g.left, py = g.top;
    pop.style.left = left + Math.round(px * k) / k - px + 'px';
    pop.style.top = top + Math.round(py * k) / k - py + 'px';
  }
  function panelTool(tool, matching) {
    if (!matching && DT.tool !== tool) DT.setTool(tool);
  }

  // ---------- freehand options: a small panel next to the freehand tool ----------
  // It shows only while the mouse rests on the tool button or on the panel itself (the user found a
  // panel that stays open distracting). With a freehand line selected it shows and changes that line.
  const freePop = $('freePop'), freeBtn = document.querySelector('#toolbar [data-tool=free]');
  let freeHover = false;
  hoverPanel(freeBtn, freePop, function (on) { freeHover = on; refreshFreePop(); }); // round 49: one at a time

  // example stroke with mouse shake, drawn as it was drawn (grey) and smoothed (dark)
  const SAMPLE = (function () {
    const pts = [];
    let seed = 7;
    for (let i = 0; i <= 90; i++) {
      seed = (seed * 16807) % 2147483647;
      pts.push([5 + i * 1.55, 22 + Math.sin(i / 11) * 11 + (seed / 2147483647 - 0.5) * 5]);
    }
    return pts;
  })();
  function drawSmoothPreview(strength) {
    const c = $('smoothPreview'), cx = c.getContext('2d'), dpr = window.devicePixelRatio || 1;
    if (c.width !== 150 * dpr) { c.width = 150 * dpr; c.height = 44 * dpr; }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, 150, 44);
    const line = function (pts, color, w) {
      cx.beginPath();
      pts.forEach(function (p, i) { if (i) cx.lineTo(p[0], p[1]); else cx.moveTo(p[0], p[1]); });
      cx.strokeStyle = color; cx.lineWidth = w; cx.lineJoin = cx.lineCap = 'round'; cx.stroke();
    };
    line(SAMPLE, '#d1d5db', 1.2);
    line(DT.smoothPts(SAMPLE, strength, 1.5, false), '#111827', 1.8);
  }
  function refreshFreePop() {
    const selFree = DT.selected().filter(function (x) { return x.type === 'free'; });
    const show = freeHover;
    freePop.classList.toggle('open', show);
    if (!show) return;
    const v = selFree.length ? selFree[0].smooth || 0 : DT.toolStyle('free').smooth;
    setVal($('smoothIn'), v);
    $('smoothVal').textContent = v;
    drawSmoothPreview(v);
    placeSide(freePop, freeBtn); // round 84: placed after its content is filled in
  }
  $('smoothIn').oninput = function () {
    const v = parseFloat(this.value);
    $('smoothVal').textContent = v;
    drawSmoothPreview(v);
    panelTool('free', freeSel());
    apply({ smooth: v }, false);
  };
  $('smoothIn').onchange = function () { panelTool('free', freeSel()); apply({ smooth: parseFloat(this.value) }); this.blur(); };
  function freeSel() { return DT.selected().some(function (x) { return x.type === 'free'; }); }

  // ---------- dimension options: decimal places, in a panel next to the dimension tool ----------
  // Like the freehand panel: shows while the mouse rests on the tool button or the panel; with
  // dimensions selected it shows and changes them, otherwise it sets the next dimensions.
  const dimPop = $('dimPop'), dimBtn = document.querySelector('#toolbar [data-tool=dim]');
  let dimHover = false;
  hoverPanel(dimBtn, dimPop, function (on) { dimHover = on; refreshDimPop(); });
  [['auto', 'Auto', 'As many places as needed (at most 3 in m, 2 in cm, 1 in mm)'], ['0', '0', 'No decimal places'],
    ['1', '1', 'One decimal place'], ['2', '2', 'Two decimal places'], ['3', '3', 'Three decimal places']].forEach(function (d) {
    addBtn($('decBtns'), d[1], d[2], d[0], function () {
      panelTool('dim', DT.selected().some(function (x) { return x.type === 'dim'; }));
      apply({ decimals: d[0] === 'auto' ? null : +d[0] });
    });
  });
  // round 66: the dimensions' arrowheads, the same three as the Arrow tool's and the callout notes'
  [['filled', 'Filled', 'A filled triangle', '<path d="M1.5 8.5h9"/><path d="M14.5 8.5L9.5 6v5z" fill="currentColor"/>'],
    ['open', 'Open', 'An open V, like a hand-drawn arrow', '<path d="M1.5 8.5h12.5M10.5 5l3.5 3.5-3.5 3.5"/>'],
    ['dot', 'Dot', 'A round dot on the end point', '<path d="M1.5 8.5h10"/><circle cx="12" cy="8.5" r="2.5" fill="currentColor"/>']].forEach(function (d) {
    addBtn($('dimHeadBtns'), svg(d[3], 22) + '<span>' + d[1] + '</span>', 'The arrowheads of the dimension: ' + d[2].toLowerCase(), d[0], function () {
      panelTool('dim', DT.selected().some(function (x) { return x.type === 'dim'; }));
      apply({ arrowType: d[0] });
    });
  });
  function refreshDimPop() {
    dimPop.classList.toggle('open', dimHover);
    if (!dimHover) return;
    const dims = DT.selected().filter(function (x) { return x.type === 'dim'; });
    const v = dims.length ? dims[0].decimals : DT.toolStyle('dim').decimals, auto = !(v >= 0 && v !== null);
    mark($('decBtns'), auto ? 'auto' : v);
    mark($('dimHeadBtns'), dims.length ? dims[0].arrowType || 'filled' : DT.toolStyle('dim').arrowType || 'filled');
    $('decVal').textContent = auto ? 'auto' : v;
    $('decExample').textContent = (dims.length ? 'Selected: ' : 'Example: ') +
      DT.fmt(dims.length ? DT.dimGeom(dims[0]).len : 12345.678 / DT.doc.mmPerUnit, true, auto ? null : v);
    placeSide(dimPop, dimBtn); // round 84: placed after its content is filled in
  }
  // ---------- revision cloud: size of the bumps, in a panel next to the cloud tool (round 18) ----------
  // Like the dimension panel: shows while the mouse rests on the tool button or the panel; with clouds
  // selected it changes them, otherwise it sets the next clouds. Size in mm on paper, like line widths.
  const cloudPop = $('cloudPop'), cloudBtn = document.querySelector('#toolbar [data-tool=cloud]');
  let cloudHover = false;
  hoverPanel(cloudBtn, cloudPop, function (on) { cloudHover = on; refreshCloudPop(); });
  [['Small', 'Small bumps'], ['Medium', 'Medium bumps'], ['Large', 'Large bumps']].forEach(function (d, i) {
    const b = DT.BUMPS[i];
    addBtn($('bumpBtns'), svg(cloudIcon(14, 10, [2.2, 3.3, 5.4][i]), 22) + '<span>' + d[0] + '</span>', d[1] + ' (' + b + ' mm on paper)', b, function () { panelTool('cloud', cloudsOf(DT.selected()).length); apply({ bump: b }); });
  });
  function cloudsOf(sel) { return sel.filter(function (x) { return x.type === 'box' && x.kind === 'cloud'; }); }
  function refreshCloudPop() {
    cloudPop.classList.toggle('open', cloudHover);
    if (!cloudHover) return;
    const cl = cloudsOf(DT.selected());
    mark($('bumpBtns'), cl.length ? cl[0].bump || DT.BUMP : DT.toolStyle('cloud').bump);
    $('bumpNote').textContent = cl.length ? 'Changes the selected cloud' + (cl.length > 1 ? 's' : '') : 'For the next clouds';
    placeSide(cloudPop, cloudBtn); // round 84: placed after its content is filled in
  }

  // ---------- arrowheads: filled, open or a dot, in a panel next to the arrow tool (round 27) ----------
  // Like the cloud panel: shows while the mouse rests on the tool button or the panel; with lines or polylines
  // selected it changes them (both ends get the same head), and it always becomes the head of the next arrows.
  // Whether a line has heads at all stays with Ends in the style bar. Dimensions keep their filled heads.
  const arrowPop = $('arrowPop'), arrowBtn = document.querySelector('#toolbar [data-tool=arrow]');
  let arrowHover = false;
  hoverPanel(arrowBtn, arrowPop, function (on) { arrowHover = on; refreshArrowPop(); });
  [['filled', 'Filled', 'A filled triangle', '<path d="M1.5 8.5h9"/><path d="M14.5 8.5L9.5 6v5z" fill="currentColor"/>'],
    ['open', 'Open', 'An open V, like a hand-drawn arrow', '<path d="M1.5 8.5h12.5M10.5 5l3.5 3.5-3.5 3.5"/>'],
    ['dot', 'Dot', 'A round dot on the end point', '<path d="M1.5 8.5h10"/><circle cx="12" cy="8.5" r="2.5" fill="currentColor"/>']].forEach(function (d) {
    addBtn($('headBtns'), svg(d[3], 22) + '<span>' + d[1] + '</span>', d[2], d[0], function () { panelTool('arrow', headLines(DT.selected()).length); apply({ arrowType: d[0] }); });
  });
  function headLines(sel) { return sel.filter(function (x) { return x.type === 'line' || (x.type === 'poly' && !x.closed && !x.pipe); }); }
  function refreshArrowPop() {
    arrowPop.classList.toggle('open', arrowHover);
    if (!arrowHover) return;
    const ls = headLines(DT.selected()), withHeads = ls.filter(function (x) { return x.arrowStart || x.arrowEnd; }), l = withHeads[0] || ls[0];
    mark($('headBtns'), l ? l.arrowType || 'filled' : DT.toolStyle('arrow').arrowType);
    $('headNote').textContent = withHeads.length ? 'Changes the selected arrow' + (withHeads.length > 1 ? 's' : '')
      : ls.length ? 'For the selected line' + (ls.length > 1 ? 's' : '') + ' (Ends in the bar shows the heads)' : 'For the next arrows';
    placeSide(arrowPop, arrowBtn); // round 84: placed after its content is filled in
  }

  // ---------- circle or oval: a panel next to the ellipse tool (round 30) ----------
  // Like the construction line panel: shows while the mouse rests on the tool button or the panel. Picking one takes the
  // tool; the button shows the one chosen last (kept in the drawing since round 77). Circle (C): from the centre, one size, the
  // diameter. Oval (O): corner to corner as before. Both make the same ellipse shape.
  const ellPop = $('ellipsePop'), ellBtn = document.querySelector('#toolbar [data-tool=ellipse]');
  let ellHover = false, ellShown = '';
  hoverPanel(ellBtn, ellPop, function (on) { ellHover = on; refreshEllPop(); });
  [['circle', 'Circle', 'From the centre: click the centre, then a point on the circle, or type the diameter'],
    ['oval', 'Oval', 'Corner to corner, any width and height; Shift for a circle']].forEach(function (k) {
    addBtn($('ellBtns'), svg(ICON[k[0]], 22) + '<span>' + k[1] + '</span>', k[2], k[0], function () { DT.setEllipseMode(k[0]); });
  });
  function refreshEllPop() {
    ellPop.classList.toggle('open', ellHover);
    if (!ellHover) return;
    mark($('ellBtns'), DT.ellipseMode);
    $('ellNote').textContent = DT.ellipseMode === 'circle' ? 'Click the centre, then the size (or type Ø)' : 'Click one corner, then the other';
    placeSide(ellPop, ellBtn); // round 84: placed after its content is filled in
  }
  // the toolbar button shows the way chosen last
  function showEllBtn() {
    if (ellShown === DT.ellipseMode) return;
    ellShown = DT.ellipseMode;
    ellBtn.innerHTML = svg(TOOL_ICON[ellShown], 20, 20);
    ellBtn.dataset.shows = ellShown; // round 83: its tip shows the key of the form it shows (help.js)
    ellBtn.title = ellShown === 'circle' ? 'Circle: click the centre, then the size. Oval (O): rest the mouse here' : 'Oval: corner to corner. Circle (C): rest the mouse here';
    if (ellHover) refreshEllPop();
  }
  showEllBtn();

  // ---------- the Rectangle and polygon buttons: their forms in a panel next to them (round 34) ----------
  // Like the Circle / Oval panel: shows while the mouse rests on the button or the panel; picking a form takes it as the tool.
  // The button shows the form chosen last (by the panel, R or Space), kept in the drawing since round 77.
  const SHAPE_PANELS = {
    rect: { pop: 'rectPop', btns: 'rectBtns', note: 'rectNote', items: [
      ['rect', 'Rectangle', 'Rectangle: corner to corner; Shift for a square'],
      ['round', 'Rounded', 'Rounded rectangle: corner to corner; Shift for a square. The radius: the R field or the dots in the corners']] },
    poly: { pop: 'polyPop', btns: 'polyBtns', note: 'polyNote', items: [
      ['triangle', 'Triangle', 'Triangle: corner to corner; Shift for equal sides. Rounded corners: the R field or the dots in the corners'],
      ['rtriangle', 'Right angle', 'Right-angled triangle: corner to corner; Shift for two equal sides. Rounded corners: the R field or the dots in the corners'],
      ['diamond', 'Diamond', 'Diamond: corner to corner; Shift for a square diamond. Rounded corners: the R field or the dots in the corners'],
      ['pentagon', 'Pentagon', 'Pentagon: corner to corner; Shift for equal sides. Rounded corners: the R field or the dots in the corners'],
      ['hexagon', 'Hexagon', 'Hexagon, flat at the top and bottom: corner to corner; Shift for equal sides. Rounded corners: the R field or the dots in the corners'],
      ['octagon', 'Octagon', 'Octagon: corner to corner; Shift for equal sides. Rounded corners: the R field or the dots in the corners']] }
  };
  const SHAPE_NAMES = { rect: 'Rectangle', round: 'Rounded rectangle', triangle: 'Triangle', rtriangle: 'Right-angled triangle', diamond: 'Diamond',
    pentagon: 'Pentagon', hexagon: 'Hexagon', octagon: 'Octagon' };
  // the form each button shows: kept in the drawing since round 77 (core.js DT.toolChoices().shapes; set by choosing a tool,
  // so quietly: choosing a tool changes nothing)
  const shapeChoice = {};
  for (const id in DT.SHAPE_GROUPS) Object.defineProperty(shapeChoice, id, { enumerable: true, get: function () { return DT.toolChoices().shapes[id]; } });
  const shapeShown = {};
  function shapeGroupOf(t) { for (const id in DT.SHAPE_GROUPS) if (DT.SHAPE_GROUPS[id].indexOf(t) >= 0) return id; return null; }
  for (const id in SHAPE_PANELS) {
    const P = SHAPE_PANELS[id];
    P.el = $(P.pop); P.btn = document.querySelector('#toolbar [data-tool=' + DT.SHAPE_GROUPS[id][0] + ']');
    P.hover = false;
    hoverPanel(P.btn, P.el, function (on) { P.hover = on; refreshShapePop(id); });
    P.items.forEach(function (k) { addBtn($(P.btns), svg(ICON[k[0]], 22) + '<span>' + k[1] + '</span>', k[2], k[0], function () { DT.setTool(k[0]); }); });
  }
  function refreshShapePop(id) {
    const P = SHAPE_PANELS[id];
    P.el.classList.toggle('open', P.hover);
    if (!P.hover) return;
    mark($(P.btns), shapeChoice[id]);
    $(P.note).textContent = 'Click one corner, then the other. Shift: ' + (id === 'rect' ? 'a square' : 'equal sides');
    placeSide(P.el, P.btn); // round 84: placed after its content is filled in
  }
  // the button shows the form chosen last
  function showShapeBtn(id) {
    const P = SHAPE_PANELS[id], t = shapeChoice[id];
    if (shapeShown[id] === t) return;
    shapeShown[id] = t;
    P.btn.dataset.tool = t;
    P.btn.innerHTML = svg(TOOL_ICON[t], 20, 20);
    P.btn.title = SHAPE_NAMES[t] + '. Rest the mouse here for ' + (id === 'rect' ? (t === 'rect' ? 'the rounded rectangle' : 'the rectangle (R)')
      : 'the other forms: triangle, right-angled triangle, diamond, pentagon, hexagon, octagon');
    if (P.hover) refreshShapePop(id);
  }
  // tools.js setTool: a form of one of these buttons becomes its choice
  DT.noteShapeChoice = function (t) {
    const id = shapeGroupOf(t);
    if (!id || shapeChoice[id] === t) return;
    DT.toolChoices().shapes[id] = t;
    showShapeBtn(id);
  };
  // the buttons show the open drawing's forms (round 77: refresh() calls it, so another tab shows its own)
  function showShapeBtns() { for (const id in SHAPE_PANELS) showShapeBtn(id); }
  showShapeBtns();

  // ---------- pipes: size, bends, label, in a panel next to the pipe tool (round 31) ----------
  // Like the cloud panel: shows while the mouse rests on the tool button or the panel. With pipes selected it changes them
  // (their corners stay where they are), otherwise it sets the next pipes (and takes the tool, round 29). Edit table… opens
  // the table window. The choice for the next pipes is kept in the drawing (round 77; DT.pipeStyle, core.js DT.toolChoices).
  const pipePop = $('pipePop'), pipeBtn = document.querySelector('#toolbar [data-tool=pipe]');
  let pipeHover = false, pipeBuilt = '';
  hoverPanel(pipeBtn, pipePop, function (on) { pipeHover = on; refreshPipePop(); });
  function selPipes() { return DT.selected().filter(DT.isPipe); }
  // a choice from the panel: the selected pipes change (one undo step), and it is the choice for the next pipes
  function pickPipe(patch) {
    const ps = selPipes();
    panelTool('pipe', ps.length);
    Object.assign(DT.pipeStyle, patch); // the open drawing's choice (round 77)
    const free = ps.filter(function (x) { return !x.locked; });
    for (const x of free) DT.setPipe(x, patch);
    if (ps.length && !free.length) DT.toast('The selected pipe is locked. Unlock it first (Lock).');
    if (free.length) DT.commit(); else DT.refresh();
  }
  const PIPE_AUTO_TIP = 'Auto width: the line width follows the pipe size and the drawing scale, so the walls always look in proportion (0.14 × the outside diameter on paper, at least 0.05 mm, at most 0.5 mm, in steps of 0.01 mm). A width chosen in the style bar turns it off; click here to turn it on again.';
  const dnShort = function (dn) { return /^DN\s*\d/i.test(dn) ? dn.replace(/^DN\s*/i, '') : dn; };
  function buildPipePop() { // again when the table changed
    const t = DT.pipeTable, sig = JSON.stringify(t);
    if (sig === pipeBuilt) return;
    pipeBuilt = sig;
    $('pipeDnBtns').innerHTML = ''; $('pipeBendBtns').innerHTML = ''; $('pipeMore').innerHTML = '';
    for (const r of t.rows) addBtn($('pipeDnBtns'), '', r.dn + ': outside Ø ' + DT.num(r.od) + ' mm', r.dn, function () { pickPipe({ dn: r.dn }); }).textContent = dnShort(r.dn);
    for (const b of t.bends) addBtn($('pipeBendBtns'), '<b></b><span></span>', '', b, function () { pickPipe({ bend: b }); });
    addBtn($('pipeMore'), 'Label', 'The size (for example DN250) written along the pipe, in the text style', 'label', function () {
      const ps = selPipes(), on = ps.length ? !ps[0].pipe.label : !DT.pipeStyle.label;
      pickPipe({ label: on });
    });
    // round 43d, his wish: Auto width here, not in the style bar (on for new pipes; a width chosen in the bar turns it off)
    addBtn($('pipeMore'), 'Auto width', PIPE_AUTO_TIP, 'autoW', function () {
      const ps = selPipes(), on = ps.length ? !ps[0].autoW : !DT.toolStyle('pipe').autoW;
      panelTool('pipe', ps.length);
      apply({ autoW: on });
    });
    addBtn($('pipeMore'), 'Edit table…', 'Outside diameters and bend radii: change them, add or remove sizes and bend types', 'table', function () { pipeTable(); });
  }
  function refreshPipePop() {
    pipePop.classList.toggle('open', pipeHover);
    if (!pipeHover) return;
    buildPipePop();
    const ps = selPipes(), P = ps.length ? ps[0].pipe : DT.newPipeSpec() || {}, row = DT.pipeRow(P.dn);
    mark($('pipeDnBtns'), P.dn);
    mark($('pipeBendBtns'), P.bend);
    $('pipeBendBtns').querySelectorAll('button').forEach(function (b) {
      const v = b.dataset.v, rr = v === P.bend && ps.length ? P.r : DT.pipeR(row || { od: P.od, r: {} }, v);
      b.querySelector('b').textContent = v;
      b.querySelector('span').textContent = 'R ' + DT.num(rr);
      b.title = v + ' bend of ' + P.dn + ': radius ' + DT.num(rr) + ' mm on the centre line';
    });
    $('pipeMore').querySelector('[data-v=label]').classList.toggle('active', !!P.label);
    $('pipeMore').querySelector('[data-v=autoW]').classList.toggle('active', ps.length ? !!ps[0].autoW : !!DT.toolStyle('pipe').autoW); // round 43d
    $('pipeOd').textContent = P.od ? (P.dn ? P.dn + ' · ' : '') + 'Ø ' + DT.num(P.od) + ' mm' : ''; // round 43e, his wish: the size in the heading too
    $('pipeNote').textContent = ps.length ? 'Changes the selected pipe' + (ps.length > 1 ? 's' : '') + '. Right-click a corner for another bend there.' : 'For the next pipes';
    // round 43e: the size grid on whole screen pixels (its cells are whole pixels too), so every number sits exactly in the
    // middle of its pill; round 84: placed after its content is filled in
    placeSide(pipePop, pipeBtn, $('pipeDnBtns').querySelector('button'));
  }
  // The table window: every size (name, outside Ø) with the radius of every bend type; sizes and bend types can be added,
  // renamed and removed. OK keeps it in the browser for the next pipes; Standard values brings back the table of the norms.
  function pipeTable() {
    let t = DT.clone(DT.pipeTable);
    const tbl = $('pipeTbl'), num = function (v) { return v > 0 ? DT.num(v) : ''; };
    const read = function (el) { const v = parseFloat(String(el.value).replace(',', '.')); return isFinite(v) && v > 0 ? v : null; };
    function draw() {
      tbl.innerHTML = '';
      const head = tbl.insertRow();
      head.innerHTML = '<th>Size</th><th>Outside Ø</th>';
      t.bends.forEach(function (b, j) {
        const th = document.createElement('th'), inp = document.createElement('input'), del = document.createElement('button');
        inp.type = 'text'; inp.value = b; inp.title = 'Name of the bend type';
        inp.onchange = function () {
          const v = inp.value.trim();
          if (!v || t.bends.some(function (x, k) { return k !== j && x === v; })) { inp.value = b; return DT.toast('Each bend type needs its own name.'); }
          for (const r of t.rows) { if (r.r[b] != null) { r.r[v] = r.r[b]; delete r.r[b]; } }
          t.bends[j] = v; draw();
        };
        del.type = 'button'; del.className = 'del'; del.textContent = '×'; del.title = 'Remove the bend type ' + b;
        del.onclick = function () { if (t.bends.length < 2) return DT.toast('At least one bend type is needed.'); t.bends.splice(j, 1); draw(); };
        th.appendChild(inp); th.appendChild(del); head.appendChild(th);
      });
      head.appendChild(document.createElement('th'));
      t.rows.forEach(function (r, i) {
        const tr = tbl.insertRow(), cell = function (el) { tr.insertCell().appendChild(el); return el; };
        const dn = document.createElement('input');
        dn.type = 'text'; dn.className = 'dn'; dn.value = r.dn; dn.title = 'Name of the size';
        dn.onchange = function () {
          const v = dn.value.trim();
          if (!v || t.rows.some(function (x, k) { return k !== i && x.dn === v; })) { dn.value = r.dn; return DT.toast('Each size needs its own name.'); }
          r.dn = v;
        };
        cell(dn);
        const od = document.createElement('input');
        od.type = 'text'; od.value = num(r.od); od.title = 'Outside diameter in mm';
        od.onchange = function () { const v = read(od); if (v) r.od = v; else od.value = num(r.od); };
        cell(od);
        for (const b of t.bends) {
          const e = document.createElement('input');
          e.type = 'text'; e.value = num(r.r[b]);
          e.title = 'Radius of the ' + b + ' bend on the centre line in mm (empty: ' + DT.num(DT.pipeR({ od: r.od, r: {} }, b)) + ' mm from the name: ' + b + ' = ' + b.replace(/D$/i, '') + ' × Ø / 2)';
          e.onchange = function () { const v = read(e); if (v) r.r[b] = v; else { delete r.r[b]; e.value = ''; } };
          cell(e);
        }
        const del = document.createElement('button');
        del.type = 'button'; del.className = 'del'; del.textContent = '×'; del.title = 'Remove ' + r.dn;
        del.onclick = function () { if (t.rows.length < 2) return DT.toast('At least one size is needed.'); t.rows.splice(i, 1); draw(); };
        cell(del);
      });
    }
    $('pipeAddDn').onclick = function () {
      let n = 1;
      while (t.rows.some(function (r) { return r.dn === 'New ' + n; })) n++;
      t.rows.push({ dn: 'New ' + n, od: 100, r: {} });
      draw();
      const inp = tbl.rows[tbl.rows.length - 1].querySelector('input');
      inp.focus(); inp.select();
    };
    $('pipeAddBend').onclick = function () {
      let n = 1;
      while (t.bends.indexOf(n + 'D') >= 0) n++;
      t.bends.push(n + 'D');
      draw();
      const ins = tbl.rows[0].querySelectorAll('input'), inp = ins[ins.length - 1];
      inp.focus(); inp.select();
    };
    $('pipeStd').onclick = function () { t = DT.pipeStandard(); draw(); };
    tbl.onkeydown = function (e) { if (e.key === 'Enter' && e.target.onchange) e.target.onchange(); }; // Enter = OK: the value being typed counts
    draw();
    return openDialog($('dlgPipes')).then(function (r) {
      if (r !== 'ok') return;
      DT.savePipeTable(t);
      if (!DT.pipeRow(DT.pipeStyle.dn)) DT.pipeStyle.dn = t.rows[0].dn;
      if (t.bends.indexOf(DT.pipeStyle.bend) < 0) DT.pipeStyle.bend = t.bends[0];
      DT.refresh();
    });
  }

  // ---------- conveyors (round 50): type, view, width, side height, arrows, motor end, label, Auto width ----------
  // A hover panel like the pipe panel (round 49 rules, ui.js hoverPanel): rows of a word and its control. With conveyors
  // selected it changes them (one undo step each pick), otherwise it sets the next conveyors (and takes the tool, round 29).
  // The choice for the next ones is kept in the drawing (round 77; DT.convStyle, core.js DT.toolChoices). The button shows the type used last.
  const convPop = $('convPop'), convBtn = document.querySelector('#toolbar [data-tool=conv]');
  let convHover = false, convShown = '', convWBuilt = '';
  hoverPanel(convBtn, convPop, function (on) { convHover = on; refreshConvPop(); });
  function selConvs() { return DT.selected().filter(DT.isConv); }
  // the conveyor the panel shows: the first selected one, or the next one
  function convShownSpec() { const cs = selConvs(); return cs.length ? cs[0].conv : DT.newConvSpec(); }
  function pickConv(patch) {
    const cs = selConvs(), st = DT.convStyle, C = convShownSpec();
    panelTool('conv', cs.length);
    const kind = patch.kind || C.kind;
    if (patch.kind) st.kind = patch.kind;
    const h = Object.assign({}, st.h);
    if (patch.w > 0) { st[kind] = patch.w; if (h[kind]) { delete h[kind]; st.h = h; } } // a new width: the standard height of it
    if (patch.h > 0 && !cs.length && h[kind] !== patch.h) { h[kind] = patch.h; st.h = h; }
    for (const k of ['view', 'arrows', 'motor', 'label']) if (patch[k] != null) st[k] = patch[k];
    const free = cs.filter(function (x) { return !x.locked; });
    for (const x of free) DT.setConv(x, patch);
    if (cs.length && !free.length) DT.toast('The selected conveyor is locked. Unlock it first (Lock).');
    showConvBtn();
    DT.commit();
  }
  const CONV_ICON = { // the panel's pictures, 16 px grid, lines on half pixels
    belt: '<rect x="1.5" y="5.5" width="13" height="5"/><path d="M4.5 4.5v7M11.5 4.5v7"/>',
    screw: '<rect x="5.5" y="5.5" width="9" height="5"/><path d="M13 5.5l-1.5 5M10.5 5.5l-1.5 5M8 5.5l-1.5 5"/><rect x="4.5" y="7" width="1" height="2" fill="currentColor" stroke="none"/><circle cx="2.5" cy="8" r="2"/>', // round 84: turned by 180° like the toolbar's
    plan: '<rect x="1.5" y="4.5" width="13" height="7"/><path d="M4.5 3.5v9M11.5 3.5v9"/>',
    side: '<path d="M4.5 5.5h7a2.5 2.5 0 0 1 0 5h-7a2.5 2.5 0 0 1 0-5z"/><circle cx="4.5" cy="8" r="1"/><circle cx="11.5" cy="8" r="1"/>',
    off: '<path d="M1.5 8.5h13" stroke-dasharray="1 2" stroke-linecap="butt"/>',
    one: '<path d="M1.5 8.5h5M9.5 8.5h5" stroke-dasharray="1 2" stroke-linecap="butt"/><path d="M10.5 8.5L6.5 5.5v6z" fill="currentColor"/>',
    rev: '<path d="M1.5 8.5h5M9.5 8.5h5" stroke-dasharray="1 2" stroke-linecap="butt"/><path d="M5.5 8.5L9.5 5.5v6z" fill="currentColor"/>',
    // round 57: the two heads point apart, as the chevrons of Both on the conveyor (before: towards each other)
    both: '<path d="M2 8.5L6.5 5.5v6zM14 8.5L9.5 5.5v6z" fill="currentColor"/><path d="M6.5 8.5h3"/>'
  };
  [['belt', 'Belt', 'Belt conveyor: the belt with a drum at each end'], ['screw', 'Screw', 'Screw conveyor: the trough with its flights and a motor at one end']].forEach(function (k) {
    addBtn($('convKindBtns'), svg(CONV_ICON[k[0]], 22) + '<span>' + k[1] + '</span>', k[2], k[0], function () { pickConv({ kind: k[0] }); });
  });
  [['plan', 'Plan', 'Plan view: seen from above'], ['side', 'Side', 'Side view: seen from the side, start and end as in the plan']].forEach(function (k) {
    addBtn($('convViewBtns'), svg(CONV_ICON[k[0]], 22) + '<span>' + k[1] + '</span>', k[2], k[0], function () { pickConv({ view: k[0] }); });
  });
  [['off', 'Off', 'No arrows'], ['one', 'One way', 'Arrows from the start to the end (the way it was drawn)'], ['rev', 'Reverse', 'Arrows from the end back to the start'],
    ['both', 'Both', 'Arrows both ways: a reversible conveyor']].forEach(function (k) {
    addBtn($('convArrBtns'), svg(CONV_ICON[k[0]], 22) + '<span>' + k[1] + '</span>', k[2], k[0], function () { pickConv({ arrows: k[0] }); });
  });
  [['start', 'At the start', 'The motor at the start (where it was drawn from)'], ['end', 'At the end', 'The motor at the end']].forEach(function (k) {
    addBtn($('convMotorBtns'), k[1], k[2], k[0], function () { pickConv({ motor: k[0] }); });
  });
  addBtn($('convMore'), 'Label', 'The name (Conveyor 1, Screw 1 …) on the conveyor; double-click a conveyor to change it', 'label', function () {
    pickConv({ label: !convShownSpec().label });
  });
  const CONV_AUTO_TIP = 'Auto width: the line width follows the conveyor size and the drawing scale (0.05 × the width on paper, at least 0.08 mm, at most 0.35 mm). A width chosen in the style bar turns it off.';
  addBtn($('convMore'), 'Auto width', CONV_AUTO_TIP, 'autoW', function () {
    const cs = selConvs(), on = cs.length ? !cs[0].autoW : !DT.toolStyle('conv').autoW;
    panelTool('conv', cs.length);
    apply({ autoW: on });
  });
  function buildConvW(kind) { // the standard widths of this type as pills
    if (convWBuilt === kind) return;
    convWBuilt = kind;
    $('convWBtns').innerHTML = '';
    for (const w of DT.CONV[kind].sizes) addBtn($('convWBtns'), String(w), (kind === 'belt' ? 'Belt width ' : 'Screw diameter ') + w + ' mm', w, function () { pickConv({ w: w }); });
  }
  $('convWIn').onchange = function () {
    const C = convShownSpec(), v = typed(this, C.w, DT.parseNum);
    if (v > 0) pickConv({ w: Math.min(5000, Math.max(50, Math.round(v))) }); else DT.refresh();
  };
  $('convHIn').onchange = function () {
    const C = convShownSpec(), v = typed(this, DT.convHeight(C), DT.parseNum);
    if (v > 0) pickConv({ h: Math.min(5000, Math.max(20, Math.round(v))) }); else DT.refresh();
  };
  stepper($('convWIn'), { step: 10, big: 100, wheel: 50, min: 50, max: 5000 });
  stepper($('convHIn'), { step: 10, big: 100, wheel: 50, min: 20, max: 5000 });
  // the Conveyor button shows the type chosen last
  function showConvBtn() {
    const k = DT.convStyle.kind;
    if (convShown === k) return;
    convShown = k;
    convBtn.innerHTML = svg(TOOL_ICON[k === 'screw' ? 'convScrew' : 'conv'], 20, 20);
    convBtn.title = (k === 'screw' ? 'Screw conveyor' : 'Belt conveyor') + ': click the start, then the end. Rest the mouse here for belt or screw, plan or side view, the width and the arrows';
  }
  showConvBtn();

  // ---------- callouts (round 64): a number in a circle, a number on a line, a note with an arrow ----------
  // A hover panel (round 49 rules): Style as three picture tiles, Arrow (the arrowhead of a note; greyed for numbers, which
  // have a dot). With callouts selected it changes them (one undo step), otherwise the next ones (and takes the tool). The
  // style for the next one is kept in the drawing (round 77; DT.callStyle, core.js DT.toolChoices); the button shows it.
  const callPop = $('callPop'), callBtn = document.querySelector('#toolbar [data-tool=call]');
  let callHover = false, callShown = '';
  hoverPanel(callBtn, callPop, function (on) { callHover = on; refreshCallPop(); });
  function selCalls() { return DT.selected().filter(DT.isCall); }
  const CALL_NAMES = { circle: 'Callout, number in a circle', line: 'Callout, number on a line', note: 'Callout, note with an arrow' };
  const CALL_ICONS = { circle: 'call', line: 'callLine', note: 'callNote' };
  [['circle', 'Number', 'A position number in a circle: click the object (a dot goes there), then where the number goes. It is the next free number of this drawing.'],
    ['line', 'On a line', 'A position number over a short line: click the object (a dot goes there), then where the line starts. The next free number of this drawing.'],
    ['note', 'Note', 'A note with an arrow: click where the arrow points, then where the text goes. The text wraps at its width (the handle beside it); the line under it spans the text.']].forEach(function (k) {
    addBtn($('callKindBtns'), svg(TOOL_ICON[CALL_ICONS[k[0]]], 22, 20) + '<span>' + k[1] + '</span>', k[2], k[0], function () { pickCall(k[0]); });
  });
  [['filled', 'Filled', 'A filled triangle', '<path d="M1.5 8.5h9"/><path d="M14.5 8.5L9.5 6v5z" fill="currentColor"/>'],
    ['open', 'Open', 'An open V, like a hand-drawn arrow', '<path d="M1.5 8.5h12.5M10.5 5l3.5 3.5-3.5 3.5"/>'],
    ['dot', 'Dot', 'A round dot on the end point', '<path d="M1.5 8.5h10"/><circle cx="12" cy="8.5" r="2.5" fill="currentColor"/>']].forEach(function (d) {
    addBtn($('callHeadBtns'), svg(d[3], 22) + '<span>' + d[1] + '</span>', 'The arrowhead of the note: ' + d[2].toLowerCase(), d[0], function () {
      const notes = selCalls().filter(function (x) { return x.kind === 'note'; });
      panelTool('call', notes.length);
      apply({ arrowType: d[0] });
    });
  });
  function pickCall(kind) {
    const cs = selCalls(), free = cs.filter(function (x) { return !x.locked; });
    DT.callStyle.kind = kind; // the open drawing's choice (round 77)
    showCallBtn();
    if (cs.length) {
      for (const x of free) DT.setCallKind(x, kind, DT.toolStyle('call'));
      if (!free.length) DT.toast('The selected callout is locked. Unlock it first (Lock).'); else DT.commit();
      return;
    }
    const d = DT.draft;
    if (d && d.type === 'call') { // being placed: it changes at once
      DT.setCallKind(d, kind, DT.toolStyle('call'));
      d.text = kind === 'note' ? '' : DT.callNextNum();
    }
    if (DT.tool !== 'call') DT.setTool('call'); else DT.refresh();
  }
  // the Callout button shows the style chosen last
  function showCallBtn() {
    const k = DT.callStyle.kind;
    if (callShown === k) return;
    callShown = k;
    callBtn.innerHTML = svg(TOOL_ICON[CALL_ICONS[k]], 20, 20);
    callBtn.title = CALL_NAMES[k] + ': click the object, then where the ' + (k === 'note' ? 'note' : 'number') + ' goes. Rest the mouse here for the style';
  }
  showCallBtn();
  function refreshCallPop() {
    callPop.classList.toggle('open', callHover);
    if (!callHover) return;
    const cs = selCalls(), kind = cs.length ? cs[0].kind : DT.callStyle.kind;
    const notes = cs.filter(function (x) { return x.kind === 'note'; }), headOn = cs.length ? notes.length > 0 : kind === 'note';
    mark($('callKindBtns'), kind);
    rowOff($('callHeadRow'), !headOn, 'Only for notes (a number has a dot).');
    $('callHeadBtns').querySelectorAll('button').forEach(function (b) { b.disabled = !headOn; });
    mark($('callHeadBtns'), notes.length ? notes[0].arrowType || 'filled' : DT.toolStyle('call').arrowType || 'filled');
    $('callNote').textContent = cs.length ? 'Changes the selected callout' + (cs.length > 1 ? 's' : '') + '. Double-click one to change its text.' : 'For the next callouts';
    placeSide(callPop, callBtn); // round 84: placed after its content is filled in
  }
  function refreshConvPop() {
    convPop.classList.toggle('open', convHover);
    if (!convHover) return;
    const cs = selConvs(), C = convShownSpec(), side = C.view === 'side', screw = C.kind === 'screw';
    buildConvW(C.kind);
    mark($('convKindBtns'), C.kind);
    mark($('convViewBtns'), C.view);
    mark($('convWBtns'), C.w);
    mark($('convArrBtns'), C.arrows || 'off');
    mark($('convMotorBtns'), screw ? C.motor || 'end' : '');
    setVal($('convWIn'), DT.num(C.w));
    setVal($('convHIn'), DT.num(DT.convHeight(C)));
    rowOff($('convHRow'), !side, 'Only in the side view.');
    $('convHIn').disabled = !side;
    rowOff($('convMotorRow'), !screw, 'Only for screw conveyors.');
    $('convMotorBtns').querySelectorAll('button').forEach(function (b) { b.disabled = !screw; });
    $('convMore').querySelector('[data-v=label]').classList.toggle('active', !!C.label);
    $('convMore').querySelector('[data-v=autoW]').classList.toggle('active', cs.length ? !!cs[0].autoW : !!DT.toolStyle('conv').autoW);
    $('convHead').textContent = (screw ? 'Screw · Ø ' : 'Belt · ') + DT.num(C.w) + ' mm';
    $('convNote').textContent = cs.length ? 'Changes the selected conveyor' + (cs.length > 1 ? 's' : '') + '. Double-click one to change its label.' : 'For the next conveyors';
    placeSide(convPop, convBtn, $('convWBtns').querySelector('button')); // as the pipe panel (round 43e): the first pill on a whole screen pixel; round 84: last
  }

  // ---------- the Helpers panel: construction line, cross, snap point, delete all (round 19; round 84 the snap point) ----------
  // Like the dimension panel: shows while the mouse rests on the button or the panel. Picking a helper also takes the tool;
  // the button shows the helper chosen last (by the panel, X, S or Space), kept in the drawing like the box forms.
  const xlinePop = $('xlinePop'), xlineBtn = document.querySelector('#toolbar [data-tool=xline]');
  let xlineHover = false, helperShown = null;
  hoverPanel(xlineBtn, xlinePop, function (on) { xlineHover = on; refreshXlinePop(); });
  [['line', 'xline', 'Line', 'Construction line through two points you click'], ['cross', 'xcross', 'Cross', 'Construction cross: a horizontal and a vertical line through one point'],
    ['snap', 'snappt', 'Snap point', 'Snap point: click to place a point that everything snaps to, for example the entry of a tank. Group it with the object (Ctrl+G); double-click it to give it a name']].forEach(function (k) {
    addBtn($('xlineKindBtns'), svg(ICON[k[1]], 22) + '<span>' + k[2] + '</span>', k[3], k[0], function () { if (k[0] === 'snap') DT.setTool('snappt'); else DT.setXlineKind(k[0]); });
  });
  const xlineClear = addBtn($('xlineClear'), svg(ICON.trash, 16) + '<span>Delete all construction lines</span>', 'Deletes all construction lines of this drawing at once. Undo brings them back.', '', function () { DT.clearXlines(); });
  function helperChoice() { return DT.toolChoices().helper === 'snappt' ? 'snappt' : 'xline'; }
  function refreshXlinePop() {
    xlinePop.classList.toggle('open', xlineHover);
    if (!xlineHover) return;
    const n = (DT.doc.xlines || []).length;
    mark($('xlineKindBtns'), helperChoice() === 'snappt' ? 'snap' : DT.xlineKind);
    xlineClear.disabled = !n;
    $('xlineNote').textContent = n ? n + (n === 1 ? ' construction line' : ' construction lines') + ' in this drawing' : 'No construction lines yet';
    placeSide(xlinePop, xlineBtn); // round 84: placed after its content is filled in
  }
  // the button shows the helper chosen last; its tool is that helper's (so it is blue while that one is in use)
  function showHelperBtn() {
    const t = helperChoice();
    if (helperShown === t) return;
    helperShown = t;
    xlineBtn.dataset.tool = t;
    xlineBtn.innerHTML = svg(TOOL_ICON[t], 20, 20);
    xlineBtn.title = t === 'snappt' ? 'Snap point: click to place a point that everything snaps to. Rest the mouse here for the construction line and cross, and to delete all construction lines'
      : 'Construction line: endless helper lines. Rest the mouse here for the cross and the snap point, and to delete all construction lines';
    if (xlineHover) refreshXlinePop();
  }
  // tools.js setTool (through DT.noteShapeChoice below): X, S, the panel or Space set the helper the button shows
  function noteHelper(t) {
    if (t !== 'xline' && t !== 'snappt') return false;
    if (DT.toolChoices().helper !== t) DT.toolChoices().helper = t; // quietly, like the box forms: choosing a tool changes nothing
    showHelperBtn();
    return true;
  }
  const noteShape = DT.noteShapeChoice;
  DT.noteShapeChoice = function (t) { if (!noteHelper(t)) noteShape(t); };
  showHelperBtn();

  // for the other ui files
  Object.assign(U, { CALL_NAMES: CALL_NAMES, refreshArrowPop: refreshArrowPop, refreshCallPop: refreshCallPop,
    refreshCloudPop: refreshCloudPop, refreshConvPop: refreshConvPop, refreshDimPop: refreshDimPop,
    refreshFreePop: refreshFreePop, refreshPipePop: refreshPipePop, refreshXlinePop: refreshXlinePop,
    showCallBtn: showCallBtn, showHelperBtn: showHelperBtn, showConvBtn: showConvBtn, showEllBtn: showEllBtn, showShapeBtns: showShapeBtns });
})();
