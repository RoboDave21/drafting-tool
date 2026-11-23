'use strict';
/*
 * ui-keys.js - the keys: buttons give up the focus, Space = repeat the last tool or command, the keyboard shortcuts
 * (TOOL_KEYS, keydown / keyup), the question before leaving, ⌀ and ∅ typed become Ø.
 */
(function () {
  const DT = window.DT, U = DT.uiShared;
  // from the ui files before this one
  const CALL_NAMES = U.CALL_NAMES, closeCtx = U.closeCtx, closePops = U.closePops, ctxPop = U.ctxPop,
    refresh = U.refresh;

  let repeatNote = ''; // "Repeat: Polyline" in the status bar for a moment (round 23, Space)

  // ---------- keyboard ----------
  // Buttons must not keep the keyboard focus, otherwise Space and Enter would press them again.
  document.addEventListener('click', function (e) {
    const b = e.target.closest('button');
    if (b && !b.closest('dialog')) b.blur();
  });

  // ---------- Space = repeat the last tool or command (round 23, like AutoCAD) ----------
  // A short tap on Space (no mouse button and no wheel while it was down) starts the last drawing tool or
  // command again. Held with a drag it still moves the view. Never Undo / Redo, files, export or Delete.
  let last = null, noteTimer = 0;
  function remember(name, run) { last = { name: name, run: run }; }
  DT.remember = remember; // array.js
  function note(text) {
    repeatNote = text;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(function () { repeatNote = ''; refresh(); }, 3000);
    refresh();
  }
  const REPEAT_TOOLS = { rect: 'Rectangle', round: 'Rounded rectangle', triangle: 'Triangle', rtriangle: 'Right-angled triangle', diamond: 'Diamond',
    pentagon: 'Pentagon', hexagon: 'Hexagon', octagon: 'Octagon',
    cloud: 'Revision cloud', line: 'Line', pline: 'Polyline', pipe: 'Pipe', conv: 'Conveyor', arrow: 'Arrow', arc: 'Bent line', free: 'Freehand line', text: 'Text',
    dim: 'Dimension', measure: 'Measure', snappt: 'Snap point', node: 'Edit points', bgcut: 'Cut out of a plan', cut: 'Cut', extend: 'Extend', offset: 'Offset' };
  const setTool0 = DT.setTool;
  DT.setTool = function (t) {
    setTool0(t);
    if (REPEAT_TOOLS[t]) remember(REPEAT_TOOLS[t], function () { DT.setTool(t); });
    else if (t === 'xline') { const k = DT.xlineKind; remember(k === 'cross' ? 'Construction cross' : 'Construction line', function () { DT.setXlineKind(k); }); }
    else if (t === 'ellipse') { const k = DT.ellipseMode; remember(k === 'circle' ? 'Circle' : 'Oval', function () { DT.setEllipseMode(k); }); } // round 30
    else if (t === 'call') { const k = DT.callStyle.kind; remember(CALL_NAMES[k], function () { DT.callStyle.kind = k; DT.setTool('call'); }); } // round 64: with its style
  };
  // commands: remembered when they are used (with what they were used with)
  const repeatable = function (fn, name, noArg) {
    const f0 = DT[fn];
    DT[fn] = function (arg) {
      const r = f0.apply(this, arguments), a = noArg ? undefined : arg;
      remember(typeof name === 'function' ? name(a) : name, function () { DT[fn](a); });
      return r;
    };
  };
  repeatable('startRotRef', 'Rotate by reference', true); // round 123: never "Turn it anyway" (a locked plan asks again)
  repeatable('startScaleFactor', 'Resize by a factor', true); // round 60
  repeatable('startRealSize', 'Resize with two points', true); // never "also locked" (a plan's scale question)
  repeatable('startBrush', 'Copy style');
  repeatable('joinLines', 'Join lines');
  repeatable('groupSel', 'Group');
  repeatable('ungroupSel', 'Ungroup');
  repeatable('mirror', function (h) { return h ? 'Mirror left - right' : 'Mirror top - bottom'; });
  repeatable('combine', function (op) { return { unite: 'Unite', minus: 'Minus front', intersect: 'Intersect', exclude: 'Exclude', divide: 'Divide' }[op] || 'Combine'; });
  repeatable('align', function (how) { return 'Align ' + how; });
  repeatable('distribute', function (ax) { return ax === 'x' ? 'Distribute left to right' : 'Distribute top to bottom'; });
  let spaceAt = 0, spaceUsed = false;
  // the mouse pressed or the wheel turned while Space is down: that was moving the view, not a tap
  window.addEventListener('pointerdown', function () { if (DT.spaceDown) spaceUsed = true; }, true);
  window.addEventListener('wheel', function () { if (DT.spaceDown) spaceUsed = true; }, { capture: true, passive: true });
  function spaceTap() {
    if (DT.array.active() || document.querySelector('dialog[open]')) return; // the array panel: Space only moves the view
    if (DT.pline.active() || DT.tool === 'node' || DT.tool === 'crop') { // like Enter (AutoCAD): finishes the polyline, Edit points, cropping
      const t = DT.tool;
      DT.setTool('select');
      return note(t === 'pline' ? 'Polyline finished.' : t === 'pipe' ? 'Pipe finished.' : t === 'node' ? 'Edit points finished.' : 'Cropping finished.');
    }
    if (DT.midAction() || ['brush', 'realsize', 'rotref', 'scalef', 'origin', 'calibrate', 'exwin'].indexOf(DT.tool) >= 0) return; // halfway through something: Space waits
    if (!last) return note('Space: nothing to repeat yet.');
    const l = last;
    l.run();
    note('Repeat: ' + l.name);
  }

  const TOOL_KEYS = { e: 'node', v: 'select', h: 'pan', r: 'rect', k: 'cloud', l: 'line', i: 'pipe', u: 'conv', n: 'call', a: 'arrow', b: 'arc', t: 'text', m: 'measure', p: 'free', d: 'dim', x: 'xline', s: 'snappt' };
  window.addEventListener('keydown', function (e) {
    if (document.querySelector('dialog[open]')) return;
    if (ctxPop.classList.contains('open')) { // the right-click menu: Esc closes only the menu, other keys close it and work as usual
      closeCtx();
      if (e.key === 'Escape') { e.preventDefault(); return; }
    }
    const t = e.target, k = e.key.length === 1 ? e.key.toLowerCase() : e.key, ctrl = e.ctrlKey || e.metaKey;
    if (t.tagName === 'TEXTAREA') return;
    if (t.tagName === 'SELECT' || (t.tagName === 'INPUT' && t.type === 'text')) {
      if (k === 'Escape' && t.closest('.fld') && t.dataset.orig != null) { // round 54: Esc throws away what was typed (steps stay)
        t.value = t.dataset.orig;
        delete t.dataset.orig;
        t.dataset.fresh = '0';
        t.dispatchEvent(new Event('input')); // the array panel's preview follows its fields' text
      }
      if (k === 'Enter' || k === 'Escape') t.blur();
      return;
    }
    if (DT.array.active() && DT.array.key(e)) return; // the array panel is open (round 22): Enter, Esc; the view still moves
    if (DT.segType.key(e)) { e.preventDefault(); return; } // round 43: the distance of a piece moved with a click on its middle grip
    if (DT.typeIn.key(e)) { e.preventDefault(); return; } // a size typed while drawing (round 28): digits, Tab, Enter, Backspace
    if (!ctrl && DT.picEdit.key(e)) { e.preventDefault(); return; } // free crop and the picking tools (round 35): Enter, Esc, Backspace
    if (DT.trim.key(e)) { e.preventDefault(); return; } // Cut, Extend, Offset (round 39): Enter, Esc, the typed distance
    if (DT.tool === 'exwin' && k !== ' ' && k !== 'f' && k !== 'Escape' && k !== 'Alt' && k !== 'Shift') { e.preventDefault(); return; } // drawing the export window: only the view and Esc (round 24)
    let used = true;
    if (ctrl) {
      if (k === 'z') { if (e.shiftKey) DT.redo(); else DT.undo(); }
      else if (k === 'y') DT.redo();
      else if (k === 'c' || k === 'v' || k === 'x') used = false; // copy, paste and cut events, see picture.js
      else if (k === 'd') DT.duplicate();
      else if (k === 'a') { if (DT.points.active()) DT.points.selectAll(); else DT.selectAll(); } // Edit points: all points
      else if (k === 's') DT.io.save(e.shiftKey);
      else if (k === 'o') DT.io.open();
      else if (k === 'e') DT.io.exportDialog();
      else if (k === 'g') { if (e.shiftKey) DT.ungroupSel(); else DT.groupSel(); }
      else if (k === ',') DT.settings.open(); // the Settings window (settings.js)
      else if (window.dtNative && (k === 'w' || k === 't')) { // the desktop app only (Edge keeps these keys): close, new, reopen a tab
        if (k === 'w') DT.tabs.close(DT.tabs.active());
        else if (e.shiftKey) DT.tabs.reopenClosed();
        else DT.tabs.add();
      }
      else used = false;
    } else if (k === ' ') {
      if (!DT.spaceDown) { DT.spaceDown = true; DT.canvas.style.cursor = DT.PAN_CURSOR; spaceAt = performance.now(); spaceUsed = e.repeat; }
    } else if (e.shiftKey && (k === 'h' || k === 'v')) DT.mirror(k === 'h');
    else if (e.shiftKey && k === 'x') DT.clearXlines();
    else if (e.shiftKey && k === 'a') DT.array.start(); // array (round 22): A for arrow, Shift+A for an array of the selection
    else if (e.shiftKey && k === 'l') DT.setTool('pline'); // polyline (round 21): L for line, Shift+L for a line of several pieces
    else if (e.shiftKey && (k === 'c' || k === 'e' || k === 'o')) DT.setTool(k === 'c' ? 'cut' : k === 'e' ? 'extend' : 'offset'); // round 39: Cut, Extend, Offset
    else if (k === 'j') DT.joinLines(); // like AutoCAD's J (JOIN)
    else if (k === 'c' || k === 'o') DT.setEllipseMode(k === 'c' ? 'circle' : 'oval'); // round 30: C circle from the centre, O oval
    else if (TOOL_KEYS[k]) DT.setTool(TOOL_KEYS[k]);
    else if (k === 'f') DT.fit();
    else if ((k === 'Delete' || k === 'Backspace') && DT.pline.active()) DT.pline.back(); // the last point of the polyline back
    else if (k === 'Delete' || k === 'Backspace') DT.deleteSel();
    else if (k === 'Escape') { // cancels "Resize" (by a factor: its size goes back, round 60), "Rotate by reference" (its turn goes back), "Set zero point" and ends cropping with the selection kept
      closePops();
      const keep = ['realsize', 'rotref', 'scalef', 'origin', 'crop', 'dim', 'node', 'pline', 'pipe', 'snappt', 'call', 'exwin'].indexOf(DT.tool) >= 0 || (DT.tool === 'free' && DT.freeCont()); // round 80: a freehand line not continued stays selected; // dim: the dimension just drawn stays selected; pline: the polyline just finished; snappt: the point just placed (round 23); call: the callout just placed (round 78)
      DT.setTool('select');
      if (!keep) DT.sel = new Set();
      DT.refresh();
    } else if (k === 'Enter' && DT.tool === 'scalef') DT.facMiddle(); // round 60: before the click, Enter = around the middle of the selection
    else if (k === 'Enter' && (DT.tool === 'crop' || DT.tool === 'node' || DT.tool === 'pline' || DT.tool === 'pipe')) DT.setTool('select'); // ends cropping, Edit points and a polyline
    else if (k === 'Enter' && DT.tool === 'select' && DT.sel.size === 1 && DT.canEditPoints(DT.selected()[0])) DT.editPoints(DT.selected()[0]); // like Figma
    else if (k === 'Alt') { /* held for placing without snapping; must not open the browser menu */ }
    else if (k === 'PageUp') DT.orderStep(true);
    else if (k === 'PageDown') DT.orderStep(false);
    else if (k === 'Home') DT.order(true);
    else if (k === 'End') DT.order(false);
    else if (k.indexOf('Arrow') === 0) {
      const n = e.shiftKey ? 10 : 1;
      DT.nudge(k === 'ArrowLeft' ? -n : k === 'ArrowRight' ? n : 0, k === 'ArrowUp' ? -n : k === 'ArrowDown' ? n : 0);
    } else used = false;
    if (used) e.preventDefault();
  });
  window.addEventListener('keyup', function (e) {
    if (e.key === 'Alt') e.preventDefault();
    if (e.key === ' ' && DT.spaceDown) {
      DT.spaceDown = false;
      DT.canvas.style.cursor = DT.tool === 'pan' ? DT.PAN_CURSOR : DT.tool === 'select' ? 'default' : DT.tool === 'brush' ? DT.brushCursor() : DT.SIGN_CURSORS[DT.tool] || 'crosshair'; // round 113: Copy style's and the sign pointers
      DT.picEdit.cursor(); // Pick areas: the bucket again (round 42)
      e.preventDefault();
      if (!spaceUsed && performance.now() - spaceAt < 600) spaceTap(); // a short tap: repeat (round 23)
    }
  });
  window.addEventListener('beforeunload', function (e) {
    if (DT.tabs.anyDirty()) { e.preventDefault(); e.returnValue = ''; }
  });
  // Round 67: a typed or pasted ⌀ (U+2300) or ∅ (U+2205), which Arimo lacks, becomes Ø (U+00D8) in every text field (the text
  // editor of texts, labels, dimensions and callouts, the pipe table, names ...), before the field's own handlers see it; the
  // cursor stays where it was (each sign is one character, like Ø).
  // Round 86: the Windows symbol panel (Win + .) and other input methods send the character as a composition; changing the
  // field while it is still open made Chromium commit the character a second time ("ØØ"). So during a composition the field
  // is left alone and the sign is changed when the composition ends, followed by an input event for the field's own handlers.
  function fixField(t) {
    if (!(t instanceof HTMLTextAreaElement || (t instanceof HTMLInputElement && /^(text|search)$/.test(t.type)))) return false;
    if (t.value.search(DT.DIA_RE) < 0) return false;
    const a = t.selectionStart, b = t.selectionEnd;
    t.value = DT.fixDia(t.value);
    try { t.setSelectionRange(a, b); } catch (err) { /* not every field has a cursor */ }
    return true;
  }
  document.addEventListener('input', function (e) { if (!e.isComposing) fixField(e.target); }, true);
  document.addEventListener('compositionend', function (e) {
    if (fixField(e.target)) e.target.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertReplacementText' }));
  }, true);

  // for the other ui files
  Object.defineProperty(U, 'repeatNote', { get: function () { return repeatNote; } }); // changes here, read by ui-refresh.js
})();
