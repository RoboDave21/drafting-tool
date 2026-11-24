// tests/pixels/page-audit.js: runs inside the app (round 52). AUD.collect(roots) lists the controls of the open scene,
// AUD.analyze(png) measures them on one screen image of the page: the fill and the background around each control, how
// soft each edge is (a line between the two colours), where the ink (text, icon) sits inside (vOff / hOff: + = low / right,
// in screen pixels, half the difference of the free space on both sides), how much of each icon's ink lies in full pixels
// (iconSharp: where each icon's ink sits), and where a menu label sits against the middle of its control. AUD.iconPlace: every
// icon's picture on whole screen pixels and at its own size (round 124; its pixels against Astra's: tests/app-icons/run.js).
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
  // Round 129 (his rule: the thing at a box's left edge has as much free room to that edge as above and below itself, the same
  // at the right edge; the small menu arrow the room of the left side, before it and after it): the content of a box in order,
  // in screen px: icons (their pictures), words (with the height of their capitals and their base line from the font), a
  // field's value, pictures, line samples, the menu arrow (the ::after of .menuBtn; the field's list button .chev).
  const capCache = {};
  // the interface font with equal-width digits, as the fields draw them (a canvas knows no font-variant-numeric)
  try { const ff = new FontFace('AudT', 'url(lib/InterVariable.woff2)', { weight: '100 900', featureSettings: '"cv05", "cv08", "tnum"' }); ff.load().then((f) => document.fonts.add(f)); } catch (e) {}
  const capPx = (font, px) => { // the rows of a capital H drawn at this size, as the ink is counted (at least 40 % of full)
    const k = font + '|' + px; if (capCache[k] != null) return capCache[k];
    const c = document.createElement('canvas'); c.width = c.height = Math.ceil(px * 2) + 8; const x = c.getContext('2d', { willReadFrequently: true });
    x.font = font.replace('SIZE', px + 'px'); x.fillStyle = '#000'; x.textBaseline = 'alphabetic'; const by = Math.ceil(px * 1.5); x.fillText('H', 2, by);
    const D = x.getImageData(0, 0, c.width, c.height).data; let n = 0;
    for (let y = 0; y < c.height; y++) { let m = 0; for (let X = 0; X < c.width; X++) m = Math.max(m, D[(y * c.width + X) * 4 + 3]); if (m >= 102) n++; }
    return (capCache[k] = n);
  };
  const metric = {};
  const fontMetric = (fam, wt) => { // ascent and descent per px of font size (a text node's box is their sum)
    const k = fam + wt; if (metric[k]) return metric[k];
    const x = document.createElement('canvas').getContext('2d'); x.font = wt + ' 100px ' + fam; const m = x.measureText('H');
    return (metric[k] = [m.fontBoundingBoxAscent / 100, m.fontBoundingBoxDescent / 100]);
  };
  const usedCache = {};
  const usedSize = (cs) => { // the font size as drawn (body has font-size-adjust): the digits' width on the page against the canvas
    const k = cs.fontFamily + cs.fontWeight + cs.fontSize + cs.fontSizeAdjust + cs.fontStyle; if (usedCache[k]) return usedCache[k];
    const sp = document.createElement('span'); sp.textContent = '0123456789'; sp.style.cssText = 'position:absolute;visibility:hidden;white-space:pre';
    ['fontFamily', 'fontWeight', 'fontSize', 'fontSizeAdjust', 'fontStyle'].forEach((p) => { sp.style[p] = cs[p]; }); document.body.appendChild(sp);
    const rg = document.createRange(); rg.selectNodeContents(sp.firstChild); const w = rg.getBoundingClientRect().width; sp.remove();
    const x = document.createElement('canvas').getContext('2d'); x.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
    return (usedCache[k] = parseFloat(cs.fontSize) * w / x.measureText('0123456789').width);
  };
  A.items = function (box) {
    const d = devicePixelRatio, out = [];
    if (box.localName === 'input') { // a dialog's field: its value at the right end (text-align: right)
      const cs = getComputedStyle(box), r = box.getBoundingClientRect(), sp = document.createElement('span'); sp.textContent = box.value || '0'; sp.style.cssText = 'position:absolute;visibility:hidden;white-space:pre';
      ['fontFamily', 'fontWeight', 'fontSize', 'fontSizeAdjust', 'fontStyle', 'fontFeatureSettings', 'fontVariantNumeric'].forEach((p) => { sp.style[p] = cs[p]; }); document.body.appendChild(sp); const w = sp.getBoundingClientRect().width; sp.remove();
      const x1 = r.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight);
      return box.value ? [{ t: 'text', x0: (x1 - w) * d, x1: x1 * d, y0: r.top * d, y1: r.bottom * d, txt: box.value, input: true, base: Math.round((r.top + r.height / 2) * d) + 4 * d, capH: capPx(cs.fontStyle + ' ' + cs.fontWeight + ' SIZE ' + cs.fontFamily, usedSize(cs) * d) }] : [];
    }
    const add = (t, r, o) => { if (r && r.width > 0 && r.height > 0) out.push(Object.assign({ t, x0: r.left * d, x1: r.right * d, y0: r.top * d, y1: r.bottom * d }, o || {})); };
    const walk = (n, arrow) => {
      for (const c of n.childNodes) {
        if (c.nodeType === 3) {
          if (!c.textContent.trim()) continue;
          const pe = c.parentElement, cs = getComputedStyle(pe); if (cs.visibility === 'hidden' || !vis(pe)) continue;
          const rg = document.createRange(); rg.selectNodeContents(c); const rs = Array.from(rg.getClientRects()).filter((q) => q.width > 0); if (!rs.length) continue;
          const r = { left: Math.min(...rs.map((q) => q.left)), right: Math.max(...rs.map((q) => q.right)), top: Math.min(...rs.map((q) => q.top)), bottom: Math.max(...rs.map((q) => q.bottom)) };
          r.width = r.right - r.left; r.height = r.bottom - r.top;
          const fam = cs.fontFamily, wt = cs.fontWeight, fm = fontMetric(fam, wt), used = usedSize(cs);
          add(arrow ? 'arrow' : 'text', r, { txt: c.textContent.trim(), lines: new Set(rs.map((q) => Math.round(q.top))).size, base: Math.round(rs[0].top * d) + Math.round(rs[0].height * d * fm[0] / (fm[0] + fm[1])),
            capH: capPx(cs.fontStyle + ' ' + wt + ' SIZE ' + fam, used * d) });
          continue;
        }
        if (c.nodeType !== 1 || !vis(c)) continue;
        if (c.localName === 'draft-pixel-icon') { if (c.firstElementChild) add(arrow ? 'arrow' : 'icon', c.firstElementChild.getBoundingClientRect(), { id: c.dataset.icon }); continue; }
        if (c.localName === 'canvas') { add('pic', c.getBoundingClientRect()); continue; }
        if (c.classList.contains('wline')) { add('flat', c.getBoundingClientRect()); continue; }
        if (c.localName === 'input') { if (c.value) { const cs = getComputedStyle(c), f = cs.fontStyle + ' ' + cs.fontWeight + ' SIZE ' + cs.fontFamily; add('value', c.getBoundingClientRect(), { txt: c.value, capH: capPx(f, usedSize(cs) * d), font: f.replace('SIZE', usedSize(cs) * d + 'px') }); } continue; }
        if (c.localName === 'kbd' || c.classList.contains('sDot') || c.classList.contains('dot')) continue;
        if (c.classList.contains('selLbls')) { // a dropdown's choices in one cell: the shown one, and how much wider the widest is
          const n0 = out.length; walk(c, arrow);
          const rr = Array.from(c.children).map((sp) => { const rg = document.createRange(); rg.selectNodeContents(sp); return rg.getBoundingClientRect().right; });
          if (out.length > n0) out[out.length - 1].extra = Math.max(0, Math.round((Math.max(...rr) - out[out.length - 1].x1 / d) * d));
          continue;
        }
        walk(c, arrow || c.classList.contains('chev') || (c.classList.contains('kb') && !!c.querySelector('draft-pixel-icon')));
      }
    };
    walk(box, false);
    if (box.matches('.menuBtn')) { // the menu arrow: a border triangle (8 x 4 CSS px) at the end of the content box
      const cs = getComputedStyle(box), a = getComputedStyle(box, '::after'), r = box.getBoundingClientRect(), w = parseFloat(a.borderLeftWidth) + parseFloat(a.borderRightWidth);
      let end = r.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft); // it follows the content (and the flex gap)
      box.childNodes.forEach((c) => { const q = c.nodeType === 3 ? (() => { const rg = document.createRange(); rg.selectNodeContents(c); return rg.getBoundingClientRect(); })() : c.nodeType === 1 ? c.getBoundingClientRect() : null; if (q && q.width) end = Math.max(end, q.right); });
      const x0 = cs.justifyContent === 'space-between' ? r.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight) - w : end + (/flex/.test(cs.display) && box.childNodes.length ? parseFloat(cs.columnGap) || 0 : 0) + (parseFloat(a.marginLeft) || 0);
      out.push({ t: 'arrow', x0: x0 * d, x1: (x0 + w) * d, y0: r.top * d, y1: r.bottom * d });
    }
    out.sort((p, q) => p.x0 - q.x0);
    return out;
  };
  const ROWS = '.menu button, .sizeList button, #setCats button'; // rows as wide as their menu: only their left side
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
      const kb = kEl && vis(kEl) && !kEl.querySelector('draft-pixel-icon') && kEl.textContent.trim() ? box(kEl) : null, ub = uEl && vis(uEl) && uEl.textContent.trim() ? box(uEl) : null;
      // the icons: their pictures (js/drafting-icons.js, N x N screen px)
      const svgs = Array.from(e.querySelectorAll('draft-pixel-icon > svg')).filter(vis), icons = svgs.map((s) => box(s));
      // round 119: the opacity icon's faint squares are lighter than the ink threshold: its picture's box counts as its ink
      const geo = svgs.filter((s) => s.parentElement.dataset.icon === 'opacity').map((s) => box(s));
      const txt = (e.innerText || '').trim(), ecs = getComputedStyle(e);
      const framed = kind === 'square' && parseFloat(ecs.borderTopWidth) > 0 && ecs.borderTopColor !== 'rgba(0, 0, 0, 0)' && ecs.borderTopColor !== ecs.backgroundColor; // a frame line by design
      const rec = Object.assign({ i: LIST.length, kind, name: name(e), b: box(e, o && o.inset), r: (rad(e) - ((o && o.inset) || 0)) * dpr, greyed, txt,
        framed, inp: inp && vis(inp) ? box(inp) : null, icons, geo, kb, ub, kTxt: kb ? kEl.textContent.trim() : '', uTxt: ub ? uEl.textContent.trim() : '', cssH: e.getBoundingClientRect().height }, o || {});
      // the control a label belongs to (a menu row's label, a group word)
      if (kind === 'label' && e.closest('.prow.top')) return; // a label beside the first row of a colour grid (by design)
      if (kind === 'label') {
        let c = e.nextElementSibling; while (c && !vis(c)) c = c.nextElementSibling;
        const ctl = c && (c.matches('.fld, button, .seg, .togs, .sw') ? c : c.querySelector('.fld, button, .seg, .togs, .sw'));
        rec.ctl = ctl ? box(ctl, ctl.matches('.seg') ? 0 : 0) : null; rec.ctlName = ctl ? name(ctl) : '';
      }
      if ((kind === 'button' || kind === 'field' || kind === 'option' || kind === 'tile' || kind === 'input') && !e.matches('.chev, #tabbar *') && !(kind === 'option' && !e.closest('#stylebar')) && !e.closest('.cpStrip, .cpWas, #toolbar')) { rec.items = A.items(e); rec.row = e.matches(ROWS); rec.rowEnd = rec.row && getComputedStyle(e).justifyContent === 'space-between'; rec.roomMin = +e.dataset.roomMin || 0; rec.roomGroup = e.dataset.roomGroup || ''; try { const U = DT.uiShared.evenRoom; if (U && U.items) { const r = e.getBoundingClientRect(); rec.pred = U.items(e, r, dpr, 0, 0).map((q) => [q.t, q.x0, q.x1, q.y0, q.y1]); } } catch (x) { rec.pred = String(x); } /* what ui-room.js works out for the box (report.json: room.pred) */ } // round 129: the even room
      rec.parentKey = e.parentElement ? name(e.parentElement) + '@' + Math.round(e.parentElement.getBoundingClientRect().top) : '';
      LIST.push(rec); rec.el = e;
    };
    roots.forEach((root) => {
      if (root.id === 'tip') { push(root, 'tip'); root.querySelectorAll('kbd').forEach((e) => push(e, 'button')); return; } // round 83: the tooltip and its key caps
      root.querySelectorAll('.fld').forEach((e) => push(e, 'field'));
      root.querySelectorAll('input.num').forEach((e) => { if (!e.closest('.fld')) push(e, 'input'); }); // round 129c: a dialog's field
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
        // round 129: the even room (his rule): each item's ink inside its own span (to half-way to its neighbours), then the free
        // room from the box's painted edge to the thing at that edge against the room above and below that thing
        if (e.items && e.items.length) {
          const its = e.items, own2 = (x0, x1) => { let m = 0; for (let y = P.t + 1; y < P.b - 1; y++) for (let x = x0; x < x1; x++) { const q = at(x, y); if (q >= 0) m = Math.max(m, Math.abs(L(D, q) - lf)); } return Math.max(18, 0.4 * m); };
          const inkOf = its.map((it, k) => {
            const a = Math.max(P.l + 1, Math.floor(k ? Math.max(it.x0 - 1, (its[k - 1].x1 + it.x0) / 2) : it.x0 - 2)), b = Math.min(P.r - 1, Math.ceil(k < its.length - 1 ? Math.min(it.x1 + 1, (it.x1 + its[k + 1].x0) / 2) : it.x1 + 2));
            if (b <= a) return null;
            const y0 = it.t === 'text' ? Math.max(P.t + 1, Math.floor(it.y0) - 1) : P.t + 1, y1 = it.t === 'text' ? Math.min(P.b - 1, Math.ceil(it.y1) + 1) : P.b - 1; // a word: its own line (lines one over the other)
            const t0 = thr; thr = own2(a, b); const v = ink(a, b, y0, y1); thr = t0; return v;
          });
          const vr = (k) => { // free room above and below the k-th item: an icon its ink; a word from the top of its capitals to its base line
            const it = its[k], v = inkOf[k]; if (!v) return null;
            if (it.t !== 'text' && it.t !== 'value') return [v.y0 - P.t, P.b - v.y1];
            const s = it.txt || '', base = /[A-Za-z0-9]/.test(s) && !/[gjpqyQ,;()]/.test(s) ? v.y1 : Math.round(it.base || v.y1); // a word with g, p, y: its base line from the font
            const top = it.capH ? base - it.capH : v.y0; // the top of the capitals of its size (rule 4: every word of one size counts the same)
            return [top - P.t, P.b - base];
          };
          const room = {}, l = its.length - 1;
          // a flat thing alone (a line sample, a dash pattern, an arrowhead: at most 0.6 as high as wide) has much room above
          // and below; like the menu arrow it takes the room of the opposite side: it is centred (the left / right check above)
          const flat = (k) => its[k].t === 'flat' || (its[k].t === 'icon' && inkOf[k] && (inkOf[k].y1 - inkOf[k].y0) <= 0.6 * (inkOf[k].x1 - inkOf[k].x0));
          if (its.length === 1 && flat(0)) its.length = 0;
          let lead = !its.length || its[0].t === 'arrow' || its[0].t === 'flat' || its[0].input || its.every((q) => q.t === 'pic') ? null : 0;
          if (lead === 0 && its[0].t === 'text') its.forEach((q, k) => { if (q.t === 'text' && Math.abs(q.x0 - its[0].x0) < 1.5 * dpr && q.y0 < its[lead].y0) lead = k; }); // the top line of a stack
          // a field's value counts as a 0 (its digits are all as wide; ui-room.js places it so): another first digit is
          // measured where a 0 would start (the difference of their left edges, drawn on a canvas)
          let d0 = 0;
          if (lead != null && its[lead].t === 'value' && its[lead].font && its[lead].txt[0] !== '0') {
            const x = document.createElement('canvas').getContext('2d'); x.font = its[lead].font.replace(/Inter,/, 'AudT,');
            d0 = Math.round(x.measureText('0').actualBoundingBoxLeft - x.measureText(its[lead].txt[0]).actualBoundingBoxLeft);
          }
          // lines one over the other at the left edge (a name over its folder): one thing, from the first's top to the last's base line
          const stk = lead == null ? [] : its.map((q, k) => k).filter((k) => k !== lead && its[k].t === 'text' && its[lead].t === 'text' && Math.abs(its[k].x0 - its[lead].x0) < 1.5 * dpr && its[k].y0 > its[lead].y0 + 2 && inkOf[k]);
          if (lead != null && inkOf[lead] && stk.length) { const a = vr(lead), b = vr(stk[stk.length - 1]); if (a && b) room.l = { room: Math.min(inkOf[lead].x0, ...stk.map((k) => inkOf[k].x0)) - P.l, want: Math.min(a[0], b[1]), vr: [a[0], b[1]], what: 'lines' }; }
          else if (lead != null && inkOf[lead] && !(its[lead].lines > 1)) { const q = vr(lead); if (q) room.l = { room: inkOf[lead].x0 - P.l - d0, want: Math.min(q[0], q[1]), vr: q, what: its[lead].t + (d0 ? ' (as a 0: ' + d0 + ')' : '') }; }
          if (e.roomMin && room.l) room.l.want = Math.max(room.l.want, Math.round(e.roomMin * dpr)); // round 130: at least that much at each side (Text style)
          if (e.rowEnd && its.length > 1 && inkOf[l] && inkOf[l].x0 > (P.l + P.r) / 2) { // a row with a shortcut or a submenu's arrow at its right end
            const q = its[l].t === 'arrow' ? null : vr(l), w = q ? Math.min(q[0], q[1]) : room.l ? room.l.want : null;
            if (w != null) room.r = { room: P.r - inkOf[l].x1, want: w, vr: q, what: its[l].t };
          }
          if (!e.row && its.length) {
            if (its[l].t === 'arrow' && l > 0 && inkOf[l] && inkOf[l - 1]) room.arrow = { gap: inkOf[l].x0 - inkOf[l - 1].x1 - (its[l - 1].extra || 0), right: P.r - inkOf[l].x1, want: room.l ? room.l.want : null };
            else if (its[l].t !== 'flat' && its[l].t !== 'arrow' && !(its[l].t === 'value' && l) && !(e.kind === 'field' && !l) && inkOf[l] && !(its[l].lines > 1)) { const q = vr(l); if (q) room.r = { room: P.r - inkOf[l].x1, want: Math.min(q[0], q[1]), vr: q, what: its[l].t }; }
            // round 130 (his wish): a button with an icon at one end and a word at the other: both sides the larger room (the word's)
            if (e.kind === 'button' && room.l && room.r && l > 0 && ((its[0].t === 'icon' && its[l].t === 'text') || (its[0].t === 'text' && its[l].t === 'icon'))) room.l.want = room.r.want = Math.max(room.l.want, room.r.want);
            if (e.roomMin && room.l && room.r) room.r.want = Math.max(room.r.want, room.l.want);
          }
          if (room.l || room.r || room.arrow) { res.room = room; room.wh = [P.r - P.l, P.b - P.t]; room.group = e.roomGroup || ''; /* round 144b: as wide as the widest of its group */ room.its = its.map((it, k) => [it.t, +it.x0.toFixed(2), +it.x1.toFixed(2), inkOf[k] ? [inkOf[k].x0, inkOf[k].y0, inkOf[k].x1, inkOf[k].y1] : null]); room.P = [P.l, P.t, P.r, P.b]; room.pred = e.pred; }
        }
        // where each icon's ink sits in its button (vOff / hOff, as for text); round 124: no measure of sharpness (Astra's drawings
        // decide their own soft pixels; tests/app-icons/run.js compares them with Astra's)
        res.iconSharp = e.icons.map((ib) => {
          const x0 = Math.floor(ib[0]), y0 = Math.floor(ib[1]), x1 = Math.ceil(ib[2]), y1 = Math.ceil(ib[3]);
          const ib2 = ink(x0, x1, y0, y1);
          if (!ib2) return null;
          return { vOff: +(((ib2.y0 - P.t) - (P.b - ib2.y1)) / 2).toFixed(2), hOff: e.kind !== 'field' ? +(((ib2.x0 - P.l) - (P.r - ib2.x1)) / 2).toFixed(2) : null };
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
  // Round 124 (Astra's icons, js/drafting-icons.js): every shown icon's picture lies on whole screen pixels (within 0.02, the
  // browser's 1/64 px step) and is drawn at its own size, N x N screen pixels (one square of its drawing = one screen pixel;
  // squeezed or stretched by its layout, every square would be scaled). Its pixels against Astra's: tests/app-icons/run.js.
  A.iconPlace = function (rootSels) {
    const roots = [].concat(...rootSels.map((s) => Array.from(document.querySelectorAll(s)))).filter(vis), res = [], seen = new Set(), d = devicePixelRatio;
    roots.forEach((root) => root.querySelectorAll('draft-pixel-icon').forEach((e) => {
      const g = e.firstElementChild; if (seen.has(e) || !g || !vis(g)) return; seen.add(e);
      const r = g.getBoundingClientRect(), n = +(g.getAttribute('viewBox') || '0 0 0').split(' ')[2], host = e.closest('button, label, [data-title], .k, kbd') || e;
      const who = name(host) + ' (' + e.dataset.icon + ')';
      if (Math.abs(r.width * d - n) > 0.02 || Math.abs(r.height * d - n) > 0.02) res.push({ kind: 'icon squeezed', name: who, where: 'shown ' + (r.width * d).toFixed(2) + ' x ' + (r.height * d).toFixed(2) + ' screen px of ' + n });
      const fx = r.left * d - Math.round(r.left * d), fy = r.top * d - Math.round(r.top * d);
      if (Math.abs(fx) > 0.02 || Math.abs(fy) > 0.02) res.push({ kind: 'icon off its pixels', name: who, where: fx.toFixed(2) + ', ' + fy.toFixed(2) });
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
  // round 126 (his report: the tab's name sat low, the x's square nearer the right edge than the top): with the mouse on the
  // active tab's x, on the screen image: the x's hover square (scanned from a point a quarter inside it, away from the sign and
  // the round corners) against the tab's painted fill (its foot runs into the top bar: the bottom is the tab row's end); the
  // ink of the name against the tab's middle, the x sign's against the +'s (screen px, + = low); round 126b: the x sign's free
  // pixels above and below it inside its square, the +'s middle against the tab's
  A.tabRow = async function (dataUrl) {
    const img = new Image(); img.src = dataUrl; await img.decode();
    const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
    const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0);
    const D = cx.getImageData(0, 0, img.width, img.height).data, W = img.width, H = img.height, d = devicePixelRatio;
    const px = (x, y) => { const p = (y * W + x) * 4; return [D[p], D[p + 1], D[p + 2]]; };
    const far = (a, b, k) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2])) > k;
    const rgb = (e) => getComputedStyle(e).backgroundColor.match(/[\d.]+/g).slice(0, 3).map(Number);
    const t = document.querySelector('#tabbar .tab.active'), x = t && t.querySelector('.x'), plus = document.getElementById('tabNew');
    if (!t || !x || !x.matches(':hover')) return [{ kind: 'tab row', name: '#tabbar the active tab', missing: true }];
    const R = (e) => { const r = e.getBoundingClientRect(); return [r.left * d, r.top * d, r.right * d, r.bottom * d]; };
    const same = (X, y, c) => X >= 0 && y >= 0 && X < W && y < H && !far(px(X, y), c, 2);
    const run = (X, y, dx, dy, c) => { while (same(X + dx, y + dy, c)) { X += dx; y += dy; } return dx ? X : y; };
    const xr = R(x), hc = rgb(x), fc = rgb(t), q = (xr[2] - xr[0]) / 4, X0 = Math.round(xr[0] + q), Y0 = Math.round(xr[1] + q);
    const sq = [run(X0, Y0, -1, 0, hc), run(X0, Y0, 0, -1, hc), run(X0, Y0, 1, 0, hc) + 1, run(X0, Y0, 0, 1, hc) + 1];
    const card = [run(X0, sq[1] - 1, 0, -1, fc), run(sq[2], Y0, 1, 0, fc) + 1, Math.round(R(document.getElementById('tabbar'))[3])];
    const ink = (r, bg) => { let y0 = 1e9, y1 = -1;
      for (let y = Math.ceil(r[1]); y < Math.floor(r[3]); y++) for (let X = Math.ceil(r[0]); X < Math.floor(r[2]); X++) if (far(px(X, y), bg, 60)) { y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
      return y1 < 0 ? null : [y0, y1]; }, im = (a) => a && (a[0] + a[1]) / 2;
    const tr = R(t), nr = R(t.querySelector('.name')), pr = R(plus), mid = (card[0] + card[2]) / 2;
    const name = im(ink([nr[0], card[0] + 1, nr[2], card[2] - 1], fc)), signInk = ink([sq[0] + 1, sq[1] + 1, sq[2] - 1, sq[3] - 1], hc), sign = im(signInk);
    const plusInk = im(ink(pr, px(Math.floor(pr[2]) - 2, Math.floor(pr[1]) + 1)));
    return [{ kind: 'tab row', name: '#tabbar the active tab', size: [sq[2] - sq[0], sq[3] - sq[1]], gaps: { top: sq[1] - card[0], right: card[1] - sq[2], bottom: card[2] - sq[3] },
      nameOff: name == null ? null : name - mid, sign: signInk && { top: signInk[0] - sq[1], bottom: sq[3] - signInk[1] }, plusOff: plusInk == null ? null : plusInk - mid, signPlusOff: sign == null || plusInk == null ? null : sign - plusInk, tabTop: +(tr[1] - Math.round(tr[1])).toFixed(2) }];
  };
  // round 126c (his report: the +'s hover fill did not look in the right place): with the mouse on the +, on the screen image:
  // its hover fill (scanned from a point in its free top left, between the round corner and the sign) against the tab before it
  // (round 126d, his screenshot: the open tab's card) and the tab row's top and bottom, and the + sign's ink inside the fill
  A.plusFill = async function (dataUrl) {
    const img = new Image(); img.src = dataUrl; await img.decode();
    const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
    const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0);
    const D = cx.getImageData(0, 0, img.width, img.height).data, W = img.width, H = img.height, d = devicePixelRatio;
    const px = (x, y) => { const p = (y * W + x) * 4; return [D[p], D[p + 1], D[p + 2]]; };
    const far = (a, b, k) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2])) > k;
    const p = document.getElementById('tabNew');
    if (!p || !p.matches(':hover')) return [{ kind: 'plus fill', name: '#tabNew', missing: true }];
    const r = p.getBoundingClientRect(), X0 = Math.round((r.left + 11) * d), Y0 = Math.round((r.top + 11) * d), fc = px(X0, Y0);
    const same = (X, y) => X >= 0 && y >= 0 && X < W && y < H && !far(px(X, y), fc, 2);
    const B = [Math.round(r.left * d), Math.round(r.top * d), Math.round(r.right * d), Math.round(r.bottom * d)], first = (g, a, b, s) => { for (let i = a; i !== b; i += s) if (g(i)) return i; return null; };
    const f = [first((X) => same(X, Y0), B[0], B[2], 1), first((y) => same(X0, y), B[1], B[3], 1), first((X) => same(X, Y0), B[2] - 1, B[0], -1) + 1, first((y) => same(X0, y), B[3] - 1, B[1], -1) + 1]; // from the box's edges inwards: the sign cannot stop it
    let a = [1e9, 1e9, -1, -1];
    for (let y = f[1]; y < f[3]; y++) for (let X = f[0]; X < f[2]; X++) if (far(px(X, y), fc, 60)) { a[0] = Math.min(a[0], X); a[1] = Math.min(a[1], y); a[2] = Math.max(a[2], X + 1); a[3] = Math.max(a[3], y + 1); }
    const bar = document.getElementById('tabbar').getBoundingClientRect(), row = [Math.round((bar.bottom - 32) * d), Math.round(bar.bottom * d)];
    return [{ kind: 'plus fill', name: '#tabNew', inRow: { left: f[0] - Math.round(r.left * d), top: f[1] - row[0], bottom: row[1] - f[3] },
      sign: a[2] < 0 ? null : { left: a[0] - f[0], right: f[2] - a[2], top: a[1] - f[1], bottom: f[3] - a[3] } }];
  };
})();
