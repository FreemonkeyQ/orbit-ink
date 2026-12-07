#!/usr/bin/env node
// Verifies that rules.js is byte-identical to the classic-script form derived from
// logic.js, and that both engines agree on the reference flight and the legacy
// migration path.
//
// Edit logic.js first. To regenerate rules.js instead of failing on drift:
//   ORBIT_SYNC_RULES=1 node scripts/check-rules-sync.mjs
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const logicPath = path.join(root, 'logic.js');
const rulesPath = path.join(root, 'rules.js');

const src = readFileSync(logicPath, 'utf8');
const names = [...src.matchAll(/^export (?:const|function) (\w+)/gm)].map(m => m[1]);
const body = src.replace(/^export (?=(?:const|function) )/gm, '');
const expected = "(() => {\n'use strict';\n" + body +
  '\nglobalThis.OrbitRules = { ' + names.join(', ') + ' };\n})();\n';

if (process.env.ORBIT_SYNC_RULES === '1') {
  writeFileSync(rulesPath, expected);
  console.log('rules.js regenerated from logic.js');
}

assert.equal(
  readFileSync(rulesPath, 'utf8'),
  expected,
  'rules.js has drifted from logic.js. Edit logic.js, then re-run with ORBIT_SYNC_RULES=1.'
);

const browser = vm.createContext({});
vm.runInContext(expected, browser);
const module = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));

for (const r of [module, browser.OrbitRules]) {
  const s = r.setup({ tick: 0 }, ['test']);
  r.advanceRealSeconds(s, 10);
  assert.equal(s.phase, 'playing');
  assert.equal(r.waypoints[s.nextIndex].name, '水星');
  assert.ok(Math.abs(s.distanceKm - .4903325) < 1e-8);

  const old = r.setup({ tick: 0 }, ['old']);
  const lunarKm = r.legs[r.lunarLegIndex].distanceKm;
  Object.assign(old, {
    physicsVersion: 3, index: 0, rivals: [], legDistanceKm: lunarKm,
    legTravelKm: 100, remainingKm: lunarKm - 100, pulseBonusKmS: .06,
  });
  r.migrateFlight(old, 'playing');
  assert.equal(r.waypoints[old.index].name, '地球');
  assert.equal(r.waypoints[old.nextIndex].name, '月球');
  assert.equal(old.distanceKm, 100);
  r.advanceRealSeconds(old, r.estimatedArrivalSeconds(old) + .1);
  assert.equal(r.waypoints[old.nextIndex].name, '火星');
  assert.equal(old.pulseBonusKmS, .06);
}

console.log('OK: both engines, 10 s, 0.4903325 km, legacy Moon-to-Mars transfer');
