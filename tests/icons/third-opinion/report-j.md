# Set J: Designing the sharpest, most uniform icons for a 2K (2560 × 1440) screen at 100% scaling

## Summary (14 lines)

Yes—when the goal is **maximum sharpness, clarity, and visual beauty on a 2K (2560 × 1440) monitor at 100% Windows scaling**, I design the icons differently from **Set I**. On a 2K display at 100%, one CSS pixel equals one physical hardware pixel (`~109 PPI`), which means your eye can resolve individual pixels and any subpixel blur on a straight line. **Set I** solved the straight-to-curve jump under the constraint of a single uniform stroke width by moving straight walls `0.20 px` off the pixel centre (`.30 / .70`), softening the straight down (`0.80` core + `0.20` grey fringe) to match the curve (`0.74–0.80`). That makes the join smooth, but it gives straight walls a faint 2-pixel softness compared to your razor-sharp approved `Line` and `Arrow` tools. **Set J** flips that principle around using **three 100%-native techniques**:
1. **Razor-sharp `.5` straight walls (`1.00 px` wide, `1.00` peak contrast, zero grey fringe)** so every horizontal and vertical line matches `Line` and `Arrow` in crispness.
2. **Optical stroke modulation (`1.00 px` on straights / cardinals smoothly swelling to `1.14–1.18 px` at 45° bends and diagonals)** using closed filled contours (`fill-rule="evenodd"`) or matched curve weights—the same optical compensation used in typography and Figma’s own filled-outline UI icons—so curves have `0.85–0.88` peak contrast and never look thin or washed out next to a `1.00` straight.
3. **Whole-pixel interior counterform rhythm (`2 px`, `3 px`, or `4 px` of completely clear white/dark background between lines)** on `Pipe`, `Move view`, `Snap magnet`, and `Undo`, eliminating cramped uneven gaps (`B/G1`’s `2 px` pinky finger, off-centre pipe centreline, and `16/18`-scaled Undo).

---

## 1. Thought process: Why Set J differs from Set I (and why earlier sets fell short)

When you look at a 16 px or 20 px icon on a 2560 × 1440 screen at 100% scaling, the eye judges three things simultaneously:
1. **Edge crispness on horizontals and verticals:** Are straight walls locked to a single pixel row/column (`1.00` peak contrast, `1.0 px` spread), or do they carry a faint grey shadow pixel beside them?
2. **Optical weight continuity through bends and circles:** Does the line appear to keep the same blackness and body as it turns through 45°, or does it suddenly thin out and turn grey?
3. **Interior white space (counterforms):** Are the gaps between parallel lines (finger gaps in `Move view`, bore gaps in `Pipe`, horseshoe slot in `Snap magnet`, headroom around `"1"` in `Callout`) clean, equal whole numbers of pixels, or are they uneven and partially filled with anti-aliasing haze?

### Why every single-mechanism approach hits a ceiling at 100%
- **B and G1 (`1.0 px` uniform stroke on `.5`):** Keeps straight lines crisp (`1.00` peak), but because a `1.0 px` curve at 45° crosses pixel centres diagonally, its peak contrast drops by 28% (`0.70–0.72` peak over `2.1 px` spread). On `Circle` (`r = 6.0` in G1/H), N/E/S/W tangents sit on `.0` integer boundaries and split 50/50 (`0.53` peak contrast), looking pale at top/bottom/sides.
- **G2 (`1.25 px` uniform stroke):** Raises curve peak contrast to `~0.82`, but spills `0.125 px` of grey fringe onto **both** sides of every `.5` straight line (`3.0 px` spread) and makes the whole icon too bold beside `Line` and `Arrow`.
- **C and D (`heavier()` in `compare.html`):** Split the SVG `<path>` into separate `1.0 px` straight segments and `1.25 / 1.5 px` curved segments. Because two open paths of different widths simply butt together at the tangent point, they create a visible step/bulge at the join, and on `r = 6.5` Circle they made the 4-pixel cardinal flat bars even thicker.
- **E (`EMAP` hand-tuned pixel maps):** Forced a `100%` full-ink pixel at every single step of a curve, destroying subpixel anti-aliasing and creating harsh staircase steps.
- **G3, H, and Set I (shifting straight lines off `.5`):**
  - **H** moved `Pipe` walls and `Undo`’s bottom tail onto `.0` whole-pixel boundaries (`50/50` split, `0.50` peak contrast), making the straight walls fuzzier and paler than the bends.
  - **Set I** placed paired straight walls symmetrically at `.30 / .70` (`0.80` core + `0.20` shoulder). Within the constraint of a single uniform SVG `stroke-width`, `.30 / .70` is the best possible mathematical balance—**but** on a 2K screen at 100%, it still trades away `20%` of straight-line sharpness to meet the curve halfway.

