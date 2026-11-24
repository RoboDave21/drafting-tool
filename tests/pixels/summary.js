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
  [/pipeTbl button "Remove DN4[05]0"/, 'the row of the pipe table under the mouse: its hover fill makes the measured box up to 2 px wider (the same rows as the old soft-edge points, round 129c)'],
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
    if (kn && level === 'problem' && (cat.indexOf('not in the middle') >= 0 || (cat.indexOf('free room') === 0 && /widthBtns|recentList|pipeTbl button "Remove DN4[05]0"/.test(key)))) { level = 'check'; key += '  [known: ' + kn[1] + ']'; }
    const c = (items[cat] = items[cat] || {}), it = (c[key] = c[key] || { level: 'check', v: {} });
    if (level === 'problem') it.level = 'problem';
    it.v[sc] = v;
  };
  const scaleName = (r) => r.scale * 100 + ' % ' + r.theme;
  // round 131 (his wish: "the hover box should be the same size for all, like the size of the select and move button"):
  // every button of the left toolbar the same square, its icon in the middle (the left / right check below)
  const tb = {};
  R.forEach((r) => { if (r.kind === 'button' && r.p && /^#toolbar /.test(r.name)) { const k = r.scene + ' ' + scaleName(r); (tb[k] = tb[k] || []).push([r.p[2] - r.p[0], r.p[3] - r.p[1]]); } });
  // round 144b (his wish: New, Open, Save, Save as "just look uniform"): the boxes of one data-room-group all one width
  const grp = {};
  R.forEach((r) => { if (r.room && r.room.group && r.room.wh) { const k = r.scene + '|' + r.room.group + '|' + scaleName(r); (grp[k] = grp[k] || []).push(r.name + ' ' + r.room.wh[0]); } });
  Object.keys(grp).forEach((k) => { const w = new Set(grp[k].map((s) => s.split(' ').pop())); if (w.size > 1) put('boxes of one group not all one width (screen px)', 'problem', k.split('|')[0] + ': ' + k.split('|')[1], k.split('|')[2], grp[k].join(', ')); });
  Object.keys(tb).forEach((k) => {
    const s = new Set(tb[k].map((q) => q[0] + ' x ' + q[1]));
    if (s.size > 1 || tb[k].some((q) => q[0] !== q[1])) put('left toolbar buttons not all the same square (screen px)', 'problem', k.split(' ')[0] + ': #toolbar', k.split(' ').slice(1).join(' '), Array.from(s).join(', '));
  });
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
    // round 126 (his report): the x's hover square of the active tab as far from the tab's top as from its right edge, the bottom
    // the same or (125 %) one more; the name in the middle of the tab's height and the x sign on one line with the +
    if (r.kind === 'tab row') {
      if (r.missing) { put('tab row: the active tab\'s x could not be measured (the mouse on it)', 'problem', who, sc, '-'); return; }
      const g = r.gaps, bad = g.top !== g.right || g.bottom - g.top < 0 || g.bottom - g.top > 1 || r.tabTop;
      if (bad) put('tab row: the x\'s square not evenly inside the tab (top / right / bottom, screen px)', 'problem', who, sc, g.top + ' / ' + g.right + ' / ' + g.bottom);
      if (r.nameOff == null || Math.abs(r.nameOff) > 0.5) put('tab row: the name not in the middle of the tab, up / down (+ = low)', r.nameOff == null || Math.abs(r.nameOff) > 1 ? 'problem' : 'check', who, sc, r.nameOff);
      if (r.signPlusOff == null || Math.abs(r.signPlusOff) > 1) put('tab row: the x sign not on one line with the + (+ = lower)', 'problem', who, sc, r.signPlusOff);
      // round 126b (his answer: move them): the x sign as far from its square's top as from its bottom (an odd pixel below), the + on the tab's middle
      if (!r.sign || r.sign.bottom - r.sign.top < 0 || r.sign.bottom - r.sign.top > 1) put('tab row: the x sign not in the middle of its square (free screen px above / below)', 'problem', who, sc, r.sign ? r.sign.top + ' / ' + r.sign.bottom : '-');
      if (r.plusOff == null || Math.abs(r.plusOff) > 0.5) put('tab row: the + not on the middle of the tab, up / down (screen px, + = low)', 'problem', who, sc, r.plusOff);
      return;
    }
    // round 126c / 126d (his reports): the +'s hover fill as far from the tab before it as from the tab row's top and bottom, the + sign evenly inside it
    // (at most 1 screen px between opposite sides: the sign's faint edge pixels)
    if (r.kind === 'plus fill') {
      if (r.missing || !r.sign) { put('tab row: the hover fill of the + could not be measured (the mouse on it)', 'problem', who, sc, '-'); return; }
      if (r.inRow.top !== r.inRow.bottom || r.inRow.left !== r.inRow.bottom) put('tab row: the hover fill of the + not as far from the tab before it as from the top and bottom of the row (free screen px left / above / below)', 'problem', who, sc, r.inRow.left + ' / ' + r.inRow.top + ' / ' + r.inRow.bottom);
      const s = r.sign;
      if (Math.abs(s.left - s.right) > 1 || Math.abs(s.top - s.bottom) > 1) put('tab row: the + not in the middle of its hover fill (free screen px left / right / above / below)', 'problem', who, sc, [s.left, s.right, s.top, s.bottom].join(' / '));
      return;
    }
    if (r.kind === 'icon squeezed') { put('icon not drawn at its own size (squeezed or stretched by its layout: every square of the drawing scaled)', 'problem', who, sc, r.where); return; } // round 119
    if (r.kind === 'icon off its pixels') { put('icon picture not on whole screen pixels (screen px off, left / top)', 'problem', who, sc, r.where); return; } // round 124
    if (r.kind === 'field size') { // round 54: the field rule (docs/design/fields.md)
      const m4 = (v) => Math.abs(v / 4 - Math.round(v / 4)) < 0.01;
      if (!m4(r.w) || !m4(r.h)) put('number field not a multiple of 4 px (width x height, CSS px)', 'problem', who, sc, r.w + ' x ' + r.h);
      if (r.need > r.have + 0.05) put('number field too narrow for its longest standard value (needed / there, CSS px)', 'problem', who + ' "' + r.fit + '"', sc, r.need + ' / ' + r.have);
      return;
    }
    if (r.edge && !r.framed) { const s = ['l', 't', 'r', 'b'].filter((k) => r.edge[k]); if (s.length) put('soft edge (a line between two colours)', 'problem', who + ' (' + s.join(',') + ')', sc, Math.max(...s.map((k) => r.edge[k]))); }
    // round 129 (his rule, 2026-11-23): the free room from a box's edge to the thing next to it the same as that thing's room
    // above and below (the smaller one); the menu arrow: the room of the left side before it and after it (three equal spaces)
    if (r.room) {
      const q = r.room, bad = [], txt = [];
      if (q.l) { txt.push('left ' + q.l.room + '/' + q.l.want); bad.push(q.l.room - q.l.want); }
      if (q.r) { txt.push('right ' + q.r.room + '/' + q.r.want); bad.push(q.r.room - q.r.want); }
      if (q.arrow && q.arrow.want != null) { txt.push('arrow ' + q.arrow.gap + '+' + q.arrow.right + '/' + q.arrow.want); bad.push(q.arrow.gap - q.arrow.want, q.arrow.right - q.arrow.want); }
      // never narrower than high (his rule 5): a square box whose content needs less keeps the rest evenly on both sides
      // round 144b: a box of a group (data-room-group) as wide as the widest of the group: the same, its rest evenly on both sides
      const square = q.wh && (q.wh[0] === q.wh[1] || q.group) && q.l && q.r && q.l.room >= q.l.want && q.r.room >= q.r.want && Math.abs(q.l.room - q.r.room) <= 1;
      const m = square ? 0 : Math.max(0, ...bad.map(Math.abs));
      if (m) put('free room at a side not the same as above / below the thing there (screen px: room / wanted; arrow: before + after / wanted)', m > 1 ? 'problem' : 'check', who, sc, txt.join(' '));
    }
    if (r.greyed) return;
    // a picture tile (an icon over its word, taller than 34 px): its ink depends on the drawing, so up to 1.5 px is a check
    const tile = r.p && (r.p[3] - r.p[1]) > 34 * r.scale && r.kind === 'option';
    const off = (cat, v) => { if (v == null || Math.abs(v) <= 0.5) return; put(cat, Math.abs(v) > (tile ? 1.5 : 1) ? 'problem' : 'check', who + (tile ? ' (picture tile)' : ''), sc, v); };
    // a tab: not here (round 126): the active tab's fill runs on into the top bar, so its painted box reached 2 px too low and
    // its name was pushed 2 px down; the tab row check above measures it against the tab's real edges
    if (r.kind !== 'tab' && r.kind !== 'input') off('text or icon not in the middle, up / down (+ = low)', r.vOff); // (a dialog's field: its value measured by the even room only)
    if (r.kind !== 'label' && r.kind !== 'field' && r.kind !== 'input' && r.kind !== 'tab' && r.kind !== 'tip' && !/tabNew/.test(r.name) && !r.room && r.hOff != null && Math.abs(r.hOff) <= 4) off('text or icon not in the middle, left / right (+ = right)', r.hOff); // larger: left-aligned menu rows; a tooltip's text is left-aligned (round 83)
    off('value in a field not in the middle, up / down', r.vOffValue);
    if (r.kTxt && !/[gjpqy]/.test(r.kTxt)) off('letter in a field not in the middle, up / down (+ = low)', r.vOffKey); // round 52b (a word with g, p or y, like Angle: its ink reaches below the line, so it is not measured)
    if (r.uTxt && /[A-Z0-9%]/.test(r.uTxt)) off('unit in a field not in the middle, up / down (+ = low)', r.vOffUnit);
    (r.iconSharp || []).forEach((s) => { if (s && s.vOff != null && r.kind !== 'option') off('icon not in the middle of its button, up / down', s.vOff); });
    if (r.iconOnly && r.kind === 'button' && r.p && !r.room && !/toolbar/.test(r.name) && Math.abs((r.p[2] - r.p[0]) - (r.p[3] - r.p[1])) === 1) put('icon button 1 px from square', 'check', who, sc, (r.p[2] - r.p[0]) + ' x ' + (r.p[3] - r.p[1]));
  });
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
