'use strict';
// The desktop app (docs/code.md, "The desktop app"): one window around the same index.html the browser opens by
// double-click. Nothing of the web app changes; the page sees window.dtNative (preload.js), absent in the browser.
const { app, BrowserWindow, Menu, dialog, ipcMain, nativeTheme, shell } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');
const updater = require('./updater');
const prefs = require('./prefs');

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

// one app at a time: starting it again brings the open window to the front (its tabs hold every drawing)
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', function () {
    if (!win) return;
    if (win.isMinimized()) win.restore();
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
  win = new BrowserWindow({
    width: 1400, height: 900, minWidth: 800, minHeight: 500,
    show: false,
    title: 'Drafting Tool',
    icon: path.join(updater.BUNDLED, 'windows', 'drafting-tool.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });
  win.maximize();
  win.once('ready-to-show', function () { win.show(); });

  // the page's own title ("Untitled – Drafting Tool") with the version of the tool files after it
  win.on('page-title-updated', function (e, title) {
    e.preventDefault();
    win.setTitle(title + ' ' + (tool ? tool.version : app.getVersion()));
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

  // links to the web open in the normal browser; the window itself never leaves the tool
  win.webContents.setWindowOpenHandler(function (d) {
    if (/^https?:/i.test(d.url)) shell.openExternal(d.url);
    return { action: 'deny' };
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

  win.on('closed', function () { win = null; });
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
  win.setTitle('Drafting Tool ' + tool.version);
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
ipcMain.on('dt-info', function (e) { e.returnValue = { version: tool ? tool.version : app.getVersion() }; });

// ---------- the Settings window (js/settings.js through preload.js) ----------
// only the tool's own page may ask (the window's page, from the tool files in use)
const fromTool = function (e) { return !!win && e.sender === win.webContents && !!e.senderFrame && mine(e.senderFrame.url); };
ipcMain.handle('dt-settings-get', function (e) {
  if (!fromTool(e)) return null;
  const p = prefs.get();
  return { autoCheck: p.autoCheck, hardwareAcceleration: p.hardwareAcceleration, gpuNow: GPU, update: updater.state() };
});
ipcMain.handle('dt-settings-set', function (e, patch) {
  if (!fromTool(e) || !patch || typeof patch !== 'object') return null;
  const p = prefs.set({ autoCheck: 'autoCheck' in patch ? patch.autoCheck : prefs.get().autoCheck,
    hardwareAcceleration: 'hardwareAcceleration' in patch ? patch.hardwareAcceleration : prefs.get().hardwareAcceleration });
  return { autoCheck: p.autoCheck, hardwareAcceleration: p.hardwareAcceleration, gpuNow: GPU };
});
ipcMain.handle('dt-update-check', function (e) {
  if (!fromTool(e)) return null;
  return updater.check().then(function () { return updater.state(); });
});
ipcMain.on('dt-update-apply', function (e) { if (fromTool(e)) updater.apply(); });
// the window's own frame (title bar) in the page's light or dark mode; 'system' follows Windows again
ipcMain.on('dt-theme', function (e, t) {
  if (fromTool(e) && (t === 'light' || t === 'dark' || t === 'system')) nativeTheme.themeSource = t;
});
updater.onChange(function () {
  if (win && !win.isDestroyed() && tool && tool.ok) win.webContents.send('dt-update', updater.state());
});
