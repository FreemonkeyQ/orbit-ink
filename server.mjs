// Start with node server.mjs. PORT, HOST, ORBIT_DATA_DIR and ORBIT_PUBLIC_ORIGIN are optional.
import http from 'node:http';
import { createArtService } from './ai-art.mjs';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { promises as fs, createReadStream } from 'node:fs';
import { homedir, hostname, networkInterfaces } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(process.env.ORBIT_DATA_DIR || path.join(homedir(), '.orbit-ink'));
const dataFile = path.join(dataDir, 'fleet.json');
const host = process.env.HOST || '0.0.0.0';
const port = Number(process.env.PORT || 4173);
const publicOrigin = process.env.ORBIT_PUBLIC_ORIGIN ? new URL(process.env.ORBIT_PUBLIC_ORIGIN).origin : '';
const timeoutMs = 20000;
const bodyLimit = 196608;
const files = new Set(('index.html client.js rules.js logic.js deep-data.js cosmos.js deep-system.js deep-view.js expedition-map.js solar-map.js solar-bodies.js solar-geometry.js universe3d.js ship3d.js hull.js hangar.js icons.js avatars.js i18n.js style.css hangar.css ' +
  'practice-fleet.js body-search.js celestial-ui.js celestial-art.js celestial-volume-cpu.js celestial-volume-generator.js celestial-volume-generator-worker.js celestial-volume-worker.js celestial-volume.js assets/celestial-volumes.json assets/celestial-art.json assets/celestial-media.json instruments.css fleet.js fleet.css network.js multiplayer.js multiplayer.css').split(' '));
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.svg':'image/svg+xml', '.jpg':'image/jpeg',
  '.jpeg':'image/jpeg', '.png':'image/png', '.webp':'image/webp', '.woff2':'font/woff2', '.ico':'image/x-icon','.avif':'image/avif','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.bin':'application/octet-stream','.ktx2':'image/ktx2' };
const addresses = Object.values(networkInterfaces()).flat().filter(Boolean);
const hostnames = new Set(['localhost', '127.0.0.1', '[::1]', '0.0.0.0', hostname().toLowerCase(), host,
  ...addresses.map(a => a.family === 'IPv6' ? '[' + a.address + ']' : a.address)]);
if (publicOrigin) hostnames.add(new URL(publicOrigin).hostname);

const sandbox = vm.createContext({ window: {} });
for (const file of ['rules.js','hull.js','hangar.js']) {
  vm.runInContext(await fs.readFile(path.join(root,file),'utf8'), sandbox, {filename:file});
}
const rules = sandbox.OrbitRules;
const hangar = sandbox.window.Hangar;
const pilots = new Map();
const profiles = new Map(); // Pilot-facing identity per owner: display name and avatar index.
const owners = new Map(); // A pilot account. Holds the credential and presence, not any ship.
const byToken = new Map(); // Token digest -> owner account.
const creations = new Map(); // Durable creation IDs are indexed from their vessel records.
const listeners = new Map();
const buckets = new Map();
let changed = false;
let diskRevision = 0;
let savedRevision = 0;
let saving = null;
let accepting = true;
// The live service and a reopened saved flight both advance at one reference second
// per elapsed real second. Persist an applied wall-clock boundary with the state.
const worldScale=1;
let worldSimElapsed=0,worldTimeError=0,clockEpoch=Date.now(),clockTicks=0;
let joinUrl = publicOrigin + '/';
let lastSnapshotTime = 0;
let compactClients = 0;
let compactBase = 0;
// Canonical designs are immutable. Keep one shared reference per pilot for every compact stream.
const broadcastShips = new Map();

