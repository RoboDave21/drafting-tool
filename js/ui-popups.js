'use strict';
/*
 * ui-popups.js - menus: the click menus under their buttons (popup, closePops), the hover panels, only one at a time
 * (hoverPanel), and the right-click menu (contextMenu, menu, its submenus).
 */
(function () {
  const DT = window.DT, U = DT.uiShared;
  // from the ui files before this one
  const $ = U.$, ICON = U.ICON, apply = U.apply, svg = U.svg;
  // from the ui files after this one, looked up when called
  function nameSnap() { return U.nameSnap.apply(this, arguments); }
  function openDialog() { return U.openDialog.apply(this, arguments); }

  // Small menus that open under their button on a click and close on a click elsewhere.
  const POPS = [];
  function closePops() { for (const p of POPS) p[1].classList.remove('open'); DT.preview.clear(); } // round 55: a preview goes with its menu
  // anchor: what the menu lines up with (default the button)
  function popup(btn, pop, anchor) {
    POPS.push([btn, pop]);
    btn.onclick = function () {
      const open = !pop.classList.contains('open');
      closePops();
      if (!open) return;
      hpCloseAll(); // round 49: never a hover panel and a click menu on top of each other
      DT.tips.hide(); // round 83: a menu that opens ends the tip
      pop.classList.add('open');
      const r = (anchor || btn).getBoundingClientRect();
      pop.style.left = Math.max(4, Math.min(r.left, window.innerWidth - pop.offsetWidth - 4)) + 'px';
      pop.style.top = r.bottom + 4 + 'px';
      // a long menu on a low window scrolls instead of running off the bottom (round 35: the menus of pictures grew)
      pop.style.maxHeight = Math.max(160, window.innerHeight - r.bottom - 12) + 'px';
      pop.style.overflowY = pop.scrollHeight > pop.clientHeight + 1 ? 'auto' : '';
    };
  }
  document.addEventListener('mousedown', function (e) {
    for (const p of POPS) {
      if (p[1].contains(e.target) || p[0].contains(e.target) || DT.colorPicker.contains(e.target)) continue; // round 48: the colour picker belongs to the menu it was opened from
      if (p[1].id === 'fillPop' && DT.tool === 'fillpick' && e.target === DT.canvas) continue; // round 42: open while picking areas
      p[1].classList.remove('open');
    }
  });

  // ---------- hover panels: only one at a time (round 49, his wish: quick sweeps opened several that overlapped) ----------
  // Every panel that opens on hover (the nine next to the left toolbar and Crop) is registered here with hoverPanel().
  // - Nothing open: a panel opens only where the mouse rests, HOVER_REST ms on its button; a quick sweep opens nothing.
  // - A panel open (also while it waits to close): the next button switches at once, the other panel closes at once.
  //   Except when the mouse is on its way to the open panel (a "safe triangle" from where it was to the panel's near
  //   edge) and only crosses a neighbouring button: then the open panel stays; resting on that button (HOVER_AIM ms) or
  //   moving another way switches after all.
  // - Leaving the button and the panel closes it after HOVER_CLOSE ms (as before); a click never closes it (round 37e).
  // - Opening one closes the click menus too (never two menus on top of each other), and a click menu that opens closes
  //   the hover panels. While the colour picker (round 48) is open no hover panel opens.
  const HOVER_REST = 150, HOVER_CLOSE = 350, HOVER_AIM = 150, AIM_TOL = 24;
  const HP = []; // { btn, pop, set(on), can(), shown, inBtn, inPop, closeT }
  let hpWant = null, hpWantT = 0; // the panel waiting to open (rest) or to take over (aim)
  const trail = []; // the last mouse points, for the safe triangle
  function track(e) { // mouseover comes before mouseenter, mousemove after it: both, so the check sees the point it is made at
    const l = trail[trail.length - 1];
    if (l && l.x === e.clientX && l.y === e.clientY) return;
    trail.push({ x: e.clientX, y: e.clientY, t: performance.now() });
    if (trail.length > 12) trail.shift();
  }
  document.addEventListener('mousemove', track, true);
  document.addEventListener('mouseover', track, true);
  function hpShown() { return HP.filter(function (P) { return P.shown; }); }
  function hpHide(P) { clearTimeout(P.closeT); if (!P.shown) return; P.shown = false; P.set(false); }
  function hpShow(P) {
    clearTimeout(hpWantT); hpWant = null;
    if (!P.shown) P.pop.classList.toggle('now', HP.some(function (Q) { return Q !== P && Q.shown; })); // round 87: switching from an open panel shows the next at once (no fade)
    for (const Q of HP) if (Q !== P) hpHide(Q);
    clearTimeout(P.closeT);
    if (P.shown) return;
    closePops();
    DT.tips.hide(P.btn); // round 83: a panel that opens ends other tips; round 83b: its own button's tip waits on (beside the panel)
    P.shown = true; P.set(true);
  }
  function hpCloseAll() { clearTimeout(hpWantT); hpWant = null; for (const P of HP) hpHide(P); }
  // true while the mouse moves towards the open panel S: inside the triangle from a point it was at a moment ago to S's near edge
  function aimingAt(S) {
    const c = trail[trail.length - 1];
    if (!c) return false;
    const r = S.pop.getBoundingClientRect();
    if (c.x >= r.left && c.x <= r.right && c.y >= r.top && c.y <= r.bottom) return true;
    let p = null; // where the mouse was a few pixels ago; the point it rested at before this movement counts too
    for (let i = trail.length - 2; i >= 0; i--) {
      const q = trail[i];
      if (Math.hypot(c.x - q.x, c.y - q.y) >= 6) { p = q; break; }
      if (trail[i + 1].t - q.t > 300 || c.t - q.t > 1000) break;
    }
    if (!p) return false; // not moving
    let a, b; // the edge of the panel that faces the mouse, a little longer at both ends
    if (c.x < r.left) { a = { x: r.left, y: r.top - AIM_TOL }; b = { x: r.left, y: r.bottom + AIM_TOL }; }
    else if (c.x > r.right) { a = { x: r.right, y: r.top - AIM_TOL }; b = { x: r.right, y: r.bottom + AIM_TOL }; }
    else if (c.y < r.top) { a = { x: r.left - AIM_TOL, y: r.top }; b = { x: r.right + AIM_TOL, y: r.top }; }
    else { a = { x: r.left - AIM_TOL, y: r.bottom }; b = { x: r.right + AIM_TOL, y: r.bottom }; }
    const side = function (u, v, w) { return (v.x - u.x) * (w.y - u.y) - (v.y - u.y) * (w.x - u.x); };
    const d1 = side(p, a, c), d2 = side(a, b, c), d3 = side(b, p, c);
    return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
  }
  // the mouse is on P's button and P is not open: open it now, after a rest, or (aiming at the open one) later
  function hpConsider(P) {
    if (P.shown || (P.can && !P.can()) || DT.colorPicker.isOpen()) return;
    const S = hpShown()[0];
    clearTimeout(hpWantT);
    hpWant = P;
    if (!S) { hpWantT = setTimeout(function () { if (hpWant === P && P.inBtn) hpShow(P); }, HOVER_REST); return; }
    if (!aimingAt(S)) return hpShow(P);
    clearTimeout(S.closeT); // on its way there: the open panel waits
    hpWantT = setTimeout(function () { if (hpWant === P && P.inBtn) hpShow(P); }, HOVER_AIM);
  }
  function hoverPanel(btn, pop, set, can) {
    const P = { btn: btn, pop: pop, set: set, can: can, shown: false, inBtn: false, inPop: false, closeT: 0 };
    HP.push(P);
    DT.tips.panel(btn, pop); // round 83: its tip waits for the panel; round 83b: and then stands beside it
    const left = function () {
      if (P.inBtn || P.inPop) return;
      if (hpWant === P) {
        clearTimeout(hpWantT); hpWant = null;
        const S = hpShown()[0]; // it was crossed on the way to the open panel: that one waits to close as usual
        if (S && !S.inBtn && !S.inPop) { clearTimeout(S.closeT); S.closeT = setTimeout(function () { hpHide(S); }, HOVER_CLOSE); }
      }
      if (P.shown) { clearTimeout(P.closeT); P.closeT = setTimeout(function () { hpHide(P); }, HOVER_CLOSE); }
    };
    btn.addEventListener('mouseenter', function () { P.inBtn = true; clearTimeout(P.closeT); hpConsider(P); });
    btn.addEventListener('mousemove', function () { // crossing it on the way to the open panel: switch once it turns away or rests
      const S = hpShown()[0];
      if (hpWant !== P || !S) return;
      if (!aimingAt(S)) return hpShow(P);
      clearTimeout(hpWantT);
      hpWantT = setTimeout(function () { if (hpWant === P && P.inBtn) hpShow(P); }, HOVER_AIM);
    });
    btn.addEventListener('mouseleave', function () { P.inBtn = false; left(); });
    pop.addEventListener('mouseenter', function () { P.inPop = true; clearTimeout(P.closeT); });
    pop.addEventListener('mouseleave', function () { P.inPop = false; left(); });
    return P;
  }
  // round 84: an open hover panel is placed again when the window changes size (its refresh places it beside its button,
  // inside the window); it stays open (headless Edge sends resizes by itself, docs/testing.md)
  window.addEventListener('resize', function () { hpShown().forEach(function (P) { P.set(true); }); });
  function hoverPanelsOpen(all) { // for tests (DT.ui.hoverPanels): the open ones, or (all) the state of every one
    if (all) return HP.map(function (P) { return { pop: P.pop.id, shown: P.shown, inBtn: P.inBtn, inPop: P.inPop, want: hpWant === P }; });
    return hpShown().map(function (P) { return P.pop.id; });
  }

  // ---------- right-click menu (round 18) ----------
  // On objects: Cut, Copy, Paste, Duplicate, Delete, Shape (other form), Copy style; on empty canvas: Paste,
  // Select all. Each entry shows its key; entries that do not apply are greyed out. Esc or a click
  // outside closes it. tools.js decides when it may open and selects the object under the mouse first.
  const ctxPop = $('ctxPop'), ctxSub = $('ctxSub');
  function closeCtx() { ctxPop.classList.remove('open'); ctxSub.classList.remove('open'); DT.preview.clear(); }
  function ctxItem(box, html, key, enabled, run, sub) {
    const b = document.createElement('button');
    b.innerHTML = '<span class="ck">' + html + '</span><span class="kb">' + key + '</span>';
    b.disabled = !enabled;
    if (sub) b.classList.add('hasSub');
    b.onmouseenter = function () { if (sub) sub(b); else if (!ctxSub.contains(box)) ctxSub.classList.remove('open'); }; // an entry of the main menu closes the submenu
    b.onclick = function () {
      if (sub) return sub(b);
      closeCtx();
      run();
    };
    box.appendChild(b);
    return b;
  }
  function placePop(pop, x, y, alt) { // inside the window; alt: x where it goes if there is no room on the right
    DT.tips.hide(); // round 83
    pop.classList.add('open');
    const w = pop.offsetWidth, h = pop.offsetHeight;
    pop.style.left = Math.max(4, x + w > window.innerWidth - 4 ? (alt != null ? alt - w : window.innerWidth - 4 - w) : x) + 'px';
    pop.style.top = Math.max(4, Math.min(y, window.innerHeight - h - 4)) + 'px';
  }
  // Round 79: the one-click entries find their objects when they run (DT.selected()), not when the menu opens, so the live
  // preview (preview.js) can run them on copies; each gets DT.preview.attach(button, run, key).
  function selBoxes() { return DT.selected().filter(function (x) { return x.type === 'box'; }); }
  function selConvs() { return DT.selected().filter(DT.isConv); }
  function shapeSub(btn) { // the forms of the selected boxes
    const box = $('ctxSubBtns'), boxes = selBoxes();
    box.innerHTML = '';
    [['rect', 'Rectangle'], ['round', 'Rounded rectangle'], ['ellipse', 'Circle / oval'], ['triangle', 'Triangle'], ['rtriangle', 'Right-angled triangle'], ['diamond', 'Diamond'],
      ['pentagon', 'Pentagon'], ['hexagon', 'Hexagon'], ['octagon', 'Octagon'], ['cloud', 'Revision cloud']].forEach(function (k) {
      const run = function () {
        const boxes = selBoxes();
        for (const x of boxes) if (k[0] === 'cloud' && x.bump == null) x.bump = DT.toolStyle('cloud').bump;
        for (const x of boxes) if (DT.POLY_KINDS.has(k[0]) && x.kind !== k[0]) { // a polygon keeps the rounding it shows (round 34b)
          const r = DT.cornerR(x);
          if (r > 0) x.radius = r; else delete x.radius;
        }
        apply({ kind: k[0] });
      };
      const b = ctxItem(box, svg(ICON[k[0]], 16) + k[1], '', true, run);
      DT.preview.attach(b, run, 'shape:' + k[0]);
      b.classList.toggle('active', boxes.length > 0 && boxes.every(function (x) { return x.kind === k[0]; }));
    });
    const r = DT.motion.rect(btn); // round 87: the entry where it is at rest (the menu may still be rising)
    placePop(ctxSub, r.right + 2, r.top - 5, r.left - 2);
  }
  // round 31: lines and open polylines can become pipes; the bend of one corner of a pipe (submenu)
  function pipeable(x) { return !x.pipe && (x.type === 'line' || (x.type === 'poly' && !x.closed && x.contours.length === 1)); }
  function bendSub(btn, s, i) {
    const box = $('ctxSubBtns');
    box.innerHTML = '';
    for (const it of DT.pipeCornerItems(s, i)) {
      const on = it[0].indexOf('✓ ') === 0, b = ctxItem(box, it[0].replace('✓ ', '').replace('Bend here: ', ''), '', it[2], it[3]);
      b.classList.toggle('active', on);
    }
    const r = DT.motion.rect(btn); // round 87: the entry where it is at rest (the menu may still be rising)
    placePop(ctxSub, r.right + 2, r.top - 5, r.left - 2);
  }
  // round 57: Arrows ▸ of the right-click menu on conveyors: Off / One way / Reverse / Both for all selected ones (one undo
  // step), the one they all have marked
  function convArrowSub(btn, convs) {
    const box = $('ctxSubBtns');
    box.innerHTML = '';
    [['off', 'Off'], ['one', 'One way'], ['rev', 'Reverse'], ['both', 'Both']].forEach(function (k) {
      const run = function () {
        for (const x of selConvs()) DT.setConv(x, { arrows: k[0] });
        DT.commit();
      };
      const b = ctxItem(box, k[1], '', true, run);
      DT.preview.attach(b, run, 'convArrows:' + k[0]);
      b.classList.toggle('active', convs.every(function (x) { return x.conv.arrows === k[0]; }));
    });
    const r = DT.motion.rect(btn); // round 87: the entry where it is at rest (the menu may still be rising)
    placePop(ctxSub, r.right + 2, r.top - 5, r.left - 2);
  }
  // A small menu at the mouse with the given entries: [text, key, enabled, run], null = a thin line
  // (round 20: also for the colour swatches and the points of Edit points).
  function menu(cx, cy, items) {
    closeCtx();
    const box = $('ctxBtns');
    box.innerHTML = '';
    for (const it of items) {
      if (it) ctxItem(box, it[0], it[1], it[2], it[3]); else box.appendChild(document.createElement('hr'));
    }
    placePop(ctxPop, cx + 2, cy + 2);
  }
  // hit: the object right-clicked (Edit points works on it, also inside a group)
  // Use as plan / Use as object (round 81) on the selected pictures and PDF pages
  function useAs(toObj) {
    const empty = DT.doc.shapes.every(function (x) { return DT.sel.has(x.id) && DT.canBePlan(x); }); // nothing else drawn yet: no scale set
    const done = toObj ? DT.useAsObject(DT.selected()) : DT.useAsPlan(DT.selected());
    if (!done.length) return;
    const n = done.length > 1 ? done.length + ' ' : '';
    if (toObj) return DT.toast((n ? n + 'are now objects' : 'Now an object') + ': unlocked, above the plans. Move, order, crop and copy ' + (n ? 'them' : 'it') + ' like any object.', 6000);
    DT.toast((n ? n + 'are now plans' : 'Now a plan') + ': locked, below everything. Right-click → Use as object to place ' + (n ? 'them' : 'it') + ' freely again.', 6000);
    if (empty && done.length === 1) DT.io.firstPlanScale(done[0]); // the only thing in the drawing: the scale question, as for an import into an empty drawing
  }
  function contextMenu(cx, cy, sp, onObject, hit) {
    closePops();
    closeCtx();
    const box = $('ctxBtns'), sel = DT.selected(), any = sel.length > 0;
    // round 57 (conveyors), round 82 (pipes): Hide label when every selected object of that kind shows its label, else Show
    // label; on all selected ones of that kind, one undo step; greyed when one is locked; never the choice for the next one
    function labelItem(kind, shown, set, key) {
      const list = sel.filter(kind), on = list.every(shown);
      const run = function () {
        for (const x of DT.selected().filter(kind)) set(x, { label: !on });
        DT.commit();
      };
      DT.preview.attach(ctxItem(box, on ? 'Hide label' : 'Show label', '', !list.some(function (x) { return x.locked; }), run), run, key + ':' + !on);
    }
    DT.clipReadable().then(function (readable) {
      const pasteOk = DT.canPaste() || readable;
      box.innerHTML = '';
      if (onObject) {
        ctxItem(box, 'Cut', 'Ctrl+X', any, function () { DT.menuCopy(true); });
        ctxItem(box, 'Copy', 'Ctrl+C', any, function () { DT.menuCopy(false); });
        ctxItem(box, 'Paste', 'Ctrl+V', pasteOk, function () { DT.menuPaste(sp); });
        ctxItem(box, 'Duplicate', 'Ctrl+D', any, function () { DT.duplicate(); });
        ctxItem(box, 'Delete', 'Del', any, function () { DT.deleteSel(); });
        box.appendChild(document.createElement('hr'));
        if (hit && hit.type === 'snap') ctxItem(box, 'Name…', '', true, function () { nameSnap(hit); }); // round 23
        // round 81 (his decision): a picture or PDF page is a Plan (locked, below everything) or an Object (free in the order);
        // the entry switches the right-clicked one and every selected one of the same role, one undo step
        if (hit && DT.isPic(hit)) {
          const toObj = DT.isPlan(hit);
          ctxItem(box, toObj ? 'Use as object' : 'Use as plan', '', true, function () { useAs(toObj); });
        }
        if (hit && DT.canEditPoints(hit)) ctxItem(box, 'Edit points', 'E', !hit.locked, function () { DT.editPoints(hit); });
        if (hit && (DT.joinable(hit) || DT.isPipe(hit))) { // round 21: from the end nearer to where it was right-clicked (round 80: freehand lines too)
          const wp = DT.fromScreen(sp), ends = DT.lineEnds(hit), d = function (q) { return Math.hypot(q.x - wp.x, q.y - wp.y); };
          ctxItem(box, hit.pipe ? 'Continue pipe' : 'Continue line', '', !hit.locked, function () { DT.continueLine(hit, d(ends[0]) < d(ends[1]) ? 'start' : 'end'); });
        } else if (hit && DT.closedLine(hit)) ctxItem(box, 'Continue line', '', false, null); // round 80: a closed line has no end (greyed, not hidden)
        // round 31: a pipe's corner gets its own bend; lines and open polylines become pipes
        const corner = hit && hit.pipe ? DT.pipeCornerAt(hit, DT.fromScreen(sp), 8 / DT.view.zoom) : -1;
        if (corner > 0) ctxItem(box, 'Bend at this corner', svg('<path d="M5.5 3.5L9 7l-3.5 3.5"/>', 14, 14), true, null, function (btn) { bendSub(btn, hit, corner); });
        const toPipe = sel.filter(pipeable);
        if (hit && pipeable(hit) && toPipe.length) {
          const makePipes = function () {
            const made = DT.selected().filter(pipeable).map(DT.makePipe).filter(Boolean);
            DT.sel = new Set(made.map(function (x) { return x.id; }));
            DT.commit();
            DT.toast((made.length > 1 ? made.length + ' pipes ' : 'Pipe ') + (made[0] ? made[0].pipe.dn + ', bends ' + made[0].pipe.bend : '') + '. Size and bends: rest the mouse on the pipe tool (I).');
          };
          DT.preview.attach(ctxItem(box, toPipe.length > 1 ? 'Make pipes' : 'Make pipe', '', !toPipe.some(function (x) { return x.locked; }), makePipes), makePipes, 'makePipe');
        }
        // round 33: lines, arrows, bent lines and polylines the other way round (the arrowheads swap ends)
        // round 57: on conveyors it turns their arrows round (One way <-> Reverse; Off and Both stay), on all selected ones
        const rev = sel.filter(DT.reversible), convs = sel.filter(DT.isConv), locked = function (x) { return x.locked; };
        const flips = function (x) { return x.conv.arrows === 'one' || x.conv.arrows === 'rev'; }, cflip = convs.filter(flips);
        const reverse = function () {
          const now = DT.selected();
          now.filter(DT.reversible).forEach(DT.reverseLine);
          for (const x of now.filter(DT.isConv).filter(flips)) x.conv.arrows = x.conv.arrows === 'one' ? 'rev' : 'one';
          DT.commit();
        };
        if (hit && ((DT.reversible(hit) && rev.length) || DT.isConv(hit) || DT.closedLine(hit))) DT.preview.attach(ctxItem(box, 'Reverse direction', '', (rev.length + cflip.length) > 0 && !rev.concat(convs).some(locked), reverse), reverse, 'reverse');
        if (hit && DT.isConv(hit) && convs.length) { // round 57: the arrows (submenu) and the label of the selected conveyors
          const cl = !convs.some(locked);
          ctxItem(box, 'Arrows', svg('<path d="M5.5 3.5L9 7l-3.5 3.5"/>', 14, 14), cl, null, function (btn) { convArrowSub(btn, convs); });
          labelItem(DT.isConv, function (x) { return x.conv.label && !!x.text; }, DT.setConv, 'convLabel');
        }
        if (hit && DT.isPipe(hit) && sel.some(DT.isPipe)) labelItem(DT.isPipe, function (x) { return !!x.pipe.label; }, DT.setPipe, 'pipeLabel'); // round 82: pipes too
        if (sel.filter(DT.joinable).length > 1) DT.preview.attach(ctxItem(box, 'Join lines', 'J', !sel.some(function (x) { return x.locked; }), function () { DT.joinLines(); }), 'joinLines');
        if (sel.some(function (x) { return x.type === 'box'; })) ctxItem(box, 'Shape', svg('<path d="M5.5 3.5L9 7l-3.5 3.5"/>', 14, 14), true, null, shapeSub);
        // round 63 (his wish): one click takes the fill or the hatch off; shown when a selected object has one (like Join lines,
        // Shape), on all selected objects that have it (the others stay as they are), one undo step; as choosing no fill / Off
        // in the bar (the tool that draws each kind remembers it), also on locked objects (style changes work on them)
        const hasFill = function (x) { const f = DT.drawnStyle(x, 'fill'); return !!f && f !== 'none'; };
        const hasHatch = function (x) { return DT.canHatch(x) && !!DT.hatchOf(x); };
        const takeOff = function (which, patch) {
          return function () { const list = DT.selected().filter(which); for (const x of list) DT.applyTo(x, patch); DT.rememberStyle(list, patch); DT.commit(); };
        };
        const noFill = takeOff(hasFill, { fill: 'none' }), noHatch = takeOff(hasHatch, { hatch: '' });
        if (sel.some(hasFill)) DT.preview.attach(ctxItem(box, 'Remove fill', '', true, noFill), noFill, 'removeFill');
        if (sel.some(hasHatch)) DT.preview.attach(ctxItem(box, 'Remove hatch', '', true, noHatch), noHatch, 'removeHatch');
        ctxItem(box, 'Copy style', '', any, function () { DT.startBrush(); });
        // Select all, and all objects of the right-clicked object's kind (round 24c, his wish: all rectangles, all texts …,
        // also inside groups and locked ones); its style onto all of its kind (round 30b, his wish: for every kind, not
        // only dimensions), from the right-clicked object, else the first selected one; not for snap points (no style)
        const kind = hit || sel[0];
        box.appendChild(document.createElement('hr'));
        ctxItem(box, 'Select all', 'Ctrl+A', true, function () { DT.selectAll(); });
        if (kind) ctxItem(box, 'Select all ' + DT.kindOf(kind).name, '', true, function () { DT.selectKind(kind); });
        if (kind && kind.type !== 'snap') { // round 79: it changes objects that are not selected, so its preview copies all of that kind
          const kk = DT.kindOf(kind).key, toKind = function () { DT.styleToKind(DT.doc.shapes.find(function (x) { return x.id === kind.id; }) || kind); };
          DT.preview.attach(ctxItem(box, 'Apply this style to all ' + DT.kindOf(kind).name, '', DT.countKind(kind) > 1, toKind), toKind, 'styleToKind:' + kind.id,
            function (x) { return DT.kindOf(x).key === kk; });
        }
      } else {
        ctxItem(box, 'Paste', 'Ctrl+V', pasteOk, function () { DT.menuPaste(sp); });
        ctxItem(box, 'Select all', 'Ctrl+A', DT.doc.shapes.some(function (x) { return !DT.isPlan(x); }), function () { DT.selectAll(); });
        if ((DT.doc.xlines || []).length) ctxItem(box, 'Delete all construction lines', 'Shift+X', true, function () { DT.clearXlines(); });
        // round 38: Copy style with nothing selected starts by picking the object whose style is copied
        ctxItem(box, 'Copy style', '', DT.doc.shapes.some(function (x) { return x.type !== 'snap'; }), function () { DT.startBrush(); });
        // round 33b: the styles the tools remember back to the first-start ones, after asking (round 61: those of this drawing)
        box.appendChild(document.createElement('hr'));
        ctxItem(box, 'Reset styles of all tools', '', !DT.stylesAreDefault(), function () {
          openDialog($('dlgStyleReset')).then(function (r) {
            if (r !== 'ok') return;
            DT.resetToolStyles();
            DT.refresh();
            DT.toast('Every tool draws with its first style again in this drawing. The objects already drawn are unchanged.');
          });
        });
      }
      placePop(ctxPop, cx + 2, cy + 2);
    });
  }
  document.addEventListener('mousedown', function (e) {
    if (!ctxPop.contains(e.target) && !ctxSub.contains(e.target)) closeCtx();
  }, true);
  window.addEventListener('blur', closeCtx);
  window.addEventListener('resize', closeCtx);
  DT.canvas.addEventListener('wheel', closeCtx, { passive: true });

  // for the other ui files
  Object.assign(U, { closeCtx: closeCtx, closePops: closePops, contextMenu: contextMenu, ctxPop: ctxPop,
    hoverPanel: hoverPanel, hoverPanelsOpen: hoverPanelsOpen, hpCloseAll: hpCloseAll, menu: menu, popup: popup });
})();
