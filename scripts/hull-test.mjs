#!/usr/bin/env node
// Hull rule checks. The design bench, the Node server and the Worker all measure hulls with
// hull.js, so this runs that exact module against shapes players actually draw: closed hulls
// near the bounds (the old rounding bug), open arcs and single lines.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// Same loader as server.mjs: classic scripts publish onto window.
const sandbox = vm.createContext({ window: {} });
vm.runInContext(readFileSync(new URL('../hull.js', import.meta.url), 'utf8'), sandbox, { filename: 'hull.js' });
const { measure } = sandbox.window.OrbitHull;

const hull = points => measure([{ color: '#f4efdc', width: 6, points }]);
const closed = shape => {
  const result = hull(shape.points);
  assert.equal(result.valid, true, `${shape.name} should be a valid closed hull`);
};

// Shapes that were rejected in the live build: wide outlines whose extreme points rounded
// one cell outside the 64-cell grid, opening the flood fill.
closed({ name: 'wide lens', points: [[602,167],[545,123],[462,107],[370,123],[38,167],[370,210],[462,227],[545,210],[602,167]] });
const toBoard = ([x, y]) => [Math.round((954 + x - 570) / 1.2), Math.round((424 + y - 224.1) / 1.2)];
closed({
  name: 'wide hexagon',
  points: [[250,-60],[120,-80],[-250,-40],[-260,40],[120,80],[250,60],[250,-60]].map(toBoard),
});
closed({ name: 'keyboard rectangle', points: [[320,167],[518,167],[518,95],[320,95],[320,167]] });
closed({ name: 'short dart', points: [[320,92],[528,167],[320,242],[320,92]] });

// Open strokes must stay invalid.
const rejected = shape => {
  const result = hull(shape.points);
  assert.equal(result.valid, false, `${shape.name} should be rejected`);
};
rejected({ name: 'single line', points: [[120,167],[520,167]] });
rejected({
  name: 'open arc',
  points: Array.from({ length: 25 }, (_, k) => {
    const a = Math.PI * .15 + (k / 24) * Math.PI * 1.7;
    return [Math.round(320 + Math.cos(a) * 220), Math.round(167 + Math.sin(a) * 90)];
  }),
});

// Randomly wobbled closed hulls across the board: every one must measure as closed.
let seed = 20261207;
const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
for (let n = 0; n < 120; n++) {
  const rx = 50 + random() * 250, ry = 22 + random() * 90;
  const jitter = 1 + random() * .05, phase = random() * Math.PI * 2;
  const points = [];
  for (let k = 0; k <= 40; k++) {
    const a = (k / 40) * Math.PI * 2;
    const wobble = 1 + .04 * Math.sin(k * 2.7 + phase) * jitter;
    points.push([Math.round(320 + Math.cos(a) * rx * wobble), Math.round(167 + Math.sin(a) * ry * wobble)]);
  }
  const result = hull(points);
  assert.equal(result.valid, true, `wobbled hull #${n} (${Math.round(rx)}x${Math.round(ry)}) should be valid`);
}

console.log('OK: 4 hand-drawn hulls, open strokes rejected, 120 wobbled hulls accepted.');
