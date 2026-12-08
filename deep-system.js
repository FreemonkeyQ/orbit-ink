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
  function mixColor(a, b, t) { const ca = colorRgb(a), cb = colorRgb(b); return `rgb(${Math.round(lerp(ca[0], cb[0], t))},${Math.round(lerp(ca[1], cb[1], t))},${Math.round(lerp(ca[2], cb[2], t))})`; }
  const textures = new Map(), plates = new Map();
  function cachePlate(key,canvas){
    const limit=window.innerWidth<760?4*1024*1024:8*1024*1024;
    let pixels=[...plates.values()].reduce((n,c)=>n+c.width*c.height,0);
    while(plates.size&&(plates.size>=24||pixels+canvas.width*canvas.height>limit)){
      const first=plates.keys().next().value,old=plates.get(first);pixels-=old.width*old.height;plates.delete(first);
    }
    plates.set(key,canvas);return canvas;
  }
  function planetTexture(sysName, p) {
    const key = sysName + '/' + p.key + ':tex';
    if (textures.has(key)) return textures.get(key);
    const W = 512, H = 256, c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d'), img = g.createImageData(W, H), data = img.data;
    let seed=2166136261;
    for(const c of sysName+'/'+p.key)seed=Math.imul(seed^c.charCodeAt(0),16777619);
    seed=seed>>>0;
    for (let y = 0; y < H; y++) {
      const lat = (y + .5) / H * Math.PI - Math.PI / 2;
      for (let x = 0; x < W; x++) {
        const lon = (x + .5) / W * TAU;
        const n = fbm(lon * 3.2, lat * 4.8, seed);
        const n2 = fbm(lon * 12 + n * 2, lat * 14 + n, seed + 23);
        const n3 = noise2(lon * 47, lat * 49, seed + 41);
        let col;
        if (p.style === 'lava') {
          const crack = Math.abs(n2 - .48); col = crack < .035 ? p.palette[2] : (n3 > .72 ? p.palette[3] : (n > .50 ? p.palette[1] : p.palette[0]));
          if (crack < .035 && n3 > .5) col = p.palette[3];
        } else if (p.style === 'desert') {
          col = n2 < .30 ? p.palette[0] : n2 < .62 ? p.palette[1] : n2 < .84 ? p.palette[2] : p.palette[3];
          if (n3 < .12) col = p.palette[0];
        } else if (p.style === 'ice') {
          col = n2 < .26 ? p.palette[0] : n2 < .55 ? p.palette[1] : n2 < .81 ? p.palette[2] : p.palette[3];
          if (Math.abs(lat) > 1.12) col = p.palette[3];
        } else if (p.style === 'gas') {
          const band = Math.sin(lat * 13 + n * 2.5) + .35 * Math.sin(lat * 31 + n2);
          col = band > .55 ? p.palette[3] : band > .1 ? p.palette[2] : band > -.45 ? p.palette[1] : p.palette[0];
          if (n3 > .82) col = p.palette[3];
        } else {
          const land = smooth(clamp((n2 - .43) * 5, 0, 1));
          const cloud = smooth(clamp((n3 - .62) * 6, 0, 1));
          col = land > .5 ? p.palette[2] : p.palette[1];
          col = mixColor(col, p.palette[3], cloud * .55);
          if (Math.abs(lat) > 1.15) col = mixColor(col, p.palette[3], .7);
          if (p.style === 'ocean' && land < .2) col = mixColor(p.palette[0], p.palette[1], n3);
        }
        const [r, gg, b] = colorRgb(col), i = (y * W + x) * 4;
        data[i] = r; data[i + 1] = gg; data[i + 2] = b; data[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    if(textures.size>=8)textures.delete(textures.keys().next().value);
    textures.set(key, c); return c;
  }
  function planetPlate(sysName, p, size = 256, phase = 0, latitude = 0) {
    phase=Math.round(phase/.08)*.08;latitude=Math.round(latitude/.08)*.08;
    const key = sysName + '/' + p.key + ':' + p.style + ':' + size + ':' + phase + ':' + latitude;
    if (plates.has(key)) return plates.get(key);
    const tex = planetTexture(sysName, p), s = size, c = document.createElement('canvas');
    c.width = c.height = s;
    const g = c.getContext('2d'), out = g.createImageData(s, s), data = out.data;
    const tg = tex.getContext('2d'), src = tg.getImageData(0, 0, tex.width, tex.height).data;
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const nx = (x + .5) / s * 2 - 1, ny = (y + .5) / s * 2 - 1, d = nx * nx + ny * ny;
      if (d >= 1) continue;
      const nz = Math.sqrt(1 - d), ry=ny*Math.cos(latitude)+nz*Math.sin(latitude),rz=-ny*Math.sin(latitude)+nz*Math.cos(latitude);
      const lon = Math.atan2(rz, nx)+phase, lat = Math.asin(clamp(ry, -1, 1));
      const u = (((lon / TAU + .5) % 1 + 1) % 1) * (tex.width - 1), v = (.5 - lat / Math.PI) * (tex.height - 1);
      const si = (Math.floor(v) * tex.width + Math.floor(u)) * 4;
      const light = .22 + .90 * Math.max(0, nx * -.58 + ny * -.55 + nz * .60), idx = (y * s + x) * 4;
      data[idx] = src[si] * light; data[idx + 1] = src[si + 1] * light; data[idx + 2] = src[si + 2] * light;
      data[idx + 3] = 255 * clamp((1 - Math.sqrt(d)) * s * .48 + .50, 0, 1);
    }
    g.putImageData(out, 0, 0);
    return cachePlate(key,c);
  }
  function starPlate(sys) {
    const key = 'star/' + sys.star.name;
    if (plates.has(key)) return plates.get(key);
    const size = 384, c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d'), out = g.createImageData(size, size), data = out.data;
    const rgb = colorRgb(sys.star.color || '#e97854');
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const nx = (x + .5) / size * 2 - 1, ny = (y + .5) / size * 2 - 1, d = nx * nx + ny * ny;
      if (d >= 1) continue;
      const nz = Math.sqrt(1 - d), lon = Math.atan2(nz, nx), lat = Math.asin(clamp(ny, -1, 1));
      const gran = fbm(lon * 8 + 2, lat * 8, 4411) * .55 + noise2(lon * 31, lat * 31, 4423) * .28 + noise2(lon * 93, lat * 93, 4427) * .17;
      const spot = fbm(lon * 3.1 + 1, lat * 4.2, 4431), limb = .58 + .42 * Math.pow(nz, .34);
      const hot = gran > .62 ? (gran - .62) * 2.4 : 0, dark = spot < .30 ? (.30 - spot) * 2.4 : 0;
      const idx = (y * size + x) * 4;
      data[idx] = clamp((rgb[0] * (.64 + gran * .50 + hot * .28)) * limb * (1 - dark * .42), 0, 255);
      data[idx + 1] = clamp((rgb[1] * (.55 + gran * .55 + hot * .30)) * limb * (1 - dark * .46), 0, 255);
      data[idx + 2] = clamp((rgb[2] * (.45 + gran * .55 + hot * .34)) * limb * (1 - dark * .40), 0, 255);
      data[idx + 3] = 255 * clamp((1 - Math.sqrt(d)) * size * .5 + .5, 0, 1);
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
      ctx.drawImage(planetPlate(name, p, 1024,s.yaw,s.pitch-1.22), cx - radius, cy0 - radius, radius * 2, radius * 2);
      label(ctx, w<560?`${name} ${p.key}`:`${name} ${p.key} · ${p.type}`, cx, cy0 + radius + 20, '#ffd39b', '600 14px system-ui', 'center');
      label(ctx, '艺术家构想 · 地表与大气未被直接成像', cx, bounds.y + h - 6, '#9fb8c5', '12px system-ui', 'center');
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
    glow.addColorStop(0, 'rgba(255,214,178,.94)'); glow.addColorStop(.15, 'rgba(244,126,84,.55)');
    glow.addColorStop(.5, 'rgba(191,48,38,.17)'); glow.addColorStop(1, 'rgba(82,10,16,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(core.x, core.y, starR * 4.4, 0, TAU); ctx.fill();
    ctx.drawImage(starPlate(sys), core.x - starR, core.y - starR, starR * 2, starR * 2);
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
    for (const [pi, p] of sys.planets.entries()) {
      if(!Number.isFinite(orbitOf(p)))continue;
      const r = rr(orbitOf(p)), a = (p.phase ?? pi * .9) + t * .30 / Math.sqrt(Math.max(1, p.days || p.proposed?.days || 30));
      const q = project(Math.cos(a) * r, 0, Math.sin(a) * r);
      const pr = clamp(9 + 7 * Math.log2((p.radiusEarth || 1) + .2), 9, 24) * Math.min(1.35, zoom);
      if (p.hz) { ctx.save(); ctx.strokeStyle = 'rgba(137,220,190,.42)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(q.x, q.y, pr + 2, 0, TAU); ctx.stroke(); ctx.restore(); }
      ctx.drawImage(planetPlate(name, p), q.x - pr, q.y - pr, pr * 2, pr * 2);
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
    label(ctx, w<560?`${sys.planets.length} 颗行星 · 距离/尺寸压缩 · 艺术家构想`:`${sys.planets.length} 颗行星 · 轨道距离压缩 · 未测半径用示意尺寸 · 艺术家构想`, cx, bounds.y + h - 8, '#9fb8c5', '12px system-ui', 'center');
  }
  function info(s) {
    const name = window.Cosmos?.route?.[s.body]?.name, sys = window.DeepData?.systems?.[name];
    return {target: name, planetCount: sys?.planets.length || 0, selected: s.deepSelection ?? null, cacheSize: plates.size, cachePixels:[...plates.values()].reduce((n,c)=>n+c.width*c.height,0), textureCacheSize:textures.size};
  }
  function drawObject(ctx,s){
    const record=s.deepObject,b=s.deepBounds||{x:0,y:80,w:s.w,h:s.h-160};
    const p={key:record.name,style:record.style||'desert',palette:record.palette||['#303840','#64717e','#a5b0b5','#e3e8e7']};
    const radius=Math.min(b.w,b.h)*.33*(s.deepZoom||1);
    ctx.drawImage(planetPlate(record.name,p,1024,s.yaw,s.pitch-1.1),b.x+b.w/2-radius,b.y+b.h/2-radius,radius*2,radius*2);
    label(ctx,record.name,b.x+b.w/2,b.y+b.h-22,'#d7e4e9','600 14px system-ui','center');
  }
  window.DeepSystem = {has, draw, info, drawObject};
})();
