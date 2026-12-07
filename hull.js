// Pure hull geometry shared by the design bench, the Node server and the Worker bundle.
// Strokes are rasterised on a coarse grid and flooded from the border; any area the fill
// cannot reach is enclosed. Coordinates are clamped into the grid because a hull's extreme
// points sit exactly on the pen-expanded bounds, where rounding can otherwise push them one
// cell outside the grid and leave a gap the flood leaks through.
(function () {
  'use strict';

  function bounds(strokes) {
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    for (const stroke of strokes) {
      const margin = stroke.width / 2;
      for (const [x, y] of stroke.points) {
        left = Math.min(left, x - margin);
        top = Math.min(top, y - margin);
        right = Math.max(right, x + margin);
        bottom = Math.max(bottom, y + margin);
      }
    }
    return { left, top, right, bottom, width: right - left, height: bottom - top };
  }

  function encloses(strokes, box) {
    const N = 64, span = Math.max(box.width, box.height) || 1, scale = N / span;
    const gw = Math.max(2, Math.round(box.width * scale)), gh = Math.max(2, Math.round(box.height * scale));
    const grid = new Uint8Array(gw * gh);
    const put = (x, y) => {
      const gx = Math.min(gw - 1, Math.max(0, Math.round((x - box.left) * scale)));
      const gy = Math.min(gh - 1, Math.max(0, Math.round((y - box.top) * scale)));
      grid[gy * gw + gx] = 1;
    };
    for (const stroke of strokes) {
      const pts = stroke.points;
      for (let i = 0; i < pts.length; i++) {
        const [x, y] = pts[i], [px, py] = pts[Math.max(0, i - 1)];
        const steps = Math.max(1, Math.ceil(Math.hypot(x - px, y - py) * scale));
        for (let k = 0; k <= steps; k++) put(px + (x - px) * k / steps, py + (y - py) * k / steps);
      }
    }
    // Thicken the wall by one cell so diagonal segments do not leave a gap the fill can leak through.
    const wall = grid.slice();
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
      if (!grid[y * gw + x]) continue;
      if (x > 0) wall[y * gw + x - 1] = 1;
      if (x < gw - 1) wall[y * gw + x + 1] = 1;
      if (y > 0) wall[(y - 1) * gw + x] = 1;
      if (y < gh - 1) wall[(y + 1) * gw + x] = 1;
    }
    const seen = new Uint8Array(gw * gh), stack = [];
    const push = i => { if (!wall[i] && !seen[i]) { seen[i] = 1; stack.push(i); } };
    for (let x = 0; x < gw; x++) { push(x); push((gh - 1) * gw + x); }
    for (let y = 0; y < gh; y++) { push(y * gw); push(y * gw + gw - 1); }
    while (stack.length) {
      const i = stack.pop(), x = i % gw, y = (i - x) / gw;
      if (x > 0) push(i - 1);
      if (x < gw - 1) push(i + 1);
      if (y > 0) push(i - gw);
      if (y < gh - 1) push(i + gw);
    }
    let inside = 0;
    for (let i = 0; i < wall.length; i++) if (!wall[i] && !seen[i]) inside++;
    return inside >= Math.max(20, Math.round(gw * gh * .02));
  }

  function measure(strokes) {
    const box = bounds(strokes);
    if (!(box.width > 0 && box.height > 0)) return { box, valid: false };
    const upper = new Array(32).fill(Infinity);
    const lower = new Array(32).fill(-Infinity);
    let pathLength = 0;
    const column = x => Math.min(31, Math.max(0, Math.floor((x - box.left) * 32 / box.width)));
    for (const stroke of strokes) {
      for (let i = 0; i < stroke.points.length; i++) {
        const [x, y] = stroke.points[i];
        const [px, py] = stroke.points[Math.max(0, i - 1)];
        const samples = Math.max(1, Math.abs(column(x) - column(px)) * 2);
        pathLength += Math.hypot(x - px, y - py);
        for (let k = 0; k <= samples; k++) {
          const bin = column(px + (x - px) * k / samples);
          const row = py + (y - py) * k / samples;
          upper[bin] = Math.min(upper[bin], row - stroke.width / 2);
          lower[bin] = Math.max(lower[bin], row + stroke.width / 2);
        }
      }
    }
    const spans = upper.map((value, i) => Number.isFinite(value) ? lower[i] - value : 0);
    const area = spans.reduce((sum, v) => sum + v, 0);
    const fill = area / (32 * box.height);
    const centerY = (box.top + box.bottom) / 2;
    let imbalance = 0;
    for (let i = 0; i < spans.length; i++) {
      if (spans[i]) imbalance += spans[i] * Math.abs((lower[i] + upper[i]) / 2 - centerY);
    }
    const symmetry = Math.max(0, 1 - 2 * imbalance / (area * box.height || 1));
    const fineness = Math.min(1, box.width / box.height / 3.6);
    const mid = Math.max(...spans) || 1;
    const taper = Math.max(0, 1 - spans.slice(-5).reduce((a, b) => a + b, 0) / (5 * mid));
    const closed = encloses(strokes, box);
    const valid = pathLength >= 42 && box.width >= 20 && box.height >= 14 && fill > 0.075 && closed;
    return {
      box, valid,
      speed: Math.round((8 + 13 * fineness + 7 * taper) * 10) / 10,
      efficiency: Math.min(99, Math.round(36 + 30 * fineness + 19 * taper + 13 * (1 - fill))),
      stability: Math.min(99, Math.round(25 + 48 * symmetry + 22 * Math.min(1, fill * 1.8)))
    };
  }

  window.OrbitHull = { bounds, encloses, measure };
}());
