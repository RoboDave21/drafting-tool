'use strict';
/*
 * backup.js - crash backup. While a drawing has unsaved changes, a copy is kept in the
 * browser's own storage (IndexedDB), a few seconds after each change. After a crash, or after
 * closing without saving, the next start offers to restore it. Saving removes it.
 *
 * Since round 16d every open drawing is kept, saved ones too (dirty: false), so reloading the window
 * (Ctrl+R, F5, for example to get a new version of the tool) opens all its drawings again without a
 * question: the window keeps its id in sessionStorage, which lives as long as the window. Copies of
 * saved drawings of closed windows are deleted quietly; only unsaved ones are offered.
 *
 * The desktop app with Settings, Files, "Reopen last drawings" on (round 108, on by default): at start
 * the drawings of the window that closed last open again without a question, in their order, the
 * active one in front: saved ones from their files (by path, so a change made elsewhere is seen),
 * unsaved ones from their copy here (a drawing that was never kept here cannot come back).
 *
 * Each open window (browser tab or app window) keeps a copy of each of its drawings (tabs inside
 * the tool, tabs.js) and holds a lock (Web Locks API) named after the window as long as it is open,
 * so another window only offers copies of windows that are closed. Without that API a window counts
 * as closed when it has not marked itself as alive for a while (browsers slow down timers in tabs in
 * the background, so this can wrongly offer a drawing that is still open). The files of plans and
 * pictures are written once (they can be large); the rest of a drawing is written when it changes.
 * Keys: <win>.<tab> = a drawing without the files of plans and pictures (with win: <win>),
 * <win>:alive = last sign of life of the window, <win>.<tab>:plan:<id> = the file of one plan,
 * <win>.<tab>:img:<id> = one picture. Before round 14 a window had one drawing under <win> (no win
 * field) and <win>:bg held its background; such copies are still offered.
 */
