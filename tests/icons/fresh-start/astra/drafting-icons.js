/* Drafting icons. Load as a classic script, then append DraftIcons.create("circle")
   inside a labelled button. Icons inherit the surrounding CSS color.
   Coordinates are in the icon's own 20, 18 or 16 unit square. */
(() => {
  "use strict";

  // @ on a path coordinate fits a stroke centre to the screen's pixel grid.
  // Plain numbers keep the angle or curve the designer drew.
  const drawings = {
    select: ["Select", 20, p => {
      p.stroke("M @5.5 2.5 L 15 11.7 H 10.6 L 13 16.3 L 10.4 17.6 L 8.1 13 L @5.5 15.6 Z", 1, "round");
    }],
    "edit-points": ["Edit points", 20, p => {
      p.stroke("M 4 16 C 4 9.5 9.5 4 16 4", 1.06);
      p.node(2.5, 14.5, 5.5, 17.5);
      p.node(14.5, 2.5, 17.5, 5.5);
      p.fill("M 9.4 9 L 17.2 13.9 L 13.7 14.6 L 15.6 17.9 L 13.9 18.8 L 12.1 15.4 L 9.4 17.7 Z");
    }],
    "move-view": ["Move the view", 20, p => {
      p.stroke("M @5.5 10.7 V 6.2 Q @5.5 4.7 7 4.7 T @8.5 6.2 V 4.6 Q @8.5 3 10 3 T @11.5 4.6 V 5.2 Q @11.5 3.7 13 3.7 T @14.5 5.2 V 7 Q @14.5 5.5 16 5.5 T @17.5 7 V 11.8 C @17.5 15.5 15.4 17.5 12 17.5 Q 8.6 17.5 6.5 15.4 L 2.8 11.8 Q 1.8 10.7 2.8 9.8 Q 3.8 8.9 4.8 10 Z", 1, "round");
      p.stroke("M @8.5 6 V 9.5 M @11.5 5 V 9.5 M @14.5 7 V 10", 1, "round");
    }],
    rectangle: ["Rectangle", 20, p => p.box(3.5, 5.5, 16.5, 14.5)],
    circle: ["Circle", 20, p => p.ring(10, 10, 7.1)],
    triangle: ["Triangle", 20, p => {
      p.stroke("M 10 3.1 L @17.5 @16.5 H @2.5 Z", 1, "round");
    }],
    "revision-cloud": ["Revision cloud", 20, p => {
      p.stroke("M 3.9 6.2 C 3.9 3.55 7.1 3.2 8 5.55 C 8.55 2.8 11.45 2.8 12 5.55 C 12.9 3.2 16.1 3.55 16.1 6.2 C 18.8 6.2 18.95 9.35 16.7 10 C 18.95 10.65 18.8 13.8 16.1 13.8 C 16.1 16.45 12.9 16.8 12 14.45 C 11.45 17.2 8.55 17.2 8 14.45 C 7.1 16.8 3.9 16.45 3.9 13.8 C 1.2 13.8 1.05 10.65 3.3 10 C 1.05 9.35 1.2 6.2 3.9 6.2 Z", 1.06, "round");
    }],
    line: ["Line", 20, p => p.stroke("M 3.5 16.5 L 16.5 3.5", 1.08)],
    polyline: ["Polyline", 20, p => {
      p.stroke("M 2.5 16.5 L 6.5 6.5 L 12.5 13.5 L 17.5 3", 1.06);
      p.node(4.5, 4.5, 8.5, 8.5);
      p.node(10.5, 11.5, 14.5, 15.5);
    }],
    arrow: ["Arrow", 20, p => {
      p.stroke("M 3.5 16.5 L @16.5 @3.5", 1.08);
      p.stroke("M @10.5 @3.5 H @16.5 V @9.5");
    }],
    "bent-line": ["Bent line", 20, p => p.stroke("M @3.5 16.5 C @3.5 8.5 8.5 @3.5 16.5 @3.5", 1.06)],
    "freehand-line": ["Freehand line", 20, p => p.stroke("M 3.5 16 C 4.5 11 5.5 7.5 7.5 7.5 S 10.5 12.5 12.5 12.5 S 15.5 9 16.5 4", 1.07)],
    pipe: ["Pipe", 20, p => {
      // Fit one wall, then use the same whole-pixel spacing twice.
      const outer = p.fit(2.5);
      const spacing = Math.round(3.5 * p.scale) / p.scale;
      const middle = outer + spacing;
      const inner = middle + spacing;
      const bend = p.fit(12.5);
      const end = p.fit(16.5);
      const outerRadius = bend - outer;
      const innerRadius = bend - inner;
      p.stroke(`M ${end} ${outer} H ${bend}
        A ${outerRadius} ${outerRadius} 0 0 0 ${outer} ${bend}
        V ${end} H ${inner} V ${bend}
        A ${innerRadius} ${innerRadius} 0 0 1 ${bend} ${inner} H ${end} Z`);

      // The curved dash shares the walls' centre, with an 18° gap at each end.
      const radius = bend - middle;
      const gapAngle = Math.PI / 10;
      const a = bend - radius * Math.sin(gapAngle);
      const b = bend - radius * Math.cos(gapAngle);
      p.stroke(`M 18.5 ${middle} H ${bend}
        M ${a} ${b} A ${radius} ${radius} 0 0 0 ${b} ${a}
        M ${middle} ${bend} V 18.5`);
    }],
    "belt-conveyor": ["Belt conveyor", 20, p => {
      p.box(2.5, 6.5, 17.5, 13.5);
      p.stroke("M @5.5 5 V 15 M @14.5 5 V 15");
      p.fill("M 8.5 8 L 12 10 L 8.5 12 Z");
    }],
    text: ["Text", 20, p => {
      const outline = "M @3.5 @3.5 H @16.5 V @6.5 H @11.5 V @16.5 H @8.5 V @6.5 H @3.5 Z";
      p.ink("tone", () => p.fill(outline));
      p.stroke(outline);
    }],
    callout: ["Callout", 20, p => {
      p.stroke("M 9.45 10.6 L 5 15.3", 1.06);
      p.ring(12.5, 7.5, 4.8);
      p.stroke("M 11 6.5 L @12.5 5.3 V 10", 1, "round");
      p.block(3, 14, 6, 17);
    }],
    dimension: ["Dimension", 20, p => {
      const y = p.fit(10);
      p.stroke(`M @2.5 ${y-5} V ${y+5} M @17.5 ${y-5} V ${y+5} M @2.5 ${y} H @17.5`);
      p.stroke(`M 6 ${y-3.2} L @2.5 ${y} L 6 ${y+3.2} M 14 ${y-3.2} L @17.5 ${y} L 14 ${y+3.2}`, 1, "round");
    }],
    "construction-line": ["Construction line", 20, p => {
      p.ink("red", () => p.stroke("M 1.8 16.1 L 18.2 3.9", 1.07));
      p.disc(5.1, 13.65, 1.8);
    }],
    undo: ["Undo", 18, p => {
      p.stroke("M @3.5 @6.5 H 10.5 C 16.2 @6.5 16.2 @14.5 10.5 @14.5 H 8");
      p.stroke("M 6.7 3.3 L @3.5 @6.5 L 6.7 9.7", 1.06, "round");
    }],
    redo: ["Redo", 18, p => {
      p.stroke("M 13.6 12.5 A 5.7 5.7 0 1 1 12.9 5.5 L @14.5 @7.5", 1.06);
      p.stroke("M @14.5 3.3 V @7.5 H 10.3");
    }],
    snap: ["Snap (magnet)", 16, p => {
      // Concentric semicircles. The integer tangency height puts both
      // bottom stroke centres on the proper grid for this pen's width.
      const tangentY = Math.round(8.5 * p.scale) / p.scale;
      const outer = 8 - p.fit(3.5);
      const inner = 8 - p.fit(6.5);
      p.stroke(`M @3.5 @2.5 V ${tangentY}
        A ${outer} ${outer} 0 0 0 @12.5 ${tangentY} V @2.5 H @9.5 V ${tangentY}
        A ${inner} ${inner} 0 0 1 @6.5 ${tangentY} V @2.5 Z`);
      p.stroke("M @3.5 @5.5 H @6.5 M @9.5 @5.5 H @12.5");
    }],
    grid: ["Grid", 16, p => {
      const pitch = Math.round(4 * p.scale) / p.scale;
      const start = p.fit(8 - 1.5 * pitch);
      const end = start + 3 * pitch;
      p.stroke(`M ${start} ${start} H ${end} V ${end} H ${start} Z`);
      for (let i = 1; i <= 2; i++) {
        const at = start + i * pitch;
        p.stroke(`M ${at} ${start} V ${end} M ${start} ${at} H ${end}`);
      }
    }],
    axes: ["Axes", 16, p => {
      p.ink("green", () => {
        p.stroke("M @3.5 @2.5 V @12.5");
        p.stroke("M 1.3 4.9 L @3.5 @2.5 L 5.7 4.9", 1.04, "round");
      });
      p.ink("red", () => {
        const leftEdge = p.fit(3.5) - p.baseWidth / 2;
        p.stroke(`M ${leftEdge} @12.5 H @13.5`);
        p.stroke("M 11.1 10.3 L @13.5 @12.5 L 11.1 14.7", 1.04, "round");
      });
    }],
    "zero-point": ["Zero point", 16, p => {
      const c = p.fit(8);
      const r = Math.max(1, Math.round(3.5 * p.scale)) / p.scale;
      const low = Math.round((c - 6.8) * p.scale) / p.scale;
      const high = 2 * c - low;
      p.stroke(`M ${c} ${low} V ${c-r} M ${c} ${c+r} V ${high} M ${low} ${c} H ${c-r} M ${c+r} ${c} H ${high}`);
      p.strokeCircle(c, c, r, 1.04);
    }],
    measure: ["Measure", 16, p => {
      p.stroke("M 1.25 10.75 L 10.75 1.25 L 14.75 5.25 L 5.25 14.75 Z", 1.05, "round");
      p.stroke("M 4 8 L 6 10 M 6.5 5.5 L 7.85 6.85 M 9 3 L 11 5", 1.02);
    }],
    settings: ["Settings", 16, p => {
      // Six broad teeth leave room around the central hole.
      const vertices = [];
      for (let tooth = 0; tooth < 6; tooth++) {
        for (const [offset, radius] of [[-23, 4.9], [-15, 6.9], [15, 6.9], [23, 4.9]]) {
          const angle = (tooth * 60 + offset - 90) * Math.PI / 180;
          vertices.push([8 + radius * Math.cos(angle), 8 + radius * Math.sin(angle)]);
        }
      }
      p.stroke("M " + vertices.map(point => point.join(" ")).join(" L ") + " Z", 1, "round");
      p.ring(8, 8, 2.15);
    }]
  };

  const samples = 16;
  // Temporary channel labels on the sampling canvas. The SVG supplies the
  // visible colours from CSS at each use, including after a theme change.
  const channelLabels = {ink:"#000000", red:"#ff0000", green:"#00ff00", tone:"#0000ff"};
  const paints = ["currentColor", "var(--icon-red, currentColor)",
    "var(--icon-green, currentColor)", "var(--icon-tone, currentColor)"];
  const svgNS = "http://www.w3.org/2000/svg";
  const prefix = "draft-ink-" + Math.random().toString(36).slice(2) + "-";
  const masks = new Map();
  const active = new Set();
  let definitions;
  let watchedRatio;
  let media;

  function makePen(ctx, size, pixels) {
    const scale = pixels / size;
    const width = Math.max(1, Math.round(scale));
    let hasAccent = false;
    // Mirror the right and lower halves so paired rails stay equidistant.
    function align(value, phase) {
      const position = value > size / 2 ? size - value : value;
      const aligned = Math.round(position * scale - phase) + phase;
      return (value > size / 2 ? pixels - aligned : aligned) / scale;
    }
    const fit = value => align(value, width % 2 / 2);
    const edge = value => align(value, 0);
    function path(data) {
      return new Path2D(data.replace(/@(-?[\d.]+)/g, (_, n) => String(fit(Number(n)))));
    }
    function box(left, top, right, bottom) {
      ctx.lineWidth = width / scale;
      ctx.lineJoin = "miter";
      ctx.strokeRect(fit(left), fit(top), fit(right) - fit(left), fit(bottom) - fit(top));
    }
    function strokeCircle(x, y, radius, weight) {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, 2 * Math.PI);
      ctx.lineWidth = width * weight / scale;
      ctx.stroke();
    }
    return {
      scale, fit, box, strokeCircle, baseWidth: width / scale,
      get hasAccent() { return hasAccent; },
      ink(name, drawPart) {
        if (!Object.hasOwn(channelLabels, name)) throw new RangeError("Unknown icon ink: " + name);
        if (name !== "ink") hasAccent = true;
        ctx.save();
        try {
          ctx.strokeStyle = ctx.fillStyle = channelLabels[name];
          drawPart();
        } finally {
          ctx.restore();
        }
      },
      stroke(data, weight = 1, join = "miter") {
        ctx.lineWidth = width * weight / scale;
        ctx.lineJoin = join;
        ctx.lineCap = "butt";
        ctx.miterLimit = 2.5;
        ctx.stroke(path(data));
      },
      fill(data) { ctx.fill(path(data)); },
      block(left, top, right, bottom) {
        ctx.fillRect(edge(left), edge(top), edge(right) - edge(left), edge(bottom) - edge(top));
      },
      node(left, top, right, bottom) {
        ctx.clearRect(fit(left), fit(top), fit(right) - fit(left), fit(bottom) - fit(top));
        box(left, top, right, bottom);
      },
      disc(x, y, radius) {
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, 2 * Math.PI);
        ctx.fill();
      },
      ring(x, y, radius) {
        const left = fit(x - radius);
        const right = fit(x + radius);
        const r = (right - left) / 2;
        strokeCircle(left + r, fit(y - radius) + r, r, 1.06);
      }
    };
  }

  function pixelPaint(total, red, green, tone) {
    // Only the visible shares survive overpainting at the sampling resolution.
    // Mix their colours inside the pixel, then apply the silhouette opacity once.
    const shares = [Math.max(0, 255 * total - red - green - tone), red, green, tone];
    let paint = "currentColor";
    let previous = 0;
    for (let i = 0; i < shares.length; i++) {
      const share = shares[i];
      if (!share) continue;
      paint = previous
        ? `color-mix(in srgb, ${paint} ${(100 * previous / (previous + share)).toFixed(4)}%, ${paints[i]})`
        : paints[i];
      previous += share;
    }
    return paint;
  }

  // Average the covered area of each physical pixel. A gentle contrast
  // adjustment keeps fine edges distinct. Pixels outside the ink stay clear.
  function rasterize(id, pixels) {
    const [, size, draw] = drawings[id];
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = pixels * samples;
    const ctx = canvas.getContext("2d", {willReadFrequently: true});
    ctx.scale(canvas.width / size, canvas.height / size);
    const pen = makePen(ctx, size, pixels);
    draw(pen);
    const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const alpha = new Uint8Array(pixels * pixels);
    const paint = pen.hasAccent ? new Array(alpha.length) : null;
    for (let y = 0; y < pixels; y++) {
      for (let x = 0; x < pixels; x++) {
        let sum = 0;
        let red = 0, green = 0, tone = 0;
        for (let sy = 0; sy < samples; sy++) {
          let i = ((y * samples + sy) * canvas.width + x * samples) * 4 + 3;
          for (let sx = 0; sx < samples; sx++, i += 4) {
            const coverage = rgba[i];
            sum += coverage;
            if (paint) {
              red += rgba[i-3] * coverage;
              green += rgba[i-2] * coverage;
              tone += rgba[i-1] * coverage;
            }
          }
        }
        const a = sum / (255 * samples * samples);
        alpha[y * pixels + x] = Math.round(255 * (a + 0.36 * a * (1 - a) * (2 * a - 1)));
        if (paint) paint[y * pixels + x] = pixelPaint(sum, red, green, tone);
      }
    }
    return {alpha, paint};
  }

  function svgElement(name) { return document.createElementNS(svgNS, name); }
  function getSymbol(id, pixels) {
    const key = id + "-" + pixels;
    if (masks.has(key)) return masks.get(key);
    if (!definitions) {
      const host = svgElement("svg");
      host.setAttribute("aria-hidden", "true");
      host.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none";
      document.documentElement.append(host);
      definitions = svgElement("defs");
      host.append(definitions);
    }
    const {alpha, paint} = rasterize(id, pixels);
    // Store consecutive screen pixels as horizontal runs with the same ink.
    // The loupe and the toolbar reference this very same group of squares.
    const rows = new Map();
    for (let y = 0; y < pixels; y++) {
      for (let x = 0; x < pixels;) {
        const start = x;
        const fill = paint ? paint[y * pixels + x] : "currentColor";
        const opacity = alpha[y * pixels + x++];
        while (x < pixels && alpha[y * pixels + x] === opacity &&
          (!paint || paint[y * pixels + x] === fill)) x++;
        if (!opacity) continue;
        const style = paint ? opacity + "/" + fill : opacity;
        if (!rows.has(style)) rows.set(style, {opacity, fill, chunks:[]});
        rows.get(style).chunks.push(`M${start} ${y}h${x-start}v1H${start}z`);
      }
    }
    const group = svgElement("g");
    group.id = prefix + key;
    group.setAttribute("shape-rendering", "crispEdges");
    for (const {opacity, fill, chunks} of rows.values()) {
      const path = svgElement("path");
      path.setAttribute("d", chunks.join(""));
      path.setAttribute("fill-opacity", String(opacity / 255));
      if (fill !== "currentColor") path.setAttribute("fill", fill);
      group.append(path);
    }
    definitions.append(group);
    masks.set(key, group.id);
    return group.id;
  }

  function paint(icon) {
    const {id, zoom, svg, use} = icon;
    const size = drawings[id][1];
    const ratio = window.devicePixelRatio || 1;
    const pixels = Math.max(1, Math.round(size * ratio));
    // At native size each square gets exactly one physical pixel. The outer
    // box keeps the requested layout size (18 CSS px is 22.5 pixels at 125%).
    const length = pixels * zoom / ratio;
    svg.style.width = svg.style.height = length + "px";
    svg.style.left = svg.style.top = (size * zoom - length) / 2 + "px";
    svg.setAttribute("viewBox", `0 0 ${pixels} ${pixels}`);
    use.setAttribute("href", "#" + getSymbol(id, pixels));
  }

  function refresh() {
    const ratio = window.devicePixelRatio || 1;
    if (ratio === watchedRatio) return;
    watchedRatio = ratio;
    if (media) media.removeEventListener("change", refresh);
    media = matchMedia(`(resolution: ${ratio}dppx)`);
    media.addEventListener("change", refresh);
    for (const icon of active) paint(icon);
    window.dispatchEvent(new Event("draft-icons-scalechange"));
  }

  // A custom element tracks insertion and removal, including reused toolbar
  // buttons. Disconnected icons therefore do not accumulate in the live set.
  const tag = "draft-pixel-icon";
  class DraftPixelIcon extends HTMLElement {
    connectedCallback() {
      if (!this.drawing) return;
      active.add(this.drawing);
      paint(this.drawing);
    }
    disconnectedCallback() { active.delete(this.drawing); }
  }
  customElements.define(tag, DraftPixelIcon);

  function create(id, {zoom = 1} = {}) {
    if (!Object.hasOwn(drawings, id)) throw new RangeError("Unknown drafting icon: " + id);
    if (!Number.isInteger(zoom) || zoom < 1) throw new RangeError("Use a positive integer magnification.");
    const size = drawings[id][1] * zoom;
    const element = document.createElement(tag);
    element.setAttribute("aria-hidden", "true");
    element.style.cssText = `position:relative;display:inline-block;vertical-align:middle;flex:none;width:${size}px;height:${size}px;line-height:0;pointer-events:none`;
    const svg = svgElement("svg");
    svg.style.cssText = "position:absolute;display:block;overflow:visible;fill:currentColor";
    const use = svgElement("use");
    svg.append(use);
    element.append(svg);
    element.drawing = {id, zoom, svg, use};
    return element;
  }

  refresh();
  window.addEventListener("resize", refresh);
  // Embedded hosts can change the display ratio without a media or resize
  // notification. One idle check covers the entire set; repaint only on change.
  window.setInterval(() => { if (active.size && !document.hidden) refresh(); }, 1000);
  window.DraftIcons = {drawings, create};
})();
