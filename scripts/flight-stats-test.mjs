#!/usr/bin/env node
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = name => readFileSync(new URL('../'+name,import.meta.url),'utf8');
const src = read('logic.js');
const moduleRules = await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const browser = vm.createContext({});
vm.runInContext(read('rules.js'),browser);
const plain = value => JSON.parse(JSON.stringify(value));
const stable = rules => (a,b) => rules.compareTravel(a,b) || a.id.localeCompare(b.id);

for (const rules of [moduleRules,browser.OrbitRules]) {
  const longer = {id:'z-long',distanceKm:2000,elapsed:90,visitedIds:['earth'],progress:0};
  const shorter = {id:'a-short',distanceKm:1000,elapsed:10,visitedIds:['earth','moon','mars'],progress:1,legTravelKm:999};
  assert.ok(rules.compareTravel(longer,shorter)<0,'odometer beats waypoint count, progress and flight time');
  assert.ok(rules.compareTravel({...shorter,drivePhase:'complete'},longer)>0,'completion never outranks a longer flight');
  assert.ok(rules.compareTravel({...longer,elapsed:10},longer)<0,'equal distances prefer shorter mission time');
  assert.equal(rules.compareTravel(longer,{...longer,id:'another',progress:1,visitedIds:['many','stops']}),0);
  const complete = {...longer,drivePhase:'complete'};
  assert.ok(rules.compareTravel({...complete,elapsed:20},complete)<0,'equal completed odometers retain finish-time ties');
  assert.deepEqual([longer,{...longer,id:'a-tie'}].sort(stable(rules)).map(p=>p.id),['a-tie','z-long']);

  assert.deepEqual(plain(rules.flightMetrics(null)),{distanceKm:0,elapsedSeconds:0,speedKmS:0});
  assert.deepEqual(plain(rules.flightMetrics({distance:123,elapsed:9,speed:.01})),{distanceKm:123,elapsedSeconds:9,speedKmS:.01});
  assert.deepEqual(plain(rules.flightMetrics({distanceKm:0,distance:999,elapsed:0,elapsedSeconds:999,speed:0,speedKmS:999})),{distanceKm:0,elapsedSeconds:0,speedKmS:0});
  assert.deepEqual(plain(rules.flightMetrics({distanceKm:NaN,distance:12,elapsed:Infinity,speed:-5})),{distanceKm:12,elapsedSeconds:0,speedKmS:0});
  assert.equal(rules.flightMetrics({distanceKm:-1,distance:999}).distanceKm,0);
  assert.deepEqual(plain(rules.flightMetrics({distance:'123',elapsed:'9',speed:true,positionKm:{x:1e12},legTravelKm:50,visitedIds:['earth','moon'],createdAt:1,properElapsed:500,simElapsed:900})),{distanceKm:0,elapsedSeconds:0,speedKmS:0},'invalid or unrelated fields cannot invent flight metrics');
  assert.deepEqual(plain(rules.flightLabels({})),{distance:'0 km',speed:'0 m/s',duration:'00:00:00'});
  assert.deepEqual(plain(rules.flightLabels({distanceKm:12.34567,speed:.01,elapsed:3661.9})),{distance:'12.346 km',speed:'10 m/s',duration:'01:01:01'});
  assert.equal(rules.flightLabels({distanceKm:rules.AU}).distance,'1 AU');
  assert.equal(rules.flightLabels({distanceKm:rules.LY}).distance,'1 ly');
  assert.equal(rules.flightLabels({distanceKm:2.5*rules.LY}).distance,'2.5 ly');
  assert.equal(rules.flightLabels({speed:1}).speed,'1 km/s');
  assert.equal(rules.flightLabels({speed:12.34567}).speed,'12.346 km/s');
  assert.equal(rules.flightLabels({elapsed:86399}).duration,'23:59:59');
  assert.equal(rules.flightLabels({elapsed:86400}).duration,'1d 00:00:00');
  assert.equal(rules.flightLabels({elapsed:3*86400+3661}).duration,'3d 01:01:01');
  assert.deepEqual(plain(rules.flightLabels(rules.flightMetrics(longer))),plain(rules.flightLabels(longer)));

  const state = rules.setup({tick:0},['test']); state.rivals=[];
  rules.advanceRealSeconds(state,10);
  assert.ok(state.distanceKm>0);
  assert.equal(state.elapsed,10);
  state.phase='paused';
  const paused = plain(rules.flightMetrics(state));
  rules.advanceRealSeconds(state,3600);
  assert.deepEqual(plain(rules.flightMetrics(state)),paused,'paused coordinate time and distance do not advance');
  state.phase='playing';
  rules.advanceRealSeconds(state,2);
  assert.equal(state.elapsed,12);
  assert.ok(state.distanceKm>paused.distanceKm);
  state.phase='paused';
  const reset = rules.applyAction(state,'test',{type:'restart'},{tick:state.tick});
  assert.deepEqual(plain(rules.flightMetrics(reset)),{distanceKm:0,elapsedSeconds:0,speedKmS:0});

  const dwell = rules.setup({tick:0},['dwell']); dwell.rivals=[];
  Object.assign(dwell,{drivePhase:'dwell',dwellTicks:12,legOdometerKm:123,legTravelKm:0});
  rules.advanceRealSeconds(dwell,1/rules.meta.tickRate);
  assert.equal(dwell.elapsed,1/rules.meta.tickRate,'automatic dwell counts as coordinate mission time');
  assert.equal(dwell.distanceKm,123,'dwell retains the cumulative odometer');
  assert.equal(dwell.speed,0);
}

