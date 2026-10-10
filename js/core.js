'use strict';
/*
 * core.js - shared state, document model, undo history, geometry and unit helpers.
 * Everything hangs off the global object DT. See PROJECT.md for the data model.
 *
 * Coordinates: one "world unit" is one millimetre ON PAPER. doc.mmPerUnit says how
 * many real millimetres one paper millimetre stands for (100 means scale 1:100).
 */
(function () {
  const DT = (window.DT = {});

  DT.PT_MM = 25.4 / 72; // one typographic point in mm
  DT.KINDS = ['rect', 'round', 'ellipse', 'triangle', 'diamond'];
  DT.UNITS = { mm: 1, cm: 10, m: 1000 };

  DT.newDoc = function () {
    return { app: 'drafting-tool', version: 1, mmPerUnit: 100, unit: 'm', background: null, shapes: [] };
  };

  DT.doc = DT.newDoc();
  DT.fileName = 'Untitled';
  DT.fileHandle = null;
  DT.dirty = false;
  DT.view = { zoom: 3, ox: 0, oy: 0 }; // screen px = world * zoom + offset
  DT.sel = new Set(); // ids of selected shapes
  DT.tool = 'select';
  DT.bgCanvas = null; // rendered background (canvas or image), not saved
  DT.editingId = null; // shape whose text is being edited
  DT.draft = null; // shape being drawn
  DT.overlay = {}; // temporary screen decorations (marquee, calibration line, size label)

  // Style used for the next shape that is drawn
  DT.style = { stroke: '#111827', strokeWidth: 0.5, dash: 'solid', fill: 'none', fillOpacity: 1, fontSize: 12, textColor: '#111827' };

  let nextId = 1;
  DT.newId = function () { return 's' + nextId++; };
  DT.syncIds = function () {
    for (const s of DT.doc.shapes) {
      const n = parseInt(String(s.id).slice(1), 10);
      if (n >= nextId) nextId = n + 1;
    }
  };
  DT.byId = function (id) { return DT.doc.shapes.find(function (s) { return s.id === id; }); };
  DT.selected = function () { return DT.doc.shapes.filter(function (s) { return DT.sel.has(s.id); }); };
  DT.clone = function (o) { return JSON.parse(JSON.stringify(o)); };

  DT.refresh = function () {
    if (DT.requestRender) DT.requestRender();
    if (DT.ui) DT.ui.refresh();
  };

  // ---------- undo history (snapshots of everything except the background) ----------
  const hist = { stack: [], idx: -1 };
  function snap() {
    return JSON.stringify({ shapes: DT.doc.shapes, mmPerUnit: DT.doc.mmPerUnit, unit: DT.doc.unit });
  }
  // Call after every finished change. Records an undo step and redraws.
  DT.commit = function () {
    const s = snap();
    if (hist.stack[hist.idx] !== s) {
      hist.stack.length = hist.idx + 1;
      hist.stack.push(s);
      if (hist.stack.length > 200) hist.stack.shift();
      hist.idx = hist.stack.length - 1;
      DT.dirty = true;
    }
    DT.refresh();
  };
  DT.resetHistory = function () {
    hist.stack = [snap()];
    hist.idx = 0;
    DT.dirty = false;
  };
  function restore(s) {
    Object.assign(DT.doc, JSON.parse(s));
    DT.sel = new Set(Array.from(DT.sel).filter(function (id) { return DT.byId(id); }));
    DT.dirty = true;
    DT.refresh();
  }
  DT.canUndo = function () { return hist.idx > 0; };
  DT.canRedo = function () { return hist.idx < hist.stack.length - 1; };
  DT.undo = function () { if (DT.canUndo()) restore(hist.stack[--hist.idx]); };
  DT.redo = function () { if (DT.canRedo()) restore(hist.stack[++hist.idx]); };
  DT.resetHistory();

  // ---------- geometry ----------
  DT.rot = function (x, y, deg) {
    const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    return { x: x * c - y * s, y: x * s + y * c };
  };
  // world point -> shape-local point (origin at shape centre, unrotated)
  DT.toLocal = function (s, p) { return DT.rot(p.x - s.x, p.y - s.y, -(s.rot || 0)); };
  DT.toWorld = function (s, l) {
    const r = DT.rot(l.x, l.y, s.rot || 0);
    return { x: s.x + r.x, y: s.y + r.y };
  };

  const mctx = document.createElement('canvas').getContext('2d');
  DT.FONT = 'Arial, sans-serif';
  DT.fontMm = function (s) { return (s.fontSize || 12) * DT.PT_MM; };
  DT.textLines = function (s) { return String(s.text || '').split('\n'); };
  // size of the bare text lines
  DT.textExtent = function (s) {
    const f = DT.fontMm(s);
    mctx.font = '100px ' + DT.FONT;
    let w = 0;
    const lines = DT.textLines(s);
    for (const l of lines) w = Math.max(w, mctx.measureText(l).width);
    return { w: Math.max((w * f) / 100, f * 0.5), h: lines.length * f * 1.25 };
  };
  // size of a text block: the text plus a small margin for its background and border
  DT.measureText = function (s) {
    const t = DT.textExtent(s), pad = DT.fontMm(s) * 0.3;
    return { w: t.w + 2 * pad, h: t.h + 2 * pad };
  };
  DT.textColorOf = function (s) { return s.textColor || (s.stroke && s.stroke !== 'none' ? s.stroke : '#111827'); };

  // Brings shapes from older files up to date. Before text had its own colour,
  // text blocks used "stroke" as the text colour and had no border or background.
  DT.migrate = function (doc) {
    for (const s of doc.shapes) {
      if (s.type === 'text' && !s.textColor) {
        s.textColor = s.stroke && s.stroke !== 'none' ? s.stroke : '#111827';
        s.stroke = 'none'; s.fill = 'none'; s.fillOpacity = 1; s.strokeWidth = 0.5; s.dash = 'solid';
      } else if (s.type === 'box' && !s.textColor) {
        s.textColor = DT.textColorOf(s);
      }
    }
  };
  DT.size = function (s) {
    if (s.type === 'text') return DT.measureText(s);
    return { w: s.w, h: s.h };
  };

  // outline of a box or text shape in local coordinates
  DT.localPoly = function (s) {
    const z = DT.size(s), w = z.w / 2, h = z.h / 2;
    if (s.type === 'box' && s.kind === 'ellipse') {
      const pts = [];
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * Math.PI * 2;
        pts.push({ x: Math.cos(a) * w, y: Math.sin(a) * h });
      }
      return pts;
    }
    if (s.type === 'box' && s.kind === 'triangle') return [{ x: 0, y: -h }, { x: w, y: h }, { x: -w, y: h }];
    if (s.type === 'box' && s.kind === 'diamond') return [{ x: 0, y: -h }, { x: w, y: 0 }, { x: 0, y: h }, { x: -w, y: 0 }];
    return [{ x: -w, y: -h }, { x: w, y: -h }, { x: w, y: h }, { x: -w, y: h }];
  };
  // the four corners of the (rotated) bounding frame in world coordinates
  DT.frame = function (s) {
    const z = DT.size(s), w = z.w / 2, h = z.h / 2;
    return [{ x: -w, y: -h }, { x: w, y: -h }, { x: w, y: h }, { x: -w, y: h }].map(function (p) { return DT.toWorld(s, p); });
  };
  // axis-aligned bounding box in world coordinates
  DT.aabb = function (s) {
    const pts = s.type === 'line' ? [{ x: s.x1, y: s.y1 }, { x: s.x2, y: s.y2 }] : DT.frame(s);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of pts) {
      x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y);
      x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y);
    }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  };

  function distSeg(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
    let t = l2 ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2 : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
  }
  function inPoly(p, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
    }
    return inside;
  }
  // Is world point p on shape s? tol is the click tolerance in world units.
  // Unfilled shapes without a label can only be clicked on their outline.
  DT.hit = function (s, p, tol) {
    const sw = (s.strokeWidth || 0) / 2;
    if (s.type === 'line') return distSeg(p, { x: s.x1, y: s.y1 }, { x: s.x2, y: s.y2 }) <= tol + sw;
    const l = DT.toLocal(s, p), poly = DT.localPoly(s);
    if (s.type === 'text') {
      const z = DT.size(s);
      return Math.abs(l.x) <= z.w / 2 + tol && Math.abs(l.y) <= z.h / 2 + tol;
    }
    let edge = Infinity;
    for (let i = 0; i < poly.length; i++) edge = Math.min(edge, distSeg(l, poly[i], poly[(i + 1) % poly.length]));
    if (edge <= tol + sw) return true;
    return (s.fill !== 'none' || !!s.text) && inPoly(l, poly);
  };

  // ---------- real-world units ----------
  function trim(n, d) { return String(parseFloat(n.toFixed(d))); }
  // world length -> text in the document unit, e.g. "12.5 m"
  DT.fmt = function (worldLen, withUnit) {
    const u = DT.doc.unit, v = (worldLen * DT.doc.mmPerUnit) / DT.UNITS[u];
    const t = trim(v, u === 'm' ? 3 : u === 'cm' ? 2 : 1);
    return withUnit === false ? t : t + ' ' + u;
  };
  DT.parseNum = function (str) { return parseFloat(String(str).replace(',', '.').trim()); };
  // text typed by the user -> world length. Accepts "12,5" and an optional unit ("3.2 m").
  DT.parseLen = function (str) {
    const m = String(str).trim().toLowerCase().match(/^(-?[\d.,]+)\s*(mm|cm|m)?$/);
    if (!m) return NaN;
    const v = DT.parseNum(m[1]);
    return (v * DT.UNITS[m[2] || DT.doc.unit]) / DT.doc.mmPerUnit;
  };

  // union of everything that is drawn, in world coordinates (null if empty)
  DT.contentBounds = function (shapes, includeBg) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const add = function (b, pad) {
      x0 = Math.min(x0, b.x - pad); y0 = Math.min(y0, b.y - pad);
      x1 = Math.max(x1, b.x + b.w + pad); y1 = Math.max(y1, b.y + b.h + pad);
    };
    for (const s of shapes) add(DT.aabb(s), 5 + (s.strokeWidth || 0));
    const bg = DT.doc.background;
    if (includeBg && bg) add({ x: 0, y: 0, w: bg.w, h: bg.h }, 0);
    if (x0 === Infinity) return null;
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  };
})();
