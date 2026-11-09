// tests/test-app.js: sets up "Drafting Tool (test)" on this PC (docs/testing.md, "The test app"): the desktop app started
// from the project folder with the files as they are now (no release, no build). Beside the installed app: its own data
// folder, its own one-at-a-time lock, no update check, "(test)" in the title (electron/main.js, TEST).
//
//   node tests/test-app.js <folder with electron.exe>
//
// The folder is Electron's own program (node_modules\electron\dist after `npm ci` in a copy of electron/ in the round
// folder; the version of "electron" in electron/package.json). It is copied to %LOCALAPPDATA%\Programs\drafting-tool-test
// (about 360 MB, replaced each time) and two shortcuts "Drafting Tool (test)" are written: on the desktop and in the Start
// menu. Run it again after Electron's version in electron/package.json changed. To remove: delete that folder, the two
// shortcuts and %APPDATA%\Drafting Tool (test).
const fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const src = process.argv[2];
if (!src || !fs.existsSync(path.join(src, 'electron.exe'))) { console.error('Give the folder that holds electron.exe.'); process.exit(1); }
const ROOT = path.resolve(__dirname, '..');
const want = JSON.parse(fs.readFileSync(path.join(ROOT, 'electron', 'package.json'), 'utf8')).devDependencies.electron;
const have = fs.existsSync(path.join(src, 'version')) ? fs.readFileSync(path.join(src, 'version'), 'utf8').trim().replace(/^v/, '') : '?';
if (have !== want) console.warn('Note: this Electron is ' + have + ', electron/package.json wants ' + want + '.');
const dest = path.join(process.env.LOCALAPPDATA, 'Programs', 'drafting-tool-test', 'electron');
fs.rmSync(dest, { recursive: true, force: true });
fs.mkdirSync(dest, { recursive: true });
fs.cpSync(src, dest, { recursive: true });
const exe = path.join(dest, 'electron.exe'), app = path.join(ROOT, 'electron'), ico = path.join(app, 'drafting-tool.ico');
const ps = function (s) { return "'" + String(s).replace(/'/g, "''") + "'"; };
const links = ['Desktop', 'Programs'].map(function (f) { return 'Join-Path ([Environment]::GetFolderPath(' + ps(f) + ')) ' + ps('Drafting Tool (test).lnk'); });
const script = '$w = New-Object -ComObject WScript.Shell; foreach ($p in @((' + links.join('), (') + '))) { $s = $w.CreateShortcut($p); ' +
  '$s.TargetPath = ' + ps(exe) + '; $s.Arguments = ' + ps('"' + app + '"') + '; $s.WorkingDirectory = ' + ps(ROOT) + '; ' +
  '$s.IconLocation = ' + ps(ico + ',0') + '; $s.Description = ' + ps('Drafting Tool (test): the desktop app with the files of the project folder') + '; $s.Save(); $p }';
console.log(execFileSync('powershell.exe', ['-NoProfile', '-Command', script], { encoding: 'utf8' }).trim());
console.log('Drafting Tool (test) runs ' + exe + ' with ' + app);
