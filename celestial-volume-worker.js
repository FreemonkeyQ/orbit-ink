importScripts('celestial-volume-cpu.js');
const fields = new Map();
self.onmessage = event => {
  const {name, key, matrix, focal, width, height, field} = event.data;
  if (field) fields.set(name, field);
  const volume = fields.get(name);
  if (!volume) {self.postMessage({name, key, needField: true}); return;}
  fields.delete(name); fields.set(name, volume);
  while (fields.size > 3) fields.delete(fields.keys().next().value);
  const start = performance.now();
  const pixels = CelestialVolumeCPU.render(volume.data, volume.entry, matrix, focal, width, height);
  self.postMessage({name, key, width, height, elapsedMs: performance.now() - start, pixels: pixels.buffer}, [pixels.buffer]);
};
