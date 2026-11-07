'use strict';
/*
 * picedit.js - round 35, for screenshots and plans: the free crop (an outline of clicked points, straight edges, and
 * dragged freehand parts, mixed freely; everything outside it is hidden), and the two picking tools of the Colours
 * menu: the see-through colour (a click on the background of a picture) and Pick areas of Fill inside (a click or a
 * drag over enclosed areas fills them, with Shift empties them; round 42). tools.js passes the mouse here while one of
 * these tools is active ('fcrop', 'keypick', 'fillpick'); the pixels are worked out in picture.js.
 */
(function () {
  const DT = window.DT;
  const TOOLS = ['fcrop', 'keypick', 'fillpick'];
  let target = null; // id of the picture or plan the tool works on
  let fc = null; // the outline being drawn: { pts: world points, drag: the freehand part being dragged, mouse }
  // Pick areas (round 42)
  let stroke = null; // the mouse button is held: { id, remove (Shift at the press), last (world point), sp, moved, changed, first }
  let hover = null; // the area under the mouse that a click would change: { id, l, remove }; drawn faintly
  let mouse = null; // the last mouse position (world), so pressing Shift without moving updates at once
  let shift = false;
  let note = ''; // shown in the bottom bar instead of the hint (an area under the mouse that is open)
  DT.picEdit = {};
  DT.picEdit.owns = function (t) { return TOOLS.indexOf(t) >= 0; };
  DT.picEdit.busy = function () { return DT.tool === 'fcrop' && !!fc && fc.pts.length > 0; };
  // called by DT.setTool: whatever was going on here ends
  DT.picEdit.reset = function () { fc = null; target = null; stroke = null; hover = null; note = ''; };
  function pic() { const s = target && DT.byId(target); return s && DT.isPic(s) ? s : null; }
  function begin(tool, s) {
    DT.setTool(tool);
    DT.sel = new Set([s.id]);
    target = s.id;
    if (tool === 'fcrop') { DT.cropId = s.id; fc = { pts: [], drag: null, mouse: null }; } // the whole picture shows faintly behind
    DT.refresh();
  }
  // back to Select with the picture still selected
  function done(s) {
    DT.setTool('select');
    if (s && DT.byId(s.id)) DT.sel = new Set([s.id]);
    DT.refresh();
  }
  function lockedNote(s) { return (s.type === 'plan' ? 'The plan' : 'The image') + ' is locked. Unlock it first (Lock).'; }

  // ---------- the form of Crop (round 35b): 'rect' (standard) or 'free', the one chosen last, kept in the browser ----------
  DT.cropMode = 'rect';
  try { if (localStorage.getItem('dt.cropMode') === 'free') DT.cropMode = 'free'; } catch (e) { /* storage not available */ }
  DT.setCropMode = function (m) {
    DT.cropMode = m === 'free' ? 'free' : 'rect';
    try { localStorage.setItem('dt.cropMode', DT.cropMode); } catch (e) { /* this window only */ }
  };
  // the Crop button and a double-click on a picture or plan: crop with the form chosen last
  DT.startCropMode = function (s) { if (DT.cropMode === 'free') DT.startFreeCrop(s); else DT.startCrop(s); };

  // ---------- free crop ----------
  DT.startFreeCrop = function (s) {
    if (!s || !DT.isPic(s)) return DT.toast('Select one image or plan first.');
    if (s.locked) return DT.toast(lockedNote(s));
    begin('fcrop', s);
  };
  function snapOf(e, wp) {
    if (!DT.snapOn || e.altKey) { DT.overlay.snap = null; return wp; }
    return DT.snapPoint(wp, [target]);
  }
  function stepAngle(a, b) { // Shift: 15° steps from the last point
    const r = Math.hypot(b.x - a.x, b.y - a.y), step = Math.PI / 12, ang = Math.round(Math.atan2(b.y - a.y, b.x - a.x) / step) * step;
    return { x: a.x + Math.cos(ang) * r, y: a.y + Math.sin(ang) * r };
  }
  function clicked(e, wp) {
    const last = fc.pts[fc.pts.length - 1];
    return e.shiftKey && last ? stepAngle(last, wp) : snapOf(e, wp);
  }
  function nearFirst(sp) {
    if (!fc || fc.pts.length < 3) return false;
    const f = DT.toScreen(fc.pts[0]);
    return Math.hypot(f.x - sp.x, f.y - sp.y) <= 8;
  }
  // closes the outline and crops; false (with a message) if it cannot
  function finish() {
    const s = pic();
    if (!s || !fc) return false;
    const tol = 0.5 / DT.view.zoom, pts = [];
    for (const p of fc.pts) { const l = pts[pts.length - 1]; if (!l || Math.hypot(p.x - l.x, p.y - l.y) > tol) pts.push(p); } // a double-click adds a point twice
    if (pts.length > 3 && Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].y - pts[pts.length - 1].y) <= tol) pts.pop();
    if (pts.length < 3) { DT.toast('Click at least three points around the part to keep (or drag around it).'); return false; }
    if (!DT.setClip(s, pts)) { DT.toast('Too little of the image would be left. Draw the outline around the part to keep.'); return false; }
    DT.setTool('select');
    DT.sel = new Set([s.id]);
    DT.commit();
    DT.toast('Cropped. "Reset crop" shows everything again; Edit points (E) changes the outline.', 6000);
    return true;
  }
  DT.picEdit.finish = function () { if (DT.tool === 'fcrop') finish(); };
  DT.picEdit.dblclick = function () { if (DT.tool === 'fcrop' && fc && fc.pts.length >= 3) finish(); };

  // ---------- picking on the picture ----------
  // the picture under the mouse for the picking tools: the one the tool was started on, else the top picture there
  function picAt(wp) {
    const tol = 2 / DT.view.zoom, s = pic();
    if (s && s.type === 'image' && DT.hit(s, wp, tol)) return s;
    const sh = DT.doc.shapes;
    for (let i = sh.length - 1; i >= 0; i--) if (sh[i].type === 'image' && !sh[i].locked && DT.hit(sh[i], wp, tol)) return sh[i];
    return null;
  }
  DT.startKeyPick = function (s) {
    if (!s || s.type !== 'image') return DT.toast('Select an image first.');
    begin('keypick', s);
    setCursor();
  };
  DT.startFillPick = function (s) {
    if (!s || s.type !== 'image') return DT.toast('Select an image first.');
    if (DT.tool === 'fillpick' && target === s.id) return; // already picking on it (round 42: All and Pick areas both pick)
    begin('fillpick', s);
    shift = false;
    setCursor();
    // the areas are worked out now (once), so the preview under the mouse is ready when the mouse comes to the picture
    setTimeout(function () { if (DT.tool === 'fillpick' && pic()) { info(pic()); updateHover(); } }, 30);
  };
  function inside(q) { return q[0] >= 0 && q[0] <= 1 && q[1] >= 0 && q[1] <= 1; }
  function pickKey(wp) {
    const s = picAt(wp), q = s && DT.fracOf(s, wp);
    if (!s || !inside(q)) { done(pic()); return DT.toast('Click on the background of the image to make that colour see-through.'); }
    const c = DT.pictureColorAt(s, q);
    if (!c) return;
    s.keyColor = c; s.keyAuto = false; s.whiteKey = false; // round 35b: one background choice at a time
    if (s.keyTol == null) s.keyTol = DT.KEY_TOL;
    done(s);
    DT.commit();
    DT.toast('This colour is see-through now (' + c + '). Tolerance in the Background menu: higher takes similar colours too.', 6000);
  }
  // ---------- Pick areas (round 35; round 42: drag, Shift removes, preview under the mouse, bucket pointers) ----------
  // A click or a drag only ever adds areas; with Shift held at the press it only removes them. Every area the mouse
  // enters while the button is held changes at once; letting go makes it one undo step (a click: one step too). An area
  // is stored as its deepest point (farthest from the lines), so it stays picked when Close gaps changes. In All, Shift
  // takes areas out: the picture then switches to Pick areas with every other enclosed area picked.
  const OPEN = 'This area is open to the edge of the image, so it is not enclosed. If a line has a small gap, raise Close gaps in the Fill menu.';
  const NONE = new Set();
  let memo = { id: '', seeds: null, key: '', set: NONE };
  // pointers: a paint bucket, tipped over, the paint dropping at the bottom left: the drop is the hot spot (HOT, CSS px),
  // where a click fills; + (adds) or − (removes) at the upper right, away from the drop (round 42b, his report: the sign
  // under the bucket looked like the point that clicks). White with a black edge like the other pointers (tools-pointers.js
  // cursorSvg), the signs on whole pixels at every scaling.
  const BUCKET = [{ p: [[17, 12], [24, 19], [17, 26], [10, 19]] }, { a: [17, 19, 7, 180, 270, 1] }, { l: [10, 19, 10, 21.5, 1.5] },
    { r: [8.5, 21.5, 11.5, 25.5, 1.5] }];
  const HOT = '10 24';
  function bucket(sign) {
    const set = [1, 1.25, 1.5, 2, 3].map(function (k) { return 'url("data:image/svg+xml,' + encodeURIComponent(DT.cursorSvg(BUCKET.concat(sign), k)) + '") ' + k + 'x'; }).join(', ');
    for (const f of ['image-set', '-webkit-image-set']) { const v = f + '(' + set + ') ' + HOT + ', crosshair'; if (window.CSS && CSS.supports('cursor', v)) return v; }
    return 'url("data:image/svg+xml,' + encodeURIComponent(DT.cursorSvg(BUCKET.concat(sign), 1)) + '") ' + HOT + ', crosshair';
  }
  const ADD_CURSOR = bucket([{ r: [22, 6, 30, 8] }, { r: [25, 3, 27, 11] }]);
  const REMOVE_CURSOR = bucket([{ r: [22, 6, 30, 8] }]);
  DT.picEdit.CURSORS = { add: ADD_CURSOR, remove: REMOVE_CURSOR }; // for tests
  function setCursor() {
    if (DT.spaceDown) return;
    if (DT.tool === 'keypick') { DT.canvas.style.cursor = DT.PICK_CURSOR; return; } // round 49: Copy style's eyedropper (round 38), the same pointer
    if (DT.tool !== 'fillpick') return;
    DT.canvas.style.cursor = (stroke ? stroke.remove : shift) ? REMOVE_CURSOR : ADD_CURSOR;
  }
  function info(s) { const I = s && DT.fillAreas.info(s); return I && !I.tooBig ? I : null; }
  function modeOf(s) { return !DT.inFillOf(s) ? 'off' : s.inFillMode === 'pick' ? 'pick' : 'all'; }
  // the enclosed areas s fills now: a Set of area numbers, or 'all'
  function picked(s, I) {
    const m = modeOf(s);
    if (m !== 'pick') return m === 'all' ? 'all' : NONE;
    if (memo.id !== s.id || memo.seeds !== s.inSeeds || memo.key !== I.key) memo = { id: s.id, seeds: s.inSeeds, key: I.key, set: DT.fillAreas.picked(I, s.inSeeds) };
    return memo.set;
  }
  function isFilled(s, I, l) { const p = picked(s, I); return p === 'all' ? !DT.fillAreas.open(I, l) : p.has(l); }
  // q (fraction of the whole image) lies on the shown part of s (not cropped away)
  function shown(s, q, wp) {
    const c = s.crop || [0, 0, 1, 1];
    return q[0] >= c[0] && q[0] <= c[2] && q[1] >= c[1] && q[1] <= c[3] && (!DT.hasClip(s) || DT.hit(s, wp, 0));
  }
  // the area at q added (remove: emptied); true if something changed
  function paintAt(s, I, q, remove) {
    const l = DT.fillAreas.at(I, q);
    if (!l || DT.fillAreas.open(I, l) || isFilled(s, I, l) !== remove) return false; // a line, open, or nothing to do
    const mode = modeOf(s), seeds = s.inSeeds || [], prev = picked(s, I);
    let next;
    if (!remove) { // (in All every enclosed area is filled already, so this is Off or Pick areas)
      s.inSeeds = (mode === 'pick' ? seeds : []).concat([DT.fillAreas.point(I, l)]);
      next = new Set(mode === 'pick' ? prev : NONE);
      next.add(l);
      if (mode === 'off') s.inFill = DT.IN_FILL; // the blue until another colour is chosen
    } else if (mode === 'all') { // All, then Shift: every other enclosed area becomes a picked one
      s.inSeeds = DT.fillAreas.allBut(I, l);
      next = DT.fillAreas.picked(I, s.inSeeds);
    } else {
      s.inSeeds = seeds.filter(function (t) { return DT.fillAreas.at(I, t) !== l; });
      next = new Set(prev);
      next.delete(l);
    }
    s.inFillMode = 'pick';
    memo = { id: s.id, seeds: s.inSeeds, key: I.key, set: next };
    if (mode !== 'off') DT.fillAreas.patch(s, mode, seeds); // only the part that changed is drawn again
    return true;
  }
  // the button held: every area along the way from the last point, in steps of 2 screen pixels
  function strokeTo(wp) {
    const s = DT.byId(stroke.id), I = info(s);
    if (!I) return;
    const a = stroke.last, n = Math.max(1, Math.ceil((Math.hypot(wp.x - a.x, wp.y - a.y) * DT.view.zoom) / 2));
    let changed = false;
    for (let i = 1; i <= n; i++) {
      const p = { x: a.x + ((wp.x - a.x) * i) / n, y: a.y + ((wp.y - a.y) * i) / n }, q = DT.fracOf(s, p);
      if (shown(s, q, p) && paintAt(s, I, q, stroke.remove)) changed = true;
    }
    stroke.last = wp;
    if (changed) { stroke.changed = true; DT.refresh(); }
  }
  // what a click at the mouse would change, drawn faintly; an open area says so in the bottom bar
  function updateHover() {
    const was = hover, wasNote = note, s = pic();
    hover = null; note = '';
    if (DT.tool === 'fillpick' && s && s.type === 'image' && mouse && !stroke && DT.hit(s, mouse, 0)) {
      const q = DT.fracOf(s, mouse), I = shown(s, q, mouse) && info(s);
      const l = I ? DT.fillAreas.at(I, q) : 0;
      if (l && DT.fillAreas.open(I, l)) { if (!shift) note = OPEN; } else if (l && isFilled(s, I, l) === shift) hover = { id: s.id, l: l, remove: shift };
    }
    setCursor();
    if (note !== wasNote) DT.refresh();
    else if ((was && was.l) !== (hover && hover.l) || (was && was.remove) !== (hover && hover.remove)) DT.requestRender();
  }
  function setShift(on) {
    if (shift === on || DT.tool !== 'fillpick') return;
    shift = on;
    updateHover();
    DT.refresh(); // the hint in the bottom bar
  }
  window.addEventListener('keyup', function (e) { if (e.key === 'Shift') setShift(false); });
  window.addEventListener('blur', function () { setShift(false); });
  function fillDown(e, sp, wp) {
    const s = picAt(wp), q = s && DT.fracOf(s, wp);
    if (!s || !inside(q)) { done(pic()); if (DT.ui && DT.ui.closePops) DT.ui.closePops(); return; } // a click beside the picture ends picking
    if (target !== s.id) memo = { id: '', seeds: null, key: '', set: NONE };
    target = s.id;
    if (DT.sel.size !== 1 || !DT.sel.has(s.id)) DT.sel = new Set([s.id]);
    const I0 = DT.fillAreas.info(s);
    if (!I0) return;
    if (I0.tooBig) return DT.toast('This image is too large for Fill inside.');
    shift = e.shiftKey;
    hover = null; note = '';
    const l = DT.fillAreas.at(I0, q);
    stroke = { id: s.id, remove: e.shiftKey, last: wp, sp: sp, moved: false, changed: false,
      first: !shown(s, q, wp) ? '' : !l ? 'line' : DT.fillAreas.open(I0, l) ? 'open' : isFilled(s, I0, l) ? 'filled' : 'empty' };
    setCursor();
    if (shown(s, q, wp) && paintAt(s, I0, q, stroke.remove)) stroke.changed = true;
    DT.refresh();
  }
  function fillUp() {
    const st = stroke;
    stroke = null;
    if (!st) return;
    if (st.changed) DT.commit(); // the whole drag (or the click) is one undo step
    else if (!st.moved) { // a click that changed nothing: why
      if (st.first === 'line' && !st.remove) DT.toast('That is a line. Click inside an area.');
      else if (st.first === 'open') DT.toast(OPEN, 8000);
      else if (st.first === 'filled' && !st.remove) DT.toast('This area is filled already. Shift + click empties it.');
      else if (st.first === 'empty' && st.remove) DT.toast('This area is not filled.');
    }
    updateHover();
    DT.refresh();
  }
  // which hint the bottom bar shows (ui.js HINTS) and a note instead of it
  DT.picEdit.hintKey = function () {
    if (DT.tool !== 'fillpick') return null;
    if (stroke ? stroke.remove : shift) return 'fillremove';
    const s = pic();
    return s && modeOf(s) === 'all' ? 'fillall' : 'fillpick';
  };
  DT.picEdit.note = function () { return DT.tool === 'fillpick' ? note : ''; };
  DT.picEdit.cursor = setCursor;
  // the preview under the mouse (render.js, in drawing units after the shapes): adding a light tint of the fill colour,
  // removing a white veil with red stripes ("will be emptied")
  let tile = null;
  function stripes(M, k) { // the area's box in red stripes 8 screen pixels apart (k: screen pixels per image pixel)
    const key = M.l + ':' + Math.round(Math.log2(k) * 8);
    if (M.sk === key) return M.st;
    if (!tile) {
      tile = document.createElement('canvas');
      tile.width = tile.height = 8;
      const t = tile.getContext('2d');
      t.strokeStyle = '#dc2626'; t.lineWidth = 1.5;
      t.beginPath(); t.moveTo(-1, 9); t.lineTo(9, -1); t.moveTo(-1, 1); t.lineTo(1, -1); t.moveTo(7, 9); t.lineTo(9, 7); t.stroke();
    }
    const c = document.createElement('canvas');
    c.width = M.w; c.height = M.h;
    const cx = c.getContext('2d'), pat = cx.createPattern(tile, 'repeat');
    if (pat.setTransform) pat.setTransform(new DOMMatrix().scale(1 / k));
    cx.drawImage(M.c, 0, 0);
    cx.globalCompositeOperation = 'source-in';
    cx.fillStyle = pat;
    cx.fillRect(0, 0, M.w, M.h);
    M.sk = key; M.st = c;
    return c;
  }
  DT.picEdit.drawFill = function (c) {
    if (DT.tool !== 'fillpick' || !hover || stroke) return;
    const s = DT.byId(hover.id), I = info(s);
    if (!I) return;
    const M = DT.fillAreas.mask(I, hover.l, hover.remove ? '#ffffff' : DT.inFillOf(s) || DT.IN_FILL), f = DT.fullFrame(s, true);
    const x = f.x + (M.x / M.W) * f.w, y = f.y + (M.y / M.H) * f.h, w = (M.w / M.W) * f.w, h = (M.h / M.H) * f.h;
    c.save();
    c.translate(s.x, s.y);
    c.rotate(((s.rot || 0) * Math.PI) / 180);
    if (DT.hasClip(s)) { DT.clipPath(c, s); c.clip(); }
    c.beginPath(); c.rect(-s.w / 2, -s.h / 2, s.w, s.h); c.clip(); // the cropped part only
    if (s.flip) c.scale(-1, 1);
    c.globalAlpha = hover.remove ? 0.7 : 0.4;
    c.drawImage(M.c, x, y, w, h);
    if (hover.remove) {
      c.globalAlpha = 0.9;
      c.drawImage(stripes(M, (DT.view.zoom * (window.devicePixelRatio || 1) * f.w) / M.W), x, y, w, h);
    }
    c.restore();
  };

  // ---------- mouse (from tools.js) ----------
  DT.picEdit.down = function (e, sp, wp) {
    if (DT.tool === 'keypick') return pickKey(wp);
    if (DT.tool === 'fillpick') return fillDown(e, sp, wp);
    if (!pic() || !fc) return done(null);
    if (nearFirst(sp)) return finish(); // the first point again: closed
    fc.pts.push(clicked(e, wp));
    fc.drag = { sp: sp, last: sp, from: fc.pts.length - 1, moved: false };
    DT.requestRender();
  };
  DT.picEdit.move = function (e, sp, wp) {
    if (DT.tool === 'keypick') return setCursor(); // again after moving the view (the middle button or Space)
    if (DT.tool === 'fillpick') {
      mouse = wp;
      if (stroke) {
        if (!stroke.moved && Math.hypot(sp.x - stroke.sp.x, sp.y - stroke.sp.y) > 3) stroke.moved = true;
        return strokeTo(wp);
      }
      if (e.shiftKey !== shift) return setShift(e.shiftKey);
      return updateHover();
    }
    if (DT.tool !== 'fcrop' || !fc) return;
    const d = fc.drag;
    if (d) { // the button is held: a freehand part, point by point (not snapped)
      if (!d.moved && Math.hypot(sp.x - d.sp.x, sp.y - d.sp.y) > 4) d.moved = true;
      if (d.moved && Math.hypot(sp.x - d.last.x, sp.y - d.last.y) >= 2) { fc.pts.push(wp); d.last = sp; }
      DT.overlay.snap = null;
      fc.mouse = wp;
    } else fc.mouse = fc.pts.length ? clicked(e, wp) : snapOf(e, wp);
    DT.canvas.style.cursor = nearFirst(sp) && !d ? 'pointer' : 'crosshair';
    DT.requestRender();
  };
  DT.picEdit.up = function (e, sp) {
    if (DT.tool === 'fillpick') return fillUp();
    if (DT.tool !== 'fcrop' || !fc || !fc.drag) return;
    const d = fc.drag;
    fc.drag = null;
    if (!d.moved) return;
    // the freehand part: thinned (half a screen pixel), its first point stays where it was clicked
    const part = fc.pts.slice(d.from).map(function (p) { return [p.x, p.y]; });
    const thin = DT.simplify(part, 0.5 / DT.view.zoom).map(function (p) { return { x: p[0], y: p[1] }; });
    fc.pts = fc.pts.slice(0, d.from).concat(thin);
    // let go near where the outline started: it is closed (like a lasso)
    if (fc.pts.length >= 4) {
      const f = DT.toScreen(fc.pts[0]);
      if (Math.hypot(f.x - sp.x, f.y - sp.y) <= 12) { fc.pts.pop(); finish(); return; }
    }
    DT.requestRender();
  };
  // keys: Enter closes the outline, Esc cancels, Backspace takes the last point back; Enter or Esc end picking
  DT.picEdit.key = function (e) {
    if (!DT.picEdit.owns(DT.tool)) return false;
    const k = e.key;
    if (DT.tool === 'fcrop') {
      if (k === 'Enter') { if (fc && fc.pts.length) finish(); else done(pic()); return true; }
      if (k === 'Escape') { done(pic()); DT.toast('Cropping cancelled.'); return true; }
      if ((k === 'Backspace' || k === 'Delete') && fc) { fc.pts.pop(); DT.requestRender(); return true; }
      return false;
    }
    if (DT.tool === 'fillpick' && k === 'Shift') { setShift(true); return false; } // round 42: the pointer and the preview at once
    if (k === 'Enter' || k === 'Escape') { done(pic()); return true; }
    return false;
  };

  // ---------- drawing (render.js, instead of the selection handles) ----------
  DT.picEdit.draw = function (c) {
    if (DT.tool !== 'fcrop' || !fc) return false;
    const s = pic();
    c.save();
    c.setLineDash([]);
    if (s) { // the frame of the whole picture, thin
      c.strokeStyle = 'rgba(37,99,235,.5)'; c.lineWidth = 1;
      c.setLineDash([4, 3]);
      c.beginPath();
      DT.frame(s).map(DT.toScreen).forEach(function (p, i) { if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); });
      c.closePath(); c.stroke();
      c.setLineDash([]);
    }
    const pts = fc.pts.map(DT.toScreen), m = fc.mouse && DT.toScreen(fc.mouse);
    if (pts.length) {
      const line = function () {
        c.beginPath();
        pts.forEach(function (p, i) { if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); });
        if (m && !fc.drag) c.lineTo(m.x, m.y);
        c.stroke();
      };
      c.lineJoin = 'round';
      c.strokeStyle = '#fff'; c.lineWidth = 4; line(); // a white edge, so the outline shows on dark screenshots
      c.strokeStyle = '#2563eb'; c.lineWidth = 2; line();
      if (pts.length >= 2 && m) { // where the outline will close
        c.setLineDash([4, 4]); c.lineWidth = 1;
        c.beginPath(); c.moveTo((fc.drag ? pts[pts.length - 1] : m).x, (fc.drag ? pts[pts.length - 1] : m).y); c.lineTo(pts[0].x, pts[0].y); c.stroke();
        c.setLineDash([]);
      }
      const hot = m && pts.length >= 3 && Math.hypot(m.x - pts[0].x, m.y - pts[0].y) <= 8; // a click here closes it
      c.fillStyle = hot ? '#2563eb' : '#fff'; c.lineWidth = 1.5;
      c.beginPath(); c.arc(pts[0].x, pts[0].y, hot ? 7 : 5, 0, Math.PI * 2); c.fill(); c.stroke();
    }
    c.restore();
    return true;
  };
})();
