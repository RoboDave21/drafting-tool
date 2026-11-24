'use strict';
/*
 * tools-style-keys.js - which style keys each kind of object takes (ACCEPTS, DT.accepts), the value it is drawn with
 * (DT.drawnStyle), applying a style (DT.applyTo), the style of the next shape (withShadow), the style Copy style takes
 * (styleOf), the kinds of objects (DT.kindOf) and all of one kind (DT.selectKind, DT.styleToKind), the style memory of
 * the tool that draws a kind (DT.styleToolOf, DT.rememberStyle). No state. Moved out of tools.js in round 73.
 */
(function () {
  const DT = window.DT, T = DT.toolsShared || (DT.toolsShared = {}); // what tools.js and the tools-*.js files share (round 73)

  // Apply style values to one shape; values that make no sense for its type are skipped.
  // For dimensions "fill" is the background behind the text; for freehand lines it only shows
  // when the line is closed.
  const SHADOW = ['shadow', 'shadowColor', 'shadowDist']; // every type except plans (round 18)
  const HATCH = DT.HATCH_KEYS; // round 53: closed shapes, pipes and conveyors (hatch.js)
  const ACCEPTS = {
    box: ['kind', 'bump', 'stroke', 'strokeOpacity', 'strokeWidth', 'autoW', 'dash', 'fill', 'fillOpacity', 'textH', 'textAuto', 'textColor', 'bold', 'italic', 'underline', 'align', 'valign'].concat(SHADOW, HATCH),
    text: ['stroke', 'strokeOpacity', 'strokeWidth', 'autoW', 'dash', 'fill', 'fillOpacity', 'textH', 'textAuto', 'textColor', 'bold', 'italic', 'underline', 'align'].concat(SHADOW),
    line: ['stroke', 'strokeOpacity', 'strokeWidth', 'autoW', 'dash', 'arrowStart', 'arrowEnd', 'arrowType'].concat(SHADOW),
    dim: ['stroke', 'strokeOpacity', 'strokeWidth', 'autoW', 'fill', 'fillOpacity', 'textH', 'textAuto', 'textColor', 'bold', 'italic', 'underline', 'decimals', 'arrowType'].concat(SHADOW), // round 66: arrowType
    free: ['stroke', 'strokeOpacity', 'strokeWidth', 'autoW', 'dash', 'fill', 'fillOpacity', 'smooth'].concat(SHADOW, HATCH),
    path: ['stroke', 'strokeOpacity', 'strokeWidth', 'autoW', 'dash', 'fill', 'fillOpacity'].concat(SHADOW, HATCH),
    // free shapes (round 20, Edit points): open ones take arrowheads, closed ones a fill and a label
    poly: ['stroke', 'strokeOpacity', 'strokeWidth', 'autoW', 'dash', 'fill', 'fillOpacity', 'arrowStart', 'arrowEnd', 'arrowType', 'textH', 'textAuto', 'textColor', 'bold', 'italic', 'underline', 'align', 'valign'].concat(SHADOW, HATCH),
    // pipes (round 31): line colour, width and type for the outline, a fill between the outlines, the text style of the label
    pipe: ['stroke', 'strokeOpacity', 'strokeWidth', 'autoW', 'dash', 'fill', 'fillOpacity', 'textH', 'textAuto', 'textColor', 'bold', 'italic', 'underline'].concat(SHADOW, HATCH),
    // conveyors (round 50): the outline's colour, width (Auto as pipes) and type, a fill inside, the label's text style
    conv: ['stroke', 'strokeOpacity', 'strokeWidth', 'autoW', 'dash', 'fill', 'fillOpacity', 'textH', 'textAuto', 'textColor', 'bold', 'italic', 'underline'].concat(SHADOW, HATCH),
    // callouts (round 64): the leader, circle and line in the line colour, a background (Fill), the text style, a note's arrowhead
    call: ['stroke', 'strokeOpacity', 'strokeWidth', 'autoW', 'fill', 'fillOpacity', 'textH', 'textAuto', 'textColor', 'bold', 'italic', 'underline', 'arrowType'].concat(SHADOW),
    // round 35: the see-through colour and Fill inside (its clicked areas, inSeeds, are not a style)
    image: ['opacity', 'whiteKey', 'colors', 'bwLevel', 'tint', 'keyColor', 'keyAuto', 'keyTol', 'inFill', 'inFillOpacity', 'inFillMode', 'inGap'].concat(SHADOW),
    plan: ['opacity', 'colors', 'bwLevel', 'tint', 'lineW'],
    snap: [] // a snap point (round 23) has no style
  };
  function acceptsOf(s) { return ACCEPTS[s.pipe ? 'pipe' : s.type] || []; }
  DT.accepts = function (s, k) { return acceptsOf(s).indexOf(k) >= 0; };
  // what a shape without a stored value is drawn with
  const DRAWN = { autoW: false, strokeOpacity: 1, fill: 'none', fillOpacity: 1, dash: 'solid', textH: 3.5, bold: false, italic: false, underline: false, align: '', valign: '',
    decimals: null, opacity: 1, whiteKey: false, colors: '', tint: '', arrowType: 'filled', keyColor: '', keyAuto: false, inFill: '', inFillOpacity: 1, inFillMode: 'all',
    hatch: '' }; // round 53: the other hatch keys: DT.HATCH_STD
  // The value of style key k that shape s is drawn with (round 21b): stored, or the default it is drawn with when
  // nothing is stored. Undefined when s does not take k or does not show it (the fill of a line or an open
  // polyline, the bumps of a box that is no cloud, the shadow colour and distance while it has no shadow).
  // The bars show this and Copy style copies it, so neither shows nor carries a value the shape does not have.
  DT.drawnStyle = function (s, k) {
    if (!DT.accepts(s, k)) return undefined;
    if ((k === 'fill' || k === 'fillOpacity') && !DT.isClosed(s) && s.type !== 'text' && s.type !== 'dim' && !s.pipe && s.type !== 'conv' && s.type !== 'call') return undefined;
    if (k === 'bump' && s.kind !== 'cloud') return undefined;
    if (k === 'arrowType' && s.type === 'call') return DT.callArrow(s); // round 135: a note's end (missing = filled), a number's (missing = dot); a height mark none
    if (k === 'arrowType' && s.type === 'dim') return s.arrowType || 'filled'; // round 66: a dimension always shows its two heads
    if (k === 'arrowType' && (!(s.arrowStart || s.arrowEnd) || s.closed)) return undefined; // no arrowheads shown (round 27)
    if ((k === 'shadowColor' || k === 'shadowDist') && !DT.shadowOf(s)) return undefined;
    if (HATCH.indexOf(k) >= 0) { // round 53: only where a hatch can show; its settings only while it has one
      if (!DT.canHatch(s)) return undefined;
      if (k === 'hatch') return DT.hatchOf(s);
      if (!DT.hatchOf(s)) return undefined;
      if (k === 'hatchAuto') return !!s.hatchAuto; // round 53d: missing = off (a hatch drawn before keeps its width)
      return s[k] != null ? s[k] : DT.HATCH_STD[k];
    }
    // round 43: an Auto pipe's width as it is drawn now (round 50: a conveyor's too; round 75: every Auto width and text)
    if ((k === 'strokeWidth' || k === 'textH') && (s.autoW || s.textAuto)) DT.syncAuto(s);
    if (k === 'autoW' || k === 'textAuto') return !!s[k]; // round 75: missing = off (drawn before: its mm on paper)
    if (s[k] != null) return s[k];
    if (k === 'textColor') return DT.textColorOf(s);
    if (k === 'bump') return DT.BUMP;
    if (k === 'bwLevel') return DT.BW_LEVEL;
    if (k === 'lineW') return DT.PLAN_LINE;
    if (k === 'keyTol') return DT.keyColorOf(s) ? DT.KEY_TOL : undefined; // round 35: only with a see-through colour
    if (k === 'inGap') return DT.inFillOf(s) ? DT.IN_GAP : undefined;
    if (k === 'shadow') return '';
    if (k === 'shadowColor') return DT.SHADOW_COLOR;
    if (k === 'shadowDist') return DT.SHADOW_DIST;
    return DRAWN[k];
  };
  // the shadow of the style for the next shape (none: nothing stored)
  function withShadow(s) {
    const st = DT.style;
    s.sizeRules = DT.SIZE_RULES; // round 58: drawn with the new size rules (arrowheads of lines, arrows and dimensions; core-geom.js DT.newRules)
    if (st.shadow) { s.shadow = st.shadow; s.shadowColor = st.shadowColor; s.shadowDist = st.shadowDist; }
    if (st.strokeOpacity != null && st.strokeOpacity < 1) s.strokeOpacity = st.strokeOpacity; // round 54: the line opacity the tool remembers (missing = 100 %)
    if (st.hatch && DT.hatchDef(st.hatch)) for (const k of HATCH) s[k] = st[k]; // round 53: the hatch the tool remembers
    DT.autoFromStyle(s, st); // round 75: Auto text and width as the tool remembers them, sized at once
    return s;
  }
  DT.applyTo = function (s, p) {
    const ok = acceptsOf(s);
    for (const k in p) {
      if (ok.indexOf(k) < 0) continue;
      if (k === 'arrowType' && DT.isHeight(s)) continue; // round 135: a height mark has no end
      // no "no line" for shapes that consist only of their line
      if (k === 'stroke' && p[k] === 'none' && (s.type === 'line' || s.pipe || s.type === 'conv' || s.type === 'call' || s.type === 'dim' || ((s.type === 'free' || s.type === 'poly') && !s.closed))) continue;
      // a shadow switched on where there was none starts as the standard one (round 21b, his report: it kept the
      // colour and distance of an older shadow, or none, and the menu showed another one)
      if (k === 'shadow' && p.shadow && !DT.shadowOf(s)) { s.shadowColor = DT.SHADOW_COLOR; s.shadowDist = DT.SHADOW_DIST; }
      // round 53: a hatch switched on where there was none starts with the standard settings, like a new shadow (the patch's own ones follow)
      if (k === 'hatch' && p.hatch && !DT.hatchOf(s)) Object.assign(s, DT.HATCH_STD);
      // round 43: a width chosen for a pipe is a fixed width (round 50: a conveyor too; round 75: every object, and a text
      // height chosen turns Auto text off)
      if (k === 'strokeWidth' && !('autoW' in p)) delete s.autoW;
      if (k === 'textH' && !('textAuto' in p)) delete s.textAuto;
      if (k === 'autoW' || k === 'textAuto') { if (p[k]) s[k] = true; else delete s[k]; continue; } // off keeps the size it has
      s[k] = p[k];
      if (k === 'smooth') DT.resmooth(s);
    }
    DT.syncAuto(s); // round 75: Auto on sizes it at once
  };
  const BRUSH_KEYS = ['stroke', 'strokeOpacity', 'strokeWidth', 'autoW', 'dash', 'fill', 'fillOpacity', 'textH', 'textAuto', 'textColor', 'bold', 'italic', 'underline', 'align', 'valign', 'smooth',
    'opacity', 'whiteKey', 'colors', 'bwLevel', 'tint', 'lineW', 'decimals', 'bump', 'shadow', 'shadowColor', 'shadowDist', 'arrowType',
    'keyColor', 'keyAuto', 'keyTol', 'inFill', 'inFillOpacity', 'inFillMode', 'inGap'].concat(DT.HATCH_KEYS); // round 53: the hatch too
  // the style Copy style takes from s, as it is drawn (round 21b): "Auto" decimals, "Original" colours and "no shadow"
  // are copied too; a fill that does not show (an open line) is not. null when s has none (a snap point).
  function styleOf(s) {
    const st = {};
    for (const k of BRUSH_KEYS) {
      const v = DT.drawnStyle(s, k);
      if (v !== undefined) st[k] = v;
    }
    return Object.keys(st).length ? st : null;
  }
  // ---------- all objects of one kind (round 24): select them, or give them the style of one ----------
  // The kind is what the user drew it as: a rectangle, a cloud, a line, an arrow, a dimension ... Members of
  // groups count (like a Ctrl + click pick), locked objects too (style changes work on them).
  const KIND_NAMES = { rect: 'rectangles', round: 'rounded rectangles', ellipse: 'circles and ovals', triangle: 'triangles',
    rtriangle: 'right-angled triangles', diamond: 'diamonds', pentagon: 'pentagons', hexagon: 'hexagons', octagon: 'octagons', cloud: 'revision clouds', line: 'lines', arrow: 'arrows', arc: 'bent lines', pline: 'polylines', pipe: 'pipes', conv: 'conveyors', call: 'callouts', height: 'height marks',
    poly: 'free shapes', dim: 'dimensions', text: 'texts', free: 'freehand lines', path: 'combined shapes', image: 'images',
    plan: 'plans', pdf: 'PDF pages', snap: 'snap points' };
  DT.kindOf = function (s) {
    const k = s.type === 'box' ? s.kind : s.type === 'line' ? (DT.arcOf(s) ? 'arc' : s.arrowStart || s.arrowEnd ? 'arrow' : 'line')
      : s.type === 'poly' ? (s.pipe ? 'pipe' : s.closed ? 'poly' : 'pline') : s.type === 'plan' && !DT.isPlan(s) ? 'pdf' : DT.isHeight(s) ? 'height' : s.type; // round 81: PDF pages as objects; round 114: height marks
    return { key: k, name: KIND_NAMES[k] || 'objects' };
  };
  function allOfKind(s) {
    const k = DT.kindOf(s).key;
    return DT.doc.shapes.filter(function (x) { return DT.kindOf(x).key === k; });
  }
  // the drawing tool whose style memory a shape belongs to (round 33): the tool that draws its kind; none for combined
  // shapes, pictures, plans and snap points. Closed free shapes (Edit points, closed polylines) go with the polyline.
  const KIND_TOOL = { poly: 'pline' };
  DT.styleToolOf = function (s) {
    const k = DT.kindOf(s).key, t = DT.styleMemoryOf(KIND_TOOL[k] || k);
    return DT.STYLE_TOOLS.indexOf(t) >= 0 ? t : null;
  };
  // A style change on selected shapes also becomes the memory of the tool that draws each of them (round 33, only that
  // tool): keys is the patch that was applied. The first selected shape of a kind wins (it is what the bar shows).
  // A line that gets arrowheads is an arrow afterwards, so Ends changed on a line go to the Arrow tool, not the Line tool.
  DT.rememberStyle = function (sel, keys) {
    const ks = Object.keys(keys);
    if (ks.some(function (k) { return SHADOW.indexOf(k) >= 0; })) for (const k of SHADOW) if (ks.indexOf(k) < 0) ks.push(k);
    if (ks.some(function (k) { return HATCH.indexOf(k) >= 0; })) for (const k of HATCH) if (ks.indexOf(k) < 0) ks.push(k); // round 53: all of the hatch
    for (const pair of [['strokeWidth', 'autoW'], ['textH', 'textAuto']]) { // round 75: a size and its Auto go together
      if (ks.indexOf(pair[0]) >= 0 || ks.indexOf(pair[1]) >= 0) for (const k of pair) if (ks.indexOf(k) < 0) ks.push(k);
    }
    for (let i = sel.length - 1; i >= 0; i--) {
      const s = sel[i], t = DT.styleToolOf(s);
      if (!t) continue;
      const m = DT.toolStyle(t);
      if (s.type === 'call' && ks.indexOf('arrowType') >= 0 && DT.callArrow(s)) DT.setCallArrowMemory(s.kind, DT.callArrow(s)); // round 135: each callout kind its own end
      for (const k of ks) {
        if (k === 'arrowType' && s.type === 'call') continue;
        if (!(k in m) || !DT.accepts(s, k)) continue;
        const v = k === 'arrowStart' || k === 'arrowEnd' ? !!s[k] : k === 'arrowType' ? s[k] || 'filled' : DT.drawnStyle(s, k);
        if (v !== undefined) m[k] = v;
      }
    }
  };
  DT.countKind = function (s) { return allOfKind(s).length; };
  DT.selectKind = function (s) {
    DT.sel = new Set(allOfKind(s).map(function (x) { return x.id; }));
    DT.refresh();
  };
  // the style of s as Copy style takes it (not its text, size, place or points) onto all objects of its kind,
  // in one undo step; it also becomes the style of the next ones
  DT.styleToKind = function (s) {
    const p = {};
    Object.assign(p, styleOf(s));
    const all = allOfKind(s);
    for (const x of all) if (x !== s) DT.applyTo(x, p);
    DT.rememberStyle([s], p); // the memory of the tool that draws this kind (round 33)
    DT.commit();
    DT.toast('All ' + all.length + ' ' + DT.kindOf(s).name + ' have this style now, and the next ones get it too. Undo brings the old styles back.', 5000);
  };

  // for tools.js
  Object.assign(T, { styleOf: styleOf, withShadow: withShadow });
})();
