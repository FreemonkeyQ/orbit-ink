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

  const BODY_KEYS = {'太阳':'sun','水星':'mercury','金星':'venus','地球':'earth','月球':'moon','火星':'mars','木星':'jupiter','土星':'saturn','天王星':'uranus','海王星':'neptune','冥王星':'pluto'};
  const EARTH_MOONS = [{name:'月球', key:'moon', orbit:2.4, size:1737.4/6371, color:'#c9c3b5', period:60, phase:1.1}];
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
  function fit(l, ids, w, h, extra = 1) {
    ids = ids.filter(i => l.base[i]);
    if (!ids.length) return {zoom:1, ax:l.cx, ay:l.cy};
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const i of ids) {
      const p = l.base[i];
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
    }
    const spanX = Math.max(12, maxX - minX), spanY = Math.max(12, maxY - minY);
    return {zoom:clamp(Math.min(w * .68 / spanX, h * .60 / spanY) * extra, .7, 70), ax:(minX + maxX) / 2, ay:(minY + maxY) / 2};
  }
  function nearest(m, x, y, solarOnly) {
    const l = m.layout, end = solarOnly ? (orbit().solarTourEnd ?? -1) : l.base.length - 1;
    let best = null, distance = Infinity, body = null, bodyDistance = Infinity;
    for (let i = 0; i <= end; i++) {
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
    return {zoom:1, panX:0, panY:0, goal:null, stage:'expedition', subject:null, stageZoom:1, owner:null, layout:null, points:[], labels:[], fleet:[]};
  }
  function layoutOf(w,h) {
    const short = h < 540;
    const top = short ? 84 : Math.min(112, h * .16);
    const bottom = h - (short ? 116 : Math.min(142, h * .19));
    const cx = w * .50, cy = (top + bottom) / 2;
    const maxR = Math.max(40, Math.min(w * .44, (bottom - top) * .50 - 16));
    const wp = waypoints(), rt = route();
    const LY = orbit().LY, AU = orbit().AU, solarEnd = orbit().solarTourEnd ?? -1;
    // Continuous compressed distance: a logarithmic radius with extra room for
    // the solar system, so gaps follow real order-of-magnitude separation
    // without the 1e-4 AU to 1e10 ly span becoming unreadable.
    const dMin = .01 * AU, solarEdge = 2000 * AU;
    const dMax = Math.max(solarEdge * 10, ...wp.map(radiusKm)) * 1.05;
    const R0 = maxR * .02, Rs = maxR * .33, R1 = maxR * .972;
    const kSolar = Math.log10(solarEdge / dMin) || 1, kDeep = Math.log10(dMax / solarEdge) || 1;
    const at = km => km <= solarEdge
      ? R0 + (Rs - R0) * clamp(Math.log10(Math.max(km, dMin) / dMin) / kSolar, 0, 1)
      : Rs + (R1 - Rs) * clamp(Math.log10(km / solarEdge) / kDeep, 0, 1);
    const rings = [];
    for (const [km, label] of [[.01 * AU, '0.01 AU'], [.1 * AU, '0.1 AU'], [AU, '1 AU'], [10 * AU, '10 AU'], [100 * AU, '100 AU'], [1000 * AU, '1000 AU'],
      [LY, '1 光年'], [10 * LY, '10 光年'], [100 * LY, '100 光年'], [1e3 * LY, '1 千光年'], [1e4 * LY, '1 万光年'], [1e5 * LY, '10 万光年'],
      [1e6 * LY, '100 万光年'], [1e7 * LY, '1 千万光年'], [1e8 * LY, '1 亿光年'], [1e9 * LY, '10 亿光年'], [1e10 * LY, '100 亿光年']]) {
      if (km > dMin && km < dMax) rings.push({km, label, r:at(km)});
    }
    rings.sort((a, b) => a.r - b.r);
    const base = wp.map((p, i) => {
      const km = Math.max(radiusKm(p), 1);
      const ux = p.x / km, uy = (p.y * cosTilt + p.z * sinTilt) / km;
      const len = Math.hypot(ux, uy) || 1;
      // A few real objects share almost the same sky direction. A tiny angular
      // offset separates their icons before the spacing relaxation runs.
      // A stable name hash keeps the separation jitter tied to the object, not
      // to its slot in the catalog, so reordering the tour never moves the chart.
      const jitter = i > solarEnd ? ((((hash(p.name) % 13) + 13) % 13) - 6) / 6 * .045 : 0;
      const ang = Math.atan2(uy / len, ux / len) + jitter;
      const rad = i === 0 ? 0 : at(km);
      return {i, x:cx + Math.cos(ang) * rad, y:cy + Math.sin(ang) * rad, ang, r:rad, km, kind:rt[i]?.kind, display:rt[i]?.display || 6};
    });
    // Keep a minimum readable gap between icons without changing the overall
    // distance order: nudge only the pairs that would overlap.
    const minSep = maxR * .18;
    for (let pass = 0; pass < 100; pass++) {
      for (let a = 1; a < base.length; a++) {
        for (let b = a + 1; b < base.length; b++) {
          const dx = base[b].x - base[a].x, dy = base[b].y - base[a].y, d = Math.hypot(dx, dy);
          if (d >= minSep) continue;
          const push = (minSep - d) / 2, ux = d ? dx / d : 1, uy = d ? dy / d : 0;
          if (a > 0) {base[a].x -= ux * push; base[a].y -= uy * push;}
          base[b].x += ux * push; base[b].y += uy * push;
        }
      }
    }
    for (const p of base) {
      p.r = Math.hypot(p.x - cx, p.y - cy);
      p.ang = Math.atan2(p.y - cy, p.x - cx);
    }
    return {w, h, cx, cy, top, bottom, maxR, base, rings, solarEnd};
  }
  function setup(m, w, h) {
    if (!m.layout || m.layout.w !== w || m.layout.h !== h) m.layout = layoutOf(w, h);
  }
  function screen(m, p) {
    const l = m.layout;
    return {x:l.cx + (p.x - l.cx) * m.zoom + m.panX, y:l.cy + (p.y - l.cy) * m.zoom + m.panY};
  }
  function screenAt(m, p, zoom, panX, panY) {
    const l = m.layout;
    return {x:l.cx + (p.x - l.cx) * zoom + panX, y:l.cy + (p.y - l.cy) * zoom + panY};
  }
  function reset(m) {m.zoom = 1; m.panX = m.panY = 0; m.goal = null; m.stage = 'expedition'; m.subject = null; m.stageZoom = 1;}
  function step(m) {
    if (!m.goal) return;
    const k = clamp((Date.now() - m.goal.start) / 420, 0, 1), e = k * k * (3 - 2 * k);
    const a = m.goal.from, b = m.goal.to;
    m.zoom = Math.exp(Math.log(Math.max(.7, a.zoom)) + (Math.log(Math.max(.7, b.zoom)) - Math.log(Math.max(.7, a.zoom))) * e);
    m.panX = a.panX + (b.panX - a.panX) * e;
    m.panY = a.panY + (b.panY - a.panY) * e;
    if (k >= 1) m.goal = null;
  }
  function focus(m, target, w, h, extra = 1) {
    const index=target?.body??target?.system;
    if(Number.isInteger(index)&&index>(orbit().solarTourEnd??-1)&&m.owner?.canvas){
      const name=route()[index]?.name;
      if(window.DeepSystem?.has(name)||window.DeepView?.has(name)){
        window.Cosmos.cameraCommand(m.owner.canvas,'body',index);return;
      }
    }
    const solarKey=Number.isInteger(target?.body)?window.SolarBodies?.keyFor?.(route()[target.body]?.name):null;
    if(solarKey&&m.owner?.canvas){window.Cosmos.cameraCommand(m.owner.canvas,'member',{...route()[target.body],solarKey});return;}
    setup(m, w, h);
    const l = m.layout; if (!l) return;
    const solar = fit(l, solarIds(), w, h, 1.12);
    let stage = 'expedition', subject = null, framing = {zoom:1, ax:l.cx, ay:l.cy};
    if (target === 'solar') {stage = 'solar'; framing = solar;}
    else if (target && Number.isInteger(target.system)) {
      subject = target.system; stage = hasMoons(subject) ? 'planet' : 'body';
      const p = l.base[subject];
      if (p) framing = {zoom:stage === 'planet' ? Math.min(44, Math.max(20, solar.zoom * 6.5)) : clamp(solar.zoom * 3, 26, 70), ax:p.x, ay:p.y};
      else {stage = 'solar'; subject = null; framing = solar;}
    } else if (target && Number.isInteger(target.body)) {
      subject = target.body; stage = 'body';
      const p = l.base[subject];
      if (p) framing = {zoom:Math.min(70, Math.max(26, solar.zoom * 6.2)), ax:p.x, ay:p.y};
      else {stage = 'solar'; subject = null; framing = solar;}
    } else if (target && Number.isInteger(target.from) && Number.isInteger(target.to)) {
      stage = 'leg'; framing = fit(l, [target.from, target.to], w, h, extra);
    } else if (target && Number.isInteger(target.index)) {
      stage = 'leg'; framing = fit(l, [target.index], w, h, extra);
    }
    // A stage change swaps what is drawn (other bodies hide, the subject grows),
    // so cross-fade from the last frame instead of popping.
    if ((m.stage !== stage || m.subject !== subject) && m.owner && window.Cosmos?.beginFade) window.Cosmos.beginFade(m.owner);
    m.stage = stage; m.subject = subject; m.stageZoom = framing.zoom;
    m.goal = {from:{zoom:m.zoom, panX:m.panX, panY:m.panY}, to:{zoom:framing.zoom, panX:-(framing.ax - l.cx) * framing.zoom, panY:-(framing.ay - l.cy) * framing.zoom}, start:Date.now()};
  }
  function isSolar(i) {return i != null && i <= (orbit().solarTourEnd ?? -1);}
  function advance(m, zoom, x, y) {
    const l = m.layout;
    if (m.stage === 'expedition' && zoom > 2.4) {
      const i = nearest(m, x, y, false);
      focus(m, i == null ? 'solar' : isSolar(i) ? 'solar' : {body:i}, l.w, l.h); return true;
    }
    if (m.stage === 'solar' && zoom > m.stageZoom * 5.2) {
      const i = nearest(m, x, y, true) ?? nearest(m, l.cx, l.cy, true);
      if (i == null) return false;
      focus(m, {system:i}, l.w, l.h); return true;
    }
    if (m.stage === 'planet' && zoom > m.stageZoom * 1.9) {focus(m, {body:m.subject}, l.w, l.h); return true;}
    if (m.stage === 'leg' && zoom > m.stageZoom * 1.7) {
      const i = nearest(m, x, y, false);
      if (i == null) return false;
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
  function fleetPoints(m, s) {
    const l = m.layout;
    return s.members.map(member => {
      const p = member.pilot, leg = window.OrbitRules.activeLeg(p);
      const t = leg ? clamp(p.legTravelKm == null ? p.progress || 0 : p.legTravelKm / leg.distanceKm, 0, 1) : 0;
      const a = leg && l.base[leg.from], b = leg && l.base[leg.to];
      if (!a || !b) return {member, deep:true, pin:{x:m.layout.w - 12, y:m.layout.h * .32, front:false}};
      const ax = screen(m, a), bx = screen(m, b);
      return {member, pin:{x:ax.x + (bx.x - ax.x) * t, y:ax.y + (bx.y - ax.y) * t, front:true}, angle:Math.atan2(bx.y - ax.y, bx.x - ax.x)};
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
    const a = leg && screen(m, l.base[leg.from]);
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
    const solarDetail = m.zoom >= 2.2;
    const stage = m.stage, subject = m.subject;
    const focused = (stage === 'planet' || stage === 'body') && subject != null;
    const focusPoint = focused ? l.base[subject] : null;
    // Distance rings and the radial seam are dashed guides: the chart keeps its
    // spiral reading without a wall of solid lines. Rings closer than 11px on
    // screen are skipped, and only the current leg stays solid.
    const ringBoxes = [];
    if (!focused) {
      c.save(); c.lineCap = 'round';
      let lastDrawn = 0;
      for (const ring of l.rings) {
        const r = ring.r * m.zoom;
        if (r < 4 || r - lastDrawn < 11) continue;
        c.setLineDash([3, 6]); c.lineWidth = .8; c.strokeStyle = 'rgba(164,214,214,.26)';
        c.beginPath(); c.arc(center.x, center.y, r, 0, tau); c.stroke();
        if (m.zoom >= 2.2 || r > 90) {
          c.font = (s.w < 520 ? '8px ' : '9px ') + 'ui-monospace,monospace';
          const size = c.measureText(ring.label).width;
          const ax = center.x + r * Math.cos(-1.02), ay = center.y + r * Math.sin(-1.02);
          const box = {x:ax + 4, y:ay - 7, w:size + 4, h:14};
          if (!ringBoxes.some(old => intersects(old, box))) {
            labelText(c, ring.label, ax + 5, ay, c.font, 'rgba(174,198,210,.58)');
            ringBoxes.push(box);
          }
        }
        lastDrawn = r;
      }
      c.setLineDash([2, 7]); c.lineWidth = .8; c.strokeStyle = 'rgba(164,214,214,.26)';
      c.beginPath(); c.moveTo(center.x, center.y);
      c.lineTo(center.x + Math.cos(seam) * l.maxR * m.zoom, center.y + Math.sin(seam) * l.maxR * m.zoom);
      c.stroke();
      c.setLineDash([]);
      c.restore();
    }
    const moonIndex = wp.findIndex(p => p.name === '月球');
    const hideMoon = stage === 'planet' && rt[subject]?.name === '地球';
    const draw = window.Cosmos?.drawBody;
    if (!focused && draw && sunArt != null) draw(c, sunArt, center.x, center.y, bodyRadius(rt[sunIndex], m), t);
    const tour = orbit().tourOrder || [];
    const deep = tour.filter(i => i > (l.solarEnd ?? -1));
    if (deep.length && !focused) {
      c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
      // Spiral track through the deep-sky stops: each hop runs along an arc at
      // the mean radius and then steps radially, so the path winds outward
      // instead of cutting chords across the chart.
      c.setLineDash([2, 5]); c.strokeStyle = 'rgba(164,214,214,.20)'; c.lineWidth = .8;
      c.beginPath();
      let started = false;
      for (let k = 0; k < deep.length - 1; k++) {
        const a = l.base[deep[k]], b = l.base[deep[k + 1]];
        if (!a || !b) continue;
        const rMean = (a.r + b.r) / 2;
        let delta = b.ang - a.ang;
        while (delta > Math.PI) delta -= tau;
        while (delta < -Math.PI) delta += tau;
        const from = screen(m, a), arcStart = screen(m, {x:l.cx + Math.cos(a.ang) * rMean, y:l.cy + Math.sin(a.ang) * rMean});
        const to = screen(m, b);
        if (!started) {c.moveTo(from.x, from.y); started = true;}
        c.lineTo(arcStart.x, arcStart.y);
        c.arc(center.x, center.y, rMean * m.zoom, a.ang, a.ang + delta, delta < 0);
        c.lineTo(to.x, to.y);
      }
      c.stroke();
      c.setLineDash([]);
      if (pilot) {
        const leg = window.OrbitRules.activeLeg(pilot);
        const a = leg && l.base[leg.from], b = leg && l.base[leg.to];
        if (a && b && (leg.from > (l.solarEnd ?? -1) || leg.to > (l.solarEnd ?? -1))) {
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
    for (const p of l.base) {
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
        if (key && window.SolarBodies) {
          // Static high-resolution plate: the tier follows the on-screen size.
          window.SolarBodies.draw(c, key, q.x, q.y, bigR, 0, 0, {moons:true, orbits:true, labels:true, hd:true, moonList:b?.name === '地球' ? EARTH_MOONS : undefined,onMoon:moon=>{
            const member=window.SolarBodies.children(key).find(m=>m.solarKey===moon.key);
            const x=q.x+moon.x,y=q.y+moon.y,r=Math.max(16,moon.r);
            if(member)hit(s,x-r,y-r,r*2,r*2,{solarMember:member});
          }});
        } else if (draw) draw(c, b.artId, q.x, q.y, bigR, t, true);
        if(b?.name==='地球'&&stage==='planet'){
          const length=Math.min(area.w*.72,700),sx=area.x+(area.w-length)/2,yy=area.y+area.h-24,er=length*6371/384400;
          c.save();c.strokeStyle='#94bace88';c.setLineDash([3,5]);c.beginPath();c.moveTo(sx,yy);c.lineTo(sx+length,yy);c.stroke();c.restore();
          window.SolarBodies.draw(c,'earth',sx,yy,er,0,0,{moons:false});
          window.SolarBodies.draw(c,'moon',sx+length,yy,er*1737.4/6371,0,0,{moons:false});
          labelText(c,area.w<560?'地月平均 384,400 km · 真实距离对比':'真实距离对比 · 地月平均 384,400 km · 30.1 个地球直径',sx,yy-22,'12px system-ui','#adc8d7');
          if(area.w<560)labelText(c,'约 30.1 个地球直径',sx,yy-40,'12px system-ui','#adc8d7');
        }
        const size = Math.max(12, bigR * 1.15);
        hit(s, q.x - size, q.y - size, size * 2, size * 2, {indices:[p.i]});
        occupied.push({x:q.x - bigR - 4, y:q.y - bigR - 4, w:bigR * 2 + 8, h:bigR * 2 + 8});
        const text = b?.name || '';
        c.font = '650 13px system-ui'; const tw = c.measureText(text).width;
        labelText(c, text, clamp(q.x - tw / 2, 8, s.w - tw - 8), clamp(q.y + bigR + 18, 12, s.h - 16), '650 13px system-ui', '#ffd39b');
        m.labels.push({id:String(p.i), x:q.x - tw / 2, y:q.y + bigR + 10, w:tw, h:18});
        points.push({id:String(p.i), index:p.i, name:text, x:q.x, y:q.y, r:bigR, focused:true});
        continue;
      }
      if (hideMoon && p.i === moonIndex) continue;
      const solar = p.i <= (l.solarEnd ?? -1);
      const solarBody = solar && solarDetail && b?.name !== '太阳';
      const r = solar ? (solarDetail ? bodyRadius(b, m) : clamp(bodyRadius(b, m), 1.4, 5)) : bodyRadius(b, m);
      if ((solarBody || !solar) && draw) draw(c, b.artId, q.x, q.y, r, t, false, solarBody ? {moonScale:1.6, orbits:m.zoom >= 6, labels:false} : undefined);
      else {
        c.fillStyle = solar ? (b?.color || '#c9d6dd') : '#c9d6dd';
        c.globalAlpha = solar ? .72 : 1;
        c.beginPath(); c.arc(q.x, q.y, r, 0, tau); c.fill(); c.globalAlpha = 1;
      }
      const size = Math.max(6, r * 1.5);
      hit(s, q.x - size, q.y - size, size * 2, size * 2, {indices:[p.i]});
      occupied.push({x:q.x - r - 2, y:q.y - r - 2, w:r * 2 + 4, h:r * 2 + 4});
      points.push({id:String(p.i), index:p.i, name:b?.name || '', x:q.x, y:q.y, r});
    }
    m.points = points;
    // A single solar-system badge keeps the inner 31 stops from burying the chart.
    const solarCount = (l.solarEnd ?? -1) + 1;
    const probeCount = solarCount - ((orbit().solarChartEnd ?? solarCount - 1) + 1);
    if (solarCount > 0 && !solarDetail) {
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
      let box = place(width, height, p, p.r + 7, occupied, m);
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
      labelText(c, p.name, box.x + 1, box.y + height / 2, font, pr <= 2 ? '#ffd39b' : pr <= 3 ? '#d4e0e7' : '#a8c1cc');
      occupied.push(box); m.labels.push({id:p.id, ...box});
      hit(s, box.x - 2, box.y - 1, box.w + 4, box.h + 2, {indices:[p.index]});
    }
    if (planBadges && drawBadges) {
      drawBadges(c, s, planBadges(c, s, fleetItems, occupied)); m.fleet = s.shown;
    }
    if (!focused) {
      labelText(c, '统一航图 · 距离环螺旋', 15, s.h - 104, '10px ui-monospace,monospace', 'rgba(190,211,220,.68)');
      labelText(c, '太阳系与深空共用同一张俯视航图 · 虚线为航线', 15, s.h - 89, '10px system-ui', 'rgba(160,184,196,.58)');
    }
  }
  window.ExpeditionMap = {create, draw, reset, zoomAt, pan, focus};
})();