function error(status, message) { return Object.assign(new Error(message), { status }); }
function hash(token) { return createHash('sha256').update(token).digest('hex'); }
function markChanged() { changed = true; diskRevision++; }
function canonShip(value) {
  if (!value || !['falcon','drawing'].includes(value.type)) throw error(400,'未知机型。');
  const name = typeof value.name === 'string' ? value.name.trim() : '';
  if (!name || name.length > 24 || /[\u0000-\u001f\u007f]/.test(name)) throw error(400,'机名需为 1 至 24 字。');
  if (value.type === 'falcon') return {type:'falcon', name, strokes:[]};
  if (!Array.isArray(value.strokes) || !value.strokes.length || value.strokes.length > 500) throw error(400,'机体需有 1 至 500 笔。');
  let count = 0, length = 0, left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  const strokes = value.strokes.map(stroke => {
    if (!stroke || ![3,6,12].includes(stroke.width) || typeof stroke.color !== 'string' ||
        !/^#[a-f\d]{6}$/i.test(stroke.color) || !Array.isArray(stroke.points) ||
        !stroke.points.length || stroke.points.length > 3000) throw error(400,'笔画格式错误或超过 3000 点。');
    count += stroke.points.length;
    if (count > 12000) throw error(400,'每架飞行器最多 12000 个点。');
    let previous;
    const points = stroke.points.map(point => {
      if (!Array.isArray(point) || point.length !== 2 ||
          !point.every(Number.isInteger) || point[0]<0 || point[0]>640 || point[1]<0 || point[1]>334)
        throw error(400,'笔迹超出画板。');
      if (previous) length += Math.hypot(point[0]-previous[0], point[1]-previous[1]);
      previous = point;
      const r = stroke.width/2;
      left=Math.min(left,point[0]-r); right=Math.max(right,point[0]+r);
      top=Math.min(top,point[1]-r); bottom=Math.max(bottom,point[1]+r);
      return [point[0],point[1]];
    });
    return {color:stroke.color,width:stroke.width,points};
  });
  if (length < 42 || right-left < 20 || bottom-top < 14) throw error(400,'请再补几笔机身和机翼。');
  return {type:'drawing', name, strokes};
}
function canonProfile(value) {
  const username = typeof value?.username === 'string' ? value.username.trim() : '';
  if (!username || username.length > 24 || /[\u0000-\u001f\u007f]/.test(username)) throw error(400,'用户名需为 1 至 24 字。');
  if (!Number.isInteger(value.avatar) || value.avatar < 0 || value.avatar > 99) throw error(400,'头像编号需为 0 至 99。');
  let fallback='';for(const character of Array.from(username)){if(fallback.length+character.length>22)break;fallback+=character;}
  const fleetName = typeof value?.fleetName === 'string' && value.fleetName.trim() ? value.fleetName.trim() : fallback+'舰队';
  if (fleetName.length > 24 || /[\u0000-\u001f\u007f]/.test(fleetName)) throw error(400,'舰队名称需为 1 至 24 字。');
  return {fleetName, username, avatar:value.avatar};
}
function freshState(id, ship, bonusKmS=0) {
  const ctx = {tick:0};
  const s = rules.setup(ctx,[id]);
  s.rivals=[]; // Multiplayer uses actual pilots advancing in the same inertial frame.
  rules.applyAction(s,id,{type:'design', ...hangar.stats(ship)},ctx);
  return rules.applyStoredPulseBonus(s,bonusKmS);
}
function recordOwner(id, digest) {
  let o = owners.get(id);
  if (!o) { o = {id, digest:digest||null, online:false, seen:0, streams:0}; owners.set(id,o); }
  else if (digest && !o.digest) o.digest = digest;
  if (o.digest) byToken.set(o.digest,o);
  return o;
}
function record(obj) {
  const p = {...obj,ownerId:obj.ownerId||obj.id,boostReceipts:new Map(obj.boostReceipts||[]),
    seen:0,streams:0,online:false};
  pilots.set(p.id,p);
  // Older saves carried the credential on the primary vessel; promote it to an owner account.
  if (p.digest) recordOwner(p.ownerId, p.digest);
  if(p.creation)creations.set(p.ownerId+':'+p.creation.requestId,p);
  return p;
}
await fs.mkdir(dataDir,{recursive:true,mode:0o700});
try {
  const stored = JSON.parse(await fs.readFile(dataFile,'utf8'));
  if (![1,2,3,4,5].includes(stored.version) || !Array.isArray(stored.pilots)) throw new Error('未知的舰队存档版本');
  worldSimElapsed=Number(stored.worldSimElapsed)||0;
  worldTimeError=Number(stored.worldTimeError)||0;
  if(stored.version>=3 && Number.isFinite(stored.savedAt)) clockEpoch=Math.min(clockEpoch,stored.savedAt);
  for (const item of stored.pilots) {
    if (!item.id || ((!item.ownerId||item.ownerId===item.id)&&!item.digest) || !item.state || !item.ship) throw new Error('舰队存档不完整');
    if(item.state.physicsVersion>rules.physicsVersion)throw new Error('舰队存档需要更新版本的飞行引擎');
    if (stored.version===1 || ![7,8,rules.physicsVersion].includes(item.state.physicsVersion)) {
      // Earlier arcade distances had no units. Preserve identity, geometry and an explicitly versioned archive.
      item.legacyFlight={version:1,bestScore:item.bestScore,lastFlight:item.lastFlight,phase:item.phase,
        index:item.state.index,elapsed:item.state.elapsed};
      item.state=freshState(item.id,item.ship);item.phase='ready';item.lastFlight=null;item.bestScore=0;item.startedAt=0;
      markChanged();
    }
    const needsTelemetry=item.state.physicsVersion!==rules.physicsVersion || !Number.isFinite(item.state.pulseBonusKmS) || !item.ownerId;
    if(!rules.migrateFlight(item.state,item.phase))throw new Error('舰队航点资料不完整');
    if(needsTelemetry)markChanged();
    record(item);
  }
  // Accounts are separate from ships, so a vessel only needs its owner account to survive
  // a restart. Legacy saves carried the credential on an identity vessel; record() above
  // has already promoted those digests into owners.
  for(const o of stored.owners||[]) recordOwner(o.id,o.digest);
  for(const vessel of pilots.values()){
    if(!owners.has(vessel.ownerId))throw new Error('舰队缺少飞行员身份');
  }
  for(const [id,entry] of Object.entries(stored.profiles||{})){
    // Profiles belong to the account, not to a ship. A malformed profile must not take
    // the whole fleet down; the pilot can set it again.
    try { if(owners.has(id))profiles.set(id,canonProfile(entry)); } catch {}
  }
} catch (err) { if (err.code !== 'ENOENT') throw err; }

