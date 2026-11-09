'use strict';
/*
 * recent.js - the desktop app only (window.dtNative.files): the last 10 drawings opened or saved, in a small panel that
 * opens when the mouse rests on Open (a hover panel like the left toolbar's, ui-popups.js). A click opens the drawing
 * (or shows its tab if it is open already); one whose file is not there any more is greyed, its tip says so. The list
 * is kept by the program part (electron/files.js, prefs.js) and cleared in Settings, Files. The browser has no such
 * list: Open there works as before.
 */
(function () {
  const DT = window.DT, U = DT.uiShared;
  const $ = function (id) { return document.getElementById(id); };
  const N = window.dtNative && window.dtNative.files ? window.dtNative.files : null;
  const btn = $('btnOpen'), pop = $('recentPop'), list = $('recentList');
  if (!pop) return;
  let shown = false, items = [];
  const esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  // a long folder: the drive and its last two folders, "C:\…\Biogas X\Plans"
  function short(f) {
    const parts = String(f).split('\\');
    return parts.length > 4 ? parts[0] + '\\…\\' + parts.slice(-2).join('\\') : f;
  }
  function fill() {
    list.innerHTML = items.length ? items.map(function (r, i) {
      return '<button type="button" data-i="' + i + '"' + (r.exists ? ' title="' + esc(r.path) + '"' : ' class="off" aria-disabled="true" title="Not found: ' + esc(r.path) + '"') +
        '><div><b>' + esc(r.name) + '</b><span>' + esc(short(r.folder)) + '</span></div></button>';
    }).join('') : '<div class="muted none">No drawings opened or saved yet.</div>';
  }
  function place() {
    const r = btn.getBoundingClientRect();
    pop.style.left = Math.max(4, Math.min(r.left, window.innerWidth - pop.offsetWidth - 4)) + 'px';
    pop.style.top = r.bottom + 4 + 'px';
  }
  function refresh() {
    pop.classList.toggle('open', shown);
    if (!shown) return;
    fill();
    place();
  }
  // for tests (the pixel test in the browser): a stand-in for the app's list
  function show(on, stand) {
    if (stand) items = stand;
    shown = on;
    refresh();
  }
  DT.recent = { show: show };
  if (!N) return;
  U.hoverPanel(btn, pop, function (on) {
    shown = on;
    refresh(); // at once with the list it had, then again with the list as it is now
    if (on) N.recent().then(function (r) { items = r || []; if (shown) refresh(); }).catch(function () {});
  });
  // Open's own window covers everything: the panel goes first
  const openClick = btn.onclick;
  btn.onclick = function () { U.hpCloseAll(); return openClick.apply(this, arguments); };
  list.addEventListener('click', function (e) {
    const b = e.target.closest('button[data-i]');
    if (!b) return;
    const r = items[+b.dataset.i];
    if (!r) return;
    if (b.classList.contains('off')) { DT.toast('Not found: ' + r.path + '. It was moved, renamed or deleted.', 7000); return; }
    U.hpCloseAll();
    N.read(r.path).then(DT.io.openRead).catch(function (x) { DT.toast('Something went wrong: ' + (x && x.message ? x.message : x), 7000); });
  });
})();
