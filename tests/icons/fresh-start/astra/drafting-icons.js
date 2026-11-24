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
      const top = p.fit(6.5), bottom = p.fit(14.5);
      const radius = (bottom-top)/2, tangent = p.fit(14.8)-radius;
      p.stroke(`M @3.5 ${top} H ${tangent} a ${radius} ${radius} 0 0 1 0 ${2*radius} H 8`);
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
      const x = p.fit(4.5), y = p.fit(11.5);
      const top = p.fit(2.5) - p.baseWidth / 2;
      const right = p.fit(14.5) + p.baseWidth / 2;
      p.ink("tone", () => p.fill(`M ${x} ${top} H ${right} V ${y} H ${x} Z`));
      p.stroke(`M ${x} ${top} V ${p.edge(15)} M ${p.edge(1)} ${y} H ${right}`);
      p.ink("red", () => p.disc(x, y, 1.85));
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
      const lo = p.fit(1.5), hi = p.fit(14.5), end = p.edge(5);
      p.stroke(`M ${lo} ${end} V ${lo} H ${end} M ${16-end} ${lo} H ${hi} V ${end}
        M ${lo} ${16-end} V ${hi} H ${end} M ${16-end} ${hi} H ${hi} V ${16-end}`);
      p.box(3.5, 3.5, 6.5, 6.5);
      p.ring(10, 10, 2.4);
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
      // Use a single grid pixel for the fine pen and the round pivot for heavier pens.
      const singlePixel = p.pixels < 24;
      const pixel = Math.floor(p.pixels/2);
      const cx = singlePixel ? (pixel+0.5)/p.scale : 8, cy = cx, radius = 5.7;
      const tipX = p.fit(10.5), tipY = p.fit(13.5);
      // Redo's arc approaches its tip along a short diagonal, turned clockwise here.
      const endX = cx+radius/Math.SQRT2, endY = cy+radius/Math.SQRT2;
      p.stroke(`M ${cx-radius} ${cy} A ${radius} ${radius} 0 1 1 ${endX} ${endY} L ${tipX} ${tipY}`, 1.06);
      const arm = Math.round(3.7*p.scale)/p.scale;
      p.stroke(`M ${tipX} ${tipY-arm} V ${tipY} H ${tipX+arm}`);
      if (singlePixel) {
        p.block(pixel/p.scale, pixel/p.scale, (pixel+1)/p.scale, (pixel+1)/p.scale);
      } else {
        p.disc(cx, cy, 1.2);
      }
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
      const pixel = 1/p.scale;
      // One clear device pixel above and below the drawing.
      const bottom = 16-pixel, stripTop = bottom-Math.round(5*p.scale)*pixel;
      const slope = 5.5/10.25; // Half-width divided by rise in the original A.
      const halfPen = p.baseWidth/2;
      const capX = halfPen/Math.hypot(1, slope);
      // Even the lowest corner of a sloping foot clears the strip by one pixel.
      const foot = stripTop-pixel-capX*slope;
      const left = p.edge(3), right = 16-left;
      const leg = Math.min((foot-pixel-halfPen)*slope, 8-left-capX);
      const top = foot-leg/slope;
      const centre = 8, cross = p.fit(top+(foot-top)*0.65);
      const halfBar = (cross-top)*slope;
      p.stroke(`M ${centre-leg} ${foot} L ${centre} ${top} L ${centre+leg} ${foot}
        M ${centre-halfBar} ${cross} H ${centre+halfBar}`, 1, "round");
      p.ink("shade", () => p.block(left, stripTop, right, bottom));
      if (right-left > 2*pixel && stripTop+2*pixel < bottom) {
        p.ink("live", () => p.block(left+pixel, stripTop+pixel, right-pixel, bottom-pixel));
      }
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
    combine: ["Combine (unite)", 16, p => combineShapes(p, "unite")],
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
      const tipX = p.fit(11.5), tipY = p.fit(4.5);
      const wing = Math.round(2.6*p.scale)/p.scale;
      // Ease the extra ink where the two-pixel shaft meets the corner.
      const headWeight = p.baseWidth*p.scale >= 2 ? 0.78 : 1;
      p.stroke(`M ${tipX-wing} ${tipY} H ${tipX} V ${tipY+wing}`, headWeight);
    }],

    // Group 4. Image / PDF controls, text alignment and number fields.
    crop: ["Crop", 16, p => {
      const end = p.edge(1);
      p.stroke(`M @4.5 ${end} V @11.5 H ${16-end} M ${end} @4.5 H @11.5 V ${16-end}`);
    }],
    "cut-out": ["Cut out", 16, p => {
      const left = p.fit(2), right = p.fit(6.5), r = (right-left)/2;
      const cx = left+r, cy = p.fit(13.5)-r;
      const x = cx+r/Math.SQRT2, y = cy-r/Math.SQRT2;
      // The blades cross on the centre axis and extend equally beyond the pivot.
      const rise = (8-x) + 5.75;
      p.stroke(`M ${x} ${y} l ${rise} ${-rise} M ${16-x} ${y} l ${-rise} ${-rise}`, 1.08);
      p.strokeCircle(cx, cy, r, 1.06);
      p.strokeCircle(16-cx, cy, r, 1.06);
    }],
    background: ["Background (see-through)", 16, p => {
      const cell = Math.round(4*p.scale), pen = Math.round(p.baseWidth*p.scale);
      const inside = Math.floor((p.pixels-3*cell)/2);
      const lo = (inside-pen/2)/p.scale, hi = (inside+3*cell+pen/2)/p.scale;
      p.box(lo, lo, hi, hi);
      for (const [col,row] of [[0,0],[2,0],[1,1],[0,2],[2,2]]) {
        const x = inside+col*cell, y = inside+row*cell;
        p.block(x/p.scale, y/p.scale, (x+cell)/p.scale, (y+cell)/p.scale);
      }
    }],
    "line-colours": ["Line colours", 16, p => {
      // Translate the two rising segments by whole pixels; both climb at 2:1.
      const x = p.edge(1.5), y = p.fit(12.5), unit = Math.round(2*p.scale)/p.scale;
      const rise = Math.round(3*p.scale)/p.scale, peak = Math.round(4*p.scale)/p.scale;
      p.stroke(`M ${x} ${y} l ${rise} ${-2*rise} l ${unit} ${2*unit}
        l ${peak} ${-2*peak} l ${peak} ${2*peak}`, 1.06, "round");
    }],
    "fill-areas": ["Fill areas", 16, p => {
      const face = roundedSquare(p.fit(2.5), p.fit(13.5));
      p.ink("live", () => p.fill(face));
      p.stroke(face);
    }],
    "text-left": ["Align text left", 16, p => textRows(p, "left")],
    "text-centre": ["Centre text", 16, p => textRows(p, "centre")],
    "text-right": ["Align text right", 16, p => textRows(p, "right")],
    "text-top": ["Text at the top", 16, p => framedText(p, "top")],
    "text-middle": ["Text in the middle", 16, p => framedText(p, "middle")],
    "text-bottom": ["Text at the bottom", 16, p => framedText(p, "bottom")],
    "free-crop": ["Crop to a free shape", 16, p => {
      const x = p.fit(2.5), y = p.fit(7.5);
      p.stroke(`M ${x} ${y} l 4 -4 L @12.5 6.5 V 9.5 l -4 4 L 4.5 11.5 Z`);
      const half = Math.round(p.scale)/p.scale+p.baseWidth/2;
      p.block(x-half, y-half, x+half, y+half);
    }],
    "show-all": ["Show everything again", 16, p => {
      const c = p.fit(8), r = Math.round(6*p.scale)/p.scale;
      const arm = (Math.round(2.5*p.scale)+p.baseWidth*p.scale/2)/p.scale;
      p.stroke(roundedSquare(c-r, c+r));
      p.stroke(`M ${c-arm} ${c} H ${c+arm} M ${c} ${c-arm} V ${c+arm}`);
    }],
    "black-white": ["Black and white", 13, p => {
      const c = 6.5, r = c-p.fit(1.5);
      p.fill(`M ${c} ${c-r} a ${r} ${r} 0 0 1 0 ${2*r} Z`);
      p.strokeCircle(c, c, r, 1.06);
    }],
    "line-thickness": ["Line thickness", 13, p => p.block(1, 5, 12, 8)],
    trash: ["Clear", 16, p => {
      const pitch = Math.round(2.75*p.scale)/p.scale;
      const left = p.fit(8-1.5*pitch), right = left+3*pitch;
      const a = left+pitch, b = right-pitch, overhang = Math.round(1.5*p.scale)/p.scale;
      p.stroke(`M ${left-overhang-p.baseWidth/2} @4.5 H ${right+overhang+p.baseWidth/2}
        M ${a} @4.5 V @2 H ${b} V @4.5 M ${left} @4.5 V @13.5 H ${right} V @4.5
        M ${a} ${p.edge(7)} V ${p.edge(12)} M ${b} ${p.edge(7)} V ${p.edge(12)}`);
    }],
    gap: ["Close gaps", 13, p => {
      const y = p.fit(6.5), half = Math.round(2.5*p.scale)/p.scale+p.baseWidth/2;
      p.stroke(`M 0 ${y} H @4.5 M @8.5 ${y} H 13 M @4.5 ${y-half} V ${y+half}
        M @8.5 ${y-half} V ${y+half}`);
    }],
    "resize-by-factor": ["Resize by a factor", 16, p => {
      p.box(1.5, 6.5, 9.5, 14.5);
      greyFace(p, "M @1.5 @9.5 H @6.5 V @14.5 H @1.5 Z");
      p.stroke("M 10.5 1 l 4 4 M 14.5 1 l -4 4");
    }],
    "plan-scale": ["Plan scale", 16, p => {
      const pitch = Math.round(3*p.scale)/p.scale;
      const left = p.fit(8-2*pitch), right = left+4*pitch;
      p.box(left, 3.5, right, 7.5);
      for (let i = 1; i < 4; i++) {
        const x = left+i*pitch;
        const end = i === 2 ? p.fit(7.5) : p.edge(5.5);
        p.stroke(`M ${x} @3.5 V ${end}`);
      }
      p.stroke(`M ${left} ${p.edge(10)} V ${p.edge(14)} M ${right} ${p.edge(10)} V ${p.edge(14)}
        M ${left} @12.5 H ${right}`);
    }],

    // Group 5. Menu companions and the hatch spacing field.
    "align-centres": ["Align centres", 16, p => alignBars(p, "centre", false)],
    "align-right": ["Align right edges", 16, p => alignBars(p, "end", false)],
    "align-top": ["Align top edges", 16, p => alignBars(p, "start", true)],
    "align-middles": ["Align middles", 16, p => alignBars(p, "centre", true)],
    "align-bottom": ["Align bottom edges", 16, p => alignBars(p, "end", true)],
    "distribute-across": ["Same gaps, left to right", 16, p => distributeBars(p, false)],
    "distribute-down": ["Same gaps, top to bottom", 16, p => distributeBars(p, true)],
    "minus-front": ["Minus front", 16, p => combineShapes(p, "minus")],
    intersect: ["Intersect", 16, p => combineShapes(p, "intersect")],
    exclude: ["Exclude", 16, p => combineShapes(p, "exclude")],
    divide: ["Divide", 16, p => combineShapes(p, "divide")],
    "join-lines": ["Join lines", 16, p => {
      const x = p.fit(8), y = p.fit(6.5);
      const reach = Math.round(3*p.scale)/p.scale;
      const halfNode = Math.max(1, Math.round(p.scale))/p.scale + p.baseWidth/2;
      p.stroke(`M 2 12 L ${x-reach} ${y} H ${x+reach} l 4 -4`, 1, "round");
      p.block(x-halfNode, y-halfNode, x+halfNode, y+halfNode);
      dashRun(p, p.edge(3), p.edge(13), p.fit(14.5), false);
    }],
    "cloud-small": ["Revision cloud: small bumps", 16, p => {
      // Four shallow lobes across and two down. The corner lobes turn
      // continuously onto the sides; the medium cloud has three wider crowns.
      p.stroke("M 2.6 5.1 C 2.6 3.25 4.45 2.75 5.25 4.5 C 5.75 2.65 7.45 2.55 8 4.4 C 8.55 2.55 10.25 2.65 10.75 4.5 C 11.55 2.75 13.4 3.25 13.4 5.1 C 15.15 5.15 15.15 7.35 13.6 8 C 15.15 8.65 15.15 10.85 13.4 10.9 C 13.4 12.75 11.55 13.25 10.75 11.5 C 10.25 13.35 8.55 13.45 8 11.6 C 7.45 13.45 5.75 13.35 5.25 11.5 C 4.45 13.25 2.6 12.75 2.6 10.9 C .85 10.85 .85 8.65 2.4 8 C .85 7.35 .85 5.15 2.6 5.1 Z", 1.06, "round");
    }],
    "cloud-medium": ["Revision cloud: medium bumps", 16, p => {
      // The toolbar cloud at four fifths of its size, with the menu pen.
      p.stroke("M 3.12 4.96 C 3.12 2.84 5.68 2.56 6.4 4.44 C 6.84 2.24 9.16 2.24 9.6 4.44 C 10.32 2.56 12.88 2.84 12.88 4.96 C 15.04 4.96 15.16 7.48 13.36 8 C 15.16 8.52 15.04 11.04 12.88 11.04 C 12.88 13.16 10.32 13.44 9.6 11.56 C 9.16 13.76 6.84 13.76 6.4 11.56 C 5.68 13.44 3.12 13.16 3.12 11.04 C .96 11.04 .84 8.52 2.64 8 C .84 7.48 .96 4.96 3.12 4.96 Z", 1.06, "round");
    }],
    "cloud-large": ["Revision cloud: large bumps", 16, p => scallopedCloud(p, 2, 1, 4.1, 5.25)],
    "shadow-none": ["Shadow: none", 16, p => shadowSquare(p, "none")],
    "shadow-soft": ["Shadow: soft", 16, p => shadowSquare(p, "soft")],
    "shadow-hard": ["Shadow: hard", 16, p => shadowSquare(p, "hard")],
    "shadow-glow": ["Shadow: glow", 16, p => shadowSquare(p, "glow")],
    "hatch-spacing": ["Hatch spacing", 13, p => {
      const left = p.fit(1.5), right = 13-left, y = p.fit(6.5);
      const arm = Math.max(1, Math.round(2.5*p.scale))/p.scale;
      p.stroke(`M ${left} ${y} H ${right} M ${left+arm} ${y-arm} L ${left} ${y} l ${arm} ${arm}
        M ${right-arm} ${y-arm} L ${right} ${y} l ${-arm} ${arm}`, 1, "round");
    }],

    // Group 6. Arrowhead, shape and conveyor menus, drawn at 16 CSS pixels.
    "head-filled": ["Arrowhead: filled", 16, p => {
      const y = p.fit(8), tip = p.fit(13.5), base = p.edge(9);
      p.stroke(`M @2.5 ${y} H ${base + p.baseWidth / 2}`);
      p.fill(`M ${base} ${y-2.6} L ${tip} ${y} L ${base} ${y+2.6} Z`);
    }],
    "head-open": ["Arrowhead: open", 16, p => arrowEnd(p, "end")],
    "head-dot": ["Arrowhead: dot", 16, p => {
      const y = p.fit(8), r = p.fit(2.5), x = p.edge(14) - r;
      p.stroke(`M @2.5 ${y} H ${x}`);
      p.disc(x, y, r);
    }],
    "circle-16": ["Circle (small)", 16, p => p.ring(8, 8, 5.5)],
    "oval-16": ["Oval (small)", 16, p => {
      const rx = 8 - p.fit(1.5), ry = 8 - p.fit(3.5);
      p.stroke(`M ${8-rx} 8 a ${rx} ${ry} 0 1 0 ${2*rx} 0 a ${rx} ${ry} 0 1 0 ${-2*rx} 0 Z`, 1.06);
    }],
    "rectangle-16": ["Rectangle (small)", 16, p => p.box(2.5, 4.5, 13.5, 11.5)],
    "rounded-16": ["Rounded rectangle (small)", 16, p => {
      const l = p.fit(2.5), t = p.fit(4.5), r = 2, arc = `a ${r} ${r} 0 0 1`;
      p.stroke(`M ${l+r} ${t} H ${16-l-r} ${arc} ${r} ${r} V ${16-t-r} ${arc} ${-r} ${r}
        H ${l+r} ${arc} ${-r} ${-r} V ${t+r} ${arc} ${r} ${-r} Z`);
    }],
    "triangle-16": ["Triangle (small)", 16, p => p.stroke("M 8 2.5 L 14 @13.5 H 2 Z", 1, "round")],
    "right-triangle-16": ["Right-angled triangle (small)", 16, p => p.stroke("M @2.5 @2.5 V @13.5 H @13.5 Z", 1, "round")],
    "diamond-16": ["Diamond (small)", 16, p => {
      // Put all four 45-degree sides through pixel centres at each size.
      const r = Math.round(6.4*p.scale)/p.scale;
      p.stroke(`M 8 ${8-r} L ${8+r} 8 L 8 ${8+r} L ${8-r} 8 Z`);
    }],
    "pentagon-16": ["Pentagon (small)", 16, p => p.stroke("M 8 1.8 L 14.4 6.5 L 12 @13.5 H 4 L 1.6 6.5 Z")],
    "hexagon-16": ["Hexagon (small)", 16, p => p.stroke("M 5 @2.5 H 11 L 14.5 8 L 11 @13.5 H 5 L 1.5 8 Z")],
    "octagon-16": ["Octagon (small)", 16, p => p.stroke("M @5.5 @1.5 H @10.5 L @14.5 @5.5 V @10.5 L @10.5 @14.5 H @5.5 L @1.5 @10.5 V @5.5 Z")],
    "belt-16": ["Conveyor: belt", 16, p => {
      conveyorFrame(p, 5.5);
      p.fill("M 7 6.6 L 10 8 L 7 9.4 Z");
    }],
    "screw-16": ["Conveyor: screw", 16, p => {
      const top = p.fit(5.5), left = p.fit(6.5), right = p.fit(14.5);
      const driveLeft = p.fit(1.2), driveRight = p.fit(5.2);
      const radius = (driveRight-driveLeft)/2, cx = driveLeft+radius;
      p.block(driveRight-p.baseWidth/2, 7, left, 9);
      p.strokeCircle(cx, 8, radius, 1.06);
      p.box(6.5, 5.5, 14.5, 10.5);
      const pitch = Math.round((right-left)*p.scale/2) / p.scale;
      for (const offset of [-pitch/2, pitch/2]) {
        const mid = (left+right)/2 + offset;
        p.stroke(`M ${mid-0.25*pitch} ${16-top} L ${mid+0.25*pitch} ${top}`);
      }
    }],
    "conveyor-plan": ["Conveyor: plan view", 16, p => conveyorFrame(p, 4.5)],
    "conveyor-side": ["Conveyor: side view", 16, p => {
      const t = p.fit(4.9), r = 8-t, x = p.fit(1.5)+r;
      p.stroke(`M ${x} ${t} H ${16-x} a ${r} ${r} 0 0 1 0 ${2*r} H ${x} a ${r} ${r} 0 0 1 0 ${-2*r} Z`);
      p.disc(x, 8, 1.15);
      p.disc(16-x, 8, 1.15);
    }],
    "arrows-off": ["Conveyor arrows: off", 16, p => conveyorArrows(p, "off")],
    "arrows-one-way": ["Conveyor arrows: one way", 16, p => conveyorArrows(p, "right")],
    "arrows-reverse": ["Conveyor arrows: reverse", 16, p => conveyorArrows(p, "left")],
    "arrows-both": ["Conveyor arrows: both ways", 16, p => conveyorArrows(p, "both")],

    // Group 7. Toolbar tools, Construction menu and Array panel.
    "callout-on-line": ["Callout on a line", 20, p => {
      const elbow = p.fit(8.5), rail = p.fit(11.5);
      p.stroke(`M ${elbow-5} ${rail+5} L ${elbow} ${rail} H ${p.edge(18)}`, 1);
      p.stroke("M 11.7 5.9 L @13.5 4.3 V 8.8", 1, "round");
      p.block(2, 15, 5, 18);
    }],
    "callout-note": ["Note", 20, p => {
      const x = p.fit(3.5), y = p.fit(16.5), rail = p.fit(11.5);
      p.stroke(`M ${p.edge(18)} ${rail} H ${x+y-rail} L ${x} ${y} M ${x} ${y-4} V ${y} H ${x+4}`);
      const pitch = Math.round(3*p.scale)/p.scale;
      p.stroke(`M ${p.edge(10)} ${rail-2*pitch} H ${p.edge(18)} M ${p.edge(10)} ${rail-pitch} H ${p.edge(15)}`);
    }],
    "height-section": ["Height mark: section", 20, p => {
      const x = p.fit(15.5), y = p.fit(4.5), arm = Math.round(2.5*p.scale)/p.scale;
      p.stroke(`M ${p.edge(2)} @16.5 H ${p.edge(18)} M ${x-arm} ${y} H ${x+arm} M ${x} ${y-arm} V ${y+arm}`);
      const triangle = "M 3.5 @8.5 H 11.5 L 7.5 @16.5 Z";
      p.clear(triangle);
      p.stroke(triangle, 1, "round");
    }],
    "height-top-view": ["Height mark: top view", 20, p => {
      const x = p.fit(6.5), y = p.fit(10), r = Math.round(5*p.scale)/p.scale;
      const arc = `a ${r} ${r} 0 0 1`;
      p.fill(`M ${x} ${y} v ${-r} ${arc} ${r} ${r} Z M ${x} ${y} v ${r} ${arc} ${-r} ${-r} Z`);
      p.strokeCircle(x, y, r, 1.06);
      const plus = p.fit(16.5), arm = Math.round(2.5*p.scale)/p.scale;
      p.stroke(`M ${plus-arm} ${y} H ${plus+arm} M ${plus} ${y-arm} V ${y+arm}`);
    }],
    "construction-line-16": ["Construction line (small)", 16, p => {
      p.ink("red", () => p.stroke("M 1.6 12.8 L 14.4 3.2", 1.07));
      p.disc(4.8, 10.4, 1.65);
    }],
    "construction-cross": ["Construction cross", 16, p => {
      const c = p.fit(8), arm = c-p.edge(1.5);
      p.ink("red", () => p.stroke(`M ${c-arm} ${c} H ${c+arm} M ${c} ${c-arm} V ${c+arm}`));
      p.disc(c, c, 1.65);
    }],
    "snap-point-16": ["Snap point (small)", 16, p => {
      const x = p.fit(10.5), y = p.fit(5.5), r = Math.round(3*p.scale)/p.scale;
      const arm = r + p.baseWidth/2 + 1/p.scale;
      const gap = p.baseWidth;
      p.stroke(`M ${p.edge(1)} ${y} H ${x-arm-gap} M ${x} ${y+arm+gap} V ${p.edge(15)}`);
      p.ink("pink", () => {
        p.strokeCircle(x, y, r, 1.04);
        p.stroke(`M ${x-arm} ${y} H ${x+arm} M ${x} ${y-arm} V ${y+arm}`);
      });
    }],
    oval: ["Oval", 20, p => {
      const rx = 10-p.fit(2.5), ry = 10-p.fit(4.5);
      p.stroke(`M ${10-rx} 10 a ${rx} ${ry} 0 1 0 ${2*rx} 0 a ${rx} ${ry} 0 1 0 ${-2*rx} 0 Z`, 1.06);
    }],
    "rounded-rectangle": ["Rounded rectangle", 20, p => {
      const l = p.fit(3.5), t = p.fit(5.5), r = 2.5, arc = `a ${r} ${r} 0 0 1`;
      p.stroke(`M ${l+r} ${t} H ${20-l-r} ${arc} ${r} ${r} V ${20-t-r} ${arc} ${-r} ${r}
        H ${l+r} ${arc} ${-r} ${-r} V ${t+r} ${arc} ${r} ${-r} Z`);
    }],
    "right-triangle": ["Right-angled triangle", 20, p => p.stroke("M @3.5 @3.5 V @16.5 H @16.5 Z", 1, "round")],
    diamond: ["Diamond", 20, p => {
      const r = Math.round(7.8*p.scale)/p.scale;
      p.stroke(`M 10 ${10-r} L ${10+r} 10 L 10 ${10+r} L ${10-r} 10 Z`);
    }],
    pentagon: ["Pentagon", 20, p => p.stroke("M 10 2.5 L 17.6 8 L 14.7 @16.5 H 5.3 L 2.4 8 Z")],
    hexagon: ["Hexagon", 20, p => p.stroke("M 6.25 @3.5 H 13.75 L 17.5 10 L 13.75 @16.5 H 6.25 L 2.5 10 Z")],
    octagon: ["Octagon", 20, p => p.stroke("M @6.75 @2.5 H @13.25 L @17.5 @6.75 V @13.25 L @13.25 @17.5 H @6.75 L @2.5 @13.25 V @6.75 Z")],
    "go-right": ["Direction: right", 16, p => arrayDirection(p, false, false)],
    "go-up": ["Direction: up", 16, p => arrayDirection(p, true, true)],
    "turn-ccw": ["Counter-clockwise", 16, p => arrayTurn(p, false)],
    "go-left": ["Direction: left", 16, p => arrayDirection(p, false, true)],
    "go-down": ["Direction: down", 16, p => arrayDirection(p, true, false)],
    "turn-cw": ["Clockwise", 16, p => arrayTurn(p, true)],
    "colour-picker": ["Pick a colour", 16, p => {
      // The rubber grip is solid. A single collar separates it from the open glass tube.
      p.fill("M 7.5 5.5 L 11 2 H 13 L 14 3 V 5 L 10.5 8.5 Z");
      p.stroke("M 7.5 5.5 L 3 10 V 12 L 2 13 V 14 H 3 L 4 13 H 6 L 10.5 8.5", 1);
      p.stroke("M 6.25 4.25 L 11.75 9.75", 1.06);
    }],
    "submenu-arrow": ["Open a submenu", 14, p => p.stroke("M 5.25 3.5 L 8.75 7 L 5.25 10.5", 1.04)],

    "new": ["New", 16, p => {
      const centre = p.fit(8), half = Math.round(5*p.scale)/p.scale;
      const left = centre-half, right = centre+half, top = p.fit(1.5);
      const fold = Math.round(4*p.scale)/p.scale;
      p.ink("tone", () => p.fill(`M ${left} ${top} H ${right-fold} V ${top+fold} H ${right} V @14.5 H ${left} Z`));
      p.stroke(`M ${left} ${top} H ${right-fold} L ${right} ${top+fold} V @14.5 H ${left} Z
        M ${right-fold} ${top} V ${top+fold} H ${right}`);
      const y = p.fit(10), arm = Math.round(2*p.scale)/p.scale + p.baseWidth/2;
      p.stroke(`M ${centre-arm} ${y} H ${centre+arm} M ${centre} ${y-arm} V ${y+arm}`);
    }],
    open: ["Open", 16, p => {
      // The sloping front conceals the lower part of the folder's back wall.
      p.stroke("M @1.5 @13 V @3 H @5.5 L @7.5 @5 H @12.5 V @7.5");
      greyFace(p, "M @1.5 @13 L @4 @7.5 H @14.5 L @12 @13 Z", "round");
    }],
    save: ["Save", 16, p => fileDisk(p, false)],
    "save-as": ["Save as", 16, p => fileDisk(p, true)],
    present: ["Present", 16, p => presentationScreen(p, 16)],
    presenting: ["Presenting", 14, p => presentationScreen(p, 14)]
  };

  function presentationScreen(p, size) {
    const small = size === 14;
    const centre = p.fit(size/2-0.5);
    const half = Math.round((size/2-2)*p.scale)/p.scale;
    const left = centre-half, right = centre+half;
    const top = p.fit(2.5), bottom = p.fit(size-4.5), foot = p.fit(size-1.5);
    // The head occupies the missing corner of the bezel. Both cuts end on pixel edges.
    const headStart = p.edge(right-(small ? 2.75 : 3.5));
    const wing = right-headStart, headEnd = top+wing;
    const gap = p.baseWidth+1/p.scale;
    const shaft = wing+(small ? 1 : 1.5);
    p.stroke(`M ${headStart-gap} ${top} H ${left} V ${bottom} H ${right} V ${headEnd+gap}`, 1, "round");
    p.stroke(`M ${right-shaft} ${top+shaft} L ${right} ${top}`, 1.06);
    p.stroke(`M ${headStart} ${top} H ${right} V ${headEnd}`);

    p.stroke(`M ${centre} ${bottom} V ${foot}`);
    const footHalf = Math.round((small ? 2.5 : 3.5)*p.scale)/p.scale;
    p.stroke(`M ${p.edge(centre-footHalf)} ${foot} H ${p.edge(centre+footHalf)}`);
  }

  function fileDisk(p, withPencil) {
    const shell = "V @1.5 H @11.5 L @14.5 @4.5";
    if (withPencil) {
      // Stop the disk edges before the pencil so its nib is legible on both themes.
      p.stroke(`M ${p.edge(6)} @14.5 H @1.5 ${shell} V ${p.edge(6)}`);
      p.stroke(`M @4.5 @14.5 V @8.5 H ${p.edge(9)}`);
      greyFace(p, "M 7.6 14.2 L 8.15 11.55 L 12.4 7.3 L 14.5 9.4 L 10.25 13.65 Z", "round");
    } else {
      p.stroke(`M @1.5 @14.5 ${shell} V @14.5 Z`);
      p.stroke(`M @4.5 @14.5 V @8.5 H @11.5 V @14.5`);
    }
    greyFace(p, "M @4.5 @1.5 V @5.5 H @9.5 V @1.5 Z");
  }

  function arrayDirection(p, vertical, reverse) {
    const axis = p.fit(8), tip = p.fit(13.5), wing = Math.round(3.5*p.scale)/p.scale;
    const point = (along, across) => {
      const pos = reverse ? 16-along : along;
      return vertical ? `${across} ${pos}` : `${pos} ${across}`;
    };
    p.stroke(`M ${point(p.edge(2), axis)} L ${point(tip, axis)}`);
    p.stroke(`M ${point(tip-wing, axis-wing)} L ${point(tip, axis)} L ${point(tip-wing, axis+wing)}`, 1.04);
  }

  function arrayTurn(p, clockwise) {
    // An odd-width pivot has its centre halfway through a physical pixel.
    const side = Math.round(2*p.scale)/p.scale;
    const left = p.edge(6), top = p.edge(9);
    const x = clockwise ? left+side/2 : 16-left-side/2, y = top+side/2;
    const r = y-p.fit(5), dir = clockwise ? 1 : -1, end = x+dir*r;
    p.stroke(`M ${x-dir*r} ${y} A ${r} ${r} 0 0 ${clockwise ? 1 : 0} ${end} ${y}`, 1.06);
    const wing = Math.round(2.8*p.scale)/p.scale;
    p.fill(`M ${end-wing} ${y} H ${end+wing} L ${end} ${y+wing} Z`);
    p.block(x-side/2, top, x+side/2, top+side);
  }

  function conveyorFrame(p, top) {
    p.box(1.5, top, 14.5, 16-top);
    const end = p.edge(top-1.5);
    p.stroke(`M @4.5 ${end} V ${16-end} M @11.5 ${end} V ${16-end}`);
  }

  function conveyorArrows(p, mode) {
    const axis = p.fit(8), halfDot = p.baseWidth/2;
    const pitch = Math.round(3*p.scale)/p.scale;
    function dot(x) {
      p.block(x-halfDot, axis-halfDot, x+halfDot, axis+halfDot);
    }
    function head(base, tip) {
      p.fill(`M ${base} ${axis-3.2} L ${tip} ${axis} L ${base} ${axis+3.2} Z`);
    }
    if (mode === "both") {
      head(axis-pitch, axis-2*pitch);
      dot(axis);
      head(axis+pitch, axis+2*pitch);
    } else {
      for (const step of [-2, -1, 1, 2]) dot(axis+step*pitch);
      if (mode === "off") dot(axis);
      else {
        const half = (mode === "right" ? 1 : -1)*pitch/2;
        head(axis-half, axis+half);
      }
    }
  }

  function rectPath(left, top, right, bottom) {
    return `M ${left} ${top} H ${right} V ${bottom} H ${left} Z`;
  }

  function alignBars(p, align, vertical) {
    const start = p.fit(4.5), centre = p.fit(8);
    for (const [end, top, bottom] of [[14.5, 3.5, 6.5], [10.5, 9.5, 12.5]]) {
      let a = start, b = p.fit(end);
      if (align === "end") [a, b] = [16-b, 16-a];
      if (align === "centre") {
        const half = Math.round((b-a)*p.scale/2)/p.scale;
        a = centre-half;
        b = centre+half;
      }
      const lo = p.fit(top), hi = p.fit(bottom);
      greyFace(p, vertical ? rectPath(lo, a, hi, b) : rectPath(a, lo, b, hi));
    }
    const rail = {start:p.fit(1.5), end:p.fit(14.5), centre}[align];
    const a = p.edge(1), b = 16-a;
    p.stroke(vertical ? `M ${a} ${rail} H ${b}` : `M ${rail} ${a} V ${b}`);
  }

  function distributeBars(p, horizontal) {
    const span = Math.max(Math.round(2*p.scale), Math.round(p.baseWidth*p.scale)+1);
    const pitch = Math.max(Math.round(5*p.scale), span + 1 + Math.round(p.baseWidth*p.scale));
    const first = p.fit(8-span/(2*p.scale))-pitch/p.scale;
    const lo = p.fit(3.5), hi = 16-lo;
    for (let i = 0; i < 3; i++) {
      const a = first+i*pitch/p.scale, b = a+span/p.scale;
      greyFace(p, horizontal ? rectPath(lo, a, hi, b) : rectPath(a, lo, b, hi));
    }
  }

  // The two end dashes mirror each other. The middle dash absorbs rounding.
  function dashRun(p, start, end, rail, vertical) {
    const span = Math.round((end-start)*p.scale);
    const gap = Math.max(1, Math.round(span/7));
    const cap = Math.max(1, Math.round((span-2*gap)/3));
    for (const [a, b] of [[0, cap], [cap+gap, span-cap-gap], [span-cap, span]]) {
      if (a >= b) continue;
      const lo = start+a/p.scale, hi = start+b/p.scale;
      p.stroke(vertical ? `M ${rail} ${lo} V ${hi}` : `M ${lo} ${rail} H ${hi}`);
    }
  }

  function combineShapes(p, mode) {
    // Leave four clear pixels inside the shared square at native size.
    const a = p.fit(1.5), b = p.fit(5.5), c = 16-b, d = 16-a;
    if (mode === "unite") {
      greyFace(p, `M ${a} ${a} H ${c} V ${b} H ${d} V ${d} H ${b} V ${c} H ${a} Z`);
      return;
    }
    const back = `M ${a} ${a} H ${c} V ${b} H ${b} V ${c} H ${a} Z`;
    const front = `M ${c} ${b} H ${d} V ${d} H ${b} V ${c} H ${c} Z`;
    if (mode === "minus" || mode === "exclude") greyFace(p, back);
    if (mode === "exclude") greyFace(p, front);
    if (mode === "minus" || mode === "intersect") {
      const squares = mode === "minus" ? [[b, d]] : [[a, c], [b, d]];
      for (const [lo, hi] of squares) {
        for (const rail of [lo, hi]) {
          dashRun(p, lo-p.baseWidth/2, hi+p.baseWidth/2, rail, false);
          dashRun(p, lo-p.baseWidth/2, hi+p.baseWidth/2, rail, true);
        }
      }
    }
    if (mode === "divide") {
      p.stroke(rectPath(a, a, c, c));
      p.stroke(rectPath(b, b, d, d));
    }
    if (mode === "intersect" || mode === "divide") greyFace(p, rectPath(b, b, c, c));
  }

  function scallopedCloud(p, across, down, left, top) {
    let path = `M ${left} ${top}`;
    // Each cubic bows out along the edge normal. Opposite edges mirror.
    function edge(count, dx, dy, depth) {
      const x = dx/count, y = dy/count;
      const nx = Math.sign(dy)*depth*4/3, ny = -Math.sign(dx)*depth*4/3;
      for (let i = 0; i < count; i++) {
        path += ` c ${nx} ${ny} ${x+nx} ${y+ny} ${x} ${y}`;
      }
    }
    edge(across, 16-2*left, 0, top-2.8);
    edge(down, 0, 16-2*top, left-1.4);
    edge(across, 2*left-16, 0, top-2.8);
    edge(down, 0, 2*top-16, left-1.4);
    p.stroke(path+" Z", 1.06, "round");
  }

  function shadowSquare(p, style) {
    const offset = style === "soft" || style === "hard";
    const centered = p.fit(3.5), side = 16-2*centered;
    const lo = offset ? p.fit(2.5) : centered;
    const face = roundedSquare(lo, lo+side);
    if (style !== "none") {
      const rear = style === "glow" ? roundedSquare(2.5, 13.5) : roundedSquare(p.edge(5), p.edge(14));
      p.ink("shade", () => {
        if (style === "hard") p.fill(rear);
        else p.softFill(rear, 0.9);
      });
      p.clear(face);
    }
    p.stroke(face);
  }

  function roundedSquare(lo, hi) {
    const r = 2;
    const corner = `a ${r} ${r} 0 0 1`;
    return `M ${lo+r} ${lo} H ${hi-r} ${corner} ${r} ${r} V ${hi-r} ${corner} ${-r} ${r}
      H ${lo+r} ${corner} ${-r} ${-r} V ${lo+r} ${corner} ${r} ${-r} Z`;
  }

  function textRows(p, align) {
    const pitch = Math.round(3*p.scale)/p.scale, top = p.fit(8-1.5*pitch);
    const left = p.edge(2), right = 16-left, inset = p.edge(2);
    const offset = {left:0, centre:inset, right:2*inset}[align];
    for (let i = 0; i < 4; i++) {
      const a = left+(i%2)*offset, b = right-(i%2)*(2*inset-offset);
      p.stroke(`M ${a} ${top+i*pitch} H ${b}`);
    }
  }

  function framedText(p, align) {
    const lo = p.fit(1.5), hi = 16-lo, left = p.edge(4);
    const middle = p.fit(6.75), pitch = 2*(8-middle);
    const first = lo+Math.round(2*p.scale)/p.scale;
    const top = {top:first, middle, bottom:16-first-pitch}[align];
    p.stroke(roundedSquare(lo, hi));
    p.stroke(`M ${left} ${top} H ${16-left} M ${left} ${top+pitch} H ${16-left}`);
  }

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
      softFill(data, radius) {
        ctx.save();
        ctx.filter = `blur(${radius*scale*samples}px)`;
        ctx.fill(path(data));
        ctx.restore();
      },
      clear(data) {
        ctx.save();
        ctx.globalCompositeOperation = "destination-out";
        ctx.fill(path(data));
        ctx.restore();
      },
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
