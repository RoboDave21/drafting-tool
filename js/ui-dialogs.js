'use strict';
/*
 * ui-dialogs.js - the dialogs: openDialog, Cancel and Enter in every dialog, the dialogs' dropdowns (dressSelect), the
 * scale, calibration, Resize and snap point name dialogs, the steps of their number fields, and the toast.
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
  // Round 75: the annotation scale ("Annotations as at"), the scale Auto text (1.4 m) and Auto lines (0.2 m in the plant)
  // are sized for; "same as the drawing" names the scale typed above it; the note says what Auto gives.
  const AS = $('annoScale');
  function annoShow() {
    const n = DT.parseNum($('scaleN').value), a = Number(AS.value) || (n > 0 ? n : DT.doc.mmPerUnit), nice = function (v) { return parseFloat(v.toFixed(2)); };
    AS.options[0].text = 'same as the drawing (1:' + (n > 0 ? parseFloat(n.toFixed(n < 10 ? 2 : 1)) : scaleText()) + ')';
    AS.value = AS.value; // the dressed button shows the new words
    const d = { annoScale: a, mmPerUnit: a };
    $('annoNote').textContent = 'Auto text ' + nice(DT.autoTextH(d)) + ' mm and Auto lines ' + nice(DT.autoLineW(d)) + ' mm on paper (1.4 m and 0.2 m in the plant).';
  }
  $('scaleN').addEventListener('input', annoShow);
  AS.addEventListener('change', annoShow);
  function scaleDialog() {
    $('scaleN').value = scaleText();
    const a0 = DT.doc.annoScale || 0;
    AS.value = DT.ANNO_SCALES.indexOf(a0) >= 0 ? String(a0) : '0';
    annoShow();
    return openDialog($('dlgScale')).then(function (r) {
      if (r !== 'ok') return;
      const n = DT.parseNum($('scaleN').value), a = Number(AS.value) || 0;
      if (n > 0) DT.doc.mmPerUnit = n;
      DT.doc.annoScale = a;
      DT.commit(); // one undo step for both (none when nothing changed); every Auto text and line follows (DT.syncAutoAll)
      if (a !== a0) DT.toast('Annotations as at ' + (a ? '1:' + a : 'the drawing scale') + ': every Auto text and line follows.');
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
  stepper($('exDpi'), { list: [72, 96, 150, 200, 300, 400, 600, 1200], run: DIALOG_RUN, commit: false });
  stepper($('exPx'), { step: 10, wheel: 100, big: 100, min: 100, run: DIALOG_RUN, commit: false });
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
  // "Resize": resolves with the typed real length in world units, or null
  function askRealSize(dist) {
    $('realNow').textContent = DT.fmt(dist);
    $('realLen').value = '';
    $('realUnit').value = DT.doc.unit;
    return openDialog($('dlgReal')).then(function (r) {
      const v = DT.parseNum($('realLen').value);
      return r === 'ok' && v > 0 ? (v * DT.UNITS[$('realUnit').value]) / DT.doc.mmPerUnit : null;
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

  let toastTimer = 0;
  DT.toast = function (msg, ms) {
    const t = $('toast');
    t.textContent = msg;
    t.style.display = 'block';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.style.display = 'none'; }, ms || 4000);
  };

  // for the other ui files
  Object.assign(U, { askCalibration: askCalibration, askRealSize: askRealSize, nameSnap: nameSnap,
    openDialog: openDialog, scaleDialog: scaleDialog, scaleText: scaleText });
})();
