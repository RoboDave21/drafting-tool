'use strict';
// The desktop app's own settings, the ones the program part needs (the Settings window, Updates and Advanced; the page
// keeps its own preferences in localStorage, dt.*): %APPDATA%\Drafting Tool\settings.json.
// - autoCheck: look for updates at every start (on by default; off: only "Check now");
// - hardwareAcceleration: use the graphics card (on by default); read by main.js before the window opens, so a change
//   applies after a restart;
// - lastCheck: when updates were last looked for (ms since 1970), shown in the Settings window.
const { app } = require('electron');
const fs = require('fs');
const path = require('path');

const DEFAULTS = { autoCheck: true, hardwareAcceleration: true, lastCheck: 0 };
const file = function () { return path.join(app.getPath('userData'), 'settings.json'); };
let cache = null;

function get() {
  if (cache) return cache;
  let s = {};
  try { s = JSON.parse(fs.readFileSync(file(), 'utf8')) || {}; } catch (e) { /* none yet, or broken: the defaults */ }
  cache = {
    autoCheck: s.autoCheck !== false,
    hardwareAcceleration: s.hardwareAcceleration !== false,
    lastCheck: typeof s.lastCheck === 'number' && isFinite(s.lastCheck) ? s.lastCheck : 0,
  };
  return cache;
}
// patch: only the known keys, each of its own type
function set(patch) {
  const s = Object.assign({}, get());
  Object.keys(DEFAULTS).forEach(function (k) {
    if (!patch || !(k in patch)) return;
    s[k] = typeof DEFAULTS[k] === 'boolean' ? !!patch[k] : +patch[k] || 0;
  });
  cache = s;
  try {
    fs.mkdirSync(path.dirname(file()), { recursive: true });
    fs.writeFileSync(file(), JSON.stringify(s, null, 2));
  } catch (e) { /* this run only */ }
  return s;
}

module.exports = { get: get, set: set, DEFAULTS: DEFAULTS };
