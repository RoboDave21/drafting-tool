// tests/pixels/cdp.js: a small DevTools driver for a headless Edge with its own, fresh profile (round 52).
// launch(scale, port, w, h) starts Edge with --force-device-scale-factor (a new Edge per scaling: emulating the scaling in one
// Edge places text differently), returns { send, evalJs, close, handlers }; close() stops it and deletes the profile.
// Pitfalls (docs/testing.md): the Edge started by Node relaunches itself, so close() also stops every msedge.exe whose command
// line holds the profile folder's name; a reused profile shows the crash-backup question; check devicePixelRatio.
// Round 87: reduced motion on (no animations in the tests), unless DTMOTION=1.
// Round 116: Edge's own temporary folder (TEMP / TMP of the Edge process) lies inside the profile, so everything it unpacks
// there (extension installs, downloaded data packages) goes with the profile; FLAGS stop the background downloads; launch
// first deletes profiles of earlier, crashed runs that no running Edge uses (docs/testing.md, "Cleaning up").
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const EDGE = process.env.DTEDGE || ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const FLAGS = ['--disable-component-update', '--disable-sync'];
const PREFIX = 'dtool-pixels-prof-';
// which of these profile names a running msedge.exe holds on its command line (none asked: no PowerShell started)
function edgesUsing(names) {
  if (!names.length) return [];
  try {
    const out = require('child_process').execFileSync('powershell', ['-NoProfile', '-Command', `Get-CimInstance Win32_Process -Filter "name='msedge.exe'" | ForEach-Object { $_.CommandLine }`], { encoding: 'utf8' });
    return names.filter((n) => out.includes(n));
  } catch (e) { return names; } // cannot tell: treat all as in use
}
// profiles of earlier runs that did not end (a crash, a stopped script): older than two minutes, no Edge using them
function removeStale() {
  let old = [];
  try { old = fs.readdirSync(os.tmpdir()).filter((n) => n.startsWith(PREFIX) && Date.now() - Number(n.split('-').pop()) > 120000); } catch (e) { return; }
  const used = edgesUsing(old);
  old.filter((n) => !used.includes(n)).forEach((n) => { try { fs.rmSync(path.join(os.tmpdir(), n), { recursive: true, force: true }); } catch (e) {} });
}

// extra: more Edge flags (the render test, round 69: software drawing, so every run gives the same pixels)
async function launch(scale, port, w = 1600, h = 1000, extra = []) {
  removeStale();
  const prof = path.join(os.tmpdir(), PREFIX + port + '-' + Date.now()), tmp = path.join(prof, 'temp');
  fs.mkdirSync(tmp, { recursive: true });
  const proc = spawn(EDGE, ['--headless=new', '--remote-debugging-port=' + port, '--force-device-scale-factor=' + scale,
    '--user-data-dir=' + prof, '--window-size=' + w + ',' + h, '--no-first-run', '--disable-extensions', '--hide-scrollbars',
    '--disable-features=msEdgeSidebarV2,msUndersideButton', ...FLAGS].concat(extra, ['about:blank']),
    { stdio: 'ignore', env: Object.assign({}, process.env, { TEMP: tmp, TMP: tmp }) });
  let tgt;
  await sleep(300);
  for (let i = 0; i < 100; i++) {
    try {
      const l = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
      const v = await (await fetch('http://127.0.0.1:' + port + '/json/version')).json();
      if (!String(v['User-Agent'] || '').includes('Headless')) throw new Error('not ours');
      tgt = l.find((t) => t.type === 'page');
      if (tgt) break;
    } catch (e) {}
    await sleep(150);
  }
  const ws = new WebSocket(tgt.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const pend = new Map(), handlers = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pend.has(d.id)) { const p = pend.get(d.id); pend.delete(d.id); d.error ? p.j(new Error(JSON.stringify(d.error))) : p.r(d.result); }
    else if (d.method) handlers.forEach((f) => f(d));
  };
  const send = (method, params = {}, to = 20000) => new Promise((r, j) => {
    const i = ++id; pend.set(i, { r, j }); ws.send(JSON.stringify({ id: i, method, params }));
    setTimeout(() => { if (pend.has(i)) { pend.delete(i); j(new Error('timeout ' + method)); } }, to);
  });
  handlers.push((d) => { if (d.method === 'Page.screencastFrame') send('Page.screencastFrameAck', { sessionId: d.params.sessionId }).catch(() => {}); });
  const evalJs = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, 60000);
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 800));
    return r.result.value;
  };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  // round 87: the interface animates (menus fade in, pills slide, colours change over 0.12 s); the tests measure and compare
  // still pictures, so every test browser asks for reduced motion, which turns all of it off (css/style.css, "motion"): the
  // end state at once, the same pixels as before round 87. DTMOTION=1 keeps the motion (to watch it or compare end states).
  if (process.env.DTMOTION !== '1') await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await send('Page.bringToFront');
  const close = async () => {
    try { ws.close(); } catch (e) {}
    try { require('child_process').execSync('taskkill /T /F /PID ' + proc.pid, { stdio: 'ignore' }); } catch (e) {}
    await sleep(800);
    const nm = path.basename(prof);
    try { require('child_process').execFileSync('powershell', ['-NoProfile', '-Command', `Get-CimInstance Win32_Process -Filter "name='msedge.exe'" | Where-Object { $_.CommandLine -like '*${nm}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`], { stdio: 'ignore' }); } catch (e) {}
    await sleep(800);
    for (let k = 0; k < 20; k++) { try { fs.rmSync(prof, { recursive: true, force: true }); break; } catch (e) { await sleep(500); if (k === 19) console.log('profile not deleted', e.message); } } // its temp folder included
  };
  return { send, evalJs, close, handlers };
}
module.exports = { launch, sleep };
