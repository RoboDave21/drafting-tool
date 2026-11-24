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
  // Round 134 (his report: "the text gets slightly bigger when editing and then shrinks"): the text being typed sits at the
  // size and on the place where it is drawn: its first baseline (a note: its last) on the drawn one, its start, middle or
  // end on the drawn line's, turned with it. Only when the drawn letters are smaller than 11 px on the screen they grow to
  // 11 px, around the middle of the text (the start, middle or end staying). The browser puts a line's baseline where the
  // font's rounded heights say: measured (baseOf), not worked out. A callout's editor: round 64 (a number one line, a note
  // as wide as the note, Enter = a new line); the callout follows the typing.
  const probe = document.createElement('div'), mark = document.createElement('span');
  probe.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;white-space:pre;line-height:1.25;padding:0;border:0;' +
    'font-family:"Arimo", Arial, sans-serif;font-size-adjust:none;font-feature-settings:normal';
  mark.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
  probe.append('H', mark);
  ta.parentNode.appendChild(probe);
  const bases = {};
  function baseOf(fs) { // where the baseline of a line lies below the line's top, in CSS px, for the editor's font now
    const key = fs + ta.style.fontWeight + ta.style.fontStyle;
    if (bases[key] == null) {
      probe.style.fontSize = fs + 'px'; probe.style.fontWeight = ta.style.fontWeight; probe.style.fontStyle = ta.style.fontStyle;
      bases[key] = mark.getBoundingClientRect().top - probe.getBoundingClientRect().top;
    }
    return bases[key];
  }
  function fontOf(s) { // the editor's letters: the drawn size on the screen (at least 11 px), bold, italic, underlined
    const fs = Math.max(11, DT.fontMm(s) * DT.view.zoom);
    ta.style.fontSize = fs + 'px';
    ta.style.fontWeight = s.bold ? 'bold' : '';
    ta.style.fontStyle = s.italic ? 'italic' : '';
    ta.style.textDecoration = s.underline ? 'underline' : '';
    return fs;
  }
  // o: the drawn text: f (font size, world), at (world point: the first line's baseline at the start / middle / end, by
  // align), rot (degrees, as drawn), mid (how far the text's middle lies below that baseline, world: the editor grows around
  // it), last (a note: the last line's baseline is the one kept)
  function put(o) {
    const z = DT.view.zoom, fpx = o.f * z, fs = Math.max(11, fpx), k = fs / fpx;
    ta.style.textAlign = o.align;
    const cs = getComputedStyle(ta), padL = parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth),
      padR = parseFloat(cs.paddingRight) + parseFloat(cs.borderRightWidth), padT = parseFloat(cs.paddingTop) + parseFloat(cs.borderTopWidth);
    const lh = fs * 1.25, w = ta.offsetWidth;
    const by = o.mid * z * (1 - k); // enlarged: the baseline moves away from the text's middle
    const dx = o.align === 'left' ? -padL : o.align === 'right' ? padR - w : -w / 2;
    const dy = by - padT - baseOf(fs) - (o.last ? (ta.rows - 1) * lh : 0);
    const p = DT.toScreen(o.at);
    ta.style.left = p.x + 'px';
    ta.style.top = p.y + 'px';
    ta.style.transform = (o.rot ? 'rotate(' + o.rot + 'deg) ' : '') + 'translate(' + dx + 'px, ' + dy + 'px)';
  }
  // the first baseline of a text block drawn by render-shapes.js drawTextBlock (half, dy: as drawn there; dx: moved along)
  // in the frame fr (x, y, rot): the world point, and its middle below it
  function blockAt(b, fr, half, dy, dx) {
    const f = DT.fontMm(b), n = DT.textLines(b).length, align = DT.alignOf(b);
    const x = (align === 'center' ? 0 : align === 'left' ? -half : half) + (dx || 0), y = (dy || 0) - (n * f * 1.25) / 2 + 0.625 * f + DT.TEXT_MID * f;
    const q = DT.rot(x, y, fr.rot || 0);
    return { f: f, align: align, rot: fr.rot || 0, at: { x: fr.x + q.x, y: fr.y + q.y }, mid: (dy || 0) - y };
  }
  function placeCallEditor(s) {
    const G = DT.callGeom(s), l = G.lines[0] || { x: G.land.x, y: G.land.y, text: '' };
    if (s.kind === 'note') { // as many rows as the editor wraps the text into, its last line on the last drawn line
      const z = DT.view.zoom, fs = fontOf(s), W = G.wrap * z * (fs / (G.f * z)), last = G.lines[G.lines.length - 1] || l;
      ta.style.whiteSpace = 'pre-wrap';
      ta.style.textAlign = G.align;
      ta.style.width = W + ta.offsetWidth - ta.clientWidth + 8 + 'px'; // the wrap width inside the padding and the border
      ta.rows = 1;
      ta.rows = Math.max(1, Math.round((ta.scrollHeight - 4) / (fs * 1.25)));
      return put({ f: G.f, align: G.align, at: { x: last.x, y: last.y }, mid: -G.cap / 2, last: true });
    }
    ta.style.whiteSpace = 'pre';
    ta.rows = 1;
    ta.cols = G.height && G.align !== 'center' ? Math.max(6, ta.placeholder.length + 1, ta.value.length + 2) // round 114: the hint fits
      : Math.max(4, ta.value.length + 2);
    put({ f: G.f, align: G.align, at: { x: l.x, y: l.y }, mid: -G.cap / 2 });
  }
  function placeEditor() {
    const s = DT.byId(DT.editingId);
    if (!s) return;
    ta.style.whiteSpace = ta.style.width = ''; // round 64: a callout's editor sets them
    fontOf(s);
    const lines = ta.value.split('\n');
    ta.rows = lines.length;
    ta.cols = Math.max(6, Math.max.apply(null, lines.map(function (l) { return l.length; })) + 2);
    if (s.type === 'call') return placeCallEditor(s);
    const typed = Object.assign({}, s, { text: ta.value }); // where the typed text will be drawn
    let o;
    if (s.type === 'dim') { // its first line, centred on the dimension line's middle, turned with it
      const L = DT.dimLayout(typed), l0 = L.lines[0];
      o = blockAt({ text: l0.text, textH: s.textH, align: 'center' }, { x: L.mid.x, y: L.mid.y, rot: L.rot }, 0, -l0.d);
    } else if (s.type === 'conv' || (s.type === 'poly' && s.pipe)) { // round 50, round 31: the label, centred and turned along
      const G = s.type === 'conv' ? DT.convGeom(s) : DT.pipeGeom(s), lb = G.label || { x: (s.x1 + s.x2) / 2, y: (s.y1 + s.y2) / 2, rot: 0 };
      o = blockAt({ text: ta.value, textH: s.textH, align: 'center' }, lb, 0, 0);
    } else if (s.type === 'text') o = blockAt(typed, s, DT.textExtent(typed).w / 2, 0);
    else { // a label of a box form or a free shape (round 20): where it is drawn (round 133: its area's middle; round 134: its room)
      const lb = DT.labelBox(typed), at = DT.labelAt(typed);
      o = blockAt(Object.assign({}, lb, { text: ta.value }), lb, Math.max(0, lb.w / 2 - DT.labelPad(lb)), at.y, at.x);
    }
    put(o);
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
