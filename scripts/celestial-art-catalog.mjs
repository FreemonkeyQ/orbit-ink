import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = name => readFileSync(path.join(root, name), 'utf8');
const logic = await import('data:text/javascript;base64,' + Buffer.from(read('logic.js')).toString('base64'));
class Image {set src(value) {this.url = value;}}
const sandbox = {Image, URL, console, performance: {now: () => 0}, document: {baseURI: 'http://localhost/', createElement: () => ({getContext: () => ({})})}};
sandbox.window = sandbox;
sandbox.matchMedia = () => ({matches: false});
sandbox.OrbitRules = logic;
vm.createContext(sandbox);
for (const name of ['deep-data.js', 'cosmos.js', 'solar-bodies.js']) vm.runInContext(read(name), sandbox, {filename: name});
const {route} = sandbox.Cosmos, data = sandbox.DeepData;
const observations = JSON.parse(read('assets/celestial-media.json'));
const maps = {太阳: null, 地球: 'earth-map.jpg', 月球: 'moon-map.jpg', 水星: 'mercury-map.jpg', 金星: 'venus-map.jpg', 火星: 'mars-hd-map.jpg', 木星: 'jupiter-hd-map.jpg', 土星: 'saturn-hd-map.jpg', 天王星: 'uranus-map.jpg', 海王星: 'neptune-map.jpg', 冥王星: 'pluto-map.jpg'};
const objects = new Map(), edges = [];
const ambiguous = /^(中心残余恒星|抛射气体壳|黑洞|类太阳伴星|潮汐尾)$/;
function add(record, parent = null) {
  const linked = route.find(r => r.name === (record.routeName || record.name));
  const name = linked?.name || record.name;
  const key = !linked && ambiguous.test(name) && parent ? parent + ' / ' + name : name;
  if (parent) edges.push({parent, key, name: record.name});
  if (objects.has(key)) return;
  const dossier = data.dossiers[name] || {}, structure = record.structure || data.structures[name] || {};
  const solarKey = record.solarKey || sandbox.SolarBodies.keyFor(name);
  const surface = !!solarKey || record.kind === 'planet' || ['谷神星', '灶神星'].includes(name);
  const entry = {
    key, name, parent, kind: record.kind || linked?.kind || (surface ? 'planet' : 'region'),
    mode: surface ? 'surface' : 'subject', solarKey,
    fact: [record.fact, dossier.features?.join(' '), structure.note].filter(Boolean).join(' '),
    shape: record.shape || structure.model, color: record.color || data.systems[name]?.star?.color,
    sources: record.sources || dossier.sources || structure.sources || [],
    uncertainty: record.uncertainty || dossier.uncertainty || structure.uncertainty,
    status: record.status || dossier.status || 'confirmed',
    scientific: {star: data.systems[name]?.star, compact: data.compact[name], diameterLy: structure.diameterLy, sunRadiusLy: structure.sunRadiusLy, fermiBubbles: structure.fermiBubbles, accretion: structure.accretion, jets: structure.jets, dormant: structure.dormant, radiusKm: record.radiusKm, style: record.style, palette: record.palette, radiusOrigin: record.radiusOrigin, temp: record.temp, tempKind: record.tempKind},
    reference: name === '银河系中心' ? 'assets/milky-way-reference-v1.jpg' : maps[name] ? 'assets/' + maps[name] : observations[name]?.path || null,
    referenceCredit: name === '银河系中心' ? 'NASA/JPL-Caltech/R. Hurt (SSC/Caltech) · artist concept' : maps[name] ? 'Existing licensed global map; see docs/assets.csv' : observations[name]?.credit || null,
    referenceSource: name === '银河系中心' ? 'https://science.nasa.gov/resource/the-milky-way-galaxy/' : observations[name]?.source || null,
    wavelength: observations[name]?.wavelength || null,
    filename: 'object-' + String(objects.size + 1).padStart(3, '0')
  };
  if (['blackhole', 'quasar'].includes(entry.kind)) Object.assign(entry.scientific, {
    accretion: structure.accretion === true || entry.kind === 'quasar' || key.startsWith('天鹅座 X-1'),
    jets: structure.jets === true || name === '3C 273' || key.startsWith('天鹅座 X-1')
  });
  if (key.includes('Gaia BH1') && record.kind === 'blackhole') Object.assign(entry.scientific, {dormant: true, accretion: false, jets: false});
  objects.set(key, entry);
  for (const moon of sandbox.SolarBodies.children(solarKey)) add(moon, key);
  const sys = data.systems[name];
  if (sys) for (const planet of sys.planets) add({...planet, name: name + ' ' + planet.key, kind: 'planet', sources: planet.sources}, key);
  const members = structure.members?.length ? structure.members : structure.satellites || [];
  for (const member of members) add(member, key);
}
for (const record of route) add(record);
console.log(JSON.stringify({version: 1, routeNames: route.map(r => r.name), objects: [...objects.values()], edges}, null, 2));
