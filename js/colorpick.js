// The app's own colour picker (round 48, his wish: the browser's colour window did not fit the app's design).
// One panel for every place that chose a colour with the browser's picker: the colour wheel after each colour row
// (the row's own colour) and "Edit colour…" of a palette place. A large saturation / brightness field, a hue bar, the
// eyedropper, the values as Hex, RGB or OKLCH (a switch, remembered in the browser), before / now and the last 7 colours.
// The colour is always stored as a normal sRGB hex colour; OKLCH is only a way to type it, and a colour outside sRGB is
// brought inside by lowering its chroma (lightness and hue stay), not by clipping the channels.
// Changes are live (opts.live); a click outside or Enter keeps them (opts.done, which makes the one undo step), Esc goes
// back to the colour from before (opts.cancel). ui.js opens it (DT.colorPicker.open) and sets the eyedropper icon.
// Round 51: in OKLCH the field and the hue bar give way to three bars (Lightness, Chroma, Hue), each painted with the
// colours it would give, in the same space; the eyedropper and the hex code then sit under the switch.
(function () {
  const DT = window.DT;
  const FMT_KEY = 'dt.colourFormat', RECENT_KEY = 'dt.recentColours', RECENT_N = 7;

  // ---------- colour maths ----------
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hex2rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function rgb2hex(r, g, b) {
    return '#' + [r, g, b].map(function (v) { return clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0'); }).join('');
  }
  // a typed or read colour as '#rrggbb' (with or without #, 3 or 6 digits, or rgb(…)), else null
  function normHex(t) {
    t = String(t || '').trim().toLowerCase();
    const m = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/.exec(t);
    if (m) return rgb2hex(+m[1], +m[2], +m[3]);
    t = t.replace(/^#/, '');
    if (/^[0-9a-f]{3}$/.test(t)) t = t[0] + t[0] + t[1] + t[1] + t[2] + t[2];
    return /^[0-9a-f]{6}$/.test(t) ? '#' + t : null;
  }
  function rgb2hsv(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0;
    if (d) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return { h: h * 60, s: mx ? d / mx : 0, v: mx };
  }
  function hsv2rgb(h, s, v) {
    const f = function (n) { const k = (n + h / 60) % 6; return (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255; };
    return [f(5), f(3), f(1)];
  }
  // OKLab / OKLCH (Björn Ottosson's matrices); lightness 0..1 here, 0..100 % in the fields
  function lin(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function gam(c) { return 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055); }
  function rgb2oklch(rgb) {
    const r = lin(rgb[0]), g = lin(rgb[1]), b = lin(rgb[2]);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
    const A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
    const B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
    return { l: L, c: Math.hypot(A, B), h: (Math.atan2(B, A) * 180 / Math.PI + 360) % 360 };
  }
  function oklch2lin(L, C, H) { // linear sRGB, may lie outside 0..1
    const a = C * Math.cos(H * Math.PI / 180), b = C * Math.sin(H * Math.PI / 180);
    const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
    const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
    const s = Math.pow(L - 0.0894841775 * a - 1.2914855480 * b, 3);
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
  }
  function inGamut(c) { return c.every(function (v) { return v >= -1e-5 && v <= 1 + 1e-5; }); }
  // OKLCH to sRGB: outside sRGB the chroma is lowered (binary search) until the colour fits; lightness and hue stay
  function fromOklch(L, C, H) {
    L = clamp(L, 0, 1); C = Math.max(0, C);
    let c = C;
    if (!inGamut(oklch2lin(L, C, H))) {
      let lo = 0, hi = C;
      for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (inGamut(oklch2lin(L, mid, H))) lo = mid; else hi = mid; }
      c = lo;
    }
    const v = oklch2lin(L, c, H);
    return { hex: rgb2hex(gam(clamp(v[0], 0, 1)), gam(clamp(v[1], 0, 1)), gam(clamp(v[2], 0, 1))), c: c };
  }

  // the largest chroma the screen can show at this lightness (0..1) and hue
  function maxChroma(L, H) {
    let lo = 0, hi = BAR_C;
    if (inGamut(oklch2lin(L, hi, H))) return hi;
    for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (inGamut(oklch2lin(L, mid, H))) lo = mid; else hi = mid; }
    return lo;
  }
  const BAR_C = 0.37; // the chroma bar ends here (no screen colour has more than about 0.32)

  // ---------- the panel ----------
  let el = null, sv, dot, hue, knob, eye, eyeRow, fmtBtns, wasBtn, wasSw, nowEl, strip, vals, recentBox, title, lchBox, bars = {};
  let opts = null, start = '', last = '', dragging = false, eyeBusy = false, quietUntil = 0, anchorEl = null, skipClickOn = null;
  // the colour now: its hex, the HSV of the field and the bar, and the OKLCH as typed (kept, so steps do not drift)
  const st = { hex: '#000000', h: 0, s: 0, v: 0, L: 0, C: 0, H: 0 };
  // round 51: the chroma asked for; moving lightness or hue tries this chroma again (the screen may show less on the way)
  let wantC = 0;
  let fmt = 'hex';
  try { fmt = ['hex', 'rgb', 'oklch'].indexOf(localStorage.getItem(FMT_KEY)) >= 0 ? localStorage.getItem(FMT_KEY) : 'hex'; } catch (e) { /* storage not available */ }
  function recent() {
    try { const r = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); return Array.isArray(r) ? r.filter(normHex).slice(0, RECENT_N) : []; } catch (e) { return []; }
  }
  function addRecent(hex) {
    const r = [hex].concat(recent().filter(function (c) { return c !== hex; })).slice(0, RECENT_N);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(r)); } catch (e) { /* this window only */ }
  }

  // Number fields of the values (like the app's fields: Up / Down fine, the wheel rough to the next multiple, Shift 10 x)
  const FIELDS = {
    hex: [{ id: 'x', k: '#', tip: 'Hex code: 6 (or 3) digits 0-9 and a-f, with or without #. Enter: keep it.' }],
    rgb: [{ id: 'r', k: 'R', min: 0, max: 255, step: 1, wheel: 5, big: 10, dec: 0, tip: 'Red, 0 to 255. Up / Down: 1, the wheel: 5, with Shift: 10.' },
      { id: 'g', k: 'G', min: 0, max: 255, step: 1, wheel: 5, big: 10, dec: 0, tip: 'Green, 0 to 255. Up / Down: 1, the wheel: 5, with Shift: 10.' },
      { id: 'b', k: 'B', min: 0, max: 255, step: 1, wheel: 5, big: 10, dec: 0, tip: 'Blue, 0 to 255. Up / Down: 1, the wheel: 5, with Shift: 10.' }],
    oklch: [{ id: 'L', k: 'L', u: '%', min: 0, max: 100, step: 1, wheel: 5, big: 10, dec: 1, tip: 'Lightness, 0 to 100 % (OKLCH: equal steps look equally lighter). Up / Down: 1 %, the wheel: 5 %, with Shift: 10 %.' },
      { id: 'C', k: 'C', min: 0, max: 0.4, step: 0.005, wheel: 0.01, big: 0.05, dec: 3, tip: 'Chroma: 0 is grey, about 0.1 soft, 0.2 and more strong. A colour the screen cannot show is brought in by lowering the chroma (lightness and hue stay). Up / Down: 0.005, the wheel: 0.01, with Shift: 0.05.' },
      { id: 'H', k: 'H', u: '°', min: 0, max: 360, step: 1, wheel: 5, big: 10, dec: 1, wrap: true, tip: 'Hue, 0 to 360° (red about 30, yellow 100, green 145, blue 260, pink 350). Up / Down: 1°, the wheel: 5°, with Shift: 10°.' }]
  };
  function fmtNum(v, dec) { return String(Math.round(v * Math.pow(10, dec)) / Math.pow(10, dec)); }
  function fieldValue(id) {
    const rgb = hex2rgb(st.hex);
    return id === 'x' ? st.hex.slice(1) : id === 'r' ? rgb[0] : id === 'g' ? rgb[1] : id === 'b' ? rgb[2]
      : id === 'L' ? fmtNum(st.L * 100, 1) : id === 'C' ? st.C.toFixed(3) : fmtNum(st.H, 1);
  }
  function stepValue(f, v, dir, shift, wheel) {
    let n;
    if (wheel && !shift) { const k = v / f.wheel; n = (dir > 0 ? Math.floor(k + 1e-9) + 1 : Math.ceil(k - 1e-9) - 1) * f.wheel; }
    else n = v + dir * (shift ? f.big : f.step);
    n = Math.round(n * 1e6) / 1e6;
    if (f.wrap) return ((n % 360) + 360) % 360;
    return clamp(n, f.min, f.max);
  }

  function build() {
    el = document.createElement('div');
    el.className = 'pop cpick';
    el.id = 'colourPicker';
    el.innerHTML =
      '<div class="cpTitle"></div>' +
      // round 51b: before / now as one wide strip under the title, two equal halves, no border, a hard edge between them
      '<div class="cpPrev"><canvas class="cpStrip"></canvas><button class="cpWas" type="button"><span class="cpSw"></span><span class="cpLbl">Before</span></button>' +
      '<div class="cpNowBox"><span class="cpNow cpSw"></span><span class="cpLbl">Now</span></div></div>' +
      '<div class="cpHSV"><div class="cpSV" tabindex="0" title="Drag: left / right = more or less colour, up / down = lighter or darker. Arrow keys: 1 % (Shift: 10 %)."><div class="cpDot"></div></div>' +
      '<div class="cpRow cpEyeRow"><button class="cpEye" type="button"></button>' +
      '<div class="cpHue" tabindex="0" title="Hue: drag along the bar. Arrow keys: 1° (Shift: 10°)."><div class="cpKnob"></div></div></div></div>' +
      // round 51: in OKLCH three bars instead of the field and the hue bar, each painted with what it would give
      '<div class="cpLCH">' +
      '<div class="cpLRow" data-k="L"><div class="cpCap"><span class="nm">Lightness</span></div>' +
      '<div class="cpBar" tabindex="-1" title="Lightness: from black to white. Drag along the bar. Arrow keys: 1 % (Shift: 10 %)."><canvas></canvas><div class="cpKnob"></div></div></div>' +
      '<div class="cpLRow" data-k="C"><div class="cpCap"><span class="nm">Chroma</span></div>' +
      '<div class="cpBar" tabindex="-1" title="Chroma: from grey to the strongest colour. The striped end is more than the screen can show at this lightness and hue. Arrow keys: 0.005 (Shift: 0.05)."><canvas></canvas><div class="cpKnob"></div></div></div>' +
      '<div class="cpLRow" data-k="H"><div class="cpCap"><span class="nm">Hue</span></div>' +
      '<div class="cpBar" tabindex="-1" title="Hue: all colours at this lightness and chroma. Drag along the bar. Arrow keys: 1° (Shift: 10°)."><canvas></canvas><div class="cpKnob"></div></div></div>' +
      '</div>' +
      '<div class="cpRow"><div class="seg cpFmt">' +
      '<button type="button" data-v="hex" title="Values as a hex code (#rrggbb)">Hex</button>' +
      '<button type="button" data-v="rgb" title="Values as red, green and blue, 0 to 255">RGB</button>' +
      '<button type="button" data-v="oklch" title="Values as lightness, chroma and hue (OKLCH): even steps you can see. The colour is still stored as a normal hex colour.">OKLCH</button>' +
      '</div></div>' +
      '<div class="cpRow cpVals"></div>' +
      '<div class="cpRow cpRecent"><span class="plbl">Recent</span><div class="sw"></div></div>';
    document.body.appendChild(el);
    title = el.querySelector('.cpTitle');
    sv = el.querySelector('.cpSV'); dot = el.querySelector('.cpDot');
    hue = el.querySelector('.cpHue'); knob = el.querySelector('.cpKnob');
    eye = el.querySelector('.cpEye'); eyeRow = el.querySelector('.cpEyeRow');
    lchBox = el.querySelector('.cpLCH');
    el.querySelectorAll('.cpLRow').forEach(function (r) {
      const b = r.querySelector('.cpBar');
      bars[r.dataset.k] = { row: r, cap: r.querySelector('.cpCap'), bar: b, cv: b.querySelector('canvas'), knob: b.querySelector('.cpKnob') };
    });
    fmtBtns = el.querySelector('.cpFmt');
    wasBtn = el.querySelector('.cpWas'); wasSw = wasBtn.querySelector('.cpSw'); nowEl = el.querySelector('.cpNow'); strip = el.querySelector('.cpStrip');
    vals = el.querySelector('.cpVals'); recentBox = el.querySelector('.cpRecent .sw');

    // dragging in the field and on the bar: the pointer is captured, so it keeps tracking outside; the handle stays at the edges
    const drag = function (box, move) {
      box.addEventListener('pointerdown', function (e) {
        if (e.button !== 0) return;
        box.setPointerCapture(e.pointerId);
        dragging = true;
        blurField();
        move(e);
      });
      box.addEventListener('pointermove', function (e) { if (dragging && box.hasPointerCapture(e.pointerId)) move(e); });
      const end = function (e) {
        if (!dragging) return;
        dragging = false;
        if (box.hasPointerCapture(e.pointerId)) box.releasePointerCapture(e.pointerId);
        emit(); // a row that applies only at the end (the line colour of plans) gets the colour now
      };
      box.addEventListener('pointerup', end);
      box.addEventListener('pointercancel', end);
      box.addEventListener('lostpointercapture', end);
    };
    drag(sv, function (e) {
      const r = DT.motion.rect(sv); // round 87: at rest, also while the panel still rises
      st.s = clamp((e.clientX - r.left) / r.width, 0, 1);
      st.v = 1 - clamp((e.clientY - r.top) / r.height, 0, 1);
      setHSV();
    });
    drag(hue, function (e) {
      const r = DT.motion.rect(hue), k = 7; // the knob's half width: it stays inside the bar
      st.h = clamp((e.clientX - r.left - k) / (r.width - 2 * k), 0, 1) * 360;
      setHSV();
    });
    sv.addEventListener('keydown', function (e) {
      const d = e.shiftKey ? 0.1 : 0.01;
      if (e.key === 'ArrowLeft') st.s = clamp(st.s - d, 0, 1);
      else if (e.key === 'ArrowRight') st.s = clamp(st.s + d, 0, 1);
      else if (e.key === 'ArrowUp') st.v = clamp(st.v + d, 0, 1);
      else if (e.key === 'ArrowDown') st.v = clamp(st.v - d, 0, 1);
      else return;
      e.preventDefault();
      setHSV();
    });
    hue.addEventListener('keydown', function (e) {
      const d = e.shiftKey ? 10 : 1;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') st.h = clamp(st.h - d, 0, 360);
      else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') st.h = clamp(st.h + d, 0, 360);
      else return;
      e.preventDefault();
      setHSV();
    });
    // the three OKLCH bars: the knob stays inside its bar (7 px = half the knob), as on the hue bar
    const along = function (box, e) { const r = DT.motion.rect(box); return clamp((e.clientX - r.left - 7) / (r.width - 14), 0, 1); };
    const setBar = function (k, v) { // v: lightness 0..1, chroma 0..BAR_C, hue 0..360
      if (k === 'L') setLCH(v, wantC, st.H);
      else if (k === 'H') setLCH(st.L, wantC, v);
      else { wantC = Math.min(v, maxChroma(st.L, st.H)); setLCH(st.L, wantC, st.H); }
    };
    ['L', 'C', 'H'].forEach(function (k) {
      const B = bars[k], span = k === 'L' ? 1 : k === 'C' ? BAR_C : 360;
      drag(B.bar, function (e) { setBar(k, along(B.bar, e) * span); });
      B.bar.addEventListener('keydown', function (e) {
        const d = (e.shiftKey ? 10 : 1) * (k === 'L' ? 0.01 : k === 'C' ? 0.005 : 1);
        const now = k === 'L' ? st.L : k === 'C' ? st.C : st.H;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') setBar(k, clamp(now - d, 0, span));
        else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') setBar(k, clamp(now + d, 0, span));
        else return;
        e.preventDefault();
      });
    });
    fmtBtns.querySelectorAll('button').forEach(function (b) {
      b.onclick = function () {
        fmt = b.dataset.v;
        try { localStorage.setItem(FMT_KEY, fmt); } catch (e) { /* this window only */ }
        buildFields();
        render();
      };
    });
    wasBtn.onclick = function () { setHex(start); };
    eye.onclick = pickFromScreen;
    // keys inside the panel never reach the drawing (arrows would move the selection, letters choose tools)
    el.addEventListener('keydown', function (e) { e.stopPropagation(); });
    el.addEventListener('keyup', function (e) { e.stopPropagation(); });
    // the menus of the bars stay open while the picker is used (ui.js closes them on a mousedown elsewhere)
    window.addEventListener('pointerdown', outside, true);
    window.addEventListener('keydown', keys, true);
    window.addEventListener('resize', function () { if (opts) place(opts); }); // stays open, kept inside the window
  }

  // the fields of the values; in OKLCH (round 51) each sits beside its bar's name, and the row under the switch holds the
  // eyedropper and the hex code the colour is stored as
  function buildFields() {
    eyeRow.insertBefore(eye, eyeRow.firstChild);
    vals.innerHTML = '';
    el.querySelectorAll('.cpCap .fld').forEach(function (f) { f.remove(); });
    el.classList.toggle('lch', fmt === 'oklch');
    const list = fmt === 'oklch' ? FIELDS.oklch.concat(FIELDS.hex) : FIELDS[fmt];
    if (fmt === 'oklch') vals.appendChild(eye);
    list.forEach(function (f) {
      const lab = document.createElement('label');
      lab.className = 'fld' + (f.id === 'x' ? ' cpHex' : '');
      lab.title = f.tip;
      lab.innerHTML = '<span class="k">' + f.k + '</span><input type="text" spellcheck="false" autocomplete="off">' + (f.u ? '<span class="u' + (f.u === '%' ? ' pc' : '') + '">' + f.u + '</span>' : '');
      const inp = lab.querySelector('input');
      inp.dataset.id = f.id;
      if (f.id === 'x') inp.maxLength = 7;
      // a click selects the whole value, so typing replaces it (as the app's fields, round 17b); a second click places the cursor
      let focusing = false;
      inp.addEventListener('mousedown', function () { focusing = document.activeElement !== inp; });
      inp.addEventListener('mouseup', function (e) { if (focusing) { e.preventDefault(); inp.select(); } focusing = false; });
      inp.addEventListener('focus', function () { inp.select(); });
      inp.addEventListener('input', function () { typed(inp, false); });
      inp.addEventListener('blur', function () { render(); });
      inp.addEventListener('keydown', function (e) {
        if (f.id === 'x' || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
        e.preventDefault();
        stepField(inp, f, e.key === 'ArrowUp' ? 1 : -1, e.shiftKey, false);
      });
      let acc = 0;
      if (f.id !== 'x') lab.addEventListener('wheel', function (e) { // like the app's fields: only once it has the focus
        if (document.activeElement !== inp) return;
        e.preventDefault();
        const d = e.deltaY || e.deltaX;
        if (!d) return;
        if (e.deltaMode || Math.abs(d) >= 50) acc = d; else { acc += d; if (Math.abs(acc) < 50) return; }
        const dir = acc < 0 ? 1 : -1;
        acc = 0;
        stepField(inp, f, dir, e.shiftKey, true);
      }, { passive: false });
      (fmt === 'oklch' && bars[f.id] ? bars[f.id].cap : vals).appendChild(lab);
    });
  }
  function inputs() { return el.querySelectorAll('.cpVals input, .cpCap input'); }
  function isField(t) { return !!t && t.tagName === 'INPUT' && el.contains(t); }
  function stepField(inp, f, dir, shift, wheel) {
    const v = parseFloat(String(inp.value).replace(',', '.'));
    if (!isFinite(v)) return;
    inp.value = fmtNum(stepValue(f, v, dir, shift, wheel), f.dec);
    typed(inp, true);
    inp.select();
  }
  // the colour from the fields of the current format; final: also rewrite the field itself
  function typed(inp, final) {
    const get = function (id) { const i = el.querySelector('input[data-id=' + id + ']'); return i ? parseFloat(String(i.value).replace(',', '.')) : NaN; };
    if (inp.dataset.id === 'x') {
      const h = normHex(inp.value);
      if (h) setHex(h, true);
    } else if (fmt === 'rgb') {
      const r = get('r'), g = get('g'), b = get('b');
      if ([r, g, b].every(isFinite)) setHex(rgb2hex(clamp(r, 0, 255), clamp(g, 0, 255), clamp(b, 0, 255)), true);
    } else {
      const L = get('L'), H = get('H'), ci = el.querySelector('input[data-id=C]');
      let C = get('C');
      // the chroma field not changed by hand: the chroma asked for before is tried again (the screen may now show more)
      if (inp.dataset.id !== 'C' && ci && ci.value === fieldValue('C')) C = wantC;
      else if (isFinite(C)) wantC = clamp(C, 0, 0.5);
      if ([L, C, H].every(isFinite)) setLCH(clamp(L, 0, 100) / 100, clamp(C, 0, 0.5), ((H % 360) + 360) % 360, true);
    }
    if (final) render(true);
  }
  function blurField() { const a = document.activeElement; if (isField(a)) a.blur(); }

  // ---------- setting the colour ----------
  function fillLCH(keepHue) {
    const o = rgb2oklch(hex2rgb(st.hex));
    st.L = o.l; st.C = o.c < 5e-4 ? 0 : o.c;
    if (!keepHue || st.C) st.H = o.h;
    wantC = st.C;
  }
  function setHSV() { // from the field and the bar
    const rgb = hsv2rgb(st.h, st.s, st.v);
    st.hex = rgb2hex(rgb[0], rgb[1], rgb[2]);
    fillLCH(true);
    render();
  }
  function setHex(hex, fromField) { // from the hex or RGB fields, before, recent, the eyedropper
    st.hex = hex;
    const rgb = hex2rgb(hex), o = rgb2hsv(rgb[0], rgb[1], rgb[2]);
    if (o.s && o.v) st.h = o.h; // a grey keeps the hue, black also the saturation: the handle does not jump
    if (o.v) st.s = o.s;
    st.v = o.v;
    fillLCH(true);
    render(fromField);
  }
  function setLCH(L, C, H, fromField) {
    const m = fromOklch(L, C, H);
    st.hex = m.hex; st.L = L; st.C = Math.round(m.c * 1000) / 1000; st.H = H;
    const rgb = hex2rgb(m.hex), o = rgb2hsv(rgb[0], rgb[1], rgb[2]);
    if (o.s && o.v) st.h = o.h;
    if (o.v) st.s = o.s;
    st.v = o.v;
    render(fromField);
  }
  // keepFocused: the field being typed in keeps its text
  function render(keepFocused) {
    const pure = hsv2rgb(st.h, 1, 1);
    sv.style.setProperty('--hue', rgb2hex(pure[0], pure[1], pure[2]));
    dot.style.left = (st.s * 100) + '%';
    dot.style.top = ((1 - st.v) * 100) + '%';
    dot.style.background = st.hex;
    knob.style.left = 'calc(7px + (100% - 14px) * ' + (st.h / 360) + ')';
    knob.style.background = rgb2hex(pure[0], pure[1], pure[2]);
    paintStrip();
    nowEl.title = 'Now: ' + st.hex;
    fmtBtns.querySelectorAll('button').forEach(function (b) { b.classList.toggle('active', b.dataset.v === fmt); });
    inputs().forEach(function (i) {
      if (keepFocused !== true || i !== document.activeElement) i.value = fieldValue(i.dataset.id);
    });
    if (fmt === 'oklch') paintBars();
    recentBox.querySelectorAll('button').forEach(function (b) { b.classList.toggle('active', b.dataset.v === st.hex); });
    emit();
  }
  // round 51: each OKLCH bar painted with the colours it would give, the other two values as they are now (the chroma
  // asked for, brought into the screen's colours); the chroma bar striped where the screen cannot show it
  function paintBars() {
    const dpr = window.devicePixelRatio || 1, mc = maxChroma(st.L, st.H);
    ['L', 'C', 'H'].forEach(function (k) {
      const B = bars[k], cv = B.cv, w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
      if (!w || !h) return;
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      const x = cv.getContext('2d'), img = x.createImageData(w, h), d = img.data, pad = 7 * dpr, stripe = Math.max(2, Math.round(3 * dpr));
      for (let i = 0; i < w; i++) {
        const t = clamp((i + 0.5 - pad) / (w - 2 * pad), 0, 1);
        let rgb = null;
        if (k === 'L') rgb = fromOklch(t, wantC, st.H).hex;
        else if (k === 'H') rgb = fromOklch(st.L, wantC, t * 360).hex;
        else if (t * BAR_C <= mc + 1e-4) rgb = fromOklch(st.L, t * BAR_C, st.H).hex;
        const c = rgb ? hex2rgb(rgb) : null;
        for (let j = 0; j < h; j++) {
          const p = (j * w + i) * 4;
          if (c) { d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]; d[p + 3] = 255; }
          else { d[p] = d[p + 1] = d[p + 2] = 128; d[p + 3] = Math.floor((i + j) / stripe) % 2 ? 46 : 105; } // stripes, over the panel
        }
      }
      x.putImageData(img, 0, 0);
      const pos = k === 'L' ? st.L : k === 'C' ? st.C / BAR_C : st.H / 360;
      B.knob.style.left = 'calc(7px + (100% - 14px) * ' + clamp(pos, 0, 1) + ')';
      B.knob.style.background = st.hex;
    });
  }
  // round 51c: before / now drawn pixel by pixel (the browser's own rounded corners left a faint pixel above the edge at
  // 150 %): each screen pixel gets its colour and, in the four corners, the part of it inside the 6 px curve (8 x 8 samples);
  // nothing is ever drawn outside the strip, and the two colours meet on a whole pixel with nothing between them
  function paintStrip() {
    const dpr = window.devicePixelRatio || 1, w = Math.round(strip.clientWidth * dpr), h = Math.round(strip.clientHeight * dpr);
    if (!w || !h) return;
    if (strip.width !== w || strip.height !== h) { strip.width = w; strip.height = h; }
    const x = strip.getContext('2d'), img = x.createImageData(w, h), d = img.data, r = 6 * dpr, half = Math.round(w / 2);
    const a = hex2rgb(start), b = hex2rgb(st.hex), N = 8;
    const cover = function (px, py) { // the part of pixel (px, py) inside the rounded strip, 0..1
      const cx = px + 0.5 < r ? r : px + 0.5 > w - r ? w - r : -1, cy = py + 0.5 < r ? r : py + 0.5 > h - r ? h - r : -1;
      if (cx < 0 || cy < 0) return 1;
      let n = 0;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const sx = px + (i + 0.5) / N, sy = py + (j + 0.5) / N;
        if ((sx < r || sx > w - r) && (sy < r || sy > h - r)) { const dx = sx - cx, dy = sy - cy; if (dx * dx + dy * dy <= r * r) n++; }
        else n++;
      }
      return n / (N * N);
    };
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
      const p = (py * w + px) * 4, c = px < half ? a : b;
      d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]; d[p + 3] = Math.round(255 * cover(px, py));
    }
    x.putImageData(img, 0, 0);
  }
  function emit() {
    if (!opts || st.hex === last) return;
    if (opts.late && dragging) return; // applied when the drag ends
    last = st.hex;
    opts.live(st.hex);
  }
  function showRecent() {
    recentBox.innerHTML = '';
    const r = recent();
    for (let i = 0; i < RECENT_N; i++) {
      const b = document.createElement('button');
      b.type = 'button';
      if (r[i]) {
        b.dataset.v = r[i]; b.style.setProperty('--c', r[i]); b.title = r[i] + ': click to use it';
        b.onclick = function () { setHex(r[i]); };
      } else { b.className = 'empty'; b.disabled = true; b.title = 'Colours you mix here are kept in this row (the last 7)'; }
      recentBox.appendChild(b);
    }
  }

  // ---------- eyedropper ----------
  function pickFromScreen() {
    if (!window.EyeDropper || eyeBusy) return;
    eyeBusy = true;
    eye.classList.add('active'); // blue while it picks, like the app's other on / off buttons
    blurField();
    new window.EyeDropper().open().then(function (r) {
      const h = normHex(r && r.sRGBHex);
      if (h && opts) setHex(h);
    }).catch(function () { /* Esc or a click that was not taken: nothing */ }).then(function () {
      eyeBusy = false;
      eye.classList.remove('active');
      quietUntil = Date.now() + 250; // the Esc that ended the eyedropper must not also close the panel
    });
  }

  // ---------- open, keep, cancel ----------
  // o: { anchor (element), rect (its box, when the element is hidden now), value '#rrggbb', title, live(hex), done(hex),
  //      cancel(), late (apply only when a drag ends) }
  function open(o) {
    if (opts) close(true);
    if (!el) build();
    opts = o;
    start = last = normHex(o.value) || '#000000';
    anchorEl = o.anchor || null;
    title.textContent = o.title || 'Colour';
    eye.innerHTML = DT.colorPicker.eyeIcon || '';
    eye.disabled = !window.EyeDropper;
    eye.title = window.EyeDropper ? 'Pick a colour from anywhere on the screen (Esc: stop picking)'
      : 'Not available: this browser has no eyedropper. Edge and Chrome have one.';
    wasBtn.title = 'Before: ' + start + '. Click to go back to it.';
    st.h = 0; st.s = 0; st.v = 0; st.H = 0;
    const rgb = hex2rgb(start), hs = rgb2hsv(rgb[0], rgb[1], rgb[2]);
    st.h = hs.h; st.s = hs.s; st.v = hs.v; st.hex = start;
    fillLCH(false);
    showRecent();
    buildFields();
    if (DT.tips) DT.tips.hide(); // round 83: ui-tips.js loads after this file
    el.classList.add('open');
    if (anchorEl) anchorEl.classList.add('open');
    render();
    place(o);
    render(); // the bars are painted once the panel has its size
    (fmt === 'oklch' ? bars.L.bar : sv).focus({ preventScroll: true }); // keys now go to the panel: arrows move the handle, Enter keeps, Esc goes back
  }
  // beside the menu the anchor sits in (so the menu stays readable), else under the anchor; inside the window
  function place(o) {
    const a = o.anchor && o.anchor.offsetParent ? DT.motion.rect(o.anchor) : o.rect || { left: 100, top: 100, right: 120, bottom: 120 };
    const menu = o.anchor && o.anchor.offsetParent && o.anchor.closest('.pop.open');
    const W = el.offsetWidth, H = el.offsetHeight, iw = window.innerWidth, ih = window.innerHeight;
    let x, y;
    if (menu) {
      const m = DT.motion.rect(menu); // round 87: the menu where it is at rest (it may still be rising)
      x = m.right + 6 + W <= iw - 4 ? m.right + 6 : m.left - 6 - W;
      y = m.top; // level with the menu's top, like a submenu
    } else {
      x = a.left - 8;
      y = a.bottom + 6 + H <= ih - 4 ? a.bottom + 6 : a.top - 6 - H;
    }
    const dpr = window.devicePixelRatio || 1;
    x = clamp(x, 4, iw - W - 4); y = clamp(y, 4, ih - H - 4);
    el.style.left = Math.round(x * dpr) / dpr + 'px';
    el.style.top = Math.round(y * dpr) / dpr + 'px';
    paintStrip();
  }
  function close(keep) {
    if (!opts) return;
    const o = opts, hex = st.hex;
    opts = null;
    dragging = false;
    blurField();
    el.classList.remove('open');
    if (anchorEl) anchorEl.classList.remove('open');
    anchorEl = null;
    if (keep) {
      if (hex !== start) addRecent(hex);
      if (hex !== start || last !== start) o.done(hex);
    } else if (last !== start) o.cancel();
  }
  function outside(e) {
    if (!opts || eyeBusy || el.contains(e.target)) return;
    if (anchorEl && anchorEl.contains(e.target)) skipClickOn = { a: anchorEl, t: Date.now() }; // a click on its own wheel closes it, not opens it again
    close(true);
  }
  function keys(e) {
    if (!opts) return;
    if (eyeBusy || Date.now() < quietUntil) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); } return; }
    const undo = (e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === 'z' || e.key === 'Z') && !isField(e.target); // in a field: the field's own undo
    if (e.key === 'Escape' || undo) { e.preventDefault(); e.stopPropagation(); close(false); return; } // Ctrl+Z here = back to before, like Esc
    if (e.key === 'Enter') {
      e.preventDefault(); e.stopPropagation();
      if (isField(e.target)) typed(e.target, true);
      close(true);
      return;
    }
    if (!el.contains(e.target) && ['Shift', 'Control', 'Alt', 'Meta'].indexOf(e.key) < 0) close(true); // a key for the drawing: keep the colour first
  }

  DT.colorPicker = {
    open: open,
    close: close,
    isOpen: function () { return !!opts; },
    contains: function (t) { return !!(el && el.contains(t)); },
    // true once after a mousedown on the anchor closed the panel (its click must not open it again)
    skipClick: function (a) { const s = !!skipClickOn && skipClickOn.a === a && Date.now() - skipClickOn.t < 1500; skipClickOn = null; return s; },
    eyeIcon: '',
    // for tests and other code: the conversions
    normHex: normHex, fromOklch: function (L, C, H) { return fromOklch(L / 100, C, H); },
    toOklch: function (hex) { const o = rgb2oklch(hex2rgb(hex)); return { l: o.l * 100, c: o.c, h: o.h }; }
  };
})();
