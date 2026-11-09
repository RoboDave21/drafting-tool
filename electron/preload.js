'use strict';
// The only bridge between the desktop app and the page (context isolation on, no Node in the page):
// window.dtNative exists only inside the app, so the page can tell it apart from the browser.
// version: the version of the tool files running (an update package or the copy inside the app, updater.js);
// ready(): the page calls it once it has started (js/backup.js, the last script), so main.js knows these files work.
const { contextBridge, ipcRenderer } = require('electron');

let info = { version: '' };
try { info = ipcRenderer.sendSync('dt-info') || info; } catch (e) { /* the page works without it */ }
contextBridge.exposeInMainWorld('dtNative', {
  app: 'desktop',
  version: String(info.version || ''),
  ready: function () { ipcRenderer.send('dt-ready'); },
});
