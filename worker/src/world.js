// The shared airspace as a Durable Object. One instance holds every pilot, profile, the world
// clock and the saves, so the world stays authoritative and consistent no matter which isolate
// serves a request. Flight physics is the same logic.js the browser and node server.mjs use.
import * as rules from '../../logic.js';
import { Hangar } from './hangar.bundle.js';

const TIMEOUT_MS = 20000;
const BODY_LIMIT = 196608;
const TICK_MS = 1000;
const RACE_LENGTH = rules.setup({ tick: 0 }, ['pilot']).totalDistance;

function error(status, message) { return Object.assign(new Error(message), { status }); }
function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
function base64url(bytes) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
async function hash(token) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return base64url(new Uint8Array(digest));
}
function newToken() { return base64url(crypto.getRandomValues(new Uint8Array(32))); }

// Same validation as node server.mjs: a ship is a name plus strokes inside a fixed board.
function canonShip(value) {
  if (!value || !['falcon', 'drawing'].includes(value.type)) throw error(400, '未知机型。');
  const name = typeof value.name === 'string' ? value.name.trim() : '';
  if (!name || name.length > 24 || /[\u0000-\u001f\u007f]/.test(name)) throw error(400, '机名需为 1 至 24 字。');
  if (value.type === 'falcon') return { type: 'falcon', name, strokes: [] };
  if (!Array.isArray(value.strokes) || !value.strokes.length || value.strokes.length > 500) throw error(400, '机体需有 1 至 500 笔。');
  let count = 0, length = 0, left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  const strokes = value.strokes.map(stroke => {
    if (!stroke || ![3, 6, 12].includes(stroke.width) || typeof stroke.color !== 'string' ||
        !/^#[a-f\d]{6}$/i.test(stroke.color) || !Array.isArray(stroke.points) ||
        !stroke.points.length || stroke.points.length > 3000) throw error(400, '笔画格式错误或超过 3000 点。');
    count += stroke.points.length;
    if (count > 12000) throw error(400, '每架飞行器最多 12000 个点。');
    let previous;
    const points = stroke.points.map(point => {
      if (!Array.isArray(point) || point.length !== 2 ||
          !point.every(Number.isInteger) || point[0] < 0 || point[0] > 640 || point[1] < 0 || point[1] > 334)
        throw error(400, '笔迹超出画板。');
      if (previous) length += Math.hypot(point[0] - previous[0], point[1] - previous[1]);
      previous = point;
      const r = stroke.width / 2;
      left = Math.min(left, point[0] - r); right = Math.max(right, point[0] + r);
      top = Math.min(top, point[1] - r); bottom = Math.max(bottom, point[1] + r);
      return [point[0], point[1]];
    });
    return { color: stroke.color, width: stroke.width, points };
  });
  if (length < 42 || right - left < 20 || bottom - top < 14) throw error(400, '请再补几笔机身和机翼。');
  return { type: 'drawing', name, strokes };
}
function canonProfile(value) {
  const username = typeof value?.username === 'string' ? value.username.trim() : '';
  if (!username || username.length > 24 || /[\u0000-\u001f\u007f]/.test(username)) throw error(400, '用户名需为 1 至 24 字。');
  if (!Number.isInteger(value.avatar) || value.avatar < 0 || value.avatar > 99) throw error(400, '头像编号需为 0 至 99。');
  let fallback = '';
  for (const character of Array.from(username)) { if (fallback.length + character.length > 22) break; fallback += character; }
  const fleetName = typeof value?.fleetName === 'string' && value.fleetName.trim() ? value.fleetName.trim() : fallback + '舰队';
  if (fleetName.length > 24 || /[\u0000-\u001f\u007f]/.test(fleetName)) throw error(400, '舰队名称需为 1 至 24 字。');
  return { fleetName, username, avatar: value.avatar };
}