async function writeDisk() {
  while (savedRevision < diskRevision) {
    const revision = diskRevision;
    const rows = [...pilots.values()].map(({id,ownerId,digest,creation,boostReceipts,ship,state,phase,bestScore,lastFlight,startedAt,legacyFlight}) =>
      ({id,ownerId,digest,creation,boostReceipts:[...boostReceipts],ship,state,phase,bestScore,lastFlight,startedAt,legacyFlight}));
    const bytes = JSON.stringify({version:5,savedAt:clockEpoch+clockTicks*1000/rules.meta.tickRate,worldSimElapsed,worldTimeError,pilots:rows,
      profiles:Object.fromEntries(profiles),owners:[...owners.values()]});
    const tmp = path.join(dataDir, 'fleet-' + process.pid + '.tmp');
    await fs.writeFile(tmp,bytes,{mode:0o600});
    await fs.rename(tmp,dataFile);
    savedRevision = revision;
    // A continuously flying room needs a periodic checkpoint, not a write per simulation step.
    break;
  }
}
async function flush(targetRevision = diskRevision) {
  while (savedRevision < targetRevision) {
    if (!saving) saving = writeDisk().finally(() => { saving = null; });
    await saving;
  }
}

function sortedPilots() {
  return [...pilots.values()].sort((a,b) => rules.compareTravel(a.state,b.state) ||
    a.id.localeCompare(b.id));
}
function score(p) { return p.state.score; }
function snapshot() {
  // Wall-clock milliseconds with a monotonic tie-breaker for bursts in the same millisecond.
  const now = Math.max(Date.now(),lastSnapshotTime + .001);
  lastSnapshotTime = now;
  const rows = sortedPilots().map((p,i) => {
    const s = p.state;
    return {id:p.id,ownerId:p.ownerId,name:p.ship.name,ship:p.ship,distance:s.distance,index:s.index,progress:s.progress,
      nextIndex:s.nextIndex,transferTo:s.transferTo,visitedIds:s.visitedIds,legsCompleted:s.legsCompleted,legOdometerKm:s.legOdometerKm,
      physicsVersion:rules.physicsVersion,distanceKm:s.distanceKm,totalDistanceKm:s.totalDistanceKm,legTravelKm:s.legTravelKm,
      legDistanceKm:s.legDistanceKm,positionKm:s.positionKm,remainingKm:s.remainingKm,drivePhase:s.drivePhase,dwellTicks:s.dwellTicks,
      cruiseSpeedKmS:s.cruiseSpeedKmS,speedCeilingKmS:s.speedCeilingKmS,pulseCeilingKmS:s.pulseCeilingKmS,
      baseCruiseSpeedKmS:s.baseCruiseSpeedKmS,pulseBonusKmS:s.pulseBonusKmS,pulseStepKmS:s.pulseStepKmS,
      lastPulseGainKmS:s.lastPulseGainKmS,boostCost:s.boostCost,burnSeconds:s.burnSeconds,boostBlock:s.boostBlock,etaSeconds:rules.estimatedArrivalSeconds(s),
      properElapsed:s.properElapsed,simElapsed:s.simElapsed,timeScale:worldScale,acceleration:s.acceleration,
      speed:p.phase==='ready'?0:s.speed,elapsed:s.elapsed,boost:s.boost,energy:s.energy,cooldown:s.cooldown,
      pulseCount:s.pulseCount,rank:i+1,phase:p.phase,online:owners.get(p.ownerId)?.online??false,design:s.design,score:score(p),
      bestScore:p.bestScore,lastFlight:p.lastFlight,startedAt:p.startedAt || 0};
  });
  return {pilots:rows,totalDistance:raceLength,totalDistanceKm:raceLength,now,joinUrl,physicsVersion:rules.physicsVersion,
    profiles:Object.fromEntries(profiles),
    frame:'solar-inertial',simElapsed:worldSimElapsed,timeScale:worldScale,timeMode:'fixed'};
}
const raceLength = rules.setup({tick:0},['pilot']).totalDistance;
function archive(p) {
  const rank = sortedPilots().findIndex(other=>other===p)+1;
  p.lastFlight = {outcome:p.phase, index:p.state.index,nextIndex:p.state.nextIndex,visitedIds:p.state.visitedIds,elapsed:p.state.elapsed,rank,
    score:score(p),distance:p.state.distance,distanceKm:p.state.distanceKm,simElapsed:p.state.simElapsed,properElapsed:p.state.properElapsed,physicsVersion:rules.physicsVersion,pulseCount:p.state.pulseCount,pulseBonusKmS:p.state.pulseBonusKmS,at:Date.now(),startedAt:p.startedAt};
  p.bestScore = Math.max(p.bestScore,p.lastFlight.score);
}
function setSeen(p) {
  if (p) {
    p.seen = Date.now();
    if (!p.online) { p.online = true; changed=true; }
  }
}
function notifyStreams() {
  if (!changed || !listeners.size) return;
  changed=false;
  const world = snapshot();
  let compactPacket, fullPacket;
  if (compactClients) {
    const rows = world.pilots.map(pilot => {
      if (broadcastShips.get(pilot.id) !== pilot.ship) {
        broadcastShips.set(pilot.id,pilot.ship);
        return pilot;
      }
      const {ship,...telemetry} = pilot;
      return telemetry;
    });
    compactPacket = ssePacket({...world,pilots:rows,base:compactBase});
    compactBase = world.now;
  }
  if (listeners.size > compactClients) fullPacket = ssePacket(world);
  for (const [stream,compact] of listeners) {
    if (stream.writableLength > 512*1024) stream.destroy();
    else stream.write(compact ? compactPacket : fullPacket);
  }
}

