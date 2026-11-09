// injected into the app page: icon line weight override for the comparison sheet (round 102a; the app's files untouched)
window.__W = (function () {
  const NS = 'http://www.w3.org/2000/svg';
  const LINES = ['M2.5 1.5v13', 'M8.5 1.5v13', 'M13.5 1.5v13', 'M1.5 2.5h13', 'M1.5 8.5h13', 'M1.5 13.5h13'];
  function refify(s) { // the Figma way: a thin reference line stays 1 px
    LINES.forEach(function (d) { s = s.split('<path d="' + d + '"').join('<path class="fref" d="' + d + '"'); });
    s = s.split('d="M1.5 4.5v8M14.5 4.5v8M1.5').join('class="fref" d="M1.5 4.5v8M14.5 4.5v8"></path><path d="M1.5');
    s = s.split('d="M2.5 5.5v10M17.5 5.5v10M2.5').join('class="fref" d="M2.5 5.5v10M17.5 5.5v10"></path><path d="M2.5');
    s = s.split('<rect x="1.5" y="1.5" width="13" height="14" rx="1.5"').join('<rect class="fref" x="1.5" y="1.5" width="13" height="14" rx="1.5"');
    return s;
  }
  function prep(sel, W) {
    let n = 0;
    document.querySelectorAll(sel).forEach(function (g) {
      if (g._src == null) return;
      if (g._orig === undefined) g._orig = g._src;
      g._src = W === 2 ? refify(g._orig) : g._orig; g._hd = 0; n++;
    });
    dispatchEvent(new Event('resize'));
    return n;
  }
  const T = { 1.5: { 1: 1.5, 1.25: 2, 1.5: 2 }, 2: { 1: 2, 1.25: 3, 1.5: 3 } };
  function key(g) {
    const b = g.closest('button, label, .fld, span');
    return b ? (b.dataset.tool ? 'tool:' + b.dataset.tool : b.id || (b.className && String(b.className)) || b.nodeName) : '?';
  }
  function widen(sel, W) {
    const d = devicePixelRatio, st = { icons: 0, widened: 0, asis: [], thick: 0, refs: 0, shifted: 0, softFills: 0, list: [] };
    document.querySelectorAll(sel).forEach(function (g) {
      const r = g.getBoundingClientRect(); if (!r.width || !r.height) return;
      st.icons++;
      const vb = g.viewBox && g.viewBox.baseVal;
      const u = vb && vb.width ? vb.width / r.width : 0, onGrid = u && Math.abs(d / u - 1) < 0.02;
      const it = { key: key(g), r: [r.left, r.top, r.width, r.height], asis: !onGrid };
      st.list.push(it);
      if (!onGrid) { st.asis.push(it.key); return; }
      if (W === 1) return;
      const t = T[W][d];
      let any = false;
      g.querySelectorAll('path, rect, circle, ellipse, line, polyline, polygon').forEach(function (e) {
        const cs = getComputedStyle(e);
        if (cs.stroke === 'none') { return; }
        const sw = parseFloat(cs.strokeWidth);
        if (Math.abs(sw - 1) > 0.15) { st.thick++; return; }
        if (e.classList.contains('fref')) { st.refs++; return; }
        e.style.strokeWidth = t + 'px'; any = true;
      });
      if (any) st.widened++;
      if (any && t % 2 === 0) { // an even width: the drawing half a screen pixel over, so its lines lie on whole pixels (as a redraw would)
        const gg = document.createElementNS(NS, 'g'); gg.setAttribute('transform', 'translate(.5 .5)');
        Array.from(g.childNodes).forEach(function (c) { if (c.nodeName !== 'defs') gg.appendChild(c); });
        g.appendChild(gg); st.shifted++;
        gg.querySelectorAll('.fref').forEach(function (e) { e.setAttribute('transform', 'translate(-.5 -.5)'); });
        gg.querySelectorAll('path, rect, circle, ellipse, polygon').forEach(function (e) { const cs = getComputedStyle(e); if (cs.stroke === 'none' && cs.fill !== 'none') st.softFills++; });
      }
    });
    return st;
  }
  // crops of a screenshot (screen px rects) as data URLs, plus measuring helpers
  function load(url) { return new Promise(function (ok) { const im = new Image(); im.onload = function () { ok(im); }; im.src = url; }); }
  async function crops(url, rects) {
    const im = await load(url);
    return rects.map(function (q) {
      const c = document.createElement('canvas'); c.width = q[2]; c.height = q[3];
      c.getContext('2d').drawImage(im, q[0], q[1], q[2], q[3], 0, 0, q[2], q[3]); return c.toDataURL('image/png');
    });
  }
  async function pixels(url) {
    const im = await load(url), c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const x = c.getContext('2d'); x.drawImage(im, 0, 0); return { w: im.width, h: im.height, d: x.getImageData(0, 0, im.width, im.height).data };
  }
  const lum = function (p, i) { return 0.2126 * p.d[i] + 0.7152 * p.d[i + 1] + 0.0722 * p.d[i + 2]; };
  // the ink across a row: coverage 0..1 between the background (at bx) and full ink (ink lum), screen px from x0 to x1
  function profile(p, y, x0, x1, bgLum, inkLum) {
    const out = [];
    for (let x = x0; x <= x1; x++) { const v = (lum(p, (y * p.w + x) * 4) - bgLum) / (inkLum - bgLum); out.push(Math.round(Math.max(0, Math.min(1, v)) * 100) / 100); }
    return out;
  }
  return { refify: refify, prep: prep, widen: widen, crops: crops, pixels: pixels, profile: profile, lum: lum };
})();
1;
