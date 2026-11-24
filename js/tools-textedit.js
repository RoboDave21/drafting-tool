'use strict';
/*
 * tools-textedit.js - text editing in place: the editor on a shape, a line, a dimension or a callout (DT.startTextEdit),
 * finishing or cancelling it. Moved unchanged out of tools.js (round 94); loads after tools-base.js.
 */
(function () {
  const DT = window.DT;
  const ta = document.getElementById('textedit');
  const T = DT.toolsShared;
  const S = T.S; // the tool state: tools-base.js (round 93)

  // ---------- text editing ----------
  let editOrig = '';
  // Round 64: a callout's editor sits on its text: a number centred on it, a note's text from its top with the note's
  // width (it wraps as the note will; Enter = a new line). The callout follows the typing (circle, line, leader).
  function placeCallEditor(s) {
    const G = DT.callGeom(s), z = DT.view.zoom, fpx = G.f * z, fs = Math.max(11, fpx), k = fs / fpx;
    ta.style.fontSize = fs + 'px';
    ta.style.fontWeight = s.bold ? 'bold' : '';
    ta.style.fontStyle = s.italic ? 'italic' : '';
    ta.style.textDecoration = s.underline ? 'underline' : '';
    if (s.kind === 'note') { // as many rows as the editor wraps the text into, its last line on the line under the note
      const at = DT.toScreen(G.land), W = G.wrap * z * k, lh = fs * 1.25;
      ta.style.transform = 'none';
      ta.style.whiteSpace = 'pre-wrap';
      ta.style.textAlign = G.align;
      ta.style.width = W + 10 + 'px';
      ta.style.left = (G.dir > 0 ? at.x - 5 : at.x - W - 5) + 'px';
      ta.rows = 1;
      ta.rows = Math.max(1, Math.round((ta.scrollHeight - 4) / lh));
      const bottom = at.y - (0.35 - 0.22) * G.f * z * k + 3; // the last baseline 0.35 font sizes above the line, 0.22 below it to the line box's end
      ta.style.top = bottom - ta.offsetHeight + 'px';
      return;
    }
    if (G.height && G.align !== 'center') { // round 114: a height mark's text from its side of the symbol, on its baseline
      const l = G.lines[0], at = DT.toScreen({ x: l.x, y: l.y });
      ta.style.transform = 'none';
      ta.style.whiteSpace = 'pre';
      ta.style.textAlign = G.align;
      ta.rows = 1;
      ta.cols = Math.max(6, ta.placeholder.length + 1, ta.value.length + 2); // the hint fits
      ta.style.left = (G.align === 'left' ? at.x - 5 : at.x - ta.offsetWidth + 5) + 'px';
      ta.style.top = at.y + 0.22 * fs + 3 - ta.offsetHeight + 'px';
      return;
    }
    const l = G.lines[0], p = DT.toScreen({ x: l.x, y: l.y - G.cap / 2 }), lines = ta.value.split('\n');
    ta.style.left = p.x + 'px';
    ta.style.top = p.y + 'px';
    ta.style.textAlign = 'center';
    ta.rows = 1;
    ta.cols = Math.max(4, Math.max.apply(null, lines.map(function (x) { return x.length; })) + 2);
  }
  function placeEditor() {
    const s = DT.byId(DT.editingId);
    if (!s) return;
    ta.style.transform = ta.style.whiteSpace = ta.style.width = ''; // round 64: a callout's editor sets them
    if (s.type === 'call') return placeCallEditor(s);
    const lb = DT.labelBox(s); // a free shape: the frame of its label (round 20)
    const at = s.type === 'dim' ? DT.dimLabel(s) : s.type === 'conv' ? DT.convGeom(s).label || { x: (s.x1 + s.x2) / 2, y: (s.y1 + s.y2) / 2 } // round 50
      : (lb.type === 'box' ? DT.toWorld(lb, DT.labelAt(s)) : s); // round 133: where the label is drawn (its area's middle)
    const p = DT.toScreen(at), lines = ta.value.split('\n');
    ta.style.left = p.x + 'px';
    ta.style.top = p.y + 'px';
    ta.style.fontSize = Math.max(11, DT.fontMm(s) * DT.view.zoom) + 'px';
    ta.style.fontWeight = s.bold ? 'bold' : '';
    ta.style.fontStyle = s.italic ? 'italic' : '';
    ta.style.textDecoration = s.underline ? 'underline' : '';
    ta.style.textAlign = s.type === 'dim' ? 'center' : DT.alignOf(s);
    ta.rows = lines.length;
    ta.cols = Math.max(6, Math.max.apply(null, lines.map(function (l) { return l.length; })) + 2);
  }
  DT.startTextEdit = function (s) {
    if (s.type === 'conv' && s.locked) return;
    if (s.type === 'conv' && (!s.conv.label || !s.text)) DT.setConv(s, { label: true }); // round 50: a double-click brings the label back
    if (s.type === 'call' && s.locked) return;
    DT.editingId = s.id;
    editOrig = s.text || '';
    ta.value = s.type === 'dim' ? editOrig || '<>' : editOrig; // a dimension shows its "<>" (the measured length)
    ta.placeholder = DT.isHeight(s) && S.callNew === s.id ? 'Height in m' : ''; // round 114: a new height mark asks for its height
    ta.style.display = 'block';
    placeEditor();
    ta.focus();
    if (s.type === 'dim') {
      ta.setSelectionRange(ta.value.length, ta.value.length);
      DT.toast('<> is the measured length: write before or after it. Shift+Enter starts a new line; lines after the one with <> go below the dimension line. Without <> the text is fixed.', 9000);
    } else ta.select();
    DT.refresh();
  };
  function finishEdit(keep) {
    if (!DT.editingId) return;
    const s = DT.byId(DT.editingId);
    DT.editingId = null;
    ta.style.display = 'none';
    const fresh = S.callNew; S.callNew = null;
    if (s) {
      s.text = keep ? ta.value.replace(/\s+$/, '') : editOrig;
      if (s.type === 'call' && s.kind !== 'note') s.text = s.text.replace(/\s*\n\s*/g, ' ').trim(); // round 64: a number is one line
      if (fresh === s.id && DT.isHeight(s) && keep) s.text = DT.heightText(s.text); // round 114: the typed height, +2.75; later edits stay as typed
      if (s.type === 'call' && !s.text) { // round 64: a callout without text goes (like an empty text block)
        DT.doc.shapes.splice(DT.doc.shapes.indexOf(s), 1);
        DT.sel.delete(s.id);
        if (fresh === s.id) { DT.refresh(); return; } // it was never there: no undo step
      }
      if (s.type === 'dim' && s.text === '<>') s.text = ''; // only the length
      if (s.type === 'conv' && !s.text) { s.conv.label = false; s.text = editOrig || DT.convNextName(s.conv.kind, s); } // round 50: an empty label = no label
      if (s.type === 'text' && !s.text) {
        DT.doc.shapes.splice(DT.doc.shapes.indexOf(s), 1);
        DT.sel.delete(s.id);
      }
    }
    DT.commit();
  }
  ta.addEventListener('blur', function () { finishEdit(true); });
  ta.addEventListener('input', function () {
    const s = DT.byId(DT.editingId);
    if (s && s.type === 'call') { s.text = s.kind === 'note' ? ta.value : ta.value.replace(/\n/g, ' '); DT.refresh(); } // round 64: the callout follows the typing
    else DT.requestRender(); // round 133: a hatch keeps out of the text being typed (text-islands.js)
    placeEditor();
  });
  DT.editingText = function () { return ta.value; }; // round 133: the text being typed (the hatch's gap follows it)
  ta.addEventListener('keydown', function (e) {
    const s = DT.byId(DT.editingId), note = s && s.type === 'call' && s.kind === 'note';
    if (note && e.key === 'Enter') return; // round 64: in a note Enter starts a new line; Esc or a click outside finishes it
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ta.blur(); }
    else if (e.key === 'Escape') { if (note) ta.blur(); else finishEdit(false); }
  });

})();
