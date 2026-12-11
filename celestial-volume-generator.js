(() => {
  'use strict';
  if (typeof Worker !== 'function') return;
  const workerUrl = new URL('celestial-volume-generator-worker.js?v=38', document.currentScript?.src || document.baseURI).href;
  // Large cubes are memory-heavy: keep desktop work serial and use a lower
  // voxel count on phones so the renderer does not stall or exhaust the GPU.
  const mobile = matchMedia('(max-width: 760px)').matches || (navigator.deviceMemory || 8) <= 4;
  const resolution = mobile ? 160 : 256;
  const size = 1, workers = [], queue = [], pending = new Map(), cache = new Map();
  let observations;

  function observationFor(name) {
    if (!observations) observations = Promise.all([
      fetch('assets/reconstructions-v1/catalog.json').then(response => response.ok ? response.json() : null).catch(() => null),
      fetch('assets/celestial-media.json').then(response => response.ok ? response.json() : null).catch(() => null)
    ]).then(([catalog, media]) => {
      const sources = new Map();
      for (const object of catalog?.objects || []) if (object.reference) sources.set(object.key, object.reference);
      // A catalog photograph is used only when explicitly licensed and classified
      // as a scientific observation; generated art remains an inference source.
      for (const [key, item] of Object.entries(media || {})) if (item.kind === 'observation' && item.path && !sources.has(key)) sources.set(key, item.path);
      return sources;
    }).catch(() => new Map());
    return observations.then(sources => sources.get(name) || null);
  }
  let active = 0, nextId = 1;

  function createWorker() {
    const worker = new Worker(workerUrl);
    worker.onmessage = event => {
      const result = event.data, job = worker.job;
      worker.job = null; active--;
      if (!job) return pump();
      if (result.error) job.reject(Error(result.error));
      else {
        const value = {data: new Uint8Array(result.data), grid: result.grid, bounds: result.bounds, byteLength: result.byteLength, stars: result.stars, split: !!result.split, referenceRect: job.referenceRect, referenceSource: job.source, referenceTexture: job.observation ? job.referenceTexture : null, observation: job.observation, geometryOrigin: job.observation ? 'observation-constrained-inference' : 'ai-reference-inference'};
        job.resolve(value);
        cache.delete(job.entry.name); cache.set(job.entry.name, value);
        while (cache.size > 2) cache.delete(cache.keys().next().value);
      }
      pending.delete(job.entry.name);
      pump();
    };
    worker.onerror = event => {
      const job = worker.job;
      worker.job = null; active--;
      if (job) {job.reject(Error(event.message || '体积生成失败')); pending.delete(job.entry.name);}
      pump();
    };
    workers.push(worker);
  }

  function pump() {
    for (const worker of workers) {
      if (worker.job || !queue.length) continue;
      const job = queue.shift();
      worker.job = job; active++;
      worker.postMessage({
        name: job.entry.name,
        kind: job.entry.kind,
        shape: job.entry.shape || '',
        mode: job.entry.generator || '',
        bounds: job.bounds,
        width: job.width,
        height: job.height,
        data: job.pixels,
        resolution: job.resolution
      }, [job.pixels.buffer]);
    }
  }

  async function pixelsFor(entry, source) {
    const response = await fetch(source);
    if (!response.ok) throw Error('观测纹理不可用');
    const bitmap = await createImageBitmap(await response.blob());
    const width = mobile ? 768 : 1280, height = Math.max(1, Math.round(width * bitmap.height / bitmap.width));
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const context = canvas.getContext('2d', {willReadFrequently: true});
    context.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();
    const image = context.getImageData(0, 0, width, height), pixels = image.data;
    let minX = width, minY = height, maxX = 0, maxY = 0;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const index = (y * width + x) * 4;
      if (pixels[index + 3] < 8) continue;
      const luma = (pixels[index] * .2126 + pixels[index + 1] * .7152 + pixels[index + 2] * .0722) / 255;
      if (luma <= .015) continue;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
    if (maxX <= minX || maxY <= minY) {minX = 0; minY = 0; maxX = width - 1; maxY = height - 1;}
    const marginX = Math.max(1, Math.round((maxX - minX) * .02)), marginY = Math.max(1, Math.round((maxY - minY) * .02));
    minX = Math.max(0, minX - marginX); maxX = Math.min(width - 1, maxX + marginX);
    minY = Math.max(0, minY - marginY); maxY = Math.min(height - 1, maxY + marginY);
    const cropWidth = maxX - minX + 1, cropHeight = maxY - minY + 1;
    const crop = context.getImageData(minX, minY, cropWidth, cropHeight), referenceTexture = document.createElement('canvas');
    referenceTexture.width = cropWidth; referenceTexture.height = cropHeight;
    referenceTexture.getContext('2d').putImageData(crop, 0, 0);
    return {
      width: cropWidth, height: cropHeight, pixels: crop.data, referenceTexture,
      bounds: [1, cropHeight / cropWidth, entry.bounds?.[2] ?? (entry.kind === 'galaxy' ? .38 : .68)],
      // The texture canvas contains this crop only, so its local UV range is 0…1.
      referenceRect: [0, 0, 1, 1]
    };
  }

  function generate(entry) {
    if (!entry?.generator || !entry.source) return Promise.resolve(null);
    const cached = cache.get(entry.name);
    if (cached) {cache.delete(entry.name); cache.set(entry.name, cached); return Promise.resolve(cached);}
    if (pending.has(entry.name)) return pending.get(entry.name);
    const promise = observationFor(entry.name).then(path => ({path, source: path || entry.source}))
      .then(({path, source}) => pixelsFor(entry, source).then(image => ({...image, path, source})))
      .then(({width, height, pixels, referenceTexture, bounds, referenceRect, path, source}) => new Promise((resolve, reject) => {
      const job = {id: nextId++, entry, width, height, pixels, referenceTexture, bounds, referenceRect, resolution, resolve, reject, observation: !!path, source};
      queue.push(job);
      pump();
    }));
    pending.set(entry.name, promise);
    promise.catch(() => pending.delete(entry.name));
    return promise;
  }

  window.CelestialVolumeGenerator = {
    generate,
    stats: () => ({workers: workers.length, active, queued: queue.length, cached: cache.size, resolution, sourceWidth: mobile ? 768 : 1280})
  };
  for (let i = 0; i < size; i++) createWorker();
})();
