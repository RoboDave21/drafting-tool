'use strict';
// Updates, all in this one file (the Settings window, Updates: state(), check(), apply(), onChange()). Two layers:
// - The tool files (index.html, js, css, lib; about 3 MB): every release carries them as a small package (toolpack.js:
//   a zip without any program, and tool.json with its version, size, SHA-512 and the app version it needs). At start the
//   newest package is downloaded quietly, checked, unpacked into %APPDATA%\Drafting Tool\tool\<version>\ and used from
//   the next start ("Version x.y.z is ready. Restart to use it."). The copy inside the app (resources\web) is the last
//   fallback; the previous package is kept. A package whose page does not report ready is never used again (main.js).
// - The app itself (Electron, the electron/ folder): the installer (about 120 MB). Every release carries one (for new
//   installs), but only releases that change the app have latest.yml and are marked "latest" on GitHub, which is all
//   electron-updater looks at; an app installed from a newer release than that is current. Downloaded quietly, then
//   "Install and restart?"; Later = it installs by itself the next time the app is closed.
// Both come from the PRIVATE repository RoboDave21/drafting-tool-releases, read with a read-only key that only the GitHub
// Actions build writes into update-key.js (never in Git, never logged). Without the key nothing is checked.
const { app, dialog, net } = require('electron');
const fs = require('fs');
const path = require('path');
const pack = require('./toolpack');
const prefs = require('./prefs');

const OWNER = 'RoboDave21';
const REPO = 'drafting-tool-releases';
// a test feed (a local server in place of GitHub): only in the unpacked app (npm start), never in an installed one
const API = (!app.isPackaged && process.env.DT_UPDATE_API) || 'https://api.github.com';
const BUNDLED = app.isPackaged ? path.join(process.resourcesPath, 'web') : path.join(__dirname, '..');
const READY_MS = 20000; // a tool that does not report ready within this time is taken as broken
let updater = null;
let getWin = function () { return null; };
let restart = function () {};
let state = { status: 'idle', version: '' }; // the installer: idle | off | checking | none | downloading | ready | error
let tool = { status: 'idle', version: '' }; // the tool files: idle | off | checking | none | downloading | ready | error
let running = null; // the tool files in use: { version, dir, bundled }
let started = false;
let checking = null; // the check under way (a Promise), so "Check now" during the start check waits for that one
let listener = function () {};
// every change of the state goes to the Settings window (main.js sends it to the page)
function setApp(s) { state = s; listener(); }
function setTool(s) { tool = s; listener(); }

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

// ---------- which tool files start (main.js) ----------
const ROOT = function () { return path.join(app.getPath('userData'), 'tool'); };
const STATE = function () { return path.join(ROOT(), 'state.json'); };
function readState() {
  try {
    const s = JSON.parse(fs.readFileSync(STATE(), 'utf8'));
    return { bad: Array.isArray(s.bad) ? s.bad.map(String) : [], trying: String(s.trying || '') };
  } catch (e) { return { bad: [], trying: '' }; }
}
function writeState(s) {
  try { fs.mkdirSync(ROOT(), { recursive: true }); fs.writeFileSync(STATE(), JSON.stringify(s, null, 2)); } catch (e) { log(e); }
}
function markBad(version, why) {
  const s = readState();
  if (s.bad.indexOf(version) < 0) s.bad.push(version);
  s.bad = s.bad.slice(-20);
  if (s.trying === version) s.trying = '';
  writeState(s);
  log('tool ' + version + ' is not used again: ' + why);
}
// the unpacked packages on this PC: [{ version, dir, shell }]
function folders() {
  let names = [];
  try { names = fs.readdirSync(ROOT()); } catch (e) { return []; }
  return names.filter(function (n) { return /^\d+\.\d+\.\d+$/.test(n); }).map(function (n) {
    const dir = path.join(ROOT(), n);
    try {
      const m = JSON.parse(fs.readFileSync(path.join(dir, pack.MANIFEST), 'utf8'));
      return m.version === n && fs.existsSync(path.join(dir, 'index.html')) ? { version: n, dir: dir, shell: String(m.shell || '') } : null;
    } catch (e) { return null; }
  }).filter(Boolean);
}
// the tool files to try, newest first; the copy inside the app always last. A start that never reported ready (the app
// crashed or was ended while it tried) counts as broken.
function candidates() {
  const s = readState();
  if (s.trying) markBad(s.trying, 'the last start with it never reported ready');
  const bad = readState().bad, shell = app.getVersion();
  const list = folders().filter(function (f) {
    return bad.indexOf(f.version) < 0 && pack.cmp(f.shell, shell) <= 0 && pack.cmp(f.version, shell) > 0;
  }).sort(function (a, b) { return pack.cmp(b.version, a.version); });
  list.push({ version: shell, dir: BUNDLED, bundled: true });
  return list;
}
function trying(t) {
  running = null;
  if (t.bundled) return;
  const s = readState();
  s.trying = t.version;
  writeState(s);
}
function failed(t, why) {
  if (t.bundled) { log('the tool inside the app (' + t.version + ') did not report ready: ' + why); return; }
  markBad(t.version, why);
  setTool({ status: 'idle', version: '' });
}
// the page reported ready: from now on this version is the one that works; the previous package is kept, older ones go
function ready(t) {
  running = t;
  const s = readState();
  if (s.trying) { s.trying = ''; writeState(s); }
  const keep = folders().filter(function (f) { return s.bad.indexOf(f.version) < 0 && pack.cmp(f.version, app.getVersion()) > 0 && pack.cmp(f.version, t.version) <= 0; })
    .sort(function (a, b) { return pack.cmp(b.version, a.version); }).slice(0, 2).map(function (f) { return f.version; });
  try {
    fs.readdirSync(ROOT()).forEach(function (n) {
      if (n === 'state.json' || keep.indexOf(n) >= 0 || (tool.status === 'downloading' && n.indexOf(tool.version) === 0)) return;
      fs.rmSync(path.join(ROOT(), n), { recursive: true, force: true });
    });
  } catch (e) { /* no folder yet */ }
}

