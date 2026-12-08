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
const close=solarCamera();const solarEntryZoom=close.m.stageZoom;sandbox.ExpeditionMap.zoomAt(close.m,close.x,close.y,5.21);assert.equal(close.m.stage,'planet');assert.equal(close.m.subject,close.index);assert.ok(close.m.goal.to.zoom>solarEntryZoom*5.2,'planet target framing exceeds entry threshold');
Object.assign(close.m,{zoom:close.m.stageZoom,goal:null});sandbox.ExpeditionMap.zoomAt(close.m,close.x,close.y,1/1.8);assert.equal(close.m.stage,'solar','wheel-out still restores solar view');
const chart=sandbox.ExpeditionMap.create();sandbox.ExpeditionMap.focus(chart,'all',1000,700);const chartBase=chart.layout.base;let closest=Infinity;for(let i=logic.solarTourEnd+1;i<chartBase.length;i++)for(let j=i+1;j<chartBase.length;j++)closest=Math.min(closest,Math.hypot(chartBase[i].x-chartBase[j].x,chartBase[i].y-chartBase[j].y));assert.ok(closest>26,'deep chart keeps readable icon separation');assert.ok(Math.min(...chartBase.slice(logic.solarTourEnd+1).map(p=>p.y))>chart.layout.top-8,'deep chart clears the header');assert.ok(Math.max(...chartBase.slice(logic.solarTourEnd+1).map(p=>p.y))<chart.layout.bottom+6,'deep chart clears the HUD');
const lensChart=sandbox.ExpeditionMap.create();
assert.equal(sandbox.ExpeditionMap.setLens(lensChart,'planets'),true);assert.equal(sandbox.ExpeditionMap.setLens(lensChart,'nope'),false);
sandbox.ExpeditionMap.focus(lensChart,'all',1000,700);
const lensRadius=name=>{const p=lensChart.layout.base[route.findIndex(r=>r.name===name)];return Math.hypot(p.pos.x,p.pos.y,p.pos.z)/lensChart.layout.maxR;};
assert.ok(Math.abs(lensRadius('太阳'))<1e-6,'planets lens keeps the Sun at the centre');
assert.ok(lensRadius('地球')>.1&&lensRadius('地球')<.18,'planets lens spreads the inner planets');
assert.ok(lensRadius('木星')>.7,'planets lens puts Jupiter at the focus edge');
assert.ok(lensChart.layout.rings.some(r=>r.label==='5 AU'),'planets lens labels the focus edge');
assert.equal(sandbox.ExpeditionMap.setLens(lensChart,'group'),true);assert.equal(lensChart.layout,null);
sandbox.ExpeditionMap.focus(lensChart,'all',1000,700);
assert.ok(lensRadius('仙女座星系')>.4&&lensRadius('仙女座星系')<.5,'Local Group lens centres Andromeda');
assert.ok(lensChart.layout.rings.every(r=>Number.isFinite(r.r)&&r.r>0),'lens rings are finite');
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
assert.equal(enterChart.stage,'planet','wheel over Earth enters the planet system');
enterChart.stage='expedition';enterChart.zoom=69;enterChart.goal=null;enterChart.panX=enterChart.panY=0;
sandbox.ExpeditionMap.zoomAt(enterChart,99999,99999,2);
assert.equal(enterChart.stage,'expedition','extreme empty pointer never auto-enters a body');
assert.equal(enterChart.zoom,70,'empty pointer keeps zooming to the maximum');
const rotChart=sandbox.ExpeditionMap.create();sandbox.ExpeditionMap.focus(rotChart,'all',1000,700);Object.assign(rotChart,{zoom:rotChart.goal.to.zoom,panX:rotChart.goal.to.panX,panY:rotChart.goal.to.panY,goal:null});
rotChart.camYaw=1.1;rotChart.camPitch=.5;const rotBefore=sandbox.ExpeditionMap.project(rotChart,zoomIndex);
sandbox.ExpeditionMap.zoomAt(rotChart,rotBefore.x,rotBefore.y,1.15);const rotAfter=sandbox.ExpeditionMap.project(rotChart,zoomIndex);
assert.ok(Math.hypot(rotAfter.x-rotBefore.x,rotAfter.y-rotBefore.y)<1.5,'pointer-centred zoom still holds after 3D orbit');
rotChart.zoom=2.3;rotChart.panX=rotChart.panY=0;const rotEarth=sandbox.ExpeditionMap.project(rotChart,earthIndex);
sandbox.ExpeditionMap.zoomAt(rotChart,rotEarth.x,rotEarth.y,1.25);assert.equal(rotChart.stage,'planet','orbited chart enters the body under the pointer');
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
