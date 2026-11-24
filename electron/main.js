'use strict';
// The desktop app (docs/code.md, "The desktop app"): one window around the same index.html the browser opens by
// double-click. Nothing of the web app changes; the page sees window.dtNative (preload.js), absent in the browser.
const { app, BrowserWindow, Menu, dialog, ipcMain, nativeTheme, screen, shell } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');

// The test app (docs/testing.md, "The test app"): the app started from the project folder (not installed, electron.exe
// with the electron folder) is "Drafting Tool (test)": its own data folder (settings, recent and reopened drawings,
// crash backup), so its own one-app-at-a-time lock beside the installed app, "(test)" in the title, its own taskbar
// button, and no update check (no update key in the project folder). Set before anything reads the data folder.
const TEST = !app.isPackaged;
const NAME = TEST ? 'Drafting Tool (test)' : 'Drafting Tool';
if (TEST) {
  app.setPath('userData', app.commandLine.getSwitchValue('user-data-dir') || path.join(app.getPath('appData'), NAME));
  app.setAppUserModelId('com.davidgrbic.draftingtool.test');
}
const updater = require('./updater');
const prefs = require('./prefs');
const files = require('./files');
const greenshot = require('./greenshot');

// Settings window, Advanced: "Hardware acceleration" off (prefs.js) is decided here, before Electron is ready; it applies
// from the next start. GPU: whether this run uses it (the switch may already say otherwise until the restart).
const GPU = prefs.get().hardwareAcceleration;
if (!GPU) app.disableHardwareAcceleration();

// Which tool files run (updater.js): the newest unpacked update package that works, else the copy inside the app
// (package.json, "extraResources"; unpackaged: the project folder). Each is tried in turn: a page that does not load, has
// an uncaught error or does not report ready (preload.js, dtNative.ready) within READY_MS is not used again.
let tools = [], tool = null, readyTimer = 0, restarting = false;
const indexOf = function (t) { return path.join(t.dir, 'index.html'); };
let win = null;

// one app at a time: starting it again brings the open window to the front (its tabs hold every drawing); a file it was
// started with (a double-clicked .dtool, a Greenshot screenshot) goes to the open window (files.js), each in a new tab
if (!app.requestSingleInstanceLock({ files: files.fromArgs(process.argv, process.cwd()) })) {
  app.quit();
} else {
  files.hand(files.fromArgs(process.argv, process.cwd()));
  app.on('second-instance', function (e, argv, cwd, data) {
    const list = data && Array.isArray(data.files) ? files.fromArgs([''].concat(data.files), cwd) : files.fromArgs(argv, cwd);
    files.hand(list);
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
  });
  app.whenReady().then(start);
  app.on('window-all-closed', function () {
    if (restarting) app.relaunch(); // "Restart now" for new tool files
    app.quit();
  });
}