// ---------- downloads (Electron's net: the PC's proxy settings, as electron-updater) ----------
// GET url into a buffer. The key goes only to the address it was meant for: a redirect elsewhere (GitHub sends the
// file from its storage) is followed without it.
function fetchBuf(url, accept, token, hops) {
  return new Promise(function (resolve, reject) {
    let done = false, timer = 0;
    const finish = function (err, val) {
      if (done) return;
      done = true; clearTimeout(timer);
      if (err) reject(err); else resolve(val);
    };
    const req = net.request({ url: url, redirect: 'manual', useSessionCookies: false });
    const idle = function () { clearTimeout(timer); timer = setTimeout(function () { req.abort(); finish(new Error('no answer for 60 s')); }, 60000); };
    req.setHeader('User-Agent', 'Drafting-Tool');
    req.setHeader('Accept', accept);
    if (token) req.setHeader('Authorization', 'token ' + token);
    req.on('redirect', function (status, method, to) {
      req.abort();
      if ((hops || 0) >= 5) return finish(new Error('too many redirects'));
      const same = new URL(to).origin === new URL(url).origin;
      fetchBuf(to, accept, same ? token : '', (hops || 0) + 1).then(function (b) { finish(null, b); }, finish);
    });
    req.on('response', function (res) {
      if (res.statusCode !== 200) { finish(new Error('HTTP ' + res.statusCode)); req.abort(); return; }
      const parts = [];
      res.on('data', function (c) { parts.push(c); idle(); });
      res.on('end', function () { finish(null, Buffer.concat(parts)); });
      res.on('error', finish);
    });
    req.on('error', finish);
    idle();
    req.end();
  });
}
function asset(a, token) { return fetchBuf(a.url, 'application/octet-stream', token); }

// looks for newer tool files, downloads, checks and unpacks them; resolves to the tool state
async function checkTool() {
  const token = key();
  if (!running) return tool;
  if (!token && API === 'https://api.github.com') { setTool({ status: 'off', version: '' }); return tool; }
  if (tool.status === 'downloading' || tool.status === 'ready') return tool;
  setTool({ status: 'checking', version: '' });
  try {
    const bad = readState().bad, shell = app.getVersion();
    const have = folders().reduce(function (v, f) { return pack.cmp(f.version, v) > 0 ? f.version : v; }, running.version);
    const rels = JSON.parse(String(await fetchBuf(API + '/repos/' + OWNER + '/' + REPO + '/releases?per_page=30', 'application/vnd.github+json', token)));
    const newer = rels.map(function (r) {
      const v = String(r.tag_name || '').replace(/^v/, '');
      const m = (r.assets || []).find(function (a) { return a.name === pack.MANIFEST; });
      return !r.draft && !r.prerelease && m && pack.cmp(v, have) > 0 && bad.indexOf(v) < 0 ? { v: v, r: r, m: m } : null;
    }).filter(Boolean).sort(function (a, b) { return pack.cmp(b.v, a.v); }).slice(0, 5);
    for (const c of newer) {
      const m = JSON.parse(String(await asset(c.m, token)));
      if (m.version !== c.v || m.file !== pack.FILE(c.v)) { log('tool ' + c.v + ': the manifest does not match its release'); continue; }
      if (pack.cmp(m.shell, shell) > 0) { log('tool ' + c.v + ' needs the app ' + m.shell + ' (installer update)'); continue; }
      const z = (c.r.assets || []).find(function (a) { return a.name === m.file; });
      if (!z || z.size !== m.size) { log('tool ' + c.v + ': the package is missing or has the wrong size'); continue; }
      setTool({ status: 'downloading', version: c.v });
      log('tool ' + c.v + ': downloading ' + m.file + ' (' + m.size + ' bytes)');
      const buf = await asset(z, token);
      if (buf.length !== m.size || pack.sha512(buf) !== m.sha512) throw new Error('tool ' + c.v + ': the download is incomplete or changed (SHA-512)');
      const dir = path.join(ROOT(), c.v), part = dir + '.partial';
      fs.rmSync(part, { recursive: true, force: true });
      fs.mkdirSync(ROOT(), { recursive: true });
      pack.unzip(buf, part);
      fs.writeFileSync(path.join(part, pack.MANIFEST), JSON.stringify(m, null, 2));
      fs.rmSync(dir, { recursive: true, force: true });
      fs.renameSync(part, dir);
      setTool({ status: 'ready', version: c.v });
      log('tool ' + c.v + ': ready for the next start');
      askTool(c.v);
      return tool;
    }
    setTool({ status: 'none', version: '' });
  } catch (err) {
    setTool({ status: 'error', version: '' });
    log(err);
  }
  return tool;
}

