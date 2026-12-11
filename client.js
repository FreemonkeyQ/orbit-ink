(() => {
'use strict';
const $ = id => document.getElementById(id);
const L = window.OrbitRules, H = window.Hangar, C = window.Cosmos, route = C.route;
const SAVE = 'orbit-ink.flight.v1';
const pad = n => String(n).padStart(2,'0');
const AU_KM=149597870.7, LY_KM=9460730472580.8;
const fmt=(n,digits=3)=>Number(n).toLocaleString('en-US',{maximumSignificantDigits:digits,useGrouping:true});
function lengthLabel(km){
 if(!Number.isFinite(km))return '—';
 if(km>=LY_KM*1e9)return fmt(km/LY_KM/1e9,4)+' Gly';
 if(km>=LY_KM*1e6)return fmt(km/LY_KM/1e6,4)+' Mly';
 if(km>=LY_KM*1e3)return fmt(km/LY_KM/1e3,4)+' kly';
 if(km>=LY_KM*.05)return fmt(km/LY_KM,4)+' ly';
 if(km>=AU_KM*.08)return fmt(km/AU_KM,4)+' AU';
 return fmt(km,km<10000000?7:4)+' km';
}
function durationLabel(s){
 if(!Number.isFinite(s)||s<0)return '—';
 if(s>=31557600*1e6)return (s/31557600).toExponential(2)+' 年';
 if(s>=31557600)return fmt(s/31557600,4)+' 年';
 if(s>=86400)return fmt(s/86400,4)+' 天';
 if(s>=3600)return fmt(s/3600,4)+' h';
 if(s>=60)return fmt(s/60,4)+' min';
 return fmt(s,3)+' s';
}
function clock(seconds) {
 const whole=Math.max(0,Math.floor(seconds||0));
 const days=Math.floor(whole/86400),hours=Math.floor(whole/3600)%24;
 const minutes=pad(Math.floor(whole/60)%60),secs=pad(whole%60);
 if(days)return days+'天 '+pad(hours)+':'+minutes;
 return (hours?pad(hours)+':':'')+minutes+':'+secs;
}
function etaLabel(seconds) {
 if(!Number.isFinite(seconds)||seconds<0)return '—';
 if(seconds>=31557600*1e6)return (seconds/31557600).toExponential(2)+' 年';
 if(seconds>=31557600)return fmt(seconds/31557600,3)+' 年';
 if(seconds>=86400)return Math.floor(seconds/86400)+' 天 '+Math.floor(seconds/3600)%24+' 小时';
 if(seconds>=3600)return Math.floor(seconds/3600)+' 小时 '+Math.floor(seconds/60)%60+' 分';
 if(seconds>=60)return Math.ceil(seconds/60)+' 分钟';
 return Math.ceil(seconds)+' 秒';
}
const h = value => String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const modal = $('utility-dialog'), systems = $('systems-dialog'), stage = $('space');
const net = window.Fleet;
let world = null, netStatus = 'connecting', sending = false;

// Identity belongs to the account, not to an individual ship. Shared mode keeps it on the
// server; practice mode keeps it in this browser.
const PROFILE_KEY = 'orbit-ink.profile.v1';
let localProfile = null;
try {
  const raw = JSON.parse(localStorage.getItem(PROFILE_KEY));
  if (raw && typeof raw.username === 'string' && Number.isInteger(raw.avatar)) localProfile = raw;
} catch {}
const NAME_HEAD = ['星尘','极光','深空','晨曦','寂海','流火','寒霜','银辉','暗涌','苍穹','微光','远航','孤星','赤焰','青岚','白夜'];
const NAME_TAIL = ['旅者','领航','漫游者','拓荒','观测者','信使','巡游','航行','探索','守望','先驱','远客'];
const FLEET_NAMES = ['星河远征队','星尘舰队','极光舰队','深空漫游团','远航者舰队','苍穹探索队'];
const pickFrom = list => list[Math.floor(Math.random() * list.length)];
function randomUsername() { return pickFrom(NAME_HEAD) + pickFrom(NAME_TAIL) + ' ' + (10 + Math.floor(Math.random() * 90)); }
function randomFleetName() { return pickFrom(FLEET_NAMES); }
function defaultFleetName(username) {
  let prefix='';
  for(const character of Array.from(username||'星际旅者')){if(prefix.length+character.length>22)break;prefix+=character;}
  return prefix+'舰队';
}
function randomAvatar() { return Math.floor(Math.random() * window.OrbitAvatars.count); }
function myProfile() { return world ? (world.profiles?.[net.ownerId()] || null) : localProfile; }
function profileOf(pilot) { return world ? (world.profiles?.[pilot.ownerId] || null) : localProfile; }
async function commitProfile(profile) {
  if (world) return net.setProfile(profile);
  localProfile = profile;
  try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch {}
  return true;
}
const pendingDesigns=new Map();
let saved = {};
try { saved = JSON.parse(localStorage.getItem(SAVE)) || {}; } catch {}
let ship = saved.ship?.type === 'drawing' && Array.isArray(saved.ship.strokes) || saved.ship?.type === 'falcon' ? saved.ship : H.defaultShip();
let stats;
try { stats = H.stats(ship); } catch { ship = H.defaultShip(); stats = H.stats(ship); }
let history = (Array.isArray(saved.history)?saved.history:[]).filter(entry=>entry&&typeof entry==='object').map(entry=>entry.stationName?entry:
 {...entry,stationName:L.legacyWaypointNames[entry.idx]||'未知航点'});
const knownNames=new Set(route.map(p=>p.name));
const discoveries=new Set((Array.isArray(saved.visitedStops)?saved.visitedStops:
 Number.isInteger(saved.discovered)&&saved.discovered>=0?L.legacyWaypointNames.slice(0,saved.discovered+1):[]).filter(name=>knownNames.has(name)));
let muted = saved.muted !== false, audioCtx;
let active = false, paused = false, state, arrivalTimer, selectedStation = 0;
const tour={active:false,id:'journey-preview',order:[],pos:0,target:0,phase:'idle',t:0,elapsed:0,progress:0,duration:700,dwell:1300,pilot:null,paused:false};
let lastLocationKey='', frameTime=0, frames=0, fps=0, fpsAt=performance.now(), prev=performance.now(), lastHud=-1000, lastSector=-1;
let debug = new URLSearchParams(location.search).has('debug');
// Whether this browser already had a practice hangar decides if the pilot counts as new.
let practiceWasEmpty = true;
try { practiceWasEmpty = !Object.keys(localStorage).some(k => k.startsWith('orbit-ink.practice-fleet.v2.vessel.')); } catch {}
const practice = window.PracticeFleet.open({...saved,ship});
let practiceFocus = practice.current().id, lastLocalSave=Date.now();
let nearbyLimit = [0,1,3,5,8].includes(saved.nearbyLimit) ? saved.nearbyLimit : 3;
function syncPractice(){
 const row=practice.current();
 ship=row.ship;state=row.state;stats=state.design;
 active=row.phase!=='ready';paused=row.phase==='paused';
}
syncPractice();
const currentId=()=>world?net.id():practice.current().id;
const ownerId=()=>world?net.ownerId():'practice';
const roster=()=>world?world.pilots:practice.pilots();
function persist(){
 try{
  if(!world)practice.save();
  localStorage.setItem(SAVE,JSON.stringify({ship,history,visitedStops:[...discoveries],muted,nearbyLimit}));
 }catch{$('saved').textContent='本机存储空间不足，进度暂存在此页';}
}
function rememberVisits(vessels){
 const before=discoveries.size;
 for(const vessel of vessels){
  if(world && (vessel.ownerId||vessel.id)!==ownerId())continue;
  for(const name of vessel.visitedIds||[])if(knownNames.has(name))discoveries.add(name);
 }
 return before!==discoveries.size;
}
function blip(freq,duration=.11,slide=100){
 if(muted)return;
 try{ audioCtx??=new (window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});
 const at=audioCtx.currentTime,o=audioCtx.createOscillator(),g=audioCtx.createGain();
 o.type='sine';o.frequency.setValueAtTime(freq,at);o.frequency.exponentialRampToValueAtTime(freq+slide,at+duration);
 g.gain.setValueAtTime(.045,at);g.gain.exponentialRampToValueAtTime(.0001,at+duration);
 o.connect(g).connect(audioCtx.destination);o.start(at);o.stop(at+duration);
 }catch{}
}
function showSound(){const b=$('sound');b.innerHTML=inkIcon(muted?'mute':'volume')+'<span>'+(muted?'开启音效':'关闭音效')+'</span>';b.title=muted?'开启音效':'关闭音效';b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(!muted));}
$('sound').onclick=()=>{muted=!muted;showSound();blip(430);persist();};
function announce(msg){clearTimeout(arrivalTimer);$('arrival').textContent=msg;$('announce').textContent=msg;$('arrival').classList.add('on');arrivalTimer=setTimeout(()=>$('arrival').classList.remove('on'),1900);}
function scheme(){
 const canvas=$('schematic'),w=canvas.clientWidth,h=canvas.clientHeight;
 if(!w||!h)return;
 const dpr=Math.min(2,devicePixelRatio||1);
 canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
 const ctx=canvas.getContext('2d');
 ctx.scale(dpr,dpr);
 H.draw(ctx,ship,w*.52,h*.5,Math.min(w*.80,h*1.6),-.18);
}
function shipPanel(){
 $('ship-name').textContent=ship.name;
 const rows=[['引擎推力',stats.speed/28,fmt(L.nominalAcceleration(stats)/L.G,3)+' g','#ffac73'],['引擎能效',stats.efficiency/100,stats.efficiency+' / 100','#85c5c3'],['稳定性',stats.stability/100,stats.stability+' / 100','#a4acd9']];
 $('ship-stats').innerHTML=rows.map(([name,v,val,color])=>'<div class="stat-row"><span>'+name+'</span><div class="stat-track"><b style="width:'+Math.round(v*100)+'%;background:'+color+'"></b></div><strong>'+val+'</strong></div>').join('');
 scheme();
}
const region = i => route[i]?.region || (i<=5?'太阳系':i<=9?'外太阳系':'柯伊伯带');
const restoreButton=document.createElement('button');
restoreButton.className='sky-tool sky-restore';restoreButton.textContent='显示界面';restoreButton.hidden=true;
$('deck').append(restoreButton);restoreButton.onclick=()=>setImmersive(false);
function setImmersive(on){
 if(systems.open)systems.close();
 document.body.classList.toggle('ui-hidden',on);restoreButton.hidden=!on;
}
$('immersive').onclick=()=>setImmersive(true);
function openSystem(panel){
 const panels={menu:['飞行菜单','menu-content'],fleet:['舰队排名','fleet-panel'],instruments:['我的飞行仪表','instrument-content']};
 for(const [key,data] of Object.entries(panels))$(data[1]).hidden=key!==panel;
 $('system-heading').textContent=panels[panel][0];if(!systems.open)systems.showModal();systems.scrollTop=0;
 if(panel==='fleet')net?.refresh();
 if(panel==='instruments'){hud();requestAnimationFrame(scheme);if($('pace-study').open)samplePace();}
 if(panel==='menu')$('change-view').lastElementChild.textContent=C.cameraInfo(stage)?.dimensionality==='3D'?'返回 2.5D 星空':'切换至 3D 环绕';
}
$('change-view').onclick=()=>{
 const mode=C.cameraInfo(stage)?.dimensionality==='3D'?'fit':'leg3d';
 systems.close();C.cameraCommand(stage,mode,world?net.focusId():practiceFocus);
};
$('open-menu').onclick=()=>openSystem('menu');
$('open-fleet').onclick=()=>openSystem('fleet');
$('open-instruments').onclick=()=>openSystem('instruments');
$('open-profile-settings').onclick=openProfileSettings;
$('systems-close').onclick=()=>systems.close();
$('menu-content').querySelectorAll('[data-panel]').forEach(b=>b.onclick=()=>{
 const panel=b.dataset.panel;
 if(panel==='instruments')openSystem(panel);
 else if(panel==='atlas')atlas();else if(panel==='log')logbook();
});
systems.addEventListener('click',e=>{
 if(e.target.closest('.fk-row')){systems.close();return;}
 if(e.target!==systems)return;const r=systems.getBoundingClientRect();
 if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)systems.close();
});
function updateSector(){
 const i=state.index;
 $('visited').textContent=pad(state.visitedIds?.length||1);$('total').textContent='/ '+route.length;
 lastSector=i;
}

