'use strict';
/*
 * ui-refresh.js - refresh(): keeps every control of the bars and menus in step with the selection and the tool, and
 * writes the bottom bar (hint, selection info, mouse position). At its end DT.ui, the part the other files use.
 */
(function () {
  const DT = window.DT, U = DT.uiShared;
  // from the ui files before this one
  const $ = U.$, GRIP_HINT = U.GRIP_HINT, HINTS = U.HINTS, allLocked = U.allLocked, askCalibration = U.askCalibration,
    closePops = U.closePops, contextMenu = U.contextMenu, cornerBoxes = U.cornerBoxes,
    hasText = U.hasText, hoverPanelsOpen = U.hoverPanelsOpen, hpCloseAll = U.hpCloseAll, lineAng = U.lineAng,
    lineLen = U.lineLen, lockables = U.lockables, mark = U.mark, menu = U.menu, nameSnap = U.nameSnap,
    openDialog = U.openDialog, openPoly = U.openPoly, paintPalette = U.paintPalette,
    refreshArrowPop = U.refreshArrowPop, refreshCallPop = U.refreshCallPop, refreshCloudPop = U.refreshCloudPop,
    refreshConvPop = U.refreshConvPop, refreshCropPop = U.refreshCropPop, refreshDimPop = U.refreshDimPop,
    refreshFreePop = U.refreshFreePop, refreshHatch = U.refreshHatch, refreshPipePop = U.refreshPipePop,
    refreshShadow = U.refreshShadow, refreshXlinePop = U.refreshXlinePop, rowOff = U.rowOff,
    scalablePlan = U.scalablePlan, scaleDialog = U.scaleDialog, scaleText = U.scaleText, selXline = U.selXline,
    setVal = U.setVal, showCallBtn = U.showCallBtn, showColorPanel = U.showColorPanel, showConvBtn = U.showConvBtn,
    showCropBtn = U.showCropBtn, showEllBtn = U.showEllBtn, showShapeBtns = U.showShapeBtns, showHelperBtn = U.showHelperBtn, showPicFill = U.showPicFill, showPlanLine = U.showPlanLine,
    stepper = U.stepper, textOn = U.textOn, textOwner = U.textOwner, xlineAng = U.xlineAng;

  // ---------- keep all controls in sync ----------
  const END_TOOLS = ['line', 'pline', 'arrow', 'arc']; // tools that draw lines with ends (Ends in the bar)
  function refresh() {
    const sel = DT.selected(), s = sel[0] || null, one = sel.length === 1 ? s : null;
    paintPalette(); // round 62: the palettes of the open drawing (another tab, a new or opened drawing)
    // the value of the first selected object that has k, as it is drawn (round 21b: a missing value showed the style
    // for the next shape, and a line selected first hid the fill of a box selected with it); else the next shape's
    const val = function (k) {
      for (const x of sel) { const v = DT.drawnStyle(x, k); if (v !== undefined) return v; }
      if (s && k === 'fill') return 'none'; // lines and open polylines have no fill
      return DT.style[k]; // nothing selected: the memory of the tool (round 33)
    };

    showEllBtn(); // circle or oval (round 30)
    showShapeBtns(); // round 77: the forms of the Rectangle and polygon buttons of the open drawing (another tab)
    showHelperBtn(); // round 84: the helper of the Helpers button of the open drawing
    document.querySelectorAll('#toolbar button').forEach(function (b) { b.classList.toggle('active', b.dataset.tool === DT.tool); }); // round 84: after the buttons above took their tools

    for (const pair of [['strokeSw', 'stroke'], ['fillSw', 'fill']]) mark($(pair[0]), String(val(pair[1])).toLowerCase());
    // The text menu (round 56): every row shows the first selected object with text that takes it, the same one its
    // click reads (textOwner); a row no selected object takes is greyed (not hidden). Nothing selected: the next object's.
    const anyText = !sel.length || sel.some(hasText), tOwn = { textColor: textOwner('textColor', sel), align: textOwner('align', sel), valign: textOwner('valign', sel) };
    const tc = String(tOwn.textColor ? DT.drawnStyle(tOwn.textColor, 'textColor') : sel.length ? val('textColor') : DT.style.textColor).toLowerCase();
    mark($('textSw'), tc);
    $('textColorA').style.setProperty('--tc', tc); // the bar under A (css: #textColorA::after)
    rowOff($('textColRow'), !anyText, 'Only for objects with text.');
    rowOff($('textFmtRow'), !anyText, 'Only for objects with text.');
    $('textFmtBtns').querySelectorAll('button').forEach(function (b) { // round 46: three separate on / off tiles
      const on = anyText && textOn(b.dataset.v, sel);
      b.disabled = !anyText;
      b.classList.toggle('active', on); b.setAttribute('aria-pressed', on);
    });
    // left / centre / right: texts and labels in shapes; the labels of pipes, conveyors and dimensions are always centred
    const aOff = sel.length > 0 && !tOwn.align;
    rowOff($('textAlignRow'), aOff, anyText ? 'The labels of pipes, conveyors, callouts and dimensions are always centred (a note: on the side of its arrow).' : 'Only for objects with text.');
    $('textAlignBtns').querySelectorAll('button').forEach(function (b) { b.disabled = aOff; });
    mark($('textAlignBtns'), aOff ? '' : tOwn.align ? DT.alignOf(tOwn.align) : DT.style.align);
    // top / middle / bottom only for labels inside shapes
    const vOff = sel.length > 0 && !tOwn.valign;
    rowOff($('textVRow'), vOff, 'Only for text inside a shape (a label).'); // greyed, not hidden (round 37)
    $('textVBtns').querySelectorAll('button').forEach(function (b) {
      b.disabled = vOff;
      b.classList.toggle('active', !vOff && b.dataset.v === (tOwn.valign ? DT.valignOf(tOwn.valign) : (DT.style.valign || 'middle')));
    });
    setVal($('fillOpacity'), String(Math.round(val('fillOpacity') * 100)));
    setVal($('lineOpacity'), String(Math.round((val('strokeOpacity') == null ? 1 : val('strokeOpacity')) * 100))); // round 54
    // round 75: Auto width and Auto text (round 43d: pipes, round 50: conveyors; their Auto follows their size): the Auto
    // pill of Width or the Auto entry of the text list is marked, and the field shows the size it gives now, greyed
    const autoW = !!val('autoW'), autoT = !!val('textAuto'), two = function (v) { return parseFloat(Number(v).toFixed(2)); };
    mark($('widthBtns'), autoW ? 'auto' : val('strokeWidth'));
    let wNow = val('strokeWidth');
    if (!sel.length && autoW) { // the width the next object gets
      const t = DT.styleTool();
      wNow = t === 'conv' ? DT.convAutoWidth(DT.newConvSpec().w) : t === 'pipe' ? DT.pipeAutoWidth((DT.newPipeSpec() || {}).od) : DT.autoLineW();
    }
    setVal($('widthIn'), two(wNow));
    $('widthIn').closest('.fld').classList.toggle('auto', autoW);
    mark($('dashBtns'), val('dash'));
    setVal($('textHIn'), two(autoT && !sel.length ? DT.autoTextH() : val('textH')));
    $('textHIn').closest('.fld').classList.toggle('auto', autoT);
    mark($('textHBtns'), autoT ? 'auto' : val('textH'));
    $('textHBtns').querySelector('[data-v=auto]').innerHTML = 'Auto · ' + two(DT.autoTextH()) + '<span>mm</span>';

    const line = sel.find(function (x) { return x.type === 'line' || (x.type === 'poly' && !x.closed && !x.pipe); }) || // open free shapes have ends too (pipes no heads)
      (!sel.length && END_TOOLS.indexOf(DT.styleTool()) >= 0 ? DT.style : null); // nothing selected: the ends the line tools remember (round 33)
    $('gEnds').classList.toggle('off', !line);
    refreshFreePop();
    refreshDimPop();
    refreshCloudPop();
    refreshArrowPop();
    refreshXlinePop();
    refreshPipePop();
    refreshConvPop(); // round 50
    showConvBtn();
    refreshCallPop(); // round 64
    showCallBtn();
    refreshShadow(sel);
    refreshHatch(sel); // round 53
    mark($('endBtns'), !line ? '' : line.arrowStart && line.arrowEnd ? 'both' : line.arrowEnd ? 'end' : line.arrowStart ? 'start' : 'none');

    const w = $('geoW'), h = $('geoH'), a = $('geoA'), many = sel.length > 1;
    const locked = sel.some(function (x) { return x.locked; });
    const xs = selXline(); // a selected construction line: only Position (X, Y, angle) applies
    const drawn = !sel.length && DT.typeIn.size(); // a shape being drawn (round 28): its size shows in W / H (only shown)
    for (const g of ['gGeo', 'gPos']) $(g).classList.toggle('off', !sel.length && !(xs && g === 'gPos') && !(drawn && g === 'gGeo'));
    const tp = one ? one.type : '', pointShape = one && DT.isPointShape(one), boxLike = tp === 'box' || tp === 'image' || tp === 'plan';
    w.disabled = !many && (!one || tp === 'text' || tp === 'dim' || tp === 'snap' || tp === 'call'); // a callout (round 64): its size follows its text
    h.disabled = !many && (!boxLike && !pointShape || openPoly(one));
    a.disabled = !one || tp === 'dim' || tp === 'snap' || tp === 'call' || pointShape;
    if (locked) w.disabled = h.disabled = a.disabled = true;
    w.readOnly = h.readOnly = !!drawn;
    if (drawn) { w.disabled = false; h.disabled = drawn.h == null; }
    if (xs) a.disabled = false;
    const corners = cornerBoxes(), r = $('geoR');
    r.disabled = !corners.length || corners.some(function (x) { return x.locked; });
    if (corners.length) setVal(r, DT.fmt(DT.cornerR(corners[0]), false)); else r.value = '';
    $('geoWLabel').textContent = tp === 'line' || tp === 'dim' || tp === 'conv' || openPoly(one) || (drawn && drawn.l != null) ? 'L' : 'W';
    $('btnLock').disabled = !lockables(sel).length;
    $('btnLock').classList.toggle('active', many ? allLocked(sel) : !!(one && (boxLike || pointShape) && one.lockAspect));
    $('btnRealSize').classList.toggle('active', DT.tool === 'realsize' || DT.tool === 'scalef');
    $('btnRotRef').disabled = !sel.length;
    $('btnRotRef').classList.toggle('active', DT.tool === 'rotref');
    // X and Y of the selection from the zero point (Y up); locked objects do not move, so all locked = no typing
    const ref = DT.points.ref() || (sel.length ? DT.refPoint(sel) : xs), xy = ref && DT.coordOf(ref); // Edit points: the selected points
    $('geoX').disabled = $('geoY').disabled = !xs && (!sel.length || sel.every(function (x) { return x.locked; }));
    if (xy) { setVal($('geoX'), DT.fmt(xy.x, false)); setVal($('geoY'), DT.fmt(xy.y, false)); }
    else $('geoX').value = $('geoY').value = '';
    // Resize menu: two points not for locked objects; Plan scale for one PDF plan, also when locked
    const planOk = !!scalablePlan();
    $('btnRealSize').disabled = !sel.length || (locked && !planOk); // round 59: in the Modify group, which is never greyed as a whole
    $('resizeBtns').querySelector('[data-v=two]').disabled = locked;
    $('resizeBtns').querySelector('[data-v=fac]').disabled = locked; // round 60: as With two points
    $('resizeBtns').querySelector('[data-v=plan]').disabled = !planOk;
    if (!sel.length) $('resizePop').classList.remove('open');

    const pics = sel.filter(DT.isPic), images = pics.filter(function (x) { return x.type === 'image'; });
    // always there, so nothing else moves when a picture is selected; round 84: not greyed as a whole while the drawing has a
    // plan, because Cut out needs no selection (the other controls are greyed one by one then, like Resize in Modify)
    $('gPic').classList.toggle('off', !pics.length && !DT.hasPlans());
    for (const id of ['btnCrop', 'btnLines', 'picOpacity']) $(id).disabled = !pics.length;
    for (const id of ['btnBg', 'btnFill']) { // a plan is a white page, and is not filled (round 35b); a PDF page neither (round 81)
      const b = $(id);
      b.disabled = !images.length;
      if (!b.dataset.tip) b.dataset.tip = b.title;
      b.title = (b.disabled && pics.length ? 'Only for images: plans and PDF pages are drawn on a white page, sharp at every zoom. A picture plan: right-click → Use as object. ' : '') + b.dataset.tip;
    }
    showCropBtn();
    $('btnCrop').classList.toggle('active', DT.tool === 'crop' || DT.tool === 'fcrop');
    showPicFill(images);
    if (pics.length) {
      $('btnCrop').disabled = !(one && DT.isPic(one)) || locked;
      setVal($('picOpacity'), String(Math.round((pics[0].opacity == null ? 1 : pics[0].opacity) * 100)));
      $('btnLines').classList.toggle('active', pics.some(function (x) { return x.colors || DT.tintOf(x); }));
      showColorPanel(pics[0]);
      showPlanLine(pics);
    } else { $('picColorPop').classList.remove('open'); $('btnLines').classList.remove('active'); }
    if (U.cropHover) refreshCropPop();
    const planCut = $('btnPlanCut'); // round 84: in the Image / PDF group; greyed without a plan, its tip says why first
    planCut.disabled = !DT.hasPlans();
    if (!planCut.dataset.tip) planCut.dataset.tip = planCut.title;
    planCut.title = (planCut.disabled ? 'Needs a plan in the drawing: import a PDF page or a picture into an empty drawing, or right-click a picture: Use as plan. ' : '') + planCut.dataset.tip;
    $('btnPlanCut').classList.toggle('active', DT.tool === 'bgcut');
    document.querySelectorAll('.unitLen').forEach(function (u) { u.textContent = DT.doc.unit; });
    if (many) { // size of everything selected together
      const b = DT.boundsOf(sel);
      setVal(w, DT.fmt(b.w, false)); setVal(h, DT.fmt(b.h, false)); a.value = '';
    } else if (!one) {
      w.value = h.value = a.value = '';
      if (xs) setVal(a, parseFloat(xlineAng(xs).toFixed(2)));
      if (drawn) { setVal(w, DT.fmt(drawn.l != null ? drawn.l : drawn.w, false)); if (drawn.h != null) setVal(h, DT.fmt(drawn.h, false)); }
    }
    else if (tp === 'conv') { // round 50: its length and angle; its width only in the panel
      setVal(w, DT.fmt(lineLen(one), false)); h.value = ''; setVal(a, DT.dirAngle(lineAng(one), 1));
    } else if (tp === 'line' || tp === 'dim') {
      setVal(w, DT.fmt(tp === 'line' ? DT.lineLen(one) : lineLen(one), false)); h.value = ''; // an arc: its length
      if (tp === 'dim') a.value = ''; else setVal(a, DT.dirAngle(lineAng(one), 1)); // round 110: 0 to 359.9
    } else if (tp === 'snap' || tp === 'call') { w.value = h.value = a.value = ''; // a snap point, a callout (round 64): only X and Y
    } else if (openPoly(one)) { // a polyline: its length along all its pieces (round 21)
      setVal(w, DT.fmt(DT.pathLen(one), false)); h.value = a.value = '';
    } else if (pointShape) {
      const z = DT.size(one);
      setVal(w, DT.fmt(z.w, false)); setVal(h, DT.fmt(z.h, false)); a.value = '';
    } else {
      const z = DT.size(one);
      setVal(w, DT.fmt(z.w, false)); setVal(h, DT.fmt(z.h, false));
      setVal(a, DT.dirAngle(U.shownRot(one.rot), 1)); // round 74: counter-clockwise; round 110: 0 to 359.9
    }

    $('btnUndo').disabled = !DT.canUndo();
    $('btnRedo').disabled = !DT.canRedo();
    const zi = $('zoomIn'), zt = DT.zoomText(); // round 135: the zoom field follows the wheel and Fit
    if (document.activeElement !== zi) zi.value = zt;
    else if (zi.dataset.orig == null && zi.value !== zt) { // it has the cursor but nothing typed: it follows too, still all selected
      const all = zi.selectionStart === 0 && zi.selectionEnd === zi.value.length;
      zi.value = zi.dataset.now = zt;
      if (all) zi.select();
    }
    $('btnScale').textContent = 'Scale 1:' + scaleText();
    const ub = $('btnUnit'); // round 129: every unit in one cell, only the drawing's shown, so the button keeps its width (like the dialogs' dropdowns)
    if (ub.dataset.u !== DT.doc.unit) { ub.dataset.u = DT.doc.unit; ub.innerHTML = '<span class="selLbls">' + ['mm', 'cm', 'm'].map(function (u) { return '<span' + (u === DT.doc.unit ? '' : ' class="off"') + '>' + u + '</span>'; }).join('') + '</span>'; }
    mark($('unitBtns'), DT.doc.unit);
    if (DT.tabs) DT.tabs.render();
    document.title = DT.fileName + (DT.dirty ? ' * ' : ' ') + '– Drafting Tool';
    $('btnBrush').classList.toggle('active', DT.tool === 'brush');

    const units = DT.units(sel).length, closed = sel.filter(DT.isClosed).length;
    $('btnGroup').disabled = units < 2;
    $('btnArray').disabled = !sel.length || DT.tool === 'array';
    $('btnArray').classList.toggle('active', DT.tool === 'array');
    const tk = DT.trim.hintKey(); // round 39b: Shift held in Cut lights Extend and the other way round, as the mouse then works
    $('btnCut').classList.toggle('active', tk === 'cut');
    $('btnExtend').classList.toggle('active', tk === 'extend');
    $('btnOffset').classList.toggle('active', DT.tool === 'offset');
    $('btnUngroup').disabled = !sel.some(function (x) { return x.group; });
    const aligned = DT.alignUnits(sel).length;
    $('alignBtns').querySelectorAll('button').forEach(function (b) { b.disabled = aligned < 2; });
    $('distBtns').querySelectorAll('button').forEach(function (b) { b.disabled = aligned < 3; });
    $('combineBtns').querySelectorAll('button').forEach(function (b) { b.disabled = (b.dataset.v === 'join' ? sel.filter(DT.joinable).length < 2 : closed < 2) || locked; });
    for (const id of ['btnToFront', 'btnForward', 'btnBackward', 'btnToBack', 'btnPin']) $(id).disabled = !sel.length;
    $('btnMirrorH').disabled = $('btnMirrorV').disabled = !sel.length || locked;
    $('btnPin').classList.toggle('active', sel.length > 0 && sel.every(function (x) { return x.locked; }));
    $('btnSnap').classList.toggle('active', DT.snapOn);
    $('btnGrid').classList.toggle('active', DT.gridShown());
    $('btnAxes').classList.toggle('active', DT.axesOn);
    $('btnOrigin').classList.toggle('active', DT.tool === 'origin');
    $('btnMeasure').classList.toggle('active', DT.tool === 'measure'); // round 84: in the top bar
    setVal($('gridSize'), DT.fmt(DT.doc.grid.size / DT.doc.mmPerUnit, false));

    const gripNote = DT.segType.hint() || (DT.gripHover && (DT.tool === 'select' || DT.tool === 'node') && !DT.midAction() ? GRIP_HINT : ''); // round 43
    $('hint').textContent = (U.repeatNote ? U.repeatNote + '   ' : '') + (gripNote || DT.trim.note() || HINTS[DT.trim.hintKey() || ''] || DT.picEdit.note() || HINTS[DT.picEdit.hintKey() || ''] || HINTS[DT.tool === 'call' && DT.isHeightKind(DT.callStyle.kind) ? 'height' : DT.tool === 'xline' && DT.xlineKind === 'cross' ? 'xcross' : DT.tool === 'ellipse' ? DT.ellipseMode : DT.tool === 'array' && DT.array.picking() ? 'arraypick' : DT.brushPicking() ? 'brushpick' : DT.tool === 'rotref' && DT.rotStep() ? 'rotref' + DT.rotStep() : DT.facStep() === 2 ? 'scalef2' : DT.realStep() > 1 ? 'realsize' + DT.realStep() : DT.radiusStep() || (DT.tool === 'free' && DT.freeCont() ? 'freecont' : DT.tool)] || 'Click one corner and then the opposite corner, or drag from one to the other. Hold Shift for a square, a circle or equal sides.');
    let info = '';
    const arc = one && one.type === 'line' && DT.arcOf(one);
    if (arc) info = 'Arc length ' + DT.fmt(arc.len) + ', radius ' + DT.fmt(arc.r) + ', ends ' + DT.fmt(lineLen(one)) + ' apart';
    else if (one && one.type === 'line') info = 'Length ' + DT.fmt(lineLen(one));
    else if (one && one.type === 'dim') info = 'Dimension ' + DT.fmt(lineLen(one), true, one.decimals);
    else if (one && one.pipe) info = DT.pipeInfo(one); // round 31
    else if (one && tp === 'conv') info = DT.convInfo(one); // round 50
    else if (one && tp === 'call') info = DT.callInfo(one); // round 64
    else if (one && tp === 'poly') { // round 21: the length along it, its segments; the one under the mouse
      const n = DT.segCount(one), z = DT.size(one), piece = DT.hoverPiece();
      info = (one.closed ? 'Outline ' : 'Polyline, length ') + DT.fmt(DT.pathLen(one)) + ', ' + n + (n === 1 ? ' segment' : ' segments') +
        (piece ? ' (this one ' + DT.fmt(DT.segLen(piece)) + ')' : '') + (one.closed ? ', ' + DT.fmt(z.w, false) + ' × ' + DT.fmt(z.h) : '');
    }
    else if (one && tp === 'snap') info = 'Snap point' + (one.name ? ' "' + one.name + '"' : '') + (one.arr === -1 ? ' at the centre of the array' : '') + '. Double-click: name.';
    else if (one && tp === 'free' && !one.closed) { const z = DT.size(one); info = 'Length ' + DT.fmt(DT.pathLen(one)) + ', ' + DT.fmt(z.w, false) + ' × ' + DT.fmt(z.h); }
    else if (one) { const z = DT.size(one); info = (DT.isPic(one) ? DT.picName(one).replace(/^./, function (c) { return c.toUpperCase(); }) + ' ' : '') + DT.fmt(z.w, false) + ' × ' + DT.fmt(z.h); }
    else if (sel.length > 1) {
      const b = DT.boundsOf(sel), runs = sel.filter(DT.isOpenLine); // round 21: lines added up, for pipe runs
      let len = 0;
      for (const x of runs) len += DT.pathLen(x);
      const total = runs.length + (runs.length === 1 ? ' line: ' : ' lines: ') + DT.fmt(len);
      const k0 = DT.kindOf(s).key, same = sel.every(function (x) { return DT.kindOf(x).key === k0; }); // round 24: "12 dimensions selected"
      info = runs.length === sel.length ? (units === 1 ? 'Group, total length of ' : 'Total length of ') + total :
        (units === 1 ? 'Group of ' + sel.length + ' shapes' : sel.length + (same ? ' ' + DT.kindOf(s).name : ' shapes') + ' selected') + ', ' + DT.fmt(b.w, false) + ' × ' + DT.fmt(b.h) + (runs.length ? ', total length of ' + total : '');
    }
    // area of the closed shapes (several: added up)
    const areas = sel.filter(DT.isClosed);
    if (areas.length) {
      let a = 0;
      for (const x of areas) a += DT.shapeArea(x);
      info += ', area ' + DT.fmtArea(a) + (sel.length > 1 ? ' (' + (areas.length === sel.length ? 'together' : areas.length + ' closed shape' + (areas.length > 1 ? 's' : '')) + ')' : '');
    }
    const me = DT.overlay.measure;
    if (me) {
      const dx = me.b.x - me.a.x, dy = me.b.y - me.a.y;
      info = 'Distance ' + DT.fmt(Math.hypot(dx, dy)) + '   horizontal ' + DT.fmt(Math.abs(dx)) + '   vertical ' + DT.fmt(Math.abs(dy)) +
        '   angle ' + DT.dirAngle((Math.atan2(-dy, dx) * 180) / Math.PI, 1) + '\u00b0'; // round 110: a direction, 0 to 359.9
    }
    const nLocked = sel.filter(function (x) { return x.locked; }).length;
    if (locked && !me) info += (info ? ', ' : '') + (nLocked < sel.length ? nLocked + ' locked' : 'locked'); // round 24: "4 dimensions selected, …, 1 locked"
    if (DT.tool === 'node' && !me) info = DT.points.info();
    if ((DT.tool === 'pline' || DT.tool === 'pipe') && !me) info = DT.plineInfo();
    if (xs && !me) info = 'Construction line, ' + parseFloat(xlineAng(xs).toFixed(2)) + '°. Move it with X and Y or the arrow keys; Delete removes it.';
    $('selInfo').textContent = info;
  }

  // mouse position in the bottom bar, from the zero point, Y up
  DT.canvas.addEventListener('pointermove', function (e) {
    const r = DT.canvas.getBoundingClientRect(), c = DT.coordOf(DT.fromScreen({ x: e.clientX - r.left, y: e.clientY - r.top }));
    $('mousePos').textContent = 'X ' + DT.fmt(c.x, false) + '   Y ' + DT.fmt(c.y);
  });
  DT.canvas.addEventListener('pointerleave', function () { $('mousePos').textContent = ''; });

  // DT.ui: the part of the user interface the other files use
  DT.ui = { closePops: closePops, hoverPanels: hoverPanelsOpen, closeHoverPanels: hpCloseAll, stepper: stepper, refresh: refresh, askCalibration: askCalibration, askPdfPage: U.askPdfPage, scaleDialog: scaleDialog, openDialog: openDialog, contextMenu: contextMenu, menu: menu, nameSnap: nameSnap };

  // for the other ui files
  Object.assign(U, { refresh: refresh });
})();
