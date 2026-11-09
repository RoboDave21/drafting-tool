'use strict';
// Files in the desktop app (docs/features/windows-desktop.md, "Files in the desktop app"): the Windows Open and Save
// windows, reading and writing drawings by their path (so Ctrl+S writes straight back into an opened or double-clicked
// drawing), the recent drawings, and the files Windows hands over (a double-clicked .dtool, a Greenshot screenshot, a
// file dropped on the app's icon). The page asks through preload.js (dtNative.files); main.js only lets the tool's own
// page ask. The browser version does none of this: there io.js uses the browser's own file dialogs.
const { app, dialog } = require('electron');
const fs = require('fs');
const path = require('path');
const prefs = require('./prefs');

const DRAWING = [{ name: 'Drafting Tool drawing', extensions: ['dtool'] }];
// what Windows may hand over: drawings, and PDFs and pictures (they become a plan in a new drawing, like a dropped one)
const HANDED = /\.(dtool|json|pdf|png|jpe?g|gif|bmp|webp)$/i;
const MAX_HANDED = 300 * 1024 * 1024; // larger files are not read into the window

// ---------- folders Windows keeps for programs ----------
// Edge refuses them in its file dialogs ("contains system files"); the app says the same and lets the user choose again
// (round 103). AppData (Local, Roaming, LocalLow), Program Files and Windows.
function blockedRoots() {
  const e = process.env, list = [path.join(app.getPath('home'), 'AppData'), app.getPath('appData')];
  [e.LOCALAPPDATA, e.ProgramFiles, e['ProgramFiles(x86)'], e.ProgramW6432, e.SystemRoot, e.windir].forEach(function (p) { if (p) list.push(p); });
  return list.map(function (p) { return path.resolve(p).toLowerCase(); });
}
function blocked(p) {
  const f = path.resolve(p).toLowerCase();
  return blockedRoots().some(function (r) { return f === r || f.indexOf(r + path.sep) === 0; });
}
async function sayBlocked(win) {
  const r = await dialog.showMessageBox(win, {
    type: 'warning', title: 'Drafting Tool', noLink: true,
    message: 'This folder cannot be used.', detail: 'It contains system files. Please choose another folder.',
    buttons: ['Choose another folder', 'Cancel'], defaultId: 0, cancelId: 1,
  });
  return r.response === 0;
}

// ---------- the recent drawings (the panel under Open) ----------
const same = function (a, b) { return path.resolve(a).toLowerCase() === path.resolve(b).toLowerCase(); };
function remember(p) {
  const list = prefs.get().recent.filter(function (q) { return !same(q, p); });
  list.unshift(path.resolve(p));
  prefs.set({ recent: list.slice(0, prefs.RECENT), lastFolder: path.dirname(path.resolve(p)) });
}
function recent() {
  return prefs.get().recent.map(function (p) {
    let ok = false;
    try { ok = fs.statSync(p).isFile(); } catch (e) { /* gone, renamed or a drive that is not there */ }
    return { path: p, name: path.basename(p).replace(/\.(dtool|json)$/i, ''), folder: path.dirname(p), exists: ok };
  });
}
// the folder the next Open or Save window starts in: the last one used, if it is still there, else Documents
function startFolder(near) {
  const tryDir = function (d) { try { return d && fs.statSync(d).isDirectory() && !blocked(d) ? d : ''; } catch (e) { return ''; } };
  return tryDir(near && path.dirname(near)) || tryDir(prefs.get().lastFolder) || app.getPath('documents');
}

// ---------- reading and writing ----------
// quiet: not made a recent drawing (the drawings reopened at start)
function readDrawing(p, quiet) {
  if (!/\.(dtool|json)$/i.test(p)) return { error: 'Only Drafting Tool drawings (.dtool) can be opened here.' };
  try {
    const data = fs.readFileSync(p);
    if (!quiet) remember(p);
    return { path: path.resolve(p), name: path.basename(p), data: new Uint8Array(data) };
  } catch (e) {
    return e.code === 'ENOENT' ? { missing: true, path: p } : { error: plain(e) };
  }
}
// written next to the file first and then put in its place, so a crash or a full disk never leaves half a drawing
function writeDrawing(p, text) {
  if (typeof p !== 'string' || !/\.dtool$/i.test(p)) return { error: 'Drawings are saved as .dtool files.' };
  if (blocked(p)) return { error: 'This folder cannot be used: it contains system files.' };
  const tmp = p + '.' + process.pid + '.saving';
  try {
    fs.writeFileSync(tmp, String(text));
    try { fs.renameSync(tmp, p); } catch (e) { // a file another program holds open (a sync program): written in place
      fs.writeFileSync(p, String(text));
      try { fs.unlinkSync(tmp); } catch (x) { /* gone already */ }
    }
    remember(p);
    return { path: path.resolve(p), name: path.basename(p) };
  } catch (e) {
    try { fs.unlinkSync(tmp); } catch (x) { /* none */ }
    return { error: plain(e) };
  }
}
function plain(e) {
  if (e && (e.code === 'EACCES' || e.code === 'EPERM')) return 'Windows does not allow writing there (the file may be read-only or open in another program).';
  if (e && e.code === 'ENOSPC') return 'The disk is full.';
  if (e && e.code === 'ENOENT') return 'The folder is not there any more.';
  return String(e && e.message ? e.message : e);
}

