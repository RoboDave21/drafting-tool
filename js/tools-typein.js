'use strict';
/*
 * tools-typein.js - the typed boxes while drawing (like AutoCAD's dynamic input): typed sizes of shapes, lines and
 * polyline pieces, the values and keys of the boxes (DT.typeIn) and their place on the screen (DT.placeTypeIn), also for
 * Rotate by reference, Resize and a bent line's radius. Moved unchanged out of tools.js (round 94); loads after
 * tools-textedit.js.
 */
(function () {
  const DT = window.DT;
  const canvas = DT.canvas;
  const ta = document.getElementById('textedit');
  const T = DT.toolsShared;
  // the tool state and the shared helpers: tools-base.js (round 93)
  const S = T.S, circleTool = T.circleTool, snapAngle = T.snapAngle, makeShape = T.makeShape, circleShape = T.circleShape;
  // in the files that load after this one (round 94)
  function rotShow() { return T.rotShow.apply(this, arguments); } // in tools-transform.js
  function rotFinish() { return T.rotFinish.apply(this, arguments); } // in tools-transform.js
  function facShow() { return T.facShow.apply(this, arguments); } // in tools-transform.js
  function facApply() { return T.facApply.apply(this, arguments); } // in tools-transform.js
  function xlineEnd() { return T.xlineEnd.apply(this, arguments); } // in tools-pline.js
  function xlineShow() { return T.xlineShow.apply(this, arguments); } // in tools-pline.js
  function finishXline() { return T.finishXline.apply(this, arguments); } // in tools-pline.js
  function plLast() { return T.plLast.apply(this, arguments); } // in tools-pline.js
  function plShow() { return T.plShow.apply(this, arguments); } // in tools-pline.js
  function addPlPt() { return T.addPlPt.apply(this, arguments); } // in tools-pline.js
  function arcLine() { return T.arcLine.apply(this, arguments); } // in tools-radius.js
  function radiusHint() { return T.radiusHint.apply(this, arguments); } // in tools-radius.js
  function arcRadius() { return T.arcRadius.apply(this, arguments); } // in tools-radius.js
  function arcShow() { return T.arcShow.apply(this, arguments); } // in tools-radius.js
  function arcPlace() { return T.arcPlace.apply(this, arguments); } // in tools-radius.js
  function bendBack() { return T.bendBack.apply(this, arguments); } // in tools-radius.js

  // ---------- typed sizes while drawing (round 28, like AutoCAD's dynamic input) ----------
  // After the first click of a shape two small boxes sit on it: width and height for the box forms, length and angle for
  // a line, an arrow and each piece of a polyline. A digit (or . , -) goes into the first box without a click; Tab
  // moves to the other box, Enter finishes the shape (a polyline: places the piece), Backspace edits, Esc as before.
  // A typed value stays; the mouse gives what is not typed, and its side of the first point the direction. Angles: 0°
  // to the right, counter-clockwise positive (Y up, like AutoCAD). Values in the drawing's unit (DT.parseLen: units and
  // calculations; a negative size grows the other way).
  const TYPE_BOX = new Set(['rect', 'round', 'ellipse', 'triangle', 'rtriangle', 'diamond', 'pentagon', 'hexagon', 'octagon', 'cloud']);
  let ti = null; // { owner, text: [first box, second box], at: the box that takes the typing, m: mouse point, shift }
  function tiKind() {
    if (DT.editingId) return null;
    if (S.rotJob && S.rotJob.r && DT.tool === 'rotref') return 'rot'; // round 59: one box, the turn in degrees
    if (S.facJob && DT.tool === 'scalef') return 'fac'; // round 60: one box, the factor
    if (S.facJob && DT.tool === 'realsize') return 'real'; // round 80: one box, the real length of the distance
    if ((S.dimJob && S.dimJob.arc && S.dimJob.stage === 2 && DT.tool === 'arc') || (S.bendJob && DT.tool === 'select')) return 'radius'; // round 80: one box, the bent line's radius
    if (S.drawA && circleTool()) return 'circle'; // round 30: one box, the diameter
    if (S.drawA && TYPE_BOX.has(DT.tool)) return 'box';
    if ((S.drawA && (DT.tool === 'line' || DT.tool === 'arrow' || DT.tool === 'conv')) || (S.pl && (DT.tool === 'pline' || DT.tool === 'pipe'))) return 'line'; // round 50: a conveyor's length and angle
    if (S.xA && DT.tool === 'xline' && !(S.drag && S.drag.mode === 'xpt')) return 'xline'; // round 44c: one box, the angle (not while dragging)
    return null;
  }
  // the boxes of the shape being drawn; new (empty) ones for a new shape or the next piece of a polyline
  function tiState() {
    if (!tiKind()) return null;
    const kind = tiKind(), owner = kind === 'rot' ? S.rotJob : kind === 'fac' || kind === 'real' ? S.facJob : kind === 'radius' ? S.dimJob || S.bendJob : S.drawA || (S.pl ? plLast() : S.xA);
    if (!ti || ti.owner !== owner) ti = { owner: owner, text: ['', ''], at: 0, m: null, shift: false };
    return ti;
  }
  // the mouse while drawing: sw = the point after snapping; Shift on a line = 15° steps from its start
  function tiMouse(e, wp, sw) {
    const t = tiState();
    if (!t) return;
    const line = tiKind() === 'line';
    if (line && e.shiftKey && !S.pl) t.m = snapAngle(S.drawA, wp); else t.m = sw;
    t.shift = e.shiftKey;
  }
  // the typed value of box i in world units (the angle in degrees), or null while the mouse decides it
  function typedVal(i) {
    const t = tiState(), txt = t && t.text[i];
    if (!txt) return null;
    const ang = (tiKind() === 'line' && i === 1) || tiKind() === 'xline' || tiKind() === 'rot', v = ang ? DT.parseAngle(txt) : DT.parseLen(txt);
    return isFinite(v) && (ang || v !== 0) ? v : null;
  }
  // the opposite corner of a box from a with the typed sizes; m is the mouse
  function boxEnd(a, m, shift) {
    const tw = typedVal(0), th = typedVal(1);
    let w = tw != null ? Math.abs(tw) : Math.abs(m.x - a.x), h = th != null ? Math.abs(th) : Math.abs(m.y - a.y);
    if (shift) { // all sides equal (square, circle, regular polygon): an untyped side follows the typed one
      const r = DT.kindRatio(DT.tool);
      if (tw != null && th == null) h = w / r;
      else if (th != null && tw == null) w = h * r;
      else if (tw == null) { h = Math.max(h, w / r); w = h * r; }
    }
    const sx = (Math.sign(m.x - a.x) || 1) * (tw < 0 ? -1 : 1), sy = (Math.sign(m.y - a.y) || 1) * (th < 0 ? -1 : 1);
    return { x: a.x + sx * w, y: a.y + sy * h };
  }
  // the end of a line from a with the typed length and angle; m is the mouse (already snapped or at 15° steps)
  function lineEnd(a, m) {
    if (!tiKind()) return m;
    const tl = typedVal(0), ta = typedVal(1);
    if (tl == null && ta == null) return m;
    let ang = Math.atan2(m.y - a.y, m.x - a.x), len = Math.hypot(m.x - a.x, m.y - a.y);
    if (ta != null) { // the angle typed: the mouse only gives the length, along that direction
      ang = (-ta * Math.PI) / 180;
      len = Math.max(0, (m.x - a.x) * Math.cos(ang) + (m.y - a.y) * Math.sin(ang));
    }
    if (tl != null) len = tl; // a negative length points the other way
    return { x: a.x + Math.cos(ang) * len, y: a.y + Math.sin(ang) * len };
  }
  // the shape being drawn with two clicks, from the mouse and the typed sizes
  function typedShape() {
    const t = tiState(), m = (t && t.m) || S.drawA;
    if (circleTool()) return circleShape(S.drawA, m, t && t.shift, typedVal(0));
    if (TYPE_BOX.has(DT.tool)) {
      const s = makeShape(DT.tool, S.drawA, t ? boxEnd(S.drawA, m, t.shift) : m, false);
      if (t && t.shift && Math.abs(s.w - s.h * DT.kindRatio(DT.tool)) < 1e-9 * Math.max(1, s.w)) s.lockAspect = true; // Shift made all sides equal (round 30c); two different typed sizes do not
      return s;
    }
    return makeShape(DT.tool, S.drawA, lineEnd(S.drawA, m), false);
  }
  function finishDrawA(s) {
    s.id = DT.newId();
    DT.doc.shapes.push(s);
    DT.setTool('select');
    DT.sel = new Set([s.id]);
    DT.commit();
  }
  // after typing: the shape (or the polyline's next piece) follows the typed values at once
  function tiUpdate() {
    const t = tiState();
    if (tiKind() === 'rot') return rotShow(); // round 59: the selection turns to the typed angle at once
    if (tiKind() === 'fac' || tiKind() === 'real') return facShow(); // round 60: the selection changes size as the factor is typed (round 80: the length)
    if (tiKind() === 'radius') return arcShow(); // round 80: the bent line follows the typed radius
    if (S.drawA) DT.draft = typedShape();
    else if (S.pl) { S.pl.rubber = lineEnd(plLast(), (t && t.m) || plLast()); plShow(); }
    else if (S.xA) xlineShow((t && t.m) || S.xA);
    const both = typedVal(0) != null && (tiKind() === 'circle' || tiKind() === 'xline' || typedVal(1) != null || (t && t.shift && TYPE_BOX.has(DT.tool)));
    if (both) DT.overlay.snap = null; // the mouse no longer places the corner
    DT.refresh();
  }
  // Enter: finishes the shape; in a polyline it places the typed piece (with nothing typed the polyline ends as before)
  function tiEnter() {
    const t = tiState();
    if (tiKind() === 'fac' || tiKind() === 'real') { facApply(); return true; } // round 60 (round 80: the length)
    if (tiKind() === 'radius') { // round 80: places the bent line (the typed radius, else as the mouse shows it)
      if (t.text[0] && arcRadius() == null) { DT.toast(radiusHint()); return true; }
      arcShow();
      arcPlace();
      return true;
    }
    if (tiKind() === 'rot') { // round 59: places the turn (the typed angle, else as the mouse shows it)
      if (t.text[0] && typedVal(0) == null) { DT.toast('Type the angle in degrees, for example 30 (counter-clockwise) or -30 (clockwise).'); return true; }
      rotShow();
      rotFinish();
      return true;
    }
    if (tiKind() === 'xline') { // round 44c: the construction line at the typed angle
      if (typedVal(0) == null) { if (t.text[0]) DT.toast('Type the angle in degrees, for example 30 or -45.'); return !!t.text[0]; }
      finishXline(xlineEnd(t.m || S.xA));
      return true;
    }
    if (S.pl) {
      if (!t.text[0] && !t.text[1]) return false;
      const a = plLast(), p = lineEnd(a, t.m || a);
      if (Math.hypot(p.x - a.x, p.y - a.y) * DT.view.zoom < 3) { DT.toast('Type the length of this piece, or move the mouse along the angle.'); return true; }
      addPlPt(p);
      DT.refresh();
      return true;
    }
    const s = typedShape();
    if (s.type === 'line' || s.type === 'conv' ? Math.hypot(s.x2 - s.x1, s.y2 - s.y1) * DT.view.zoom < 1 : Math.min(s.w, s.h) * DT.view.zoom < 1) {
      DT.toast(s.type === 'line' || s.type === 'conv' ? 'Type the length (and Tab, the angle), or move the mouse to where the line goes.' : tiKind() === 'circle' ? 'Type the diameter, or move the mouse to the edge of the circle.' : 'Type the other size too (Tab), or move the mouse to the side the shape should grow.');
      return true;
    }
    finishDrawA(s);
    return true;
  }
  DT.typeIn = {
    // a key while a shape is drawn with clicks (ui.js asks first); true = used (no tool shortcut)
    key: function (e) {
      const t = tiState();
      if (!t || e.ctrlKey || e.metaKey || e.altKey) return false;
      const cur = t.text[t.at], any = !!(t.text[0] || t.text[1]), k = e.key;
      const one = ['circle', 'xline', 'rot', 'fac', 'real', 'radius'].indexOf(tiKind()) >= 0; // one box (round 80: the length, the radius)
      if (k === 'Escape' && S.bendJob && tiKind() === 'radius') { bendBack(); return true; } // round 80: the bend goes back, the line stays selected
      if (k === 'Tab') { if (!one) t.at = 1 - t.at; DT.requestRender(); return true; } // a circle has one box
      if (k === 'Enter') return tiEnter();
      if (k === 'Backspace') {
        if (!cur) return any || one; // the polyline's last point goes back only when nothing is typed; round 60: never deletes the selection being resized or turned (round 80: nor the bent line)
        t.text[t.at] = cur.slice(0, -1);
        tiUpdate();
        return true;
      }
      if (k.length !== 1 || k === ' ') return false; // Space still moves the view (and finishes a polyline)
      if (tiKind() === 'fac' ? (cur ? /[0-9.,+\-*/()%]/.test(k) : /[0-9.,-]/.test(k)) : cur ? /[0-9.,+\-*/()mc]/i.test(k) : /[0-9.,-]/.test(k)) { // round 60: a factor takes %, no units
        t.text[t.at] = cur + k.toLowerCase();
        tiUpdate();
        return true;
      }
      return any; // while a size is typed, letters do not switch the tool
    },
    // what the W / H fields of the bar show while drawing: { w, h } of a box, { l } of a line or polyline piece
    size: function () {
      const d = DT.draft;
      if (!d || !(S.drawA || S.pl || (S.drag && S.drag.mode === 'draw'))) return null;
      if (S.pl) { const a = plLast(), b = S.pl.rubber || a; return { l: Math.hypot(b.x - a.x, b.y - a.y) }; }
      if (d.type === 'box') return { w: d.w, h: d.h };
      if (d.type === 'line' || d.type === 'conv') return { l: Math.hypot(d.x2 - d.x1, d.y2 - d.y1) };
      return null;
    }
  };
  // Places the two boxes on the shape (render.js calls it after every frame): width under the bottom edge, height beside
  // the side edge towards the mouse; length beside the middle of the line, the angle on its other side.
  const tiEls = [document.getElementById('typeIn0'), document.getElementById('typeIn1')];
  DT.placeTypeIn = function () {
    const kind = tiKind(), t = kind && tiState(), d = DT.draft;
    if (!t || (!d && kind !== 'xline' && kind !== 'rot' && kind !== 'fac' && kind !== 'real' && kind !== 'radius')) { for (const el of tiEls) el.classList.remove('show'); return; } // a construction line has no draft (round 44c)
    if (kind === 'fac' || kind === 'real' || kind === 'radius') { // round 60, Resize by a factor: one box at the mouse, "× 1" until a factor is typed; the words under it (facShow)
      // round 80: the same box for Resize with two points (L, the distance, then the typed real length) and a bent line (R, its radius)
      const el = tiEls[0], txt = t.text[0], A = kind === 'radius' && DT.arcOf(arcLine());
      const html = '<span class="k">' + (kind === 'fac' ? '×' : kind === 'real' ? 'L' : 'R') + '</span><span class="v ' + (txt ? 'typed' : 'mouse') + '"></span>' + (kind === 'fac' ? '' : '<span class="u">' + DT.doc.unit + '</span>');
      if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
      el.querySelector('.v').textContent = txt || (kind === 'fac' ? '1' : kind === 'real' ? DT.fmt(S.facJob.dist, false) : A ? DT.fmt(A.r, false) : '∞'); // a straight line: an endless radius
      el.classList.add('on', 'show');
      tiEls[1].classList.remove('show');
      const W = canvas.clientWidth, H = canvas.clientHeight, m = kind === 'radius' ? (S.dimJob || S.bendJob).sp || DT.toScreen({ x: arcLine().x2, y: arcLine().y2 }) : S.facJob.sp;
      el.style.left = Math.round(Math.max(4, Math.min(W - el.offsetWidth - 4, m.x + 14))) + 'px';
      el.style.top = Math.round(Math.max(4, Math.min(H - el.offsetHeight - 4, m.y + 14))) + 'px';
      return;
    }
    let vals, a, b;
    if (kind === 'xline' || kind === 'rot') { // round 44c: one box beside the construction line, halfway between its point and the mouse
      // round 59, Rotate by reference: the same box, with the turn, at the mouse
      const el = tiEls[0], txt = t.text[0], rot = kind === 'rot';
      let q, ang;
      if (rot) ang = -S.rotJob.deg; // the turn, anticlockwise positive as typed
      else {
        q = xlineEnd(t.m || S.xA);
        ang = Math.hypot(q.x - S.xA.x, q.y - S.xA.y) > 0 ? parseFloat(((((Math.atan2(-(q.y - S.xA.y), q.x - S.xA.x) * 180) / Math.PI) + 360) % 180).toFixed(1)) % 180 : 0; // round 110: 0 to 179.9 like its field
      }
      const html = '<span class="k">∠</span><span class="v ' + (txt ? 'typed' : 'mouse') + '"></span><span class="u">°</span>';
      if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
      el.querySelector('.v').textContent = txt || String(parseFloat(ang.toFixed(rot && Math.abs(ang) < 10 ? 2 : 1))); // round 59: small turns with 2 decimals, as the words under it
      el.classList.add('on', 'show');
      tiEls[1].classList.remove('show');
      if (rot) { // round 59: the box at the mouse (where the turn is shown), the words of the turn under it
        const W = canvas.clientWidth, H = canvas.clientHeight, m = S.rotJob.sp;
        el.style.left = Math.round(Math.max(4, Math.min(W - el.offsetWidth - 4, m.x + 14))) + 'px';
        el.style.top = Math.round(Math.max(4, Math.min(H - el.offsetHeight - 4, m.y + 14))) + 'px';
        return;
      }
      const sa = DT.toScreen(S.xA), sb = DT.toScreen(q), l = Math.hypot(sb.x - sa.x, sb.y - sa.y), W = canvas.clientWidth, H = canvas.clientHeight;
      let nx = 0, ny = -1; // above the line (left of a vertical one), as the length box of a line
      if (l > 0.5) { nx = -(sb.y - sa.y) / l; ny = (sb.x - sa.x) / l; if (ny > 0.01 || (Math.abs(ny) <= 0.01 && nx > 0)) { nx = -nx; ny = -ny; } }
      const k = l > 0.5 ? Math.min(1, 60 / l) : 0, mx = sa.x + (sb.x - sa.x) * Math.max(0.5, k), my = sa.y + (sb.y - sa.y) * Math.max(0.5, k); // at least 60 px from its point
      const off = 6 + Math.abs(nx) * el.offsetWidth / 2 + Math.abs(ny) * el.offsetHeight / 2;
      el.style.left = Math.round(Math.max(4, Math.min(W - el.offsetWidth - 4, mx + nx * off - el.offsetWidth / 2))) + 'px';
      el.style.top = Math.round(Math.max(4, Math.min(H - el.offsetHeight - 4, my + ny * off - el.offsetHeight / 2))) + 'px';
      return;
    }
    if (kind === 'circle') { // round 30: one box under the circle, the diameter; Shift's free oval shows its width × height there
      const el = tiEls[0], txt = t.text[0], oval = !txt && t.shift;
      const html = '<span class="k">' + (oval ? '' : 'Ø') + '</span><span class="v ' + (txt ? 'typed' : 'mouse') + '"></span><span class="u">' + DT.doc.unit + '</span>';
      if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
      el.querySelector('.v').textContent = txt || (oval ? DT.fmt(d.w, false) + ' × ' + DT.fmt(d.h, false) : DT.fmt(d.w, false));
      el.classList.add('on', 'show');
      tiEls[1].classList.remove('show');
      const q = DT.toScreen({ x: d.x, y: d.y + d.h / 2 }), W = canvas.clientWidth, H = canvas.clientHeight;
      el.style.left = Math.round(Math.max(4, Math.min(W - el.offsetWidth - 4, q.x - el.offsetWidth / 2))) + 'px';
      el.style.top = Math.round(Math.max(4, Math.min(H - el.offsetHeight - 4, q.y + 6))) + 'px';
      return;
    }
    if (kind === 'box') {
      vals = [d.w, d.h];
    } else {
      a = S.pl ? plLast() : { x: d.x1, y: d.y1 };
      b = S.pl ? S.pl.rubber || a : { x: d.x2, y: d.y2 };
      vals = [Math.hypot(b.x - a.x, b.y - a.y), Math.hypot(b.x - a.x, b.y - a.y) > 0 ? (Math.atan2(-(b.y - a.y), b.x - a.x) * 180) / Math.PI : 0];
    }
    const keys = kind === 'box' ? ['W', 'H'] : ['L', '∠'];
    tiEls.forEach(function (el, i) {
      const txt = t.text[i], ang = kind === 'line' && i === 1;
      const v = txt || (ang ? String(DT.dirAngle(vals[1], 1)) : DT.fmt(vals[i], false)); // round 110: the mouse's direction 0 to 359.9
      const html = '<span class="k">' + keys[i] + '</span><span class="v ' + (txt ? 'typed' : 'mouse') + '"></span><span class="u">' + (ang ? '°' : DT.doc.unit) + '</span>';
      if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
      el.querySelector('.v').textContent = v;
      el.classList.toggle('on', t.at === i);
      el.classList.add('show');
    });
    const W = canvas.clientWidth, H = canvas.clientHeight, gap = 6;
    const put = function (el, cx, cy) { // centre at cx, cy, kept inside the canvas
      const w = el.offsetWidth, h = el.offsetHeight;
      el.style.left = Math.round(Math.max(4, Math.min(W - w - 4, cx - w / 2))) + 'px';
      el.style.top = Math.round(Math.max(4, Math.min(H - h - 4, cy - h / 2))) + 'px';
    };
    const e0 = tiEls[0], e1 = tiEls[1];
    if (kind === 'box') {
      const p = DT.toScreen({ x: d.x - d.w / 2, y: d.y - d.h / 2 }), q = DT.toScreen({ x: d.x + d.w / 2, y: d.y + d.h / 2 });
      const m = t.m || S.drawA, right = m.x >= S.drawA.x;
      put(e0, (p.x + q.x) / 2, q.y + gap + e0.offsetHeight / 2);
      put(e1, right ? q.x + gap + e1.offsetWidth / 2 : p.x - gap - e1.offsetWidth / 2, (p.y + q.y) / 2);
    } else {
      const sa = DT.toScreen(a), sb = DT.toScreen(b), l = Math.hypot(sb.x - sa.x, sb.y - sa.y);
      let nx = 0, ny = -1; // the side of the length box: above the line (left of a vertical one)
      if (l > 0.5) { nx = -(sb.y - sa.y) / l; ny = (sb.x - sa.x) / l; if (ny > 0.01 || (Math.abs(ny) <= 0.01 && nx > 0)) { nx = -nx; ny = -ny; } }
      const mx = (sa.x + sb.x) / 2, my = (sa.y + sb.y) / 2;
      const off = function (el) { return gap + Math.abs(nx) * el.offsetWidth / 2 + Math.abs(ny) * el.offsetHeight / 2; };
      put(e0, mx + nx * off(e0), my + ny * off(e0));
      put(e1, mx - nx * off(e1), my - ny * off(e1));
    }
  };

  Object.assign(T, { tiKind: tiKind, tiState: tiState, tiMouse: tiMouse, typedVal: typedVal, lineEnd: lineEnd,
    typedShape: typedShape, finishDrawA: finishDrawA }); // for the tools-*.js files after this one and tools.js
})();
