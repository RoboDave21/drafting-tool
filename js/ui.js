'use strict';
/*
 * ui.js - the core of the user interface (round 70: ui.js was split into the ui-*.js files by topic). It makes
 * DT.uiShared, the names the ui files share with each other (each file takes what it needs from it at its top and
 * adds what the others use at its end), and holds the small helpers every part uses: $, apply(patch) (all styling),
 * addBtn, rowOff (a greyed row of a menu), mark (the active option of a row).
 * The ui files load in this order (index.html), every name defined before it is used while the page loads:
 * ui.js, ui-icons.js, ui-colours.js, ui-popups.js, ui-bars.js, ui-fields.js, ui-panels.js, ui-pictures.js,
 * ui-dialogs.js, ui-refresh.js (it also makes DT.ui, the part the other files use), ui-pixels.js, ui-keys.js.
 */
(function () {
  const DT = window.DT, U = DT.uiShared = {}; // what the ui files share (round 70)

  const $ = function (id) { return document.getElementById(id); };

  // Change the style (round 33: per tool). With objects selected it changes them, and each one's new style becomes the
  // memory of the tool that draws its kind (only that tool; DT.rememberStyle). With nothing selected it changes the
  // memory of the tool in use (or of the drawing tool used last). Only the text height is shared by all tools (round 33c).
  // A dimension's fill is the background behind its text, in the dimension tool's own memory.
  function apply(patch, commit) {
    const sel = DT.selected();
    if (sel.length) {
      for (const s of sel) DT.applyTo(s, patch);
      DT.rememberStyle(sel, patch);
      if ('textH' in patch) DT.style.textH = patch.textH; // shared, also when the selection does not take it
    } else {
      const st = DT.style;
      if ('strokeWidth' in patch && !('autoW' in patch)) st.autoW = false; // round 75: a size chosen turns Auto off
      if ('textH' in patch && !('textAuto' in patch)) st.textAuto = false;
      if (patch.shadow && !st.shadow) { st.shadowColor = DT.SHADOW_COLOR; st.shadowDist = DT.SHADOW_DIST; } // a new shadow: the standard one (round 21b)
      if (patch.hatch && !st.hatch) for (const k in DT.HATCH_STD) st[k] = DT.HATCH_STD[k]; // a new hatch: the standard settings (round 53)
      for (const k in patch) if (k in st) st[k] = patch[k];
    }
    if (commit === false) DT.refresh(); else DT.commit();
  }

  function addBtn(parent, html, title, data, onclick) {
    const b = document.createElement('button');
    b.innerHTML = html; b.title = title; b.dataset.v = data; b.onclick = onclick;
    parent.appendChild(b);
    return b;
  }
  // round 36: a row of the Image / PDF menus that does not apply now is greyed, not hidden; its tip then starts with why
  function rowOff(row, off, why) {
    row.classList.toggle('off', off);
    row.title = (off ? why + ' ' : '') + (row.dataset.tip || '');
  }
  // Colour rows (.sw) mark only one swatch of that colour: the one clicked last, else the first (round 20b, his
  // report: a palette place and the own colour with the same colour lit up together and looked like one button).
  function mark(box, v) {
    const sw = box.classList.contains('sw'), last = sw && box.last && box.last.dataset.v === String(v) ? box.last : null;
    let one = false;
    box.querySelectorAll('button').forEach(function (b) {
      const on = last ? b === last : b.dataset.v === String(v) && !(one && sw);
      if (on) one = true;
      b.classList.toggle('active', on);
    });
  }

  // for the other ui files
  Object.assign(U, { $: $, addBtn: addBtn, apply: apply, mark: mark, rowOff: rowOff });
})();
