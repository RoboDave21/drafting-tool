'use strict';
/*
 * backup.js - crash backup. While the drawing has unsaved changes, a copy is kept in the
 * browser's own storage (IndexedDB), a few seconds after each change. After a crash, or after
 * closing without saving, the next start offers to restore it. Saving removes it.
 *
 * Each open tab keeps its own copy and holds a lock (Web Locks API) named after it as long as it is
 * open, so another tab only offers copies of tabs that are closed. Without that API a tab counts as
 * closed when it has not marked its copy as alive for a while (browsers slow down timers in tabs in
 * the background, so this can wrongly offer a drawing that is still open). The files of plans and
 * pictures are written once (they can be large); the rest of the drawing is written when it changes.
 * Keys: <tab> = drawing without the files of plans and pictures, <tab>:alive = last sign of life,
 * <tab>:plan:<id> = the file of one plan, <tab>:img:<id> = one picture. (<tab>:bg = the background
 * of a drawing before round 14.)
 */
(function () {
  const DT = window.DT;
  const $ = function (id) { return document.getElementById(id); };
  const STORE = 'backup', EVERY = 3000, STALE = 10000; // ms
  const tab = 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const LOCK = 'drafting-tool-tab:', locks = navigator.locks && navigator.locks.query ? navigator.locks : null;
  if (locks) locks.request(LOCK + tab, function () { return new Promise(function () {}); }); // held until the tab closes or crashes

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

  // ---------- keeping the copy up to date ----------
  let last = null, lastFile = null, written = new Set(), busy = false;
  async function tick() {
    if (busy) return;
    busy = true;
    try {
      const now = Date.now();
      if (!DT.dirty) {
        if (last !== null) { await removeTab(tab); last = null; lastFile = null; written = new Set(); }
      } else {
        const d = DT.docForSave(), images = d.images, plans = d.plans;
        const doc = Object.assign({}, d, { images: {}, plans: {} });
        const text = JSON.stringify(doc) + DT.fileName;
        const newImgs = Object.keys(images).filter(function (id) { return !written.has(id); });
        const newPlans = Object.keys(plans).filter(function (id) { return !written.has(id); });
        await run('readwrite', function (st) {
          st.put(now, tab + ':alive');
          for (const id of newImgs) st.put(images[id], tab + ':img:' + id);
          for (const id of newPlans) st.put(plans[id], tab + ':plan:' + id);
          if (text !== last) st.put({ time: now, name: DT.fileName, doc: doc, imgs: Object.keys(images), plans: Object.keys(plans) }, tab);
        });
        last = text;
        newImgs.concat(newPlans).forEach(function (id) { written.add(id); });
        if (DT.fileHandle && DT.fileHandle !== lastFile) { // so Ctrl+S after a restore saves to the same file
          lastFile = DT.fileHandle;
          try { await run('readwrite', function (st) { return st.put(DT.fileHandle, tab + ':file'); }); } catch (e) { /* not every browser can store it */ }
        }
      }
    } catch (e) {
      console.warn('Backup failed', e);
    }
    busy = false;
  }

  // ---------- offering a copy after a crash ----------
  function when(t) {
    const d = new Date(t), today = new Date().toDateString() === d.toDateString();
    const hm = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return today ? 'today at ' + hm : d.toLocaleDateString() + ' at ' + hm;
  }
  async function offer(recheck) {
    const all = await getAll(), now = Date.now();
    let held = null; // names of the locks of open tabs
    if (locks) {
      try { held = new Set((await locks.query()).held.map(function (l) { return l.name; })); } catch (e) { held = null; }
    }
    const closed = [], open = [];
    for (const k in all) {
      if (k.indexOf(':') >= 0 || k === tab) continue;
      const isOpen = held ? held.has(LOCK + k) : now - (all[k + ':alive'] || 0) <= STALE;
      (isOpen ? open : closed).push(k);
    }
    // without locks, a tab that crashed just now may still look alive: look again once it would be stale
    if (!closed.length) { if (open.length && recheck && !held) setTimeout(function () { offer(false); }, STALE); return; }
    closed.sort(function (a, b) { return all[b].time - all[a].time; });
    const id = closed[0], rec = all[id];
    if (DT.dirty) return; // the user has started a new drawing in the meantime: ask on the next start
    $('restoreName').textContent = rec.name;
    $('restoreWhen').textContent = when(rec.time);
    const r = await DT.ui.openDialog($('dlgRestore'));
    if (r === 'restore') {
      const doc = rec.doc;
      if (doc.background) doc.background.data = all[id + ':bg']; // a backup from before round 14
      doc.images = {}; doc.plans = {};
      for (const i of rec.imgs) if (all[id + ':img:' + i]) doc.images[i] = all[id + ':img:' + i];
      for (const i of rec.plans || []) if (all[id + ':plan:' + i]) doc.plans[i] = all[id + ':plan:' + i];
      await DT.io.loadDoc(doc, rec.name, all[id + ':file'] || null);
      DT.dirty = true; // still not saved to a file
      DT.refresh();
      DT.toast('Drawing restored. Save it to keep it.');
    }
    if (r === 'restore' || r === 'discard') { // older copies of closed tabs are not needed any more
      for (const k of closed) await removeTab(k);
    }
  }

  if (!window.indexedDB) return;
  setInterval(tick, EVERY);
  // first open a file handed over from Windows; offer() then only asks if that left the drawing unchanged
  DT.io.ready.then(function () { return offer(true); }).catch(function (e) { console.warn('Backup check failed', e); });
  DT.backup = { tick: tick, offer: offer, all: getAll }; // for testing
})();
