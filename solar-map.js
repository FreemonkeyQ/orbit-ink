(() => {
  'use strict';

  const G = window.SolarGeometry, tau = Math.PI * 2;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const waypoints = window.OrbitRules.waypoints;
  const names = G.nodes.map(({id})=>waypoints[id].name);
  const planetNames = ['水星','金星','地球','火星','木星','土星','天王星','海王星'];
  const bodies = {
    '太阳':['sun',40], '水星':['mercury',7.6], '金星':['venus',11.5], '月球':['moon',5.6],
    '地球':['earth',13.8],'火星':['mars',10.5], '木星':['jupiter',25], '土星':['saturn',20],
    '天王星':['uranus',15.8], '海王星':['neptune',16.3], '冥王星':['pluto',6.4]
  };
  const markerSize = {'灶神星':3.8,'谷神星':4.5,'哈雷彗星':4,'小行星带':3.1,'柯伊伯带':3.1};
  const sunIndex = names.indexOf('太阳'), moonIndex = names.indexOf('月球'), earthIndex = names.indexOf('地球');
  const probePriority = new Set(['旅行者1号','旅行者2号','新视野号','帕克太阳探测器']);
  const toId = i => i===sunIndex?'sun':i;
  const toIndex = id => id==='sun'?sunIndex:Number(id);
  const orbitInk = {'水星':'#b8aba1','金星':'#d8b78e','地球':'#75bfd7','火星':'#ca987c','木星':'#d2af8a','土星':'#ceb997','天王星':'#87c7d0','海王星':'#849fcb'};
  const asteroidDust = [];
  let seed = 6371;
  const rand = () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 1320; i++) {
    const angle = rand() * tau, kuiper = i >= 1040;
    const a = kuiper ? 33 + 13 * rand() : 2.15 + .99 * (rand() + rand()) / 2;
    const height = (rand() - .5) * (kuiper ? 1.8 : .13);
    asteroidDust.push({...G.projectAU(a * Math.cos(angle), a * Math.sin(angle), height),
      size:.27 + rand() ** 4 * 1.04, shade:rand(), kuiper});
  }
  function create() {
    return {zoom:1, bearing:0, panX:0, panY:0, selected:'all', showRoute:true, layout:null, chart:null, points:[], labels:[], fleet:[]};
  }
  function layout(w,h,bearing) {
    const portrait = w < h * .92;
    const short = h < 490;
    const top = short ? 57 : portrait ? 150 : Math.min(113,h * .16);
    const bottom = h - (short ? 62 : portrait ? 123 : Math.min(132,h * .18));
    const aw = w - (portrait ? 44 : Math.min(155,w * .11)), ah = Math.max(120,bottom - top);
    const roll = portrait ? -Math.PI * .47 : -.16;
    const tilt = portrait ? clamp(aw / ah * .77,.43,.8) : clamp(ah / aw * .9,.29,.62);
    const cr = Math.cos(roll), sr = Math.sin(roll);
    const span = Math.min(aw / (2 * Math.hypot(cr,tilt * sr)),ah / (2 * Math.hypot(sr,tilt * cr)));
    const az = (portrait ? 18 : 34) * Math.PI / 180 + bearing;
    const ca = Math.cos(az), sa = Math.sin(az);
    const up = Math.sqrt(1 - tilt * tilt);
    function vector(p) {
      const x = p.x * ca + p.y * sa, y = (p.x * sa - p.y * ca) * tilt - p.z * up;
      return {x:(x * cr - y * sr) * span, y:(x * sr + y * cr) * span};
    }
    return {w,h,bearing,cx:w*.50,cy:(top+bottom)/2,span,portrait,vector,
      rx:(w-(portrait?55:Math.min(160,w*.14)))*.49,ry:Math.max(64,(bottom-top)*.49),
      iconScale:clamp(span / (portrait ? 452 : 550),.54,1.25)};
  }
  function pathOf(points) {
    const path=new Path2D();
    points.forEach(({x,y},i)=>i?path.lineTo(x,y):path.moveTo(x,y));
    return path;
  }
  function routeChart(m){
    const l=m.layout,total=names.length-1;
    const spiral=u=>{
      // On a narrow screen, put the gas giants on the long vertical sweep:
      // Saturn's horizontal ring then has clearance on both sides.
      const angle=(l.portrait?-3.1:-1.91)+m.bearing+8.45*u;
      return {x:l.rx*u*Math.cos(angle),y:l.ry*u*Math.sin(angle)};
    };
    const resolution=40,params=[],vertices=[],lengths=[];
    const stationU=names.map((_,i)=>Math.sqrt(i/total));
    let length=0;
    for(let i=0;i<total;i++){
      for(let j=0;j<resolution;j++){
        const u=stationU[i]+(stationU[i+1]-stationU[i])*j/resolution,p=spiral(u),prev=vertices.at(-1);
        if(prev)length+=Math.hypot(p.x-prev.x,p.y-prev.y);
        vertices.push(p);params.push(u);lengths.push(length);
      }
    }
    const end=spiral(1),prev=vertices.at(-1);length+=Math.hypot(end.x-prev.x,end.y-prev.y);
    vertices.push(end);params.push(1);lengths.push(length);
    const distanceAt=i=>lengths[i*resolution];
    function between(from,to,t) {
      if(!Number.isInteger(from)||!Number.isInteger(to)||!names[from]||!names[to])return null;
      if(t<=0)return vertices[from*resolution];if(t>=1)return vertices[to*resolution];
      const d=distanceAt(from)+(distanceAt(to)-distanceAt(from))*t;
      let low=0,high=lengths.length-1;
      while(high-low>1){const mid=(low+high)>>1;if(lengths[mid]<d)low=mid;else high=mid;}
      const mix=(d-lengths[low])/(lengths[high]-lengths[low]||1);
      return spiral(params[low]+mix*(params[high]-params[low]));
    }
    const section=(from,to)=>pathOf(vertices.slice(Math.min(from,to)*resolution,Math.max(from,to)*resolution+1));
    return {pts:stationU.map(spiral),between,course:pathOf(vertices),section,showRoute:true,zoom:m.zoom};
  }
  function makeChart(m) {
    if(m.showRoute)return routeChart(m);
    const l=m.layout,pts=G.nodes.map(l.vector);
    const moon=pts[moonIndex],earth=pts[earthIndex],dx=moon.x-earth.x,dy=moon.y-earth.y;
    const separation=(l.portrait?33:51)*l.iconScale/Math.sqrt(m.zoom);
    const extra=Math.max(0,separation/Math.max(.001,Math.hypot(dx,dy))-1);
    const moonShift={x:dx*extra,y:dy*extra};
    pts[moonIndex]={x:moon.x+moonShift.x,y:moon.y+moonShift.y};
    function between(from,to,t) {
      const p=G.sampleBetween(from,to,t);if(!p)return null;
      const q=l.vector(p),weight=(from===moonIndex?1-t:0)+(to===moonIndex?t:0);
      return {x:q.x+moonShift.x*weight,y:q.y+moonShift.y*weight};
    }
    const orbitPaths=G.orbits.map(orbit=>{
      const vertices=orbit.points.slice(0,-1).map(l.vector),planet=pts[orbit.id];
      let nearest=0;
      for(let i=1;i<vertices.length;i++)
        if(Math.hypot(vertices[i].x-planet.x,vertices[i].y-planet.y)<Math.hypot(vertices[nearest].x-planet.x,vertices[nearest].y-planet.y))nearest=i;
      const arc=[];
      for(let i=-38;i<=8;i++)arc.push(vertices[(nearest+i+vertices.length)%vertices.length]);
      return {id:orbit.id,path:pathOf([...vertices,vertices[0]]),arc:pathOf(arc),start:arc[0],end:arc.at(-1)};
    });
    return {pts,between,orbitPaths,dust:asteroidDust.map(p=>({...p,...l.vector(p)})),zoom:m.zoom,showRoute:false};
  }
  function setup(m,w,h) {
    const resized = !m.layout || m.layout.w !== w || m.layout.h !== h;
    if (resized || m.layout.bearing !== m.bearing) {
      const previous = m.layout;
      m.layout = layout(w,h,m.bearing);
      if (previous) {m.panX *= w / previous.w; m.panY *= h / previous.h;}
      m.chart = null;
      if (resized) m.sky = null;
    }
    if (!m.chart || m.chart.zoom !== m.zoom || m.chart.showRoute !== m.showRoute) m.chart = makeChart(m);
  }
  const screen = (m,p) => ({x:m.layout.cx + m.panX + p.x * m.zoom, y:m.layout.cy + m.panY + p.y * m.zoom});
  function reset(m) {m.panX = m.panY = 0; m.zoom = 1; m.bearing=0; m.selected = 'all';}
  function zoomAt(m,x,y,factor) {
    const l = m.layout;
    if (!l) return;
    const zoom = clamp(m.zoom * factor,.63,9);
    const applied = zoom / m.zoom;
    m.panX = x - l.cx - (x - l.cx - m.panX) * applied;
    m.panY = y - l.cy - (y - l.cy - m.panY) * applied;
    m.zoom = zoom;
  }
  function select(m,id,center) {
    if (id === 'all') {reset(m);return;}
    const i=toIndex(id);if(!G.nodes[i])return;
    m.selected=String(toId(i));
    if (center && m.layout) {
      setup(m,m.layout.w,m.layout.h);
      const p=m.chart.pts[i];
      m.panX = -p.x * m.zoom;
      m.panY = -p.y * m.zoom;
    }
  }
  function backdrop(ctx,m,leg,field,starField,drift,t) {
    const {w,h} = m.layout;
    const ratio = Math.min(2,window.devicePixelRatio || 1);
    const key = [m.panX,m.panY,m.selected,m.showRoute,leg?.from,leg?.to,ratio].join('/');
    if (!m.sky || m.skyChart !== m.chart || m.skyKey !== key) {
      const layer = m.sky || document.createElement('canvas');
      const pw=Math.round(w*ratio), ph=Math.round(h*ratio);
      if(layer.width!==pw)layer.width=pw;
      if(layer.height!==ph)layer.height=ph;
      const g = layer.getContext('2d');
      g.setTransform(pw/w,0,0,ph/h,0,0);
      field(g,w,h,0,0,0,null,false);
      g.fillStyle = 'rgba(4,9,18,.36)'; g.fillRect(0,0,w,h);
      drawOrbits(g,m,leg);
      m.sky = layer;m.skyChart=m.chart;m.skyKey=key;
    }
    ctx.drawImage(m.sky,0,0,w,h);
    // Stars are drawn live so they can stream while a ship is flying. The cached layer
    // already carries the darkening overlay, so match that dimming here.
    if(starField){ctx.save();ctx.globalAlpha=.64;starField(ctx,w,h,t,0,0,drift);ctx.restore();}
  }
  function chevron(c,m,from,to,t,color,size){
    const a=m.chart.between(from,to,t),b=m.chart.between(from,to,t+.006);
    if(!a||!b)return;
    c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(b.y-a.y,b.x-a.x));c.scale(1/m.zoom,1/m.zoom);
    c.strokeStyle=color;c.lineWidth=1.1;c.beginPath();c.moveTo(-size,-size*.62);c.lineTo(0,0);c.lineTo(-size,size*.62);c.stroke();c.restore();
  }
  function drawOrbits(c,m,leg) {
    const {chart,layout:l,zoom}=m,sun=screen(m,{x:0,y:0});
    c.save();c.translate(sun.x,sun.y);c.scale(zoom,zoom);
    const hazeRadius=Math.min(l.rx,l.ry)*.70;
    const haze=c.createRadialGradient(0,0,0,0,0,hazeRadius);
    haze.addColorStop(0,'#dd8a3622');haze.addColorStop(.51,'#b5713010');haze.addColorStop(1,'#b5713000');
    c.fillStyle=haze;c.fillRect(-hazeRadius,-hazeRadius,hazeRadius*2,hazeRadius*2);
    if(chart.course){
      c.lineCap='round';c.lineWidth=3.6/zoom;c.strokeStyle='#51838d15';c.stroke(chart.course);
      c.lineWidth=1.22/zoom;c.strokeStyle='#8bc3c5ad';c.stroke(chart.course);
      const last=names.length-1;
      for(let i=3;i<last;i+=4)chevron(c,m,i,i+1,.60,'#a5d8d6',4);
      if(leg&&names[leg.from]&&names[leg.to]){
        const path=chart.section(leg.from,leg.to);
        c.lineWidth=4/zoom;c.strokeStyle='#ffb96728';c.stroke(path);
        c.lineWidth=1.85/zoom;c.strokeStyle='#ffcf8c';c.stroke(path);
        chevron(c,m,leg.from,leg.to,.68,'#ffe3ae',5);
      }
    }else{
      for(const {id,path,arc,start,end} of chart.orbitPaths){
        const lit=String(toId(id))===m.selected;
        c.strokeStyle=lit?'#e8bf85a3':id===earthIndex?'#81bad775':'#a0bfce53';
        c.lineWidth=(lit?1.35:.83)/zoom;c.stroke(path);
        const tint=orbitInk[names[id]],light=c.createLinearGradient(start.x,start.y,end.x,end.y);
        light.addColorStop(0,tint+'00');light.addColorStop(.67,tint+'ac');light.addColorStop(1,tint+'12');
        c.strokeStyle=light;c.lineWidth=1.3/zoom;c.stroke(arc);
      }
      c.fillStyle='#e9d2b1';
      for(const p of chart.dust){
        c.globalAlpha=(p.kuiper?.13:.23)+p.shade*(p.kuiper?.15:.33);
        const size=p.size*l.iconScale/Math.sqrt(zoom);c.fillRect(p.x,p.y,size,size);
      }
    }
    c.restore();
  }
  function radius(m,i) {
    const name=names[i],base=bodies[name]?.[1]||markerSize[name]||3;
    const iconScale=m.showRoute?clamp(Math.min(m.layout.rx,m.layout.ry)/(m.layout.portrait?164:280),.55,1.24):m.layout.iconScale;
    const narrow=m.showRoute&&m.layout.portrait;
    const compact=narrow&&['木星','土星','天王星','海王星'].includes(name)?clamp(m.layout.w/450,.70,.88):1;
    return base*iconScale*(narrow?.80:1)*compact*clamp(Math.sqrt(m.zoom),.75,2.8);
  }
  function mark(c,p,r,comet,sun) {
    if (comet) {
      const dx = p.x - sun.x, dy = p.y - sun.y, len = Math.max(1,Math.hypot(dx,dy));
      const end = {x:p.x + dx / len * r * 10, y:p.y + dy / len * r * 10};
      const g = c.createLinearGradient(p.x,p.y,end.x,end.y);
      g.addColorStop(0,'#bbe8e7a8');g.addColorStop(1,'#81d8f100');c.fillStyle=g;
      c.beginPath();c.moveTo(p.x-dy/len*r,p.y+dx/len*r);c.lineTo(end.x,end.y);
      c.lineTo(p.x+dy/len*r,p.y-dx/len*r);c.fill();
    }
    c.fillStyle = comet ? '#c7f3ec' : '#adae9d';
    c.beginPath();c.arc(p.x,p.y,r,0,tau);c.fill();
  }
  function labelText(c,txt,x,y,font,color) {
    c.font = font;
    c.lineJoin = 'round';c.lineWidth = 3.5;c.strokeStyle = '#09111de8';
    c.textAlign = 'left';c.textBaseline = 'middle';
    c.strokeText(txt,x,y);c.fillStyle = color;c.fillText(txt,x,y);
  }
  const intersects = (a,b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  function place(textWidth,height,p,offset,occupied,m) {
    const {w,h} = m.layout;
    const candidates = [[1,-.47],[-1,-.5],[.38,1.16],[-.45,1.26],[.45,-1.30],[-.65,-1.35],[1.85,.65],[-1.85,.9]];
    let best, score = Infinity;
    for (const [dx,dy] of candidates) {
      const alignment = dx < -.72 ? 1 : dx > .72 ? 0 : .5;
      const x = p.x + offset * dx - textWidth * alignment, y = p.y + offset * dy - height / 2;
      const b = {x,y,w:textWidth,h:height};
      const off = Math.max(0,5-x,x+textWidth-w+5,6-y,y+height-h+6);
      const collisions = occupied.reduce((n,old) => n + Number(intersects(b,old)),0);
      const cost = off * 8 + collisions * 125 + Math.hypot(dx,dy) * 2;
      if (cost < score) {score = cost;best = b;}
      if (!collisions && !off) break;
    }
    return best;
  }
  function hit(s,x,y,w,h,extra) {s.hits.push({x0:x,y0:y,x1:x+w,y1:y+h,...extra});}
  function fleetPoints(m,s) {
    return s.members.map(member=>{
      const p=member.pilot,leg=window.OrbitRules.activeLeg(p);
      const t=leg?clamp(p.legTravelKm==null?p.progress||0:p.legTravelKm/leg.distanceKm,0,1):0;
      const at=leg&&m.chart.between(leg.from,leg.to,t);
      if(!at)return {member,deep:true,pin:{x:m.layout.w-12,y:m.layout.h*.32,front:false}};
      const look=t<1?Math.min(1,t+.002):.998,q=m.chart.between(leg.from,leg.to,look),sign=look>t?1:-1;
      return {member,pin:{...screen(m,at),front:true},angle:Math.atan2((q.y-at.y)*sign,(q.x-at.x)*sign)};
    });
  }
  function draw(c,s,t,field,route,planBadges,drawBadges,starField,updateDrift) {
    const m=s.solar;
    setup(m,s.w,s.h);
    const leg=s.target&&window.OrbitRules.activeLeg(s.target.pilot);
    if(updateDrift){
      const pilot=s.target?.pilot;
      let dirX=1,dirY=0;
      if(leg){
        const tt=clamp(pilot.legTravelKm==null?pilot.progress||0:pilot.legTravelKm/leg.distanceKm,0,1);
        const a=m.chart.between(leg.from,leg.to,tt),look=tt<1?Math.min(1,tt+.002):.998,b=m.chart.between(leg.from,leg.to,look);
        if(a&&b){const sign=look>tt?1:-1,dx=(b.x-a.x)*sign,dy=(b.y-a.y)*sign,n=Math.hypot(dx,dy)||1;dirX=dx/n;dirY=dy/n;}
      }
      updateDrift(s,t,dirX,dirY,pilot?.phase==='playing'&&!s.reduced);
    }
    backdrop(c,m,leg,field,starField,s.drift,t);
    const sun=screen(m,{x:0,y:0}),{portrait,w,h}=m.layout,occupied=[];
    const points=names.map((name,i)=>({id:toId(i),index:i,name,...screen(m,m.chart.pts[i]),r:radius(m,i)}));
    for(const p of points){
      if(p.x<-p.r*3||p.y<-p.r*3||p.x>w+p.r*3||p.y>h+p.r*3)continue;
      const key=bodies[p.name]?.[0];
      if(key){
        const selected=m.selected===String(p.id);
        window.SolarBodies.draw(c,key,p.x,p.y,p.r,Math.atan2(sun.y-p.y,sun.x-p.x),t,{moons:true,orbits:selected||m.zoom>=1.55,labels:selected});
      }
      else mark(c,p,p.r,p.name==='哈雷彗星',sun);
      if(p.index===leg?.to||m.selected===String(p.id)){
        c.beginPath();c.arc(p.x,p.y,p.r+4.5,0,tau);
        c.strokeStyle=m.selected===String(p.id)?'#ffda99':'rgba(255,204,139,'+(.53+.12*Math.sin(t*2))+')';
        c.lineWidth=1;c.stroke();
      }
      const bw=p.name==='土星'?p.r*1.8:p.r;
      occupied.push({x:p.x-bw-2,y:p.y-p.r-2,w:bw*2+4,h:p.r*2+4});
      const size=Math.max(p.r,portrait?10:7);
      hit(s,p.x-size,p.y-size,size*2,size*2,{solarId:p.id});
    }
    m.points=points;m.labels=[];
    // Human probes are only meaningful in the real-position lens; the schematic
    // route spiral already carries the solar-system tour.
    if(!m.showRoute && G.probeNodes?.length){
      for(const node of G.probeNodes){
        const world=waypoints[node.id];if(!world)continue;
        const p=screen(m,{x:node.x,y:node.y});
        if(p.x<-24||p.y<-24||p.x>w+24||p.y>h+24)continue;
        const r=Math.max(1.4,2.1*Math.sqrt(m.zoom));
        c.save();c.translate(p.x,p.y);c.rotate(Math.PI/4);
        c.fillStyle='#a8e2df';c.fillRect(-r*.7,-r*.7,r*1.4,r*1.4);c.restore();
        const size=Math.max(6,r*2.4);
        hit(s,p.x-size,p.y-size,size*2,size*2,{indices:[node.id]});
        occupied.push({x:p.x-r-2,y:p.y-r-2,w:r*2+4,h:r*2+4});
        if(m.zoom>=1.35||probePriority.has(world.name)){
          c.font='9px system-ui';
          const width=Math.ceil(c.measureText(world.name).width)+2,height=13;
          const box=place(width,height,p,7,occupied,m);
          if(box){
            labelText(c,world.name,box.x+1,box.y+height/2,'9px system-ui','#9bd8d5');
            occupied.push(box);m.labels.push({id:String(node.id),...box});
          }
        }
      }
    }
    const priority=p=>String(p.id)===m.selected?0:p.index===leg?.to?1:p.index===leg?.from?2:p.id==='sun'?3:planetNames.includes(p.name)?4:p.index===moonIndex?5:6;
    const labels=points.filter(p=>m.showRoute||priority(p)<6||m.zoom>=1.6||(!portrait&&['哈雷彗星','冥王星'].includes(p.name))).sort((a,b)=>priority(a)-priority(b));
    for(const p of labels){
      if(p.x<2||p.x>w-2||p.y<3||p.y>h-3)continue;
      const isSun=p.id==='sun',major=planetNames.includes(p.name),important=priority(p)<6;
      const font=(isSun||p.index===leg?.to?'650 ':'500 ')+(isSun?15:major?(portrait?12:14):(portrait?10:11))+'px system-ui';
      c.font=font;
      const width=Math.ceil(c.measureText(p.name).width)+3,height=major||isSun?18:15;
      const box=place(width,height,p,(p.name==='土星'?1.9:1)*p.r+6,occupied,m);
      if(!important&&occupied.some(r=>intersects(r,box)))continue;
      labelText(c,p.name,box.x+1,box.y+height/2,font,isSun||p.index===leg?.to?'#ffcf91':major?'#e0e9ed':'#a8c5cc');
      occupied.push(box);m.labels.push({id:p.id,...box});
      hit(s,box.x-2,box.y-1,box.w+4,box.h+2,{solarId:p.id});
    }
    if(planBadges&&drawBadges){
      drawBadges(c,s,planBadges(c,s,fleetPoints(m,s),occupied));m.fleet=s.shown;
    }
  }
  window.SolarMap={create,draw,reset,select,zoomAt};
})();
