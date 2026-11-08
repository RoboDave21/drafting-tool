'use strict';
/*
 * tabs.js - several drawings open at once, as tabs inside the tool (the Edge app window has no tab
 * strip of its own). Each tab keeps its own drawing, selection, view, undo history, file name, file
 * handle and unsaved state; the global DT.doc, DT.sel, DT.view and so on always belong to the active
 * tab and are swapped when switching. Plan and picture caches are shared (their ids are unique).
 */
(function () {
  const DT = window.DT;
  const $ = function (id) { return document.getElementById(id); };
  const bar = $('tabbar');
  let n = 0, active = null;
  const tabs = [];

  function make() { return { id: 'd' + (++n), doc: null, sel: new Set(), view: null, hist: null, fileName: 'Untitled', fileHandle: null, filePath: null, dirty: false }; }
  // the state of the active tab into its object, and back
  function store(t) {
    t.doc = DT.doc; t.sel = DT.sel; t.view = Object.assign({}, DT.view); t.hist = DT.getHistory();
    t.fileName = DT.fileName; t.fileHandle = DT.fileHandle; t.filePath = DT.filePath; t.dirty = DT.dirty;
  }
  function load(t) {
    DT.doc = t.doc; DT.sel = t.sel; DT.setHistory(t.hist);
    DT.fileName = t.fileName; DT.fileHandle = t.fileHandle; DT.filePath = t.filePath; DT.dirty = t.dirty;
    DT.syncIds();
    if (t.view) Object.assign(DT.view, t.view);
  }
  // finishes what is going on in the active drawing (text editing, a half-done dimension ...)
  function settle() {
    const ta = $('textedit');
    if (DT.editingId) ta.blur();
    DT.setTool('select');
  }

  function switchTo(t) {
    if (t === active) return;
    settle();
    if (active) store(active);
    active = t;
    load(t);
    DT.setTool('select');
  }
  // a new, empty drawing in a new tab
  function add() {
    if (active) { settle(); store(active); }
    const t = make();
    tabs.push(t);
    active = t;
    DT.doc = DT.newDoc(true); DT.sel = new Set(); // round 89: with the Auto sizes standard on this PC
    DT.setHistory(DT.newHistory()); DT.resetHistory();
    DT.fileName = 'Untitled'; DT.fileHandle = null; DT.filePath = null; DT.dirty = false;
    DT.setTool('select');
    DT.fit();
    store(t);
    render();
    return t;
  }
  // an untouched new drawing: opening a file goes there instead of into another new tab
  function blank(t) {
    if (t === active) store(t);
    return !t.dirty && !t.fileHandle && t.fileName === 'Untitled' && !t.doc.shapes.length && !(t.doc.xlines || []).length;
  }
  // before a drawing is opened: a new tab, unless the active one is blank
  function fresh() { if (!blank(active)) add(); }

  // Closes tab t; asks first if it has unsaved changes. Resolves with false if the user cancelled.
  async function close(t) {
    if (t !== active) switchTo(t);
    if (DT.dirty) {
      $('closeName').textContent = DT.fileName;
      const r = await DT.ui.openDialog($('dlgCloseTab'));
      if (r === 'save') { if (!(await DT.io.save(false))) return false; }
      else if (r !== 'discard') return false;
    }
    const i = tabs.indexOf(t);
    tabs.splice(i, 1);
    active = null;
    if (!tabs.length) add();
    else switchTo(tabs[Math.min(i, tabs.length - 1)]);
    DT.clearImageCache();
    DT.prunePlans(docs());
    if (DT.backup) DT.backup.forget(t.id);
    render();
    return true;
  }

  function docs() { return tabs.map(function (t) { return t === active ? DT.doc : t.doc; }); }
  // every open drawing: { id, doc, fileName, fileHandle, dirty }, the active one up to date
  function all() {
    if (active) store(active);
    return tabs.slice();
  }

  // ---------- the tab bar ----------
  let shown = '';
  function render() {
    if (active) store(active);
    const key = tabs.map(function (t) { return t.id + (t === active ? '>' : '') + (t.dirty ? '*' : '') + t.fileName; }).join('|');
    if (key === shown) return;
    shown = key;
    bar.textContent = '';
    for (const t of tabs) {
      const el = document.createElement('div');
      el.className = 'tab' + (t === active ? ' active' : '') + (t.dirty ? ' dirty' : '');
      el.title = t.fileName + (t.dirty ? ' (not saved)' : '');
      const name = document.createElement('span');
      name.className = 'name'; name.textContent = t.fileName;
      const dot = document.createElement('i');
      dot.className = 'dot'; dot.title = 'Not saved';
      const x = document.createElement('button');
      x.className = 'x'; x.title = 'Close this drawing'; x.innerHTML = '&times;';
      x.onclick = function (e) { e.stopPropagation(); close(t); };
      el.append(name, dot, x);
      el.onmousedown = function (e) { if (e.button === 1) e.preventDefault(); };
      el.onmouseup = function (e) { if (e.button === 1) close(t); }; // middle click closes, like in browsers
      el.onclick = function () { switchTo(t); };
      bar.appendChild(el);
    }
    const plus = document.createElement('button');
    plus.id = 'tabNew'; plus.title = 'New drawing in a new tab'; plus.textContent = '+';
    plus.onclick = add;
    bar.appendChild(plus);
  }

  // ---------- joining windows ----------
  // A double-clicked file (or a Greenshot screenshot) opens a new window: Windows starts it, so it is
  // in front. A web page cannot bring its own window to the front, so instead of sending the file to
  // a window that is already open, the new window asks that one for all its drawings (with undo,
  // view and file handle) and the old window closes itself. Messages on a BroadcastChannel, which
  // all windows of the tool share (also on file://):
  //   new -> all: who        an old window that can hand over -> new: here
  //   new -> old: give       old -> new: tabs (the drawings)    new -> old: got, then old closes.
  // Without an answer the new window simply opens the file itself, as before. An old window that is
  // busy (a dialog, a file dialog, a drag, text editing) or cannot close itself does not answer.
  const channel = window.BroadcastChannel ? new BroadcastChannel('drafting-tool') : null;
  const me = 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  let moved = false; // this window has handed over its drawings
  DT.busy = 0; // file dialogs and saving in progress (io.js)

  function packTab(t) {
    return { doc: t.doc, sel: Array.from(t.sel), view: t.view, hist: t.hist, fileName: t.fileName, fileHandle: t.fileHandle, filePath: t.filePath, dirty: t.dirty };
  }
  function unpackTab(p) {
    const t = make();
    t.doc = p.doc; t.sel = new Set(p.sel); t.view = p.view; t.hist = p.hist;
    t.fileName = p.fileName; t.fileHandle = p.fileHandle; t.filePath = p.filePath || null; t.dirty = p.dirty;
    return t;
  }
  function canGive() {
    return !moved && history.length <= 1 && !DT.busy && !DT.editingId && !document.querySelector('dialog[open]');
  }
  if (channel) channel.onmessage = function (e) {
    const m = e.data || {};
    if (m.type === 'who' && canGive()) channel.postMessage({ type: 'here', from: me, to: m.from });
    else if (m.type === 'give' && m.to === me && canGive()) {
      settle();
      const list = all();
      moved = true;
      channel.postMessage({ type: 'tabs', from: me, to: m.from, tabs: list.map(packTab), active: list.indexOf(active) });
      waitFor(function (x) { return x.type === 'got' && x.to === me; }, 5000).then(function (ok) {
        if (!ok) { moved = false; return; } // the new window did not take them: keep them here
        tabs.length = 0; active = null; add(); // nothing left here that could be lost or asked about
        $('movedNote').classList.add('open');
        // the copies of the crash backup go first; then close (works for a window that only ever
        // showed the tool, history.length 1)
        (DT.backup ? DT.backup.leave() : Promise.resolve()).then(function () { window.close(); });
      });
    }
  };
  // resolves with the first message that test accepts, or null after ms
  function waitFor(test, ms) {
    return new Promise(function (resolve) {
      const on = function (e) { if (test(e.data || {})) { done(); resolve(e.data); } };
      const timer = setTimeout(function () { done(); resolve(null); }, ms);
      function done() { clearTimeout(timer); channel.removeEventListener('message', on); }
      channel.addEventListener('message', on);
    });
  }
  // In a new window opened for a file: takes over the drawings of an open window. Resolves when
  // done (true) or when there is none (false).
  async function join() {
    if (!channel) return false;
    const answer = waitFor(function (x) { return x.type === 'here' && x.to === me; }, 700);
    channel.postMessage({ type: 'who', from: me });
    const here = await answer;
    if (!here) return false;
    const got = waitFor(function (x) { return x.type === 'tabs' && x.to === me; }, 4000);
    channel.postMessage({ type: 'give', from: me, to: here.from });
    const m = await got;
    if (!m || !m.tabs.length) return false;
    const mine = active; // this window's own (blank) tab goes; its drawings come first, as they were
    settle(); store(mine);
    const list = m.tabs.map(unpackTab);
    tabs.splice(0, tabs.length);
    for (const t of list) tabs.push(t);
    active = null;
    switchTo(list[Math.max(0, m.active)]);
    channel.postMessage({ type: 'got', from: me, to: here.from });
    render();
    return true;
  }

  DT.tabs = { add: add, close: close, switchTo: switchTo, fresh: fresh, all: all, docs: docs, render: render, join: join,
    active: function () { return active; }, anyDirty: function () { return all().some(function (t) { return t.dirty; }); } };

  // the drawing that is open at the start becomes the first tab
  active = make();
  tabs.push(active);
  store(active);
  render();
})();
