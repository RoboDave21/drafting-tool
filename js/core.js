'use strict';
/*
 * core.js - shared state, document model, tool memories, palettes, tool choices, undo history, DT.migrate. Text and
 * units: core-text.js; geometry: core-geom.js; free shapes and polylines: core-poly.js (round 96).
 * Everything hangs off the global object DT. See docs/code.md for the data model.
 *
 * Coordinates: one "world unit" is one millimetre ON PAPER. doc.mmPerUnit says how
 * many real millimetres one paper millimetre stands for (100 means scale 1:100).
 */
(function () {
  const DT = (window.DT = {});

  DT.PT_MM = 25.4 / 72; // one typographic point in mm
  // Text height as in CAD (ISO 3098): the height of a capital letter, in mm on paper. A capital
  // of Arial (and of the PDF's Helvetica) is 0.716 of the font size. Round 67: the drawing's font is Arimo (Arial's widths),
  // whose capitals are 0.688 of the font size; the font size is kept (so every text keeps its width and place), see docs.
  DT.CAP = 0.716;
  DT.KINDS = ['rect', 'round', 'ellipse', 'triangle', 'rtriangle', 'diamond', 'pentagon', 'hexagon', 'octagon', 'cloud'];
  // Box forms that are a polygon fitted to the width and height (round 34: right-angled triangle, pentagon, hexagon with flat
  // top and bottom, octagon), their corners in DT.localPoly. RATIO: width / height with all sides equal (Shift while drawing).
  DT.POLY_KINDS = new Set(['triangle', 'rtriangle', 'diamond', 'pentagon', 'hexagon', 'octagon']);
  // the two buttons of the left toolbar that hold several forms (round 34): the form a button shows is the one chosen last
  DT.SHAPE_GROUPS = { rect: ['rect', 'round'], poly: ['triangle', 'rtriangle', 'diamond', 'pentagon', 'hexagon', 'octagon'] };
  // revision cloud (round 18): size of its bumps in mm on paper, like a line width (small, medium, large)
  DT.BUMPS = [3, 6, 10];
  DT.BUMP = 6;
  // shadow (round 18): distance (soft, hard) or size (glow) in mm on paper: small, medium, large
  DT.SHADOW_DISTS = [0.5, 1, 2];
  // the standard shadow: what a shadow switched on from none gets (round 21b), and what one without stored values is drawn with
  DT.SHADOW_DIST = 1;
  DT.SHADOW_COLOR = '#111827';
  DT.UNITS = { mm: 1, cm: 10, m: 1000 };

  // Round 75: Auto text is 1.4 m high (the capital) and an Auto line 0.2 m wide IN THE PLANT. Round 89 (his wish): he sets
  // these sizes himself in the scale dialog ("Auto sizes in the plant"); they belong to the drawing (doc.autoText,
  // doc.autoLine in real mm; missing = 1400 / 200, so every drawing from rounds 75 to 88 keeps its look), and the sizes
  // given there with OK become the standard on this PC (localStorage dt.autoSizes) that every NEW drawing starts with.
  DT.AUTO_TEXT = 1400; // real mm, the standard out of the box
  DT.AUTO_LINE = 200;
  DT.AUTO_TEXT_LIM = [10, 20000]; // real mm: what the dialog's fields take (0.01 to 20 m)
  DT.AUTO_LINE_LIM = [10, 5000]; // 0.01 to 5 m
  const AUTO_KEY = 'dt.autoSizes';
  const inLim = function (v, l, def) { return typeof v === 'number' && isFinite(v) && v >= l[0] && v <= l[1] ? v : def; };
  // the standard on this PC: { text, line } in real mm
  DT.autoStandard = function () {
    let o = null;
    try { o = JSON.parse(localStorage.getItem(AUTO_KEY) || 'null'); } catch (e) { /* storage not available or broken */ }
    o = o && typeof o === 'object' ? o : {};
    return { text: inLim(o.text, DT.AUTO_TEXT_LIM, DT.AUTO_TEXT), line: inLim(o.line, DT.AUTO_LINE_LIM, DT.AUTO_LINE) };
  };
  DT.setAutoStandard = function (text, line) {
    try { localStorage.setItem(AUTO_KEY, JSON.stringify({ text: text, line: line })); } catch (e) { /* storage not available */ }
  };

  // fresh: a new, empty drawing (a new tab, the drawing open at the start): it takes the Auto sizes standard on this PC;
  // without it (the base a file is opened onto) the sizes of a drawing that has none, 1.4 m / 0.2 m
  DT.newDoc = function (fresh) {
    // grid.size is the grid spacing in real millimetres; images holds the data of the pictures
    // (see picture.js) and plans the files of the plans (plan.js), each stored once and referenced
    // by the picture and plan shapes; origin is the zero point of the X and Y coordinates in world units;
    // xlines are the construction lines (round 19), endless helper lines that are never exported
    const a = fresh ? DT.autoStandard() : { text: DT.AUTO_TEXT, line: DT.AUTO_LINE };
    return { app: 'drafting-tool', version: 7, mmPerUnit: 100, autoText: a.text, autoLine: a.line, unit: 'm', shapes: [], grid: { show: false, size: 1000 }, images: {}, plans: {}, origin: { x: 0, y: 0 }, xlines: [] };
  };

  DT.doc = DT.newDoc(true);
  DT.fileName = 'Untitled';
  DT.fileHandle = null;
  DT.filePath = null; // the desktop app: where the drawing's file is (io.js saves there by its path); the browser: always null
  DT.dirty = false;
  DT.view = { zoom: 3, ox: 0, oy: 0 }; // screen px = world * zoom + offset
  DT.sel = new Set(); // ids of selected shapes
  DT.xsel = null; // id of the selected construction line (never together with shapes)
  DT.tool = 'select';
  DT.editingId = null; // shape whose text is being edited
  DT.cropId = null; // picture being cropped
  DT.draft = null; // shape being drawn
  DT.overlay = {}; // temporary screen decorations (marquee, calibration line, size label)

  // Style used for the next shape that is drawn. Round 33 (his report: a shadow set for a circle came on his next pipe):
  // every drawing tool remembers its own style; the text height was shared by all tools from round 33c to 88 (round 89,
  // his wish: per tool too, so a conveyor label's size is not changed by a text block's; the line width per tool since 33c).
  // Circle and oval are one tool (one memory). A dimension's fill is the background behind its text (it used to be
  // the separate dimFill). DT.style is the memory of the tool in use, or of the drawing tool used last while a tool
  // that draws nothing (Select, Edit points, Move view …) is active.
  // Round 33b (his answer: "each tool should remember them"): the memories and the drawing tool used last are kept.
  // Round 61 (his report: a rectangle in a new drawing got the fill of an earlier drawing): they are
  // kept PER DRAWING, inside the drawing (DT.doc.toolStyles = { version, shared: {} (the text height until round 88), tools: { <tool>: { <key>: value } },
  // last: <tool> }), so they are saved in the .dtool file, kept in the crash backup and swapped with the drawing when
  // another tab is shown. They are no longer kept in the browser for all drawings (localStorage dt.styles of rounds 33b to
  // 60, removed once at the start). A new drawing starts with the defaults below, and so does a drawing saved before round 61
  // (none stored). When a drawing is opened (DT.migrate) its stored values are laid over the defaults, key by key, so keys
  // added later get their default and a stored value of the wrong kind (or broken data) simply gives the default.
  // A memory changed by him (the style bar or a hover panel with nothing selected, Reset styles) marks the drawing as not
  // saved, like the grid (it is part of the file); choosing a tool (the drawing tool used last) does not. Memories are
  // never an undo step (the history holds only the objects, the scale and the zero point).
  // Round 34: the forms of one toolbar button share one memory, like Circle and Oval: Rectangle and Rounded rectangle the
  // rectangle's, the polygons (triangle, right-angled triangle, diamond, pentagon, hexagon, octagon) the triangle's.
  DT.STYLE_TOOLS = ['rect', 'ellipse', 'triangle', 'cloud', 'line', 'pline', 'pipe', 'conv', 'arrow', 'arc', 'free', 'text', 'dim', 'call']; // conv: round 50; call: round 64 (callouts)
  const STYLE_SHARE = { round: 'rect', rtriangle: 'triangle', diamond: 'triangle', pentagon: 'triangle', hexagon: 'triangle', octagon: 'triangle' };
  DT.styleMemoryOf = function (t) { return STYLE_SHARE[t] || t; };
  // Round 58 (his reference plan, A0 at 1:400: labels 1.5 mm, dimensions 1.3 mm, hairlines): new text starts at 1.4 mm and
  // new lines at 0.25 mm (were 3.5 mm and 0.5 mm). Sizes stay in mm on paper. Objects without a stored value are still drawn
  // with the old values (DT.fontMm 3.5, tools-style-keys.js DRAWN), so older drawings look the same.
  // Round 75: these stay the fixed sizes of a drawing from before; a new drawing starts with Auto (below).
  DT.TEXT_H = 1.4;
  DT.LINE_W = 0.25;
  // Round 75 (his finding of 2026-11-07: the sizes he likes are constant in the plant, not on paper): Auto text is 1.4 m
  // high (the capital) and an Auto line 0.2 m wide IN THE PLANT (round 89: the drawing's own sizes, doc.autoText /
  // doc.autoLine, set in the scale dialog); on paper that is divided by the drawing scale: at 1:400 3.5 mm and 0.5 mm, at
  // 1:150 9.33 mm and 1.33 mm, at 1:100 14 mm and 2 mm. (Rounds 75 to 88 had an annotation scale of its own, the scale
  // dialog's "Annotations as at"; round 89 removed it, his decision: Auto follows the drawing scale.) An object with textAuto /
  // autoW keeps the flag AND the size it gives now (textH / strokeWidth, mm on paper), so an older version of the app, the
  // PNG and the PDF draw the right size; DT.syncAuto puts the size right after every change (DT.commit, opening a file, a
  // new object). Pipes and conveyors keep their own Auto width, which follows their real size (pipe.js, conveyor.js).
  DT.autoTextReal = function (d) { d = d || DT.doc; return inLim(d.autoText, DT.AUTO_TEXT_LIM, DT.AUTO_TEXT); };
  DT.autoLineReal = function (d) { d = d || DT.doc; return inLim(d.autoLine, DT.AUTO_LINE_LIM, DT.AUTO_LINE); };
  DT.autoTextH = function (d) { d = d || DT.doc; return Math.min(150, Math.max(0.3, DT.autoTextReal(d) / (d.mmPerUnit || 1))); }; // within the text field's limits
  DT.autoLineW = function (d) { d = d || DT.doc; return Math.min(20, Math.max(0.05, DT.autoLineReal(d) / (d.mmPerUnit || 1))); }; // within the width field's limits
  const AUTO_W = { box: 1, text: 1, line: 1, dim: 1, free: 1, path: 1, poly: 1, call: 1 }; // pipes and conveyors: their own rule
  const AUTO_T = { box: 1, text: 1, dim: 1, poly: 1, conv: 1, call: 1 }; // the labels of shapes, pipes and conveyors too
  DT.syncAuto = function (s, d) {
    if (s.autoW) {
      if (s.pipe) DT.pipeSyncW(s); else if (s.type === 'conv') DT.convSyncW(s);
      else if (AUTO_W[s.type]) { const w = DT.autoLineW(d); if (s.strokeWidth !== w) s.strokeWidth = w; }
    }
    if (s.textAuto && AUTO_T[s.type]) { const h = DT.autoTextH(d); if (s.textH !== h) s.textH = h; }
    return s;
  };
  DT.syncAutoAll = function (d) {
    d = d || DT.doc;
    for (const s of d.shapes) if (s.autoW || s.textAuto) DT.syncAuto(s, d);
  };
  // the Auto flags of the style st on a new object s that has the size (its maker gave it strokeWidth / textH)
  DT.autoFromStyle = function (s, st) {
    if (st.autoW && s.strokeWidth != null && (AUTO_W[s.type] || s.type === 'conv')) s.autoW = true;
    if (st.textAuto && s.textH != null && AUTO_T[s.type]) s.textAuto = true;
    return DT.syncAuto(s);
  };
  // textH per tool: round 89 (shared by all tools from round 33c to 88)
  function defaultStyle(t) {
    return { stroke: '#111827', strokeOpacity: 1, strokeWidth: DT.LINE_W, textH: DT.TEXT_H, dash: 'solid', fill: 'none', fillOpacity: 1, textColor: '#111827', bold: false, italic: false, underline: false, align: '', valign: '', smooth: t === 'free' ? 2 : 5, decimals: null, // strokeOpacity: round 54 (line opacity)
      bump: DT.BUMP, shadow: '', shadowColor: DT.SHADOW_COLOR, shadowDist: DT.SHADOW_DIST, arrowType: 'filled', arrowStart: false, arrowEnd: t === 'arrow',
      autoW: true, textAuto: true, // round 43: pipes start with the Auto line width (round 50: conveyors too); round 75: every tool, and Auto text
      hatch: '', hatchAngle: 0, hatchScale: 1, hatchColor: '', hatchOpacity: 1, hatchWidth: 0.05, hatchAuto: true }; // round 53, 53b, 53d (hatch.js DT.HATCH_STD)
  }
  // round 132 (his wish): a new freehand line smooths at 2 (was 5); a drawing keeps the smoothing it was saved with, one saved
  // without it (or without tool styles) opens with 2; only the freehand tool uses smooth
  const STYLE_VERSION = 3; // of DT.doc.toolStyles (round 61; 2 = round 75, Auto text and widths; 3 = round 89, the text height per tool)
  // the memories of a new drawing: every tool's defaults
  DT.newToolStyles = function () {
    const tools = {};
    for (const t of DT.STYLE_TOOLS) tools[t] = defaultStyle(t);
    return { version: STYLE_VERSION, shared: {}, tools: tools, last: 'rect' };
  };
  // a stored value if it is of the same kind as the default (decimals: Auto = null or a number)
  function storedOr(def, v) {
    if (typeof v === 'number' && !isFinite(v)) return def;
    if (def === null) return v === null || typeof v === 'number' ? v : def;
    return typeof v === typeof def ? v : def;
  }
  const isObj = function (o) { return !!o && typeof o === 'object' && !Array.isArray(o); };
  // the memories stored in a drawing (from a file, a backup or another window) laid over the defaults; none: the defaults
  DT.cleanToolStyles = function (o) {
    const m = DT.newToolStyles();
    if (!isObj(o) || !(o.version >= 2)) { // round 75: a drawing from before keeps drawing in mm on paper (Auto off; pipes and conveyors as stored)
      for (const t of DT.STYLE_TOOLS) { m.tools[t].textAuto = false; if (t !== 'pipe' && t !== 'conv') m.tools[t].autoW = false; }
    }
    if (!isObj(o)) return m;
    // round 89: the text height shared by all tools (rounds 33c to 88) becomes every tool's own
    const sh = isObj(o.shared) ? o.shared : {};
    if (!(o.version >= 3) && typeof sh.textH === 'number' && sh.textH > 0 && isFinite(sh.textH)) for (const t of DT.STYLE_TOOLS) m.tools[t].textH = sh.textH;
    const tl = isObj(o.tools) ? o.tools : {};
    for (const t of DT.STYLE_TOOLS) {
      const s = tl[t];
      if (!isObj(s)) continue;
      for (const k in m.tools[t]) {
        if (!Object.prototype.hasOwnProperty.call(s, k) || (k === 'strokeWidth' || k === 'textH') && !(s[k] > 0) || k === 'strokeOpacity' && !(s[k] >= 0.1 && s[k] <= 1)) continue; // a width must be > 0, an opacity 10 to 100 % (round 54)
        m.tools[t][k] = storedOr(m.tools[t][k], s[k]);
      }
    }
    if (DT.STYLE_TOOLS.indexOf(DT.styleMemoryOf(o.last)) >= 0) m.last = DT.styleMemoryOf(o.last);
    return m;
  };
  // the memories of the open drawing (made when first needed, so every drawing has them)
  function mem() {
    const d = DT.doc, m = d.toolStyles;
    if (!m || !isObj(m.tools)) d.toolStyles = DT.newToolStyles();
    return d.toolStyles;
  }
  // every key of a tool's memory is an accessor over the open drawing's memories
  function prop(m, k, read) {
    Object.defineProperty(m, k, { enumerable: true, get: function () { return read()[k]; },
      set: function (v) { const o = read(); if (o[k] !== v) { o[k] = v; DT.dirty = true; } } });
  }
  const toolStyles = {};
  for (const t of DT.STYLE_TOOLS) {
    const m = {};
    const own = function () { const all = mem().tools; return all[t] || (all[t] = defaultStyle(t)); };
    for (const k in defaultStyle(t)) prop(m, k, own);
    toolStyles[t] = m;
  }
  // round 61: the memory of rounds 33b to 60, one for all drawings in this browser, is dropped
  try { localStorage.removeItem('dt.styles'); } catch (e) { /* storage not available */ }
  // the drawing tool used last (tools.js setTool), kept with the memories of the drawing; choosing a tool is no change
  Object.defineProperty(DT, 'lastStyleTool', { enumerable: true, get: function () { return mem().last; },
    set: function (t) { mem().last = t; } });
  // true while every tool and the text height of this drawing are as in a new drawing
  DT.stylesAreDefault = function () {
    const m = mem(), d = DT.newToolStyles();
    return DT.STYLE_TOOLS.every(function (t) { return JSON.stringify(m.tools[t]) === JSON.stringify(d.tools[t]); });
  };
  // Reset styles of all tools (round 33b, right-click on the empty drawing): every memory of this drawing back to the defaults
  DT.resetToolStyles = function () {
    for (const t of DT.STYLE_TOOLS) { const d = defaultStyle(t); for (const k in d) toolStyles[t][k] = d[k]; }
  };
  DT.toolStyle = function (t) { return toolStyles[DT.styleMemoryOf(t)] || toolStyles[DT.lastStyleTool]; };
  // the memory the style bar shows and changes while nothing is selected
  DT.styleTool = function () { const m = DT.styleMemoryOf(DT.tool); return toolStyles[m] ? m : DT.lastStyleTool; };
  Object.defineProperty(DT, 'style', { enumerable: true, get: function () { return toolStyles[DT.styleTool()]; } });

  // Round 62 (agreed with him, the same rule as the tool styles of round 61): the colour palettes are kept PER DRAWING.
  // The standard palettes below are fixed (his hex codes of round 25b, made in OKLCH; ui.js PALETTES names the rows);
  // every new drawing starts with them, and so does a drawing saved before round 62 (none stored). `Edit colour…` and the
  // own colour (the square before the colour wheel) change the open drawing's only: DT.doc.palettes = { version,
  // shape: { places: [12 × '#rrggbb'], own: '#rrggbb' }, text: { … } }, saved in the .dtool, kept in the crash backup and
  // swapped with the drawing when another tab is shown. A change marks the drawing unsaved, never an undo step. Drawn
  // objects keep their colours. The palettes kept on the PC until round 61 (localStorage dt.palette, dt.paletteText,
  // dt.custom, dt.customText) are no longer read and are removed at the start (so once). The colour picker's recent
  // colours and its Hex / RGB / OKLCH choice stay on the PC (colorpick.js).
  DT.PALETTE_STD = {
    shape: ['#111827', '#6b7280', '#ffffff', '#e32824', '#e47000', '#e3c300', '#33a340', '#00a7c2', '#3571e7', '#9554db', '#d64b98', '#844f27'],
    text: ['#111827', '#6b7280', '#ffffff', '#d01d21', '#c85d00', '#ad8604', '#248430', '#008197', '#245fd4', '#8643ca', '#c43086', '#774826']
  };
  DT.OWN_STD = '#0ea5e9'; // the own colour of a new drawing (as before)
  const PALETTE_VERSION = 1; // of DT.doc.palettes (round 62)
  const isHex = function (c) { return typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c); };
  DT.newPalettes = function () {
    const m = { version: PALETTE_VERSION };
    for (const id in DT.PALETTE_STD) m[id] = { places: DT.PALETTE_STD[id].slice(), own: DT.OWN_STD };
    return m;
  };
  // the palettes stored in a drawing (from a file, a backup or another window) laid over the standard, place by place
  DT.cleanPalettes = function (o) {
    const m = DT.newPalettes();
    if (!isObj(o)) return m;
    for (const id in DT.PALETTE_STD) {
      const p = isObj(o[id]) ? o[id] : {}, pl = Array.isArray(p.places) ? p.places : [];
      m[id].places = m[id].places.map(function (c, i) { return isHex(pl[i]) ? pl[i].toLowerCase() : c; });
      if (isHex(p.own)) m[id].own = p.own.toLowerCase();
    }
    return m;
  };
  // the palettes of the open drawing (made when first needed, so every drawing has them)
  DT.palettes = function () {
    const d = DT.doc, m = d.palettes;
    if (!isObj(m) || !isObj(m.shape) || !isObj(m.text) || !Array.isArray(m.shape.places) || !Array.isArray(m.text.places)) d.palettes = DT.newPalettes();
    return d.palettes;
  };
  try { ['dt.palette', 'dt.paletteText', 'dt.custom', 'dt.customText'].forEach(function (k) { localStorage.removeItem(k); }); } catch (e) { /* storage not available */ }

  // Round 77 (his decision of 2026-11-07, "In the drawing"; the rule for every tool from now on: everything a tool remembers
  // lives in the drawing, the PC keeps preferences only, architecture.md): the tool choices that are not a style are kept
  // PER DRAWING, like the tool styles (round 61) and the palettes (round 62): DT.doc.toolChoices, saved in the .dtool, kept
  // in the crash backup, swapped with the tab; a new drawing and a drawing saved before round 77 start with the standard
  // below. A change marks the drawing unsaved (never an undo step); two kinds of entry change quietly: the form a toolbar
  // button shows (`shapes`, set by choosing a tool: choosing a tool changes nothing, as in round 61) and the colours
  // remembered from what is shown (`hatchColor`, `tint`). Until round 76 they were kept on the PC (localStorage dt.pipe,
  // dt.conv, dt.callout, dt.ellipse, dt.xkind, dt.offset, dt.shapeGroups, dt.cropMode, dt.lastHatchColor, dt.lastTint);
  // those keys are removed at the start (so once) and not carried into any drawing (agreed: start clean).
  const CHOICE_VERSION = 1; // of DT.doc.toolChoices (round 77)
  DT.newToolChoices = function () {
    return { version: CHOICE_VERSION,
      pipe: { dn: 'DN250', bend: '3D', label: false }, // the next pipe (pipe.js; the sizes come from the PC's pipe table)
      conv: { kind: 'belt', view: 'plan', belt: 800, screw: 400, arrows: 'one', motor: 'start', label: true, h: {} }, // the next conveyor (h: a side height per type typed with nothing selected; a new drawing: the motor at the start, round 101)
      call: { kind: 'circle', circleHead: 'dot', lineHead: 'dot' }, // the next callout (callout.js); round 135: the end the number in a circle and the number on a line remember (the note's: its tool style)
      ellipse: 'circle', // Circle or Oval (tools.js)
      xline: 'line', // the construction line kind: 'line' or 'cross' (tools.js)
      helper: 'xline', // round 84: the helper the Helpers button shows: 'xline' or 'snappt' (ui-panels.js)
      crop: 'rect', // the crop form: 'rect' or 'free' (picedit.js)
      shapes: { rect: 'rect', poly: 'triangle' }, // the form the Rectangle and polygon buttons show (ui-panels.js)
      offset: 0, // Offset's last distance, real mm (0 = none yet; trim.js)
      hatchColor: '', // the hatch's last own colour (ui-bars.js)
      tint: '' }; // a picture's or plan's last line colour (ui-pictures.js)
  };
  const oneOf = function (v, list, def) { return list.indexOf(v) >= 0 ? v : def; };
  const posNum = function (v, def, max) { return typeof v === 'number' && isFinite(v) && v > 0 && v <= max ? v : def; };
  const hexOr = function (v) { return isHex(v) ? v.toLowerCase() : ''; };
  // the choices stored in a drawing (a file, a backup, another window) laid over the standard, entry by entry
  DT.cleanToolChoices = function (o) {
    const m = DT.newToolChoices();
    if (!isObj(o)) { m.conv.motor = 'end'; return m; } // a drawing saved before round 77: the motor where it was (round 101)
    const p = isObj(o.pipe) ? o.pipe : {}, c = isObj(o.conv) ? o.conv : {}, sh = isObj(o.shapes) ? o.shapes : {};
    if (typeof p.dn === 'string' && p.dn.trim()) m.pipe.dn = DT.fixDia ? DT.fixDia(p.dn) : p.dn;
    if (typeof p.bend === 'string' && p.bend.trim()) m.pipe.bend = p.bend;
    if (typeof p.label === 'boolean') m.pipe.label = p.label;
    m.conv.kind = oneOf(c.kind, ['belt', 'screw'], 'belt');
    m.conv.view = oneOf(c.view, ['plan', 'side'], 'plan');
    m.conv.belt = posNum(c.belt, 800, 5000); m.conv.screw = posNum(c.screw, 400, 5000);
    m.conv.arrows = oneOf(c.arrows, ['off', 'one', 'rev', 'both'], 'one');
    m.conv.motor = oneOf(c.motor, ['start', 'end'], 'end'); // none stored: at the end, as before round 101
    if (typeof c.label === 'boolean') m.conv.label = c.label;
    if (isObj(c.h)) for (const k of ['belt', 'screw']) { const v = posNum(c.h[k], 0, 5000); if (v) m.conv.h[k] = v; }
    m.call.kind = oneOf(isObj(o.call) ? o.call.kind : '', ['circle', 'line', 'note', 'hsec', 'htop'], 'circle'); // round 114: the height marks
    for (const k of ['circleHead', 'lineHead']) m.call[k] = oneOf(isObj(o.call) ? o.call[k] : '', ['dot', 'filled', 'open'], 'dot'); // round 135
    m.ellipse = oneOf(o.ellipse, ['circle', 'oval'], 'circle');
    m.xline = oneOf(o.xline, ['line', 'cross'], 'line');
    m.helper = oneOf(o.helper, ['xline', 'snappt'], 'xline');
    m.crop = oneOf(o.crop, ['rect', 'free'], 'rect');
    for (const id in m.shapes) m.shapes[id] = oneOf(sh[id], DT.SHAPE_GROUPS[id], m.shapes[id]);
    m.offset = posNum(o.offset, 0, 1e9);
    m.hatchColor = hexOr(o.hatchColor);
    m.tint = hexOr(o.tint);
    return m;
  };
  // the choices of the open drawing (made when first needed, so every drawing has them)
  DT.toolChoices = function () {
    const d = DT.doc, m = d.toolChoices;
    if (!isObj(m) || !isObj(m.pipe) || !isObj(m.conv) || !isObj(m.call) || !isObj(m.shapes)) d.toolChoices = DT.newToolChoices();
    return d.toolChoices;
  };
  // DT.pipeStyle, DT.convStyle, DT.callStyle: accessor objects over the open drawing's choices (a change of a value marks
  // the drawing unsaved, prop() above), so pipe.js, conveyor.js, callout.js and the panels keep reading them as before
  for (const part of [['pipeStyle', 'pipe'], ['convStyle', 'conv'], ['callStyle', 'call']]) {
    const m = {}, read = function () { return DT.toolChoices()[part[1]]; };
    for (const k in DT.newToolChoices()[part[1]]) prop(m, k, read);
    Object.defineProperty(DT, part[0], { enumerable: true, value: m });
  }
  // a single choice: DT.choice('xline'); DT.setChoice('xline', 'cross') marks the drawing unsaved when it changed,
  // DT.setChoice(k, v, true) quietly (the button forms, the colours remembered from what is shown)
  DT.choice = function (k) { return DT.toolChoices()[k]; };
  DT.setChoice = function (k, v, quiet) {
    const m = DT.toolChoices();
    if (m[k] === v) return;
    m[k] = v;
    if (!quiet) DT.dirty = true;
  };
  try { ['dt.pipe', 'dt.conv', 'dt.callout', 'dt.ellipse', 'dt.xkind', 'dt.offset', 'dt.shapeGroups', 'dt.cropMode', 'dt.lastHatchColor', 'dt.lastTint'].forEach(function (k) { localStorage.removeItem(k); }); } catch (e) { /* storage not available */ }

  let nextId = 1;
  DT.newId = function () { return 's' + nextId++; };
  DT.syncIds = function () {
    for (const s of DT.doc.shapes.concat(DT.doc.xlines || [])) {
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

  // ---------- undo history (snapshots of everything except the files of plans and pictures) ----------
  // Each open drawing (tab, tabs.js) has its own history object; DT.setHistory switches to it.
  let hist = { stack: [], idx: -1 };
  DT.newHistory = function () { return { stack: [], idx: -1 }; };
  DT.getHistory = function () { return hist; };
  DT.setHistory = function (h) { hist = h; };
  function snap() {
    return JSON.stringify({ shapes: DT.doc.shapes, mmPerUnit: DT.doc.mmPerUnit, autoText: DT.autoTextReal(), autoLine: DT.autoLineReal(), unit: DT.doc.unit, origin: DT.doc.origin || { x: 0, y: 0 }, xlines: DT.doc.xlines || [] });
  }
  // Call after every finished change. Records an undo step and redraws.
  DT.commit = function () {
    if (DT.plansFirst) DT.plansFirst();
    DT.syncAutoAll(); // round 75: Auto text and widths follow the scale (round 89: and the drawing's Auto sizes)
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
    if (DT.xsel && !DT.xlineById(DT.xsel)) DT.xsel = null;
    if (DT.afterRestore) DT.afterRestore(); // Edit points: the points may have changed (tools.js)
    DT.dirty = true;
    DT.refresh();
  }
  DT.canUndo = function () { return hist.idx > 0; };
  DT.canRedo = function () { return hist.idx < hist.stack.length - 1; };
  DT.undo = function () { if (DT.canUndo()) restore(hist.stack[--hist.idx]); };
  DT.redo = function () { if (DT.canRedo()) restore(hist.stack[++hist.idx]); };
  DT.resetHistory();

  // Brings shapes from older files (and from the clipboard of an older version) up to date.
  // Before text had its own colour, text blocks used "stroke" as the text colour and had no border
  // or background. Before round 13 the text size was "fontSize" in points (font size, not capital
  // height); converted exactly, so the text looks the same. Before round 14 a drawing had at most one
  // "background" (PDF or picture) with its top left corner at 0,0; it becomes a locked plan there.
  DT.migrate = function (doc) {
    for (const s of doc.shapes) DT.migrateShape(s);
    const bg = doc.background;
    if (bg) {
      const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      let n = 0;
      for (const s of doc.shapes) n = Math.max(n, parseInt(String(s.id).slice(1), 10) || 0);
      doc.plans = doc.plans || {};
      doc.plans[id] = { kind: bg.kind, name: bg.name, data: bg.data, page: bg.page, w: bg.w, h: bg.h };
      const s = { id: 's' + (n + 1), type: 'plan', src: id, x: bg.w / 2, y: bg.h / 2, w: bg.w, h: bg.h, rot: 0, crop: [0, 0, 1, 1],
        opacity: bg.opacity != null ? bg.opacity : 1, lockAspect: true, locked: true };
      if (bg.colors) { s.colors = bg.colors; if (bg.bwLevel != null) s.bwLevel = bg.bwLevel; }
      doc.shapes.unshift(s);
    }
    delete doc.background;
    if (!doc.origin) doc.origin = { x: 0, y: 0 }; // before round 17: the zero point was world 0,0
    if (!Array.isArray(doc.xlines)) doc.xlines = []; // before round 19: no construction lines
    // version 3 (round 53) had the hatch scale on paper, versions 4 (53b) and 5 (53c to 75) other standard sizes, version 5 the
    // Auto width of round 53d: converted so it looks the same (DT.hatchUpgrade)
    if (!(doc.version >= 6)) for (const s of doc.shapes) DT.hatchUpgrade(s, doc.version || 3, doc.mmPerUnit);
    for (const s of doc.shapes) DT.callArrowUpgrade(s, doc.version || 3); // round 135: a number before version 7 always drew a dot
    doc.version = 7;
    // round 61: the tool memories saved in the drawing, laid over the defaults (a drawing saved before round 61 has none: the defaults)
    doc.toolStyles = DT.cleanToolStyles(doc.toolStyles);
    // round 62: the palettes saved in the drawing (a drawing saved before round 62 has none: the standard palettes)
    doc.palettes = DT.cleanPalettes(doc.palettes);
    // round 77: the tool choices saved in the drawing (a drawing saved before round 77 has none: the standard choices)
    doc.toolChoices = DT.cleanToolChoices(doc.toolChoices);
    // round 89: the drawing's Auto sizes in the plant (missing or broken = 1.4 m / 0.2 m, the sizes of rounds 75 to 88); the
    // annotation scale of rounds 75 to 88 is dropped (his decision: Auto follows the drawing scale), so in a drawing that had
    // one other than its scale the Auto objects change size here. Then the Auto sizes are put right (also: an older version
    // of the app may have changed the scale of a drawing with Auto objects)
    doc.autoText = DT.autoTextReal(doc); doc.autoLine = DT.autoLineReal(doc);
    delete doc.annoScale;
    DT.syncAutoAll(doc);
  };
  DT.migrateShape = function (s) {
    if (s.role != null && !(s.type === 'plan' && s.role === 'object')) delete s.role; // round 81: only a PDF page as an Object has a role
    if (s.text != null) s.text = DT.fixDia(s.text); // round 67: ⌀ and ∅ become Ø (see DT.fixDia)
    if (DT.isHeight && DT.isHeight(s) && s.form !== 'click' && s.form !== 'line') s.form = DT.heightForm(s); // round 122: the form it shows
    if (s.name != null) s.name = DT.fixDia(s.name);
    if (s.pipe && s.pipe.dn != null) s.pipe.dn = DT.fixDia(s.pipe.dn);
    if (s.fontSize != null || ((s.type === 'box' || s.type === 'text' || s.type === 'dim') && s.textH == null)) {
      if (s.textH == null) s.textH = (s.fontSize || 12) * DT.PT_MM * DT.CAP;
      delete s.fontSize;
    }
    if (s.type === 'text' && !s.textColor) {
      s.textColor = s.stroke && s.stroke !== 'none' ? s.stroke : '#111827';
      s.stroke = 'none'; s.fill = 'none'; s.fillOpacity = 1; s.strokeWidth = 0.5; s.dash = 'solid';
    } else if (s.type === 'box' && !s.textColor) {
      s.textColor = DT.textColorOf(s);
    } else if (s.type === 'free' && !s.raw) { // drawn before smoothing existed: keep the look
      s.raw = s.pts.map(function (p) { return [p[0], p[1]]; });
      s.sample = 0.5; s.smooth = 0;
    }
  };
})();
