'use strict';
/*
 * picture.js - pictures as drawing objects: the image store of the document, loading and
 * caching the images, "transparent white", cropping, pasting screenshots, and copy / paste of
 * shapes through the system clipboard (so they also go into a drawing in another browser tab).
 *
 * The data of each image (a data URL) is stored once in DT.doc.images[id]; picture shapes only
 * hold the id. So undo steps and copies stay small. Images are never removed while editing
 * (undo may need them again); saving writes only the ones that are used.
 */
(function () {
  const DT = window.DT;
  const FULL = [0, 0, 1, 1];

  // ---------- image store ----------
  DT.addImage = function (data, pw, ph) {
    const id = 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); // unique, also across drawings
    DT.doc.images[id] = { data: data, w: pw, h: ph };
    return id;
  };
  // the images the given shapes use, by id
  DT.usedImages = function (shapes) {
    const out = {};
    for (const s of shapes) if (s.type === 'image' && DT.doc.images[s.img]) out[s.img] = DT.doc.images[s.img];
    return out;
  };
  // what is written to a .dtool file: the drawing with only the images that are used
  DT.docForSave = function () {
    return Object.assign({}, DT.doc, { images: DT.usedImages(DT.doc.shapes) });
  };

  // ---------- loaded images ----------
  const cache = new Map(); // image id -> { img, ready, white, promise }
  function entry(id, img) {
    let e = cache.get(id);
    if (e) return e;
    if (img) { // already loaded (pasted or cut out of the plan)
      e = { img: img, ready: true, promise: Promise.resolve() };
    } else {
      const rec = DT.doc.images[id];
      e = { img: new Image(), ready: false };
      e.promise = new Promise(function (resolve) {
        if (!rec) return resolve();
        e.img.onload = function () { e.ready = true; DT.requestRender(); resolve(); };
        e.img.onerror = function () { resolve(); };
        e.img.src = rec.data;
      });
    }
    cache.set(id, e);
    return e;
  }
  DT.clearImageCache = function () { cache.clear(); };
  // what to draw for picture s (null while it is still loading)
  DT.imageSource = function (s) {
    const e = entry(s.img);
    if (!e.ready) return null;
    if (!s.whiteKey) return e.img;
    if (!e.white) e.white = whiteToAlpha(e.img);
    return e.white;
  };
  // resolves when all pictures of the drawing are loaded (before an export)
  DT.imagesReady = function () {
    return Promise.all(DT.doc.shapes.filter(function (s) { return s.type === 'image'; }).map(function (s) { return entry(s.img).promise; }));
  };

  // "Transparent white": near-white pixels become see-through, light edges partly. The white is
  // taken out of the colour of those edges, so lines stay crisp on the plan underneath.
  const LO = 12, HI = 60; // how far the darkest colour channel is from white (0..255)
  function whiteToAlpha(img) {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth || img.width; c.height = img.naturalHeight || img.height;
    const cx = c.getContext('2d', { willReadFrequently: true });
    cx.drawImage(img, 0, 0);
    const d = cx.getImageData(0, 0, c.width, c.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const dist = 255 - Math.min(p[i], p[i + 1], p[i + 2]);
      if (dist >= HI) continue;
      const a = dist <= LO ? 0 : (dist - LO) / (HI - LO);
      if (a > 0) for (let k = 0; k < 3; k++) p[i + k] = Math.max(0, 255 - (255 - p[i + k]) / a);
      p[i + 3] = Math.round(p[i + 3] * a);
    }
    cx.putImageData(d, 0, 0);
    return c;
  }

  // ---------- adding pictures ----------
  // frame: centre and size in world units. img: the image or canvas if it is already loaded.
  DT.addPicture = function (data, pw, ph, frame, img) {
    const id = DT.addImage(data, pw, ph);
    entry(id, img);
    const s = { id: DT.newId(), type: 'image', img: id, x: frame.x, y: frame.y, w: frame.w, h: frame.h, rot: 0,
      crop: FULL.slice(), opacity: 1, whiteKey: false, lockAspect: true };
    DT.doc.shapes.push(s);
    DT.setTool('select');
    DT.sel = new Set([s.id]);
    DT.commit();
    return s;
  };
  // A pasted, dropped or handed-over picture, as large as it was on the screen, centred on screen
  // point sp (default: the middle of the view). Resolves with the new shape.
  DT.addPictureFile = function (file, sp) {
    return new Promise(function (resolve, reject) {
      const r = new FileReader();
      r.onload = function () {
        const img = new Image();
        img.onload = function () {
          const k = 1 / (DT.view.zoom * (window.devicePixelRatio || 1)); // one image pixel = one screen pixel
          const c = DT.fromScreen(sp || { x: DT.canvas.clientWidth / 2, y: DT.canvas.clientHeight / 2 });
          resolve(DT.addPicture(r.result, img.naturalWidth, img.naturalHeight, { x: c.x, y: c.y, w: img.naturalWidth * k, h: img.naturalHeight * k }, img));
        };
        img.onerror = function () { reject(new Error('This picture could not be read.')); };
        img.src = r.result;
      };
      r.onerror = function () { reject(r.error); };
      r.readAsDataURL(file);
    });
  };
  function pasteImageFile(file) {
    DT.addPictureFile(file).then(function () {
      DT.toast('Picture pasted. Use "Resize" to bring it to its real size.', 6000);
    }, function (e) { DT.toast(e.message); });
  }

  // ---------- cropping ----------
  // The whole image (also the cropped-away part) in the shape's own coordinates: left, top, size.
  // crop = [left, top, right, bottom] as fractions of the whole image. A mirrored picture (flip)
  // shows the image mirrored in its own x: imageSpace = true gives the frame before mirroring, in
  // which x runs along the image's own left-right (local x times -1 when flipped).
  DT.fullFrame = function (s, imageSpace) {
    const c = s.crop || FULL, fw = s.w / (c[2] - c[0]), fh = s.h / (c[3] - c[1]);
    const x = -s.w / 2 - c[0] * fw;
    return { x: s.flip && !imageSpace ? -x - fw : x, y: -s.h / 2 - c[1] * fh, w: fw, h: fh };
  };
  // Crops picture t to c; o is t at the start of the change. The image itself does not move.
  DT.setCrop = function (t, o, c) {
    const f = DT.fullFrame(o, true), mx = f.x + ((c[0] + c[2]) / 2) * f.w;
    t.crop = c.slice();
    t.w = (c[2] - c[0]) * f.w; t.h = (c[3] - c[1]) * f.h;
    const m = DT.toWorld(o, { x: o.flip ? -mx : mx, y: f.y + ((c[1] + c[3]) / 2) * f.h });
    t.x = m.x; t.y = m.y;
  };
  DT.isCropped = function (s) { const c = s.crop || FULL; return c[0] > 0 || c[1] > 0 || c[2] < 1 || c[3] < 1; };
  DT.startCrop = function (s) {
    if (!s || s.type !== 'image') return;
    if (s.locked) return DT.toast('The picture is locked. Unlock it to crop it.');
    DT.setTool('crop');
    DT.sel = new Set([s.id]);
    DT.cropId = s.id;
    DT.refresh();
  };
  DT.resetCrop = function (s) {
    if (!s || s.type !== 'image') return;
    DT.setCrop(s, DT.clone(s), FULL);
    DT.commit();
  };

  // ---------- clipboard ----------
  // Ctrl+C puts the selected shapes, their pictures and the drawing scale on the system clipboard
  // (in a format of our own, plus a short text for other programs). Ctrl+V pastes them, or a
  // picture if the clipboard holds an image (a screenshot), keeping the real size of shapes that
  // come from a drawing with another scale.
  const TYPE = 'application/x-drafting-tool';
  function ignore(e) {
    const t = e.target;
    return !!document.querySelector('dialog[open]') || !!(t && t.closest && t.closest('input, textarea, select'));
  }
  function writeClip(e) {
    const clip = DT.copy();
    if (!clip || !e.clipboardData) return;
    e.preventDefault();
    e.clipboardData.setData(TYPE, JSON.stringify(clip));
    e.clipboardData.setData('text/plain', clip.shapes.length + (clip.shapes.length === 1 ? ' shape' : ' shapes') + ' from the Drafting Tool');
  }
  document.addEventListener('copy', function (e) {
    if (ignore(e) || !DT.sel.size) return;
    writeClip(e);
  });
  document.addEventListener('cut', function (e) {
    if (ignore(e) || !DT.sel.size) return;
    writeClip(e);
    DT.deleteSel();
  });
  document.addEventListener('paste', function (e) {
    if (ignore(e)) return;
    e.preventDefault();
    const cd = e.clipboardData;
    let clip = null;
    try { clip = cd && cd.getData(TYPE) ? JSON.parse(cd.getData(TYPE)) : null; } catch (err) { clip = null; }
    if (clip && Array.isArray(clip.shapes)) return DT.paste(clip);
    const item = cd && Array.from(cd.items).find(function (i) { return i.kind === 'file' && /^image\//.test(i.type); });
    if (item) return pasteImageFile(item.getAsFile());
    DT.paste(); // whatever was copied inside the tool last
  });
})();