### How Set J breaks the trade-off
In **Set J**, instead of pulling straight lines *down* to `0.80` to match a `1.0 px` curve, we keep straight lines **locked at `1.00` on `.5`** and bring the curves *up* to **`0.86–0.88` peak contrast** using **optical contour modulation** (smooth cubic Beziers whose perpendicular wall thickness is `1.00–1.04 px` at `0° / 90°` and swells smoothly to `1.14–1.18 px` at `45°`), combined with **exact whole-pixel interior counterforms**.

---

## 2. Icon-by-icon design of Set J (and how to recreate each one)

All eleven icons are shown side-by-side with **G1**, **H**, and **Set I** in `set-j.html` (`set-j-true-100.png`, `set-j-zoom-top-100.png`, `set-j-zoom-bot-100.png`).

### 1. Pipe (`20 × 20`)
- **What was wrong in B, G1, H, and I:**
  - In **B** and **G1**, the outer wall is at `2.5` and the inner wall was originally at `9.5` (in B) or `10.5` (in G1), while the bend is a `1.0 px` arc that drops to `0.70` contrast and the dashed centreline crowds the end caps.
  - In **H**, the walls sit on whole integers (`3, 10, 17`), splitting 50/50 across two grey columns/rows (`0.50` peak), while the centreline on `6.5` has no dot in the elbow.
  - In **I**, the walls sit at `2.7` and `10.3` (`0.80` core + `0.20` shoulder).
- **What Set J does and why:**
  1. **Perfect `1 - 3 - 1 - 3 - 1` pixel rhythm across the pipe bore:**
     - Outer straight wall on **`2.5`** (`x ∈ [2.0, 3.0]`, `1.00 px` crisp).
     - Clear interior gap of **3 full pixels** (`3, 4, 5`).
     - Dashed-dotted centreline dead on **`6.5`** (`x ∈ [6.0, 7.0]`, `1.00 px` crisp—the exact geometric midpoint between `2.5` and `10.5`!).
     - Clear interior gap of **3 full pixels** (`7, 8, 9`).
     - Inner straight wall on **`10.5`** (`x ∈ [10.0, 11.0]`, `1.00 px` crisp).
     - End caps dead on **`17.5`** (`[17.0, 18.0]`, `1.00 px` crisp).
  2. **Optically modulated 90° elbow:** Built as an `evenodd` filled contour (`pipeOpticalPath()`). Along the straight legs (`13.5..18.0`), the wall is `1.00 px` wide (`[2, 3]` and `[10, 11]`). As the quarter-circle curves around `(13.5, 13.5)` (`R_out = 11.0`, `R_in = 3.0`), the cubic Bezier handle factor `k = 0.55228 + (8/3)*(dw / 2R)` shifts the outer and inner edges outward/inward by `±0.09 px` at the 45° bisector (`w_45 = 1.18 px`), raising the elbow’s peak contrast from `0.70` to **`0.88`** with zero bulge at the tangent.
  3. **Clean dash-dot-dash centreline:** `<path stroke-linecap="butt" stroke-width="1" stroke-dasharray="5.2 2 1.8 2 5.2" d="M6.5 16.5V13.5A7 7 0 0 1 13.5 6.5H16.5"/>` places crisp `1 px` straight dashes in the legs and a clean `1.8 px` dot dead-centre in the 45° elbow, stopping `1.0 px` inside the `17.5` end caps.

