/* Drafting icons. Load as a classic script, then append DraftIcons.create("circle")
   inside a labelled button. Icons inherit the surrounding CSS color.
   Coordinates are in each icon's native CSS square. */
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
    }],

    // Group 2. Opacity draws directly into whole screen pixels.
    opacity: ["Opacity", 13, p => opacityGrid(p.pixels)],
    angle: ["Angle", 13, p => {
      const x = p.fit(1.5), y = p.fit(10.5);
      const r = Math.round(5.5 * p.scale) / p.scale;
      const diag = r / Math.SQRT2;
      p.stroke(`M ${p.edge(12)} ${y} H ${x} l 8 -8`, 1, "round");
      p.stroke(`M ${x+r} ${y} A ${r} ${r} 0 0 0 ${x+diag} ${y-diag}`);
    }],
    "corner-radius": ["Corner radius", 13, p => {
      const rail = p.fit(2.5), tangent = p.fit(7.5), r = tangent - rail;
      p.stroke(`M ${rail} ${p.edge(12)} V ${tangent} A ${r} ${r} 0 0 1 ${tangent} ${rail} H ${p.edge(12)}`);
    }],
    "middle-click": ["Middle-click", 12, p => {
      // Fit one centre for the wheel and both sides of the shell.
      const centre = p.fit(6);
      const r = Math.round(3 * p.scale) / p.scale;
      const left = centre - r, right = centre + r;
      const upper = p.fit(.5) + r, lower = p.fit(11.5) - r;
      p.stroke(`M ${left} ${upper} A ${r} ${r} 0 0 1 ${right} ${upper}
        V ${lower} A ${r} ${r} 0 0 1 ${left} ${lower} Z`);
      p.block(centre - p.baseWidth/2, 3, centre + p.baseWidth/2, 6);
    }],
    hatch: ["Hatch", 16, p => {
      const lo = p.fit(2.5), hi = p.fit(13.5);
      // Whole-pixel translations give all three diagonals the same pixel profile.
      const spanPixels = Math.round((hi - lo) * p.scale);
      const pitch = Math.round(spanPixels / 2) / p.scale;
      p.stroke(`M ${lo} ${hi-pitch} L ${hi-pitch} ${lo} M ${lo} ${hi} L ${hi} ${lo}
        M ${lo+pitch} ${hi} L ${hi} ${lo+pitch}`);
      p.box(2.5, 2.5, 13.5, 13.5);
    }],
    shadow: ["Shadow", 16, p => {
      p.ink("shade", () => p.block(5, 5, 15, 15));
      p.node(2.5, 2.5, 11.5, 11.5);
    }],
    "copy-style": ["Copy style", 16, p => {
      const bristles = "M @2.5 @9.5 H @13.5 V @14.5 L 10.75 12.6 L 8 14.5 L 5.25 12.6 L @2.5 @14.5 Z";
      p.ink("tone", () => p.fill(bristles));
      p.stroke(bristles, 1, "round");
      p.node(2.5, 6.5, 13.5, 9.5);
      const left = p.fit(6.5), right = p.fit(9.5), r = (right-left)/2;
      const bend = p.fit(1.5) + r;
      p.stroke(`M ${left} @6.5 V ${bend} A ${r} ${r} 0 0 1 ${right} ${bend} V @6.5`);
    }],
    "to-front": ["Bring to the front", 16, p => {
      p.node(1.5, 1.5, 8.5, 8.5);
      p.node(4.5, 4.5, 11.5, 11.5);
      const face = "M @7.5 @7.5 H @14.5 V @14.5 H @7.5 Z";
      p.ink("tone", () => p.fill(face));
      p.stroke(face);
    }],
    "align-left": ["Align left edges", 16, p => {
      p.stroke(`M @1.5 ${p.edge(1)} V ${p.edge(15)}`);
      for (const bar of ["M @4.5 @3.5 H @14.5 V @6.5 H @4.5 Z",
                         "M @4.5 @9.5 H @10.5 V @12.5 H @4.5 Z"]) {
        p.ink("tone", () => p.fill(bar));
        p.stroke(bar);
      }
    }],
    "arrowheads-both": ["Arrowheads at both ends", 16, p => {
      const y = p.fit(8), left = p.fit(2.5), right = p.fit(13.5);
      p.stroke(`M ${left} ${y} H ${right}`);
      p.stroke(`M ${left+3.1} ${y-3.1} L ${left} ${y} l 3.1 3.1
        M ${right-3.1} ${y-3.1} L ${right} ${y} l -3.1 3.1`, 1.04, "round");
    }],
    lock: ["Lock", 16, p => {
      const left = p.fit(5.5), right = p.fit(10.5), r = (right-left)/2;
      const tangent = p.fit(1.5) + r;
      p.stroke(`M ${left} @7.5 V ${tangent} A ${r} ${r} 0 0 1 ${right} ${tangent} V @7.5`);
      p.stroke("M @3.5 @7.5 H @12.5 V @14.5 H @3.5 Z", 1, "round");
    }],
    "keep-proportions": ["Keep the proportions", 16, p => {
      p.stroke("M 7.35 5.25 L 9.5 3.1 A 2.4 2.4 0 0 1 12.9 6.5 L 10.75 8.65 M 8.65 10.75 L 6.5 12.9 A 2.4 2.4 0 0 1 3.1 9.5 L 5.25 7.35", 1.06);
      p.stroke("M 5.8 10.2 L 10.2 5.8", 1.06);
    }],
    search: ["Search", 16, p => {
      const lo = p.fit(2.5), hi = p.fit(11.5);
      const r = (hi-lo)/2, joint = lo+r+r/Math.SQRT2;
      p.stroke(`M ${joint} ${joint} L 14 14`, 1.06);
      p.strokeCircle(lo+r, lo+r, r, 1.06);
    }],
    group: ["Group", 16, p => {
      // The same two corners and centre dash on every side.
      const lo = p.fit(1.5), hi = p.fit(14.5), tip = p.edge(4);
      const start = p.edge(6), end = 16-start;
      p.stroke(`M ${lo} ${tip} V ${lo} H ${tip} M ${16-tip} ${lo} H ${hi} V ${tip}
        M ${lo} ${16-tip} V ${hi} H ${tip} M ${16-tip} ${hi} H ${hi} V ${16-tip}
        M ${start} ${lo} H ${end} M ${start} ${hi} H ${end}
        M ${lo} ${start} V ${end} M ${hi} ${start} V ${end}`);
      p.box(4.5, 4.5, 7.5, 7.5);
      p.ring(10, 10, 1.9);
    }],
    mirror: ["Mirror left – right", 16, p => {
      const x = p.fit(8);
      p.stroke(`M ${x} ${p.edge(1)} V ${p.edge(4)} M ${x} ${p.edge(6)} V ${p.edge(10)} M ${x} ${p.edge(12)} V ${p.edge(15)}`);
      const near = Math.round(2*p.scale)/p.scale, far = Math.round(6*p.scale)/p.scale;
      const triangle = side => `M ${x+side*near} @4.5 V @12.5 H ${x+side*far} Z`;
      p.ink("tone", () => p.fill(triangle(-1)));
      p.stroke(triangle(-1), 1, "round");
      p.stroke(triangle(1), 1, "round");
    }],
    "rotate-by-reference": ["Rotate by reference", 16, p => {
      const left = p.fit(2.5), right = p.fit(13.5), cx = (left+right)/2;
      const bottom = p.fit(12.5), r = cx-left, cy = bottom-r, tip = p.fit(4.5);
      p.stroke(`M ${left} ${cy} A ${r} ${r} 0 1 1 ${cx} ${bottom} H ${tip}`, 1.06);
      p.stroke(`M ${tip+3} ${bottom-3} L ${tip} ${bottom} l 3 3`, 1.04, "round");
      p.block(cx-1, cy-1, cx+1, cy+1);
    }],
    "screw-conveyor": ["Screw conveyor", 20, p => {
      const top = p.fit(7.5), r = (p.fit(12.5)-top)/2, cx = p.fit(1.5)+r;
      p.block(cx+r, 9, 8, 11);
      p.strokeCircle(cx, top+r, r, 1.06);
      p.box(7.5, 6.5, 18.5, 13.5);
      const start = p.fit(7.5), end = p.fit(18.5), pitch = (end-start)/2;
      for (let i = 0; i < 2; i++) {
        const x = start + (i + .25) * pitch;
        p.stroke(`M ${x} @13.5 L ${x+pitch*.55} @6.5`);
      }
    }],
    "snap-point": ["Snap point", 20, p => {
      const x = p.fit(13.5), y = p.fit(7.5), r = Math.round(3.5*p.scale)/p.scale;
      const reach = r + p.baseWidth + 1/p.scale;
      const halfPen = p.baseWidth/2;
      const gap = Math.max(1, Math.round(p.scale))/p.scale;
      p.stroke(`M ${p.edge(1)} ${y} H ${x-reach+halfPen-gap}
        M ${x} ${y+reach-halfPen+gap} V ${p.edge(19)}`);
      p.ink("pink", () => {
        p.strokeCircle(x, y, r, 1.04);
        p.stroke(`M ${x-reach+halfPen} ${y} H ${x+reach-halfPen} M ${x} ${y-reach+halfPen} V ${y+reach-halfPen}`);
      });
    }],

    // Group 3. The line samples describe an object's style, so their height
    // follows the sample size independently of the drawing pen.
    "no-line": ["No line", 18, p => {
      const r = 9 - p.fit(3.5), d = r / Math.SQRT2;
      p.stroke(`M ${9-d} ${9+d} L ${9+d} ${9-d}`, 1.08);
      p.strokeCircle(9, 9, r, 1.06);
    }],
    "line-solid": ["Line style: solid", 16, p => lineSample(p, 1)],
    "line-dashed": ["Line style: dashed", 16, p => lineSample(p, 3)],
    "line-dotted": ["Line style: dotted", 16, p => lineSample(p, 4)],
    "arrowheads-none": ["No arrowheads", 16, p => arrowEnd(p)],
    "arrowhead-start": ["Arrowhead at the start", 16, p => arrowEnd(p, "start")],
    "arrowhead-end": ["Arrowhead at the end", 16, p => arrowEnd(p, "end")],
    "text-style": ["Text style", 16, p => {
      const top = p.fit(1.5), foot = p.edge(10);
      const leg = p.edge(4.5), cross = p.fit(7);
      const halfBar = leg * (cross - top) / (foot - top);
      p.stroke(`M ${8-leg} ${foot} L 8 ${top} L ${8+leg} ${foot}
        M ${8-halfBar} ${cross} H ${8+halfBar}`, 1, "round");
      const swatch = "M @2.5 @12.5 H @13.5 V @15.5 H @2.5 Z";
      p.ink("live", () => p.fill(swatch));
      p.stroke(swatch);
    }],
    "dropdown-arrow": ["Open a list", 14, p => {
      const half = Math.round(3 * p.scale) / p.scale;
      p.stroke(`M ${7-half} ${7-half/2} l ${half} ${half} l ${half} ${-half}`, 1.04, "round");
    }],
    "to-back": ["Send to the back", 16, p => {
      greyFace(p, "M @1.5 @1.5 H @8.5 V @8.5 H @1.5 Z");
      p.node(4.5, 4.5, 11.5, 11.5);
      p.node(7.5, 7.5, 14.5, 14.5);
    }],
    backward: ["One step back", 16, p => {
      greyFace(p, "M @2.5 @2.5 H @9.5 V @9.5 H @2.5 Z");
      p.node(6.5, 6.5, 13.5, 13.5);
    }],
    forward: ["One step forward", 16, p => {
      p.node(2.5, 2.5, 9.5, 9.5);
      greyFace(p, "M @6.5 @6.5 H @13.5 V @13.5 H @6.5 Z");
    }],
    "mirror-top-bottom": ["Mirror top – bottom", 16, p => {
      const y = p.fit(8);
      p.stroke(`M ${p.edge(1)} ${y} H ${p.edge(4)} M ${p.edge(6)} ${y} H ${p.edge(10)} M ${p.edge(12)} ${y} H ${p.edge(15)}`);
      const near = Math.round(2*p.scale)/p.scale, far = Math.round(6*p.scale)/p.scale;
      const triangle = side => `M @4.5 ${y+side*near} H @12.5 V ${y+side*far} Z`;
      greyFace(p, triangle(-1), "round");
      p.stroke(triangle(1), 1, "round");
    }],
    ungroup: ["Ungroup", 16, p => {
      const lo = p.fit(1.5), hi = p.fit(14.5), tip = p.edge(4);
      const start = p.edge(5.5), end = p.edge(7.5);
      p.stroke(`M ${16-tip} ${lo} H ${hi} V ${tip}
        M ${tip} ${hi} H ${lo} V ${16-tip}
        M ${16-end} ${lo} H ${16-start} M ${hi} ${start} V ${end}
        M ${start} ${hi} H ${end} M ${lo} ${16-end} V ${16-start}`);
      p.box(1.5, 1.5, 6.5, 6.5);
      p.ring(11.5, 11.5, 3);
    }],
    combine: ["Combine (unite)", 16, p => {
      greyFace(p, "M @2.5 @2.5 H @9.5 V @6.5 H @13.5 V @13.5 H @6.5 V @9.5 H @2.5 Z");
    }],
    array: ["Array", 16, p => {
      greyFace(p, "M @2.5 @2.5 H @6.5 V @6.5 H @2.5 Z");
      p.box(9.5, 2.5, 13.5, 6.5);
      p.box(2.5, 9.5, 6.5, 13.5);
      p.box(9.5, 9.5, 13.5, 13.5);
    }],
    cut: ["Cut", 16, p => {
      p.stroke(`M @5.5 ${p.edge(1)} V ${p.edge(15)} M ${p.edge(1)} @10.5 H @5.5`);
      const centre = p.fit(10.5), y = p.fit(4.5), arm = Math.round(2*p.scale)/p.scale;
      p.stroke(`M ${centre-arm} ${y-arm} l ${2*arm} ${2*arm}
        M ${centre-arm} ${y+arm} l ${2*arm} ${-2*arm}`);
      const end = p.edge(15), dash = Math.round(2*p.scale)/p.scale;
      const wallEdge = p.fit(5.5) + p.baseWidth/2;
      const spacePixels = Math.round((end - wallEdge - 3*dash)*p.scale);
      const pitch = dash + Math.max(1, Math.floor(spacePixels/3))/p.scale;
      for (let i = 0; i < 3; i++) p.stroke(`M ${end-i*pitch-dash} @10.5 h ${dash}`);
    }],
    extend: ["Extend", 16, p => {
      const y = p.fit(8.5), tip = p.fit(14.5) - p.baseWidth/2;
      p.stroke(`M @14.5 ${p.edge(1)} V ${p.edge(15)} M ${p.edge(1)} ${y} H ${p.edge(4)}
        M ${p.edge(6)} ${y} H ${p.edge(8)} M ${p.edge(10)} ${y} H ${tip}`);
      p.stroke(`M ${tip-3.1} ${y-3.1} L ${tip} ${y} l -3.1 3.1`, 1.04, "round");
    }],
    offset: ["Offset", 16, p => {
      const end = p.edge(14), corner = p.fit(5.5);
      p.stroke(`M @2.5 ${end} V @2.5 H ${end}
        M ${corner} ${p.edge(8)} V ${corner} H ${p.edge(8)}`);
      for (const [a,b] of [[9,11], [12,14]]) {
        p.stroke(`M ${p.edge(a)} ${corner} H ${p.edge(b)} M ${corner} ${p.edge(a)} V ${p.edge(b)}`);
      }
    }],
    resize: ["Resize", 16, p => {
      const lo = p.fit(1.5), hi = p.fit(14.5);
      const end = p.edge(4), inner = p.edge(6);
      // The corner pieces and gaps echo the selection frame on Group.
      p.stroke(`M ${lo} ${end} V ${lo} H ${end} M ${inner} ${lo} H ${16-inner}
        M ${16-end} ${lo} H ${hi} V ${end} M ${hi} ${inner} V ${16-inner}
        M ${hi} ${16-end} V ${hi} H ${16-end}`);
      p.box(1.5, 8.5, 7.5, 14.5);
      p.stroke("M @7.5 @8.5 L @11.5 @4.5", 1.08);
      p.stroke("M @8.5 @4.5 H @11.5 V @7.5");
    }]
  };

  function greyFace(p, outline, join = "miter") {
    p.ink("tone", () => p.fill(outline));
    p.stroke(outline, 1, join);
  }

  function arrowEnd(p, which) {
    const y = p.fit(8), left = p.fit(2.5), right = p.fit(13.5);
    p.stroke(`M ${left} ${y} H ${right}`);
    if (which === "start") p.stroke(`M ${left+3.1} ${y-3.1} L ${left} ${y} l 3.1 3.1`, 1.04, "round");
    if (which === "end") p.stroke(`M ${right-3.1} ${y-3.1} L ${right} ${y} l -3.1 3.1`, 1.04, "round");
  }

  function lineSample(p, count) {
    const height = Math.max(1, Math.round(2*p.scale));
    const top = Math.floor((p.pixels-height)/2);
    const width = count === 4 ? height : Math.round((count === 3 ? 4 : 14)*p.scale);
    const gap = Math.floor((p.pixels-count*width) / Math.max(1, count-1));
    const pitch = width + Math.min(height, gap);
    const start = Math.floor((p.pixels - width - (count-1)*pitch)/2);
    for (let i = 0; i < count; i++) {
      const left = start + i*pitch;
      p.block(left/p.scale, top/p.scale, (left+width)/p.scale, (top+height)/p.scale);
    }
  }

  function opacityGrid(pixels) {
    // Below seven pixels the grid cannot fit four cells and three gaps.
    // Sample its smallest complete arrangement at the available resolution.
    if (pixels < 7) {
      const grid = opacityGrid(7);
      const at = n => Math.floor((n+.5)*7/pixels);
      const sample = (_, i) => at(Math.floor(i/pixels))*7 + at(i%pixels);
      const indices = Array.from({length:pixels*pixels}, sample);
      return {alpha:Uint8Array.from(indices, i => grid.alpha[i]), paint:indices.map(i => grid.paint[i])};
    }
    const side = Math.max(1, Math.round(2*pixels/13));
    // Leave at least one pixel between cells, including at intermediate ratios.
    const cell = Math.min(side, Math.max(1, Math.floor((pixels-3)/4)));
    const gap = Math.max(1, Math.min(Math.round((pixels-2-4*cell)/3), Math.floor((pixels-4*cell)/3)));
    const origin = Math.floor((pixels-4*cell-3*gap)/2);
    const alpha = new Uint8Array(pixels*pixels);
    const paint = new Array(alpha.length);
    const light = [18,25,34,45,59,77,100];
    const dark = [14,27,41,55,70,85,100];
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const level = row + col;
        const percent = `calc(${light[level]}% + ${dark[level]-light[level]}% * var(--icon-dark, 0))`;
        const fill = level === 6 ? "currentColor" : `color-mix(in srgb, currentColor ${percent}, transparent)`;
        for (let y = 0; y < cell; y++) {
          const first = (origin+row*(cell+gap)+y)*pixels + origin+col*(cell+gap);
          alpha.fill(255, first, first+cell);
          paint.fill(fill, first, first+cell);
        }
      }
    }
    return {alpha, paint};
  }

  const samples = 16;
  // Temporary channel labels on the sampling canvas. The SVG supplies the
  // visible colours from CSS at each use, including after a theme change.
  const channelLabels = ["#000000", "#ff0000", "#00ff00", "#0000ff"];
  const cssPaint = {ink:"currentColor", red:"var(--icon-red, currentColor)",
    green:"var(--icon-green, currentColor)", tone:"var(--icon-tone, currentColor)",
    pink:"var(--icon-pink, currentColor)", live:"var(--icon-live, currentColor)",
    shade:"color-mix(in srgb, currentColor 45%, transparent)"};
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
    const channels = ["ink", null, null, null];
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
      pixels, scale, fit, edge, box, strokeCircle, baseWidth: width / scale,
      channels,
      get hasAccent() { return hasAccent; },
      ink(name, drawPart) {
        if (!Object.hasOwn(cssPaint, name)) throw new RangeError("Unknown icon ink: " + name);
        let channel = channels.indexOf(name);
        if (channel < 0) {
          const preferred = {red:1, green:2, tone:3}[name];
          channel = preferred && !channels[preferred] ? preferred : channels.indexOf(null);
          if (channel < 0) throw new RangeError("A sampled icon supports three accent inks");
          channels[channel] = name;
        }
        if (name !== "ink") hasAccent = true;
        ctx.save();
        try {
          ctx.strokeStyle = ctx.fillStyle = channelLabels[channel];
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

  function pixelPaint(total, red, green, tone, channels) {
    // Only the visible shares survive overpainting at the sampling resolution.
    // Mix their colours inside the pixel, then apply the silhouette opacity once.
    const shares = [Math.max(0, 255 * total - red - green - tone), red, green, tone];
    let paint = "currentColor";
    let previous = 0;
    for (let i = 0; i < shares.length; i++) {
      const share = shares[i];
      if (!share) continue;
      const colour = cssPaint[channels[i]];
      paint = previous
        ? `color-mix(in srgb, ${paint} ${(100 * previous / (previous + share)).toFixed(4)}%, ${colour})`
        : colour;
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
    const grid = draw(pen);
    if (grid?.alpha instanceof Uint8Array && grid.paint) return grid;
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
        if (paint) paint[y * pixels + x] = pixelPaint(sum, red, green, tone, pen.channels);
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
