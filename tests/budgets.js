// tests/budgets.js: the size budgets. Lists every file over a limit with its size and the limit.
//
//   node tests/budgets.js     exit code 1 when any file is over a hard limit, else 0
//
// Two kinds of budget. A fixed budget (code, AGENTS.md, START.md, open-items.md) is a hard limit. A docs budget has a
// soft limit (over it: "needs a split soon", the script still passes) and a hard limit of 1.5 times the soft one (over
// it: the script fails, the round splits the file first). Files grow by splitting, never by cutting.
// The rule for rounds: AGENTS.md. What it checks: docs/testing.md, "Size budgets". Plain Node, no dependencies.
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const KB = 1000; // 1 KB = 1,000 characters (about 250 tokens)
const HARD = 1.5; // a docs hard limit is 1.5 times its soft limit

// One entry per budget: a folder (every file in it and below) or one file; lines or characters;
// soft: true for the docs budgets (the value is the soft limit), else the value is a hard limit.
const BUDGETS = [
  { dir: 'js', lines: 1200, except: ['js/drafting-icons.js'] }, // Astra's icon file, a byte-for-byte copy nobody edits or splits (docs/design/icons.md)
  { dir: 'css', lines: 1200 },
  { dir: 'css', chars: 64 * KB }, // CSS lines are long, so the line budget alone does not catch it
  { dir: 'tools', lines: 1200 }, // round 120: the helper pages (the icon editor) like the app's code
  { dir: 'docs/features', chars: 32 * KB, soft: true },
  { dir: 'docs/design', chars: 32 * KB, soft: true },
  { file: 'docs/code.md', chars: 32 * KB, soft: true },
  { file: 'docs/data-model.md', chars: 32 * KB, soft: true },
  { file: 'docs/architecture.md', chars: 32 * KB, soft: true },
  { file: 'docs/testing.md', chars: 32 * KB, soft: true },
  { file: 'docs/testing-desktop.md', chars: 32 * KB, soft: true },
  { file: 'docs/known-limitations.md', chars: 32 * KB, soft: true },
  { file: 'docs/recent-rounds.md', chars: 8 * KB, soft: true },
  { file: 'README.md', chars: 20 * KB, soft: true }, // the manual's entry: intro, desktop app, install, the contents
  { dir: 'docs/manual', chars: 40 * KB, soft: true }, // one chapter each; the style chapter is one 24 KB section
  { file: 'docs/START.md', chars: 12 * KB }, // every session reads these three at start: hard caps
  { file: 'AGENTS.md', chars: 4 * KB },
  { file: 'docs/open-items.md', chars: 24 * KB },
  // not checked: docs/history/ (the history files and the round 88 review), everything else
];

function filesUnder(rel) {
  const out = [];
  for (const e of fs.readdirSync(path.join(ROOT, rel), { withFileTypes: true })) {
    const r = rel + '/' + e.name;
    if (e.isDirectory()) out.push(...filesUnder(r));
    else out.push(r);
  }
  return out.sort();
}

function lineCount(text) {
  if (!text) return 0;
  const n = text.split('\n').length;
  return text.endsWith('\n') ? n - 1 : n;
}

const fmt = (n) => n.toLocaleString('en-US');
const size = (b, n) => b.lines ? fmt(n) + ' lines' : fmt(n) + ' characters (' + (n / KB).toFixed(1) + ' KB)';
const hardOver = [];
const splitSoon = [];
let checked = 0;
for (const b of BUDGETS) {
  const files = (b.dir ? filesUnder(b.dir) : [b.file]).filter((f) => !(b.except || []).includes(f));
  const limit = b.lines || b.chars;
  const hard = b.soft ? Math.round(limit * HARD) : limit;
  for (const f of files) {
    const full = path.join(ROOT, f);
    if (!fs.existsSync(full)) { hardOver.push(f + ': MISSING'); continue; }
    const text = fs.readFileSync(full, 'utf8');
    checked++;
    const n = b.lines ? lineCount(text) : text.length;
    if (n > hard) hardOver.push(f + ': ' + size(b, n) + ', hard limit ' + size(b, hard));
    else if (n > limit) splitSoon.push(f + ': ' + size(b, n) + ', soft limit ' + size(b, limit) + ', hard limit ' + size(b, hard));
  }
}

for (const s of splitSoon) console.log('needs a split soon: ' + s);
for (const h of hardOver) console.log('OVER HARD LIMIT (split it before committing): ' + h);
if (hardOver.length) {
  console.log('FAIL: ' + hardOver.length + ' of ' + checked + ' files over a hard limit');
  process.exitCode = 1;
} else if (splitSoon.length) {
  console.log('pass: ' + checked + ' files checked, none over a hard limit; ' + splitSoon.length + ' over a soft limit');
} else {
  console.log('all within budget (' + checked + ' files checked)');
}