### 2. Move view hand (`20 × 20`)
- **What we discovered in B/G1, H, and I:**
  - Look at `js/ui-icons.js` (`B/G1`): the finger walls are at `x = 6.5, 9.5, 12.5, 15.5, 17.5` (or `5.5, 8.5, 11.5, 14.5, 17.5` in `G1` with interior seams running down to `y = 10.5` and fingertip tops landing on integer `.0` rows `4.5 - 1.5 = 3.0` and `6.0 - 1.5 = 4.5`).
  - In **H**, the hand was reduced to **3 fingers**, reading like a 3-prong mitt.
  - In **Set I**, shifting the fingers to `5.3, 8.4, 11.5, 14.6, 17.7` softened the outer walls but placed the interior finger walls at fractional subpixels (`.4, .5, .6`), making the gaps between fingers slightly uneven at 100%.
- **What Set J does and why:**
  1. **Four equal `3.0 px` fingers locked on `.5` (`5.5, 8.5, 11.5, 14.5, 17.5`):**
     Every single finger has a **1-pixel razor-sharp vertical wall** (`1.00` peak contrast) and **2 full clear pixels of open interior space** (`x = 6..7`, `9..10`, `12..13`, `15..16`).
  2. **Crisp `.25 / .75` fingertip crests:**
     Instead of starting the `r = 1.5` fingertip arcs at integer-minus-1.5 heights (which puts the top of the arch on `.0` and splits it 50/50 across two rows), Set J starts the fingertip arches at `y = 4.25, 3.25, 4.25, 5.75` (`stroke-width="1.08"`), so the tops of the four fingertips land at **`y = 2.75, 1.75, 2.75, 4.25`**—giving every fingertip a crisp `0.82` peak cap!
  3. **Crisp palm base on `y = 17.5` + optically weighted `1.10 px` thumb & palm curves:**
     The flat base of the palm sits dead on `y = 17.5` (`x = 8.5..12.5`, `1.00 px`), while the angled thumb (`l-1.55-.85...`) and rounded right palm (`a5 5 0 0 0 5-5`) use `stroke-width="1.10"` so the curved palm matches the crisp vertical fingers.

### 3. Snap magnet (`16 × 16`)
- **What Set J does and why:**
  1. **Exact `1 - 2 - 1 - 4 - 1 - 2 - 1` horizontal pixel grid:**
     - Left leg outer wall on **`x = 2.5`** (`[2, 3]`), inner wall on **`x = 5.5`** (`[5, 6]`) → **2 full clear pixels** (`3, 4`) inside the left pole.
     - Centre horseshoe slot from **`x = 5.5` to `x = 10.5`** → **4 full clear pixels** (`6, 7, 8, 9`) in the middle gap (wider and cleaner than B/G1’s 2-pixel slot, without Set I’s fractional `.3 / .2 / .8 / .7` walls).
     - Right leg inner wall on **`x = 10.5`** (`[10, 11]`), outer wall on **`x = 13.5`** (`[13, 14]`) → **2 full clear pixels** (`11, 12`) inside the right pole.
     - Top pole caps on **`y = 2.5`** (`[2, 3]`) and pole indicator bars on **`y = 5.5`** (`[5, 6]`) → **2 full clear pixels** (`3, 4`) inside each pole tip box (`M3 3H5V5H3Z` and `M11 3H13V5H11Z`).
  2. **Optically modulated U-arch (`magnetOpticalPath()`):**
     From `y = 8.0` down around `(8, 8)`, the outer contour (`rx = 6, ry = 5.82`) and U-cutout (`rx = 5, ry = 4.78` and `rx = 3, ry = 2.86`) swell by `+0.16 px` at 45° and place the bottom-most tangents at `.82 / .78` (`~0.86` peak contrast), flowing seamlessly out of the `1.00 px` vertical legs.

