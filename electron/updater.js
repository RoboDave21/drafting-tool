'use strict';
// Updates, all in this one file (the Settings window reuses check() and state later).
// The installers are published as releases of the PRIVATE repository RoboDave21/drafting-tool-releases. The app reads
// them with a read-only key that only the GitHub Actions build writes into update-key.js (never in Git, never logged).
// Without the key (a build on a PC, or `npm start`) nothing is checked.
// At start: a newer version is downloaded quietly, then the user is asked "Install and restart?". Later = it installs
// by itself the next time the app is closed.
const { app, dialog } = require('electron');
const fs = require('fs');
const path = require('path');

const OWNER = 'RoboDave21';
const REPO = 'drafting-tool-releases';
let updater = null;
let getWin = function () { return null; };
let state = { status: 'idle', version: '' }; // idle | off | checking | none | downloading | ready | error

function key() {
  try { return String(require('./update-key.js') || ''); } catch (e) { return ''; }
}

// a short log next to the app's data (%APPDATA%\Drafting Tool\update.log); any key-like text is cut out
function log(msg) {
  try {
    const text = String(msg && msg.stack ? msg.stack : msg).replace(/(github_pat_|gh[a-z]_)[A-Za-z0-9_]+/g, '$1…');
    const file = path.join(app.getPath('userData'), 'update.log');
    if (fs.existsSync(file) && fs.statSync(file).size > 200000) fs.unlinkSync(file);
    fs.appendFileSync(file, new Date().toISOString() + ' ' + text + '\n');
  } catch (e) { /* logging never stops the app */ }
}

function get() {
  if (updater) return updater;
  const token = key();
  if (!app.isPackaged || !token) { state = { status: 'off', version: '' }; return null; }
  updater = require('electron-updater').autoUpdater;
  updater.logger = { info: log, warn: log, error: log, debug: function () {} };
  updater.autoDownload = true;
  updater.autoInstallOnAppQuit = true;
  updater.setFeedURL({ provider: 'github', owner: OWNER, repo: REPO, private: true, token: token });
  updater.on('checking-for-update', function () { state = { status: 'checking', version: '' }; });
  updater.on('update-not-available', function () { state = { status: 'none', version: '' }; });
  updater.on('update-available', function (info) { state = { status: 'downloading', version: info.version }; });
  updater.on('error', function (err) { state = { status: 'error', version: '' }; log(err); });
  updater.on('update-downloaded', function (info) {
    state = { status: 'ready', version: info.version };
    ask(info.version);
  });
  return updater;
}

function ask(version) {
  const win = getWin();
  const box = {
    type: 'info', title: 'Drafting Tool', noLink: true,
    message: 'Version ' + version + ' is ready. Install and restart?',
    buttons: ['Install and restart', 'Later'], defaultId: 0, cancelId: 1,
  };
  (win ? dialog.showMessageBox(win, box) : dialog.showMessageBox(box)).then(function (r) {
    if (r.response === 0) updater.quitAndInstall(true, true); // quietly, then start the new version
  });
}

// looks for a newer version once; resolves to the state ({ status, version })
function check() {
  const u = get();
  if (!u) return Promise.resolve(state);
  return u.checkForUpdates().then(function () { return state; }, function (err) {
    state = { status: 'error', version: '' };
    log(err);
    return state;
  });
}

function start(windowGetter) {
  getWin = windowGetter;
  log('start ' + app.getVersion());
  check();
}

module.exports = { start: start, check: check, state: function () { return state; } };
