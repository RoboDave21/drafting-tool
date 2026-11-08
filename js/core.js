'use strict';
/*
 * core.js - shared state, document model, undo history, geometry and unit helpers.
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
  const PENT = Math.cos(Math.PI / 10), PENT_H = 1 + Math.cos(Math.PI / 5); // regular pentagon, radius 1: half width, height
  DT.KIND_RATIO = { triangle: 2 / Math.sqrt(3), pentagon: 2 * PENT / PENT_H, hexagon: 2 / Math.sqrt(3) };
  DT.kindRatio = function (k) { return DT.KIND_RATIO[k] || 1; };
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
    return { app: 'drafting-tool', version: 6, mmPerUnit: 100, autoText: a.text, autoLine: a.line, unit: 'm', shapes: [], grid: { show: false, size: 1000 }, images: {}, plans: {}, origin: { x: 0, y: 0 }, xlines: [] };
  };

  DT.doc = DT.newDoc(true);
  DT.fileName = 'Untitled';
  DT.fileHandle = null;
  DT.filePath = null; // where a double-clicked drawing is (SetupSave.cmd), until it is saved through the save window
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
    return { stroke: '#111827', strokeOpacity: 1, strokeWidth: DT.LINE_W, textH: DT.TEXT_H, dash: 'solid', fill: 'none', fillOpacity: 1, textColor: '#111827', bold: false, italic: false, underline: false, align: '', valign: '', smooth: 5, decimals: null, // strokeOpacity: round 54 (line opacity)
      bump: DT.BUMP, shadow: '', shadowColor: DT.SHADOW_COLOR, shadowDist: DT.SHADOW_DIST, arrowType: 'filled', arrowStart: false, arrowEnd: t === 'arrow',
      autoW: true, textAuto: true, // round 43: pipes start with the Auto line width (round 50: conveyors too); round 75: every tool, and Auto text
      hatch: '', hatchAngle: 0, hatchScale: 1, hatchColor: '', hatchOpacity: 1, hatchWidth: 0.05, hatchAuto: true }; // round 53, 53b, 53d (hatch.js DT.HATCH_STD)
  }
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
      conv: { kind: 'belt', view: 'plan', belt: 800, screw: 400, arrows: 'one', motor: 'end', label: true, h: {} }, // the next conveyor (h: a side height per type typed with nothing selected)
      call: { kind: 'circle' }, // the next callout (callout.js)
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
    if (!isObj(o)) return m;
    const p = isObj(o.pipe) ? o.pipe : {}, c = isObj(o.conv) ? o.conv : {}, sh = isObj(o.shapes) ? o.shapes : {};
    if (typeof p.dn === 'string' && p.dn.trim()) m.pipe.dn = DT.fixDia ? DT.fixDia(p.dn) : p.dn;
    if (typeof p.bend === 'string' && p.bend.trim()) m.pipe.bend = p.bend;
    if (typeof p.label === 'boolean') m.pipe.label = p.label;
    m.conv.kind = oneOf(c.kind, ['belt', 'screw'], 'belt');
    m.conv.view = oneOf(c.view, ['plan', 'side'], 'plan');
    m.conv.belt = posNum(c.belt, 800, 5000); m.conv.screw = posNum(c.screw, 400, 5000);
    m.conv.arrows = oneOf(c.arrows, ['off', 'one', 'rev', 'both'], 'one');
    m.conv.motor = oneOf(c.motor, ['start', 'end'], 'end');
    if (typeof c.label === 'boolean') m.conv.label = c.label;
    if (isObj(c.h)) for (const k of ['belt', 'screw']) { const v = posNum(c.h[k], 0, 5000); if (v) m.conv.h[k] = v; }
    m.call.kind = oneOf(isObj(o.call) ? o.call.kind : '', ['circle', 'line', 'note'], 'circle');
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
  // Round 67: the drawing's font is Arimo (lib/ArimoVariable*.woff2, css/style.css), Google's free twin of Arial with the
  // same letter widths; Arial only until it has loaded (nothing is drawn before, see DT.fontsLoaded) or if it cannot load.
  DT.FONT = '"Arimo", Arial, sans-serif';
  // Loads the four looks (regular, bold, italic, bold italic) before the first frame (render.js waits for DT.fontsReady) and
  // before every export (io.js awaits it); a font the page has not used yet would else be drawn in Arial once. Works from file://.
  DT.fontsReady = false;
  DT.fontsLoaded = (function () {
    const done = function () { DT.fontsReady = true; if (DT.requestRender) DT.requestRender(); };
    if (!document.fonts || !document.fonts.load) { done(); return Promise.resolve(); }
    const all = Promise.all(['', 'bold ', 'italic ', 'italic bold '].map(function (st) { return document.fonts.load(st + '100px "Arimo"', 'HØ'); }));
    return Promise.race([all.catch(function () {}), new Promise(function (r) { setTimeout(r, 4000); })]).then(done);
  })();
  // font size (em) in mm from the text height (capital letter height)
  DT.fontMm = function (s) { return (s.textH || 3.5) / DT.CAP; };
  DT.textLines = function (s) { return String(s.text || '').split('\n'); };
  // canvas font at 100px (text is drawn at 100px and scaled, see render.js)
  DT.fontCss = function (s) { return (s.italic ? 'italic ' : '') + (s.bold ? 'bold ' : '') + '100px ' + DT.FONT; };
  // where the alphabetic baseline lies below the middle of a text line, in font sizes. Until round 67 measured from Arial's
  // canvas 'middle' (0.27578125); Arimo's 'middle' lies elsewhere (0.31), so the value is kept fixed and text is drawn on its
  // alphabetic baseline: every line sits exactly where it did (render.js drawTextBlock, pdfvector.js).
  DT.TEXT_MID = 0.27578125;
  // Round 67: the diameter signs ⌀ (U+2300) and ∅ (U+2205), which Arimo lacks, become Ø (U+00D8): when typed or pasted into any
  // field (ui.js), and in drawings and clipboards from before (DT.migrateShape), the pipe table (pipe.js)
  DT.DIA_RE = /[⌀∅]/g;
  DT.fixDia = function (t) { return typeof t === 'string' && t.search(DT.DIA_RE) >= 0 ? t.replace(DT.DIA_RE, 'Ø') : t; };
  // left, center or right; text blocks are left-aligned and labels centred unless set otherwise
  DT.alignOf = function (s) { return s.align || (s.type === 'text' ? 'left' : 'center'); };
  // top, middle or bottom of a shape's label inside its box; text blocks fit their text, so always middle
  DT.valignOf = function (s) { return ((s.type === 'box' || s.type === 'poly') && s.valign) || 'middle'; }; // a free shape's label too (round 21b)
  // Space between the frame of a box and its label. A cloud (round 19b, his report "the text reaches into
  // the cloud") keeps its label inside the bumps, with a margin of its own; other forms as before.
  DT.labelPad = function (s) {
    const p = DT.fontMm(s) * 0.3;
    if (s.type !== 'box' || s.kind !== 'cloud') return p;
    const d = DT.cloudDepth(s);
    return p + d + Math.max((s.strokeWidth || 0) * 2, d * 0.5);
  };
  // centre of a box label in shape coordinates (it moves up or down with the vertical alignment)
  DT.labelOffset = function (s) {
    const v = DT.valignOf(s);
    if (v === 'middle') return 0;
    const room = Math.max(0, s.h / 2 - DT.labelPad(s) - DT.textExtent(s).h / 2);
    return v === 'top' ? -room : room;
  };
  // size of the bare text lines
  DT.textExtent = function (s) {
    const f = DT.fontMm(s);
    mctx.font = DT.fontCss(s);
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
    doc.version = 6;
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
  // Corner radius of a box in world units: rounded rectangles have their own "radius" (round 17e,
  // typed in the R field, stays when the box is resized) or else 0.2 of the shorter side as before;
  // never more than half the shorter side. Other forms: 0.
  // Round 34b: the polygon forms too, with their own "radius" only (none stored = sharp), never more than DT.maxCornerR.
  DT.cornerR = function (s) {
    if (s.type === 'box' && DT.POLY_KINDS.has(s.kind)) return s.radius > 0 ? Math.min(s.radius, DT.maxCornerR(s)) : 0;
    if (s.type !== 'box' || s.kind !== 'round') return 0;
    const m = Math.min(s.w, s.h);
    return Math.max(0, Math.min(s.radius != null ? s.radius : m * 0.2, m / 2));
  };
  // Revision cloud (round 18, like AutoCAD's REVCLOUD): a rectangle a little inside the frame, each side
  // split into pieces about "bump" mm (on paper) long, each piece an arc bulging outwards that just
  // touches the frame. The pieces start at the corners, so every corner is a meeting point of two arcs.
  // Arcs in the shape's own coordinates, clockwise on the screen, angles growing (as render.js draws them).
  function cloudStep(s) {
    const per = 2 * (s.w + s.h), step = Math.max(s.bump || DT.BUMP, 0.01);
    return per / step > 2000 ? per / 2000 : step; // at most about 2000 arcs
  }
  // how deep the bumps reach in from the frame (the clean inside starts there)
  DT.cloudDepth = function (s) { return Math.min(0.35 * cloudStep(s), Math.min(s.w, s.h) / 4); };
  DT.cloudArcs = function (s) {
    const step = cloudStep(s);
    const d = DT.cloudDepth(s), iw = s.w / 2 - d, ih = s.h / 2 - d;
    const cs = [[-iw, -ih], [iw, -ih], [iw, ih], [-iw, ih]], arcs = [];
    for (let i = 0; i < 4; i++) {
      const a = cs[i], b = cs[(i + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (!(L > 0)) continue;
      const n = Math.max(1, Math.round(L / step)), c = L / n, ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
      const h = Math.min(d, c / 2), r = (c * c / 4 + h * h) / (2 * h), ox = uy, oy = -ux; // outwards
      for (let k = 0; k < n; k++) {
        const px = a[0] + ux * c * k, py = a[1] + uy * c * k, mx = px + ux * c / 2, my = py + uy * c / 2;
        const cx = mx - ox * (r - h), cy = my - oy * (r - h);
        const a0 = Math.atan2(py - cy, px - cx);
        let a1 = Math.atan2(py + uy * c - cy, px + ux * c - cx);
        while (a1 < a0) a1 += Math.PI * 2;
        arcs.push({ cx: cx, cy: cy, r: r, a0: a0, a1: a1 });
      }
    }
    arcs.corners = cs; // where two arcs meet at a corner (snap points)
    return arcs;
  };
  // the cloud's outline as points, steps points per arc
  function cloudPoly(s, steps) {
    const out = [];
    for (const A of DT.cloudArcs(s)) {
      for (let i = 0; i < steps; i++) { const t = A.a0 + ((A.a1 - A.a0) * i) / steps; out.push({ x: A.cx + A.r * Math.cos(t), y: A.cy + A.r * Math.sin(t) }); }
    }
    return out;
  }
  DT.cloudPoly = cloudPoly;
  // Shadow of a shape (round 18): '' (none), 'soft', 'hard' or 'glow'; plans have none.
  DT.shadowOf = function (s) { return s && s.type !== 'plan' && s.shadow ? s.shadow : ''; };
  // Round 38 (his report: on lines and arrows even the small shadow sat too far away, and the soft one did not look
  // refined): a shape that shows a filled area (a closed shape with a fill, a text block with a background, a pipe with
  // a fill, an image) keeps the distance of the menu; everything drawn only as lines (lines, arrows, bent lines,
  // polylines, pipes, freehand lines, outlines without a fill, dimensions, text without a background) gets a shadow
  // that follows its line width, so a thin line gets a close, thin shadow. Small / Medium / Large stay steps of it.
  DT.shadowArea = function (s) {
    if (s.type === 'image') return true;
    if (s.type === 'dim') return false;
    const f = s.fill && s.fill !== 'none';
    return !!f && (s.type === 'text' || !!s.pipe || s.type === 'conv' || s.type === 'call' || DT.isClosed(s)); // a filled conveyor (round 50) too
  };
  // Round 58: the size rules of objects drawn from round 58 on (sizeRules: 2; missing = the rules before, so older drawings
  // look the same). The parts that were fixed in mm belonged to the old 3.5 mm text and 0.5 mm line (an arrowhead 4 × the
  // line width + 1.5 mm = 3.5 mm, as high as the text): with the 1.4 mm text they follow the text height.
  DT.SIZE_RULES = 2;
  DT.newRules = function (s) { return !!s && s.sizeRules >= 2; };
  // the length of an arrowhead of a line, bent line or polyline with the drawn width w (before the half-length limit):
  // 4 × w + 1.5 mm before, 4 × w + 0.6 mm (0.43 of the 1.4 mm text) now: 0.1 mm → 1.0 mm (his plan's arrows 0.95 mm), 0.25 → 1.6
  DT.headLen = function (s, w) { return w * 4 + (DT.newRules(s) ? 0.6 : 1.5); };
  // a dimension's extension lines in mm on paper: how far they go beyond the dimension line, and their gap at the measured points
  // (at most). Round 66 (his wish): as before round 58 for every dimension; its arrowheads are those of arrows (DT.headLen and the
  // arrowhead look, render.js drawDim). Round 58's DT.dimParts (slender heads, parts following the text height) is gone.
  DT.DIM_OVER = 1.5;
  DT.DIM_GAP = 1;
  // Round 66b (his feedback: with a thick line the arrow's tip looked like the end of the extension lines, and on the thinnest
  // lines they stuck out too far): on dimensions drawn since round 58 the overshoot follows the arrowhead: beyond the head's wing
  // (0.36 of its length) by 0.5 mm + half the line width. 0.1 mm: 0.91 mm, 0.25: 1.2, 0.5: 1.69, 1: 2.66, 2: 4.6 mm. Older
  // dimensions (no sizeRules) keep 1.5 mm, so they look as before.
  DT.dimOver = function (s, head, w) { return DT.newRules(s) ? head * 0.36 + 0.5 + w / 2 : DT.DIM_OVER; };
  // the thickness the shadow of a line-only object follows, in mm on paper: its line width; a text block without a
  // background its letters' strokes (about a tenth of the font size, bold a sixth), or its border if that is thicker
  DT.shadowLineW = function (s) {
    const ink = s.stroke && s.stroke !== 'none' ? s.strokeWidth || 0.5 : 0;
    if (s.type === 'text' || (!ink && s.text)) return Math.max(ink, DT.fontMm(s) * (s.bold ? 0.16 : 0.1));
    return ink || 0.25;
  };
  // offset (soft, hard: to the bottom right), blur (standard deviation) and growth (glow) in world units.
  // base = the menu's size (0.5 / 1 / 2 mm). A line-only object: 0.3 (small), 0.5 (medium) or 0.7 (large) of its line
  // width, never more than base and at least 0.05 mm. The shadow moves diagonally, so across a 45° line it lies √2 times
  // further away: up to 0.7 even the large hard shadow still touches its line at every angle (measured round 38: more
  // left a gap, and the line, text or outline looked doubled).
  // Soft (round 38): blurred as wide as it is moved (was 0.6 of it), so its edge fades out smoothly.
  DT.shadowGeom = function (s) {
    const base = s.shadowDist || DT.SHADOW_DIST, k = DT.shadowOf(s);
    let d = base;
    if (!DT.shadowArea(s)) {
      const f = Math.min(0.9, Math.max(0.2, 0.5 + 0.2 * Math.log2(base)));
      d = Math.min(base, Math.max(DT.newRules(s) ? 0.03 : 0.05, f * DT.shadowLineW(s))); // round 58: down to 0.03 mm, so a 0.1 mm line's small and medium differ
    }
    return { dx: k === 'glow' ? 0 : d, dy: k === 'glow' ? 0 : d, blur: k === 'soft' ? d : k === 'glow' ? d * 0.5 : 0, grow: k === 'glow' ? d * 0.5 : 0 };
  };
  // how far a shadow can reach beyond its shape
  DT.shadowPad = function (s) {
    if (!DT.shadowOf(s)) return 0;
    const g = DT.shadowGeom(s);
    return Math.max(g.dx, g.dy) + g.grow + g.blur * 3;
  };
  // Freehand lines, combined shapes and free shapes (round 20) store their points directly (no x, y, w, h;
  // a free shape's rot is only the angle of its label).
  DT.isPointShape = function (s) { return s.type === 'free' || s.type === 'path' || s.type === 'poly'; };
  // Shapes with an inside that can be united, cut and so on.
  DT.isClosed = function (s) { return s.type === 'box' || s.type === 'path' || ((s.type === 'free' || s.type === 'poly') && !!s.closed); };
  DT.size = function (s) {
    if (s.type === 'text') return DT.measureText(s);
    if (s.type === 'snap') return { w: 0, h: 0 }; // a snap point (round 23) is only a point
    if (DT.isPointShape(s) || s.type === 'dim') { const b = DT.aabb(s); return { w: b.w, h: b.h }; }
    if (s.type === 'conv') { const G = DT.convGeom(s); return { w: G.L, h: G.W }; } // round 50: length × width (height in side view)
    if (s.type === 'call') { const b = DT.callGeom(s).box; return { w: b.w, h: b.h }; } // round 64: the text part of a callout
    return { w: s.w, h: s.h };
  };

  // ---------- dimensions ----------
  // A dimension measures from p1 (x1,y1) to p2 (x2,y2). Its dimension line a-b runs parallel
  // to p1-p2, moved sideways by "offset" along the normal n.
  DT.dimGeom = function (s) {
    const dx = s.x2 - s.x1, dy = s.y2 - s.y1, len = Math.hypot(dx, dy);
    const ux = len ? dx / len : 1, uy = len ? dy / len : 0, nx = -uy, ny = ux, o = s.offset || 0;
    return { len: len, ux: ux, uy: uy, nx: nx, ny: ny,
      a: { x: s.x1 + nx * o, y: s.y1 + ny * o }, b: { x: s.x2 + nx * o, y: s.y2 + ny * o } };
  };
  // Text of a dimension: the measured length, or the user's own text in which "<>" stands for it
  // (like AutoCAD). Without "<>" the own text is fixed.
  DT.dimText = function (s) {
    const v = DT.fmt(DT.dimGeom(s).len, true, s.decimals);
    return s.text ? s.text.split('<>').join(v) : v;
  };
  // Lines of the dimension text and where they go: the line with "<>" (or the last line if there is
  // none) sits just above the dimension line, the lines before it above that, the lines after it
  // below the dimension line. d = distance of a line's middle above the dimension line (negative =
  // below), seen with the text upright; rot = angle of the text (kept readable).
  DT.dimLayout = function (s) {
    const g = DT.dimGeom(s), f = DT.fontMm(s), lh = f * 1.25, gap = f * 0.2, v = DT.fmt(g.len, true, s.decimals);
    let rot = (Math.atan2(g.uy, g.ux) * 180) / Math.PI;
    if (rot >= 90) rot -= 180; else if (rot < -90) rot += 180;
    const raw = String(s.text || '<>').split('\n');
    let k = raw.findIndex(function (l) { return l.indexOf('<>') >= 0; });
    if (k < 0) k = raw.length - 1;
    const lines = raw.map(function (l, i) {
      return { text: l.split('<>').join(v), d: i <= k ? gap + (k - i + 0.5) * lh : -(gap + (i - k - 0.5) * lh) };
    });
    return { mid: { x: (g.a.x + g.b.x) / 2, y: (g.a.y + g.b.y) / 2 }, rot: rot, lines: lines, k: k, f: f, lh: lh, gap: gap };
  };
  // width of one line of dimension text
  DT.dimLineW = function (s, text) { return DT.textExtent({ text: text, textH: s.textH, bold: s.bold, italic: s.italic }).w; };
  // Frame around all of the dimension text: centre, angle, size. Usable like a shape with DT.toLocal and DT.frame.
  DT.dimLabel = function (s) {
    const L = DT.dimLayout(s), up = DT.rot(0, -1, L.rot);
    let w = 0, top = -Infinity, bot = Infinity;
    for (const l of L.lines) { w = Math.max(w, DT.dimLineW(s, l.text)); top = Math.max(top, l.d + L.lh / 2); bot = Math.min(bot, l.d - L.lh / 2); }
    const d = (top + bot) / 2;
    return { x: L.mid.x + up.x * d, y: L.mid.y + up.y * d, rot: L.rot, w: w + L.f * 0.4, h: top - bot };
  };

  // ---------- bent lines (arcs) ----------
  // A line with "bend" is a circular arc from p1 to p2. bend = how far the middle of the arc lies
  // from the middle of the straight line between the ends, along its left normal (like the offset
  // of a dimension); missing or 0 = straight.
  DT.arcOf = function (s) {
    const dx = s.x2 - s.x1, dy = s.y2 - s.y1, c = Math.hypot(dx, dy), h = s.bend || 0;
    if (!c || Math.abs(h) < c * 1e-4) return null;
    const nx = -dy / c, ny = dx / c, mx = (s.x1 + s.x2) / 2, my = (s.y1 + s.y2) / 2;
    const r = (c * c / 4 + h * h) / (2 * Math.abs(h)), k = h - Math.sign(h) * r;
    const cx = mx + nx * k, cy = my + ny * k, top = { x: mx + nx * h, y: my + ny * h };
    const a1 = Math.atan2(s.y1 - cy, s.x1 - cx), a2 = Math.atan2(s.y2 - cy, s.x2 - cx), am = Math.atan2(top.y - cy, top.x - cx);
    const T = Math.PI * 2, mod = function (a) { return ((a % T) + T) % T; };
    const ccw = mod(am - a1) > mod(a2 - a1); // as canvas "anticlockwise": the way from p1 to p2 through the middle
    const sweep = ccw ? T - mod(a2 - a1) : mod(a2 - a1);
    return { cx: cx, cy: cy, r: r, a1: a1, a2: a2, ccw: ccw, sweep: sweep, dir: ccw ? -1 : 1, top: top, len: r * sweep };
  };
  // the line as points: its two ends, or an arc in steps of about 3 degrees
  DT.linePts = function (s) {
    const A = DT.arcOf(s), p1 = { x: s.x1, y: s.y1 }, p2 = { x: s.x2, y: s.y2 };
    if (!A) return [p1, p2];
    const n = Math.max(8, Math.min(256, Math.ceil(A.sweep / 0.05))), out = [p1];
    for (let i = 1; i < n; i++) { const a = A.a1 + A.dir * (A.sweep * i) / n; out.push({ x: A.cx + A.r * Math.cos(a), y: A.cy + A.r * Math.sin(a) }); }
    out.push(p2);
    return out;
  };
  DT.lineLen = function (s) { const A = DT.arcOf(s); return A ? A.len : Math.hypot(s.x2 - s.x1, s.y2 - s.y1); };
  // the middle of the line (of the arc for a bent one)
  DT.lineMid = function (s) { const A = DT.arcOf(s); return A ? A.top : { x: (s.x1 + s.x2) / 2, y: (s.y1 + s.y2) / 2 }; };
  // bend that puts the middle of line s at world point p (after the ends changed)
  DT.bendTo = function (s, p) {
    const dx = s.x2 - s.x1, dy = s.y2 - s.y1, c = Math.hypot(dx, dy);
    return c ? ((p.x - (s.x1 + s.x2) / 2) * -dy + (p.y - (s.y1 + s.y2) / 2) * dx) / c : 0;
  };

  // Sets the position of shape t to that of o moved by dx, dy (t and o may be the same shape).
  DT.moveFrom = function (t, o, dx, dy) {
    if (t.type === 'line' || t.type === 'dim' || t.type === 'conv' || t.type === 'call') { t.x1 = o.x1 + dx; t.y1 = o.y1 + dy; t.x2 = o.x2 + dx; t.y2 = o.y2 + dy; }
    else if (DT.isPointShape(t)) DT.mapPts(t, o, function (p) { return [p[0] + dx, p[1] + dy]; });
    else { t.x = o.x + dx; t.y = o.y + dy; }
  };
  // Applies fn to every point of a freehand line (the shown pts and the drawn raw ones)
  // or of a combined shape (all its rings).
  DT.mapPts = function (t, o, fn) {
    if (o.type === 'path') { t.rings = o.rings.map(function (r) { return r.map(fn); }); return; }
    if (o.type === 'poly') { // a free shape: its points and their handles
      t.contours = o.contours.map(function (r) {
        return r.map(function (n) {
          const q = fn([n.x, n.y]), m = { x: q[0], y: q[1] };
          if (n.i) m.i = fn(n.i);
          if (n.o) m.o = fn(n.o);
          if (n.smooth) m.smooth = true;
          if (n.pb) m.pb = Object.assign({}, n.pb); // a pipe corner with its own bend (round 31)
          return m;
        });
      });
      return;
    }
    t.pts = o.pts.map(fn);
    if (o.raw) t.raw = o.raw.map(fn);
  };
  // Freehand lines and combined shapes are resized by scaling their points around (cx, cy).
  DT.scalePts = function (s, o, cx, cy, sx, sy) {
    DT.mapPts(s, o, function (p) { return [cx + (p[0] - cx) * sx, cy + (p[1] - cy) * sy]; });
    if (o.sample) s.sample = o.sample * Math.sqrt(Math.abs(sx * sy)) || o.sample;
  };
  // Several shapes at once (a group or a multiple selection): t is the shape, o its copy from
  // the start of the change. Scaling around (cx, cy); text keeps its size.
  DT.scaleShape = function (t, o, cx, cy, sx, sy) {
    const f = function (x, y) { return { x: cx + (x - cx) * sx, y: cy + (y - cy) * sy }; };
    if (o.type === 'line' || o.type === 'dim' || o.type === 'conv' || o.type === 'call') { // a callout (round 64): its two points, the text keeps its size; a conveyor (round 50): only its length changes, its width stays
      const a = f(o.x1, o.y1), b = f(o.x2, o.y2);
      t.x1 = a.x; t.y1 = a.y; t.x2 = b.x; t.y2 = b.y;
      if (o.type === 'dim') { const g = DT.dimGeom(o); t.offset = (o.offset || 0) * Math.hypot(g.nx * sx, g.ny * sy); }
      if (o.bend) { const m = DT.lineMid(o); t.bend = DT.bendTo(t, f(m.x, m.y)); } // the middle of the arc goes along
    } else if (DT.isPointShape(o)) DT.scalePts(t, o, cx, cy, sx, sy);
    else {
      const c = f(o.x, o.y), a = ((o.rot || 0) * Math.PI) / 180, co = Math.cos(a), si = Math.sin(a);
      t.x = c.x; t.y = c.y;
      if (o.type === 'box' || DT.isPic(o)) { // stretch along the shape's own sides
        t.w = Math.max(0.01, o.w * Math.hypot(co * sx, si * sy));
        t.h = Math.max(0.01, o.h * Math.hypot(si * sx, co * sy));
      }
      if (o.radius != null) t.radius = o.radius * Math.sqrt(Math.abs(sx * sy)); // Resize, pasting at another scale
    }
  };
  // Turning around the point c by deg degrees.
  DT.rotateShape = function (t, o, c, deg) {
    const f = function (x, y) { const r = DT.rot(x - c.x, y - c.y, deg); return { x: c.x + r.x, y: c.y + r.y }; };
    if (o.type === 'line' || o.type === 'dim' || o.type === 'conv' || o.type === 'call') { // a callout (round 64): its text stays upright
      const a = f(o.x1, o.y1), b = f(o.x2, o.y2);
      t.x1 = a.x; t.y1 = a.y; t.x2 = b.x; t.y2 = b.y;
    } else if (DT.isPointShape(o)) {
      DT.mapPts(t, o, function (p) { const q = f(p[0], p[1]); return [q.x, q.y]; });
      if (o.type === 'poly') t.rot = DT.turnAngle((o.rot || 0) + deg); // its label turns with it
    } else {
      const q = f(o.x, o.y);
      t.x = q.x; t.y = q.y;
      if (o.type !== 'snap') t.rot = Math.round(((((o.rot || 0) + deg) % 360) + 540) % 360 * 1e6) / 1e6 - 180; // exact enough for Rotate by reference (round 59; Straighten before)
    }
  };

  DT.turnAngle = function (a) { return Math.round(((((a % 360) + 540) % 360) - 180) * 1e6) / 1e6; }; // -180..180

  // ---------- free shapes (round 20: Edit points) ----------
  // A free shape { type: 'poly', contours: [[node, ...], ...], closed, rot } is made of points (nodes)
  // { x, y, i: [x, y], o: [x, y], smooth } joined by straight pieces, or by curves (cubic Bézier) where a
  // point has a handle towards its neighbour (o: towards the next point, i: towards the previous one).
  // smooth: its two handles stay in one line. Everything in world units; rot is only the angle of the label.
  // Several contours: a combined shape with holes, filled even-odd. Made from any shape by DT.toPoly.
  DT.EDITABLE = ['box', 'line', 'free', 'path', 'poly'];
  DT.canEditPoints = function (s) { return !!s && (DT.EDITABLE.indexOf(s.type) >= 0 || (DT.isPic(s) && DT.hasClip(s))); }; // round 35: the outline of a free crop
  // the pieces of one contour: { a, c1, c2, b (points), curve, ia, ib (indices of its two nodes) }
  DT.polySegs = function (ring, closed) {
    const out = [], n = ring.length;
    for (let k = 0; k < (closed ? n : n - 1); k++) {
      const a = ring[k], b = ring[(k + 1) % n];
      out.push({ a: { x: a.x, y: a.y }, c1: a.o ? { x: a.o[0], y: a.o[1] } : { x: a.x, y: a.y },
        c2: b.i ? { x: b.i[0], y: b.i[1] } : { x: b.x, y: b.y }, b: { x: b.x, y: b.y }, curve: !!(a.o || b.i), ia: k, ib: (k + 1) % n });
    }
    return out;
  };
  // point at t (0..1) of piece g
  DT.bezAt = function (g, t) {
    const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
    return { x: a * g.a.x + b * g.c1.x + c * g.c2.x + d * g.b.x, y: a * g.a.y + b * g.c1.y + c * g.c2.y + d * g.b.y };
  };
  // piece g cut at t into two pieces with exactly the same look (de Casteljau)
  DT.bezSplit = function (g, t) {
    const L = function (p, q) { return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t }; };
    const p01 = L(g.a, g.c1), p12 = L(g.c1, g.c2), p23 = L(g.c2, g.b), a = L(p01, p12), b = L(p12, p23), m = L(a, b);
    return [{ a: g.a, c1: p01, c2: a, b: m, curve: true }, { a: m, c1: b, c2: p23, b: g.b, curve: true }];
  };
  // points along piece g (without its start) at most tol away from the curve
  DT.flatSeg = function (g, tol, out) {
    if (!g.curve) { out.push(g.b); return out; }
    const m = Math.max(Math.hypot(g.a.x - 2 * g.c1.x + g.c2.x, g.a.y - 2 * g.c1.y + g.c2.y), Math.hypot(g.c1.x - 2 * g.c2.x + g.b.x, g.c1.y - 2 * g.c2.y + g.b.y));
    const n = Math.max(1, Math.min(400, Math.ceil(Math.sqrt((0.75 * m) / tol))));
    for (let i = 1; i <= n; i++) out.push(DT.bezAt(g, i / n));
    return out;
  };
  // the shape as lines of points, one per contour (a closed one ends with its first point again);
  // tol: how far they may be from the curves (default: a fraction of a screen pixel)
  DT.polyFlat = function (s, tol) {
    tol = tol || Math.min(0.02, 0.3 / DT.view.zoom);
    return s.contours.map(function (r) {
      const out = [{ x: r[0].x, y: r[0].y }];
      for (const g of DT.polySegs(r, s.closed)) DT.flatSeg(g, tol, out);
      return out;
    });
  };
  // smallest and largest value of a cubic curve along one axis (where it turns back)
  function bezRange(p0, p1, p2, p3, r) {
    r[0] = Math.min(r[0], p0, p3); r[1] = Math.max(r[1], p0, p3);
    const a = -p0 + 3 * p1 - 3 * p2 + p3, b = 2 * (p0 - 2 * p1 + p2), c = p1 - p0, ts = [];
    if (Math.abs(a) < 1e-12) { if (Math.abs(b) > 1e-12) ts.push(-c / b); }
    else { const d = b * b - 4 * a * c; if (d >= 0) { const q = Math.sqrt(d); ts.push((-b + q) / (2 * a), (-b - q) / (2 * a)); } }
    for (const t of ts) {
      if (!(t > 0 && t < 1)) continue;
      const u = 1 - t, v = u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
      r[0] = Math.min(r[0], v); r[1] = Math.max(r[1], v);
    }
  }
  // exact bounding box of a free shape, seen turned by -deg (the frame of its label)
  DT.polyBox = function (s, deg) {
    const rx = [Infinity, -Infinity], ry = [Infinity, -Infinity];
    const T = deg ? function (p) { return DT.rot(p.x, p.y, -deg); } : function (p) { return p; };
    for (const r of s.contours) {
      for (const g of DT.polySegs(r, s.closed)) {
        const a = T(g.a), c1 = T(g.c1), c2 = T(g.c2), b = T(g.b);
        if (g.curve) { bezRange(a.x, c1.x, c2.x, b.x, rx); bezRange(a.y, c1.y, c2.y, b.y, ry); }
        else { rx[0] = Math.min(rx[0], a.x, b.x); rx[1] = Math.max(rx[1], a.x, b.x); ry[0] = Math.min(ry[0], a.y, b.y); ry[1] = Math.max(ry[1], a.y, b.y); }
      }
    }
    return { x: rx[0], y: ry[0], w: rx[1] - rx[0], h: ry[1] - ry[0] };
  };
  // the frame of a free shape's label: its bounding box at the label's angle (a turned rectangle keeps its frame)
  DT.polyFrame = function (s) {
    const r = s.rot || 0, b = DT.polyBox(s, r), c = DT.rot(b.x + b.w / 2, b.y + b.h / 2, r);
    return { x: c.x, y: c.y, w: b.w, h: b.h, rot: r };
  };
  // what a label is placed in: the box itself, or for a free shape a box of its frame
  DT.labelBox = function (s) {
    return s.type === 'poly' ? Object.assign({}, s, DT.polyFrame(s), { type: 'box', kind: 'rect' }) : s;
  };

  // ----- turning a shape into a free shape with exactly its look -----
  const P2 = function (x, y) { return { x: x, y: y }; };
  // a circular or elliptic arc as cubic pieces [p0, p1, p2, p3] of at most maxA radians each
  function arcCubics(cx, cy, rx, ry, a0, sweep, maxA) {
    const n = Math.max(1, Math.ceil(Math.abs(sweep) / maxA - 1e-9)), da = sweep / n, k = (4 / 3) * Math.tan(da / 4), out = [];
    for (let i = 0; i < n; i++) {
      const t0 = a0 + i * da, t1 = t0 + da;
      const p0 = P2(cx + rx * Math.cos(t0), cy + ry * Math.sin(t0)), p3 = P2(cx + rx * Math.cos(t1), cy + ry * Math.sin(t1));
      out.push([p0, P2(p0.x - k * rx * Math.sin(t0), p0.y + k * ry * Math.cos(t0)), P2(p3.x + k * rx * Math.sin(t1), p3.y - k * ry * Math.cos(t1)), p3]);
    }
    return out;
  }
  // nodes from pieces in order ([p0, p3] straight, [p0, p1, p2, p3] curved); a point whose two handles
  // lie in one line is smooth
  function nodesOf(pieces, closed) {
    const near = function (p, q) { return Math.hypot(p.x - q.x, p.y - q.y) < 1e-9; };
    pieces = pieces.filter(function (q) { return !(q.length === 2 && near(q[0], q[1])); }); // a straight piece of no length
    const nodes = [];
    pieces.forEach(function (q, k) {
      if (!k) nodes.push({ x: q[0].x, y: q[0].y });
      const a = nodes[nodes.length - 1];
      let b = { x: q[q.length - 1].x, y: q[q.length - 1].y };
      if (closed && k === pieces.length - 1) b = nodes[0];
      else nodes.push(b);
      if (q.length === 4) { a.o = [q[1].x, q[1].y]; b.i = [q[2].x, q[2].y]; }
    });
    for (const n of nodes) {
      if (!n.i || !n.o) continue;
      const ax = n.x - n.i[0], ay = n.y - n.i[1], bx = n.o[0] - n.x, by = n.o[1] - n.y, la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
      if (la && lb && Math.abs(ax * by - ay * bx) < 1e-3 * la * lb && ax * bx + ay * by > 0) n.smooth = true;
    }
    return nodes;
  }
  // Cubic curves through a line of points, at most tol away from them (Philip J. Schneider's algorithm,
  // Graphics Gems 1990). t1: direction at the start, t2: direction at the end, pointing back.
  const V = {
    sub: function (a, b) { return P2(a.x - b.x, a.y - b.y); }, add: function (a, b) { return P2(a.x + b.x, a.y + b.y); },
    mul: function (a, k) { return P2(a.x * k, a.y * k); }, dot: function (a, b) { return a.x * b.x + a.y * b.y; },
    unit: function (a) { const l = Math.hypot(a.x, a.y) || 1; return P2(a.x / l, a.y / l); }
  };
  function fitCubics(P, tol, t1, t2, out, depth) {
    const n = P.length, p0 = P[0], p3 = P[n - 1], d = Math.hypot(p3.x - p0.x, p3.y - p0.y);
    const piece = function (a1, a2) { return [p0, V.add(p0, V.mul(t1, a1)), V.add(p3, V.mul(t2, a2)), p3]; };
    if (n === 2) { out.push(piece(d / 3, d / 3)); return; }
    let u = [0];
    for (let i = 1; i < n; i++) u.push(u[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y));
    u = u.map(function (v) { return v / (u[n - 1] || 1); });
    const at = function (q, t) { return DT.bezAt({ a: q[0], c1: q[1], c2: q[2], b: q[3] }, t); };
    const make = function () { // the best handle lengths for the parameters u (least squares)
      let c00 = 0, c01 = 0, c11 = 0, x0 = 0, x1 = 0;
      for (let i = 0; i < n; i++) {
        const t = u[i], s = 1 - t, b0 = s * s * s, b1 = 3 * s * s * t, b2 = 3 * s * t * t, b3 = t * t * t;
        const A0 = V.mul(t1, b1), A1 = V.mul(t2, b2);
        c00 += V.dot(A0, A0); c01 += V.dot(A0, A1); c11 += V.dot(A1, A1);
        const r = V.sub(P[i], V.add(V.mul(p0, b0 + b1), V.mul(p3, b2 + b3)));
        x0 += V.dot(A0, r); x1 += V.dot(A1, r);
      }
      const det = c00 * c11 - c01 * c01;
      let a1 = det ? (x0 * c11 - x1 * c01) / det : 0, a2 = det ? (c00 * x1 - c01 * x0) / det : 0;
      if (!(a1 > d * 1e-6) || !(a2 > d * 1e-6)) a1 = a2 = d / 3;
      return piece(a1, a2);
    };
    const worst = function (q) {
      let m = 0, k = n >> 1;
      for (let i = 1; i < n - 1; i++) { const p = at(q, u[i]), e = Math.hypot(p.x - P[i].x, p.y - P[i].y); if (e >= m) { m = e; k = i; } }
      return { d: m, i: k };
    };
    let q = make(), e = worst(q);
    for (let it = 0; e.d > tol && e.d < tol * 4 && it < 4; it++) { // better parameters (Newton), once more
      u = u.map(function (t, i) {
        const p = at(q, t), d1 = [V.mul(V.sub(q[1], q[0]), 3), V.mul(V.sub(q[2], q[1]), 3), V.mul(V.sub(q[3], q[2]), 3)];
        const s = 1 - t, dq = V.add(V.add(V.mul(d1[0], s * s), V.mul(d1[1], 2 * s * t)), V.mul(d1[2], t * t));
        const dd = V.add(V.mul(V.sub(d1[1], d1[0]), 2 * s), V.mul(V.sub(d1[2], d1[1]), 2 * t));
        const r = V.sub(p, P[i]), den = V.dot(dq, dq) + V.dot(r, dd);
        return den ? Math.max(0, Math.min(1, t - V.dot(r, dq) / den)) : t;
      });
      q = make(); e = worst(q);
    }
    if (e.d <= tol || depth > 24 || n < 4) { out.push(q); return; }
    const k = Math.max(1, Math.min(n - 2, e.i)), tc = V.unit(V.sub(P[k - 1], P[k + 1]));
    fitCubics(P.slice(0, k + 1), tol, t1, tc, out, depth + 1);
    fitCubics(P.slice(k), tol, V.mul(tc, -1), t2, out, depth + 1);
  }
  // A line of points (closed: a ring without its first point again) as nodes: corners (a turn of more than
  // 25°, or with straight: the ends of a long straight piece) stay corners, straight pieces stay straight,
  // the runs in between become a few smooth curves. Freehand lines have long pieces where they are
  // nearly straight, which are no corners (straight = false).
  function fitNodes(pts, closed, tol, straight) {
    let P = [];
    for (const p of pts) { const q = P2(p[0], p[1]), l = P[P.length - 1]; if (!l || Math.hypot(q.x - l.x, q.y - l.y) > tol * 1e-3) P.push(q); }
    if (closed && P.length > 1 && Math.hypot(P[0].x - P[P.length - 1].x, P[0].y - P[P.length - 1].y) <= tol * 1e-3) P.pop();
    const n = P.length;
    if (n < (closed ? 3 : 2)) return null;
    const segN = closed ? n : n - 1, len = function (i) { const a = P[i], b = P[(i + 1) % n]; return Math.hypot(b.x - a.x, b.y - a.y); };
    const lens = [];
    for (let i = 0; i < segN; i++) lens.push(len(i));
    const med = lens.slice().sort(function (a, b) { return a - b; })[segN >> 1], long = function (i) { return straight && lens[i] > 4 * med && lens[i] > tol * 4; };
    const brk = [];
    for (let i = 0; i < n; i++) {
      if (!closed && (i === 0 || i === n - 1)) { brk.push(i); continue; }
      const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n];
      const t = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x);
      if (Math.abs(Math.atan2(Math.sin(t), Math.cos(t))) > 0.44 || long((i + n - 1) % n) || long(i)) brk.push(i);
    }
    const pieces = [];
    const run = function (from, count) { // the points from index "from" on, count pieces long
      const R = [];
      for (let j = 0; j <= count; j++) R.push(P[(from + j) % n]);
      if (R.length === 2 || R.every(function (p) { return DT.distSeg(p, R[0], R[R.length - 1]) <= tol; })) { pieces.push([R[0], R[R.length - 1]]); return; }
      fitCubics(R, tol, V.unit(V.sub(R[1], R[0])), V.unit(V.sub(R[R.length - 2], R[R.length - 1])), pieces, 0);
    };
    if (!brk.length) { // closed without any corner: once around, smooth where it closes
      const R = P.concat([P[0]]), t = V.unit(V.sub(P[1], P[n - 1]));
      fitCubics(R, tol, t, V.mul(t, -1), pieces, 0);
    } else {
      for (let j = 0; j < brk.length; j++) {
        if (!closed && j === brk.length - 1) break;
        const a = brk[j], b = j + 1 < brk.length ? brk[j + 1] : brk[0] + n;
        run(a, b - a);
      }
    }
    return nodesOf(pieces, closed);
  }
  // keys a shape keeps when it becomes a free shape (or a line again)
  const KEEP = ['group', 'locked', 'sizeRules', 'stroke', 'strokeOpacity', 'strokeWidth', 'autoW', 'dash', 'fill', 'fillOpacity', 'text', 'textH', 'textAuto', 'textColor', 'bold', 'italic', 'underline', // autoW, textAuto: round 75
    'align', 'valign', 'shadow', 'shadowColor', 'shadowDist', 'lockAspect', 'arrowStart', 'arrowEnd', 'arrowType',
    'hatch', 'hatchAngle', 'hatchScale', 'hatchColor', 'hatchOpacity', 'hatchWidth', 'hatchAuto']; // round 53, 53d
  // Shape s as a free shape with exactly its look: a rectangle 4 corners, a triangle 3, a diamond 4, a circle 4
  // smooth points, rounded corners and bent lines as curves, freehand lines and combined shapes as a
  // few curves through their outline. Same id; not yet in the drawing.
  DT.toPoly = function (s) {
    if (s.type === 'poly') return DT.clone(s);
    let contours, closed = true, rot = 0;
    if (s.type === 'box') {
      const w = s.w / 2, h = s.h / 2, pieces = [], line = function (a, b) { pieces.push([P2(a[0], a[1]), P2(b[0], b[1])]); };
      const arc = function (cx, cy, rx, ry, a0, sw, maxA) { for (const q of arcCubics(cx, cy, rx, ry, a0, sw, maxA || Math.PI / 2)) pieces.push(q); };
      const D = Math.PI / 180;
      if (s.kind === 'ellipse') arc(0, 0, w, h, -Math.PI / 2, Math.PI * 2); // top, right, bottom, left
      else if (s.kind === 'round') {
        const r = DT.cornerR(s);
        line([-w + r, -h], [w - r, -h]); arc(w - r, -h + r, r, r, -90 * D, 90 * D);
        line([w, -h + r], [w, h - r]); arc(w - r, h - r, r, r, 0, 90 * D);
        line([w - r, h], [-w + r, h]); arc(-w + r, h - r, r, r, 90 * D, 90 * D);
        line([-w, h - r], [-w, -h + r]); arc(-w + r, -h + r, r, r, 180 * D, 90 * D);
      } else if (s.kind === 'cloud') {
        for (const A of DT.cloudArcs(s)) arc(A.cx, A.cy, A.r, A.r, A.a0, A.a1 - A.a0, 150 * D);
      } else if (DT.cornerR(s) > 0) { // a rounded polygon (round 34b): straight sides between the arcs of its corners
        const A = DT.polyArcs(s);
        A.forEach(function (c, i) {
          const q = A[(i + 1) % A.length];
          arc(c.cx, c.cy, c.r, c.r, c.a0, c.sweep);
          line([c.t1.x, c.t1.y], [q.t0.x, q.t0.y]);
        });
      } else {
        const poly = DT.localPoly(s);
        poly.forEach(function (p, i) { const q = poly[(i + 1) % poly.length]; line([p.x, p.y], [q.x, q.y]); });
      }
      const W = function (p) { return DT.toWorld(s, p); };
      contours = [nodesOf(pieces.map(function (q) { return q.map(W); }), true)];
      rot = s.rot || 0;
    } else if (s.type === 'line') {
      closed = false;
      const A = DT.arcOf(s);
      contours = [nodesOf(A ? arcCubics(A.cx, A.cy, A.r, A.r, A.a1, A.dir * A.sweep, Math.PI / 2) : [[P2(s.x1, s.y1), P2(s.x2, s.y2)]], false)];
    } else if (s.type === 'free') {
      closed = !!s.closed;
      const b = DT.aabb(s), tol = Math.max((s.sample || 0.5) * 0.4, Math.hypot(b.w, b.h) * 0.0005);
      contours = [fitNodes(DT.outlineRings(s)[0], closed, tol, false)];
    } else if (s.type === 'path') {
      const b = DT.aabb(s), tol = Math.max(0.005, Math.hypot(b.w, b.h) * 0.0004);
      contours = s.rings.map(function (r) { return fitNodes(r, true, tol, true); });
    }
    contours = (contours || []).filter(function (c) { return c && c.length >= (closed ? 3 : 2); });
    if (!contours.length) return null;
    const p = { id: s.id, type: 'poly', contours: contours, closed: closed };
    for (const k of KEEP) if (s[k] != null) p[k] = s[k];
    if (rot) p.rot = rot;
    return p;
  };
  // A free shape that is only one straight piece between two points becomes a line again (the L field and
  // the end handles of a line); anything else stays as it is.
  DT.polyTidy = function (p) {
    if (p.type !== 'poly' || p.closed || p.contours.length !== 1 || p.contours[0].length !== 2 || p.pipe) return p; // a straight pipe stays a pipe (round 31)
    const a = p.contours[0][0], b = p.contours[0][1];
    if (a.o || b.i) return p;
    const s = { id: p.id, type: 'line', x1: a.x, y1: a.y, x2: b.x, y2: b.y };
    for (const k of KEEP) if (p[k] != null && ['fill', 'fillOpacity', 'text', 'textH', 'textAuto', 'textColor', 'bold', 'italic', 'underline', 'align', 'valign', 'lockAspect'].indexOf(k) < 0) s[k] = p[k];
    if (s.arrowStart == null) s.arrowStart = false;
    if (s.arrowEnd == null) s.arrowEnd = false;
    return s;
  };

  // ---------- polylines (round 21) ----------
  // A polyline is an open free shape: one contour of points joined by straight pieces (curves where a
  // point has handles). The Polyline tool draws them; lines are continued and joined into them.
  // length of piece g of a free shape, along the curve
  DT.segLen = function (g) {
    if (!g.curve) return Math.hypot(g.b.x - g.a.x, g.b.y - g.a.y);
    const q = DT.flatSeg(g, 5e-4, [g.a]);
    let l = 0;
    for (let i = 1; i < q.length; i++) l += Math.hypot(q[i].x - q[i - 1].x, q[i].y - q[i - 1].y);
    return l;
  };
  // a line, polyline or freehand line that is not closed (the bottom bar adds up their lengths)
  DT.isOpenLine = function (s) { return s.type === 'line' || ((s.type === 'poly' || s.type === 'free') && !s.closed); };
  // what Join lines and Continue line work on: lines, arrows, bent lines, polylines of one piece and (round 80) open
  // freehand lines
  DT.joinable = function (s) { return s.type === 'line' || (s.type === 'poly' && !s.closed && s.contours.length === 1 && !s.pipe) || (s.type === 'free' && !s.closed); }; // not pipes (round 31)
  // round 80: a closed line (a closed freehand line or a closed polyline of one piece, no pipe): the right-click menu shows
  // Continue line and Reverse direction greyed on it (greyed, not hidden)
  DT.closedLine = function (s) { return !!s.closed && ((s.type === 'free') || (s.type === 'poly' && s.contours.length === 1 && !s.pipe)); };
  // length along the line (curves along the curve); a closed shape: its outline; others 0
  DT.pathLen = function (s) {
    if (s.type === 'line') return DT.lineLen(s);
    let l = 0;
    if (s.pipe) return DT.pipeGeom(s).len; // a pipe (round 31): along its centre line, bends included
    if (s.type === 'poly') { for (const r of s.contours) for (const g of DT.polySegs(r, s.closed)) l += DT.segLen(g); return l; }
    if (s.type !== 'free') return 0;
    const r = DT.outlineRings(s)[0];
    for (let i = 1; i < r.length; i++) l += Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]);
    if (s.closed && r.length > 1) l += Math.hypot(r[0][0] - r[r.length - 1][0], r[0][1] - r[r.length - 1][1]);
    return l;
  };
  // how many pieces (segments) a free shape has
  DT.segCount = function (s) {
    let n = 0;
    for (const r of s.contours) n += DT.polySegs(r, s.closed).length;
    return n;
  };
  // the piece of free shape s under world point p (within tol): { c, k, g } or null
  DT.segAt = function (s, p, tol) {
    let best = null, bd = tol;
    s.contours.forEach(function (r, c) {
      DT.polySegs(r, s.closed).forEach(function (g, k) {
        const q = DT.flatSeg(g, Math.min(0.02, 0.3 / DT.view.zoom), [g.a]);
        for (let i = 1; i < q.length; i++) { const d = distSeg(p, q[i - 1], q[i]); if (d <= bd) { bd = d; best = { c: c, k: k, g: g }; } }
      });
    });
    return best;
  };
  // the points of a polyline the other way round (its handles swap sides), so its start becomes its end
  DT.reverseNodes = function (ring) {
    return ring.slice().reverse().map(function (n) {
      const m = { x: n.x, y: n.y };
      if (n.o) m.i = n.o.slice();
      if (n.i) m.o = n.i.slice();
      if (n.smooth) m.smooth = true;
      if (n.pb) m.pb = Object.assign({}, n.pb);
      return m;
    });
  };
  // Reverse direction (round 33): a line, arrow, bent line or open polyline (no pipe) runs the other way; its points are
  // reversed and its head flags stay, so an arrowhead at the end now sits at the other end. The bend keeps its side.
  // Round 80: an open freehand line too (its drawn and its shown points the other way round).
  DT.reversible = function (s) { return s.type === 'line' || (s.type === 'poly' && !s.closed && !s.pipe && s.contours.length === 1) || (s.type === 'free' && !s.closed); };
  DT.reverseLine = function (s) {
    if (s.type === 'line') {
      const x = s.x1, y = s.y1;
      s.x1 = s.x2; s.y1 = s.y2; s.x2 = x; s.y2 = y;
      if (s.bend) s.bend = -s.bend;
    } else if (s.type === 'free') {
      s.pts = s.pts.slice().reverse();
      if (s.raw) s.raw = s.raw.slice().reverse();
    } else s.contours = [DT.reverseNodes(s.contours[0])];
  };
  // The two free ends of a line or polyline: { which: 'start' | 'end', x, y, dx, dy }, (dx, dy) pointing out of
  // the line along its last bit (where a "+" to continue it is shown).
  DT.lineEnds = function (s) {
    const q = s.type === 'line' ? DT.linePts(s) : s.type === 'free' ? s.pts.map(function (p) { return { x: p[0], y: p[1] }; }) : DT.polyFlat(s)[0], n = q.length; // round 80: freehand lines
    const out = function (p, k, step) {
      let o = q[k];
      for (let j = k; j >= 0 && j < n && Math.hypot(o.x - p.x, o.y - p.y) < 1e-9; j += step) o = q[j];
      const dx = p.x - o.x, dy = p.y - o.y, l = Math.hypot(dx, dy);
      return l ? { dx: dx / l, dy: dy / l } : { dx: step, dy: 0 };
    };
    const a = q[0], b = q[n - 1], da = out(a, 1, 1), db = out(b, n - 2, -1);
    return [{ which: 'start', x: a.x, y: a.y, dx: da.dx, dy: da.dy }, { which: 'end', x: b.x, y: b.y, dx: db.dx, dy: db.dy }];
  };

  // ---------- freehand smoothing ----------
  // A freehand line keeps the points as they were drawn (raw) and shows a smoothed copy (pts).
  // strength 0..10: width of the smoothing (gaussian sigma = 1.6 x strength points); sample is the point spacing in
  // world units (1.5 screen pixels at the zoom it was drawn with).
  DT.smoothPts = function (raw, strength, sample, closed) {
    if (raw.length < 3 || !(strength > 0) || !(sample > 0)) return raw.map(function (p) { return [p[0], p[1]]; });
    // 1. points at equal spacing, so the smoothing is the same everywhere along the line
    const pts = [[raw[0][0], raw[0][1]]];
    let carry = 0;
    for (let i = 1; i < raw.length; i++) {
      const a = raw[i - 1], b = raw[i], seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
      let t = sample - carry;
      for (; t <= seg; t += sample) pts.push([a[0] + ((b[0] - a[0]) * t) / seg, a[1] + ((b[1] - a[1]) * t) / seg]);
      carry = seg - (t - sample);
    }
    const last = raw[raw.length - 1];
    if (closed) { if (pts.length > 1) pts.pop(); } // the end meets the start again
    else pts.push([last[0], last[1]]);
    const n = pts.length;
    if (n < 4) return pts;
    // 2. three box blurs in a row act like a gaussian blur along the line (fast for any strength).
    //    Open ends are mirrored around the end point, so the ends stay where they were drawn.
    const sigma = 1.6 * strength;
    const r = Math.min(Math.round((Math.sqrt(4 * sigma * sigma + 1) - 1) / 2), Math.floor((n - 1) / 2));
    let xs = new Float64Array(n), ys = new Float64Array(n);
    for (let i = 0; i < n; i++) { xs[i] = pts[i][0]; ys[i] = pts[i][1]; }
    for (let pass = 0; r >= 1 && pass < 3; pass++) { xs = boxBlur(xs, r, closed); ys = boxBlur(ys, r, closed); }
    const out = [];
    for (let i = 0; i < n; i++) out.push([xs[i], ys[i]]);
    if (closed) out.push([xs[0], ys[0]]);
    return DT.simplify(out, sample * 0.1);
  };
  function boxBlur(v, r, closed) {
    const n = v.length, out = new Float64Array(n);
    const at = function (i) {
      if (i >= 0 && i < n) return v[i];
      if (closed) return v[((i % n) + n) % n];
      return i < 0 ? 2 * v[0] - v[-i] : 2 * v[n - 1] - v[2 * (n - 1) - i];
    };
    let sum = 0;
    for (let i = -r; i <= r; i++) sum += at(i);
    for (let i = 0; i < n; i++) { out[i] = sum / (2 * r + 1); sum += at(i + r + 1) - at(i - r); }
    return out;
  }
  // Removes points that lie almost on a straight line (Ramer-Douglas-Peucker).
  DT.simplify = function (pts, tol) {
    if (pts.length < 3) return pts;
    const keep = new Uint8Array(pts.length), stack = [[0, pts.length - 1]];
    keep[0] = keep[pts.length - 1] = 1;
    while (stack.length) {
      const r = stack.pop(), a = { x: pts[r[0]][0], y: pts[r[0]][1] }, b = { x: pts[r[1]][0], y: pts[r[1]][1] };
      let md = 0, mi = -1;
      for (let k = r[0] + 1; k < r[1]; k++) {
        const dd = distSeg({ x: pts[k][0], y: pts[k][1] }, a, b);
        if (dd > md) { md = dd; mi = k; }
      }
      if (md > tol) { keep[mi] = 1; stack.push([r[0], mi], [mi, r[1]]); }
    }
    return pts.filter(function (p, k) { return keep[k]; });
  };
  // Shows a freehand line again with a new smoothing strength.
  DT.resmooth = function (s) {
    if (!s.raw) { s.raw = s.pts.map(function (p) { return [p[0], p[1]]; }); s.sample = s.sample || 0.5; }
    s.pts = DT.smoothPts(s.raw, s.smooth || 0, s.sample, s.closed);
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
    if (s.type === 'box' && DT.POLY_KINDS.has(s.kind)) { // flipY: mirrored top-bottom (pointing down), flipX: left-right
      const fx = s.flipX ? -w : w, fy = s.flipY ? -h : h, P = function (x, y) { return { x: x * fx, y: y * fy }; };
      if (s.kind === 'triangle') return [P(0, -1), P(1, 1), P(-1, 1)];
      if (s.kind === 'rtriangle') return [P(-1, -1), P(1, 1), P(-1, 1)]; // the right angle at the bottom left
      if (s.kind === 'diamond') return [P(0, -1), P(1, 0), P(0, 1), P(-1, 0)];
      if (s.kind === 'hexagon') return [P(-0.5, -1), P(0.5, -1), P(1, 0), P(0.5, 1), P(-0.5, 1), P(-1, 0)]; // flat top and bottom
      if (s.kind === 'octagon') { const t = Math.tan(Math.PI / 8); return [P(-t, -1), P(t, -1), P(1, -t), P(1, t), P(t, 1), P(-t, 1), P(-1, t), P(-1, -t)]; }
      const out = []; // pentagon, one corner at the top
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
        out.push(P(Math.cos(a) / PENT, ((1 + Math.sin(a)) / PENT_H) * 2 - 1));
      }
      return out;
    }
    if (s.type === 'box' && s.kind === 'cloud') return cloudPoly(s, 8);
    return [{ x: -w, y: -h }, { x: w, y: -h }, { x: w, y: h }, { x: -w, y: h }];
  };
  // Rounded corners of the polygon forms (round 34b, like the rounded rectangle): one radius for all corners.
  // Per corner of DT.localPoly: the point, the unit directions to the corner before (ax, ay) and after (bx, by),
  // the lengths of those two sides (la, lb), the unit direction into the shape along the bisector (ux, uy) and
  // half the corner's angle (half, with its sin and tan).
  DT.polyCorners = function (s) {
    const P = DT.localPoly(s), n = P.length;
    return P.map(function (p, i) {
      const a = P[(i + n - 1) % n], b = P[(i + 1) % n];
      const la = Math.hypot(a.x - p.x, a.y - p.y) || 1e-12, lb = Math.hypot(b.x - p.x, b.y - p.y) || 1e-12;
      const ax = (a.x - p.x) / la, ay = (a.y - p.y) / la, bx = (b.x - p.x) / lb, by = (b.y - p.y) / lb;
      const half = Math.acos(Math.max(-1, Math.min(1, ax * bx + ay * by))) / 2, ul = Math.hypot(ax + bx, ay + by) || 1;
      return { x: p.x, y: p.y, ax: ax, ay: ay, bx: bx, by: by, la: la, lb: lb, ux: (ax + bx) / ul, uy: (ay + by) / ul,
        half: half, sin: Math.sin(half), tan: Math.tan(half) };
    });
  };
  // The largest corner radius a box can take: half the shorter side of a rectangle; for a polygon the radius at which
  // the rounding of one corner (R / tan(half its angle) along each side) reaches the middle of one of its sides.
  DT.maxCornerR = function (s) {
    if (s.type !== 'box') return 0;
    if (s.kind === 'rect' || s.kind === 'round') return Math.min(s.w, s.h) / 2;
    if (!DT.POLY_KINDS.has(s.kind)) return 0;
    let m = Infinity;
    for (const c of DT.polyCorners(s)) m = Math.min(m, (c.tan * Math.min(c.la, c.lb)) / 2);
    return m;
  };
  // The arcs of a rounded polygon (DT.cornerR): per corner where it leaves the side from the corner before (t0) and
  // joins the next side (t1), its centre (cx, cy), radius r, start angle a0 and signed sweep (less than half a turn).
  DT.polyArcs = function (s) {
    const r = DT.cornerR(s);
    return DT.polyCorners(s).map(function (c) {
      const t = r / c.tan, d = r / c.sin, cx = c.x + c.ux * d, cy = c.y + c.uy * d;
      const t0 = { x: c.x + c.ax * t, y: c.y + c.ay * t }, t1 = { x: c.x + c.bx * t, y: c.y + c.by * t };
      const a0 = Math.atan2(t0.y - cy, t0.x - cx), sw = Math.atan2(t1.y - cy, t1.x - cx) - a0;
      return { r: r, t0: t0, t1: t1, cx: cx, cy: cy, a0: a0, sweep: Math.atan2(Math.sin(sw), Math.cos(sw)) };
    });
  };
  // DT.localPoly with the rounded corners of a polygon form as short straight pieces (hit-testing, snapping onto the
  // line, Combine); steps(r, sweep): the number of pieces per arc (default one per 5°). Anything else: DT.localPoly.
  DT.roundedPoly = function (s, steps) {
    if (!(s.type === 'box' && DT.POLY_KINDS.has(s.kind) && DT.cornerR(s) > 0)) return DT.localPoly(s);
    const out = [];
    for (const A of DT.polyArcs(s)) {
      const n = Math.max(1, steps ? steps(A.r, A.sweep) : Math.ceil(Math.abs(A.sweep) / (Math.PI / 36)));
      for (let i = 0; i <= n; i++) { const a = A.a0 + (A.sweep * i) / n; out.push({ x: A.cx + A.r * Math.cos(a), y: A.cy + A.r * Math.sin(a) }); }
    }
    return out;
  };
  // the four corners of the (rotated) bounding frame in world coordinates
  DT.frame = function (s) {
    if (s.type === 'conv') return DT.convFrame(s); // round 50: the body of a conveyor
    if (s.type === 'call') return DT.callFrame(s); // round 64: the text part of a callout
    const z = DT.size(s), w = z.w / 2, h = z.h / 2;
    return [{ x: -w, y: -h }, { x: w, y: -h }, { x: w, y: h }, { x: -w, y: h }].map(function (p) { return DT.toWorld(s, p); });
  };
  // axis-aligned bounding box in world coordinates
  DT.aabb = function (s) {
    if (s.type === 'poly') return s.pipe ? DT.pipeBox(s) : DT.polyBox(s); // a pipe (round 31): its outline and label
    if (s.type === 'snap') return { x: s.x, y: s.y, w: 0, h: 0 };
    if (s.type === 'conv') return DT.convBox(s); // round 50: its body, motor and label
    if (s.type === 'call') return DT.callBox(s); // round 64: the text, the leader and its tip
    let pts;
    if (s.type === 'line') pts = DT.linePts(s);
    else if (s.type === 'free') pts = s.pts.map(function (p) { return { x: p[0], y: p[1] }; });
    else if (s.type === 'path') pts = [].concat.apply([], s.rings).map(function (p) { return { x: p[0], y: p[1] }; });
    else if (s.type === 'dim') {
      const g = DT.dimGeom(s);
      pts = [{ x: s.x1, y: s.y1 }, { x: s.x2, y: s.y2 }, g.a, g.b].concat(DT.frame(DT.dimLabel(s)));
    } else pts = DT.frame(s);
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
  DT.distSeg = distSeg;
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
    if (s.type === 'snap') return Math.hypot(p.x - s.x, p.y - s.y) <= DT.SNAP_R / DT.view.zoom + tol; // its mark, the same size at every zoom
    const sw = (s.strokeWidth || 0) / 2;
    if (s.type === 'line') {
      const q = DT.linePts(s);
      for (let i = 1; i < q.length; i++) if (distSeg(p, q[i - 1], q[i]) <= tol + sw) return true;
      return false;
    }
    if (s.type === 'dim') {
      const g = DT.dimGeom(s), lab = DT.dimLabel(s), q = DT.toLocal(lab, p);
      if (Math.abs(q.x) <= lab.w / 2 + tol && Math.abs(q.y) <= lab.h / 2 + tol) return true;
      return distSeg(p, g.a, g.b) <= tol + sw || distSeg(p, { x: s.x1, y: s.y1 }, g.a) <= tol + sw ||
        distSeg(p, { x: s.x2, y: s.y2 }, g.b) <= tol + sw;
    }
    if (s.type === 'free') {
      const pts = s.pts.map(function (q) { return { x: q[0], y: q[1] }; });
      for (let i = 1; i < pts.length; i++) if (distSeg(p, pts[i - 1], pts[i]) <= tol + sw) return true;
      return !!s.closed && (s.fill !== 'none' || !!DT.hatchOf(s)) && inPoly(p, pts);
    }
    if (s.type === 'path') { // combined shape: outer rings and holes
      let inside = false;
      for (const r of s.rings) {
        const pts = r.map(function (q) { return { x: q[0], y: q[1] }; });
        for (let i = 0; i < pts.length; i++) if (distSeg(p, pts[i], pts[(i + 1) % pts.length]) <= tol + sw) return true;
        if (inPoly(p, pts)) inside = !inside;
      }
      return inside && (s.fill !== 'none' || !!DT.hatchOf(s));
    }
    if (s.pipe) return DT.pipeHit(s, p, tol); // a pipe (round 31): all of it
    if (s.type === 'conv') return DT.convHit(s, p, tol); // a conveyor (round 50): all of it
    if (s.type === 'call') return DT.callHit(s, p, tol); // a callout (round 64): the text part, the leader, the tip
    if (s.type === 'poly') { // free shape: its line, or inside a filled (or labelled) closed one, even-odd
      let inside = false;
      for (const pts of DT.polyFlat(s)) {
        for (let i = 1; i < pts.length; i++) if (distSeg(p, pts[i - 1], pts[i]) <= tol + sw) return true;
        if (s.closed && inPoly(p, pts)) inside = !inside;
      }
      return inside && ((s.fill && s.fill !== 'none') || !!s.text || !!DT.hatchOf(s)); // round 53: a hatched shape inside too
    }
    const l = DT.toLocal(s, p), poly = DT.roundedPoly(s); // a rounded polygon: its rounded line (round 34b)
    if (s.type === 'text' || DT.isPic(s)) { // the whole area can be grabbed
      const z = DT.size(s);
      if (!(Math.abs(l.x) <= z.w / 2 + tol && Math.abs(l.y) <= z.h / 2 + tol)) return false;
      if (!DT.hasClip || !DT.hasClip(s)) return true;
      const q = DT.clipLocal(s); // free crop (round 35): inside its outline, or near it
      if (inPoly(l, q)) return true;
      for (let i = 0; i < q.length; i++) if (distSeg(l, q[i], q[(i + 1) % q.length]) <= tol) return true;
      return false;
    }
    let edge = Infinity;
    for (let i = 0; i < poly.length; i++) edge = Math.min(edge, distSeg(l, poly[i], poly[(i + 1) % poly.length]));
    if (edge <= tol + sw) return true;
    return (s.fill !== 'none' || !!s.text || !!DT.hatchOf(s)) && inPoly(l, poly);
  };

  // ---------- snap points (round 23) ----------
  // { id, type: 'snap', x, y, name } : a point of its own that everything snaps to, for example the entry of a
  // tank grouped with the tank. Drawn on the screen only (render.js), never exported; its mark is SNAP_R
  // screen pixels at every zoom. name: optional, shown beside the mark and in the snap hint.
  DT.SNAP_R = 6;
  DT.SNAP_COLOR = '#c026d3';

  // ---------- construction lines (round 19) ----------
  // Endless helper lines like AutoCAD's XLINE: { id, x, y, dx, dy } through the first clicked point
  // (x, y) in the direction (dx, dy) (length 1). Round 19b (his wish): the first point is the line's only
  // snap point of its own, and the X / Y fields move the line by it (the second click only gives the
  // direction; lines from round 19 may still hold it as x2, y2, which is ignored).
  DT.xlineById = function (id) { return (DT.doc.xlines || []).find(function (x) { return x.id === id; }); };
  // Its two turning handles (round 19d, his wish): only while it is selected, one on each side of its
  // point, XLINE_HANDLE screen pixels away (so they can be reached at every zoom). Not snap points;
  // dragging one turns the line around its point, dragging the point moves the line.
  DT.XLINE_HANDLE = 60;
  DT.xlineHandles = function (x) {
    const k = DT.XLINE_HANDLE / DT.view.zoom;
    return [{ x: x.x + x.dx * k, y: x.y + x.dy * k, side: 1 }, { x: x.x - x.dx * k, y: x.y - x.dy * k, side: -1 }];
  };
  // through a towards b (without id)
  DT.makeXline = function (a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy);
    return { x: a.x, y: a.y, dx: dx / l, dy: dy / l };
  };
  // distance of point p from construction line x
  DT.xlineDist = function (x, p) { return Math.abs((p.x - x.x) * x.dy - (p.y - x.y) * x.dx); };
  // the piece of construction line x that crosses rectangle r (world units), as a long segment
  DT.xlineSeg = function (x, r) {
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2, k = Math.hypot(cx - x.x, cy - x.y) + r.w + r.h;
    return [{ x: x.x - x.dx * k, y: x.y - x.dy * k }, { x: x.x + x.dx * k, y: x.y + x.dy * k }];
  };
  // where construction line x crosses segment a-b (b missing: the whole line through a in direction
  // (a.dx, a.dy), another construction line); null if nowhere
  DT.xlineCross = function (x, a, b) {
    const ux = b ? b.x - a.x : a.dx, uy = b ? b.y - a.y : a.dy, den = x.dy * ux - x.dx * uy;
    if (Math.abs(den) < 1e-12 * Math.hypot(ux, uy)) return null; // parallel
    const s = ((x.x - a.x) * x.dy - (x.y - a.y) * x.dx) / den; // along a-b: 0 at a, 1 at b
    if (b && (s < -1e-9 || s > 1 + 1e-9)) return null;
    return { x: a.x + ux * s, y: a.y + uy * s };
  };

  // ---------- real-world units ----------
  function trim(n, d) { return String(parseFloat(n.toFixed(d))); }
  // world length -> text in the document unit, e.g. "12.5 m". decimals (dimensions): fixed number of
  // places, zeros kept as in CAD ("12.50 m"); missing or null = as many as needed, at most 3 / 2 / 1.
  DT.fmt = function (worldLen, withUnit, decimals) {
    const u = DT.doc.unit, v = (worldLen * DT.doc.mmPerUnit) / DT.UNITS[u];
    const t = decimals >= 0 && decimals !== null ? v.toFixed(decimals) : trim(v, u === 'm' ? 3 : u === 'cm' ? 2 : 1);
    return withUnit === false ? t : t + ' ' + u;
  };
  // world area -> text in the document unit squared, e.g. "52.36 m²"
  DT.fmtArea = function (worldArea) {
    const u = DT.doc.unit, v = (worldArea * DT.doc.mmPerUnit * DT.doc.mmPerUnit) / (DT.UNITS[u] * DT.UNITS[u]);
    const d = (u === 'm' ? 2 : u === 'cm' ? 1 : 0) + (v < 1 ? 2 : 0);
    return trim(v, d) + ' ' + u + '²';
  };
  DT.parseNum = function (str) { return parseFloat(String(str).replace(',', '.').trim()); };
  // A typed calculation (round 17b): numbers with comma or point, each with an optional unit, + - * /
  // and brackets ("38+3", "2 m + 50 cm", "12,5/2"). unitK(u) is the factor of unit u ('' = none given)
  // or NaN where units make no sense. NaN if the text is not a calculation.
  DT.calc = function (str, unitK) {
    const s = String(str).toLowerCase().replace(/\s+/g, '');
    let i = 0;
    const num = function () {
      const m = /^(\d+(?:[.,]\d*)?|[.,]\d+)(mm|cm|m)?/.exec(s.slice(i));
      if (!m) return NaN;
      i += m[0].length;
      return parseFloat(m[1].replace(',', '.')) * unitK(m[2] || '');
    };
    const factor = function () {
      if (s[i] === '-') { i++; return -factor(); }
      if (s[i] === '+') { i++; return factor(); }
      if (s[i] !== '(') return num();
      i++;
      const v = sum();
      if (s[i] !== ')') return NaN;
      i++;
      return v;
    };
    const term = function () {
      let v = factor();
      while (s[i] === '*' || s[i] === '/') { const op = s[i++], w = factor(); v = op === '*' ? v * w : v / w; }
      return v;
    };
    const sum = function () {
      let v = term();
      while (s[i] === '+' || s[i] === '-') { const op = s[i++], w = term(); v = op === '+' ? v + w : v - w; }
      return v;
    };
    const v = s ? sum() : NaN;
    return i === s.length && isFinite(v) ? v : NaN;
  };
  // text typed by the user -> world length. Accepts "12,5", an optional unit ("3.2 m") and calculations.
  DT.parseLen = function (str) {
    const u = DT.doc.unit, v = DT.calc(str, function (k) { return k ? DT.UNITS[k] / DT.UNITS[u] : 1; }); // in the drawing's unit
    return (v * DT.UNITS[u]) / DT.doc.mmPerUnit;
  };
  // an angle in degrees (no units)
  DT.parseAngle = function (str) { return DT.calc(str, function (k) { return k ? NaN : 1; }); };

  // A typed value of a size, angle or position field: "30" = 30, "+30" = 30 more than now, "-30" = 30
  // less, "=-30" = exactly -30. now = the current value; parse turns the typed text into a value.
  DT.parseEntry = function (str, now, parse) {
    const t = String(str).trim(), c = t.charAt(0);
    if (c === '=') return parse(t.slice(1));
    if (c !== '+' && c !== '-') return parse(t);
    const v = parse(t); // "-30" = -30, so now + v; also "+30-5"
    return isNaN(v) ? NaN : now + v;
  };

  // ---------- coordinates (X to the right, Y up, as in CAD) ----------
  // The zero point of the drawing in world units (world y runs down on the screen, so Y = -(y - origin.y)).
  DT.originOf = function () { return DT.doc.origin || { x: 0, y: 0 }; };
  // world point -> X and Y as world lengths from the zero point (DT.fmt turns them into real units)
  DT.coordOf = function (p) { const o = DT.originOf(); return { x: p.x - o.x, y: o.y - p.y }; };
  // The first plan or picture in an empty drawing puts the zero point at its bottom left corner (s: the
  // new shape, not yet in the drawing). A zero point set by hand in the empty drawing stays.
  DT.firstOrigin = function (s) {
    const o = DT.originOf();
    if (DT.doc.shapes.length || o.x || o.y) return;
    const b = DT.aabb(s);
    DT.doc.origin = { x: b.x, y: b.y + b.h };
  };
  // The point of the selection that the X and Y fields show: the first point of a single line, arrow,
  // bent line or dimension, otherwise the bottom left corner of the frame around all of it.
  DT.refPoint = function (shapes) {
    const s = shapes[0];
    if (shapes.length === 1 && (s.type === 'line' || s.type === 'dim' || s.type === 'conv' || s.type === 'call')) return { x: s.x1, y: s.y1 }; // a conveyor: its start (round 50); a callout: its tip (round 64)
    const b = DT.boundsOf(shapes);
    return b && { x: b.x, y: b.y + b.h };
  };

  // bounding box of several shapes together (null if empty)
  DT.boundsOf = function (shapes) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const s of shapes) {
      const b = DT.aabb(s);
      x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h);
    }
    return x0 === Infinity ? null : { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  };

  // union of everything that is drawn, in world coordinates (null if empty)
  DT.contentBounds = function (shapes) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const add = function (b, pad) {
      x0 = Math.min(x0, b.x - pad); y0 = Math.min(y0, b.y - pad);
      x1 = Math.max(x1, b.x + b.w + pad); y1 = Math.max(y1, b.y + b.h + pad);
    };
    for (const s of shapes) if (s.type !== 'snap') add(DT.aabb(s), s.type === 'plan' ? 0 : 5 + (s.strokeWidth || 0) + DT.shadowPad(s)); // snap points are only on the screen
    if (x0 === Infinity) return null;
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  };
})();