function speedLabel(kmPerSecond){
 const v=Math.abs(kmPerSecond);
 return v<1 ? fmt(v*1000,3)+' m/s' : fmt(v,4)+' km/s';
}
function shortDistance(km){
 const distance=Math.abs(km);
 if(distance<1)return fmt(distance*1000,3)+' m';
 if(distance<AU_KM*.08)return fmt(distance,4)+' km';
 return lengthLabel(distance);
}
function separation(a,b){
 const farEnd=a.progress>.5 && b.progress>.5;
 return farEnd ? b.remainingKm-a.remainingKm : a.legTravelKm-b.legTravelKm;
}
$('nearby-limit').value=String(nearbyLimit);
$('nearby-limit').onchange=e=>{nearbyLimit=Number(e.target.value);persist();hud();};
$('pace-study').addEventListener('toggle',()=>{if($('pace-study').open)samplePace();});
function paceComparison(){
 const index=state.index,leg=L.activeLeg(state);
 if(!leg)return null;
 const profile=L.profileIndex(state),reference=L.comparisonDesign, preset=!active;
 const mine=preset ? state.cruiseSpeedKmS : state.speed;
 let peer=null,gap=Infinity;
 if(!preset&&!paused){
  for(const pilot of roster()){
   if(pilot.id===currentId()||pilot.index!==index||pilot.phase!=='playing'||L.activeLeg(pilot)?.to!==leg.to)continue;
   const distance=separation(state,pilot);
   if(pilot.id===(world?net.focusId():practiceFocus)){peer=pilot;gap=distance;break;}
   if(Math.abs(distance)<Math.abs(gap)){peer=pilot;gap=distance;}
  }
 }
 if(peer)return {id:peer.id,name:peer.name,mine,other:peer.speed,gap,eta:peer.etaSeconds??L.estimatedArrivalSeconds(peer),preset:false};
 const travelled=state.legTravelKm||0,remaining=state.remainingKm??leg.distanceKm;
 const other=preset ? L.cruiseSpeedKmS(reference,profile) : L.unboostedSpeedAtKm(reference,profile,travelled,remaining);
 const eta=L.estimatedArrivalSeconds({index,transferTo:state.transferTo,design:reference,
   legTravelKm:travelled,remainingKm:remaining,speed:preset?0:other});
 return {id:null,name:'货运参考机',mine,other,gap:null,eta,preset};
}
function comparePhrase(p){
 const delta=p.mine-p.other;
 if(Math.abs(delta)<.00001)return '与'+p.name+'同速';
 return '比'+p.name+(delta>0?'快 ':'慢 ')+speedLabel(delta);
}
function scaleTop(value){
 if(value<=0)return .001;
 const magnitude=10**Math.floor(Math.log10(value));
 return Math.ceil(value/magnitude*2)/2*magnitude;
}
function showPace(p){
 if(!p){
  $('my-pace-bar').style.width='0';$('other-pace-mark').hidden=true;
  $('pace-summary').textContent='航程已完成';$('pace-study').hidden=true;return;
 }
 const top=scaleTop(Math.max(p.mine,p.other));
 $('other-pace-mark').hidden=false;
 $('my-pace-bar').style.width=100*p.mine/top+'%';
 $('other-pace-mark').style.left=100*p.other/top+'%';
 const prefix=world&&netStatus!=='online'?'最近遥测':p.preset?'巡航':paused?'暂停前':'';
 $('pace-summary').textContent=prefix+(prefix?' · ':'')+comparePhrase(p);
 if(!systems.open||$('instrument-content').hidden||!$('pace-study').open)return;
 const gap=$('race-gap');
 if(p.id){
  const diff=p.mine-p.other;
  const trend=diff>0?(p.gap<0?'你正在追近':'你正在拉开'):(p.gap>0?'对方正在追近':'对方正在拉开');
  const pos=Math.abs(p.gap)<.001?'两船并排':(p.gap>0?'你领先 ':'你落后 ')+shortDistance(p.gap);
  gap.textContent=pos+'　·　'+(Math.abs(diff)<.00001?'两船同速':trend+' '+speedLabel(diff));
 }else{
  gap.textContent=p.preset?'巡航对照采用两种机型各自的巡航设定。':'参考速度取货运机在本航段同一位置、全程无脉冲的航速。';
 }
 const delta=p.eta-(state.etaSeconds??L.estimatedArrivalSeconds(state));
 const arrival=Math.abs(delta)<1?'同时抵达':(delta>0?'早 ':'晚 ')+etaLabel(Math.abs(delta))+' 抵达';
 $('arrival-difference').textContent=(paused?'恢复后，':'')+'预计与'+p.name+(Math.abs(delta)<1?'':'相比，')+arrival+route[L.activeLeg(state).to].name;
}
function samplePace(){
 const p=paceComparison(),panel=$('pace-study');
 panel.hidden=!p;
 if(!p)return;
 const seconds=10,span=scaleTop(Math.max(p.mine,p.other)*seconds);
 $('test-other-name').textContent=p.name+(p.id?' · 玩家':'');
 $('pace-method').textContent=(p.preset?'取两艘船的巡航设定':paused?'取暂停前的航速':'取此刻的两船航速')+'，从同一起点匀速飞 10 秒。';
 $('test-scale').textContent=shortDistance(span);
 for(const [klass,id,speed] of [['own-lane','test-own-distance',p.mine],['ref-lane','test-other-distance',p.other]]){
  const lane=panel.querySelector('.'+klass),distance=speed*seconds;
  $(id).textContent=shortDistance(distance);
  lane.style.setProperty('--range',String(distance/span*100)+'%');
  const marker=lane.querySelector('.pace-lane-line>b');
  marker.getAnimations().forEach(a=>a.cancel());
  if(!reduced.matches)marker.animate([{left:'0%'},{left:100*distance/span+'%'}],{duration:seconds*1000,easing:'linear'});
 }
 panel.dataset.sampleId=p.id||'reference';
 showPace(p);
}
$('sample-pace').onclick=samplePace;
let lastReceipt='';
function notePulse(receipt){
 if(!receipt || (receipt.clientRequestId && receipt.clientRequestId===lastReceipt))return;
 lastReceipt=receipt.clientRequestId;
 blip(215,.11,190);
 announce('巡航永久加成 +'+speedLabel(receipt.pulseBonusKmS));
 hud();
}
function observe(id){
 if(tour.active)return;
 if(world){net.focus(id);return;}
 practiceFocus=id;C.cameraCommand(stage,'follow',id);hud();
}
$('nearby-ships').onclick=event=>{
 const row=event.target.closest('[data-observe]');
 if(row){systems.close();observe(row.dataset.observe);}
};
const neighborRows=new Map();
function instrumentReadings(pilots){
 const speed=active?state.speed:0, low=speed<1;
 $('instrument-speed').textContent=fmt(low?speed*1000:speed,4);
 $('instrument-speed-unit').textContent=low?'m/s':'km/s';
 const remaining=Math.max(0,state.remainingKm||0);
 $('instrument-remaining').textContent=remaining<1?shortDistance(remaining):lengthLabel(remaining);
 $('instrument-boost-gain').textContent='+'+speedLabel(state.pulseBonusKmS||0);
 $('instrument-boost-count').textContent='本航次 '+(state.pulseCount||0)+' 次';
 $('instrument-boost-benefit').textContent='巡航 '+speedLabel(state.cruiseSpeedKmS||0);
 const list=$('nearby-ships'), near=C.nearby(pilots,currentId(),nearbyLimit);
 const ids=new Set(near.map(n=>n.id));
 for(const [id,row] of neighborRows)if(!ids.has(id)){row.remove();neighborRows.delete(id);}
 let empty=list.querySelector('.nearby-empty');
 if(!near.length){
  if(!empty){empty=document.createElement('p');empty.className='nearby-empty';list.append(empty);}
  empty.textContent=nearbyLimit?'附近暂无其他飞船':'已隐藏附近飞船';
 }else empty?.remove();
 near.forEach((n,i)=>{
  let row=neighborRows.get(n.id);
  if(!row){
   row=document.createElement('button');row.type='button';row.className='nearby-row';row.dataset.observe=n.id;
   row.innerHTML='<span class="nearby-avatar"></span><span class="nearby-identity"><strong></strong><small></small></span><span class="nearby-range"></span>';
   neighborRows.set(n.id,row);
  }
  const owner=profileOf(n.pilot), shipName=n.name||n.pilot.ship?.name||'无名飞行器';
  const avatar=row.querySelector('.nearby-avatar'), mark=owner?owner.avatar:-1;
  if(row.mark!==mark){row.mark=mark;avatar.innerHTML=owner?window.OrbitAvatars.svg(owner.avatar):'';avatar.hidden=!owner;}
  row.querySelector('strong').textContent=(owner?.fleetName||(owner?.username?owner.username+'舰队':shipName))+((n.pilot.ownerId||n.id)===ownerId()?' · 我的':'');
  row.querySelector('small').textContent=owner?.username||'未设置用户名';
  row.querySelector('.nearby-range').textContent=shortDistance(n.distanceKm);
  if(list.children[i]!==row)list.insertBefore(row,list.children[i]||null);
 });
}
function hud(){
 if(tour.active){journeyHud();return;}
 $('journey-progress').hidden=true;$('journey-caption').hidden=true;
 $('start').hidden=false;if($('start').disabled)$('start').disabled=false;
 const journeyButton=$('journey');if(journeyButton){journeyButton.querySelector('span').textContent='全程巡游';journeyButton.setAttribute('aria-pressed','false');journeyButton.setAttribute('aria-label','全程巡游');journeyButton.title='从地球自动巡游到可观测宇宙边缘';}
 if(lastSector!==state.index)updateSector();
 const flying=active&&!state.result;
 const pilots=roster();
 if(!world && netStatus==='offline' && rememberVisits(pilots))persist();
 if(!world&&systems.open&&!$('fleet-panel').hidden)net?.refresh();
 if(!world&&net?.leaderboard?.())net.refresh();
 const cameraId=world?net.focusId():practiceFocus;
 const focus=pilots.find(p=>p.id===cameraId && p.id!==currentId());
 const target=focus||state, i=target.index, targetLeg=L.activeLeg(target), next=route[targetLeg?.to];
 const moving=next && target.legTravelKm>0 && target.progress<1;
 const title=moving?'飞往'+next.name:route[i].name;
 if(lastLocationKey!==title){lastLocationKey=title;$('location').textContent=title;}
 $('sector').textContent=region(i)+'  /  '+pad(i+1);
 if(next){
  const distance=moving?target.remainingKm:targetLeg.distanceKm;
  const eta=etaLabel(target.etaSeconds??L.estimatedArrivalSeconds(target));
  $('leg').textContent=(moving?'剩余 ':'前往 '+next.name+'　·　')+lengthLabel(Math.max(0,Math.round(distance)))+'　·　约 '+eta;
 }else $('leg').textContent='远征终点';
 const camLabel=focus ? '观察 '+focus.name : world ? new Set(pilots.filter(p=>p.online).map(p=>p.ownerId||p.id)).size+' 人在线' : '单人试飞';
 $('cam-mode').textContent=camLabel;$('self-camera').hidden=!focus;
 $('sys').textContent=world ? (netStatus==='online'?'共享空域在线':'正在重连共享空域') : state.result?'航行结束':!active?'系统在线':paused?'航行已暂停':'遥测连接中';
 const speed=active?state.speed:0, lowSpeed=speed<1;
 const multi=pilots.some(p=>p.id!==currentId() && (p.ownerId||p.id)===ownerId());
 $('open-instruments').querySelector('.speed-heading>span').textContent=multi?ship.name+' · 航速':'我的航速';
 if(multi && systems.open && !$('instrument-content').hidden)$('system-heading').textContent=ship.name+' · 飞行仪表';
 $('speed').textContent=fmt(lowSpeed?speed*1000:speed,4);
 $('speed-unit').textContent=lowSpeed?'m/s':'km/s';
 const pace=paceComparison();
 if($('garage-dialog').open)renderGarage();
 if(systems.open&&!$('instrument-content').hidden)instrumentReadings(pilots);
 if(systems.open&&!$('instrument-content').hidden&&$('pace-study').open&&pace&&$('pace-study').dataset.sampleId!==(pace.id||'reference'))samplePace();
 else showPace(pace);
 $('leg-eta').textContent=state.index<route.length-1 ? etaLabel(state.etaSeconds??L.estimatedArrivalSeconds(state)) : '已抵达';
 $('cruise-speed').textContent=state.index<route.length-1 ? fmt(state.cruiseSpeedKmS,4)+' km/s' : '—';
 const segment=L.activeLeg(state);
 $('tele-from').textContent=route[state.index].name;$('tele-to').textContent=route[segment?.to]?.name||'远征完成';
 const cur=state.legTravelKm||0,len=segment?.distanceKm??state.legDistanceKm;
 $('travelled').textContent=shortDistance(cur);$('leg-length').textContent=lengthLabel(len);$('leg-fill').style.width=(state.progress*100)+'%';
 $('sim-time').textContent=durationLabel(state.simElapsed||0);$('proper-time').textContent=durationLabel(state.properElapsed||0);
 const scale=world?.timeScale||state.timeScale||segment?.timeScale||1;
 $('warp-rate').textContent=(scale>=1e6?scale.toExponential(2):fmt(scale,4))+' ×';
 $('accel-rate').textContent=fmt(active&&!paused?state.acceleration||0:0,3)+' m/s²';
 $('drive-phase').textContent=!active?'整备待发':paused?'暂停':({thrust:'推进中',brake:'反向制动',dwell:'停靠',coast:'惯性巡航',complete:'已抵达'}[state.drivePhase]||'航行中');
 $('elapsed').textContent=clock(state.elapsed);$('rank').textContent=world||active?String(state.rank).padStart(2,'0'):'—';$('rank-total').textContent='/ '+pilots.length;

 $('pause').hidden=!flying;$('pause').innerHTML=inkIcon(paused?'play':'pause');
 $('energy-value').textContent=Math.floor(state.energy)+'%';
 const blocked=state.boostBlock;
 const nextGain=Math.max(0,Math.min(L.pulseStepKmS,(state.speedCeilingKmS||0)-(state.cruiseSpeedKmS||0)));
 const blockLabels={limit:'已达航段速度上限',brake:'自动制动中',dwell:'停靠中',complete:'已抵达'};
 const waiting=flying&&!paused&&Boolean(blocked);
 $('start').classList.toggle('waiting',waiting);
 $('start').setAttribute('aria-disabled',String(waiting));
 const actionText=waiting?(blockLabels[blocked]||'暂不可加速'):'脉冲 +'+speedLabel(nextGain);
 $('start-label').textContent=state.result?'从太阳再出发':!active?'发射飞船':paused?'继续飞行':actionText;
 $('start').title=flying&&!paused?'当前飞船：'+ship.name+' · 巡航永久加成 +'+speedLabel(state.pulseBonusKmS||0):ship.name;
 $('start').firstElementChild.innerHTML=inkIcon(!active||state.result?'rocket':paused?'play':'bolt');
 $('utc').textContent='UTC '+new Date().toISOString().slice(11,19);
 if(debug)$('saved').textContent='FPS '+fps+'  /  TICK '+state.tick+'  /  STATION '+(state.index+1);
}
function tourPilot(index,transferTo,progress){
 const leg=transferTo!=null?L.activeLeg({index,transferTo}):null;
 const distance=leg?.distanceKm||0;
 return {id:tour.id,ownerId:'tour-owner',name:'巡游号',ship,phase:'playing',online:true,rank:1,tour:true,
  index,transferTo,progress,legTravelKm:distance*progress,remainingKm:distance*(1-progress),
  speed:progress>0&&progress<1?12:0,cruiseSpeedKmS:12,boost:.35,drivePhase:'thrust',
  simElapsed:tour.elapsed,elapsed:tour.elapsed,visitedIds:[]};
}
function startJourney(){
 if(tour.active){stopJourney();return;}
 const order=L.tourOrder||[];
 if(order.length<2)return;
 tour.active=true;tour.paused=false;tour.order=order.slice();tour.pos=0;tour.target=1;tour.phase='intro';tour.t=0;tour.elapsed=0;tour.progress=0;
 tour.pilot=tourPilot(tour.order[0],tour.order[1],0);
 C.cameraCommand(stage,'expedition');
 blip(240,.24,220);
 hud();
}
function beginJourneyLeg(nextPos){
 if(!tour.active)return;
 if(nextPos>=tour.order.length){finishJourney();return;}
 const from=tour.order[tour.pos],to=tour.order[nextPos];
 const pilot=tourPilot(from,to,0);
 if(tour.pilot)Object.assign(tour.pilot,pilot);else tour.pilot=pilot;
 tour.target=nextPos;tour.phase='travel';tour.t=0;tour.progress=0;
 const leg=L.activeLeg(tour.pilot);
 tour.duration=leg&&leg.distanceKm>L.AU*120?1000:650;
 C.cameraCommand(stage,'leg',tour.id,{fade:false});
 hud();
}
function arriveJourney(){
 if(!tour.active)return;
 tour.pos=tour.target;tour.phase='dwell';tour.t=0;tour.progress=1;
 const p=tour.pilot,leg=L.activeLeg(p);
 if(leg){p.legTravelKm=leg.distanceKm;p.remainingKm=0;p.progress=1;}
 p.speed=0;p.drivePhase='coast';
 tour.dwell=tour.pos>=tour.order.length-1?2400:1300;
 blip(620,.10,140);hud();
}
function finishJourney(){
 if(!tour.active)return;
 tour.active=false;tour.paused=false;tour.phase='idle';tour.pilot=null;lastSector=-1;lastLocationKey='';
 C.cameraCommand(stage,'expedition');
 hud();announce('全程巡游完成 · '+tour.order.length+' 站');blip(760,.28,240);
}
function stopJourney(){
 if(!tour.active)return;
 tour.active=false;tour.paused=false;tour.phase='idle';tour.pilot=null;lastSector=-1;lastLocationKey='';
 C.cameraCommand(stage,'expedition');
 hud();announce('全程巡游已停止');
}
function tickJourney(dt){
 if(!tour.active||tour.paused)return;
 tour.elapsed+=dt/1000;
 if(tour.phase==='intro'){
  tour.t+=dt;
  if(tour.t>=1600)beginJourneyLeg(1);
  return;
 }
 if(tour.phase==='travel'){
  tour.t+=dt;
  const leg=tour.pilot&&L.activeLeg(tour.pilot);
  const p=leg?Math.min(1,tour.t/tour.duration):1;
  tour.progress=p;
  if(leg){
   tour.pilot.legTravelKm=leg.distanceKm*p;
   tour.pilot.remainingKm=leg.distanceKm*(1-p);
   tour.pilot.progress=p;
   tour.pilot.simElapsed=tour.elapsed;
   tour.pilot.speed=12;
  }
  if(p>=1)arriveJourney();
  return;
 }
 if(tour.phase==='dwell'){
  tour.t+=dt;
  if(tour.t>=tour.dwell){
   if(tour.pos>=tour.order.length-1)finishJourney();
   else beginJourneyLeg(tour.pos+1);
  }
 }
}
function journeyHud(){
 const total=tour.order.length,index=Math.min(tour.pos,total-1);
 const current=route[tour.order[index]];
 const travelling=tour.phase==='travel';
 const target=route[tour.order[Math.min(index+1,total-1)]];
 const shown=travelling?target:current;
 const leg=tour.pilot?L.activeLeg(tour.pilot):null;
 const distance=leg?(travelling?leg.distanceKm*(1-tour.progress):leg.distanceKm):0;
 const progress=total>1?Math.max(0,Math.min(1,(index+(travelling?tour.progress:0))/(total-1))):0;
 $('location').textContent=travelling?'飞往 '+shown.name:shown.name;
 $('sector').textContent='全程巡游  /  '+pad(index+1);
 $('leg').textContent='第 '+(index+1)+' / '+total+' 站　·　'+(travelling?lengthLabel(distance)+'　·　自动巡游':'已抵达　·　自动巡游');
 $('journey-progress').hidden=false;$('journey-progress').querySelector('b').style.width=(progress*100)+'%';
 $('journey-caption').hidden=false;
 $('journey-caption').textContent=tour.phase==='intro'
  ?'从地球出发（太阳作为航图原点），经过太阳系、13 艘人类探测器、银河系地标、卫星星系、河外星系与类星体，最终抵达 '+route[tour.order[total-1]].name+'。'
  :(travelling?'正在前往 '+shown.name+' · '+shown.type:shown.fact);
 $('speed').textContent=tour.paused?'暂停':travelling?'自动':'—';$('speed-unit').textContent='';
 $('elapsed').textContent=clock(tour.elapsed);
 $('utc').textContent='UTC '+new Date().toISOString().slice(11,19);
 $('cam-mode').textContent='全程巡游 · '+(index+1)+'/'+total+(tour.paused?' · 暂停':'');
 $('start').disabled=true;$('start').hidden=true;$('start-label').textContent='巡游中';
 $('pause').hidden=false;$('pause').innerHTML=inkIcon(tour.paused?'play':'pause');
 $('visited').textContent=pad(index+1);$('total').textContent='/ '+total;
 $('pace-summary').textContent='自动巡航 · 完整航线';
 $('my-pace-bar').style.width=(progress*100)+'%';$('other-pace-mark').hidden=true;
 $('journey').querySelector('span').textContent='停止巡游';$('journey').setAttribute('aria-pressed','true');$('journey').setAttribute('aria-label','停止巡游');$('journey').title='停止全程巡游';
}
function start(){
 practice.launch();syncPractice();lastSector=-1;
 blip(180,.28,410);announce('引擎点火 · 点击加速追赶舰队');hud();persist();
}
async function remoteAction(type,design){
 if(sending)return false;
 if(!net?.available()){announce('正在重连 · 飞行指令尚未发送');return false;}
 sending=true;
 try {
  const ok=await net.action(type,design);
  if(!ok)announce('指令未执行 · 请查看当前飞行状态');
  return ok;
 }catch{announce('通信中断 · 请稍后重试');return false;}
 finally{sending=false;}
}
async function mainAction(){
 if(tour.active)return;
 if(document.querySelector('dialog[open]'))return;
 if(world){
  const type=!active||state.result?'launch':paused?'resume':'boost';
  if(type==='boost'){
   if(state.boostBlock||sending)return;
   if(!net.available()){announce('正在重连，脉冲尚未发送');return;}
   const vesselId=net.id();
   try {
    const receipt=await net.action('boost');
    if(receipt && net.id()===vesselId)notePulse(receipt);
   } catch {announce('脉冲未获确认，请查看同步后的航速');}
   return;
  }
  if(await remoteAction(type)){
   blip(180,.22,360);
   if(type==='launch'){if(net.focusId()!==net.id())net.focus(net.id());announce('引擎点火 · '+ship.name);}
  }
  return;
 }
 if(netStatus==='connecting'){announce('正在接入共享空域');return;}
 if(!active||state.result){start();return;}
 if(paused){practice.pause(false);syncPractice();hud();persist();return;}
 const receipt=practice.pulse();
 syncPractice();
 if(receipt){notePulse(receipt);persist();}
}
function pause(){
 if(tour.active){tour.paused=!tour.paused;hud();return;}
 if(!active||state.result)return;
 if(world){remoteAction(paused?'resume':'pause');return;}
 practice.pause(!paused);syncPractice();hud();persist();
}
$('journey').onclick=()=>tour.active?stopJourney():startJourney();
$('start').onclick=mainAction;$('pause').onclick=pause;$('self-camera').onclick=()=>observe(currentId());
if($('body-back'))$('body-back').onclick=()=>C.cameraCommand(stage,'back');
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!world&&active&&!state.result){updateLocalFlight();persist();}});
addEventListener('pagehide',()=>{updateLocalFlight();persist();});
addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.target?.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName||''))return;
 if(tour.active&&e.code==='Escape'){e.preventDefault();stopJourney();return;}
 if(document.body.classList.contains('celestial-inspection')&&!['Escape','KeyF'].includes(e.code))return;
 if(e.code==='KeyF'||(e.code==='Escape'&&document.body.classList.contains('ui-hidden'))){if(!e.repeat)setImmersive(!document.body.classList.contains('ui-hidden'));return;}
 if(e.code==='ArrowUp' && !e.repeat){e.preventDefault();mainAction();return;}
 if(e.code==='Space'&&(!e.target.closest('button,a,input,select')||e.target.closest('#start'))){e.preventDefault();if(!e.repeat)mainAction();}
 else if(e.code==='KeyP'&&!e.repeat){e.preventDefault();pause();}
});
function setNav(view){document.querySelectorAll('.nav').forEach(b=>{b.classList.toggle('active',b.dataset.view===view);b.setAttribute('aria-current',b.dataset.view===view?'page':'false');});}
function dialog(title,en,html,view='deck'){
 if(systems.open)systems.close();
 $('dlg-title').textContent=title;$('dlg-en').textContent=en;$('dlg-body').innerHTML=html;
 setNav(view);if(!modal.open)modal.showModal();modal.scrollTop=0;
}
$('dlg-close').onclick=()=>modal.close();
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();}});
modal.addEventListener('close',()=>{setNav('deck');prev=performance.now();});
function atlas(index=state.index){
 selectedStation=index;
 dialog('星际图鉴','STAR ATLAS','<p class="dialog-intro">已抵达 '+discoveries.size+' / '+route.length+' 个航点。精选人类观测档案：实测资料、结构重建与艺术家构想分别标注，未知参数不作实测。</p><article id="fact" class="fact-panel"></article>'+window.CelestialUI.timelineHTML()+'<div class="atlas-tools"><label for="atlas-search">查找天体</label><input id="atlas-search" type="search" placeholder="中文名 / 英文名" autocomplete="off"><label for="atlas-kind">类型</label><select id="atlas-kind"><option value="all">全部</option><option value="star">恒星 / 恒星系统</option><option value="galaxy">星系</option><option value="cluster">星团 / 星系团</option><option value="nebula">星云</option><option value="blackhole">黑洞 / 类星体</option><option value="neutronstar">中子星</option><option value="solar">太阳系</option><option value="probe">探测器</option></select></div><p id="atlas-count" class="atlas-empty" role="status"></p><div class="atlas-list">'+route.map((n,i)=>'<button class="atlas-item" data-idx="'+i+'"><canvas></canvas><span><b>'+h(n.name)+'</b><small>'+h(n.en)+'</small></span><span class="stamp">'+(discoveries.has(n.name)?'✓':pad(i+1))+'</span></button>').join('')+'</div>','atlas');
 function reveal(i){
  selectedStation=i;const n=route[i];
  const order=L.tourOrder||[],pos=order.indexOf(i),nextIdx=pos>=0?order[pos+1]:null,next=nextIdx!=null?route[nextIdx]:null;
  const a=L.waypoints?.[i],b=L.waypoints?.[nextIdx];
  const distance=a&&b?Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z):NaN;
  window.CelestialUI.mount($('fact'),n);
  $('fact').insertAdjacentHTML('beforeend','<p class="fact">'+(next?'下一站 '+h(next.name)+' · '+h(lengthLabel(distance)):'远征终点')+'</p><button class="body-inspect" id="inspect-body">'+inkIcon('orbit')+'在星图中查看</button>');
  $('inspect-body').onclick=()=>{modal.close();C.cameraCommand(stage,'chart-body',i);};
  $('dlg-body').querySelectorAll('.atlas-item').forEach((b,k)=>{b.classList.toggle('here',k===i);b.setAttribute('aria-pressed',String(k===i));});
 }
 $('dlg-body').querySelectorAll('.atlas-item').forEach((b,i)=>{C.thumbnail(b.querySelector('canvas'),i);b.onclick=()=>{reveal(i);modal.scrollTop=0;};});reveal(selectedStation);
 window.CelestialUI.bindTimeline($('dlg-body'));
 function filterAtlas(){
  const query=$('atlas-search').value.trim().toLowerCase(),kind=$('atlas-kind').value;let count=0;
  $('dlg-body').querySelectorAll('.atlas-item').forEach((button,i)=>{
   const record=route[i];const type=kind==='all'||kind==='solar'&&i<=L.solarChartEnd||kind==='blackhole'&&['blackhole','quasar'].includes(record.kind)||record.kind===kind;
   const visible=type&&[record.name,record.en,record.type].join(' ').toLowerCase().includes(query);
   button.hidden=!visible;if(visible)count++;
  });
  $('atlas-count').textContent=count?count+' 个匹配天体':'没有匹配天体，请调整名称或类型';
 }
 $('atlas-search').oninput=filterAtlas;$('atlas-kind').onchange=filterAtlas;filterAtlas();
}
function record(outcome,from=state){
 const key=world && from.startedAt ? net.id()+'-'+from.startedAt+'-'+outcome : null;
 if(key && history.some(r=>r.key===key))return;
 const item={name:ship.name,distanceKm:from.distanceKm,shipTime:from.properElapsed,stationName:route[from.index].name,elapsed:from.elapsed,rank:from.rank,score:from.score,outcome,date:Date.now(),pulses:from.pulseCount,mode:world?'共享':'练习',key};
 history=[item,...history].slice(0,60);persist();return item;
}
function logbook(){
 const wins=history.filter(r=>r.outcome==='win'),best=wins.length?Math.min(...wins.map(r=>r.elapsed)):0;
 let text='<p class="dialog-intro">本机最近 '+history.length+' 次航行'+(best?' · 最快完赛 '+best.toFixed(2)+' 秒':'')+'。共享空域与单人练习分别标注。</p>';
 if(!history.length)text+='<p class="empty-log">发射飞船后，每一次完赛、超时或返航都会在这里留下记录。</p>';
 text+=history.map(r=>'<div class="entry"><i>'+inkIcon(r.outcome==='win'?'flag':'history')+'</i><div><b>'+h(r.name)+'</b><p>'+h(r.mode||'练习')+' · '+h(r.stationName)+(Number.isFinite(r.distanceKm)?' · '+h(lengthLabel(r.distanceKm)):'')+' · '+({win:'完赛',loss:'超时',return:'返航'}[r.outcome]||'')+' · 第 '+r.rank+' 名</p><small>'+h(new Date(r.date).toLocaleString('zh-CN',{hour12:false}))+'</small></div><time>'+clock(r.elapsed)+'</time></div>').join('');dialog('航行记录','FLIGHT LOG',text,'log');
}
function help(){
 const items=[
 ['pencil','建造自己的舰队','在「我的机库」点「新建飞船」，机头朝右绘制。可以保留手绘或使用 AI 精绘，然后存入机库或直接发射。再建一艘时，之前放飞的船会继续飞。'],
 ['orbit','查看星图','主航图始终俯视。点恒星系统、星云或星系进入结构检视；点行星、卫星或成员可继续下钻。拖动或方向键旋转，滚轮与加减键缩放，Esc 或缩出退回父层。观测档案提供名称、参数、来源与真实影像。'],
 ['timer','按真实时间飞行','现实经过一秒，航行时钟也经过一秒。点机库里的船可切换操控。P 可暂停当前船，其他船继续飞行。'],
 ['rocket','永久提升航速','空格、↑ 或脉冲按钮给当前船的巡航速度永久增加 10 m/s，最后一次最多加至航段上限。引擎逐步提速，接近航点时自动制动。点航速可看剩余距离和预计航时。'],
 ['rank','查看附近飞船','星图标出当前操控的船和附近飞船的实速。点航速可调整附近飞船的显示数量，打开舰队排名可追踪任意一艘船。']];
 dialog('飞行指南','FLIGHT MANUAL','<div class="help-grid">'+items.map(([icon,t,p])=>'<article><i>'+inkIcon(icon)+'</i><div><h3>'+t+'</h3><p>'+p+'</p></div></article>').join('')+'</div>');
}
function explainPhysics(){
 const leg=L.activeLeg(state);
 const earth=L.waypoints.find(p=>p.name==='地球'),moon=L.waypoints.find(p=>p.name==='月球');
 const earthMoon=earth&&moon?Math.hypot(earth.x-moon.x,earth.y-moon.y,earth.z-moon.z):NaN;
 const copy=[
 ['星图坐标','太阳是零公里航标，太阳系各站按日心距离排列，深空天体按真实方向与远征顺序展开。行星、月球等天体采用 JPL Horizons 在 2026 年 12 月 4 日 00:00 TDB 的位置。这一刻月球比地球更靠近太阳，地月中心相距 '+lengthLabel(earthMoon)+'。'],
 ['地月飞行','默认机体的巡航设定约 1.46 km/s，由地月平均距离和阿波罗 11 号约 73 小时的转移时间折算。飞船从相对航点静止开始，加速、滑行，再制动至停靠。'],
 ['深空速度','默认深空巡航参考旅行者 1 号约 17 km/s 的日心速度。帕克探测器在近日点曾达到约 192 km/s；这一纪录来自近太阳环境，游戏将它作为深空速度的绝对上界。'],
 ['航行与观察','参考时钟按现实时间 1× 推进。远征全图按距离环与真实方位展开，太阳系星位图展示固定历元的天体方位。航段里程和预计用时按三维坐标计算。模型省略公转、多体引力与燃料消耗。']
 ];
 dialog('飞行动力学','NAVIGATION MODEL','<div class="help-grid">'+copy.map(([t,v])=>'<article><div><h3>'+t+'</h3><p>'+v+'</p></div></article>').join('')+'</div><p class="fact" style="margin-top:12px">累计已飞 '+h(lengthLabel(state.distanceKm||0))+' · 本段剩余 '+h(lengthLabel(leg?Math.max(0,leg.distanceKm-(state.legTravelKm||0)):0))+'</p>');
}
$('physical-help').onclick=explainPhysics;
function confirmReturnForDesign() {
 return new Promise(resolve => {
  let confirmed = false;
  dialog('返航装配？', '', '<p class="dialog-intro">改装「'+h(ship.name)+'」会结束这艘船的本次航行，已到达的航点将写入记录。</p><div class="dialog-actions"><button class="outline-btn" id="keep-flying">继续设计</button><button class="burn" id="return-home">返航并装配</button></div>');
  modal.addEventListener('close', () => resolve(confirmed), {once:true});
  $('keep-flying').onclick = () => modal.close();
  $('return-home').onclick = () => {confirmed = true; modal.close();};
 });
}
const garage=$('garage-dialog'), garageRows=new Map();
function ownedShips() {return roster().filter(p=>(p.ownerId||p.id)===ownerId());}
function renderGarage(refreshImages=false) {
 if(!garage.open)return;
 const list=$('garage-ships'), fleet=ownedShips();
 const ids=new Set(fleet.map(p=>p.id));
 for(const [id,row] of garageRows)if(!ids.has(id)){row.node.remove();garageRows.delete(id);}
 // An account gets its credential before it draws a first ship. Until then there is no
 // current hull to edit, so the edit entry is disabled and the list offers the one useful step.
 $('garage-edit').disabled=!fleet.length;
 let empty=list.querySelector('.garage-empty');
 if(!fleet.length){
  if(!empty){
   empty=document.createElement('p');empty.className='garage-empty';
   empty.textContent='机库还没有飞船。点「新建飞船」，画出属于你的第一艘。';
  }
  if(list.firstElementChild!==empty)list.prepend(empty);
 }else if(empty)empty.remove();
 for(const p of fleet){
  let row=garageRows.get(p.id);
  if(!row){
   const node=document.createElement('div');node.className='garage-item';
   node.innerHTML='<button type="button" class="garage-row" data-control-ship="'+p.id+'"><span class="garage-avatar"></span><span class="garage-portrait"><canvas width="146" height="78" aria-hidden="true"></canvas></span><span class="garage-identity"><strong></strong><small></small></span><span class="garage-speed"></span><span class="garage-current"></span></button><button type="button" class="garage-delete" data-delete-ship="'+p.id+'">'+inkIcon('trash')+'</button>';
   row={node,pick:node.querySelector('.garage-row'),del:node.querySelector('.garage-delete'),hull:null,mark:null};
   garageRows.set(p.id,row);list.append(node);
  }
  const selected=p.id===currentId();
  row.pick.setAttribute('aria-pressed',String(selected));
  // Every row here is the same pilot, so the avatar identifies the owner and the name
  // stays the ship's. Username is shown where pilots are compared, not in this list.
  const owner=myProfile(), avatar=row.node.querySelector('.garage-avatar'), mark=owner?owner.avatar:-1;
  if(row.mark!==mark){row.mark=mark;avatar.innerHTML=owner?window.OrbitAvatars.svg(owner.avatar):'';avatar.hidden=!owner;}
  row.node.querySelector('strong').textContent=p.name;
  const phase=({ready:'整备中',playing:'飞行中',paused:'已暂停',win:'已抵达',loss:'已结束'})[p.phase]||'飞行中';
  row.node.querySelector('small').textContent=phase+' · '+(route[p.index]?.name||route[0].name)+' · #'+p.rank;
  row.node.querySelector('.garage-speed').textContent=speedLabel(p.speed||0);
  row.node.querySelector('.garage-current').textContent=selected?'当前':'操控';
  // Keep one ship in the hangar: the fleet always needs a hull to control.
  const onlyOne=fleet.length<=1;
  row.del.disabled=onlyOne;
  row.del.title=onlyOne?'至少保留一艘飞船':'删除飞船';
  row.del.setAttribute('aria-label',(onlyOne?'至少保留一艘飞船 · ':'删除 ')+p.name);
  if(refreshImages || row.hull!==p.ship){
   row.hull=p.ship;
   const canvas=row.node.querySelector('canvas'),ctx=canvas.getContext('2d');
   ctx.clearRect(0,0,canvas.width,canvas.height);H.draw(ctx,p.ship,73,39,116,-.10);
  }
 }
}
function openGarage(){
 if(systems.open)systems.close();
 if(!garage.open)garage.showModal();
 garage.scrollTop=0;renderGarage();
}
function switchPractice(id){
 if(!practice.select(id))return;
 practiceFocus=id;syncPractice();lastSector=-1;shipPanel();hud();persist();
 if(C.cameraInfo(stage)?.mode!=='solar')C.cameraCommand(stage,'follow',id);
}
function askDeleteShip(id){
 const target=ownedShips().find(p=>p.id===id);
 if(!target)return;
 if(ownedShips().length<=1){announce('至少保留一艘飞船，可先新建再删除这艘');return;}
 let busy=false;
 dialog('删除飞船','RETIRE HULL','<p class="dialog-intro">删除「'+h(target.name)+'」后，它会从机库、舰队排名和星图中一并移除，本次航行进度无法恢复。</p><p class="dialog-error" id="delete-error" hidden></p><div class="dialog-actions"><button class="outline-btn" id="keep-ship">保留飞船</button><button class="burn" id="delete-ship">删除飞船</button></div>');
 $('keep-ship').onclick=()=>modal.close();
 $('delete-ship').onclick=async()=>{
  if(busy)return;
  busy=true;
  const confirm=$('delete-ship'), error=$('delete-error');
  confirm.disabled=true;error.hidden=true;
  const wasCurrent=id===currentId();
  try{
   if(world){
    await net.remove(id);
    pendingDesigns.delete(id);
   }else{
    if(!practice.remove(id))throw new Error('至少保留一艘飞船，可先新建再删除这艘。');
    pendingDesigns.delete(id);
    if(wasCurrent)switchPractice(practice.current().id);
    else{
     if(practiceFocus===id){
      practiceFocus=practice.current().id;
      if(C.cameraInfo(stage)?.mode!=='solar')C.cameraCommand(stage,'follow',practiceFocus);
     }
     syncPractice();lastSector=-1;shipPanel();hud();persist();
    }
   }
   modal.close();
   announce('已删除 '+target.name+(wasCurrent?' · 当前操控 '+ship.name:''));
  }catch(err){
   busy=false;confirm.disabled=false;
   error.textContent=err.message||'删除失败，请重试。';error.hidden=false;
  }
 };
}
$('garage-ships').onclick=e=>{
 const remove=e.target.closest('[data-delete-ship]');
 if(remove){if(!remove.disabled)askDeleteShip(remove.dataset.deleteShip);return;}
 const button=e.target.closest('[data-control-ship]');if(!button)return;
 const id=button.dataset.controlShip;
 if(world){if(!net.control(id))return;}else switchPractice(id);
 garage.close();announce('当前操控 · '+ship.name);
};
$('garage-close').onclick=()=>garage.close();
garage.onclick=e=>{if(e.target===garage){const r=garage.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)garage.close();}};
window.addEventListener('orbit-art-loaded',()=>renderGarage(true));
// Onboarding: a brand-new pilot must set a profile and then design a first ship before the
// game opens. An existing pilot who only lacks a profile gets the same dialog, skippable.
const profileDialog=$('profile-dialog');
let onboardingActive=false, onboardingShipCreated=false, profileSettingsMode=false, pickedAvatar=0;
// A brand-new visitor must finish both steps. The server always seeds a default vessel to
// carry the identity, so "has ships" cannot tell new from returning; identity creation can.
const isNewVisitor=()=>world?net.fresh():practiceWasEmpty;
function markPicked(){
  for(const b of $('profile-avatars').children)b.setAttribute('aria-checked',String(Number(b.dataset.avatar)===pickedAvatar));
  $('profile-preview-avatar').innerHTML=window.OrbitAvatars.svg(pickedAvatar);
  $('profile-preview-fleet').textContent=$('profile-fleet-name').value.trim()||'（未命名舰队）';
  $('profile-preview-user').textContent=$('profile-username').value.trim()||'（未命名）';
}
function renderAvatarGrid(){
  const grid=$('profile-avatars');
  if(!grid.childElementCount){
    for(let i=0;i<window.OrbitAvatars.count;i++){
      const b=document.createElement('button');
      b.type='button';b.className='profile-avatar';b.dataset.avatar=String(i);
      b.setAttribute('role','radio');b.setAttribute('aria-label','头像 '+(i+1));
      b.innerHTML=window.OrbitAvatars.svg(i);
      b.onclick=()=>{pickedAvatar=i;markPicked();};
      grid.append(b);
    }
  }
  markPicked();
}
function showProfileError(message){const el=$('profile-error');el.textContent=message;el.hidden=!message;}
function openProfileDialog(required,settings=false){
  const current=myProfile();
  profileSettingsMode=settings;
  $('profile-title').textContent=settings?'我的设置':'设置飞行员资料';
  $('profile-save').textContent=settings?'保存设置':'完成';
  $('profile-skip').textContent=settings?'取消':'跳过';
  $('profile-skip').hidden=required;
  $('profile-username').value=current?.username||randomUsername();
  $('profile-fleet-name').value=current?.fleetName||defaultFleetName($('profile-username').value.trim());
  pickedAvatar=current?.avatar??randomAvatar();
  showProfileError('');
  renderAvatarGrid();
  if(!profileDialog.open)profileDialog.showModal();
  (settings?$('profile-fleet-name'):$('profile-username')).focus();
}
function openProfileSettings(){
  onboardingActive=false;
  if(systems.open)systems.close();
  openProfileDialog(false,true);
}
function afterProfile(){
  if(onboardingActive)editShip(true);
}
function startOnboarding(){
  const isNew=isNewVisitor();
  // A joined account can carry no ship: an earlier visit may end before the first drawing,
  // and the server never seeds a hull. Those pilots must finish the bench before playing too.
  const needShip=!!world && !ownedShips().length;
  if(!myProfile()){onboardingActive=isNew||needShip;openProfileDialog(onboardingActive);return true;}
  if(isNew||needShip){onboardingActive=true;editShip(true);return true;}
  return false;
}
profileDialog.addEventListener('cancel',e=>{if(onboardingActive)e.preventDefault();});
$('profile-username').addEventListener('input',markPicked);
$('profile-fleet-name').addEventListener('input',markPicked);
$('profile-random-name').onclick=()=>{$('profile-username').value=randomUsername();markPicked();};
$('profile-random-fleet').onclick=()=>{$('profile-fleet-name').value=randomFleetName();markPicked();};
$('profile-save').onclick=async()=>{
  const username=$('profile-username').value.trim();
  const fleetName=$('profile-fleet-name').value.trim();
  if(!fleetName){showProfileError('请填写舰队名称，或点「随机」。');return;}
  if(!username){showProfileError('请填写用户名，或点「随机」。');return;}
  if(!(await commitProfile({fleetName,username,avatar:pickedAvatar}))){showProfileError('保存失败，请重试。');return;}
  profileDialog.close();afterProfile();
};
$('profile-skip').onclick=async()=>{
  if(profileSettingsMode){profileDialog.close();return;}
  if(!(await commitProfile({fleetName:randomFleetName(),username:randomUsername(),avatar:randomAvatar()}))){showProfileError('保存失败，请重试。');return;}
  profileDialog.close();afterProfile();
};
function editShip(creating=false) {
 if(garage.open)garage.close();
 // With no hull in the hangar there is nothing to edit, so the bench opens a new drawing
 // instead of showing the practice default as if the account owned it.
 if(!creating && !ownedShips().length)creating=true;
 // A new ship starts as a blank board, never a template: the drawing is the whole point.
 const id=currentId(), source=creating ? {type:'drawing',name:'新飞船 '+(ownedShips().length+1),strokes:[]} : pendingDesigns.get(id)||ship;
 let attempt;
 H.open(source,async (design,options)=>{
  if(creating){
   if(world){
    const signature=JSON.stringify([design,options.launch]);
    if(attempt?.signature!==signature)attempt={signature,key:net.requestId()};
    await net.createShip(design,options.launch,attempt.key);
   }else{
    const newId=practice.create(design,options.launch);switchPractice(newId);
   }
   announce((options.launch?'新船已发射 · ':'已存入机库 · ')+design.name);
   onboardingActive=false;onboardingShipCreated=true;
   return true;
  }
  if(currentId()!==id)throw new Error('当前操控已切换，请在机库重新选择这艘船。');
  if(world && !ownedShips().some(p=>p.id===id))throw new Error('这艘飞船已不在机库，请新建一艘。');
  if(active && !state.result){
   // Swapping a hull mid-flight keeps the ship where it is; nothing is re-flown.
   const unchanged=ship.type===design.type && ship.name===design.name && ship.artId===design.artId && JSON.stringify(ship.strokes)===JSON.stringify(design.strokes);
   if(unchanged)return true;
  }
  if(world){
   pendingDesigns.set(id,design);
   if(!await remoteAction('design',design))throw new Error('设计稿已暂存，重连后可再次装配。');
   pendingDesigns.delete(id);
  }else{
   practice.equip(design);syncPractice();lastSector=-1;shipPanel();hud();persist();
  }
  announce('装配完成 · '+design.name);
  return true;
 },{creating,gate:()=>onboardingActive&&!onboardingShipCreated});
}
$('design').onclick=openGarage;
$('garage-edit').onclick=()=>editShip(false);
$('garage-new').onclick=()=>editShip(true);
$('help').onclick=help;$('all-route').onclick=()=>atlas();
function syncLangLabel(){$('lang-label').textContent=window.I18n.lang==='en'?'中文':'English';}
$('change-lang').onclick=()=>{window.I18n.setLang(window.I18n.lang==='en'?'zh':'en');syncLangLabel();hud();};
window.addEventListener('orbit-lang',syncLangLabel);syncLangLabel();
document.querySelectorAll('.nav').forEach(b=>b.onclick=()=>{if(b.dataset.view==='atlas')atlas();if(b.dataset.view==='log')logbook();if(b.dataset.view==='deck'&&modal.open)modal.close();});
function finish(){
 if(tour.active)return;
 const win=state.result==='win';record(state.result);blip(win?520:190,.3,win?380:-90);
 const racers=roster().map(r=>({...r,self:r.id===currentId()})).sort((a,b)=>a.rank-b.rank);
 const rows=racers.map((r,i)=>'<div class="'+(r.self?'self':'')+'"><span>'+pad(i+1)+'　'+h(r.name)+(r.self?' · 当前飞船':r.ownerId===ownerId()?' · 我的飞船':' · 玩家')+'</span><span>'+Math.round(100*r.distance/state.totalDistance)+'%</span></div>').join('');
 dialog(win?'抵达 '+route[state.index].name:'航行窗口已关闭','MISSION REPORT','<p class="dialog-intro">'+h(ship.name)+' 已抵达'+h(route[state.index].name)+'，本次航行已归档。</p><div class="result-metrics"><div><small>航行用时</small><strong>'+state.elapsed.toFixed(2)+'s</strong></div><div><small>舰队名次</small><strong>#'+state.rank+'</strong></div><div><small>脉冲次数</small><strong>'+state.pulseCount+'</strong></div></div><div class="results-rows">'+rows+'</div><div class="dialog-actions"><button id="again" class="burn">再次发射</button><button id="result-log" class="outline-btn">航行记录</button></div>');
 $('again').onclick=()=>{modal.close();mainAction();};$('result-log').onclick=logbook;
}
function updateLocalFlight(){
 if(world)return;
 if(tour.active){practice.advance(Date.now());syncPractice();if(Date.now()-lastLocalSave>15000){lastLocalSave=Date.now();persist();}return;}
 const from=state.index, result=state.result;
 const now=Date.now();practice.advance(now);syncPractice();
 if(state.index!==from){
  announce('抵达 '+route[state.index].name+' · 航点已记录');
  blip(640,.15,210);persist();
 }
 if(!result&&state.result){finish();hud();}
 if(now-lastLocalSave>15000){lastLocalSave=now;persist();}
}
function frame(now){
 const dt=Math.max(0,Math.min(100,now-prev));prev=now;frames++;
 if(now-fpsAt>=1000){fps=Math.round(frames*1000/(now-fpsAt));frames=0;fpsAt=now;}
 const overlay=modal.open||systems.open||garage.open||!!document.querySelector('.hg-dialog[open]');
 updateLocalFlight();
 if(!overlay)tickJourney(dt);
 if(!overlay&&(world||((!paused||!active)&&!state.result)))frameTime+=dt*.001;
 if(!overlay){
  const touring=tour.active;
  const camera=touring?null:world?net.camera():null;
  const pilots=touring?[tour.pilot]:roster(), focusId=touring?tour.id:world?net.focusId():practiceFocus;
  const focus=pilots.find(p=>p.id===focusId);
  C.render(stage,{...state,phase:!active?'ready':paused?'paused':state.phase,index:focus?.index??state.index,progress:focus?.progress??state.progress,time:frameTime,speed:focus?.speed??(active?state.speed:0),boost:focus?.boost??(active?state.boost:0),ship,
   nearbyLimit,reducedMotion:reduced.matches,fleet:{selfId:touring?'tour-view':currentId(),ownerId:touring?'tour-owner':ownerId(),pilots,focusId,profiles:touring?null:world?.profiles||null,profile:touring?null:myProfile(),...(camera||{}),localSimulation:touring||!world,onSelect:touring?()=>{}:observe,onCameraChange:touring?()=>{}:net.setCamera}});

 }
 if(now-lastHud>180){hud();lastHud=now;}
 requestAnimationFrame(frame);
}
window.__omGame={getState:()=>({...state,phase:!active?'ready':paused?'paused':state.phase}),getStats:()=>({fps,tick:state.tick,entities:roster().length}),sendAction:a=>{if(world){if(a?.type==='restart'&&state.result)remoteAction('launch');else if(a?.type==='boost')mainAction();return;}if(!active)start();if(a?.type==='restart'&&state.result){if(modal.open)modal.close();start();}else if(a?.type==='boost'&&!paused&&!modal.open)mainAction();}};
new ResizeObserver(scheme).observe($('schematic'));
addEventListener('orbit-art-loaded',scheme);
persist();showSound();shipPanel();hud();requestAnimationFrame(frame);
let lastDesignSignature='',connectedOnce=false;
function receiveWorld(next){
 const own=next.pilots.find(p=>p.id===net.id())||next.pilots.find(p=>(p.ownerId||p.id)===net.ownerId());
 const prevState=state,hadWorld=!!world;
 world=next;
 if(!own){connectedOnce=true;hud();return;} // A new account with no ship yet: onboarding opens the bench.
 const sameFlight=hadWorld && prevState.selfId===own.id;
 const newVisits=rememberVisits(next.pilots);
 if(!hadWorld && !debug)$('saved').textContent='舰队实时同步 · 航行记录保存在本机';
 const sig=JSON.stringify(own.ship);
 if(sig!==lastDesignSignature){ship=own.ship;stats=own.design||H.stats(ship);lastDesignSignature=sig;shipPanel();persist();}
 active=own.phase!=='ready';paused=own.phase==='paused';
 const result=['win','loss'].includes(own.phase)?own.phase:null;
 state={...own,index:own.index??0,progress:own.progress??0,totalDistance:next.totalDistance||L.totalDistanceKm||1,boostCost:0,result,selfId:own.id,tick:Math.round(own.elapsed*30),players:{[own.id]:{id:own.id,x:own.distance,z:0,connected:true}}};
 if(!sameFlight||prevState.index!==state.index){
  if(sameFlight && active && state.startedAt===prevState.startedAt){announce('抵达 '+route[state.index].name+' · 航点已记录');blip(640,.15,210);}
  lastSector=-1;
 }
 if(newVisits)persist();
 if(result && (!sameFlight||prevState.result!==result)){
  if(sameFlight)finish();else record(result);
 }
 connectedOnce=true;hud();
}
const initialConnection = net?.connect({ship, onWorld:receiveWorld, practicePilots:()=>practice.pilots(), profile:()=>myProfile(),
 practiceId:()=>practice.current().id, practiceFocus:()=>practiceFocus, onPracticeFocus:observe, onStatus:status => {
 netStatus = status;
 hud();
 if (status === 'reconnecting' && connectedOnce) announce('信号中断 · 正在重连共享空域');
}});
if (!net) netStatus = 'offline';
Promise.resolve(initialConnection).then(()=>{
  if(startOnboarding())return;
  const query=new URLSearchParams(location.search);
  if(query.has('hangar'))editShip(false);
  else if(query.has('garage'))openGarage();
  else if(query.has('instruments'))openSystem('instruments');
  if(query.has('autostart')&&!active)start();
});
})();
