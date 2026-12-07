// Celestial plates, parallax sky and route chart. All visitor-facing distances are compressed by the game.
(() => {
  'use strict';
  const records = [
    ['地球','Earth','行星','#70bfff','从低轨道望去，舷窗下的薄蓝光弧来自地球的大气层。'],
    ['月球','Moon','卫星','#cec3b5','月球与地球潮汐锁定。每次抬头，你看见的几乎都是它的同一面。'],
    ['小行星带','Asteroid Belt','小天体带','#bea78e','主带位于火星与木星的轨道之间，沿途散布着岩质小天体。'],
    ['火星','Mars','行星','#e29069','火星表面的氧化铁让它呈现红色，稀薄大气以二氧化碳为主。'],
    ['金星','Venus','行星','#e8bd87','金星厚重的大气产生强烈的温室效应，使它成为太阳系最热的行星。'],
    ['水星','Mercury','行星','#bcb5ae','水星表面遍布撞击坑。它只需约 88 个地球日就能绕太阳一周。'],
    ['灶神星','Vesta','小行星','#b3a99c','灶神星南极的巨大撞击盆地几乎横跨整个星体。'],
    ['谷神星','Ceres','矮行星','#b0b4ae','谷神星是主小行星带中最大的天体。它的奥卡托坑中留有明亮盐斑。'],
    ['哈雷彗星','Halley','彗星','#9edeea','哈雷彗星每隔约 76 年回到太阳附近。日照使彗核释放气体和尘埃。'],
    ['木星','Jupiter','行星','#d4a788','木星的大红斑是一场长期持续的巨大风暴，被浅色云带和深色云带环绕。'],
    ['土星','Saturn','行星','#dfc484','土星环由大量独立绕行的冰粒和岩屑组成，从远处看像一张薄唱片。'],
    ['天王星','Uranus','行星','#96d8d9','天王星的自转轴几乎躺在公转轨道面上，季节变化格外极端。'],
    ['海王星','Neptune','行星','#829ee5','海王星位于八大行星轨道的最外侧，太阳光到这里需要约四小时。'],
    ['冥王星','Pluto','矮行星','#c8a08a','冥王星的心形明亮区域名叫汤博区，其中一侧铺有广阔的氮冰平原。'],
    ['柯伊伯带','Kuiper Belt','小天体带','#99c8d8','海王星轨道之外有大量冰质小天体，冥王星也是其中的一员。'],
    ['日球层顶','Heliopause','日球层边界','#8dc9dd','太阳风与星际介质在此相遇。旅行者 1 号于 2012 年穿过了日球层顶。'],
    ['奥尔特云','Oort Cloud','假设中的冰体云','#b6cdd5','天文学家推测长周期彗星来自遥远的球状冰体储库。'],
    ['比邻星','Proxima Centauri','恒星','#ef9363','比邻星是一颗红矮星，距太阳约 4.24 光年，是最近的恒星邻居。'],
    ['天狼星','Sirius','恒星系统','#c4e1ff','地球夜空中最明亮的恒星天狼星，拥有一颗白矮星伴星。'],
    ['猎户座大星云','Orion Nebula','恒星形成区','#d5a1ca','恒星在猎户座大星云的尘埃与气体中诞生。年轻恒星照亮了周围的物质。'],
    ['银河系边缘','Milky Way Rim','银河系外盘','#adc5ff','飞越恒星稀疏的外盘。继续向外，银河系的恒星晕仍延伸很远。'],
    ['大麦哲伦云','Large Magellanic Cloud','卫星星系','#a6c7e1','大麦哲伦云是银河系的卫星星系，位于南天，拥有著名的蜘蛛星云。'],
    ['仙女座星系','Andromeda','旋涡星系','#eabe99','约 250 万光年之外，仙女座星系与银河系同属本星系群。'],
    ['三角座星系','Triangulum','旋涡星系','#a6c1e8','三角座星系也叫 M33。它的旋臂中有巨大的恒星形成区 NGC 604。'],
    ['本星系群边缘','Local Group','星系群','#c9abb0','银河系、仙女座星系、三角座星系和许多矮星系共同组成了本星系群。'],
    ['M81 星系群','M81 Group','星系群','#e1c09d','M81 与邻近的雪茄星系 M82 受到彼此的引力牵动，留下了气体潮汐结构。'],
    ['半人马座 A 星系群','Centaurus A Group','星系群','#d4a480','半人马座 A 中心有活跃的超大质量黑洞，尘埃带贯穿它的星光。'],
    ['室女座星系团','Virgo Cluster','星系团','#c5c9fe','终点抵达。室女座星系团中，巨大椭圆星系 M87 的中心黑洞曾被事件视界望远镜成像。'],
    ['太阳','Sun','恒星','#ffbc70','太阳以核聚变释放能量，光球上方的日冕一直向太阳风过渡。']
  ];
  const durations = [5,4,5,4,4,4,4,4,5,5,5,5,4,4,5,6,6,5,6,6,6,7,6,6,7,7,7,0];
  const catalog=records.map(([name,en,type,color,fact],artId)=>({name,en,type,color,fact,artId,duration:durations[artId]??5}));
  const byName=new Map(catalog.map(body=>[body.name,body]));
  const route=window.OrbitRules.waypoints.map(p=>byName.get(p.name));
  const sunArt=byName.get('太阳').artId;
  const tau = Math.PI * 2;
  function randomSequence(seed) {
    return () => { seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; };
  }
  const clamp = (n,min,max) => Math.min(max,Math.max(min,n));
  const smooth = n => n*n*(3-2*n);
  const mix = (a,b,p) => a+(b-a)*p;
  const tex = {};
  const plates = new Map();
  const waitingThumbs = new Map();
  function newCanvas(size) {
    const c=document.createElement('canvas');
    c.width=c.height=size;
    return c;
  }
  function rgba(hex,alpha) {
    const n=parseInt(hex.slice(1),16);
    return 'rgba('+[(n>>16)&255,(n>>8)&255,n&255,alpha].join(',')+')';
  }
  function disk(c,x,y,r,fill) {
    if (r<=0) return;
    c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  function glow(c,x,y,r,color,alpha) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,rgba(color,alpha));g.addColorStop(.35,rgba(color,alpha*.4));g.addColorStop(1,rgba(color,0));
    disk(c,x,y,r,g);
  }
  // Sample a seeded three-dimensional noise field on the visible hemisphere. This makes
  // terrain, eddies and cloud bands foreshorten around the limb of each body.
  const lattice = new Float32Array(256*256);
  const nr = randomSequence(25279);
  for(let i=0;i<lattice.length;i++) lattice[i]=nr();
  function noise(x,y,z) {
    const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z);
    const id=(ix+iy*101+iz*761)&65535;
    const fx=smooth(x-ix),fy=smooth(y-iy),fz=smooth(z-iz);
    const at=off=>lattice[(id+off)&65535];
    const first=mix(mix(at(0),at(1),fx),mix(at(101),at(102),fx),fy);
    const second=mix(mix(at(761),at(762),fx),mix(at(862),at(863),fx),fy);
    return mix(first,second,fz);
  }
  function planetarySurface(c,index,rad) {
    const s=Math.ceil(rad*2),tile=newCanvas(s),ctx=tile.getContext('2d');
    const image=ctx.createImageData(s,s),pix=image.data;
    const tint=parseInt(catalog[index].color.slice(1),16);
    const color=[tint>>16,(tint>>8)&255,tint&255];
    const atmos=[4,9,10,11,12].includes(index);
    for(let iy=0;iy<s;iy++) for(let ix=0;ix<s;ix++){
      const x=(ix+.5)/s*2-1,y=(iy+.5)/s*2-1;
      const z2=1-x*x-y*y;
      if(z2<0)continue;
      const z=Math.sqrt(z2);
      const n=noise(x*3+index,y*3,z*3);
      const m=noise(x*9+n*4,y*9+n*3,z*9);
      const f=noise(x*25+m*3,y*25,z*25);
      const fine=noise(x*70+index,y*70,z*70);
      let v=n*.33+m*.17+f*.10+fine*.08+.32,lightness=[1,1,1];
      if(atmos){
        const latitude=y+.105*(z-.65)+x*.075;
        const stripe=latitude+(m-.5)*.039+(n-.5)*.075;
        const bands=.55*Math.sin(stripe*31)+.21*Math.sin(stripe*62+1.3)+.13*Math.sin(stripe*116);
        if(index===9){
          const t=clamp(.50+bands*.71+(n-.5)*.73+(m-.5)*.46,0,1);
          lightness=[mix(.77,1.12,t),mix(.57,1.27,t),mix(.48,1.37,t)];
          const spot=Math.hypot((x-.29)/.22,(y-.33-.16*(x-.29))/.088);
          if(spot<1.1) {
            const storm=clamp((1.1-spot)*4,0,1);
            const eddy=.12*Math.cos(spot*21+m*3);
            lightness=lightness.map((ch,k)=>mix(ch,[.99+eddy,.58+eddy,.41+eddy][k],storm));
          }
          v=.94+(f-.5)*.15;
        }else if(index===4){
          v=.82+.13*Math.sin(stripe*18+Math.sin(x*4+z*11)+m*4)+.15*(m-.5)+.06*fine;
        }else{
          const depth=index===10?.15:index===12?.14:.055;
          v=.89+bands*depth+(m-.5)*depth*.5+f*.03;
        }
      }else{
        // Fine relief and a sharper albedo boundary suggest volcanic plains on Mars.
        if(index===3)v+=(n>.55?-.11:.12)+.08*Math.sin(m*10);
        if(index===13)v+=.14*Math.sin(m*7);
        if(index===7 && Math.hypot((x+.19)*1.2,y-.15)<.048)v+=.38;
      }
      const offset=(iy*s+ix)*4;
      for(let k=0;k<3;k++)pix[offset+k]=color[k]*v*lightness[k];
      pix[offset+3]=255;
    }
    ctx.putImageData(image,0,0);
    c.drawImage(tile,-rad,-rad,rad*2,rad*2);
  }
  function rocky(c,index,r,rand) {
    planetarySurface(c,index,r);
    for(let j=0;j<420;j++){
      const x=(rand()*2-1)*r,y=(rand()*2-1)*r;
      const radius=(.002+rand()**5*.045)*r;
      c.fillStyle=j%3===0?'rgba(245,222,188,.13)':'rgba(32,25,32,.14)';
      c.beginPath();c.ellipse(x,y,radius*Math.max(.2,Math.sqrt(Math.max(0,1-x*x/(r*r)))),radius,.2*x/r,0,tau);c.fill();
      if(j%7===0) disk(c,x-radius*.2,y-radius*.25,radius*.8,'rgba(29,29,35,.14)');
    }
  }
  function ring(c,r,front){
    c.save();c.rotate(-.23);
    for(let j=0;j<26;j++){
      const a=1.36+j*.021;
      c.strokeStyle='rgba(220,205,168,'+(.27+.28*Math.sin(j*1.92)**2)+')';
      c.lineWidth=r*(j===20?.004:.018);
      c.beginPath();c.ellipse(0,0,r*a,r*a*.216,0,front?0:Math.PI,front?Math.PI:tau);c.stroke();
    }c.restore();
  }
  function galaxy(c,index,r,rand){
    const color=catalog[index].color;
    function spiral(x,y,scale,rot,ratio) {
      c.save();c.translate(x,y);c.rotate(rot);c.scale(scale,scale*ratio);
      glow(c,0,0,r,color,.40);
      for(let j=0;j<(scale<.3?400:2400);j++){
        const d=Math.pow(rand(),.67)*r;
        const angle=d/r*4.4+(j%2)*Math.PI+(rand()-.5)*(.58+d/r*.8);
        disk(c,Math.cos(angle)*d,Math.sin(angle)*d,(.002+rand()*.010)*r,rgba(j%7===0?'#f6e0c9':color,(1-d/r)*.73+.13));
      }
      glow(c,0,0,r*.29,'#f4d1b3',.66);glow(c,0,0,r*.089,'#fff1d5',.95);c.restore();
    }
    if(index>=24){
      for(let j=0;j<(index===27?20:8);j++){
        const a=rand()*tau,d=Math.sqrt(rand())*r*.95;
        spiral(Math.cos(a)*d,Math.sin(a)*d*.77,.06+rand()*.24,rand()*3,.25+rand()*.55);
      }spiral(0,0,.57,-.3,.55);
    }else spiral(0,0,1,index===23?.25:-.34,index===20?.19:index===21?.67:.41);
  }
  function belt(c,index,r,rand){
    c.save();c.rotate(-.3);
    for(let j=0;j<170;j++){
      const a=rand()*tau,d=Math.sqrt(rand())*r;
      const x=Math.cos(a)*d,y=Math.sin(a)*d*.62,rr=(.002+rand()**4*.041)*r;
      disk(c,x,y,rr,rgba(catalog[index].color,.21+rand()*.7));
      disk(c,x+rr*.23,y+rr*.23,rr*.84,'rgba(5,10,19,.46)');
    }
    c.restore();
  }
  function plate(index) {
    if(plates.has(index))return plates.get(index);
    const size=index===0?900:index===1?520:340;
    const canvas=newCanvas(size),c=canvas.getContext('2d'),r=size*.435;
    const rand=randomSequence(49271+index*19),color=catalog[index].color;
    c.translate(size/2,size/2);
    if(index===8){
      c.rotate(-.38);
      const g=c.createLinearGradient(-r*1.04,0,r*.40,0);g.addColorStop(0,'rgba(103,182,222,0)');g.addColorStop(.67,'rgba(123,200,220,.22)');g.addColorStop(1,'#d7ffff');
      c.fillStyle=g;c.beginPath();c.moveTo(r*.36,0);c.bezierCurveTo(0,-r*.12,-r*.8,-r*.10,-r*1.04,-r*.32);c.quadraticCurveTo(-r*.64,r*.17,r*.36,0);c.fill();
      glow(c,r*.32,0,r*.25,color,.85);disk(c,r*.32,0,r*.052,'#edfcff');
    }else if(index>=20)galaxy(c,index,r,rand);
    else if([2,14,16].includes(index))belt(c,index,r,rand);
    else if(index===19){
      for(let j=0;j<320;j++){
        const a=rand()*tau,d=Math.sqrt(rand())*r*.78;
        glow(c,Math.cos(a)*d,Math.sin(a*2)*d*.6,r*(.06+rand()*.19),j%2===0?'#d87aa3':'#98abb7',.09);
      }glow(c,-r*.1,-r*.09,r*.3,'#e1bdc8',.6);
    }else if(index===15 || index===17 || index===18){
      glow(c,0,0,r,color,index===15?.46:.85);
      if(index===15){
        const g=c.createRadialGradient(0,0,r*.46,0,0,r*.76);g.addColorStop(0,'rgba(84,201,197,0)');g.addColorStop(.86,'rgba(84,201,197,.03)');g.addColorStop(.95,'rgba(129,238,231,.35)');g.addColorStop(1,'rgba(129,238,231,0)');disk(c,0,0,r*.76,g);
      }else{
        glow(c,0,0,r*.42,'#fffbd0',1);disk(c,0,0,r*.2,index===17?'#ffe099':'#f2fbff');
        if(index===18)glow(c,r*.49,-.31*r,r*.13,'#e9fdff',.85);
      }
    }else{
      const rad=index===10?r*.55:r;
      if(index===10)ring(c,rad,false);
      c.save();c.beginPath();c.arc(0,0,rad,0,tau);c.clip();
      const photo=index===0?tex.earth:index===1?tex.moon:null;
      if(photo)c.drawImage(photo,-rad,-rad,rad*2,rad*2);
      else {
        if([4,9,10,11,12].includes(index))planetarySurface(c,index,rad);else rocky(c,index,rad,rand);
        const g=c.createLinearGradient(-rad,-rad*.6,rad,rad*.62);
        g.addColorStop(0,'rgba(255,231,209,.30)');g.addColorStop(.40,'rgba(44,40,50,.03)');g.addColorStop(.61,'rgba(13,18,29,.34)');g.addColorStop(.84,'rgba(3,9,19,.94)');g.addColorStop(1,'#080e1a');
        c.fillStyle=g;c.fillRect(-rad,-rad,rad*2,rad*2);
      }
      c.restore();if(index===10)ring(c,rad,true);
    }
    plates.set(index,canvas);return canvas;
  }
  // Planet art ids the solar chart renderer also knows. Delegating gives these bodies a true
  // sphere-mapped surface plus the shared rotation animation in the leg and near views.
  const PLANET_KEYS={0:'earth',1:'moon',3:'mars',4:'venus',5:'mercury',9:'jupiter',10:'saturn',11:'uranus',12:'neptune',13:'pluto'};
  function body(c,index,x,y,r,t=0) {
    if(index===sunArt){window.SolarBodies.draw(c,'sun',x,y,r,0,t);return;}
    const key=PLANET_KEYS[index];
    if(key&&t>0&&window.SolarBodies){window.SolarBodies.draw(c,key,x,y,r,0,t);return;}
    // The image plate has transparent margins so ring systems and edge light fit inside.
    if(index===0){
      const g=c.createRadialGradient(x,y,r*.96,x,y,r*1.13);
      g.addColorStop(0,'rgba(83,162,255,0)');g.addColorStop(.22,'rgba(95,181,255,.7)');g.addColorStop(.32,'rgba(56,141,238,.45)');g.addColorStop(.50,'rgba(40,95,175,.17)');g.addColorStop(1,'rgba(34,82,152,0)');
      disk(c,x,y,r*1.13,g);
    }
    const side=r/.435;c.drawImage(plate(index),x-side*.5,y-side*.5,side,side);
  }
  function setup(c){
    const rect=c.getBoundingClientRect();
    const w=Math.round(rect.width||c.clientWidth||c.width||40),h=Math.round(rect.height||c.clientHeight||c.height||40);
    const ratio=clamp(window.devicePixelRatio||1,1,2);
    const pw=Math.max(1,Math.round(w*ratio)),ph=Math.max(1,Math.round(h*ratio));
    if(c.width!==pw||c.height!==ph){c.width=pw;c.height=ph;}
    const ctx=c.getContext('2d');ctx.setTransform(ratio,0,0,ratio,0,0);return [ctx,w,h];
  }
  function thumbnail(canvas,index){
    waitingThumbs.delete(canvas);
    index=clamp(Math.round(index)||0,0,route.length-1);
    const [c,w,h]=setup(canvas);
    c.clearRect(0,0,w,h);
    const artId=route[index].artId;
    body(c,artId,w/2,h/2,Math.min(w,h)*(artId===sunArt?.31:.43));
    if((artId===0&&!tex.earth)||(artId===1&&!tex.moon))waitingThumbs.set(canvas,index);
  }
  const seed=randomSequence(64255);
  const stars=Array.from({length:115},()=>({x:seed(),y:seed(),r:.45+seed()**4*1.01,phase:seed()*tau,layer:.18+seed()*.78,warm:seed()>.65}));
  // While a ship is flying the sky streams past opposite its heading. `drift` carries the
  // accumulated offset in px plus the current velocity, which also sets the streak length.
  const driftMax=110,streakGain=.2,streakMax=28,driftFloor=.45;
  function driftRate(speedKmS){
    // Perceptual, not literal: 10 m/s already reads as motion, 17 km/s reads as full cruise.
    const mps=Math.max(0,(speedKmS||0)*1000);
    return clamp(Math.log10(1+mps/10)/Math.log10(1701),0,1.35);
  }
  function updateDrift(s,t,dirX,dirY,flying){
    const dt=s.driftTime==null?0:clamp(t-s.driftTime,0,.1);s.driftTime=t;
    // Real acceleration takes ~29 min to reach cruise, so a flying ship always gets the
    // floor: the sky must move the moment it launches, then keep growing with speed.
    const goal=flying?driftFloor+(1-driftFloor)*Math.min(1,driftRate(s.target?.pilot?.speed)):0;
    const ease=dt>0?1-Math.exp(-dt*4.5):0;
    s.driftVX=mix(s.driftVX||0,-dirX*driftMax*goal,ease);
    s.driftVY=mix(s.driftVY||0,-dirY*driftMax*goal,ease);
    s.driftX=(s.driftX||0)+s.driftVX*dt;s.driftY=(s.driftY||0)+s.driftVY*dt;
    s.drift={x:s.driftX,y:s.driftY,vx:s.driftVX,vy:s.driftVY};
  }
  function starField(c,w,h,time,offsetX=0,offsetY=0,drift=null){
    const dx=drift?drift.x:0,dy=drift?drift.y:0,speed=drift?Math.hypot(drift.vx,drift.vy):0;
    for (const s of stars){
      const x=((s.x*w+(offsetX+dx)*s.layer) % w+w)%w,y=((s.y*h+(offsetY+dy)*s.layer)%h+h)%h;
      const color=s.warm?'#ffdbad':'#c4e0fa';
      const shine=.36+s.r*.27+.13*Math.sin(time*.75+s.phase);
      const len=speed>1?Math.min(streakMax,speed*s.layer*streakGain):0;
      if(len>1.2){
        const ux=drift.vx/speed,uy=drift.vy/speed;
        const tail=c.createLinearGradient(x,y,x-ux*len,y-uy*len);
        tail.addColorStop(0,rgba(color,shine*.85));tail.addColorStop(1,rgba(color,0));
        c.strokeStyle=tail;c.lineWidth=Math.max(.8,s.r*.95);c.lineCap='round';
        c.beginPath();c.moveTo(x,y);c.lineTo(x-ux*len,y-uy*len);c.stroke();
      }
      disk(c,x,y,s.r*.80,rgba(color,shine));
      if(s.r>1.15){glow(c,x,y,s.r*4,color,.22);c.strokeStyle=rgba(color,.23);c.lineWidth=.6;c.beginPath();c.moveTo(x-3.2*s.r,y);c.lineTo(x+3.2*s.r,y);c.moveTo(x,y-3.2*s.r);c.lineTo(x,y+3.2*s.r);c.stroke();}
    }
  }
  function field(c,w,h,time,offsetX=0,offsetY=0,drift=null,withStars=true){
    c.fillStyle='#071020';c.fillRect(0,0,w,h);
    if(tex.sky){
      c.save();
      const source=tex.sky,scale=Math.max(w/source.naturalWidth,h/source.naturalHeight)*1.035;
      const sw=w/scale,sh=h/scale,marginX=source.naturalWidth-sw,marginY=source.naturalHeight-sh;
      const sx=marginX*(.52+.15*Math.sin(offsetX/500)),sy=marginY*(.50+.15*Math.sin(offsetY/500));
      c.drawImage(source,sx,sy,sw,sh,0,0,w,h);c.restore();
    }
    if(withStars)starField(c,w,h,time,offsetX,offsetY,drift);
  }
  function jet(c,x,y,size,angle,time,boost,output=1) {
    c.save();c.translate(x,y);c.rotate(angle);c.translate(-size*.34,0);c.scale(size,size);
    const length=output*(1.16+boost*.68)*(.94+Math.sin(time*13)*.06);
    const trail=(len,half,colors) => {
      const g=c.createLinearGradient(-len,0,0,0);
      colors.forEach(([t,col])=>g.addColorStop(t,col));
      c.fillStyle=g;c.beginPath();c.moveTo(0,-half);
      c.bezierCurveTo(-len*.20,-half*.92,-len*.72,-half*.10,-len,half*.12);
      c.bezierCurveTo(-len*.59,half*.5,-len*.23,half*.98,0,half);c.fill();
    };
    c.globalCompositeOperation='lighter';
    trail(length*1.29,.12,[[0,'rgba(247,104,46,0)'],[.72,'rgba(252,119,36,.08)'],[1,'rgba(255,151,58,.42)']]);
    trail(length,.053,[[0,'rgba(245,91,39,0)'],[.43,'rgba(253,114,36,.41)'],[.86,'#ffab51'],[1,'#ffefbb']]);
    trail(length*.67,.025,[[0,'rgba(255,147,53,0)'],[.70,'#ffbd6e'],[1,'#fff6d6']]);
    c.restore();
  }
  const scenes=new WeakMap(),au=149597870.7,ly=9460730472580.8;
  const radii=[6371,1737.4,0,3389.5,6051.8,2439.7,263,470,5.5,69911,58232,25362,24622,1188];
  const I=[[1,0,0],[0,1,0],[0,0,1]],model={};
  const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,n)=>a.map(v=>v*n);
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>mul(a,1/(Math.hypot(...a)||1));
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const mv=(m,p)=>m.map(a=>dot(a,p)),transpose=m=>m[0].map((_,i)=>m.map(row=>row[i]));
  const product=(a,b)=>transpose(transpose(b).map(col=>mv(a,col)));
  function turn(yaw,pitch,roll){
    const a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(pitch),d=Math.sin(pitch),e=Math.cos(roll),f=Math.sin(roll);
    return product([[e,-f,0],[f,e,0],[0,0,1]],product([[1,0,0],[0,c,d],[0,-d,c]],[[a,0,b],[0,1,0],[-b,0,a]]));
  }
  // Compensated world coordinates keep kilometre offsets distinct at galactic distances.
  const pt=v=>({hi:v,lo:[0,0,0]});
  function shift(p,delta){
    const hi=add(p.hi,delta);
    const lo=hi.map((sum,i)=>{const b=sum-p.hi[i];return p.lo[i]+(p.hi[i]-(sum-b))+(delta[i]-b);});
    const hi2=add(hi,lo);
    return {hi:hi2,lo:lo.map((low,i)=>(hi[i]-hi2[i])+low)};
  }
  const diff=(a,b)=>add(sub(a.hi,b.hi),sub(a.lo,b.lo));
  function readModel(){
    const source=window.OrbitRules?.waypoints;if(!source?.length)return false;
    if(source===model.source)return true;
    model.source=source;model.points=source.map(p=>pt([p.x,p.y,p.z]));model.legs=window.OrbitRules.legs;
    // Top-down chart: look straight down the ecliptic pole so the solar system reads
    // as a true orbital-plane map. Rotate the flat chart to the one heading that makes
    // the expedition's bounding box square, so the whole route stays legible.
    const eps=23.4393*Math.PI/180,ce=Math.cos(eps),se=Math.sin(eps);
    const flat=source.map(p=>[p.x,p.y*ce+p.z*se]);
    let bestDeg=0,bestAspect=Infinity;
    for(let deg=0;deg<180;deg+=1){
      const t=deg*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
      let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
      for(const [x,y] of flat){const u=x*c+y*s,v=y*c-x*s;if(u<minX)minX=u;if(u>maxX)maxX=u;if(v<minY)minY=v;if(v>maxY)maxY=v;}
      const aspect=Math.max((maxX-minX)/(maxY-minY||1),(maxY-minY)/(maxX-minX||1));
      if(aspect<bestAspect){bestAspect=aspect;bestDeg=deg;}
    }
    const t=bestDeg*Math.PI/180,c=Math.cos(t),s=Math.sin(t),eq=(x,y)=>[x,y*ce,y*se];
    model.chart=[eq(c,s),eq(-s,c),[0,-se,ce]];return true;
  }
  function legBasis(leg){const x=leg.unit,y=unit(cross(Math.abs(x[2])>.9?[0,1,0]:[0,0,1],x));return [x,y,cross(x,y)];}
  function activeLeg(p){
    return window.OrbitRules.activeLeg?.(p)||model.legs[clamp(Math.floor(p.index)||0,0,model.legs.length-1)];
  }
  function where(p){
    const i=clamp(Math.floor(p.index)||0,0,model.points.length-1);if(i===model.points.length-1)return model.points[i];
    const leg=activeLeg(p);
    const d=clamp(p.legTravelKm??leg.distanceKm*(p.progress||0),0,leg.distanceKm);
    return d>leg.distanceKm/2?shift(model.points[leg.to],mul(leg.unit,-(p.remainingKm??leg.distanceKm-d))):shift(model.points[leg.from],mul(leg.unit,d));
  }
  function physicalPosition(p){
    const at=p.positionKm,hasPoint=at&&[at.x,at.y,at.z].every(Number.isFinite);
    const onRoute=model.points&&Number.isInteger(p.index)&&p.index>=0&&p.index<model.points.length;
    if(!onRoute)return hasPoint?pt([at.x,at.y,at.z]):null;
    const routePoint=where(p);
    if(!hasPoint)return routePoint;
    const coords=[at.x,at.y,at.z];
    // Flight telemetry rounds ICRF coordinates to a double. The route retains
    // low bits for kilometre-scale separations on the same extragalactic leg.
    const agrees=routePoint.hi.every((v,i)=>Math.abs(v-coords[i])<=Math.max(1e-8,4*Number.EPSILON*Math.abs(v)));
    return agrees?routePoint:pt(coords);
  }
  const displayLimit=value=>Number.isFinite(value)?clamp(Math.floor(value),0,8):3;
  const byRank=(a,b)=>(a.rank||Infinity)-(b.rank||Infinity)||String(a.id).localeCompare(String(b.id));
  function nearby(pilots,anchorId,limit=3){
    readModel();
    const list=Array.isArray(pilots)?pilots:Object.values(pilots||{});
    const anchor=list.find(p=>p.id===anchorId),point=anchor&&physicalPosition(anchor),count=displayLimit(limit);
    if(!point||!count)return [];
    const ret=[],nearer=(a,b)=>a.distanceKm-b.distanceKm||byRank(a,b);
    for(const p of list){
      // Presence belongs to the owner. The flight server keeps moving a ship
      // in the playing phase after its owner leaves the airspace.
      if(p.id===anchorId||(p.online===false&&p.phase!=='playing'))continue;
      const other=physicalPosition(p);if(!other)continue;
      const distanceKm=Math.hypot(...diff(other,point));
      const row={pilot:p,id:p.id,name:p.name||p.ship?.name||'飞船',rank:p.rank,speed:p.speed||0,distanceKm};
      if(ret.length===count&&nearer(row,ret[count-1])>=0)continue;
      const at=ret.findIndex(entry=>nearer(row,entry)<0);
      ret.splice(at<0?ret.length:at,0,row);if(ret.length>count)ret.pop();
    }
    return ret;
  }
  function observedFleet(s,pilots,focus,limit){
    const anchor=pilots.find(p=>p.id===focus)||pilots.find(p=>p.id===s.selfId)||pilots[0];
    if(!anchor)return [];
    const source=s.fleet?.localSimulation?null:s.fleet?.pilots,old=s.selection;
    if(source&&old?.source===source&&old.anchor===anchor.id&&old.self===s.selfId&&old.limit===limit)return old.items;
    const items=[{pilot:anchor,distanceKm:0}];
    const self=pilots.find(p=>p.id===s.selfId);
    if(self&&self!==anchor){
      const a=physicalPosition(anchor),b=physicalPosition(self);
      items.push({pilot:self,distanceKm:a&&b?Math.hypot(...diff(a,b)):0});
    }
    const slots=Math.max(0,limit-(items.length-1));
    if(slots&&pilots.length>1){
      const closest=nearby(pilots,anchor.id,limit).filter(m=>m.id!==s.selfId).slice(0,slots);
      // Keep layout priority stable when selected ships overtake one another.
      closest.sort(byRank);items.push(...closest);
    }
    s.selection={source,anchor:anchor.id,self:s.selfId,limit,items};return items;
  }
  function formatLength(km){
    const [factor,un]=km>=ly*.05?[ly,'ly']:km>=au*.09?[au,'AU']:[1,'km'];const n=km/factor;
    return n>=1e6?(n/1e6).toLocaleString('zh-CN',{maximumFractionDigits:1})+' M'+un:n.toLocaleString('zh-CN',{maximumSignificantDigits:3})+' '+un;
  }
  const nearScale=leg=>route[leg.from].artId+route[leg.to].artId===1 ? .012 : .12;
  function nearLength(km){
    return km<1?(km*1000).toLocaleString('zh-CN',{maximumSignificantDigits:3})+' m':formatLength(km);
  }
  const camPoint=(s,p)=>mul(mv(s.matrix,diff(p,s.center)),1/s.scale);
  function project(s,v){
    if(!s.threeD)return {x:s.ox+v[0],y:s.oy+v[1],z:v[2],f:1,front:true};
    const z=s.focal-v[2],f=s.focal/Math.max(s.focal*.001,z);
    return {x:s.ox+v[0]*f,y:s.oy+v[1]*f,z:v[2],f,front:z>s.focal*.005};
  }
  const onScreen=(s,p,pad=10)=>p.front&&p.x>=-pad&&p.y>=-pad&&p.x<=s.w+pad&&p.y<=s.h+pad;
  function displayMatrix(s){
    s.matrix=product(turn(s.yaw,s.pitch,0),s.base);
  }
  function fit(s,points){
    s.mode='map';s.threeD=false;s.free=true;s.isFit=points===model.points;s.base=model.chart;s.yaw=s.pitch=0;displayMatrix(s);
    const pivot=points[0],lo=[0,0,0],hi=[0,0,0];
    for(const p of points){const q=mv(s.base,diff(p,pivot));q.forEach((v,i)=>{lo[i]=Math.min(lo[i],v);hi[i]=Math.max(hi[i],v);});}
    const mid=mul(add(lo,hi),.5);
    s.center=shift(pivot,mv(transpose(s.base),mid));
    s.scale=Math.max((hi[0]-lo[0])/(s.w*.73),(hi[1]-lo[1])/(s.h*.55),1);
    // Account for perspective when fitting a galaxy closer to the camera.
    for(let n=0;n<3;n++){
      let factor=1;
      for(const p of points){const v=camPoint(s,p),q=project(s,v);
        factor=Math.max(factor,Math.abs(q.x-s.ox)/(s.w*.39),Math.abs(q.y-s.oy)/(s.h*.29));}
      if(factor<=1.001)break;s.scale*=factor;
    }
  }
  function legPose(s){
    const p=s.target?.pilot||{},leg=activeLeg(p),i=leg.from,last=p.index>=model.points.length-1;
    const progress=last?1:clamp(p.legTravelKm!=null?p.legTravelKm/leg.distanceKm:p.progress||0,0,1);
    s.leg=i;s.next=leg.to;s.flightLeg=leg;s.progress=progress;
    if(s.free)return;
    const basis=legBasis(leg);
    if(!s.threeD){
      // A side-on view preserves linear flight distances. Scale the body illustrations
      // independently so the lunar destination stays visible beyond Earth's limb.
      const dx=s.w*.36,dy=-Math.min(s.h*.23,s.w*.34);
      s.base=product(turn(0,0,Math.atan2(dy,dx)),basis);
      s.legScale=leg.distanceKm/Math.hypot(dx,dy);
      if(s.mode==='near'){
        s.center=s.target?.position||model.points[i];s.scale=nearScale(leg);
      }else{
        const pinX=s.w*(.47-.15*progress),pinY=s.h*(.49+.10*progress);
        s.scale=s.legScale;
        s.center=shift(model.points[i],mv(transpose(s.base),[(s.ox-pinX)*s.scale,(s.oy-pinY)*s.scale,0]));
      }
      return;
    }
    const slope=-Math.atan2(s.h*.21,s.w*.44);
    s.base=product(turn(-.09,.12,slope),basis);
    if(s.mode==='near'){
      s.center=s.target?.position||model.points[i];s.scale=.002;
    }else if(s.mode==='leg'){
      s.center=shift(model.points[i],mul(leg.unit,leg.distanceKm*(.34+.30*progress)));
      s.scale=leg.distanceKm/Math.hypot(s.w*.44,s.h*.21);
    }
  }
  function inspect(s,i){
    s.mode='body';s.threeD=true;s.body=clamp(Math.floor(i)||0,0,route.length-1);s.free=true;
    s.center=model.points[s.body];s.base=I;s.yaw=.43;s.pitch=-.20;
    const id=route[s.body].artId;
    s.bodySize=radii[id]||({17:108000,18:1190000,[sunArt]:695700}[id])||Math.max(1,model.legs[Math.min(s.body,model.legs.length-1)].distanceKm*.025);
    s.scale=s.bodySize/Math.min(s.w*.29,s.h*.30);
  }
  function report(s){
    const data=s.mode==='solar'?{mode:'solar',dimensionality:'2.5D',zoom:s.solar.zoom,kmPerPixel:null,panX:s.solar.panX,panY:s.solar.panY}:{mode:s.threeD&&s.mode!=='body'?s.mode+'3d':s.mode,dimensionality:s.threeD?'3D':'2.5D',zoom:s.near/s.scale,kmPerPixel:s.scale,panX:0,panY:0};
    if(s.fleet?.onCameraChange)s.fleet.onCameraChange(data);else window.Fleet?.setCamera(data);
  }
  function cameraCommand(canvas,command,id){
    const s=scenes.get(canvas);if(!s?.center)return false;
    const wasSolar=s.mode==='solar';
    if(command==='solar' || command==='solar-body' || command==='solar-route'){
      // The schematic star chart is an independent lens, not a step on the zoom ladder.
      if(!wasSolar)beginFade(s);
      s.camera=null;
      s.mode='solar';s.view='solar';s.threeD=false;s.isFit=false;s.free=false;
      if(command==='solar')window.SolarMap.reset(s.solar);
      if(command==='solar-route'){
        const previous=s.solar.selected;s.solar.showRoute=!s.solar.showRoute;
        window.SolarMap.reset(s.solar);
        if(previous!=='all')window.SolarMap.select(s.solar,previous,true);
      }
      if(command==='solar-body')window.SolarMap.select(s.solar,id,true);
      s.center=pt([0,0,0]);s.scale=1;s.requested=s.focusId;
    }else if(command==='body'){
      if(!wasSolar)beginFade(s);
      s.camera=null;s.view='body';inspect(s,id);s.requested=s.focusId;
    }else if(command==='out'||command==='in'){zoomAt(s,s.ox,s.oy,command==='out'?2:.5);return true;}
    else if(['fit','system','leg','reset','near','follow','leg3d','near3d'].includes(command)){
      if(id!=null)s.focusId=id;
      s.target=s.members.find(m=>m.pilot.id===s.focusId);
      if(!s.target&&s.fleet?.pilots){
        const pilot=Object.values(s.fleet.pilots).find(p=>p.id===s.focusId);
        if(pilot)s.target={pilot,position:physicalPosition(pilot)||where(pilot),distanceKm:0};
      }
      s.target||=s.members[0];
      const pilot=s.target?.pilot;
      if(pilot){const leg=activeLeg(pilot);s.leg=leg.from;s.next=leg.to;s.flightLeg=leg;
        s.progress=clamp(pilot.legTravelKm!=null?pilot.legTravelKm/leg.distanceKm:pilot.progress||0,0,1);}
      if(command==='leg3d'||command==='near3d'||s.reduced){
        // 3D cannot interpolate with the flat chart, so a dimension change dissolves.
        beginFade(s);s.camera=null;
        s.threeD=command.endsWith('3d');s.isFit=false;s.mode=command.startsWith('near')?'near':'leg';
        s.free=false;s.yaw=s.pitch=0;legPose(s);
      }else startCameraTween(s,command==='reset'||command==='follow'?'leg':command);
      s.requested=s.focusId;
    }else return false;
    displayMatrix(s);updateCameraUI(canvas,s);report(s);return true;
  }
  function pan(s,dx,dy){
    if(s.mode==='solar'){s.solar.panX+=dx;s.solar.panY+=dy;return;}
    if(s.camera)return;
    s.view=null;s.isFit=false;s.center=shift(s.center,mv(transpose(s.matrix),[-dx*s.scale,-dy*s.scale,0]));s.free=true;}
  function legFitScale(s){
    if(!s.flightLeg)return 1;
    return s.flightLeg.distanceKm/(s.threeD?Math.hypot(s.w*.44,s.h*.21):Math.hypot(s.w*.36,Math.min(s.h*.23,s.w*.34)));
  }
  function poseOf(s){
    return {scale:s.scale,center:s.center,base:s.base.map(row=>row.slice()),yaw:s.yaw,pitch:s.pitch};
  }
  // Rotations are interpolated as quaternions so a leg basis and the route chart can
  // turn through any angle without the linear blend collapsing to a zero vector.
  function basisQuat(m){
    const [r11,r12,r13]=m[0],[r21,r22,r23]=m[1],[r31,r32,r33]=m[2],tr=r11+r22+r33;
    if(tr>0){const k=Math.sqrt(tr+1)*2;return [(r32-r23)/k,(r13-r31)/k,(r21-r12)/k,k*.25];}
    if(r11>r22&&r11>r33){const k=Math.sqrt(1+r11-r22-r33)*2;return [k*.25,(r12+r21)/k,(r13+r31)/k,(r32-r23)/k];}
    if(r22>r33){const k=Math.sqrt(1+r22-r11-r33)*2;return [(r12+r21)/k,k*.25,(r23+r32)/k,(r13-r31)/k];}
    const k=Math.sqrt(1+r33-r11-r22)*2;
    return [(r13+r31)/k,(r23+r32)/k,k*.25,(r21-r12)/k];
  }
  function quatBasis([x,y,z,w]){
    return [
      [1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],
      [2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],
      [2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]
    ];
  }
  function slerpBasis(a,b,e){
    const qa=basisQuat(a);let qb=basisQuat(b);
    let d=qa[0]*qb[0]+qa[1]*qb[1]+qa[2]*qb[2]+qa[3]*qb[3];
    if(d<0){qb=qb.map(v=>-v);d=-d;}
    let ta,tb;
    if(d>.9995){ta=1-e;tb=e;}
    else{const th=Math.acos(Math.min(1,d)),sn=Math.sin(th);ta=Math.sin((1-e)*th)/sn;tb=Math.sin(e*th)/sn;}
    return quatBasis(qa.map((v,i)=>v*ta+qb[i]*tb));
  }
  // Dissolve from the last painted frame while the new view draws underneath. The
  // schematic chart and the physical route have no shared projection, so a dissolve is
  // the only seam that does not snap; the physical presets instead fly one camera.
  function beginFade(s){
    if(s.reduced||!s.canvas)return;
    try{
      const snap=document.createElement('canvas');
      snap.width=s.canvas.width;snap.height=s.canvas.height;
      snap.getContext('2d').drawImage(s.canvas,0,0);
      s.fade={image:snap,start:performance.now(),duration:420};
    }catch{s.fade=null;}
  }
  function solarPoints(){
    // The inner planetary system: a closer stop between a leg and the full chart.
    const end=route.findIndex(p=>p.name==='火星');
    return model.points.slice(0,end>=0?end+1:model.points.length);
  }
  // Every preset is the same physical chart seen from a different height. Only the
  // schematic star chart is a different projection, so it alone needs a dissolve.
  function presetPose(s,view){
    s.mode='map';s.threeD=false;s.base=model.chart;s.yaw=0;s.pitch=0;
    if(view==='fit'){fit(s,model.points);return;}
    if(view==='system'){fit(s,solarPoints());return;}
    if(view==='leg'){fit(s,s.flightLeg?[model.points[s.flightLeg.from],model.points[s.flightLeg.to]]:model.points);return;}
    const p=s.target?.pilot;
    s.center=s.target?.position||(p?physicalPosition(p)||where(p):model.points[0]);
    s.scale=nearScale(s.flightLeg||activeLeg(p||{}));
    s.free=false;
  }
  function startCameraTween(s,view){
    if(view==='solar')return;
    if(s.mode==='solar'||s.reduced||!s.canvas){
      beginFade(s);s.camera=null;
      s.threeD=false;s.free=false;s.yaw=s.pitch=0;
      presetPose(s,view);s.view=view;report(s);return;
    }
    const from=poseOf(s);
    beginFade(s);
    s.threeD=false;s.free=false;s.yaw=0;s.pitch=0;
    presetPose(s,view);s.view=view;
    s.camera={from,to:poseOf(s),start:performance.now(),duration:420};
  }
  function applyCameraTween(s){
    const tw=s.camera;if(!tw)return;
    const k=clamp((performance.now()-tw.start)/tw.duration,0,1),e=smooth(k),a=tw.from,b=tw.to;
    s.scale=Math.exp(mix(Math.log(Math.max(1e-30,a.scale)),Math.log(Math.max(1e-30,b.scale)),e));
    s.center=shift(a.center,mul(diff(b.center,a.center),e));
    s.base=slerpBasis(a.base,b.base,e);
    s.yaw=mix(a.yaw,b.yaw,e);s.pitch=mix(a.pitch,b.pitch,e);
    if(k>=1)s.camera=null;
    report(s);
  }
  function zoomAt(s,x,y,multiple){
    if(s.mode==='solar'){window.SolarMap.zoomAt(s.solar,x,y,1/multiple);report(s);return;}
    // One continuous camera: the wheel takes over from any running preset fly-to.
    s.camera=null;s.view=null;s.isFit=false;
    const prev=s.scale,min=s.mode==='body'?s.bodySize/(s.focal*.76):.00012;
    s.scale=clamp(prev*multiple,min,1e21);
    s.center=shift(s.center,mv(transpose(s.matrix),[(x-s.ox)*(prev-s.scale),(y-s.oy)*(prev-s.scale),0]));
    s.free=true;report(s);
  }
  function bind(canvas,s){
    canvas.style.touchAction='none';
    const pointers=new Map();let start=null,moved=false,isPan=false;
    const at=e=>{const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};};
    canvas.addEventListener('contextmenu',e=>e.preventDefault());
    canvas.addEventListener('wheel',e=>{if(!s.center)return;e.preventDefault();const p=at(e);
      zoomAt(s,p.x,p.y,Math.exp(clamp(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?s.h:1)*.006,-3,3)));
    },{passive:false});
    canvas.addEventListener('pointerdown',e=>{
      if(!s.center)return;const p=at(e);pointers.set(e.pointerId,p);canvas.setPointerCapture(e.pointerId);
      if(pointers.size===1){start=p;moved=false;isPan=e.shiftKey||e.button===2||e.button===1;}else moved=true;
    });
    canvas.addEventListener('pointermove',e=>{
      const old=pointers.get(e.pointerId);
      if(!old){
        if(s.mode==='solar' && e.pointerType==='mouse'){
          const atCursor=at(e);
          canvas.style.cursor=s.hits.some(hit=>atCursor.x>=hit.x0&&atCursor.x<=hit.x1&&atCursor.y>=hit.y0&&atCursor.y<=hit.y1)?'pointer':'grab';
        }
        return;
      }
      const p=at(e);if(!moved&&Math.hypot(p.x-start.x,p.y-start.y)<4)return;
      moved=true;pointers.set(e.pointerId,p);const dx=p.x-old.x,dy=p.y-old.y;
      if(pointers.size>1){
        const other=Array.from(pointers.entries()).find(([k])=>k!==e.pointerId)[1];
        const a=Math.max(1,Math.hypot(old.x-other.x,old.y-other.y)),b=Math.max(1,Math.hypot(p.x-other.x,p.y-other.y));
        if(s.mode==='solar')s.solar.bearing+=Math.atan2(p.y-other.y,p.x-other.x)-Math.atan2(old.y-other.y,old.x-other.x);
        zoomAt(s,(old.x+other.x)/2,(old.y+other.y)/2,a/b);pan(s,dx/2,dy/2);
      }else if(s.mode==='solar' && (isPan||e.shiftKey)){s.solar.bearing+=dx*.009;}
      else if(!s.threeD||isPan||e.shiftKey){pan(s,dx,dy);}
      else{s.yaw=(s.yaw+dx*.006)%tau;s.pitch=clamp(s.pitch-dy*.006,-1.48,1.48);displayMatrix(s);}
      report(s);
    });
    const end=e=>{
      if(!pointers.delete(e.pointerId)||e.type!=='pointerup'||pointers.size||moved||isPan)return;
      const p=at(e),hit=s.hits.slice().reverse().find(a=>p.x>=a.x0&&p.x<=a.x1&&p.y>=a.y0&&p.y<=a.y1);
      if(!hit)return;
      if(hit.solarId!=null){window.SolarMap.select(s.solar,hit.solarId,false);updateCameraUI(canvas,s);}
      else if(hit.id!=null){cameraCommand(canvas,'follow',hit.id);s.fleet?.onSelect?.(hit.id);}
      else if(hit.indices?.length>1){fit(s,hit.indices.map(i=>model.points[i]));report(s);}
      else if(hit.indices)cameraCommand(canvas,'body',hit.indices[0]);
    };
    for(const k of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(k,end);
  }
  function currentTrack(t,now){
    const a=clamp((now-t.start)/t.duration,0,1);return a>=1?t.to:shift(t.from,mul(diff(t.to,t.from),a));
  }
  function nearPosition(s,p,v,now,elapsed){
    // Physics runs at 30 Hz and a network packet may cover seven or eight ticks.
    // Interpolate on the simulation clock so packet timing cannot change tick speed.
    let t=s.tracks.get(p.id),reset=!t?.samples||t.index!==p.index;
    if(!reset){
      const last=t.samples.at(-1);
      reset=elapsed<last.time||(elapsed!==last.time&&Math.abs(elapsed-(t.epoch+(now-t.start)*.001))>1);
    }
    if(reset){
      t={samples:[{time:elapsed,v}],epoch:elapsed,start:now,index:p.index};
      s.tracks.set(p.id,t);
    }else if(elapsed>t.samples.at(-1).time)t.samples.push({time:elapsed,v});
    const time=t.epoch+(now-t.start)*.001-(s.fleet&&!s.fleet.localSimulation ? .30 : .055);
    while(t.samples.length>1&&t.samples[1].time<=time)t.samples.shift();
    const [a,b]=t.samples;
    if(!b||time<=a.time)return a.v;
    return shift(a.v,mul(diff(b.v,a.v),(time-a.time)/(b.time-a.time)));
  }
  function track(s,p,now){
    const v=physicalPosition(p)||where(p);
    const elapsed=p.simElapsed??p.elapsed;
    if(!s.threeD&&s.mode==='near'&&!s.reduced&&p.phase==='playing'&&Number.isFinite(elapsed))return nearPosition(s,p,v,now,elapsed);
    if(!s.fleet||s.fleet.localSimulation||s.reduced||p.phase!=='playing'){s.tracks.delete(p.id);return v;}
    let t=s.tracks.get(p.id);
    if(!t?.to||t.index!==p.index){t={sample:p,index:p.index,from:v,to:v,start:now,duration:1};s.tracks.set(p.id,t);}
    else if(t.sample!==p){const from=currentTrack(t,now);
      Object.assign(t,{from,to:v,sample:p,duration:clamp(now-t.start,65,350),start:now});}
    return currentTrack(t,now);
  }
  function scene(canvas,w,h,state){
    let s=scenes.get(canvas);
    if(!s){s={canvas,mode:'map',view:'fit',positioned:false,solar:window.SolarMap.create(),center:pt([0,0,0]),scale:1,threeD:false,free:false,base:I,matrix:I,yaw:0,pitch:0,tracks:new Map(),members:[],hits:[],camera:null,fade:null};scenes.set(canvas,s);bind(canvas,s);}
    const resized=s.w!==w||s.h!==h;
    s.w=w;s.h=h;s.focal=Math.max(h*.95,180);s.ox=w*.50;s.oy=h*.47;s.near=6371/Math.min(w*.48,h*.72);
    s.fleet=state.fleet;s.reduced=state.reducedMotion;s.selfId=s.fleet?.selfId??'local';s.ownerId=s.fleet?.ownerId;
    const roster=s.fleet?.pilots;
    const pilots=Array.isArray(roster)?roster:roster?Object.values(roster):[{...state,id:'local',name:state.ship?.name||'我的飞船',rank:state.rank||1}];
    const focus=s.fleet?.focusId||s.fleet?.focus||s.selfId;
    const firstScene=s.requested===undefined;
    const focusChanged=s.requested!==focus;
    if(focusChanged){s.requested=focus;s.focusId=focus;}
    const now=performance.now(),visible=observedFleet(s,pilots,s.focusId,displayLimit(state.nearbyLimit));
    s.members=visible.map(m=>({pilot:m.pilot,distanceKm:m.distanceKm,position:track(s,m.pilot,now)}));
    const ids=new Set(s.members.map(m=>m.pilot.id));for(const k of s.tracks.keys())if(!ids.has(k))s.tracks.delete(k);
    s.target=s.members[0];s.shown=[];
    const pilot=s.target?.pilot;
    if(pilot){const leg=activeLeg(pilot);s.leg=leg.from;s.next=leg.to;s.flightLeg=leg;
      s.progress=clamp(pilot.legTravelKm!=null?pilot.legTravelKm/leg.distanceKm:pilot.progress||0,0,1);}
    if(s.mode==='near'&&s.free&&s.previousPilot===s.target?.pilot.id&&s.previousPosition&&s.target){
      s.center=shift(s.center,diff(s.target.position,s.previousPosition));
    }
    s.previousPilot=s.target?.pilot.id;s.previousPosition=s.target?.position;
    // Only a controlled-ship change while already following a leg re-frames to the new
    // leg. Overview views stay put, and the first load opens on the solar-system chart.
    if(focusChanged&&!firstScene&&s.view==='leg'&&!s.camera)startCameraTween(s,'leg');
    else if(s.mode==='leg'||s.mode==='near')legPose(s);
    else if(s.mode==='map'){
      // Open on the top-down ecliptic overview so every planet is in frame; the other
      // presets are static fits, re-fit when the viewport changes.
      if(!s.positioned){s.positioned=true;fit(s,model.points);}
      else if(s.view==='near'&&!s.free&&s.target){s.center=s.target.position;s.scale=nearScale(s.flightLeg||activeLeg(s.target.pilot));}
      else if(resized&&(s.isFit||s.view==='system'||s.view==='fit'))fit(s,s.view==='system'?solarPoints():model.points);
    }
    applyCameraTween(s);
    displayMatrix(s);s.hits=[];return s;
  }
  function line(c,a,b,color,width=1,dash=[]){
    c.save();c.lineWidth=width;c.strokeStyle=color;c.setLineDash(dash);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();c.restore();
  }
  function label(c,text,x,y,color='#d5e1e7',font='12px system-ui'){
    c.font=font;c.textBaseline='middle';c.textAlign='left';c.lineWidth=3.1;c.strokeStyle='#07111de8';
    c.strokeText(text,x,y);c.fillStyle=color;c.fillText(text,x,y);
  }
  function group(items,limit){
    const groups=[];
    for(const item of items){let g=groups.find(a=>Math.hypot(a[0].x-item.x,a[0].y-item.y)<limit);
      if(!g){g=[];groups.push(g);}g.push(item);}
    return groups;
  }
  function routeLines(c,s){
    if(!s.threeD && s.mode==='near')return;
    const segments=s.mode==='leg'||s.mode==='near'?[s.flightLeg]:s.mode==='body'?[]:model.legs;
    for(const leg of segments){
      const i=leg.from;
      let a=camPoint(s,model.points[i]),b=camPoint(s,model.points[leg.to]);const near=s.focal*.98;
      if(s.threeD && a[2]>=near&&b[2]>=near)continue;
      if(s.threeD && a[2]>=near)a=add(b,mul(sub(a,b),(near-b[2])/(a[2]-b[2])));
      if(s.threeD && b[2]>=near)b=add(a,mul(sub(b,a),(near-a[2])/(b[2]-a[2])));
      const l=project(s,a),r=project(s,b);
      if(Math.max(...[l.x,l.y,r.x,r.y].map(Math.abs))>1e8)continue;
      line(c,l,r,i===s.leg?'#ffc18cb3':'#8fbccd7a',i===s.leg?1.25:1,[3,5]);
    }
  }
  function setPiece(s,i,p,r){
    // A globe's pose lives in the world frame. Orbiting and inspecting expose its far side.
    const basis=product(s.matrix,product(turn(.26+i*.83,-.25,.15),[[1,0,0],[0,-1,0],[0,0,1]]));
    return {id:route[i].artId,p,r,m:basis,color:route[i].color};
  }
  function stageBodies(s){
    const objects=[],labels=[];
    if(s.mode==='body'){
      const p=camPoint(s,model.points[s.body]),o=setPiece(s,s.body,p,s.bodySize/s.scale);
      objects.push(o);const q=project(s,p);labels.push({i:s.body,x:q.x,y:q.y+Math.min(o.r*q.f,s.h*.34)+24,r:0,inspect:true});
      return {objects,labels};
    }
    if(s.mode==='leg'){
      const leg=s.flightLeg,basis=legBasis(leg),reach=Math.min(s.w*.26,s.h*.35),f=s.progress;
      for(const end of [0,1]){
        const i=end?s.next:s.leg,pin=camPoint(s,model.points[i]),side=end?1:-1;
        let r=end?reach*(.27+.39*f):reach*(1-.56*f);
        if(route[i].artId===1)r*=.80;if(route[i].artId===10)r*=.74;
        // Use enlarged globe markers that touch the real rendezvous coordinate at their limb.
        const separation=r*1.10+clamp(s.w*.065,29,86);
        const localOffset=mv(transpose(basis),[side*separation*.91,-side*separation*.36,-r*.76]);
        const p=add(pin,mv(s.matrix,localOffset));
        const item=setPiece(s,i,p,r);objects.push(item);
        const q=project(s,p),at=project(s,pin);
        labels.push({i,x:q.x,y:q.y,r:r*q.f,pin:at,end,front:q.front});
      }
      return {objects,labels};
    }
    if(s.mode==='near'){
      // A close spacecraft inspection uses a kilometre-scale physical camera rig.
      // At this scale the actual orbital clearance exceeds the camera's orbit.
      for(const i of [s.leg,s.next]){
        const id=route[i].artId,r=id===sunArt?695700:radii[id];if(!r)continue;
        const clearance=id===0?400:id===1?100:Math.max(12,r*.04);
        const center=shift(model.points[i],mul(unit([-.78,.63,-.09]),r+clearance));
        const v=camPoint(s,center),distance=Math.hypot(v[0],v[1],s.focal-v[2]);
        if(distance>(r/s.scale)*300 || v[2]-r/s.scale>s.focal)continue;
        objects.push(setPiece(s,i,v,r/s.scale));
      }
      return {objects,labels};
    }
    // One continuous chart. Every body is drawn at its true relative radius: the
    // largest planet is anchored to the zoom-derived size and the rest follow real
    // ratios, so Jupiter dwarfs Mercury and Earth dwarfs the Moon at any zoom.
    const fit=legFitScale(s),grow=clamp(Math.pow(fit/s.scale,.32),.3,140),base=s.w<500?70:110;
    const anchor=base*grow,jupiter=69911;
    const physical=i=>{const id=route[i]?.artId;return id===sunArt?695700:(radii[id]||1200);};
    const stations=model.points.map((p,i)=>({i,p:camPoint(s,p),...project(s,camPoint(s,p))})).filter(p=>onScreen(s,p,30));
    for(const cluster of group(stations,22)){
      const a=cluster[0];
      // Cap the Sun at twice Jupiter so it stays the largest body without swallowing
      // the inner planets at overview scale.
      const r=clamp(anchor*Math.min(physical(a.i),2*jupiter)/jupiter,s.w<500?.6:.9,Math.max(s.w,s.h)*1.2);
      objects.push(setPiece(s,a.i,a.p,r/a.f));
      labels.push({...a,r,cluster:cluster.map(p=>p.i)});
    }
    return {objects,labels};
  }
  function labelBodies(c,s,labels){
    const occupied=[];
    for(const l of labels){
      if(l.front===false)continue;
      const active=s.mode==='leg';
      let title=route[l.i].name;
      if(l.cluster?.length>1)title+='等 '+l.cluster.length+' 站 ⊕';
      const font=active||l.inspect?'600 '+(s.w<500?13:16)+'px system-ui':'11px system-ui';
      c.font=font;const tw=c.measureText(title).width;
      let x=clamp(l.x-tw/2,13,s.w-tw-13);
      let y=active?l.y+(l.end?1:-1)*(l.r+.025*s.h)+2:l.inspect?l.y:l.y-l.r-10;
      if(active)y=clamp(y,Math.min(130,s.h*.22),s.h-(s.h>550?139:76));
      if(!active)y=clamp(y,98,s.h-24);
      for(let k=0;k<3&&occupied.some(a=>x<a.x+a.w+6&&x+tw>a.x&&Math.abs(a.y-y)<19);k++)y+=18;
      occupied.push({x,y,w:tw});
      label(c,title,x,y,active?'#e9edf0':'#bacbd5',font);
      if(active){
        const text=(l.end?'目的地':'出发地')+'  /  '+route[l.i].en.toUpperCase();
        const font2=(s.w<500?'9':'10')+'px ui-monospace,monospace';
        c.font=font2;const ww=c.measureText(text).width;
        label(c,text,clamp(x,10,s.w-ww-10),y+16,l.end?'#f5be8e':'#a5bdca',font2);
      }
      const ids=l.cluster||[l.i];
      s.hits.push({x0:x-6,x1:x+tw+6,y0:y-13,y1:y+(active?24:11),indices:ids});
      if(l.r>0){const rr=Math.min(l.r*.7,65);s.hits.push({x0:l.x-rr,x1:l.x+rr,y0:l.y-rr,y1:l.y+rr,indices:ids});}
    }
  }
  function primaryContact(s){
    if(!s.target)return null;
    const p=camPoint(s,s.target.position),m={...s.target,p,...project(s,p)};
    return onScreen(s,m,8)?m:null;
  }
  function shipEntity(s,m,displaySize){
    const p=m.pilot,leg=activeLeg(p),basis=legBasis(leg);
    const size=displaySize??(s.mode==='leg'?clamp(s.w*.115,49,143):s.mode==='near'?clamp(s.w*.39,125,380)*.002/s.scale*m.f:s.mode==='body'?24:20);
    const reverse=p.drivePhase==='brake'?-1:1;
    const orient=product(transpose(basis),product([[reverse,0,0],[0,-1,0],[0,0,reverse]],turn(0,-.31,.05)));
    m.size=size;
    const ship=p.artUrl&&p.artUrl!==p.ship?.artUrl?{...p.ship,artUrl:p.artUrl}:p.ship||window.Hangar.defaultShip();
    return {ship,p:m.p,r:size*.50/m.f,m:product(s.matrix,orient),color:'#fff',alpha:p.online===false?.55:1};
  }
  function speedText(speed){
    const v=Math.max(0,Number(speed)||0);
    return v<1?Math.round(v*1000)+' m/s':v.toLocaleString('zh-CN',{maximumSignificantDigits:3})+' km/s';
  }
  function callSign(s,p){
    const ownerProfile=s.fleet?.profiles?.[p.ownerId]||s.fleet?.profile;
    const name=Array.from(ownerProfile?.username||p.name||p.ship?.name||'飞船').slice(0,s.w<510?5:8).join('');
    const owner=s.ownerId!=null&&p.ownerId===s.ownerId;
    const prefix=p.id===s.selfId?'我·':owner?'我的·':'';
    return (p.id===s.focusId&&p.id!==s.selfId?'◎ ':'')+prefix+name+'  #'+(p.rank||'—');
  }
  function contactBounds(s){
    return {left:6,right:s.w-6,top:Math.min(s.h*.20,s.w<510?145:109),bottom:s.h-Math.min(s.h*.20,s.w<510?132:115)};
  }
  function badgePosition(pin,w,h,blocks,area,prev){
    let best,score=Infinity;
    function test(x,y){
      x=clamp(x,area.left,Math.max(area.left,area.right-w));y=clamp(y,area.top,Math.max(area.top,area.bottom-h));
      const dx=pin.x-clamp(pin.x,x,x+w),dy=pin.y-clamp(pin.y,y,y+h);
      let cost=Math.hypot(dx,dy);
      for(const b of blocks){
        const iw=Math.min(x+w,b.x+b.w+2)-Math.max(x,b.x-2),ih=Math.min(y+h,b.y+b.h+2)-Math.max(y,b.y-2);
        if(iw>0&&ih>0)cost+=iw*ih*(b.hard?500:2)+20;
      }
      // Hysteresis. Candidates around a pin are often near-tied, so a ship drifting by a pixel
      // would flip the label between two slots every few frames. Moving costs extra, which
      // keeps a label still until a genuinely better slot exists.
      if(prev)cost+=Math.hypot(x-prev.x,y-prev.y)*.35;
      if(cost<score){best={x,y,w,h,hard:true};score=cost;}
    }
    for(const gap of [8,34,66,110]){
      for(const [dx,dy] of [[1,-1],[-1,-1],[1,1],[-1,1],[1,0],[-1,0],[0,-1],[0,1]]){
        test(pin.x+dx*gap+(dx<0?-w:dx===0?-w/2:0),pin.y+dy*gap+(dy<0?-h:dy===0?-h/2:0));
      }
      if(score<90)break;
    }
    // At a crowded rendezvous, search a few display rows for readable labels.
    if(score>=1000){
      for(let y=area.top;y<=area.bottom-h;y+=h+4)
        for(let x=area.left;x<=area.right-w+1;x+=Math.max(24,w/2))test(x,y);
    }
    return best;
  }
  function planBadges(c,s,items,blocks=[]){
    const area=contactBounds(s),cards=[],glyph=s.w<510?27:35;
    const previous=s.badgeBoxes||new Map(),next=new Map();
    const titleFont='600 11px system-ui',dataFont='10px ui-monospace,monospace';
    for(const item of items){
      const {member}=item,p=member.pilot;
      let pin=item.pin,arrow='';
      const offscreen=!!(item.deep||!pin.front||pin.x<area.left||pin.x>area.right||pin.y<area.top||pin.y>area.bottom);
      if(offscreen){
        const cx=s.w*.5,cy=(area.top+area.bottom)/2,dx=pin.x-cx,dy=pin.y-cy;
        arrow=['→','↘','↓','↙','←','↖','↑','↗'][(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8]+' ';
        const scale=Math.min((area.right-cx)/Math.max(.01,Math.abs(dx)),(area.bottom-cy)/Math.max(.01,Math.abs(dy)),1);
        pin={x:clamp(cx+dx*scale,area.left,area.right),y:clamp(cy+dy*scale,area.top,area.bottom)};
      }
      const distance=member.distanceKm||0,title=callSign(s,p);
      const range=distance<.001?'同位':nearLength(distance);
      const status=p.online===false?' · 离线':'';
      const detail=speedText(p.speed)+status+(item.deep?' · 深空':p.id===s.focusId?'':' · '+arrow+range);
      c.font=titleFont;let textWidth=c.measureText(title).width;c.font=dataFont;textWidth=Math.max(textWidth,c.measureText(detail).width);
      const box=badgePosition(pin,Math.ceil(textWidth)+glyph+14,31,blocks,area,previous.get(p.id));
      next.set(p.id,box);
      const card={...item,pin,offscreen,box,glyph,title,detail,titleFont,dataFont,cx:box.x+glyph*.5+3,cy:box.y+box.h*.5};
      cards.push(card);blocks.push(box);
      s.shown.push({id:p.id,x:item.pin.x,y:item.pin.y,viewX:card.cx,viewY:card.cy,box,distanceKm:distance,speed:p.speed||0,rank:p.rank,offscreen,count:1});
    }
    s.badgeBoxes=next;
    return cards;
  }
  function drawBadges(c,s,cards,meshIcons=false){
    for(const {member,pin,box,deep} of cards){
      const mine=member.pilot.id===s.selfId;
      const end={x:clamp(pin.x,box.x,box.x+box.w),y:clamp(pin.y,box.y,box.y+box.h)};
      if(!deep){
        line(c,pin,end,mine?'#edbb86a8':'#92bec8a8',.85);
        disk(c,pin.x,pin.y,1.9,mine?'#ffbf83':'#aad7df');
      }
    }
    for(const card of cards){
      const {box,glyph,member,title,detail,cx,cy}=card,p=member.pilot;
      const mine=p.id===s.selfId,owned=mine||(s.ownerId!=null&&p.ownerId===s.ownerId);
      const color=mine?'#ffbc81':owned?'#c9b9ef':'#b0dfe4',left=meshIcons?box.x+glyph+3:box.x;
      c.save();c.fillStyle='#091420ef';c.strokeStyle=mine?'#a277528c':owned?'#9383ab8a':'#648c988c';c.lineWidth=.8;
      c.beginPath();c.roundRect(left,box.y,box.x+box.w-left,box.h,4);c.fill();c.stroke();
      if(!meshIcons){
        const ship=p.artUrl&&p.ship?.artUrl!==p.artUrl?{...p.ship,artUrl:p.artUrl}:p.ship||window.Hangar.defaultShip();
        window.Hangar.draw(c,ship,cx,cy,glyph*.88,card.angle??-.19);
      }
      label(c,title,box.x+glyph+7,box.y+9,color,card.titleFont);
      label(c,detail,box.x+glyph+7,box.y+22,'#b8c9d0',card.dataFont);
      c.restore();s.hits.push({id:p.id,x0:box.x,x1:box.x+box.w,y0:box.y,y1:box.y+box.h});
    }
  }
  function otherCards(c,s,lead){
    const blocks=lead?[{x:lead.x-lead.size*.56,y:lead.y-lead.size*.35,w:lead.size*1.12,h:lead.size*.79+27,hard:true}]:[];
    const items=s.members.filter(m=>m.pilot.id!==lead?.pilot.id).map(member=>{
      const p=camPoint(s,member.position),pin=project(s,p);
      const dir=mv(s.matrix,activeLeg(member.pilot).unit);
      return {member,pin,angle:Math.atan2(dir[1],dir[0])};
    });
    return planBadges(c,s,items,blocks);
  }
  function shipTag(c,s,m){
    if(!m)return;
    const pilot=m.pilot,mine=pilot.id===s.selfId;
    const text=callSign(s,pilot)+(s.members.length>1?'  '+speedText(pilot.speed):'')+(pilot.online===false?' · 离线':'');
    c.font='600 11px system-ui';
    const width=c.measureText(text).width+16,x=clamp(m.x-width/2,3,s.w-width-3),y=clamp(m.y+m.size*.41+11,20,s.h-30);
    c.fillStyle=mine?'#281c15ee':'#0b1924ed';c.fillRect(x,y-9,width,18);
    c.fillStyle=mine?'#ffb781':'#cce2ed';c.fillRect(x,y-9,2,18);label(c,text,x+8,y,c.fillStyle,'600 11px system-ui');
    s.hits.push({x0:x,x1:x+width,y0:y-9,y1:y+9,id:pilot.id},
      {x0:m.x-m.size*.5,x1:m.x+m.size*.5,y0:m.y-m.size*.30,y1:m.y+m.size*.30,id:pilot.id});
    s.shown.unshift({id:pilot.id,x:m.x,y:m.y,viewX:m.x,viewY:m.y,speed:pilot.speed||0,rank:pilot.rank,distanceKm:m.distanceKm||0,offscreen:false,count:1});
  }
  function scaleBar(c,s){
    const desired=s.scale*(s.w<500?65:95),u=desired>=ly*.05?ly:desired>=au*.09?au:1;
    const power=10**Math.floor(Math.log10(desired/u)),f=desired/(u*power);
    const ruler=!s.threeD?s.ruler:null;
    const nice=ruler?.step??(f>=5?5:f>=2?2:1)*power*u,x=clamp(s.w*.027,15,46),y=s.w<500?81:87;
    const right=x+nice/s.scale;
    label(c,ruler?nearLength(nice):formatLength(nice),x,y-9,'#d9e9ef','10px monospace');line(c,{x,y},{x:right,y},'#b2c8d2');line(c,{x,y:y-3},{x,y:y+1},'#b2c8d2');
    if(ruler)line(c,{x:right,y:y-3},{x:right,y:y+1},'#b2c8d2');
    label(c,ruler?'航迹刻度 · 每大格':s.threeD?'焦平面尺度 · 天体与飞船图示放大':'投影比例尺 · 图标放大',x,y+12,'#9eafba','10px system-ui');
  }
  function filmLandmarks(c,s,t){
    if(s.mode==='near')return;
    if(s.mode==='map'){
      const layer=stageBodies(s);
      for(const o of layer.objects){const q=project(s,o.p);body(c,o.id,q.x,q.y,o.r*q.f,t);}
      labelBodies(c,s,layer.labels);return;
    }
    const zoom=clamp(s.legScale/s.scale,.05,7),w=s.w,h=s.h,p=s.progress;
    for(const end of [0,1]){
      const i=end?s.next:s.leg,art=route[i].artId,at=project(s,camPoint(s,model.points[i]));
      const region=[2,8,14,15,16,19].includes(art)||(art>=20&&art!==sunArt);
      let r,x,y;
      if(end===0){
        const horizon=art===0?Math.min(w*(w<h?.88:.51),h*.83):
          region?Math.min(w*.32,h*.38):Math.min(w*.46,h*.61);
        r=horizon*(1-.66*p)*zoom;
        x=at.x-r*(region?.68:.83);y=at.y+r*(region?.19:.666);
      }else{
        r=Math.min(w*(region?.16:.108),h*(region?.18:.104))*(1+1.29*p)*zoom;
        x=at.x+r*(.12+.52*p);y=at.y-r*(.13+.42*p);
      }
      if(!onScreen(s,{x,y,front:true},r*1.13))continue;
      if(region)glow(c,x,y,r*1.15,route[i].color,.14);
      body(c,art,x,y,r,t);
      // The horizon already identifies Earth's launch orbit in the HUD. A small
      // callout names the far target without drawing over the ship or the controls.
      const lower=y+r*(region?.64:1);
      const top=y-r*(region?.62:1);
      if(end===0 && art===0 && r>w*.23){
        s.hits.push({x0:Math.max(0,x-r*.55),x1:Math.min(w,x+r*.55),y0:Math.max(92,y-r*.55),y1:Math.min(h-97,y+r*.4),indices:[i]});
        continue;
      }
      const title=route[i].name,cFont=(w<500?'600 12px':'600 14px')+' system-ui';
      c.font=cFont;const textW=c.measureText(title).width;
      const lx=clamp(x-textW/2,12,w-textW-12),ly=clamp(end?lower+15:top-13,Math.min(119,h*.29),h-(h>550?125:67));
      label(c,title,lx,ly,end?'#ead8c2':'#c3d6e4',cFont);
      const hit=Math.max(12,Math.min(r*.65,65));
      s.hits.push({x0:x-hit,x1:x+hit,y0:y-hit,y1:y+hit,indices:[i]},{x0:lx-6,x1:lx+textW+6,y0:ly-10,y1:ly+10,indices:[i]});
    }
  }
  function recordWake(s){
    const m=s.target;if(!m)return;
    const p=m.pilot,elapsed=p.simElapsed??p.elapsed;
    if(!Number.isFinite(elapsed)||!Number.isFinite(p.legTravelKm))return;
    if(!s.wake||s.wake.id!==p.id||s.wake.i!==p.index||elapsed<s.wake.last){
      s.wake={id:p.id,i:p.index,last:-1,points:[]};
    }
    const bag=s.wake;
    if(p.phase==='playing' && (bag.last<0||elapsed-bag.last>=1)){
      bag.points.push({t:elapsed,position:where(p)});
      bag.last=elapsed;
      bag.points=bag.points.filter(v=>elapsed-v.t<=12);
    }
  }
  function trackMarks(c,s){
    const wake=s.wake,p=s.target?.pilot;
    if(!wake || !p || p.phase!=='playing' || s.scale>legFitScale(s)*4)return;
    const now=p.simElapsed??p.elapsed,ship=project(s,camPoint(s,s.target.position));
    let closest=ship;
    for(let j=wake.points.length-1;j>=0;j--){
      const point=wake.points[j],age=now-point.t;
      if(age>.15 && age<=12){
        const at=project(s,camPoint(s,point.position));
        // Sub-pixel travel stays sub-pixel, even at an intergalactic scale.
        if(!onScreen(s,at,2)||Math.hypot(at.x-closest.x,at.y-closest.y)<7)continue;
        disk(c,at.x,at.y,1.5,rgba('#a6d7df',Math.max(.2,.78-age*.042)));
        closest=at;
      }
    }
  }
  function localRuler(c,s){
    const p=s.target?.pilot,leg=s.flightLeg;if(!p||!leg)return;
    // The major marks share the physical interval shown in the scale bar.
    const view=mv(s.matrix,leg.unit),angle=Math.atan2(view[1],view[0]),projected=Math.hypot(view[0],view[1]);
    if(projected<.01)return;
    const targetDistance=s.scale*84/projected,power=10**Math.floor(Math.log10(targetDistance)),ratio=targetDistance/power;
    const step=(ratio<1.42?1:ratio<3.16?2:ratio<7.07?5:10)*power;
    const spacing=step*projected/s.scale,at=project(s,camPoint(s,s.target.position));
    // Take the small offset from the position being drawn, then add its phase
    // to the latest measured anchor. This keeps the rail in sync between packets.
    const sampled=clamp(p.legTravelKm??(p.progress||0)*leg.distanceKm,0,leg.distanceKm);
    const sampledPhase=p.index>s.leg?leg.distanceKm%step:
      sampled>leg.distanceKm/2?leg.distanceKm%step-(p.remainingKm??leg.distanceKm-sampled)%step:sampled%step;
    const correction=dot(diff(s.target.position,where(p)),leg.unit);
    const phase=((sampledPhase+correction)%step+step)%step;
    s.ruler={step};
    c.save();c.translate(at.x,at.y);c.rotate(angle);
    const length=Math.hypot(s.w,s.h),origin=-phase*projected/s.scale;
    const offset=clamp(Math.min(s.w*.39,380)*.34,34,112);
    c.translate(0,offset);c.strokeStyle='#83b7c051';c.lineWidth=.9;c.beginPath();c.moveTo(-length,0);c.lineTo(length,0);c.stroke();
    c.strokeStyle='#a6d9e19c';c.beginPath();
    for(let x=origin-Math.ceil(length/spacing)*spacing;x<=length;x+=spacing){
      c.moveTo(x,-5);c.lineTo(x,5);c.moveTo(x+spacing*.5,-2);c.lineTo(x+spacing*.5,2);
    }
    c.stroke();c.restore();
  }
  function flightSprite(c,s,m,t){
    const pilot=m.pilot,dir=mv(s.matrix,activeLeg(pilot).unit);
    const angle=Math.atan2(dir[1],dir[0])+(pilot.drivePhase==='brake'?Math.PI:0);
    const base=s.mode==='near'?clamp(s.w*.39,125,380)*nearScale(s.flightLeg)/s.scale:s.mode==='map'?clamp(200*Math.pow(legFitScale(s)/s.scale,.28),18,Math.min(s.w,s.h)*.92):clamp(s.w*.136,57,153)*clamp((s.legScale/s.scale)**.30,.6,2.1);
    m.size=Math.min(base,Math.max(s.w,s.h)*1.8);
    const ship=pilot.artUrl&&pilot.ship?.artUrl!==pilot.artUrl?{...pilot.ship,artUrl:pilot.artUrl}:pilot.ship||window.Hangar.defaultShip();
    c.save();if(pilot.online===false)c.globalAlpha=.54;
    if(pilot.phase==='playing' && pilot.speed>0 && ['thrust','brake'].includes(pilot.drivePhase)){
      const relative=clamp((pilot.speed||0)/Math.max(.1,pilot.cruiseSpeedKmS||2),0,1.2);
      const power=.42+.68*Math.sqrt(relative);
      jet(c,m.x,m.y,m.size,angle,t,clamp(pilot.boost||0,0,1),power);
    }else if(pilot.phase==='ready' && s.mode!=='map'){
      c.save();c.translate(m.x,m.y);c.rotate(angle);
      glow(c,-m.size*.43,0,m.size*.064,'#ffb767',.6);c.restore();
    }
    window.Hangar.draw(c,ship,m.x,m.y,m.size,angle);
    if((pilot.id===s.selfId||pilot.id===s.focusId)&&s.mode!=='map'){
      c.strokeStyle=pilot.id===s.selfId?'#ffad7173':'#a9d9e17d';c.lineWidth=.7;c.setLineDash([2.5,4]);
      c.strokeRect(m.x-m.size*.56,m.y-m.size*.32,m.size*1.12,m.size*.64);
    }
    c.restore();
  }
  function film(c,s,t){
    s.backend='Canvas 2.5D';
    // Leave the distant sky at rest as the near camera follows the ship.
    const anchor=s.mode==='near'&&s.target?diff(s.center,s.target.position):null;
    const same=s.filmMode===s.mode&&s.filmFocus===s.focusId;
    const change=!same?[0,0,0]:anchor&&s.filmAnchor?sub(anchor,s.filmAnchor):s.filmCenter?diff(s.center,s.filmCenter):[0,0,0];
    const delta=mv(s.matrix,change);
    s.skyPanX=(s.skyPanX||0)-clamp(delta[0]/s.scale,-s.w,s.w)*.055;
    s.skyPanY=(s.skyPanY||0)-clamp(delta[1]/s.scale,-s.h,s.h)*.055;
    s.filmMode=s.mode;s.filmFocus=s.focusId;s.filmAnchor=anchor;s.filmCenter=s.center;
    const pilot=s.target?.pilot;
    if(pilot){
      const dir=mv(s.matrix,activeLeg(pilot).unit),n=Math.hypot(dir[0],dir[1])||1;
      updateDrift(s,t,dir[0]/n,dir[1]/n,pilot.phase==='playing'&&!s.reduced);
    }else updateDrift(s,t,1,0,false);
    field(c,s.w,s.h,t,s.skyPanX,s.skyPanY,s.drift);
    routeLines(c,s);filmLandmarks(c,s,t);
    const fit=legFitScale(s);
    s.ruler=null;
    if(s.scale<fit*1.5)localRuler(c,s);
    recordWake(s);trackMarks(c,s);
    const lead=primaryContact(s);
    if(lead)flightSprite(c,s,lead,t);
    shipTag(c,s,lead);
    const cards=otherCards(c,s,lead),badge=clamp((Math.log10(Math.max(1e-30,s.scale))-Math.log10(Math.max(1e-30,fit)))/1.3,0,1);
    if(cards.length&&badge>.02){c.save();c.globalAlpha=badge;drawBadges(c,s,cards);c.restore();}
    scaleBar(c,s);
  }
  function updateCameraUI(canvas,s) {
    if(canvas.id!=='space')return;
    const mode=s.threeD && s.mode!=='body'?s.mode+'3d':s.mode;
    const selected=s.solar.selected, show=s.solar.showRoute;
    const key=mode+'/'+selected+'/'+show+'/'+(s.view||'');
    const picker=document.querySelector('.fk-view-picker');
    if(key===s.uiKey && picker===s.uiPicker)return;
    s.uiKey=key;s.uiPicker=picker;
    const solar=mode==='solar';
    canvas.style.cursor=solar?'grab':'';
    canvas.setAttribute('aria-label',solar?'太阳系日心星图。拖动平移，滚轮缩放，按住 Shift 拖动可旋转。也可在天体列表中定位。':'航行星图。拖动观察，滚轮或双指捏合缩放。');
    document.body.classList.toggle('solar-view',solar);
    const caption=document.querySelector('.solar-caption');
    if(caption){
      caption.hidden=!solar;
      const subject=caption.querySelector('#solar-object');
      if(subject.options.length===1){
        for(const node of window.SolarGeometry.nodes){
          const name=route[node.id].name;
          subject.add(new Option(name,name==='太阳'?'sun':String(node.id)));
        }
        subject.onchange=()=>cameraCommand(canvas,'solar-body',subject.value);
        caption.querySelector('#solar-route').onclick=()=>cameraCommand(canvas,'solar-route');
      }
      subject.value=selected;
      const meta=caption.querySelector('#solar-meta'),button=caption.querySelector('#solar-route');
      const node=selected==='sun'?window.SolarGeometry.nodes[0]:window.SolarGeometry.nodes[Number(selected)];
      const view=show?'航线示意 · 天体与间距非等比':'固定历元星位 · 距离压缩';
      meta.textContent=node?view.split(' · ')[0]+' · '+(selected==='sun'?'日心原点':'距日 '+node.rAU.toLocaleString('zh-CN',{maximumFractionDigits:2})+' AU'):view;
      meta.title=show?'沿航程从太阳向外排列，飞船位置按当前航段完成比例显示':'固定星历 2026-12-04 · 天体放大，地月间距局部放大';
      button.querySelector('span').textContent=show?'星位图':'航线图';
      button.title=show?'查看固定历元的真实天体方位':'查看从太阳向外展开的航程示意';
      button.setAttribute('aria-pressed',String(!show));
    }
    if(picker){
      const current=s.mode==='map'?(s.view||''):mode.startsWith('near')?'near':mode.startsWith('leg')?'leg':mode;
      let title=mode==='body'?'天体检视':'视角';
      for(const el of picker.querySelectorAll('[data-mode]')){
        const active=el.dataset.mode===current;el.setAttribute('aria-pressed',String(active));
        if(active)title=el.textContent;
      }
      picker.querySelector('summary span').textContent=title;
    }
  }
  function paint(c,s,t){
    if(s.mode==='solar'){
      s.backend='Canvas 2.5D';
      window.SolarMap.draw(c,s,t,field,route,planBadges,drawBadges,starField,updateDrift);return;
    }
    if(!s.threeD){film(c,s,t);return;}
    const w=s.w,h=s.h;
    field(c,w,h,t,s.yaw*w*.26,s.pitch*h*.20);
    routeLines(c,s);
    const {objects,labels}=stageBodies(s),lead=primaryContact(s);
    if(lead){
      const m=lead,ship=shipEntity(s,m),q=project(s,ship.p);
      if(m.pilot.phase==='playing'&&m.pilot.speed>0&&['thrust','brake'].includes(m.pilot.drivePhase)){
        const axis=mv(ship.m,[1,0,0]);jet(c,q.x,q.y,m.size,Math.atan2(axis[1],axis[0]),t,m.pilot.boost||0);
      }objects.push(ship);
    }
    const cards=otherCards(c,s,lead);
    for(const card of cards){
      // Separate drawing proxies from their world anchors. Each labelled proxy
      // keeps its own 3D hull; the leader terminates at the physical projection.
      const marker={pilot:card.member.pilot,p:[card.cx-s.ox,card.cy-s.oy,0],f:1};
      objects.push(shipEntity(s,marker,card.glyph*.88));
    }
    for(const o of objects)if(o.id===sunArt&&!o.ship){
      const q=project(s,o.p),r=o.r*q.f;
      if(q.front&&r>.5&&r<Math.max(w,h)*4)window.SolarBodies.drawCorona(c,q.x,q.y,r,t);
    }
    if(window.Universe3D)s.backend=window.Universe3D.draw(c,s,objects,(ctx,i,x,y,r)=>body(ctx,i,x,y,r));
    else for(const o of objects){const q=project(s,o.p);if(o.ship)window.Hangar.draw(c,o.ship,q.x,q.y,o.r*2*q.f,-.28);else body(c,o.id,q.x,q.y,q.f*o.r);}
    labelBodies(c,s,labels);shipTag(c,s,lead);drawBadges(c,s,cards,true);scaleBar(c,s);
  }
  function render(canvas,state={}){
    const [c,w,h]=setup(canvas);if(w<2||h<2)return;const t=state.reducedMotion?0:state.time||0;
    if(!readModel()){field(c,w,h,t);return;}
    const s=scene(canvas,w,h,state);
    updateCameraUI(canvas,s);
    paint(c,s,t);
    if(s.fade){
      const k=clamp((performance.now()-s.fade.start)/s.fade.duration,0,1);
      c.save();c.globalAlpha=1-smooth(k);c.drawImage(s.fade.image,0,0,w,h);c.restore();
      if(k>=1)s.fade=null;
    }
  }
  function cameraInfo(canvas){
    const s=scenes.get(canvas);if(!s?.center)return null;
    const p=s.center;
    if(s.mode==='solar'){
      const m=s.solar;
      return {mode:'solar',dimensionality:'2.5D',backend:s.backend,focusId:s.focusId,leg:s.target?.pilot.index,
        zoom:m.zoom,panX:m.panX,panY:m.panY,bearing:m.bearing,selected:m.selected,showRoute:m.showRoute,kmPerPixel:null,
        chartType:m.showRoute?'route':'positions',scaleText:(m.showRoute?'航线示意':'星位图')+' · '+m.zoom.toFixed(2)+'×',points:m.points,labels:m.labels,fleet:m.fleet};
    }
    return {kmPerPixel:s.scale,mode:s.threeD&&s.mode!=='body'?s.mode+'3d':s.mode,dimensionality:s.threeD?'3D':'2.5D',focusId:s.focusId,leg:s.leg,nextIndex:s.next,body:s.mode==='body'?s.body:undefined,backend:s.backend,fleet:s.shown,
      yaw:s.yaw,pitch:s.pitch,projectedCenter:{x:p.hi[0],rx:p.lo[0],y:p.hi[1],ry:p.lo[1],z:p.hi[2],rz:p.lo[2]},
      scaleText:(!s.threeD&&s.mode==='near'?nearLength(s.scale):formatLength(s.scale))+'/px'};
  }
  window.Cosmos={route,render,thumbnail,cameraCommand,cameraInfo,nearby};
  for(const [key,file] of [['earth','earth.jpg'],['moon','moon.jpg'],['sky','deep-field.jpg']]){
    const img=new Image();
    img.onload=()=>{
      tex[key]=img;
      if(key==='sky'){const live=scenes.get(document.getElementById('space'));if(live?.solar)live.solar.sky=null;return;}
      const idx=key==='earth'?0:1;
      plates.delete(idx);
      for(const [canvas,i] of waitingThumbs){if(route[i]?.artId===idx){waitingThumbs.delete(canvas);thumbnail(canvas,i);}}
    };
    img.src='assets/'+file;
  }
})();
