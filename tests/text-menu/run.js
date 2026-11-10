// tests/text-menu/run.js: the Text menu (behind the "A" button) switches Bold / Italic / Underline on AND off again, and
// Align / Vertical / Colour act on what they show, for every kind of object with text (round 56).
//
//   node tests/text-menu/run.js            from file:// (as he opens it)
//   set DTURL=http://localhost:8765/ & node tests/text-menu/run.js    from the test server
//
// His report (round 56): on a pipe label the tiles went on but never off again. Cause: the tiles showed the first selected
// object with text, the click read the first one with typed text (a pipe's label "DN250" is not typed text), so the click
// read the style for the next object (off) and set "on" each time. Fixed in ui.js (textOwner): showing and clicking read
// the same object. This test clicks the real tiles with the mouse in a headless Edge (its own profile, deleted afterwards)
// and checks for each case: the objects change, the tile turns blue and grey again, one undo step per click (Ctrl+Z / Ctrl+Y
// with the keys), and the style survives save and open. Prints one line per check and "All passed" or the failures.
// Needs Node 22+ and Edge (tests/pixels/cdp.js). Never saves a file.
const { launch, sleep } = require('../pixels/cdp.js');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const URL = process.env.DTURL || 'file:///' + path.join(ROOT, 'index.html').replace(/\\/g, '/').split('/').map(encodeURIComponent).join('/').replace(/^([A-Za-z])%3A/, '$1:');
const FMT = ['bold', 'italic', 'underline'];
let fails = 0, passes = 0;
function check(ok, what) { if (ok) passes++; else fails++; console.log((ok ? '  ok   ' : '  FAIL ') + what); }

