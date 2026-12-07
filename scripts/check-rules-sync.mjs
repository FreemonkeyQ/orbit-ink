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
  // The ship launches from Earth and heads for the nearest body (the Moon).
  assert.equal(r.waypoints[s.index].name, '地球');
  assert.equal(r.waypoints[s.nextIndex].name, '月球');
  assert.ok(s.distanceKm > 0);

  // Older fixed-route saves reset to a fresh solar-system vessel.
  const old = r.setup({ tick: 0 }, ['old']);
  Object.assign(old, { physicsVersion: 3, index: 0, rivals: [] });
  assert.equal(r.migrateFlight(old, 'playing'), null);
}

console.log('OK: both engines, live solar-system tour, legacy saves reset');
