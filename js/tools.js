'use strict';
/*
 * tools.js - everything the mouse does on the canvas: the pointer handlers (down, move, up, double-click, wheel, the
 * right-click menu) that hand each tool its clicks, drawing, selecting, moving, resizing, rotating, measuring,
 * dimensions, freehand lines, callouts, setTool and Copy style, the zero point, cropping pictures and plans, cutting
 * pictures out of a plan, the export window (round 24). Round 73 moved the parts without tool state into
 * tools-pointers.js, tools-style-keys.js, tools-guides.js (they load before this file) and tools-edit-commands.js (after
 * it). Round 93: the tool state every part shares is one object S, made with the shared helpers in tools-base.js.
 * Round 94: the parts of single tools moved unchanged into tools-textedit.js, tools-typein.js, tools-transform.js,
 * tools-pline.js and tools-radius.js (they load between tools-base.js and this file).
 */
(function () {
  const DT = window.DT;
  const canvas = DT.canvas;
  const ta = document.getElementById('textedit');
  const T = DT.toolsShared; // from tools-pointers.js, tools-style-keys.js and tools-guides.js (round 73)
  const BRUSH_CURSOR = T.BRUSH_CURSOR, PICK_CURSOR = T.PICK_CURSOR, guideSet = T.guideSet, piecesAt = T.piecesAt,
    resizeCursor = T.resizeCursor, rotateCursor = T.rotateCursor, styleOf = T.styleOf, withShadow = T.withShadow;
  // the tool state and the shared helpers: tools-base.js (round 93)
  const S = T.S, circleTool = T.circleTool, pos = T.pos, isDrag = T.isDrag, pick = T.pick, pickX = T.pickX, snapPt = T.snapPt,
    snapAngle = T.snapAngle, snapDraw = T.snapDraw, ccwText = T.ccwText, ccwDir = T.ccwDir, sizeLabel = T.sizeLabel,
    makeShape = T.makeShape, circleShape = T.circleShape, makeDim = T.makeDim, makeFree = T.makeFree,
    setBend = T.setBend, SNAP_TOOLS = T.SNAP_TOOLS;
  // the parts of single tools (round 94)
  const tiMouse = T.tiMouse, lineEnd = T.lineEnd, typedShape = T.typedShape, finishDrawA = T.finishDrawA; // tools-typein.js
  const finishCalib = T.finishCalib, finishReal = T.finishReal, rotBegin = T.rotBegin, rotRestore = T.rotRestore,
    rotMouse = T.rotMouse, rotShow = T.rotShow, rotFinish = T.rotFinish, facBegin = T.facBegin, facRestore = T.facRestore,
    facApply = T.facApply; // tools-transform.js
  const addXlines = T.addXlines, xlineEnd = T.xlineEnd, xlineShow = T.xlineShow, finishXline = T.finishXline,
    plLast = T.plLast, plShow = T.plShow, addPlPt = T.addPlPt, savePline = T.savePline, freeContStart = T.freeContStart,
    freeContShape = T.freeContShape, freeContRubber = T.freeContRubber, freeContFinish = T.freeContFinish,
    hoverSeg = T.hoverSeg; // tools-pline.js
  const arcShow = T.arcShow, arcPlace = T.arcPlace, bendBegin = T.bendBegin, bendMouse = T.bendMouse, bendBack = T.bendBack,
    bendPlace = T.bendPlace, radiusCursor = T.radiusCursor, radiusDotAt = T.radiusDotAt, radiusHover = T.radiusHover,
    cornerIn = T.cornerIn, dragRadius = T.dragRadius; // tools-radius.js

  // ---------- callouts (round 64, callout.js) ----------
  // the text end of the callout being placed: Shift 15° steps from the tip, else snapped, with the guides from the tip
  // (horizontal, vertical; straight on and 90° when the tip lies on a line), Alt free
  function callPoint(e, wp) { return e.shiftKey ? snapAngle(S.callA, wp) : snapDraw(e, wp); }
  function callDraft(b) { return withShadow(DT.makeCall(S.callA, b, DT.style)); }
  // click 2: the callout goes into the drawing and its text opens at once (a number: the next free one, selected); the
  // undo step comes when the text is finished. The tool stays for the next one (like dimensions).
  function finishCall(e, wp) {
    const b = callPoint(e, wp);
    if (Math.hypot(b.x - S.callA.x, b.y - S.callA.y) * DT.view.zoom < 2) return; // the same point: wait for another one
    const s = callDraft(b);
    s.id = DT.newId();
    DT.doc.shapes.push(s);
    S.callA = null; DT.draft = null; DT.overlay.snap = null; DT.overlay.label = null;
    DT.sel = new Set([s.id]);
    S.callNew = s.id;
    DT.startTextEdit(s);
  }
  DT.callPlacing = function () { return !!S.callA; }; // for the bottom bar

  function dimSecondPoint(b) {
    if (Math.hypot(b.x - S.dimJob.a.x, b.y - S.dimJob.a.y) < 1e-6) return;
    DT.draft.x2 = b.x; DT.draft.y2 = b.y;
    S.dimJob.stage = 2;
  }

  DT.setTool = function (t) {
    if (DT.segType && DT.segType.active()) DT.segType.cancel(); // a piece being moved with a typed distance (round 43) goes back
    if (DT.editingId) ta.blur();
    if (S.pl) { const j = S.pl; S.pl = null; savePline(j); } // a polyline being drawn is kept (Enter, Esc, another tool)
    if (t !== 'array' && DT.array) DT.array.stop(); // the array panel (round 22) goes without making anything
    if (S.winJob && t !== 'exwin') { const j = S.winJob; S.winJob = null; j(null); } // the export window: back to the dialog without a change
    if (S.rotJob && S.rotJob.origs && S.rotJob.doc === DT.doc) rotRestore(); // round 59: a turn not placed yet goes back (Esc, another tool, a tab)
    if (S.facJob && S.facJob.origs && S.facJob.doc === DT.doc) facRestore(); // round 60: a factor not applied yet goes back the same way
    if (S.bendJob) bendBack(); // round 80: a bend not placed yet goes back
    if (S.freeCont) { if (t === 'select' && DT.byId(S.freeCont.id)) DT.sel = new Set([S.freeCont.id]); S.freeCont = null; DT.plHide = null; } // round 80: a freehand line not continued stays as it was (and selected)
    DT.tool = t;
    if (DT.STYLE_TOOLS.indexOf(DT.styleMemoryOf(t)) >= 0) DT.lastStyleTool = DT.styleMemoryOf(t); // with Select and the other tools the bar shows this tool's style (round 33)
    if (DT.noteShapeChoice) DT.noteShapeChoice(t); // a form of the Rectangle or polygon button: the button shows it (round 34)
    S.calibA = null; S.measA = null; S.dimJob = null; S.drag = null; S.realA = null; S.rotJob = null; S.facJob = null; S.xA = null; S.drawA = null; S.winA = null; S.callA = null;
    DT.draft = null; DT.cropId = null; DT.xlineFirst = null; DT.xsel = null; DT.brushHover = null;
    if (DT.picEdit) DT.picEdit.reset(); // a free crop being drawn is dropped (round 35)
    if (DT.trim) DT.trim.reset(); // Cut, Extend, Offset (round 39): a stroke or an offset being placed is dropped
    DT.overlay = {};
    // style clicks now set the style of the next shape; "Resize" (also by a factor), "Rotate by reference", cropping and the zero point keep the selection
    if (t !== 'select' && t !== 'pan' && t !== 'realsize' && t !== 'rotref' && t !== 'scalef' && t !== 'crop' && t !== 'origin' && t !== 'node' && t !== 'array' && t !== 'exwin' && !DT.picEdit.owns(t)) DT.sel = new Set();
    canvas.style.cursor = t === 'select' || t === 'crop' || t === 'node' || t === 'array' ? 'default' : t === 'pan' ? DT.PAN_CURSOR : t === 'text' ? 'text' : 'crosshair';
    if (DT.trim && DT.trim.owns(t)) canvas.style.cursor = DT.trim.CURSORS[t]; // round 39: a pick box with its sign
    if (DT.SIGN_CURSORS[t]) canvas.style.cursor = DT.SIGN_CURSORS[t]; // round 113: Rotate by reference, Resize, Measure: a crosshair with a sign
    if (t === 'brush') canvas.style.cursor = brushCursor(); // round 113 (his wish): the step's pointer at once, everywhere over the drawing
    if (t === 'node') DT.points.begin(); else DT.points.stop(); // Edit points (round 20, points.js) takes a single selected shape
    DT.refresh();
  };

  // Round 38 (his wish): with nothing selected Copy style starts with a pick step (no style yet): a click on an object
  // takes its style, then the give step as before. Plans are no source there (a click beside the objects would land on
  // the plan below them); a selected plan still gives its settings.
  DT.startBrush = function () {
    const s = DT.selected()[0];
    S.brushStyle = s ? styleOf(s) : null;
    DT.setTool('brush');
  };
  DT.brushPicking = function () { return DT.tool === 'brush' && !S.brushStyle; };
  // Copy style's pointer (round 113, his wish: "see which function I am in from the look of the mouse"): the eyedropper
  // while it waits for the object to copy from, then the brush; everywhere over the drawing, handles included, until it ends
  function brushCursor() { return S.brushStyle ? BRUSH_CURSOR : PICK_CURSOR; }
  DT.brushCursor = brushCursor;

  // ---------- mouse ----------
  // Copy style: the object a click at wp would take the style from (pick step) or give it to (round 24b), drawn over in
  // blue; the pointer is the step's everywhere (round 113)
  function brushHoverAt(wp) {
    const h = pick(wp);
    const ok = !h ? null : !S.brushStyle ? (!DT.isPlan(h) && styleOf(h) ? h.id : null) // a plan lies under everything: not a source here
      : Object.keys(S.brushStyle).some(function (k) { return DT.accepts(h, k); }) ? h.id : null;
    canvas.style.cursor = brushCursor(); // round 113: also beside the objects (was the arrow there)
    if (ok !== DT.brushHover) { DT.brushHover = ok; DT.requestRender(); }
  }
  function handleCursor(sp) {
    const sel = DT.selected();
    const gr = sel.length === 1 && !DT.editingId && DT.segGripAt(sel[0], sp); // a middle grip (round 32): moves its piece sideways
    if (DT.gripHover !== !!gr) { DT.gripHover = !!gr; DT.refresh(); } // round 43: the bottom bar says what it does
    if (!sel.length || DT.editingId) return null;
    if (gr) return resizeCursor(-gr.uy, gr.ux);
    const hs = sel.length === 1 ? DT.handles(sel[0]) : DT.multiHandles();
    const h = hs.find(function (h) { return Math.hypot(h.x - sp.x, h.y - sp.y) <= 8; });
    if (!h) return null;
    if (h.id === 'rot') return rotateCursor(sel[0].rot || 0); // the arrow curves round the shape's middle (round 34)
    if (h.id === 'frot' || h.id === 'mrot') return rotateCursor(0);
    if (h.id === 'crot') return rotateCursor(DT.convLabelRot(DT.convGeom(sel[0]))); // round 50
    if (h.id === 'cw') return resizeCursor(1, 0); // round 64: a note's width
    if (sel[0].type === 'call') return 'move'; // round 64: an end of a callout moves
    if ((h.id === 'p1' || h.id === 'p2') && sel[0].type === 'conv') { const t = sel[0]; return resizeCursor(t.x2 - t.x1, t.y2 - t.y1); } // along its axis
    if (h.id === 'size') { const d = DT.rot(h.hx, h.hy, sel[0].rot || 0); return resizeCursor(d.x, d.y); }
    if (h.id === 'fsize' || h.id === 'msize') return resizeCursor(h.hx, h.hy);
    if (h.id === 'off') { const g = DT.dimGeom(sel[0]); return resizeCursor(g.nx, g.ny); } // dimension line moves sideways
    if (h.id === 'bend') { const t = sel[0]; return resizeCursor(-(t.y2 - t.y1), t.x2 - t.x1); } // middle of an arc moves sideways
    return 'crosshair'; // end point of a line or dimension
  }

  // the point of the selected construction line under screen point sp: 'a' (its first point), 'b' (the second)
  function xlineHandle(sp) {
    const x = !DT.sel.size && DT.xsel && DT.xlineById(DT.xsel);
    if (!x) return null;
    const a = DT.toScreen(x);
    if (Math.hypot(a.x - sp.x, a.y - sp.y) <= 8) return { x: x, which: 'point' };
    const h = DT.xlineHandles(x).find(function (h) { const q = DT.toScreen(h); return Math.hypot(q.x - sp.x, q.y - sp.y) <= 8; });
    return h ? { x: x, which: 'turn', side: h.side } : null;
  }
  // Round 64: a selected callout: the dot (or arrowhead) moves the tip, the text (or its handle) moves the text end, the
  // leader follows; the handle beside a note's text sets its width. Dragging the leader moves all of it. Returns the end a
  // press at p moves ('p2' the text end; a height mark: DT.heightEndAt, round 122) or null (the whole).
  DT.callTextAt = function (s, p) {
    const G = DT.callGeom(s), t = 3 / DT.view.zoom;
    if (G.height) return DT.heightEndAt(s, p, t); // round 122: a height mark's parts (height.js)
    const on = function (b) { return b ? 'p2' : null; };
    if (G.circle) return on(Math.hypot(p.x - G.circle.c.x, p.y - G.circle.c.y) <= G.circle.r + t);
    const b = G.bg;
    return on(p.x >= b.x - t && p.x <= b.x + b.w + t && p.y >= b.y - t && p.y <= b.y + b.h + t);
  };
  function callDrag(s, which, wp, sp) {
    if (which === 'cw') return { mode: 'callw', s: s, sp: sp, moved: false };
    if (which === 'p1' && DT.isHeight(s) && DT.heightForm(s) === 'click') { // round 122d: the dot of a clicked height mark moves it whole, its point snapping
      const t = DT.callGeom(s).tip;
      return { mode: 'callend', s: s, which: which, whole: true, sp: sp, moved: false, off: { x: t.x - wp.x, y: t.y - wp.y } };
    }
    const end = which === 'p1' ? { x: s.x1, y: s.y1 } : { x: s.x2, y: s.y2 };
    return { mode: 'callend', s: s, which: which, sp: sp, moved: false, off: { x: end.x - wp.x, y: end.y - wp.y } };
  }
  function downSelect(e, sp, wp) {
    const cm = !e.shiftKey && DT.contAt(sp);
    if (cm && cm.on) return DT.continueLine(cm.s, cm.which, sp); // the + at an end of the selected line (round 21)
    DT.overlay.cont = null;
    const sel = DT.selected(), xh = xlineHandle(sp);
    if (xh) { // the selected construction line: its point moves it, a handle turns it around the point (round 19d)
      S.drag = xh.which === 'point' ? { mode: 'xmove', x: xh.x, o: { x: xh.x.x, y: xh.x.y }, a: { x: xh.x.x, y: xh.x.y }, sp: sp, moved: false }
        : { mode: 'xturn', x: xh.x, side: xh.side, pivot: { x: xh.x.x, y: xh.x.y } };
      return;
    }
    DT.xsel = null;
    if (sel.length > 1) { // handles around a group or several shapes
      const h = DT.multiHandles().find(function (h) { return Math.hypot(h.x - sp.x, h.y - sp.y) <= 8; });
      if (h) {
        const b = DT.boundsOf(sel), c = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
        if (h.id === 'msize') S.drag = { mode: 'mresize', origs: sel.map(DT.clone), box: b, hx: h.hx, hy: h.hy };
        else S.drag = { mode: 'mrot', origs: sel.map(DT.clone), c: c, a0: Math.atan2(wp.y - c.y, wp.x - c.x) };
        return;
      }
    }
    if (sel.length === 1) {
      const s = sel[0];
      const h = DT.handles(s).find(function (h) { return Math.hypot(h.x - sp.x, h.y - sp.y) <= 8; });
      const gr = DT.segGripAt(s, sp); // the middle grip of a piece of a polyline or pipe (round 32); wins when nearer than a handle
      if (gr && (!h || gr.d <= Math.hypot(h.x - sp.x, h.y - sp.y))) { S.drag = DT.segStart(s, gr, wp); S.drag.s = s; S.drag.sp = sp; return; }
      if (h && s.type === 'call') { S.drag = callDrag(s, h.id, wp, sp); return; } // round 64: its tip, its text end, a note's width
      if (h) {
        if (h.id === 'rot') S.drag = { mode: 'rotate', s: s };
        else if (h.id === 'crot') { // a conveyor (round 50): turns around its middle
          const c = { x: (s.x1 + s.x2) / 2, y: (s.y1 + s.y2) / 2 };
          S.drag = { mode: 'crot', s: s, o: DT.clone(s), c: c, a0: Math.atan2(wp.y - c.y, wp.x - c.x), ang0: Math.atan2(s.y2 - s.y1, s.x2 - s.x1) };
        }
        else if (h.id === 'size') S.drag = { mode: 'resize', s: s, o: DT.clone(s), hx: h.hx, hy: h.hy,
          anchor: DT.toWorld(s, { x: (-h.hx * s.w) / 2, y: (-h.hy * s.h) / 2 }) };
        else if (h.id === 'fsize') S.drag = { mode: 'fresize', s: s, o: DT.clone(s), box: DT.aabb(s), hx: h.hx, hy: h.hy };
        else if (h.id === 'frot') {
          const b = DT.aabb(s), c = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
          S.drag = { mode: 'frot', s: s, o: DT.clone(s), c: c, a0: Math.atan2(wp.y - c.y, wp.x - c.x) };
        } else if (h.id === 'off') S.drag = { mode: 'offset', s: s };
        else if (h.id === 'bend') S.drag = { mode: 'bend', s: s, o: DT.clone(s), sp: sp, moved: false }; // round 80: a click (no drag) types the radius
        else {
          const p1 = h.id === 'p1', end = p1 ? { x: s.x1, y: s.y1 } : { x: s.x2, y: s.y2 }, other = p1 ? { x: s.x2, y: s.y2 } : { x: s.x1, y: s.y1 };
          S.drag = { mode: 'endpoint', s: s, which: h.id, ratio: s.bend ? s.bend / Math.hypot(s.x2 - s.x1, s.y2 - s.y1) : 0,
            ext: (s.type === 'line' && !DT.arcOf(s)) || s.type === 'conv' || s.type === 'dim' ? [{ a: other, b: end }] : null }; // a straight line: its own direction (round 32; a dimension too, round 78)
        }
        return;
      }
      const ce = s.type === 'call' && !s.locked && !e.shiftKey && !(e.ctrlKey || e.metaKey) && DT.callTextAt(s, wp);
      if (ce) { S.drag = callDrag(s, ce, wp, sp); return; } // round 64: its text moves that end (round 122: a height mark's part its end)
      const rd = radiusDotAt(sp); // a corner dot of the rectangle (round 28): rounds all four corners (Shift held: whole units)
      if (rd) {
        const o = DT.clone(s);
        S.drag = { mode: 'radius', s: s, o: o, cx: rd.cx, cy: rd.cy, i: rd.i, r0: DT.cornerR(s), in0: cornerIn(o, DT.toLocal(o, wp), rd) };
        return;
      }
    }
    const hit = pick(wp);
    const xl = (!hit || DT.isPlan(hit)) && pickX(wp);
    if (xl && !e.shiftKey) { // a construction line: a click selects it on its own (Delete removes it), a drag moves it (round 19b)
      DT.sel = new Set();
      DT.xsel = xl.id;
      S.drag = { mode: 'xmove', x: xl, o: { x: xl.x, y: xl.y }, a: wp, sp: sp, moved: false };
      DT.refresh();
      return;
    }
    if (hit && hit.locked && !e.shiftKey && !(e.ctrlKey || e.metaKey)) {
      // a locked shape is selected by a click, like in PowerPoint; dragging on it selects with a frame
      S.drag = { mode: 'marquee', a: wp, sp: sp, base: new Set(), click: DT.groupOf(hit), clickId: hit.id, order: null, pick: DT.newPick() };
      DT.overlay.marquee = { a: wp, b: wp };
      return;
    }
    if (hit) {
      // a click selects the whole group; Ctrl + click picks one shape inside it
      const ctrl = e.ctrlKey || e.metaKey, unit = ctrl ? [hit.id] : DT.groupOf(hit);
      let clickSelect = null;
      if (e.shiftKey) {
        const on = !DT.sel.has(hit.id);
        for (const id of unit) { if (on) DT.sel.add(id); else DT.sel.delete(id); }
        if (on) DT.notePick(unit, hit.id, true); // round 55: the order things are selected in (arrange.js)
        DT.refresh();
        if (!on) return;
      } else if (ctrl || !DT.sel.has(hit.id)) {
        DT.sel = new Set(unit);
        DT.notePick(unit, hit.id, false);
      } else if (DT.sel.size > unit.length) {
        clickSelect = unit;
      }
      const free = DT.selected().filter(function (x) { return !x.locked; }); // locked shapes stay where they are
      S.drag = { mode: 'move', a: wp, sp: sp, moved: false, origs: free.map(DT.clone), clickSelect: clickSelect, clickId: hit.id };
      DT.refresh();
      return;
    }
    if (!e.shiftKey) DT.sel = new Set();
    S.drag = { mode: 'marquee', a: wp, sp: sp, base: new Set(DT.sel), order: DT.pickOrder(), pick: DT.newPick() }; // round 55: one pick number for the whole box
    DT.overlay.marquee = { a: wp, b: wp };
    DT.refresh();
  }

  // "Set zero point": one click (snapping) makes that point X 0, Y 0
  DT.startOrigin = function () {
    DT.setTool('origin');
    DT.toast('Click the point that should become the zero point (X 0, Y 0). Esc: cancel.', 6000);
  };
  // The export window (round 24): the Export dialog steps aside and the user clicks two corners (or drags);
  // resolves with the rectangle in world units, or null (Esc, another tool). Zoom and pan work in between.
  DT.drawExportWin = function () {
    DT.setTool('exwin');
    return new Promise(function (resolve) { S.winJob = resolve; });
  };
  function winRect(a, b) { return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) }; }
  function finishWin(b) {
    const r = winRect(S.winA, b);
    S.winA = null; S.drag = null; DT.overlay.exwin = null; DT.overlay.label = null; DT.overlay.snap = null;
    if (Math.min(r.w, r.h) * DT.view.zoom < 4) { DT.toast('Click one corner and then the opposite corner of the part you want to export.'); return DT.refresh(); }
    const j = S.winJob;
    S.winJob = null;
    DT.setTool('select');
    if (j) j(r);
  }
  function winLabel(r) { return DT.fmt(r.w, false) + ' × ' + DT.fmt(r.h); }
  function insideFull(s, wp) { // on the whole image of a picture, also the cropped-away part
    const f = DT.fullFrame(s), q = DT.toLocal(s, wp);
    return q.x >= f.x && q.x <= f.x + f.w && q.y >= f.y && q.y <= f.y + f.h;
  }

  // middle button: no browser scrolling; right button while a text is edited: the editor keeps the focus
  canvas.addEventListener('mousedown', function (e) { if (e.button === 1 || (e.button === 2 && DT.editingId)) e.preventDefault(); });
  // Right-click (round 18): a menu with Cut, Copy, Paste ... (ui.js). On an object that is not selected yet it
  // becomes the selection first (whole group, as a left click). Not while a text is edited (the editor
  // keeps the browser's own menu with the spelling suggestions), not halfway through a drag, a
  // dimension, a measurement, Resize, Rotate by reference, cropping and the like.
  const MENU_TOOLS = new Set(['select', 'pan', 'rect', 'round', 'ellipse', 'triangle', 'rtriangle', 'diamond', 'pentagon', 'hexagon', 'octagon', 'cloud', 'line', 'pline', 'pipe', 'conv', 'arrow', 'arc', 'free', 'text', 'call', 'dim', 'measure', 'bgcut', 'xline', 'snappt']);
  canvas.addEventListener('contextmenu', function (e) {
    e.preventDefault();
    if (DT.segType.active() && !DT.spaceDown) return DT.segType.cancel(); // round 43: a right-click puts the piece back
    if (S.bendJob && !DT.spaceDown) return bendBack(); // round 80: the same for a bend
    if (S.pl && !DT.spaceDown) { S.drag = null; return DT.setTool('select'); } // a polyline being drawn: finished, no menu
    if (DT.tool === 'fcrop' && !DT.spaceDown) return DT.picEdit.finish(); // a free crop: the outline is closed, like a polyline (round 35)
    if (DT.tool === 'node' && !S.drag && !DT.spaceDown) return DT.points.menu(e, pos(e), DT.fromScreen(pos(e))); // Edit points: a menu for the point
    if (DT.trim.owns(DT.tool) && !S.drag && !DT.spaceDown) return DT.trim.menu(); // Cut, Extend, Offset (round 39): done, like Enter
    if (DT.editingId || S.drag || S.dimJob || S.measA || S.calibA || S.realA || S.rotJob || S.facJob || S.xA || S.drawA || S.callA || DT.spaceDown || !MENU_TOOLS.has(DT.tool)) return;
    const sp = pos(e), hit = pick(DT.fromScreen(sp));
    if (DT.tool !== 'select') DT.setTool('select');
    DT.overlay.snap = null;
    if (hit && !DT.sel.has(hit.id)) { DT.sel = new Set(DT.groupOf(hit)); DT.notePick(DT.sel, hit.id, false); }
    DT.refresh();
    DT.ui.contextMenu(e.clientX, e.clientY, sp, !!hit, hit);
  });

  canvas.addEventListener('pointerdown', function (e) {
    if (e.button === 2) return; // right button: the menu above (and a text being edited stays open)
    if (DT.editingId && DT.tool === 'call' && e.button === 0) { ta.blur(); return; } // round 64: a click outside finishes the callout's text, nothing more
    if (DT.editingId) ta.blur();
    const sp = pos(e), wp = DT.fromScreen(sp), t = DT.tool;
    if (e.button === 1 || (e.button === 0 && (DT.spaceDown || t === 'pan'))) {
      canvas.setPointerCapture(e.pointerId);
      S.drag = { mode: 'pan', sx: sp.x, sy: sp.y, ox: DT.view.ox, oy: DT.view.oy, mid: e.button === 1, t0: performance.now(), far: false };
      canvas.style.cursor = DT.PAN_DRAG_CURSOR;
      return;
    }
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    if (DT.segType.active()) { DT.segType.down(); return; } // round 43: the piece moved with a click on its middle grip is placed
    if (S.bendJob) { bendMouse(e, sp, wp); bendPlace(); return; } // round 80: the bent line's middle is placed
    if (t === 'select') return downSelect(e, sp, wp);
    if (t === 'node') return DT.points.down(e, sp, wp); // Edit points (points.js)
    if (t === 'array') return DT.array.down(e, sp, wp); // the array panel is open: a click only picks its centre (array.js)
    if (DT.picEdit.owns(t)) return DT.picEdit.down(e, sp, wp); // free crop, see-through colour, pick areas (round 35, picedit.js)
    if (DT.trim.owns(t)) return DT.trim.down(e, sp, wp); // Cut, Extend, Offset (round 39, trim.js)
    const sw = SNAP_TOOLS.has(t) ? snapDraw(e, wp) : wp; // the point after snapping (round 44: with the direction guides of a line or polyline being drawn)
    if (t === 'exwin') { // the export window: click both corners, or drag from one to the other
      if (!S.winA) { S.winA = sw; DT.overlay.exwin = { a: sw, b: sw }; S.drag = { mode: 'exwin', sp: sp }; }
      else finishWin(sw);
      return;
    }
    if (t === 'brush') {
      const hit = pick(wp);
      if (!S.brushStyle) { // the pick step (round 38): an object gives its style, a click beside nothing does nothing
        const st = hit && !DT.isPlan(hit) && styleOf(hit);
        if (st) { S.brushStyle = st; brushHoverAt(wp); DT.refresh(); }
        return;
      }
      if (hit) { DT.applyTo(hit, S.brushStyle); DT.sel = new Set([hit.id]); DT.commit(); }
      DT.tool = 'select'; DT.brushHover = null; canvas.style.cursor = 'default'; DT.refresh();
      return;
    }
    if (t === 'calibrate') {
      if (!S.calibA) { S.calibA = sw; S.drag = { mode: 'calib', sp: sp }; }
      else { const q = e.shiftKey ? snapAngle(S.calibA, wp) : sw; DT.overlay.snap = null; finishCalib(q); }
      return;
    }
    if (t === 'realsize') { // round 80: then a click applies the typed length, like Enter
      if (S.facJob) facApply();
      else if (!S.realA) { S.realA = sw; S.drag = { mode: 'real', sp: sp }; DT.refresh(); } // the bottom bar asks for the other end
      else { const q = e.shiftKey ? snapAngle(S.realA, wp) : sw; DT.overlay.snap = null; finishReal(q, sp); }
      return;
    }
    if (t === 'rotref') { // round 59: the turning point, the reference point (click both, or drag from one to the other), then where it points
      if (!S.rotJob) { S.rotJob = { a: sw }; S.drag = { mode: 'rotpt', sp: sp }; DT.refresh(); } // the bottom bar asks for the reference point
      else if (!S.rotJob.r) { rotBegin(e.shiftKey ? snapAngle(S.rotJob.a, wp) : sw); DT.overlay.snap = null; }
      else { tiMouse(e, wp, sw); rotMouse(e, sp, wp); rotShow(); rotFinish(); }
      return;
    }
    if (t === 'scalef') { // round 60: the point that stays put; then a click applies the typed factor, like Enter
      if (!S.facJob) facBegin(sw, sp); else facApply();
      return;
    }
    if (t === 'origin') {
      DT.doc.origin = { x: sw.x, y: sw.y };
      DT.overlay.snap = null;
      DT.setTool('select');
      DT.commit();
      DT.toast('This point is now X 0, Y 0. Undo brings the old zero point back.');
      return;
    }
    if (t === 'xline') { // construction lines; the tool stays for the next one
      if (DT.xlineKind === 'cross') { // a horizontal and a vertical line through the point
        addXlines([DT.makeXline(sw, { x: sw.x + 1, y: sw.y }), DT.makeXline(sw, { x: sw.x, y: sw.y + 1 })]);
        DT.overlay.xline = null;
      } else if (!S.xA) { S.xA = DT.xlineFirst = sw; S.drag = { mode: 'xpt', sp: sp }; } // click both points, or drag from one to the other
      else { const q = e.shiftKey ? snapAngle(S.xA, wp) : sw; tiMouse(e, wp, q); finishXline(xlineEnd(q)); }
      DT.refresh();
      return;
    }
    if (t === 'snappt') { // a snap point (round 23) where it snapped; the tool stays, the new point is selected (Esc keeps it, for Ctrl+G)
      const s = { id: DT.newId(), type: 'snap', x: sw.x, y: sw.y };
      DT.doc.shapes.push(s);
      DT.sel = new Set([s.id]);
      DT.overlay.snap = null;
      DT.commit();
      return;
    }
    if (t === 'crop') { // handles crop, dragging on the picture moves the frame over it
      const s = DT.byId(DT.cropId);
      const h = s && DT.handles(s).find(function (h) { return Math.hypot(h.x - sp.x, h.y - sp.y) <= 8; });
      if (h) { S.drag = { mode: 'crop', s: s, o: DT.clone(s), hx: h.hx, hy: h.hy }; return; }
      if (s && insideFull(s, wp)) { S.drag = { mode: 'cropmove', s: s, o: DT.clone(s), a: wp }; return; }
      DT.setTool('select'); // a click elsewhere ends cropping
      return downSelect(e, sp, wp);
    }
    if (t === 'bgcut') {
      if (!DT.hasPlans()) return DT.toast('There is no plan to cut from.');
      S.drag = { mode: 'bgcut', a: sw };
      DT.overlay.cut = { a: sw, b: sw };
      return;
    }
    if (t === 'measure') { // drag from point to point, or click the two points one after the other
      if (!S.measA) { S.measA = sw; DT.overlay.measure = { a: sw, b: sw }; S.drag = { mode: 'measure', sp: sp }; }
      else { DT.overlay.measure.b = e.shiftKey ? snapAngle(S.measA, wp) : sw; S.measA = null; DT.overlay.snap = null; }
      DT.refresh();
      return;
    }
    if (t === 'arc') { // like a dimension: both ends (click or drag), then click where the middle of the arc goes
      if (!S.dimJob) { S.dimJob = { stage: 1, a: sw, arc: true }; DT.draft = makeShape('line', sw, sw, false); S.drag = { mode: 'dimpt', sp: sp }; }
      else if (S.dimJob.stage === 1) { dimSecondPoint(e.shiftKey ? snapAngle(S.dimJob.a, wp) : sw); DT.overlay.snap = null; }
      else { S.dimJob.sp = sp; tiMouse(e, wp, snapPt(e, wp)); arcShow(); arcPlace(); return; } // round 80: a typed radius counts
      DT.refresh();
      return;
    }
    if (t === 'dim') { // first point, second point (click or drag), then click where the line goes
      if (!S.dimJob) { S.dimJob = { stage: 1, a: sw }; DT.draft = makeDim(sw, sw); S.drag = { mode: 'dimpt', sp: sp }; DT.sel = new Set(); }
      else if (S.dimJob.stage === 1) { dimSecondPoint(e.shiftKey ? snapAngle(S.dimJob.a, wp) : sw); DT.overlay.snap = null; }
      else {
        const s = DT.draft;
        s.id = DT.newId();
        DT.doc.shapes.push(s);
        DT.draft = null; S.dimJob = null;
        DT.sel = new Set([s.id]); // selected like every new shape (Ctrl+C, Ctrl+D, style); the tool stays for the next one
        DT.commit();
      }
      DT.refresh();
      return;
    }
    if (t === 'pline' || t === 'pipe') { // point after point (round 31: a pipe the same way) (a drag draws a piece from where it was pressed); Shift: 15° from the last point
      let p = S.pl && e.shiftKey ? snapAngle(plLast(), wp) : sw;
      if (S.pl) { tiMouse(e, wp, sw); p = lineEnd(plLast(), p); } // a typed length / angle of this piece (round 28)
      if (!S.pl) { S.pl = { nodes: [{ x: p.x, y: p.y }], src: null, base: 0, rubber: null, pipe: t === 'pipe' }; plShow(); }
      else addPlPt(p);
      if (S.pl) S.drag = { mode: 'plpt', sp: sp };
      DT.overlay.snap = null;
      DT.refresh();
      return;
    }
    if (t === 'free') {
      S.drag = { mode: 'free', last: sp, pts: [[wp.x, wp.y]], sample: 1.5 / DT.view.zoom };
      if (S.freeCont && freeContStart(S.drag, wp)) return; // round 80: drawn on from the end of a freehand line
      DT.draft = makeFree(S.drag.pts, S.drag.sample, false);
      return;
    }
    if (t === 'call' && DT.isHeightKind(DT.callStyle.kind)) return DT.heightTool.down(e, sp, sw); // round 114: a height mark (height.js)
    if (t === 'call') { // round 64: click the tip on the object, then where the text goes (or drag from one to the other)
      if (!S.callA) { S.callA = sw; DT.sel = new Set(); DT.draft = callDraft(sw, e); S.drag = { mode: 'callpt', sp: sp }; }
      else S.drag = { mode: 'callpt2', sp: sp }; // placed when the button comes up (the editor must keep the focus)
      DT.refresh();
      return;
    }
    if (t === 'text') { S.drag = { mode: 'text', a: sw }; return; }
    if (S.drawA) { // second click of a shape started with a click; typed sizes (round 28) count, the mouse gives the rest
      tiMouse(e, wp, sw);
      const s = typedShape();
      if (s.type === 'line' || s.type === 'conv' ? Math.hypot(s.x2 - s.x1, s.y2 - s.y1) * DT.view.zoom < 1 : Math.max(s.w, s.h) * DT.view.zoom < 1) return; // the same point: wait for another one
      finishDrawA(s);
      return;
    }
    S.drag = { mode: 'draw', a: sw, sp: sp };
    DT.draft = makeShape(t, sw, sw, false);
  });

  canvas.addEventListener('pointermove', function (e) {
    const sp = pos(e);
    let wp = DT.fromScreen(sp);
    if (S.drag && S.drag.mode === 'pan') { // panning works in every tool, also halfway through a measurement
      if (Math.hypot(sp.x - S.drag.sx, sp.y - S.drag.sy) >= MID_MOVE) S.drag.far = true; // round 44: no longer a click of the wheel
      DT.view.ox = S.drag.ox + sp.x - S.drag.sx;
      DT.view.oy = S.drag.oy + sp.y - S.drag.sy;
      DT.refresh();
      return;
    }
    if (!S.drag && DT.segType.move(e, sp, wp)) return; // round 43: the piece follows the mouse after a click on its middle grip
    if (!S.drag && S.bendJob) { if (!DT.spaceDown) bendMouse(e, sp, wp); return; } // round 80: the bent line's middle follows the mouse
    if (!S.drag && S.freeCont && DT.tool === 'free') { if (!DT.spaceDown) freeContRubber(wp); return; } // round 80: a straight piece from the end to the mouse
    if (DT.tool === 'node' && !S.drag) return DT.points.move(e, sp, wp); // Edit points (points.js)
    if (DT.tool === 'array') return DT.array.move(e, sp, wp); // picking the centre of a polar array
    if (DT.picEdit.owns(DT.tool) && !S.drag) return DT.picEdit.move(e, sp, wp); // round 35 (picedit.js)
    if (DT.trim.owns(DT.tool) && !S.drag) return DT.trim.move(e, sp, wp); // round 39 (trim.js)
    if (S.drag && S.drag.mode === 'heightpt') return DT.heightTool.move(e, sp, wp); // round 114
    if (S.callA && DT.tool === 'call' && DT.draft && (!S.drag || S.drag.mode === 'callpt' || S.drag.mode === 'callpt2')) { // round 64: the text end follows the mouse
      const b = callPoint(e, wp);
      DT.draft.x2 = b.x; DT.draft.y2 = b.y;
      DT.requestRender();
      return;
    }
    if (S.dimJob) {
      const s = DT.draft;
      if (S.dimJob.stage === 1) { const b = e.shiftKey ? snapAngle(S.dimJob.a, wp) : snapDraw(e, wp); s.x2 = b.x; s.y2 = b.y; } // round 78: with the guides
      else if (S.dimJob.arc) { S.dimJob.sp = sp; tiMouse(e, wp, snapPt(e, wp)); arcShow(); return; } // round 80: the radius box at the mouse
      else { const g = DT.dimGeom(s); s.offset = (wp.x - s.x1) * g.nx + (wp.y - s.y1) * g.ny; }
      DT.refresh();
      return;
    }
    if (S.calibA) {
      wp = e.shiftKey ? snapAngle(S.calibA, wp) : snapPt(e, wp);
      DT.overlay.calib = { a: S.calibA, b: wp };
      DT.overlay.label = { text: 'At the current scale: ' + DT.fmt(Math.hypot(wp.x - S.calibA.x, wp.y - S.calibA.y)), x: sp.x, y: sp.y };
      DT.requestRender();
      return;
    }
    if (S.facJob && DT.tool === 'realsize') { // round 80: the length box follows the mouse (the mouse does not scale)
      if (!DT.spaceDown) { S.facJob.sp = sp; if (DT.overlay.label) { DT.overlay.label.x = sp.x; DT.overlay.label.y = sp.y + 28; } DT.requestRender(); }
      return;
    }
    if (S.realA) {
      wp = e.shiftKey ? snapAngle(S.realA, wp) : snapPt(e, wp);
      DT.overlay.real = { a: S.realA, b: wp };
      DT.overlay.label = { text: 'Now ' + DT.fmt(Math.hypot(wp.x - S.realA.x, wp.y - S.realA.y)), x: sp.x, y: sp.y };
      DT.requestRender();
      return;
    }
    if (S.rotJob && DT.tool === 'rotref') { // round 59: the reference point follows the mouse, then the selection turns with it
      if (S.rotJob.r) { if (DT.spaceDown) return; rotMouse(e, sp, wp); rotShow(); return; }
      wp = e.shiftKey ? snapAngle(S.rotJob.a, wp) : snapPt(e, wp);
      DT.overlay.real = { a: S.rotJob.a, b: wp };
      DT.overlay.label = { text: 'Click the point that should turn', x: sp.x, y: sp.y };
      DT.requestRender();
      return;
    }
    if (DT.tool === 'scalef') { // round 60: before the click the point snaps; then the factor box follows the mouse (the mouse does not scale)
      if (S.facJob) { if (!DT.spaceDown) { S.facJob.sp = sp; if (DT.overlay.label) { DT.overlay.label.x = sp.x; DT.overlay.label.y = sp.y + 28; } DT.requestRender(); } return; }
      S.facMouse = sp;
      snapPt(e, wp);
      DT.overlay.label = { text: 'Click the point that stays put (Enter: the middle)', x: sp.x, y: sp.y };
      DT.requestRender();
      return;
    }
    if (S.winA) { // the export window follows the mouse
      DT.overlay.exwin = { a: S.winA, b: snapPt(e, wp) };
      DT.overlay.label = { text: winLabel(winRect(S.winA, DT.overlay.exwin.b)), x: sp.x, y: sp.y };
      DT.requestRender();
      return;
    }
    if (S.measA) {
      DT.overlay.measure.b = e.shiftKey ? snapAngle(S.measA, wp) : snapDraw(e, wp); // round 78: with the guides
      DT.refresh();
      return;
    }
    if (S.drawA) { // a shape started with a click: its other corner (or end) follows the mouse until the next click
      // its sizes show in the two boxes on the shape (round 28; they replaced the label at the mouse), typed ones stay
      tiMouse(e, wp, snapDraw(e, wp));
      DT.draft = typedShape();
      DT.refresh(); // the W / H fields of the bar show the size too
      return;
    }
    if (S.pl) { // a polyline: the next piece follows the mouse (also while a piece is dragged); a typed length / angle stays
      const a = plLast(), b = e.shiftKey ? snapAngle(a, wp) : snapDraw(e, wp);
      tiMouse(e, wp, b);
      S.pl.rubber = lineEnd(a, b);
      plShow();
      DT.refresh();
      return;
    }
    if (S.xA) { // second point of a construction line: the line follows the mouse; a typed angle (round 44c) stays
      const b = e.shiftKey ? snapAngle(S.xA, wp) : snapDraw(e, wp);
      tiMouse(e, wp, b);
      xlineShow(b);
      if (S.drag && S.drag.mode === 'xpt') DT.overlay.label = { text: parseFloat((((Math.atan2(-(b.y - S.xA.y), b.x - S.xA.x) * 180) / Math.PI + 360) % 180).toFixed(1)) % 180 + '°', x: sp.x, y: sp.y }; // dragging: the angle at the mouse, no box; round 110: 0 to 179.9 like its field
      DT.requestRender();
      return;
    }
    if (!S.drag) {
      if (DT.tool === 'select' && !DT.spaceDown) {
        const h = pick(wp);
        const xh = xlineHandle(sp);
        radiusHover(wp);
        const rd = !handleCursor(sp) && radiusDotAt(sp); // a corner dot (round 28): the cursor along its diagonal
        canvas.style.cursor = xh ? (xh.which === 'turn' ? rotateCursor(Math.atan2(xh.side * xh.x.dx, -xh.side * xh.x.dy) * 180 / Math.PI) : 'move') : handleCursor(sp) || (rd ? radiusCursor(rd) : h && !h.locked ? 'move' : (!h || DT.isPlan(h)) && pickX(wp) ? 'move' : 'default');
        if (DT.contHover(sp)) canvas.style.cursor = 'pointer'; // the + at an end of the selected line (round 21)
        const tip = rd ? 'Corner radius' : '', was = DT.overlay.label && DT.overlay.label.text === 'Corner radius';
        if (tip) DT.overlay.label = { text: tip, x: sp.x, y: sp.y }; else if (was) DT.overlay.label = null;
        if (tip || was) DT.requestRender();
        hoverSeg(wp);
      }
      else if (DT.tool === 'brush' && !DT.spaceDown) brushHoverAt(wp);
      else if (DT.tool === 'crop' && !DT.spaceDown) {
        const c = DT.byId(DT.cropId);
        canvas.style.cursor = handleCursor(sp) || (c && insideFull(c, wp) ? 'move' : 'default');
      }
      else if (SNAP_TOOLS.has(DT.tool)) { // show where the first point would snap
        const q = snapPt(e, wp);
        if (DT.tool === 'xline' && DT.xlineKind === 'cross') DT.overlay.xline = [DT.makeXline(q, { x: q.x + 1, y: q.y }), DT.makeXline(q, { x: q.x, y: q.y + 1 })];
        DT.requestRender();
      }
      return;
    }
    const d = S.drag, s = d.s;
    if (d.mode === 'free') {
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      for (const ev of evs.length ? evs : [e]) {
        const q = pos(ev);
        if (Math.hypot(q.x - d.last.x, q.y - d.last.y) < 1.5) continue;
        d.last = q;
        const w = DT.fromScreen(q);
        d.pts.push([w.x, w.y]);
      }
      // the preview is smoothed like the result; at most every 30 ms so long lines stay fluent
      const now = performance.now();
      if (!d.smoothedAt || now - d.smoothedAt > 30) {
        DT.draft = d.cont ? freeContShape(d) : makeFree(d.pts, d.sample, false); // round 80: the line drawn on
        d.smoothedAt = performance.now();
      }
      DT.requestRender();
      return;
    } else if (d.mode === 'draw') {
      const line = DT.tool === 'line' || DT.tool === 'arrow' || DT.tool === 'conv';
      if (circleTool()) { // from the centre (round 30): the diameter at the mouse, Shift a free oval from the centre
        DT.draft = circleShape(d.a, snapPt(e, wp), e.shiftKey);
        DT.overlay.label = { text: e.shiftKey ? sizeLabel(DT.draft) : 'Ø ' + DT.fmt(DT.draft.w), x: sp.x, y: sp.y };
      } else {
        DT.draft = makeShape(DT.tool, d.a, line && e.shiftKey ? wp : snapDraw(e, wp), e.shiftKey);
        DT.overlay.label = { text: sizeLabel(DT.draft), x: sp.x, y: sp.y };
      }
    } else if (d.mode === 'move') {
      if (Math.hypot(sp.x - d.sp.x, sp.y - d.sp.y) > 3) d.moved = true;
      if (!d.moved || !d.origs.length) return;
      let dx = wp.x - d.a.x, dy = wp.y - d.a.y, fixed = null;
      if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) { dy = 0; fixed = 'y'; } else { dx = 0; fixed = 'x'; } }
      if (DT.snapOn && !e.altKey) { const m = DT.snapMove(d, dx, dy, fixed); dx = m.dx; dy = m.dy; } else DT.overlay.snap = null;
      for (const o of d.origs) DT.moveFrom(DT.byId(o.id), o, dx, dy);
    } else if (d.mode === 'resize') {
      wp = snapPt(e, wp, [s.id]);
      const o = d.o, v = DT.rot(wp.x - d.anchor.x, wp.y - d.anchor.y, -o.rot);
      let nw = d.hx ? Math.abs(v.x) : o.w, nh = d.hy ? Math.abs(v.y) : o.h;
      if (e.shiftKey || o.lockAspect) { // keep the proportions
        if (d.hx && d.hy) {
          const k = Math.max(nw / o.w, nh / o.h);
          nw = o.w * k; nh = o.h * k;
          v.x = (Math.sign(v.x) || d.hx) * nw; v.y = (Math.sign(v.y) || d.hy) * nh;
        } else if (d.hx) nh = (o.h * nw) / o.w;
        else nw = (o.w * nh) / o.h;
      }
      const c = DT.rot(d.hx ? v.x / 2 : 0, d.hy ? v.y / 2 : 0, o.rot);
      s.x = d.anchor.x + c.x; s.y = d.anchor.y + c.y;
      s.w = Math.max(nw, 0.01); s.h = Math.max(nh, 0.01);
      DT.overlay.label = { text: sizeLabel(s), x: sp.x, y: sp.y };
    } else if (d.mode === 'radius') { // a corner dot: all four corners (round 28), all corners of a polygon (round 34b)
      const r = dragRadius(d, s, wp, e.shiftKey);
      DT.overlay.label = { text: 'R ' + DT.fmt(r), x: sp.x, y: sp.y };
    } else if (d.mode === 'rotate') {
      let a = (Math.atan2(wp.y - s.y, wp.x - s.x) * 180) / Math.PI + 90;
      a = e.shiftKey ? Math.round(a / 15) * 15 : Math.round(a * 10) / 10;
      if (a > 180) a -= 360;
      s.rot = a;
      DT.overlay.label = { text: ccwDir(a), x: sp.x, y: sp.y }; // round 110: the shape's direction, 0 to 359.9
    } else if (d.mode === 'callend') { // round 64: one end of a callout; the text end gets the guides from the tip
      if (Math.hypot(sp.x - d.sp.x, sp.y - d.sp.y) > 3) d.moved = true;
      if (!d.moved) return;
      if (d.whole) { // round 122d: a clicked height mark by its dot, the whole mark, its point snapped
        const q = snapPt(e, { x: wp.x + d.off.x, y: wp.y + d.off.y }, [s.id], null), t = DT.callGeom(s).tip, dx = q.x - t.x, dy = q.y - t.y;
        s.x1 += dx; s.y1 += dy; s.x2 += dx; s.y2 += dy;
      } else {
        const other = d.which === 'p1' ? { x: s.x2, y: s.y2 } : { x: s.x1, y: s.y1 };
        let q = { x: wp.x + d.off.x, y: wp.y + d.off.y };
        q = e.shiftKey ? snapAngle(other, q, [s.id]) : snapPt(e, q, [s.id], d.which === 'p2' ? guideSet(other, piecesAt(other), 'straight on') : null);
        if (s.kind === 'hsec') { if (d.which === 'p2') q.y = s.y1; else s.y2 = q.y; } // round 114: a section mark stays on its level
        if (d.which === 'p1') { s.x1 = q.x; s.y1 = q.y; } else { s.x2 = q.x; s.y2 = q.y; }
      }
    } else if (d.mode === 'callw') { // round 64: the width of a note; its text wraps, its height follows
      if (Math.hypot(sp.x - d.sp.x, sp.y - d.sp.y) > 1) d.moved = true;
      const G = DT.callGeom(s);
      s.w = Math.round(Math.max(DT.CALL_MIN_W * G.f, (wp.x - s.x2) * G.dir) * 100) / 100;
    } else if (d.mode === 'endpoint' && s.type === 'conv') { // a conveyor (round 50): the end moves only along its axis, the width stays
      const other = d.which === 'p1' ? { x: s.x2, y: s.y2 } : { x: s.x1, y: s.y1 }, en = d.ext[0].b;
      const L0 = Math.hypot(en.x - other.x, en.y - other.y) || 1, ux = (en.x - other.x) / L0, uy = (en.y - other.y) / L0;
      wp = snapPt(e, wp, [s.id], d.ext);
      const t = Math.max(2 / DT.view.zoom, (wp.x - other.x) * ux + (wp.y - other.y) * uy);
      if (d.which === 'p1') { s.x1 = other.x + ux * t; s.y1 = other.y + uy * t; } else { s.x2 = other.x + ux * t; s.y2 = other.y + uy * t; }
      DT.overlay.label = { text: 'L ' + DT.fmt(t), x: sp.x, y: sp.y };
    } else if (d.mode === 'crot') { // a conveyor (round 50): turns around its middle; Shift: its angle in 15° steps
      let a = ((Math.atan2(wp.y - d.c.y, wp.x - d.c.x) - d.a0) * 180) / Math.PI;
      if (e.shiftKey) { const g = (d.ang0 * 180) / Math.PI; a = Math.round((g + a) / 15) * 15 - g; } else a = Math.round(a * 10) / 10;
      DT.rotateShape(s, d.o, d.c, a);
      DT.overlay.label = { text: DT.dirAngle((-Math.atan2(s.y2 - s.y1, s.x2 - s.x1) * 180) / Math.PI, 1) + '°', x: sp.x, y: sp.y }; // round 110: 0 to 359.9
    } else if (d.mode === 'endpoint') {
      const other = d.which === 'p1' ? { x: s.x2, y: s.y2 } : { x: s.x1, y: s.y1 };
      wp = e.shiftKey ? snapAngle(other, wp, [s.id]) : snapPt(e, wp, [s.id], d.ext);
      if (d.which === 'p1') { s.x1 = wp.x; s.y1 = wp.y; } else { s.x2 = wp.x; s.y2 = wp.y; }
      if (d.ratio) s.bend = d.ratio * Math.hypot(s.x2 - s.x1, s.y2 - s.y1); // a bent line keeps its form
      DT.overlay.label = { text: sizeLabel(s), x: sp.x, y: sp.y };
    } else if (d.mode === 'seg') { // a middle grip (round 32, points.js)
      if (Math.hypot(sp.x - d.sp.x, sp.y - d.sp.y) > 3) d.moved = true;
      if (!d.moved) return;
      DT.overlay.label = { text: DT.segMove(d, s, wp, e), x: sp.x, y: sp.y };
    } else if (d.mode === 'fresize') { // freehand: scale the points away from the opposite side
      wp = snapPt(e, wp, [s.id]);
      const b = d.box, o = d.o;
      const ax = d.hx > 0 ? b.x : d.hx < 0 ? b.x + b.w : b.x + b.w / 2;
      const ay = d.hy > 0 ? b.y : d.hy < 0 ? b.y + b.h : b.y + b.h / 2;
      let sx = d.hx && b.w ? (wp.x - ax) / (d.hx * b.w) : 1;
      let sy = d.hy && b.h ? (wp.y - ay) / (d.hy * b.h) : 1;
      if (e.shiftKey || o.lockAspect) {
        if (d.hx && d.hy) { const k = Math.max(Math.abs(sx), Math.abs(sy)); sx = (Math.sign(sx) || 1) * k; sy = (Math.sign(sy) || 1) * k; }
        else if (d.hx) sy = Math.abs(sx);
        else sx = Math.abs(sy);
      }
      DT.scalePts(s, o, ax, ay, sx, sy);
      const nb = DT.aabb(s);
      DT.overlay.label = { text: DT.fmt(nb.w, false) + ' × ' + DT.fmt(nb.h), x: sp.x, y: sp.y };
    } else if (d.mode === 'frot') { // freehand: turn the points around the centre
      let a = ((Math.atan2(wp.y - d.c.y, wp.x - d.c.x) - d.a0) * 180) / Math.PI;
      a = e.shiftKey ? Math.round(a / 15) * 15 : Math.round(a);
      DT.mapPts(s, d.o, function (p) { const r = DT.rot(p[0] - d.c.x, p[1] - d.c.y, a); return [d.c.x + r.x, d.c.y + r.y]; });
      if (s.type === 'poly') s.rot = DT.turnAngle((d.o.rot || 0) + a); // a free shape's label turns with it
      a = ((a % 360) + 540) % 360 - 180;
      DT.overlay.label = { text: ccwText(a), x: sp.x, y: sp.y };
    } else if (d.mode === 'mresize') { // several shapes: scale away from the opposite side
      wp = snapPt(e, wp, DT.sel);
      const b = d.box;
      const ax = d.hx > 0 ? b.x : d.hx < 0 ? b.x + b.w : b.x + b.w / 2;
      const ay = d.hy > 0 ? b.y : d.hy < 0 ? b.y + b.h : b.y + b.h / 2;
      let sx = d.hx && b.w ? Math.max(0.01, (wp.x - ax) / (d.hx * b.w)) : 1;
      let sy = d.hy && b.h ? Math.max(0.01, (wp.y - ay) / (d.hy * b.h)) : 1;
      if (e.shiftKey) {
        if (d.hx && d.hy) sx = sy = Math.max(sx, sy);
        else if (d.hx) sy = sx;
        else sx = sy;
      }
      for (const o of d.origs) DT.scaleShape(DT.byId(o.id), o, ax, ay, sx, sy);
      const nb = DT.boundsOf(DT.selected());
      DT.overlay.label = { text: DT.fmt(nb.w, false) + ' × ' + DT.fmt(nb.h), x: sp.x, y: sp.y };
    } else if (d.mode === 'mrot') { // several shapes: turn around the middle
      let a = ((Math.atan2(wp.y - d.c.y, wp.x - d.c.x) - d.a0) * 180) / Math.PI;
      a = e.shiftKey ? Math.round(a / 15) * 15 : Math.round(a);
      for (const o of d.origs) DT.rotateShape(DT.byId(o.id), o, d.c, a);
      a = ((a % 360) + 540) % 360 - 180;
      DT.overlay.label = { text: ccwText(a), x: sp.x, y: sp.y };
    } else if (d.mode === 'crop') { // picture: the frame edge follows the mouse, the image stays put
      wp = snapPt(e, wp, [s.id]);
      const o = d.o, f = DT.fullFrame(o, true), q = DT.toLocal(o, wp), c = o.crop.slice(), im = o.type === 'image' && DT.doc.images[o.img];
      const mx = im ? 2 / im.w : 0.001, my = im ? 2 / im.h : 0.001; // at least 2 pixels stay
      const hx = o.flip ? -d.hx : d.hx; // a mirrored picture: the left handle moves the image's right edge
      if (o.flip) q.x = -q.x;
      const fx = Math.max(0, Math.min(1, (q.x - f.x) / f.w)), fy = Math.max(0, Math.min(1, (q.y - f.y) / f.h));
      if (hx < 0) c[0] = Math.min(fx, c[2] - mx); else if (hx > 0) c[2] = Math.max(fx, c[0] + mx);
      if (d.hy < 0) c[1] = Math.min(fy, c[3] - my); else if (d.hy > 0) c[3] = Math.max(fy, c[1] + my);
      DT.setCrop(s, o, c);
      DT.overlay.label = { text: sizeLabel(s), x: sp.x, y: sp.y };
    } else if (d.mode === 'cropmove') { // picture: move the crop frame over the image
      const o = d.o, f = DT.fullFrame(o), c = o.crop, v = DT.rot(wp.x - d.a.x, wp.y - d.a.y, -(o.rot || 0));
      const dx = Math.max(-c[0], Math.min(1 - c[2], (o.flip ? -v.x : v.x) / f.w)), dy = Math.max(-c[1], Math.min(1 - c[3], v.y / f.h));
      DT.setCrop(s, o, [c[0] + dx, c[1] + dy, c[2] + dx, c[3] + dy]);
    } else if (d.mode === 'bgcut') { // frame over the background plan
      wp = snapPt(e, wp);
      DT.overlay.cut.b = wp;
      DT.overlay.label = { text: DT.fmt(Math.abs(wp.x - d.a.x), false) + ' × ' + DT.fmt(Math.abs(wp.y - d.a.y)), x: sp.x, y: sp.y };
    } else if (d.mode === 'bend') { // bent line: its middle follows the mouse; close to straight = straight
      if (Math.hypot(sp.x - d.sp.x, sp.y - d.sp.y) > 3) d.moved = true;
      if (!d.moved) return;
      setBend(s, e.altKey ? wp : snapPt(e, wp, [s.id]));
      DT.overlay.label = { text: sizeLabel(s), x: sp.x, y: sp.y };
    } else if (d.mode === 'offset') { // dimension: move the dimension line sideways
      const g = DT.dimGeom(s);
      s.offset = (wp.x - s.x1) * g.nx + (wp.y - s.y1) * g.ny;
    } else if (d.mode === 'xmove') { // a construction line: its point follows the mouse and snaps (Shift: only across or along)
      if (Math.hypot(sp.x - d.sp.x, sp.y - d.sp.y) > 3) d.moved = true;
      if (!d.moved) return;
      let dx = wp.x - d.a.x, dy = wp.y - d.a.y;
      if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
      let p = { x: d.o.x + dx, y: d.o.y + dy };
      if (!e.shiftKey) p = snapPt(e, p, [d.x.id]); else DT.overlay.snap = null;
      d.x.x = p.x; d.x.y = p.y;
      delete d.x.x2; delete d.x.y2;
      const c = DT.coordOf(p);
      DT.overlay.label = { text: 'X ' + DT.fmt(c.x, false) + '   Y ' + DT.fmt(c.y), x: sp.x, y: sp.y };
    } else if (d.mode === 'xturn') { // a construction line turns around its point; the line goes through the (snapped) mouse
      const m = e.shiftKey ? snapAngle(d.pivot, wp, [d.x.id]) : snapPt(e, wp, [d.x.id]);
      let ux = m.x - d.pivot.x, uy = m.y - d.pivot.y;
      const l = Math.hypot(ux, uy);
      if (l * DT.view.zoom < 2) return;
      ux /= l; uy /= l;
      d.x.dx = ux * d.side; d.x.dy = uy * d.side; // the handle stays on its side of the point
      delete d.x.x2; delete d.x.y2;
      d.moved = true;
      DT.overlay.label = { text: parseFloat((((Math.atan2(-uy, ux) * 180) / Math.PI + 360) % 180).toFixed(1)) + '°', x: sp.x, y: sp.y };
    } else if (d.mode === 'marquee') {
      DT.overlay.marquee.b = wp;
      const x0 = Math.min(d.a.x, wp.x), x1 = Math.max(d.a.x, wp.x), y0 = Math.min(d.a.y, wp.y), y1 = Math.max(d.a.y, wp.y);
      DT.sel = new Set(d.base);
      for (const t of DT.doc.shapes) {
        if (t.locked) continue; // locked shapes are only selected by clicking on them
        const b = DT.aabb(t);
        if (b.x <= x1 && b.x + b.w >= x0 && b.y <= y1 && b.y + b.h >= y0) DT.sel.add(t.id);
      }
      DT.sel = DT.expandGroups(DT.sel);
      DT.notePick(Array.from(DT.sel).filter(function (id) { return !d.base.has(id); }), null, true, d.order, d.pick);
    }
    DT.refresh();
  });

  // Double-click on the mouse wheel = fit to view, like F (round 44, his wish). A press of the middle button counts as
  // a click only when the mouse moved less than MID_MOVE px and it was let go within MID_PRESS ms (so panning with the
  // held wheel never fits); two such clicks within MID_DOUBLE ms and MID_NEAR px of each other fit the drawing.
  // Only on the canvas: a middle click on a drawing tab still closes it (tabs.js).
  const MID_MOVE = 4, MID_PRESS = 400, MID_DOUBLE = 500, MID_NEAR = 8;
  let midLast = null; // the last click of the wheel { t, sp }
  function midClick(d, sp) {
    const now = performance.now();
    if (d.far || now - d.t0 > MID_PRESS) { midLast = null; return; }
    if (midLast && now - midLast.t <= MID_DOUBLE && Math.hypot(sp.x - midLast.sp.x, sp.y - midLast.sp.y) <= MID_NEAR) {
      midLast = null;
      DT.fit();
      return;
    }
    midLast = { t: now, sp: sp };
  }
  function pointerUp(e) {
    if (!S.drag && DT.tool === 'node') return DT.points.up(e); // Edit points (points.js)
    if (!S.drag && DT.picEdit.owns(DT.tool)) return DT.picEdit.up(e, pos(e)); // the end of a freehand part of a free crop (round 35)
    if (!S.drag && DT.trim.owns(DT.tool)) return DT.trim.up(e, pos(e), DT.fromScreen(pos(e))); // a click or the end of a stroke (round 39)
    if (!S.drag) return;
    const d = S.drag, sp = pos(e), wp = DT.fromScreen(sp);
    S.drag = null;
    DT.overlay.label = null;
    const snapMark = DT.overlay.snap;
    DT.overlay.snap = null;
    if (d.mode === 'pan') {
      canvas.style.cursor = DT.tool === 'pan' || DT.spaceDown ? DT.PAN_CURSOR : DT.tool === 'brush' ? brushCursor() : DT.SIGN_CURSORS[DT.tool] || 'default';
      if (d.mid) midClick(d, sp);
    } else if (d.mode === 'heightpt') { // round 114: a height mark is placed when the button comes up
      DT.heightTool.up(e, sp, wp, d);
    } else if (d.mode === 'callpt2') { // round 64: the second click of a callout
      if (S.callA) finishCall(e, wp);
      DT.refresh();
    } else if (d.mode === 'callpt') { // round 64: dragged from the tip to where the text goes
      if (S.callA && isDrag(d, sp, 5)) finishCall(e, wp);
      else DT.overlay.snap = snapMark;
      DT.refresh();
    } else if (d.mode === 'callend' || d.mode === 'callw') { // round 64: an end or the width of a callout
      if (d.moved) DT.commit(); else DT.refresh();
    } else if (d.mode === 'dimpt') {
      if (S.dimJob && S.dimJob.stage === 1 && isDrag(d, sp, 5)) {
        dimSecondPoint(e.shiftKey ? snapAngle(S.dimJob.a, wp) : snapDraw(e, wp));
        DT.overlay.snap = null;
        DT.refresh();
      }
    } else if (d.mode === 'free' && d.cont) { // round 80: a freehand line drawn on from an end
      freeContFinish(d);
    } else if (d.mode === 'free') { // the freehand tool stays active for the next line
      DT.draft = null;
      const raw = DT.simplify(d.pts, 0.25 / DT.view.zoom);
      if (raw.length >= 2) {
        let s = makeFree(raw, d.sample, false);
        const f = raw[0], l = raw[raw.length - 1], b = DT.aabb(s), z = DT.view.zoom;
        // ending where it started closes the line, so it can be filled
        if (raw.length > 3 && Math.hypot(f[0] - l[0], f[1] - l[1]) * z < 12 && Math.max(b.w, b.h) * z > 30) s = makeFree(raw, d.sample, true);
        s.id = DT.newId();
        DT.doc.shapes.push(s);
        DT.commit();
      } else DT.refresh();
    } else if (d.mode === 'plpt') { // a polyline: dragged from one point to the next
      if (S.pl && isDrag(d, sp, 5)) addPlPt(e.shiftKey ? snapAngle(plLast(), wp) : snapDraw(e, wp));
      DT.overlay.snap = null;
      DT.refresh();
    } else if (d.mode === 'xpt') { // dragged from the first point of a construction line to the second
      if (S.xA && isDrag(d, sp, 5)) finishXline(e.shiftKey ? snapAngle(S.xA, wp) : snapDraw(e, wp));
      DT.overlay.snap = null;
    } else if (d.mode === 'measure') {
      if (S.measA && isDrag(d, sp, 5)) { S.measA = null; DT.refresh(); }
      else DT.overlay.snap = snapMark; // waiting for the second click: keep showing the snap
    } else if (d.mode === 'real') {
      if (S.realA && isDrag(d, sp, 5)) finishReal(e.shiftKey ? snapAngle(S.realA, wp) : snapPt(e, wp), sp);
      DT.overlay.snap = null;
    } else if (d.mode === 'exwin') {
      if (S.winA && isDrag(d, sp, 5)) finishWin(snapPt(e, wp));
      else DT.overlay.snap = snapMark; // waiting for the second click
    } else if (d.mode === 'rotpt') { // round 59: dragged from the turning point to the reference point
      if (S.rotJob && !S.rotJob.r && isDrag(d, sp, 5)) rotBegin(e.shiftKey ? snapAngle(S.rotJob.a, wp) : snapPt(e, wp));
      DT.overlay.snap = null;
    } else if (d.mode === 'bgcut') {
      const c = DT.overlay.cut;
      DT.overlay.cut = null;
      const r = { x: Math.min(c.a.x, c.b.x), y: Math.min(c.a.y, c.b.y), w: Math.abs(c.b.x - c.a.x), h: Math.abs(c.b.y - c.a.y) };
      if (Math.min(r.w, r.h) * DT.view.zoom < 4) { DT.toast('Drag a frame around the part of the plan you want.'); DT.refresh(); }
      else DT.cutPlan(r);
    } else if (d.mode === 'calib') {
      S.drag = null;
      if (S.calibA && isDrag(d, sp, 5)) {
        const b = e.shiftKey ? snapAngle(S.calibA, wp) : snapPt(e, wp);
        DT.overlay.snap = null;
        finishCalib(b);
      }
    } else if (d.mode === 'text') {
      const st = DT.style;
      const s = { id: DT.newId(), type: 'text', x: d.a.x, y: d.a.y, rot: 0, text: '',
        textColor: st.textColor, textH: st.textH, bold: st.bold, italic: st.italic, underline: st.underline, align: st.align, // a new text block starts without border and background
        stroke: 'none', strokeWidth: st.strokeWidth, dash: st.dash, fill: 'none', fillOpacity: 1 };
      withShadow(s);
      DT.doc.shapes.push(s);
      DT.setTool('select');
      DT.sel = new Set([s.id]);
      DT.startTextEdit(s);
    } else if (d.mode === 'draw') {
      const s = DT.draft;
      // a plain click (round 19b, his wish): the first corner or end; the shape follows the mouse and the
      // next click finishes it (it used to place a shape of a default size). Dragging works as before. A short press is a
      // click however far the mouse moved (round 101, isDrag): the first point stays where it was pressed, the other follows
      if (!isDrag(d, sp, 3)) { S.drawA = d.a; tiMouse(e, wp, snapDraw(e, wp)); DT.draft = typedShape(); DT.refresh(); return; }
      s.id = DT.newId();
      DT.doc.shapes.push(s);
      DT.setTool('select');
      DT.sel = new Set([s.id]);
      DT.commit();
    } else if (d.mode === 'move') {
      if (d.moved) DT.commit();
      else if (d.clickSelect) { DT.sel = new Set(d.clickSelect); DT.notePick(d.clickSelect, d.clickId, false); DT.refresh(); }
      else DT.refresh();
    } else if (d.mode === 'xmove' || d.mode === 'xturn') {
      if (d.moved) DT.commit(); else DT.refresh();
    } else if (d.mode === 'bend' && !d.moved) { // round 80: a click on the middle dot of a bent line: it follows the mouse, a typed radius
      bendBegin(d.s, d.o, sp);
    } else if (d.mode === 'seg') {
      if (!d.moved) return DT.segType.begin(d, d.s, 'select', d.sp, d.a); // round 43: a click on a middle grip: move the piece, a typed distance
      DT.snapExtra = null;
      DT.commit();
    } else if (d.mode === 'marquee') {
      DT.overlay.marquee = null;
      if (d.click && Math.hypot(sp.x - d.sp.x, sp.y - d.sp.y) <= 3) { DT.sel = new Set(d.click); DT.notePick(d.click, d.clickId, false); }
      DT.refresh();
    } else {
      DT.commit();
    }
  }
  canvas.addEventListener('pointerup', pointerUp);
  canvas.addEventListener('pointercancel', pointerUp);
  canvas.addEventListener('pointerleave', function () {
    if (!S.drag && DT.overlay.snap) { DT.overlay.snap = null; DT.requestRender(); }
    if (!S.xA && DT.overlay.xline) { DT.overlay.xline = null; DT.requestRender(); } // the cross that followed the mouse
    if (DT.overlay.cont) { DT.overlay.cont = null; DT.overlay.label = null; DT.requestRender(); }
    if (DT.hoverSeg) { DT.hoverSeg = null; DT.refresh(); }
    if (DT.gripHover) { DT.gripHover = false; DT.refresh(); } // round 43
    if (DT.tool === 'node') DT.points.leave();
    if (DT.trim.owns(DT.tool)) DT.trim.leave(); // round 39
    if (DT.brushHover) { DT.brushHover = null; DT.requestRender(); }
    if (S.rdHover && !S.drag) { S.rdHover = null; if (DT.overlay.label && DT.overlay.label.text === 'Corner radius') DT.overlay.label = null; DT.requestRender(); }
  });

  canvas.addEventListener('dblclick', function (e) {
    if (DT.tool === 'crop') return DT.setTool('select');
    if (DT.tool === 'fcrop') return DT.picEdit.dblclick(); // closes the outline of a free crop (round 35)
    if (DT.tool === 'node') return DT.points.dblclick(pos(e)); // a point: corner <-> smooth
    if (DT.tool === 'pline' || DT.tool === 'pipe') { if (S.pl) DT.setTool('select'); return; } // the polyline (or pipe) is finished (its last click added the last point)
    if (DT.tool !== 'select') return;
    const s = pick(DT.fromScreen(pos(e)));
    if (s && s.type === 'snap') { DT.sel = new Set([s.id]); DT.refresh(); return DT.ui.nameSnap(s); } // round 23: its name
    if (s && DT.isPic(s)) { if (!s.locked) { DT.sel = new Set([s.id]); DT.startCropMode(s); } } // the form chosen last (round 35b)
    else if (s && (s.type === 'poly' ? s.closed : s.type !== 'line' && !DT.isPointShape(s))) { DT.sel = new Set([s.id]); DT.startTextEdit(s); } // closed free shapes have a label too
  });

  canvas.addEventListener('wheel', function (e) {
    e.preventDefault();
    if (DT.editingId) ta.blur();
    const dy = Math.max(-200, Math.min(200, e.deltaY * (e.deltaMode === 1 ? 33 : 1)));
    DT.zoomAt(pos(e), Math.exp(-dy * 0.0015));
  }, { passive: false });

})();
