'use strict';
/*
 * tools/icon-editor/editor.js - the icon editor (round 120): David tunes the app's icons pixel by pixel at Windows 100 %.
 * Plain JavaScript, no modules, works from file:// and the test server. Parts:
 *   maps      a pixel map: { size, k: { ink, tone, fill, pink, red, green } }, each a Uint8Array of size * size strengths 0 .. 100
 *   raster    reading an icon: the svg the app draws, rendered at its real size off-screen (an image on a canvas, the same at
 *             every screen scaling), once per colour kind: that kind black, everything else white, on white; the strength is
 *             how dark each pixel came out. The app's own rules for the two tones and the tone curve are copied into the
 *             image from the loaded app files (--icon-crisp, --icon-curve, the filters #isoftL / #isoftD, --ok0 .. --ok5).
 *   icons     the app's icons (app-icons.js, made by collect.js), the test sets' other versions, his own new icons
 *   view      the group strip, the grids, the true-size boxes, the tools; storage in the browser; the file
 * The true-size pictures use iconFromMap (iconmap.js), the renderer the app will use (round 121).
 */
(function () {
  const $ = function (id) { return document.getElementById(id); };
  const KINDS = ['ink', 'tone', 'fill', 'pink', 'red', 'green'];
  const KIND_NAME = { ink: 'icon colour', tone: 'grey inside', fill: 'white inside', pink: 'pink', red: 'red', green: 'green' };
  const KIND_TIP = { ink: 'The icon colour (the lines)', tone: 'The grey inside of the chosen or resulting shape', fill: 'The white inside (the box in front)', pink: 'Pink (the snap point)', red: 'Red (the X axis)', green: 'Green (the Y axis)' };
  const KIND_TOKEN = { ink: '--text', tone: '--icon-tone', fill: '--icon-fill', pink: '--icon-pink', red: '--icon-red', green: '--icon-green' };
  const KIND_CLASS = { tone: 'itone', fill: 'ifill', pink: 'ipink', red: 'ired', green: 'igreen' };
  const GROUPS = [['toolbar', 'Left toolbar'], ['bars', 'Top bar and style bar'], ['menus', 'Menus, panels and dialogs'], ['fields', 'Field icons'], ['tests', 'Test sets'], ['own', 'My new icons']];
  const GROUP_NAME = {}; GROUPS.forEach(function (g) { GROUP_NAME[g[0]] = g[1]; });
  const STORE = 'drafting-tool-icon-editor', FILE = 'drafting-tool-icons.json', FORMAT = 'drafting-tool-icons', VERSION = 1;
  const SETS = ['K', 'L', 'I', 'J'];
  // the tokens the boxes and the grid use, read for light and for dark
  const VARS = ['--app', '--bar', '--bar2', '--pop', '--btn', '--btn-hover', '--field', '--field-hover', '--text', '--text-2', '--text-3', '--text-4', '--line',
    '--sel-bg', '--hover-bg', '--seg-track', '--seg-on', '--seg-on-line', '--seg-hover', '--sw-line', '--icon-fill', '--icon-tone', '--icon-red', '--icon-green', '--icon-pink',
    '--accent-line', '--danger'];
  const BOX = { tool: [36, 36], btn: [24, 24], seg: [32, 24], tile: [44, 36], togs: [28, 24], menu: [32, 28], fld: [44, 24], kbd: [24, 20], plain: [24, 24] };

  // ---------- maps ----------
  function blank(S) { const k = {}; KINDS.forEach(function (n) { k[n] = new Uint8Array(S * S); }); return { size: S, k: k }; }
  function copy(m) { const k = {}; KINDS.forEach(function (n) { k[n] = new Uint8Array(m.k[n]); }); return { size: m.size, k: k }; }
  function same(a, b) { return !!a && !!b && a.size === b.size && KINDS.every(function (n) { const x = a.k[n], y = b.k[n]; for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false; return true; }); }
  function hasKind(m, n) { const a = m.k[n]; for (let i = 0; i < a.length; i++) if (a[i]) return true; return false; }
  function toRows(m) { // { size, ink: rows, ... } with the kinds that are used (iconFromMap, the file)
    const o = { size: m.size };
    KINDS.forEach(function (n) {
      if (!hasKind(m, n)) return;
      const rows = []; for (let y = 0; y < m.size; y++) rows.push(Array.from(m.k[n].subarray(y * m.size, (y + 1) * m.size)));
      o[n] = rows;
    });
    if (!KINDS.some(function (n) { return o[n]; })) o.ink = []; // an empty icon
    return o;
  }
  function fromRows(o) {
    const S = o.size | 0; if (!(S > 0 && S <= 64)) throw new Error('size');
    const m = blank(S);
    KINDS.forEach(function (n) {
      const rows = o[n]; if (!rows) return;
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) m.k[n][y * S + x] = Math.max(0, Math.min(100, Math.round(+((rows[y] || [])[x]) || 0)));
    });
    return m;
  }
  function centred(m, S) { // the drawing in an S x S grid, centred (a source of another size)
    if (m.size === S) return copy(m);
    const o = blank(S), d = Math.floor((S - m.size) / 2);
    for (let y = 0; y < m.size; y++) for (let x = 0; x < m.size; x++) {
      const X = x + d, Y = y + d; if (X < 0 || Y < 0 || X >= S || Y >= S) continue;
      KINDS.forEach(function (n) { o.k[n][Y * S + X] = m.k[n][y * m.size + x]; });
    }
    return o;
  }
  function inkBox(m) {
    let x0 = m.size, y0 = m.size, x1 = -1, y1 = -1;
    for (let y = 0; y < m.size; y++) for (let x = 0; x < m.size; x++) {
      const i = y * m.size + x;
      if (KINDS.some(function (n) { return m.k[n][i]; })) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    }
    return x1 < 0 ? null : [x0, y0, x1 + 1, y1 + 1];
  }
  const sum = function (m, i) { let s = 0; KINDS.forEach(function (n) { s += m.k[n][i]; }); return s; };
  // one kind set in a pixel; the others give way so that together they are at most 100
  function setPx(m, i, kind, v) {
    m.k[kind][i] = v;
    let rest = sum(m, i) - v;
    if (v + rest <= 100) return;
    const room = 100 - v;
    KINDS.forEach(function (n) { if (n !== kind) m.k[n][i] = rest > 0 ? Math.floor(m.k[n][i] * room / rest) : 0; });
  }
  const strongest = function (m, i) { let b = null; KINDS.forEach(function (n) { if (m.k[n][i] && (!b || m.k[n][i] > m.k[b][i])) b = n; }); return b; };

  // ---------- reading an icon: the app's drawing rendered at its real size, per colour kind ----------
  const TOK = {};
  function readTokens() {
    const root = document.documentElement, was = root.dataset.theme;
    ['light', 'dark'].forEach(function (mode) {
      root.dataset.theme = mode;
      const cs = getComputedStyle(root), g = function (n) { return cs.getPropertyValue(n).trim(); };
      const f = $(mode === 'dark' ? 'isoftD' : 'isoftL');
      const t = { crisp: parseFloat(g('--icon-crisp')) || 0.85, curve: parseFloat(g('--icon-curve')) || 1, ok: [0, 1, 2, 3, 4, 5].map(function (i) { return parseFloat(g('--ok' + i)); }),
        filter: f ? f.outerHTML.replace(/\bid="isoft[LD]"/, 'id="ieTone"') : '', vars: {} };
      VARS.forEach(function (n) { t.vars[n] = g(n); });
      TOK[mode] = t;
    });
    root.dataset.theme = was;
    // the two themes as classes, so a light and a dark bar can stand side by side on one page
    const css = ['light', 'dark'].map(function (mode) { return '.ie-' + mode + ' { ' + VARS.map(function (n) { return n + ': ' + TOK[mode].vars[n] + ';'; }).join(' ') + ' }'; }).join('\n');
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  }
  function rasterStyle(t, kind) {
    const c = function (k) { return k === kind ? '#000' : '#fff'; };
    return 'svg{color:color-mix(in srgb,' + c('ink') + ' ' + (t.curve * 100) + '%,#fff)}' +
      'svg :is(path,circle,ellipse,rect,line,polyline,polygon):not(.isoft,.isoft *){color:color-mix(in srgb,currentColor ' + (t.crisp / t.curve * 100) + '%,#fff)}' +
      (t.filter ? '.isoft{filter:url(#ieTone)}' : '') +
      '.itone{fill:' + c('tone') + '}.ifill{fill:' + c('fill') + '}.ipink{stroke:' + c('pink') + '}.ired{stroke:' + c('red') + '}.igreen{stroke:' + c('green') + '}' +
      '.fsq{fill:none}.tcBar{display:none}' + t.ok.map(function (v, i) { return isNaN(v) ? '' : '.ok' + i + '{fill-opacity:' + v + '}'; }).join('');
  }
  // A new canvas for every reading, big enough to be drawn by the graphics card like the page itself: a small canvas, or one
  // that has been read a few times (the browser then moves it to software), is drawn in software, and software draws a 45
  // degree line crisper than the screen does (measured: the select arrow's slant 0.76 + 0.30 on the graphics card, 0.76 alone
  // in software). The icon is drawn in its top left corner.
  const RS = 512;
  async function raster(markup, W, H, mode, kind) { // -> how dark each pixel is (0 .. 255), kind black on white
    const t = TOK[mode];
    const s = markup.replace(/<svg\b([^>]*)>/, function (m, a) {
      a = a.replace(/\s(width|height|xmlns)="[^"]*"/g, '');
      return '<svg xmlns="http://www.w3.org/2000/svg"' + a + ' width="' + W + '" height="' + H + '"><defs>' + t.filter + '</defs><style>' + rasterStyle(t, kind) + '</style>';
    });
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
    await img.decode();
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = Math.max(RS, W, H);
    const cx = canvas.getContext('2d');
    cx.fillStyle = '#fff'; cx.fillRect(0, 0, W + 2, H + 2); cx.drawImage(img, 0, 0, W, H);
    const d = cx.getImageData(0, 0, W, H).data, out = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) out[i] = 255 - Math.round((d[4 * i] + d[4 * i + 1] + d[4 * i + 2]) / 3);
    return out;
  }
  async function mapOf(markup, S, mode) {
    const m = blank(S);
    const kinds = ['ink'].concat(Object.keys(KIND_CLASS).filter(function (n) { return new RegExp('class="[^"]*\\b' + KIND_CLASS[n] + '\\b').test(markup); }));
    for (const n of kinds) { const a = await raster(markup, S, S, mode || 'light', n); for (let i = 0; i < a.length; i++) m.k[n][i] = Math.round(a[i] * 100 / 255); }
    return m;
  }
  function crop(m, grid) { // the drawing's own grid, when the margin around it is empty
    const d = (m.size - grid) / 2;
    if (!(d > 0) || d !== Math.round(d)) return m;
    for (let y = 0; y < m.size; y++) for (let x = 0; x < m.size; x++) {
      if (x >= d && y >= d && x < m.size - d && y < m.size - d) continue;
      if (sum(m, y * m.size + x)) return m;
    }
    const o = blank(grid);
    for (let y = 0; y < grid; y++) for (let x = 0; x < grid; x++) KINDS.forEach(function (n) { o.k[n][y * grid + x] = m.k[n][(y + d) * m.size + x + d]; });
    return o;
  }
  const svgSize = function (markup) { const w = /<svg\b[^>]*\swidth="([\d.]+)"/.exec(markup); return w ? +w[1] : 16; };

  // ---------- the icons ----------
  const A = window.APP_ICONS || { icons: [], svg: [] };
  const ICONS = [], BY = {};
  const add = function (ic) { ic.undo = []; ic.redo = []; ICONS.push(ic); BY[ic.key] = ic; return ic; };
  A.icons.forEach(function (a) {
    const groups = []; a.shown.forEach(function (s) { if (!groups.includes(s.group)) groups.push(s.group); });
    add({ key: a.key, name: a.name, aliases: a.aliases, px: a.px, grid: a.grid, shown: a.shown, groups: groups, kind: 'app', from: 'the app' });
  });
  // the test sets' other versions (no place in the app): beside the app's icon of the same name
  SETS.forEach(function (S) {
    const set = (window.ICON_SETS || {})[S]; if (!set || !set.alt) return;
    Object.keys(set.alt).forEach(function (id) {
      const twin = ICONS.find(function (x) { return x.px === id && x.kind === 'app'; });
      add({ key: 'ICON_SETS.' + S + '.alt.' + id, name: 'Set ' + S + ', the other ' + id, px: id, grid: null, shown: twin ? twin.shown : [], groups: ['tests'], kind: 'test', set: S, twin: twin ? twin.key : null, from: 'Set ' + S + ', the other version' });
    });
  });
  const inGroup = function (g) { return ICONS.filter(function (x) { return x.groups.includes(g); }); };
  const placeIn = function (ic, g) { // where an icon is shown in group g (its box and the icons beside it)
    const s = ic.shown || [];
    return s.find(function (x) { return x.group === g; }) || s[0] || null;
  };
  const markupOf = function (ic, d) { // the app's drawing of an icon at scaling d (its first place)
    if (ic.kind === 'test') { const set = window.ICON_SETS[ic.set]; return set.alt[ic.px](d); }
    const p = ic.shown && ic.shown[0]; if (!p) return null;
    return A.svg[p.m] && A.svg[p.m][String(d)];
  };
  const sourcesOf = function (ic) { // the start points this icon has: the app's drawing, the sets that drew it, empty
    const out = [];
    if (ic.kind === 'app') out.push(['app', 'The app']);
    if (ic.kind === 'test') { out.push(['own', 'Set ' + ic.set]); if (ic.twin) out.push(['twin', 'The app']); }
    if (ic.px) SETS.forEach(function (S) { const set = (window.ICON_SETS || {})[S]; if (set && set.icons && set.icons[ic.px]) out.push(['set' + S, 'Set ' + S]); });
    out.push(['empty', 'Empty']);
    return out;
  };
  async function sourceMap(ic, src) {
    ic.src = ic.src || {};
    if (ic.src[src]) return ic.src[src];
    let m = null;
    if (src === 'app' || src === 'own') m = ic.vec100;
    else if (src === 'twin') m = BY[ic.twin] && BY[ic.twin].vec100;
    else if (src === 'empty') m = blank(ic.size);
    else if (/^set/.test(src)) { const f = window.ICON_SETS[src.slice(3)].icons[ic.px]; const mk = f(1); m = await mapOf(mk, svgSize(mk)); }
    if (m) m = centred(m, ic.size);
    ic.src[src] = m;
    return m;
  }
  async function vector(ic, d) { // the drawing at 125 / 150 % in its screen pixels (null for a new icon)
    ic.vec = ic.vec || {};
    if (ic.vec[d] !== undefined) return ic.vec[d];
    const mk = ic.kind === 'own' ? null : markupOf(ic, d);
    ic.vec[d] = mk ? await mapOf(mk, Math.round(svgSize(mk) * d)) : null;
    return ic.vec[d];
  }

  // ---------- state, storage ----------
  const ui = { group: 'toolbar', key: null, kind: 'ink', strength: 85, symX: false, symY: false, cmp: 'v100', marks: false, nums: false };
  let dirty = false, loaded = false;
  function saveLocal() {
    if (!loaded) return;
    const icons = {};
    ICONS.forEach(function (ic) {
      if (ic.kind === 'own') icons[ic.key] = { own: true, name: ic.name, size: ic.size, map: toRows(ic.map), from: ic.from };
      else if (!same(ic.map, ic.start)) icons[ic.key] = { map: toRows(ic.map), from: ic.from };
    });
    try { localStorage.setItem(STORE, JSON.stringify({ version: VERSION, dirty: dirty, ui: ui, icons: icons })); } catch (e) { note('This browser does not keep the changes (its storage is full or switched off): save the file often.'); }
  }
  function loadLocal() {
    let s = null; try { s = JSON.parse(localStorage.getItem(STORE) || 'null'); } catch (e) { s = null; }
    if (!s || s.version !== VERSION) return;
    Object.keys(s.icons || {}).forEach(function (k) {
      const o = s.icons[k];
      try {
        if (o.own) { const ic = addOwn(o.name, o.size, k); ic.map = fromRows(o.map); ic.from = o.from || 'empty'; return; }
        const ic = BY[k]; if (!ic || !ic.map) return;
        const m = fromRows(o.map); if (m.size === ic.size) { ic.map = m; ic.from = o.from || ic.from; }
      } catch (e) { /* a broken entry is left out */ }
    });
    Object.assign(ui, s.ui || {});
    dirty = !!s.dirty;
  }
  function changed() { dirty = true; saveLocal(); }

  // ---------- his own icons ----------
  const boxForSize = function (S) { return S >= 20 && S < 22 ? 'tool' : S >= 22 ? 'tile' : S <= 13 ? 'fld' : 'btn'; };
  function addOwn(name, S, key) {
    key = key || 'NEW.' + (String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'icon');
    let k = key, n = 2; while (BY[k]) k = key + '-' + n++;
    const g = boxForSize(S) === 'tool' ? 'toolbar' : 'menus';
    const ic = add({ key: k, name: name, px: '', grid: S, size: S, groups: ['own'], kind: 'own', from: 'empty', shown: [{ group: 'own', size: S, box: boxForSize(S), row: [k], at: 0, under: g }] });
    ic.start = blank(S); ic.map = blank(S); ic.vec100 = null;
    return ic;
  }

  // ---------- small helpers ----------
  const esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  const probe = document.createElement('i'); probe.style.display = 'none';
  function rgb(css) { probe.style.color = ''; probe.style.color = css; document.body.appendChild(probe); const m = getComputedStyle(probe).color.match(/[\d.]+/g).map(Number); probe.remove(); return m; }
  function note(t) { const n = $('ieNote'); n.textContent = t || ''; n.hidden = !t; }
  const cur = function () { return BY[ui.key]; };

  // ---------- true-size boxes (iconFromMap: what the app will show) ----------
  function boxHtml(ic, box, state, live) {
    const sz = BOX[box] || BOX.btn, m = ic && ic.map;
    let inner = '';
    if (m) {
      const b = inkBox(m) || [0, 0, m.size, m.size];
      // the drawing's ink centred in its box on whole pixels, as the app places its icons (ui-pixels.js placeOnPixels)
      let L = Math.round(sz[0] / 2 - (b[0] + b[2]) / 2), T = Math.round(sz[1] / 2 - (b[1] + b[3]) / 2);
      if (box === 'fld') L = 8 + Math.round(Math.max(12, m.size) / 2 - (b[0] + b[2]) / 2) - 2; // the letter's place of a field
      inner = '<span class="ieIc" style="left: ' + L + 'px; top: ' + T + 'px">' + window.iconFromMap(toRows(m), ic.key) + '</span>';
    }
    return '<span class="ieBox k-' + box + ' s-' + state + (live ? ' live' : '') + '" style="width: ' + sz[0] + 'px; height: ' + sz[1] + 'px">' + inner + '</span>';
  }
  const under = function (p) { return p && (p.under || p.group) === 'menus' ? 'u-pop' : 'u-bar'; };
  function surf(p, theme, html) {
    const track = p && (p.box === 'seg' || p.box === 'tile');
    return '<span class="ieSurf ie-' + theme + ' ' + under(p) + '">' + (track ? '<span class="ieTrack">' + html + '</span>' : html) + '</span>';
  }

  // ---------- the group strip ----------
  function renderGroups() {
    $('ieGroups').innerHTML = GROUPS.map(function (g) {
      const n = inGroup(g[0]).length;
      return '<button data-v="' + g[0] + '"' + (g[0] === ui.group ? ' class="active"' : '') + (n || g[0] === 'own' ? '' : ' disabled') + ' title="' + esc(g[1]) + ': ' + n + ' icons">' + esc(g[1]) + '</button>';
    }).join('');
  }
  function renderStrip() {
    const list = inGroup(ui.group);
    if (!list.length) { $('ieStrip').innerHTML = '<span class="muted">' + (ui.group === 'own' ? 'No own icons yet: New icon draws one on an empty grid.' : 'No icons in this group.') + '</span>'; return; }
    $('ieStrip').innerHTML = list.map(function (ic) {
      const p = placeIn(ic, ui.group) || { box: 'btn' }, box = p.box;
      return '<button class="ieCell' + (ic.key === ui.key ? ' sel' : '') + (edited(ic) ? ' edited' : '') + '" data-k="' + esc(ic.key) + '" title="' + esc(ic.name + (edited(ic) ? ' (changed)' : '')) + '">' +
        surf(p, 'light', boxHtml(ic, box, 'normal', true)) + surf(p, 'dark', boxHtml(ic, box, 'normal', true)) + '</button>';
    }).join('');
  }
  function updateCell(ic) {
    const c = $('ieStrip').querySelector('.ieCell[data-k="' + CSS.escape(ic.key) + '"]');
    if (!c) return;
    const p = placeIn(ic, ui.group) || { box: 'btn' };
    c.innerHTML = surf(p, 'light', boxHtml(ic, p.box, 'normal', true)) + surf(p, 'dark', boxHtml(ic, p.box, 'normal', true));
    c.classList.toggle('edited', edited(ic)); c.title = ic.name + (edited(ic) ? ' (changed)' : '');
  }
  const edited = function (ic) { return ic.kind === 'own' || (ic.map && ic.start && !same(ic.map, ic.start)); };

  // ---------- the side: the icon in its button between its neighbours, light and dark, three states ----------
  function neighbours(ic) {
    const g = ic.kind === 'own' ? 'own' : ic.groups.includes(ui.group) ? ui.group : ic.groups[0];
    const p = placeIn(ic, g); if (!p) return { p: { box: 'btn' }, row: [ic] };
    const row = (p.row || []).map(function (k) { return k === (ic.twin || ic.key) ? ic : BY[k]; });
    const at = Math.max(0, Math.min(row.length - 1, p.at || 0));
    const from = Math.max(0, at - 2), to = Math.min(row.length, at + 3);
    return { p: p, row: row.slice(from, to).filter(Boolean).map(function (x) { return x; }), self: ic };
  }
  function renderSide() {
    const ic = cur(); if (!ic) return;
    const nb = neighbours(ic), p = nb.p;
    const states = [['normal', 'Normal'], ['hover', 'Mouse over'], ['active', 'Chosen']];
    let h = '';
    ['light', 'dark'].forEach(function (theme) {
      h += '<div class="ieStates">';
      states.forEach(function (s) {
        if (p.box === 'fld' && s[0] === 'active') return;
        const boxes = nb.row.map(function (x) { return boxHtml(x, p.box, x === ic ? s[0] : 'normal', false); }).join('');
        h += '<div class="ieStateRow"><span>' + (theme === 'light' ? 'Light' : 'Dark') + ', ' + s[1].toLowerCase() + '</span>' + surf(p, theme, boxes) + '</div>';
      });
      h += '</div>';
    });
    $('ieTrue').innerHTML = h;
  }
  async function renderRef() {
    const ic = cur(); if (!ic) return;
    const c = ui.cmp, p = neighbours(ic).p;
    let m = null, label = '';
    if (c === 'v100') { m = ic.vec100; label = 'The app\'s drawing at 100 %'; }
    else if (/^set/.test(c)) { m = await sourceMap(ic, c); label = 'Set ' + c.slice(3); }
    else { $('ieRefLbl').textContent = 'Beside the grid'; $('ieRef').innerHTML = '<span class="muted">The ' + c + ' % view cannot be shown at true size on this screen: the grid beside yours shows its pixels.</span>'; return; }
    $('ieRefLbl').textContent = 'Beside the grid, at true size: ' + label;
    if (!m) { $('ieRef').innerHTML = '<span class="muted">' + (ic.kind === 'own' ? 'A new icon has no drawing.' : 'Nothing to show.') + '</span>'; return; }
    const tmp = { key: ic.key + '-ref', map: m };
    $('ieRef').innerHTML = ['light', 'dark'].map(function (t) { return '<div class="ieStateRow"><span>' + (t === 'light' ? 'Light' : 'Dark') + '</span>' + surf(p, t, boxHtml(tmp, p.box, 'normal', false)) + '</div>'; }).join('');
  }

  // ---------- the grids ----------
  let sq = 24; // the square's size in screen pixels
  const theme = function () { return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'; };
  function colours() {
    const v = TOK[theme()].vars, o = { bg: rgb(v['--bar']), line: rgb(v['--line']), text: rgb(v['--text']), mark: rgb(v['--danger']), sel: rgb(v['--accent-line']) };
    KINDS.forEach(function (n) { o[n] = rgb(v[KIND_TOKEN[n]]); });
    return o;
  }
  function fitGrid() {
    const ic = cur(); if (!ic) return;
    const d = window.devicePixelRatio || 1, col = $('ieGrid').parentElement, r = col.getBoundingClientRect();
    const avail = Math.min(r.width, $('ieCentre').getBoundingClientRect().bottom - $('ieGrid').getBoundingClientRect().top - 112) * d;
    sq = Math.max(4, Math.min(48, Math.floor(avail / ic.size)));
  }
  function draw(cv, m, side, hover, diff) {
    const d = window.devicePixelRatio || 1, C = colours(), S = m ? m.size : 1, q = side;
    cv.width = S * q; cv.height = S * q; cv.style.width = (S * q / d) + 'px'; cv.style.height = (S * q / d) + 'px';
    const g = cv.getContext('2d'), img = g.createImageData(S * q, S * q), D = img.data;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = y * S + x; let c = C.bg.slice(0, 3);
      if (m) { let tot = 0; const acc = [0, 0, 0]; KINDS.forEach(function (n) { const w = m.k[n][i] / 100; tot += w; for (let j = 0; j < 3; j++) acc[j] += w * C[n][j]; }); c = c.map(function (b, j) { return Math.round(b * Math.max(0, 1 - tot) + acc[j]); }); }
      for (let yy = 0; yy < q; yy++) for (let xx = 0; xx < q; xx++) {
        const o = 4 * ((y * q + yy) * S * q + x * q + xx), edge = q >= 6 && (xx === 0 || yy === 0);
        const cc = edge ? c.map(function (v, j) { return Math.round(v * 0.82 + C.line[j] * 0.18); }) : c;
        D[o] = cc[0]; D[o + 1] = cc[1]; D[o + 2] = cc[2]; D[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    if (!m) return;
    // the differences against the drawing: outlined squares
    if (diff) { g.strokeStyle = 'rgb(' + C.mark.join(',') + ')'; g.lineWidth = Math.max(2, Math.round(q / 12)); diff.forEach(function (i) { const x = i % S, y = (i - x) / S, w = g.lineWidth; g.strokeRect(x * q + w / 2 + 1, y * q + w / 2 + 1, q - w - 1, q - w - 1); }); }
    // the numbers: the one under the mouse, or every square that is not empty
    if (q >= 14) {
      g.font = Math.round(Math.min(q * 0.42, 13 * d)) + 'px Inter, "Segoe UI", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let i = 0; i < S * S; i++) {
        if (!(ui.nums && sum(m, i)) && i !== hover) continue;
        const n = strongest(m, i), v = n ? m.k[n][i] : 0, x = i % S, y = (i - x) / S, dark = sum(m, i) > 45;
        const t = theme() === 'dark' ? !dark : dark;
        g.fillStyle = t ? 'rgb(' + C.bg.join(',') + ')' : 'rgb(' + C.text.join(',') + ')';
        g.fillText(String(v), x * q + q / 2, y * q + q / 2 + 0.5);
      }
    }
    if (hover != null && hover >= 0) { const x = hover % S, y = (hover - x) / S; g.strokeStyle = 'rgb(' + C.sel.join(',') + ')'; g.lineWidth = 2; g.strokeRect(x * q + 1, y * q + 1, q - 2, q - 2); }
  }
  // his pixels against the app's drawing at 100 %: the squares that differ clearly, and the verdict
  function compare(ic) {
    const v = ic.vec100;
    if (!v || v.size !== ic.map.size) return { list: [], verdict: ic.kind === 'own' ? 'a new icon: no drawing yet' : 'no drawing to compare', cls: '' };
    const list = []; let shape = false;
    for (let i = 0; i < ic.size * ic.size; i++) {
      let dmax = 0, a = 0, b = 0;
      KINDS.forEach(function (n) { dmax = Math.max(dmax, Math.abs(ic.map.k[n][i] - v.k[n][i])); a += ic.map.k[n][i]; b += v.k[n][i]; });
      if (dmax >= 8) list.push(i);
      if (dmax >= 50 || (Math.min(a, b) <= 10 && Math.max(a, b) >= 40)) shape = true;
    }
    if (shape) return { list: list, verdict: 'the shape has changed: the drawing for 125 / 150 % must be redone', cls: 'v-shape' };
    if (list.length) return { list: list, verdict: 'small differences', cls: 'v-small' };
    return { list: list, verdict: 'matches the drawing', cls: 'v-same' };
  }
  let hoverI = -1, cmpHover = -1;
  async function renderGrids() {
    const ic = cur(); if (!ic) return;
    fitGrid();
    const cmp = compare(ic);
    draw($('ieGrid'), ic.map, sq, hoverI, ui.marks ? cmp.list : null);
    $('ieVerdict').textContent = ic.vec100 || ic.kind === 'own' ? 'Against the drawing at 100 %: ' + cmp.verdict + (cmp.list.length && cmp.cls !== 'v-same' ? ' (' + cmp.list.length + ' squares)' : '') : '';
    $('ieVerdict').className = cmp.cls;
    // the view beside: the drawing at 100 / 125 / 150 %, or a test set
    const c = ui.cmp; let m = null, q = sq;
    if (c === 'v100') m = ic.vec100;
    else if (c === '125' || c === '150') { m = await vector(ic, +c / 100); if (m) q = Math.max(2, Math.floor(sq * ic.size / m.size)); }
    else m = await sourceMap(ic, c);
    if (cur() !== ic) return;
    draw($('ieCmpGrid'), m, q, cmpHover, ui.marks && c === 'v100' ? cmp.list : null);
    $('ieCmpGrid').title = m ? '' : ic.kind === 'own' ? 'A new icon drawn on an empty grid has no drawing: nothing to compare.' : 'Not drawn by this source.';
  }
  function renderCmpBar() {
    const ic = cur(); if (!ic) return;
    const opts = [['v100', 'Drawing 100 %'], ['125', '125 %'], ['150', '150 %']].concat(SETS.map(function (S) { return ['set' + S, 'Set ' + S]; }));
    const have = sourcesOf(ic).map(function (s) { return s[0]; });
    $('ieCmp').innerHTML = opts.map(function (o) {
      const ok = ic.kind === 'own' ? false : /^set/.test(o[0]) ? have.includes(o[0]) : true;
      return '<button data-v="' + o[0] + '"' + (ui.cmp === o[0] ? ' class="active"' : '') + (ok ? '' : ' disabled') + ' title="' + esc(o[0] === 'v100' ? 'The app\'s drawing at 100 %, square by square' : /^set/.test(o[0]) ? o[1] + ' (tests/icons), enlarged' : 'What a screen at ' + o[0] + ' % shows (the app\'s vector), enlarged') + '">' + o[1] + '</button>';
    }).join('');
  }

  // ---------- the tools ----------
  function renderTools() {
    const ic = cur();
    $('ieTitle').textContent = ic ? ic.name : 'No icon';
    $('ieKey').textContent = ic ? ic.key + (ic.aliases && ic.aliases.length ? ' (also ' + ic.aliases.join(', ') + ')' : '') + ' · ' + ic.size + ' × ' + ic.size + ' px · from ' + ic.from : '';
    // where the app shows it: per group the tooltips' first words
    const by = {}; (ic && ic.kind === 'app' ? ic.shown : []).forEach(function (s) { const n = s.name ? s.name.split(/[.:;(]/)[0].trim() : ''; (by[s.group] = by[s.group] || []); if (n && !by[s.group].includes(n)) by[s.group].push(n); });
    $('iePlaces').textContent = Object.keys(by).length ? 'Shown in ' + Object.keys(by).map(function (g) { const l = by[g]; return GROUP_NAME[g] + (l.length ? ': ' + l.slice(0, 3).join(', ') + (l.length > 3 ? ' …' : '') : ''); }).join(' · ') : '';
    $('ieKinds').innerHTML = KINDS.map(function (n) {
      return '<button class="ieSw' + (ui.kind === n ? ' active' : '') + '" data-v="' + n + '" title="' + esc(KIND_TIP[n]) + '"><i style="background: var(' + KIND_TOKEN[n] + ')"></i></button>';
    }).join('') + '<span class="muted">' + KIND_NAME[ui.kind] + '</span>';
    $('ieStrength').innerHTML = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map(function (v) {
      return '<button data-v="' + v + '"' + (ui.strength === v ? ' class="active"' : '') + ' title="Paint with ' + v + (v === 0 ? ' (empty)' : '') + '">' + v + '</button>';
    }).join('');
    $('ieLine').classList.toggle('active', ui.strength === 85);
    if (document.activeElement !== $('ieExact')) $('ieExact').value = ui.strength;
    $('ieSymX').classList.toggle('active', ui.symX); $('ieSymY').classList.toggle('active', ui.symY);
    $('ieMarks').classList.toggle('active', ui.marks); $('ieNums').classList.toggle('active', ui.nums);
    $('ieUndo').disabled = !ic || !ic.undo.length; $('ieRedo').disabled = !ic || !ic.redo.length;
    $('ieRename').disabled = !ic || ic.kind !== 'own'; $('ieDelete').disabled = !ic || ic.kind !== 'own';
    $('ieStarts').innerHTML = ic ? sourcesOf(ic).map(function (s) { return '<button data-v="' + s[0] + '" title="Replace the grid with ' + esc(s[0] === 'empty' ? 'an empty grid' : s[1] === 'The app' ? 'what the app draws now' : s[1] + '\'s drawing') + ' (Undo brings yours back)">' + esc(s[1]) + '</button>'; }).join('') : '';
    $('ieReset').disabled = !ic || same(ic.map, ic.start);
    const dn = ic && ic.darkDiff;
    $('ieIconNote').textContent = !ic ? '' : (/tcBar/.test(markupOf(ic, 1) || '') ? 'The colour bar under the A shows the chosen text colour: it is not part of the pixels. ' : '') +
      (/fsq/.test(markupOf(ic, 1) || '') ? 'The inside of the square shows the chosen fill colour: it is not part of the pixels. ' : '') +
      (dn > 1 ? 'In dark mode the app draws this icon up to ' + dn + ' different: the pixels here are the light ones.' : '');
  }
  function renderSaved() {
    $('ieSaved').textContent = dirty ? 'Changes not saved to a file' : 'Everything is in the saved file';
    $('ieSaved').classList.toggle('dirty', dirty); $('ieSave').classList.toggle('dirty', dirty);
    $('ieTheme').querySelectorAll('button').forEach(function (b) { b.classList.toggle('active', b.dataset.v === theme()); });
  }
  function renderAll() { renderGroups(); renderStrip(); renderTools(); renderCmpBar(); renderSide(); renderGrids(); renderRef(); renderSaved(); }
  function afterEdit(ic) { updateCell(ic); renderTools(); renderSide(); renderGrids(); renderSaved(); }

  // ---------- choosing an icon ----------
  async function select(key) {
    const ic = BY[key]; if (!ic) return;
    ui.key = key; hoverI = cmpHover = -1;
    if (ic.kind !== 'own' && ic.darkDiff == null) { // light against dark: the map is the light one
      ic.darkDiff = 0;
      const mk = markupOf(ic, 1);
      if (mk) { const dm = crop(await mapOf(mk, svgSize(mk), 'dark'), ic.size); if (dm.size === ic.size) KINDS.forEach(function (n) { for (let i = 0; i < dm.k[n].length; i++) ic.darkDiff = Math.max(ic.darkDiff, Math.abs(dm.k[n][i] - ic.vec100.k[n][i])); }); }
    }
    if (ic.kind === 'own' && ui.cmp !== 'v100') ui.cmp = 'v100';
    if (/^set/.test(ui.cmp) && !sourcesOf(ic).some(function (s) { return s[0] === ui.cmp; })) ui.cmp = 'v100';
    $('ieStrip').querySelectorAll('.ieCell').forEach(function (c) { c.classList.toggle('sel', c.dataset.k === key); });
    const sel = $('ieStrip').querySelector('.ieCell.sel'); if (sel) sel.scrollIntoView({ block: 'nearest' });
    renderTools(); renderCmpBar(); renderSide(); renderGrids(); renderRef();
    saveLocal();
  }
  function step(dir) {
    const list = inGroup(ui.group); if (!list.length) return;
    let i = list.findIndex(function (x) { return x.key === ui.key; });
    i = i < 0 ? 0 : (i + dir + list.length) % list.length;
    select(list[i].key);
  }
  function setGroup(g) {
    ui.group = g;
    const list = inGroup(g);
    renderGroups(); renderStrip();
    if (list.length && !list.some(function (x) { return x.key === ui.key; })) select(list[0].key); else { renderSide(); saveLocal(); }
  }

  // ---------- editing ----------
  function push(ic) { ic.undo.push(copy(ic.map)); if (ic.undo.length > 500) ic.undo.shift(); ic.redo = []; }
  function undo(ic) { if (!ic.undo.length) return; ic.redo.push(copy(ic.map)); ic.map = ic.undo.pop(); changed(); afterEdit(ic); }
  function redo(ic) { if (!ic.redo.length) return; ic.undo.push(copy(ic.map)); ic.map = ic.redo.pop(); changed(); afterEdit(ic); }
  function paintAt(ic, x, y, how) { // how: 'paint' | 'clear'
    const S = ic.size, pts = [[x, y]];
    if (ui.symX) pts.push([S - 1 - x, y]);
    if (ui.symY) pts.push([x, S - 1 - y]);
    if (ui.symX && ui.symY) pts.push([S - 1 - x, S - 1 - y]);
    pts.forEach(function (p) {
      const i = p[1] * S + p[0];
      if (how === 'clear') KINDS.forEach(function (n) { ic.map.k[n][i] = 0; });
      else setPx(ic.map, i, ui.kind, ui.strength);
    });
  }
  function whole(ic, fn) { push(ic); fn(ic.map); changed(); afterEdit(ic); }
  function move(ic, dx, dy) {
    const S = ic.size, b = inkBox(ic.map);
    if (!b) return;
    if (b[0] + dx < 0 || b[1] + dy < 0 || b[2] + dx > S || b[3] + dy > S) { note('The drawing already touches the ' + (dx < 0 ? 'left' : dx > 0 ? 'right' : dy < 0 ? 'top' : 'bottom') + ' edge: it cannot move further.'); setTimeout(function () { note(''); }, 2500); return; }
    whole(ic, function (m) {
      const o = blank(S);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= S || Y >= S) continue; KINDS.forEach(function (n) { o.k[n][Y * S + X] = m.k[n][y * S + x]; }); }
      ic.map = o;
    });
  }
  function flip(ic, ax) {
    whole(ic, function (m) {
      const S = ic.size, o = blank(S);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = ax ? S - 1 - x : x, Y = ax ? y : S - 1 - y; KINDS.forEach(function (n) { o.k[n][Y * S + X] = m.k[n][y * S + x]; }); }
      ic.map = o;
    });
  }
  function shade(ic, dv) {
    whole(ic, function (m) {
      for (let i = 0; i < ic.size * ic.size; i++) KINDS.forEach(function (n) { const v = m.k[n][i]; if (v) m.k[n][i] = Math.max(0, Math.min(100, v + dv)); });
      for (let i = 0; i < ic.size * ic.size; i++) { const n = strongest(m, i); if (n) setPx(m, i, n, m.k[n][i]); }
    });
  }
  async function startFrom(ic, src) {
    const m = await sourceMap(ic, src); if (!m) return;
    push(ic); ic.map = copy(m);
    ic.from = src === 'empty' ? 'empty' : src === 'app' || src === 'twin' ? 'the app' : src === 'own' ? 'Set ' + ic.set + ', the other version' : 'Set ' + src.slice(3);
    changed(); afterEdit(ic); renderRef();
  }

  // ---------- the grid's mouse ----------
  let drag = null, wheelStep = null;
  const cellAt = function (cv, e, S) {
    const r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * S), y = Math.floor((e.clientY - r.top) / r.height * S);
    return x >= 0 && y >= 0 && x < S && y < S ? [x, y] : null;
  };
  function hoverText(m, i, label) {
    if (!m || i < 0) return '';
    const x = i % m.size, y = (i - x) / m.size, parts = KINDS.filter(function (n) { return m.k[n][i]; }).map(function (n) { return KIND_NAME[n] + ' ' + m.k[n][i]; });
    return (label ? label + ': ' : '') + 'pixel ' + (x + 1) + ', ' + (y + 1) + ' · ' + (parts.length ? parts.join(' · ') : 'empty');
  }
  function line(a, b, fn) { // every pixel from a to b (a fast drag leaves no gaps)
    let x = a[0], y = a[1]; const dx = Math.abs(b[0] - x), dy = -Math.abs(b[1] - y), sx = x < b[0] ? 1 : -1, sy = y < b[1] ? 1 : -1; let err = dx + dy;
    for (;;) { fn(x, y); if (x === b[0] && y === b[1]) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x += sx; } if (e2 <= dx) { err += dx; y += sy; } }
  }
  $('ieGrid').addEventListener('mousedown', function (e) {
    const ic = cur(); if (!ic || !loaded) return;
    const c = cellAt(this, e, ic.size); if (!c) return;
    e.preventDefault();
    if (e.altKey && e.button === 0) { // take the strength (and the colour) of a pixel
      const i = c[1] * ic.size + c[0], n = strongest(ic.map, i);
      ui.strength = n ? ic.map.k[n][i] : 0; if (n) ui.kind = n;
      renderTools(); saveLocal(); return;
    }
    if (e.button !== 0 && e.button !== 2) return;
    push(ic);
    drag = { how: e.button === 2 ? 'clear' : 'paint', last: c, ic: ic };
    paintAt(ic, c[0], c[1], drag.how);
    hoverI = c[1] * ic.size + c[0];
    afterEdit(ic);
  });
  window.addEventListener('mousemove', function (e) {
    const ic = cur(); if (!ic) return;
    const g = $('ieGrid'), c = cellAt(g, e, ic.size);
    if (drag && drag.ic === ic && c && (c[0] !== drag.last[0] || c[1] !== drag.last[1])) {
      line(drag.last, c, function (x, y) { paintAt(ic, x, y, drag.how); });
      drag.last = c; hoverI = c[1] * ic.size + c[0];
      draw(g, ic.map, sq, hoverI, ui.marks ? compare(ic).list : null); updateCell(ic);
      $('ieHover').textContent = hoverText(ic.map, hoverI);
      return;
    }
    if (drag) return;
    const i = c ? c[1] * ic.size + c[0] : -1;
    if (i !== hoverI) { hoverI = i; draw(g, ic.map, sq, hoverI, ui.marks ? compare(ic).list : null); }
    const cg = $('ieCmpGrid'), cm = cmpMap(), cc = cm ? cellAt(cg, e, cm.size) : null, j = cc ? cc[1] * cm.size + cc[0] : -1;
    if (j !== cmpHover) { cmpHover = j; renderGrids(); }
    $('ieHover').textContent = i >= 0 ? hoverText(ic.map, i) : j >= 0 ? hoverText(cm, j, 'beside') : '';
  });
  window.addEventListener('mouseup', function () {
    if (!drag) return;
    const ic = drag.ic; drag = null;
    if (same(ic.map, ic.undo[ic.undo.length - 1])) ic.undo.pop(); // nothing changed: no undo step
    changed(); afterEdit(ic);
  });
  $('ieGrid').addEventListener('contextmenu', function (e) { e.preventDefault(); });
  $('ieGrid').addEventListener('wheel', function (e) {
    const ic = cur(); if (!ic || !loaded) return;
    const c = cellAt(this, e, ic.size); if (!c) return;
    e.preventDefault();
    const i = c[1] * ic.size + c[0], n = strongest(ic.map, i) || ui.kind, dv = (e.deltaY < 0 ? 1 : -1) * (e.shiftKey ? 1 : 5);
    const v = Math.max(0, Math.min(100, ic.map.k[n][i] + dv));
    if (v === ic.map.k[n][i]) return;
    // the wheel on one pixel is one undo step while it keeps turning
    if (!wheelStep || wheelStep.i !== i || wheelStep.ic !== ic || Date.now() - wheelStep.t > 800) push(ic);
    wheelStep = { i: i, ic: ic, t: Date.now() };
    setPx(ic.map, i, n, v); hoverI = i;
    changed(); afterEdit(ic);
    $('ieHover').textContent = hoverText(ic.map, i);
  }, { passive: false });
  $('ieGrid').addEventListener('mouseleave', function () { if (!drag) { hoverI = -1; $('ieHover').textContent = ''; renderGrids(); } });
  const cmpMap = function () { const ic = cur(); if (!ic) return null; const c = ui.cmp; return c === 'v100' ? ic.vec100 : c === '125' || c === '150' ? (ic.vec && ic.vec[+c / 100]) || null : (ic.src && ic.src[c]) || null; };

  // ---------- buttons and keys ----------
  $('ieGroups').addEventListener('click', function (e) { const b = e.target.closest('button'); if (b && !b.disabled) setGroup(b.dataset.v); });
  $('ieStrip').addEventListener('click', function (e) { const b = e.target.closest('.ieCell'); if (b) select(b.dataset.k); });
  $('iePrev').onclick = function () { step(-1); }; $('ieNext').onclick = function () { step(1); };
  $('ieKinds').addEventListener('click', function (e) { const b = e.target.closest('button'); if (b) { ui.kind = b.dataset.v; renderTools(); saveLocal(); } });
  $('ieStrength').addEventListener('click', function (e) { const b = e.target.closest('button'); if (b) { ui.strength = +b.dataset.v; renderTools(); saveLocal(); } });
  $('ieLine').onclick = function () { ui.strength = 85; renderTools(); saveLocal(); };
  $('ieExact').addEventListener('change', function () { const v = Math.round(+this.value); if (v >= 0 && v <= 100) ui.strength = v; renderTools(); saveLocal(); });
  $('ieExact').addEventListener('keydown', function (e) { if (e.key === 'Enter') { this.blur(); } e.stopPropagation(); });
  $('ieSymX').onclick = function () { ui.symX = !ui.symX; renderTools(); saveLocal(); };
  $('ieSymY').onclick = function () { ui.symY = !ui.symY; renderTools(); saveLocal(); };
  $('ieMarks').onclick = function () { ui.marks = !ui.marks; renderTools(); renderGrids(); saveLocal(); };
  $('ieNums').onclick = function () { ui.nums = !ui.nums; renderTools(); renderGrids(); saveLocal(); };
  const withIcon = function (fn) { return function () { const ic = cur(); if (ic && loaded) fn(ic); }; };
  $('ieMoveL').onclick = withIcon(function (ic) { move(ic, -1, 0); }); $('ieMoveR').onclick = withIcon(function (ic) { move(ic, 1, 0); });
  $('ieMoveU').onclick = withIcon(function (ic) { move(ic, 0, -1); }); $('ieMoveD').onclick = withIcon(function (ic) { move(ic, 0, 1); });
  $('ieFlipX').onclick = withIcon(function (ic) { flip(ic, true); }); $('ieFlipY').onclick = withIcon(function (ic) { flip(ic, false); });
  $('ieDarker').onclick = withIcon(function (ic) { shade(ic, 5); }); $('ieLighter').onclick = withIcon(function (ic) { shade(ic, -5); });
  $('ieUndo').onclick = withIcon(undo); $('ieRedo').onclick = withIcon(redo);
  $('ieStarts').addEventListener('click', function (e) { const b = e.target.closest('button'), ic = cur(); if (b && ic) startFrom(ic, b.dataset.v); });
  $('ieReset').onclick = withIcon(function (ic) { push(ic); ic.map = copy(ic.start); ic.from = ic.kind === 'test' ? 'Set ' + ic.set + ', the other version' : ic.kind === 'own' ? 'empty' : 'the app'; changed(); afterEdit(ic); });
  $('ieCmp').addEventListener('click', function (e) { const b = e.target.closest('button'); if (b && !b.disabled) { ui.cmp = b.dataset.v; cmpHover = -1; renderCmpBar(); renderGrids(); renderRef(); saveLocal(); } });
  $('ieTheme').addEventListener('click', function (e) {
    const b = e.target.closest('button'); if (!b) return;
    document.documentElement.dataset.theme = b.dataset.v;
    try { localStorage.setItem(STORE + '.theme', b.dataset.v); } catch (x) { /* no storage */ }
    renderSaved(); renderGrids();
  });
  // a second click within a few seconds confirms (no extra window): Open over unsaved changes, Delete
  let armed = null;
  function arm(btn, text, fn) {
    if (armed && armed.btn === btn && Date.now() - armed.t < 6000) { disarm(); fn(); return; }
    disarm(); armed = { btn: btn, t: Date.now() }; btn.classList.add('armed'); note(text);
    armed.timer = setTimeout(disarm, 6000);
  }
  function disarm() { if (!armed) return; armed.btn.classList.remove('armed'); clearTimeout(armed.timer); armed = null; note(''); }
  $('ieDelete').onclick = withIcon(function (ic) {
    if (ic.kind !== 'own') return;
    arm($('ieDelete'), 'Click Delete again to delete your icon "' + ic.name + '".', function () {
      ICONS.splice(ICONS.indexOf(ic), 1); delete BY[ic.key];
      changed(); const list = inGroup('own'); renderGroups(); renderStrip();
      if (list.length) select(list[0].key); else setGroup('toolbar');
    });
  });
  window.addEventListener('keydown', function (e) {
    if (e.target.closest && e.target.closest('input, dialog')) return;
    const ic = cur(), k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'y')) { e.preventDefault(); if (ic) { if (k === 'y' || e.shiftKey) redo(ic); else undo(ic); } return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'PageDown') { e.preventDefault(); step(1); return; }
    if (e.key === 'PageUp') { e.preventDefault(); step(-1); return; }
    const mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (mv && ic && loaded) { e.preventDefault(); move(ic, mv[0], mv[1]); }
  });
  window.addEventListener('resize', function () { renderGrids(); });

  // ---------- New icon, Rename ----------
  const SIZES = [13, 16, 20, 22];
  let newSize = 20, renaming = null;
  function openNew(rename) {
    renaming = rename || null;
    $('ieNewHead').textContent = rename ? 'Rename your icon' : 'New icon';
    $('ieNewOk').textContent = rename ? 'Rename' : 'Create';
    $('ieNewSizeRow').hidden = !!rename;
    $('ieNewName').value = rename ? rename.name : '';
    $('ieNewSize').innerHTML = SIZES.map(function (s) { return '<button type="button" data-v="' + s + '"' + (s === newSize ? ' class="active"' : '') + '>' + s + ' px</button>'; }).join('');
    $('ieNewDlg').showModal(); $('ieNewName').focus();
  }
  $('ieNewSize').addEventListener('click', function (e) { const b = e.target.closest('button'); if (b) { newSize = +b.dataset.v; $('ieNewSize').querySelectorAll('button').forEach(function (x) { x.classList.toggle('active', +x.dataset.v === newSize); }); } });
  $('ieNewBtn').onclick = function () { if (loaded) openNew(null); };
  $('ieRename').onclick = withIcon(function (ic) { if (ic.kind === 'own') openNew(ic); });
  $('ieNewDlg').addEventListener('close', function () {
    if ($('ieNewDlg').returnValue !== 'ok') return;
    const name = $('ieNewName').value.trim() || 'My icon';
    if (renaming) { renaming.name = name; changed(); renderStrip(); renderTools(); return; }
    const ic = addOwn(name, newSize);
    changed(); ui.group = 'own'; renderGroups(); renderStrip(); select(ic.key);
  });

  // ---------- the file ----------
  function verdictOf(ic) { const c = compare(ic); return ic.kind === 'own' ? 'a new icon: no drawing yet, the drawing for 125 / 150 % must be made' : c.verdict; }
  function fileText() {
    const rows = function (r) { return '[' + r.map(function (x) { return '[' + x.join(',') + ']'; }).join(',\n          ') + ']'; };
    const one = function (ic) {
      const m = toRows(ic.map), maps = [];
      KINDS.forEach(function (n) { if (m[n]) maps.push('        ' + JSON.stringify(n) + ': ' + (m[n].length ? rows(m[n]) : '[]')); });
      const p = placeIn(ic, ic.groups[0]);
      return '    {\n' +
        '      "key": ' + JSON.stringify(ic.key) + ',\n' +
        (ic.aliases && ic.aliases.length ? '      "otherKeys": ' + JSON.stringify(ic.aliases) + ',\n' : '') +
        '      "name": ' + JSON.stringify(ic.name) + ',\n' +
        '      "group": ' + JSON.stringify(GROUP_NAME[ic.groups[0]] || '') + ',\n' +
        '      "size": ' + ic.size + ',\n' +
        '      "shownAt": ' + JSON.stringify(ic.kind === 'app' ? Array.from(new Set(ic.shown.map(function (s) { return s.size; }))) : [p ? p.size : ic.size]) + ',\n' +
        '      "own": ' + (ic.kind === 'own') + ',\n' +
        '      "from": ' + JSON.stringify(ic.from) + ',\n' +
        '      "edited": ' + edited(ic) + ',\n' +
        '      "verdict": ' + JSON.stringify(verdictOf(ic)) + ',\n' +
        '      "maps": {\n        "100": {\n        "size": ' + ic.size + (maps.length ? ',\n' + maps.map(function (s) { return '  ' + s.replace(/\n {10}/g, '\n            '); }).join(',\n') : '') + '\n        }\n      },\n' +
        '      "dark": null\n' +
        '    }';
    };
    return '{\n' +
      '  "format": ' + JSON.stringify(FORMAT) + ',\n' +
      '  "version": ' + VERSION + ',\n' +
      '  "saved": ' + JSON.stringify(new Date().toISOString()) + ',\n' +
      '  "about": "The icons of the Drafting Tool as pixel maps at Windows 100 %, from the icon editor (tools/icon-editor). Per icon: maps[\\"100\\"] has one row of whole numbers 0 to 100 per pixel row and colour kind: how much of that colour is seen over the surface behind the icon (100 = the full colour, a straight line of the app is 85). Kinds: ink = the icon colour, tone = the grey inside (itone), fill = the white inside (ifill), pink, red, green. edited false: the pixels are what the app draws now. dark: a separate map for dark mode (none yet); maps may later also hold 125 and 150.",\n' +
      '  "appIcons": ' + JSON.stringify(A.made || '') + ',\n' +
      '  "scalings": ["100"],\n' +
      '  "icons": [\n' + ICONS.filter(function (ic) { return ic.map; }).map(one).join(',\n') + '\n  ]\n}\n';
  }
  async function saveFile() {
    const text = fileText();
    try {
      if (window.showSaveFilePicker) {
        const h = await window.showSaveFilePicker({ suggestedName: FILE, id: 'drafting-tool-icons', types: [{ description: 'Icon file', accept: { 'application/json': ['.json'] } }] });
        const w = await h.createWritable(); await w.write(text); await w.close();
      } else {
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = FILE; a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
      }
    } catch (e) { if (e && e.name === 'AbortError') return; note('Could not save the file: ' + (e && e.message || e)); return; }
    dirty = false; saveLocal(); renderSaved(); note('Saved: ' + FILE + '. This is the file to hand back.'); setTimeout(function () { note(''); }, 4000);
  }
  function openText(text) {
    let o;
    try { o = JSON.parse(text); } catch (e) { note('This is not an icon file (it cannot be read).'); return false; }
    if (!o || o.format !== FORMAT) { note('This is not an icon file of the icon editor.'); return false; }
    if (!(o.version <= VERSION)) { note('This icon file was made by a newer icon editor (version ' + o.version + '; this one reads version ' + VERSION + '). Ask for the newer editor; nothing was opened.'); return false; }
    // replaces everything: his own icons, and every icon's pixels (an icon the file does not have: what the app draws)
    ICONS.slice().forEach(function (ic) { if (ic.kind === 'own') { ICONS.splice(ICONS.indexOf(ic), 1); delete BY[ic.key]; } else { ic.map = copy(ic.start); ic.from = ic.kind === 'test' ? 'Set ' + ic.set + ', the other version' : 'the app'; ic.undo = []; ic.redo = []; } });
    let n = 0, skipped = [];
    (o.icons || []).forEach(function (f) {
      try {
        const m = fromRows(f.maps && f.maps['100'] || {});
        if (f.own) { const ic = addOwn(f.name, m.size, f.key); ic.map = m; ic.from = f.from || 'empty'; n++; return; }
        const ic = BY[f.key];
        if (!ic) { skipped.push(f.key); return; }
        if (m.size !== ic.size) { skipped.push(f.key); return; }
        if (f.edited) { ic.map = m; ic.from = f.from || ic.from; n++; }
      } catch (e) { skipped.push(f.key); }
    });
    dirty = false; saveLocal(); renderAll();
    note('Opened: ' + n + ' changed or own icons.' + (skipped.length ? ' Not found in this editor: ' + skipped.join(', ') + '.' : ''));
    return true;
  }
  $('ieSave').onclick = function () { if (loaded) saveFile(); };
  $('ieOpen').onclick = function () {
    if (!loaded) return;
    const go = async function () {
      if (window.showOpenFilePicker) {
        try { const hs = await window.showOpenFilePicker({ id: 'drafting-tool-icons', types: [{ description: 'Icon file', accept: { 'application/json': ['.json'] } }] }); openText(await (await hs[0].getFile()).text()); }
        catch (e) { if (!e || e.name !== 'AbortError') note('Could not open the file: ' + (e && e.message || e)); }
      } else $('ieOpenFile').click();
    };
    if (dirty) arm($('ieOpen'), 'There are changes not yet saved to a file. Click Open file again to open anyway (they are replaced), or Save file first.', go);
    else go();
  };
  $('ieOpenFile').addEventListener('change', async function () { const f = this.files[0]; this.value = ''; if (f) openText(await f.text()); });

  // ---------- start ----------
  async function start() {
    readTokens();
    if (!A.icons.length) { $('ieTitle').textContent = 'The icon list app-icons.js is missing.'; return; }
    let n = 0;
    for (const ic of ICONS) {
      const mk = markupOf(ic, 1);
      if (!mk) continue;
      const S = svgSize(mk);
      ic.vec100 = crop(await mapOf(mk, S), ic.grid || S);
      ic.size = ic.vec100.size; ic.start = copy(ic.vec100); ic.map = copy(ic.vec100);
      if (++n % 20 === 0) $('ieTitle').textContent = 'Reading the icons... ' + n + ' of ' + ICONS.length;
    }
    loadLocal();
    loaded = true;
    // the app's drawings changed since app-icons.js was made? (the icon rule's drawings and the tables, at 100 %)
    const U = (window.DT || {}).uiShared || {}, stale = [];
    if (U.pxSvg) ICONS.forEach(function (ic) {
      if (ic.kind !== 'app') return;
      const p = ic.shown[0], now = ic.px && U.pxKit.list()[ic.px] ? U.pxSvg(ic.px, p.size, 1) : null;
      const t = document.createElement('div'); t.innerHTML = A.svg[p.m]['1'];
      const was = t.firstChild && t.firstChild.innerHTML;
      if (now != null) { t.innerHTML = now; if (t.firstChild.innerHTML !== was) stale.push(ic.key); }
    });
    if (stale.length) note('The app\'s icons changed since the editor\'s list was made (' + stale.join(', ') + '): ask for the list to be made again (node tools/icon-editor/collect.js).');
    if ((window.devicePixelRatio || 1) !== 1) note('This screen is not at 100 % (' + Math.round((window.devicePixelRatio || 1) * 100) + ' %): the true-size pictures are not true. Set Windows to 100 % and the browser zoom to 100 % (Ctrl + 0) to judge the pixels.');
    if (!BY[ui.key]) ui.key = (inGroup(ui.group)[0] || ICONS[0]).key;
    if (!BY[ui.key].groups.includes(ui.group)) ui.group = BY[ui.key].groups[0];
    renderAll();
    await select(ui.key);
    window.IE_READY = true;
  }
  // for the test scripts (round folder): maps, the file, the renderer's input
  window.IE = { BY: BY, ICONS: ICONS, toRows: toRows, fromRows: fromRows, mapOf: mapOf, crop: crop, fileText: fileText, openText: openText, same: same, select: select, ui: ui, markupOf: markupOf, svgSize: svgSize };
  matchMedia('(resolution: ' + (window.devicePixelRatio || 1) + 'dppx)').addEventListener('change', function () { location.reload(); });
  start().catch(function (e) { $('ieTitle').textContent = 'The editor could not start: ' + (e && e.message || e); throw e; });
})();
