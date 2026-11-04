'use strict';
/*
 * picedit.js - round 35, for screenshots and plans: the free crop (an outline of clicked points, straight edges, and
 * dragged freehand parts, mixed freely; everything outside it is hidden), and the two picking tools of the Colours
 * menu: the see-through colour (a click on the background of a picture) and Pick areas of Fill inside (a click on an
 * enclosed area fills it, another click empties it). tools.js passes the mouse here while one of these tools is
 * active ('fcrop', 'keypick', 'fillpick'); the pixels are worked out in picture.js.
 */
(function () {
  const DT = window.DT;
  const TOOLS = ['fcrop', 'keypick', 'fillpick'];
  let target = null; // id of the picture or plan the tool works on
  let fc = null; // the outline being drawn: { pts: world points, drag: the freehand part being dragged, mouse }
  DT.picEdit = {};
  DT.picEdit.owns = function (t) { return TOOLS.indexOf(t) >= 0; };
  DT.picEdit.busy = function () { return DT.tool === 'fcrop' && !!fc && fc.pts.length > 0; };
  // called by DT.setTool: whatever was going on here ends
  DT.picEdit.reset = function () { fc = null; target = null; };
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
  function lockedNote(s) { return (s.type === 'plan' ? 'The plan' : 'The picture') + ' is locked. Unlock it first (Lock).'; }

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
    if (!s || !DT.isPic(s)) return DT.toast('Select one picture or plan first.');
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
    if (!DT.setClip(s, pts)) { DT.toast('Too little of the picture would be left. Draw the outline around the part to keep.'); return false; }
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
    if (!s || s.type !== 'image') return DT.toast('Select a picture first.');
    begin('keypick', s);
  };
  DT.startFillPick = function (s) {
    if (!s || s.type !== 'image') return DT.toast('Select a picture first.');
    begin('fillpick', s);
  };
  function inside(q) { return q[0] >= 0 && q[0] <= 1 && q[1] >= 0 && q[1] <= 1; }
  function pickKey(wp) {
    const s = picAt(wp), q = s && DT.fracOf(s, wp);
    if (!s || !inside(q)) { done(pic()); return DT.toast('Click on the background of the picture to make that colour see-through.'); }
    const c = DT.pictureColorAt(s, q);
    if (!c) return;
    s.keyColor = c; s.keyAuto = false; s.whiteKey = false; // round 35b: one background choice at a time
    if (s.keyTol == null) s.keyTol = DT.KEY_TOL;
    done(s);
    DT.commit();
    DT.toast('This colour is see-through now (' + c + '). Tolerance in the Background menu: higher takes similar colours too.', 6000);
  }
  function pickArea(wp) {
    const s = picAt(wp), q = s && DT.fracOf(s, wp);
    if (!s || !inside(q)) { done(pic()); return; } // a click beside the picture ends picking
    target = s.id;
    if (DT.sel.size !== 1 || !DT.sel.has(s.id)) DT.sel = new Set([s.id]);
    const r = DT.toggleFillArea(s, q);
    if (!r) return;
    if (r.tooBig) return DT.toast('This picture is too large for Fill inside.');
    if (r.line) return DT.toast('That is a line. Click inside an area.');
    if (r.outside) return DT.toast('This area is open to the edge of the picture, so it is not enclosed. If a line has a small gap, raise "Close gaps in the lines" in the Fill menu.', 8000);
    s.inSeeds = r.seeds;
    s.inFillMode = 'pick';
    if (!DT.inFillOf(s)) s.inFill = DT.IN_FILL;
    DT.commit();
  }

  // ---------- mouse (from tools.js) ----------
  DT.picEdit.down = function (e, sp, wp) {
    if (DT.tool === 'keypick') return pickKey(wp);
    if (DT.tool === 'fillpick') return pickArea(wp);
    if (!pic() || !fc) return done(null);
    if (nearFirst(sp)) return finish(); // the first point again: closed
    fc.pts.push(clicked(e, wp));
    fc.drag = { sp: sp, last: sp, from: fc.pts.length - 1, moved: false };
    DT.requestRender();
  };
  DT.picEdit.move = function (e, sp, wp) {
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
