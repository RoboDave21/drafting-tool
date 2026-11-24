'use strict';
/*
 * ui-icons.js - the icons of the interface (docs/design/icons.md): every icon is a drawing of ChatGPT Astra's, drawn by
 * Astra's own method (js/drafting-icons.js, a copy of tests/icons/fresh-start/astra/drafting-icons.js, unchanged: its
 * element <draft-pixel-icon> draws the icon in screen pixels for the scaling and again when the scaling changes).
 * svg(id, size) is the icon's markup for a box of 'size' CSS px (the drawing's own size centred in it); ICON and TOOL_ICON
 * name the drawing of each of the app's icons; onPixels(el, dpr) puts an icon's picture on whole screen pixels.
 */
(function () {
  const DT = window.DT, U = DT.uiShared, D = window.DraftIcons;

  // The app's icons are written as markup (innerHTML); Astra's element takes its drawing from a property its create() sets.
  // This gives every <draft-pixel-icon data-icon="…"> that property from its own markup, so Astra's element draws it when it
  // is shown, exactly as one made by DraftIcons.create (zoom 1).
  const proto = customElements.get('draft-pixel-icon').prototype;
  Object.defineProperty(proto, 'drawing', {
    configurable: true,
    get: function () {
      if (!this._drawing && this.dataset.icon && this.firstElementChild) {
        const s = this.firstElementChild;
        this._drawing = { id: this.dataset.icon, zoom: 1, svg: s, use: s.firstElementChild };
      }
      return this._drawing;
    },
    set: function (v) { this._drawing = v; }
  });

  // Round 129 (his report: at 150 % the No fill sign sat a little to the bottom right of its colour square): Astra's
  // no-line drawn by her own method, its centre half a screen pixel up and left where its picture is an odd number of screen
  // pixels in a square of an even number (150 %: 27 in 30; its ink, 19 pixels wide, could not be in the middle), the same
  // pixels as hers everywhere else (100 / 125 %). Its drawing is moved, not changed: the pen gets the same strokes, the
  // centre and the fitted radius shifted. The icon test draws it the same way in Astra's own file (tests/app-icons/run.js).
  const ownDrawings = function (D) {
    const draw = D.drawings['no-line'][2];
    D.drawings['no-line-centred'] = ['No line', D.drawings['no-line'][1], function (p) {
      const k = p.pixels % 2 && Math.round(20 * (window.devicePixelRatio || 1)) % 2 === 0 ? -0.5 / p.scale : 0; // css px (the squares are 20 px)
      if (!k) return draw(p);
      const q = Object.create(p);
      q.fit = function (v) { return p.fit(v + k) - k; };
      q.stroke = function (d) { return p.stroke.apply(p, [d.replace(/-?\d*\.?\d+(?:e-?\d+)?/g, function (n) { return String(+n + k); })].concat(Array.prototype.slice.call(arguments, 1))); };
      q.strokeCircle = function (x, y) { return p.strokeCircle.apply(p, [x + k, y + k].concat(Array.prototype.slice.call(arguments, 2))); };
      return draw(q);
    }];
    // the cross of the Helpers panel at the size of the left toolbar (20; Astra's has only the panel's 16): the same drawing,
    // its arms as far from the edge in proportion, its dot as the construction line's of 20
    D.drawings['construction-cross-20'] = ['Construction cross', 20, function (p) {
      const c = p.fit(10), arm = c - p.edge(1.9);
      p.ink('red', function () { p.stroke('M ' + (c - arm) + ' ' + c + ' H ' + (c + arm) + ' M ' + c + ' ' + (c - arm) + ' V ' + (c + arm)); });
      p.disc(c, c, 1.8);
    }];
  };
  ownDrawings(D);
  U.ownDrawings = ownDrawings; // (the icon test)

  // An icon in a box of 'size' CSS px (a menu's 20, a picture tile's 22): the drawing at its own size in the middle (a margin
  // round it). The same element as DraftIcons.create makes; its display comes from css/bars.css (draft-pixel-icon).
  const svg = function (id, size) {
    const d = D.drawings[id];
    if (!d) { console.error('No icon ' + id); return ''; }
    const s = d[1], m = size ? (size - s) / 2 : 0;
    return '<draft-pixel-icon aria-hidden="true" data-icon="' + id + '" style="position:relative;width:' + s + 'px;height:' + s +
      'px;line-height:0;pointer-events:none' + (m ? ';margin:' + m + 'px' : '') + '"><svg style="position:absolute;display:block;overflow:visible;fill:currentColor"><use/></svg></draft-pixel-icon>';
  };

  // The picture of an icon (its svg: N x N screen pixels) on whole screen pixels, as near to where it is as possible (the help
  // window's mice and lens; the bars' icons: ui-pixels.js placeOnPixels, which also centres them)
  function onPixels(el, dpr) {
    el.style.left = el.style.top = '';
    const r = el.firstElementChild.getBoundingClientRect();
    el.style.left = (Math.round(r.left * dpr) / dpr - r.left).toFixed(5) + 'px';
    el.style.top = (Math.round(r.top * dpr) / dpr - r.top).toFixed(5) + 'px';
  }

  // The drawing of each icon of the app: its id in Astra's set (tests/icons/fresh-start/icons-reference*.svg name them)
  const ICON = {
    // the top bar (round 132: the file buttons New, Open, Save, Save as)
    newDoc: 'new', open: 'open', save: 'save', saveAs: 'save-as',
    undo: 'undo', redo: 'redo', snap: 'snap', grid: 'grid', axes: 'axes', origin: 'zero-point', measure: 'measure', gear: 'settings',
    present: 'present', // the presentation window, after Measure (round 136; round 141: Astra's Present)
    presenting: 'presenting', // before the name of the presented drawing's tab, red, fading in and out (round 141, js/tabs.js)
    // the style bar
    none: 'no-line-centred', opacity: 'opacity', hatch: 'hatch', solid: 'line-solid', dash: 'line-dashed', dot: 'line-dotted',
    endNone: 'arrowheads-none', endStart: 'arrowhead-start', endEnd: 'arrowhead-end', endBoth: 'arrowheads-both',
    textA: 'text-style', textH: 'dropdown-arrow', shadow: 'shadow', brush: 'copy-style', angle: 'angle', pin: 'lock',
    link: 'keep-proportions', radius: 'corner-radius', toBack: 'to-back', backward: 'backward', forward: 'forward', toFront: 'to-front',
    mirrorH: 'mirror', mirrorV: 'mirror-top-bottom', group: 'group', ungroup: 'ungroup', left: 'align-left', unite: 'combine',
    array: 'array', cut: 'cut', extend: 'extend', offset: 'offset', realsize: 'resize', rotref: 'rotate-by-reference',
    // the Image / PDF bar and its menus
    crop: 'crop', freecrop: 'free-crop', uncrop: 'show-all', bgcut: 'cut-out', bg: 'background', lines: 'line-colours', fillsq: 'fill-areas',
    bw: 'black-white', lineW: 'line-thickness', gap: 'gap', trash: 'trash', picker: 'colour-picker',
    // the Text menu
    alignL: 'text-left', alignC: 'text-centre', alignR: 'text-right', alignT: 'text-top', alignM: 'text-middle', alignB: 'text-bottom',
    // Resize, Align, Combine
    scalef: 'resize-by-factor', planScale: 'plan-scale',
    center: 'align-centres', right: 'align-right', top: 'align-top', middle: 'align-middles', bottom: 'align-bottom',
    distx: 'distribute-across', disty: 'distribute-down',
    minus: 'minus-front', intersect: 'intersect', exclude: 'exclude', divide: 'divide', join: 'join-lines',
    // the panels of the toolbar, the Shadow and Hatch menus
    bumpS: 'cloud-small', cloud: 'cloud-medium', bumpL: 'cloud-large',
    shNone: 'shadow-none', shSoft: 'shadow-soft', shHard: 'shadow-hard', shGlow: 'shadow-glow', hatchSc: 'hatch-spacing',
    headFilled: 'head-filled', headOpen: 'head-open', headDot: 'head-dot',
    ellipse: 'circle-16', circle: 'circle-16', oval: 'oval-16', rect: 'rectangle-16', round: 'rounded-16', triangle: 'triangle-16',
    rtriangle: 'right-triangle-16', diamond: 'diamond-16', pentagon: 'pentagon-16', hexagon: 'hexagon-16', octagon: 'octagon-16',
    convBelt: 'belt-16', convScrew: 'screw-16', convPlan: 'conveyor-plan', convSide: 'conveyor-side',
    convOff: 'arrows-off', convOne: 'arrows-one-way', convRev: 'arrows-reverse', convBoth: 'arrows-both',
    xline: 'construction-line-16', xcross: 'construction-cross', snappt: 'snap-point-16',
    // the Array panel, the Keyboard shortcuts window, the right-click menu
    dirRight: 'go-right', dirLeft: 'go-left', dirUp: 'go-up', dirDown: 'go-down', turnCcw: 'turn-ccw', turnCw: 'turn-cw',
    lens: 'search', mouse: 'middle-click', sub: 'submenu-arrow'
  };
  // the left toolbar (20 px)
  const TOOL_ICON = {
    select: 'select', node: 'edit-points', pan: 'move-view', rect: 'rectangle', round: 'rounded-rectangle',
    ellipse: 'circle', circle: 'circle', oval: 'oval', triangle: 'triangle', rtriangle: 'right-triangle', diamond: 'diamond',
    pentagon: 'pentagon', hexagon: 'hexagon', octagon: 'octagon', cloud: 'revision-cloud', line: 'line', pline: 'polyline',
    arrow: 'arrow', arc: 'bent-line', free: 'freehand-line', pipe: 'pipe', conv: 'belt-conveyor', convScrew: 'screw-conveyor',
    text: 'text', call: 'callout', callLine: 'callout-on-line', callNote: 'callout-note', hsec: 'height-section',
    htop: 'height-top-view', dim: 'dimension', xline: 'construction-line', xcross: 'construction-cross-20', snappt: 'snap-point'
  };

  // for the other ui files
  Object.assign(U, { ICON: ICON, TOOL_ICON: TOOL_ICON, svg: svg, iconOnPixels: onPixels });
})();
