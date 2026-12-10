import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => readFileSync(path.join(root, file), 'utf8');
const catalog = JSON.parse(read('assets/reconstructions-v1/catalog.json'));
const manifest = JSON.parse(read('assets/celestial-art.json'));
assert.equal(catalog.routeNames.length, 101);
assert.equal(new Set(catalog.objects.map(object => object.key)).size, catalog.objects.length);
assert.ok(!catalog.routeNames.includes('M81 星系群'));
assert.ok(!catalog.routeNames.includes('半人马座 A 星系群'));
for (const name of ['3C 273', '天鹅座 X-1', '天鹅座 X-1 / 黑洞']) assert.equal(catalog.objects.find(object => object.key === name).scientific.jets, true, name + ' documented jet');
for (const name of ['TON 618', 'J0529-4351', 'Gaia BH1']) assert.equal(catalog.objects.find(object => object.key === name).scientific.jets, false, name + ' no undocumented jet');
assert.equal(catalog.objects.find(object => object.key === 'Gaia BH1').scientific.accretion, false, 'dormant black hole is not a luminous accretion disk');
for (const name of ['3C 273', '天鹅座 X-1', '天鹅座 X-1 / 黑洞']) {
  const entry = manifest.objects[name];
  if (entry?.status === 'ready') assert.ok(entry.prompt.includes('"jets": true') && !entry.prompt.includes(' NO jets.'), name + ' image prompt preserves its documented jet');
}
for (const name of catalog.routeNames) assert.ok(manifest.objects[name], name + ' covered');
for (const edge of catalog.edges) assert.ok(manifest.objects[manifest.members[edge.parent][edge.name]], edge.name + ' navigable');
let ready = 0;
for (const [name, entry] of Object.entries(manifest.objects)) {
  if (entry.status !== 'ready') continue;
  ready++;
  assert.ok(entry.assets.subject && entry.assets.thumbnail, name + ' subject and thumbnail');
  for (const [role, asset] of Object.entries(entry.assets)) {
    assert.ok(/^assets\/reconstructions-v1\/[\w-]+\.webp$/.test(asset.path), name + ' local path');
    const buffer = readFileSync(path.join(root, asset.path));
    assert.equal(buffer.toString('ascii', 0, 4), 'RIFF');
    assert.equal(buffer.toString('ascii', 8, 12), 'WEBP');
    assert.ok(buffer.length > 100, name + ' nonempty');
    if (role === 'surface') assert.equal(asset.width, asset.height * 2, name + ' equirectangular');
    if (role === 'thumbnail') assert.ok(Math.max(asset.width, asset.height) <= 256, name + ' thumbnail budget');
  }
  assert.ok(entry.promptHash && entry.generatedAt, name + ' provenance');
}
if (process.argv.includes('--complete')) assert.equal(ready, catalog.objects.length, 'all requested assets must finish');
const fixture = {objects: {}, members: {'Parent': {'Child': 'Parent / Child'}}};
for (let i = 0; i < 140; i++) fixture.objects['Object ' + i] = {status: 'ready', assets: Object.fromEntries(['subject', 'surface', 'thumbnail'].map(role => [role, {path: 'assets/' + i + '-' + role + '.webp'}]))};
fixture.objects.Pending = {status: 'pending', assets: {}};
fixture.objects.Failed = {status: 'ready', assets: {subject: {path: 'failed.webp'}}};
const events = [];
class Image {
  constructor() {this.naturalWidth = 1536; this.naturalHeight = 1024;}
  set src(value) {this.url = value; if (value === 'failed.webp') this.onerror(); else this.onload();}
}
const sandbox = {Image, console, window: null, fetch: async () => ({ok: true, json: async () => fixture})};
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(read('celestial-art.js'), sandbox);
await new Promise(resolve => setImmediate(resolve));
const art = sandbox.CelestialArt;
art.onChange(key => events.push(key));
assert.equal(art.get('Pending'), null);
assert.equal(art.texture('Pending'), null);
assert.equal(art.texture('Failed'), null);
assert.equal(art.texture('Failed'), null);
assert.equal(events.filter(key => key === 'Failed').length, 1, 'failed image is not retried per frame');
assert.equal(art.resolve('Child', 'Parent'), 'Parent / Child');
for (const role of ['subject', 'surface', 'thumbnail']) for (let i = 0; i < 140; i++) assert.ok(art.texture('Object ' + i, role));
assert.ok(art.info().caches.subject <= 6);
assert.ok(art.info().caches.surface <= 24);
assert.ok(art.info().caches.thumbnail <= 128);
assert.equal(art.draw, undefined, 'image references must not expose a photo-plane 3D renderer');
const pendingImages = [];
class AsyncImage {
  constructor() {this.naturalWidth = 2048; this.naturalHeight = 1024; pendingImages.push(this);}
  set src(value) {this.url = value;}
}
const asyncSandbox = {Image: AsyncImage, window: null, innerWidth: 1200, fetch: async () => ({ok: true, json: async () => fixture})};
asyncSandbox.window = asyncSandbox;
vm.createContext(asyncSandbox);
vm.runInContext(read('celestial-art.js'), asyncSandbox);
await new Promise(resolve => setImmediate(resolve));
for (let i = 0; i < 8; i++) assert.equal(asyncSandbox.CelestialArt.texture('Object ' + i, 'surface'), null);
for (const image of pendingImages) image.onload();
for (let frame = 0; frame < 60; frame++) for (let i = 0; i < 8; i++) assert.ok(asyncSandbox.CelestialArt.texture('Object ' + i, 'surface'));
assert.equal(pendingImages.length, 8, 'an eight-planet working set must not reload images each frame');
for (let i = 8; i < 24; i++) asyncSandbox.CelestialArt.texture('Object ' + i, 'surface');
for (const image of pendingImages.slice(8)) image.onload();
asyncSandbox.innerWidth = 390;
assert.ok(asyncSandbox.CelestialArt.texture('Object 23', 'surface'));
assert.ok(asyncSandbox.CelestialArt.info().caches.surface <= 12, 'mobile resize lowers the decoded-image budget');
console.log('Celestial AI assets: ' + ready + '/' + catalog.objects.length + ' ready; catalog, provenance, caches, asynchronous working set, failure handling and image-reference separation passed.');
