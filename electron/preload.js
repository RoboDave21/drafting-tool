'use strict';
// The only bridge between the desktop app and the page (context isolation on, no Node in the page):
// window.dtNative exists only inside the app, so the page can tell it apart from the browser.
// version: the version of the tool files running (an update package or the copy inside the app, updater.js);
// test: the test app started from the project folder (main.js); reopen: Settings, Files, "Reopen last drawings" as it
// was at the start (js/backup.js reads it once);
// ready(): the page calls it once it has started (js/backup.js, the last script), so main.js knows these files work.
// settings, update: the Settings window (js/settings.js): the program part's own settings (prefs.js), the update state,
// "Check now", the one button that restarts or installs, the window frame's light or dark mode, Add to Greenshot.
// files: Open, Save, Save as, the recent drawings, the files Windows hands over (files.js; js/io.js uses them).
const { contextBridge, ipcRenderer, webUtils } = require('electron');

let info = { version: '' };
try { info = ipcRenderer.sendSync('dt-info') || info; } catch (e) { /* the page works without it */ }
let handed = null; // the page's function for files handed over while it runs
ipcRenderer.on('dt-files', function () { if (handed) handed(); });
contextBridge.exposeInMainWorld('dtNative', {
  app: 'desktop',
  version: String(info.version || ''),
  test: !!info.test,
  reopen: info.reopen !== false,
  ready: function () { ipcRenderer.send('dt-ready'); },
  // the presentation window (round 136, js/present.js) to the front: a page cannot raise another window on Windows
  present: { front: function () { ipcRenderer.send('dt-present-front'); } },
  settings: {
    get: function () { return ipcRenderer.invoke('dt-settings-get'); },
    set: function (patch) { return ipcRenderer.invoke('dt-settings-set', patch); },
    // the theme (light, dark, system) and the colours of the window buttons in the tab row: { color, symbolColor }
    theme: function (t, c) { ipcRenderer.send('dt-theme', String(t), c ? { color: String(c.color), symbolColor: String(c.symbolColor) } : null); },
    greenshot: function () { return ipcRenderer.invoke('dt-greenshot-add'); },
  },
  update: {
    check: function () { return ipcRenderer.invoke('dt-update-check'); },
    apply: function () { ipcRenderer.send('dt-update-apply'); },
    onChange: function (f) { ipcRenderer.on('dt-update', function (e, s) { f(s); }); },
  },
  files: {
    open: function () { return ipcRenderer.invoke('dt-files-open'); },
    saveDialog: function (name, near) { return ipcRenderer.invoke('dt-files-save-dialog', String(name || ''), near ? String(near) : ''); },
    write: function (p, text) { return ipcRenderer.invoke('dt-files-write', String(p), String(text)); },
    read: function (p, quiet) { return ipcRenderer.invoke('dt-files-read', String(p), !!quiet); }, // quiet: not a recent drawing (reopened at start)
    recent: function () { return ipcRenderer.invoke('dt-files-recent'); },
    clearRecent: function () { return ipcRenderer.invoke('dt-files-recent-clear'); },
    take: function () { return ipcRenderer.invoke('dt-files-take'); },
    onHanded: function (f) { handed = typeof f === 'function' ? f : null; },
    // a dropped file's place on the disk ('' for one that is not a file on the disk)
    pathOf: function (file) { try { return webUtils.getPathForFile(file) || ''; } catch (e) { return ''; } },
    opened: function (p) { ipcRenderer.send('dt-files-opened', String(p)); },
  },
});
