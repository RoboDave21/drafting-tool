'use strict';
/*
 * present.js - the presentation window (round 136, his wish: "share my screen in a meeting and nobody knows which
 * program I'm in"). The button after Measure in the top bar (#btnPresent, his place) opens a second window showing only the
 * active tab's drawing as an export shows it (render.js DT.drawClean): no bars, tabs, selection, marks, grid, axes or
 * helpers. It is live: after every frame of the main window it draws again (render.js calls DT.present.frame), so it
 * follows what is drawn and changed, pan and zoom (the main view's part, fitted into its own window). It belongs to the
 * drawing it was opened for (his rule: "if I switch to another file it shouldn't get automatically presented"): while
 * another tab is active it keeps showing that drawing as its tab left it; closing that tab ends it. Round 140 (his words: "it
 * would be interesting to see on the tabs which window I'm currently sharing" and "when I switch tabs, the sharing button
 * shouldn't be active"): its drawing's tab carries a mark (round 141: Astra's red Presenting icon, fading; tabs.js, css/bars.css); the button is blue only on that tab,
 * and a click on it on another tab switches this same window (place, size, screen kept: a screen share keeps running) to
 * that tab's drawing.
 * A normal window he moves and sizes himself (his answer: "a top bar with the windows window controls so I can move it
 * wherever I want ... name the file name"): in the desktop app a slim bar of 32 px (the drawing's name, Windows' own
 * buttons, grabbed like the main window's tab row; electron/main.js, the window name 'dt-present'); in Edge Edge's own
 * window frame with the drawing's name. Esc in it or closing it ends it, and so does the blue button
 * again (round 145); on another tab the button switches it to that tab's drawing and brings it to the front.
 * How: an empty page (about:blank) this page opens and draws into itself, so the same code, fonts, pictures and plans
 * serve both windows; nothing is copied or sent.
 * Speed: while the main window moves (pan, zoom, drag) it draws again at most every P.moveMs (150 ms) and rests three
 * times as long as it drew; once the main window is still it always draws the last state.
 */
