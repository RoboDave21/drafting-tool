'use strict';
/*
 * ui-colours.js - the colour rows: the two palettes of the open drawing (PALETTES, P.cur, P.own, PAL_OF), painting
 * them (paintPalette), the right-click menu of a colour square (Edit colour…, Reset to default colours), the own colour
 * with the app's colour picker (ownPicker), building a row (buildSwatches) and the Line and Fill rows of the style bar.
 */
(function () {
  const DT = window.DT, U = DT.uiShared;
  // from the ui files before this one
  const $ = U.$, ICON = U.ICON, apply = U.apply, svg = U.svg;
  // from the ui files after this one, looked up when called
  function closePops() { return U.closePops.apply(this, arguments); }
  function menu() { return U.menu.apply(this, arguments); }
  function openDialog() { return U.openDialog.apply(this, arguments); }

  // Two palettes (round 25, his wish): the shape palette for Line, Fill and Shadow (brighter), the text palette for
  // the Text colour and the line colour of pictures and plans (more contrast: text must be legible, and the thinnest
  // plan lines must stay visible on white). The same hue per colour in both, so a red line and red text belong
  // together. Each has 12 places and one own colour; a place changes only by right-clicking it ("Edit colour…").
  // Round 62: kept per drawing (core.js DT.palettes(), DT.doc.palettes); the standard is fixed (core.js DT.PALETTE_STD: his
  // own hex codes, made in OKLCH and checked with APCA: black, grey and white, then red, orange, yellow, green, cyan, blue,
  // purple, pink and brown). P.cur (the 12 places) and P.own (the own colour) read and write the open drawing's.
  const PALETTES = {
    shape: { name: 'shape palette', rows: 'Line, Fill and Shadow', def: DT.PALETTE_STD.shape },
    text: { name: 'text palette', rows: 'Text and the line colour of images and plans', def: DT.PALETTE_STD.text }
  };
  for (const id in PALETTES) {
    Object.defineProperty(PALETTES[id], 'cur', { get: function () { return DT.palettes()[id].places; },
      set: function (v) { DT.palettes()[id].places = v; } });
    Object.defineProperty(PALETTES[id], 'own', { get: function () { return DT.palettes()[id].own; },
      set: function (v) { DT.palettes()[id].own = v; } });
  }
  // which palette a colour row uses
  const PAL_OF = { stroke: 'shape', fill: 'shape', shadowColor: 'shape', textColor: 'text', tint: 'text', inFill: 'shape', hatchColor: 'shape' }; // inFill: Fill inside of pictures (round 35); hatchColor: round 53

  // the own colour of one palette, in all its rows (round 62: of the open drawing; a change marks it unsaved, no undo step)
  function setCustom(id, c) {
    const P = PALETTES[id];
    c = c.toLowerCase();
    if (P.own !== c) { P.own = c; DT.dirty = true; }
    paintPalette();
  }
  // the 12 places and the own colour in every colour row of their palette (shapes already drawn keep their colours).
  // Round 62: the palettes belong to the open drawing, so refresh() calls this too: another tab, a new or opened drawing,
  // a restored backup show their own palettes. Only repainted when something changed.
  function placeTip(id, c) { return c + '. Right-click to change this place of the ' + PALETTES[id].name + '.'; }
  let shownPal = '';
  function paintPalette() {
    const sig = JSON.stringify(DT.palettes());
    if (sig === shownPal) return;
    shownPal = sig;
    document.querySelectorAll('.sw button.place').forEach(function (b) {
      const id = b.parentNode.dataset.pal, c = PALETTES[id].cur[+b.dataset.i];
      b.dataset.v = c; b.style.setProperty('--c', c); b.title = placeTip(id, c);
    });
    document.querySelectorAll('.sw button.custom').forEach(function (b) { const c = PALETTES[b.parentNode.dataset.pal].own; b.dataset.v = c; b.style.setProperty('--c', c); });
  }
  function showPalette() { paintPalette(); DT.refresh(); }
  // Right-click on a swatch: "Edit colour…" for one of the 12 places (opens the colour picker for it), and
  // "Reset to default colours" of that row's palette (asks first). The own colour keeps its own picker.
  // Round 48: the app's own colour picker (colorpick.js) instead of the browser's; the place changes live in every row of
  // its palette, a click outside or Enter keeps it, Esc brings the old colour back. Drawn objects keep their colours.
  // Round 62: both change the open drawing's palette only and mark it unsaved (Esc: as it was).
  DT.colorPicker.eyeIcon = svg(ICON.picker, 16);
  function editPlace(id, i, rect) {
    const P = PALETTES[id], was = P.cur[i], dirty = DT.dirty;
    DT.colorPicker.open({ rect: rect, value: was, title: 'Place ' + (i + 1) + ' of the ' + P.name,
      live: function (c) { P.cur[i] = c; showPalette(); },
      done: function (c) { P.cur[i] = c; if (c !== was) DT.dirty = true; showPalette(); },
      cancel: function () { P.cur[i] = was; DT.dirty = dirty; showPalette(); } });
  }
  function swatchMenu(e, b) {
    e.preventDefault();
    const r = b.getBoundingClientRect(); // before the menu closes: the picker opens at the square
    closePops();
    const i = b.classList.contains('place') ? +b.dataset.i : -1, id = b.parentNode.dataset.pal, P = PALETTES[id];
    menu(e.clientX, e.clientY, [
      ['Edit colour…', '', i >= 0, function () { editPlace(id, i, r); }],
      ['Reset to default colours', '', P.cur.join() !== P.def.join(), function () {
        $('palResetName').textContent = P.name;
        $('palResetRows').textContent = P.rows;
        openDialog($('dlgPalReset')).then(function (r) { if (r === 'ok') { P.cur = P.def.slice(); DT.dirty = true; showPalette(); } });
      }]
    ]);
  }

  // round 45 (his wish): a short pop of the colour square that was just picked; only on a real pick, never when a
  // redraw or a new selection marks a square (mark() only toggles .active)
  function popSwatch(b) {
    b.classList.remove('picked');
    void b.offsetWidth; // restart the animation when the same square is picked again
    b.classList.add('picked');
    clearTimeout(b.popT);
    b.popT = setTimeout(function () { b.classList.remove('picked'); }, 300); // the animation takes 0.22 s
  }
  // the colour a row shows now: of the first selected object that has it, else of the tool's memory (as refresh marks it)
  function rowColour(key) {
    for (const x of DT.selected()) { const v = DT.drawnStyle(x, key); if (v !== undefined) return v; }
    return DT.style[key];
  }
  // Round 48: the colour wheel of a row opens the app's own colour picker. It starts at the row's colour (the own colour
  // when the row shows none or no colour); every change is live, a click outside or Enter keeps it as the row's own
  // colour in one undo step, Esc brings back the colour of every selected object and of the tool's memory from before.
  function ownPicker(box, key, own, wheel, late) {
    const id = PAL_OF[key], P = PALETTES[id], sel = DT.selected();
    const cur = String(rowColour(key) || '').toLowerCase(), startC = /^#[0-9a-f]{6}$/.test(cur) ? cur : P.own;
    const was = { own: P.own, last: box.last, objs: sel.map(function (x) { return [x, Object.prototype.hasOwnProperty.call(x, key), x[key]]; }), mems: {}, dirty: DT.dirty }; // dirty: round 61 (a memory change marks the drawing unsaved)
    const keepMem = function (t) { if (t && !was.mems[t]) was.mems[t] = Object.assign({}, DT.toolStyle(t)); };
    sel.forEach(function (x) { keepMem(DT.styleToolOf(x)); });
    if (!sel.length) keepMem(DT.styleTool());
    const rowName = { stroke: 'Line', fill: 'Fill', textColor: 'Text', shadowColor: 'Shadow', tint: 'Line colour', inFill: 'Fill inside', hatchColor: 'Hatch' }[key] || '';
    const set = function (c, commit) { box.last = own; setCustom(id, c); const p = {}; p[key] = c; apply(p, commit); };
    DT.colorPicker.open({ anchor: wheel, value: startC, late: late, title: 'Own colour' + (rowName ? ' \u00b7 ' + rowName : ''),
      live: function (c) { set(c, false); },
      done: function (c) {
        set(c, true); // one undo step (round 62: the own colour is kept in the drawing, not on the PC)
        popSwatch(own);
      },
      cancel: function () {
        setCustom(id, was.own); box.last = was.last;
        was.objs.forEach(function (o) { if (o[1]) o[0][key] = o[2]; else delete o[0][key]; });
        for (const t in was.mems) { const m = DT.toolStyle(t); for (const k in was.mems[t]) if (m[k] !== was.mems[t][k]) m[k] = was.mems[t][k]; }
        DT.dirty = was.dirty; // Esc: nothing changed, so not unsaved because of the live colour (round 61)
        DT.refresh();
      } });
  }
  // A row of colour buttons: optional "none", the 12 places of its palette (PAL_OF), the own colour and its picker.
  // noneTitle: the tip of "none"; late: the picker applies its colour only when a drag in it ends (a plan is
  // drawn again for every colour, so not while the handle is still moving)
  function buildSwatches(box, key, allowNone, onPick, noneTitle, late) {
    const id = PAL_OF[key], P = PALETTES[id];
    box.dataset.pal = id;
    const mk = function (c) {
      const b = document.createElement('button');
      b.dataset.v = c;
      if (c === 'none') { // round 27f: the sign for "none" (a circle with a slash) on an empty swatch, 1 px lines on the 18 px inside
        b.className = 'none'; b.title = noneTitle || (key === 'fill' ? 'No fill' : 'No line');
        b.innerHTML = svg('<circle cx="9" cy="9" r="5.5"/><path d="M5.2 12.8l7.6-7.6"/>', 18, 18);
      } else { b.style.setProperty('--c', c); b.title = c; } // round 45: the colour is the square's background in CSS (.sw button)
      b.onclick = function () { box.last = b; const p = {}; p[key] = b.dataset.v; apply(p); popSwatch(b); if (onPick) onPick(); };
      b.oncontextmenu = function (e) { swatchMenu(e, b); };
      box.appendChild(b);
      return b;
    };
    if (allowNone) mk('none');
    P.cur.forEach(function (c, i) { const b = mk(c); b.classList.add('place'); b.dataset.i = i; b.title = placeTip(id, c); });
    const own = mk(P.own);
    own.classList.add('custom');
    own.title = 'Your own colour of the ' + P.name + '. Change it with the colour wheel next to it.';
    const wheel = document.createElement('button');
    wheel.className = 'wheel';
    wheel.title = 'Choose any colour: it becomes your own colour (the square before the wheel) and is used at once';
    wheel.onclick = function () {
      if (DT.colorPicker.skipClick(wheel)) return; // this click closed its open picker
      ownPicker(box, key, own, wheel, late);
    };
    box.appendChild(wheel);
  }
  buildSwatches($('strokeSw'), 'stroke', true);
  buildSwatches($('fillSw'), 'fill', true);

  // for the other ui files
  Object.assign(U, { PALETTES: PALETTES, buildSwatches: buildSwatches, paintPalette: paintPalette });
})();