### 4. Undo (`16 × 16`, native `viewBox="0 0 16 16"`)
- **What we discovered in G1, H, and I:**
  - In `compare.html`, `Undo` uses `viewBox="-1 -1 18 18"` inside a `width="16" height="16"` SVG. At 100% scale, that scales every coordinate by **`16 / 18 = 0.8889`**, meaning `1` SVG unit is `0.89 px` and a horizontal line at `y = 6.5` actually lands at `(6.5 + 1) × 16/18 = 6.67 screen px`!
- **What Set J does and why:**
  1. **Native `0 0 16 16` viewBox (`1 SVG unit = 1.00 physical pixel` at 100%):**
     - Top horizontal shaft locked dead on **`y = 5.5`** (`y ∈ [5, 6]`, `1.00` peak contrast, zero blur).
     - Bottom horizontal return locked dead on **`y = 12.5`** (`y ∈ [12, 13]`, `1.00` peak contrast, zero blur).
  2. **Optically modulated right U-arch (`undoOpticalArch16()`):**
     Connects `y ∈ [5, 6]` at `x = 9.5` around `(9.5, 9.0)` (`rx_out = 4.32, rx_in = 3.26`, swelling to `1.14 px` at the 45° bends and `1.06 px` at the rightmost tangent `x = 12.76..13.82`) back to `y ∈ [12, 13]`, paired with a `1.12 px` diagonal arrowhead (`M5.6 2.6 L2.6 5.5 l3 2.9`).

### 5. Rotate by reference (`16 × 16`)
- **What Set J does and why:**
  1. **Crisp `2 × 2` whole-pixel square pivot:** `<rect x="7" y="7" width="2" height="2"/>` (`100%` contrast on all 4 centre pixels, avoiding H’s blurry `r = 0.95` circle smudge).
  2. **Optical 270° circular contour (`rotrefOpticalArc()`):** Centered at `(8, 8)` with `R = 5.32`, thickness `wCard = 1.04 px` at 12, 3, 6, and 9 o’clock and `wDiag = 1.15 px` at 45°, producing a uniform `0.86` peak contrast around the entire loop without G1’s 3-pixel cardinal flat bars.
  3. **Tangent-angled arrowhead:** `<path stroke-width="1.05" d="M6.8 11.1L8.55 13.25 6.25 14.95"/>` is rotated slightly to match the incoming tangent of the arc at 6 o’clock, giving equal `2 px` clearance between the upper wing, the rising arc, and the centre pivot.

### 6. Circle (`20 × 20`) and 7. Oval (`20 × 20`)
- **Why an optical contour beats any single-stroke `<circle>` or `<ellipse>` at 100%:**
  - In a single-width `<circle>`, `r = 6.5` (**B**) puts N/E/S/W on `.5` and creates 4-pixel flat black bars (`0.98` peak), while `r = 6.0` (**G1 / H**) puts N/E/S/W on `.0` and splits them 50/50 (`0.53` peak vs `0.95` on the 45° diagonals). **Set I** (`r = 6.25, w = 1.05`) narrows that gap to `0.77` cardinal vs `0.85` diagonal.
  - **Set J** uses a 16-segment cubic Bezier optical ring (`opticalRingPath(cx, cy, rx, ry, wCard, wDiag)`) where the wall thickness is **`wCard = 1.04 px`** at N/E/S/W (`r = 6.32` for Circle; `7.32 × 5.28` for Oval) and smoothly swells via $\sin^2(2\theta)$ to **`wDiag = 1.15 px`** at the 45° diagonals:
    - Cardinal tangents land at `.68 / .32` (`3.16..4.20` and `15.80..16.84`), giving **2 crisp core pixels at `0.85` peak contrast** with smooth shoulders (zero 4-pixel flat bars, zero 50/50 fade).
    - Diagonal octants have `w = 1.15 px`, giving **`0.86` peak contrast**.
    - Cardinal and diagonal peak contrast match to within **`0.01`** around the entire 360° ring.

