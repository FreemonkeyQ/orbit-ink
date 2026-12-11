import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=name=>readFileSync(path.join(root,name),'utf8');
const logic=await import('data:text/javascript;base64,'+Buffer.from(read('logic.js')).toString('base64'));
let depth=0,draws=0;
const finite=args=>{for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n),'nonfinite Canvas coordinate');};
function context(canvas){
  let pixels=new Uint8ClampedArray(0);
  const g={canvas,save(){depth++;},restore(){assert.ok(depth>0,'unbalanced restore');depth--;},beginPath(){},closePath(){},clip(){},setLineDash(){},getTransform(){return {a:1,b:0,c:0,d:1};},measureText(text){return {width:[...String(text)].length*8};},createImageData(w,h){return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)};},putImageData(img){pixels=img.data;},getImageData(x,y,w,h){return {width:w,height:h,data:pixels.length===w*h*4?pixels:new Uint8ClampedArray(w*h*4)};},drawImage(image,...args){finite(args);g.lastImage=args;draws++;if(image?.getContext){const p=image.getContext('2d').getImageData(0,0,image.width,image.height).data;if(p.length)assert.ok(p.some((v,i)=>i%4===3&&v>0),'blank generated sphere');}},createRadialGradient(...args){finite(args);return {addColorStop(offset){assert.ok(offset>=0&&offset<=1);}};},createLinearGradient(...args){finite(args);return {addColorStop(offset){assert.ok(offset>=0&&offset<=1);}};}};
  for(const method of ['arc','ellipse','fillRect','strokeRect','clearRect','rect','moveTo','lineTo','translate','rotate','scale','setTransform','bezierCurveTo','quadraticCurveTo','roundRect'])g[method]=(...args)=>finite(args);
  for(const method of ['fill','stroke','strokeText','fillText'])g[method]=()=>{};
  return g;
}
function canvas(){const c={width:1000,height:700};const g=context(c);c.getContext=()=>g;return c;}
class Image {set src(value){this.url=value;}}
const sandbox={Image,URL,document:{createElement:canvas,baseURI:'http://localhost/'},console,performance:{now:()=>0},window:null};
sandbox.window=sandbox;sandbox.matchMedia=()=>({matches:false});sandbox.OrbitRules=logic;
vm.createContext(sandbox);
for(const name of ['deep-data.js','cosmos.js','deep-system.js','deep-view.js','solar-bodies.js'])vm.runInContext(read(name),sandbox,{filename:name});
const route=sandbox.Cosmos.route,data=sandbox.DeepData;
const diffuseTurnLimit=10*Math.PI/180;
for(const kind of ['nebula','region','galaxy']){
  const view={mode:'body',deepObject:{name:'rotation fixture',kind},yaw:.35,pitch:1.1,w:1000,h:700};
  sandbox.Cosmos.rotateDeep(view,10000,10000);
  assert.ok(Math.abs(view.yaw-(.35+diffuseTurnLimit))<1e-12,kind+' yaw stays within its small rotation range');
  assert.ok(Math.abs(view.pitch-(1.1-diffuseTurnLimit))<1e-12,kind+' pitch stays within its small rotation range');
  sandbox.Cosmos.rotateDeep(view,-10000,-10000);
  assert.ok(Math.abs(view.yaw-(.35-diffuseTurnLimit))<1e-12,kind+' opposite yaw stays bounded');
  assert.ok(Math.abs(view.pitch-(1.1+diffuseTurnLimit))<1e-12,kind+' opposite pitch stays bounded');
}
const planetView={mode:'body',deepObject:{name:'rotation fixture',kind:'planet'},yaw:.35,pitch:1.1};
sandbox.Cosmos.rotateDeep(planetView,10000,10000);
assert.equal(planetView.pitch,-Math.PI,'planets retain their full deep-view rotation range');
assert.equal(planetView.yaw, (0.35+60)%(2*Math.PI),'planets retain full yaw rotation');
for(const record of route)assert.equal(sandbox.Cosmos.objectTarget(record.name)?.index,route.indexOf(record),record.name+' resolves from search');
const searchPlanet=sandbox.Cosmos.objectTarget('TRAPPIST-1 b','TRAPPIST-1');
assert.equal(searchPlanet.type,'planet');assert.equal(searchPlanet.host,route.findIndex(record=>record.name==='TRAPPIST-1'));
const searchMember=sandbox.Cosmos.objectTarget('人马座 A*','银河系中心');
assert.equal(searchMember.type,'member');assert.equal(searchMember.chain.at(-1).name,'人马座 A*');assert.equal(searchMember.host,route.findIndex(record=>record.name==='银河系中心'));
const searchMoon=sandbox.Cosmos.objectTarget('火卫一','火星');
assert.equal(searchMoon.type,'solar');assert.equal(searchMoon.chain.at(-1).name,'火卫一');assert.ok(searchMoon.chain.at(-1).solarKey);
const nested=sandbox.Cosmos.objectTarget('M87*','M87');
assert.equal(nested.type,'member');assert.equal(nested.chain.map(member=>member.name).join('/'),'M87/M87*');
assert.equal(nested.host,route.findIndex(record=>record.name==='室女座星系团'));
assert.equal(sandbox.Cosmos.objectTarget('不存在天体'),null);
assert.equal(route.length,101);assert.equal(logic.tourOrder.length,100);assert.ok(route.every(Boolean));
assert.equal(logic.routeOrder.length,100);assert.equal(new Set(logic.routeOrder).size,100);
assert.ok(logic.routeOrder.every(i=>Number.isInteger(i)&&logic.waypoints[i]));
assert.ok(!logic.routeOrder.includes(logic.waypoints.findIndex(p=>p.name==='太阳')),'the Sun is an origin, not a tour stop');
assert.equal(logic.waypoints[logic.routeOrder[0]].name,'地球');assert.equal(logic.waypoints[logic.routeOrder[1]].name,'月球');
assert.equal(logic.waypoints[logic.routeOrder.at(-1)].name,'GN-z11');
const radius=i=>Math.hypot(logic.waypoints[i].x,logic.waypoints[i].y,logic.waypoints[i].z);
const farthest=logic.routeOrder.reduce((a,i)=>radius(i)>radius(a)?i:a,logic.routeOrder[0]);
assert.equal(farthest,logic.routeOrder.at(-1),'tour ends at the farthest catalogued object');
assert.ok(logic.routeOrder.some(i=>logic.waypoints[i].name==='史蒂文森 2-18'),'Stevenson is still visited');
assert.equal(logic.waypoints[logic.solarTourEnd+1].name,'比邻星');
const deep=route.slice(logic.solarTourEnd+1);
assert.equal(deep.length,70);
for(const record of deep){
  const dossier=data.dossiers[record.name];
  assert.ok(dossier,record.name+' dossier');assert.ok(dossier.features.length&&dossier.observations.length&&dossier.sources.length,record.name+' populated dossier');
  assert.equal(dossier.checkedAt,'2026-12-08');
  for(const s of dossier.sources)assert.ok(/^https:\/\//.test(s.url),record.name+' source');
  assert.ok(sandbox.DeepView.has(record.name),record.name+' deep view');
}
assert.equal(sandbox.DeepView.has('地球'),false);assert.equal(sandbox.DeepView.has('太阳'),false);
for(const name of ['TON 618','J0529-4351']){const flags=sandbox.DeepView.info({body:route.findIndex(r=>r.name===name),w:1000,h:700});assert.equal(flags.jets,false,name+' no undocumented jet');assert.equal(flags.accretion,true,name+' quasar accretion');}
const dormant=sandbox.DeepView.info({body:route.findIndex(r=>r.name==='Gaia BH1'),w:1000,h:700});assert.equal(dormant.accretion,false);assert.equal(dormant.jets,false);
assert.equal(data.systems['TRAPPIST-1'].planets.length,7);
assert.equal(data.systems['TRAPPIST-1'].planets.find(p=>p.key==='d').radiusEarth,.788);
assert.equal(data.systems['比邻星'].planets.find(p=>p.key==='c').au,null);
assert.equal(data.systems['比邻星'].planets.find(p=>p.key==='c').status,'disputed');
assert.ok(data.systems['巴纳德星'].planets.every(p=>p.radiusEarth===null));
assert.ok(data.systems['开普勒-90'].planets.filter(p=>['b','c','i','d','e','f'].includes(p.key)).every(p=>p.massEarth===null));
assert.ok(data.systems['PDS 70'].planets.find(p=>p.key==='b').au>20);
assert.equal(data.compact['PSR B1919+21'].radiusKm,null);
assert.ok(data.structures['斯蒂芬五重星系'].members.find(m=>m.name==='NGC 7320').foreground);
vm.runInContext(read('expedition-map.js'),sandbox,{filename:'expedition-map.js'});
function solarCamera(){
 const m=sandbox.ExpeditionMap.create();sandbox.ExpeditionMap.focus(m,'solar',1000,700);
 Object.assign(m,{zoom:m.goal.to.zoom,panX:m.goal.to.panX,panY:m.goal.to.panY,goal:null});
 const index=route.findIndex(r=>r.name==='地球'),p=m.layout.base[index];
 return {m,index,x:m.layout.cx+(p.x-m.layout.cx)*m.zoom+m.panX,y:m.layout.cy+(p.y-m.layout.cy)*m.zoom+m.panY};
}
for(const factor of [1.8,5.19,5.2]){const {m,x,y}=solarCamera();sandbox.ExpeditionMap.zoomAt(m,x,y,factor);assert.equal(m.stage,'solar','solar view allows zoom to '+factor+'x before planetary transition');}
const close=solarCamera();const solarEntryZoom=close.m.stageZoom;sandbox.ExpeditionMap.zoomAt(close.m,close.x,close.y,5.21);assert.equal(close.m.stage,'solar','a slight wheel keeps the solar chart');const overview=sandbox.ExpeditionMap.create();overview.layout=close.m.layout;sandbox.ExpeditionMap.focus(overview,{system:close.index},1000,700);const overviewZoom=overview.goal.to.zoom;sandbox.ExpeditionMap.zoomAt(close.m,close.x,close.y,Math.max(overviewZoom*.9,solarEntryZoom*5.3)/close.m.zoom);assert.equal(close.m.stage,'planet');assert.equal(close.m.subject,close.index);assert.ok(close.m.goal.to.zoom>solarEntryZoom*5.2,'planet target framing exceeds entry threshold');
const chartEntry=sandbox.ExpeditionMap.create();sandbox.ExpeditionMap.focus(chartEntry,'all',1000,700);Object.assign(chartEntry,{zoom:chartEntry.goal.to.zoom,panX:chartEntry.goal.to.panX,panY:chartEntry.goal.to.panY,goal:null});
const earthBase=chartEntry.layout.base[route.findIndex(r=>r.name==='地球')],ex=chartEntry.layout.cx+(earthBase.x-chartEntry.layout.cx)*chartEntry.zoom+chartEntry.panX,ey=chartEntry.layout.cy+(earthBase.y-chartEntry.layout.cy)*chartEntry.zoom+chartEntry.panY;
sandbox.ExpeditionMap.zoomAt(chartEntry,ex,ey,2.5);assert.equal(chartEntry.stage,'expedition','a slight wheel keeps the chart on the body');
sandbox.ExpeditionMap.zoomAt(chartEntry,ex,ey,20);assert.equal(chartEntry.stage,'planet','a deep wheel opens the body overview');
Object.assign(close.m,{zoom:close.m.stageZoom,goal:null});sandbox.ExpeditionMap.zoomAt(close.m,close.x,close.y,1/1.8);assert.equal(close.m.stage,'solar','wheel-out still restores solar view');
const chart=sandbox.ExpeditionMap.create();sandbox.ExpeditionMap.focus(chart,'all',1000,700);const chartBase=chart.layout.base;let closest=Infinity;for(let i=logic.solarTourEnd+1;i<chartBase.length;i++)for(let j=i+1;j<chartBase.length;j++)closest=Math.min(closest,Math.hypot(chartBase[i].x-chartBase[j].x,chartBase[i].y-chartBase[j].y));assert.ok(closest>26,'deep chart keeps readable icon separation');assert.ok(Math.min(...chartBase.slice(logic.solarTourEnd+1).map(p=>p.y))>chart.layout.top-8,'deep chart clears the header');assert.ok(Math.max(...chartBase.slice(logic.solarTourEnd+1).map(p=>p.y))<chart.layout.bottom+6,'deep chart clears the HUD');
const lensChart=sandbox.ExpeditionMap.create();
assert.equal(sandbox.ExpeditionMap.setLens(lensChart,'planets'),true);assert.equal(sandbox.ExpeditionMap.setLens(lensChart,'nope'),false);
sandbox.ExpeditionMap.focus(lensChart,'all',1000,700);
const lensRadius=name=>{const p=lensChart.layout.base[route.findIndex(r=>r.name===name)];return Math.hypot(p.pos.x,p.pos.y,p.pos.z)/lensChart.layout.maxR;};
assert.ok(Math.abs(lensRadius('太阳'))<1e-6,'planets lens keeps the Sun at the centre');
assert.ok(Math.abs(lensRadius('地球')-.94*radius(route.findIndex(r=>r.name==='地球'))/(4*logic.AU))<1e-12,'inner lens maps Earth at its exact linear 0–4 AU fraction');
assert.ok(lensRadius('地球')>.23,'inner planets receive more radial area');
assert.ok(lensRadius('木星')>Math.hypot(1000,700)/lensChart.layout.maxR,'Jupiter is beyond the entire inner view, not a dimmed rim');
assert.equal(sandbox.ExpeditionMap.project(lensChart,route.findIndex(r=>r.name==='木星')),null,'Jupiter has no visible inner-lens projection');
assert.ok(lensChart.layout.rings.some(r=>r.label==='4 AU'),'inner lens labels the actual 4 AU boundary');
assert.equal(sandbox.ExpeditionMap.setLens(lensChart,'group'),true);assert.equal(lensChart.layout,null);
sandbox.ExpeditionMap.focus(lensChart,'all',1000,700);
const andromedaKm=radius(route.findIndex(r=>r.name==='仙女座星系'));
assert.ok(Math.abs(lensRadius('仙女座星系')-(.12+.82*Math.log(andromedaKm/(40000*logic.LY))/Math.log(5e6/40000)))<1e-12,'Local Group lens uses its declared logarithmic distance');
assert.ok(lensChart.layout.rings.every(r=>Number.isFinite(r.r)&&r.r>0),'lens rings are finite');
const lensBands={planets:[0,4*logic.AU,false],outer:[4*logic.AU,45*logic.AU,false],near:[.2*logic.LY,2000*logic.LY,true],galaxy:[2000*logic.LY,40000*logic.LY,true],group:[40000*logic.LY,5e6*logic.LY,true],web:[5e6*logic.LY,1.4e10*logic.LY,true]};
const physicalCatalog=JSON.stringify(logic.waypoints);
const originalDrawBody=sandbox.Cosmos.drawBody;
for(const [key,[lo,hi,log]] of Object.entries(lensBands)){
 const m=sandbox.ExpeditionMap.create();sandbox.ExpeditionMap.setLens(m,key);sandbox.ExpeditionMap.focus(m,'all',1000,700);m.goal=null;
 const l=m.layout,classification=km=>km<lo?'context':km>hi?'outside':'focus';
 for(const km of [lo,hi])assert.equal(sandbox.ExpeditionMap.lensVisibility(key,km),'focus',key+' includes exact boundaries');
 assert.equal(sandbox.ExpeditionMap.lensVisibility(key,hi*(1+1e-8)),'outside',key+' excludes immediately beyond hi');
 if(lo>0)assert.equal(sandbox.ExpeditionMap.lensVisibility(key,lo*(1-1e-8)),'context',key+' groups immediately below lo');
 for(let q=0;q<=16;q++){
  const km=log?lo*Math.pow(hi/lo,q/16):lo+(hi-lo)*q/16;
  const expected=(lo>0?.12:0)+(.94-(lo>0?.12:0))*q/16;
  assert.ok(Math.abs(l.at(km)/l.maxR-expected)<1e-12,key+' exact declared radial mapping');
 }
 assert.ok(l.rings.every(r=>r.km>=lo&&r.km<=hi),key+' has no excluded ring annotations');
 assert.ok(l.rings.some(r=>r.km===hi),key+' retains its actual upper boundary ring');
 const ordered=l.base.slice().sort((a,b)=>a.km-b.km);
 for(let i=1;i<ordered.length;i++)if(ordered[i].km>ordered[i-1].km)assert.ok(ordered[i].r>ordered[i-1].r,key+' strictly preserves physical distance order including hidden objects: '+route[ordered[i-1].i].name+' → '+route[ordered[i].i].name+' ('+ordered[i-1].km+', '+ordered[i].km+'; '+ordered[i-1].r+', '+ordered[i].r+')');
 for(const p of l.base){
  assert.equal(p.visibility,classification(radius(p.i)),key+' physical boundary classification');
  assert.equal(p.km,radius(p.i),key+' exact distance metadata');
  for(const axis of ['x','y','z'])assert.equal(p.physical[axis],logic.waypoints[p.i][axis],key+' unchanged physical coordinates');
  if(p.visibility==='outside')assert.ok(p.r>2*Math.hypot(l.w,l.h),key+' outside points are beyond viewport extent');
  if(p.visibility==='focus'&&p.km>0){
   const wp=logic.waypoints[p.i],tilt=23.4393*Math.PI/180;
   assert.ok(Math.abs(p.pos.x/p.r-wp.x/p.km)<1e-12,key+' no false direction jitter');
   assert.ok(Math.abs(p.pos.z/p.r-(-wp.y*Math.sin(tilt)+wp.z*Math.cos(tilt))/p.km)<1e-12,key+' true 3D sky height');
  }
 }
 assert.equal(l.context?.count||0,l.base.filter(p=>p.visibility==='context').length,key+' one aggregate context accounts for every nearer stop');
 const drawn=[],texts=[],g=context(canvas());
 sandbox.Cosmos.drawBody=(c,artId)=>drawn.push(artId);g.fillText=text=>texts.push(text);
 const state={w:1000,h:700,expedition:m,hits:[],members:[],reduced:true};
 for(const [yaw,pitch,panX,panY] of [[0,0,0,0],[1.2,1.1,0,0],[2,.6,150,-60]]){
  Object.assign(m,{camYaw:yaw,camPitch:pitch,panX,panY});state.hits=[];drawn.length=0;texts.length=0;
  sandbox.ExpeditionMap.draw(g,state,0,()=>{});
  const allowed=new Set(l.base.filter(p=>p.visibility==='focus').map(p=>route[p.i].artId));
  assert.ok(drawn.every(id=>allowed.has(id)),key+' never draws hidden bodies under camera rotation/pan');
  for(const list of [m.points,m.labels])assert.ok(list.every(p=>l.base[Number(p.index??p.id)].visibility==='focus'),key+' isolates icons and labels');
  assert.ok(state.hits.flatMap(h=>h.indices||[]).every(i=>l.base[i].visibility==='focus'),key+' isolates all body/label hits');
  for(const p of l.base.filter(p=>p.visibility!=='focus'))assert.equal(sandbox.ExpeditionMap.project(m,p.i),null,key+' hidden projections stay inaccessible');
  assert.ok(texts.some(text=>String(text).includes(log?'对数距离压缩':'段内线性距离')),key+' truthfully labels its distance mapping');
 }
 if(key==='near'){
  const a=l.at(4*logic.LY)/l.maxR,b=l.at(50*logic.LY)/l.maxR;
  assert.ok(a>.38&&b-a>.22,'4–50 ly stars occupy useful separated radii instead of the central linear pile');
 }
 // Fleets keep the exact physical leg fraction, not a logarithmic progress ratio.
 const retained=l.base.filter(p=>p.visibility==='focus');
 const hidden=l.base.find(p=>p.visibility==='outside')||l.base.find(p=>p.visibility==='context');
 Object.assign(m,{zoom:1,panX:0,panY:0,camYaw:.7,camPitch:.4});
 const pilot={index:retained[0].i,transferTo:retained[1].i,tour:true,phase:'playing'};
 pilot.legTravelKm=logic.activeLeg(pilot).distanceKm*.25;
 const member={pilot},fleetState={...state,members:[member],target:member};let fleet=[];
 const plan=(c,s,items)=>{fleet=items;return [];};
 sandbox.ExpeditionMap.draw(g,fleetState,0,()=>{},plan,()=>{});
 const shipPosition=()=>{const a=logic.waypoints[pilot.index],b=logic.waypoints[pilot.transferTo];return {x:a.x+(b.x-a.x)*.25,y:a.y+(b.y-a.y)*.25,z:a.z+(b.z-a.z)*.25};};
 const expectedShip=()=>{const p=shipPosition(),km=Math.hypot(p.x,p.y,p.z),r=l.at(km),tilt=23.4393*Math.PI/180,x=p.x/km*r,y=(p.y*Math.cos(tilt)+p.z*Math.sin(tilt))/km*r,z=(-p.y*Math.sin(tilt)+p.z*Math.cos(tilt))/km*r,xx=x*Math.cos(m.camYaw)-y*Math.sin(m.camYaw),yy=x*Math.sin(m.camYaw)+y*Math.cos(m.camYaw);return {km,x:l.cx+xx*m.zoom+m.panX,y:l.cy+(yy*Math.cos(m.camPitch)-z*Math.sin(m.camPitch))*m.zoom+m.panY};};
 let expected=expectedShip();
 assert.equal(fleet[0].progress,.25,key+' uses physical ship progress');assert.equal(!!fleet[0].lensExcluded,classification(expected.km)!=='focus',key+' classifies the current physical position, not endpoints');
 if(classification(expected.km)==='focus')assert.ok(Math.abs(fleet[0].pin.x-expected.x)<1e-9&&Math.abs(fleet[0].pin.y-expected.y)<1e-9,key+' maps physical XYZ through the selected nonlinear distance lens');
 pilot.index=hidden.i;pilot.legTravelKm=logic.activeLeg(pilot).distanceKm*.25;
 let gradients=0;const gradient=g.createRadialGradient,strokes=[];g.createRadialGradient=(...args)=>{gradients++;return gradient(...args);};g.stroke=()=>strokes.push(g.strokeStyle);
 sandbox.ExpeditionMap.draw(g,fleetState,0,()=>{},plan,()=>{});
 expected=expectedShip();assert.equal(fleet[0].progress,.25,key+' crossing-boundary ship still tracks exact progress');assert.equal(!!fleet[0].lensExcluded,classification(expected.km)!=='focus',key+' hidden endpoint does not decide current-ship visibility');
 if(classification(expected.km)!=='focus')assert.equal(fleet[0].pin.front,false,key+' excluded physical position never fabricates a visible ship');
 assert.equal(gradients,0,key+' excluded leg has no tour exhaust or head glow');
 assert.ok(!strokes.includes('rgba(255,190,120,.96)'),key+' excluded active leg has no bright trail');
 g.createRadialGradient=gradient;
 // A stale label or a hidden body moved under the cursor must not bypass wheel gating.
 Object.assign(m,{zoom:69,camYaw:0,camPitch:0,panX:6-l.cx-hidden.pos.x*69,panY:6-l.cy-hidden.pos.y*69});
 m.labels=[{id:String(hidden.i),x:0,y:0,w:12,h:12}];
 sandbox.ExpeditionMap.zoomAt(m,6,6,2);assert.equal(m.stage,'expedition',key+' hidden stop is not a pointer target');
 // Solar framing uses only retained solar stops, never a hidden distant probe.
 if(key==='planets'||key==='outer'){
  Object.assign(m,{camYaw:0,camPitch:0});sandbox.ExpeditionMap.focus(m,'solar',1000,700);
  const solar=l.base.filter(p=>p.i<=logic.solarTourEnd&&p.visibility==='focus');
  const xs=solar.map(p=>p.pos.x),ys=solar.map(p=>p.pos.y);
  const zoom=Math.max(.7,Math.min(70,Math.min(680/Math.max(12,Math.max(...xs)-Math.min(...xs)),420/Math.max(12,Math.max(...ys)-Math.min(...ys)))*1.12));
  assert.ok(Math.abs(m.goal.to.zoom-zoom)<1e-12,key+' camera fits only retained solar bodies');
 }
 sandbox.ExpeditionMap.focus(m,{index:hidden.i},1000,700);
 assert.equal(m.lens,'full',key+' exact explicit navigation restores a lens containing its target');
 assert.equal(m.stage,'leg');assert.ok(sandbox.ExpeditionMap.project(m,hidden.i));
 assert.equal(depth,0,key+' balanced canvas state');
 // Inject exact boundary fixtures, including a beyond-web object absent from
 // the real catalog, to verify rendering rather than only helper outputs.
 const distances=[lo,hi,hi*(1+1e-8),...(lo>0?[lo*(1-1e-8)]:[])];
 const fixtures=distances.map((km,i)=>({name:`boundary-${key}-${i}`,x:km,y:0,z:0}));
 sandbox.OrbitRules={...logic,waypoints:[...logic.waypoints,...fixtures]};
 sandbox.Cosmos.route=[...route,...fixtures.map((p,i)=>({name:p.name,kind:'star',radiusKm:6371,artId:1000+i}))];
 const boundaries=sandbox.ExpeditionMap.create();sandbox.ExpeditionMap.setLens(boundaries,key);sandbox.ExpeditionMap.focus(boundaries,'all',1000,700);boundaries.goal=null;
 drawn.length=0;const boundaryState={w:1000,h:700,expedition:boundaries,hits:[],members:[],reduced:true};
 sandbox.ExpeditionMap.draw(g,boundaryState,0,()=>{});
 assert.ok(drawn.includes(1000)&&drawn.includes(1001),key+' renders both exact inclusive boundaries');
 assert.ok(!drawn.includes(1002)&&!drawn.includes(1003),key+' does not render immediately excluded fixtures');
 assert.ok(boundaryState.hits.flatMap(h=>h.indices||[]).every(i=>boundaries.layout.base[i].visibility==='focus'),key+' boundary fixtures cannot leak into hits');
 sandbox.OrbitRules=logic;sandbox.Cosmos.route=route;
}
sandbox.Cosmos.drawBody=originalDrawBody;
const badgeSource=read('cosmos.js'),badgeScope={contactBounds:()=>({left:0,right:1000,top:0,bottom:700}),window:{OrbitRules:logic}};vm.createContext(badgeScope);
vm.runInContext(badgeSource.slice(badgeSource.indexOf('  function planBadges('),badgeSource.indexOf('  function otherCards('))+';globalThis.plan=planBadges;globalThis.draw=drawBadges;',badgeScope);
const hiddenShip={w:1000,h:700,shown:[],hits:[]},hiddenCards=badgeScope.plan({},hiddenShip,[{lensExcluded:true,member:{pilot:{id:'outside'}},pin:{x:990,y:350,front:false}}]);
badgeScope.draw({},hiddenShip,hiddenCards);assert.equal(hiddenCards.length,0);assert.equal(hiddenShip.shown.length,0);assert.equal(hiddenShip.hits.length,0,'excluded ships do not leak into actual badge placement or hits');
assert.equal(JSON.stringify(logic.waypoints),physicalCatalog,'lenses never alter navigation physics');
const earthMoons=sandbox.SolarBodies.system('earth');
assert.equal(earthMoons.length,1);assert.ok(Math.abs(earthMoons[0].orbit-384400/6371)<.01,'Earth-Moon keeps its true 60.3 R orbit');
const jovian=sandbox.SolarBodies.system('jupiter');
assert.ok(jovian.find(m=>m.key==='io').orbit>5.5&&jovian.find(m=>m.key==='callisto').orbit>26,'Galilean orbits use real radii');
assert.equal(sandbox.SolarBodies.period('earth'),23.934);assert.ok(sandbox.SolarBodies.period('venus')<0,'Venus is retrograde');
assert.ok(Math.abs(sandbox.SolarBodies.spinPhase('earth',18)%(Math.PI*2))<.05,'Earth turns once per 18 s of display time');
assert.ok(sandbox.SolarBodies.features.jupiter.some(f=>f.name==='大红斑'),'Great Red Spot is marked');
const featureCenter=sandbox.SolarBodies.featureCenter('jupiter',0,0);assert.ok(Number.isFinite(featureCenter.rotation)&&Number.isFinite(featureCenter.latitude));
const planetChart=sandbox.ExpeditionMap.create();sandbox.ExpeditionMap.focus(planetChart,{body:route.findIndex(r=>r.name==='木星')},1000,700);
assert.equal(planetChart.stage,'body','planet body stays in the chart');assert.ok(sandbox.ExpeditionMap.selectFeature(planetChart,'jupiter',0));
assert.equal(planetChart.feature.index,0);sandbox.ExpeditionMap.clearFeature(planetChart);assert.equal(planetChart.feature,null);
const chart3=sandbox.ExpeditionMap.create();sandbox.ExpeditionMap.focus(chart3,'all',1000,700);
let tall=0;for(let i=1;i<chart3.layout.base.length;i++)if(Math.abs(chart3.layout.base[i].pos.z)>Math.abs(chart3.layout.base[tall].pos.z))tall=i;
assert.ok(Math.abs(chart3.layout.base[tall].pos.z)>1,'deep sky keeps real ecliptic height');
const projectTop=sandbox.ExpeditionMap.project(chart3,tall);
assert.ok(Math.abs(projectTop.x-chart3.layout.base[tall].x)<1e-6&&Math.abs(projectTop.y-chart3.layout.base[tall].y)<1e-6,'default camera is the top-down projection');
chart3.camPitch=1.5;const projectSide=sandbox.ExpeditionMap.project(chart3,tall);
assert.ok(Math.abs(projectSide.y-projectTop.y)>10,'side view reveals ecliptic height');
chart3.camPitch=0;chart3.camYaw=2*Math.PI;const projectRound=sandbox.ExpeditionMap.project(chart3,tall);
assert.ok(Math.abs(projectRound.y-projectTop.y)<1e-6&&Math.abs(projectRound.x-projectTop.x)<1e-6,'yaw wraps at 360 degrees');
chart3.camYaw=Math.PI/2;assert.ok(Math.abs(sandbox.ExpeditionMap.project(chart3,tall).x-projectTop.x)>1,'yaw orbits around the Sun');
sandbox.ExpeditionMap.reset(chart3);assert.equal(chart3.camYaw,0);assert.equal(chart3.camPitch,0);
const zoomChart=sandbox.ExpeditionMap.create();sandbox.ExpeditionMap.focus(zoomChart,'all',1000,700);Object.assign(zoomChart,{zoom:zoomChart.goal.to.zoom,panX:zoomChart.goal.to.panX,panY:zoomChart.goal.to.panY,goal:null});
const zoomIndex=route.findIndex(r=>r.name==='比邻星');const zoomBefore=sandbox.ExpeditionMap.project(zoomChart,zoomIndex);
sandbox.ExpeditionMap.zoomAt(zoomChart,zoomBefore.x,zoomBefore.y,1.2);
const zoomAfter=sandbox.ExpeditionMap.project(zoomChart,zoomIndex);
assert.ok(Math.hypot(zoomAfter.x-zoomBefore.x,zoomAfter.y-zoomBefore.y)<1.5,'wheel keeps the point under the cursor fixed');
assert.ok(Math.abs(zoomChart.zoom-1.2)<1e-9);
zoomChart.zoom=2.3;zoomChart.panX=zoomChart.panY=0;
const empty={x:6,y:6};
sandbox.ExpeditionMap.zoomAt(zoomChart,empty.x,empty.y,1.25);
assert.equal(zoomChart.stage,'expedition','empty space keeps zooming instead of entering a body');
assert.ok(zoomChart.zoom>2.4);
const enterChart=sandbox.ExpeditionMap.create();sandbox.ExpeditionMap.focus(enterChart,'all',1000,700);Object.assign(enterChart,{zoom:enterChart.goal.to.zoom,panX:enterChart.goal.to.panX,panY:enterChart.goal.to.panY,goal:null});
enterChart.zoom=2.3;enterChart.panX=enterChart.panY=0;
const earthIndex=route.findIndex(r=>r.name==='地球');const earthPoint=sandbox.ExpeditionMap.project(enterChart,earthIndex);
sandbox.ExpeditionMap.zoomAt(enterChart,earthPoint.x,earthPoint.y,1.25);
assert.equal(enterChart.stage,'expedition','a slight wheel over Earth keeps the chart');
sandbox.ExpeditionMap.zoomAt(enterChart,earthPoint.x,earthPoint.y,12);
assert.equal(enterChart.stage,'planet','a deep wheel over Earth enters the planet system');
enterChart.stage='expedition';enterChart.zoom=69;enterChart.goal=null;enterChart.panX=enterChart.panY=0;
sandbox.ExpeditionMap.zoomAt(enterChart,99999,99999,2);
assert.equal(enterChart.stage,'expedition','extreme empty pointer never auto-enters a body');
assert.equal(enterChart.zoom,70,'empty pointer keeps zooming to the maximum');
const rotChart=sandbox.ExpeditionMap.create();sandbox.ExpeditionMap.focus(rotChart,'all',1000,700);Object.assign(rotChart,{zoom:rotChart.goal.to.zoom,panX:rotChart.goal.to.panX,panY:rotChart.goal.to.panY,goal:null});
rotChart.camYaw=1.1;rotChart.camPitch=.5;const rotBefore=sandbox.ExpeditionMap.project(rotChart,zoomIndex);
sandbox.ExpeditionMap.zoomAt(rotChart,rotBefore.x,rotBefore.y,1.15);const rotAfter=sandbox.ExpeditionMap.project(rotChart,zoomIndex);
assert.ok(Math.hypot(rotAfter.x-rotBefore.x,rotAfter.y-rotBefore.y)<1.5,'pointer-centred zoom still holds after 3D orbit');
rotChart.zoom=2.3;rotChart.panX=rotChart.panY=0;const rotEarth=sandbox.ExpeditionMap.project(rotChart,earthIndex);
sandbox.ExpeditionMap.zoomAt(rotChart,rotEarth.x,rotEarth.y,1.25);assert.equal(rotChart.stage,'expedition','a slight wheel keeps the orbited chart');
sandbox.ExpeditionMap.zoomAt(rotChart,rotEarth.x,rotEarth.y,12);assert.equal(rotChart.stage,'planet','orbited chart enters the body under the pointer after a deep zoom');
const ctxt=context(canvas()),s={w:1000,h:700,body:0,yaw:.3,pitch:1.1,deepZoom:1,deepBounds:{x:10,y:80,w:640,h:560}};
const models=new Set();
for(const record of deep){
  s.body=route.indexOf(record);s.deepObject=null;s.deepSelection=null;
  sandbox.DeepView.draw(ctxt,s,1);assert.equal(depth,0,record.name+' Canvas state');
  const info=sandbox.DeepView.info(s);models.add(info.model);assert.ok(info.particleCount<=5000&&info.cacheSize<=6,record.name+' budget');
  for(const hit of s.deepHits){assert.ok(hit.x1>=hit.x0&&hit.y1>=hit.y0,record.name+' valid hit');}
}
for(const [name,sys] of Object.entries(data.systems)){
  s.body=route.findIndex(r=>r.name===name);s.deepObject=null;s.deepSelection=null;
  sandbox.DeepSystem.draw(ctxt,s,1);assert.equal(depth,0,name+' Canvas state');
  assert.equal(s.deepHits.length,sys.planets.length,name+' all selectable planets');
  for(const hit of s.deepHits){assert.ok(Number.isFinite(hit.x0)&&Number.isFinite(hit.y0),name+' bounded orbit');}
  assert.ok(sandbox.DeepSystem.info(s).cacheSize<=24);
}
s.body=route.findIndex(r=>r.name==='TRAPPIST-1');s.deepSelection=3;sandbox.DeepSystem.draw(ctxt,s,1);assert.equal(depth,0);assert.ok(draws>0);
const diameter=ctxt.lastImage[2];s.deepZoom=1.5;sandbox.DeepSystem.draw(ctxt,s,1);assert.ok(ctxt.lastImage[2]>diameter,'selected planet zoom changes pixels');s.deepZoom=1;
assert.ok(sandbox.DeepSystem.info(s).cachePixels<=8*1024*1024);
for(const key of ['sun',...Object.keys(sandbox.SolarBodies.config)]){
  const c=canvas();
  sandbox.SolarBodies.draw(c.getContext('2d'),key,500,350,24,0,1);
  assert.equal(depth,0,key+' solar Canvas state');
}
assert.equal(JSON.stringify(sandbox.SolarBodies.mapInfo('earth').layers),JSON.stringify(['clouds','night','specular']));
assert.ok(sandbox.SolarBodies.mapInfo('pluto').credit.includes('New Horizons'));
sandbox.fetch=async()=>({ok:true,json:async()=>JSON.parse(read('assets/celestial-media.json'))});
sandbox.document.getElementById=()=>null;
vm.runInContext(read('celestial-ui.js'),sandbox,{filename:'celestial-ui.js'});
assert.ok(!sandbox.CelestialUI.content(route.find(r=>r.name==='后发座星系团')).includes('光传播回望时间'),'distance is not relabeled by magnitude');
assert.ok(sandbox.CelestialUI.content(route.find(r=>r.name==='GN-z11')).includes('光传播回望时间'),'explicit lookback kind');
const pds=data.systems['PDS 70'].planets[0];assert.ok(sandbox.CelestialUI.content(route.find(r=>r.name==='PDS 70'),pds).includes('模型有效温度'),'effective vs equilibrium temperature');
assert.ok(!sandbox.CelestialUI.content({name:'<script>alert(1)</script>',fact:'<img onerror=alert(1)>',kind:'star'}).includes('<script>'),'escaped dossier text');
s.deepObject={name:'M87',kind:'galaxy',fact:'椭圆星系',structure:data.structures.M87};s.deepSelection=null;sandbox.DeepView.draw(ctxt,s,1);assert.ok(s.deepHits.some(hit=>hit.member.name==='M87*'));
const old=logic.setup({tick:0},['old']);Object.assign(old,{physicsVersion:7,index:33,transferTo:34,progress:.5,legTravelKm:100,legDistanceKm:200,visitedIds:['比邻星'],pulseBonusKmS:.4});
const migrated=logic.migrateFlight(old);assert.equal(logic.waypoints[migrated.index].name,'巴纳德星');assert.equal(logic.waypoints[migrated.transferTo].name,'天狼星');assert.equal(migrated.progress,.5);assert.equal(migrated.pulseBonusKmS,.4);
const v8=logic.setup({tick:0},['v8']);
Object.assign(v8,{physicsVersion:8,index:33,transferTo:34,legTravelKm:1,legDistanceKm:4,progress:.25,visitedIds:['比邻星']});
const kept=logic.migrateFlight(v8);assert.equal(kept.physicsVersion,logic.physicsVersion);assert.equal(logic.waypoints[kept.index].name,'巴纳德星');assert.equal(logic.waypoints[kept.transferTo].name,'波江座ε');assert.equal(kept.progress,.25);assert.ok(kept.totalDistanceKm>0);
const manifest=JSON.parse(read('assets/celestial-media.json'));assert.ok(Object.keys(manifest).length>=20);
const hashes=new Set();let bytes=0;
function webpDimensions(buf){
  assert.equal(buf.toString('ascii',0,4),'RIFF');assert.equal(buf.toString('ascii',8,12),'WEBP');
  for(let offset=12;offset+8<buf.length;){const type=buf.toString('ascii',offset,offset+4),size=buf.readUInt32LE(offset+4),start=offset+8;
    if(type==='VP8X')return [buf.readUIntLE(start+4,3)+1,buf.readUIntLE(start+7,3)+1];
    if(type==='VP8 ')return [buf.readUInt16LE(start+6)&0x3fff,buf.readUInt16LE(start+8)&0x3fff];
    if(type==='VP8L'){const bits=buf.readUInt32LE(start+1);return [(bits&0x3fff)+1,((bits>>>14)&0x3fff)+1];}
    offset=start+size+(size%2);
  }throw Error('missing WebP image chunk');
}
for(const [name,img] of Object.entries(manifest)){
  assert.ok(img.credit&&img.license&&img.source&&img.original,name+' license');assert.ok(img.path.startsWith('assets/observations/'));
  const buffer=readFileSync(path.join(root,img.path));bytes+=buffer.length;const dimensions=webpDimensions(buffer);
  assert.deepEqual(dimensions,[img.width,img.height],name+' dimensions');assert.ok(Math.max(...dimensions)<=2048&&Math.min(...dimensions)>200,name+' quality');
  const hash=createHash('sha256').update(buffer).digest('hex');assert.ok(!hashes.has(hash),name+' distinct image');hashes.add(hash);
}
function jpegDimensions(buf){assert.equal(buf.readUInt16BE(0),0xffd8);let offset=2;while(offset+9<buf.length){if(buf[offset]!==0xff){offset++;continue;}const marker=buf[offset+1];if([0xc0,0xc1,0xc2].includes(marker))return [buf.readUInt16BE(offset+7),buf.readUInt16BE(offset+5)];const length=buf.readUInt16BE(offset+2);offset+=length+2;}throw Error('JPEG dimensions missing');}
const materialSizes={
  'mercury-map.jpg':[2048,1024],'venus-map.jpg':[2048,1024],'mars-hd-map.jpg':[2048,1024],
  'jupiter-hd-map.jpg':[4096,2048],'saturn-hd-map.jpg':[2048,1024],'uranus-map.jpg':[2048,1024],
  'neptune-map.jpg':[2048,1024],'earth-map.jpg':[4096,2048],'moon-map.jpg':[4096,2048],
  'pluto-map.jpg':[2048,1024],'earth-clouds-map.jpg':[4096,2048],'earth-clouds-baked.jpg':[4096,2048],'earth-night-map.jpg':[4096,2048],
  'earth-specular-map.jpg':[2048,1024]
};
for(const [file,size] of Object.entries(materialSizes))assert.deepEqual(jpegDimensions(readFileSync(path.join(root,'assets',file))),size,file+' material');
console.log(`OK: ${deep.length} dossiers, ${Object.keys(data.systems).length} systems, ${models.size} 3D model families, ${Object.keys(manifest).length} licensed images (${(bytes/1048576).toFixed(2)} MB), nested M87*, v7 migration, bounded rendering.`);
