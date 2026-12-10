import {readFileSync, writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = name => readFileSync(path.join(root, name), 'utf8');
const manifest = JSON.parse(read('assets/celestial-volumes.json'));
const volumes = Object.entries(manifest.objects)
  .filter(([, entry]) => entry.representation === 'volume')
  .map(([name, entry]) => ({name, entry}));

function rotation(yaw, pitch) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return [[cy, sy * sp, sy * cp], [0, cp, -sp], [-sy, cy * sp, cy * cp]];
}
function inverse(matrix) {return matrix[0].map((_, i) => matrix.map(row => row[i]));}
const poses = [[0, 0], [.6, 0], [1.2, 0]].map(([yaw, pitch]) => inverse(rotation(yaw, pitch)));

if (!isMainThread) {
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(read('celestial-volume-cpu.js'), sandbox);
  const render = sandbox.CelestialVolumeCPU.render;
  const results = [];
  for (const {name, entry} of workerData.jobs) {
    const started = performance.now();
    try {
      const bytes = gunzipSync(readFileSync(path.join(root, entry.path)));
      if (bytes.byteLength !== entry.byteLength) throw Error(`length ${bytes.byteLength} != ${entry.byteLength}`);
      const hashes = [], nonempty = [];
      for (const matrix of poses) {
        const pixels = render(bytes, entry, matrix, 3.6, 64, 48);
        hashes.push(createHash('sha1').update(pixels).digest('hex'));
        nonempty.push(pixels.some((value, index) => index % 4 === 3 && value > 0));
      }
      results.push({
        name, kind: entry.kind, physical: !!entry.physical, grid: entry.grid,
        bytes: bytes.byteLength, ms: Math.round(performance.now() - started),
        nonempty: nonempty.every(Boolean), distinct: new Set(hashes).size, hashes
      });
    } catch (error) {
      results.push({name, kind: entry.kind, physical: !!entry.physical, error: error.message});
    }
  }
  parentPort.postMessage(results);
} else {
  const count = 4, chunks = Array.from({length: count}, () => []);
  volumes.forEach((job, index) => chunks[index % count].push(job));
  const started = performance.now();
  const batches = await Promise.all(chunks.map(jobs => new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), {workerData: {jobs}});
    worker.once('message', resolve);
    worker.once('error', reject);
  })));
  const results = batches.flat().sort((a, b) => a.name.localeCompare(b.name, 'zh-Hans-CN'));
  const failures = results.filter(result => result.error || !result.nonempty || result.distinct < 2);
  const byKind = {};
  for (const result of results) {
    const bucket = byKind[result.kind] ||= {count: 0, failed: 0, ms: 0};
    bucket.count++; if (failures.includes(result)) bucket.failed++; bucket.ms += result.ms || 0;
  }
  for (const bucket of Object.values(byKind)) bucket.avgMs = Math.round(bucket.ms / bucket.count);
  const report = {
    total: results.length, failures: failures.length,
    physical: results.filter(result => result.physical).length,
    elapsedMs: Math.round(performance.now() - started),
    avgMs: Math.round(results.reduce((sum, result) => sum + (result.ms || 0), 0) / results.length),
    byKind,
    failed: failures.map(result => ({name: result.name, kind: result.kind, error: result.error || 'identical or empty views'}))
  };
  writeFileSync('/tmp/orbit-ink-celestial-volume-batch.json', JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  if (failures.length) process.exitCode = 1;
}