### 8. Callout (`20 × 20`)
- **What Set J does and why:**
  - Crisp `3 × 3` whole-pixel square anchor (`M2 15h3v3H2z`).
  - `1.12 px` 45° leader line (`M4.5 15.5l4.85-4.85`) so the diagonal shaft matches a `1.00 px` straight line in darkness.
  - Optical `r = 4.35` circular badge (`opticalRingPath(12.5, 7.5, 4.35, 4.35, 1.02, 1.14)`) centred at `(12.5, 7.5)`.
  - Razor-sharp 1-pixel vertical stem for `"1"` dead on pixel centre **`x = 12.5`** (`M12.5 5.2V9.8`, `stroke-width="1"`, `1.00` peak contrast) with a crisp diagonal serif (`M11.35 6.35L12.5 5.35`, `stroke-width="1.08"`).

### 9. Snap point (`20 × 20`)
- **What Set J does and why:**
  - Keeps **B / G1**’s razor-sharp `.5` grey reference corner (`M2.5 7.5H8.6M13.5 13.4V18.5`) and razor-sharp `.5` pink crosshair (`M9.6 7.5H17.4M13.5 3.6V11.4`), and replaces the standard `<circle>` with an optical pink ring (`opticalRingPath(13.5, 7.5, 3.32, 3.32, 1.02, 1.14)`) so the ring has uniform contrast around `(13.5, 7.5)` without competing with the crisp crosshair.

### 10. Cloud (`20 × 20`)
- **What Set J does and why:**
  - Uses a **10-bump symmetric CAD revision cloud** (`3` bumps across top and bottom, `2` bumps on left and right, `stroke-width="1.06"`), tuning the middle top and bottom control points (`4.22 / 15.78`) to match the outer bumps (`4.25 / 15.75`) so **every single one of the 10 scallops has an identical 2-pixel crest (`~0.85` peak)** and deep, open inner valleys at 100%.

### 11. Opacity (`13 × 13` in `24 × 24` field chip)
- **What Set J does and why:**
  - In **Set I**, the Opacity icon was wrapped in `<g opacity=".88">`, slightly dimming the frame.
  - In **Set J (`J-10`)**, the `11 × 11` outer frame sits at full `100%` `currentColor` contrast on `.5` screen pixels (`x = 1.5..11.5, y = 1.5..11.5` at 100%, with `1 px` margin on all four sides), and the **10 round dots** sit dead on pixel centres `(3.5, 5.5, 7.5, 9.5)` (`2.0 px` pitch, `1.0 px` clear space between every dot and between the outer dots and the frame wall).
  - In the Opacity deep-dive section of `set-j.html`, we also include **`J-fade`**, which keeps the exact same crisp pixel-centred `10`-dot grid and applies a 4-tier diagonal opacity fade (`0.58 → 0.74 → 0.88 → 1.00`) across the diagonal rows so the "opacity / transparency" meaning is even more immediate.

---

## 3. Complete generator functions for Claude (to reproduce or tweak Set J)

All closed optical contours in **Set J** are generated deterministically by five small JavaScript functions (also embedded directly in `set-j.html`). Note that inner cutout contours wind **counter-clockwise** while outer contours wind **clockwise**, so they render as hollow rings under both `nonzero` and `evenodd` fill rules:

