import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync, gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = name => readFileSync(path.join(root, name), 'utf8');
const manifest = JSON.parse(read('assets/celestial-volumes.json'));
const catalog = JSON.parse(read('assets/reconstructions-v1/catalog.json'));
assert.equal(Object.keys(manifest.objects).length, 239);
assert.ok(catalog.objects.every(object => manifest.objects[object.key]));
const counts = {volume: 0, sphere: 0, mesh: 0};
const geometryOrigins = {observation: 0, artistic: 0};
let centaurus;
for (const [name, entry] of Object.entries(manifest.objects)) {
  counts[entry.representation]++;
  assert.ok(['observation-constrained-inference','artistic-3d-inference'].includes(entry.geometryOrigin), name + ' declares its reconstruction origin');
  geometryOrigins[entry.geometryOrigin === 'observation-constrained-inference' ? 'observation' : 'artistic']++;
  if (entry.representation !== 'volume') continue;
  assert.ok(/^assets\/volumes-v1\/[\w-]+\.bin$/.test(entry.path));
  const bytes = gunzipSync(readFileSync(path.join(root, entry.path))), [nx, ny, nz] = entry.grid;
  assert.equal(bytes.byteLength, nx * ny * nz * 4);
  const sum = new Float64Array(10);
  for (let z = 0; z < nz; z += 2) for (let y = 0; y < ny; y += 2) for (let x = 0; x < nx; x += 2) {
    const weight = bytes[((z * ny + y) * nx + x) * 4 + 3];
    if (!weight) continue;
    const a = (x / (nx - 1) * 2 - 1) * entry.bounds[0], b = (1 - y / (ny - 1) * 2) * entry.bounds[1], c = (z / (nz - 1) * 2 - 1) * entry.bounds[2];
    const terms = [1, a, b, c, a * a, b * b, c * c, a * b, a * c, b * c];
    for (let i = 0; i < 10; i++) sum[i] += weight * terms[i];
  }
  assert.ok(sum[0] > 0, name + ' volume has matter');
  const mean = [sum[1], sum[2], sum[3]].map(value => value / sum[0]);
  const xx = sum[4] / sum[0] - mean[0] ** 2, yy = sum[5] / sum[0] - mean[1] ** 2, zz = sum[6] / sum[0] - mean[2] ** 2;
  const xy = sum[7] / sum[0] - mean[0] * mean[1], xz = sum[8] / sum[0] - mean[0] * mean[2], yz = sum[9] / sum[0] - mean[1] * mean[2];
  const determinant = xx * (yy * zz - yz * yz) - xy * (xy * zz - yz * xz) + xz * (xy * yz - yy * xz);
  assert.ok(determinant > 1e-8, name + ' must be a rank-three volume, not a tilted photo plane');
  if (name === '半人马座 A') centaurus = bytes;
}
assert.deepEqual(counts, {volume: 125, sphere: 101, mesh: 13});
assert.deepEqual(geometryOrigins, {observation: 29, artistic: 210});
const centaurusEntry = manifest.objects['半人马座 A'];
assert.equal(centaurusEntry.reconstruction, 'observation-constrained-xyz-v3');
assert.equal(centaurusEntry.colourMapping, 'voxel-xyz');
assert.deepEqual(centaurusEntry.structures.map(part => part.geometry).join('/'), 'ellipsoid/inclined-warped-disk/concentric-ellipsoids/xyz-points');
assert.ok(Math.abs(centaurusEntry.bounds[1] - centaurusEntry.grid[1] / centaurusEntry.grid[0]) < .01, 'half-height follows the observed galaxy aspect at voxel resolution');
const dustDisk = centaurusEntry.structures.find(part => part.geometry === 'inclined-warped-disk');
assert.ok(dustDisk.inclinationRadians > 1 && Number.isFinite(dustDisk.positionAngleRadians));
assert.ok(centaurusEntry.stars.length >= 200 && centaurusEntry.stars.length <= 500);
for (const star of centaurusEntry.stars) assert.ok(star[4] <= star[3] + .02, 'clumps stay warm, never green/cyan');
for (const star of centaurusEntry.stars) {
  assert.equal(star.length, 7);
  assert.ok(star.every(Number.isFinite));
  assert.ok(star.slice(0, 3).every((value, axis) => Math.abs(value) < centaurusEntry.bounds[axis]));
  assert.ok(star.slice(3, 6).every(value => value >= 0 && value <= 1));
  assert.ok(star[6] > 0);
}
assert.ok(centaurusEntry.stars.filter(star => star[2] > .2).length > 40);
assert.ok(centaurusEntry.stars.filter(star => star[2] < -.2).length > 40);
const [cnx, cny, cnz] = centaurusEntry.grid;
let depthColourChanges = 0;
for (let y = 0; y < cny; y += 4) for (let x = 0; x < cnx; x += 4) {
  const front = ((Math.floor(cnz * .7) * cny + y) * cnx + x) * 4;
  const back = ((Math.floor(cnz * .3) * cny + y) * cnx + x) * 4;
  if (Math.abs(centaurus[front] - centaurus[back]) + Math.abs(centaurus[front + 1] - centaurus[back + 1]) > 30) depthColourChanges++;
}
assert.ok(depthColourChanges > 50, 'material varies through Z rather than broadcasting the same XY photograph');
const milkyWay=manifest.objects['银河系中心'];
assert.equal(milkyWay.scientific.fermiBubbles.heightEachLy,25000);
assert.equal(milkyWay.scientific.fermiBubbles.currentVisibleJet,false);
assert.equal(milkyWay.highEnergy.wavelength,'gamma-ray');
assert.equal(milkyWay.highEnergy.appearance,'false-color');
assert.ok(milkyWay.highEnergy.varianceXYZ[2]>milkyWay.varianceXYZ[2]);
assert.equal(gunzipSync(readFileSync(path.join(root,milkyWay.highEnergy.path))).byteLength,milkyWay.byteLength);
assert.ok(!read('deep-view.js').includes('CelestialArt.draw'));
assert.ok(!read('universe3d.js').includes('billboard('));
const generatorSandbox = {self: {onmessage: null, postMessage() {}}, Math, Uint8Array, Uint8ClampedArray, Float32Array, Float64Array};
let generated;
generatorSandbox.self.postMessage = message => {generated = message;};
generatorSandbox.globalThis = generatorSandbox;
vm.createContext(generatorSandbox);
vm.runInContext(read('celestial-volume-generator-worker.js'), generatorSandbox);
const gw = 48, gh = 40, gp = new Uint8ClampedArray(gw * gh * 4);
for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
  const distance = Math.hypot((x - gw / 2) / (gw / 2), (y - gh / 2) / (gh / 2));
  let light = .8 * Math.exp(-distance * distance * 2.2) + .15 * Math.exp(-distance * distance * 18);
  if (Math.abs(y - gh / 2) < 2) light *= .25;
  const index = (y * gw + x) * 4;
  gp[index] = Math.round(light * 240); gp[index + 1] = Math.round(light * 190); gp[index + 2] = Math.round(light * 160); gp[index + 3] = 255;
}
generatorSandbox.self.onmessage({data: {name: '半人马座 A', mode: 'centaurus', width: gw, height: gh, data: gp.buffer, resolution: 32}});
assert.equal(generated?.split, true);
assert.equal(generated.grid.join('/'), '32/32/32');
assert.ok(Math.abs(generated.bounds[0] - 1.28) < 1e-6 && generated.bounds[2] === 1.35);
assert.equal(generated.stars.length, 24000, 'Centaurus A carries 24k detail stars');
assert.ok(generated.stars.every(star => star.length === 7 && star.every(Number.isFinite) && star[6] > 0 && star[6] < .02));
let dust = 0, emission = 0;
for (let i = 0; i < generated.data.length; i += 4) {
  if (generated.data[i + 3] > 40) dust++;
  if (generated.data[i] + generated.data[i + 1] + generated.data[i + 2] > 30) emission++;
}
assert.ok(dust > 50 && emission > 500, `Centaurus A separates extinction from emission (${dust}/${emission})`);
generatorSandbox.self.onmessage({data: {name: '仙女座星系', mode: 'andromeda', width: gw, height: gh, data: gp.buffer, resolution: 32}});
assert.equal(generated?.split, true);
assert.equal(generated.grid.join('/'), '32/32/32');
assert.equal(generated.stars.length, 24000, 'Andromeda carries 24k detail stars');
assert.ok(Math.abs(generated.bounds[1] - gh / gw) < 1e-6 && generated.bounds[2] === .55);
let andromedaDust = 0, andromedaEmission = 0;
for (let i = 0; i < generated.data.length; i += 4) {
  if (generated.data[i + 3] > 40) andromedaDust++;
  if (generated.data[i] + generated.data[i + 1] + generated.data[i + 2] > 30) andromedaEmission++;
}
assert.ok(andromedaDust > 50 && andromedaEmission > 500, `Andromeda separates extinction from emission (${andromedaDust}/${andromedaEmission})`);
for (const [name, mode, kind, stars, dustFloor] of [
  ['旋涡星系', '', 'galaxy', 24000, 20],
  ['发射星云', '', 'nebula', 0, 20],
  ['球状星团', 'cluster', 'cluster', 24000, 0],
  ['银河系区域', 'region', 'region', 6000, 5],
  ['黑洞', 'compact', 'blackhole', 2000, 20],
  ['柯伊伯带', 'belt', 'belt', 24000, 0],
  ['彗星', 'comet', 'comet', 1000, 5]
]) {
  generatorSandbox.self.onmessage({data: {name, mode, kind, width: gw, height: gh, data: gp.buffer, bounds: [1, gh / gw, .68], resolution: 32}});
  assert.equal(generated?.split, true, name + ' is a split volume');
  assert.equal(generated.grid.join('/'), '32/32/32');
  assert.equal(generated.stars.length, stars, name + ' star budget');
  let dustVoxels = 0, emissionVoxels = 0;
  for (let i = 0; i < generated.data.length; i += 4) {
    if (generated.data[i + 3] > 20) dustVoxels++;
    if (generated.data[i] + generated.data[i + 1] + generated.data[i + 2] > 30) emissionVoxels++;
  }
  assert.ok(emissionVoxels > 100, name + ' emits');
  assert.ok(dustVoxels >= dustFloor, `${name} carries extinction (${dustVoxels})`);
}
let generatedObjects = 0;
for (const [name, entry] of Object.entries(manifest.objects)) {
  if (entry.representation !== 'volume' || !entry.generator) continue;
  generatorSandbox.self.onmessage({data: {name, mode: entry.generator, kind: entry.kind, shape: entry.shape || '', width: gw, height: gh, data: gp.buffer, bounds: entry.bounds || [1, gh / gw, .68], resolution: 16}});
  assert.equal(generated?.split, true, name + ' split volume');
  if (entry.kind === 'nebula') assert.ok(generated.stars.length <= 1, name + ' renders continuous gas instead of point-cloud stars');
  else assert.ok(generated.stars.length > 0, name + ' stars');
  assert.ok(generated.data.some((value, index) => index % 4 !== 3 && value > 0), name + ' emits');
  generatedObjects++;
}
assert.equal(generatedObjects, 125, 'every volume object has a split generator');
let depth = 0;
function canvas() {
  const c = {width: 32, height: 32};
  const g = {canvas: c, pixels: null, save() {depth++;}, restore() {depth--;}, fillRect() {}, createImageData(w, h) {return {width: w, height: h, data: new Uint8ClampedArray(w * h * 4)};}, putImageData(image) {g.pixels = image.data;}, drawImage(image) {g.pixels = image.getContext('2d').pixels;}};
  c.getContext = type => type === 'webgl' ? null : g;
  return c;
}
const size = 16, field = new Uint8Array(size ** 3 * 4);
for (let z = 0; z < size; z++) for (let y = 3; y < 13; y++) for (let x = 3; x < 13; x++) {
  if (z < 2 || z > 14 || z > 4 && z < 12) continue;
  const index = ((z * size + y) * size + x) * 4;
  field[index + (z >= 12 ? 0 : 2)] = 255; field[index + 3] = 255;
}
const fixture = structuredClone(manifest);
fixture.objects.Occlusion = {name: 'Occlusion', representation: 'volume', path: 'occlusion.bin', grid: [size, size, size], bounds: [1, 1, 1], byteLength: field.byteLength};
class Image {set src(value) {this.url = value;}}
const sandbox = {Image, URL, console, Response, DecompressionStream, performance: {now: () => 0}, document: {baseURI: 'http://localhost/', createElement: canvas}, innerWidth: 1200};
sandbox.window = sandbox;
sandbox.fetch = async name => name.endsWith('.json') ? new Response(JSON.stringify(fixture)) : new Response(name === 'occlusion.bin' ? gzipSync(field) : readFileSync(path.join(root, name)));
vm.createContext(sandbox);
vm.runInContext(read('celestial-volume-cpu.js'), sandbox);
const splitField = new Uint8Array(size ** 3 * 4);
for (let i = 0; i < splitField.length; i += 4) { splitField[i] = 180; splitField[i + 1] = 120; splitField[i + 2] = 90; }
const splitPixels = sandbox.CelestialVolumeCPU.render(splitField, {grid: [size, size, size], bounds: [1, 1, 1], split: true}, [[1, 0, 0], [0, 1, 0], [0, 0, 1]], 2.496, 48, 48);
let splitLight = 0, splitAlpha = 0;
for (let i = 0; i < splitPixels.length; i += 4) {
  splitLight = Math.max(splitLight, splitPixels[i] * .2126 + splitPixels[i + 1] * .7152 + splitPixels[i + 2] * .0722);
  splitAlpha = Math.max(splitAlpha, splitPixels[i + 3]);
}
assert.ok(splitLight > 40 && splitAlpha > 250, 'emission-only split volume still covers and tones its own light');
vm.runInContext(read('celestial-volume.js'), sandbox);
vm.runInContext(read('universe3d.js'), sandbox);
await new Promise(resolve => setImmediate(resolve));
const api = sandbox.CelestialVolume;
api.load('Occlusion'); api.load('半人马座 A');
for (let i = 0; i < 1000 && (!api.info('Occlusion').ready || !api.info('半人马座 A').ready); i++) await new Promise(resolve => setTimeout(resolve, 1));
assert.ok(api.info('半人马座 A').ready);
function render(name, yaw, pitch = 1.1) {
  const c = canvas(), ctx = c.getContext('2d');
  assert.equal(api.draw(ctx, {yaw, pitch, deepZoom: 1}, {x: 0, y: 0, w: 32, h: 32}, {name}), true);
  assert.equal(depth, 0);
  const pixels = ctx.pixels;
  assert.ok(pixels.some((value, index) => index % 4 === 3 && value > 0), name + ' view is nonempty');
  return pixels;
}
const front = render('Occlusion', .35), back = render('Occlusion', .35 + Math.PI), middle = (16 * 32 + 16) * 4;
assert.ok(front[middle] > front[middle + 2] * 2, 'front red matter must occlude rear blue matter');
assert.ok(back[middle + 2] > back[middle] * 2, 'back orbit reverses depth occlusion, not a mirrored bitmap');
const fingerprints = [0, Math.PI / 2, Math.PI].map(angle => createHash('sha256').update(render('半人马座 A', .35 + angle)).digest('hex'));
assert.equal(new Set(fingerprints).size, 3, 'galaxy front, side and back are different 3D volume renders');
const starDust = new Uint8Array(size ** 3 * 4);
for (let z = 9; z <= 12; z++) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) starDust[((z * size + y) * size + x) * 4 + 3] = 255;
const dustEntry = {grid: [size, size, size], bounds: [1, 1, .6], stars: [[0, 0, .55, 1, 0, 0, .08]]};
const cpuStar = z => {
  const entry = {...dustEntry, stars: [[0, 0, z, 1, 0, 0, .08]]};
  return sandbox.CelestialVolumeCPU.render(starDust, entry, [[1,0,0],[0,1,0],[0,0,1]], 2.496, 64, 64);
};
const peakRed = pixels => Math.max(...pixels.filter((_, index) => index % 4 === 0));
assert.ok(peakRed(cpuStar(.55)) > 100, 'foreground XYZ clumps are visible');
assert.ok(peakRed(cpuStar(-.55)) < 20, 'rear clumps cannot shine through the dust disk');
const projection = [.55, -.55].map(z => api.project('半人马座 A', {yaw: .35 + Math.PI / 2, pitch: 1.1}, {x: 0, y: 0, w: 400, h: 400}, [0, 0, z]));
assert.ok(Math.abs(projection[0].x - projection[1].x) > 100, 'same XY clumps at different Z separate under an orbit');
const probeNames = catalog.objects.filter(object => object.kind === 'probe').map(object => object.name);
for (const name of probeNames) {
  const info = sandbox.Universe3D.meshInfo(name), geometry = sandbox.Universe3D.probeGeometry(name);
  assert.notEqual(info.family, 'generic', name + ' named engineering geometry');
  assert.ok(info.triangles > 100 && info.extent.every(value => value > .05), name + ' real mesh with XYZ thickness');
  assert.equal(geometry.positions.length, geometry.normals.length);
  assert.ok(geometry.positions.every(Number.isFinite));
}
assert.equal(sandbox.Universe3D.meshInfo('朱诺号').solarWings, 3);
for (const name of ['卡西尼号', '新视野号', '旅行者1号', '旅行者2号', '先驱者10号', '先驱者11号']) assert.equal(sandbox.Universe3D.meshInfo(name).solarWings, 0);
assert.equal(sandbox.Universe3D.meshInfo('旅行者1号').rtgs, 3);
const workers = [];
class Worker {
  constructor() {this.messages = []; workers.push(this);}
  postMessage(message) {this.messages.push(message);}
  terminate() {this.stopped = true;}
}
sandbox.Worker = Worker;
const asyncCanvas = canvas(), asyncContext = asyncCanvas.getContext('2d'), bounds = {x: 0, y: 0, w: 32, h: 32};
assert.equal(api.draw(asyncContext, {yaw: .35, pitch: 1.1, deepZoom: 1}, bounds, {name: 'Occlusion'}), false, 'worker rendering never blocks the caller');
api.draw(asyncContext, {yaw: .75, pitch: 1.1, deepZoom: 1}, bounds, {name: 'Occlusion'});
api.draw(asyncContext, {yaw: 1.35, pitch: 1.1, deepZoom: 1}, bounds, {name: 'Occlusion'});
assert.equal(workers[0].messages.length, 1, 'only one CPU job is in flight');
let message = workers[0].messages[0];
workers[0].onmessage({data: {...message, pixels: new Uint8Array(32 * 32 * 4).buffer, elapsedMs: 12}});
assert.equal(workers[0].messages.length, 2, 'superseded poses are dropped, only the newest one follows');
message = workers[0].messages[1];
assert.ok(Math.abs(message.matrix[0][0] - Math.cos(1)) < .0001);
workers[0].onmessage({data: {...message, pixels: new Uint8Array(32 * 32 * 4).buffer, elapsedMs: 12}});
assert.equal(workers[0].messages.length, 2);
const gpuFrames = [];
let viewport;
const gl = new Proxy({}, {get: (_, key) => {
  if (/^[A-Z_0-9]+$/.test(key)) return 0;
  if (key === 'getError') return () => 0;
  if (key === 'getShaderParameter' || key === 'getProgramParameter') return () => true;
  if (key === 'viewport') return (x, y, w, h) => {viewport = [w, h];};
  if (key === 'drawArrays') return () => gpuFrames.push(viewport);
  if (key.startsWith('create')) return () => ({});
  return () => {};
}});
function gpuCanvas() {
  const c = canvas(), getContext = c.getContext;
  c.addEventListener = () => {};
  c.getContext = type => type === 'webgl' ? gl : getContext(type);
  c.getContext('2d').drawImage = () => {};
  return c;
}
sandbox.document.createElement = gpuCanvas;
const gpuTarget = gpuCanvas().getContext('2d'), gpuBounds = {x: 0, y: 0, w: 1900, h: 900};
api.draw(gpuTarget, {yaw: .35, pitch: 1.1}, gpuBounds, {name: 'Occlusion'});
assert.deepEqual(gpuFrames.at(-1), [1900, 900], 'the first pose is rendered at display resolution');
api.draw(gpuTarget, {yaw: .85, pitch: 1.2}, gpuBounds, {name: 'Occlusion'});
assert.deepEqual(gpuFrames.at(-1), [1900, 900], 'rotation must not downgrade the image to 640 pixels');
const renderedFrames = gpuFrames.length;
api.draw(gpuTarget, {yaw: .85, pitch: 1.2}, gpuBounds, {name: 'Occlusion'});
assert.equal(gpuFrames.length, renderedFrames, 'unchanged poses reuse the GPU frame');
sandbox.devicePixelRatio = 2;
api.draw(gpuTarget, {yaw: .85, pitch: 1.2}, {x: 0, y: 0, w: 800, h: 600}, {name: 'Occlusion'});
assert.deepEqual(gpuFrames.at(-1), [1600, 1200], 'high-density displays use physical pixels');
sandbox.innerWidth = 390;
api.draw(gpuTarget, {yaw: .85, pitch: 1.2}, {x: 0, y: 0, w: 390, h: 900}, {name: 'Occlusion'});
assert.deepEqual(gpuFrames.at(-1), [444, 1024], 'portrait views cap both dimensions without stretching');
const started = performance.now();
sandbox.CelestialVolumeCPU.render(centaurus, manifest.objects['半人马座 A'], [[1,0,0],[0,1,0],[0,0,1]], 3.6, 112, 75);
const elapsed = performance.now() - started;
assert.ok(elapsed < 500, 'representative CPU sampling must not regress to second-long frames');
console.log('True 3D: 239 objects; XYZ rank, front/back occlusion, meshes, CPU raymarch, asynchronous latest-pose scheduling passed; 112x75 CPU sampling ' + Math.round(elapsed) + ' ms.');

