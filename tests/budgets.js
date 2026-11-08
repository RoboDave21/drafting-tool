// tests/budgets.js: the size budgets. Lists every file over its budget with its size and its budget.
//
//   node tests/budgets.js     exit code 1 when any file is over, else "all within budget"
//
// The rule (every round runs it before committing and names every file over budget in its end report): AGENTS.md.
// What it checks: docs/testing.md, "Size budgets". Plain Node, no dependencies.
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const KB = 1000; // 1 KB = 1,000 characters (about 250 tokens)

// One entry per budget: a folder (every file in it and below) or one file; lines or characters.
const BUDGETS = [
  { dir: 'js', lines: 1200 },
  { file: 'css/style.css', lines: 1200 },
  { file: 'css/style.css', chars: 64 * KB }, // its lines are long, so the line budget alone does not catch it
  { dir: 'docs/features', chars: 32 * KB },
  { dir: 'docs/design', chars: 32 * KB },
  { file: 'docs/code.md', chars: 32 * KB },
  { file: 'docs/architecture.md', chars: 32 * KB },
  { file: 'docs/testing.md', chars: 32 * KB },
  { file: 'README.md', chars: 160 * KB },
  { file: 'docs/START.md', chars: 12 * KB },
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
const over = [];
let checked = 0;
for (const b of BUDGETS) {
  const files = b.dir ? filesUnder(b.dir) : [b.file];
  for (const f of files) {
    const full = path.join(ROOT, f);
    if (!fs.existsSync(full)) { console.log('MISSING ' + f); over.push(f); continue; }
    const text = fs.readFileSync(full, 'utf8');
    checked++;
    if (b.lines) {
      const n = lineCount(text);
      if (n > b.lines) over.push(f + ': ' + fmt(n) + ' lines, budget ' + fmt(b.lines) + ' lines');
    } else {
      const n = text.length;
      if (n > b.chars) over.push(f + ': ' + fmt(n) + ' characters, budget ' + fmt(b.chars) + ' (' + b.chars / KB + ' KB)');
    }
  }
}

if (over.length) {
  console.log('Over budget (' + over.length + ' of ' + checked + ' files checked):');
  for (const o of over) console.log('  ' + o);
  process.exitCode = 1;
} else {
  console.log('all within budget (' + checked + ' files checked)');
}
