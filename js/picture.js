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
  // the images the given shapes use, by id (doc: the drawing they are in, default the open one)
  DT.usedImages = function (shapes, doc) {
    const out = {}, d = doc || DT.doc;
    for (const s of shapes) if (s.type === 'image' && d.images[s.img]) out[s.img] = d.images[s.img];
    return out;
  };
  // what is written to a .dtool file: the drawing with only the images and plan files that are used
  DT.docForSave = function (doc) {
    const d = doc || DT.doc;
    return Object.assign({}, d, { images: DT.usedImages(d.shapes, d), plans: DT.usedPlans(d.shapes, d) });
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
  // What to draw for picture s (null while it is still loading): the image itself, or a copy with
  // other colours and/or see-through white. The last few copies of each image are kept, so
  // pictures sharing an image and moving the black-and-white slider stay quick.
  DT.imageSource = function (s) {
    const e = entry(s.img);
    if (!e.ready) return null;
    const tint = DT.tintOf(s);
    const key = (s.colors || '') + (s.colors === 'bw' ? ':' + DT.bwLevelOf(s) : '') + (tint ? ':' + tint : '') + (s.whiteKey ? ':white' : '');
    if (!key) return e.img;
    const vs = e.variants || (e.variants = new Map());
    let v = vs.get(key);
    if (v) vs.delete(key); // most recently used goes last
    else v = processImage(e.img, s.colors, DT.bwLevelOf(s), s.whiteKey, tint);
    vs.set(key, v);
    if (vs.size > 4) vs.delete(vs.keys().next().value);
    return v;
  };
  // resolves when all pictures of the drawing are loaded (before an export)
  DT.imagesReady = function () {
    return Promise.all(DT.doc.shapes.filter(function (s) { return s.type === 'image'; }).map(function (s) { return entry(s.img).promise; }));
  };

  // ---------- colours (pictures and the background) ----------
  // colors: '' or missing = original, 'grey', 'bw' = pure black and white (bwLevel 0..1: pixels darker
  // than this become black; higher = more black), 'invert' = light and dark swapped with the hues kept
  // (a black AutoCAD background turns white, yellow lines stay yellow).
  DT.BW_LEVEL = 0.5;
  DT.bwLevelOf = function (o) { return o && o.bwLevel != null ? o.bwLevel : DT.BW_LEVEL; };
  // Line colour (round 19): tint = '#rrggbb' gives the lines this colour after the colours above; ''
  // or missing = their own colours.
  DT.tintOf = function (o) { return o && /^#[0-9a-f]{6}$/i.test(o.tint || '') ? o.tint.toLowerCase() : ''; };
  function recolor(p, colors, level, tint) {
    const t = level * 255;
    if (colors) {
      for (let i = 0; i < p.length; i += 4) {
        const r = p[i], g = p[i + 1], b = p[i + 2];
        if (colors === 'invert') { // L -> 1 - L in HSL: max + min becomes 510 - (max + min), hue and saturation stay
          const d = 255 - Math.max(r, g, b) - Math.min(r, g, b);
          p[i] = r + d; p[i + 1] = g + d; p[i + 2] = b + d;
        } else {
          const y = 0.299 * r + 0.587 * g + 0.114 * b;
          p[i] = p[i + 1] = p[i + 2] = colors === 'bw' ? (y < t ? 0 : 255) : y;
        }
      }
    }
    if (!tint) return;
    // How much "ink" a pixel has is how far its darkest channel is from white: white stays white, black
    // and every strong colour (also the yellow of an inverted AutoCAD screenshot) take the full colour,
    // the grey edges of lines a lighter tint of it, so the lines stay smooth.
    const n = parseInt(tint.slice(1), 16), cr = n >> 16, cg = (n >> 8) & 255, cb = n & 255;
    for (let i = 0; i < p.length; i += 4) {
      const k = (255 - Math.min(p[i], p[i + 1], p[i + 2])) / 255;
      p[i] = 255 - k * (255 - cr); p[i + 1] = 255 - k * (255 - cg); p[i + 2] = 255 - k * (255 - cb);
    }
  }
  // changes the colours of a canvas in place, in strips so a huge plan needs little extra memory
  DT.recolorCanvas = function (c, colors, level, tint) {
    if (!colors && !tint) return c;
    const cx = c.getContext('2d', { willReadFrequently: true }), rows = Math.max(1, Math.floor(4e6 / c.width));
    for (let y = 0; y < c.height; y += rows) {
      const h = Math.min(rows, c.height - y), d = cx.getImageData(0, y, c.width, h);
      recolor(d.data, colors, level, tint);
      cx.putImageData(d, 0, y);
    }
    return c;
  };

  // "Transparent white": near-white pixels become see-through, light edges partly. The white is
  // taken out of the colour of those edges, so lines stay crisp on the plan underneath.
  const LO = 12, HI = 60; // how far the darkest colour channel is from white (0..255)
  function whiteToAlpha(p) {
    for (let i = 0; i < p.length; i += 4) {
      const dist = 255 - Math.min(p[i], p[i + 1], p[i + 2]);
      if (dist >= HI) continue;
      const a = dist <= LO ? 0 : (dist - LO) / (HI - LO);
      if (a > 0) for (let k = 0; k < 3; k++) p[i + k] = Math.max(0, 255 - (255 - p[i + k]) / a);
      p[i + 3] = Math.round(p[i + 3] * a);
    }
  }
  // a copy of the image with other colours and line colour (first) and see-through white (then)
  function processImage(img, colors, level, white, tint) {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth || img.width; c.height = img.naturalHeight || img.height;
    const cx = c.getContext('2d', { willReadFrequently: true });
    cx.drawImage(img, 0, 0);
    const d = cx.getImageData(0, 0, c.width, c.height);
    if (colors || tint) recolor(d.data, colors, level, tint);
    if (white) whiteToAlpha(d.data);
    cx.putImageData(d, 0, 0);
    return c;
  }

  // ---------- adding pictures ----------
  // frame: centre and size in world units. img: the image or canvas if it is already loaded.
  // extra: more settings of the new picture (a piece cut out of the plan takes the plan's colours).
  DT.addPicture = function (data, pw, ph, frame, img, extra) {
    const id = DT.addImage(data, pw, ph);
    entry(id, img);
    const s = Object.assign({ id: DT.newId(), type: 'image', img: id, x: frame.x, y: frame.y, w: frame.w, h: frame.h, rot: 0,
      crop: FULL.slice(), opacity: 1, whiteKey: false, lockAspect: true }, extra);
    DT.firstOrigin(s);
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
    if (!s || !DT.isPic(s)) return;
    if (s.locked) return DT.toast((s.type === 'plan' ? 'The plan' : 'The picture') + ' is locked. Unlock it to crop it.');
    DT.setTool('crop');
    DT.sel = new Set([s.id]);
    DT.cropId = s.id;
    DT.refresh();
  };
  DT.resetCrop = function (s) {
    if (!s || !DT.isPic(s)) return;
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

  // ---------- Cut, Copy and Paste in the right-click menu (round 18) ----------
  // Copy and Cut fire the same copy and cut events as Ctrl+C / Ctrl+X (allowed right after a click), so
  // the system clipboard gets the shapes too; if the browser refuses, only the tool keeps them.
  DT.menuCopy = function (cut) {
    let done = false;
    try { done = document.execCommand(cut ? 'cut' : 'copy'); } catch (e) { done = false; }
    if (!done) { DT.copy(); if (cut) DT.deleteSel(); }
  };
  // The browser lets a page read the system clipboard only through Ctrl+V, or with the user's permission
  // (Edge asks once: "See text and images copied to the clipboard"). Paste in the menu tries that to get a
  // screenshot; shapes copied in the tool come from the tool's own copy. sp: the screen point that
  // becomes the middle of what is pasted.
  DT.clipReadable = function () {
    if (!(navigator.clipboard && navigator.clipboard.read)) return Promise.resolve(false);
    if (!(navigator.permissions && navigator.permissions.query)) return Promise.resolve(true);
    return navigator.permissions.query({ name: 'clipboard-read' }).then(function (p) { return p.state !== 'denied'; }, function () { return true; });
  };
  DT.menuPaste = async function (sp) {
    const at = DT.fromScreen(sp);
    let image = null, ours = false, failed = false;
    if (await DT.clipReadable()) {
      try {
        for (const item of await navigator.clipboard.read()) {
          if (item.types.indexOf('text/plain') >= 0) {
            const t = await (await item.getType('text/plain')).text();
            if (/from the Drafting Tool$/.test(t)) ours = true; // shapes copied in the tool (its own format cannot be read here)
          }
          const type = item.types.find(function (x) { return /^image\//.test(x); });
          if (type && !ours) image = await item.getType(type);
        }
      } catch (e) { failed = true; }
    } else failed = true;
    if (image) {
      return DT.addPictureFile(new File([image], 'screenshot.png', { type: image.type }), sp).then(function () {
        DT.toast('Picture pasted. Use "Resize" to bring it to its real size.', 6000);
      }, function (e) { DT.toast(e.message); });
    }
    if (DT.canPaste()) return DT.paste(null, at);
    DT.toast(failed ? 'The browser did not allow reading the clipboard here. Press Ctrl+V to paste a screenshot.' : ours
      ? 'These shapes were copied in another window. Press Ctrl+V to paste them.' : 'There is nothing to paste.', 7000);
  };
})();