function askTool(version) {
  if (state.status === 'ready') return; // the installer comes first; it brings newer tool files itself
  const win = getWin();
  const box = {
    type: 'info', title: 'Drafting Tool', noLink: true,
    message: 'Version ' + version + ' is ready. Restart to use it.',
    detail: 'Later: it is used the next time you start the Drafting Tool.',
    buttons: ['Restart now', 'Later'], defaultId: 0, cancelId: 1,
  };
  (win ? dialog.showMessageBox(win, box) : dialog.showMessageBox(box)).then(function (r) {
    if (r.response === 0) restart();
  });
}

// ---------- the installer (electron-updater) ----------
function get() {
  if (updater) return updater;
  const token = key();
  if (!app.isPackaged || !token) { setApp({ status: 'off', version: '' }); return null; }
  updater = require('electron-updater').autoUpdater;
  updater.logger = { info: log, warn: log, error: log, debug: function () {} };
  updater.autoDownload = true;
  updater.autoInstallOnAppQuit = true;
  updater.disableDifferentialDownload = true; // the partial download fails on private releases and only costs time
  updater.setFeedURL({ provider: 'github', owner: OWNER, repo: REPO, private: true, token: token });
  updater.on('checking-for-update', function () { setApp({ status: 'checking', version: '' }); });
  updater.on('update-not-available', function () { setApp({ status: 'none', version: '' }); });
  updater.on('update-available', function (info) { setApp({ status: 'downloading', version: info.version }); });
  updater.on('error', function (err) { setApp({ status: 'error', version: '' }); log(err); });
  updater.on('update-downloaded', function (info) {
    setApp({ status: 'ready', version: info.version });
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

function checkInstaller() {
  const u = get();
  if (!u || state.status === 'downloading' || state.status === 'ready') return Promise.resolve(state); // one at a time; a ready one waits for its restart
  return u.checkForUpdates().then(function () { return state; }, function (err) {
    setApp({ status: 'error', version: '' });
    log(err);
    return state;
  });
}

// looks for a newer version once (the installer first, then the tool files); resolves to both states. Called at start
// (when "Check for updates automatically" is on) and by "Check now"; a second call while one runs gets that one.
function check() {
  if (checking) return checking;
  checking = checkInstaller().then(function () { return checkTool(); }).then(function () {
    prefs.set({ lastCheck: Date.now() });
    checking = null;
    listener();
    return { app: state, tool: tool };
  }, function (err) {
    log(err);
    prefs.set({ lastCheck: Date.now() });
    checking = null;
    listener();
    return { app: state, tool: tool };
  });
  listener(); // now with checking set
  return checking;
}

// the one button of the Settings window: the installer first (it brings newer tool files itself), else new tool files
function apply() {
  if (state.status === 'ready' && updater) { updater.quitAndInstall(true, true); return true; }
  if (tool.status === 'ready') { restart(); return true; }
  return false;
}

// once, after the page is up (main.js); no check at start when "Check for updates automatically" is off
function start(windowGetter, restarter) {
  if (started) return;
  started = true;
  getWin = windowGetter;
  restart = restarter || restart;
  const auto = prefs.get().autoCheck;
  log('start: app ' + app.getVersion() + ', tool files ' + (running ? running.version + (running.bundled ? ' (inside the app)' : '') : 'none ready') + (auto ? '' : ', automatic check off'));
  if (auto) check();
}

// what the Settings window shows: both layers, the running tool files, whether updates are set up in this copy at all
// (a key, or the local test feed), whether a check runs, and when the last one ended
function info() {
  return {
    app: state, tool: tool, running: running ? running.version : '', shell: app.getVersion(),
    enabled: !!key() || API !== 'https://api.github.com', checking: !!checking, lastCheck: prefs.get().lastCheck,
  };
}

module.exports = {
  start: start, check: check, apply: apply, candidates: candidates, trying: trying, failed: failed, ready: ready, log: log,
  READY_MS: READY_MS, BUNDLED: BUNDLED, state: info,
  onChange: function (f) { listener = f || function () {}; },
};