function start() {
  Menu.setApplicationMenu(null); // no menu bar (Alt stays the tool's own key)
  const ws = prefs.get().window, place = ws ? onScreen(ws) : {};
  win = new BrowserWindow({
    width: 1400, height: 900, minWidth: 800, minHeight: 500,
    show: false,
    title: NAME,
    // no Windows title bar (round 111): Windows' own minimise, maximise and close buttons sit at the right end of the
    // page's tab row, as high as it; the page marks where the window is grabbed (css/bars.css, -webkit-app-region)
    titleBarStyle: 'hidden',
    titleBarOverlay: frameColours(nativeTheme.shouldUseDarkColors ? FRAME.dark : FRAME.light),
    icon: path.join(updater.BUNDLED, 'electron', 'drafting-tool.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });
  if (place.width) win.setBounds(place);
  if (!ws || ws.maximized || !place.width) win.maximize(); // the first start: maximised, as before
  win.once('ready-to-show', function () { win.show(); });
  // the window's place, size and maximised state for the next start. At 125 % Windows gives the place back a pixel or two
  // off, so a place within 4 px of the one it started with stays as it was (else it would creep at every start).
  win.on('close', function () {
    if (win.isDestroyed()) return;
    const b = win.getNormalBounds(), was = prefs.get().window;
    const same = was && ['x', 'y', 'width', 'height'].every(function (k) { return Math.abs(was[k] - b[k]) <= 4; });
    prefs.set({ window: Object.assign({}, same ? was : b, { maximized: win.isMaximized() }) });
  });

  // the page's own title ("Untitled – Drafting Tool") with the version of the tool files after it
  win.on('page-title-updated', function (e, title) {
    e.preventDefault();
    win.setTitle(title + ' ' + (tool ? tool.version : app.getVersion()) + (TEST ? ' (test)' : ''));
  });

  // unsaved drawings: the page asks to stay (beforeunload); Electron shows no question of its own, so this does
  win.webContents.on('will-prevent-unload', function (e) {
    const r = dialog.showMessageBoxSync(win, {
      type: 'question', title: 'Drafting Tool', noLink: true,
      message: 'Close the Drafting Tool?', detail: 'Changes you made may not be saved.',
      buttons: ['Close', 'Cancel'], defaultId: 1, cancelId: 1,
    });
    if (r === 0) e.preventDefault(); // preventing the prevention closes the window
    else restarting = false; // Cancel also cancels "Restart now"
  });

  // Save / Open into a folder Chromium keeps closed (AppData, Program Files, Windows ...): Edge says "contains system
  // files" and lets the user choose again; Electron would wait silently, so this says it and opens the dialog again
  win.webContents.session.on('file-system-access-restricted', function (e, details, callback) {
    dialog.showMessageBox(win, {
      type: 'warning', title: 'Drafting Tool', noLink: true,
      message: 'This folder cannot be used.', detail: 'It contains system files. Please choose another folder.',
      buttons: ['Choose another folder', 'Cancel'], defaultId: 0, cancelId: 1,
    }).then(function (r) { callback(r.response === 0 ? 'tryAgain' : 'deny'); });
  });

  // links to the web open in the normal browser; the window itself never leaves the tool. The one window the page may
  // open: the presentation window (round 136, js/present.js), an empty page the tool draws into
  let presentMax = false;
  win.webContents.setWindowOpenHandler(function (d) {
    if (d.frameName === 'dt-present' && d.url === 'about:blank') {
      const o = presentOptions();
      presentMax = o.max;
      delete o.max;
      return { action: 'allow', overrideBrowserWindowOptions: o };
    }
    if (/^https?:/i.test(d.url)) shell.openExternal(d.url);
    return { action: 'deny' };
  });
  win.webContents.on('did-create-window', function (child) {
    presentWin = child;
    child.on('closed', function () { if (presentWin === child) presentWin = null; });
    child.setMenu(null);
    if (presentMax) child.maximize();
    child.webContents.setWindowOpenHandler(function () { return { action: 'deny' }; });
    child.webContents.on('will-navigate', function (e) { e.preventDefault(); });
  });
  win.webContents.on('will-navigate', function (e, url) {
    if (tool && url.split(/[?#]/)[0] === pathToFileURL(indexOf(tool)).href) return; // a reload of the tool itself
    e.preventDefault();
    if (/^https?:/i.test(url)) shell.openExternal(url);
  });

  // the start check of the tool files (above); only what comes from the files being tried counts (a page being replaced
  // still sends its own errors for a moment)
  const wc = win.webContents;
  wc.on('did-fail-load', function (e, code, desc, url, mainFrame) {
    if (mainFrame && code !== -3 && mine(url)) fail('the page did not load (' + desc + ')'); // -3: replaced, not failed
  });
  wc.on('render-process-gone', function (e, d) { fail('the page stopped (' + d.reason + ')'); });
  wc.on('console-message', function (e, level, message, line, source) {
    const lv = typeof level === 'number' ? level : e.level, msg = String(typeof message === 'string' ? message : e.message);
    if ((lv === 3 || lv === 'error') && /^Uncaught/.test(msg) && mine(typeof source === 'string' ? source : e.sourceId)) fail(msg.slice(0, 300));
  });

  win.on('closed', function () {
    win = null;
    BrowserWindow.getAllWindows().forEach(function (w) { if (!w.isDestroyed()) w.close(); }); // the presentation window ends with it
  });
  tools = updater.candidates();
  load(0);
}

// an address inside the tool files being tried
function mine(url) {
  return !!tool && String(url || '').toLowerCase().indexOf(pathToFileURL(tool.dir).href.toLowerCase() + '/') === 0;
}
function load(i) {
  tool = tools[i];
  tool.ok = false;
  updater.trying(tool);
  clearTimeout(readyTimer);
  readyTimer = setTimeout(function () { fail('no ready within ' + updater.READY_MS / 1000 + ' s'); }, updater.READY_MS);
  win.setTitle(NAME.replace(' (test)', '') + ' ' + tool.version + (TEST ? ' (test)' : ''));
  win.loadFile(indexOf(tool));
}
function fail(why) {
  if (!tool || tool.ok || !win) return;
  clearTimeout(readyTimer);
  updater.failed(tool, why);
  if (tool.bundled) { tool.ok = true; afterStart(); return; } // the last fallback stays, whatever it does
  load(tools.indexOf(tool) + 1);
}
function afterStart() {
  if (TEST && !process.env.DT_UPDATE_API) return; // the test app never looks for updates
  updater.start(function () { return win; }, function () { restarting = true; if (win) win.close(); });
}
// the page is up (preload.js); also the version the page and the title show
ipcMain.on('dt-ready', function (e) {
  if (!win || e.sender !== win.webContents || !tool || tool.ok || !e.senderFrame || !mine(e.senderFrame.url)) return;
  tool.ok = true;
  clearTimeout(readyTimer);
  updater.ready(tool);
  afterStart();
});
ipcMain.on('dt-info', function (e) {
  e.returnValue = { version: tool ? tool.version : app.getVersion(), reopen: prefs.get().reopen, test: TEST };
});
// The presentation window (round 136, his wish: "a top bar with the windows window controls so I can move it wherever I
// want"): a normal window without a Windows title bar; the page draws a slim bar (PRESENT_BAR px: the drawing's name, the
// place to grab it) and Windows' own buttons sit at its right end in the main window's colours. Where it opens: maximised
// on another screen than the main window's when there are two or more (there the audience sees it while the drawing goes
// on in the main window), else 80 % of the main window's screen, in the middle. No title of the program (the page names it
// after the drawing). It keeps drawing while covered (backgroundThrottling off), so a meeting that shares it sees changes.
const PRESENT_BAR = 32;
let presentWin = null;
// the button again (js/present.js): the open presentation window to the front (minimised: restored)
ipcMain.on('dt-present-front', function (e) {
  if (!fromTool(e) || !presentWin || presentWin.isDestroyed()) return;
  if (presentWin.isMinimized()) presentWin.restore();
  presentWin.show();
  presentWin.focus();
});
function presentOptions() {
  const all = screen.getAllDisplays(), here = win ? screen.getDisplayMatching(win.getBounds()) : screen.getPrimaryDisplay();
  const other = all.filter(function (x) { return x.id !== here.id; })[0], a = (other || here).workArea;
  const w = other ? a.width : Math.round(a.width * 0.8), h = other ? a.height : Math.round(a.height * 0.8);
  return {
    x: a.x + Math.round((a.width - w) / 2), y: a.y + Math.round((a.height - h) / 2), width: w, height: h, max: !!other,
    minWidth: 320, minHeight: 200, autoHideMenuBar: true, titleBarStyle: 'hidden',
    titleBarOverlay: Object.assign({}, frameNow || (nativeTheme.shouldUseDarkColors ? FRAME.dark : FRAME.light), { height: PRESENT_BAR }),
    backgroundColor: '#ffffff', title: ' ', icon: path.join(updater.BUNDLED, 'electron', 'drafting-tool.ico'),
    webPreferences: { backgroundThrottling: false },
  };
}
// a window place from the last start, on the screen it was on if that is still there (else none: maximised), no larger
// than that screen's free area and inside it
function onScreen(b) {
  const d = screen.getAllDisplays().filter(function (x) {
    const a = x.workArea, w = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
    return w >= 200 && b.y >= a.y - 8 && b.y + 32 <= a.y + a.height;
  })[0];
  if (!d) return {};
  const a = d.workArea, width = Math.min(b.width, a.width), height = Math.min(b.height, a.height);
  return { x: Math.max(a.x, Math.min(b.x, a.x + a.width - width)), y: Math.max(a.y, Math.min(b.y, a.y + a.height - height)), width: width, height: height };
}

// ---------- the Settings window (js/settings.js through preload.js) ----------
// only the tool's own page may ask (the window's page, from the tool files in use)
const fromTool = function (e) { return !!win && e.sender === win.webContents && !!e.senderFrame && mine(e.senderFrame.url); };
const SWITCHES = ['autoCheck', 'hardwareAcceleration', 'reopen']; // the switches the Settings window may change
const switches = function (p) { return { autoCheck: p.autoCheck, hardwareAcceleration: p.hardwareAcceleration, reopen: p.reopen, gpuNow: GPU }; };
ipcMain.handle('dt-settings-get', function (e) {
  if (!fromTool(e)) return null;
  return Object.assign(switches(prefs.get()), { update: updater.state(), recent: prefs.get().recent.length });
});
ipcMain.handle('dt-settings-set', function (e, patch) {
  if (!fromTool(e) || !patch || typeof patch !== 'object') return null;
  const p = {};
  SWITCHES.forEach(function (k) { if (k in patch) p[k] = !!patch[k]; });
  return switches(prefs.set(p));
});
// Settings, Files: Add to Greenshot (greenshot.js); the answer is the sentence shown under the button
ipcMain.handle('dt-greenshot-add', function (e) { return fromTool(e) ? greenshot.add(win, NAME) : null; });
// Open, Save, the recent drawings and the files Windows hands over (files.js); a file handed over while the page runs
// is announced, the page then takes it
files.register(ipcMain, fromTool, function () { return win; }, function () {
  if (win && !win.isDestroyed() && tool && tool.ok) win.webContents.send('dt-files');
});
ipcMain.handle('dt-update-check', function (e) {
  if (!fromTool(e)) return null;
  return updater.check().then(function () { return updater.state(); });
});
ipcMain.on('dt-update-apply', function (e) { if (fromTool(e)) updater.apply(); });
// the window's own frame in the page's light or dark mode ('system' follows Windows again), and the window buttons in the
// tab row in the row's colours, sent by the page whenever its theme changes (js/settings.js, showTheme)
ipcMain.on('dt-theme', function (e, t, c) {
  if (!fromTool(e)) return;
  if (t === 'light' || t === 'dark' || t === 'system') nativeTheme.themeSource = t;
  const HEX = /^#[0-9a-f]{6}$/i;
  if (!c || !HEX.test(c.color) || !HEX.test(c.symbolColor)) return;
  frameNow = { color: c.color, symbolColor: c.symbolColor };
  if (win && !win.isDestroyed()) win.setTitleBarOverlay(frameColours(c));
  BrowserWindow.getAllWindows().forEach(function (w) { // the presentation window's buttons too (round 136)
    if (w !== win && !w.isDestroyed()) w.setTitleBarOverlay(Object.assign({}, frameNow, { height: PRESENT_BAR }));
  });
});
// The window buttons until the page has sent its colours (the tab row's --app and --text in css/style.css), and their
// height: the tab row's (css/bars.css, #tabbar)
const FRAME = { light: { color: '#ebebeb', symbolColor: '#1e1e1e' }, dark: { color: '#1e1e1e', symbolColor: '#f2f2f2' } };
let frameNow = null; // the colours the page sent last (none yet: Windows' light or dark)
function frameColours(c) { return { color: c.color, symbolColor: c.symbolColor, height: 40 }; }
updater.onChange(function () {
  if (win && !win.isDestroyed() && tool && tool.ok) win.webContents.send('dt-update', updater.state());
});