export class World {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.pilots = new Map();
    this.profiles = new Map();
    this.owners = new Map();      // A pilot account: credential and presence, no ship
    this.byToken = new Map();      // token digest -> the owner's primary vessel
    this.creations = new Map();    // ownerId:requestId -> vessel, for safe command replay
    this.streams = new Map();      // ReadableStreamDefaultController -> { compact }
    this.buckets = new Map();
    this.broadcastShips = new Map();
    this.compactClients = 0;
    this.compactBase = 0;
    this.changed = false;
    this.saving = null;
    this.loaded = false;
    this.worldSimElapsed = 0;
    this.worldTimeError = 0;
    this.clockEpoch = Date.now();
    this.clockTicks = 0;
    this.lastSnapshotTime = 0;
    this.origin = null;
  }

  async load() {
    if (this.loaded) return;
    const stored = await this.ctx.storage.get('fleet');
    if (stored) {
      this.worldSimElapsed = Number(stored.worldSimElapsed) || 0;
      this.worldTimeError = Number(stored.worldTimeError) || 0;
      if (Number.isFinite(stored.savedAt)) this.clockEpoch = Math.min(this.clockEpoch, stored.savedAt);
      for (const item of stored.pilots || []) {
        if (!item.id || !item.state || !item.ship) continue;
        const needsTelemetry = item.state.physicsVersion !== rules.physicsVersion ||
          !Number.isFinite(item.state.pulseBonusKmS) || !item.ownerId;
        if (!rules.migrateFlight(item.state, item.phase)) continue;
        this.record({ ...item, boostReceipts: new Map(item.boostReceipts || []) });
        if (needsTelemetry) this.changed = true;
      }
      for (const o of stored.owners || []) this.recordOwner(o.id, o.digest);
      for (const [id, entry] of Object.entries(stored.profiles || {})) {
        // Profiles belong to the account, not to a ship.
        try { if (this.owners.has(id)) this.profiles.set(id, canonProfile(entry)); } catch {}
      }
    }
    this.loaded = true;
  }

  async save() {
    const rows = [...this.pilots.values()].map(({ id, ownerId, digest, creation, boostReceipts, ship, state, phase, bestScore, lastFlight, startedAt, legacyFlight }) =>
      ({ id, ownerId, digest, creation, boostReceipts: [...boostReceipts], ship, state, phase, bestScore, lastFlight, startedAt, legacyFlight }));
    await this.ctx.storage.put('fleet', {
      version: 5,
      savedAt: this.clockEpoch + this.clockTicks * 1000 / rules.meta.tickRate,
      worldSimElapsed: this.worldSimElapsed,
      worldTimeError: this.worldTimeError,
      pilots: rows,
      profiles: Object.fromEntries(this.profiles),
      owners: [...this.owners.values()],
    });
  }
  // Nothing runs in a Durable Object between requests, so the world clock is carried by an
  // alarm. Any request makes sure one is scheduled.
  async ensureTick() {
    try {
      const existing = await this.ctx.storage.getAlarm();
      if (existing === null) { await this.ctx.storage.setAlarm(Date.now() + TICK_MS); console.log('[tick] scheduled', this.pilots.size, 'pilots'); }
    } catch (e) { console.log('[tick] schedule failed:', e.message); }
  }
  async flush() {
    if (!this.changed) return;
    this.changed = false;
    this.saving = this.save().finally(() => { this.saving = null; });
    await this.saving;
  }
  markChanged() { this.changed = true; }

  freshState(id, ship, bonusKmS = 0) {
    const ctx = { tick: 0 };
    const s = rules.setup(ctx, [id]);
    s.rivals = [];
    rules.applyAction(s, id, { type: 'design', ...Hangar.stats(ship) }, ctx);
    return rules.applyStoredPulseBonus(s, bonusKmS);
  }
  recordOwner(id, digest) {
    let o = this.owners.get(id);
    if (!o) { o = { id, digest: digest || null, online: false, seen: 0, streams: 0 }; this.owners.set(id, o); }
    else if (digest && !o.digest) o.digest = digest;
    if (o.digest) this.byToken.set(o.digest, o);
    return o;
  }
  record(obj) {
    const p = { ...obj, ownerId: obj.ownerId || obj.id, boostReceipts: new Map(obj.boostReceipts || []), seen: 0, streams: 0, online: false };
    this.pilots.set(p.id, p);
    // Older saves carried the credential on the primary vessel; promote it to an account.
    if (p.digest) this.recordOwner(p.ownerId, p.digest);
    if (p.creation) this.creations.set(p.ownerId + ':' + p.creation.requestId, p);
    return p;
  }
  async tokenOwner(token) {
    return this.byToken.get(await hash(token)) || null;
  }
  sortedPilots() {
    return [...this.pilots.values()].sort((a, b) => rules.compareTravel(a.state, b.state) || a.id.localeCompare(b.id));
  }
  snapshot() {
    const now = Math.max(Date.now(), this.lastSnapshotTime + 0.001);
    this.lastSnapshotTime = now;
    const rows = this.sortedPilots().map((p, i) => {
      const s = p.state;
      return {
        id: p.id, ownerId: p.ownerId, name: p.ship.name, ship: p.ship, distance: s.distance, index: s.index, progress: s.progress,
        nextIndex: s.nextIndex, transferTo: s.transferTo, visitedIds: s.visitedIds, legsCompleted: s.legsCompleted, legOdometerKm: s.legOdometerKm,
        physicsVersion: rules.physicsVersion, distanceKm: s.distanceKm, totalDistanceKm: s.totalDistanceKm, legTravelKm: s.legTravelKm,
        legDistanceKm: s.legDistanceKm, positionKm: s.positionKm, remainingKm: s.remainingKm, drivePhase: s.drivePhase, dwellTicks: s.dwellTicks,
        cruiseSpeedKmS: s.cruiseSpeedKmS, speedCeilingKmS: s.speedCeilingKmS, pulseCeilingKmS: s.pulseCeilingKmS,
        baseCruiseSpeedKmS: s.baseCruiseSpeedKmS, pulseBonusKmS: s.pulseBonusKmS, pulseStepKmS: s.pulseStepKmS,
        lastPulseGainKmS: s.lastPulseGainKmS, boostCost: s.boostCost, burnSeconds: s.burnSeconds, boostBlock: s.boostBlock,
        etaSeconds: rules.estimatedArrivalSeconds(s),
        properElapsed: s.properElapsed, simElapsed: s.simElapsed, timeScale: 1, acceleration: s.acceleration,
        speed: p.phase === 'ready' ? 0 : s.speed, elapsed: s.elapsed, boost: s.boost, energy: s.energy, cooldown: s.cooldown,
        pulseCount: s.pulseCount, rank: i + 1, phase: p.phase, online: this.owners.get(p.ownerId)?.online ?? false,
        design: s.design, score: s.score, bestScore: p.bestScore, lastFlight: p.lastFlight, startedAt: p.startedAt || 0,
      };
    });
    return {
      pilots: rows, totalDistance: RACE_LENGTH, totalDistanceKm: RACE_LENGTH, now,
      joinUrl: (this.origin || 'https://orbit-ink.workers.dev') + '/',
      physicsVersion: rules.physicsVersion, profiles: Object.fromEntries(this.profiles),
      frame: 'solar-inertial', simElapsed: this.worldSimElapsed, timeScale: 1, timeMode: 'fixed',
    };
  }
  archive(p) {
    const rank = this.sortedPilots().findIndex(other => other === p) + 1;
    p.lastFlight = {
      outcome: p.phase, index: p.state.index, nextIndex: p.state.nextIndex, visitedIds: p.state.visitedIds, elapsed: p.state.elapsed, rank,
      score: p.state.score, distance: p.state.distance, distanceKm: p.state.distanceKm, simElapsed: p.state.simElapsed,
      properElapsed: p.state.properElapsed, at: Date.now(), startedAt: p.startedAt,
    };
    p.bestScore = Math.max(p.bestScore, p.lastFlight.score);
  }
  setSeen(p) {
    if (!p) return;
    p.seen = Date.now();
    if (!p.online) { p.online = true; this.changed = true; }
  }

  // The clock. Physics advances by real elapsed time, so the tick interval only sets how often
  // subscribers are pushed to, never how far a ship has flown.
  synchronizeWorld(now = Date.now()) {
    const until = Math.max(this.clockTicks, Math.floor((now - this.clockEpoch) * rules.meta.tickRate / 1000));
    const ticks = until - this.clockTicks;
    if (ticks === 0) return;
    this.clockTicks = until;
    const seconds = ticks / rules.meta.tickRate;
    const increment = seconds - this.worldTimeError, next = this.worldSimElapsed + increment;
    this.worldTimeError = (next - this.worldSimElapsed) - increment;
    this.worldSimElapsed = next;
    for (const o of this.owners.values()) if (o.online && !o.streams && now - o.seen > TIMEOUT_MS) { o.online = false; this.changed = true; }
    const finished = [];
    for (const p of this.pilots.values()) {
      if (p.phase !== 'playing') continue;
      rules.advanceRealSeconds(p.state, seconds);
      p.phase = p.state.phase;
      if (p.phase !== 'playing') finished.push(p);
      this.markChanged();
    }
    for (const p of finished) this.archive(p);
  }

  notifyStreams() {
    if (!this.changed || !this.streams.size) return;
    this.changed = false;
    const world = this.snapshot();
    let compactPacket, fullPacket;
    if (this.compactClients) {
      const rows = world.pilots.map(pilot => {
        if (this.broadcastShips.get(pilot.id) !== pilot.ship) { this.broadcastShips.set(pilot.id, pilot.ship); return pilot; }
        const { ship, ...telemetry } = pilot;
        return telemetry;
      });
      compactPacket = 'data: ' + JSON.stringify({ ...world, pilots: rows, base: this.compactBase }) + '\n\n';
      this.compactBase = world.now;
    }
    fullPacket = 'data: ' + JSON.stringify(world) + '\n\n';
    const encoder = new TextEncoder();
    for (const [controller, entry] of this.streams) {
      try { controller.enqueue(encoder.encode(entry.compact && compactPacket ? compactPacket : fullPacket)); }
      catch { this.streams.delete(controller); }
    }
  }

  throttle(key, limit, windowMs) {
    const now = Date.now();
    let bucket = this.buckets.get(key);
    if (!bucket || bucket.until < now) { bucket = { count: 0, until: now + windowMs }; this.buckets.set(key, bucket); }
    if (++bucket.count > limit) throw error(429, '操作太频繁，请稍后再试。');
  }

  async body(request) {
    const text = await request.text();
    if (text.length > BODY_LIMIT) throw error(413, '请求内容过大。');
    if (!text) return {};
    try { return JSON.parse(text); } catch { throw error(400, '请求格式错误。'); }
  }

  async requestPilot(request) {
    const bearer = (request.headers.get('authorization') || '').match(/^Bearer ([A-Za-z0-9_-]{43})$/);
    return bearer ? await this.tokenOwner(bearer[1]) : null;
  }

  async join(request) {
    const value = await this.body(request);
    let token = value.token, owner;
    if (token !== undefined && token !== null && token !== '') {
      owner = await this.tokenOwner(token);
      if (!owner) throw error(401, '身份已失效，请重新加入。');
    } else {
      this.throttle('new:' + (request.headers.get('cf-connecting-ip') || 'local'), 20, 60000);
      token = newToken();
      // An account holds the credential. A ship is only created when the pilot draws one.
      owner = this.recordOwner(crypto.randomUUID(), await hash(token));
      this.markChanged();
    }
    this.setSeen(owner);
    await this.flush();
    return json({ id: owner.id, token, created: !value.token, world: this.snapshot() });
  }

  requestKey(value, required = false) {
    if (value === undefined && !required) return null;
    if (typeof value !== 'string' || !/^[A-Za-z0-9_.:-]{1,128}$/.test(value)) throw error(400, '操作标识格式错误。');
    return value;
  }

  createShip(owner, value) {
    const requestId = this.requestKey(value.clientRequestId, true);
    if (value.launch !== undefined && typeof value.launch !== 'boolean') throw error(400, '发射选项无效。');
    const launch = value.launch === true, base = canonShip(value.ship);
    const fingerprint = base.type + ':' + JSON.stringify([base.strokes, launch]);
    const key = owner.id + ':' + requestId;
    const prior = () => {
      const created = this.creations.get(key);
      if (created && created.creation.fingerprint !== fingerprint) throw error(409, '同一个操作标识已用于另一项建造。');
      return created;
    };
    const existing = prior();
    if (existing) return existing.id;
    this.synchronizeWorld();
    const id = crypto.randomUUID();
    this.record({
      id, ownerId: owner.id, creation: { requestId, fingerprint }, ship: base, state: this.freshState(id, base),
      phase: launch ? 'playing' : 'ready', bestScore: 0, lastFlight: null, startedAt: launch ? Date.now() : 0,
    });
    this.markChanged();
    return id;
  }

  applyBoost(vessel, value) {
    const id = this.requestKey(value.clientRequestId), count = value.count === undefined ? 1 : value.count;
    if (!Number.isInteger(count) || count < 1 || count > 100) throw error(400, '每批需含 1 至 100 次脉冲。');
    const previous = id && vessel.boostReceipts.get(id);
    if (previous) {
      if (previous.requestedCount !== count) throw error(409, '同一个脉冲标识不能更改点击数。');
      return previous;
    }
    const s = vessel.state;
    if (vessel.phase !== 'playing' || !rules.validateAction(s, vessel.id, { type: 'boost', count })) throw error(409, '飞船当前不能增推。');
    const before = s.pulseCount;
    rules.applyAction(s, vessel.id, { type: 'boost', count }, { tick: s.tick });
    const receipt = { clientRequestId: id, requestedCount: count, appliedCount: s.pulseCount - before, gainKmS: s.lastPulseGainKmS, pulseBonusKmS: s.pulseBonusKmS };
    if (id) vessel.boostReceipts.set(id, receipt);
    this.markChanged();
    return receipt;
  }

  async action(request) {
    const match = (request.headers.get('authorization') || '').match(/^Bearer ([A-Za-z0-9_-]{43})$/);
    const owner = match && await this.tokenOwner(match[1]);
    if (!owner) throw error(401, '请重新加入舰队。');
    this.throttle('act:' + owner.id, 72, 3000);
    const value = await this.body(request);
    this.synchronizeWorld();
    this.setSeen(owner);

    if (value.type === 'createShip') {
      const vesselId = this.createShip(owner, value);
      await this.flush();
      return json({ vesselId, world: this.snapshot() });
    }
    if (value.type === 'profile') {
      const profile = canonProfile(value);
      this.profiles.set(owner.id, profile);
      this.markChanged();
      await this.flush();
      return json({ profile, world: this.snapshot() });
    }

    const p = value.vesselId === undefined ? null : this.pilots.get(value.vesselId);
    if (!p || p.ownerId !== owner.id) throw error(403, '这架飞船不属于当前飞行员。');
    const transition = allowed => { if (!allowed.includes(p.phase)) throw error(409, '当前飞行状态不能执行此操作。'); };
    switch (value.type) {
      case 'launch': {
        transition(['ready', 'win', 'loss']);
        const ship = value.ship === undefined ? p.ship : canonShip(value.ship);
        this.synchronizeWorld();
        transition(['ready', 'win', 'loss']);
        p.state = this.freshState(p.id, ship, p.state.pulseBonusKmS);
        p.ship = ship;
        p.phase = 'playing'; p.startedAt = Date.now();
        break;
      }
      case 'design': {
        const ship = value.ship === undefined ? p.ship : canonShip(value.ship);
        if (['playing', 'paused'].includes(p.phase)) {
          // Swap the hull in place. Position, elapsed time and permanent boost all stay.
          p.ship = ship;
          rules.applyAction(p.state, p.id, { type: 'design', ...Hangar.stats(ship) }, { tick: p.state.tick });
        } else {
          transition(['ready', 'win', 'loss']);
          p.state = this.freshState(p.id, ship, p.state.pulseBonusKmS);
          p.ship = ship; p.phase = 'ready'; p.startedAt = 0;
        }
        break;
      }
      case 'boost': {
        const boostReceipt = this.applyBoost(p, value);
        await this.flush();
        return json({ vesselId: p.id, boostReceipt, world: this.snapshot() });
      }
      case 'pause': transition(['playing', 'paused']); p.phase = 'paused'; break;
      case 'resume': transition(['paused', 'playing']); p.phase = 'playing'; break;
      case 'return':
        if (['playing', 'paused'].includes(p.phase) && p.state.distance > 0) this.archive(p);
        p.state = this.freshState(p.id, p.ship, p.state.pulseBonusKmS);
        p.phase = 'ready'; p.startedAt = 0;
        break;
      case 'deleteShip':
        // Owners can retire their own hulls. Creation replays stop pointing at it, so a
        // retried build after a delete still starts a fresh ship instead of resurrecting.
        this.pilots.delete(p.id);
        for (const [key, created] of this.creations) if (created === p) this.creations.delete(key);
        this.broadcastShips.delete(p.id);
        break;
      default: throw error(400, '未知飞行操作。');
    }
    this.markChanged();
    await this.flush();
    return json({ vesselId: p.id, world: this.snapshot() });
  }

  stream(p, compact) {
    const encoder = new TextEncoder();
    const initial = this.snapshot();
    let self = this;
    const readable = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode('retry: 1500\n'));
        controller.enqueue(encoder.encode('data: ' + JSON.stringify(initial) + '\n\n'));
        if (compact) {
          if (self.compactClients === 0) {
            self.compactBase = initial.now;
            for (const pilot of initial.pilots) self.broadcastShips.set(pilot.id, pilot.ship);
          }
          self.compactClients++;
        }
        self.streams.set(controller, { compact });
        if (p) p.streams++;
        self.ctx.waitUntil(self.ctx.storage.setAlarm(Date.now() + TICK_MS));
      },
      cancel() {
        self.streams.delete(this);
        if (compact) { self.compactClients--; if (self.compactClients === 0) self.broadcastShips.clear(); }
        if (p) { p.streams--; p.seen = Date.now(); }
      },
    });
    return new Response(readable, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive', 'X-Accel-Buffering': 'no',
      },
    });
  }

  async fetch(request) {
    await this.load();
    const url = new URL(request.url);
    this.origin = url.origin;
    await this.ensureTick();
    const path = url.pathname;
    try {
      // Same-origin only: the page and the API are served from one Worker, so a cross-site
      // request is never legitimate here.
      if (request.headers.get('sec-fetch-site') === 'cross-site') throw error(403, '不支持的来源。');
      if (request.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Authorization, Content-Type' } });
      }
      this.throttle('api:' + (request.headers.get('cf-connecting-ip') || 'local'), 2400, 60000);

      if (path === '/api/fleet/art/config') {
        return json({ enabled: false, provider: 'off', notice: '本服务已关闭 AI 精绘。' });
      }
      if (path.startsWith('/api/fleet/art/')) throw error(503, '本服务已关闭 AI 精绘。');
      if (request.method === 'POST' && path === '/api/fleet/join') return await this.join(request);
      if (request.method === 'POST' && path === '/api/fleet/action') return await this.action(request);
      if (request.method === 'GET' && (path === '/api/fleet/world' || path === '/api/fleet/events')) {
        const p = await this.requestPilot(request);
        this.setSeen(p);
        if (path.endsWith('/events')) return this.stream(p, url.searchParams.get('compact') === '1');
        return json({ world: this.snapshot() });
      }
      throw error(404, '接口不存在。');
    } catch (err) {
      if (!err.status) console.error('Fleet request failed:', err.message);
      return json({ error: err.status ? err.message : '舰队服务暂时不可用。' }, err.status || 500);
    }
  }

  // Durable Objects keep their own timers through alarms, so ships advance even while no
  // request arrives.
  async alarm() {
    console.log('[tick] alarm fired, pilots=', this.pilots.size);
    await this.load();
    this.synchronizeWorld();
    this.notifyStreams();
    for (const [key, entry] of this.buckets) if (entry.until < Date.now()) this.buckets.delete(key);
    await this.flush();
    if (this.pilots.size) await this.ctx.storage.setAlarm(Date.now() + TICK_MS);
  }
}
