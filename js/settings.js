'use strict';
/*
 * settings.js - the Settings window: the gear button at the right of the top bar, or Ctrl+comma; Esc, Close and a click
 * outside close it. Categories on the left, the chosen one's rows on the right (docs/features/ui-bars-keys.md, "Settings").
 *
 * - General: Theme, a switch Light | Dark | System (dt.theme: 'light', 'dark', 'system'; none = System, as before). System
 *   follows Windows live; every window of the tool follows a change made in another one (storage event). Only the
 *   interface changes: the drawing, plans, exports and the palettes stay on white paper. index.html sets the mode before
 *   the page is first drawn.
 * Edge shows exactly what the app shows (his wish); what only the app can do is greyed there, its tip says why.
 * - Files (works in the desktop app): Reopen last drawings (on by default; js/backup.js), Clear recent files (the list
 *   under Open, js/recent.js), Add to Greenshot (electron/greenshot.js; asks before it closes Greenshot); the result of
 *   a click stands in place of the row's note.
 * - Updates (works in the desktop app, window.dtNative): the version running, the state in plain words, Check now, the one
 *   button that does what is needed (Restart now for new tool files, Install and restart for an installer), the automatic
 *   check at start, the time of the last check. A ready update puts a blue dot on the gear and on the word Updates.
 * - Advanced: Hardware acceleration (works in the desktop app; electron/prefs.js, read before the window opens, so after a
 *   restart); Your settings: Export (every dt.* preference of localStorage, and in the app its own switches, into one
 *   file), Import (after a question; replaces them), Reset (after a question; back to how the tool starts on a new PC).
 *   Drawings (their tabs, the crash backup in IndexedDB) are never touched. Works in the browser too, so settings can be
 *   carried from Edge to the app and between PCs.
 * - About: the name, the version running, the copyright.
 */