(async function () {
  const b = await launch(1, Number(process.env.DTPORT || 9733), 1700, 1000);
  const errors = [];
  b.handlers.push((d) => { if (d.method === 'Runtime.exceptionThrown') errors.push(JSON.stringify(d.params.exceptionDetails).slice(0, 300)); });
  try {
    await b.send('Page.navigate', { url: URL });
    for (let i = 0; i < 100; i++) { try { if (await b.evalJs('document.readyState === "complete" && !!(window.DT && DT.ui && DT.io)')) break; } catch (e) {} await sleep(150); }
    await sleep(500);
    await b.send('Page.startScreencast', { format: 'jpeg', quality: 10, maxWidth: 200, everyNthFrame: 1 }).catch(() => {});
    const js = (e) => b.evalJs(e);
    const frames = () => js('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => r(1), 30))))');
    const center = async (sel) => js('(function(){ const e = document.querySelector(' + JSON.stringify(sel) + '); if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? [r.left + r.width / 2, r.top + r.height / 2] : null; })()');
    const click = async (sel) => {
      const c = await center(sel);
      if (!c) throw new Error('not visible: ' + sel);
      await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: c[0], y: c[1] });
      await b.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: c[0], y: c[1], button: 'left', buttons: 1, clickCount: 1 });
      await b.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: c[0], y: c[1], button: 'left', buttons: 0, clickCount: 1 });
      await frames();
    };
    const key = async (k, code, vk, mod) => {
      await b.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: k, code: code, windowsVirtualKeyCode: vk, modifiers: mod || 0 });
      await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: code, windowsVirtualKeyCode: vk, modifiers: mod || 0 });
      await frames();
    };
    const undo = () => key('z', 'KeyZ', 90, 2), redo = () => key('y', 'KeyY', 89, 2);
    const openMenu = async () => { if (!(await js('document.getElementById("textPop").classList.contains("open")'))) await click('#btnTextColor'); };
    const tile = (row, v) => '#' + row + ' button[data-v="' + v + '"]';
    const tileOn = (row, v) => js('document.querySelector(' + JSON.stringify(tile(row, v)) + ').classList.contains("active")');
    const rowOff = (id) => js('!!(document.getElementById("' + id + '") || { classList: { contains: () => false } }).classList.contains("off")');
    const prop = (id, k) => js('(function(){ const s = DT.byId(' + JSON.stringify(id) + '); return s ? (s[' + JSON.stringify(k) + '] == null ? null : s[' + JSON.stringify(k) + ']) : "gone"; })()');
    const select = async (ids) => { await js('DT.ui.closePops(); DT.setTool("select"); DT.sel = new Set(' + JSON.stringify(ids) + '); DT.refresh(); 1'); await frames(); await openMenu(); };

    // the objects, in drawing order (the first selected object is the first in the drawing): a pipe with its label, a text,
    // a rectangle with a label, a rectangle without one, a closed polyline with a label, a conveyor, a dimension, a line
    const ids = await js(`(function(){
      DT.setTool('rect'); DT.setTool('select'); // the style for the next object is the rectangle's (not the pipe's): the old bug showed then
      const add = function (s) { s.id = DT.newId(); DT.doc.shapes.push(s); return s.id; };
      const st = { stroke: '#111827', strokeWidth: 0.5, dash: 'solid', fill: 'none', fillOpacity: 1, textH: 3.5, textColor: '#111827', bold: false, italic: false, underline: false };
      const ln = { id: DT.newId(), type: 'line', x1: 0, y1: 0, x2: 3000, y2: 0, stroke: '#111827', strokeWidth: 0.5, dash: 'solid' };
      DT.doc.shapes.push(ln);
      const pipe = DT.makePipe(ln); pipe.pipe.label = true;
      const r = {
        pipe: pipe.id,
        text: add(Object.assign({}, st, { type: 'text', x: 0, y: 800, rot: 0, text: 'Tank 1', align: 'left', stroke: 'none' })),
        box: add(Object.assign({}, st, { type: 'box', kind: 'rect', x: 1500, y: 1500, w: 1200, h: 600, rot: 0, text: 'Pump', align: '', valign: '' })),
        empty: add(Object.assign({}, st, { type: 'box', kind: 'rect', x: 3500, y: 1500, w: 800, h: 600, rot: 0, text: '', align: '', valign: '' })),
        poly: add(Object.assign({}, st, { type: 'poly', closed: true, contours: [[{ x: 0, y: 2500 }, { x: 1000, y: 2500 }, { x: 500, y: 3300 }]], text: 'Silo', align: '', valign: '' })),
        conv: add(DT.makeConv({ x: 0, y: 4500 }, { x: 4000, y: 4500 }, DT.toolStyle('conv'))),
        call: add(Object.assign(DT.makeCall({ x: 5000, y: 2000 }, { x: 5600, y: 1400 }, DT.toolStyle('call'), 'circle'), { textH: 3.5 })), // round 64: callouts
        note: add(Object.assign(DT.makeCall({ x: 5000, y: 4000 }, { x: 5600, y: 3500 }, DT.toolStyle('call'), 'note'), { textH: 3.5, text: 'Pump house' })),
        height: add(Object.assign(DT.makeCall({ x: 5000, y: 6000 }, { x: 5000, y: 6000 }, DT.toolStyle('call'), 'hsec'), { textH: 3.5, text: '+2.75' })), // round 114: a height mark
        dim: add(Object.assign({}, st, { type: 'dim', x1: 0, y1: 6000, x2: 3000, y2: 6000, offset: 0, text: '', decimals: null })),
        line: add({ type: 'line', x1: 0, y1: 7000, x2: 3000, y2: 7000, stroke: '#111827', strokeWidth: 0.5, dash: 'solid' })
      };
      DT.commit(); DT.fit(); return r; })()`);
    const kinds = { pipe: 'a pipe label', text: 'a text', box: 'a label in a box', empty: 'a box without a label', poly: 'a label in a closed polyline', conv: 'a conveyor label', call: 'a callout number', note: 'a callout note', height: 'a height mark', dim: 'a dimension' };

    // 1. Bold / Italic / Underline on and off on each kind alone, one undo step per click, Undo / Redo with the keys
    for (const kd of Object.keys(kinds)) {
      console.log('Format on ' + kinds[kd]);
      await select([ids[kd]]);
      check(!(await rowOff('textFmtRow')), 'the Format row is not greyed');
      for (const k of FMT) {
        await click(tile('textFmtBtns', k));
        check((await prop(ids[kd], k)) === true && (await tileOn('textFmtBtns', k)), k + ': first click on, tile blue');
        await click(tile('textFmtBtns', k));
        check(!(await prop(ids[kd], k)) && !(await tileOn('textFmtBtns', k)), k + ': second click off, tile grey');
        await undo();
        check((await prop(ids[kd], k)) === true && (await tileOn('textFmtBtns', k)), k + ': Ctrl+Z gives one step back (on)');
        await undo();
        check(!(await prop(ids[kd], k)) && !(await tileOn('textFmtBtns', k)), k + ': Ctrl+Z again (off, as before)');
        await redo(); await redo();
        check(!(await prop(ids[kd], k)) && !(await tileOn('textFmtBtns', k)), k + ': Ctrl+Y twice (off again)');
      }
    }

    // 2. several selected at once, of mixed kinds (the pipe first): the first one decides what shows, a click sets the opposite on all
    console.log('Format on a pipe + a text + a conveyor + a callout + a dimension + a line (the pipe first)');
    await js('(function(){ DT.byId(' + JSON.stringify(ids.text) + ').bold = true; DT.commit(); return 1; })()'); // the text bold, the pipe not
    const mix = [ids.pipe, ids.text, ids.conv, ids.call, ids.dim, ids.line];
    await select(mix);
    check(!(await tileOn('textFmtBtns', 'bold')), 'bold shows the pipe\'s (off), not the text\'s');
    await click(tile('textFmtBtns', 'bold'));
    check((await prop(ids.pipe, 'bold')) && (await prop(ids.text, 'bold')) && (await prop(ids.conv, 'bold')) && (await prop(ids.call, 'bold')) && (await prop(ids.dim, 'bold')) && (await tileOn('textFmtBtns', 'bold')), 'first click: all bold, tile blue');
    await click(tile('textFmtBtns', 'bold'));
    check(!(await prop(ids.pipe, 'bold')) && !(await prop(ids.text, 'bold')) && !(await prop(ids.conv, 'bold')) && !(await prop(ids.call, 'bold')) && !(await prop(ids.dim, 'bold')) && !(await tileOn('textFmtBtns', 'bold')), 'second click: none bold, tile grey');
    for (const k of ['italic', 'underline']) {
      await click(tile('textFmtBtns', k)); const on = (await prop(ids.pipe, k)) && (await prop(ids.text, k)) && (await tileOn('textFmtBtns', k));
      await click(tile('textFmtBtns', k)); const off = !(await prop(ids.pipe, k)) && !(await prop(ids.text, k)) && !(await tileOn('textFmtBtns', k));
      check(on && off, k + ': on and off again on all');
    }

    // 3. Align: shows and changes the first object that takes it; greyed where none does (pipe, conveyor, dimension labels are centred)
    console.log('Align');
    for (const kd of ['pipe', 'conv', 'call', 'note', 'height', 'dim']) { await select([ids[kd]]); check(await rowOff('textAlignRow'), 'greyed for ' + kinds[kd] + ' alone'); }
    await select([ids.pipe, ids.text]);
    check(!(await rowOff('textAlignRow')) && (await tileOn('textAlignBtns', 'left')), 'a pipe + a text: shows the text\'s (left)');
    await click(tile('textAlignBtns', 'right'));
    check((await prop(ids.text, 'align')) === 'right' && (await tileOn('textAlignBtns', 'right')), 'a pipe + a text: Right sets the text right, Right lights');
    await click(tile('textAlignBtns', 'left'));
    check((await prop(ids.text, 'align')) === 'left' && (await tileOn('textAlignBtns', 'left')), 'a pipe + a text: back to Left');
    await select([ids.box]);
    await click(tile('textAlignBtns', 'left'));
    check((await prop(ids.box, 'align')) === 'left' && (await tileOn('textAlignBtns', 'left')), 'a label in a box: Left');
    await click(tile('textAlignBtns', 'center'));
    check((await prop(ids.box, 'align')) === 'center' && (await tileOn('textAlignBtns', 'center')), 'a label in a box: Centre');

    // 4. Vertical: only labels in shapes; a pipe or text selected with a box does not grey it
    console.log('Vertical');
    for (const kd of ['pipe', 'text', 'conv', 'call', 'note', 'height', 'dim']) { await select([ids[kd]]); check(await rowOff('textVRow'), 'greyed for ' + kinds[kd] + ' alone'); }
    await select([ids.pipe, ids.box]);
    check(!(await rowOff('textVRow')) && (await tileOn('textVBtns', 'middle')), 'a pipe + a box: not greyed, shows the box\'s (middle)');
    await click(tile('textVBtns', 'top'));
    check((await prop(ids.box, 'valign')) === 'top' && (await tileOn('textVBtns', 'top')), 'a pipe + a box: Top sets the box, Top lights');
    await select([ids.poly]);
    await click(tile('textVBtns', 'bottom'));
    check((await prop(ids.poly, 'valign')) === 'bottom' && (await tileOn('textVBtns', 'bottom')), 'a closed polyline: Bottom');

    // 5. Text colour: shows the first object with text, a click colours all of them
    console.log('Text colour');
    // two colours of the text palette: the pipe (first) gets c1, the text keeps black; then a click on c2
    const [c1, sw] = await js('(function(){ const bs = Array.from(document.querySelectorAll("#textSw button.place")).filter(b => b.dataset.v.toLowerCase() !== "#111827"); bs[3].id = "__sw"; return [bs[1].dataset.v.toLowerCase(), bs[3].dataset.v.toLowerCase()]; })()');
    await js('(function(){ DT.byId(' + JSON.stringify(ids.pipe) + ').textColor = ' + JSON.stringify(c1) + '; DT.byId(' + JSON.stringify(ids.text) + ').textColor = "#111827"; DT.commit(); return 1; })()');
    await select([ids.pipe, ids.text]);
    check((await js('(document.querySelector("#textSw button.active") || {}).dataset?.v?.toLowerCase()')) === c1, 'a pipe + a text: shows the pipe\'s colour (the first)');
    await click('#__sw');
    await openMenu();
    check((await prop(ids.text, 'textColor')).toLowerCase() === sw && (await prop(ids.pipe, 'textColor')).toLowerCase() === sw && (await js('document.getElementById("__sw").classList.contains("active")')), 'a click colours both and marks the colour');
    await select([ids.line]);
    check((await rowOff('textFmtRow')) && (await rowOff('textAlignRow')) && (await rowOff('textColRow')), 'a line alone: Format, Align and Colour greyed');

    // 6. nothing selected: the style for the next object (here the Text tool's)
    console.log('Nothing selected (the style for the next text)');
    await js('DT.ui.closePops(); DT.sel = new Set(); DT.setTool("text"); DT.refresh(); 1'); await frames(); await openMenu();
    check(!(await rowOff('textFmtRow')), 'the Format row is not greyed');
    for (const k of FMT) {
      await click(tile('textFmtBtns', k));
      const on = (await js('DT.toolStyle("text").' + k)) === true && (await tileOn('textFmtBtns', k));
      await click(tile('textFmtBtns', k));
      const off = (await js('DT.toolStyle("text").' + k)) === false && !(await tileOn('textFmtBtns', k));
      check(on && off, k + ': on and off for the next text');
    }
    await js('DT.setTool("select"); 1');

    // 7. save and open: the pipe's label bold and underlined, opened again from the saved text
    console.log('Save and open');
    await select([ids.pipe]);
    await click(tile('textFmtBtns', 'bold')); await click(tile('textFmtBtns', 'underline'));
    await js('(async function(){ const t = JSON.stringify(DT.docForSave()); await DT.io.loadDoc(JSON.parse(t), "round56-test.dtool"); return 1; })()');
    await frames();
    check((await prop(ids.pipe, 'bold')) === true && (await prop(ids.pipe, 'underline')) === true && !(await prop(ids.pipe, 'italic')), 'the pipe label is bold and underlined after opening');
    await select([ids.pipe]);
    check((await tileOn('textFmtBtns', 'bold')) && (await tileOn('textFmtBtns', 'underline')) && !(await tileOn('textFmtBtns', 'italic')), 'and the tiles show it');
    await click(tile('textFmtBtns', 'bold'));
    check(!(await prop(ids.pipe, 'bold')) && !(await tileOn('textFmtBtns', 'bold')), 'and Bold goes off again');

    check(errors.length === 0, 'no errors in the page' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await js('DT.tabs.all().forEach(t => t.dirty = false); DT.dirty = false; 1').catch(() => {});
  } catch (e) {
    fails++; console.log('  FAIL the test stopped: ' + e.message);
  } finally {
    await b.close();
  }
  console.log(fails ? fails + ' failed, ' + passes + ' passed' : 'All passed (' + passes + ' checks)');
  process.exitCode = fails ? 1 : 0;
})();
