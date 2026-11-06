// tests/pixels/page-audit.js: runs inside the app (round 52). AUD.collect(roots) lists the controls of the open scene,
// AUD.analyze(png) measures them on one screen image of the page: the fill and the background around each control, how
// soft each edge is (a line between the two colours), where the ink (text, icon) sits inside (vOff / hOff: + = low / right,
// in screen pixels, half the difference of the free space on both sides), how much of each icon's ink lies in full pixels
// (iconSharp), and where a menu label sits against the middle of its control.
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
      const t = (e.getAttribute('title') || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 22); if (t) s += ' "' + t + '"';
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
      const icons = Array.from(e.querySelectorAll('svg')).filter(vis).map((s) => box(s));
      const txt = (e.innerText || '').trim(), ecs = getComputedStyle(e);
      const framed = kind === 'square' && parseFloat(ecs.borderTopWidth) > 0 && ecs.borderTopColor !== 'rgba(0, 0, 0, 0)' && ecs.borderTopColor !== ecs.backgroundColor; // a frame line by design
      const rec = Object.assign({ i: LIST.length, kind, name: name(e), b: box(e, o && o.inset), r: (rad(e) - ((o && o.inset) || 0)) * dpr, greyed, txt,
        framed, inp: inp && vis(inp) ? box(inp) : null, icons, cssH: e.getBoundingClientRect().height }, o || {});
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
      root.querySelectorAll('.fld').forEach((e) => push(e, 'field'));
      root.querySelectorAll('.seg').forEach((e) => push(e, 'track'));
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
      const fill = mode(inner);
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
        const thr = Math.max(18, 0.4 * mxd);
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
            if (!lowerOnly || e.icons.length) res.vOff = +((all.y0 - P.t) - (P.b - bot)).toFixed(2) / 2;
            if (e.kind !== 'field') res.hOff = +((all.x0 - P.l) - (P.r - all.x1)).toFixed(2) / 2;
            if (e.kind === 'field' && e.inp) { const v = ink(Math.round(e.inp[0]), Math.round(e.inp[2]), P.t + 1, P.b - 1); if (v && !/[gjpqy]/.test(e.el ? '' : '')) res.vOffValue = +((v.y0 - P.t) - (P.b - v.y1)).toFixed(2) / 2; }
          }
        }
        // icon sharpness: share of the ink that sits in full pixels
        res.iconSharp = e.icons.map((ib) => {
          const x0 = Math.floor(ib[0]), y0 = Math.floor(ib[1]), x1 = Math.ceil(ib[2]), y1 = Math.ceil(ib[3]);
          let ext = null, ed = 0;
          for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const c = col(x, y); if (c && dist(c, fill) > ed) { ed = dist(c, fill); ext = c; } }
          if (!ext || ed < 30) return null;
          let mass = 0, crisp = 0, part = 0, n = 0;
          for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const c = col(x, y); if (!c) continue; const v = Math.max(0, Math.min(1, blend(c, fill, ext))); if (v < 0.08) continue; mass += v; n++; if (v >= 0.8) crisp += v; else if (v > 0.2) part++; }
          const ib2 = ink(x0, x1, y0, y1);
          return { sharp: +(crisp / mass).toFixed(2), part, n, vOff: ib2 ? +(((ib2.y0 - P.t) - (P.b - ib2.y1)) / 2).toFixed(2) : null, hOff: ib2 && e.kind !== 'field' ? +(((ib2.x0 - P.l) - (P.r - ib2.x1)) / 2).toFixed(2) : null };
        });
      }
      res.parentKey = e.parentKey; res.ctlName = e.ctlName;
      out.push(res);
    }
    return out;
  };
  // gaps on all four sides: the switch pills (track -> pill) and the chosen colour squares (ring, gap, colour), counted in
  // screen pixels from just outside the element inwards along the middle of each side; the same on every side = centred
  A.rings = async function (dataUrl) {
    const img = new Image(); img.src = dataUrl; await img.decode();
    const W = img.width, H = img.height, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0); const D = cx.getImageData(0, 0, W, H).data, d = devicePixelRatio;
    const col = (x, y) => { const p = (y * W + x) * 4; return [D[p], D[p + 1], D[p + 2]]; };
    const same = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2])) <= 6;
    const runs = (x, y, dx, dy, n) => { const out = []; let cur = null, len = 0; for (let k = 0; k < n; k++) { const c = col(x + dx * k, y + dy * k); if (cur && same(c, cur)) len++; else { if (cur) out.push(len); cur = c; len = 1; } } out.push(len); return out; };
    const res = [];
    document.querySelectorAll('.seg > button.active, .sw button.active:not(.none)').forEach((e) => {
      const r = e.getBoundingClientRect(); if (!r.width || getComputedStyle(e).visibility === 'hidden') return;
      const L = Math.round(r.left * d), T = Math.round(r.top * d), R = Math.round(r.right * d), B = Math.round(r.bottom * d), mx = Math.round((L + R) / 2), my = Math.round((T + B) / 2), n = Math.round(7 * d);
      const sq = e.closest('.sw');
      // a pill: the gap is the first run inside the element (from its edge); a square: ring and gap (the first two runs inside)
      const side = (x, y, dx, dy) => { const a = runs(x, y, dx, dy, n); return sq ? a.slice(0, 2) : a.slice(0, 1); };
      res.push({ name: name(e), kind: sq ? 'colour square ring' : 'switch pill gap', l: side(L, my, 1, 0), r: side(R - 1, my, -1, 0), t: side(mx, T, 0, 1), b: side(mx, B - 1, 0, -1) });
    });
    return res;
  };
})();
