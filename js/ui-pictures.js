'use strict';
/*
 * ui-pictures.js - the Image / PDF group of the style bar: Crop (its hover panel), Background, Lines (colours and the
 * line colour), Fill inside, the opacity field and the thinnest line of PDF plans.
 */
(function () {
  const DT = window.DT, U = DT.uiShared;
  // from the ui files before this one
  const $ = U.$, ICON = U.ICON, PALETTES = U.PALETTES, addBtn = U.addBtn, apply = U.apply,
    buildSwatches = U.buildSwatches, closePops = U.closePops, hoverPanel = U.hoverPanel, mark = U.mark,
    opacityTyped = U.opacityTyped, pctOf = U.pctOf, popup = U.popup, rowOff = U.rowOff, setVal = U.setVal,
    single = U.single, svg = U.svg, typed = U.typed;

  // ---------- pictures and plans ----------
  function pictures() { return DT.selected().filter(function (x) { return x.type === 'image'; }); }
  // ---------- Crop (round 35b, his wish): one button, its forms in a panel that shows while the mouse rests on it ----------
  // The button crops with the form chosen last (DT.cropMode, picedit.js; Rectangle at first); a click while cropping ends it.
  const cropBtn = $('btnCrop'), cropPop = $('cropPop');
  let cropHover = false, cropShown = '';
  [['rect', 'crop', 'Rectangle', 'Drag the edges of the frame'],
    ['free', 'freecrop', 'Free shape', 'Click points or draw around the part to keep']].forEach(function (m) {
    addBtn($('cropBtns'), svg(ICON[m[1]], 20) + '<div><b>' + m[2] + '</b><span>' + m[3] + '</span></div>', m[3], m[0], function () {
      DT.setCropMode(m[0]);
      DT.startCropMode(single());
      if (cropHover) refreshCropPop(); // round 37e: stays open like the other hover panels; it closes when the mouse leaves
    });
  });
  $('cropBtns').appendChild(document.createElement('hr'));
  addBtn($('cropBtns'), svg(ICON.uncrop, 20) + '<div><b>Show everything again</b><span>Remove the crop (also a free shape)</span></div>',
    'The whole image or plan shows again', 'reset', function () { DT.resetCrop(single()); if (cropHover) refreshCropPop(); });
  hoverPanel(cropBtn, cropPop, function (on) { cropHover = on; refreshCropPop(); }, function () { return !cropBtn.disabled; }); // round 49: one at a time
  function refreshCropPop() {
    cropPop.classList.toggle('open', cropHover);
    if (!cropHover) return;
    const r = cropBtn.getBoundingClientRect(), one = single();
    cropPop.style.left = Math.max(4, Math.min(r.left, window.innerWidth - cropPop.offsetWidth - 4)) + 'px';
    cropPop.style.top = r.bottom + 4 + 'px';
    mark($('cropBtns'), DT.tool === 'fcrop' ? 'free' : DT.tool === 'crop' ? 'rect' : DT.cropMode);
    const can = !!(one && DT.isPic(one) && !one.locked);
    $('cropBtns').querySelectorAll('[data-v=rect], [data-v=free]').forEach(function (b) { b.disabled = !can; });
    $('cropBtns').querySelector('[data-v=reset]').disabled = !(one && DT.isPic(one) && DT.isCropped(one));
  }
  function showCropBtn() { // the button shows the form chosen last
    if (cropShown === DT.cropMode) return;
    cropShown = DT.cropMode;
    cropBtn.innerHTML = svg(ICON[cropShown === 'free' ? 'freecrop' : 'crop'], 16) + 'Crop';
  }
  // round 37d (his report: after the click the panel was gone, so the form could only be changed by leaving the button and
  // coming back): the panel stays open while the mouse is on the button or the panel, and picking the other form there
  // switches the crop that has just started; it closes when the mouse leaves, as before. Round 37e (his rule for every
  // hover panel: a click never closes it, only leaving it does): picking a form or Show everything again keeps it open too
  cropBtn.onclick = function () {
    if (DT.tool === 'crop' || DT.tool === 'fcrop') DT.setTool('select');
    else DT.startCropMode(single());
    if (cropHover) refreshCropPop();
  };

  // ---------- Background (round 35b): what becomes see-through; pictures only (a plan is a white page) ----------
  function onePicture() { const p = pictures(); return p.length ? p[0] : null; }
  function bgMode(s) { return !s ? '' : DT.keyColorOf(s) ? (s.keyAuto ? 'auto' : 'pick') : s.whiteKey ? 'white' : 'none'; }
  [['none', 'None', 'Nothing is see-through'],
    ['white', 'White', 'White and near-white become see-through (screenshots with a white background)'],
    ['auto', 'Auto', 'The tool finds the background colour itself (the most common colour along the edges of the image) and makes it see-through'],
    ['pick', 'Pick<br>colour\u2026', 'Then click the background of the image: that colour becomes see-through']].forEach(function (m) {
    addBtn($('bgBtns'), m[1], m[2], m[0], function () {
      if (m[0] === 'none') return apply({ whiteKey: false, keyColor: '', keyAuto: false });
      if (m[0] === 'white') return apply({ whiteKey: true, keyColor: '', keyAuto: false });
      if (m[0] === 'pick') { closePops(); return DT.tool === 'keypick' ? DT.setTool('select') : DT.startKeyPick(onePicture()); }
      let found = 0; // Auto: each picture its own background colour
      for (const x of pictures()) {
        const c = DT.autoKeyColor(x);
        if (!c) continue;
        Object.assign(x, { keyColor: c, keyAuto: true, whiteKey: false });
        if (x.keyTol == null) x.keyTol = DT.KEY_TOL;
        found++;
      }
      if (!found) return DT.toast('No background colour found along the edges of the image. Use "Pick colour…" and click the background.');
      DT.commit();
    });
  });
  $('btnBg').innerHTML = svg(ICON.bg, 16) + 'Background';
  popup($('btnBg'), $('bgPop'));
  $('picOpacity').onchange = function () {
    const v = opacityTyped(this);
    if (!isNaN(v)) apply({ opacity: v }); else DT.refresh();
  };

  // ---------- colours of the selected pictures and plans ----------
  // round 37b (his wish: narrower menus): the long options of the Mode rows on two lines
  const COLORS = [['', 'Original', 'The colours as they are'], ['grey', 'Grey', 'Shades of grey'],
    ['bw', 'Black and<br>white', 'Pure black and white, for scans and line drawings; "Turns black" below sets what turns black'],
    ['invert', 'Invert', 'Light and dark swapped, colours kept: a dark AutoCAD background turns light, the lines dark. Then make the Background see-through.']];
  function showColorPanel(o) { // o: a picture or a plan
    mark($('linesModeBtns'), (o && o.colors) || '');
    // round 37: Original or One colour; on Original the colours are greyed (a click on one still gives the lines that colour)
    const tint = DT.tintOf(o);
    if (tint) { lastTint = tint; try { localStorage.setItem('dt.lastTint', tint); } catch (e) { /* this window only */ } }
    mark($('tintModeBtns'), tint ? 'one' : '');
    mark($('picTintSw'), tint);
    rowOff($('tintSwRow'), !tint, 'Original: the lines keep their own colours.');
    const bw = !!(o && o.colors === 'bw');
    rowOff($('bwRow'), !bw, 'Only for Black and white: choose it in Mode above.');
    $('bwLevelIn').disabled = !bw;
    setVal($('bwLevelIn'), String(Math.round(DT.bwLevelOf(o) * 100)));
  }
  // the icons inside the fields of these menus (13 px grid like the other field icons)
  document.querySelector('.bwk').innerHTML = svg('<circle cx="6.5" cy="6.5" r="5"/><path d="M6.5 1.5a5 5 0 0 1 0 10z" fill="currentColor"/>', 13, 13);
  document.querySelector('.plk').innerHTML = svg('<rect x="1" y="5" width="11" height="3" fill="currentColor" stroke="none"/>', 13, 13);
  document.querySelector('.gapk').innerHTML = svg('<path d="M.5 6.5h4M8.5 6.5h4M4.5 3.5v6M8.5 3.5v6"/>', 13, 13);
  $('btnLines').innerHTML = svg(ICON.lines, 16) + 'Lines'; // round 35b: was "Colours"
  popup($('btnLines'), $('picColorPop'));
  for (const c of COLORS) addBtn($('linesModeBtns'), c[1], c[2], c[0], function () { apply({ colors: c[0] }); });
  // black and white: what turns black, in % (round 35c: a field, was a slider; stored 0.05 to 0.95)
  $('bwLevelIn').onchange = function () {
    const v = typed(this, DT.parseNum(this.dataset.now), pctOf);
    if (isFinite(v)) apply({ bwLevel: Math.min(95, Math.max(5, Math.round(v))) / 100 }); else DT.refresh();
  };
  // line colour (round 19): the lines in one colour, on top of the colours above. Round 37 (his wish): a switch Original /
  // One colour instead of the "none" square. One colour takes the colour the image had before Original was chosen (this
  // session), else the line colour used last, else the black of the text palette.
  let lastTint = '';
  try { lastTint = DT.tintOf({ tint: localStorage.getItem('dt.lastTint') }); } catch (e) { /* storage not available */ }
  const tintWas = {}; // id -> its colour before Original
  function tintables() { return DT.selected().filter(function (x) { return DT.accepts(x, 'tint'); }); }
  addBtn($('tintModeBtns'), 'Original', 'The lines keep their own colours', '', function () {
    for (const x of tintables()) if (DT.tintOf(x)) tintWas[x.id] = DT.tintOf(x);
    apply({ tint: '' });
  });
  addBtn($('tintModeBtns'), 'One colour', 'The lines in one colour: pick it below', 'one', function () {
    const o = tintables()[0];
    if (o && DT.tintOf(o)) return;
    apply({ tint: (o && tintWas[o.id]) || lastTint || PALETTES.text.cur[0] });
  });
  buildSwatches($('picTintSw'), 'tint', false, null, '', true);
  // ---------- round 35: tolerance of the see-through colour, and Fill inside (pictures) ----------
  popup($('btnFill'), $('fillPop'));
  $('keyTol').onchange = function () {
    const v = typed(this, DT.parseNum(this.dataset.now), pctOf);
    if (isFinite(v)) apply({ keyTol: Math.min(60, Math.max(0, Math.round(v))) / 100 }); else DT.refresh();
  };
  buildSwatches($('picFillSw'), 'inFill', false); // round 37: no "none" square, Off in the mode row is it
  // round 36: Off in the mode row does what the "none" swatch did
  // round 37c (his report: Off and Pick areas were marked together while picking): Off ends picking
  // round 42: All and Pick areas both take the bucket (All: Shift + click takes areas out) and the menu stays open, so
  // Close gaps can be changed while picking
  const endFillPick = function () { if (DT.tool === 'fillpick') DT.setTool('select'); };
  addBtn($('fillModeBtns'), 'Off', 'No fill inside', 'off', function () { endFillPick(); apply({ inFill: 'none' }); });
  [['all', 'All', 'Every area enclosed by the lines gets the colour at once; the outside stays as it is. Then Shift + click or drag over areas to leave them empty.'],
    ['pick', 'Pick<br>areas', 'Click or drag over enclosed areas of the image to fill them; Shift + click or drag empties them']].forEach(function (m) {
    addBtn($('fillModeBtns'), m[1], m[2], m[0], function () {
      const p = { inFillMode: m[0] }, s = onePicture();
      if (s && !DT.inFillOf(s)) p.inFill = DT.IN_FILL; // a mode needs a colour: the blue until another one is picked
      apply(p);
      DT.startFillPick(onePicture());
    });
  });
  // round 42: Clear areas, all picked areas at once (one undo step)
  $('btnClearAreas').innerHTML = svg(ICON.trash, 16) + 'Clear areas';
  $('btnClearAreas').onclick = function () {
    for (const x of pictures()) if (x.type === 'image' && x.inFillMode === 'pick') x.inSeeds = [];
    DT.commit();
  };
  $('inFillOpacity').onchange = function () {
    const v = opacityTyped(this);
    if (!isNaN(v)) apply({ inFillOpacity: v }); else DT.refresh();
  };
  // gap closing in pixels (round 35c: a field, was a slider); Up / Down and the wheel show the result at once, so a leak is seen
  $('inGapIn').onchange = function () {
    const v = typed(this, DT.parseNum(this.dataset.now), pctOf);
    if (isFinite(v)) apply({ inGap: Math.min(DT.IN_GAPS, Math.max(0, Math.round(v))) }); else DT.refresh();
  };
  function showPicFill(images) {
    const s = images[0] || null, key = DT.keyColorOf(s), fill = DT.inFillOf(s);
    // the buttons show what is on: Background and Lines blue, Fill with its colour in the icon
    $('btnBg').classList.toggle('active', images.some(function (x) { return x.whiteKey || DT.keyColorOf(x); }));
    $('btnFill').classList.toggle('active', !!fill);
    $('btnFill').innerHTML = svg('<rect x="2.5" y="2.5" width="11" height="11" rx="1.5"' + (fill ? ' fill="' + fill + '"' : '') + '/>', 16) + 'Fill';
    if (!s) { $('bgPop').classList.remove('open'); $('fillPop').classList.remove('open'); return; }
    mark($('bgBtns'), DT.tool === 'keypick' ? 'pick' : bgMode(s));
    const noKey = 'Only for a see-through colour: choose Auto or Pick colour… in Mode above.';
    rowOff($('keyColRow'), !key, noKey);
    rowOff($('keyTolRow'), !key, noKey);
    $('keySw').style.background = key ? DT.keyShown(s) : '';
    $('keySw').title = key ? 'See-through: ' + key + (DT.keyShown(s) !== key ? ' (shown as ' + DT.keyShown(s) + ' after the Lines settings)' : '') : '';
    $('keyTol').disabled = !key;
    setVal($('keyTol'), String(Math.round(DT.keyTolOf(s) * 100))); // greyed with its value, like the other rows (round 36)
    mark($('picFillSw'), fill);
    // one at a time (round 37c); while picking without a fill yet (undone back to before it) Pick areas
    mark($('fillModeBtns'), fill ? (s.inFillMode === 'pick' ? 'pick' : 'all') : DT.tool === 'fillpick' ? 'pick' : 'off');
    // round 42 (his report: Close gaps greyed while picking): Opacity and Close gaps apply while picking too, also before
    // the first area is filled
    const on = !!fill || DT.tool === 'fillpick', noFill = 'Only with a fill: choose All or Pick areas first.';
    rowOff($('inOpRow'), !on, noFill);
    $('inFillOpacity').disabled = !on;
    setVal($('inFillOpacity'), String(Math.round(DT.inFillOpacityOf(s) * 100)));
    rowOff($('inGapRow'), !on, noFill);
    $('inGapIn').disabled = !on;
    const picks = fill && s.inFillMode === 'pick' ? (s.inSeeds || []).length : 0;
    rowOff($('inPickRow'), !picks, fill && s.inFillMode === 'pick' ? 'No areas are picked yet.' : 'Only for Pick areas.');
    $('btnClearAreas').disabled = !picks;
    $('inPickCount').textContent = picks ? picks + (picks === 1 ? ' area' : ' areas') : fill && s.inFillMode !== 'pick' ? 'All enclosed areas' : 'None';
    setVal($('inGapIn'), String(DT.inGapOf(s)));
  }

  // thinnest line of PDF plans in mm on paper (round 35c: a field, was a slider of 8 steps; Up / Down and the wheel step
  // through those, any value from 0.02 to 1 can be typed)
  $('planLineIn').onchange = function () {
    const v = typed(this, DT.parseNum(this.dataset.now), pctOf);
    if (isFinite(v) && v > 0) apply({ lineW: Math.min(1, Math.max(0.02, Math.round(v * 1000) / 1000)) }); else DT.refresh();
  };
  function showPlanLine(sel) {
    const p = sel.find(DT.isPdfPlan);
    rowOff($('planLineRow'), !p, 'Only for PDF plans: an image or a plan made from an image has no lines to thicken.');
    $('planLineIn').disabled = !p;
    setVal($('planLineIn'), p ? DT.planLineOf(p).toFixed(2).replace(/(\.\d*?[1-9])0+$/, '$1') : '');
  }

  // for the other ui files
  Object.assign(U, { refreshCropPop: refreshCropPop, showColorPanel: showColorPanel, showCropBtn: showCropBtn,
    showPicFill: showPicFill, showPlanLine: showPlanLine });
  Object.defineProperty(U, 'cropHover', { get: function () { return cropHover; } }); // changes here, read by ui-refresh.js
})();
