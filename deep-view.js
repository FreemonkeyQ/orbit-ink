// Canvas-only volumetric schematics; observed images are separate, unrotated plates.
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const finite = (v, fallback) => Number.isFinite(v) ? v : fallback;
  const models = new Map(); // Shared six-entry LRU, including compact models.
  const EMPTY = Object.freeze({});
  const deepKinds = new Set(['star', 'nebula', 'cluster', 'galaxy', 'quasar', 'blackhole', 'neutronstar', 'region']);
  const modelKinds = new Set(['milkyway', 'spiral', 'barred', 'elliptical', 'irregular', 'interacting', 'ring', 'cluster', 'nebula', 'star', 'blackhole', 'pulsar', 'region']);
  const titles = {solid: '实体天体', milkyway: '银河棒旋结构', spiral: '旋涡星系', barred: '棒旋星系', elliptical: '椭球星系', irregular: '不规则星系', interacting: '相互作用星系', ring: '环形星系', cluster: '星团 / 星系群', nebula: '星云', star: '恒星', blackhole: '黑洞', pulsar: '中子星', region: '空间区域'};
  const status = '结构重建 · 位置/尺寸压缩 · 并非实测三维全图';
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const mobileMedia = window.matchMedia?.('(pointer: coarse)');
  function hash(name) {
    let h = 2166136261;
    for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 16777619);
    return h >>> 0;
  }
  function random(seed) {
    let n = seed >>> 0;
    return () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; };
  }
  const route = () => window.Cosmos?.route || [];
  const recordFor = name => route().find(r => r.name === name);
  const targetFor = s => s.deepObject || route()[s.body];
  function solar(r) {
    if (r && window.CelestialVolume?.get?.(r.artKey || r.name)) return false;
    return !r || r.name === '太阳' || r.region === '太阳系' || r.kind === 'probe' || !deepKinds.has(r.kind);
  }
  function has(name) {
    if (window.CelestialVolume?.get?.(name)) return true;
    const r = recordFor(name);
    if (r) {
      if (solar(r)) return false;
      const cutoff = route().findIndex(v => v.name === '奥尔特云');
      return cutoff < 0 || route().indexOf(r) > cutoff;
    }
    return !!window.DeepData?.structures?.[name] || !!window.DeepData?.compact?.[name];
  }
  function structure(r) { return r?.structure || window.DeepData?.structures?.[r?.name] || EMPTY; }
  function derive(r, d) {
    if (['planet', 'moon', 'dwarf', 'asteroid', 'probe'].includes(r.kind)) return 'solid';
    if (modelKinds.has(d.model)) return d.model;
    const text = `${r.name} ${r.shape || ''} ${r.fact || ''}`;
    if (r.kind === 'neutronstar') return 'pulsar';
    if (r.kind === 'blackhole' || r.kind === 'quasar') return 'blackhole';
    if (r.kind !== 'galaxy') return deepKinds.has(r.kind) ? r.kind : 'region';
    if (/银河系/.test(r.name)) return 'milkyway';
    if (/interact|碰撞|相互作用|触须/i.test(text)) return 'interacting';
    if (/ellipt|椭圆|椭球/i.test(text)) return 'elliptical';
    if (/irregular|不规则/i.test(text)) return 'irregular';
    if (/barred|棒旋/i.test(text)) return 'barred';
    if (/ring|环形|车轮/i.test(text)) return 'ring';
    return /spiral|旋涡|螺旋/i.test(text) ? 'spiral' : 'elliptical';
  }
  function kind(name) {
    const r = recordFor(name) || {name, kind: window.DeepData?.compact?.[name]?.kind || 'region'};
    return titles[derive(r, structure(r))];
  }
  function defaults(r, type) {
    const named = (name, kind, relative, extra = {}) => ({name, kind, relative, fact: '代表成员；位置与尺寸经示意压缩。', ...extra});
    if (type === 'milkyway') return [named('大麦哲伦云', 'galaxy', [-1.03, .16, .18], {shape: 'irregular'}), named('小麦哲伦云', 'galaxy', [-.94, .4, .58], {shape: 'irregular'}), named('人马座矮椭球', 'galaxy', [.65, .2, .6], {shape: 'elliptical'}), named('大犬座矮星系', 'galaxy', [-.25, .06, -.98], {shape: 'elliptical', fact: '候选矮星系，其性质仍有争议；示意位置。'})];
    if (r.name === 'Gaia BH1') return [named('Gaia BH1 伴星', 'star', [.72, .08, .12], {fact: '类太阳伴星；与休眠黑洞以约 186 天周期互绕。'})];
    if (r.name === '天鹅座 X-1') return [named('HDE 226868', 'star', [.85, .06, -.1], {fact: '天鹅座 X-1 的蓝超巨星伴星。'})];
    if (r.name === '天狼星') return [named('天狼星 B', 'star', [.8, .2, .12], {fact: '白矮星伴星；分离尺度为示意。'})];
    if (r.name === '南门二') return [named('南门二 B', 'star', [.75, .12, -.1]), named('比邻星', 'star', [-.95, .3, .5])];
    if (type === 'cluster' || type === 'region') {
      if (/昴星团/.test(r.name)) return ['昴宿六', '昴宿七', '昴宿一', '昴宿二', '昴宿三', '昴宿四', '昴宿五'].map((name, i) => named(name, 'star', [Math.cos(i * 2.4) * (.28 + i * .07), Math.sin(i * 1.9) * .4, Math.sin(i * 2.4) * .65]));
      let names;
      if (/M81/.test(r.name)) names = ['M81', 'M82', 'NGC 3077'];
      else if (/室女/.test(r.name)) names = ['M87', 'M86', 'M49', 'M84', 'M60'];
      else if (/半人马/.test(r.name)) names = ['半人马座 A', 'M83', 'NGC 4945'];
      else if (/本星系群/.test(r.name)) names = ['银河系', '仙女座星系', '三角座星系'];
      if (names) return names.map((name, i) => named(name, 'galaxy', [Math.cos(i * 2.4) * .68, Math.sin(i * 1.7) * .45, Math.sin(i * 2.4) * .68], {shape: /M8[467]|M49|M60|半人马/.test(name) ? 'elliptical' : 'spiral'}));
    }
    return [];
  }
  function membersFor(r, d, type) {
    const list = d.members?.length ? d.members : d.satellites?.length ? d.satellites : defaults(r, type);
    const fixed = defaults(r, type);
    return list.map((v, i) => {
      const fallback = fixed.find(f => f.name === v.name);
      const linked = recordFor(v.routeName || v.name);
      const a = i * 2.399, radius = .55 + (hash(v.name) % 40) / 80;
      const central = type === 'nebula' && (v.kind === 'blackhole' || v.kind === 'neutronstar' || /白矮|中心|central/i.test(`${v.name} ${v.fact || ''}`));
      const relative = v.relative || fallback?.relative || (central ? [0, 0, 0] : [Math.cos(a) * radius, Math.sin(a * 1.7) * .42, Math.sin(a) * radius]);
      return {...fallback, ...linked, ...v, kind: v.kind || linked?.kind || fallback?.kind || (d.satellites ? 'galaxy' : 'star'), relative: relative.map(n => finite(n, 0)), routeName: v.routeName || linked?.name, sources: v.sources || linked?.sources || [], fact: v.fact || linked?.fact || fallback?.fact || '代表成员，空间关系为示意。'};
    });
  }
  function galaxyGroup(r, members) {
    return members.some(v => v.kind === 'galaxy') || /星系群|星系团|超星系|本星系群/.test(`${r.name} ${r.fact || ''}`);
  }
  // Samples are genuine XYZ volumes. All member morphology shares the camera,
  // rather than reusing a flat satellite bitmap at arbitrary screen angles.
  function build(r, d, type, budget) {
    const rand = random(hash(r.name)), gauss = () => Math.sqrt(-2 * Math.log(Math.max(rand(), 1e-9))) * Math.cos(TAU * rand());
    const points = [], members = membersFor(r, d, type);
    const shape = d.shape || r.shape || 'cloud';
    const group = (type === 'cluster' || type === 'region') && galaxyGroup(r, members);
    const dormant = r.name === 'Gaia BH1' || d.dormant === true || d.accretion === false;
    const jets = !dormant && (d.jets === true || /^(3C 273|天鹅座 X-1|Cygnus X-1)$/.test(r.name));
    const accretion = !dormant && (jets || r.kind === 'quasar' || d.accretion === true || /吸积|accret/i.test(`${r.fact || ''} ${d.note || ''}`));
    function add(x, y, z, c, size = 1, alpha = .65, beam = false, dust = false, halo = false) { points.push({x, y, z, c, s: size, a: alpha, beam, dust, halo}); }
    function sphere(radius = 1) {
      const y = rand() * 2 - 1, a = rand() * TAU, rr = radius * Math.cbrt(rand()), q = Math.sqrt(1 - y * y) * rr;
      return [Math.cos(a) * q, y * rr, Math.sin(a) * q];
    }
    function sample(mode, i, localShape = shape) {
      let x, y, z, c = '#c5deff', size = .65 + rand() ** 3 * 1.6, alpha = .35 + rand() * .5, dust = false, halo = false;
      const a = rand() * TAU, g = gauss;
      if (['milkyway', 'spiral', 'barred', 'interacting'].includes(mode)) {
        const bulge = rand() < .18, bar = !bulge && (mode === 'barred' || mode === 'milkyway') && rand() < .16;
        if (bulge) { [x, y, z] = sphere(.22); y *= .85; c = '#ffe2ad'; halo = true; }
        else if (bar) {
          const angle = finite(d.barAngle, .72), bx = g() * .25, bz = g() * .05;
          x = bx * Math.cos(angle) - bz * Math.sin(angle); z = bx * Math.sin(angle) + bz * Math.cos(angle); y = g() * .055; c = '#ffddb2'; halo = rand() < .35;
        } else {
          const rr = .1 + rand() ** .6 * .9, arm = i % (mode === 'spiral' ? 2 : 4);
          const angle = arm * TAU / (mode === 'spiral' ? 2 : 4) + rr * 5 + g() * .14;
          x = Math.cos(angle) * rr; z = Math.sin(angle) * rr;
          y = g() * (.025 + .025 * (1 - rr)) + .12 * rr ** 2 * Math.sin(angle * 2 + rr * 3);
          c = rand() < .045 ? '#ff99bf' : '#aacdff';
          dust = rand() < .10; halo = !dust && rand() < .055;
          if (rand() < .055) { [x, y, z] = sphere(1.02); alpha = .25; halo = true; }
        }
        if (mode === 'interacting') {
          const side = i % 2 ? 1 : -1, ny = y * .7 - z * side * .55;
          z = y * side * .55 + z * .7; y = ny + side * .13; x = x * .55 + side * .48; z *= .6;
          if (rand() < .22) { const tail = rand(); x = side * (.45 + tail * .8); z = side * (.25 + Math.sin(tail * 3) * .55); y = side * tail * .38 + g() * .045; }
        }
      } else if (mode === 'elliptical') {
        [x, y, z] = sphere(rand() < .6 ? .45 : 1); x *= 1.05; y *= .66; z *= .8; c = '#ffe2b4'; halo = rand() < .03;
      } else if (mode === 'ring') {
        const rr = .78 + g() * .07; x = Math.cos(a) * rr; z = Math.sin(a) * rr; y = g() * .08;
        if (rand() < .1) { [x, y, z] = sphere(.16); c = '#ffe2b4'; halo = true; }
        else halo = rand() < .02;
      } else if (mode === 'nebula') {
        c = i % 3 ? '#de91b0' : '#78d8d6'; alpha = .12 + rand() * .28; size = 1.3 + rand() * 3;
        dust = rand() < .09;
        if (/ring|helix|catseye/.test(localShape)) {
          const rr = (localShape === 'catseye' ? .36 + (i % 3) * .19 : .66) + g() * .07;
          x = Math.cos(a) * rr; z = Math.sin(a) * rr * .85; y = g() * (localShape === 'helix' ? .2 : .13);
          c = rand() < .5 ? '#6fdccf' : '#e895a2';
        } else if (localShape === 'butterfly') {
          const distance = rand() ** .7, rr = Math.sin(distance * Math.PI) * .42 + .02;
          x = (i % 2 ? 1 : -1) * distance; y = Math.cos(a) * rr; z = Math.sin(a) * rr; c = '#d7a0e1';
        } else if (localShape === 'pillars') {
          const pillar = i % 3, height = rand(), rr = .065 + .06 * (1 - height);
          x = (pillar - 1) * .38 + Math.cos(a) * rr + .09 * Math.sin(height * 5 + pillar);
          y = height * (1.35 - pillar * .18) - .65; z = Math.sin(a) * rr + pillar * .14; c = height > .8 ? '#f7d2a0' : '#967a9e';
        } else if (localShape === 'horsehead') {
          // Extruded neck, head/muzzle and ears, against the emitting IC 434 cloud.
          const part = rand();
          if (part < .24) { x = g() * .7; y = g() * .65; z = -.35 + g() * .06; c = '#e78198'; alpha = .13; }
          else {
            const h = rand();
            if (part < .68) { x = -.12 + h * .17 + g() * .1; y = h * .95 - .65; }
            else if (part < .94) { x = -.12 + rand() * .47; y = .33 + g() * .11 - x * .3; }
            else { x = -.1 + g() * .035; y = .43 + rand() * .22; }
            z = g() * .12; c = '#5f596c'; alpha = .8; dust = true;
          }
        } else {
          const lobe = i % 5, angle = lobe * 2.4;
          x = Math.cos(angle) * .48 + g() * .27; y = Math.sin(angle * 1.4) * .35 + g() * .22; z = Math.sin(angle) * .4 + g() * .25;
          if (localShape === 'crab') { const rr = .65 + g() * .06; [x, y, z] = sphere(1); const length = Math.hypot(x, y, z) || 1; x *= rr / length; y *= rr / length; z *= rr / length; c = '#eeb283'; }
        }
      } else if (mode === 'star' || mode === 'pulsar') {
        [x, y, z] = sphere(mode === 'pulsar' ? .13 : .43);
        const length = Math.hypot(x, y, z) || 1, radius = mode === 'pulsar' ? .13 : .43;
        x *= radius / length; y *= radius / length; z *= radius / length;
        c = mode === 'pulsar' ? '#b9e9ff' : r.color || '#ffd5a1'; size = 1.1 + rand() * 1.8; halo = true;
      } else {
        const open = /open|疏散|昴星/.test(`${localShape} ${r.name} ${r.fact || ''}`);
        [x, y, z] = sphere(open ? 1 : rand() < .55 ? .45 : 1);
        if (mode === 'irregular') { x = x * .42 + Math.cos(i % 5 * 2.4) * .5; y *= .45; z = z * .5 + Math.sin(i % 5 * 2.4) * .4; }
        c = mode === 'cluster' && !open && rand() < .4 ? '#ffdfa9' : '#badbff';
        if (mode === 'cluster') { const tone = rand(); c = tone < .22 ? '#fff1d0' : tone < .52 ? '#cfe2ff' : tone < .72 ? '#ffd9a0' : '#a9c6ff'; halo = rand() < .12; }
        if (mode === 'region') alpha = .2;
      }
      return {x, y, z, c, s: size, a: alpha, beam: false, dust, halo};
    }
    const memberReserve = Math.min(Math.floor(budget * .48), members.length * (group ? 180 : 100));
    const mainCount = Math.max(0, budget - memberReserve);
    if (type === 'blackhole') {
      if (accretion) for (let i = 0; i < Math.floor(mainCount * .85); i++) {
        const rr = .25 + rand() ** .6 * .55, a = rand() * TAU;
        add(Math.cos(a) * rr, gauss() * .025, Math.sin(a) * rr, i % 3 ? '#ffb678' : '#b6d5ff', .7 + rand() * 1.7);
      }
      if (jets) for (let i = 0; i < Math.floor(mainCount * .15); i++) {
        const distance = rand(), side = i % 2 ? 1 : -1;
        add(gauss() * distance * .055, side * (.23 + distance), gauss() * distance * .055, '#a3d7ff', .9, .4);
      }
    } else if (type === 'pulsar') {
      for (let i = 0; i < Math.floor(mainCount * .55); i++) points.push(sample(type, i));
      for (let i = 0; i < Math.floor(mainCount * .45); i++) {
        const distance = .16 + rand() * .98, side = i % 2 ? 1 : -1;
        add(gauss() * .04 * distance, side * distance, gauss() * .04 * distance, '#89cfff', 1.2, .34, true);
      }
    } else if (group) {
      // Unnamed background galaxies are explicit representative samples, not fake catalogue entries.
      for (let j = 0; j < 24; j++) {
        const center = sphere(1), angle = rand() * TAU;
        for (let i = 0; i < Math.floor(mainCount / 24); i++) {
          const p = sample(j % 3 ? 'elliptical' : 'spiral', i), size = .04 + (j % 4) * .015;
          add(center[0] + p.x * size, center[1] + (p.y * Math.cos(angle) - p.z * Math.sin(angle)) * size, center[2] + (p.y * Math.sin(angle) + p.z * Math.cos(angle)) * size, p.c, p.s, p.a);
        }
      }
    } else for (let i = 0; i < mainCount; i++) points.push(sample(type, i));
    const perMember = members.length ? Math.floor(memberReserve / members.length) : 0;
    for (const member of members) {
      const seed = hash(member.name), angle = (seed % 628) / 100;
      member.size = member.kind === 'galaxy' ? .10 + (seed % 12) / 100 : member.kind === 'cluster' ? .12 : .045 + (seed % 4) / 100;
      const mode = derive(member, member.structure || {});
      if (mode === 'blackhole') continue; // Dark compact marker, not a luminous stellar cloud.
      for (let i = 0; i < perMember; i++) {
        const p = sample(mode, i, member.shape || 'cloud'), size = member.size;
        if (member.color) p.c = member.color;
        add(member.relative[0] + p.x * size, member.relative[1] + (p.y * Math.cos(angle) - p.z * Math.sin(angle)) * size, member.relative[2] + (p.y * Math.sin(angle) + p.z * Math.cos(angle)) * size, p.c, p.s + .3, .75, false, p.dust, p.halo);
      }
    }
    return {name: r.name, type, shape, points, members, data: d, record: r, budget, dormant, accretion, jets, group};
  }
  function boundsFor(s) {
    const w = Math.max(1, finite(s.w, 800)), h = Math.max(1, finite(s.h, 600));
    const b = s.deepBounds || {x: 16, y: 64, w: w - 32, h: h - 160};
    const x = clamp(finite(b.x, 0), 0, w), y = clamp(finite(b.y, 0), 0, h);
    return {x, y, w: clamp(finite(b.w, w), 0, w - x), h: clamp(finite(b.h, h), 0, h - y)};
  }
  function budgetFor(s, b) {
    const mobile = mobileMedia?.matches || finite(s.w, 800) < 700;
    const cap = mobile ? 1800 : 5000;
    return Math.min(cap, Math.max(mobile ? 650 : 1200, Math.floor(b.w * b.h / (mobile ? 180 : 150))));
  }
  function getModel(r, s, b) {
    const d = structure(r), type = derive(r, d), budget = budgetFor(s, b);
    let m = models.get(r.name);
    // References detect replacement by data loaders; a small signature also detects
    // in-place edits to member positions without allocating particle arrays per frame.
    const signature = JSON.stringify([type, d.shape || r.shape, d.barAngle, d.dormant, d.accretion, d.jets, d.members || d.satellites]);
    if (!m || m.signature !== signature || m.budget !== budget || m.record !== r || m.data !== d) {
      m = build(r, d, type, budget); m.signature = signature;
    }
    models.delete(r.name); models.set(r.name, m);
    while (models.size > 6) models.delete(models.keys().next().value);
    return m;
  }
  function camera(s, b, m) {
    const yaw = finite(s.yaw, .35), pitch = finite(s.pitch, 1.1), zoom = clamp(finite(s.deepZoom, 1), .2, 5);
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const usableHeight = Math.max(1, b.h - 108);
    const scale = Math.min(b.w, usableHeight) * .35 * zoom;
    const centerX = b.x + b.w / 2, centerY = b.y + 28 + usableHeight / 2;
    const out = {x: 0, y: 0, depth: 0, size: 1};
    return {yaw, pitch, zoom, scale, centerX, centerY,
      project(x, y, z) {
        const rx = x * cy - z * sy, rz = x * sy + z * cy, ry = y * cp - rz * sp;
        const depth = y * sp + rz * cp;
        const perspective = 3.8 / Math.max(2.2, 3.8 - depth * .3);
        out.x = centerX + rx * scale * perspective; out.y = centerY - ry * scale * perspective;
        out.depth = depth; out.size = perspective; return out;
      },
      description: {mode: 'perspective', yaw, pitch, zoom, scale, bounds: {...b}, volume: m.type}
    };
  }
  const overlap = (a, b) => a.x0 < b.x1 + 4 && a.x1 + 4 > b.x0 && a.y0 < b.y1 + 4 && a.y1 + 4 > b.y0;
  function text(ctx, s, b, content, x, y, color = '#d3e3ee', options = {}) {
    ctx.font = options.bold ? '600 12px system-ui' : '12px system-ui';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    const width = ctx.measureText(content).width + 8, height = 18;
    if (width > b.w - 8) return null;
    const attempts = options.fixed ? 1 : 7;
    for (let i = 0; i < attempts; i++) {
      const px = clamp(x - (options.center ? width / 2 : 0), b.x + 4, b.x + b.w - width - 4);
      const py = clamp(y + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 21, b.y + 4, b.y + b.h - height - 4);
      const box = {x0: px, y0: py, x1: px + width, y1: py + height, text: content};
      if (s.deepLabels.some(v => overlap(box, v))) continue;
      ctx.lineWidth = 3; ctx.strokeStyle = '#05101bee'; ctx.strokeText(content, px + 4, py + 2);
      ctx.fillStyle = color; ctx.fillText(content, px + 4, py + 2);
      s.deepLabels.push(box); return box;
    }
    return null;
  }
  function caption(ctx, s, b, content, y) {
    // Wrap Chinese/Latin captions without shrinking body text below 12px.
    ctx.font = '12px system-ui';
    let part = '', lines = [];
    for (const ch of content) {
      if (part && ctx.measureText(part + ch).width > b.w - 20) { lines.push(part); part = ch; }
      else part += ch;
    }
    if (part) lines.push(part);
    for (const line of lines) { text(ctx, s, b, line, b.x + b.w / 2, y, '#a9c2d0', {center: true, fixed: true}); y += 19; }
    return y;
  }
  function glow(ctx, x, y, radius, color, dark = false) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(1, radius));
    g.addColorStop(0, dark ? '#02050b' : color); g.addColorStop(.45, dark ? '#070b13' : color);
    g.addColorStop(1, dark ? '#070b1300' : 'rgba(120,170,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, Math.max(1, radius), 0, TAU); ctx.fill();
  }
  function starfield(ctx, b) {
    const rand = random(0x9e3779b9);
    ctx.save(); ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 150; i++) {
      const x = b.x + rand() * b.w, y = b.y + rand() * b.h, size = rand() < .92 ? 1 : 1.7;
      ctx.fillStyle = `rgba(184,214,244,${.035 + rand() * .13})`;
      ctx.fillRect(x, y, size, size);
    }
    ctx.restore();
  }
  function drawPoints(ctx, m, cam, b, time) {
    const phase = time * TAU * .25, co = Math.cos(phase), si = Math.sin(phase), tilt = .58;
    const project = p => {
      let x = p.x, y = p.y, z = p.z;
      if (p.beam) {
        // Tilted magnetic axis rotates around the spin axis, not just its opacity.
        const tx = x * Math.cos(tilt) + y * Math.sin(tilt);
        y = -x * Math.sin(tilt) + y * Math.cos(tilt);
        x = tx * co - z * si; z = tx * si + z * co;
      }
      return {q: cam.project(x, y, z), p};
    };
    ctx.globalCompositeOperation = 'source-over';
    for (const p of m.points) {
      if (!p.dust) continue;
      const {q} = project(p);
      if (q.x < b.x || q.y < b.y || q.x > b.x + b.w || q.y > b.y + b.h) continue;
      const size = Math.max(1.8, p.s * cam.scale / 320 * q.size * 2.1);
      ctx.globalAlpha = clamp(p.a * (.55 + q.depth * .15), .08, .42);
      ctx.fillStyle = '#060c15';
      ctx.beginPath(); ctx.arc(q.x, q.y, size / 2, 0, TAU); ctx.fill();
    }
    ctx.globalCompositeOperation = 'lighter';
    for (const p of m.points) {
      if (!p.halo) continue;
      const {q} = project(p);
      if (q.x < b.x || q.y < b.y || q.x > b.x + b.w || q.y > b.y + b.h) continue;
      const size = Math.max(2.2, p.s * cam.scale / 320 * q.size * 2.6);
      ctx.globalAlpha = clamp(p.a * (.32 + q.depth * .10), .06, .38);
      ctx.fillStyle = p.c;
      ctx.beginPath(); ctx.arc(q.x, q.y, size / 2, 0, TAU); ctx.fill();
    }
    for (const p of m.points) {
      if (p.dust) continue;
      const {q} = project(p);
      if (q.x < b.x || q.y < b.y || q.x > b.x + b.w || q.y > b.y + b.h) continue;
      ctx.globalAlpha = clamp(p.a * (.75 + q.depth * .16), .07, .95);
      ctx.fillStyle = p.c;
      const size = Math.max(.65, p.s * cam.scale / 320 * q.size);
      ctx.beginPath(); ctx.arc(q.x, q.y, size / 2, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  function blackHole(ctx, cx, cy, radius, accretion, time) {
    if (!accretion) return;
    const pulse = .94 + .06 * Math.sin(time * 1.15);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-.22); ctx.scale(1, .47);
    const g = ctx.createRadialGradient(0, 0, radius * .82, 0, 0, radius * 1.28);
    g.addColorStop(0, 'rgba(255,247,224,0)'); g.addColorStop(.32, 'rgba(255,227,177,.28)');
    g.addColorStop(.52, 'rgba(255,160,91,.68)'); g.addColorStop(.72, 'rgba(255,107,54,.24)');
    g.addColorStop(1, 'rgba(255,80,40,0)');
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, radius * 1.28, 0, TAU); ctx.arc(0, 0, radius * .84, 0, TAU, true); ctx.fill();
    ctx.strokeStyle = `rgba(255,233,194,${.62 * pulse})`; ctx.lineWidth = Math.max(.7, radius * .035);
    ctx.beginPath(); ctx.arc(0, 0, radius * 1.08, -2.65, -.25); ctx.stroke();
    ctx.restore();
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(255,243,214,.88)'; ctx.lineWidth = Math.max(.75, radius * .028);
    ctx.beginPath(); ctx.arc(cx, cy, radius * .64, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(186,218,255,.30)'; ctx.lineWidth = Math.max(.5, radius * .016);
    ctx.beginPath(); ctx.arc(cx, cy, radius * .72, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  function drawMembers(ctx, s, b, m, cam) {
    for (const member of m.members) {
      const pos = member.relative, q = cam.project(pos[0], pos[1], pos[2]);
      const x = q.x, y = q.y, radius = Math.max(6, member.size * cam.scale * q.size);
      if (x < b.x || y < b.y + 28 || x > b.x + b.w || y > b.y + b.h - 82) continue;
      const compact = member.kind === 'blackhole' || member.kind === 'quasar';
      if (member.kind === 'star' || member.kind === 'neutronstar' || compact) glow(ctx, x, y, Math.max(4, radius * .45), member.color || '#ffe5b8', compact);
      ctx.strokeStyle = '#a4d0e866'; ctx.lineWidth = 1; ctx.setLineDash([2, 4]);
      ctx.beginPath(); ctx.arc(x, y, radius + 3, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      const hit = {x0: Math.max(b.x, x - radius - 5), y0: Math.max(b.y + 28, y - radius - 5), x1: Math.min(b.x + b.w, x + radius + 5), y1: Math.min(b.y + b.h - 82, y + radius + 5), member};
      s.deepHits.push(hit);
      const box = text(ctx, s, {...b, y: b.y + 28, h: Math.max(20, b.h - 110)}, member.name, x + radius + 7, y - 8, '#d9e9f4');
      if (box) { box.member = member; s.deepHits.push({...box, member}); }
    }
  }
  function snapshots(ctx, s, b, m) {
    if (b.w < 560 || b.h < 320) return;
    const size = 72, top = b.y + 33;
    for (let view = 0; view < 2; view++) {
      const left = b.x + 8 + view * (size + 12);
      ctx.fillStyle = '#06111bc0'; ctx.fillRect(left, top, size, size);
      ctx.strokeStyle = '#91bacb44'; ctx.strokeRect(left, top, size, size);
      ctx.globalAlpha = .6;
      const stride = Math.max(1, Math.floor(m.points.length / 240));
      for (let i = 0; i < m.points.length; i += stride) {
        const p = m.points[i], x = left + size / 2 + p.x * 25, y = top + size / 2 - (view ? p.y : p.z) * 25;
        if (x <= left || x >= left + size || y <= top || y >= top + size) continue;
        ctx.fillStyle = p.c; ctx.fillRect(x, y, 1.2, 1.2);
      }
      ctx.globalAlpha = 1;
      text(ctx, s, b, view ? '侧视 · 厚度' : '俯视 · 盘面', left, top + size + 3, '#91b5c8', {fixed: true});
      // Reserve thumbnail rectangles as collision obstacles for member labels.
      s.deepLabels.push({x0: left, y0: top, x1: left + size, y1: top + size, type: 'snapshot'});
    }
  }
  function observationMode(s, r) {
    if (s.observationOverride === 'image' || s.observationOverride === 'structure') return s.observationOverride;
    // When a volume is available, render its observation-registered 3D result;
    // reserve the flat photo plate for objects that have no reconstruction.
    if (window.CelestialVolume?.has?.(r.artKey || r.name)) return 'structure';
    if (window.CelestialMedia?.get?.(r.name)?.kind === 'observation') return 'image';
    if (window.CelestialArt?.get?.(r.artKey || r.name)) return 'structure';
    return 'structure';
  }
  function reconstructed3D(ctx, s, b, r, m, cam) {
    const key = r.artKey || r.name, entry = window.CelestialVolume?.get?.(key);
    if (!entry) return false;
    const scene = {x: b.x, y: b.y + 28, w: b.w, h: Math.max(1, b.h - 110)};
    ctx.save(); ctx.beginPath(); ctx.rect(scene.x, scene.y, scene.w, scene.h); ctx.clip();
    let drawn;
    if (entry.representation === 'volume') drawn = window.CelestialVolume.draw(ctx, s, scene, r);
    else {
      ctx.fillStyle = '#020406'; ctx.fillRect(scene.x, scene.y, scene.w, scene.h);
      drawn = window.Universe3D?.drawFocused?.(ctx, s, r, scene);
      s.solidBackend = drawn || null;
    }
    const ready=entry.representation!=='volume'||!!window.CelestialVolume?.info?.(key)?.ready;
    if(drawn&&ready&&s.galaxyLens){
      const distance=m.data.sunRadiusLy||26000,diameter=m.data.diameterLy||100000;
      const sun=window.CelestialVolume.project(key,s,scene,[distance/(diameter/2),0,0]);
      if(sun){glow(ctx,sun.x,sun.y,4,'#ffcf87');text(ctx,s,scene,'太阳系 · 约26k ly（位置示意）',sun.x+7,sun.y+7,'#ffe1a9');}
      const center=window.CelestialVolume.project(key,s,scene,[0,0,0]);
      if(center)text(ctx,s,scene,'银心 · 人马座 A*',center.x+10,center.y-15,'#ffe1a9');
    }else if(drawn&&ready)drawMembers(ctx,s,b,m,cam);
    ctx.restore();
    if (!drawn) return false;
    if (!ready) return true;
    caption(ctx, s, b, entry.representation === 'volume' ? '三维体积重建 · 深度、厚度与缺测结构为艺术推断' : '三维实体重建 · 真实网格与球面 · 非实测形貌', b.y + b.h - 48);
    caption(ctx, s, b, s.galaxyLens ? s.galaxyHighEnergy ? '费米气泡 · γ射线伪彩色示意，肉眼不可见' : '银河恒星盘 · 观测约束下重建，非外部实拍' : '拖动查看侧面与背面 · 滚轮缩放 · 成员位置为示意', b.y + b.h - 27);
    return true;
  }
  function observedPlate(ctx, s, b, r) {
    const image = window.CelestialMedia?.texture?.(r.name);
    const iw = image?.naturalWidth || image?.width, ih = image?.naturalHeight || image?.height;
    if (!iw || !ih || image.complete === false) return false;
    const scale = Math.min((b.w - 16) / iw, Math.max(1, b.h - 90) / ih);
    const x = b.x + (b.w - iw * scale) / 2, y = b.y + 28, w = iw * scale, h = ih * scale;
    // Deliberately no camera transform: this is a registered observed plate, not 3D.
    ctx.drawImage(image, x, y, w, h);
    s.deepHits.push({x0:x, y0:y, x1:x + w, y1:y + h, photo:r.name});
    const entry = window.CelestialMedia?.get?.(r.name);
    const kind = entry?.kind === 'artist-concept' ? '艺术家重建' : '观测影像';
    caption(ctx, s, b, `${r.name} · ${kind} · 二维公开影像（点击查看原图）`, b.y + b.h - 48);
    return true;
  }
  function info(s) {
    const r = targetFor(s);
    if (!r) return {target: null, model: null, particleCount: 0, memberCount: 0, cacheSize: models.size, projection: null};
    const b = boundsFor(s), m = getModel(r, s, b), cam = camera(s, b, m);
    return {target: r.name, model: m.type, particleCount: window.CelestialVolume?.info?.(r.artKey || r.name)?.ready ? 0 : m.points.length, voxelCount: window.CelestialVolume?.get?.(r.artKey || r.name)?.grid?.reduce((a, b) => a * b, 1) || 0, memberCount: m.members.length, cacheSize: models.size, jets:!!m.jets,accretion:!!m.accretion,dormant:!!m.dormant, projection: observationMode(s, r) === 'image' ? {...cam.description, mode: 'observed-plate'} : window.CelestialVolume?.get?.(r.artKey || r.name) ? {...cam.description, mode: window.CelestialVolume.has(r.artKey || r.name) ? 'volume-raymarch' : 'solid-mesh', measuredGeometry: false, geometry: window.CelestialVolume.info(r.artKey || r.name)} : cam.description};
  }
  function draw(ctx, s, t) {
    s.deepHits = []; s.deepLabels = [];
    const r = targetFor(s);
    if (!r || solar(r)) return;
    const b = boundsFor(s);
    if (b.w < 28 || b.h < 60) return;
    if (s.observationTarget !== r.name) {s.observationTarget = r.name; s.observationOverride = null;}
    const mode = observationMode(s, r);
    const m = getModel(r, s, b), cam = camera(s, b, m);
    const time = reducedMotion?.matches ? 0 : finite(t, 0);
    ctx.save();
    try {
      ctx.beginPath(); ctx.rect(b.x, b.y, b.w, b.h); ctx.clip();
      text(ctx, s, b, `${s.galaxyLens ? '银河系' : r.name} · ${titles[m.type]}`, b.x + b.w / 2, b.y + 5, '#e5eef5', {center: true, bold: true, fixed: true});
      if (mode === 'image' && observedPlate(ctx, s, b, r)) return;
      if (mode === 'structure' && reconstructed3D(ctx, s, b, r, m, cam)) return;
      let footerY = b.y + b.h - (b.w < 450 ? 78 : 60);
      footerY = caption(ctx, s, b, status, footerY);
      let detail = '拖动旋转 · 滚轮缩放 · 所有空间关系为示意';
      if (m.type === 'pulsar') {
        const period = m.data.periodSeconds || r.periodSeconds || window.DeepData?.compact?.[r.name]?.periodSeconds;
        detail = `事实周期：${period ? period + ' 秒' : '未登记'} · 波束显示慢放：4 秒/圈（无闪烁）`;
      } else if (m.type === 'blackhole') detail = m.dormant ? '休眠黑洞与伴星双星 · 无吸积盘 / 喷流' : m.accretion ? `吸积盘示意${m.jets ? ' · 已记录喷流' : ' · 无已记录喷流'}` : '事件视界示意 · 未添加未经记录的吸积盘或喷流';
      if (mode === 'image') detail = '观测图像尚未就绪 · 当前显示结构重建';
      caption(ctx, s, b, detail, footerY);
      // Keep projected matter out of the title/caption strip as well as the HUD.
      const scene = {x: b.x, y: b.y + 28, w: b.w, h: Math.max(0, b.h - 110)};
      // The outer save owns this narrower clip until the complete frame restores it.
      ctx.beginPath(); ctx.rect(scene.x, scene.y, scene.w, scene.h); ctx.clip();
      starfield(ctx, scene);
      drawPoints(ctx, m, cam, scene, time);
      const core = cam.project(0, 0, 0), cx = core.x, cy = core.y;
      if (m.type === 'blackhole') {
        glow(ctx, cx, cy, Math.max(8, cam.scale * .2), '#02050b', true);
        blackHole(ctx, cx, cy, Math.max(8, cam.scale * .15), m.accretion, time);
        if (!m.accretion) {
          ctx.strokeStyle = '#70849b88'; ctx.lineWidth = 1.3;
          ctx.beginPath(); ctx.arc(cx, cy, Math.max(5, cam.scale * .15), 0, TAU); ctx.stroke();
        }
      } else if (m.type === 'pulsar') {
        glow(ctx, cx, cy, cam.scale * .08, '#d8f5ff');
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const pulse = .72 + .28 * Math.sin(time * 2.2);
        for (const k of [.15, .23, .31]) {
          ctx.strokeStyle = `rgba(142,213,255,${.22 * pulse})`; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.ellipse(cx, cy, cam.scale * k, cam.scale * k * .38, -.3, 0, TAU); ctx.stroke();
        }
        ctx.restore();
      } else if (m.type === 'star') {
        glow(ctx, cx, cy, cam.scale * .11, r.color || '#ffdfb5');
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(255,238,205,.35)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(cx, cy, cam.scale * .075, 0, TAU); ctx.stroke();
        ctx.restore();
      }
      snapshots(ctx, s, b, m);
      drawMembers(ctx, s, b, m, cam);
      if (m.type === 'milkyway') {
        const sun = cam.project(.5, .025, -.045), sx = sun.x, sy = sun.y;
        glow(ctx, sx, sy, 6, '#ffd39b');
        text(ctx, s, {...b, h: Math.max(20, b.h - 82)}, '太阳系 · 猎户臂', sx + 8, sy - 18, '#ffd39b');
        text(ctx, s, b, '人马座 A* · 核球 / 银河棒', cx + 10, cy + 12, '#ffdfac');
      }
      if ((m.type === 'milkyway' || m.type === 'spiral' || m.type === 'barred') && m.data.arms) {
        for (let i = 0; i < m.data.arms.length; i++) {
          const arm = m.data.arms[i], angle = finite(arm.i, i) * TAU / (m.type === 'spiral' ? 2 : 4) + .65 * 5;
          const q = cam.project(Math.cos(angle) * .65, .04, Math.sin(angle) * .65);
          text(ctx, s, {...b, h: Math.max(20, b.h - 82)}, `${arm.name}（示意）`, q.x + 5, q.y - 16, '#a6cbdc');
        }
      }
    } finally { ctx.restore(); }
  }
  window.DeepView = {has, kind, draw, info};
})();