function synchronizeWorld(now=Date.now()) {
  const until=Math.max(clockTicks,Math.floor((now-clockEpoch)*rules.meta.tickRate/1000));
  const ticks=until-clockTicks;
  if(ticks===0)return;
  clockTicks=until;
  const seconds=ticks/rules.meta.tickRate;
  const increment=seconds-worldTimeError,next=worldSimElapsed+increment;
  worldTimeError=(next-worldSimElapsed)-increment;worldSimElapsed=next;
  const finished=[];
  for(const p of pilots.values()) {
    if(p.phase!=='playing')continue;
    rules.advanceRealSeconds(p.state,seconds);
    p.phase=p.state.phase;
    if(p.phase!=='playing')finished.push(p);
    markChanged();
  }
  for(const p of finished)archive(p);
}
synchronizeWorld();
const clock=setInterval(synchronizeWorld,30);
const broadcaster = setInterval(notifyStreams,250);
const checkpoint = setInterval(() => {
  flush().catch(err=>console.error('Flight checkpoint failed:',err.message));
  for (const [key,entry] of buckets) if (entry.until<Date.now()) buckets.delete(key);
},3000);
const ping = setInterval(()=>{
  for(const [res] of listeners) {
    if (res.writableLength > 512*1024) res.destroy();
    else res.write(': heartbeat\n\n');
  }
},10000);

