'use strict';
/*
 * tools-pointers.js - our own mouse pointers (round 34, moved out of tools.js in round 73): cursorSvg, cursorCss, the
 * turning pointer (rotateCursor), the Copy style brush and eyedropper, the open and gripping hand (DT.PAN_CURSOR,
 * DT.PAN_DRAG_CURSOR), the double arrows of size handles (resizeCursor). No state. Loads before tools.js, trim.js and
 * picedit.js, which use DT.cursorSvg while they load. Every pointer follows docs/design/pointers.md.
 */
(function () {
  const DT = window.DT, T = DT.toolsShared || (DT.toolsShared = {}); // what tools.js and the tools-*.js files share (round 73)

  // Mouse pointer over a handle, like in other programs: double arrows along the direction a size
  // handle pulls (turned with the shape), a round arrow on turning handles, a cross on line ends.
  // Our own pointers (round 34, his wish: like Windows' own, not grainy): white with a crisp black edge and the size and
  // weight of Windows' resize arrows, like the "Windows Aero" pointers his Windows uses (white with a black edge; the
  // standard pointers stay the browser's). Each is drawn on a 32 px square for every screen scaling in CURSOR_SCALES
  // (image-set): coordinates are given at 100 % and rounded to whole screen pixels of that scaling, the black edge is
  // 1 px (2 px from 200 %), so the pointer is as sharp at 150 % as at 100 %. The parts melt into one outline: all of
  // them are drawn black and a little larger first, then white. The hot spot is in CSS pixels (the middle, 16 16).
  // Parts: r: [x0, y0, x1, y1, corner radius] a rectangle, p: [[x, y] …] a polygon, l: [x0, y0, x1, y1, width] a thick
  // line with round ends, a: [cx, cy, r, from°, to°, width] an arc, cut: [x, y0, x, y1] a black gap (between fingers),
  // vl: [x, y0, y1] / hl: [y, x0, x1] a hairline one edge width wide (the crosshair of the sign pointers, round 113).
  // A polygon with snap: true has its corners rounded to whole screen pixels like the rectangles (round 54b).
  const CURSOR_SCALES = [1, 1.25, 1.5, 2, 3];
  function cursorSvg(parts, k, turn) {
    const n = Math.round(32 * k), e = Math.max(1, Math.floor(k)), R = function (v) { return Math.round(v * k); }, F = function (v) { return +(v * k).toFixed(2); };
    let black = '', white = '', cuts = '';
    for (const q of parts) {
      if (q.r) {
        const x = R(q.r[0]), y = R(q.r[1]), el = '<rect x="' + x + '" y="' + y + '" width="' + (R(q.r[2]) - x) + '" height="' + (R(q.r[3]) - y) + '" rx="' + F(q.r[4] || 0) + '"/>';
        black += el; white += el;
      } else if (q.p) {
        const P = q.snap ? R : F; // snap: the corners on whole screen pixels (round 54b, the brush's straight edges stay crisp)
        const el = '<path d="M' + q.p.map(function (c) { return P(c[0]) + ' ' + P(c[1]); }).join('L') + 'Z"/>';
        black += el; white += el;
      } else if (q.l || q.a) {
        let d;
        if (q.l) d = 'M' + F(q.l[0]) + ' ' + F(q.l[1]) + 'L' + F(q.l[2]) + ' ' + F(q.l[3]);
        else {
          const c = q.a, at = function (deg) { const t = (deg * Math.PI) / 180; return F(c[0] + c[2] * Math.cos(t)) + ' ' + F(c[1] + c[2] * Math.sin(t)); };
          d = 'M' + at(c[3]) + 'A' + F(c[2]) + ' ' + F(c[2]) + ' 0 0 1 ' + at(c[4]);
        }
        const w = (q.l ? q.l[4] : q.a[5]) * k;
        black += '<path d="' + d + '" fill="none" stroke-width="' + (w + 2 * e) + '"/>';
        white += '<path d="' + d + '" fill="none" stroke="#fff" stroke-width="' + w + '"/>';
      } else if (q.vl || q.hl) { // a hairline (round 113): one edge width wide at every scaling, its left / top on a whole screen pixel
        const c = q.vl || q.hl, a = R(c[0]), b0 = R(c[1]), b1 = R(c[2]);
        const el = q.vl ? '<rect x="' + a + '" y="' + b0 + '" width="' + e + '" height="' + (b1 - b0) + '"/>' : '<rect x="' + b0 + '" y="' + a + '" width="' + (b1 - b0) + '" height="' + e + '"/>';
        black += el; white += el;
      } else if (q.cut) {
        const x = R(q.cut[0]), y = R(q.cut[1]);
        cuts += '<rect x="' + x + '" y="' + y + '" width="' + e + '" height="' + (R(q.cut[3]) - y) + '"/>';
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + n + '" height="' + n + '" viewBox="0 0 ' + n + ' ' + n + '" stroke-linecap="round" stroke-linejoin="round">' +
      '<g' + (turn ? ' transform="rotate(' + turn + ' ' + n / 2 + ' ' + n / 2 + ')"' : '') + '>' +
      '<g fill="#000" stroke="#000" stroke-width="' + 2 * e + '">' + black + '</g><g fill="#fff" stroke="none">' + white + '</g><g fill="#000">' + cuts + '</g></g></svg>';
  }
  DT.cursorSvg = cursorSvg; // for tests
  function cursorCss(parts, fallback, turn, hot) { // hot: the hot spot in CSS px ('x y'), else the middle (round 54b)
    const set = CURSOR_SCALES.map(function (k) { return 'url("data:image/svg+xml,' + encodeURIComponent(cursorSvg(parts, k, turn)) + '") ' + k + 'x'; }).join(', ');
    hot = hot || '16 16';
    for (const f of ['image-set', '-webkit-image-set']) {
      const v = f + '(' + set + ') ' + hot + ', ' + fallback;
      if (window.CSS && CSS.supports('cursor', v)) return v;
    }
    return 'url("data:image/svg+xml,' + encodeURIComponent(cursorSvg(parts, 1, turn)) + '") ' + hot + ', ' + fallback; // a browser without image-set
  }
  // Turning handles (round 34): a curved double-headed arrow around the middle of what turns, turned towards the handle
  // (deg: the direction from the middle to the handle, 0 = up, clockwise), in 15° steps
  const ROT_PARTS = (function () {
    const cx = 16, cy = 23, r = 10, out = [{ a: [cx, cy, r, -140, -40, 2] }];
    for (const end of [[-140, -1], [-40, 1]]) { // the heads, along the arc beyond its ends
      const t = (end[0] * Math.PI) / 180, px = cx + r * Math.cos(t), py = cy + r * Math.sin(t);
      const dx = -Math.sin(t) * end[1], dy = Math.cos(t) * end[1], nx = dy, ny = -dx;
      out.push({ p: [[px + dx * 5.5, py + dy * 5.5], [px - dx + nx * 4.5, py - dy + ny * 4.5], [px - dx - nx * 4.5, py - dy - ny * 4.5]] });
    }
    return out;
  })();
  const rotCursors = {};
  function rotateCursor(deg) {
    const a = ((Math.round((deg || 0) / 15) * 15) % 360 + 360) % 360;
    return rotCursors[a] || (rotCursors[a] = cursorCss(ROT_PARTS, 'crosshair', a));
  }
  DT.rotateCursor = rotateCursor;
  // Copy style (round 24b; round 34 a paint roller like its button) over the object that would get the style. Round 54b (his
  // wish: a brush, not a roller, like the button): a flat brush standing upright, a narrow handle, the band, the bristles with
  // two V notches (three tufts); each part its own outline, so a black line runs between them; the hot spot is the middle tuft's
  // tip, where the brush touches the object (the roller's was the middle of the roller)
  const BRUSH_PARTS = [{ r: [14, 2, 18, 11, 2] }, { r: [9, 12, 23, 16] },
    { p: [[9, 17], [23, 17], [23, 24], [20, 21], [16, 24], [12, 21], [9, 24]], snap: true }];
  const BRUSH_CURSOR = cursorCss(BRUSH_PARTS, 'pointer', 0, '16 24');
  DT.BRUSH_CURSOR = BRUSH_CURSOR; // for tests
  // Copy style's pick step (round 38): an eyedropper over the object whose style a click takes (take = eyedropper, give =
  // brush, round 54b; the roller before); the hot spot is its tip
  const PICK_CURSOR = cursorCss([{ l: [17.5, 14.5, 23, 9, 3] }, { l: [21, 7, 25, 11, 3] }, { l: [24.5, 7.5, 27, 5, 5] }, { l: [16, 16, 18, 14, 1.5] }], 'pointer');
  DT.PICK_CURSOR = PICK_CURSOR; // for tests
  // Round 113 (his choice from the pointer table: "see which function I am in from the look of the mouse"): Rotate by
  // reference, Resize (by a length or a factor) and Measure show a crosshair with a small sign at its lower right, like the
  // pick box of Cut / Extend / Offset (trim.js). The cross: hairlines through the hot spot's pixel (16 16), arms 9 px (19 across, like Windows'), so
  // its middle is one sharp screen pixel at every scaling; the sign echoes the function's button icon.
  const CROSS = [{ vl: [16, 7, 26] }, { hl: [16, 7, 26] }];
  const SIGN_PARTS = { // in the lower right square from 20 20, clear of the arms; 1 px lines on half pixels, arc extremes on half pixels
    // a turning arrow: straight sides with round corners (a 9 px circle stayed grey at 100 %), the head pointing back
    rotref: [{ l: [21.5, 26.5, 21.5, 22.5, 1] }, { a: [23.5, 22.5, 2, 180, 270, 1] }, { l: [23.5, 20.5, 27.5, 20.5, 1] }, { a: [27.5, 22.5, 2, 270, 360, 1] },
      { l: [29.5, 22.5, 29.5, 26.5, 1] }, { a: [27.5, 26.5, 2, 0, 90, 1] }, { l: [27.5, 28.5, 26, 28.5, 1] }, { p: [[23, 28.5], [26, 26], [26, 31]] }],
    realsize: [{ l: [23.5, 27.5, 27.5, 23.5, 1] }, { p: [[20, 31], [20, 26], [25, 31]], snap: true }, { p: [[31, 20], [26, 20], [31, 25]], snap: true }], // a slanted double arrow
    measure: [{ r: [20, 25, 31, 31] }, { cut: [22, 25, 22, 27] }, { cut: [24, 25, 24, 28] }, { cut: [26, 25, 26, 27] }, { cut: [28, 25, 28, 28] }] // a ruler with ticks
  };
  SIGN_PARTS.scalef = SIGN_PARTS.realsize;
  DT.SIGN_CURSORS = {};
  for (const t in SIGN_PARTS) DT.SIGN_CURSORS[t] = cursorCss(CROSS.concat(SIGN_PARTS[t]), 'crosshair');
  DT.SIGN_PARTS = SIGN_PARTS; DT.CROSS_PARTS = CROSS; // for tests
  // Moving the view (round 29c, his report: the browser's hand took the lime pointer colour of his Windows accessibility
  // settings; round 34 drawn like Windows' pointers): an open hand while waiting, a gripping hand while dragging
  const PALM = { r: [9, 14, 24, 26, 5] };
  DT.PAN_CURSOR = cursorCss([PALM, { r: [9, 7, 13, 21, 2] }, { r: [13, 5, 17, 21, 2] }, { r: [17, 6, 21, 21, 2] }, { r: [21, 9, 24, 21, 1.5] },
    { l: [10.5, 21.5, 5.5, 16.5, 4] }, { cut: [13, 9, 13, 17] }, { cut: [17, 8, 17, 17] }, { cut: [21, 11, 21, 17] }], 'default');
  DT.PAN_DRAG_CURSOR = cursorCss([PALM, { r: [9, 11, 13, 21, 2] }, { r: [13, 10, 17, 21, 2] }, { r: [17, 10, 21, 21, 2] }, { r: [21, 12, 24, 21, 1.5] },
    { l: [11, 22, 8, 19, 4] }, { cut: [13, 12, 13, 17] }, { cut: [17, 12, 17, 17] }, { cut: [21, 14, 21, 17] }], 'default');
  const RESIZE_CURSORS =['ew-resize', 'nwse-resize', 'ns-resize', 'nesw-resize'];
  function resizeCursor(dx, dy) { // dx, dy: direction in which the handle pulls
    const a = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 180;
    return RESIZE_CURSORS[Math.round(a / 45) % 4];
  }
  DT.resizeCursor = resizeCursor;

  // for tools.js
  Object.assign(T, { BRUSH_CURSOR: BRUSH_CURSOR, PICK_CURSOR: PICK_CURSOR, resizeCursor: resizeCursor,
    rotateCursor: rotateCursor });
})();
