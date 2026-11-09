'use strict';
// The only bridge between the desktop app and the page (context isolation on, no Node in the page):
// window.dtNative exists only inside the app, so the page can tell it apart from the browser.
const { contextBridge } = require('electron');

const arg = process.argv.find(function (a) { return a.indexOf('--dt-version=') === 0; });
contextBridge.exposeInMainWorld('dtNative', {
  app: 'desktop',
  version: arg ? arg.slice('--dt-version='.length) : '',
});