(function () {
  const DT = window.DT;
  const $ = function (id) { return document.getElementById(id); };
  const STORE = 'backup', EVERY = 3000, STALE = 10000; // ms
  let win = null;
  try { win = sessionStorage.getItem('dt.win'); } catch (e) { /* storage not available */ }
  const reloaded = !!win; // this window was reloaded: its drawings are still stored under its id
  if (!win) {
    win = 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    try { sessionStorage.setItem('dt.win', win); } catch (e) { /* storage not available */ }
  }
  const LOCK = 'drafting-tool-tab:', locks = navigator.locks && navigator.locks.query ? navigator.locks : null;
  if (locks) locks.request(LOCK + win, function () { return new Promise(function () {}); }); // held until the window closes or crashes

  let dbp = null;
  function db() {
    if (!dbp) {
      dbp = new Promise(function (resolve, reject) {
        const r = indexedDB.open('drafting-tool', 1);
        r.onupgradeneeded = function () { r.result.createObjectStore(STORE); };
        r.onsuccess = function () { resolve(r.result); };
        r.onerror = function () { reject(r.error); };
      });
    }
    return dbp;
  }
  // runs fn(store) in one transaction; resolves with the result of the request fn returns
  function run(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (resolve, reject) {
        const t = d.transaction(STORE, mode), r = fn(t.objectStore(STORE));
        t.oncomplete = function () { resolve(r ? r.result : undefined); };
        t.onerror = t.onabort = function () { reject(t.error); };
      });
    });
  }
  function getAll() { // { key: value } of everything stored
    return run('readonly', function (st) { return st.getAllKeys(); }).then(function (keys) {
      return run('readonly', function (st) { return st.getAll(); }).then(function (vals) {
        const out = {};
        keys.forEach(function (k, i) { out[k] = vals[i]; });
        return out;
      });
    });
  }
  function removeTab(id) {
    return run('readwrite', function (st) {
      st.delete(id);
      return st.delete(IDBKeyRange.bound(id + ':', id + ':￿'));
    });
  }

  // ---------- keeping the copies up to date ----------
  const state = new Map(); // tab id -> { last, written, file }: what is stored of that drawing
  let busy = false, started = false; // started: after a reload, once the drawings are open again
  async function tick() {
    if (busy || !started) return;
    busy = true;
    try {
      const now = Date.now(), tabs = DT.tabs.all(), act = DT.tabs.active();
      for (let i = 0; i < tabs.length; i++) {
        const t = tabs[i], key = win + '.' + t.id;
        let st = state.get(t.id);
        if (!st) state.set(t.id, st = { last: null, written: new Set(), file: null });
        const d = DT.docForSave(t.doc), images = d.images, plans = d.plans;
        const doc = Object.assign({}, d, { images: {}, plans: {} });
        const more = { dirty: t.dirty, order: i, active: t === act, view: t.view, path: t.filePath || null };
        const text = JSON.stringify(doc) + t.fileName + JSON.stringify(more);
        const newImgs = Object.keys(images).filter(function (id) { return !st.written.has(id); });
        const newPlans = Object.keys(plans).filter(function (id) { return !st.written.has(id); });
        await run('readwrite', function (o) {
          for (const id of newImgs) o.put(images[id], key + ':img:' + id);
          for (const id of newPlans) o.put(plans[id], key + ':plan:' + id);
          if (text !== st.last) o.put(Object.assign({ time: now, name: t.fileName, win: win, doc: doc, imgs: Object.keys(images), plans: Object.keys(plans) }, more), key);
        });
        st.last = text;
        newImgs.concat(newPlans).forEach(function (id) { st.written.add(id); });
        if (t.fileHandle && t.fileHandle !== st.file) { // so Ctrl+S after a restore saves to the same file
          st.file = t.fileHandle;
          const h = t.fileHandle;
          try { await run('readwrite', function (o) { return o.put(h, key + ':file'); }); } catch (e) { /* not every browser can store it */ }
        }
      }
      if (state.size) await run('readwrite', function (o) { return o.put(now, win + ':alive'); });
      else await run('readwrite', function (o) { return o.delete(win + ':alive'); });
    } catch (e) {
      console.warn('Backup failed', e);
    }
    busy = false;
  }
  // a tab was closed (saved or not): its copy goes
  function forget(id) {
    if (!state.has(id)) return;
    state.delete(id);
    removeTab(win + '.' + id).catch(function () {});
  }

  // ---------- after a reload: the drawings of this window open again ----------
  function docOf(all, id) {
    const rec = all[id], doc = rec.doc;
    if (doc.background) doc.background.data = all[id + ':bg']; // a backup from before round 14
    doc.images = {}; doc.plans = {};
    for (const i of rec.imgs) if (all[id + ':img:' + i]) doc.images[i] = all[id + ':img:' + i];
    for (const i of rec.plans || []) if (all[id + ':plan:' + i]) doc.plans[i] = all[id + ':plan:' + i];
    return doc;
  }
  async function reopen() {
    if (!reloaded) return;
    const all = await getAll();
    let mine = Object.keys(all).filter(function (k) { return k.indexOf(':') < 0 && all[k].win === win; });
    const empty = function (r) { return r.dirty === false && r.name === 'Untitled' && !r.doc.shapes.length && !(r.doc.xlines || []).length; };
    for (const k of mine.filter(function (k) { return empty(all[k]); })) await removeTab(k); // nothing to bring back
    mine = mine.filter(function (k) { return !empty(all[k]); });
    if (!mine.length) return;
    mine.sort(function (a, b) { return (all[a].order || 0) - (all[b].order || 0); });
    let act = null;
    for (const k of mine) {
      const rec = all[k];
      await DT.io.loadDoc(docOf(all, k), rec.name, all[k + ':file'] || null, rec.path || null);
      DT.dirty = rec.dirty !== false;
      if (rec.view) { Object.assign(DT.view, rec.view); DT.keepZoom(); } // round 137: within the zoom limits
      if (rec.active) act = DT.tabs.active();
    }
    for (const k of mine) await removeTab(k); // written again under the new tabs by the next tick
    if (act) DT.tabs.switchTo(act);
    DT.refresh();
    DT.toast(mine.length > 1 ? 'Your ' + mine.length + ' drawings are open again (undo starts afresh).' : 'Your drawing is open again (undo starts afresh).', 4000);
  }

  // ---------- the desktop app: the drawings that were open when it closed ----------
  async function lockHeld(w) {
    if (!locks) return false;
    try { return (await locks.query()).held.some(function (l) { return l.name === LOCK + w; }); } catch (e) { return false; }
  }
  async function reopenLast() {
    const N = window.dtNative;
    if (reloaded || !N || !N.reopen || !N.files) return;
    const all = await getAll();
    const keys = Object.keys(all).filter(function (k) { return k.indexOf(':') < 0 && all[k].win && all[k].win !== win; });
    if (!keys.length) return;
    const w = all[keys.reduce(function (a, k) { return all[k].time > all[a].time ? k : a; })].win; // the window that closed last
    if (await lockHeld(w)) return;
    const empty = function (r) { return r.dirty === false && r.name === 'Untitled' && !r.path && !r.doc.shapes.length && !(r.doc.xlines || []).length; };
    const mine = keys.filter(function (k) { return all[k].win === w; }).sort(function (a, b) { return (all[a].order || 0) - (all[b].order || 0); });
    let act = null, unsaved = 0;
    const missing = [];
    for (const k of mine) {
      const rec = all[k];
      if (empty(rec)) continue;
      if (rec.dirty === false && rec.path) { // saved: from its file
        const r = await N.files.read(rec.path, true);
        if (!r || r.missing || r.error) { missing.push(rec.name); continue; }
        await DT.io.openRead(r);
      } else { // unsaved (or saved without a path, the browser's way): from the copy kept here
        await DT.io.loadDoc(docOf(all, k), rec.name, all[k + ':file'] || null, rec.path || null);
        DT.dirty = rec.dirty !== false;
        if (DT.dirty) unsaved++;
      }
      if (rec.view) { Object.assign(DT.view, rec.view); DT.keepZoom(); } // round 137: within the zoom limits
      if (rec.active) act = DT.tabs.active();
    }
    for (const k of mine) await removeTab(k); // written again under the new tabs by the next tick
    await run('readwrite', function (o) { return o.delete(w + ':alive'); }).catch(function () {});
    if (act) DT.tabs.switchTo(act);
    DT.refresh();
    if (missing.length) DT.toast('Not found, so not opened again: ' + missing.join(', ') + '.', 8000);
    else if (unsaved) DT.toast(unsaved > 1 ? unsaved + ' drawings are not saved yet.' : 'One drawing is not saved yet.', 4000);
  }

  // ---------- offering a copy after a crash ----------
  function when(t) {
    const d = new Date(t), today = new Date().toDateString() === d.toDateString();
    const hm = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return today ? 'today at ' + hm : d.toLocaleDateString() + ' at ' + hm;
  }
  async function offer(recheck) {
    const all = await getAll(), now = Date.now();
    let held = null; // names of the locks of open windows
    if (locks) {
      try { held = new Set((await locks.query()).held.map(function (l) { return l.name; })); } catch (e) { held = null; }
    }
    const closed = [], open = [], saved = [];
    for (const k in all) {
      if (k.indexOf(':') >= 0) continue;
      const w = all[k].win || k; // a copy from before round 14 is its own window
      if (w === win) continue;
      const isOpen = held ? held.has(LOCK + w) : now - (all[w + ':alive'] || 0) <= STALE;
      if (isOpen) open.push(k);
      else if (all[k].dirty === false) saved.push(k); // saved in a file: nothing to offer
      else closed.push(k);
    }
    for (const k of saved) await removeTab(k);
    // without locks, a window that crashed just now may still look alive: look again once it would be stale
    if (!closed.length) { if (open.length && recheck && !held) setTimeout(function () { offer(false); }, STALE); return; }
    closed.sort(function (a, b) { return all[a].time - all[b].time; }); // oldest first, the newest ends up in front
    if (DT.dirty) return; // the user has started a new drawing in the meantime: ask on the next start
    const names = closed.map(function (k) { return all[k].name; });
    $('restoreWhat').textContent = names.length > 1 ? names.length + ' drawings' : 'The drawing';
    $('restoreName').textContent = names.join(', ');
    $('restoreVerb').textContent = names.length > 1 ? 'were' : 'was';
    $('restoreWhen').textContent = when(all[closed[closed.length - 1]].time);
    const r = await DT.ui.openDialog($('dlgRestore'));
    if (r === 'restore') {
      for (const id of closed) {
        const rec = all[id];
        await DT.io.loadDoc(docOf(all, id), rec.name, all[id + ':file'] || null, rec.path || null);
        DT.dirty = true; // still not saved to a file
      }
      DT.refresh();
      DT.toast(closed.length > 1 ? 'Drawings restored, each in its own tab. Save them to keep them.' : 'Drawing restored. Save it to keep it.');
    }
    if (r === 'restore' || r === 'discard') { // older copies of closed windows are not needed any more
      for (const k of closed) {
        await removeTab(k);
        const w = all[k].win;
        if (w) await run('readwrite', function (o) { return o.delete(w + ':alive'); });
      }
    }
  }

  if (!window.indexedDB) { DT.io.handed(); return; }
  setInterval(tick, EVERY);
  // the last changes before a reload or closing: written while the browser asks about unsaved changes
  window.addEventListener('beforeunload', function () { tick(); });
  // first the drawings of a reloaded window (or, in the desktop app, of the last start), then the files Windows handed
  // over (electron/files.js); offer() then only asks if that left the drawing unchanged
  reopen().then(reopenLast).catch(function (e) { console.warn('Reopening failed', e); })
    .then(function () { started = true; return DT.io.handed(); })
    .then(function () { return offer(true); }).catch(function (e) { console.warn('Backup check failed', e); });
  DT.backup = { tick: tick, offer: offer, forget: forget, all: getAll }; // tick, offer, all: for testing
})();