// Execute the existing backend sorting bodies, without starting servers or touching disk.
const records = [
  {id:'z-long',state:{distanceKm:2000,elapsed:90,visitedIds:['earth']}},
  {id:'a-short',state:{distanceKm:1000,elapsed:1,visitedIds:['earth','moon','mars'],progress:1}},
  {id:'a-tie',state:{distanceKm:2000,elapsed:90}}
];
for (const name of ['server.mjs','worker/src/world.js']) {
  const source = read(name);
  const body = source.match(/(?:function )?sortedPilots\(\)\s*\{([\s\S]*?)\n\s*\}/)?.[1];
  assert.ok(body?.includes('rules.compareTravel(a.state'),name+' reuses the shared comparator');
  const context = vm.createContext({rules:moduleRules,pilots:new Map(records.map(p=>[p.id,p]))});
  const expression = name==='server.mjs' ? '(function(){'+body+'})()' : '(function(){'+body+'}).call({pilots})';
  assert.deepEqual(plain(vm.runInContext(expression,context).map(p=>p.id)),['a-tie','z-long','a-short']);
  assert.match(source,/elapsed:\s*s\.elapsed/);
  assert.match(source,/distanceKm:\s*s\.distanceKm/);
}

function storage(entries = []) {
  const values = new Map(entries);
  return {get length(){return values.size;},key:i=>[...values.keys()][i]??null,
    getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,String(value)),removeItem:key=>values.delete(key)};
}
const now = Date.now();
const vessels = records.map(({id,state})=>({id,ship:{name:id},phase:'paused',at:now,
  state:{...moduleRules.setup({tick:0},[id]),...state,rivals:[]}}));
const practiceWindow = {OrbitRules:moduleRules,Hangar:{},addEventListener(){}};
const practiceContext = vm.createContext({window:practiceWindow,Date,localStorage:storage([
  ['orbit-ink.practice-fleet.v1',JSON.stringify({vessels})]
]),sessionStorage:storage()});
vm.runInContext(read('practice-fleet.js'),practiceContext);
const practice = practiceWindow.PracticeFleet.open({});
const before = plain(practice.pilots().map(moduleRules.flightMetrics));
practice.advance(now+3600000);
assert.deepEqual(plain(practice.pilots().map(moduleRules.flightMetrics)),before,'practice pause ignores wall-clock age');
assert.deepEqual(plain(practice.pilots().sort((a,b)=>a.rank-b.rank).map(p=>p.id)),['a-tie','z-long','a-short']);

// Minimal DOM harness: run fleet.js itself to check both views, metrics, owner
// filtering, accessible labels, current markers and node reuse without dependencies.
class Element {
  constructor(tag){this.tagName=tag;this.children=[];this.attributes={};this.dataset={};this.className='';this.classList={add:(...names)=>{this.className+=' '+names.join(' ');}};}
  get textContent(){return this._text??this.children.map(c=>c.textContent).join('');}
  set textContent(value){this._text=String(value);this.children=[];}
  set innerHTML(value){this._text='';this.children=[];if(value.includes('lb-tab-rank')){const badge=new Element('b');badge.className='lb-tab-rank';this.append(badge);}}
  append(...nodes){for(const node of nodes){node.remove();node.parentElement=this;this.children.push(node);}}
  replaceChildren(...nodes){for(const child of this.children)child.parentElement=null;this.children=[];this._text=undefined;this.append(...nodes);}
  insertBefore(node,next){node.remove();node.parentElement=this;const at=next?this.children.indexOf(next):this.children.length;this.children.splice(at,0,node);}
  remove(){if(this.parentElement){const list=this.parentElement.children;list.splice(list.indexOf(this),1);this.parentElement=null;}}
  setAttribute(key,value){this.attributes[key]=String(value);}
  getAttribute(key){return this.attributes[key];}
  get lastElementChild(){return this.children.at(-1);}
  querySelector(selector){return this.querySelectorAll(selector)[0]??null;}
  querySelectorAll(selector){const matches=[];const visit=node=>{for(const child of node.children){if(child.className.split(' ').includes(selector.slice(1)))matches.push(child);visit(child);}};visit(this);return matches;}
}
const panel = new Element('section'),aside = new Element('aside');
const document = {createElement:tag=>new Element(tag),querySelector:()=>null,addEventListener(){},
  getElementById:id=>({'fleet-panel':panel,'sky-leaderboard':aside}[id]??null)};
