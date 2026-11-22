// tests/icons/round-121/faults-page.js (round 121): finds, on a screen picture of an icon, every straight line that does not
// lie on its own pixels: a horizontal or vertical run of at least 4 screen px where the line is shared by two pixel columns
// (or rows), or where a full column has a pale column beside it (his "shadow" beside the hand's fingers at 150 %). Loaded
// into the page by sheet.js; R121F.cell(data, W, x0, y0, c) looks at the c x c cell at x0 / y0 of an RGBA picture W wide.
window.R121F = {
  cell(D, W, x0, y0, c) {
    const px = (x, y) => { const p = ((y0 + y) * W + x0 + x) * 4; return [D[p], D[p + 1], D[p + 2]]; };
    const bg = px(0, 0), ink = [];
    let mx = 0;
    for (let y = 0; y < c; y++) for (let x = 0; x < c; x++) { const q = px(x, y), v = Math.max(Math.abs(q[0] - bg[0]), Math.abs(q[1] - bg[1]), Math.abs(q[2] - bg[2])); ink.push(v); if (v > mx) mx = v; }
    if (!mx) return [];
    const I = (x, y) => (x < 0 || y < 0 || x >= c || y >= c) ? 0 : ink[y * c + x] / mx;
    const out = [];
    const scan = (vert) => { // vert: runs down a column pair; else along a row pair
      const g = vert ? I : (x, y) => I(y, x);
      for (let x = 0; x < c - 1; x++) {
        let run = [];
        const flush = () => {
          if (run.length >= 4) {
            const a = run.map((r) => r[1]), b = run.map((r) => r[2]), rg = (v) => Math.max(...v) - Math.min(...v);
            if (rg(a) <= 0.15 && rg(b) <= 0.15) {
              const am = a.reduce((s, v) => s + v, 0) / a.length, bm = b.reduce((s, v) => s + v, 0) / b.length;
              out.push({ dir: vert ? 'vertical' : 'horizontal', at: x + 0.5, from: run[0][0], to: run[run.length - 1][0], a: +am.toFixed(2), b: +bm.toFixed(2),
                kind: Math.max(am, bm) >= 0.85 ? 'pale line beside' : 'between two pixels' });
            }
          }
          run = [];
        };
        for (let y = 0; y < c; y++) {
          const a = g(x, y), b = g(x + 1, y), o1 = g(x - 1, y), o2 = g(x + 2, y);
          const lo = Math.min(a, b), hi = Math.max(a, b);
          const split = lo >= 0.08 && a + b >= 0.6 && a + b <= 1.6 && o1 < 0.08 && o2 < 0.08 && !(lo >= 0.85);
          if (split) run.push([y, a, b]); else flush();
        }
        flush();
      }
    };
    scan(true); scan(false);
    return out;
  }
};
