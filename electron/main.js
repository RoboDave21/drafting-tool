'use strict';
// The desktop app (docs/code.md, "The desktop app"): one window around the same index.html the browser opens by
// double-click. Nothing of the web app changes; the page sees window.dtNative (preload.js), absent in the browser.
const { app, BrowserWindow, Menu, dialog, shell } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');
const updater = require('./updater');

// packaged: the web files are copied next to the app (package.json, "extraResources"); unpackaged: the project folder
const WEB = app.isPackaged ? path.join(process.resourcesPath, 'web') : path.join(__dirname, '..');
const INDEX = path.join(WEB, 'index.html');
const INDEX_URL = pathToFileURL(INDEX).href;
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
  app.on('window-all-closed', function () { app.quit(); });
}

function start() {
  Menu.setApplicationMenu(null); // no menu bar (Alt stays the tool's own key)
  win = new BrowserWindow({
    width: 1400, height: 900, minWidth: 800, minHeight: 500,
    show: false,
    title: 'Drafting Tool ' + app.getVersion(),
    icon: path.join(WEB, 'windows', 'drafting-tool.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      additionalArguments: ['--dt-version=' + app.getVersion()],
    },
  });
  win.maximize();
  win.once('ready-to-show', function () { win.show(); });

  // the page's own title ("Untitled – Drafting Tool") with the version after it
  win.on('page-title-updated', function (e, title) {
    e.preventDefault();
    win.setTitle(title + ' ' + app.getVersion());
  });

  // unsaved drawings: the page asks to stay (beforeunload); Electron shows no question of its own, so this does
  win.webContents.on('will-prevent-unload', function (e) {
    const r = dialog.showMessageBoxSync(win, {
      type: 'question', title: 'Drafting Tool', noLink: true,
      message: 'Close the Drafting Tool?', detail: 'Changes you made may not be saved.',
      buttons: ['Close', 'Cancel'], defaultId: 1, cancelId: 1,
    });
    if (r === 0) e.preventDefault(); // preventing the prevention closes the window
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
    if (url.split(/[?#]/)[0] === INDEX_URL) return; // a reload of the tool itself
    e.preventDefault();
    if (/^https?:/i.test(url)) shell.openExternal(url);
  });

  win.on('closed', function () { win = null; });
  win.loadFile(INDEX);
  updater.start(function () { return win; });
}
