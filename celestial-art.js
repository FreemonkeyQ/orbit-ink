(() => {
  'use strict';
  const caches = {subject: new Map(), surface: new Map(), thumbnail: new Map()};
  const limits = {subject: 6, surface: 24, thumbnail: 128};
  const listeners = new Set();
  let manifest = {objects: {}, members: {}}, revision = 0;
  function changed(key) {
    revision++;
    for (const listener of listeners) listener(key);
  }
  function get(name) {
    const entry = manifest.objects[name];
    return entry?.status === 'ready' ? entry : null;
  }
  function resolve(name, parent) {
    return manifest.members[parent]?.[name] || name;
  }
  function texture(name, role = 'subject') {
    const entry = get(name), asset = entry?.assets?.[role], cache = caches[role];
    if (!asset || !cache) return null;
    let item = cache.get(name);
    if (!item || item.path !== asset.path) {
      const image = new Image();
      image.decoding = 'async';
      if (role === 'thumbnail') image.fetchPriority = 'low';
      item = {image, path: asset.path, ready: false, error: false};
      cache.set(name, item);
      image.onload = () => {item.ready = true; changed(name);};
      image.onerror = () => {item.error = true; changed(name);};
      image.src = asset.path;
    }
    cache.delete(name); cache.set(name, item);
    const limit = role === 'surface' && window.innerWidth < 760 ? 12 : limits[role];
    while (cache.size > limit) {
      const old = [...cache.keys()].find(key => key !== name && (cache.get(key).ready || cache.get(key).error));
      if (!old) break;
      cache.delete(old);
    }
    return item.ready ? item.image : null;
  }
  window.CelestialArt = {
    get, resolve, texture, revision: () => revision,
    onChange(fn) {listeners.add(fn); return () => listeners.delete(fn);},
    info: () => ({count: Object.keys(manifest.objects).length, ready: Object.values(manifest.objects).filter(entry => entry.status === 'ready').length, caches: Object.fromEntries(Object.entries(caches).map(([key, cache]) => [key, cache.size])), revision})
  };
  fetch('assets/celestial-art.json').then(response => {
    if (!response.ok) throw Error('AI 素材清单不可用');
    return response.json();
  }).then(data => {manifest = data; changed(null);}).catch(() => {changed(null);});
})();