(function () {
  const DT = window.DT;
  const btn = document.getElementById('btnPresent'), stage = document.getElementById('stage');
  const NAME = 'dt-present', BAR = 32; // the slim bar of the desktop app, CSS px (as high as Windows' buttons drawn in it)
  // Rounds 142 / 142b (his report: "a slight edge below the controls", then: "just give it a height that works on every
  // scaling"): in a window that is not maximised Windows draws its buttons one screen pixel taller than asked (measured:
  // 32 px at 150 % gives 49 screen px, maximised 48). So the bar is always that taller size, 32 px and one screen pixel
  // (33 / 41 / 49 at 100 / 125 / 150 %), maximised or not, and runs on under the buttons: the buttons never stick out
  // below it, and its free height around the capitals (9 / 11 / 13) is even at every scaling, so the name has the same
  // room above, below and to its left
  function barPx(dpr) { return Math.round(BAR * dpr) + 1; }
  const barTop = function () { const d = win.devicePixelRatio || 1; return bar ? barPx(d) / d : 0; };
  const app = !!window.dtNative;
  let win = null, doc = null, cv = null, cx = null, bar = null, name = null, theme = null;
  let timer = 0, last = 0, cost = 0, title = null, tab = null, still = ''; // tab: the drawing's tab (tabs.js); still: what was drawn while it is not active

  // fonts of the window: the drawing's (Arimo, the canvas text) and the interface font (the bar), from the app's own files
  function fontFaces() {
    const u = function (f) { return new URL('lib/' + f, document.baseURI).href; };
    return '@font-face { font-family: "Arimo"; src: url("' + u('ArimoVariable.woff2') + '") format("woff2"); font-weight: 400 700; font-style: normal; font-display: block; }\n' +
      '@font-face { font-family: "Arimo"; src: url("' + u('ArimoVariable-Italic.woff2') + '") format("woff2"); font-weight: 400 700; font-style: italic; font-display: block; }\n' +
      '@font-face { font-family: "Inter"; src: url("' + u('InterVariable.woff2') + '") format("woff2"); font-weight: 100 900; font-style: normal; font-display: block; }\n';
  }
  // the bar: the main window's tab row colour (--app) and its open tab's name colour (--text-strong: black in light, white
  // in dark; round 142b, his words "the text is not black. Why is it in such a gray color?"), the name at the left (placed
  // by placeName), grabbed to move the window
  // (double-click maximises, as Windows does), ending where Windows' buttons start
  const CSS = 'html, body { height: 100%; margin: 0; overflow: hidden; background: #ffffff; }\n' +
    'canvas { position: fixed; left: 0; display: block; }\n' +
    '#bar { position: fixed; left: 0; top: 0; display: flex; align-items: flex-start; box-sizing: border-box; width: 100vw; height: ' + BAR + 'px;' +
    ' padding: 0 calc(100vw - env(titlebar-area-width, 100vw) + 12px) 0 12px; background: var(--app); color: var(--text-strong); font: 12px/16px "Inter", "Segoe UI", Arial, sans-serif; -webkit-app-region: drag; user-select: none; cursor: default; }\n' +
    '#bar span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n' +
    'html { background: var(--app); }\n';

  function open() {
    if (win && !win.closed) {
      const a = DT.tabs.active();
      // round 145 (his words: "end it from the app by simply clicking the button"): on its drawing's tab (the button
      // blue) a second click ends the presentation, as Esc or its close button do
      if (tab === a) { close(); return; }
      // round 140: on another tab, the same window shows this tab's drawing from now on, then comes to the front
      tab = a; title = null; still = ''; cost = 0;
      draw(); mark();
      if (app && window.dtNative.present) window.dtNative.present.front(); else win.focus();
      return;
    }
    // Edge: a window of most of the screen the main window is on, in the middle; the desktop app places it itself
    // (electron/main.js: maximised on another screen when there are two, else like this)
    const sw = screen.availWidth, sh = screen.availHeight, w = Math.round(sw * 0.8), h = Math.round(sh * 0.8);
    const l = (screen.availLeft || 0) + Math.round((sw - w) / 2), t = (screen.availTop || 0) + Math.round((sh - h) / 2);
    win = window.open('', NAME, app ? '' : 'popup,width=' + w + ',height=' + h + ',left=' + l + ',top=' + t);
    if (!win) {
      DT.toast(app ? 'This version of the app cannot open the presentation window yet. It comes with the next update.' : 'The browser did not open the presentation window. Allow pop-ups for this page.', 6000);
      return;
    }
    build();
    win.focus();
  }

  function build() {
    doc = win.document;
    doc.open();
    doc.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title></title><style>' + fontFaces() + CSS + '</style></head>' +
      '<body>' + (app ? '<div id="bar"><span></span></div>' : '') + '<canvas></canvas></body></html>');
    doc.close();
    cv = doc.querySelector('canvas'); cx = cv.getContext('2d');
    bar = doc.getElementById('bar'); name = bar && bar.firstChild;
    title = null; theme = null; cost = 0; last = 0; still = ''; placed = '';
    tab = DT.tabs.active();
    win.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
    });
    win.addEventListener('resize', draw);
    win.addEventListener('pagehide', ended); // closed by the user (its close button, Alt+F4)
    // the drawing's font must be there before the first picture (a canvas does not wait for it)
    Promise.all(['', 'bold ', 'italic ', 'italic bold '].map(function (s) { return doc.fonts.load(s + '100px "Arimo"', 'HØ'); }))
      .catch(function () {}).then(function () { if (win) draw(); });
    DT.planSharper = 1;
    mark();
    draw();
  }

  function close() {
    const w = win;
    ended();
    if (w && !w.closed) w.close();
  }
  function ended() {
    if (!win) return;
    win = doc = cv = cx = bar = name = tab = null; placed = '';
    clearTimeout(timer); timer = 0;
    DT.planSharper = 1;
    DT.drawClean.free();
    mark();
  }
  // round 140: the button blue only on the presented drawing's tab; that tab marked (round 141: the red Presenting icon, tabs.js)
  // round 145: the blue button's tip says what its click does now
  const TIP = 'Present: only the drawing, in a window of its own', TIP_STOP = 'Stop presenting';
  function mark() {
    const on = !!win && tab === DT.tabs.active();
    btn.classList.toggle('active', on);
    btn.title = on ? TIP_STOP : TIP;
    btn.setAttribute('aria-label', on ? TIP_STOP : 'Present');
    DT.tabs.render();
  }

  // The main view's part of the drawing, fitted into this window and centred: { zoom, ox, oy } in its CSS pixels.
  function viewFor(W, H, v) {
    const W0 = stage.clientWidth || 1, H0 = stage.clientHeight || 1;
    const k = Math.min(W / W0, H / H0), z = v.zoom * k;
    const mx = (W0 / 2 - v.ox) / v.zoom, my = (H0 / 2 - v.oy) / v.zoom; // the world point in the middle of the main view
    return { zoom: z, ox: W / 2 - mx * z, oy: H / 2 - my * z, k: k };
  }

  function draw() {
    if (!win) return;
    if (win.closed) { ended(); return; }
    clearTimeout(timer); timer = 0;
    const top = barTop(), W = win.innerWidth, H = win.innerHeight - top, dpr = win.devicePixelRatio || 1;
    if (bar && bar.style.height !== top + 'px') { bar.style.height = top + 'px'; placed = ''; } // the name placed again in it
    if (W <= 0 || H <= 0) return;
    const pw = Math.round(W * dpr), ph = Math.round(H * dpr);
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    cv.style.width = pw / dpr + 'px'; cv.style.height = ph / dpr + 'px'; cv.style.top = top + 'px';
    if (tab && !DT.tabs.has(tab)) { close(); return; } // its drawing's tab was closed: the presentation ends
    const on = !tab || tab === DT.tabs.active(); // its drawing is the main window's (else: as its tab left it)
    const v = viewFor(W, H, on ? DT.view : tab.view);
    // the plans' sharp pictures (plan.js) as sharp as this window needs when it shows more pixels than the main one
    const sharper = Math.max(1, v.k * dpr / (window.devicePixelRatio || 1));
    if (Math.abs(sharper - (DT.planSharper || 1)) > 0.01) { DT.planSharper = sharper; if (DT.onViewChange) DT.onViewChange(); }
    const t0 = performance.now();
    const was = DT.doc;
    if (!on) DT.doc = tab.doc; // drawn as the drawing it belongs to, for this one picture
    let late;
    try { late = DT.drawClean(cx, W, H, dpr, v); } finally { DT.doc = was; }
    last = performance.now(); cost = last - t0;
    still = on ? '' : [W, H, dpr].join();
    const n = (on ? DT.fileName : tab.fileName) || 'Untitled';
    if (n !== title) { title = n; doc.title = n; if (name) name.textContent = n; }
    if (name && placed !== n + '|' + dpr) placeName(n, dpr);
    if (bar) colours();
    if (late) later(16);
  }
  // Rounds 141 / 142b (his words: "the distance between the top and bottom edge needs to be the same distance, and that
  // distance then needs to be from the left to the text as well"): the even room of the bar's name (docs/design/
  // guidelines.md, "Even room"): its capitals in the middle of the bar's real height (where the free height is odd, the odd
  // screen pixel below), and its first letter's ink as far from the bar's left edge as the capitals from its top, in whole
  // screen pixels (the first letter measured on a canvas in the window's font; the line's base line put by padding).
  let placed = '';
  function placeName(n, dpr, el) {
    el = el || bar;
    const f = '12px "Inter"';
    if (!doc.fonts.check(f, n)) { doc.fonts.load(f, n).then(function () { if (doc && el.isConnected && el.textContent === n) placeName(n, win.devicePixelRatio || 1, el); }); return; }
    placed = n + '|' + dpr;
    // the first letter drawn at its screen size on a canvas: where its ink starts (from 25 % here, as the screen's 40 %, the
    // measure of ui-room.js and tests/pixels), at four fractions of a pixel; the clearest edge is taken (the same in light
    // and dark), and the name's pen put so that this ink column is the room
    const S = Math.ceil(16 * dpr), c = doc.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
    c.width = 3 * S; c.height = 2 * S;
    const font = (12 * dpr) + 'px "Inter"';
    g.font = font;
    const px = Math.round(el.getBoundingClientRect().height * dpr) || Math.round(BAR * dpr); // the bar's height, screen px
    // the capitals' ink: an H drawn on its base line, the rows from 25 % (as the screen's 40 %, the measure of tests/pixels)
    const up = Math.ceil(g.measureText('H').actualBoundingBoxAscent) + 2;
    g.fillStyle = '#000'; g.fillText('H', S, S);
    const hd = g.getImageData(0, 0, c.width, c.height).data, rowMax = new Float32Array(c.height);
    for (let i = 3; i < hd.length; i += 4) { const y = ((i - 3) >> 2) / c.width | 0; if (hd[i] > rowMax[y]) rowMax[y] = hd[i]; }
    let hmax = 0; rowMax.forEach(function (v) { if (v > hmax) hmax = v; });
    let y0 = S - up; while (y0 < S && rowMax[y0] < 0.25 * hmax) y0++;
    let y1 = S + 2; while (y1 > y0 && rowMax[y1 - 1] < 0.25 * hmax) y1--;
    const cap = y1 - y0, below = y1 - S, room = Math.floor((px - cap) / 2); // screen px; below: ink under the base line
    // the base line where the capitals' ink starts at the room: measured in the bar itself (a marker of no size on the name's
    // line sits on its base line; the browser rounds the font's metrics, so a sum from them can be half a pixel off), the
    // padding then moved by the difference, so the base line lies on a whole screen pixel
    const probe = doc.createElement('span'), line = el.firstChild || el;
    probe.style.cssText = 'display: inline-block; width: 0; height: 0; vertical-align: baseline;';
    el.style.paddingTop = '0px';
    line.appendChild(probe);
    const at = (probe.getBoundingClientRect().top - el.getBoundingClientRect().top) * dpr; // the base line now, screen px
    probe.remove();
    el.style.paddingTop = ((room + cap - below - at) / dpr).toFixed(4) + 'px';
    const ch = n.trim().charAt(0) || 'U';
    let best = null;
    [0, 0.25, 0.5, 0.75].forEach(function (fr) {
      g.clearRect(0, 0, c.width, c.height); g.font = font; g.fillStyle = '#000'; g.fillText(ch, S + fr, S + cap);
      const d = g.getImageData(0, 0, c.width, c.height).data, col = new Float32Array(c.width);
      for (let i = 3; i < d.length; i += 4) { const x = ((i - 3) >> 2) % c.width; if (d[i] > col[x]) col[x] = d[i]; }
      let max = 0; col.forEach(function (v) { if (v > max) max = v; });
      const k = max ? col.findIndex(function (v) { return v >= 0.25 * max; }) : -1;
      if (k < 1) return;
      const clear = Math.min(col[k] / max - 0.25, 0.25 - col[k - 1] / max);
      if (!best || clear > best.clear + 0.05) best = { clear: clear, pen: room - (k - S) + fr };
    });
    el.style.paddingLeft = (Math.max(0, best ? best.pen : room - Math.round(dpr)) / dpr).toFixed(4) + 'px';
  }
  // the bar in the main window's light or dark colours (the window buttons follow through electron/main.js)
  function colours() {
    const t = document.documentElement.getAttribute('data-theme') || '';
    if (t === theme) return;
    theme = t;
    const cs = getComputedStyle(document.documentElement);
    ['--app', '--text-strong'].forEach(function (k) { doc.documentElement.style.setProperty(k, cs.getPropertyValue(k).trim()); });
  }
  function later(ms) { if (!timer) timer = setTimeout(function () { timer = 0; frame(); }, ms); }

  // after every frame of the main window (render.js)
  function frame() {
    if (btn.classList.contains('active') !== (!!win && tab === DT.tabs.active())) mark(); // a tab switch (round 140)
    if (!win) return;
    if (win.closed) { ended(); return; }
    // another tab is active: its drawing does not change (only its tab's closing or this window's size matter)
    if (tab && DT.tabs.has(tab) && tab !== DT.tabs.active() && still === [win.innerWidth, win.innerHeight - barTop(), win.devicePixelRatio || 1].join()) return;
    // moving: it rests at least P.moveMs and three times as long as it drew (the graphics card's part is not in that time)
    const wait = Math.max(P.moveMs, 3 * cost) - (performance.now() - last);
    if (DT.moving() && wait > 0) { later(wait); return; }
    draw();
  }

  btn.innerHTML = DT.uiShared.svg(DT.uiShared.ICON.present, 16);
  btn.title = TIP;
  btn.onclick = function () { open(); btn.blur(); };
  // the main window closes or reloads: the presentation ends with it
  window.addEventListener('pagehide', function () { if (win && !win.closed) win.close(); });
  // the theme changed in the main window: the bar follows at once
  new MutationObserver(function () { if (win) draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const P = DT.present = { frame: frame, open: open, close: close, window: function () { return win; }, moveMs: 150,
    tab: function () { return win ? tab : null; },
    placeName: function (el) { if (win && el) placeName(el.textContent, win.devicePixelRatio || 1, el); } }; // (the bar exists only in the app; the tests place Edge's copy of it) // tab: the presented drawing's tab (round 140, tabs.js)
})();
