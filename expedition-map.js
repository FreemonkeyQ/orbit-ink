// The expedition chart. Every waypoint keeps its real sky direction, while its
// radius is compressed with a logarithmic distance scale so the solar system,
// the Milky Way's landmarks, the Local Group and distant quasars can share one
// readable chart. The solar star chart remains a separate, physical lens.
(() => {
  'use strict';
  const tau = Math.PI * 2;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const waypoints = () => window.OrbitRules?.waypoints || [];
  const route = () => window.Cosmos?.route || [];
  const orbit = () => window.OrbitRules || {};
  const tilt = 23.4393 * Math.PI / 180;
  const cosTilt = Math.cos(tilt), sinTilt = Math.sin(tilt);
  const radiusKm = p => Math.hypot(p.x, p.y, p.z);
  const hash = text => [...String(text)].reduce((h, ch) => (h * 31 + ch.codePointAt(0)) | 0, 7);
  // Focus lenses isolate a physical distance band. Wider stellar/extragalactic
  // bands use a declared logarithmic radius; 'full' keeps the voyage chart.
  const LENSES = {
    full:    {label:'全航程'},
    planets: {label:'内太阳系', lo:0, hi:4 * (orbit().AU || 149597870.7)},
    outer:   {label:'外行星', context:'太阳 / 内太阳系', lo:4 * (orbit().AU || 149597870.7), hi:45 * (orbit().AU || 149597870.7)},
    near:    {label:'邻星', context:'太阳系', log:true, lo:.2 * (orbit().LY || 9460730472580.8), hi:2000 * (orbit().LY || 9460730472580.8)},
    galaxy:  {label:'银河系', context:'太阳 / 邻星', log:true, lo:2000 * (orbit().LY || 9460730472580.8), hi:40000 * (orbit().LY || 9460730472580.8)},
    group:   {label:'本星系群', context:'银河系 / 近邻', log:true, lo:40000 * (orbit().LY || 9460730472580.8), hi:5e6 * (orbit().LY || 9460730472580.8)},
    web:     {label:'宇宙网', context:'本星系群', log:true, lo:5e6 * (orbit().LY || 9460730472580.8), hi:1.4e10 * (orbit().LY || 9460730472580.8)}
  };
  function lensVisibility(key, km) {
    const lens = key !== 'full' && LENSES[key];
    if (!lens) return 'focus';
    return km < lens.lo ? 'context' : km > lens.hi ? 'outside' : 'focus';
  }
  const visible = p => !!p && p.visibility === 'focus';
  function lensLabel(km) {
    const AU = orbit().AU || 149597870.7, LY = orbit().LY || 9460730472580.8;
    if (km < .001 * LY) return (km / AU).toLocaleString('en-US', {maximumFractionDigits: km / AU < 10 ? 2 : 0}) + ' AU';
    const ly = km / LY;
    if (ly < 1e4) return ly.toLocaleString('en-US', {maximumFractionDigits: ly < 100 ? 2 : 0}) + ' 光年';
    if (ly < 1e8) return (ly / 1e4).toLocaleString('en-US', {maximumFractionDigits: 1}) + ' 万光年';
    return (ly / 1e8).toLocaleString('en-US', {maximumFractionDigits: 1}) + ' 亿光年';
  }

  const BODY_KEYS = {'太阳':'sun','水星':'mercury','金星':'venus','地球':'earth','月球':'moon','火星':'mars','木星':'jupiter','土星':'saturn','天王星':'uranus','海王星':'neptune','冥王星':'pluto'};
  function solarIds() {
    const end = orbit().solarTourEnd ?? -1, ids = [];
    for (let i = 0; i <= end; i++) ids.push(i);
    return ids;
  }
  function hasMoons(i) {
    const name = route()[i]?.name, key = BODY_KEYS[name];
    if (name === '地球') return true;
    return !!(key && window.SolarBodies?.config?.[key]?.moons?.length);
  }
  function projectPoint(pos, m) {
    const yaw = m?.camYaw || 0, pitch = m?.camPitch || 0;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const x1 = pos.x * cy - pos.y * sy;
    const y1 = pos.x * sy + pos.y * cy;
    const z1 = pos.z || 0;
    return {x:x1, y:y1 * cp - z1 * sp, depth:y1 * sp + z1 * cp};
  }
  function fit(l, ids, w, h, extra = 1, m) {
    ids = ids.filter(i => visible(l.base[i]));
    if (!ids.length) return {zoom:1, ax:l.cx, ay:l.cy};
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const i of ids) {
      const p = l.base[i], q = projectPoint(p.pos || {x:p.x-l.cx, y:p.y-l.cy, z:0}, m);
      minX = Math.min(minX, q.x); maxX = Math.max(maxX, q.x);
      minY = Math.min(minY, q.y); maxY = Math.max(maxY, q.y);
    }
    const spanX = Math.max(12, maxX - minX), spanY = Math.max(12, maxY - minY);
    return {zoom:clamp(Math.min(w * .68 / spanX, h * .60 / spanY) * extra, .7, 70), ax:l.cx + (minX + maxX) / 2, ay:l.cy + (minY + maxY) / 2};
  }
  function nearest(m, x, y, solarOnly) {
    const l = m.layout, end = solarOnly ? (orbit().solarTourEnd ?? -1) : l.base.length - 1;
    let best = null, distance = Infinity, body = null, bodyDistance = Infinity;
    for (let i = 0; i <= end; i++) {
      if (!visible(l.base[i])) continue;
      const q = screen(m, l.base[i]), d = Math.hypot(q.x - x, q.y - y);
      if (d < distance) {distance = d; best = i;}
      const kind = route()[i]?.kind;
      if (['planet','moon','dwarf','asteroid','star'].includes(kind) && d < bodyDistance) {bodyDistance = d; body = i;}
    }
    // A probe or belt can sit almost on top of its planet; prefer the planet
    // when the pointer is close to both.
    return body != null && bodyDistance <= distance + 120 ? body : best;
  }
  function create() {
    return {zoom:1, panX:0, panY:0, goal:null, stage:'expedition', subject:null, stageZoom:1, owner:null, layout:null, points:[], labels:[], fleet:[], lens:'full', bodyYaw:0, bodyPitch:0, lastBodyYaw:0, lastBodyPitch:0, feature:null, featureMarks:[], planetFocus:null, camYaw:0, camPitch:0};
  }
  function layoutOf(w,h,m) {
    const short = h < 540;
    const top = short ? 84 : Math.min(112, h * .16);
    const bottom = h - (short ? 116 : Math.min(142, h * .19));
    const cx = w * .50, cy = (top + bottom) / 2;
    const maxR = Math.max(40, Math.min(w * .46, (bottom - top) * .50 - 10));
    const wp = waypoints(), rt = route();
    const LY = orbit().LY, AU = orbit().AU, solarEnd = orbit().solarTourEnd ?? -1;
    // Continuous compressed distance: a logarithmic radius with extra room for
    // the solar system, so gaps follow real order-of-magnitude separation
    // without the 1e-4 AU to 1e10 ly span becoming unreadable.
    const dMin = .01 * AU, solarEdge = 2000 * AU;
    const dMax = Math.max(solarEdge * 10, ...wp.map(radiusKm)) * 1.05;
    const R0 = maxR * .02, Rs = maxR * .33, R1 = maxR * .972;
    const kSolar = Math.log10(solarEdge / dMin) || 1, kDeep = Math.log10(dMax / solarEdge) || 1;
    const lens = m?.lens && m.lens !== 'full' ? LENSES[m.lens] : null;
    let at;
    if (!lens) {
      at = km => km <= solarEdge
        ? R0 + (Rs - R0) * clamp(Math.log10(Math.max(km, dMin) / dMin) / kSolar, 0, 1)
        : Rs + (R1 - Rs) * clamp(Math.log10(km / solarEdge) / kDeep, 0, 1);
    } else {
      const F0 = lens.lo > 0 ? maxR * .12 : 0, F1 = maxR * .94, lo = lens.lo, hi = lens.hi;
      // Context keeps distance order in a tiny hidden core. Excluded distances
      // remain finite and ordered beyond the viewport, never on a dimmed rim.
      // Visibility is also enforced independently of projection/zoom/pan.
      const outsideR = Math.hypot(w, h) * 2;
      at = km => {
        if (km < lo) return maxR * .035 * km / lo;
        if (km > hi) return outsideR * (1 + Math.log1p((km - hi) / hi));
        const fraction = lens.log ? Math.log(km / lo) / Math.log(hi / lo) : (km - lo) / (hi - lo);
        return F0 + (F1 - F0) * fraction;
      };
    }
    const rings = [];
    if (!lens) {
      for (const [km, label] of [[.01 * AU, '0.01 AU'], [.1 * AU, '0.1 AU'], [AU, '1 AU'], [10 * AU, '10 AU'], [100 * AU, '100 AU'], [1000 * AU, '1000 AU'],
        [LY, '1 光年'], [10 * LY, '10 光年'], [100 * LY, '100 光年'], [1e3 * LY, '1 千光年'], [1e4 * LY, '1 万光年'], [1e5 * LY, '10 万光年'],
        [1e6 * LY, '100 万光年'], [1e7 * LY, '1 千万光年'], [1e8 * LY, '1 亿光年'], [1e9 * LY, '10 亿光年'], [1e10 * LY, '100 亿光年']]) {
        if (km > dMin && km < dMax) rings.push({km, label, r:at(km)});
      }
    } else {
      const list = [[lens.hi, lensLabel(lens.hi)]];
      if (lens.lo > 0) list.push([lens.lo, lensLabel(lens.lo)]);
      for (let q = 1; q < 4; q++) {
        const km = lens.log ? lens.lo * Math.pow(lens.hi / lens.lo, q / 4) : lens.lo + (lens.hi - lens.lo) * q / 4;
        list.push([km, lensLabel(km)]);
      }
      for (const [km, label] of list) if (km > 0) rings.push({km, label, r:at(km)});
    }
    rings.sort((a, b) => a.r - b.r);
    const base = wp.map((p, i) => {
      const km = radiusKm(p), denominator = km || 1;
      const ex = p.x / denominator, ey = (p.y * cosTilt + p.z * sinTilt) / denominator, ez = (-p.y * sinTilt + p.z * cosTilt) / denominator;
      const len = Math.hypot(ex, ey, ez) || 1;
      // A few real objects share almost the same sky direction. A tiny angular
      // offset separates their icons before the spacing relaxation runs.
      // A stable name hash keeps the separation jitter tied to the object, not
      // to its slot in the catalog, so reordering the tour never moves the chart.
      const jitter = !lens && i > solarEnd ? ((((hash(p.name) % 13) + 13) % 13) - 6) / 6 * .045 : 0;
      const ca = Math.cos(jitter), sa = Math.sin(jitter);
      const ux0 = ex / len, uy0 = ey / len, uz0 = ez / len;
      const ux = ux0 * ca - uy0 * sa, uy = ux0 * sa + uy0 * ca, uz = uz0;
      const rad = i === 0 ? 0 : at(km);
      const pos = {x:ux * rad, y:uy * rad, z:uz * rad};
      return {i, x:cx + pos.x, y:cy + pos.y, z:pos.z, pos, physical:{x:p.x, y:p.y, z:p.z}, visibility:lensVisibility(m?.lens, km), ang:Math.atan2(uy, ux), r:rad, km, kind:rt[i]?.kind, display:rt[i]?.display || 6};
    });
    // Keep a minimum readable gap in the ecliptic plane; the real height (z)
    // is untouched. Focus lenses skip this to keep their radial mapping exact.
    if (!lens) {
      const minSep = maxR * .18;
      for (let pass = 0; pass < 100; pass++) {
        for (let a = 1; a < base.length; a++) {
          for (let b = a + 1; b < base.length; b++) {
            const dx = base[b].pos.x - base[a].pos.x, dy = base[b].pos.y - base[a].pos.y, d = Math.hypot(dx, dy);
            if (d >= minSep) continue;
            const push = (minSep - d) / 2, ux = d ? dx / d : 1, uy = d ? dy / d : 0;
            if (a > 0) {base[a].pos.x -= ux * push; base[a].pos.y -= uy * push;}
            base[b].pos.x += ux * push; base[b].pos.y += uy * push;
          }
        }
      }
    }
    if (lens) {
      // Catalog entries can differ by only one floating-point ULP at the same
      // nominal distance. Keep even that order after logarithmic rounding;
      // this changes display radius only by machine precision, never metadata.
      const ordered = base.slice().sort((a, b) => a.km - b.km);
      for (let i = 1; i < ordered.length; i++) {
        const p = ordered[i], previous = ordered[i - 1];
        const r = p.km === previous.km ? previous.r : p.r <= previous.r ? previous.r + Math.max(Number.MIN_VALUE, previous.r * Number.EPSILON) : p.r;
        if (r !== p.r) {
          const scale = r / p.r;
          p.pos.x *= scale; p.pos.y *= scale; p.pos.z *= scale; p.r = r;
        }
      }
    }
    for (const p of base) {
      p.x = cx + p.pos.x; p.y = cy + p.pos.y;
      if (!lens) p.r = Math.hypot(p.pos.x, p.pos.y, p.pos.z);
      p.ang = Math.atan2(p.pos.y, p.pos.x);
    }
    return {w, h, cx, cy, top, bottom, maxR, base, rings, solarEnd, at, context: lens?.context ? {label:lens.context, count:base.filter(p => p.visibility === 'context').length} : null};
  }
  function setup(m, w, h) {
    if (!m.layout || m.layout.w !== w || m.layout.h !== h) m.layout = layoutOf(w, h, m);
  }
  function screenPos(m, pos) {
    const l = m.layout, q = projectPoint(pos, m);
    return {x:l.cx + q.x * m.zoom + m.panX, y:l.cy + q.y * m.zoom + m.panY, depth:q.depth};
  }
  function screen(m, p) {
    const l = m.layout;
    if (p.pos) return screenPos(m, p.pos);
    return {x:l.cx + (p.x - l.cx) * m.zoom + m.panX, y:l.cy + (p.y - l.cy) * m.zoom + m.panY, depth:p.depth || 0};
  }
  function screenAt(m, p, zoom, panX, panY) {
    const l = m.layout;
    const q = p.pos ? projectPoint(p.pos, m) : {x:p.x - l.cx, y:p.y - l.cy};
    return {x:l.cx + q.x * zoom + panX, y:l.cy + q.y * zoom + panY, depth:q.depth || 0};
  }
  function reset(m) {m.zoom = 1; m.panX = m.panY = 0; m.goal = null; m.stage = 'expedition'; m.subject = null; m.stageZoom = 1; m.camYaw = 0; m.camPitch = 0;}
  function setLens(m, key) {
    if (!m || !LENSES[key] || m.lens === key) return false;
    m.lens = key; m.layout = null; m.zoom = 1; m.panX = m.panY = 0; m.goal = null;
    m.stage = 'expedition'; m.subject = null; m.feature = null; m.featureMarks = [];
    m.points = []; m.labels = []; m.fleet = [];
    if (m.owner && window.Cosmos?.beginFade) window.Cosmos.beginFade(m.owner);
    return true;
  }
  function selectFeature(m, key, index) {
    if (!m || !window.SolarBodies?.featureCenter?.(key, index, 0)) return false;
    m.feature = {key, index}; m.featureMarks = [];
    return true;
  }
  function clearFeature(m) {
    if (!m) return false;
    if (m.feature) {m.bodyYaw = m.lastBodyYaw || 0; m.bodyPitch = m.lastBodyPitch || 0;}
    m.feature = null; m.featureMarks = [];
    return true;
  }
  function step(m) {
    if (!m.goal) return;
    const k = clamp((Date.now() - m.goal.start) / 420, 0, 1), e = k * k * (3 - 2 * k);
    const a = m.goal.from, b = m.goal.to;
    m.zoom = Math.exp(Math.log(Math.max(.7, a.zoom)) + (Math.log(Math.max(.7, b.zoom)) - Math.log(Math.max(.7, a.zoom))) * e);
    m.panX = a.panX + (b.panX - a.panX) * e;
    m.panY = a.panY + (b.panY - a.panY) * e;
    if (k >= 1) m.goal = null;
  }
  // Shared framing calculator: both a direct click and the wheel's staged entry use
  // the same target zoom, so the chart can hand over only when it has already zoomed
  // close to the overview it is about to show.
  function framingFor(m, target, w, h, extra = 1) {
    const l = m.layout;
    const solar = fit(l, solarIds(), w, h, 1.12, m);
    let stage = 'expedition', subject = null, framing = {zoom:1, ax:l.cx, ay:l.cy};
    if (target === 'solar') {stage = 'solar'; framing = solar;}
    else if (target && Number.isInteger(target.system)) {
      subject = target.system; stage = hasMoons(subject) ? 'planet' : 'body';
      const p = l.base[subject];
      if (p) {const q = projectPoint(p.pos, m); framing = {zoom:stage === 'planet' ? Math.min(44, Math.max(20, solar.zoom * 6.5)) : clamp(solar.zoom * 3, 26, 70), ax:l.cx + q.x, ay:l.cy + q.y};}
      else {stage = 'solar'; subject = null; framing = solar;}
    } else if (target && Number.isInteger(target.body)) {
      subject = target.body; stage = 'body';
      const p = l.base[subject];
      if (p) {const q = projectPoint(p.pos, m); framing = {zoom:Math.min(70, Math.max(26, solar.zoom * 6.2)), ax:l.cx + q.x, ay:l.cy + q.y};}
      else {stage = 'solar'; subject = null; framing = solar;}
    } else if (target && Number.isInteger(target.from) && Number.isInteger(target.to)) {
      stage = 'leg'; framing = fit(l, [target.from, target.to], w, h, extra, m);
    } else if (target && Number.isInteger(target.index)) {
      stage = 'leg'; framing = fit(l, [target.index], w, h, extra, m);
    }
    return {stage, subject, framing};
  }
  // The wheel may only leave the chart once its zoom has caught up with the overview
  // it is about to open. Objects that leave the chart for a sphere or a 3D scene have
  // no chart framing, so they need a genuinely deep zoom instead of one small notch.
  function entryGate(m, index, w, h) {
    if (!Number.isInteger(index)) return 10;
    const name = route()[index]?.name;
    if (index > (orbit().solarTourEnd ?? -1)) return 10;
    const solarKey = window.SolarBodies?.keyFor?.(name);
    const planetBody = ['太阳','水星','金星','地球','火星','木星','土星','天王星','海王星','冥王星'].includes(name);
    if (solarKey && !planetBody) return 10;
    const target = name === '太阳' ? 'solar' : isSolar(index) ? (hasMoons(index) ? {system:index} : {body:index}) : {body:index};
    setup(m, w, h);
    return Math.min(70, Math.max(2.4, framingFor(m, target, w, h).framing.zoom * .85));
  }
  function focus(m, target, w, h, extra = 1) {
    // Explicit navigation to a hidden stop returns to the whole voyage rather
    // than letting excluded coordinates distort the focused camera framing.
    const ids = [target?.body, target?.system, target?.index, target?.from, target?.to].filter(Number.isInteger);
    if (ids.some(i => waypoints()[i] && lensVisibility(m.lens, radiusKm(waypoints()[i])) !== 'focus')) setLens(m, 'full');
    const index=target?.body??target?.system;
    if(Number.isInteger(index)&&index>(orbit().solarTourEnd??-1)&&m.owner?.canvas){
      const name=route()[index]?.name;
      if(window.DeepSystem?.has(name)||window.DeepView?.has(name)){
        window.Cosmos.cameraCommand(m.owner.canvas,'body',index);return;
      }
    }
    const solarKey=Number.isInteger(target?.body)?window.SolarBodies?.keyFor?.(route()[target.body]?.name):null;
    // Planets keep the in-chart globe (rotation presets and surface features);
    // moons still open their dedicated member sphere.
    const planetBody=Number.isInteger(target?.body)&&['太阳','水星','金星','地球','火星','木星','土星','天王星','海王星','冥王星'].includes(route()[target.body]?.name);
    if(solarKey&&!planetBody&&m.owner?.canvas){window.Cosmos.cameraCommand(m.owner.canvas,'member',{...route()[target.body],solarKey});return;}
    setup(m, w, h);
    const l = m.layout; if (!l) return;
    const {stage, subject, framing} = framingFor(m, target, w, h, extra);
    // A stage change swaps what is drawn (other bodies hide, the subject grows),
    // so cross-fade from the last frame instead of popping.
    if ((m.stage !== stage || m.subject !== subject) && m.owner && window.Cosmos?.beginFade) window.Cosmos.beginFade(m.owner);
    if (m.stage !== stage || m.subject !== subject) {
      m.bodyYaw = 0; m.bodyPitch = 0; m.feature = null; m.featureMarks = []; m.planetFocus = null;
    }
    m.stage = stage; m.subject = subject; m.stageZoom = framing.zoom;
    m.goal = {from:{zoom:m.zoom, panX:m.panX, panY:m.panY}, to:{zoom:framing.zoom, panX:-(framing.ax - l.cx) * framing.zoom, panY:-(framing.ay - l.cy) * framing.zoom}, start:Date.now()};
  }
  function isSolar(i) {return i != null && i <= (orbit().solarTourEnd ?? -1);}
  function pointerTarget(m, x, y) {
    const l = m.layout;
    const label = (m.labels || []).find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    if (label && /^\d+$/.test(label.id) && visible(l.base[Number(label.id)])) return Number(label.id);
    const i = nearest(m, x, y, false);
    if (i == null) return null;
    const p = (m.points || []).find(point => point.index === i);
    const body = route()[i];
    const reach = Math.max(16, (p?.r || bodyRadius(body, m)) * 1.8 + 8);
    const q = screen(m, l.base[i]);
    return Math.hypot(q.x - x, q.y - y) <= reach ? i : null;
  }
  function advance(m, zoom, x, y) {
    const l = m.layout;
    if (m.stage === 'expedition' && zoom > 2.4) {
      const i = pointerTarget(m, x, y);
      if (i == null) return false;
      if (zoom < entryGate(m, i, l.w, l.h)) return false;
      const name = route()[i]?.name;
      const target = name === '太阳' ? 'solar' : isSolar(i) ? (hasMoons(i) ? {system:i} : {body:i}) : {body:i};
      focus(m, target, l.w, l.h); return true;
    }
    if (m.stage === 'solar' && zoom > m.stageZoom * 5.2) {
      const i = nearest(m, x, y, true) ?? nearest(m, l.cx, l.cy, true);
      if (i == null) return false;
      if (zoom < entryGate(m, i, l.w, l.h)) return false;
      focus(m, {system:i}, l.w, l.h); return true;
    }
    if (m.stage === 'planet' && zoom > m.stageZoom * 1.9) {focus(m, {body:m.subject}, l.w, l.h); return true;}
    if (m.stage === 'leg' && zoom > m.stageZoom * 1.7) {
      const i = nearest(m, x, y, false);
      if (i == null) return false;
      if (zoom < entryGate(m, i, l.w, l.h)) return false;
      focus(m, {system:i}, l.w, l.h); return true;
    }
    return false;
  }
  function retreat(m, zoom) {
    const l = m.layout;
    if (m.stage === 'body' && zoom < m.stageZoom / 1.7) {
      focus(m, !isSolar(m.subject) ? 'all' : hasMoons(m.subject) ? {system:m.subject} : 'solar', l.w, l.h); return true;
    }
    if (m.stage === 'planet' && zoom < m.stageZoom / 1.7) {focus(m, 'solar', l.w, l.h); return true;}
    if (m.stage === 'solar' && zoom < m.stageZoom / 1.7) {focus(m, 'all', l.w, l.h); return true;}
    if (m.stage === 'leg' && zoom < m.stageZoom / 1.7) {focus(m, 'solar', l.w, l.h); return true;}
    return false;
  }
  function zoomAt(m, x, y, factor) {
    const l = m.layout; if (!l || m.goal) return;
    const zoom = clamp(m.zoom * factor, .7, 70);
    if (factor > 1 && advance(m, zoom, x, y)) return;
    if (factor < 1 && retreat(m, zoom)) return;
    m.goal = null;
    const applied = zoom / m.zoom;
    m.panX = x - l.cx - (x - l.cx - m.panX) * applied;
    m.panY = y - l.cy - (y - l.cy - m.panY) * applied;
    m.zoom = zoom;
  }
  function pan(m, dx, dy) {m.goal = null; m.panX += dx; m.panY += dy;}

  function rgba(hex, alpha) {
    const n = parseInt(hex.slice(1), 16);
    return 'rgba(' + [(n >> 16) & 255, (n >> 8) & 255, n & 255, alpha].join(',') + ')';
  }
  function labelText(c, text, x, y, font, color) {
    c.font = font; c.textAlign = 'left'; c.textBaseline = 'middle';
    c.lineJoin = 'round'; c.lineWidth = 3.4; c.strokeStyle = '#07111de8';
    c.strokeText(text, x, y); c.fillStyle = color; c.fillText(text, x, y);
  }
  const intersects = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  function place(textWidth, height, p, offset, occupied, m) {
    const {w, h} = m.layout;
    const candidates = [[1, -.55], [-1, -.55], [1, .72], [-1, .72], [.4, -1.35], [-.5, -1.35], [1.7, .2], [-1.7, .2]];
    let best, score = Infinity;
    for (const [dx, dy] of candidates) {
      const align = dx < -.72 ? 1 : dx > .72 ? 0 : .5;
      const x = p.x + offset * dx - textWidth * align, y = p.y + offset * dy - height / 2;
      const box = {x, y, w:textWidth, h:height};
      const off = Math.max(0, 5 - x, x + textWidth - w + 5, 6 - y, y + height - h + 6);
      const collision = occupied.reduce((n, old) => n + Number(intersects(box, old)), 0);
      const cost = off * 9 + collision * 130 + Math.hypot(dx, dy) * 2;
      if (cost < score) {score = cost; best = box;}
      if (!collision && !off) break;
    }
    return best;
  }
  function hit(s, x, y, w, h, extra) {s.hits.push({x0:x, y0:y, x1:x + w, y1:y + h, ...extra});}

  const MAJOR = new Set(['比邻星','天狼星','参宿四','海山二','UY Scuti','WOH G64','仙女座星系','三角座星系','大麦哲伦云','小麦哲伦云','创生柱','猎户座大星云','银河系中心','银河系边缘','室女座星系团','拉尼亚凯亚超星系团','3C 273','TON 618','GN-z11','史蒂文森 2-18']);
  function priority(p) {
    const b = route()[p.index ?? p.i];
    if (!b) return 9;
    if (b.name === '太阳') return 0;
    if (['地球','木星','土星','月球','火星','金星','水星','天王星','海王星','冥王星'].includes(b.name)) return 2;
    if (MAJOR.has(b.name)) return 2;
    if (b.kind === 'galaxy' || b.kind === 'nebula' || b.kind === 'quasar' || b.kind === 'blackhole') return 3;
    if (b.kind === 'cluster' || b.kind === 'star' || b.kind === 'region') return 4;
    if (b.kind === 'probe') return 5;
    return 6;
  }
  // Display size follows the real radius on a log scale: Jupiter is visibly
  // bigger than Earth, a nebula bigger than a planet, and nothing overflows.
  function bodyRadius(b, m) {
    if(b?.kind==='probe')return 2.6*clamp(Math.sqrt(m.zoom),1,3.2);
    const phys = b?.radiusKm || b?.compact?.display?.radiusKm || (b?.kind === 'region' ? 1e8 : b?.kind === 'belt' ? 3e5 : b?.kind === 'cluster' ? 1e16 : 1e7);
    const deep=['galaxy','cluster','nebula','quasar','blackhole','neutronstar','region','star'].includes(b?.kind)&&b?.name!=='太阳';
    const base = clamp(3 + 2.2 * Math.log10(Math.max(phys, 1) / 6371), 1.8, deep ? 13 : 22);
    return base * clamp(Math.sqrt(m.zoom), 1, 3.2);
  }
  function physicalPin(m, position) {
    const km=radiusKm(position),denominator=km||1,rad=m.layout.at(km);
    const pos={x:position.x/denominator*rad,y:(position.y*cosTilt+position.z*sinTilt)/denominator*rad,z:(-position.y*sinTilt+position.z*cosTilt)/denominator*rad};
    return {...screenPos(m,pos),km,front:true};
  }
  function fleetPoints(m, s) {
    const l = m.layout, wp=waypoints();
    return s.members.map(member => {
      const p = member.pilot, leg = window.OrbitRules.activeLeg(p);
      const t = leg ? clamp(p.legTravelKm == null ? p.progress || 0 : p.legTravelKm / leg.distanceKm, 0, 1) : 0;
      const a = leg && l.base[leg.from], b = leg && l.base[leg.to];
      if((!m.lens||m.lens==='full')&&a&&b){
        const ax=screen(m,a),bx=screen(m,b);
        return {member,progress:t,pin:{x:ax.x+(bx.x-ax.x)*t,y:ax.y+(bx.y-ax.y)*t,front:true},angle:Math.atan2(bx.y-ax.y,bx.x-ax.x)};
      }
      const from=leg&&wp[leg.from],to=leg&&wp[leg.to];
      const position=p.positionKm||((from&&to)?{x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t,z:from.z+(to.z-from.z)*t}:wp[p.index]);
      if(!position||lensVisibility(m.lens,radiusKm(position))!=='focus')return {member,progress:t,lensExcluded:true,deep:true,pin:{x:l.w-12,y:l.h*.32,front:false}};
      const pin=physicalPin(m,position),end=to?physicalPin(m,to):pin;
      return {member,progress:t,pin,angle:Math.atan2(end.y-pin.y,end.x-pin.x)};
    });
  }
  // A warm exhaust ribbon behind the grand-tour ship. The travelled part of the
  // current leg stays lit, so the chart shows where the tour has just come from
  // instead of only where it is.
  function tourTrail(c, m, items, t, reduced) {
    const l = m.layout;
    if (!l) return;
    const item = items.find(entry => entry.member?.pilot?.tour);
    if (!item?.pin?.front) return;
    const p = item.member.pilot;
    const leg = window.OrbitRules?.activeLeg?.(p);
    const a = leg && visible(l.base[leg.from]) && visible(l.base[leg.to]) && screen(m, l.base[leg.from]);
    if (!a) return;
    const dx = item.pin.x - a.x, dy = item.pin.y - a.y, len = Math.hypot(dx, dy);
    if (len < 7) return;
    const steps = 9, flick = reduced ? 1 : .92 + .08 * Math.sin(t * 16);
    c.save(); c.lineCap = 'round'; c.globalCompositeOperation = 'lighter';
    for (const [width, r, g, b, alpha] of [[9, 247, 104, 46, .12], [4.2, 255, 151, 58, .34], [1.6, 255, 238, 190, .86]]) {
      for (let k = 0; k < steps; k++) {
        const t0 = k / steps, t1 = (k + 1) / steps, grow = .5 + .5 * t1;
        c.strokeStyle = `rgba(${r},${g},${b},${(alpha * Math.pow(t1, .8) * flick).toFixed(3)})`;
        c.lineWidth = width * grow;
        c.beginPath();
        c.moveTo(a.x + dx * t0, a.y + dy * t0);
        c.lineTo(a.x + dx * t1, a.y + dy * t1);
        c.stroke();
      }
    }
    const head = c.createRadialGradient(item.pin.x, item.pin.y, 0, item.pin.x, item.pin.y, 9 * flick);
    head.addColorStop(0, 'rgba(255,242,205,.62)'); head.addColorStop(1, 'rgba(255,150,60,0)');
    c.fillStyle = head; c.beginPath(); c.arc(item.pin.x, item.pin.y, 9 * flick, 0, tau); c.fill();
    c.restore();
  }
  function draw(c, s, t, field, planBadges, drawBadges, starField, updateDrift) {
    const m = s.expedition;
    setup(m, s.w, s.h);
    step(m);
    const l = m.layout;
    const lens = m.lens && m.lens !== 'full' ? LENSES[m.lens] : null;
    const pilot = s.target?.pilot;
    if (updateDrift) {
      let dx = 1, dy = 0;
      const leg = pilot && window.OrbitRules.activeLeg(pilot);
      if (leg) {
        const a = l.base[leg.from], b = l.base[leg.to];
        if (a && b) {
          const vx = b.x - a.x, vy = b.y - a.y, len = Math.hypot(vx, vy) || 1;
          dx = vx / len; dy = vy / len;
        }
      }
      updateDrift(s, t, dx, dy, pilot?.phase === 'playing' && !s.reduced);
    }
    field(c, s.w, s.h, t, m.panX * .12, m.panY * .12, s.drift);
    const rt = route(), wp = waypoints();
    const sunIndex = wp.findIndex(p => p.name === '太阳');
    const sunArt = rt[sunIndex]?.artId;
    const center = screen(m, l.base[sunIndex] || {x:l.cx, y:l.cy});
    const seam = orbit().deepSeamAngle ?? 2.34;
    const solarDetail = m.zoom >= 2.2 || m.lens === 'planets' || m.lens === 'outer';
    const stage = m.stage, subject = m.subject;
    const focused = (stage === 'planet' || stage === 'body') && subject != null;
    const focusPoint = focused ? l.base[subject] : null;
    // Distance rings and the radial seam are dashed guides: the chart keeps its
    // spiral reading without a wall of solid lines. Rings closer than 11px on
    // screen are skipped, and only the current leg stays solid.
    const ringBoxes = [];
    const planePoint = (r, a) => ({x:Math.cos(a) * r, y:Math.sin(a) * r, z:0});
    if (!focused) {
      c.save(); c.lineCap = 'round';
      let lastDrawn = 0;
      for (const ring of l.rings) {
        const rr = ring.r * m.zoom;
        if (rr < 4 || rr - lastDrawn < 11) continue;
        c.setLineDash([3, 6]); c.lineWidth = .8; c.strokeStyle = 'rgba(164,214,214,.26)';
        c.beginPath();
        for (let k = 0; k <= 96; k++) {
          const q = screenPos(m, planePoint(ring.r, k / 96 * tau));
          if (k === 0) c.moveTo(q.x, q.y); else c.lineTo(q.x, q.y);
        }
        c.stroke();
        if (m.zoom >= 2.2 || rr > 90) {
          c.font = (s.w < 520 ? '8px ' : '9px ') + 'ui-monospace,monospace';
          const size = c.measureText(ring.label).width;
          const q = screenPos(m, planePoint(ring.r, -1.02));
          const box = {x:q.x + 4, y:q.y - 7, w:size + 4, h:14};
          if (!ringBoxes.some(old => intersects(old, box))) {
            labelText(c, ring.label, q.x + 5, q.y, c.font, 'rgba(174,198,210,.58)');
            ringBoxes.push(box);
          }
        }
        lastDrawn = rr;
      }
      c.setLineDash([2, 7]); c.lineWidth = .8; c.strokeStyle = 'rgba(164,214,214,.26)';
      const seamEnd = screenPos(m, planePoint(l.maxR, seam));
      c.beginPath(); c.moveTo(center.x, center.y); c.lineTo(seamEnd.x, seamEnd.y); c.stroke();
      c.setLineDash([]);
      c.restore();
    }
    const moonIndex = wp.findIndex(p => p.name === '月球');
    const hideMoon = stage === 'planet' && rt[subject]?.name === '地球';
    const draw = window.Cosmos?.drawBody;
    if (!focused && visible(l.base[sunIndex]) && draw && sunArt != null) draw(c, sunArt, center.x, center.y, bodyRadius(rt[sunIndex], m) * .82, t);
    const tour = orbit().tourOrder || [];
    const deep = tour.filter(i => i > (l.solarEnd ?? -1));
    if (deep.length && !focused) {
      c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
      // Spherical track through the deep-sky stops: interpolate the real sky
      // direction and the compressed radius, then project through the camera.
      // This follows the compressed sphere instead of cutting chords.
      c.setLineDash([2, 5]); c.strokeStyle = 'rgba(164,214,214,.20)'; c.lineWidth = .8;
      c.beginPath();
      let started = false;
      for (let k = 0; k < deep.length - 1; k++) {
        const a = l.base[deep[k]], b = l.base[deep[k + 1]];
        if (!visible(a) || !visible(b)) {started = false; continue;}
        started = false; // Each valid leg starts a new path; hidden stops never bridge it.
        const ra = Math.hypot(a.pos.x, a.pos.y, a.pos.z) || 1, rb = Math.hypot(b.pos.x, b.pos.y, b.pos.z) || 1;
        const ua = {x:a.pos.x / ra, y:a.pos.y / ra, z:a.pos.z / ra};
        const ub = {x:b.pos.x / rb, y:b.pos.y / rb, z:b.pos.z / rb};
        for (let s = 0; s <= 6; s++) {
          const t = s / 6;
          let ux = ua.x * (1 - t) + ub.x * t, uy = ua.y * (1 - t) + ub.y * t, uz = ua.z * (1 - t) + ub.z * t;
          const ul = Math.hypot(ux, uy, uz) || 1, rad = ra * (1 - t) + rb * t;
          const q = screenPos(m, {x:ux / ul * rad, y:uy / ul * rad, z:uz / ul * rad});
          if (!started) {c.moveTo(q.x, q.y); started = true;} else c.lineTo(q.x, q.y);
        }
      }
      c.stroke();
      c.setLineDash([]);
      if (pilot) {
        const leg = window.OrbitRules.activeLeg(pilot);
        const a = leg && l.base[leg.from], b = leg && l.base[leg.to];
        if (visible(a) && visible(b) && (leg.from > (l.solarEnd ?? -1) || leg.to > (l.solarEnd ?? -1))) {
          const qa = screen(m, a), qb = screen(m, b);
          c.save(); c.strokeStyle = 'rgba(255,190,120,.96)'; c.lineWidth = 1.8;
          c.beginPath(); c.moveTo(qa.x, qa.y); c.lineTo(qb.x, qb.y); c.stroke();
          c.restore();
        }
      }
      c.restore();
    }
    // Waypoints.
    const occupied = ringBoxes.slice(), points = [];
    m.points = points; m.labels = [];
    const drawOrder = focused
      ? l.base.filter(p => visible(p) && p.i === subject)
      : l.base.filter(visible).sort((a, b) => projectPoint(b.pos, m).depth - projectPoint(a.pos, m).depth);
    for (const p of drawOrder) {
      if (focused && p.i !== subject) continue;
      const q = screen(m, p);
      const isSubject = focusPoint && p.i === subject;
      if (!isSubject && (q.x < -30 || q.y < -30 || q.x > s.w + 30 || q.y > s.h + 30)) continue;
      const b = rt[p.i];
      if (focusPoint && p.i === subject) {
        // Keep the subject where the camera is heading, so it never slides
        // across the chart while the framing tweens.
        const q = m.goal ? screenAt(m, p, m.goal.to.zoom, m.goal.to.panX, m.goal.to.panY) : screen(m, p);
        // A focused planet system or body keeps its moons, rings and labels.
        const area=s.deepBounds||{x:0,y:70,w:s.w,h:s.h-140};
        q.x=area.x+area.w/2;q.y=area.y+area.h/2;
        const bigR = stage === 'planet' ? clamp(Math.min(area.w,area.h) * .14, 28, 130) : clamp(Math.min(area.w,area.h) * .3, 40, 280);
        const key = BODY_KEYS[b?.name];
        let radius = bigR;
        m.featureMarks = [];
        if (key && window.SolarBodies) {
          const allMoons = stage === 'planet' ? window.SolarBodies.system(key) : [];
          const moons = allMoons.filter(moon => !moon.far);
          let orbitScale = 0;
          if (moons.length) {
            const maxOrbit = Math.max(...moons.map(moon => moon.orbit));
            orbitScale = clamp(Math.min(area.w * .44, area.h * .40) / maxOrbit, 2.4, 60);
            // Orbits keep their real spacing; the planet and moons get a display
            // floor so they stay recognisable. The caption states the factor.
            radius = Math.max(orbitScale, area.w < 560 ? 11 : 16);
          }
          m.planetFocus = {key, radius, orbitScale: stage === 'planet' ? orbitScale : 0};
          const feat = m.feature && m.feature.key === key ? window.SolarBodies.featureCenter(key, m.feature.index, t) : null;
          if (feat) radius = clamp(radius * 1.75, 40, Math.min(area.w, area.h) * .58);
          const rotation = feat ? feat.rotation : (m.bodyYaw || 0);
          const latitude = feat ? feat.latitude : (m.bodyPitch || 0);
          m.lastBodyYaw = rotation; m.lastBodyPitch = latitude;
          window.SolarBodies.draw(c, key, q.x, q.y, radius, 0, t, {
            moons: stage === 'planet' && moons.length > 0,
            orbits: stage === 'planet' && moons.length > 0,
            labels: stage === 'planet' && moons.length > 0,
            hd: true,
            moonList: stage === 'planet' && moons.length ? moons : undefined,
            moonOpen: stage === 'planet' ? 1 : undefined,
            forceMoons: stage === 'planet',
            orbitScale: stage === 'planet' && orbitScale ? orbitScale : undefined,
            rotation, latitude,
            features: stage === 'body',
            onMoon: stage === 'planet' && moons.length ? moon => {
              const member = window.SolarBodies.children(key).find(m => m.solarKey === moon.key);
              const x = q.x + moon.x, y = q.y + moon.y, rr = Math.max(16, moon.r);
              if (member) hit(s, x - rr, y - rr, rr * 2, rr * 2, {solarMember:member});
            } : undefined,
            onFeature: marks => {
              m.featureMarks = marks;
              for (const mark of marks) hit(s, mark.x - 8, mark.y - 8, 16, 16, {feature:{key, index:mark.index}});
            }
          });
          if (stage === 'planet' && moons.length) {
            const far = allMoons.filter(moon => moon.far);
            const farthest = moons.reduce((a, b) => a.orbit > b.orbit ? a : b, moons[0]);
            const mag = radius / orbitScale;
            const line = `卫星轨道按真实距离 · ${farthest.name} ${farthest.distanceKm.toLocaleString('zh-CN')} km` + (mag > 1.04 ? ` · 天体尺寸放大 ×${mag.toFixed(1)}` : '') + (far.length ? ` · ${far.length} 颗远卫星在图外` : '');
            c.font = '11px system-ui'; const tw = c.measureText(line).width;
            const x = clamp(q.x - tw / 2, area.x + 10, area.x + area.w - tw - 10);
            labelText(c, line, x, area.y + 28, '11px system-ui', 'rgba(190,211,220,.82)');
            const hint = '再次点击行星进入球面特写';
            const hw = c.measureText(hint).width;
            labelText(c, hint, clamp(q.x - hw / 2, area.x + 10, area.x + area.w - hw - 10), area.y + 46, '10px system-ui', 'rgba(160,184,196,.62)');
          }
          if (stage === 'body') {
            const all = window.SolarBodies.features[key] || [];
            const visible = new Map((m.featureMarks || []).map(mark => [mark.index, mark]));
            const period = window.SolarBodies.period(key);
            const bx = area.x + 18;
            let by = area.y + 22;
            if (period) {
              const h = Math.abs(period);
              const span = h < 48 ? `${h.toFixed(1)} 小时` : `${(h / 24).toFixed(1)} 天`;
              labelText(c, `自转 ${period < 0 ? '逆向 ' : ''}${span} · 显示加速`, bx, by, '10px ui-monospace,monospace', 'rgba(180,200,212,.72)');
              by += 17;
            }
            if (m.feature) {
              const f = all[m.feature.index];
              const text = f ? `特写 · ${f.name} · ${f.note}` : '特写';
              c.font = '600 12px system-ui'; const tw = c.measureText(text).width;
              c.fillStyle = 'rgba(6,14,24,.78)'; c.fillRect(bx - 4, by - 8, tw + 8, 17);
              labelText(c, text, bx, by, '600 12px system-ui', '#ffd39b');
              const back = '返回全景';
              c.font = '10px system-ui'; const bw = c.measureText(back).width;
              c.fillStyle = 'rgba(6,14,24,.78)'; c.fillRect(bx - 4, by + 9, bw + 14, 18);
              labelText(c, back, bx + 3, by + 18, '10px system-ui', '#ffd1ac');
              hit(s, bx - 4, by + 9, bw + 14, 18, {featureBack:true});
              labelText(c, '也可以点击远处空白处', bx + bw + 16, by + 18, '10px system-ui', 'rgba(160,184,196,.55)');
            } else {
              if (all.length) {
                for (let i = 0; i < Math.min(all.length, 4); i++) {
                  const f = all[i], shown = visible.has(i);
                  const text = `${i + 1}  ${f.name}${shown ? '' : ' · 背面'} · ${f.note}`;
                  c.font = '11px system-ui'; const tw = c.measureText(text).width;
                  c.fillStyle = 'rgba(6,14,24,.72)'; c.fillRect(bx - 4, by - 8, tw + 8, 16);
                  labelText(c, text, bx, by, '11px system-ui', shown ? '#d6e3ec' : 'rgba(160,184,196,.55)');
                  hit(s, bx - 4, by - 8, tw + 8, 16, {feature:{key, index:i}});
                  by += 18;
                }
              } else {
                labelText(c, '暂无地表地标', bx, by, '10px system-ui', 'rgba(160,184,196,.6)');
                by += 18;
              }
              labelText(c, '点击名称定位 · 拖动旋转 · 再次点击行星返回系统', bx, by + 2, '10px system-ui', 'rgba(160,184,196,.6)');
            }
          }
        } else if (draw) draw(c, b.artId, q.x, q.y, radius, t, true);
        const size = Math.max(18, radius * 1.15);
        hit(s, q.x - size, q.y - size, size * 2, size * 2, {indices:[p.i]});
        occupied.push({x:q.x - radius - 4, y:q.y - radius - 4, w:radius * 2 + 8, h:radius * 2 + 8});
        const text = b?.name || '';
        c.font = '650 13px system-ui'; const tw = c.measureText(text).width;
        labelText(c, text, clamp(q.x - tw / 2, 8, s.w - tw - 8), clamp(q.y + radius + 18, 12, s.h - 16), '650 13px system-ui', '#ffd39b');
        m.labels.push({id:String(p.i), x:q.x - tw / 2, y:q.y + radius + 10, w:tw, h:18});
        points.push({id:String(p.i), index:p.i, name:text, x:q.x, y:q.y, r:bigR, focused:true});
        continue;
      }
      if (hideMoon && p.i === moonIndex) continue;
      const solar = p.i <= (l.solarEnd ?? -1);
      const solarBody = solar && solarDetail && b?.name !== '太阳';
      const r = (solar ? (solarDetail ? bodyRadius(b, m) : clamp(bodyRadius(b, m), 1.4, 5)) : bodyRadius(b, m)) * (lens ? .9 : .82);
      if ((solarBody || !solar) && draw) {
        c.save();
        draw(c, b.artId, q.x, q.y, r, t, false, solarBody ? {moonScale:1.6, orbits:m.zoom >= 6, labels:false} : undefined);
        c.restore();
      } else {
        c.fillStyle = solar ? (b?.color || '#c9d6dd') : '#c9d6dd';
        c.globalAlpha = solar ? .72 : 1;
        c.beginPath(); c.arc(q.x, q.y, r, 0, tau); c.fill(); c.globalAlpha = 1;
      }
      const size = Math.max(6, r * 1.5);
      hit(s, q.x - size, q.y - size, size * 2, size * 2, {indices:[p.i]});
      occupied.push({x:q.x - r - 2, y:q.y - r - 2, w:r * 2 + 4, h:r * 2 + 4});
      points.push({id:String(p.i), index:p.i, name:b?.name || '', x:q.x, y:q.y, r, km:p.km});
    }
    m.points = points;
    if (!focused && l.context?.count) {
      const origin = screenPos(m, {x:0, y:0, z:0});
      c.save(); c.fillStyle = 'rgba(164,198,210,.4)';
      c.beginPath(); c.arc(origin.x, origin.y, 3, 0, tau); c.fill(); c.restore();
      const text = `${l.context.label} · ${l.context.count} 站合并`;
      c.font = '10px system-ui'; const width = c.measureText(text).width;
      const box = place(width, 16, origin, 13, occupied, m);
      if (box) {
        labelText(c, text, box.x, box.y + 8, '10px system-ui', 'rgba(164,198,210,.58)');
        occupied.push(box);
      }
      // Context is not an individual-body hit: exact stops remain reachable
      // through explicit navigation, which restores the full voyage lens.
    }
    // A single solar-system badge keeps the inner 31 stops from burying the chart.
    const solarCount = (l.solarEnd ?? -1) + 1;
    const probeCount = solarCount - ((orbit().solarChartEnd ?? solarCount - 1) + 1);
    if (solarCount > 0 && !solarDetail && !lens) {
      const text = '太阳系 · ' + solarCount + ' 站' + (probeCount > 0 ? ' · ' + probeCount + ' 艘探测器' : '');
      c.font = '600 11px system-ui'; const tw = c.measureText(text).width;
      const x = center.x + 13, y = center.y + 17;
      c.fillStyle = 'rgba(8,18,28,.86)'; c.strokeStyle = 'rgba(120,160,178,.38)';
      c.beginPath(); c.roundRect(x - 5, y - 9, tw + 10, 18, 4); c.fill(); c.stroke();
      labelText(c, text, x, y, '600 11px system-ui', '#b9d4dd');
      hit(s, x - 6, y - 10, tw + 12, 20, {expeditionSolar:true});
      occupied.push({x:x - 6, y:y - 10, w:tw + 12, h:20});
    }
    // Deep labels, prioritised so the chart stays readable.
    const fleetItems = planBadges ? fleetPoints(m, s) : [];
    tourTrail(c, m, fleetItems, t, s.reduced);
    const labels = points.filter(p => p.index > (l.solarEnd ?? -1) || solarDetail).sort((a, b) => priority(a) - priority(b));
    for (const p of labels) {
      if (p.focused) continue;
      const pr = priority(p), b = rt[p.index];
      const important = pr <= 2;
      if (!important && m.zoom < 1.35 && pr > 3) continue;
      const font = (pr <= 1 ? '650 ' : pr <= 3 ? '560 ' : '500 ') + (pr <= 2 ? 11 : 10) + 'px system-ui';
      c.font = font;
      const width = Math.ceil(c.measureText(p.name).width) + 2, height = pr <= 2 ? 17 : 15;
      let box = place(width, height, p, p.r + 11, occupied, m);
      if (!box) continue;
      // Keep the label inside the viewport even when its anchor sits on the edge.
      box = {...box, x:clamp(box.x, 6, s.w - box.w - 6), y:clamp(box.y, 4, s.h - box.h - 4)};
      const free = b => !occupied.some(r => intersects(r, b));
      if (!free(box)) {
        if (pr > 2) continue;
        // Two major stops can share a ring sector; nudge the later label
        // vertically until it clears its neighbour.
        for (const dy of [18, -18, 36, -36, 54, -54]) {
          const moved = {...box, y:clamp(box.y + dy, 4, s.h - box.h - 4)};
          if (free(moved)) {box = moved; break;}
        }
        if (!free(box)) continue;
      }
      c.save();
      labelText(c, p.name, box.x + 1, box.y + height / 2, font, pr <= 2 ? '#ffd39b' : pr <= 3 ? '#d4e0e7' : '#a8c1cc');
      c.restore();
      occupied.push(box); m.labels.push({id:p.id, ...box});
      hit(s, box.x - 2, box.y - 1, box.w + 4, box.h + 2, {indices:[p.index]});
    }
    if (planBadges && drawBadges) {
      drawBadges(c, s, planBadges(c, s, fleetItems, occupied)); m.fleet = s.shown;
    }
    if (!focused) {
      labelText(c, lens ? `${lens.label} · ${lensLabel(lens.lo)} — ${lensLabel(lens.hi)} · ${lens.log ? '对数距离压缩' : '段内线性距离'}` : '统一航图 · 拖动旋转', 15, s.h - 104, '10px ui-monospace,monospace', 'rgba(190,211,220,.68)');
      labelText(c, lens ? '近处合并为中心背景 · 远处不显示 · 拖动旋转' : '方向真实 · 距离压缩 · Shift 平移 · 双击俯视', 15, s.h - 89, '10px system-ui', 'rgba(160,184,196,.58)');
    }
  }
  window.ExpeditionMap = {create, draw, reset, zoomAt, pan, focus, setLens, lensVisibility, selectFeature, clearFeature, project:(m, index) => {const l=m.layout, p=l?.base?.[index]; return visible(p) ? screen(m, p) : null;}};
})();
