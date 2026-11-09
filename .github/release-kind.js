'use strict';
// The release build asks: does this release need the installer, or only the small package of the tool files?
// (docs/testing.md, "The desktop app"). The installer is needed when anything in electron/ changed since the last
// release that had one (the release marked "latest" in RoboDave21/drafting-tool-releases); the version numbers in
// package.json and package-lock.json do not count. Writes installer=true|false and shell=<the app version the tool files
// need> to $GITHUB_OUTPUT. Needs GH_TOKEN (the write key) and the whole Git history (fetch-depth: 0).
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// git runs in the project folder, whichever folder the script is started from (the release build starts it in electron/)
const root = path.join(__dirname, '..');
const run = function (cmd, args) { return execFileSync(cmd, args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); };
const version = require('../electron/package.json').version;
const out = function (installer, shell, why) {
  console.log((installer ? 'Installer and tool files' : 'Tool files only') + ' (' + why + '); the tool files need the app ' + shell);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, 'installer=' + installer + '\nshell=' + shell + '\n');
};
// a package file without its version numbers
const plain = function (text) {
  const j = JSON.parse(text);
  delete j.version;
  if (j.packages && j.packages['']) delete j.packages[''].version;
  return JSON.stringify(j);
};

const rels = JSON.parse(run('gh', ['release', 'list', '-R', 'RoboDave21/drafting-tool-releases', '--json', 'tagName,isLatest,isDraft']));
const latest = rels.find(function (r) { return r.isLatest && !r.isDraft; });
if (!latest) { out(true, version, 'no installer release yet'); process.exit(0); }
const tag = latest.tagName;
const changed = run('git', ['diff', '--name-only', tag, 'HEAD', '--', 'electron/']).split('\n').filter(Boolean).filter(function (f) {
  if (!/^electron\/package(-lock)?\.json$/.test(f)) return true;
  return plain(run('git', ['show', tag + ':' + f])) !== plain(fs.readFileSync(path.join(root, f), 'utf8'));
});
if (changed.length) out(true, version, 'changed since ' + tag + ': ' + changed.join(', '));
else out(false, tag.replace(/^v/, ''), 'electron/ unchanged since ' + tag);
