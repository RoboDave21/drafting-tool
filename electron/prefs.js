'use strict';
// The desktop app's own settings, the ones the program part needs (the Settings window: Files, Updates, Advanced; the
// page keeps its own preferences in localStorage, dt.*): %APPDATA%\Drafting Tool\settings.json (the test app:
// %APPDATA%\Drafting Tool (test)\, main.js).
// - autoCheck: look for updates at every start (on by default; off: only "Check now");
// - hardwareAcceleration: use the graphics card (on by default); read by main.js before the window opens, so a change
//   applies after a restart;
// - lastCheck: when updates were last looked for (ms since 1970), shown in the Settings window;
// - reopen: at start open the drawings that were open when the app closed (on by default, his choice; js/backup.js);
// - recent: the last drawings opened or saved, newest first, at most RECENT paths (files.js, the panel under Open);
// - lastFolder: where the last Open or Save window was used, so the next one starts there;
// - window: the window's place and size { x, y, width, height, maximized } when it last closed (main.js).
const { app } = require('electron');
const fs = require('fs');
const path = require('path');

const RECENT = 10;
const DEFAULTS = { autoCheck: true, hardwareAcceleration: true, lastCheck: 0, reopen: true, recent: [], lastFolder: '', window: null };
const file = function () { return path.join(app.getPath('userData'), 'settings.json'); };
let cache = null;

// each key in its own type; anything else is the default
function clean(k, v) {
  const d = DEFAULTS[k];
  if (typeof d === 'boolean') return v === undefined ? d : v !== false;
  if (typeof d === 'number') return typeof v === 'number' && isFinite(v) ? v : d;
  if (typeof d === 'string') return typeof v === 'string' ? v : d;
  if (k === 'recent') return Array.isArray(v) ? v.filter(function (p) { return typeof p === 'string' && p; }).slice(0, RECENT) : [];
  if (k === 'window') {
    if (!v || typeof v !== 'object') return null;
    const n = function (x) { return typeof x === 'number' && isFinite(x) ? Math.round(x) : null; };
    const w = { x: n(v.x), y: n(v.y), width: n(v.width), height: n(v.height), maximized: !!v.maximized };
    return w.x === null || w.y === null || !(w.width > 0) || !(w.height > 0) ? null : w;
  }
  return d;
}
function get() {
  if (cache) return cache;
  let s = {};
  try { s = JSON.parse(fs.readFileSync(file(), 'utf8')) || {}; } catch (e) { /* none yet, or broken: the defaults */ }
  cache = {};
  Object.keys(DEFAULTS).forEach(function (k) { cache[k] = clean(k, s[k]); });
  return cache;
}
// patch: only the known keys, each of its own type
function set(patch) {
  const s = Object.assign({}, get());
  Object.keys(DEFAULTS).forEach(function (k) { if (patch && k in patch) s[k] = clean(k, patch[k] === undefined ? DEFAULTS[k] : patch[k]); });
  cache = s;
  try {
    fs.mkdirSync(path.dirname(file()), { recursive: true });
    fs.writeFileSync(file(), JSON.stringify(s, null, 2));
  } catch (e) { /* this run only */ }
  return s;
}

module.exports = { get: get, set: set, DEFAULTS: DEFAULTS, RECENT: RECENT };