function throttle(key,limit,windowMs) {
  const now = Date.now();
  let b = buckets.get(key);
  if (!b || b.until<=now) { b = {count:0,until:now+windowMs}; buckets.set(key,b); }
  if (++b.count > limit) throw error(429,'操作过于频繁，请稍后再试。');
}
async function body(req) {
  if (!/^application\/json\b/i.test(req.headers['content-type']||'')) throw error(415,'请提交 JSON 请求。');
  if (Number(req.headers['content-length']) > bodyLimit) throw error(413,'机体文件过大。');
  const chunks=[]; let bytes=0;
  for await (const chunk of req) {
    bytes += chunk.length;
    if (bytes > bodyLimit) throw error(413,'机体文件过大。');
    chunks.push(chunk);
  }
  let result;
  try { result=JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw error(400,'JSON 格式错误。'); }
  if (!result || typeof result !== 'object' || Array.isArray(result)) throw error(400,'需要 JSON 对象。');
  return result;
}
function tokenOwner(token) {
  return typeof token==='string' && /^[A-Za-z0-9_-]{43}$/.test(token) ? byToken.get(hash(token)):undefined;
}
function requestPilot(req) {
  const bearer = (req.headers.authorization||'').match(/^Bearer ([A-Za-z0-9_-]{43})$/);
  if (bearer) return tokenOwner(bearer[1]);
  const cookie=(req.headers.cookie||'').match(/(?:^|;\s*)orbit_session=([A-Za-z0-9_-]{43})(?:;|$)/);
  return cookie ? tokenOwner(cookie[1]) : undefined;
}
function json(res,status,object) {
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
  res.end(JSON.stringify(object));
}
async function join(req,res) {
  const value=await body(req);
  let token=value.token,owner,created=false;
  if (!token) {
    const saved=(req.headers.cookie||'').match(/(?:^|;\s*)orbit_session=([A-Za-z0-9_-]{43})(?:;|$)/);
    if (saved && tokenOwner(saved[1])) token=saved[1];
  }
  if (token !== undefined && token !== null && token !== '') {
    owner=tokenOwner(token);
    if (!owner) throw error(401,'身份已失效，请重新加入。');
  } else {
    throttle('new:'+req.socket.remoteAddress,20,60000);
    token=randomBytes(32).toString('base64url');
    // An account holds the credential. A ship is only created when the pilot draws one.
    owner=recordOwner(randomUUID(),hash(token));
    created=true;
    markChanged();
  }
  setSeen(owner);
  await flush();
  const secure = publicOrigin.startsWith('https:') ? '; Secure' : '';
  res.setHeader('Set-Cookie','orbit_session='+token+'; Path=/api/fleet; HttpOnly; SameSite=Strict; Max-Age=31536000'+secure);
  json(res,200,{id:owner.id,token,created,world:snapshot()});
}
function requestKey(value,required=false) {
  if(value===undefined && !required)return null;
  if(typeof value!=='string'||!/^[A-Za-z0-9_.:-]{1,128}$/.test(value))throw error(400,'操作标识格式错误。');
  return value;
}
async function createShip(owner,value) {
  const requestId=requestKey(value.clientRequestId,true);
  if(value.launch!==undefined && typeof value.launch!=='boolean')throw error(400,'发射选项无效。');
  const launch=value.launch===true,base=canonShip(value.ship);
  const fingerprint=hash(JSON.stringify([base,value.ship.artId||null,launch]));
  const key=owner.id+':'+requestId;
  function prior() {
    const created=creations.get(key);
    if(created && created.creation.fingerprint!==fingerprint)throw error(409,'同一个操作标识已用于另一项建造。');
    return created;
  }
  const existing=prior();
  if(existing)return existing.id;
  const ship=await art.attach(owner.id,base,value.ship);
  // An overlapping request may have finished during asynchronous art validation.
  const previous=prior();
  if(previous)return previous.id;
  synchronizeWorld();
  const id=randomUUID();
  record({id,ownerId:owner.id,creation:{requestId,fingerprint},ship,state:freshState(id,ship),
    phase:launch?'playing':'ready',bestScore:0,lastFlight:null,startedAt:launch?Date.now():0});
  markChanged();
  return id;
}
function applyBoost(vessel,value) {
  const id=requestKey(value.clientRequestId),count=value.count===undefined?1:value.count;
  if(!Number.isInteger(count)||count<1||count>100)throw error(400,'每批需含 1 至 100 次脉冲。');
  const previous=id&&vessel.boostReceipts.get(id);
  if(previous){
    if(previous.requestedCount!==count)throw error(409,'同一个脉冲标识不能更改点击数。');
    return previous;
  }
  const s=vessel.state;
  if(vessel.phase!=='playing' || !rules.validateAction(s,vessel.id,{type:'boost',count}))
    throw error(409,'飞船当前不能增推。');
  const before=s.pulseCount;
  rules.applyAction(s,vessel.id,{type:'boost',count},{tick:s.tick});
  const receipt={clientRequestId:id,requestedCount:count,appliedCount:s.pulseCount-before,
    gainKmS:s.lastPulseGainKmS,pulseBonusKmS:s.pulseBonusKmS};
  // Mutate before yielding. The receipt and its associated flight state are then
  // committed to the same atomic snapshot before the HTTP acknowledgement.
  if(id)vessel.boostReceipts.set(id,receipt);
  markChanged();
  return receipt;
}
async function action(req,res) {
  const match=(req.headers.authorization||'').match(/^Bearer ([A-Za-z0-9_-]{43})$/);
  const owner=match && tokenOwner(match[1]);
  if (!owner) throw error(401,'请重新加入舰队。');
  throttle('act:'+owner.id,72,3000);
  const value=await body(req);
  synchronizeWorld();
  setSeen(owner);
  if(value.type==='createShip'){
    const vesselId=await createShip(owner,value);
    await flush();
    return json(res,200,{vesselId,world:snapshot()});
  }
  if(value.type==='profile'){
    const profile=canonProfile(value);
    profiles.set(owner.id,profile);
    markChanged();
    await flush();
    return json(res,200,{profile,world:snapshot()});
  }
  const p=value.vesselId===undefined?null:pilots.get(value.vesselId);
  if(!p||p.ownerId!==owner.id)throw error(403,'这架飞船不属于当前飞行员。');
  const transition = (allowed) => {
    if (!allowed.includes(p.phase)) throw error(409,'当前飞行状态不能执行此操作。');
  };
  switch (value.type) {
    case 'launch': {
      transition(['ready','win','loss']);
      const ship=value.ship===undefined ? p.ship : await art.attach(owner.id,canonShip(value.ship),value.ship);
      synchronizeWorld();
      transition(['ready','win','loss']);
      p.state=freshState(p.id,ship,p.state.pulseBonusKmS); p.ship=ship;
      p.phase='playing'; p.startedAt=Date.now();
      break;
    }
    case 'design': {
      const ship=value.ship===undefined ? p.ship : await art.attach(owner.id,canonShip(value.ship),value.ship);
      if(['playing','paused'].includes(p.phase)){
        // Swap the hull in place. Position, elapsed time and permanent boost all stay.
        p.ship=ship;
        rules.applyAction(p.state,p.id,{type:'design',...hangar.stats(ship)},{tick:p.state.tick});
      }else{
        transition(['ready','win','loss']);
        p.state=freshState(p.id,ship,p.state.pulseBonusKmS); p.ship=ship; p.phase='ready'; p.startedAt=0;
      }
      break;
    }
    case 'boost': {
      const boostReceipt=applyBoost(p,value);
      // Retried successful commands may arrive after a return or a new launch.
      // They replay their receipt alongside today's fleet, without another burn.
      await flush();
      return json(res,200,{vesselId:p.id,boostReceipt,world:snapshot()});
    }
    case 'pause': transition(['playing','paused']); p.phase='paused'; break;
    case 'resume': transition(['paused','playing']); p.phase='playing'; break;
    case 'return':
      if (['playing','paused'].includes(p.phase) && p.state.distance>0) archive(p);
      p.state=freshState(p.id,p.ship,p.state.pulseBonusKmS); p.phase='ready'; p.startedAt=0; break;
    case 'deleteShip':
      // Owners can retire their own hulls. Creation replays stop pointing at it, so a
      // retried build after a delete still starts a fresh ship instead of resurrecting.
      pilots.delete(p.id);
      for(const [key,created] of creations) if(created===p)creations.delete(key);
      broadcastShips.delete(p.id);
      break;
    default: throw error(400,'未知飞行操作。');
  }
  markChanged();
  await flush();
  json(res,200,{vesselId:p.id,world:snapshot()});
}
function ssePacket(world) {
  return Buffer.from('data: '+JSON.stringify(world)+'\n\n');
}
function stream(res,p,compact) {
  res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-cache, no-transform',
    'Connection':'keep-alive','X-Accel-Buffering':'no'});
  const initial = snapshot();
  res.write('retry: 1500\n');
  res.write(ssePacket(initial));
  if (compact) {
    if (compactClients === 0) {
      compactBase = initial.now;
      for (const pilot of initial.pilots) broadcastShips.set(pilot.id,pilot.ship);
    }
    compactClients++;
  }
  listeners.set(res,compact);
  if (p) p.streams++;
  res.on('close',()=>{
    listeners.delete(res);
    if (compact) {
      compactClients--;
      if (compactClients === 0) broadcastShips.clear();
    }
    if (p) { p.streams--; p.seen=Date.now(); }
  });
}
function checkOrigin(req,res) {
  let authority;
  try { authority=new URL('http://'+req.headers.host); } catch { throw error(403,'不支持的主机。'); }
  if (!hostnames.has(authority.hostname) || req.headers['sec-fetch-site']==='cross-site')
    throw error(403,'不支持的来源。');
  if (!req.headers.origin) return;
  let source;
  try { source=new URL(req.headers.origin); } catch { throw error(403,'不支持的来源。'); }
  if (!['http:','https:'].includes(source.protocol) || source.hostname!==authority.hostname ||
      (publicOrigin && !hostnames.has(source.hostname))) throw error(403,'来源与服务器不符。');
  res.setHeader('Access-Control-Allow-Origin',source.origin);
  res.setHeader('Access-Control-Allow-Credentials','true');
  res.setHeader('Vary','Origin');
}
async function staticFile(req,res,pathname) {
  if (!['GET','HEAD'].includes(req.method)) throw error(405,'请求方法不支持。');
  const name=pathname==='/'?'index.html':pathname.slice(1);
  if (!files.has(name) && !/^assets\/(?:[\w-]+\/)*[\w-]+\.(jpg|jpeg|webp|png|svg|ico|woff2|avif|glb|gltf|bin|ktx2)$/i.test(name)) throw error(404,'文件不存在。');
  const file=path.join(root,name);
  let stat;
  try { stat=await fs.lstat(file); } catch { throw error(404,'文件不存在。'); }
  if (!stat.isFile() || await fs.realpath(file)!==file) throw error(404,'文件不存在。');
  if (name==='index.html') {
    // The shared airspace is opt-in. Only a page served by this service may reach it, so the
    // marker is injected here. A statically hosted copy has no marker and stays in its own
    // local practice hangar without ever probing for a service.
    const html=(await fs.readFile(file,'utf8')).replace('<head>','<head><meta name="orbit-ink-network" content="on">');
    const bytes=Buffer.from(html,'utf8');
    res.writeHead(200,{'Content-Type':mime['.html'],'Content-Length':bytes.length,'Cache-Control':'no-cache'});
    return req.method==='HEAD'?res.end():res.end(bytes);
  }
  res.writeHead(200,{'Content-Type':mime[path.extname(file)],'Content-Length':stat.size,'Cache-Control':'no-cache'});
  if (req.method==='HEAD') return res.end();
  const source=createReadStream(file);
  source.on('error',()=>res.destroy());
  res.on('close',()=>source.destroy());
  source.pipe(res);
}
const art=createArtService({dataDir,canonShip,requestPilot,json,body});
const server=http.createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','same-origin');
  try {
    if(!accepting) throw error(503,'服务器正在保存航行记录。');
    checkOrigin(req,res);
    const url=new URL(req.url,'http://localhost');
    const pathname=url.pathname;
    if (!pathname.startsWith('/api/fleet/')) return await staticFile(req,res,pathname);
    if (req.method==='OPTIONS') {
      res.writeHead(204,{'Access-Control-Allow-Methods':'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Max-Age':'600'});
      return res.end();
    }
    throttle('api:'+req.socket.remoteAddress,2400,60000);
    if (pathname.startsWith('/api/fleet/art/') && await art.handle(req,res,pathname)) return;
    if(req.method==='POST' && pathname==='/api/fleet/join') return await join(req,res);
    if(req.method==='POST' && pathname==='/api/fleet/action') return await action(req,res);
    if(req.method==='GET' && ['/api/fleet/world','/api/fleet/events'].includes(pathname)) {
      const owner=requestPilot(req);
      setSeen(owner);
      if(pathname.endsWith('/events')) return stream(res,owner,url.searchParams.get('compact')==='1');
      return json(res,200,{world:snapshot()});
    }
    throw error(404,'接口不存在。');
  } catch(err) {
    if (!err.status) console.error('Fleet request failed:',err.message);
    if(!res.headersSent && !res.destroyed) json(res,err.status||500,{error:err.status?err.message:'舰队服务暂时不可用。'});
    else if(!res.writableEnded) res.destroy();
  }
});
server.requestTimeout=15000;
server.headersTimeout=10000;
server.listen(port,host,()=>{
  const localPort=server.address().port;
  const lan = addresses.find(a=>!a.internal && a.family==='IPv4');
  const shareHost = host==='0.0.0.0' || host==='::' ? (lan?.address || 'localhost') : host;
  joinUrl = publicOrigin ? publicOrigin + '/' : 'http://' + shareHost + ':' + localPort + '/';
  console.log('本机 http://localhost:'+localPort+'/');
  for(const a of addresses.filter(a=>!a.internal && a.family==='IPv4'))
    console.log('局域网 http://'+a.address+':'+localPort+'/');
  console.log('舰队存档 '+dataFile);
});
async function shutdown() {
  if (!accepting) return;
  accepting=false;
  clearInterval(clock); clearInterval(ping); clearInterval(checkpoint); clearInterval(broadcaster);
  for(const res of listeners.keys()) res.end();
  server.close();
  synchronizeWorld();
  markChanged();
  try { await flush(); } catch(err) { console.error('Final checkpoint failed:',err.message); process.exitCode=1; }
  server.closeIdleConnections();
}
process.on('SIGTERM',shutdown);
process.on('SIGINT',shutdown);
