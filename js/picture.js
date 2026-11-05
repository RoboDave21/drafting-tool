'use strict';
/*
 * picture.js - pictures as drawing objects: the image store of the document, loading and
 * caching the images, "transparent white", cropping, pasting screenshots, and copy / paste of
 * shapes through the system clipboard (so they also go into a drawing in another browser tab).
 *
 * The data of each image (a data URL) is stored once in DT.doc.images[id]; picture shapes only
 * hold the id. So undo steps and copies stay small. Images are never removed while editing
 * (undo may need them again); saving writes only the ones that are used.
 */
(function () {
  const DT = window.DT;
  const FULL = [0, 0, 1, 1];

  // ---------- image store ----------
  DT.addImage = function (data, pw, ph) {
    const id = 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); // unique, also across drawings
    DT.doc.images[id] = { data: data, w: pw, h: ph };
    return id;
  };
  // the images the given shapes use, by id (doc: the drawing they are in, default the open one)
  DT.usedImages = function (shapes, doc) {
    const out = {}, d = doc || DT.doc;
    for (const s of shapes) if (s.type === 'image' && d.images[s.img]) out[s.img] = d.images[s.img];
    return out;
  };
  // what is written to a .dtool file: the drawing with only the images and plan files that are used
  DT.docForSave = function (doc) {
    const d = doc || DT.doc;
    return Object.assign({}, d, { images: DT.usedImages(d.shapes, d), plans: DT.usedPlans(d.shapes, d) });
  };

  // ---------- loaded images ----------
  const cache = new Map(); // image id -> { img, ready, white, promise }
  function entry(id, img) {
    let e = cache.get(id);
    if (e) return e;
    if (img) { // already loaded (pasted or cut out of the plan)
      e = { img: img, ready: true, promise: Promise.resolve() };
    } else {
      const rec = DT.doc.images[id];
      e = { img: new Image(), ready: false };
      e.promise = new Promise(function (resolve) {
        if (!rec) return resolve();
        e.img.onload = function () { e.ready = true; DT.requestRender(); resolve(); };
        e.img.onerror = function () { resolve(); };
        e.img.src = rec.data;
      });
    }
    cache.set(id, e);
    return e;
  }
  DT.clearImageCache = function () { cache.clear(); };
  // What to draw for picture s (null while it is still loading): the image itself, or a copy with
  // other colours, see-through white or a see-through colour, and filled insides. The last few copies of
  // each image are kept, so pictures sharing an image and moving the sliders stay quick.
  DT.imageSource = function (s) {
    const e = entry(s.img);
    if (!e.ready) return null;
    const L = lookOf(s), key = lookKey(L, true);
    if (!key) return e.img;
    const vs = e.variants || (e.variants = new Map());
    let v = vs.get(key);
    if (v) vs.delete(key); // most recently used goes last
    else v = processImage(e, L);
    vs.set(key, v);
    if (vs.size > 4) vs.delete(vs.keys().next().value);
    return v;
  };
  // the settings the pixels of picture s depend on
  function lookOf(s) {
    const fill = DT.inFillOf(s);
    return { colors: s.colors || '', level: DT.bwLevelOf(s), tint: DT.tintOf(s), white: !!s.whiteKey, key: DT.keyColorOf(s), tol: DT.keyTolOf(s),
      fill: fill, op: fill ? DT.inFillOpacityOf(s) : 1, mode: s.inFillMode === 'pick' ? 'pick' : 'all', gap: DT.inGapOf(s), seeds: fill && s.inFillMode === 'pick' ? s.inSeeds || [] : [] };
  }
  // full: with the fill; without it: only what decides which pixels are lines (for the areas of Fill inside)
  function lookKey(L, full) {
    let k = L.colors + (L.colors === 'bw' ? ':' + L.level : '') + (L.tint ? ':' + L.tint : '') + (L.white ? ':white' : '') + (L.key ? '|key' + L.key + ':' + L.tol : '');
    if (full && L.fill) k += '|fill' + L.fill + ':' + L.op + ':' + L.mode + ':' + L.gap + ':' + L.seeds.map(function (q) { return q[0].toFixed(5) + ',' + q[1].toFixed(5); }).join(';');
    return k;
  }
  // resolves when all pictures of the drawing are loaded (before an export)
  DT.imagesReady = function () {
    return Promise.all(DT.doc.shapes.filter(function (s) { return s.type === 'image'; }).map(function (s) { return entry(s.img).promise; }));
  };

  // ---------- colours (pictures and the background) ----------
  // colors: '' or missing = original, 'grey', 'bw' = pure black and white (bwLevel 0..1: pixels darker
  // than this become black; higher = more black), 'invert' = light and dark swapped with the hues kept
  // (a black AutoCAD background turns white, yellow lines stay yellow).
  DT.BW_LEVEL = 0.5;
  DT.bwLevelOf = function (o) { return o && o.bwLevel != null ? o.bwLevel : DT.BW_LEVEL; };
  // Line colour (round 19): tint = '#rrggbb' gives the lines this colour after the colours above; ''
  // or missing = their own colours.
  DT.tintOf = function (o) { return o && /^#[0-9a-f]{6}$/i.test(o.tint || '') ? o.tint.toLowerCase() : ''; };
  function recolor(p, colors, level, tint) {
    const t = level * 255;
    if (colors) {
      for (let i = 0; i < p.length; i += 4) {
        const r = p[i], g = p[i + 1], b = p[i + 2];
        if (colors === 'invert') { // L -> 1 - L in HSL: max + min becomes 510 - (max + min), hue and saturation stay
          const d = 255 - Math.max(r, g, b) - Math.min(r, g, b);
          p[i] = r + d; p[i + 1] = g + d; p[i + 2] = b + d;
        } else {
          const y = 0.299 * r + 0.587 * g + 0.114 * b;
          p[i] = p[i + 1] = p[i + 2] = colors === 'bw' ? (y < t ? 0 : 255) : y;
        }
      }
    }
    if (!tint) return;
    // How much "ink" a pixel has is how far its darkest channel is from white: white stays white, black
    // and every strong colour (also the yellow of an inverted AutoCAD screenshot) take the full colour,
    // the grey edges of lines a lighter tint of it, so the lines stay smooth.
    const n = parseInt(tint.slice(1), 16), cr = n >> 16, cg = (n >> 8) & 255, cb = n & 255;
    for (let i = 0; i < p.length; i += 4) {
      const k = (255 - Math.min(p[i], p[i + 1], p[i + 2])) / 255;
      p[i] = 255 - k * (255 - cr); p[i + 1] = 255 - k * (255 - cg); p[i + 2] = 255 - k * (255 - cb);
    }
  }
  // changes the colours of a canvas in place, in strips so a huge plan needs little extra memory
  DT.recolorCanvas = function (c, colors, level, tint) {
    if (!colors && !tint) return c;
    const cx = c.getContext('2d', { willReadFrequently: true }), rows = Math.max(1, Math.floor(4e6 / c.width));
    for (let y = 0; y < c.height; y += rows) {
      const h = Math.min(rows, c.height - y), d = cx.getImageData(0, y, c.width, h);
      recolor(d.data, colors, level, tint);
      cx.putImageData(d, 0, y);
    }
    return c;
  };

  // "Transparent white": near-white pixels become see-through, light edges partly. The white is
  // taken out of the colour of those edges, so lines stay crisp on the plan underneath.
  const LO = 12, HI = 60; // how far the darkest colour channel is from white (0..255)
  // See-through colour (round 35): the background colour picked on the picture (as it is in the picture itself,
  // before Colours and Line colour) becomes see-through, colours up to the tolerance fully, then a soft edge.
  DT.KEY_TOL = 0.1;
  const KEY_RAMP = 40;
  DT.keyColorOf = function (o) { return o && /^#[0-9a-f]{6}$/i.test(o.keyColor || '') ? o.keyColor.toLowerCase() : ''; };
  DT.keyTolOf = function (o) { return o && o.keyTol != null ? o.keyTol : DT.KEY_TOL; };
  // Fill inside (round 35): areas enclosed by the lines of a picture get a colour. inFillMode 'all': every closed
  // area at once; 'pick': only the areas clicked (inSeeds, points as fractions of the whole image). inGap: gaps
  // in the lines up to about this many pixels are bridged first.
  DT.IN_GAP = 2;
  DT.IN_FILL = '#3571e7'; // the colour of the first area clicked while there is no fill colour yet (the blue of the shape palette)
  DT.IN_GAPS = 12; // the most the slider offers
  DT.inFillOf = function (o) { return o && /^#[0-9a-f]{6}$/i.test(o.inFill || '') ? o.inFill.toLowerCase() : ''; };
  DT.inFillOpacityOf = function (o) { return o && o.inFillOpacity != null ? o.inFillOpacity : 1; };
  DT.inGapOf = function (o) { return o && o.inGap != null ? o.inGap : DT.IN_GAP; };
  const FILL_MAX = 40e6; // larger pictures get no fill (the areas would need too much memory)
  function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }

  // The pixels of picture look L: recoloured, and A = how much of each pixel is foreground (0..255; the rest is
  // background: white, or the see-through colour). When something is made see-through (or the fill needs it), the
  // background is also taken out of the colour of soft edges (un-mixed), so lines stay crisp on what is below.
  function pixels(e, L) {
    const img = e.img, W = img.naturalWidth || img.width, H = img.naturalHeight || img.height;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const cx = c.getContext('2d', { willReadFrequently: true });
    const bk = lookKey(L, false);
    if (L.fill && e.base && e.base.key === bk) { // only the fill changed: start from the pixels kept from last time
      const d0 = cx.createImageData(W, H);
      d0.data.set(e.base.data);
      return { c: c, cx: cx, d: d0, W: W, H: H, A: e.base.A, pre: e.base.pre };
    }
    cx.drawImage(img, 0, 0);
    const d = cx.getImageData(0, 0, W, H), p = d.data, n = W * H;
    const orig = L.key ? new Uint8ClampedArray(p) : null; // the see-through colour is matched on the picture's own colours
    if (L.colors || L.tint) recolor(p, L.colors, L.level, L.tint);
    const out = { c: c, cx: cx, d: d, W: W, H: H, A: null, pre: null };
    const clear = L.white || L.key;
    if (!clear && !L.fill) return out;
    if (!clear) out.pre = new Uint8ClampedArray(p); // nothing see-through: only the filled pixels change
    const A = out.A = new Uint8Array(n);
    let kc = null, kr = null, lo = 0, hi = 1;
    if (L.key) {
      kc = hexRgb(L.key);
      const q = new Uint8ClampedArray([kc[0], kc[1], kc[2], 255]);
      if (L.colors || L.tint) recolor(q, L.colors, L.level, L.tint);
      kr = [q[0], q[1], q[2]]; // the see-through colour as it looks after Colours and Line colour
      lo = L.tol * 255; hi = lo + KEY_RAMP;
    }
    const useWhite = L.white || !L.key; // the fill alone measures against white
    for (let j = 0, i = 0; j < n; j++, i += 4) {
      let a = 1, bg = null;
      if (useWhite) {
        const dist = 255 - Math.min(p[i], p[i + 1], p[i + 2]);
        if (dist < HI) { a = dist <= LO ? 0 : (dist - LO) / (HI - LO); bg = 255; }
      }
      if (kc) {
        const dist = Math.max(Math.abs(orig[i] - kc[0]), Math.abs(orig[i + 1] - kc[1]), Math.abs(orig[i + 2] - kc[2]));
        if (dist < hi) { const b = dist <= lo ? 0 : (dist - lo) / (hi - lo); if (b < a) { a = b; bg = kr; } }
      }
      if (bg !== null) { // un-mix: what is left once the background share is taken out
        if (a > 0) {
          if (bg === 255) for (let k = 0; k < 3; k++) p[i + k] = Math.max(0, 255 - (255 - p[i + k]) / a);
          else for (let k = 0; k < 3; k++) p[i + k] = bg[k] + (p[i + k] - bg[k]) / a;
        }
      }
      A[j] = Math.round(a * p[i + 3]);
      if (clear) p[i + 3] = A[j];
    }
    if (L.fill) e.base = { key: bk, data: new Uint8ClampedArray(p), A: A, pre: out.pre }; // for the next change of the fill
    return out;
  }

  // ---------- Fill inside: closing gaps and finding the enclosed areas ----------
  // Chamfer distance (3 straight, 4 diagonal) of every pixel to the nearest pixel where src is 1; edge: the pixels
  // outside the picture count as such pixels too.
  function chamfer(src, W, H, edge) {
    const BIG = 1 << 29, d = new Int32Array(W * H), out = edge ? 0 : BIG;
    for (let y = 0; y < H; y++) {
      for (let x = 0, j = y * W; x < W; x++, j++) {
        if (src[j]) { d[j] = 0; continue; }
        let v = BIG;
        const l = x > 0 ? d[j - 1] : out, u = y > 0 ? d[j - W] : out;
        const ul = x > 0 && y > 0 ? d[j - W - 1] : out, ur = x < W - 1 && y > 0 ? d[j - W + 1] : out;
        v = Math.min(v, l + 3, u + 3, ul + 4, ur + 4);
        d[j] = v;
      }
    }
    for (let y = H - 1; y >= 0; y--) {
      for (let x = W - 1, j = y * W + W - 1; x >= 0; x--, j--) {
        const r = x < W - 1 ? d[j + 1] : out, dn = y < H - 1 ? d[j + W] : out;
        const dr = x < W - 1 && y < H - 1 ? d[j + W + 1] : out, dl = x > 0 && y < H - 1 ? d[j + W - 1] : out;
        d[j] = Math.min(d[j], r + 3, dn + 3, dr + 4, dl + 4);
      }
    }
    return d;
  }
  // The lines (A at least half), grown by g pixels on every side so gaps up to about 2 g are closed, and every area
  // between them numbered (4 neighbours, so a diagonal line of single pixels still closes). The areas are g smaller
  // than between the real lines; fillMask grows the fill back up to the lines. (Shrinking the lines back instead,
  // a morphological close, lost the thin bridges over the gaps, measured.) labels: 0 = line, 1… = areas;
  // border[n] = 1 when area n reaches the edge of the picture (it is outside).
  function analyse(A, W, H, g) {
    const n = W * H;
    let closed = new Uint8Array(n);
    for (let j = 0; j < n; j++) if (A[j] >= 128) closed[j] = 1;
    if (g > 0) {
      const d = chamfer(closed, W, H, false), r = 3 * g;
      for (let j = 0; j < n; j++) closed[j] = d[j] <= r ? 1 : 0;
    }
    // round 42: also the box around each area (bx0 … by1), for the hover preview and for redrawing only the part that changed
    const labels = new Int32Array(n), stack = new Int32Array(n), border = [0], bx0 = [0], by0 = [0], bx1 = [0], by1 = [0];
    let next = 0;
    for (let s = 0; s < n; s++) {
      if (closed[s] || labels[s]) continue;
      next++;
      let top = 0, edge = 0, x0 = W, y0 = H, x1 = 0, y1 = 0;
      stack[top++] = s; labels[s] = next;
      while (top) {
        const j = stack[--top], x = j % W, y = (j - x) / W;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
        if (x === 0 || y === 0 || x === W - 1 || y === H - 1) edge = 1;
        if (x > 0 && !closed[j - 1] && !labels[j - 1]) { labels[j - 1] = next; stack[top++] = j - 1; }
        if (x < W - 1 && !closed[j + 1] && !labels[j + 1]) { labels[j + 1] = next; stack[top++] = j + 1; }
        if (y > 0 && !closed[j - W] && !labels[j - W]) { labels[j - W] = next; stack[top++] = j - W; }
        if (y < H - 1 && !closed[j + W] && !labels[j + W]) { labels[j + W] = next; stack[top++] = j + W; }
      }
      border.push(edge); bx0.push(x0); by0.push(y0); bx1.push(x1); by1.push(y1);
    }
    const ink = new Uint8Array(n);
    for (let j = 0; j < n; j++) if (A[j] >= 128) ink[j] = 1;
    return { W: W, H: H, labels: labels, border: border, ink: ink, bx0: bx0, by0: by0, bx1: bx1, by1: by1 };
  }
  // the areas of look L of image entry e (kept for the last look and gap, so clicking areas and changing the
  // colour or opacity do not compute them again)
  function areasOf(e, L, A, W, H) {
    const k = lookKey(L, false) + '|' + L.gap;
    if (e.areas && e.areas.key === k) return e.areas;
    e.areas = analyse(A, W, H, L.gap);
    e.areas.key = k;
    return e.areas;
  }
  // the area under the fraction point q of the picture: the nearest area within a few pixels if q is on a line
  function areaAt(ar, q, reach) {
    const W = ar.W, H = ar.H, x0 = Math.max(0, Math.min(W - 1, Math.floor(q[0] * W))), y0 = Math.max(0, Math.min(H - 1, Math.floor(q[1] * H)));
    if (ar.labels[y0 * W + x0]) return ar.labels[y0 * W + x0];
    for (let r = 1; r <= reach; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const x = x0 + dx, y = y0 + dy;
          if (x >= 0 && y >= 0 && x < W && y < H && ar.labels[y * W + x]) return ar.labels[y * W + x];
        }
      }
    }
    return 0;
  }
  // which areas get the fill: 'all': every one not open to the edge of the picture; 'pick': the clicked ones (null: none)
  function wantOf(ar, mode, seeds, gap) {
    const want = new Uint8Array(ar.border.length);
    let any = false;
    if (mode !== 'pick') { for (let l = 1; l < ar.border.length; l++) if (!ar.border[l]) { want[l] = 1; any = true; } }
    else for (const q of seeds) { const l = areaAt(ar, q, gap + 3); if (l && !ar.border[l]) { want[l] = 1; any = true; } }
    return any ? want : null;
  }
  // which pixels get the fill: the wanted areas, grown over the lines next to them by the gap + 1 pixel, so a bridged gap
  // and the soft inner edges of the lines lie on the fill too (lines elsewhere, such as text outside, get no fill below
  // them). Worked out for the rectangle x0, y0 - x1, y1 (end not included; round 42: a part, so a click or a drag redraws
  // only what changed); m has one entry per pixel of that rectangle. Near the edge of the rectangle the growing misses
  // areas outside it, so a part is taken gap + 2 pixels larger than what is used of it.
  function maskRect(ar, want, gap, x0, y0, x1, y1) {
    const W = ar.W, rw = x1 - x0, n = rw * (y1 - y0), lab = ar.labels, ink = ar.ink, m = new Uint8Array(n);
    let front = new Int32Array(n), nf = new Int32Array(n), len = 0;
    for (let y = y0, k = 0; y < y1; y++) {
      for (let x = x0, j = y * W + x0; x < x1; x++, j++, k++) {
        const l = lab[j];
        if (!l || !want[l]) continue;
        m[k] = 1; // only the pixels next to a line start the growing
        if ((x > x0 && !lab[j - 1]) || (x < x1 - 1 && !lab[j + 1]) || (y > y0 && !lab[j - W]) || (y < y1 - 1 && !lab[j + W])) front[len++] = k;
      }
    }
    // grow over the line band only (never into another area), 8 neighbours, gap + 1 steps; a pixel of a real line is
    // filled below but the growing stops there, so it does not come out on the other side of a thin line
    for (let step = 0; step <= gap && len; step++) {
      let nl = 0;
      for (let f = 0; f < len; f++) {
        const k = front[f], ry = (k / rw) | 0, rx = k - ry * rw, j = (ry + y0) * W + x0 + rx;
        if (ink[j] && !lab[j] && step > 0) continue;
        const l = rx > 0, r = rx < rw - 1, u = ry > 0, d = k + rw < n;
        if (l && !m[k - 1] && !lab[j - 1]) { m[k - 1] = 1; nf[nl++] = k - 1; }
        if (r && !m[k + 1] && !lab[j + 1]) { m[k + 1] = 1; nf[nl++] = k + 1; }
        if (u) {
          if (!m[k - rw] && !lab[j - W]) { m[k - rw] = 1; nf[nl++] = k - rw; }
          if (l && !m[k - rw - 1] && !lab[j - W - 1]) { m[k - rw - 1] = 1; nf[nl++] = k - rw - 1; }
          if (r && !m[k - rw + 1] && !lab[j - W + 1]) { m[k - rw + 1] = 1; nf[nl++] = k - rw + 1; }
        }
        if (d) {
          if (!m[k + rw] && !lab[j + W]) { m[k + rw] = 1; nf[nl++] = k + rw; }
          if (l && !m[k + rw - 1] && !lab[j + W - 1]) { m[k + rw - 1] = 1; nf[nl++] = k + rw - 1; }
          if (r && !m[k + rw + 1] && !lab[j + W + 1]) { m[k + rw + 1] = 1; nf[nl++] = k + rw + 1; }
        }
      }
      const t = front; front = nf; nf = t; len = nl;
    }
    return m;
  }
  function fillMask(ar, L) {
    const want = wantOf(ar, L.mode, L.seeds, L.gap);
    return want ? maskRect(ar, want, L.gap, 0, 0, ar.W, ar.H) : null;
  }
  // the fill colour under the foreground of the masked pixels of the rectangle x0, y0 - x1, y1 (m: one entry per pixel of
  // it). src: the pixels before the fill (whole picture, width W), pre: the same before un-mixing (nothing see-through);
  // dst: the whole picture (the same array as src) or, with local, an array just the size of the rectangle.
  function fillPixels(src, A, pre, dst, W, x0, y0, x1, y1, L, m, local) {
    const f = hexRgb(L.fill), op = L.op;
    for (let y = y0, k = 0; y < y1; y++) {
      for (let x = x0, j = y * W + x0; x < x1; x++, j++, k++) {
        const i = j * 4, o = local ? k * 4 : i;
        if (!m[k]) {
          const from = pre || src;
          if (local || from !== dst) { dst[o] = from[i]; dst[o + 1] = from[i + 1]; dst[o + 2] = from[i + 2]; dst[o + 3] = from[i + 3]; }
          continue;
        }
        const a = A[j] / 255;
        if (pre) { // nothing see-through: the fill replaces the white below the lines, at its opacity over that white
          for (let c = 0; c < 3; c++) dst[o + c] = src[i + c] * a + (op * f[c] + (1 - op) * 255) * (1 - a);
          dst[o + 3] = 255;
        } else { // the lines (and what is left of their soft edges) over the fill
          const oa = a + op * (1 - a);
          if (oa > 0) for (let c = 0; c < 3; c++) dst[o + c] = (src[i + c] * a + f[c] * op * (1 - a)) / oa;
          else for (let c = 0; c < 3; c++) dst[o + c] = src[i + c];
          dst[o + 3] = Math.round(oa * 255);
        }
      }
    }
  }

  // a copy of the image with other colours and line colour (first), see-through white or colour (then) and the
  // fill inside (last)
  function processImage(e, L) {
    const P = pixels(e, L);
    if (L.fill && P.W * P.H <= FILL_MAX) {
      const m = fillMask(areasOf(e, L, P.A, P.W, P.H), L);
      if (m) fillPixels(P.d.data, P.A, P.pre, P.d.data, P.W, 0, 0, P.W, P.H, L, m, false);
      else if (P.pre) P.d.data.set(P.pre);
    } else if (P.pre) P.d.data.set(P.pre);
    P.cx.putImageData(P.d, 0, 0);
    return P.c;
  }
  // ---------- Pick areas (round 35; round 42: drag, Shift removes, hover preview, quick redraw) ----------
  // The areas of picture s as they are now: { ar, gap, key }, worked out once per look and gap (the colour does not
  // matter); null while the picture loads, { tooBig: true } over FILL_MAX.
  function fillInfo(s) {
    const e = entry(s.img);
    if (!e.ready) return null;
    const L = lookOf(s), W = e.img.naturalWidth || e.img.width, H = e.img.naturalHeight || e.img.height;
    if (W * H > FILL_MAX) return { tooBig: true };
    L.fill = L.fill || '#000000'; // the areas do not depend on the colour
    const k = lookKey(L, false) + '|' + L.gap;
    const ar = e.areas && e.areas.key === k ? e.areas : areasOf(e, L, pixels(e, L).A, W, H);
    return { ar: ar, gap: L.gap, key: k };
  }
  // the deepest point of every area (farthest from the lines), so a picked area stays picked when Close gaps changes;
  // worked out once per areas
  function repsOf(ar) {
    if (ar.rep) return ar.rep;
    const W = ar.W, n = W * ar.H, lab = ar.labels, line = new Uint8Array(n);
    for (let j = 0; j < n; j++) if (!lab[j]) line[j] = 1;
    const d = chamfer(line, W, ar.H, false), rep = new Int32Array(ar.border.length), best = new Int32Array(ar.border.length);
    for (let j = 0; j < n; j++) { const l = lab[j]; if (l && d[j] > best[l]) { best[l] = d[j]; rep[l] = j; } }
    return (ar.rep = rep);
  }
  function fracOfPixel(ar, j) { const x = j % ar.W; return [(x + 0.5) / ar.W, ((j - x) / ar.W + 0.5) / ar.H]; }
  DT.fillAreas = {
    info: fillInfo,
    // the area at fraction point q: 0 = a line, else its number
    at: function (I, q) { return areaAt(I.ar, q, I.gap + 3); },
    open: function (I, l) { return !!I.ar.border[l]; }, // reaches the edge of the picture: not enclosed
    // the point stored for area l (its deepest point)
    point: function (I, l) { return fracOfPixel(I.ar, repsOf(I.ar)[l]); },
    // the points of every enclosed area but `but` (All, then Shift: the areas picked instead)
    allBut: function (I, but) {
      const out = [], rep = repsOf(I.ar);
      for (let l = 1; l < I.ar.border.length; l++) if (!I.ar.border[l] && l !== but) out.push(fracOfPixel(I.ar, rep[l]));
      return out;
    },
    // the numbers of the enclosed areas the seeds fill
    picked: function (I, seeds) {
      const out = new Set();
      for (const q of seeds || []) { const l = areaAt(I.ar, q, I.gap + 3); if (l && !I.ar.border[l]) out.add(l); }
      return out;
    },
    // Hover preview: area l as a small picture of its own box in colour col ('#rrggbb'); kept for the last area asked
    mask: function (I, l, col) {
      const ar = I.ar, h = ar.hov;
      if (h && h.l === l && h.col === col) return h;
      const x0 = ar.bx0[l], y0 = ar.by0[l], w = ar.bx1[l] - x0 + 1, hh = ar.by1[l] - y0 + 1, W = ar.W, lab = ar.labels;
      const c = document.createElement('canvas');
      c.width = w; c.height = hh;
      const cx = c.getContext('2d'), d = cx.createImageData(w, hh), p = d.data, rgb = hexRgb(col);
      for (let y = 0, k = 0; y < hh; y++) {
        for (let x = 0, j = (y + y0) * W + x0; x < w; x++, j++, k += 4) {
          if (lab[j] !== l) continue;
          p[k] = rgb[0]; p[k + 1] = rgb[1]; p[k + 2] = rgb[2]; p[k + 3] = 255;
        }
      }
      cx.putImageData(d, 0, 0);
      return (ar.hov = { l: l, col: col, c: c, x: x0, y: y0, w: w, h: hh, W: W, H: ar.H });
    },
    // After the picked areas of s changed (mode and seeds: what they were before): the shown copy of the picture is changed
    // in place, only around the areas that changed, instead of being made again (measured on a 4K screenshot: about
    // 0.12 s for the whole picture). false if there is no such copy; the next drawing then makes it as before.
    patch: function (s, mode, seeds) {
      const e = entry(s.img), L = lookOf(s);
      if (!e.ready || !e.variants || !e.base || !e.areas || !L.fill || L.mode !== 'pick') return false;
      const Lo = Object.assign({}, L, { mode: mode, seeds: mode === 'pick' ? seeds || [] : [] }), ko = lookKey(Lo, true), kn = lookKey(L, true);
      const v = e.variants.get(ko), bk = lookKey(L, false), ar = e.areas;
      if (!v || e.base.key !== bk || ar.key !== bk + '|' + L.gap) return false;
      const none = new Uint8Array(ar.border.length), was = wantOf(ar, Lo.mode, Lo.seeds, L.gap) || none, now = wantOf(ar, 'pick', L.seeds, L.gap) || none;
      let x0 = ar.W, y0 = ar.H, x1 = -1, y1 = -1;
      for (let l = 1; l < now.length; l++) {
        if (was[l] === now[l]) continue;
        x0 = Math.min(x0, ar.bx0[l]); y0 = Math.min(y0, ar.by0[l]); x1 = Math.max(x1, ar.bx1[l]); y1 = Math.max(y1, ar.by1[l]);
      }
      if (x1 >= 0) {
        const g = L.gap + 1, M = g + 1, W = ar.W, H = ar.H;
        const rx0 = Math.max(0, x0 - g), ry0 = Math.max(0, y0 - g), rx1 = Math.min(W, x1 + 1 + g), ry1 = Math.min(H, y1 + 1 + g); // what changes
        const mx0 = Math.max(0, rx0 - M), my0 = Math.max(0, ry0 - M), mx1 = Math.min(W, rx1 + M), my1 = Math.min(H, ry1 + M); // worked out
        const m = maskRect(ar, now, L.gap, mx0, my0, mx1, my1), cx = v.getContext('2d', { willReadFrequently: true });
        const d = cx.createImageData(mx1 - mx0, my1 - my0);
        fillPixels(e.base.data, e.base.A, e.base.pre, d.data, W, mx0, my0, mx1, my1, L, m, true);
        cx.putImageData(d, mx0, my0, rx0 - mx0, ry0 - my0, rx1 - rx0, ry1 - ry0);
      }
      e.variants.delete(ko);
      e.variants.set(kn, v);
      return true;
    }
  };
  // the colour of picture s at fraction point q, as it is in the picture itself ('#rrggbb'), and as it is shown
  DT.pictureColorAt = function (s, q) {
    const e = entry(s.img);
    if (!e.ready) return null;
    const W = e.img.naturalWidth || e.img.width, H = e.img.naturalHeight || e.img.height;
    const c = document.createElement('canvas');
    c.width = c.height = 1;
    const cx = c.getContext('2d', { willReadFrequently: true });
    cx.drawImage(e.img, Math.max(0, Math.min(W - 1, Math.floor(q[0] * W))), Math.max(0, Math.min(H - 1, Math.floor(q[1] * H))), 1, 1, 0, 0, 1, 1);
    const p = cx.getImageData(0, 0, 1, 1).data;
    return '#' + ((1 << 24) + (p[0] << 16) + (p[1] << 8) + p[2]).toString(16).slice(1);
  };
  // Auto (round 35b): the background colour of picture s, found as the most common colour along the edges of its shown part
  // (colours within 8 steps per channel count as one; the result is their average). null if no colour has at least a fifth
  // of the edge, or while the picture loads.
  DT.autoKeyColor = function (s) {
    const e = entry(s.img);
    if (!e.ready) return null;
    const W = e.img.naturalWidth || e.img.width, H = e.img.naturalHeight || e.img.height, c = s.crop || FULL;
    const x0 = Math.floor(c[0] * W), y0 = Math.floor(c[1] * H), w = Math.max(1, Math.round((c[2] - c[0]) * W)), h = Math.max(1, Math.round((c[3] - c[1]) * H));
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.drawImage(e.img, x0, y0, w, h, 0, 0, w, h);
    const d = cx.getImageData(0, 0, w, h).data, bins = new Map();
    let n = 0;
    const add = function (x, y) {
      const i = (y * w + x) * 4;
      if (d[i + 3] < 128) return;
      const k = (d[i] >> 3) * 1024 + (d[i + 1] >> 3) * 32 + (d[i + 2] >> 3);
      const b = bins.get(k) || bins.set(k, [0, 0, 0, 0]).get(k);
      b[0]++; b[1] += d[i]; b[2] += d[i + 1]; b[3] += d[i + 2];
      n++;
    };
    for (let r = 0; r < Math.min(2, w, h); r++) { // two pixel rows along every edge
      for (let x = 0; x < w; x++) { add(x, r); add(x, h - 1 - r); }
      for (let y = 0; y < h; y++) { add(r, y); add(w - 1 - r, y); }
    }
    let best = null;
    for (const b of bins.values()) if (!best || b[0] > best[0]) best = b;
    if (!best || best[0] < n / 5) return null;
    const hex = function (v) { return Math.round(v / best[0]).toString(16).padStart(2, '0'); };
    return '#' + hex(best[1]) + hex(best[2]) + hex(best[3]);
  };
  // the see-through colour of s as it looks after its Colours and Line colour (for the swatch in the menu)
  DT.keyShown = function (s) {
    const k = DT.keyColorOf(s);
    if (!k) return '';
    const c = hexRgb(k), q = new Uint8ClampedArray([c[0], c[1], c[2], 255]);
    recolor(q, s.colors || '', DT.bwLevelOf(s), DT.tintOf(s));
    return '#' + ((1 << 24) + (q[0] << 16) + (q[1] << 8) + q[2]).toString(16).slice(1);
  };

  // ---------- adding pictures ----------
  // frame: centre and size in world units. img: the image or canvas if it is already loaded.
  // extra: more settings of the new picture (a piece cut out of the plan takes the plan's colours).
  DT.addPicture = function (data, pw, ph, frame, img, extra) {
    const id = DT.addImage(data, pw, ph);
    entry(id, img);
    const s = Object.assign({ id: DT.newId(), type: 'image', img: id, x: frame.x, y: frame.y, w: frame.w, h: frame.h, rot: 0,
      crop: FULL.slice(), opacity: 1, whiteKey: false, lockAspect: true }, extra);
    DT.firstOrigin(s);
    DT.doc.shapes.push(s);
    DT.setTool('select');
    DT.sel = new Set([s.id]);
    DT.commit();
    return s;
  };
  // A pasted, dropped or handed-over picture, as large as it was on the screen, centred on screen
  // point sp (default: the middle of the view). Resolves with the new shape.
  DT.addPictureFile = function (file, sp) {
    return new Promise(function (resolve, reject) {
      const r = new FileReader();
      r.onload = function () {
        const img = new Image();
        img.onload = function () {
          const k = 1 / (DT.view.zoom * (window.devicePixelRatio || 1)); // one image pixel = one screen pixel
          const c = DT.fromScreen(sp || { x: DT.canvas.clientWidth / 2, y: DT.canvas.clientHeight / 2 });
          resolve(DT.addPicture(r.result, img.naturalWidth, img.naturalHeight, { x: c.x, y: c.y, w: img.naturalWidth * k, h: img.naturalHeight * k }, img));
        };
        img.onerror = function () { reject(new Error('This image could not be read.')); };
        img.src = r.result;
      };
      r.onerror = function () { reject(r.error); };
      r.readAsDataURL(file);
    });
  };
  function pasteImageFile(file) {
    DT.addPictureFile(file).then(function () {
      DT.toast('Image pasted. Use "Resize" to bring it to its real size.', 6000);
    }, function (e) { DT.toast(e.message); });
  }

  // ---------- cropping ----------
  // The whole image (also the cropped-away part) in the shape's own coordinates: left, top, size.
  // crop = [left, top, right, bottom] as fractions of the whole image. A mirrored picture (flip)
  // shows the image mirrored in its own x: imageSpace = true gives the frame before mirroring, in
  // which x runs along the image's own left-right (local x times -1 when flipped).
  DT.fullFrame = function (s, imageSpace) {
    const c = s.crop || FULL, fw = s.w / (c[2] - c[0]), fh = s.h / (c[3] - c[1]);
    const x = -s.w / 2 - c[0] * fw;
    return { x: s.flip && !imageSpace ? -x - fw : x, y: -s.h / 2 - c[1] * fh, w: fw, h: fh };
  };
  // Crops picture t to c; o is t at the start of the change. The image itself does not move.
  DT.setCrop = function (t, o, c) {
    const f = DT.fullFrame(o, true), mx = f.x + ((c[0] + c[2]) / 2) * f.w;
    t.crop = c.slice();
    t.w = (c[2] - c[0]) * f.w; t.h = (c[3] - c[1]) * f.h;
    const m = DT.toWorld(o, { x: o.flip ? -mx : mx, y: f.y + ((c[1] + c[3]) / 2) * f.h });
    t.x = m.x; t.y = m.y;
  };
  DT.isCropped = function (s) { const c = s.crop || FULL; return c[0] > 0 || c[1] > 0 || c[2] < 1 || c[3] < 1 || DT.hasClip(s); };

  // ---------- free crop (round 35) ----------
  // clip: the outline of a free crop, points [u, v] as fractions of the whole image (u along the image's own x,
  // before mirroring), like crop. Only what is inside it (and inside crop) shows. Pictures and plans.
  DT.hasClip = function (s) { return !!s && Array.isArray(s.clip) && s.clip.length >= 3; };
  // the outline in the shape's own coordinates as shown (mirrored with the picture)
  DT.clipLocal = function (s) {
    const f = DT.fullFrame(s, true), k = s.flip ? -1 : 1;
    return s.clip.map(function (q) { return { x: k * (f.x + q[0] * f.w), y: f.y + q[1] * f.h }; });
  };
  DT.clipWorld = function (s) { return DT.clipLocal(s).map(function (p) { return DT.toWorld(s, p); }); };
  // world point -> fraction point [u, v] of the whole image of picture or plan s (may lie outside 0..1)
  DT.fracOf = function (s, wp) {
    const q = DT.toLocal(s, wp), f = DT.fullFrame(s, true);
    return [((s.flip ? -q.x : q.x) - f.x) / f.w, (q.y - f.y) / f.h];
  };
  // Free crop with the outline pts (world points): everything outside it is hidden; the crop frame becomes the
  // box around the outline, so the selection hugs what is left. false if too little is left.
  DT.setClip = function (s, pts) {
    let q = pts.map(function (p) { const f = DT.fracOf(s, p); return [Math.max(0, Math.min(1, f[0])), Math.max(0, Math.min(1, f[1]))]; });
    q = q.filter(function (p, i) { const r = q[(i + q.length - 1) % q.length]; return i === 0 || Math.abs(p[0] - r[0]) > 1e-7 || Math.abs(p[1] - r[1]) > 1e-7; });
    if (q.length < 3) return false;
    let x0 = 1, y0 = 1, x1 = 0, y1 = 0, area = 0;
    q.forEach(function (p, i) {
      const r = q[(i + 1) % q.length];
      x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]);
      area += p[0] * r[1] - r[0] * p[1];
    });
    const im = s.type === 'image' && DT.doc.images[s.img], mx = im ? 2 / im.w : 0.001, my = im ? 2 / im.h : 0.001; // at least 2 pixels
    if (x1 - x0 < mx || y1 - y0 < my || Math.abs(area) < mx * my) return false;
    s.clip = q.map(function (p) { return [+p[0].toFixed(6), +p[1].toFixed(6)]; });
    DT.setCrop(s, DT.clone(s), [x0, y0, x1, y1]);
    return true;
  };
  // the outline as a canvas path in the shape's own coordinates (drawPicture; after the picture's turn)
  DT.clipPath = function (c, s) {
    c.beginPath();
    DT.clipLocal(s).forEach(function (p, i) { if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); });
    c.closePath();
  };
  DT.startCrop = function (s) {
    if (!s || !DT.isPic(s)) return;
    if (s.locked) return DT.toast((s.type === 'plan' ? 'The plan' : 'The image') + ' is locked. Unlock it to crop it.');
    DT.setTool('crop');
    DT.sel = new Set([s.id]);
    DT.cropId = s.id;
    DT.refresh();
  };
  DT.resetCrop = function (s) {
    if (!s || !DT.isPic(s)) return;
    DT.setCrop(s, DT.clone(s), FULL);
    delete s.clip; // the free crop too (round 35)
    DT.commit();
  };

  // ---------- clipboard ----------
  // Ctrl+C puts the selected shapes, their pictures and the drawing scale on the system clipboard
  // (in a format of our own, plus a short text for other programs). Ctrl+V pastes them, or a
  // picture if the clipboard holds an image (a screenshot), keeping the real size of shapes that
  // come from a drawing with another scale.
  const TYPE = 'application/x-drafting-tool';
  function ignore(e) {
    const t = e.target;
    return !!document.querySelector('dialog[open]') || !!(t && t.closest && t.closest('input, textarea, select'));
  }
  function writeClip(e) {
    const clip = DT.copy();
    if (!clip || !e.clipboardData) return;
    e.preventDefault();
    e.clipboardData.setData(TYPE, JSON.stringify(clip));
    e.clipboardData.setData('text/plain', clip.shapes.length + (clip.shapes.length === 1 ? ' shape' : ' shapes') + ' from the Drafting Tool');
  }
  document.addEventListener('copy', function (e) {
    if (ignore(e) || !DT.sel.size) return;
    writeClip(e);
  });
  document.addEventListener('cut', function (e) {
    if (ignore(e) || !DT.sel.size) return;
    writeClip(e);
    DT.deleteSel();
  });
  document.addEventListener('paste', function (e) {
    if (ignore(e)) return;
    e.preventDefault();
    const cd = e.clipboardData;
    let clip = null;
    try { clip = cd && cd.getData(TYPE) ? JSON.parse(cd.getData(TYPE)) : null; } catch (err) { clip = null; }
    if (clip && Array.isArray(clip.shapes)) return DT.paste(clip);
    const item = cd && Array.from(cd.items).find(function (i) { return i.kind === 'file' && /^image\//.test(i.type); });
    if (item) return pasteImageFile(item.getAsFile());
    DT.paste(); // whatever was copied inside the tool last
  });

  // ---------- Cut, Copy and Paste in the right-click menu (round 18) ----------
  // Copy and Cut fire the same copy and cut events as Ctrl+C / Ctrl+X (allowed right after a click), so
  // the system clipboard gets the shapes too; if the browser refuses, only the tool keeps them.
  DT.menuCopy = function (cut) {
    let done = false;
    try { done = document.execCommand(cut ? 'cut' : 'copy'); } catch (e) { done = false; }
    if (!done) { DT.copy(); if (cut) DT.deleteSel(); }
  };
  // The browser lets a page read the system clipboard only through Ctrl+V, or with the user's permission
  // (Edge asks once: "See text and images copied to the clipboard"). Paste in the menu tries that to get a
  // screenshot; shapes copied in the tool come from the tool's own copy. sp: the screen point that
  // becomes the middle of what is pasted.
  DT.clipReadable = function () {
    if (!(navigator.clipboard && navigator.clipboard.read)) return Promise.resolve(false);
    if (!(navigator.permissions && navigator.permissions.query)) return Promise.resolve(true);
    return navigator.permissions.query({ name: 'clipboard-read' }).then(function (p) { return p.state !== 'denied'; }, function () { return true; });
  };
  DT.menuPaste = async function (sp) {
    const at = DT.fromScreen(sp);
    let image = null, ours = false, failed = false;
    if (await DT.clipReadable()) {
      try {
        for (const item of await navigator.clipboard.read()) {
          if (item.types.indexOf('text/plain') >= 0) {
            const t = await (await item.getType('text/plain')).text();
            if (/from the Drafting Tool$/.test(t)) ours = true; // shapes copied in the tool (its own format cannot be read here)
          }
          const type = item.types.find(function (x) { return /^image\//.test(x); });
          if (type && !ours) image = await item.getType(type);
        }
      } catch (e) { failed = true; }
    } else failed = true;
    if (image) {
      return DT.addPictureFile(new File([image], 'screenshot.png', { type: image.type }), sp).then(function () {
        DT.toast('Image pasted. Use "Resize" to bring it to its real size.', 6000);
      }, function (e) { DT.toast(e.message); });
    }
    if (DT.canPaste()) return DT.paste(null, at);
    DT.toast(failed ? 'The browser did not allow reading the clipboard here. Press Ctrl+V to paste a screenshot.' : ours
      ? 'These shapes were copied in another window. Press Ctrl+V to paste them.' : 'There is nothing to paste.', 7000);
  };
})();
