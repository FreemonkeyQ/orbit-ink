(() => {
'use strict';
// Standalone OpenMotion logic. rules.js wraps these same declarations for classic-script browsers.
const meta = {minPlayers:1,maxPlayers:1,tickRate:30,serverTick:true};
const C = 299792.458; // km/s, exact
const AU = 149597870.7;
const LY = C * 31557600; // IAU Julian year
const G = 9.80665; // standard gravity, m/s²
const rad = Math.PI/180;
function ecliptic(name,radiusAU,longitude) {
  const angle=longitude*rad, y=radiusAU*AU*Math.sin(angle), tilt=23.4393*rad;
  return {name,x:radiusAU*AU*Math.cos(angle),y:y*Math.cos(tilt),z:y*Math.sin(tilt)};
}
function sky(name,distanceLY,ra,dec) {
  const d=distanceLY*LY, cos=Math.cos(dec*rad);
  return {name,x:d*cos*Math.cos(ra*rad),y:d*cos*Math.sin(ra*rad),z:d*Math.sin(dec*rad)};
}
// JPL Horizons, 2026-12-04 00:00 TDB: heliocentric geometric positions in km,
// ICRF equatorial orientation. Regions use representative rendezvous points.
const legacyWaypoints = [
  {name:'地球',x:46889313.18417598,y:128277143.9103266,z:55605500.70785058},
  {name:'月球',x:46512216.11259664,y:128197716.0535971,z:55541870.41663673},
  ecliptic('小行星带',2.60,48),
  {name:'火星',x:-105951793.4206878,y:197966815.3521953,z:93660302.77990349},
  {name:'金星',x:-11335997.87371248,y:97320232.03124169,z:44509046.39614317},
  {name:'水星',x:-58892286.39804762,y:-17694434.00674582,z:-3349033.030384244},
  {name:'灶神星',x:314998426.8203292,y:200003604.9147012,z:38473576.73973587},
  {name:'谷神星',x:-58820292.83447941,y:346648780.9647248,z:175482651.9872258},
  {name:'哈雷彗星',x:-2890303315.387936,y:4356993618.694737,z:283665537.9577969},
  {name:'木星',x:-575285872.4574676,y:501700198.8953254,z:229045996.910079},
  {name:'土星',x:1371178403.664846,y:314213199.1414773,z:70731492.28632194},
  {name:'天王星',x:1302127563.649356,y:2387083562.222868,z:1027044603.154094},
  {name:'海王星',x:4461897243.815411,y:259950050.6536637,z:-4680857.310998437},
  {name:'冥王星',x:3012224203.265259,y:-3861802395.812519,z:-2112617498.681611},
  ecliptic('柯伊伯带',45,287),
  ecliptic('日球层顶',122,298),ecliptic('奥尔特云',2000,310),
  sky('比邻星',4.2465,217.429,-62.680),sky('天狼星',8.60,101.287,-16.716),
  sky('猎户座大星云',1500,83.82,-5.39),sky('银河系边缘',30000,86.405,28.936),
  sky('大麦哲伦云',160000,80.89,-69.76),sky('仙女座星系',2.5e6,10.685,41.269),
  sky('三角座星系',3e6,23.462,30.660),sky('本星系群边缘',4e6,40,45),
  sky('M81 星系群',11.6e6,148.888,69.065),sky('半人马座 A 星系群',12e6,201.365,-43.019),
  sky('室女座星系团',54e6,187.706,12.391)
];
const physicsVersion = 4;
const legacyWaypointNames = legacyWaypoints.map(p => p.name);
// Stable names identify bodies across route revisions. Order all meeting points
// by their actual heliocentric radii at the fixed epoch, including regions.
const radiusKm=p=>Math.hypot(p.x,p.y,p.z);
const waypoints = [{name:'太阳',x:0,y:0,z:0}, ...legacyWaypoints]
  .sort((a,b)=>radiusKm(a)-radiusKm(b)).map(point=>({...point,id:point.name}));
const indexByName=new Map(waypoints.map((point,index)=>[point.name,index]));
const lunarLegIndex = indexByName.get('月球');
const defaultDesign={speed:21.6,efficiency:84,stability:91};
const comparisonDesign=Object.freeze({speed:15,efficiency:90,stability:78});
const pulseStepKmS=.010;
const pulseThrustRatio=2.4;
function extraThrustRatio(design) { return (pulseThrustRatio-1)*(.80+.10*design.efficiency/84+.10*design.stability/91); }
function nominalAcceleration(design) { return G*(.38+.62*(design.speed-8)/13.6); }
// Source records have different reference frames. These are engineering bounds for
// a stationary waypoint chart, not claims about an actual geocentric/solar orbit.
const flightReferences = {
  apollo10EarthEntryKmS:24791*.00044704,
  apollo11InjectionKmS:35545.6*.0003048,
  apollo11CoastSeconds:73*3600+5*60+34.83,
  voyager1HeliocentricKmS:17,
  parkerSolarPerihelionKmS:430000*.00044704
};
function speedCeilingKmS(index) {
  return index===lunarLegIndex?flightReferences.apollo10EarthEntryKmS:flightReferences.parkerSolarPerihelionKmS;
}
function cruiseSpeedKmS(design,index) {
  const nominal=index===lunarLegIndex?384400/flightReferences.apollo11CoastSeconds:flightReferences.voyager1HeliocentricKmS;
  // The standard shuttle sits at design speed 21.6 and must keep its measured 17 km/s baseline.
  // Hull geometry then spreads cruise settings much wider either side, so a blunt hull and a
  // long pointed one fly visibly different races rather than nearly the same one.
  const k=1+.05*(design.speed-21.6);
  return nominal*Math.max(.3,Math.min(1.6,k));
}
function pulseCeilingKmS(design,index) {
  return speedCeilingKmS(index);
}
function targetSpeed(s) {
  const profile=profileIndex(s);
  return Math.min(speedCeilingKmS(profile),cruiseSpeedKmS(s.design,profile)+(s.pulseBonusKmS||0));
}
function applyStoredPulseBonus(s,bonusKmS) {
  if(Number.isFinite(bonusKmS) && bonusKmS>=0)s.pulseBonusKmS=Math.min(flightReferences.parkerSolarPerihelionKmS,bonusKmS);
  telemetry(s);
  return s;
}
const gamma=q=>Math.hypot(1,q);
const kinetic=q=>q*q/(gamma(q)+1); // gamma-1, free of low-velocity cancellation
const qFromBeta=beta=>beta/Math.sqrt((1-beta)*(1+beta));
function segment(from,to,startKm=0) {
  const origin=waypoints[from],point=waypoints[to];
  const delta=[point.x-origin.x,point.y-origin.y,point.z-origin.z];
  const distanceKm=Math.hypot(...delta);
  return {from,to,startKm,distanceKm,unit:delta.map(n=>n/distanceKm),timeScale:1};
}
function buildLegs(stops) {
  let startKm=0;
  return stops.slice(1).map((point,i)=>{
    const leg=segment(indexByName.get(stops[i].name),indexByName.get(point.name),startKm);
    startKm+=leg.distanceKm;
    return leg;
  });
}
const legs=buildLegs(waypoints);
const totalDistanceKm=legs.at(-1).startKm+legs.at(-1).distanceKm;
const legacyLegs=buildLegs(legacyWaypoints);
const transfers=new Map(legacyLegs.map(leg=>[leg.from*waypoints.length+leg.to,leg]));
function activeLeg(s) {
  if(!s)return undefined;
  const to=s.transferTo;
  let leg=legs[s.index];
  if(Number.isInteger(to) && waypoints[to] && to!==s.index && waypoints[s.index]) {
    const key=s.index*waypoints.length+to;
    if(!transfers.has(key))transfers.set(key,segment(s.index,to));
    leg=transfers.get(key);
  }
  // Each saved vessel keeps its own odometer through off-route transfers.
  return leg && Number.isFinite(s.legOdometerKm) && s.legOdometerKm!==leg.startKm ?
    {...leg,startKm:s.legOdometerKm} : leg;
}
function skipVisitedStops(s) {
  // Only migrated vessels may already have visited stops farther out than
  // their current destination. Continue to the first unvisited outward stop.
  const visited=s.visitedIds;
  let next=s.index+1;
  while(next<legs.length && visited.includes(waypoints[next].id))next++;
  if(next<waypoints.length && next!==s.index+1)s.transferTo=next;
}
function profileIndex(s) {
  const leg=activeLeg(s);
  if(!leg)return 0;
  return (leg.from===lunarLegIndex && leg.to===lunarLegIndex+1) ||
    (leg.to===lunarLegIndex && leg.from===lunarLegIndex+1) ? lunarLegIndex : 0;
}
function unboostedSpeedAtKm(design,index,travelledKm,remainingKm) {
  if(!legs[index])return 0;
  const range=Math.max(0,Math.min(travelledKm,remainingKm));
  const kineticEnergy=nominalAcceleration(design)/1000*range/(C*C);
  const q=Math.sqrt(kineticEnergy*(2+kineticEnergy));
  return Math.min(cruiseSpeedKmS(design,index),C*q/gamma(q));
}
function traveler(design) {
  return {physicsVersion,design:{...design},index:0,nextIndex:1,visitedIds:[waypoints[0].id],
    legsCompleted:0,progress:0,distance:0,distanceKm:0,
    totalDistance:totalDistanceKm,totalDistanceKm,legDistanceKm:legs[0].distanceKm,legTravelKm:0,
    remainingKm:legs[0].distanceKm,remainingError:0,travelError:0,simError:0,properError:0,positionKm:{x:0,y:0,z:0},
    timeScale:1,cruiseSpeedKmS:cruiseSpeedKmS(design,0),speedCeilingKmS:speedCeilingKmS(0),simElapsed:0,properElapsed:0,elapsed:0,
    properVelocityC:0,speed:0,acceleration:0,drivePhase:'thrust',dwellTicks:0,
    burnSeconds:0,boost:0,boostBlock:null,pulseCeilingKmS:pulseCeilingKmS(design,0),
    boostCost:0,energy:100,cooldown:0,pulseTick:null,pulseCount:0,pulseBonusKmS:0,
    pulseStepKmS,lastPulseGainKmS:0,baseCruiseSpeedKmS:cruiseSpeedKmS(design,0),score:0};
}
function setup(ctx,ids) {
  const selfId=ids[0]||'player-1',startTick=ctx.tick||0;
  return {...traveler(defaultDesign),selfId,startTick,tick:startTick,rank:1,result:null,phase:'playing',
    players:{[selfId]:{id:selfId,x:0,z:0,connected:true}},
    rivals:[['雨燕号',20.8],['白鲸号',19.5],['天琴号',18.2]].map(([name,speed])=>
      ({...traveler({speed,efficiency:80,stability:80}),name}))};
}
function valid(n,lo,hi){return Number.isFinite(n)&&n>=lo&&n<=hi;}
function validateAction(s,id,action) {
  if(!action||typeof action!=='object'||id!==s.selfId)return false;
  if(action.type==='restart')return s.phase!=='playing';
  // A hull can be swapped in place while flying or paused. The flight keeps its position,
  // elapsed time and permanent boost; only the design-derived performance changes.
  if(action.type==='design')return (s.phase==='playing'||s.phase==='paused') &&
    valid(action.speed,8,28) && valid(action.efficiency,0,100)&&valid(action.stability,0,100);
  if(s.phase!=='playing')return false;
  if(action.type==='boost'){
    const count=action.count===undefined?1:action.count;
    return Number.isInteger(count)&&count>=1&&count<=100&&boostBlock(s)===null;
  }
  return false;
}
// Retained for saved clients. One reference second always elapses per real second.
function recommendedTimeScale(){return 1;}

function nominalArrivalSeconds(s) {
  const leg=activeLeg(s);
  if(!leg || !s.design)return 0;
  const distance=Math.max(0,s.remainingKm??(leg.distanceKm-s.legTravelKm));
  const a=nominalAcceleration(s.design)/1000;
  const q=s.properVelocityC??qFromBeta(Math.max(0,s.speed||0)/C);
  const stop=C*C/a*kinetic(q);
  if(s.drivePhase==='brake'||distance<=stop*(1+1e-12))return q*C/a;
  const kPeak=kinetic(q)+a*(distance-stop)/(2*C*C);
  const qPeak=Math.max(q,Math.min(Math.sqrt(kPeak*(2+kPeak)),qFromBeta(targetSpeed(s)/C)));
  if(qPeak<=0)return 0;
  const accelRange=C*C/a*(kinetic(qPeak)-kinetic(q));
  const brakeRange=C*C/a*kinetic(qPeak);
  const cruiseRange=Math.max(0,distance-accelRange-brakeRange);
  const dwell=(s.dwellTicks||0)/meta.tickRate;
  return dwell+C/a*(2*qPeak-q)+cruiseRange*gamma(qPeak)/(C*qPeak);
}
function estimatedArrivalSeconds(s) {
  if(!activeLeg(s) || !s.design)return 0;
  if(!(s.burnSeconds>0))return nominalArrivalSeconds(s);
  // The current finite burn is already committed. Project it through the same
  // governor and braking events as live flight; assume no additional commands.
  const predicted={...s,properVelocityC:s.properVelocityC??qFromBeta((s.speed||0)/C)};
  const unused=flight(predicted,s.burnSeconds,true);
  if(predicted.index!==s.index)return s.burnSeconds-unused;
  return s.burnSeconds+nominalArrivalSeconds(predicted);
}
function boostBlock(s) {
  if(['brake','dwell','complete'].includes(s.drivePhase))return s.drivePhase;
  return targetSpeed(s)>=speedCeilingKmS(profileIndex(s))-1e-12?'limit':null;
}
function telemetry(s) {
  const leg=activeLeg(s), point=waypoints[s.index], profile=profileIndex(s);
  s.nextIndex=leg?.to??s.index;
  s.legDistanceKm=leg?.distanceKm||0;
  s.baseCruiseSpeedKmS=leg?cruiseSpeedKmS(s.design,profile):0;
  s.cruiseSpeedKmS=leg?targetSpeed(s):0;
  s.speedCeilingKmS=leg?speedCeilingKmS(profile):0;
  s.pulseCeilingKmS=leg?pulseCeilingKmS(s.design,profile):0;
  s.progress=leg?Math.min(1,s.legTravelKm/leg.distanceKm):1;
  s.distance=s.distanceKm=(s.legOdometerKm??leg?.startKm??totalDistanceKm)+(leg?s.legTravelKm:0);
  // Use the nearer endpoint as origin to preserve local displacements near a waypoint.
  const approaching=leg && s.legTravelKm>leg.distanceKm/2;
  const origin=approaching?waypoints[leg.to]:point;
  const along=approaching?-s.remainingKm:s.legTravelKm;
  s.positionKm=leg?{
    x:origin.x+leg.unit[0]*along,y:origin.y+leg.unit[1]*along,z:origin.z+leg.unit[2]*along
  }:{x:point.x,y:point.y,z:point.z};
  s.speed=C*s.properVelocityC/gamma(s.properVelocityC);
  s.boostBlock=boostBlock(s);
  s.score=Math.floor((s.legsCompleted+(leg?s.progress:0))*10000);
}
function arrive(s) {
  const leg=activeLeg(s);
  if(Number.isFinite(s.legOdometerKm))s.legOdometerKm+=leg.distanceKm;
  s.legsCompleted=(s.legsCompleted??s.index)+1;
  s.index=leg.to;delete s.transferTo;
  const arrived=waypoints[s.index].id;
  if(!s.visitedIds?.includes(arrived))s.visitedIds=[...(s.visitedIds||[]),arrived];
  if(Number.isFinite(s.legOdometerKm))skipVisitedStops(s);
  s.legTravelKm=0; s.remainingError=0; s.travelError=0; s.remainingKm=activeLeg(s)?.distanceKm||0;
  s.properVelocityC=0; s.acceleration=0; s.boost=0; s.burnSeconds=0; s.pulseTick=null;
  s.drivePhase=s.index===legs.length?'complete':'dwell';
  s.dwellTicks=s.drivePhase==='dwell'?12:0;
}
// Integrate one constant proper-acceleration arc over a coordinate-time interval.
// q = gamma*v/c is linear in t. The quotient form of dx works for both signs of a.
function add(s,key,carry,value) {
  const adjusted=value-(s[carry]||0), sum=s[key]+adjusted;
  s[carry]=(sum-s[key])-adjusted;
  s[key]=sum;
}
function arc(s,dt,q1,a) {
  const q0=s.properVelocityC, g0=gamma(q0),g1=gamma(q1);
  const dx=C*dt*(q0+q1)/(g0+g1);
  const dTau=a===0?dt/g0:2*C/a*Math.atanh((q1-q0)/(g0+g1));
  add(s,'properElapsed','properError',Math.abs(q1-q0)<1e-12 ? dt/((g0+g1)/2) : dTau);
  add(s,'legTravelKm','travelError',dx); add(s,'remainingKm','remainingError',-dx);
  s.properVelocityC=q1;s.acceleration=a*1000;
}
function flight(s,dt,pulsing) {
  if(s.remainingKm<=0 && s.properVelocityC===0){arrive(s);return dt;}
  const b=nominalAcceleration(s.design)/1000;
  const cap=qFromBeta(targetSpeed(s)/C), thrust=b*(pulsing?1+extraThrustRatio(s.design):1);
  // A step can cross three analytic events: speed governor, retroburn and arrival.
  for(let event=0;dt>0 && event<5;event++) {
    const q=s.properVelocityC;
    const stop=C*C/b*kinetic(q);
    if(s.drivePhase==='brake' || (q>0 && s.remainingKm<=stop*(1+1e-12))) {
      s.drivePhase='brake';
      const toRest=q*C/b;
      if(dt>=toRest) {
        arc(s,toRest,0,-b); arrive(s);
        return dt-toRest; // Allow offline travel to continue through this stop.
      }
      const previousTravel=s.legTravelKm;
      arc(s,dt,Math.max(0,q-b*dt/C),-b);
      // At this point the exact remaining range is the stopping distance. Measuring
      // from the destination avoids cancellation at the end of a 50 Mly leg.
      s.remainingKm=C*C/b*kinetic(s.properVelocityC);
      s.legTravelKm=Math.min(activeLeg(s).distanceKm,Math.max(previousTravel,activeLeg(s).distanceKm-s.remainingKm));
      s.remainingError=0;s.travelError=0;
      return 0;
    }
    const a=q>=cap*(1-1e-14)?0:thrust;
    s.drivePhase=a===0?'coast':'thrust';
    const dxSwitch=Math.max(0,(s.remainingKm-stop)/(1+a/b));
    const kSwitch=kinetic(q)+a*dxSwitch/(C*C);
    const qSwitch=Math.sqrt(kSwitch*(kSwitch+2));
    const toBrake=dxSwitch*(gamma(q)+gamma(qSwitch))/(C*(q+qSwitch));
    const toCap=a>0?(cap-q)*C/a:Infinity;
    const interval=Math.min(dt,toBrake,toCap);
    const q1=interval===toCap?cap:interval===toBrake?qSwitch:q+a*interval/C;
    arc(s,interval,q1,a);
    dt-=interval;
    if(interval===toBrake)s.drivePhase='brake';
  }
  return 0;
}
function travel(s,seconds,pulsing) {
  let remaining=seconds;
  while(remaining>0 && s.drivePhase!=='complete') {
    if(s.drivePhase==='dwell'){
      const stay=Math.min(remaining,s.dwellTicks/meta.tickRate);
      add(s,'properElapsed','properError',stay);
      remaining-=stay;
      s.dwellTicks=Math.max(0,s.dwellTicks-stay*meta.tickRate);
      if(s.dwellTicks<1e-8){s.dwellTicks=0;s.drivePhase='thrust';}
    }else {
      const legIndex=s.index;
      remaining=flight(s,remaining,pulsing);
      if(s.index!==legIndex)pulsing=false;
    }
  }
  return seconds-remaining;
}
function advance(s,tick,seconds) {
  if(s.drivePhase==='complete')return;
  // Stored burn time is additive, so clicks made within the same tick never
  // replace each other. The cruise setting persists after all queued thrust ends.
  const originalLeg=s.index;
  const pending=Math.max(0,s.burnSeconds||0);
  const burning=Math.min(seconds,pending);
  const elapsed=travel(s,burning,true)+travel(s,seconds-burning,false);
  s.elapsed+=elapsed;s.timeScale=1;
  add(s,'simElapsed','simError',elapsed);
  telemetry(s);
  // A burn terminates at the governor or on retroburn. Its earned allowance
  // remains attached to the spacecraft during stops and subsequent launches.
  s.burnSeconds=s.index===originalLeg && s.drivePhase==='thrust' && s.speed<targetSpeed(s)-1e-12 ?
    Math.max(0,pending-burning):0;
  s.boost=Math.min(1,s.burnSeconds/.45);
}

function designPreview(design,seconds=3600,index=0) {
  const leg=legs[index];
  if(!leg)return {cruiseSpeedKmS:0,pulseCeilingKmS:0,etaSeconds:0,distanceKm:0,acceleration:0};
  const ship=traveler(design);
  ship.index=index;ship.remainingKm=leg.distanceKm;
  const etaSeconds=estimatedArrivalSeconds(ship);
  flight(ship,Math.max(0,seconds),false);
  return {cruiseSpeedKmS:cruiseSpeedKmS(design,index),pulseCeilingKmS:pulseCeilingKmS(design,index),
    etaSeconds,distanceKm:ship.index===index?ship.legTravelKm:leg.distanceKm,acceleration:nominalAcceleration(design)};
}
function updateRank(s) {
  s.rank=1+s.rivals.filter(r=>compareTravel(r,s)<0).length;
  s.players[s.selfId].x=s.distanceKm;
  if(s.drivePhase==='complete'){s.phase='win';s.result='win';}
}
function advanceRealSeconds(s,seconds) {
  if(s.phase!=='playing'||!Number.isFinite(seconds)||seconds<=0)return s;
  // Save the sub-tick remainder. Splitting elapsed time at poll/resume boundaries
  // must not change how far a ship travels.
  const ticks=seconds*meta.tickRate+(s.partialTick||0);
  const whole=Math.floor(ticks+1e-10);
  s.partialTick=Math.max(0,ticks-whole);
  if(!Number.isSafeInteger(whole)||whole<=0)return s;
  s.tick+=whole;
  const dt=whole/meta.tickRate;
  advance(s,s.tick,dt);
  for(const rival of s.rivals)advance(rival,s.tick,dt);
  updateRank(s);
  return s;
}
// A traveler already in flight finishes their original physical chord before
// joining the outward route. Its independent odometer never acquires skipped km.
function migrateTraveler(t,version,phase) {
  const oldIndex=t.index, old=legacyLegs[oldIndex];
  const profile=oldIndex===0?lunarLegIndex:0;
  const base=cruiseSpeedKmS(t.design,profile);
  if(!Number.isFinite(t.pulseBonusKmS)) {
    const burn=Math.max(0,t.burnSeconds||0);
    const previousGain=(t.speed||0)+burn*nominalAcceleration(t.design)*pulseThrustRatio/1000-base;
    t.pulseBonusKmS=version===2?0:Math.max(0,Math.min(speedCeilingKmS(profile)-base,
      Math.max((t.pulseCount||0)*pulseStepKmS,previousGain)));
    t.burnSeconds=burn;t.lastPulseGainKmS=0;
  }
  if(phase==='ready') {
    const bonus=t.pulseBonusKmS;
    Object.assign(t,traveler(t.design));
    applyStoredPulseBonus(t,bonus);
    return;
  }
  t.index=indexByName.get(legacyWaypointNames[oldIndex]);
  t.legsCompleted=oldIndex;
  t.visitedIds=legacyWaypointNames.slice(0,oldIndex+1);
  t.legOdometerKm=old?.startKm??(legacyLegs.at(-1).startKm+legacyLegs.at(-1).distanceKm);
  if(old && t.drivePhase!=='dwell' && old.to!==t.index+1)t.transferTo=old.to;
  if(t.drivePhase==='dwell')skipVisitedStops(t);
  const leg=activeLeg(t);
  if(t.drivePhase==='dwell') {
    t.legTravelKm=0;t.remainingKm=leg?.distanceKm||0;t.remainingError=0;t.travelError=0;
  }
  if(version===2) {
    // The pre-Horizons chart used different positions. Preserve displacement
    // if it fits; only remap by fraction if the older chord was longer.
    const traveled=Math.max(0,t.legTravelKm||0), oldLength=t.legDistanceKm;
    t.legTravelKm=leg ? (traveled<=leg.distanceKm ? traveled :
      leg.distanceKm*Math.min(1,oldLength>0?traveled/oldLength:0)) : 0;
    t.remainingKm=leg?Math.max(0,leg.distanceKm-t.legTravelKm):0;
    t.remainingError=0;t.travelError=0;
    const k=nominalAcceleration(t.design)/1000*t.remainingKm/(C*C);
    t.properVelocityC=Math.min(t.properVelocityC||0,qFromBeta(base/C),Math.sqrt(k*(k+2)));
    t.boost=0;t.pulseTick=null;t.burnSeconds=0;t.acceleration=0;
    if(!['complete','dwell'].includes(t.drivePhase))t.drivePhase=t.properVelocityC===0?'thrust':'coast';
  }
  t.physicsVersion=physicsVersion;t.timeScale=1;t.totalDistance=t.totalDistanceKm=totalDistanceKm;
  t.pulseStepKmS=pulseStepKmS;t.boostCost=0;t.energy=100;t.cooldown=0;
  telemetry(t);
}
function migrateFlight(s,phase=s?.phase) {
  if(!s)return null;
  if(s.physicsVersion===physicsVersion)return s;
  if(![2,3].includes(s.physicsVersion))return null;
  const version=s.physicsVersion;
  if(!Number.isInteger(s.index)||!legacyWaypoints[s.index])return null;
  for(const t of [s,...(s.rivals||[])])migrateTraveler(t,version,phase);
  if(s.players?.[s.selfId])s.players[s.selfId].x=s.distanceKm;
  return s;
}
function compareTravel(a,b) {
  if(a.drivePhase==='complete' && b.drivePhase==='complete')return a.elapsed-b.elapsed;
  const difference=b.distanceKm-a.distanceKm;
  if(difference)return difference;
  if(a.index===b.index && a.transferTo===b.transferTo && a.legOdometerKm===b.legOdometerKm) {
    return b.legTravelKm-a.legTravelKm || a.remainingKm-b.remainingKm;
  }
  return 0;
}
function applyAction(s,id,action,ctx) {
  if(!action||typeof action!=='object')return s;
  if(id===null){
    if(action.type==='membership'&&action.player===s.selfId)s.players[s.selfId].connected=action.connected===true;
    if(action.type!=='tick'||s.phase!=='playing'||!Number.isSafeInteger(ctx.tick)||ctx.tick!==s.tick+1)return s;
    advanceRealSeconds(s,1/meta.tickRate);
    return s;
  }
  if(!validateAction(s,id,action))return s;
  if(action.type==='restart') {
    const fresh=setup(ctx,[id]);fresh.design={...s.design};return applyStoredPulseBonus(fresh,s.pulseBonusKmS);
  }
  if(action.type==='design'){
    s.design={speed:action.speed,efficiency:action.efficiency,stability:action.stability};
    telemetry(s);
  }
  if(action.type==='boost'){
    const requested=action.count===undefined?1:action.count;
    const headroom=Math.max(0,speedCeilingKmS(profileIndex(s))-targetSpeed(s));
    const gain=Math.min(requested*pulseStepKmS,headroom);
    const accepted=Math.min(requested,Math.ceil(Math.max(0,gain-1e-12)/pulseStepKmS));
    s.pulseBonusKmS+=gain;s.lastPulseGainKmS=gain;
    s.pulseCount+=accepted;s.pulseTick=s.tick;s.boost=1;
    // At launch each 10 m/s command delivers 10 m/s above ordinary thrust.
    // At cruise the governor cuts the burn precisely at its new speed setting.
    s.burnSeconds+=gain*1000/(nominalAcceleration(s.design)*extraThrustRatio(s.design));
    telemetry(s);
  }
  return s;
}
function isGameOver(s){return {over:s.phase!=='playing',winners:s.phase==='win'?[s.selfId]:[]};}
function viewFor(s){return {...s,tickRate:meta.tickRate};}
function pilot(s){return validateAction(s,s.selfId,{type:'boost'})?{type:'boost'}:null;}
function referenceRoute(){return [{fromTick:1,toTick:10000,action:{type:'boost'}}];}
function summarize(s){return {phase:s.phase,tick:s.tick,index:s.index,rank:s.rank,elapsed:s.elapsed,
  speed:s.speed,distanceKm:s.distanceKm,properElapsed:s.properElapsed,simElapsed:s.simElapsed,pulseCount:s.pulseCount};}

globalThis.OrbitRules = { meta, C, AU, LY, G, physicsVersion, legacyWaypointNames, waypoints, lunarLegIndex, comparisonDesign, pulseStepKmS, nominalAcceleration, flightReferences, speedCeilingKmS, cruiseSpeedKmS, pulseCeilingKmS, applyStoredPulseBonus, legs, totalDistanceKm, activeLeg, profileIndex, unboostedSpeedAtKm, setup, validateAction, recommendedTimeScale, estimatedArrivalSeconds, designPreview, advanceRealSeconds, migrateFlight, compareTravel, applyAction, isGameOver, viewFor, pilot, referenceRoute, summarize };
})();
