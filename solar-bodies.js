// Photographic and procedural plates for the solar-system chart. Public radii are in CSS pixels.
(() => {
  'use strict';
  const tau = Math.PI * 2;
  const config = {
    mercury: {color:[148,139,127], seed:9},
    venus:   {color:[238,207,149], seed:19, air:'#f4c68c'},
    earth:   {color:[70,140,185], seed:31, map:'earth', lon:.30, lat:.18, tilt:-.15, air:'#67b9ff'},
    moon:    {color:[175,172,164], seed:43, map:'moon', lon:.02, lat:.03, tilt:.09},
    mars:    {color:[197,118,79], seed:67, map:'mars', lon:-.60, lat:.10, tilt:-.15, air:'#efac79'},
    jupiter: {color:[202,163,131], seed:73, map:'jupiter', lon:-1.75, lat:.07, tilt:.08},
    saturn:  {color:[221,193,146], seed:83, map:'saturn', lon:.20, lat:.12, tilt:-.31},
    uranus:  {color:[167,218,219], seed:101, air:'#a8e3e8'},
    neptune: {color:[108,164,202], seed:113, air:'#85c6f1'},
    pluto:   {color:[178,147,128], seed:131}
  };
  const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>t*t*(3-2*t);
  const plates=new Map(), masks=new Map(), rings=new Map(), coronas=new Map(), atmospheres=new Map();
  function canvas(w,h=w){
    const c=document.createElement('canvas');c.width=w;c.height=h;return c;
  }
  function random(seed){
    return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  }
  const sequence=random(36859);
  const grains=Float32Array.from({length:65536},()=>sequence());
  function noise(x,y){
    const a=Math.floor(x),b=Math.floor(y),ix=a&255,iy=(b&255)<<8,j=(ix+1)&255,k=((b+1)&255)<<8;
    const u=smooth(x-a),v=smooth(y-b);
    return mix(mix(grains[iy+ix],grains[iy+j],u),mix(grains[k+ix],grains[k+j],u),v);
  }
  function tier(ctx,r){
    const t=ctx.getTransform(),px=r*2*Math.max(1,Math.min(2.5,Math.hypot(t.a,t.b),Math.hypot(t.c,t.d)));
    return px<=42?48:px<=85?96:px<=152?168:px<=255?272:416;
  }
  const scriptSource=document.currentScript?.src||document.baseURI;
  for(const [key,body] of Object.entries(config)){
    if(!body.map)continue;
    const source=new Image();source.decoding='async';
    source.onload=()=>{
      // Pixel access may be denied on file://. The geometric plate still works there.
      try {
        const c=canvas(Math.min(source.naturalWidth,960),Math.min(source.naturalWidth,960)/2);
        const g=c.getContext('2d',{willReadFrequently:true});
        g.drawImage(source,0,0,c.width,c.height);
        body.pixels=g.getImageData(0,0,c.width,c.height);
        plates.delete(key);
      }catch{}
    };
    source.src=new URL('assets/'+body.map+'-map.jpg',scriptSource).href;
  }
  function sampleMap(key,body,nx,ny,nz,phase=0){
    const {pixels}=body,tilt=body.tilt||0,ct=Math.cos(tilt),st=Math.sin(tilt);
    const east=nx*ct+ny*st,north=nx*st-ny*ct;
    const sn=Math.sin(body.lat),cn=Math.cos(body.lat);
    const lon=Math.atan2(east,nz*cn-north*sn)+body.lon+phase;
    const lat=Math.asin(clamp(north*cn+nz*sn,-1,1));
    const u=((lon/tau+.5+1)%1)*pixels.width,v=clamp((.5-lat/Math.PI)*pixels.height,0,pixels.height-1);
    const x0=Math.floor(u),x1=(x0+1)%pixels.width,y0=Math.floor(v),y1=Math.min(y0+1,pixels.height-1);
    const dx=u-x0,dy=v-y0,data=pixels.data;
    const a=(y0*pixels.width+x0)*4,b=(y0*pixels.width+x1)*4,c=(y1*pixels.width+x0)*4,d=(y1*pixels.width+x1)*4;
    let r=mix(mix(data[a],data[b],dx),mix(data[c],data[d],dx),dy);
    let g=mix(mix(data[a+1],data[b+1],dx),mix(data[c+1],data[d+1],dx),dy);
    let bl=mix(mix(data[a+2],data[b+2],dx),mix(data[c+2],data[d+2],dx),dy);
    if(key==='saturn'||key==='jupiter'){
      const luma=.29*r+.57*g+.14*bl,sat=key==='saturn'?.38:.72;
      r=mix(luma,r,sat)*1.09+9;g=mix(luma,g,sat)*1.05+8;bl=mix(luma,bl,sat)*1.03+10;
    }else if(key==='mars'){r=r*1.10+6;g*=.90;bl*=.81;}
    else if(key==='moon'){r=r*1.03+4;g=g*1.03+4;bl=bl*1.03+5;}
    return [r,g,bl];
  }
  function generated(key,body,x,y,z){
    const seed=body.seed,xx=x+.35*z,yy=y-.19*z;
    const broad=noise(xx*3.6+seed,yy*3.6),mid=noise(xx*13.4+seed,yy*13.4);
    const detail=noise(xx*59.5,yy*59.5+seed);
    let k=1,base=body.color;
    if(key==='venus'){
      const warp=noise(xx*2.7+seed,yy*3.4)*2.4+.45*Math.sin(x*3+z*4.5);
      const curls=noise(xx*4+warp+seed,(yy+warp*.12)*17);
      k=.88+.10*broad+.10*curls+.035*Math.sin(yy*24+warp*3)+.025*detail;
    }else if(key==='uranus'||key==='neptune'||key==='jupiter'||key==='saturn'){
      const gas=key==='jupiter'||key==='saturn',latitude=y*Math.cos(.15)-x*Math.sin(.15);
      const belt=latitude+.026*(mid-.5)+.047*(broad-.5);
      const lanes=Math.sin(belt*(gas?28:20)+.5)+.41*Math.sin(belt*59);
      k=.96+(gas?.11:key==='uranus'?.020:.046)*lanes+.048*(mid-.5)+.028*(detail-.5);
      if(key==='neptune'){
        const storm=Math.exp(-(((x+.33)/.245)**2+((y-.20+.10*x)/.081)**2)*1.9);
        k-=.18*storm;
      }
    }else if(key==='pluto'){
      const px=(x-.16+.11*y)/.295+.13*(mid-.5),py=-(y+.04)/.28+.16*(broad-.5);
      const h=px*px+py*py-1;
      const ice=smooth(clamp(.50-6*(h*h*h-px*px*py*py*py)))*(.93-.14*mid);
      const rust=clamp((.57-broad)*3.8);
      base=[mix(182-rust*32,231,ice),mix(159-rust*69,216,ice),mix(139-rust*65,190,ice)];
      k=.86+.16*mid+.09*detail;
    }else if(key==='earth'){
      const land=clamp((broad+.25*(mid-.5)-.46)*12);
      const cloud=clamp((mid*.45+noise(xx*8+yy*3,yy*11)*.55-.54)*3.4);
      base=[mix(mix(41,130,land),232,cloud),mix(mix(94,140,land),235,cloud),mix(mix(152,99,land),229,cloud)];
    }else k=.67+.39*broad+.22*mid+.12*detail;
    return [base[0]*k,base[1]*k,base[2]*k];
  }
  function craters(g,size,seed){
    const rng=random(seed),r=size/2;
    g.save();g.beginPath();g.arc(r,r,r-.6,0,tau);g.clip();
    for(let i=0;i<210;i++){
      const a=rng()*tau,d=Math.sqrt(rng())*.999,x=Math.cos(a)*d,y=Math.sin(a)*d;
      const z=Math.sqrt(1-d*d),rad=(.006+.086*rng()**5)*r;
      g.save();g.translate(r+x*r,r+y*r);g.rotate(a);g.scale(Math.max(.17,z),1);
      const relief=g.createLinearGradient(-rad,-rad,rad,rad);
      relief.addColorStop(0,'rgba(54,44,40,.58)');relief.addColorStop(.49,'rgba(106,98,87,.17)');relief.addColorStop(.9,'rgba(211,202,187,.37)');
      g.fillStyle=relief;g.beginPath();g.arc(0,0,rad,0,tau);g.fill();
      g.strokeStyle='rgba(215,208,194,.26)';g.lineWidth=Math.max(.32,rad*.12);g.beginPath();g.arc(0,0,rad,2.7,5.1);g.stroke();
      g.restore();
    }g.restore();
  }
  function photosphere(x,y,z,time=0){
    const xx=x+.26*z,yy=y-.20*z;
    const current=noise(xx*5+3+time*.035,yy*5-.9-time*.022);
    const swirl=noise(xx*12+current*2+time*.06,yy*12+current*2-time*.045);
    const cells=noise(xx*86+swirl*6+time*.9,yy*86+current*6+time*.7);
    const grain=noise(xx*231+time*2.1,yy*231-time*1.7);
    const f=(swirl-.5)*.20+(cells-.5)*.15+(grain-.5)*.055;
    const nearLimb=(1-z)**1.15;
    let spot=0;
    for(const [a,b,w] of [[-.37,.23,.037],[-.32,.19,.019],[.47,-.31,.029]]){
      const h=((x-a)/w)**2+((y-b)/(w*.68))**2;
      if(h<6)spot+=Math.exp(-h)*.58+Math.exp(-h*.33)*.22;
    }
    return [254*(1+f*.3-spot*.79)-nearLimb*12, (211+f*185-nearLimb*68)*(1-spot), (114+f*175-nearLimb*57)*(1-spot)];
  }
  function surface(key,n){
    let levels=plates.get(key);
    if(!levels){levels=new Map();plates.set(key,levels);}
    if(levels.has(n))return levels.get(n);
    const c=canvas(n),g=c.getContext('2d'),pixels=g.createImageData(n,n),data=pixels.data,body=config[key];
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const x=(i+.5)*2/n-1,y=(j+.5)*2/n-1,d=x*x+y*y;
      if(d>=1)continue;
      const z=Math.sqrt(1-d),offset=(j*n+i)*4;
      const rgb=key==='sun'?photosphere(x,y,z):body.pixels?sampleMap(key,body,x,y,z):generated(key,body,x,y,z);
      data[offset]=rgb[0];data[offset+1]=rgb[1];data[offset+2]=rgb[2];data[offset+3]=255*clamp((1-Math.sqrt(d))*n*.5+.46);
    }
    g.putImageData(pixels,0,0);
    if(key==='mercury'||(key==='moon'&&!body.pixels))craters(g,n,body.seed);
    levels.set(n,c);return c;
  }
  // Rotation in radians per second. Gas giants turn faster than rocky worlds. The animated
  // plate is capped and re-rendered at a fixed rate: rotation is slow enough that between
  // re-renders the surface moves well under a pixel, so the blit stays smooth at any size.
  const spin={mercury:.020,venus:.015,earth:.055,moon:.012,mars:.050,jupiter:.110,saturn:.100,uranus:.070,neptune:.065,pluto:.030};
  const live=new Map();
  const fx={on:true,speed:1,cap:168,hz:30,coronaSpin:true};
  function surfaceAt(key,n,phase,time){
    const size=Math.min(n,fx.cap),body=config[key];
    const stamp=fx.hz>0?Math.floor(time*fx.hz):0;
    const slot=live.get(key);
    if(slot&&slot.size===size&&slot.stamp===stamp)return slot.canvas;
    const c=slot&&slot.size===size?slot.canvas:canvas(size);
    const g=c.getContext('2d'),pixels=g.createImageData(size,size),data=pixels.data;
    const cs=Math.cos(phase),sn=Math.sin(phase);
    for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const x=(i+.5)*2/size-1,y=(j+.5)*2/size-1,d=x*x+y*y;
      if(d>=1)continue;
      const z=Math.sqrt(1-d),offset=(j*size+i)*4;
      let rgb;
      if(key==='sun')rgb=photosphere(x,y,z,time);
      else if(body.pixels)rgb=sampleMap(key,body,x,y,z,phase);
      else rgb=generated(key,body,x*cs+z*sn,y,-x*sn+z*cs);
      data[offset]=rgb[0];data[offset+1]=rgb[1];data[offset+2]=rgb[2];data[offset+3]=255*clamp((1-Math.sqrt(d))*size*.5+.46);
    }
    g.putImageData(pixels,0,0);
    if(key==='mercury'||(key==='moon'&&!body.pixels)){
      g.save();g.translate(size/2,size/2);g.rotate(-phase);g.translate(-size/2,-size/2);craters(g,size,body.seed);g.restore();
    }
    live.set(key,{canvas:c,size,stamp});
    return c;
  }
  function shadow(n){
    if(masks.has(n))return masks.get(n);
    const c=canvas(n),g=c.getContext('2d'),p=g.createImageData(n,n);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const x=(i+.5)*2/n-1,y=(j+.5)*2/n-1,d=x*x+y*y;if(d>=1)continue;
      const z=Math.sqrt(1-d),light=x*.90+z*.435;
      const a=Math.max(0,light),factor=.14+.85*Math.pow(a,.65)+.034*z;
      const k=(j*n+i)*4;
      p.data[k]=2;p.data[k+1]=6;p.data[k+2]=15;p.data[k+3]=255*clamp(1-factor)*clamp((1-Math.sqrt(d))*n*.5+.46);
    }
    g.putImageData(p,0,0);masks.set(n,c);return c;
  }
  function atmosphere(color){
    if(atmospheres.has(color))return atmospheres.get(color);
    const n=190,c=canvas(n),g=c.getContext('2d'),p=g.createImageData(n,n);
    const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const x=((i+.5)/n-.5)*2.16,y=((j+.5)/n-.5)*2.16,d=Math.hypot(x,y);
      if(d<.97||d>=1.08)continue;
      const edge=Math.max(0,d-1),sunlit=.10+.90*smooth(clamp(.50+.5*x/d));
      const k=(j*n+i)*4;
      p.data[k]=rgb[0];p.data[k+1]=rgb[1];p.data[k+2]=rgb[2];
      p.data[k+3]=139*sunlit*Math.exp(-edge*52)*clamp((1.08-d)/.024);
    }
    g.putImageData(p,0,0);atmospheres.set(color,c);return c;
  }
  const ringTilt=-.31,ringOpen=.315;
  function ringPlate(size,sun){
    const slice=((Math.round(sun/tau*64)%64)+64)%64;
    const id=size+':'+slice;if(rings.has(id))return rings.get(id);
    // Draw a tilted annulus in depth. The globe hides the far ring and also casts a shadow onto it.
    const n=Math.min(560,Math.ceil(size*2.28)),c=canvas(n),g=c.getContext('2d'),p=g.createImageData(n,n);
    const a=slice*tau/64,lx=.90*Math.cos(a),ly=.90*Math.sin(a),lz=.435;
    const ct=Math.cos(ringTilt),st=Math.sin(ringTilt),depth=Math.sqrt(1-ringOpen*ringOpen);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const x=((i+.5)/n-.5)*4.56,y=((j+.5)/n-.5)*4.56;
      const rx=x*ct+y*st,ry=(-x*st+y*ct)/ringOpen,r=Math.hypot(rx,ry);
      if(r<1.237||r>2.27)continue;
      const z=ry*depth,d=x*x+y*y;
      if(d<1&&z<Math.sqrt(1-d))continue;
      const narrow=.5+.5*Math.sin(r*311+Math.sin(r*87)*.7);
      const t=r<1.52?.28+.19*Math.sin((r-1.23)*9):r<1.95?.83+.15*Math.sin((r-1.53)*7):r<2.015?.12:r<2.237?.66:.41;
      const opacity=t*(.9+.1*narrow)*clamp(Math.min(r-1.237,2.27-r)*n*.5+.5);
      const along=-(x*lx+y*ly+z*lz);
      const fromAxis=d+z*z-along*along;
      const eclipse=along>0?mix(.27,1,clamp((fromAxis-.96)/.11)):1;
      const light=eclipse*(.875+.09*narrow+.055*Math.sin(r*64));
      const k=(j*n+i)*4;p.data[k]=227*light;p.data[k+1]=(206+(r>2?5:0))*light;p.data[k+2]=(176+(r>2?12:0))*light;p.data[k+3]=255*opacity;
    }
    g.putImageData(p,0,0);if(rings.size>=12)rings.delete(rings.keys().next().value);
    rings.set(id,c);return c;
  }
  function corona(tierSize){
    if(coronas.has(tierSize))return coronas.get(tierSize);
    const n=Math.min(530,Math.max(165,tierSize*2)),c=canvas(n),g=c.getContext('2d'),p=g.createImageData(n,n);
    const extent=2.9,rad=n/(extent*2);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const x=(i+.5-n/2)/rad,y=(j+.5-n/2)/rad,d=Math.hypot(x,y),h=Math.max(0,d-.99);
      if(d<.98||d>extent)continue;
      const a=Math.atan2(y,x),co=Math.cos(a),si=Math.sin(a);
      const angle=a+.16*Math.sin(2*a+.8)*h+.042*Math.sin(5*a-1)*h;
      const fine=noise(Math.cos(angle)*46+10,Math.sin(angle)*46)*.59+noise(Math.cos(angle)*22,Math.sin(angle)*22)*.41;
      const belt=.28+.72*(co*.95+si*.30)**6;
      const stream= (fine**1.85)*belt*Math.exp(-h*(2.5+2.6*(1-belt)));
      const alpha=(.84*Math.exp(-h*30)+.32*Math.exp(-h*6.7)+.47*stream+.085*Math.exp(-h*1.8))*clamp((extent-d)/.30);
      const k=(j*n+i)*4;
      p.data[k]=255;p.data[k+1]=mix(129,198,Math.exp(-h*4));p.data[k+2]=mix(48,106,Math.exp(-h*4));p.data[k+3]=clamp(alpha)*255;
    }
    g.putImageData(p,0,0);
    g.translate(n/2,n/2);g.scale(rad,rad);
    // Small, localized prominences curling above the photospheric limb.
    for(const [az,w,h] of [[-.48,.108,.14],[2.83,.12,.105],[1.79,.055,.061],[-2.11,.057,.063]]){
      g.save();g.rotate(az);g.lineCap='round';
      for(let j=0;j<5;j++){
        const off=j*.004;
        g.strokeStyle=j===2?'rgba(255,208,117,.9)':'rgba(255,116,55,.55)';
        g.lineWidth=j===2?.008:.011;
        g.beginPath();g.moveTo(.972,-w*.50+off);g.bezierCurveTo(1+h*1.25,-w*.97+off,1+h*.82,w*.96-off,.982,w*.92);g.stroke();
      }g.restore();
    }
    coronas.set(tierSize,c);return c;
  }
  function draw(ctx,key,x,y,r,sunAngle,timeSeconds){
    if(!ctx||!(r>0)||!Number.isFinite(r)||!Number.isFinite(x)||!Number.isFinite(y))return;
    if(key!=='sun'&&!Object.hasOwn(config,key))return;
    const n=tier(ctx,r),angle=Number.isFinite(sunAngle)?sunAngle:0,t=Number.isFinite(timeSeconds)?timeSeconds:0;
    ctx.save();ctx.translate(x,y);
    const anim=fx.on&&t>0;
    const phase=anim?t*fx.speed*(spin[key]||0):0,clock=anim?t*fx.speed:0;
    if(key==='sun'){
      ctx.save();ctx.globalAlpha*=.965+.035*Math.sin(t*.48);
      if(anim&&fx.coronaSpin){
        ctx.rotate(clock*.021);ctx.drawImage(corona(n),-2.9*r,-2.9*r,5.8*r,5.8*r);
        ctx.rotate(-clock*.052);ctx.globalAlpha*=.42;ctx.drawImage(corona(n),-2.9*r,-2.9*r,5.8*r,5.8*r);
      }else ctx.drawImage(corona(n),-2.9*r,-2.9*r,5.8*r,5.8*r);
      ctx.restore();
      ctx.drawImage(anim?surfaceAt(key,n,0,clock):surface(key,n),-r,-r,2*r,2*r);
    }else{
      const air=config[key].air;
      if(air){
        ctx.save();ctx.rotate(angle);ctx.drawImage(atmosphere(air),-r*1.08,-r*1.08,r*2.16,r*2.16);ctx.restore();
      }
      ctx.drawImage(anim?surfaceAt(key,n,phase,clock):surface(key,n),-r,-r,2*r,2*r);
      const maskRadius=r*(1+.83/n);
      ctx.save();ctx.rotate(angle);ctx.drawImage(shadow(n),-maskRadius,-maskRadius,2*maskRadius,2*maskRadius);
      if(air){
        ctx.lineWidth=Math.max(.35,r*.016);ctx.strokeStyle=air+'93';
        ctx.beginPath();ctx.arc(0,0,r*.993,-1.14,1.14);ctx.stroke();
      }
      ctx.restore();
      if(key==='saturn')ctx.drawImage(ringPlate(n,angle),-2.28*r,-2.28*r,4.56*r,4.56*r);
    }
    ctx.restore();
  }
  function drawCorona(ctx,x,y,r,t){
    ctx.save();ctx.globalAlpha*=.965+.035*Math.sin(t*.48);
    ctx.drawImage(corona(tier(ctx,r)),x-2.9*r,y-2.9*r,5.8*r,5.8*r);ctx.restore();
  }
  window.SolarBodies={draw,drawCorona,fx,config};
})();
