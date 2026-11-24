'use strict';
/*
 * tools-edit-commands.js - the edit commands: copy, paste (also from another window), duplicate, delete, select all,
 * nudge with the arrow keys, the drawing order, lock. Its own state: the clipboard of this window. Moved out of
 * tools.js in round 73.
 */
(function () {
  const DT = window.DT;
  const canvas = DT.canvas;

  // ---------- edit commands ----------
  // clip = { shapes, images and plans (files by id), mmPerUnit (scale of the drawing they come from), key }
  let clipboard = null, pasteN = 0;
  // at: world point where the middle of the copies goes (Paste in the right-click menu)
  function addCopies(clip, n, at) {
    for (const id in clip.images || {}) if (!DT.doc.images[id]) DT.doc.images[id] = clip.images[id];
    for (const id in clip.plans || {}) if (!DT.doc.plans[id]) DT.doc.plans[id] = clip.plans[id];
    const ids = [], groups = {}, copies = clip.shapes.map(function (o) {
      const s = DT.clone(o);
      DT.migrateShape(s); // may come from a drawing in an older version of the tool
      DT.hatchUpgrade(s, clip.version || 3, clip.mmPerUnit || DT.doc.mmPerUnit); // a clip of an older version (another window)
      DT.callArrowUpgrade(s, clip.version || 3); // round 135
      s.id = DT.newId();
      delete s.locked; // a copy can be moved, otherwise it would sit locked on top of the original
      if (s.group) s.group = groups[s.group] || (groups[s.group] = 'g' + DT.newId()); // copies form their own group
      return s;
    });
    const k = (clip.mmPerUnit || DT.doc.mmPerUnit) / DT.doc.mmPerUnit; // other drawing scale: keep the real size
    let b = DT.boundsOf(copies);
    if (Math.abs(k - 1) > 1e-9) {
      for (const s of copies) DT.scaleShape(s, DT.clone(s), b.x + b.w / 2, b.y + b.h / 2, k, k);
      b = DT.boundsOf(copies);
    }
    let dx = (12 * n) / DT.view.zoom, dy = dx;
    const v0 = DT.fromScreen({ x: 0, y: 0 }), v1 = DT.fromScreen({ x: canvas.clientWidth, y: canvas.clientHeight });
    if (at) { dx = at.x - (b.x + b.w / 2); dy = at.y - (b.y + b.h / 2); }
    else if (b.x > v1.x || b.x + b.w < v0.x || b.y > v1.y || b.y + b.h < v0.y) { // not in view (another drawing): to the middle
      dx = (v0.x + v1.x) / 2 - (b.x + b.w / 2); dy = (v0.y + v1.y) / 2 - (b.y + b.h / 2);
    }
    for (const s of copies) {
      DT.moveFrom(s, s, dx, dy);
      if (s.type === 'conv' && DT.convAutoName(s.text)) s.text = DT.convNextName(s.conv.kind); // round 50: a copy gets the next number
      if (DT.callIsNum(s) && DT.callAutoNum(s.text)) s.text = DT.callNextNum(); // round 64: a position number too
      DT.doc.shapes.push(s);
      ids.push(s.id);
    }
    DT.setTool('select');
    DT.sel = new Set(ids);
    DT.commit();
  }
  DT.copy = function () {
    if (!DT.sel.size) return null;
    const shapes = DT.selected().map(DT.clone);
    clipboard = { version: 7, shapes: shapes, images: DT.usedImages(shapes), plans: DT.usedPlans(shapes), mmPerUnit: DT.doc.mmPerUnit, key: Math.random().toString(36).slice(2) };
    pasteN = 0;
    return clipboard;
  };
  // clip: shapes from the system clipboard (see picture.js); without it the last copy in this window.
  // at: world point for the middle of the copies (right-click menu), otherwise a little beside the last ones
  DT.paste = function (clip, at) {
    if (clip && (!clipboard || clip.key !== clipboard.key)) { clipboard = clip; pasteN = 0; }
    if (clipboard && clipboard.shapes.length) addCopies(clipboard, ++pasteN, at);
  };
  DT.canPaste = function () { return !!(clipboard && clipboard.shapes.length); };
  DT.duplicate = function () { if (DT.sel.size) addCopies({ version: 7, shapes: DT.selected(), mmPerUnit: DT.doc.mmPerUnit }, 1); };
  DT.deleteSel = function () {
    if (DT.xsel) { // the selected construction line
      DT.doc.xlines = (DT.doc.xlines || []).filter(function (x) { return x.id !== DT.xsel; });
      DT.xsel = null;
      return DT.commit();
    }
    if (DT.tool === 'node') return DT.points.remove(); // Edit points: Delete removes the selected points, never the shape
    if (!DT.sel.size) return;
    if (DT.tool === 'crop') DT.setTool('select');
    DT.doc.shapes = DT.doc.shapes.filter(function (s) { return !DT.sel.has(s.id); });
    DT.sel = new Set();
    DT.commit();
  };
  DT.selectAll = function () { // everything except the plans (as before, when the plan was the background) and the construction lines
    DT.xsel = null;
    DT.sel = new Set(DT.doc.shapes.filter(function (s) { return !DT.isPlan(s); }).map(function (s) { return s.id; }));
    DT.refresh();
  };
  DT.nudge = function (dx, dy) {
    const k = 1 / DT.view.zoom, xs = !DT.sel.size && DT.xsel && DT.xlineById(DT.xsel);
    if (xs) { DT.moveXline(xs, dx * k, dy * k); return DT.commit(); } // a construction line moves too
    if (DT.tool === 'node' && DT.points.moveBy(dx * k, dy * k)) return; // Edit points: the selected points
    if (!DT.sel.size) return;
    for (const s of DT.selected()) if (!s.locked) DT.moveFrom(s, s, dx * k, dy * k);
    DT.commit();
  };
  // all the way to the front or back
  DT.order = function (front) {
    if (!DT.sel.size) return;
    const a = DT.doc.shapes.filter(function (s) { return DT.sel.has(s.id); });
    const b = DT.doc.shapes.filter(function (s) { return !DT.sel.has(s.id); });
    DT.doc.shapes = front ? b.concat(a) : a.concat(b);
    DT.commit();
  };
  // one step forward or back: past the next shape, or past a whole group as one
  DT.orderStep = function (up) {
    if (!DT.sel.size) return;
    const runs = []; // drawing order in runs of shapes with the same group and selection
    for (const s of DT.doc.shapes) {
      const on = DT.sel.has(s.id), last = runs[runs.length - 1];
      if (last && s.group && last.group === s.group && last.on === on) last.shapes.push(s);
      else runs.push({ group: s.group, on: on, shapes: [s] });
    }
    const swap = function (i) { const t = runs[i]; runs[i] = runs[i + 1]; runs[i + 1] = t; };
    if (up) { for (let i = runs.length - 2; i >= 0; i--) if (runs[i].on && !runs[i + 1].on) swap(i); }
    else { for (let i = 1; i < runs.length; i++) if (runs[i].on && !runs[i - 1].on) swap(i - 1); }
    DT.doc.shapes = [].concat.apply([], runs.map(function (r) { return r.shapes; }));
    DT.commit();
  };
  // locks the selection, or unlocks it if everything in it is locked already
  DT.toggleLock = function () {
    const sel = DT.selected();
    if (!sel.length) return;
    const lock = !sel.every(function (s) { return s.locked; });
    if (lock && DT.tool === 'crop') DT.setTool('select');
    for (const s of sel) { if (lock) s.locked = true; else delete s.locked; }
    DT.commit();
  };
})();