const browserSpace = process.argv.find(value => /^--browser-space=\d+$/.test(value));
if (browserSpace) {
  async function browserRegression(source) {
    const size = 16, bounds = {x: 0, y: 0, w: 512, h: 512};
    async function renderer(data, reference, stars = null) {
      const bytes = await new Response(new Blob([data]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
      const fixture = {objects: {Fixture: {name: 'Fixture', kind: 'region', representation: 'volume', source: reference.toDataURL(), path: 'fixture.bin', grid: [size, size, size], bounds: [1, 1, .6], byteLength: data.length}}};
      if (stars) Object.assign(fixture.objects.Fixture, {colourMapping: 'voxel-xyz', stars});
      const environment = {innerWidth: 1200, devicePixelRatio: 1};
      new Function('window', 'document', 'fetch', 'Image', source)(environment, document, async name => new Response(name.endsWith('.json') ? JSON.stringify(fixture) : bytes), Image);
      const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 512;
      const context = canvas.getContext('2d'), api = environment.CelestialVolume;
      for (let i = 0; i < 100 && !api.get('Fixture'); i++) await new Promise(resolve => setTimeout(resolve, 10));
      api.load('Fixture');
      for (let i = 0; i < 100 && !api.info('Fixture')?.ready; i++) await new Promise(resolve => setTimeout(resolve, 10));
      for (let i = 0; i < (stars ? 1 : 100) && !api.info('Fixture')?.referenceWidth; i++) {
        api.draw(context, {yaw: .35, pitch: 1.1}, bounds, {name: 'Fixture'});
        await new Promise(resolve => setTimeout(resolve, 10));
      }
      if (api.info('Fixture')?.backend !== 'WebGL volume raymarch' || api.info('Fixture')?.referenceWidth !== (stars ? 0 : 256)) throw Error('Native WebGL with the high-resolution reference is required');
      return yaw => {
        api.draw(context, {yaw, pitch: 1.1}, bounds, {name: 'Fixture'});
        return context.getImageData(192, 220, 128, 64).data;
      };
    }
    function contrast(pixels) {
      let sum = 0, squares = 0, count = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        const value = (pixels[i] - pixels[i + 2]) / Math.max(1, pixels[i] + pixels[i + 2]);
        sum += value; squares += value * value; count++;
      }
      return Math.sqrt(squares / count - (sum / count) ** 2);
    }
    const reference = document.createElement('canvas'); reference.width = reference.height = 256;
    const image = reference.getContext('2d');
    for (let x = 0; x < 256; x += 4) {image.fillStyle = x % 8 === 0 ? '#ff0000' : '#0000ff'; image.fillRect(x, 0, 4, 256);}
    const data = new Uint8Array(size ** 3 * 4);
    for (let i = 0; i < data.length; i += 4) {data[i] = data[i + 1] = data[i + 2] = 255; data[i + 3] = 90;}
    const stripes = await renderer(data, reference), front = contrast(stripes(.35)), oblique = contrast(stripes(.35 + Math.PI / 4));
    if (oblique < .5 || oblique < front * .75) throw Error('High-resolution details are smeared through the volume at 45 degrees: ' + JSON.stringify({front, oblique}));
    image.fillStyle = '#ffffff'; image.fillRect(0, 0, 256, 256);
    data.fill(0);
    for (let z = 0; z < size; z++) for (let y = 3; y < 13; y++) for (let x = 3; x < 13; x++) {
      if (z < 2 || z > 14 || z > 4 && z < 12) continue;
      const i = ((z * size + y) * size + x) * 4;
      if (z <= 4) data[i] = data[i + 1] = data[i + 2] = 255;
      data[i + 3] = 255;
    }
    const dust = await renderer(data, reference);
    const brightness = pixels => pixels.reduce((sum, value, index) => sum + (index % 4 === 3 ? 0 : value), 0) / (pixels.length / 4 * 3);
    const dustFront = brightness(dust(.35)), dustBack = brightness(dust(.35 + Math.PI));
    if (dustBack < 50 || dustFront > dustBack * .2) throw Error('Reference coloring must preserve foreground dust absorption: ' + JSON.stringify({dustFront, dustBack}));
    data.fill(0);
    for (let z = 9; z <= 12; z++) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) data[((z * size + y) * size + x) * 4 + 3] = 255;
    const frontStar = await renderer(data, reference, [[0, 0, .55, 1, 0, 0, .08]]);
    const rearStar = await renderer(data, reference, [[0, 0, -.55, 1, 0, 0, .08]]);
    const redPeak = pixels => Math.max(...pixels.filter((_, index) => index % 4 === 0));
    const frontClump = redPeak(frontStar(.35)), rearClump = redPeak(rearStar(.35));
    if (frontClump < 150 || rearClump > 20) throw Error('XYZ point shader must respect dust absorption: ' + JSON.stringify({frontClump, rearClump}));
    return {frontContrast: front, obliqueContrast: oblique, dustFront, dustBack, frontClump, rearClump, backend: 'native WebGL'};
  }
  const {execFileSync} = await import('node:child_process');
  const script = `const task=await taskSpace(${Number(browserSpace.split('=')[1])});const page=(await task.pages())[0];console.log(await page.evaluate(${browserRegression.toString()},${JSON.stringify(read('celestial-volume.js'))}));`;
  console.log(execFileSync('ego-browser', ['nodejs', '-e', script], {encoding: 'utf8', timeout: 120000}));
}
