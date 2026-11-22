// tests/pixels/summary.js: the verdict on a report of audit.js (round 52). Also on its own: node tests/pixels/summary.js <report.json>
// All values in screen pixels. "Problem" = must be fixed before a round is handed over; "Check" = look at the screen image
// (often a known limit: half a pixel where an odd number of pixels must be split, see docs/design/guidelines.md).
// Known measuring limits, looked at on zoomed screen images in round 52 and found right: they stay "check" (with the reason).
// Add one only after looking at it zoomed at 100 / 125 / 150 %, light and dark; say why.
const KNOWN = [
  [/#btnBrush|tintModeBtns button "The lines keep|textPop span "Align"|textAlignRow span "Align"|convPop span "Type"|hatchAngRow span "Angle"|#setPane button "Light"/, 'a word with g, p or y: its ink box reaches below the line'],
  [/#btnTextColor/, 'the bar under the A is the text colour (dark on dark in dark mode is not seen as ink)'],
  [/#btnAxes/, 'coloured icon on the blue fill (dark mode): its green and red parts are partly not seen as ink'],
  [/(picture tile)/, 'icon over a word: the drawing is centred in its own square; a thin or small drawing moves the ink box'],
  [/#resizeBtns|#cropBtns/, 'menu rows with an icon and two lines of text'],
  [/#recentList button/, 'menu rows with two lines of text: a long name over a short folder puts the measured base line on the first line (looked at zoomed, round 108: every row the same, at 100 / 125 / 150 %, light and dark)'],
  [/dlgExport/, 'the Export dialog\'s dropdowns (word and arrow), within 1.5 px'],
  [/#ctxSubBtns button "(Octagon|Hexagon|Pentagon|Diamond|Right-angled|Triangle)/, 'an icon and a word with g / p / y: the ink box mixes the icon top with the word base line (the word alone measured centred within 0.5 px, round 52b)'],
  [/#widthBtns button "Auto: the (line|same) /, 'the A of Width (round 87b), light mode at 125 %: the faint edge of the pill on the light track is taken as the track, the box starts 1 px early (looked at zoomed: measured against its pill the A has the same space on all four sides at 100 / 125 / 150 %, dark mode measures 0.5)'],
  [/#hatchColBtns button "(The hatch in its own c|Own colour)"/, 'light mode at 125 %: the faint edge of the pill on the light track is taken as the track, the measured pill starts 1 px early (looked at zoomed, round 54: the pill crisp, 3 px of track on both sides, the word 22 px from both edges)'],
];
module.exports = function (R) {
  const items = {}; // category -> key -> { level, values: {scale theme: v} }
  const put = (cat, level, key, sc, v) => {
    const kn = KNOWN.find((k) => k[0].test(key));
    if (kn && level === 'problem' && cat.indexOf('not in the middle') >= 0) { level = 'check'; key += '  [known: ' + kn[1] + ']'; }
    const c = (items[cat] = items[cat] || {}), it = (c[key] = c[key] || { level: 'check', v: {} });
    if (level === 'problem') it.level = 'problem';
    it.v[sc] = v;
  };
  const scaleName = (r) => r.scale * 100 + ' % ' + r.theme;
  R.forEach((r) => {
    const sc = scaleName(r), who = r.scene + ': ' + r.name;
    if (r.kind === 'not tested') { put('menu, panel or dialog no screen of the test opens (add a screen in audit.js)', 'problem', r.name, sc, 'not tested'); return; }
    if (r.kind === 'script error') { put('script errors on the page', 'problem', r.name, sc, 'error'); return; }
    if (r.kind === 'outside the window') { put('menu, panel or dialog reaches outside the window (px inside the edge: left / top / right / bottom)', 'problem', who, sc, [r.l, r.t, r.r, r.b].map((v) => +v.toFixed(1)).join(' / ')); return; } // round 84
    if (r.kind === 'switch pill gap' || r.kind === 'colour square ring') {
      const sides = ['l', 'r', 't', 'b'].map((s) => r[s].join('+'));
      if (new Set(sides).size > 1) put(r.kind + ' not the same on all four sides (left / right / top / bottom)', 'problem', who, sc, sides.join(' / '));
      return;
    }
    if (r.kind === 'pills') { // round 52b: from the track's edge to the outermost pills, and between the pills
      const o = r.outer, all = [].concat(o.l, o.r, o.t, o.b), inn = [].concat(r.inner.x, r.inner.y);
      const uniq = (a) => Array.from(new Set(a)).sort((x, y) => x - y);
      const bad = uniq(all).length > 1 || uniq(inn).length > 1 || r.soft;
      if (bad) put('pills not evenly inside their track (gaps: left / right / top / bottom | between)', 'problem', who, sc,
        ['l', 'r', 't', 'b'].map((k) => uniq(o[k]).join(',') || '-').join(' / ') + ' | ' + (uniq(inn).join(',') || '-') + (r.soft ? ' soft' : ''));
      return;
    }
    // round 87b (his report): a line width sample sits exactly in the middle of its pill (its thickness has the pill's parity,
    // ui-bars.js sizeWidthSamples); only the 1 px hairline (the thinnest, 0.25 mm since round 90) at 100 % is half a pixel off, his choice
    if (r.kind === 'sample') { if (Math.abs(r.vOff) > 0.01 && !(r.scale === 1 && /"0\.25 mm"/.test(r.name))) put('line width sample not exactly in the middle of its pill, up / down (screen px, + = low)', 'problem', who, sc, r.vOff); return; }
    if (r.kind === 'icon colour') { put('icon colour not its tone (--icon-crisp / --icon-curve) of its colour over the background behind it (a surface missing in css/menus.css --icon-bg)', 'problem', who, sc, r.where); return; } // round 117
    if (r.kind === 'icon squeezed') { put('icon not drawn at its own size (squeezed or stretched by its layout: the whole drawing scaled, soft and off)', 'problem', who, sc, r.where); return; } // round 119
    if (r.kind === 'mark off') { put('mark not centred (a ring with a cross not a mirror image of itself, a dot off its line)', 'problem', who, sc, r.where); return; } // round 119
    if (r.kind === 'mark') return; // round 119: the measured values, for report.json
    if (r.kind === 'icon line off its pixels') { put('icon with a straight line between two pixels or a pale line beside it (125 / 150 %: every straight line on its own pixels)', 'problem', who, sc, r.where); return; } // round 121
    if (r.kind === 'blurry line') { put('icon with a straight 1 px line on a whole number (smeared over two pixels; lines go on x.5)', 'problem', who, sc, r.where); return; } // round 87b
    if (r.kind === 'field size') { // round 54: the field rule (docs/design/fields.md)
      const m4 = (v) => Math.abs(v / 4 - Math.round(v / 4)) < 0.01;
      if (!m4(r.w) || !m4(r.h)) put('number field not a multiple of 4 px (width x height, CSS px)', 'problem', who, sc, r.w + ' x ' + r.h);
      if (r.need > r.have + 0.05) put('number field too narrow for its longest standard value (needed / there, CSS px)', 'problem', who + ' "' + r.fit + '"', sc, r.need + ' / ' + r.have);
      return;
    }
    if (r.edge && !r.framed) { const s = ['l', 't', 'r', 'b'].filter((k) => r.edge[k]); if (s.length) put('soft edge (a line between two colours)', 'problem', who + ' (' + s.join(',') + ')', sc, Math.max(...s.map((k) => r.edge[k]))); }
    if (r.greyed) return;
    // a picture tile (an icon over its word, taller than 34 px): its ink depends on the drawing, so up to 1.5 px is a check
    const tile = r.p && (r.p[3] - r.p[1]) > 34 * r.scale && r.kind === 'option';
    const off = (cat, v) => { if (v == null || Math.abs(v) <= 0.5) return; put(cat, Math.abs(v) > (tile ? 1.5 : 1) ? 'problem' : 'check', who + (tile ? ' (picture tile)' : ''), sc, v); };
    off('text or icon not in the middle, up / down (+ = low)', r.vOff);
    if (r.kind !== 'label' && r.kind !== 'field' && r.kind !== 'tab' && r.kind !== 'tip' && !/tabNew/.test(r.name) && r.hOff != null && Math.abs(r.hOff) <= 4) off('text or icon not in the middle, left / right (+ = right)', r.hOff); // larger: left-aligned menu rows; a tooltip's text is left-aligned (round 83)
    off('value in a field not in the middle, up / down', r.vOffValue);
    if (r.kTxt && !/[gjpqy]/.test(r.kTxt)) off('letter in a field not in the middle, up / down (+ = low)', r.vOffKey); // round 52b (a word with g, p or y, like Angle: its ink reaches below the line, so it is not measured)
    if (r.uTxt && /[A-Z0-9%]/.test(r.uTxt)) off('unit in a field not in the middle, up / down (+ = low)', r.vOffUnit);
    (r.iconSharp || []).forEach((s) => { if (s && s.vOff != null && r.kind !== 'option') off('icon not in the middle of its button, up / down', s.vOff); });
    if (r.iconOnly && r.kind === 'button' && r.p && !/toolbar/.test(r.name) && Math.abs((r.p[2] - r.p[0]) - (r.p[3] - r.p[1])) === 1) put('icon button 1 px from square', 'check', who, sc, (r.p[2] - r.p[0]) + ' x ' + (r.p[3] - r.p[1]));
  });
  // icon sharpness per scaling: the share of each icon's ink in full pixels (1 = every pixel fully drawn)
  const sharp = {};
  // round 117: the icons drawn by the icon rule (soft bends) are not in this median; for them: on whole pixels, an even line
  const even = {};
  R.forEach((r) => (r.iconSharp || []).forEach((s) => {
    if (!s) return;
    if (!s.px) { (sharp[scaleName(r)] = sharp[scaleName(r)] || []).push(s.sharp); return; }
    (even[scaleName(r)] = even[scaleName(r)] || []).push(s.even);
    if (!s.whole) put('icon drawn by the icon rule not on whole screen pixels', 'problem', r.scene + ': ' + r.name + ' [' + s.px + ']', scaleName(r), 'off');
    if (!r.greyed && s.even != null && s.even < 0.55) put('icon drawn by the icon rule uneven (pale spots: darkest pixel next to its ink, 10th percentile)', 'problem', r.scene + ': ' + r.name + ' [' + s.px + ']', scaleName(r), s.even);
  }));
  const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
  console.log('Icon sharpness (median share of ink in full pixels; should be about the same at every scaling, 100 %: about 0.72):');
  Object.keys(sharp).sort().forEach((k) => {
    const m = med(sharp[k]); console.log('   ' + k.padEnd(14) + m.toFixed(2) + '  (' + sharp[k].length + ' icons)');
    if (m < 0.65) put('icons soft', 'problem', 'median ' + m.toFixed(2), k, m);
  });
  console.log('Icons drawn by the icon rule, evenness (10th percentile of the darkest pixel next to their ink; about 0.7, at least 0.55):');
  Object.keys(even).sort().forEach((k) => { const v = even[k].filter((x) => x != null); console.log('   ' + k.padEnd(14) + (v.length ? med(v).toFixed(2) + ', lowest ' + Math.min(...v).toFixed(2) : '-') + '  (' + even[k].length + ' icons)'); });
  let problems = 0, checks = 0;
  Object.keys(items).forEach((cat) => {
    const list = Object.entries(items[cat]);
    console.log('\n' + cat + ':');
    list.sort((a, b) => (a[1].level === b[1].level ? 0 : a[1].level === 'problem' ? -1 : 1)).forEach(([k, it]) => {
      if (it.level === 'problem') problems++; else checks++;
      console.log('   ' + (it.level === 'problem' ? 'PROBLEM ' : 'check   ') + k.slice(0, 70).padEnd(70) + '  ' + Object.entries(it.v).map((e) => e[0] + ': ' + e[1]).join(', '));
    });
  });
  console.log('\n' + (problems ? problems + ' problem(s)' : 'No problems') + ', ' + checks + ' to check on the screen images.');
  return { problems, checks };
};
if (require.main === module) module.exports(JSON.parse(require('fs').readFileSync(process.argv[2], 'utf8')));
