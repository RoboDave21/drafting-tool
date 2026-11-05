'use strict';
/*
 * conveyor.js - conveyors (round 50): belt conveyors and screw conveyors, drawn from a start point to an end point
 * (always straight), in plan view or side view. A conveyor is its own shape type:
 *   { id, type: 'conv', x1, y1, x2, y2,                      // start and end of its centre line (world units)
 *     conv: { kind: 'belt' | 'screw', view: 'plan' | 'side',
 *             w,                                             // width in REAL mm (belt width, screw diameter)
 *             h,                                             // optional: side view height in real mm (missing = the standard one)
 *             arrows: 'off' | 'one' | 'rev' | 'both',        // arrowheads along the centre line
 *             motor: 'end' | 'start',                        // screw: where the motor sits
 *             label: true | false },
 *     text,                                                  // the label ("Conveyor 1", "Screw 1"), editable
 *     stroke, strokeWidth, autoW, dash, fill, fillOpacity, textH, textColor, bold, italic, underline, shadow … }
 * The width is fixed by the size (never by dragging): the end grips only change the length along the axis.
 * The geometry is worked out here (DT.convGeom); render.js draws it, snap.js snaps to it, tools.js draws and edits
 * it, ui.js holds the panel.
 */
(function () {
  const DT = window.DT;

  // ---------- sizes ----------
  // Belt widths: the usual DIN 22101 / ISO 251 belt widths. Side view: the drum diameter of that belt width (DIN 22101
  // series 320 / 400 / 500 / 630 / 800). Screws: the usual trough screw diameters; side view: the trough 1.2 × the screw.
  DT.CONV = {
    belt: { sizes: [600, 800, 1000, 1200, 1500], def: 800, name: 'Conveyor', word: 'Belt', drum: { 600: 320, 800: 400, 1000: 500, 1200: 630, 1500: 800 } },
    screw: { sizes: [300, 400, 500, 600, 700], def: 400, name: 'Screw', word: 'Screw' }
  };
  DT.CONV_KINDS = ['belt', 'screw'];
  function load(key, def) {
    try { const v = JSON.parse(localStorage.getItem(key)); if (v && typeof v === 'object') return v; } catch (e) { /* storage not available */ }
    return def;
  }
  // the next conveyor (remembered in the browser): type, view, the width of each type, arrows, motor end, label
  DT.convStyle = Object.assign({ kind: 'belt', view: 'plan', belt: 800, screw: 400, arrows: 'one', motor: 'end', label: true }, load('dt.conv', {}));
  if (DT.CONV_KINDS.indexOf(DT.convStyle.kind) < 0) DT.convStyle.kind = 'belt';
  for (const k of DT.CONV_KINDS) if (!(DT.convStyle[k] > 0)) DT.convStyle[k] = DT.CONV[k].def;
  DT.saveConvStyle = function () {
    try { localStorage.setItem('dt.conv', JSON.stringify(DT.convStyle)); } catch (e) { /* ignore */ }
  };
  DT.isConv = function (s) { return !!s && s.type === 'conv'; };
  // the standard side view height of a conveyor of this kind and width (real mm)
  DT.convStdHeight = function (kind, w) {
    if (kind === 'belt') return DT.CONV.belt.drum[w] || Math.max(100, Math.round(w * 0.5 / 10) * 10);
    return Math.max(50, Math.round(w * 1.2 / 10) * 10);
  };
  DT.convHeight = function (C) { return C.h > 0 ? C.h : DT.convStdHeight(C.kind, C.w); };

  // ---------- Auto line width (like the pipes' Auto width, round 43) ----------
  // 0.05 × the width on paper, at least 0.08 mm, at most 0.35 mm, in steps of 0.01 mm: an 800 belt is 0.1 mm at 1:400,
  // 0.2 mm at 1:200, 0.35 mm at 1:100. The detail lines (drums, flights, belts' drums in the side view) are 0.6 of it.
  DT.CONV_AUTO = { k: 0.05, min: 0.08, max: 0.35 };
  DT.convAutoWidth = function (w) {
    const A = DT.CONV_AUTO, v = ((w || 0) / (DT.doc.mmPerUnit || 1)) * A.k;
    return Math.round(Math.min(A.max, Math.max(A.min, v)) * 100) / 100;
  };
  DT.convSyncW = function (s) {
    if (s && s.autoW && s.conv) { const w = DT.convAutoWidth(s.conv.w); if (s.strokeWidth !== w) s.strokeWidth = w; }
  };
  DT.convDetailW = function (s) { return Math.max(0.05, Math.round((s.strokeWidth || 0.25) * 60) / 100); };

  // ---------- names ----------
  const AUTO_RE = /^(Conveyor|Screw) (\d+)$/;
  DT.convAutoName = function (t) { return AUTO_RE.test(String(t || '')); };
  // the next free name of this kind in the drawing ("Conveyor 3": one more than the highest number used)
  DT.convNextName = function (kind, skip) {
    const name = DT.CONV[kind].name;
    let n = 0;
    for (const s of DT.doc.shapes) {
      if (s.type !== 'conv' || s === skip) continue;
      const m = AUTO_RE.exec(String(s.text || ''));
      if (m && m[1] === name) n = Math.max(n, +m[2]);
    }
    return name + ' ' + (n + 1);
  };

  // ---------- geometry ----------
  // DT.convGeom(s): everything that is drawn, in world units:
  //   L (length), W (thickness across: the width in plan, the height in side view), u (direction), n (left normal),
  //   up (+1 / -1: the side of n that is up on the paper), ang (angle of the axis, degrees),
  //   body (drawing steps of the outline: points and arcs, closed), thin ([[a, b], …] detail lines), circles ([{c, r}],
  //   thin), arrows ([{ tip, d (direction +1 / -1 along u), len, half }]), motor ({ c, r, shaft: [a, b] } or null),
  //   label ({ x, y, rot, w, h, text, inside } or null), corners (the four corners of the body frame).
  const P = function (x, y) { return { x: x, y: y }; };
  DT.convGeom = function (s) {
    DT.convSyncW(s);
    const C = s.conv, k = 1 / (DT.doc.mmPerUnit || 1);
    const dx = s.x2 - s.x1, dy = s.y2 - s.y1, L = Math.hypot(dx, dy);
    const u = L > 1e-12 ? P(dx / L, dy / L) : P(1, 0), n = P(-u.y, u.x);
    const side = C.view === 'side', Wp = (C.w || 0) * k, W = side ? DT.convHeight(C) * k : Wp;
    const ang = (Math.atan2(u.y, u.x) * 180) / Math.PI;
    const up = n.y < -1e-9 || (Math.abs(n.y) <= 1e-9 && n.x < 0) ? 1 : -1; // n * up points up on the paper (a vertical one: to the left)
    // local (a along the axis from the start, b across, + = up on the paper) -> world
    const at = function (a, b) { return P(s.x1 + u.x * a + n.x * b * up, s.y1 + u.y * a + n.y * b * up); };
    const G = { L: L, W: W, Wp: Wp, u: u, n: n, up: up, ang: ang, body: [], thin: [], circles: [], arrows: [], motor: null, label: null, at: at,
      corners: [at(0, W / 2), at(L, W / 2), at(L, -W / 2), at(0, -W / 2)] };
    if (L <= 1e-12) return G;
    const h = W / 2, th = Math.atan2(u.y, u.x);
    // the band the label, the arrows and the flights use (the centre line; the screw's flights in the side view sit low)
    let mid = 0, band = W;
    if (C.kind === 'belt' && !side) {
      G.body = [at(0, h), at(L, h), at(L, -h), at(0, -h)];
      const d = Math.min(W * 0.3, L * 0.2), o = W * 0.12; // the drums: a line across near each end, a little wider than the belt
      G.thin.push([at(d, h + o), at(d, -h - o)], [at(L - d, h + o), at(L - d, -h - o)]);
      G.arrowFrom = d; G.arrowTo = L - d;
    } else if (C.kind === 'belt') { // side view: the upper and the return belt round a drum at each end
      const R = Math.min(h, L / 2), c1 = at(R, 0), c2 = at(L - R, 0);
      const nA = Math.atan2(n.y * up, n.x * up); // the angle of "up"
      // the arcs: round the end drum from up through "forward" to down, round the start drum from down through "back" to up
      const fw = th, sweep = function (a0, mid) { // a0 to a0 + 180° through mid
        let d = mid - a0;
        while (d > Math.PI) d -= 2 * Math.PI;
        while (d < -Math.PI) d += 2 * Math.PI;
        return a0 + (d > 0 ? Math.PI : -Math.PI);
      };
      G.body = [at(R, R), at(L - R, R), { arc: { c: c2, r: R, a0: nA, a1: sweep(nA, fw) } }, at(R, -R),
        { arc: { c: c1, r: R, a0: nA + Math.PI, a1: sweep(nA + Math.PI, fw + Math.PI) } }];
      G.circles.push({ c: c1, r: R * 0.82 }, { c: c2, r: R * 0.82 }); // the drums inside the belt
      G.drums = [c1, c2];
      G.arrowFrom = R * 2; G.arrowTo = L - R * 2;
    } else { // a screw: the trough (or tube) with slanted flights
      G.body = [at(0, h), at(L, h), at(L, -h), at(0, -h)];
      if (side) { band = Math.min(W, Wp); mid = -h + band / 2; } // side view: the screw lies in the bottom of the trough
      G.arrowFrom = 0; G.arrowTo = L;
    }
    // the motor of a screw: a circle with an M beyond the motor end, on a short shaft
    if (C.kind === 'screw') {
      const r = band * 0.42, gap = band * 0.14, back = C.motor === 'start';
      const a0 = back ? 0 : L, sg = back ? -1 : 1, cc = at(a0 + sg * (gap + r), mid);
      G.motor = { c: cc, r: r, shaft: [at(a0, mid), at(a0 + sg * gap, mid)], rot: normRot(ang) };
    }
    // the label: inside when it fits (between the drums / in the trough), else above the conveyor on the paper
    if (C.label && s.text) {
      const z = DT.textExtent({ text: s.text, textH: s.textH, bold: s.bold, italic: s.italic }), f = DT.fontMm(s), pad = f * 0.25;
      const room = C.kind === 'belt' ? (side ? W * 0.9 : W) : band;
      const inside = z.h + pad <= room * 0.85 && z.w + 4 * pad <= (G.arrowTo - G.arrowFrom) * 0.8;
      const rot = normRot(ang), lc = at(L / 2, inside ? mid : 0);
      const upv = DT.rot(0, -1, rot), d = inside ? 0 : W / 2 + f * 0.25 + z.h / 2;
      G.label = { x: lc.x + upv.x * d, y: lc.y + upv.y * d, rot: rot, w: z.w + f * 0.2, h: z.h, text: s.text, inside: inside };
      if (inside) G.gap = [L / 2 - z.w / 2 - 2 * pad, L / 2 + z.w / 2 + 2 * pad];
    }
    // the arrows: small filled heads along the band's middle, evenly spaced (at least 8 mm apart on paper), none in the
    // gap of the label
    const free = G.gap ? [G.gap] : [];
    if (C.arrows && C.arrows !== 'off') {
      const len = Math.min(3.5, Math.max(0.9, 0.45 * band)), half = Math.min(len * 0.34, band * 0.36), both = C.arrows === 'both';
      const gapB = len * 0.9, item = both ? len * 2 + gapB : len, step = Math.max(len * 6, band * 2.5, 8);
      const segs = [], from = G.arrowFrom + len * 0.6, to = G.arrowTo - len * 0.6;
      if (G.gap) { segs.push([from, G.gap[0]], [G.gap[1], to]); } else segs.push([from, to]);
      for (const sg of segs) {
        const l = sg[1] - sg[0];
        if (l < item) continue;
        const cnt2 = Math.max(1, Math.min(500, Math.floor(l / step)));
        for (let i = 0; i < cnt2; i++) {
          const c = sg[0] + (l * (i + 0.5)) / cnt2;
          if (both) {
            // both ways: two heads pointing away from each other, joined by a short shaft (reads as a double arrow)
            G.arrows.push({ tip: at(c + item / 2, mid), d: 1, len: len, half: half }, { tip: at(c - item / 2, mid), d: -1, len: len, half: half });
            G.shafts = G.shafts || [];
            G.shafts.push([at(c - gapB / 2 - len * 0.1, mid), at(c + gapB / 2 + len * 0.1, mid), Math.max(half * 0.45, 0.05)]);
          } else {
            const d = C.arrows === 'rev' ? -1 : 1;
            G.arrows.push({ tip: at(c + (d * len) / 2, mid), d: d, len: len, half: half });
          }
          free.push([c - item / 2 - len * 0.25, c + item / 2 + len * 0.25]); // the flights leave it free
        }
      }
    }
    // the flights of a screw: lines slanted by half a pitch across (pitch = the screw diameter), kept clear of the label
    // and of the arrows
    if (C.kind === 'screw') {
      const p = band, b0 = mid - band / 2, b1 = mid + band / 2, m = Math.min(band * 0.15, L * 0.1);
      const cnt = Math.min(2000, Math.floor((L - 2 * m - p / 2) / p) + 1);
      const rest = (L - 2 * m - p / 2) - (cnt - 1) * p, a0 = m + Math.max(0, rest) / 2; // centred along the trough
      for (let i = 0; i < cnt; i++) {
        const a = a0 + i * p, e = a + p / 2;
        if (free.some(function (g) { return e > g[0] && a < g[1]; })) continue;
        G.thin.push([at(a, b0), at(e, b1)]);
      }
    }
    G.mid = mid;
    return G;
  };
  // an angle kept readable (never upside down): -90 < rot <= 90
  function normRot(a) {
    let r = a;
    if (r > 90.001) r -= 180; else if (r <= -89.999) r += 180;
    return r;
  }
  DT.convLabelRot = function (G) { return normRot(G.ang); }; // the readable angle of a conveyor (label, M, turning handle)
  // the outline as points (arcs in small steps)
  DT.convOutline = function (G) { return DT.pipeFlat(G.body); };
  // the four corners of the body (the frame of a selected conveyor, DT.frame)
  DT.convFrame = function (s) { return DT.convGeom(s).corners; };
  DT.convBox = function (s) {
    const G = DT.convGeom(s);
    let pts = G.corners.slice();
    for (const l of G.thin) pts.push(l[0], l[1]);
    if (G.motor) { const c = G.motor.c, r = G.motor.r; pts.push(P(c.x - r, c.y - r), P(c.x + r, c.y + r)); }
    if (G.label) pts = pts.concat(DT.frame(G.label));
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of pts) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  };
  function inPoly(p, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
    }
    return inside;
  }
  // the whole conveyor can be clicked: its body, the motor, the label
  DT.convHit = function (s, p, tol) {
    const G = DT.convGeom(s);
    if (G.L <= 1e-12) return Math.hypot(p.x - s.x1, p.y - s.y1) <= tol;
    const o = DT.convOutline(G);
    if (inPoly(p, o)) return true;
    for (let i = 0; i < o.length; i++) if (DT.distSeg(p, o[i], o[(i + 1) % o.length]) <= tol + (s.strokeWidth || 0) / 2) return true;
    if (G.motor && Math.hypot(p.x - G.motor.c.x, p.y - G.motor.c.y) <= G.motor.r + tol) return true;
    if (G.label) { const q = DT.toLocal(G.label, p); if (Math.abs(q.x) <= G.label.w / 2 + tol && Math.abs(q.y) <= G.label.h / 2 + tol) return true; }
    return false;
  };

  // ---------- making and changing conveyors ----------
  // the record of the next conveyor (from the panel's choice)
  DT.newConvSpec = function () {
    const st = DT.convStyle;
    const C = { kind: st.kind, view: st.view === 'side' ? 'side' : 'plan', w: st[st.kind] || DT.CONV[st.kind].def, arrows: st.arrows || 'one', motor: st.motor === 'start' ? 'start' : 'end', label: st.label !== false };
    if (st.h && st.h[st.kind] > 0) C.h = st.h[st.kind]; // a side height typed with nothing selected
    return C;
  };
  // a new conveyor from a to b in the style st of the Conveyor tool (not yet in the drawing, no id)
  DT.makeConv = function (a, b, st) {
    const C = DT.newConvSpec();
    const s = { type: 'conv', x1: a.x, y1: a.y, x2: b.x, y2: b.y, conv: C, text: DT.convNextName(C.kind),
      stroke: st.stroke === 'none' ? '#111827' : st.stroke, strokeWidth: st.strokeWidth, dash: st.dash, fill: st.fill, fillOpacity: st.fillOpacity,
      textH: st.textH, textColor: st.textColor, bold: st.bold, italic: st.italic, underline: st.underline };
    if (st.autoW) { s.autoW = true; DT.convSyncW(s); }
    return s;
  };
  // a change from the panel for conveyor s: { kind, view, w, h, arrows, motor, label }. A new type gets the width chosen
  // for that type (and its auto name the next number of that type); a new width or type the standard side height.
  DT.setConv = function (s, patch) {
    const C = s.conv;
    if (patch.kind && patch.kind !== C.kind) {
      C.kind = patch.kind;
      C.w = patch.w || DT.convStyle[patch.kind] || DT.CONV[patch.kind].def;
      delete C.h;
      if (DT.convAutoName(s.text)) s.text = DT.convNextName(C.kind, s);
    } else if (patch.w > 0 && patch.w !== C.w) { C.w = patch.w; delete C.h; }
    if (patch.view) C.view = patch.view;
    if (patch.h > 0) C.h = patch.h;
    if (patch.arrows) C.arrows = patch.arrows;
    if (patch.motor) C.motor = patch.motor;
    if (patch.label != null) {
      C.label = !!patch.label;
      if (C.label && !s.text) s.text = DT.convNextName(C.kind, s);
    }
    DT.convSyncW(s);
  };
  // text for the bottom bar
  DT.convInfo = function (s) {
    const C = s.conv, G = DT.convGeom(s);
    return (C.kind === 'belt' ? 'Belt conveyor ' : 'Screw conveyor ') + (C.kind === 'belt' ? 'width ' : 'Ø ') + DT.num(C.w) + ' mm, ' +
      (C.view === 'side' ? 'side view (height ' + DT.num(DT.convHeight(C)) + ' mm)' : 'plan view') + ', length ' + DT.fmt(G.L) +
      (C.label && s.text ? ', "' + s.text + '"' : '') + '. Size, view, arrows: rest the mouse on the Conveyor tool.';
  };
})();
