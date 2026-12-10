// Orbital system view for stars with known exoplanets. The chart stays top-down;
// this focused layer adds real scale relations without turning the main chart into 3D.
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t);
  function hash2(x, y, seed) {
    let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + seed;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  function noise2(x, y, seed) {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return lerp(lerp(hash2(ix, iy, seed), hash2(ix + 1, iy, seed), u), lerp(hash2(ix, iy + 1, seed), hash2(ix + 1, iy + 1, seed), u), v);
  }
  function fbm(x, y, seed) {
    let v = 0, a = .5, f = 1;
    for (let i = 0; i < 4; i++) { v += a * noise2(x * f, y * f, seed + i * 17); f *= 2; a *= .5; }
    return v;
  }
  const colorCache = new Map();
  function colorRgb(c) {
    if (colorCache.has(c)) return colorCache.get(c);
    let out;
    if (c[0] === '#') { const n = parseInt(c.slice(1), 16); out = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
    else { const m = c.match(/\d+/g); out = m ? m.slice(0, 3).map(Number) : [0, 0, 0]; }
    if (c[0] === '#') colorCache.set(c, out);
    return out;
  }
  const textures = new Map(), plates = new Map();
  const imageIds = new WeakMap(), failedImages = new WeakMap();
  let nextImageId = 0, artApi = null, unsubscribeArt = null;
  function bindArt() {
    const api = window.CelestialArt;
    if (api === artApi) return;
    if (typeof unsubscribeArt === 'function') unsubscribeArt();
    artApi = api;
    unsubscribeArt = api?.onChange?.(refreshArt);
    refreshArt();
  }
  function artSource(request) {
    const api = window.CelestialArt;
    if (!api) return {signature: 'procedural', image: null};
    for (const name of [request.name, request.alternate].filter(Boolean)) {
      const key = api.resolve?.(name, request.parent) || name;
      if (!api.get?.(key)) continue;
      const image = api.texture?.(key, request.role);
      if (!image?.complete || !image.naturalWidth || !image.naturalHeight) continue;
      const source = image.currentSrc || image.src;
      if (failedImages.get(image) === source) continue;
      if (!imageIds.has(image)) imageIds.set(image, ++nextImageId);
      return {image, signature: JSON.stringify([key, imageIds.get(image), source, image.naturalWidth, image.naturalHeight])};
    }
    return {signature: 'procedural', image: null};
  }
  function refreshArt() {
    // Compare individual sources, never flush unrelated plates on a global revision.
    for (const [key, value] of textures) {
      if (value.request && artSource(value.request).signature !== value.signature) textures.delete(key);
    }
    for (const [key, canvas] of plates) {
      if (canvas.artRequest && artSource(canvas.artRequest).signature !== canvas.artSignature) plates.delete(key);
    }
  }
  function planetArt(sysName, p) {
    return {name: p.artKey || `${sysName} ${p.key}`, role: 'surface'};
  }
  function invalidatePlanet(owner, signature) {
    for (const [key, canvas] of plates) {
      if (canvas.planetOwner === owner && canvas.artSignature !== signature) plates.delete(key);
    }
  }
  function cacheTexture(key, value) {
    if (textures.size >= 6) textures.delete(textures.keys().next().value);
    textures.set(key, value); return value;
  }
  function cachePlate(key,canvas){
    const limit=window.innerWidth<760?4*1024*1024:8*1024*1024;
    let pixels=[...plates.values()].reduce((n,c)=>n+c.width*c.height,0);
    while(plates.size&&(plates.size>=24||pixels+canvas.width*canvas.height>limit)){
      const first=plates.keys().next().value,old=plates.get(first);pixels-=old.width*old.height;plates.delete(first);
    }
    plates.set(key,canvas);return canvas;
  }
  function paletteAt(palette, t) {
    t = clamp(t, 0, 1) * (palette.length - 1);
    const i = Math.min(palette.length - 2, Math.floor(t)), f = t - i;
    const a = colorRgb(palette[i]), b = colorRgb(palette[i + 1]);
    return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)];
  }
  function planetTexture(sysName, p) {
    bindArt();
    const key = sysName + '/' + p.key + ':tex', request = planetArt(sysName, p);
    let source = artSource(request);
    const cached = textures.get(key);
    if (cached?.signature === source.signature) return cached;
    textures.delete(key);
    const W = window.innerWidth < 760 ? 512 : 1024, H = W >> 1, c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    if (source.image) {
      try {
        g.drawImage(source.image, 0, 0, W, H);
        const data = g.getImageData(0, 0, W, H).data;
        return cacheTexture(key, {canvas: c, data, request, signature: source.signature, ai: true});
      } catch (_) {
        // A broken/tainted image must not disable inspection or retry every frame.
        failedImages.set(source.image, source.image.currentSrc || source.image.src);
        source = artSource(request);
        // Reset the bitmap as well as its origin-clean flag before procedural rendering.
        c.width = W;
      }
    }
    const img = g.createImageData(W, H), data = img.data;
    let seed=2166136261;
    for(const ch of sysName+'/'+p.key)seed=Math.imul(seed^ch.charCodeAt(0),16777619);
    seed=seed>>>0;
    for (let y = 0; y < H; y++) {
      const lat = (y + .5) / H * Math.PI - Math.PI / 2;
      const slat = Math.sin(lat);
      for (let x = 0; x < W; x++) {
        const lon = (x + .5) / W * TAU, co = Math.cos(lon), si = Math.sin(lon);
        // Periodic longitude coordinates remove the visible left/right seam.
        const n = fbm(co * 3.1 + 4, si * 3.1 + slat * 3.4, seed);
        const n2 = fbm(co * 12 + n * 2, si * 12 + slat * 13 + n, seed + 23);
        const n3 = noise2(co * 47 + 9, si * 47 + slat * 49, seed + 41);
        let col;
        if (p.style === 'lava') {
          const crack = 1 - clamp(Math.abs(n2 - .48) * 24, 0, 1);
          const hot = smooth(clamp((n3 - .68) * 5, 0, 1));
          col = paletteAt(p.palette, .16 + n * .36 + hot * .30 - crack * .18);
          if (crack > .22) col = paletteAt(p.palette, .64 + crack * .30 + hot * .05);
        } else if (p.style === 'desert') {
          const dust = smooth(clamp((n2 - .28) * 2.8, 0, 1));
          const rock = smooth(clamp((n3 - .60) * 4, 0, 1));
          col = paletteAt(p.palette, .16 + dust * .55 + rock * .22 + Math.abs(slat) * .12);
        } else if (p.style === 'ice') {
          const ice = smooth(clamp((n2 - .32) * 2.4 + Math.abs(slat) * .50, 0, 1));
          const frost = smooth(clamp((n3 - .56) * 4.5, 0, 1));
          col = paletteAt(p.palette, .20 + ice * .62 + frost * .16);
        } else if (p.style === 'gas') {
          const band = .5 + .5 * Math.sin(lat * 13 + n * 2.8);
          const fine = .5 + .5 * Math.sin(lat * 47 + n2 * 5 + si * .7);
          const storm = Math.exp(-(((co + .34) / .23) ** 2 + ((slat - .16) / .075) ** 2) * 1.8);
          const t = .17 + band * .46 + (fine - .5) * .10 + (n2 - .5) * .13 - storm * .20;
          col = paletteAt(p.palette, t);
          if (storm > .35) col = paletteAt(p.palette, .88);
        } else {
          const land = smooth(clamp((n2 - .43) * 5, 0, 1));
          const relief = smooth(clamp((n3 - .52) * 5, 0, 1));
          const cloud = smooth(clamp((n3 * .55 + n * .45 - .53) * 5.2, 0, 1));
          const t = .22 + land * .42 + relief * .15 + Math.abs(slat) * .10;
          col = paletteAt(p.palette, t);
          if (p.style === 'ocean' && land < .28) col = paletteAt(p.palette, .08 + (1 - land) * .22);
          if (cloud > .01) {
            const lit = clamp(.58 + .42 * (n3 - .5), .3, 1);
            col = [lerp(col[0], 245, cloud * .64 * lit), lerp(col[1], 247, cloud * .64 * lit), lerp(col[2], 250, cloud * .64 * lit)];
          }
          if (Math.abs(lat) > 1.12) col = [lerp(col[0], 244, .62), lerp(col[1], 248, .62), lerp(col[2], 251, .62)];
        }
        const i = (y * W + x) * 4;
        data[i] = col[0]; data[i + 1] = col[1]; data[i + 2] = col[2]; data[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    return cacheTexture(key, {canvas: c, data, request, signature: source.signature, ai: false});
  }
  function planetPlate(sysName, p, size = 256, phase = 0, latitude = 0) {
    bindArt();
    phase=Math.round((phase ?? 0)/.08)*.08;latitude=Math.round((latitude ?? 0)/.08)*.08;
    const owner = sysName + '/' + p.key, request = planetArt(sysName, p);
    invalidatePlanet(owner, artSource(request).signature);
    const key = owner + ':' + p.style + ':' + size + ':' + phase + ':' + latitude;
    if (plates.has(key)) return plates.get(key);
    const texture = planetTexture(sysName, p), tex = texture.canvas, src = texture.data;
    invalidatePlanet(owner, texture.signature);
    const s = size, c = document.createElement('canvas');
    c.width = c.height = s;
    c.planetOwner = owner; c.artRequest = request; c.artSignature = texture.signature; c.aiTexture = texture.ai;
    const g = c.getContext('2d'), out = g.createImageData(s, s), data = out.data;
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const nx = (x + .5) / s * 2 - 1, ny = (y + .5) / s * 2 - 1, d = nx * nx + ny * ny;
      if (d >= 1) continue;
      const nz = Math.sqrt(1 - d), ry=-ny*Math.cos(latitude)+nz*Math.sin(latitude),rz=ny*Math.sin(latitude)+nz*Math.cos(latitude);
      const lon = Math.atan2(rz, nx)+phase, lat = Math.asin(clamp(ry, -1, 1));
      const u = (((lon / TAU + .5) % 1 + 1) % 1) * (tex.width - 1), v = (.5 - lat / Math.PI) * (tex.height - 1);
      const si = (Math.floor(v) * tex.width + Math.floor(u)) * 4;
      const dot = Math.max(0, nx * -.58 + ny * -.55 + nz * .60);
      const light = (.035 + Math.pow(dot, .86) * 1.03) * (.70 + .30 * Math.pow(Math.max(0, nz), .42));
      const spec = p.style === 'ocean' || p.style === 'ice' ? Math.pow(dot, 26) * 54 : p.style === 'gas' ? Math.pow(dot, 18) * 18 : 0;
      const rim = smooth(clamp((Math.sqrt(d) - .78) / .21, 0, 1));
      const rimTint = p.style === 'gas' ? [248, 196, 146] : p.style === 'ice' ? [196, 232, 245] : [132, 198, 224];
      const idx = (y * s + x) * 4;
      data[idx] = clamp(src[si] * light + spec * .72 + rimTint[0] * rim * .20, 0, 255);
      data[idx + 1] = clamp(src[si + 1] * light + spec * .84 + rimTint[1] * rim * .20, 0, 255);
      data[idx + 2] = clamp(src[si + 2] * light + spec + rimTint[2] * rim * .20, 0, 255);
      data[idx + 3] = 255 * clamp((1 - Math.sqrt(d)) * s * .48 + .50, 0, 1);
    }
    g.putImageData(out, 0, 0);
    return cachePlate(key,c);
  }
  function label(ctx, text, x, y, color = '#d7e4e9', font = '11px system-ui', align = 'left') {
    ctx.font = font; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.lineWidth = 3.2; ctx.strokeStyle = '#04101ae8'; ctx.strokeText(text, x, y);
    ctx.fillStyle = color; ctx.fillText(text, x, y);
  }
  function line(ctx, x1, y1, x2, y2, color, width = 1) {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore();
  }
  function has(name) { return !!window.DeepData?.systems?.[name]; }
  function draw(ctx, s, t) {
    const name = window.Cosmos?.route?.[s.body]?.name;
    const sys = window.DeepData?.systems?.[name];
    if (!sys || !Array.isArray(sys.planets)) return;
    const bounds = s.deepBounds || {x: 0, y: 80, w: s.w, h: s.h - 160};
    const w = bounds.w, h = bounds.h, cx = bounds.x + w / 2, cy0 = bounds.y + h / 2;
    const yaw = s.yaw ?? .28, pitch = s.pitch ?? 1.22, zoom = s.deepZoom ?? 1;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const scale = Math.min(w, h) * .39 * zoom;
    s.deepHits = []; s.deepLabels = [];
    if (Number.isInteger(s.deepSelection) && sys.planets[s.deepSelection]) {
      const p = sys.planets[s.deepSelection], radius = Math.min(w, h) * .34 * clamp(zoom,.55,4);
      const plate = planetPlate(name, p, 1024, yaw, pitch - 1.22);
      ctx.drawImage(plate, cx - radius, cy0 - radius, radius * 2, radius * 2);
      label(ctx, w<560?`${name} ${p.key}`:`${name} ${p.key} · ${p.type}`, cx, cy0 + radius + 20, '#ffd39b', '600 14px system-ui', 'center');
      label(ctx, `${plate.aiTexture ? 'AI 艺术纹理' : '艺术家构想'} · 地表与大气未被直接成像`, cx, bounds.y + h - 6, '#9fb8c5', '12px system-ui', 'center');
      return;
    }
    const project = (x, y, z) => {
      const rx = x * cy - z * sy, rz = x * sy + z * cy, ry = y * cp - rz * sp;
      return {x: cx + rx * scale, y: cy0 - ry * scale, scale};
    };
    const orbitOf = p => p.au ?? p.display?.au;
    const orbits = sys.planets.map(orbitOf).filter(a => Number.isFinite(a) && a > 0);
    const pMin = Math.min(...orbits), pMax = Math.max(...orbits) * 1.25;
    const rr = a => .22 + .74 * Math.log1p(a / pMin) / Math.log1p(pMax / pMin);
    const hzPlanets=sys.planets.filter(p=>p.hz&&Number.isFinite(p.au));
    const band=sys.hzBand||(hzPlanets.length?[Math.min(...hzPlanets.map(p=>p.au))*.92,Math.max(...hzPlanets.map(p=>p.au))*1.08]:null);
    const hz = band && band[0] <= pMax && band[1] >= pMin ? band : null;
    const hzIn = hz ? rr(Math.max(pMin * .3, hz[0])) : 0, hzOut = hz ? rr(Math.min(pMax, hz[1])) : 0;
    if (hz) {
      ctx.save(); ctx.fillStyle = 'rgba(74,155,121,.11)';
      for (let i = 0; i < 96; i++) {
        const a0 = i / 96 * TAU, a1 = (i + 1) / 96 * TAU;
        const q = [project(Math.cos(a0) * hzIn, 0, Math.sin(a0) * hzIn), project(Math.cos(a1) * hzIn, 0, Math.sin(a1) * hzIn),
          project(Math.cos(a1) * hzOut, 0, Math.sin(a1) * hzOut), project(Math.cos(a0) * hzOut, 0, Math.sin(a0) * hzOut)];
        ctx.beginPath(); q.forEach((p, k) => k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
    ctx.save(); ctx.strokeStyle = 'rgba(150,192,204,.24)'; ctx.lineWidth = 1; ctx.setLineDash([3, 7]);
    for (const p of sys.planets) {
      if(!Number.isFinite(orbitOf(p)))continue;
      const r = rr(orbitOf(p)); ctx.beginPath();
      for (let i = 0; i <= 96; i++) {
        const a = i / 96 * TAU, q = project(Math.cos(a) * r, 0, Math.sin(a) * r);
        i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y);
      }
      ctx.stroke();
    }
    ctx.restore();
    const core = project(0, 0, 0), starR = Math.max(22, Math.min(w, h) * .045);
    const glow = ctx.createRadialGradient(core.x, core.y, 0, core.x, core.y, starR * 4.4);
    const starRgb = colorRgb(sys.star.color || '#ffe0a3'), starTint = alpha => `rgba(${starRgb.join(',')},${alpha})`;
    glow.addColorStop(0, starTint(.94)); glow.addColorStop(.15, starTint(.55));
    glow.addColorStop(.5, starTint(.17)); glow.addColorStop(1, starTint(0));
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(core.x, core.y, starR * 4.4, 0, TAU); ctx.fill();
    // Isolated solid rendering composites source-over; it must not erase orbits.
    window.Universe3D?.drawFocused(ctx, {...s, deepZoom: 1},
      {name, kind: 'star', color: sys.star.color, spectral: sys.star.spectral},
      {x: core.x - starR, y: core.y - starR, w: starR * 2, h: starR * 2, padding: 0}, t);
    // Prominences.
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (const [az, w0, h0] of [[-.55, .11, .20], [2.75, .13, .17], [1.65, .07, .10]]) {
      ctx.save(); ctx.translate(core.x, core.y); ctx.rotate(az);
      for (let j = 0; j < 3; j++) {
        ctx.strokeStyle = j === 1 ? 'rgba(255,205,160,.42)' : 'rgba(230,94,62,.20)'; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(starR * .94, -starR * w0 * .5 + j * 1.3);
        ctx.bezierCurveTo(starR * (1 + h0 * 1.5), -starR * w0, starR * (1 + h0 * 1.1), starR * w0, starR * .96, starR * w0 * .9); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
    label(ctx, `${sys.star.name || name} · ${sys.star.spectral || '恒星'} · ${sys.distanceLy || ''} 光年`, core.x - 108, core.y + starR + 24, 'rgba(255,196,150,.92)', '12px system-ui');
    const occupied = [];
    let aiPlanets = 0;
    for (const [pi, p] of sys.planets.entries()) {
      if(!Number.isFinite(orbitOf(p)))continue;
      const r = rr(orbitOf(p)), a = (p.phase ?? pi * .9) + t * .30 / Math.sqrt(Math.max(1, p.days || p.proposed?.days || 30));
      const q = project(Math.cos(a) * r, 0, Math.sin(a) * r);
      const pr = clamp(9 + 7 * Math.log2((p.radiusEarth || 1) + .2), 9, 24) * Math.min(1.35, zoom);
      if (p.hz) { ctx.save(); ctx.strokeStyle = 'rgba(137,220,190,.42)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(q.x, q.y, pr + 2, 0, TAU); ctx.stroke(); ctx.restore(); }
      const plate = planetPlate(name, p);
      if (plate.aiTexture) aiPlanets++;
      ctx.drawImage(plate, q.x - pr, q.y - pr, pr * 2, pr * 2);
      s.deepHits.push({x0: q.x - Math.max(pr, 16), y0: q.y - Math.max(pr, 16), x1: q.x + Math.max(pr, 16), y1: q.y + Math.max(pr, 16), planetIndex: pi});
      const side = q.x >= core.x ? 1 : -1, lx = q.x + side * (pr + 18);
      let ly = q.y - 2;
      while (occupied.some(o => Math.abs(o.y - ly) < 18 && Math.abs(o.x - lx) < 100)) ly += 19;
      ly = clamp(ly, bounds.y + 16, bounds.y + h - 38);
      const text = p.key + (p.hz ? ' · 宜居带' : '') + (p.status && p.status !== 'confirmed' ? ' · 候选' : '');
      ctx.font = '600 12px system-ui';
      const tw = ctx.measureText(text).width;
      const tx = clamp(lx, bounds.x + (side < 0 ? tw : 8), bounds.x + w - (side > 0 ? tw + 8 : 8));
      occupied.push({x: tx, y: ly});
      line(ctx, q.x + side * (pr + 2), q.y, tx - side * 3, ly, 'rgba(160,190,202,.32)', 1);
      label(ctx, text, tx, ly, p.hz ? '#b7e9c7' : '#cfdee4', '600 12px system-ui', side > 0 ? 'left' : 'right');
      s.deepLabels.push({x: side < 0 ? tx - tw : tx, y: ly - 7, w: tw, h: 14, text});
    }
    if (hz) label(ctx, '宜居带', project(Math.cos(-1.0) * hzOut, 0, Math.sin(-1.0) * hzOut).x + 10, project(Math.cos(-1.0) * hzOut, 0, Math.sin(-1.0) * hzOut).y - 10, 'rgba(155,224,181,.88)', '12px system-ui');
    const artLabel = aiPlanets ? `${aiPlanets} 颗使用 AI 艺术纹理 · 非地表观测` : '艺术家构想';
    label(ctx, w<560?`${sys.planets.length} 颗行星 · 距离/尺寸压缩 · ${artLabel}`:`${sys.planets.length} 颗行星 · 轨道距离压缩 · 未测半径用示意尺寸 · ${artLabel}`, cx, bounds.y + h - 8, '#9fb8c5', '12px system-ui', 'center');
  }
  function info(s) {
    const name = window.Cosmos?.route?.[s.body]?.name, sys = window.DeepData?.systems?.[name];
    return {target: name, planetCount: sys?.planets.length || 0, selected: s.deepSelection ?? null, cacheSize: plates.size, cachePixels:[...plates.values()].reduce((n,c)=>n+c.width*c.height,0), textureCacheSize:textures.size};
  }
  function drawObject(ctx,s){
    const record=s.deepObject,b=s.deepBounds||{x:0,y:80,w:s.w,h:s.h-160};
    const p={key:record.name,artKey:record.artKey||record.name,style:record.style||'desert',palette:record.palette||['#303840','#64717e','#a5b0b5','#e3e8e7']};
    const radius=Math.min(b.w,b.h)*.33*(s.deepZoom||1);
    const plate=planetPlate(record.name,p,1024,s.yaw,(s.pitch??1.1)-1.1);
    ctx.drawImage(plate,b.x+b.w/2-radius,b.y+b.h/2-radius,radius*2,radius*2);
    label(ctx,record.name,b.x+b.w/2,b.y+b.h-22,'#d7e4e9','600 14px system-ui','center');
    label(ctx,`${plate.aiTexture?'AI 艺术纹理':'艺术家构想'} · 地表与大气未被直接成像`,b.x+b.w/2,b.y+b.h-6,'#9fb8c5','12px system-ui','center');
  }
  window.DeepSystem = {has, draw, info, drawObject};
})();
