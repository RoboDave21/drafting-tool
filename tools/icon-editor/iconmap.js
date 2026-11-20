'use strict';
/*
 * tools/icon-editor/iconmap.js - the one renderer of a hand-tuned icon (round 120; round 121 moves it into js/ for the app).
 *
 * iconFromMap(map, name) returns the svg the app shows for a pixel map of David's (drafting-tool-icons.json, maps["100"]):
 *   map = { size: 20, ink: rows, tone: rows, fill: rows, pink: rows, red: rows, green: rows }   (each kind optional)
 *   rows = size rows of size whole numbers 0 .. 100: how much of that colour is seen in the pixel, over the surface behind
 *   the icon (100 = the full colour; a straight line of the app is 85, the core of a bend up to 100).
 * The kinds: ink = the icon colour (the button's text colour, or --icon-ink), tone = the grey inside (--icon-tone, class
 * itone), fill = the white inside (--icon-fill, ifill), pink / red / green (--icon-pink / --icon-red / --icon-green).
 *
 * The svg is `size` CSS px, one rectangle per run of equal pixels in a row, shape-rendering crispEdges: at 100 % every
 * rectangle lies on whole screen pixels, so each pixel is drawn exactly at its strength. The layers lie one over the other
 * in ORDER (the grey and white insides at the bottom, the icon colour on top); a layer's opacity is its strength divided by
 * what the layers above it leave free, so what is seen of each colour is its strength.
 *
 * How it takes neither the 85 % mix of crisp lines nor the tone curve of soft lines a second time (css/menus.css): the svg's
 * own colour is the full icon colour (style color: var(--icon-ink, currentColor), the same colour the app's svg rule starts
 * from, without the --icon-curve step); the icon colour's rectangles sit in a group of class isoft, which keeps them out of
 * the rule that mixes every part that is not isoft down to --icon-crisp, and that group's filter is none, so the tone curve
 * (#isoftL / #isoftD) is not applied. The coloured kinds take their colour from the same tokens as the drawn icons.
 */
(function () {
  const ORDER = ['tone', 'fill', 'pink', 'red', 'green', 'ink']; // bottom to top
  const GROUP = {
    tone: ' class="itone"', fill: ' class="ifill"',
    pink: ' style="fill: var(--icon-pink)"', red: ' style="fill: var(--icon-red)"', green: ' style="fill: var(--icon-green)"',
    ink: ' class="isoft" style="filter: none" fill="currentColor"'
  };
  const num = function (v) { return +v.toFixed(4); };
  function iconFromMap(map, name) {
    const S = map.size, kinds = ORDER.filter(function (k) { return map[k]; });
    // per pixel: the free share left by the layers above (from the top down)
    const free = []; for (let i = 0; i < S * S; i++) free.push(1);
    const alpha = {};
    for (let n = kinds.length - 1; n >= 0; n--) {
      const k = kinds[n], rows = map[k], a = alpha[k] = [];
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const i = y * S + x, w = Math.max(0, Math.min(100, (rows[y] && rows[y][x]) || 0)) / 100, f = free[i];
        a.push(w <= 0 ? 0 : f <= 0 ? 0 : Math.min(1, w / f));
        free[i] = Math.max(0, f - w);
      }
    }
    let body = '';
    kinds.forEach(function (k) {
      const a = alpha[k]; let rects = '';
      for (let y = 0; y < S; y++) {
        let x = 0;
        while (x < S) {
          const v = a[y * S + x];
          if (!v) { x++; continue; }
          let e = x + 1; while (e < S && a[y * S + e] === v) e++;
          rects += '<rect x="' + x + '" y="' + y + '" width="' + (e - x) + '" height="1"' + (v < 1 ? ' fill-opacity="' + num(v) + '"' : '') + '/>';
          x = e;
        }
      }
      if (rects) body += '<g' + GROUP[k] + '>' + rects + '</g>';
    });
    return '<svg' + (name ? ' data-map="' + String(name).replace(/[<>"&]/g, '') + '"' : '') + ' width="' + S + '" height="' + S + '" viewBox="0 0 ' + S + ' ' + S +
      '" shape-rendering="crispEdges" fill="none" stroke="none" style="color: var(--icon-ink, currentColor)">' + body + '</svg>';
  }
  window.iconFromMap = iconFromMap;
  window.ICON_MAP_KINDS = ORDER.slice().reverse(); // ink first: the order the editor lists them
})();
