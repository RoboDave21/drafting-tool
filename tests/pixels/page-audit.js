// tests/pixels/page-audit.js: runs inside the app (round 52). AUD.collect(roots) lists the controls of the open scene,
// AUD.analyze(png) measures them on one screen image of the page: the fill and the background around each control, how
// soft each edge is (a line between the two colours), where the ink (text, icon) sits inside (vOff / hOff: + = low / right,
// in screen pixels, half the difference of the free space on both sides), how much of each icon's ink lies in full pixels
// (iconSharp; for the icons drawn by the icon rule, data-px, instead: on whole pixels and how even the line is), and where a
// menu label sits against the middle of its control. AUD.iconColours: every icon's colour against its tone over its background;
// AUD.marks: every icon at its own size, the marks of the snap point, zero point and construction helpers centred (round 119).
(function () {
  const A = window.AUD = {};
  const vis = (e) => {
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
  };
  const rad = (e) => parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0;
  const name = (e) => {
    let s = e.id ? '#' + e.id : e.nodeName.toLowerCase();
    if (!e.id) {
      const p = e.closest('[id]'); if (p) s = '#' + p.id + ' ' + s;
      const t = (e.getAttribute('data-title') || e.getAttribute('title') || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 22); if (t) s += ' "' + t + '"';
      if (!t && e.dataset && (e.dataset.tool || e.dataset.v)) s += '[' + (e.dataset.tool || e.dataset.v) + ']';
    }
    return s;
  };
  let LIST = [];
  // kinds: field, track, option, tile, square, button, label, tab
  A.collect = function (rootSels) {
    const dpr = devicePixelRatio;
    const roots = [].concat(...rootSels.map((s) => Array.from(document.querySelectorAll(s)))).filter(vis);
    const seen = new Set(); LIST = [];
    const box = (e, ins) => { const r = e.getBoundingClientRect(); ins = ins || 0; return [(r.left + ins) * dpr, (r.top + ins) * dpr, (r.right - ins) * dpr, (r.bottom - ins) * dpr]; };
    const push = (e, kind, o) => {
      if (seen.has(e) || !vis(e)) return; seen.add(e);
      if (getComputedStyle(e).opacity === '0') return;
      const greyed = !!e.closest('.off, :disabled, .rowOff, .prow.off') || e.disabled;
      const inp = e.querySelector('input[type=text]');
      // round 52b: the letter (or icon) and the unit of a field, measured on their own
      const kEl = kind === 'field' ? e.querySelector(':scope > .k') : null, uEl = kind === 'field' ? e.querySelector(':scope > .u') : null;
      const kb = kEl && vis(kEl) && !kEl.querySelector('svg') && kEl.textContent.trim() ? box(kEl) : null, ub = uEl && vis(uEl) && uEl.textContent.trim() ? box(uEl) : null;
      const svgs = Array.from(e.querySelectorAll('svg')).filter(vis), icons = svgs.map((s) => box(s)), iconPx = svgs.map((s) => s.dataset.px || '');
      // round 119: the opacity icon's faint squares are lighter than the ink threshold: its drawing's box counts as its ink
      const geo = svgs.filter((s) => s.dataset.px === 'opacity' && s.querySelector('g')).map((s) => box(s.querySelector('g')));
      const txt = (e.innerText || '').trim(), ecs = getComputedStyle(e);
      const framed = kind === 'square' && parseFloat(ecs.borderTopWidth) > 0 && ecs.borderTopColor !== 'rgba(0, 0, 0, 0)' && ecs.borderTopColor !== ecs.backgroundColor; // a frame line by design
      const rec = Object.assign({ i: LIST.length, kind, name: name(e), b: box(e, o && o.inset), r: (rad(e) - ((o && o.inset) || 0)) * dpr, greyed, txt,
        framed, inp: inp && vis(inp) ? box(inp) : null, icons, iconPx, geo, kb, ub, kTxt: kb ? kEl.textContent.trim() : '', uTxt: ub ? uEl.textContent.trim() : '', cssH: e.getBoundingClientRect().height }, o || {});
      // the control a label belongs to (a menu row's label, a group word)
      if (kind === 'label' && e.closest('.prow.top')) return; // a label beside the first row of a colour grid (by design)
      if (kind === 'label') {
        let c = e.nextElementSibling; while (c && !vis(c)) c = c.nextElementSibling;
        const ctl = c && (c.matches('.fld, button, .seg, .togs, .sw') ? c : c.querySelector('.fld, button, .seg, .togs, .sw'));
        rec.ctl = ctl ? box(ctl, ctl.matches('.seg') ? 0 : 0) : null; rec.ctlName = ctl ? name(ctl) : '';
      }
      rec.parentKey = e.parentElement ? name(e.parentElement) + '@' + Math.round(e.parentElement.getBoundingClientRect().top) : '';
      LIST.push(rec); rec.el = e;
    };
    roots.forEach((root) => {
      if (root.id === 'tip') { push(root, 'tip'); root.querySelectorAll('kbd').forEach((e) => push(e, 'button')); return; } // round 83: the tooltip and its key caps
      root.querySelectorAll('.fld').forEach((e) => push(e, 'field'));
      root.querySelectorAll('.seg').forEach((e) => push(e, 'track', { tfill: getComputedStyle(e).backgroundColor.match(/[\d.]+/g).slice(0, 3).map(Number) })); // its grey (inside, the pills could be the most common colour)
      root.querySelectorAll('.seg > button').forEach((e) => push(e, 'option', { inset: 2 }));
      root.querySelectorAll('.togs > button').forEach((e) => push(e, 'tile'));
      root.querySelectorAll('.sw > *').forEach((e) => push(e, 'square'));
      root.querySelectorAll('.plbl, .grp > label:not(.fld)').forEach((e) => push(e, 'label'));
      root.querySelectorAll('.tab').forEach((e) => push(e, 'tab'));
      root.querySelectorAll('button').forEach((e) => { if (!e.closest('.fld') || e.matches('.fld button')) push(e, 'button'); });
    });
    return LIST.map((r) => { const c = Object.assign({}, r); delete c.el; return c; });
  };
  const L = (D, p) => 0.299 * D[p] + 0.587 * D[p + 1] + 0.114 * D[p + 2];
  A.analyze = async function (dataUrl) {
    const img = new Image(); img.src = dataUrl; await img.decode();
    const W = img.width, H = img.height, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0);
    const D = cx.getImageData(0, 0, W, H).data, dpr = devicePixelRatio;
    const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : (y * W + x) * 4);
    const col = (x, y) => { const p = at(x, y); return p < 0 ? null : [D[p], D[p + 1], D[p + 2]]; };
    const mode = (pts) => { const m = new Map(); let best = null, bn = 0; pts.forEach((c) => { if (!c) return; const k = c.join(','); const n = (m.get(k) || 0) + 1; m.set(k, n); if (n > bn) { bn = n; best = c; } }); return best; };
    const dist = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));
    const blend = (c, bg, fill) => { let n = 0, d = 0; for (let k = 0; k < 3; k++) { n += (c[k] - bg[k]) * (fill[k] - bg[k]); d += (fill[k] - bg[k]) ** 2; } return d ? n / d : 0; };
    const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
    const out = [];
    for (const e of LIST) {
      const [l, t, r, b] = e.b, R = Math.max(e.r, 0);
      const res = { i: e.i, kind: e.kind, name: e.name, greyed: e.greyed, framed: e.framed, iconOnly: !e.txt && e.icons.length === 1, frac: [l, t, r, b].map((v) => +(v - Math.round(v)).toFixed(2)), cssH: e.cssH };
      // fill: most common colour inside (2 device px in from the edge, outside the corners); background: 1 CSS px outside
      const inner = [];
      for (let y = Math.ceil(t + 2); y < Math.floor(b - 2); y++) for (let x = Math.ceil(l + Math.max(2, R)); x < Math.floor(r - Math.max(2, R)); x++) inner.push(col(x, y));
      const fill = e.tfill && !e.greyed ? e.tfill : mode(inner); // a greyed track is faded: its own colour is not what is painted
      const o = Math.max(1, Math.round(dpr)), ring = [];
      const xm0 = Math.ceil(l + R + 1), xm1 = Math.floor(r - R - 1), ym0 = Math.ceil(t + R + 1), ym1 = Math.floor(b - R - 1);
      for (let x = xm0; x < xm1; x++) { ring.push(col(x, Math.floor(t) - o)); ring.push(col(x, Math.ceil(b) - 1 + o)); }
      for (let y = ym0; y < ym1; y++) { ring.push(col(Math.floor(l) - o, y)); ring.push(col(Math.ceil(r) - 1 + o, y)); }
      const bg = mode(ring);
      res.fill = fill; res.bg = bg;
      // painted edges and how soft they are
      const P = { l: l, t: t, r: r, b: b };
      if (fill && bg && dist(fill, bg) >= 10 && xm1 - xm0 >= 2 && ym1 - ym0 >= 1) {
        res.edge = {};
        const side = (s) => {
          const vert = s === 't' || s === 'b', pos = { l, t, r, b }[s];
          const rows = []; for (let k = Math.floor(pos) - 2; k <= Math.floor(pos) + 1; k++) rows.push(k);
          const span = vert ? [xm0, xm1] : [ym0, ym1];
          const span2 = [span[0] + Math.floor((span[1] - span[0]) * 0.2), span[1] - Math.floor((span[1] - span[0]) * 0.2)];
          let soft = 0, painted = null, outerT = 0;
          const ts = rows.map((k) => { const a = []; for (let m = span2[0]; m < Math.max(span2[1], span2[0] + 1); m++) { const c = vert ? col(m, k) : col(k, m); if (c) a.push(blend(c, bg, fill)); } return med(a); });
          // the transition: the line(s) between clear background and clear fill
          ts.forEach((v, n) => { if (v > 0.12 && v < 0.88) { soft = Math.max(soft, Math.min(v, 1 - v) > 0.12 ? +v.toFixed(2) : 0); } });
          // painted edge: number of lines >0.5 counted from the inside
          const inside = (s === 't' || s === 'l') ? ts.map((v, n) => [rows[n], v]).find((q) => q[1] > 0.5) : ts.map((v, n) => [rows[n], v]).reverse().find((q) => q[1] > 0.5);
          painted = inside ? (s === 't' || s === 'l' ? inside[0] : inside[0] + 1) : Math.round(pos);
          return { soft, painted, ts: ts.map((v) => +v.toFixed(2)) };
        };
        ['l', 't', 'r', 'b'].forEach((s) => { const q = side(s); res.edge[s] = q.soft; P[s] = q.painted; res['ts_' + s] = q.ts; });
      } else { P.l = Math.round(l); P.t = Math.round(t); P.r = Math.round(r); P.b = Math.round(b); }
      res.p = [P.l, P.t, P.r, P.b];
      // ink: what differs from the fill by > 40 in luminance, inside the painted box
      if (fill && e.kind !== 'square' && e.kind !== 'track') {
        const lf = 0.299 * fill[0] + 0.587 * fill[1] + 0.114 * fill[2];
        // ink: differs from the fill by more than 40 % of the strongest contrast inside (at least 18): the same for dark
        // text on light and light text on dark, and a faint hairline (the pill's frame) is not ink
        let mxd = 0;
        for (let y = Math.max(0, Math.floor(t)); y < Math.min(H, Math.ceil(b)); y++) for (let x = Math.max(0, Math.floor(l)); x < Math.min(W, Math.ceil(r)); x++) { const q = at(x, y); if (q >= 0) mxd = Math.max(mxd, Math.abs(L(D, q) - lf)); }
        let thr = Math.max(18, 0.4 * mxd);
        const area = e.kind === 'label' ? [Math.floor(l) - 1, Math.floor(e.ctl ? Math.min(e.ctl[1], t) - 2 : t - 2), Math.ceil(r) + 1, Math.ceil(e.ctl ? Math.max(e.ctl[3], b) + 2 : b + 2)]
          : [P.l + 1, P.t + 1, P.r - 1, P.b - 1];
        const ink = (x0, x1, y0, y1) => {
          let a = 1e9, c = -1, d = 1e9, f = -1; const rowsN = {};
          for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
            const p = at(x, y); if (p < 0) continue;
            // skip the corners of a rounded box
            if (e.kind !== 'label' && R > 1) { const dx = Math.max(P.l + R - x - 0.5, x + 0.5 - (P.r - R), 0), dy = Math.max(P.t + R - y - 0.5, y + 0.5 - (P.b - R), 0); if (dx > 0 && dy > 0 && dx * dx + dy * dy > (R - 1.5) * (R - 1.5)) continue; }
            if (Math.abs(L(D, p) - lf) > thr) { a = Math.min(a, x); c = Math.max(c, x); d = Math.min(d, y); f = Math.max(f, y); rowsN[y] = (rowsN[y] || 0) + 1; }
          }
          (e.geo || []).forEach((g) => { // round 119 (above)
            const gx0 = Math.round(g[0]), gx1 = Math.round(g[2]), gy0 = Math.round(g[1]), gy1 = Math.round(g[3]);
            if (gx1 <= x0 || gx0 >= x1 || gy1 <= y0 || gy0 >= y1) return;
            a = Math.min(a, gx0); c = Math.max(c, gx1 - 1); d = Math.min(d, gy0); f = Math.max(f, gy1 - 1);
            for (let y = gy0; y < gy1; y++) rowsN[y] = (rowsN[y] || 0) + (gx1 - gx0);
          });
          if (c < 0) return null;
          // the base line of text: the lowest row with at least a quarter of the busiest row's ink (descenders are thin)
          const mx = Math.max(...Object.values(rowsN)); let base = f; while (base > d && (rowsN[base] || 0) < mx * 0.25) base--;
          return { x0: a, x1: c + 1, y0: d, y1: f + 1, base: base + 1 };
        };
        const all = ink(area[0], area[2], area[1], area[3]);
        const txt = e.txt || '';
        const desc = /[gjpqy,;]/.test(txt), lowerOnly = txt && !/[A-Z0-9]/.test(txt);
        if (all) {
          const bot = desc ? all.base : all.y1;
          if (e.kind === 'label') {
            if (e.ctl && !lowerOnly) { const cm = (Math.round(e.ctl[1]) + Math.round(e.ctl[3])) / 2; res.vOff = +(((all.y0 + bot) / 2) - cm).toFixed(2); res.ink = [all.x0, all.y0, all.x1, bot]; }
          } else {
            res.ink = [all.x0, all.y0, all.x1, bot];
            if ((!lowerOnly || e.icons.length) && !(e.kind === 'tip' && e.cssH > 25)) res.vOff = +((all.y0 - P.t) - (P.b - bot)).toFixed(2) / 2; // a tooltip of several lines (round 83): its lines are measured on the one-line tip
            if (e.kind !== 'field') res.hOff = +((all.x0 - P.l) - (P.r - all.x1)).toFixed(2) / 2;
            // round 52b: the letter and the unit on their own (ink of capitals and digits; lower-case only: its x-height)
            // the letter and unit are a lighter grey than the value: measured against their own strongest contrast
            const own = (bx) => { let m = 0; for (let y = P.t + 1; y < P.b - 1; y++) for (let x = Math.floor(bx[0]); x < Math.ceil(bx[2]); x++) { const q = at(x, y); if (q >= 0) m = Math.max(m, Math.abs(L(D, q) - lf)); } return Math.max(18, 0.4 * m); };
            const thr0 = thr;
            if (e.kind === 'field' && e.kb) thr = own(e.kb);
            if (e.kind === 'field' && e.kb) { const v = ink(Math.floor(e.kb[0]), Math.ceil(e.kb[2]), P.t + 1, P.b - 1); if (v) { res.vOffKey = +((v.y0 - P.t) - (P.b - (/[gjpqy]/.test(e.kTxt) ? v.base : v.y1))).toFixed(2) / 2; res.kTxt = e.kTxt; } }
            if (e.kind === 'field' && e.ub) thr = own(e.ub);
            if (e.kind === 'field' && e.ub) { const v = ink(Math.floor(e.ub[0]), Math.ceil(e.ub[2]), P.t + 1, P.b - 1); if (v) { res.vOffUnit = +((v.y0 - P.t) - (P.b - v.y1)).toFixed(2) / 2; res.uTxt = e.uTxt; } }
            thr = thr0;
            if (e.kind === 'field' && e.inp) { const v = ink(Math.round(e.inp[0]), Math.round(e.inp[2]), P.t + 1, P.b - 1); if (v && !/[gjpqy]/.test(e.el ? '' : '')) res.vOffValue = +((v.y0 - P.t) - (P.b - v.y1)).toFixed(2) / 2; }
          }
        }
        // icon sharpness: share of the ink that sits in full pixels. Round 117: an icon drawn by the icon rule (soft bends, data-px)
        // is judged by what the rule asks instead: its drawing on whole screen pixels, and an even line, measured as the darkest
        // pixel next to each pixel of its ink (relative to the icon's darkest), the 10th percentile (low: pale spots in the line)
        res.iconSharp = e.icons.map((ib, ii) => {
          const x0 = Math.floor(ib[0]), y0 = Math.floor(ib[1]), x1 = Math.ceil(ib[2]), y1 = Math.ceil(ib[3]);
          let ext = null, ed = 0;
          for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const c = col(x, y); if (c && dist(c, fill) > ed) { ed = dist(c, fill); ext = c; } }
          if (!ext || ed < 30) return null;
          let mass = 0, crisp = 0, part = 0, n = 0;
          for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const c = col(x, y); if (!c) continue; const v = Math.max(0, Math.min(1, blend(c, fill, ext))); if (v < 0.08) continue; mass += v; n++; if (v >= 0.8) crisp += v; else if (v > 0.2) part++; }
          const ib2 = ink(x0, x1, y0, y1), px = e.iconPx[ii];
          let even = null;
          if (px && ['opacity', 'textA', 'brush', 'shSoft', 'shHard', 'shGlow'].indexOf(px) < 0) { // (fills, not lines: the opacity dots fade on purpose, the A's bar is the text colour, the brush's bristles a grey tone, the Shadow menu's shadows grey and soft)
            const V = (x, y) => { const c = col(x, y); return c ? Math.max(0, Math.min(1, blend(c, fill, ext))) : 0; }, near = [];
            for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (V(x, y) >= 0.2) { let m = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) m = Math.max(m, V(x + i, y + j)); near.push(m); }
            near.sort((a, b) => a - b); even = near.length ? +near[Math.floor(near.length * 0.1)].toFixed(2) : null;
          }
          return { px, even, whole: Math.abs(ib[0] - Math.round(ib[0])) < 0.02 && Math.abs(ib[1] - Math.round(ib[1])) < 0.02, sharp: +(crisp / mass).toFixed(2), part, n, vOff: ib2 ? +(((ib2.y0 - P.t) - (P.b - ib2.y1)) / 2).toFixed(2) : null, hOff: ib2 && e.kind !== 'field' ? +(((ib2.x0 - P.l) - (P.r - ib2.x1)) / 2).toFixed(2) : null };
        });
      }
      res.parentKey = e.parentKey; res.ctlName = e.ctlName;
      out.push(res);
    }
    return out;
  };
  // gaps on all four sides: the switch pills (track -> pill) and the chosen colour squares (ring, gap, colour), counted in
  // screen pixels from just outside the element inwards along the middle of each side; the same on every side = centred
  A.rings = async function (dataUrl, rootSels) {
    const img = new Image(); img.src = dataUrl; await img.decode();
    const W = img.width, H = img.height, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0); const D = cx.getImageData(0, 0, W, H).data, d = devicePixelRatio;
    const col = (x, y) => { const p = (y * W + x) * 4; return [D[p], D[p + 1], D[p + 2]]; };
    const same = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2])) <= 6;
    const runs = (x, y, dx, dy, n) => { const out = []; let cur = null, len = 0; for (let k = 0; k < n; k++) { const c = col(x + dx * k, y + dy * k); if (cur && same(c, cur)) len++; else { if (cur) out.push(len); cur = c; len = 1; } } out.push(len); return out; };
    const res = [];
    const inRoots = (e) => !rootSels || rootSels.some((s) => e.closest(s)); // only the screen's own (not the bar behind a dialog)
    document.querySelectorAll('.seg > button.active, .sw button.active:not(.none)').forEach((e) => {
      if (!inRoots(e)) return;
      const r = e.getBoundingClientRect(); if (!r.width || getComputedStyle(e).visibility === 'hidden') return;
      const L = Math.round(r.left * d), T = Math.round(r.top * d), R = Math.round(r.right * d), B = Math.round(r.bottom * d), mx = Math.round((L + R) / 2), my = Math.round((T + B) / 2), n = Math.round(7 * d);
      const sq = e.closest('.sw');
      // a pill: the gap is the first run inside the element (from its edge); a square: ring and gap (the first two runs inside)
      const side = (x, y, dx, dy) => { const a = runs(x, y, dx, dy, n); return sq ? a.slice(0, 2) : a.slice(0, 1); };
      res.push({ name: name(e), kind: sq ? 'colour square ring' : 'switch pill gap', l: side(L, my, 1, 0), r: side(R - 1, my, -1, 0), t: side(mx, T, 0, 1), b: side(mx, B - 1, 0, -1) });
    });
    return res;
  };
  // Round 119 (his report at 125 %: the construction cross's dot off its crossing, the snap point's ring not cut into four
  // equal quarters; the cause: a picture tile squeezed its picture 0.3 px, so the whole drawing was scaled). Every shown icon
  // is drawn at its own size ('icon squeezed' otherwise), and the marks are measured on the screen image: a ring with a cross
  // (snap point, zero point) and the cross with its dot are mirror images of themselves about the cross's column and row
  // (the snap point's grey arms lie on them; the share of ink that differs from its mirror pixel, at most 0.12); the dot of
  // the construction line lies on its red line (the distance of the dot's middle from the line through the red pixels, at
  // most 0.35 screen px).
  // Round 121 (his report on a 4K screen at 150 %: pale "shadow" lines beside the hand's fingers; the walls lay between pixels,
  // a softening made for 100 %). At 125 and 150 % every straight line of an icon lies on its own pixels: on the screen image,
  // a horizontal or vertical run of at least 4 screen px shared by two pixel columns (or rows) with nothing beside them, its
  // two shares steady along the run, is a line between two pixels (both pale) or a line with a pale one beside it. The ink is
  // measured against the icon's own background (the commonest colour round it) relative to its darkest pixel.
  A.offPixels = async function (dataUrl, rootSels) {
    const k = document.documentElement.dataset.px; if (k !== '125' && k !== '150') return [];
    const img = new Image(); img.src = dataUrl; await img.decode();
    const W = img.width, H = img.height, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0); const D = cx.getImageData(0, 0, W, H).data, d = devicePixelRatio;
    const roots = [].concat(...rootSels.map((s) => Array.from(document.querySelectorAll(s)))).filter(vis), res = [], seen = new Set();
    roots.forEach((root) => root.querySelectorAll('svg').forEach((g) => {
      if (seen.has(g) || !vis(g) || g.dataset.px === 'opacity') return; seen.add(g);
      const r = g.getBoundingClientRect(), x0 = Math.max(0, Math.floor(r.left * d) - 2), y0 = Math.max(0, Math.floor(r.top * d) - 2), x1 = Math.min(W, Math.ceil(r.right * d) + 2), y1 = Math.min(H, Math.ceil(r.bottom * d) + 2);
      const w = x1 - x0, h = y1 - y0; if (w < 6 || h < 6) return;
      const px = (x, y) => { const p = ((y0 + y) * W + x0 + x) * 4; return [D[p], D[p + 1], D[p + 2]]; };
      const count = new Map(); let bg = null, best = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = px(x, y).join(','), n = (count.get(q) || 0) + 1; count.set(q, n); if (n > best) { best = n; bg = q; } }
      bg = bg.split(',').map(Number);
      const ink = new Float32Array(w * h); let mx = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = px(x, y), v = Math.max(Math.abs(q[0] - bg[0]), Math.abs(q[1] - bg[1]), Math.abs(q[2] - bg[2])); ink[y * w + x] = v; if (v > mx) mx = v; }
      if (mx < 30) return;
      const found = [];
      const scan = (vert) => {
        const n1 = vert ? w : h, n2 = vert ? h : w, I = (a, b) => (a < 0 || a >= n1) ? 0 : ink[vert ? b * w + a : a * w + b] / mx;
        for (let a = 0; a < n1 - 1; a++) {
          let run = [];
          const flush = () => {
            if (run.length >= 4) { const rg = (i) => Math.max(...run.map((q) => q[i])) - Math.min(...run.map((q) => q[i])); if (rg(1) <= 0.15 && rg(2) <= 0.15) found.push((vert ? 'upright line at x ' : 'level line at y ') + (a + 1 - (vert ? x0 - Math.floor(r.left * d) + 2 : y0 - Math.floor(r.top * d) + 2)) + ', ' + run.length + ' px: ' + run[0][1].toFixed(2) + ' / ' + run[0][2].toFixed(2)); }
            run = [];
          };
          for (let b = 0; b < n2; b++) {
            const p = I(a, b), q = I(a + 1, b), lo = Math.min(p, q);
            if (lo >= 0.08 && lo < 0.85 && p + q >= 0.6 && p + q <= 1.6 && I(a - 1, b) < 0.08 && I(a + 2, b) < 0.08) run.push([b, p, q]); else flush();
          }
          flush();
        }
      };
      scan(true); scan(false);
      if (found.length) { const host = g.closest('button, label, [data-title], .k, kbd') || g; res.push({ kind: 'icon line off its pixels', name: name(host) + (g.dataset.px ? ' (' + g.dataset.px + ')' : ''), where: found.slice(0, 3).join('; ') }); }
    }));
    return res;
  };
  const MARKS = { snappt: 'ring', snappt16: 'ring', origin: 'ring', xcross: 'ring', xline: 'dotLine', xline16: 'dotLine' };
  A.marks = async function (dataUrl, rootSels) {
    const img = new Image(); img.src = dataUrl; await img.decode();
    const W = img.width, H = img.height, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0); const D = cx.getImageData(0, 0, W, H).data, d = devicePixelRatio;
    const col = (x, y) => { const p = (y * W + x) * 4; return [D[p], D[p + 1], D[p + 2]]; };
    const roots = [].concat(...rootSels.map((s) => Array.from(document.querySelectorAll(s)))).filter(vis), res = [], seen = new Set();
    roots.forEach((root) => root.querySelectorAll('svg').forEach((g) => {
      if (seen.has(g) || !vis(g)) return; seen.add(g);
      const r = g.getBoundingClientRect(), w = parseFloat(g.getAttribute('width')), h = parseFloat(g.getAttribute('height'));
      const host = g.closest('button, label, [data-title], .k, kbd') || g;
      if (w && h && (Math.abs(r.width - w) > 0.02 || Math.abs(r.height - h) > 0.02)) res.push({ kind: 'icon squeezed', name: name(host) + (g.dataset.px ? ' (' + g.dataset.px + ')' : ''), where: 'shown ' + r.width.toFixed(2) + ' x ' + r.height.toFixed(2) + ' of ' + w + ' x ' + h });
      const how = MARKS[g.dataset.px]; if (!how) return;
      const x0 = Math.max(0, Math.floor(r.left * d)), y0 = Math.max(0, Math.floor(r.top * d)), x1 = Math.min(W, Math.ceil(r.right * d)), y1 = Math.min(H, Math.ceil(r.bottom * d));
      const bg = col(x0, y0); // the corner of the icon's square: its background
      const ink = (c) => Math.max(Math.abs(c[0] - bg[0]), Math.abs(c[1] - bg[1]), Math.abs(c[2] - bg[2])) / 255;
      const V = (x, y) => (x < x0 || y < y0 || x >= x1 || y >= y1 ? 0 : ink(col(x, y)));
      if (how === 'ring') {
        let bc = -1, bcn = -1, br = -1, brn = -1;
        for (let x = x0; x < x1; x++) { let n = 0; for (let y = y0; y < y1; y++) n += V(x, y) > 0.3 ? 1 : 0; if (n > bcn) { bcn = n; bc = x; } }
        for (let y = y0; y < y1; y++) { let n = 0; for (let x = x0; x < x1; x++) n += V(x, y) > 0.3 ? 1 : 0; if (n > brn) { brn = n; br = y; } }
        let sx = 0, dx = 0, sy = 0, dy = 0;
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
          const v = V(x, y); if (v < 0.04) continue;
          if (y !== br) { sx += v; dx += Math.abs(v - V(2 * bc - x, y)); }
          if (x !== bc) { sy += v; dy += Math.abs(v - V(x, 2 * br - y)); }
        }
        const ax = sx ? dx / sx : 0, ay = sy ? dy / sy : 0;
        if (ax > 0.12 || ay > 0.12) res.push({ kind: 'mark off', name: name(host) + ' (' + g.dataset.px + ')', where: 'not a mirror image of itself about its cross: left / right ' + ax.toFixed(2) + ', up / down ' + ay.toFixed(2) });
        res.push({ kind: 'mark', name: name(host) + ' (' + g.dataset.px + ')', ax: +ax.toFixed(3), ay: +ay.toFixed(3) });
      } else {
        // the red line (stroke much redder than grey) and the dot (ink that is not red)
        const red = [], dot = [];
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
          const c = col(x, y), v = ink(c); if (v < 0.1) continue;
          const rr = (c[0] - Math.max(c[1], c[2])) - (bg[0] - Math.max(bg[1], bg[2]));
          if (rr > 40) red.push([x + 0.5, y + 0.5, rr]); else if (v > 0.3) dot.push([x + 0.5, y + 0.5, v]);
        }
        if (red.length < 4 || !dot.length) return;
        const cen = (a) => { const s = a.reduce((t, p) => t + p[2], 0); return [a.reduce((t, p) => t + p[0] * p[2], 0) / s, a.reduce((t, p) => t + p[1] * p[2], 0) / s]; };
        const dc = cen(dot), far = red.filter((p) => Math.hypot(p[0] - dc[0], p[1] - dc[1]) > 3 * d);
        const rc = cen(far); let sxx = 0, sxy = 0, syy = 0;
        far.forEach((p) => { const a = p[0] - rc[0], b = p[1] - rc[1]; sxx += p[2] * a * a; sxy += p[2] * a * b; syy += p[2] * b * b; });
        const th = 0.5 * Math.atan2(2 * sxy, sxx - syy), dist = Math.abs(-(dc[0] - rc[0]) * Math.sin(th) + (dc[1] - rc[1]) * Math.cos(th));
        if (dist > 0.35) res.push({ kind: 'mark off', name: name(host) + ' (' + g.dataset.px + ')', where: 'the dot ' + dist.toFixed(2) + ' screen px off its line' });
        res.push({ kind: 'mark', name: name(host) + ' (' + g.dataset.px + ')', dist: +dist.toFixed(3) });
      }
    }));
    return res;
  };
  // Round 52b (his report: the conveyor's "Both" pill closer to the right edge of its track, the "1500" pill farther): every
  // pill of every switch track, measured from the TRACK's edge. AUD.pillsOn(true) paints every option's pill in a test
  // colour (the pill = the option's padding box; text and icons hidden), so one screen image shows all pill positions;
  // AUD.tracks(png) then counts, from each pill's edge outwards along the middle of each side, the pixels of the track's
  // grey up to the next thing: the track's edge (outer gap) or the next pill (gap between pills). Screen pixels.
  const TEST = '#ff00ff';
  A.pillsOn = function (on) {
    let st = document.getElementById('audPills');
    if (on && !st) {
      st = document.createElement('style'); st.id = 'audPills';
      st.textContent = '.seg > button, .seg > button:hover, .seg > button.active { background-color: ' + TEST + ' !important; box-shadow: none !important; color: transparent !important; }' +
        '.seg > button * { visibility: hidden !important; }';
      document.head.appendChild(st);
    }
    if (!on && st) st.remove();
    return 1;
  };
  A.tracks = async function (dataUrl, rootSels) {
    const img = new Image(); img.src = dataUrl; await img.decode();
    const W = img.width, H = img.height, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0); const D = cx.getImageData(0, 0, W, H).data, d = devicePixelRatio;
    const col = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return [-999, -999, -999]; const p = (y * W + x) * 4; return [D[p], D[p + 1], D[p + 2]]; };
    const dist = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));
    const PILL = [255, 0, 255];
    const roots = [].concat(...rootSels.map((s) => Array.from(document.querySelectorAll(s)))).filter(vis);
    const res = [];
    const tracks = new Set(); roots.forEach((r) => r.querySelectorAll('.seg').forEach((t) => { if (vis(t)) tracks.add(t); }));
    tracks.forEach((t) => {
      const tr = t.getBoundingClientRect();
      const tcm = getComputedStyle(t).backgroundColor.match(/[\d.]+/g).map(Number), tc = tcm.slice(0, 3); // the track's grey (opaque)
      const opts = Array.from(t.children).filter((o) => o.nodeName === 'BUTTON' && vis(o));
      if (!opts.length) return;
      const greyed = !!t.closest('.off, .rowOff, .prow.off');
      const rec = { kind: 'pills', name: name(t), greyed, n: opts.length, outer: { l: [], r: [], t: [], b: [] }, inner: { x: [], y: [] }, pills: [], soft: 0 };
      // walk from a pixel inside the pill outwards; returns [gap length, what ended it: 'pill' | 'edge']
      const walk = (x, y, dx, dy) => {
        let k = 0; while (k < 1000 && dist(col(x + dx * k, y + dy * k), PILL) <= 40) k++; // to the pill's edge
        let n = 0; const x0 = x + dx * k, y0 = y + dy * k;
        while (n < 40 && dist(col(x0 + dx * n, y0 + dy * n), tc) <= 6) n++;
        const c = col(x0 + dx * n, y0 + dy * n);
        if (dist(c, PILL) > 40 && dist(c, tc) > 6) { // neither: a soft pixel, or the track's edge
          const c2 = col(x0 + dx * (n + 1), y0 + dy * (n + 1));
          if (dist(c2, PILL) <= 40) { rec.soft++; return [n + 0.5, 'pill']; }
        }
        // a pill straight after the grey = a neighbour; else the edge of the track
        return [n, dist(c, PILL) <= 40 ? 'pill' : 'edge'];
      };
      const rs = opts.map((o) => o.getBoundingClientRect()), maxR = Math.max(...rs.map((r) => r.right)), maxB = Math.max(...rs.map((r) => r.bottom));
      opts.forEach((o, i) => {
        const r = rs[i], mx = Math.round((r.left + r.width / 2) * d), my = Math.round((r.top + r.height / 2) * d);
        if (dist(col(mx, my), PILL) > 40) return; // not painted (hidden under something)
        const s = { l: walk(mx, my, -1, 0), r: walk(mx, my, 1, 0), t: walk(mx, my, 0, -1), b: walk(mx, my, 0, 1) };
        const p = { name: name(o) }; ['l', 'r', 't', 'b'].forEach((k) => { p[k] = !s[k] ? '-' : s[k][0] + (s[k][1] === 'pill' ? '|' : ''); });
        rec.pills.push(p);
        // the end of a grid's short last row looks at empty track, not at the track's edge: not counted
        if (s.r[1] === 'edge' && r.right < maxR - 1) s.r = null;
        if (s.b[1] === 'edge' && r.bottom < maxB - 1) s.b = null;
        ['l', 'r', 't', 'b'].forEach((k) => { if (!s[k]) return; if (s[k][1] === 'edge') rec.outer[k].push(s[k][0]); else rec.inner[k === 'l' || k === 'r' ? 'x' : 'y'].push(s[k][0]); });
      });
      res.push(rec);
    });
    return res;
  };
  // Round 54 (the field rule, docs/design/fields.md): every number field of the open scene, in CSS px: its width and height
  // multiples of 4 (sharp at 100 / 125 / 150 %), and its longest standard value fitting without scrolling: data-fit on the
  // input if set, else by its unit (% and px: "100"; no unit, a count: "100"; any other: 4 digits and a point, "20.00"); a length
  // field with mm, the widest unit (round 110).
  A.fields = function (rootSels) {
    const roots = [].concat(...rootSels.map((s) => Array.from(document.querySelectorAll(s)))).filter(vis), res = [], seen = new Set();
    roots.forEach((root) => root.querySelectorAll('.fld').forEach((f) => {
      if (seen.has(f) || !vis(f)) return; seen.add(f);
      const inp = f.querySelector('input[type=text]'); if (!inp) return;
      const u = f.querySelector(':scope > .u'), unit = u ? u.textContent.trim() : '', r = f.getBoundingClientRect(), cs = getComputedStyle(inp);
      const fit = inp.dataset.fit || (unit === '%' || unit === 'px' || !unit ? '100' : '20.00');
      const sp = document.createElement('span'); // measured as the field draws it (a canvas knows no font-size-adjust)
      sp.textContent = fit;
      for (const k of ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'fontSizeAdjust', 'fontFeatureSettings', 'fontVariantNumeric', 'letterSpacing']) sp.style[k] = cs[k];
      sp.style.position = 'absolute'; sp.style.whiteSpace = 'pre'; sp.style.visibility = 'hidden';
      document.body.appendChild(sp);
      const need = sp.getBoundingClientRect().width + 1; // + the caret
      sp.remove();
      // round 110: a length field is measured with mm, the widest unit (the test drawing is in m)
      const ul = f.querySelector(':scope > .u.unitLen'), was = ul && ul.textContent;
      if (ul) ul.textContent = 'mm';
      const have = inp.getBoundingClientRect().width; // not clientWidth: it rounds to whole px (round 110)
      if (ul) ul.textContent = was;
      res.push({ kind: 'field size', name: name(inp), w: Math.round(r.width * 100) / 100, h: Math.round(r.height * 100) / 100, fit, need: Math.round(need * 10) / 10, have: Math.round(have * 10) / 10 });
    }));
    return res;
  };
  // Round 87b (his report: the "Text in the middle" icon looked blurry; its two lines lay on whole numbers): every icon of the
  // open scene, from its drawing as written (before the redraw for 125 / 150 %), drawn 1:1 on its grid: a straight 1 px line
  // (horizontal or vertical, stroked) must lie on a half pixel (x.5), else it is smeared over two pixels at every scaling.
  // Round 87b: every line width sample (.wline) against its pill (the button's padding box), in screen pixels as painted
  // (box edges rounded to whole screen pixels): how far its middle is from the pill's middle
  A.samples = function (rootSels) {
    const roots = [].concat(...rootSels.map((s) => Array.from(document.querySelectorAll(s)))).filter(vis), res = [], d = devicePixelRatio;
    roots.forEach((root) => root.querySelectorAll('.wline').forEach((s) => {
      const btn = s.closest('button'); if (!btn || !vis(s)) return;
      const r = btn.getBoundingClientRect(), cs = getComputedStyle(btn), q = s.getBoundingClientRect(), R = (v) => Math.round(v * d);
      const pt = R(r.top + parseFloat(cs.borderTopWidth)), pb = R(r.bottom - parseFloat(cs.borderBottomWidth));
      res.push({ kind: 'sample', name: name(btn), vOff: ((R(q.top) - pt) - (pb - R(q.bottom))) / 2, h: R(q.bottom) - R(q.top), pill: pb - pt });
    }));
    return res;
  };
  // Round 117 (the softer icon colour): every shown icon's colour is a share of its own colour (the colour of the element it
  // sits in, or --icon-ink) over the colour really behind it (the backgrounds from the icon upwards laid over each other); a
  // surface whose --icon-bg (css/menus.css) does not name its background shows here. Round 119 (one black level): the svg's
  // colour, used by its soft lines (class isoft), is --icon-curve of it; every other part --icon-crisp (css/style.css).
  A.iconColours = function (rootSels) {
    const roots = [].concat(...rootSels.map((s) => Array.from(document.querySelectorAll(s)))).filter(vis), res = [], seen = new Set();
    const cx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const rgb = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); return Array.from(cx.getImageData(0, 0, 1, 1).data).slice(0, 3); };
    const root = getComputedStyle(document.documentElement), crisp = parseFloat(root.getPropertyValue('--icon-crisp')), curve = parseFloat(root.getPropertyValue('--icon-curve'));
    roots.forEach((root) => root.querySelectorAll('svg').forEach((g) => {
      if (seen.has(g) || !vis(g)) return; seen.add(g);
      const list = [];
      for (let p = g.parentElement; p; p = p.parentElement) {
        const m = getComputedStyle(p).backgroundColor.match(/[\d.]+/g).map(Number), a = m.length > 3 ? m[3] : 1;
        if (a > 0) list.push([m[0], m[1], m[2], a]); if (a >= 1) break;
      }
      let bg = [255, 255, 255];
      for (let i = list.length - 1; i >= 0; i--) { const c = list[i]; bg = bg.map((v, k) => v * (1 - c[3]) + c[k] * c[3]); }
      const own = getComputedStyle(g).getPropertyValue('--icon-ink').trim(), ink = rgb(own || getComputedStyle(g.parentElement).color);
      const host = g.closest('button, label, [data-title], .k, kbd') || g;
      const check = (el, share, what) => {
        const now = rgb(getComputedStyle(el).color), want = ink.map((v, k) => share * v + (1 - share) * bg[k]), dev = Math.max(...now.map((v, k) => Math.abs(v - want[k])));
        if (dev > 2.5) res.push({ kind: 'icon colour', name: name(host) + ' (' + what + ')', where: 'is ' + now.join(',') + ', wants ' + want.map(Math.round).join(',') });
      };
      check(g, curve, 'soft lines');
      const part = Array.from(g.querySelectorAll('path, circle, ellipse, rect, line, polyline, polygon')).find((e) => !e.closest('.isoft'));
      if (part) check(part, crisp, 'crisp lines');
    }));
    return res;
  };
  A.blurry = function (rootSels) {
    const roots = [].concat(...rootSels.map((s) => Array.from(document.querySelectorAll(s)))).filter(vis), res = [], seen = new Set();
    const tmp = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    roots.forEach((root) => root.querySelectorAll('svg').forEach((g) => {
      if (seen.has(g) || !vis(g)) return; seen.add(g);
      const vb = (g._vb || g.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number), w = parseFloat(g.getAttribute('width')), h = parseFloat(g.getAttribute('height'));
      if (vb.length !== 4 || w !== vb[2] || h !== vb[3]) return; // no grid, or scaled anyway
      tmp.innerHTML = g._src != null ? g._src : g.innerHTML;
      const rootSw = parseFloat(g._sw != null ? g._sw : g.getAttribute('stroke-width') || 1), rootStroke = g.getAttribute('stroke');
      const bad = new Set();
      tmp.querySelectorAll('path, line, rect').forEach((e) => {
        const up = (a, dflt) => { for (let p = e; p && p !== tmp; p = p.parentElement) if (p.getAttribute(a) != null) return p.getAttribute(a); return dflt; };
        const st = up('stroke', rootStroke);
        if (!st || st === 'none') return;
        const sw = parseFloat(up('stroke-width', rootSw));
        if (Math.abs(sw - 1) > 0.01) return; // 2 px lines lie on whole numbers
        const whole = (v) => Math.abs(v - Math.round(v)) < 0.01;
        if (e.nodeName === 'line') {
          const x1 = +e.getAttribute('x1'), y1 = +e.getAttribute('y1'), x2 = +e.getAttribute('x2'), y2 = +e.getAttribute('y2');
          if (y1 === y2 && whole(y1)) bad.add('y ' + y1); if (x1 === x2 && whole(x1)) bad.add('x ' + x1);
          return;
        }
        if (e.nodeName === 'rect') { const x = +e.getAttribute('x'), y = +e.getAttribute('y'); if (whole(x)) bad.add('x ' + x); if (whole(y)) bad.add('y ' + y); return; }
        const tok = (e.getAttribute('d') || '').match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)/g) || [];
        let i = 0, c = '', x = 0, y = 0, sx = 0, sy = 0;
        const num = () => parseFloat(tok[i++]);
        while (i < tok.length) {
          if (/[a-zA-Z]/.test(tok[i])) c = tok[i++];
          const C = c.toUpperCase(), rel = c !== C;
          if (C === 'M' || C === 'L') { let X = num(), Y = num(); if (rel) { X += x; Y += y; } if (C === 'L') { if (Y === y && whole(Y)) bad.add('y ' + Y); if (X === x && whole(X)) bad.add('x ' + X); } else { sx = X; sy = Y; c = rel ? 'l' : 'L'; } x = X; y = Y; }
          else if (C === 'H') { let X = num(); if (rel) X += x; if (whole(y)) bad.add('y ' + y); x = X; }
          else if (C === 'V') { let Y = num(); if (rel) Y += y; if (whole(x)) bad.add('x ' + x); y = Y; }
          else if (C === 'Z') { x = sx; y = sy; }
          else { // curves and arcs: skip their numbers, keep the end point
            const n = { C: 6, S: 4, Q: 4, T: 2, A: 7 }[C] || 1, v = []; for (let k = 0; k < n; k++) v.push(num());
            if (v.length >= 2) { const X = v[v.length - 2], Y = v[v.length - 1]; x = rel ? x + X : X; y = rel ? y + Y : Y; }
          }
        }
      });
      if (bad.size) { const host = g.closest('button, label, [data-title], .k') || g; res.push({ kind: 'blurry line', name: name(host), where: Array.from(bad).join(', ') }); }
    }));
    return res;
  };
})();
