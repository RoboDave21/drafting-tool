'use strict';
// Settings, Files, "Add to Greenshot" (docs/features/windows-desktop.md, row "Greenshot"): puts the app into Greenshot's
// menu of destinations (its "External command" plugin), only when the user clicks it. Greenshot then starts the app with
// the screenshot's path; a running app takes it as a second start (main.js, files.js) and opens it in a new drawing.
// Greenshot keeps its settings in %APPDATA%\Greenshot\Greenshot.ini and writes that file again when it closes, so the
// file is only changed while Greenshot is closed: a running Greenshot is closed (after a question), changed, started
// again. Everything else in the file stays as it was; the first time, a copy is kept as Greenshot.ini.before-drafting-tool.
const { app, dialog } = require('electron');
const fs = require('fs');
const path = require('path');
const { execFile, spawn } = require('child_process');

function run(file, args) {
  return new Promise(function (resolve) {
    execFile(file, args, { windowsHide: true, timeout: 20000 }, function (err, out) { resolve(err ? '' : String(out || '')); });
  });
}
const wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
const ini = function () { return path.join(app.getPath('appData'), 'Greenshot', 'Greenshot.ini'); };
async function running() {
  const out = await run('tasklist', ['/FI', 'IMAGENAME eq Greenshot.exe', '/FO', 'CSV', '/NH']);
  return out.split(/\r?\n/).map(function (l) { const m = /^"Greenshot\.exe","(\d+)"/i.exec(l); return m ? +m[1] : 0; }).filter(Boolean);
}
// where Greenshot is: the running one's program file, else where its installer puts it
async function exe() {
  const ps = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  const out = (await run(ps, ['-NoProfile', '-Command', '(Get-Process Greenshot -ErrorAction SilentlyContinue | Select-Object -First 1).Path'])).trim();
  const list = [out, path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Greenshot', 'Greenshot.exe'),
    path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Greenshot', 'Greenshot.exe'),
    path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Greenshot', 'Greenshot.exe')];
  return list.filter(function (p) { return p && fs.existsSync(p); })[0] || '';
}

// this app as Greenshot calls it: the installed program with the picture; the test app (main.js) is electron.exe with
// its folder first
function entry(name) {
  const arg = app.isPackaged ? '"{0}"' : '"' + app.getAppPath() + '" "{0}"';
  return { name: name, command: process.execPath, argument: arg };
}
function present(text, e) {
  const lines = text.split(/\r?\n/);
  return lines.indexOf('Commandline.' + e.name + '=' + e.command) >= 0 && lines.indexOf('Argument.' + e.name + '=' + e.argument) >= 0 &&
    lines.some(function (l) { return /^Commands=/.test(l) && l.slice(9).split(',').map(function (n) { return n.trim(); }).indexOf(e.name) >= 0; });
}
// the entry removed and added again with this command; everything else kept (also the file's BOM)
function edit(file, e) {
  const raw = fs.readFileSync(file), bom = raw[0] === 0xEF && raw[1] === 0xBB && raw[2] === 0xBF;
  const backup = file + '.before-drafting-tool';
  if (!fs.existsSync(backup)) fs.copyFileSync(file, backup);
  const lines = raw.toString('utf8').replace(/^\uFEFF/, '').split(/\r?\n/);
  if (lines.length && lines[lines.length - 1] === '') lines.pop();
  let start = lines.findIndex(function (l) { return l.trim().toLowerCase() === '[externalcommand]'; });
  if (start < 0) { lines.push('[ExternalCommand]'); start = lines.length - 1; }
  let end = start + 1;
  while (end < lines.length && lines[end].trim()[0] !== '[') end++;
  const keys = ['Commandline.' + e.name, 'Argument.' + e.name, 'RunInbackground.' + e.name];
  for (let i = end - 1; i > start; i--) if (keys.indexOf(lines[i].split('=')[0].trim()) >= 0) { lines.splice(i, 1); end--; }
  let at = -1;
  for (let i = start + 1; i < end; i++) if (lines[i].split('=')[0].trim() === 'Commands') at = i;
  const names = at < 0 ? [] : lines[at].slice(lines[at].indexOf('=') + 1).split(',').map(function (n) { return n.trim(); })
    .filter(function (n) { return n && n !== e.name; });
  names.push(e.name);
  if (at < 0) { lines.splice(start + 1, 0, ''); at = start + 1; }
  lines[at] = 'Commands=' + names.join(',');
  lines.splice(at + 1, 0, 'Commandline.' + e.name + '=' + e.command, 'Argument.' + e.name + '=' + e.argument, 'RunInbackground.' + e.name + '=True');
  fs.writeFileSync(file, (bom ? '\uFEFF' : '') + lines.join('\r\n') + '\r\n', 'utf8');
}

// the button: resolves with the sentence the Settings window shows under it
async function add(win, name) {
  const e = entry(name), file = ini();
  const prog = await exe();
  if (!fs.existsSync(file)) {
    return prog ? 'Greenshot has not been started on this PC yet. Start it once, then click Add to Greenshot again.'
      : 'Greenshot is not installed on this PC.';
  }
  let text = '';
  try { text = fs.readFileSync(file, 'utf8'); } catch (x) { return 'Greenshot\'s settings could not be read.'; }
  if (present(text, e)) return 'Already in Greenshot: choose ' + name + ' in its menu after a screenshot.';
  const pids = await running();
  if (pids.length) {
    const r = await dialog.showMessageBox(win, {
      type: 'question', title: 'Drafting Tool', noLink: true,
      message: 'Greenshot has to close for a moment.',
      detail: 'It only accepts the change while it is closed. It starts again by itself afterwards.',
      buttons: ['Close Greenshot and add', 'Cancel'], defaultId: 0, cancelId: 1,
    });
    if (r.response !== 0) return 'Nothing changed. Greenshot has to be closed for this; click again when you are ready.';
    if (prog) spawn(prog, ['/exit'], { detached: true, stdio: 'ignore' }).unref(); // its own way out: it saves its settings
    for (let t = 0; t < 30 && (await running()).length; t++) await wait(500);
    if ((await running()).length) { await run('taskkill', ['/F', '/IM', 'Greenshot.exe']); await wait(1000); }
    if ((await running()).length) return 'Greenshot could not be closed. Close it yourself (right-click its icon next to the clock, Exit), then click again.';
  }
  try { edit(file, e); } catch (x) { return 'Greenshot\'s settings could not be changed: ' + (x && x.message ? x.message : x); }
  if (pids.length && prog) spawn(prog, [], { detached: true, stdio: 'ignore' }).unref();
  return 'Added. After a screenshot, choose ' + name + ' in Greenshot\'s menu.';
}

module.exports = { add: add, edit: edit, present: present, entry: entry };