(function () {
  const DT = window.DT;
  const $ = function (id) { return document.getElementById(id); };
  const dlg = $('dlgSettings');
  if (!dlg) return;
  const svg = DT.uiShared.svg, ICON = DT.uiShared.ICON;
  const esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  // the desktop app's bridge (preload.js); absent in the browser. Tests may put a stand-in here (DT.settings.native).
  let N = window.dtNative && window.dtNative.settings ? window.dtNative : null;

  // ---------- Theme ----------
  const darkOS = window.matchMedia('(prefers-color-scheme: dark)');
  function chosenTheme() {
    try { const t = localStorage.getItem('dt.theme'); return t === 'dark' || t === 'light' ? t : 'system'; } catch (e) { return 'system'; }
  }
  function showTheme() {
    const c = chosenTheme(), t = c === 'system' ? (darkOS.matches ? 'dark' : 'light') : c;
    if (document.documentElement.dataset.theme !== t) DT.motion.pause(function () { document.documentElement.dataset.theme = t; }); // every colour at once
    const css = getComputedStyle(document.documentElement), app = css.getPropertyValue('--app').trim();
    const meta = document.querySelector('meta[name=theme-color]'); // the colour of the window's title bar
    if (meta) meta.content = app;
    // the app's window frame follows, and its window buttons in the tab row take the row's colour (round 111)
    if (N) N.settings.theme(c, { color: app, symbolColor: css.getPropertyValue('--text').trim() });
    pane.querySelectorAll('[data-set=theme] button').forEach(function (b) { b.classList.toggle('active', b.dataset.v === c); });
  }
  function setTheme(c) {
    try { localStorage.setItem('dt.theme', c); } catch (e) { /* storage not available: this window only */ }
    showTheme();
  }
  darkOS.addEventListener('change', showTheme);
  window.addEventListener('storage', function (e) { if (e.key === 'dt.theme' || e.key === null) showTheme(); });

  // ---------- the window ----------
  const cats = $('setCats'), pane = $('setPane');
  const CATS = [
    { id: 'general', name: 'General' },
    { id: 'files', name: 'Files' },
    { id: 'updates', name: 'Updates' },
    { id: 'advanced', name: 'Advanced' },
    { id: 'about', name: 'About' },
  ];
  let cat = 'general';
  let app = null; // the app's own settings: { autoCheck, hardwareAcceleration, gpuNow }
  let upd = null; // the update state (updater.js state())
  let msg = ''; // the line under Export / Import / Reset
  let fmsg = { recent: '', gs: '' }; // Files: the result of Clear recent files and Add to Greenshot
  const REOPEN = 'At the start, the drawings that were open when the app closed. Unsaved ones come from the crash backup.';
  const RECENT = 'The last 10 drawings, shown when the mouse rests on Open.';
  const GS = 'Greenshot can then send a screenshot here: it opens as a new drawing.';

  // cls 'off': greyed, with tip the reason (in the browser the rows that only the desktop app can do; greyed, not hidden)
  function row(label, note, ctl, cls, tip) {
    return '<div class="sRow' + (cls ? ' ' + cls : '') + '"' + (tip ? ' title="' + tip + '"' : '') + '><div class="sLbl"><div>' + label + '</div>' + (note ? '<div class="sNote">' + note + '</div>' : '') + '</div>' +
      '<div class="sCtl">' + ctl + '</div></div>';
  }
  function seg(key, opts, val, off) {
    return '<div class="seg" data-set="' + key + '">' + opts.map(function (o) {
      return '<button type="button" data-v="' + o[0] + '"' + (o[0] === val ? ' class="active"' : '') + (off ? ' disabled' : '') + '>' + o[1] + '</button>';
    }).join('') + '</div>';
  }
  const ONOFF = [['off', 'Off'], ['on', 'On']];

  // the update state in plain words, and what the one button does
  function updWords(u) {
    if (!u) return { text: '…' };
    if (!u.enabled) return { text: 'Not set up in this copy' };
    const a = u.app || {}, t = u.tool || {};
    if (a.status === 'ready') return { text: 'Version ' + a.version + ' is ready', apply: 'Install and restart', ready: true };
    if (t.status === 'ready') return { text: 'Version ' + t.version + ' is ready', apply: 'Restart now', ready: true };
    if (a.status === 'downloading') return { text: 'Downloading version ' + a.version + '…', busy: true };
    if (t.status === 'downloading') return { text: 'Downloading version ' + t.version + '…', busy: true };
    if (u.checking || a.status === 'checking' || t.status === 'checking') return { text: 'Checking…', busy: true };
    if (a.status === 'error' || t.status === 'error') return { text: 'Could not check for updates', err: true };
    if (a.status === 'none' || t.status === 'none') return { text: 'Up to date' };
    return { text: u.lastCheck ? 'Not checked since the start' : 'Not checked yet' };
  }
  function when(ms) {
    if (!ms) return 'Not checked yet';
    const d = new Date(ms), now = new Date(), time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    const day = function (x) { return x.getFullYear() * 400 + x.getMonth() * 32 + x.getDate(); };
    const ago = day(now) - day(new Date(ms)), y = new Date(now); y.setDate(now.getDate() - 1);
    if (ago === 0) return 'Last checked today at ' + time;
    if (day(y) === day(d)) return 'Last checked yesterday at ' + time;
    return 'Last checked on ' + d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) + ' at ' + time;
  }
  const version = function () { return N && N.version ? N.version : ''; };

  function html(id) {
    if (id === 'general') {
      return row('Theme', 'System follows the Windows setting. The drawing always stays on white paper.',
        seg('theme', [['light', 'Light'], ['dark', 'Dark'], ['system', 'System']], chosenTheme()));
    }
    if (id === 'files' && !N) { // the browser: the same rows, greyed
      const why = 'Only in the desktop app: Edge opens and saves through its own windows';
      return row('Reopen last drawings', REOPEN, seg('reopen', ONOFF, 'on', true), 'off', why) +
        row('Recent drawings', RECENT, '<button type="button" disabled>Clear recent files</button>', 'off', why) +
        row('Greenshot', GS, '<button type="button" disabled>Add to Greenshot</button>', 'off', why);
    }
    if (id === 'files') {
      const none = app && !app.recent;
      return row('Reopen last drawings', REOPEN, seg('reopen', ONOFF, app && !app.reopen ? 'off' : 'on')) +
        row('Recent drawings', esc(fmsg.recent || RECENT), '<button type="button" id="setClearRecent"' + (none ? ' disabled title="The list is empty"'
          : ' title="Empties the list under Open; the drawings themselves stay where they are"') + '>Clear recent files</button>') +
        row('Greenshot', '<span' + (fmsg.gs === 'busy' ? '>Working…' : '>' + esc(fmsg.gs || GS)) + '</span>', '<button type="button" id="setGreenshot"' +
          (fmsg.gs === 'busy' ? ' disabled' : '') + ' title="Puts the Drafting Tool into the menu of Greenshot; asks before it closes Greenshot for a moment">Add to Greenshot</button>');
    }
    if (id === 'updates' && !N) { // the browser: the same rows, greyed (Edge gets a new version as a new copy of the tool folder)
      const why = 'Only in the desktop app: in Edge a new version comes as a new copy of the tool folder';
      return row('Version', '', '<span class="sVal">Browser version</span>', 'off', why) +
        row('Status', 'Not checked', '<span class="sVal">Only in the desktop app</span>', 'off', why) +
        row('', '', '<button type="button" disabled>Check now</button><button type="button" class="primary" disabled>Restart now</button>', 'sBtns off', why) +
        row('Check for updates automatically', 'At every start. Off: only Check now looks.', seg('autoCheck', ONOFF, 'on', true), 'off', why);
    }
    if (id === 'updates') {
      const w = updWords(upd), u = upd || {}, shell = u.shell && u.shell !== version() ? 'Program part ' + esc(u.shell) : '';
      const noCheck = !u.enabled ? 'Not available: updates are not set up in this copy' : w.busy ? 'Not now: a check or download is under way' : '';
      return row('Version', shell, '<span class="sVal">' + esc(version()) + '</span>') +
        row('Status', esc(when(u.lastCheck)), '<span class="sVal' + (w.err ? ' sErr' : '') + '" id="setUpState">' + esc(w.text) + '</span>') +
        row('', '', '<button type="button" id="setCheck"' + (noCheck ? ' disabled title="' + noCheck + '"' : ' title="Look for a new version now"') + '>Check now</button>' +
          '<button type="button" id="setApply" class="primary"' + (w.ready ? ' title="' + (w.apply === 'Restart now' ? 'Use the new version now; unsaved drawings are asked about first' : 'Install the new version and start it again; unsaved drawings are asked about first') + '"'
            : ' disabled title="Nothing to install yet: this button works once a new version is ready"') + '>' + (w.apply || 'Restart now') + '</button>', 'sBtns') +
        row('Check for updates automatically', 'At every start. Off: only Check now looks.', seg('autoCheck', ONOFF, app && !app.autoCheck ? 'off' : 'on'));
    }
    if (id === 'advanced') {
      return (N ? row('Hardware acceleration', 'Uses the graphics card. Applies after a restart.', seg('hardwareAcceleration', ONOFF, app && !app.hardwareAcceleration ? 'off' : 'on'))
        : row('Hardware acceleration', 'Uses the graphics card. Applies after a restart.', seg('hardwareAcceleration', ONOFF, 'on', true), 'off',
          'Only in the desktop app: Edge has its own (Edge settings, System and performance, Use graphics acceleration)')) +
        '<div class="sSec">Your settings</div>' +
        row('Export, import or reset', 'Theme, Snap, Axes, the pipe table, recent colours, the colour format and the Auto sizes standard' +
          ' (in the app also updates, hardware acceleration and Reopen last drawings), in one file: for another PC, or from the browser to the app. Drawings are never touched.', '', 'sWide') +
        row('', '<span id="setMsg">' + esc(msg) + '</span>', '<button type="button" id="setExport" title="Save your settings into a file">Export…</button>' +
          '<button type="button" id="setImport" title="Read settings from such a file (asks first)">Import…</button>' +
          '<button type="button" id="setReset" title="Back to how the tool starts on a new PC (asks first)">Reset…</button>', 'sBtns');
    }
    return '<div class="sAbout"><div class="sName">Drafting Tool</div>' +
      '<div>' + (N ? 'Version ' + esc(version()) : 'Browser version (index.html)') + '</div>' +
      '<div class="sNote">© David Grbic, all rights reserved</div></div>';
  }

  // the list of categories (Updates only in the app) and the dot of a ready update
  function showCats() {
    const ready = !!(N && updWords(upd).ready);
    cats.innerHTML = CATS.map(function (c) { // the same in the browser and the app
      return '<button type="button" data-cat="' + c.id + '"' + (c.id === cat ? ' class="active"' : '') + '>' + c.name +
        (c.id === 'updates' ? '<span class="sDot"' + (ready ? '' : ' hidden') + '></span>' : '') + '</button>';
    }).join('');
    $('btnSettings').classList.toggle('upd', ready);
  }
  function render() {
    showCats();
    pane.innerHTML = html(cat); // ui-pixels.js puts its boxes on whole screen pixels by itself (it watches the page)
  }
  // always the same size, 752 x 600 px (css/menus.css, #dlgSettings; round 142), whatever the page: smaller only where the
  // window is smaller (16 px free on each side), in multiples of 4, so its edges stay on whole screen pixels; a page that
  // does not fit then scrolls inside
  const SIZE = [752, 600];
  function fitSize() {
    const fit = function (want, room) { return Math.max(4, Math.min(want, Math.floor((room - 32) / 4) * 4)); };
    dlg.style.width = fit(SIZE[0], innerWidth) + 'px';
    dlg.style.height = fit(SIZE[1], innerHeight) + 'px';
  }

  function open(which) {
    if (dlg.open) return;
    DT.ui.closePops();
    if (which) cat = which;
    else if (N && updWords(upd).ready) cat = 'updates'; // the dot on the gear leads there
    msg = ''; fmsg = { recent: '', gs: '' };
    dlg.showModal();
    fitSize();
    render();
    place();
    refreshApp();
  }
  // the window's corner on a whole screen pixel (as the Keyboard shortcuts window): its width, padding and rows are
  // multiples of 4 CSS px, so the switch tracks land on whole screen pixels at 100 / 125 / 150 %
  function place() {
    if (!dlg.open) return;
    const d = window.devicePixelRatio || 1;
    dlg.style.margin = '';
    const r = dlg.getBoundingClientRect();
    const px = function (v) { return Math.max(0, Math.round(v * d) / d); };
    dlg.style.margin = px((innerHeight - r.height) / 2) + 'px 0 0 ' + px((innerWidth - r.width) / 2) + 'px';
  }
  window.addEventListener('resize', function () { if (dlg.open) fitSize(); place(); });
  window.addEventListener('dt-scale', function () { if (dlg.open) { fitSize(); render(); place(); } });
  // the app's settings and update state, again (the state also comes by itself: onChange)
  function refreshApp() {
    if (!N) return Promise.resolve();
    return N.settings.get().then(function (s) {
      if (!s) return;
      app = s; upd = s.update;
      if (dlg.open) render(); else showCats();
    }).catch(function () { /* the window works without it */ });
  }

  cats.addEventListener('click', function (e) {
    const b = e.target.closest('button[data-cat]');
    if (!b) return;
    cat = b.dataset.cat;
    msg = '';
    render();
  });
  pane.addEventListener('click', function (e) {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const s = b.parentElement && b.parentElement.dataset.set;
    if (s === 'theme') { setTheme(b.dataset.v); return; }
    if (s === 'autoCheck' || s === 'hardwareAcceleration' || s === 'reopen') {
      const patch = {};
      patch[s] = b.dataset.v === 'on';
      b.parentElement.querySelectorAll('button').forEach(function (x) { x.classList.toggle('active', x === b); });
      N.settings.set(patch).then(function (r) { if (r) app = Object.assign(app || {}, r); });
      return;
    }
    if (b.id === 'setCheck') {
      upd = Object.assign({}, upd, { checking: true });
      render();
      N.update.check().then(function (u) { if (u) { upd = u; render(); } });
    } else if (b.id === 'setApply') N.update.apply();
    else if (b.id === 'setClearRecent') {
      N.files.clearRecent().then(function () { app = Object.assign(app || {}, { recent: 0 }); fmsg.recent = 'Cleared. Your drawings stay where they are.'; render(); });
    } else if (b.id === 'setGreenshot') {
      fmsg.gs = 'busy';
      render();
      N.settings.greenshot().then(function (t) { fmsg.gs = String(t || ''); render(); })
        .catch(function () { fmsg.gs = 'Something went wrong. Greenshot was not changed.'; render(); });
    }
    else if (b.id === 'setExport') exportPrefs();
    else if (b.id === 'setImport') { $('fileSettings').value = ''; $('fileSettings').click(); }
    else if (b.id === 'setReset') resetPrefs();
  });
  // a click outside the window closes it (on the dimmed backdrop: the dialog element itself, outside its box)
  dlg.addEventListener('mousedown', function (e) {
    if (e.target !== dlg) return;
    const r = dlg.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close('cancel');
  });

  // ---------- Your settings: export, import, reset ----------
  const KIND = 'drafting-tool-settings';
  function prefKeys() {
    const out = [];
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf('dt.') === 0) out.push(k); } } catch (e) { /* storage not available */ }
    return out;
  }
  function say(t) { msg = t; const m = $('setMsg'); if (m) m.textContent = t; }
  async function exportPrefs() {
    const name = 'Drafting Tool settings.json';
    let handle = null;
    if (window.showSaveFilePicker) { // asked first, while the click still counts
      try {
        handle = await window.showSaveFilePicker({ suggestedName: name, id: 'settings',
          types: [{ description: 'Drafting Tool settings', accept: { 'application/json': ['.json'] } }] });
      } catch (e) { return; } // cancelled
    }
    const data = { kind: KIND, format: 1, saved: new Date().toISOString(), from: N ? 'app ' + version() : 'browser', prefs: {} };
    prefKeys().sort().forEach(function (k) { data.prefs[k] = localStorage.getItem(k); });
    if (N) {
      const s = await N.settings.get().catch(function () { return null; });
      if (s) data.app = { autoCheck: s.autoCheck, hardwareAcceleration: s.hardwareAcceleration, reopen: s.reopen };
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    try {
      if (handle) {
        const w = await handle.createWritable();
        await w.write(blob);
        await w.close();
      } else { // a browser without a save dialog: a normal download
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = name;
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
      }
      say('Saved to ' + (handle ? handle.name : name) + '.');
    } catch (e) { say('Could not save the file.'); }
  }
  // after Import or Reset: everything that holds a preference reads it again
  function applyAll() {
    try { DT.snapOn = localStorage.getItem('dt.snap') !== '0'; DT.axesOn = localStorage.getItem('dt.axes') !== '0'; } catch (e) { /* storage not available */ }
    if (DT.loadPipeTable) DT.loadPipeTable();
    showTheme();
    DT.refresh();
  }
  function replacePrefs(prefs) {
    try {
      prefKeys().forEach(function (k) { localStorage.removeItem(k); });
      Object.keys(prefs || {}).forEach(function (k) {
        if (k.indexOf('dt.') === 0 && typeof prefs[k] === 'string') localStorage.setItem(k, prefs[k]);
      });
    } catch (e) { /* storage not available */ }
  }
  $('fileSettings').addEventListener('change', async function () {
    const f = this.files && this.files[0];
    if (!f) return;
    let data = null;
    try { data = JSON.parse(await f.text()); } catch (e) { /* not JSON */ }
    if (!data || data.kind !== KIND || !data.prefs || typeof data.prefs !== 'object') { say(f.name + ' holds no Drafting Tool settings.'); return; }
    $('setImportName').textContent = f.name;
    const d = new Date(data.saved);
    $('setImportWhen').textContent = isFinite(d) ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'at an unknown time';
    if (await DT.ui.openDialog($('dlgSetImport')) !== 'ok') return;
    replacePrefs(data.prefs);
    if (N && data.app) await N.settings.set({ autoCheck: data.app.autoCheck !== false, hardwareAcceleration: data.app.hardwareAcceleration !== false, reopen: data.app.reopen !== false }).catch(function () {});
    applyAll();
    msg = 'Imported from ' + f.name + '.';
    await refreshApp();
    render();
  });
  async function resetPrefs() {
    if (await DT.ui.openDialog($('dlgSetReset')) !== 'ok') return;
    replacePrefs({});
    if (N) await N.settings.set({ autoCheck: true, hardwareAcceleration: true, reopen: true }).catch(function () {});
    applyAll();
    msg = 'Back to the defaults.';
    await refreshApp();
    render();
  }

  // ---------- start ----------
  $('btnSettings').innerHTML = svg(ICON.gear, 16);
  $('btnSettings').onclick = function () { open(); };
  document.querySelectorAll('#dlgSetImport .nativeOnly, #dlgSetReset .nativeOnly').forEach(function (e) { e.hidden = !N; });
  if (N) N.update.onChange(function (u) { upd = u; if (dlg.open) render(); else showCats(); });
  showTheme();
  refreshApp();

  DT.settings = {
    open: open,
    // for tests: a stand-in for the desktop app's bridge (the pixel test shows Updates and Advanced in the browser)
    native: function (n) { N = n; app = null; upd = null; document.querySelectorAll('#dlgSetImport .nativeOnly, #dlgSetReset .nativeOnly').forEach(function (e) { e.hidden = !N; }); return refreshApp(); },
  };
})();