// ---------- the Windows dialogs ----------
async function openDialog(win) {
  for (;;) {
    const r = await dialog.showOpenDialog(win, { title: 'Open', defaultPath: startFolder(), filters: DRAWING, properties: ['openFile'] });
    if (r.canceled || !r.filePaths.length) return null;
    const p = r.filePaths[0];
    if (blocked(p)) { if (await sayBlocked(win)) continue; return null; }
    return readDrawing(p);
  }
}
// name: the suggested file name; near: the drawing's own file (Save as starts next to it)
async function saveDialog(win, name, near) {
  for (;;) {
    const base = String(name || 'Untitled').replace(/[\\/:*?"<>|]/g, '_');
    const r = await dialog.showSaveDialog(win, { title: 'Save as', defaultPath: path.join(startFolder(near), base + '.dtool'), filters: DRAWING });
    if (r.canceled || !r.filePath) return null;
    let p = r.filePath;
    if (!/\.dtool$/i.test(p)) p += '.dtool';
    if (blocked(p)) { if (await sayBlocked(win)) continue; return null; }
    prefs.set({ lastFolder: path.dirname(p) });
    return p;
  }
}

// ---------- files Windows hands over ----------
// argv of this start or of a second start (main.js): the files in it that the tool can take
function fromArgs(argv, cwd) {
  const out = [];
  (argv || []).slice(1).forEach(function (a) {
    if (typeof a !== 'string' || !a || a[0] === '-') return;
    const p = path.resolve(cwd || process.cwd(), a);
    try { if (HANDED.test(p) && fs.statSync(p).isFile()) out.push(p); } catch (e) { /* not a file */ }
  });
  return out;
}
let queue = [];
let notify = function () {};
// read at once (Greenshot deletes its temporary picture again), kept until the page takes them
function hand(paths) {
  paths.forEach(function (p) {
    try {
      if (fs.statSync(p).size > MAX_HANDED) { queue.push({ name: path.basename(p), error: 'This file is too large to open.' }); return; }
      const data = fs.readFileSync(p), drawing = /\.(dtool|json)$/i.test(p);
      if (drawing) remember(p);
      queue.push({ path: drawing ? path.resolve(p) : null, name: path.basename(p), data: new Uint8Array(data) });
    } catch (e) { queue.push({ name: path.basename(p), error: plain(e) }); }
  });
  if (queue.length) notify();
}
function take() { const q = queue; queue = []; return q; }

// the page's requests (main.js checks that they come from the tool's own page: ok(e))
function register(ipcMain, ok, getWin, onHanded) {
  notify = onHanded;
  ipcMain.handle('dt-files-open', function (e) { return ok(e) ? openDialog(getWin()) : null; });
  ipcMain.handle('dt-files-save-dialog', function (e, name, near) { return ok(e) ? saveDialog(getWin(), name, near) : null; });
  ipcMain.handle('dt-files-write', function (e, p, text) { return ok(e) ? writeDrawing(p, text) : null; });
  ipcMain.handle('dt-files-read', function (e, p, quiet) { return ok(e) && typeof p === 'string' ? readDrawing(p, !!quiet) : null; });
  ipcMain.handle('dt-files-recent', function (e) { return ok(e) ? recent() : []; });
  ipcMain.handle('dt-files-recent-clear', function (e) { if (ok(e)) prefs.set({ recent: [] }); return true; });
  ipcMain.handle('dt-files-take', function (e) { return ok(e) ? take() : []; });
  // a drawing dropped on the window (its path from preload.js): a recent drawing too
  ipcMain.on('dt-files-opened', function (e, p) {
    if (ok(e) && typeof p === 'string' && /\.(dtool|json)$/i.test(p) && fs.existsSync(p)) remember(p);
  });
}

module.exports = { register: register, fromArgs: fromArgs, hand: hand, blocked: blocked };