const fleetWindow = {OrbitRules:moduleRules,inkIcon:()=>'',addEventListener(){},dispatchEvent(){}};
const uiContext = vm.createContext({window:fleetWindow,document,location:{protocol:'file:',pathname:'/index.html',href:'file:///index.html'},
  URL,Event,localStorage:storage(),matchMedia:()=>({matches:true}),setTimeout,clearTimeout,setInterval,clearInterval});
vm.runInContext(read('fleet.js'),uiContext);
const pilots = [
  {id:'short',ownerId:'practice',name:'Short hull',rank:2,phase:'paused',online:false,distanceKm:1000,elapsed:3661,speed:.01,visitedIds:['earth','moon']},
  {id:'long',ownerId:'practice',name:'Long hull',rank:1,phase:'playing',online:true,distanceKm:2000,elapsed:86400,speed:12,visitedIds:['earth']},
  {id:'other',ownerId:'other-owner',name:'Other hull',rank:3,phase:'playing',online:false,distanceKm:0,elapsed:0,speed:0}
];
await fleetWindow.Fleet.connect({practicePilots:()=>pilots,practiceId:()=> 'long',practiceFocus:()=> 'long'});
const board = panel.querySelector('.fk-list'),list = aside.querySelector('.lb-list');
assert.equal(board.children[0].querySelector('.fk-name').textContent,'Long hull · 当前');
assert.equal(list.children[0].querySelector('.lb-name').textContent,'Long hull · 当前');
const fullRow=board.children[0],leaderRow=list.children[0];
for(const node of [fullRow,leaderRow.querySelector('.lb-row')]) {
  const label=node.getAttribute('aria-label');
  for(const text of ['累计航程 2000 km','速度 12 km/s','飞行时间 1d 00:00:00'])assert.ok(label.includes(text));
  assert.equal(node.querySelectorAll('.flight-stat-value').length,3);
  assert.equal(node.getAttribute('aria-pressed'),'true');
}
assert.equal(list.children[1].querySelector('.lb-detail').textContent,'未设置用户名');
assert.equal(list.children[2].querySelector('.lb-detail').textContent,'未设置用户名');
const views=aside.querySelectorAll('.lb-view');
views[1].onclick();
assert.equal(views[1].getAttribute('aria-pressed'),'true');
assert.equal(list.children.length,2,'my fleet filters by owner');
assert.equal(list.children[0],leaderRow,'view changes reuse owned rows');
assert.equal(list.children[0].querySelector('.lb-row').dataset.self,'true');
assert.equal(list.children[1].querySelector('.lb-duration').lastElementChild.textContent,'01:01:01');
views[0].onclick();
assert.equal(list.children.length,3);
pilots[0].distanceKm=3000;
fleetWindow.Fleet.refresh();
assert.equal(board.children[1],fullRow,'reordering reuses full-table rows');
assert.equal(list.children[1],leaderRow,'reordering reuses leaderboard rows');
assert.equal(board.children[0].querySelector('.fk-distance').lastElementChild.textContent,'3000 km');
assert.equal(list.children[0].querySelector('.lb-distance').lastElementChild.textContent,'3000 km');
const css=read('fleet.css');
assert.doesNotMatch(css,/\.lb-speed\s*\{\s*display:\s*none/,'mobile must keep speed visible');
assert.match(css,/\.flight-stat-value\s*\{[^}]*overflow-wrap:anywhere/,'long numbers wrap instead of truncating');
console.log('OK: module/classic metrics and labels, cumulative ranking, pause/dwell/reset, backend/practice reuse, both fleet views and row reuse.');
