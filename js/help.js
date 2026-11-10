/*
 * help.js - the Keyboard shortcuts window behind the `?` button (round 65).
 *
 * Round 65 (his report: the window was a wall of text, hard to read and to find something; the design left to the AI):
 * a pill switch at the top picks one of six categories, the window shows only that one, in two columns of short
 * sections; each row is the action on the left and its keys on the right, drawn as small key caps (mouse actions with
 * a small mouse in front). A search field above the switch finds shortcuts in every category (also by the keys, by
 * the notes and a few other words such as "straighten" or "trim"); clearing it returns to the category. The window
 * remembers the last category on this PC (localStorage `dt.helpCat`). Every shortcut is listed once; the list was
 * checked against the code (ui.js keyboard handler, tools.js, points.js, trim.js, picedit.js, array.js, tabs.js).
 *
 * Writing the keys: each entry of `k` is one way to do it ("or" between them); inside one, " + " joins keys pressed
 * together; "*Wheel" is a mouse action, "~hold" plain words, "/" a slash between two keys instead of "or".
 */
(function () {
  'use strict';
  const $ = function (id) { return document.getElementById(id); };
  const dlg = $('dlgHelp');
  if (!dlg) return;

  // [action, keys, note (shown small after the action), other words for the search, the control]
  // The control (round 83): the button or entry this shortcut belongs to, as a CSS selector; its tip (ui-tips.js) shows the
  // row's first keyboard key as key caps. A list instead: one selector per entry of the keys (null where none).
  const CATS = [
    { id: 'general', name: 'General', secs: [
      ['Files', [
        ['Save', ['Ctrl + S'], '', '', '#btnSave'],
        ['Save as a new file', ['Ctrl + Shift + S'], '', '', '#btnSaveAs'],
        ['Open a drawing', ['Ctrl + O'], '', '', '#btnOpen'],
        ['Export PNG or PDF', ['Ctrl + E'], '', '', '#btnExport'],
        ['Back to Export, no change', ['Esc'], 'drawing the export window', 'window area'],
        ['Close a drawing tab', ['*Middle-click the tab'], '', 'tabs'],
        ['Move a drawing tab', ['*Drag the tab'], 'sideways; Esc puts it back', 'tabs order rearrange'], // round 90b
        ['New drawing in a new tab', ['Ctrl + T'], 'desktop app', 'tab new'], // round 108: Edge keeps these three keys
        ['Close the drawing tab', ['Ctrl + W'], 'desktop app; asks if not saved', 'tab close'],
        ['Reopen the tab closed last', ['Ctrl + Shift + T'], 'desktop app', 'tab restore closed again']]],
      ['Undo and repeat', [
        ['Undo', ['Ctrl + Z'], '', '', '#btnUndo'],
        ['Redo', ['Ctrl + Y', 'Ctrl + Shift + Z'], '', '', '#btnRedo'],
        ['Repeat the last tool or command', ['Space'], 'a short tap', 'again same form']]],
      ['Clipboard', [
        ['Copy', ['Ctrl + C']],
        ['Cut out to the clipboard', ['Ctrl + X'], '', 'cut'],
        ['Paste', ['Ctrl + V']],
        ['Paste a screenshot as a picture', ['Ctrl + V'], '', 'image greenshot'],
        ['Duplicate', ['Ctrl + D'], '', 'copy']]],
      ['Menus and dialogs', [
        ['Settings', ['Ctrl + ,'], 'theme, updates, your settings', 'preferences options light dark mode gear', '#btnSettings'],
        ['Menu: cut, copy, paste …', ['*Right-click'], 'Esc closes it', 'context shape'],
        ['OK / cancel in a dialog', ['Enter', '/', 'Esc']],
        ['Edit a colour of this drawing', ['*Right-click the colour'], '', 'palette swatch']]],
      ['Number fields', [
        ['One step more / less', ['↑', '/', '↓', '*Wheel'], '', 'number field clicked first up down'],
        ['Bigger steps', ['~hold', 'Shift'], 'with ↑ ↓ or the wheel'],
        ['30 more / 30 less', ['+30', '/', '-30'], 'click again first: the cursor after the value', 'type plus minus add calculate'],
        ['Throw away what was typed', ['Esc']]]]] },
    { id: 'view', name: 'View & snap', secs: [
      ['View', [
        ['Zoom at the mouse', ['*Wheel']],
        ['Move the view', ['Space + *Drag', '*Drag with the wheel'], '', 'pan middle button'],
        ['Move the view (tool)', ['H'], '', 'pan hand', '[data-tool=pan]'],
        ['Fit everything', ['F', '*Double-click the wheel'], '', 'zoom all', '#btnFit']]],
      ['Snapping', [
        ['No snapping', ['~hold', 'Alt'], 'drawing or dragging', 'snap free'],
        ['Snap point', ['S'], 'on Helpers; Esc keeps it selected', 'helper', '[data-tool=snappt], #xlineKindBtns [data-v=snap]'],
        ['Name a snap point', ['*Double-click it']]]],
      ['Helpers', [
        ['Measure a distance', ['M'], 'top bar', 'ruler', '#btnMeasure'],
        ['Construction line or cross', ['X'], 'rest on Helpers: line or cross', 'xline helper', '[data-tool=xline], #xlineKindBtns [data-v=line], #xlineKindBtns [data-v=cross]'],
        ['Delete all construction lines', ['Shift + X'], '', 'xline', '#xlineClear button']]]] },
    { id: 'draw', name: 'Draw', secs: [
      ['Shapes', [
        ['Rectangle', ['R'], 'rest on its button: rounded', 'box', '[data-tool=rect], #rectBtns [data-v=rect]'],
        ['Circle from the centre', ['C'], 'C, click, 0.5, Enter: Ø 0.5', 'diameter', '[data-tool=ellipse][data-shows=circle], #ellBtns [data-v=circle]'],
        ['Oval, corner to corner', ['O'], '', 'ellipse', '[data-tool=ellipse][data-shows=oval], #ellBtns [data-v=oval]'],
        ['Triangle, diamond, polygons', ['*Rest on the triangle button'], '', 'pentagon hexagon octagon right-angled'],
        ['Revision cloud', ['K'], '', '', '[data-tool=cloud]'],
        ['Text', ['T'], '', '', '[data-tool=text]'],
        ['Callout', ['N'], 'number, on a line, note', 'position number label leader height mark level elevation section top view', '[data-tool=call]']]],
      ['Lines', [
        ['Line', ['L'], '', '', '[data-tool=line]'],
        ['Polyline', ['Shift + L'], 'click point after point', '', '[data-tool=pline]'],
        ['Bent line (bow)', ['B'], '', 'arc', '[data-tool=arc]'],
        ['Arrow', ['A'], 'rest on its button: arrowheads', 'filled open dot', '[data-tool=arrow]'],
        ['Freehand line', ['P'], '', 'pencil smoothing', '[data-tool=free]'],
        ['Dimension', ['D'], '', 'measure size', '[data-tool=dim]'],
        ['Pipe', ['I'], 'rest on its button: size, bends', 'dn label table', '[data-tool=pipe]'],
        ['Conveyor', ['U'], 'rest on its button: belt, screw', 'motor arrows', '[data-tool=conv]']]]] },
    { id: 'drawing', name: 'While drawing', secs: [
      ['Shapes and lines', [
        ['Square, circle, equal sides, 15° steps', ['~hold', 'Shift'], 'Circle tool: an oval', 'angle constrain'],
        ['No snapping', ['~hold', 'Alt'], 'also while dragging', 'snap free'],
        ['Exact size or length', ['~type a number'], 'after the first click', 'typed width height angle'],
        ['Next box', ['Tab'], 'while typing a size'],
        ['Finish the shape', ['Enter'], 'while typing a size']]],
      ['Polyline and pipe', [
        ['Take the last point back', ['Backspace']],
        ['Finish', ['Enter', 'Space', '*Double-click', '*Right-click'], '', 'end']]],
      ['Text', [
        ['Finish the text', ['Enter'], '', 'label'],
        ['New line', ['Shift + Enter']],
        ['Throw away the changes', ['Esc']],
        ['In a note callout: new line', ['Enter']],
        ['In a note callout: finish', ['Esc', '*Click outside']]]]] },
    { id: 'select', name: 'Select & edit', secs: [
      ['Select', [
        ['Select (tool)', ['V'], '', '', '[data-tool=select]'],
        ['Back to Select', ['Esc'], '', 'cancel tool'],
        ['Add to the selection', ['Shift + *Click']],
        ['Select all', ['Ctrl + A']],
        ['One shape inside a group', ['Ctrl + *Click']],
        ['Select a locked object', ['*Click it'], 'to unlock it', 'lock'],
        ['Nudge', ['←', '↑', '→', '↓'], 'Shift: 10 px', 'move arrow keys'],
        ['Delete', ['Delete', 'Backspace'], '', 'remove']]],
      ['Edit', [
        ['Edit a text or label', ['*Double-click']],
        ['Continue a line', ['*Click the +'], 'at its end', 'extend polyline'],
        ['Round all corners', ['*Drag the inner dot'], '', 'radius rectangle triangle polygon'],
        ['Whole units', ['~hold', 'Shift'], 'dragging a corner dot', 'radius'],
        ['Crop a picture', ['*Double-click it'], 'Enter or Esc finishes', 'image pdf plan crop'],
        ['Free crop: close the outline', ['Enter', '*Right-click'], '', 'crop first point'],
        ['Free crop: point back / cancel', ['Backspace', '/', 'Esc'], '', 'crop last']]],
      ['Edit points', [
        ['Edit points', ['E', 'Enter'], 'Esc or Enter finishes', 'nodes vertices one shape selected', '[data-tool=node]'],
        ['Corner ↔ smooth (curve)', ['*Double-click a point']],
        ['Add a point', ['*Click an edge']],
        ['Add to the selected points', ['Shift + *Click a point']],
        ['All points', ['Ctrl + A']],
        ['Remove the selected points', ['Delete']],
        ['Bend one side only', ['Alt + *Drag a handle']],
        ['Split the line here', ['*Right-click a point'], '', 'break']]]] },
    { id: 'modify', name: 'Arrange & modify', secs: [
      ['Arrange', [
        ['One step forward / back', ['PgUp', '/', 'PgDn'], '', 'order page up down', ['#btnForward', null, '#btnBackward']],
        ['To the very front / back', ['Home', '/', 'End'], '', 'order', ['#btnToFront', null, '#btnToBack']],
        ['Mirror left – right', ['Shift + H'], '', 'flip', '#btnMirrorH'],
        ['Mirror top – bottom', ['Shift + V'], '', 'flip', '#btnMirrorV'],
        ['Group', ['Ctrl + G'], '', '', '#btnGroup'],
        ['Ungroup', ['Ctrl + Shift + G'], '', '', '#btnUngroup'],
        ['Join lines into one', ['J'], '', 'join'],
        ['Array of the selection', ['Shift + A'], 'or change the selected array', 'copies grid polar', '#btnArray'],
        ['Array panel: make / cancel', ['Enter', '/', 'Esc'], '', '', [null, null, '#arrClose']]]],
      ['Cut, Extend, Offset', [
        ['Cut', ['Shift + C'], 'click the red piece', 'trim', '#btnCut'],
        ['Extend', ['Shift + E'], 'click near the end', 'lengthen', '#btnExtend'],
        ['The other one while held', ['Shift'], 'in Cut or Extend'],
        ['Offset', ['Shift + O'], 'type the distance', 'parallel copy', '#btnOffset']]],
      ['Rotate and resize', [
        ['Rotate by reference: 15° steps', ['~hold', 'Shift'], '', 'straighten turn'],
        ['Resize by a factor: the middle', ['Enter'], 'before the click', 'scale'],
        ['Apply a typed angle, factor or length', ['Enter'], '', 'rotate resize scale real size'], // round 80: the length of Resize with two points
        ['Cancel Rotate, Resize, zero point', ['Esc'], 'everything goes back', 'straighten scale']]],
      ['Right-click an object', [
        ['Select all of its kind', ['*Right-click'], 'or apply its style to all'],
        ['Reverse direction', ['*Right-click'], 'line, arrow, polyline, conveyor', 'arrowheads swap'],
        ['Make pipe', ['*Right-click a line']],
        ['Another bend for one corner', ['*Right-click a pipe corner'], '', 'pipe']]]] }
  ];

  // Round 65b (his report: the wheel did not look centred on the mouse): the mouse is drawn in screen pixels for the
  // scaling, 12 x 12 CSS px (12 / 15 / 18 screen px), its outline an odd number of screen pixels wide (7 / 9 / 11), so
  // the 1 px wheel is exactly the middle pixel; pixelIcon leaves it alone (its viewBox is not its size) and placeMice puts
  // each one on whole screen pixels. (Drawn on an 11 px grid and redrawn by pixelIcon, the outline came out 8 and 10 px
  // wide at 125 / 150 % and the wheel sat half a pixel to the left.)
  function mouseSvg(d) {
    const S = Math.round(12 * d), W = 2 * Math.round((7 * d - 1) / 2) + 1, x0 = Math.floor((S - W) / 2), c = x0 + (W - 1) / 2 + 0.5;
    const w0 = Math.round(2 * d) + 0.5, wl = Math.max(2, Math.round(2 * d));
    return '<svg width="12" height="12" viewBox="0 0 ' + S + ' ' + S + '" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">' +
      '<rect x="' + (x0 + 0.5) + '" y="0.5" width="' + (W - 1) + '" height="' + (S - 1) + '" rx="' + (W - 1) / 2 + '"/><path d="M' + c + ' ' + w0 + 'v' + wl + '"/></svg>';
  }
  let MOUSE = mouseSvg(window.devicePixelRatio || 1);
  function placeMice() {
    const d = window.devicePixelRatio || 1, ms = Array.from(dlg.querySelectorAll('#helpList kbd.m svg'));
    ms.forEach(function (g) { g.style.left = g.style.top = ''; });
    const rs = ms.map(function (g) { return g.getBoundingClientRect(); });
    ms.forEach(function (g, i) {
      const r = rs[i];
      g.style.position = 'relative';
      g.style.left = (Math.round(r.left * d) / d - r.left).toFixed(5) + 'px';
      g.style.top = (Math.round(r.top * d) / d - r.top).toFixed(5) + 'px';
    });
  }
  // the window on whole screen pixels (round 65b): its width (960), padding and the rows above the switch are whole
  // numbers of CSS px that are multiples of 4, so with the window's corner on a whole screen pixel the switch track lands
  // on whole screen pixels at 100 / 125 / 150 % by itself (ui.js evenPills then sizes the pills inside it)
  function placeDlg() {
    if (!dlg.open) return;
    const d = window.devicePixelRatio || 1;
    dlg.style.margin = '';
    const r = dlg.getBoundingClientRect();
    const px = function (v) { return Math.max(0, Math.round(v * d) / d); };
    dlg.style.margin = px((innerHeight - r.height) / 2) + 'px 0 0 ' + px((innerWidth - r.width) / 2) + 'px';
    placeMice();
  }
  window.addEventListener('resize', placeDlg);
  window.addEventListener('dt-scale', function () { MOUSE = mouseSvg(window.devicePixelRatio || 1); if (dlg.open) { render(); placeDlg(); } });
  const LENS = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="2.5" width="9" height="9" rx="3"/><path d="M11 11l2.5 2.5"/></svg>';
  const esc = function (t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };

  // the text with every searched word marked
  function mark(text, words) {
    let h = esc(text);
    if (!words.length) return h;
    const re = new RegExp('(' + words.map(function (w) { return esc(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')', 'gi');
    return h.replace(re, '<mark>$1</mark>');
  }
  function keyHtml(alt) {
    if (alt[0] === '~') return '<span class="hW">' + esc(alt.slice(1)) + '</span>';
    return alt.split(' + ').map(function (p) {
      if (p[0] === '*') return '<kbd class="m">' + MOUSE + '<span>' + esc(p.slice(1)) + '</span></kbd>';
      return '<kbd>' + esc(p) + '</kbd>';
    }).join('<span class="hW">+</span>');
  }
  function keysHtml(k) {
    let h = '';
    k.forEach(function (a, i) {
      if (a === '/') { h += '<span class="hW">/</span>'; return; }
      if (i > 0 && k[i - 1] !== '/' && k[i - 1][0] !== '~' && a[0] !== '~') h += '<span class="hW">or</span>';
      h += keyHtml(a);
    });
    return h;
  }
  function keyWords(k) {
    return k.map(function (a) { return a.replace(/[*~]/g, '') + ' ' + a.replace(/[*~]/g, '').replace(/ \+ /g, '+'); }).join(' ');
  }
  function rowHtml(r, words) {
    return '<div class="hRow"><div class="hAct">' + mark(r[0], words) + (r[2] ? ' <span class="hNote">' + mark(r[2], words) + '</span>' : '') + '</div>' +
      '<div class="hKeys">' + keysHtml(r[1]) + '</div></div>';
  }

  // sections [{ title, rows }] into two columns of about the same height; a section cut in two shows its heading again
  // at the top of the second column
  function show(secs, words) {
    const list = $('helpList');
    if (!secs.length) { list.innerHTML = '<div class="hNone">No shortcut found. Esc clears the search.</div>'; return; }
    const items = []; // [section index, html] in order; a heading has row index -1
    secs.forEach(function (s, i) {
      items.push([i, -1, '<div class="hSec">' + esc(s.title) + '</div>']);
      s.rows.forEach(function (r, j) { items.push([i, j, rowHtml(r, words)]); });
    });
    list.innerHTML = '<div class="hCol">' + items.map(function (it) { return it[2]; }).join('') + '</div>';
    const els = Array.from(list.firstChild.children), end = list.firstChild.offsetHeight, top0 = els[0].offsetTop;
    const head = els[0].offsetHeight; // a repeated heading on top of the second column
    let best = items.length, bestH = Infinity;
    for (let i = 1; i < items.length; i++) {
      if (items[i - 1][1] === -1) continue; // never right after a heading
      const a = els[i].offsetTop - top0, b = end - a + (items[i][1] > 0 ? head : 0), h = Math.max(a, b);
      if (h < bestH - 0.5) { bestH = h; best = i; }
    }
    const first = items.slice(0, best).map(function (it) { return it[2]; }).join('');
    let second = items.slice(best).map(function (it) { return it[2]; }).join('');
    if (best < items.length && items[best][1] > 0) second = '<div class="hSec">' + esc(secs[items[best][0]].title) + '</div>' + second;
    list.innerHTML = '<div class="hCol">' + first + '</div><div class="hCol">' + second + '</div>';
  }

  const catBtns = $('helpCats'), find = $('helpFind');
  let cat = 'general';
  try { const c = localStorage.getItem('dt.helpCat'); if (CATS.some(function (x) { return x.id === c; })) cat = c; } catch (e) { /* storage not available */ }
  CATS.forEach(function (c) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = c.name; b.dataset.cat = c.id;
    b.onclick = function () { pick(c.id); };
    catBtns.appendChild(b);
  });
  $('helpLens').innerHTML = LENS;

  function secsOf(c) { return c.secs.map(function (s) { return { title: s[0], rows: s[1] }; }); }
  function pick(id) {
    cat = id;
    try { localStorage.setItem('dt.helpCat', id); } catch (e) { /* this window only */ }
    if (find.value) find.value = '';
    render();
  }
  function render() {
    const q = find.value.trim().toLowerCase(), words = q ? q.split(/\s+/) : [];
    catBtns.querySelectorAll('button').forEach(function (b) { b.classList.toggle('active', !q && b.dataset.cat === cat); });
    dlg.classList.toggle('searching', !!q);
    if (!q) { show(secsOf(CATS.find(function (c) { return c.id === cat; })), []); placeMice(); return; }
    const out = [];
    CATS.forEach(function (c) {
      c.secs.forEach(function (s) {
        const rows = s[1].filter(function (r) {
          const hay = (r[0] + ' ' + (r[2] || '') + ' ' + (r[3] || '') + ' ' + keyWords(r[1])).toLowerCase();
          return words.every(function (w) { return hay.indexOf(w) >= 0; });
        });
        if (rows.length) out.push({ title: c.name + ' · ' + s[0], rows: rows });
      });
    });
    show(out, words);
    placeMice();
  }
  // the list as high as the tallest category, so the window does not change size with the switch (a longer search
  // result scrolls inside); measured each time the window opens (the font may have loaded since)
  function fitHeight() {
    const list = $('helpList');
    list.style.height = 'auto'; list.style.overflowY = 'hidden'; // no scroll bar while measuring (it would narrow the columns)
    let h = 0;
    CATS.forEach(function (c) { show(secsOf(c), []); h = Math.max(h, list.scrollHeight); });
    list.style.height = Math.ceil(h / 4) * 4 + 'px'; list.style.overflowY = '';
  }
  find.addEventListener('input', render);
  find.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); } // not "Close" (the dialog's Enter = its blue button)
    if (e.key === 'Escape' && find.value) { e.preventDefault(); e.stopPropagation(); find.value = ''; render(); }
  });
  dlg.addEventListener('cancel', function (e) { // Esc: first clears the search, then closes
    if (find.value) { e.preventDefault(); find.value = ''; render(); }
  });
  $('btnHelp').onclick = function () {
    try { const c = localStorage.getItem('dt.helpCat'); cat = CATS.some(function (x) { return x.id === c; }) ? c : 'general'; } catch (e) { /* storage not available */ } // Settings: Import / Reset
    find.value = '';
    dlg.showModal();
    MOUSE = mouseSvg(window.devicePixelRatio || 1);
    fitHeight();
    render();
    placeDlg();
    find.focus();
  };
  // Round 83: the shortcut of a control for its tip (ui-tips.js), from the rows above that name it; '' when it has none
  const CTL = [];
  function isKey(a) { return a !== '/' && a[0] !== '*' && a[0] !== '~'; }
  CATS.forEach(function (c) {
    c.secs.forEach(function (s) {
      s[1].forEach(function (r) {
        if (typeof r[4] === 'string') { const k = r[1].find(isKey); if (k) CTL.push([r[4], k]); }
        else if (r[4]) r[4].forEach(function (sel, i) { if (sel && isKey(r[1][i])) CTL.push([sel, r[1][i]]); });
      });
    });
  });
  function keysFor(el) {
    for (const c of CTL) if (el.matches(c[0])) return c[1];
    return '';
  }
  DT.help = { cats: CATS, pick: pick, keysFor: keysFor }; // cats, pick: for tests
})();