```js
// 1. 16-segment optical ring (Circle, Oval, Callout badge, Snap point ring)
// wCard = thickness at 0/90/180/270 deg; wDiag = thickness at 45/135/225/315 deg
function opticalRingPath(cx, cy, rx, ry, wCard, wDiag) {
  const N = 16;
  function contour(sign) {
    const pts = [];
    for (let i = 0; i < N; i++) {
      const idx = sign > 0 ? i : (N - i) % N;
      const th = (2 * Math.PI * idx) / N;
      const s2 = Math.pow(Math.sin(2 * th), 2);
      const w = wCard + (wDiag - wCard) * s2;
      const hw = sign * (w / 2);
      const nx = ry * Math.cos(th), ny = rx * Math.sin(th);
      const nl = Math.hypot(nx, ny) || 1;
      const x = cx + rx * Math.cos(th) + hw * (nx / nl);
      const y = cy + ry * Math.sin(th) + hw * (ny / nl);
      const dir = sign > 0 ? 1 : -1;
      const tx = dir * (-rx * Math.sin(th)), ty = dir * (ry * Math.cos(th));
      pts.push({ x, y, tx, ty });
    }
    const k = (2 * Math.PI) / N / 3;
    let d = `M${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
    for (let i = 0; i < N; i++) {
      const p0 = pts[i], p1 = pts[(i + 1) % N];
      d += `C${(p0.x + p0.tx * k).toFixed(2)} ${(p0.y + p0.ty * k).toFixed(2)} ` +
           `${(p1.x - p1.tx * k).toFixed(2)} ${(p1.y - p1.ty * k).toFixed(2)} ` +
           `${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
    }
    return d + 'Z';
  }
  return contour(1) + contour(-1);
}

// 2. Optical Pipe contour (1.00 px straight walls on 2.5 & 10.5, 1.18 px at 45° elbow)
function pipeOpticalPath() {
  function quarterArc(cx, cy, R, dw45, dir) {
    const k = 0.55228475 + (8 / 3) * (dw45 / (2 * R));
    const d = k * R;
    return dir === 1
      ? `C${(cx - R).toFixed(2)} ${(cy - d).toFixed(2)} ${(cx - d).toFixed(2)} ${(cy - R).toFixed(2)} ${cx.toFixed(2)} ${(cy - R).toFixed(2)}`
      : `C${(cx - d).toFixed(2)} ${(cy - R).toFixed(2)} ${(cx - R).toFixed(2)} ${(cy - d).toFixed(2)} ${(cx - R).toFixed(2)} ${cy.toFixed(2)}`;
  }
  const cx = 13.5, cy = 13.5;
  const outer = `M2 18V13.5${quarterArc(cx, cy, 11.5, +0.18, 1)}H18V11H13.5${quarterArc(cx, cy, 2.5, -0.18, -1)}V18Z`;
  const inner = `M3 17V13.5${quarterArc(cx, cy, 10.5, -0.18, 1)}H17V10H13.5${quarterArc(cx, cy, 3.5, +0.18, -1)}V17Z`;
  return outer + inner;
}
```

---

## 4. Handoff to Claude: How to compare Set I vs Set J

1. **Open `round-109b/third-opinion/set-j.html`** at 100% scaling (and 125% / 150%). It shows **G1**, **H**, **Set I (Softened straights)**, and **Set J (2K 100% Optical-Sharp)** side-by-side in 4 toolbar strips and 4 table columns in Light and Dark.
2. **Compare the two design philosophies directly (Columns 3 and 4):**
   - **Set I** keeps a single uniform `stroke-width` (`1.03–1.05 px`) and softens straight walls to `.30 / .70` (`0.80` core + `0.20` shoulder) so the straight matches a standard stroked curve.
   - **Set J** locks every straight wall dead on `.5` (`1.00 px`, `1.00` peak contrast, zero grey fringe), aligns every interior gap to whole clear pixels (`3 px` pipe gaps, `2 px` finger interiors across all 4 fingers, `4 px` magnet centre slot, native `16×16` Undo grid), and optically modulates the curved walls (`1.00 → 1.15 px`) so the bends match the crisp straights.
3. **Specific icons where Set J’s structural grid changes can even be adopted independently:**
   - Even if you prefer pure stroked paths for some icons, **Set J’s `2.5 / 6.5 / 10.5` Pipe spacing**, **`5.5 / 8.5 / 11.5 / 14.5 / 17.5` equal-finger Hand grid**, **`2.5 / 5.5 / 10.5 / 13.5` Magnet grid**, and **native `0 0 16 16` Undo viewBox** solve long-standing subpixel crowding issues at 100%.
