'use strict';
/*
 * ui-dialogs.js - the dialogs: openDialog, Cancel and Enter in every dialog, the dialogs' dropdowns (dressSelect), the
 * scale, calibration, Resize, snap point name and PDF page dialogs, the steps of their number fields, and the toast.
 */
(function () {
  const DT = window.DT, U = DT.uiShared;
  // from the ui files before this one
  const $ = U.$, addBtn = U.addBtn, stepper = U.stepper;

  // ---------- dialogs ----------
  // Opens a dialog and resolves with 'ok' or 'cancel' when it closes.
  function openDialog(dlg) {
    return new Promise(function (resolve) {
      dlg.returnValue = '';
      dlg.addEventListener('close', function () { resolve(dlg.returnValue || 'cancel'); }, { once: true });
      dlg.showModal();
    });
  }
  document.querySelectorAll('dialog .cancel').forEach(function (b) {
    b.onclick = function () { b.closest('dialog').close('cancel'); };
  });
  // Enter in a field of a dialog means its blue OK button, also where another button comes first
  // (the plan scale question) and whatever the browser would do by itself.
  document.querySelectorAll('dialog').forEach(function (dlg) {
    dlg.addEventListener('keydown', function (e) {
      const t = e.target;
      if (e.key !== 'Enter' || e.isComposing || !(t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.classList.contains('selBtn'))) return;
      const ok = dlg.querySelector('button.primary');
      if (!ok || ok.disabled || !ok.offsetParent) return; // no OK here (a picture plan has none)
      e.preventDefault();
      ok.click();
    });
    // the browser gives the focus back to the button that opened the dialog; Space or Enter would open it again
    dlg.addEventListener('close', function () {
      const a = document.activeElement;
      if (a && a.tagName === 'BUTTON' && !a.closest('dialog')) a.blur();
    });
  });

  // The dropdowns of the dialogs (round 29e, his wish: like the other menus): a menu button with a small list like the unit
  // menu instead of the browser's own dropdown. The <select> stays, hidden, and holds the value, so the dialogs read and set
  // it as before; setting its value (or selectedIndex) updates the button, a pick sets it and sends `change`. The list sits
  // inside the dialog (a modal dialog is drawn above everything else). The button holds every choice in one grid cell, only
  // the chosen one visible, so it is as wide as the longest and never changes size. Up / Down on the button step the choice,
  // Enter is OK (as on the dropdown before), Esc closes an open list first.
  function dressSelect(sel) {
    const dlg = sel.closest('dialog'), btn = document.createElement('button'), pop = document.createElement('div'), list = document.createElement('div');
    btn.type = 'button'; btn.className = 'menuBtn selBtn'; btn.title = sel.title;
    pop.className = 'pop selPop'; list.className = 'sizeList';
    pop.appendChild(list); dlg.appendChild(pop);
    sel.classList.add('dressed');
    sel.after(btn);
    const proto = HTMLSelectElement.prototype;
    for (const k of ['value', 'selectedIndex']) {
      const d = Object.getOwnPropertyDescriptor(proto, k);
      Object.defineProperty(sel, k, { configurable: true, get: function () { return d.get.call(this); }, set: function (v) { d.set.call(this, v); show(); } });
    }
    function show() {
      btn.innerHTML = '<span class="selLbls">' + Array.from(sel.options).map(function (o) {
        return '<span' + (o.selected ? '' : ' class="off"') + '></span>';
      }).join('') + '</span>';
      btn.querySelectorAll('.selLbls span').forEach(function (s, i) { s.textContent = sel.options[i].text; });
    }
    function pick(v) {
      if (sel.value === v) return;
      sel.value = v;
      sel.dispatchEvent(new Event('input', { bubbles: true }));
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
    function close() { pop.classList.remove('open'); }
    btn.onclick = function () {
      if (pop.classList.contains('open')) return close();
      list.textContent = '';
      for (const o of sel.options) {
        const b = addBtn(list, '', '', o.value, function () { close(); btn.focus(); pick(o.value); });
        b.type = 'button'; b.textContent = o.text; b.disabled = o.disabled;
        b.classList.toggle('active', o.selected);
      }
      pop.classList.add('open');
      const r = btn.getBoundingClientRect();
      pop.style.minWidth = r.width + 'px';
      pop.style.left = Math.max(4, Math.min(r.left, window.innerWidth - pop.offsetWidth - 4)) + 'px';
      pop.style.top = (r.bottom + 4 + pop.offsetHeight > window.innerHeight - 4 ? r.top - 4 - pop.offsetHeight : r.bottom + 4) + 'px';
    };
    btn.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      const os = Array.from(sel.options).filter(function (o) { return !o.disabled; }), i = os.indexOf(sel.selectedOptions[0]);
      const o = os[Math.max(0, Math.min(os.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))];
      if (o) pick(o.value);
    });
    dlg.addEventListener('mousedown', function (e) { if (!pop.contains(e.target) && !btn.contains(e.target)) close(); });
    dlg.addEventListener('cancel', function (e) { if (pop.classList.contains('open')) { e.preventDefault(); close(); } });
    dlg.addEventListener('close', close);
    show();
  }
  document.querySelectorAll('dialog select').forEach(dressSelect);

  function scaleText() { return String(parseFloat(DT.doc.mmPerUnit.toFixed(DT.doc.mmPerUnit < 10 ? 2 : 1))); }
  // Round 89 (his wish): "Auto sizes in the plant", the drawing's own Auto text height and Auto line width in real metres
  // (doc.autoText / doc.autoLine in real mm, core.js). While he types or steps, the drawing's Auto texts and lines resize at
  // once (a preview, no undo step); OK keeps them (one undo step with the scale, the drawing unsaved) and makes them the
  // standard for new drawings on this PC (DT.setAutoStandard); Cancel, Esc or Set scale with two points put the drawing back.
  // The note under the fields says what they give on paper at the scale typed above.
  const AT = $('autoTextIn'), AL = $('autoLineIn'), AUTO_FIELDS = [AT, AL];
  let autoOpen = null; // the drawing's sizes when the dialog opened: { text, line } (real mm)
  const shownM = function (mm) { return String(parseFloat((mm / 1000).toFixed(3))); };
  const mOf = function (str) { return DT.calc(str, function (u) { return u ? DT.UNITS[u] / 1000 : 1; }); }; // m; "140 cm" works too
  // the size a field gives in real mm (what it shows, worked out), within its limits; NaN while not a number
  function fieldMm(el, lim) {
    const v = DT.parseEntry(el.value, DT.parseNum(el.dataset.now), mOf);
    return isFinite(v) && v > 0 ? Math.min(lim[1], Math.max(lim[0], Math.round(v * 1000))) : NaN;
  }
  function autoNote() {
    const n = DT.parseNum($('scaleN').value), sc = n > 0 ? n : DT.doc.mmPerUnit;
    const d = { mmPerUnit: sc, autoText: DT.doc.autoText, autoLine: DT.doc.autoLine }, nice = function (v) { return parseFloat(v.toFixed(2)); };
    $('autoNote').textContent = 'At 1:' + parseFloat(sc.toFixed(sc < 10 ? 2 : 1)) + ' on paper: text ' + nice(DT.autoTextH(d)) + ' mm, lines ' + nice(DT.autoLineW(d)) + ' mm.';
  }
  // the preview: the drawing takes the sizes in the fields (those that are a number now)
  function autoPreview() {
    if (!autoOpen) return;
    const t = fieldMm(AT, DT.AUTO_TEXT_LIM), l = fieldMm(AL, DT.AUTO_LINE_LIM);
    if (t > 0) DT.doc.autoText = t;
    if (l > 0) DT.doc.autoLine = l;
    DT.syncAutoAll();
    DT.refresh();
    autoNote();
  }
  function autoShow(el, mm) { el.value = el.dataset.now = shownM(mm); }
  AUTO_FIELDS.forEach(function (el) {
    el.addEventListener('input', autoPreview);
    el.addEventListener('change', function () { // Enter, Tab or a click elsewhere: the field shows what counts
      autoPreview();
      autoShow(el, el === AT ? DT.autoTextReal() : DT.autoLineReal());
    });
    // a click selects the whole value, so typing replaces it (docs/design/fields.md)
    let focusing = false;
    el.addEventListener('mousedown', function () { focusing = document.activeElement !== el; });
    el.addEventListener('mouseup', function (e) { if (focusing) { e.preventDefault(); el.select(); } focusing = false; });
    // Esc throws away what was typed and shows the value from before (a second Esc is Cancel); steps made stay
    el.addEventListener('beforeinput', function () { if (el.dataset.orig == null) el.dataset.orig = el.value; });
    el.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || el.dataset.orig == null) return;
      e.preventDefault(); e.stopPropagation();
      el.value = el.dataset.orig; delete el.dataset.orig;
      autoPreview(); el.select();
    });
  });
  $('autoStd').onclick = function () { autoShow(AT, DT.AUTO_TEXT); autoShow(AL, DT.AUTO_LINE); autoPreview(); };
  $('scaleN').addEventListener('input', autoNote);
  function scaleDialog() {
    $('scaleN').value = scaleText();
    autoOpen = { text: DT.autoTextReal(), line: DT.autoLineReal() };
    autoShow(AT, autoOpen.text); autoShow(AL, autoOpen.line);
    autoNote();
    return openDialog($('dlgScale')).then(function (r) {
      const was = autoOpen;
      autoOpen = null;
      if (r !== 'ok') { // the drawing back as it was
        DT.doc.autoText = was.text; DT.doc.autoLine = was.line;
        DT.syncAutoAll(); DT.refresh();
        return;
      }
      const n = DT.parseNum($('scaleN').value), t = fieldMm(AT, DT.AUTO_TEXT_LIM), l = fieldMm(AL, DT.AUTO_LINE_LIM);
      if (n > 0) DT.doc.mmPerUnit = n;
      DT.doc.autoText = t > 0 ? t : DT.autoTextReal(); DT.doc.autoLine = l > 0 ? l : DT.autoLineReal();
      DT.commit(); // one undo step for the scale and the sizes (none when nothing changed); every Auto text and line follows (DT.syncAutoAll)
      const std = DT.autoStandard(), a = DT.doc.autoText, b = DT.doc.autoLine;
      if (std.text !== a || std.line !== b) {
        DT.setAutoStandard(a, b);
        DT.toast('Auto sizes text ' + shownM(a) + ' m and lines ' + shownM(b) + ' m: the standard for new drawings on this PC.');
      }
    });
  }
  $('btnScale').onclick = function () { scaleDialog(); };
  // round 54 (docs/design/fields.md): the number fields of the dialogs step too. A scale through the usual scales, the
  // resolution through the usual DPI, the pixel width 10 px per key and 100 px per wheel notch (Shift 100). The typed lengths of the calibration and of
  // Resize do not step: they are read off a plan and typed exactly, and the field starts empty.
  const SCALES = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000];
  const DIALOG_RUN = function (el) { el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  stepper($('scaleN'), { list: SCALES, run: DIALOG_RUN, commit: false });
  stepper($('planScaleN'), { list: SCALES, run: DIALOG_RUN, commit: false });
  // round 89, the Auto sizes in the plant (m): the text the wheel 0.1 m (to the next 0.1), Up / Down 0.01 m, Shift + wheel 1 m,
  // Shift + Up / Down 0.1 m; the lines the wheel 0.05 m, Up / Down 0.01 m, Shift ten times (0.5 m / 0.1 m)
  stepper(AT, { step: 0.01, big: 0.1, wheel: 0.1, wheelBig: 1, grid: 0.01, min: DT.AUTO_TEXT_LIM[0] / 1000, max: DT.AUTO_TEXT_LIM[1] / 1000, run: DIALOG_RUN, commit: false });
  stepper(AL, { step: 0.01, big: 0.1, wheel: 0.05, wheelBig: 0.5, grid: 0.01, min: DT.AUTO_LINE_LIM[0] / 1000, max: DT.AUTO_LINE_LIM[1] / 1000, run: DIALOG_RUN, commit: false });
  stepper($('exDpi'), { list: [72, 96, 150, 200, 300, 400, 600, 1200], run: DIALOG_RUN, commit: false });
  stepper($('exPx'), { step: 10, wheel: 100, big: 100, min: 100, run: DIALOG_RUN, commit: false });
  stepper($('pdfPageN'), { step: 1, big: 10, min: 1, max: function () { return pgCount; }, run: DIALOG_RUN, commit: false });
  $('btnCalibrate').onclick = function () {
    $('dlgScale').close('calib');
    DT.setTool('calibrate');
  };

  function askCalibration(dist) {
    $('calibLen').value = '';
    $('calibUnit').value = DT.doc.unit;
    openDialog($('dlgCalib')).then(function (r) {
      const v = DT.parseNum($('calibLen').value);
      if (r === 'ok' && v > 0) {
        DT.doc.mmPerUnit = (v * DT.UNITS[$('calibUnit').value]) / dist;
        DT.toast('Scale set to 1:' + scaleText());
      }
      DT.setTool('select');
      DT.commit();
    });
  }

  // the name of a snap point (round 23): shown beside it and in the snap hint; empty = none
  function nameSnap(sp) {
    $('snapNameIn').value = sp.name || '';
    const done = openDialog($('dlgSnapName')).then(function (r) {
      const v = $('snapNameIn').value.trim();
      if (r !== 'ok' || v === (sp.name || '') || !DT.byId(sp.id)) return;
      if (v) sp.name = v; else delete sp.name;
      DT.commit();
    });
    $('snapNameIn').select();
    return done;
  }

  // The page of a multi-page PDF (plan.js DT.readPlanFile): the app's own question, as the desktop app has no prompt().
  // Resolves with the page (1 to count), or 0 for Cancel. A typed number is rounded and kept within the pages; something
  // else shows the page from before. Up / Down and the wheel one page, Shift 10 (docs/design/fields.md, a count).
  const PG = $('pdfPageN');
  let pgCount = 1;
  const pageTyped = function () {
    const v = Math.round(DT.parseNum(PG.value));
    PG.value = PG.dataset.now = String(v >= 1 ? Math.min(pgCount, v) : PG.dataset.now || 1);
    return Number(PG.value);
  };
  PG.addEventListener('change', pageTyped);
  let pgFocusing = false; // a click selects the whole value, so typing replaces it
  PG.addEventListener('mousedown', function () { pgFocusing = document.activeElement !== PG; });
  PG.addEventListener('mouseup', function (e) { if (pgFocusing) { e.preventDefault(); PG.select(); } pgFocusing = false; });
  function askPdfPage(count) {
    pgCount = count;
    $('pdfPageCount').textContent = $('pdfPageOf').textContent = String(count);
    PG.value = PG.dataset.now = '1';
    const done = openDialog($('dlgPdfPage')).then(function (r) { return r === 'ok' ? pageTyped() : 0; });
    PG.focus(); PG.select();
    return done;
  }

  // The message at the bottom of the drawing. act (round 123): a notice with one button { label, run } beside the text, e.g.
  // `Turn it anyway`; it stays while the mouse is on it and is placed on whole screen pixels (24 px button, 32 px high).
  let toastTimer = 0;
  function toastHide() { $('toast').style.display = 'none'; }
  DT.toast = function (msg, ms, act) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.toggle('act', !!act);
    t.style.left = t.style.top = t.style.transform = '';
    t.onmouseenter = t.onmouseleave = null;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(toastHide, ms || 4000);
    if (!act) { t.style.display = 'block'; return; }
    const b = document.createElement('button');
    b.textContent = act.label;
    b.onclick = function () { clearTimeout(toastTimer); toastHide(); act.run(); };
    t.appendChild(b);
    t.style.display = 'flex';
    t.style.left = '0px'; t.style.transform = 'none'; // measured at full width (no wrapping), then centred
    const st = t.parentNode, dpr = window.devicePixelRatio || 1, px = function (v) { return Math.round(v * dpr) / dpr; };
    const sr = st.getBoundingClientRect(), r = t.getBoundingClientRect(); // whole screen pixels, so text and button stay sharp
    t.style.left = px(sr.left + (sr.width - r.width) / 2) - sr.left + 'px';
    t.style.top = px(sr.top + sr.height - 16 - r.height) - sr.top + 'px';
    // round 129c: the button on whole screen pixels inside the notice and sized by the even room (ui-room.js; snapIcons does
    // not watch the drawing area the notice lies in)
    const off = b.getBoundingClientRect().left - t.getBoundingClientRect().left;
    b.style.marginLeft = (Math.round(off * dpr) / dpr - off).toFixed(5) + 'px';
    if (U.evenRoom) U.evenRoom(dpr);
    t.onmouseenter = function () { clearTimeout(toastTimer); };
    t.onmouseleave = function () { clearTimeout(toastTimer); toastTimer = setTimeout(toastHide, 4000); };
  };

  // for the other ui files
  Object.assign(U, { askCalibration: askCalibration, askPdfPage: askPdfPage, nameSnap: nameSnap,
    openDialog: openDialog, scaleDialog: scaleDialog, scaleText: scaleText });
})();
