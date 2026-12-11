// Photographic and procedural plates for the solar-system chart. Public radii are in CSS pixels.
(() => {
  'use strict';
  const tau = Math.PI * 2;
  const config = {
    mercury: {color:[148,139,127], seed:9},
    venus:   {color:[238,207,149], seed:19, air:'#f4c68c'},
    earth:   {color:[70,140,185], seed:31, map:'earth', lon:.30, lat:.18, tilt:-.15, air:'#67b9ff',
      layers:{clouds:'earth-clouds',night:'earth-night',specular:'earth-specular'}},
    moon:    {color:[175,172,164], seed:43, map:'moon', lon:.02, lat:.03, tilt:.09},
    mars:    {color:[197,118,79], seed:67, map:'mars', lon:-.60, lat:.10, tilt:-.15, air:'#efac79',
      moonTilt:-.14, moonOpen:.48, moons:[
        {name:'火卫一', key:'phobos', orbit:1.72, size:.040, color:'#b9a38d', period:12, phase:.4},
        {name:'火卫二', key:'deimos', orbit:2.30, size:.031, color:'#a99a89', period:20, phase:2.1}
      ]},
    jupiter: {color:[202,163,131], seed:73, map:'jupiter', lon:-1.75, lat:.07, tilt:.08,
      ring:{inner:1.26, outer:1.54, open:.20, tilt:-.10, alpha:.10, color:'#b9aa92', bands:3},
      moonTilt:-.10, moonOpen:.40, moons:[
        {name:'伊奥', key:'io', orbit:1.55, size:.070, color:'#e7d27a', period:22, phase:.2},
        {name:'欧罗巴', key:'europa', orbit:1.95, size:.064, color:'#d8cbb2', period:34, phase:1.5},
        {name:'盖尼米德', key:'ganymede', orbit:2.40, size:.098, color:'#b7a58c', period:48, phase:3.1},
        {name:'卡利斯托', key:'callisto', orbit:2.92, size:.088, color:'#8e8276', period:68, phase:4.6}
      ]},
    saturn:  {color:[221,193,146], seed:83, map:'saturn', lon:.20, lat:.12, tilt:-.31,
      moonTilt:-.26, moonOpen:.42, moons:[
        {name:'恩克拉多斯', key:'enceladus', orbit:2.45, size:.043, color:'#e7ece8', period:18, phase:.8},
        {name:'瑞亚', key:'rhea', orbit:2.75, size:.058, color:'#cfc7b7', period:28, phase:2.0},
        {name:'泰坦', key:'titan', orbit:3.05, size:.092, color:'#d7a35c', period:42, phase:3.4},
        {name:'伊阿珀托斯', key:'iapetus', orbit:3.45, size:.050, color:'#a9a295', period:70, phase:5.1}
      ]},
    uranus:  {color:[167,218,219], seed:101, air:'#a8e3e8',
      ring:{inner:1.58, outer:2.02, open:.20, tilt:1.36, alpha:.20, color:'#a9dfe4', bands:4},
      moonTilt:1.36, moonOpen:.32, moons:[
        {name:'米兰达', key:'miranda', orbit:2.15, size:.034, color:'#c7d8d8', period:16, phase:.6},
        {name:'艾瑞尔', key:'ariel', orbit:2.45, size:.045, color:'#cdd9d7', period:24, phase:1.7},
        {name:'乌姆柏里厄尔', key:'umbriel', orbit:2.75, size:.045, color:'#aebdbd', period:32, phase:2.8},
        {name:'泰坦尼亚', key:'titania', orbit:3.05, size:.055, color:'#d1dcda', period:44, phase:4.0},
        {name:'奥伯龙', key:'oberon', orbit:3.35, size:.055, color:'#c4cecd', period:56, phase:5.3}
      ]},
    neptune: {color:[108,164,202], seed:113, air:'#85c6f1',
      ring:{inner:1.66, outer:1.98, open:.22, tilt:-.32, alpha:.11, color:'#8fc3e0', bands:3},
      moonTilt:-.30, moonOpen:.40, moons:[
        {name:'特里同', key:'triton', orbit:2.15, size:.072, color:'#d8ded8', period:26, phase:.5},
        {name:'普罗透斯', key:'proteus', orbit:2.55, size:.040, color:'#aeb7b3', period:38, phase:2.2},
        {name:'涅瑞伊得', key:'nereid', orbit:3.00, size:.030, color:'#9fa9a6', period:62, phase:4.1}
      ]},
    pluto:   {color:[178,147,128], seed:131, map:'pluto', air:'#91b2cf',
      moonTilt:-.18, moonOpen:.44, moons:[
        {name:'卡戎', key:'charon', orbit:2.15, size:.155, color:'#c2b8ab', period:42, phase:1.1}
      ]},
    // Moon surfaces reuse the same sphere renderer as the planets.
    phobos:{color:[150,136,120],seed:141,crater:true},
    deimos:{color:[132,120,106],seed:151,crater:true},
    io:{color:[226,205,120],seed:161,style:'spots'},
    europa:{color:[222,214,196],seed:171,style:'cracks'},
    ganymede:{color:[176,160,140],seed:181,crater:true},
    callisto:{color:[122,110,98],seed:191,crater:true},
    enceladus:{color:[232,238,236],seed:201,style:'ice',air:'#e9f7ff'},
    rhea:{color:[200,190,176],seed:211,crater:true},
    titan:{color:[214,160,88],seed:221,style:'haze',air:'#d8a35c'},
    iapetus:{color:[150,142,132],seed:231,crater:true},
    miranda:{color:[196,200,200],seed:241,style:'ice'},
    ariel:{color:[198,206,206],seed:251,crater:true},
    umbriel:{color:[146,156,158],seed:261,crater:true},
    titania:{color:[200,208,206],seed:271,crater:true},
    oberon:{color:[178,186,186],seed:281,crater:true},
    triton:{color:[214,222,218],seed:291,style:'ice',air:'#c6dde8'},
    proteus:{color:[160,168,166],seed:301,crater:true},
    nereid:{color:[150,158,156],seed:311,crater:true},
    charon:{color:[176,168,158],seed:321,crater:true}
  };
  config.sun={color:[254,211,114],seed:1};
  const artNames={sun:'太阳',mercury:'水星',venus:'金星',earth:'地球',moon:'月球',mars:'火星',jupiter:'木星',saturn:'土星',uranus:'天王星',neptune:'海王星',pluto:'冥王星'};
  for(const body of Object.values(config))for(const moon of body.moons||[])artNames[moon.key]=moon.name;
  const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>t*t*(3-2*t);
  const plates=new Map(), rings=new Map(), coronas=new Map(), atmospheres=new Map();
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
    return px<=42?48:px<=85?96:px<=152?168:px<=255?272:px<=416?900:px<=700?1280:2048;
  }
  const scriptSource=document.currentScript?.src||document.baseURI||'http://localhost/';
  const materials={mercury:'mercury',venus:'venus',mars:'mars-hd',jupiter:'jupiter-hd',saturn:'saturn-hd',uranus:'uranus',neptune:'neptune',pluto:'pluto'};
  for(const [key,map] of Object.entries(materials))Object.assign(config[key],{map,mapCredit:'Solar System Scope · CC BY 4.0 · NASA 衍生、增强与部分补绘'});
  config.earth.mapCredit='Solar System Scope · CC BY 4.0 · NASA Blue Marble 衍生拼接；云层、夜灯与海洋高光为独立图层';
  config.moon.mapCredit='NASA SVS / LROC · 4K Hapke 归一化全球彩色拼接图';
  config.pluto.mapCredit='NASA/JHUAPL/SwRI · New Horizons 全球图，Solar System Scope 2K 重组版本';
  const mapCache=new Map();
  function trimMaps(limit,key){while(mapCache.size>limit){const old=[...mapCache.keys()].find(k=>!['earth','moon',key].includes(k))||mapCache.keys().next().value;for(const field of ['pixels','livePixels','aiImage','inferredPixels','observationDisk','observationCredit','observationTitle','layerPixels','liveLayers','layerLoading','layerCanvases','cloudsBaked'])delete config[old][field];plates.delete(old);live.delete(old);mapCache.delete(old);}}
  function previewPixels(pixels,maxW){
    if(!pixels||pixels.width<=maxW)return pixels;
    const w=maxW,h=Math.max(1,Math.round(w*pixels.height/pixels.width));
    const src=canvas(pixels.width,pixels.height),sg=src.getContext('2d');sg.putImageData(pixels,0,0);
    const dst=canvas(w,h),dg=dst.getContext('2d',{willReadFrequently:true});dg.imageSmoothingEnabled=true;dg.drawImage(src,0,0,w,h);
    return dg.getImageData(0,0,w,h);
  }
  function bakeClouds(body,key){
    if(body.aiImage||body.cloudsBaked||!body.pixels||!body.layerCanvases?.clouds)return;
    const w=body.pixels.width,h=body.pixels.height,c=canvas(w,h),g=c.getContext('2d',{willReadFrequently:true});
    g.putImageData(body.pixels,0,0);
    g.globalCompositeOperation='lighter';g.globalAlpha=.78;
    g.drawImage(body.layerCanvases.clouds,0,0,w,h);
    body.pixels=g.getImageData(0,0,w,h);
    body.livePixels=previewPixels(body.pixels,1024);
    body.cloudsBaked=true;
    // Keep the independent cloud layer for a later switch to cloud-free AI albedo.
    plates.delete(key);live.delete(key);
  }
  function loadLayer(key,body,layer){
    const file=body.layers?.[layer];if(!file||(layer==='clouds'&&body.cloudsBaked))return;
    body.layerPixels||={};body.layerLoading||={};body.layerCanvases||={};
    if(body.layerPixels[layer]||body.layerLoading[layer])return;
    body.layerLoading[layer]=true;
    const source=new Image();source.decoding='async';
    source.onload=()=>{
      try {
        const maxW=(window.innerWidth||1200)<760?1024:2048;
        const w=Math.min(source.naturalWidth||source.width,maxW),h=Math.round(w*source.naturalHeight/source.naturalWidth),c=canvas(w,h),g=c.getContext('2d',{willReadFrequently:true});
        g.drawImage(source,0,0,w,h);body.layerPixels[layer]=g.getImageData(0,0,w,h);body.liveLayers||={};body.liveLayers[layer]=previewPixels(body.layerPixels[layer],512);if(layer==='clouds')body.layerCanvases[layer]=c;plates.delete(key);live.delete(key);
        if(layer==='clouds')bakeClouds(body,key);
      }catch{body.layerPixels[layer]=null;}
      body.layerLoading[layer]=false;window.CelestialUI?.invalidate?.();
    };
    source.onerror=()=>{body.layerLoading[layer]=false;body.layerPixels[layer]=null;window.CelestialUI?.invalidate?.();};
    source.src=new URL('assets/'+file+'-map.jpg',scriptSource).href;
  }
  function installMap(key,body,source,ai=false){
    const maxW=(window.innerWidth||1200)<760?2048:4096;
    const w=Math.min(source.naturalWidth,maxW),h=Math.round(w*source.naturalHeight/source.naturalWidth),c=canvas(w,h),g=c.getContext('2d',{willReadFrequently:true});
    g.drawImage(source,0,0,w,h);
    const pixels=g.getImageData(0,0,w,h),preview=previewPixels(pixels,1024);
    mapCache.delete(key);trimMaps(((window.innerWidth||1200)<760?4:6)-1,key);
    body.pixels=pixels;body.livePixels=preview;body.aiImage=ai?source:null;body.inferredPixels=ai?pixels:null;body.observationDisk=false;body.observationDiskError=false;body.observationCredit=null;body.observationTitle=null;body.cloudsBaked=false;body.loadError=false;
    mapCache.set(key,true);plates.delete(key);live.delete(key);bakeClouds(body,key);
  }
  function installObservedDisk(key,body,image,metadata){
    const maxW=(window.innerWidth||1200)<760?1024:2048,iw=image.naturalWidth||image.width,ih=image.naturalHeight||image.height;
    if(!iw||!ih)return false;
    const source=canvas(Math.min(iw,1024),Math.round(Math.min(iw,1024)*ih/iw)),sg=source.getContext('2d',{willReadFrequently:true});
    sg.drawImage(image,0,0,source.width,source.height);
    const sw=source.width,sh=source.height,src=sg.getImageData(0,0,sw,sh).data;let x0=sw,y0=sh,x1=-1,y1=-1;
    for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){const i=(y*sw+x)*4,l=src[i]*.2126+src[i+1]*.7152+src[i+2]*.0722;if(src[i+3]>12&&l>10){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}}
    const rawSide=Math.max(1,Math.max(x1>=x0?x1-x0+1:Math.min(sw,sh),y1>=y0?y1-y0+1:Math.min(sw,sh))*1.025),cx=x1>=x0?(x0+x1+1)/2:sw/2,cy=y1>=y0?(y0+y1+1)/2:sh/2;
    const disk=canvas(512),dg=disk.getContext('2d',{willReadFrequently:true});dg.drawImage(source,cx-rawSide/2,cy-rawSide/2,rawSide,rawSide,0,0,512,512);
    const diskData=dg.getImageData(0,0,512,512).data,sampleDisk=(u,v,k)=>{
      const x=clamp(u,0,1)*511,y=clamp(v,0,1)*511,x0=Math.floor(x),y0=Math.floor(y),x1=Math.min(511,x0+1),y1=Math.min(511,y0+1),dx=x-x0,dy=y-y0;
      const a=diskData[(y0*512+x0)*4+k],b=diskData[(y0*512+x1)*4+k],c=diskData[(y1*512+x0)*4+k],d=diskData[(y1*512+x1)*4+k];return mix(mix(a,b,dx),mix(c,d,dx),dy);
    };
    const base=body.inferredPixels||body.pixels,w=Math.min(base?.width||maxW,maxW),h=Math.max(1,Math.round(w/2)),baseCanvas=canvas(w,h),bg=baseCanvas.getContext('2d',{willReadFrequently:true});
    if(base){const original=canvas(base.width,base.height);original.getContext('2d').putImageData(base,0,0);bg.drawImage(original,0,0,w,h);}
    else {
      const initial=bg.createImageData(w,h);
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){const lat=(.5-j/h)*Math.PI,lon=(i/w-.5)*tau,nx=Math.cos(lat)*Math.sin(lon),ny=Math.sin(lat),nz=Math.cos(lat)*Math.cos(lon),rgb=generated(key,body,nx,ny,nz),p=(j*w+i)*4;initial.data[p]=rgb[0];initial.data[p+1]=rgb[1];initial.data[p+2]=rgb[2];initial.data[p+3]=255;}
      bg.putImageData(initial,0,0);
    }
    const output=bg.getImageData(0,0,w,h),pixels=output.data;
    for(let j=0;j<h;j++){
      const lat=(.5-j/h)*Math.PI,cl=Math.cos(lat),ny=Math.sin(lat);
      for(let i=0;i<w;i++){
        const lon=(i/w-.5)*tau,nx=cl*Math.sin(lon),nz=cl*Math.cos(lon),weight=smooth(clamp((nz+.12)/.34)),p=(j*w+i)*4;
        if(weight<=0)continue;
        const radius=Math.hypot(nx,ny),edge=.84,edgeScale=radius>edge?edge/radius:1;
        const u=clamp(.5+nx*edgeScale*.5,0,1),v=clamp(.5-ny*edgeScale*.5,0,1);
        for(let k=0;k<3;k++)pixels[p+k]=mix(pixels[p+k],sampleDisk(u,v,k),weight);
      }
    }
    const merged=bg.createImageData(w,h);merged.data.set(pixels);body.pixels=merged;body.livePixels=previewPixels(merged,1024);body.observationDisk=true;body.observationCredit=metadata?.credit||null;body.observationTitle=metadata?.title||null;
    mapCache.set(key,true);plates.delete(key);live.delete(key);return true;
  }
  let artService=null,unsubscribeArt=null;
  function loadMap(key,licensed=true){
    const body=config[key];if(!body||!licensed)return;
    const art=window.CelestialArt,revision=art?.revision?.()??0;
    if(art&&art!==artService){unsubscribeArt?.();artService=art;unsubscribeArt=art.onChange?.(()=>window.CelestialUI?.invalidate?.());}
    const name=art?.resolve?.(artNames[key]||key)||artNames[key]||key;
    // A measured global map is the canonical surface texture. AI surface art is
    // a fallback only for bodies without a calibrated observation map.
    const custom=body.map?null:(art?.texture?.(name,'surface')||null);
    // Compare the actual source, not the global revision: unrelated art must not
    // evict a resident globe. Failed pixel reads are retried only on a new revision.
    if(custom&&body.aiImage!==custom&&!(body.aiFailed===custom&&body.aiFailedRevision===revision)){
      try{installMap(key,body,custom,true);body.mapToken=(body.mapToken||0)+1;body.loading=false;}
      catch{body.aiFailed=custom;body.aiFailedRevision=revision;}
    }
    const observed=body.map?null:window.CelestialMedia?.get?.(name);
    if(observed?.kind==='observation'&&!body.observationDisk&&!body.observationDiskError){
      const image=window.CelestialMedia?.texture?.(name);
      if(image)try{installObservedDisk(key,body,image,observed);}catch{body.observationDiskError=true;}
    }
    if(body.aiImage&&body.aiImage!==custom&&!art?.get?.(name)){
      delete body.pixels;delete body.livePixels;delete body.aiImage;delete body.inferredPixels;delete body.observationDisk;delete body.observationDiskError;delete body.observationCredit;delete body.observationTitle;body.cloudsBaked=false;
      body.mapToken=(body.mapToken||0)+1;body.loading=false;body.loadError=false;
      mapCache.delete(key);plates.delete(key);live.delete(key);
    }
    for(const layer of Object.keys(body.layers||{}))loadLayer(key,body,layer);
    if(body.pixels||body.loading||body.loadError||!body.map||!licensed)return;
    body.loading=true;
    const token=body.mapToken=(body.mapToken||0)+1;
    const source=new Image();source.decoding='async';
    source.onload=()=>{
      if(body.mapToken!==token)return;
      try{installMap(key,body,source);}catch{body.loadError=true;}
      body.loading=false;window.CelestialUI?.invalidate?.();
    };
    source.onerror=()=>{if(body.mapToken!==token)return;body.loading=false;body.loadError=true;window.CelestialUI?.invalidate?.();};
    source.src=new URL('assets/'+body.map+'-map.jpg',scriptSource).href;
  }
  function mapInfo(key){const b=config[key],layers=Object.keys(b?.layers||{});const ready=layers.filter(layer=>!!b?.layerPixels?.[layer]||(layer==='clouds'&&!!b?.cloudsBaked));const observationCredit=b?.observationCredit?`观测圆面正面配准 · 背面为推断贴图；${b.observationCredit}`:null;return {ready:!!b?.pixels,loading:!!b?.loading,error:!!b?.loadError,width:b?.pixels?.width||0,height:b?.pixels?.height||0,credit:observationCredit||(b?.aiImage?'AI 生成球面贴图 · 艺术重建，非测绘影像'+(b.mapCredit?'；参考素材：'+b.mapCredit:'')+(key==='earth'?'；云层、夜灯与高光保留独立图层':''):b?.mapCredit||null),source:b?.observationDisk?'observation-constrained':b?.aiImage?'ai':b?.pixels?'licensed':null,cacheSize:mapCache.size,layers,layersReady:ready,cloudsBaked:!!b?.cloudsBaked,observationDisk:!!b?.observationDisk};}
  function projectUV(body,nx,ny,nz,phase=0,latitude=0){
    const tilt=body.tilt||0,ct=Math.cos(tilt),st=Math.sin(tilt);
    const east=nx*ct+ny*st,north=nx*st-ny*ct;
    const sn=Math.sin((body.lat||0)+latitude),cn=Math.cos((body.lat||0)+latitude);
    const lon=Math.atan2(east,nz*cn-north*sn)+(body.lon||0)+phase;
    const lat=Math.asin(clamp(north*cn+nz*sn,-1,1));
    return [((lon/tau+.5+1)%1),clamp(.5-lat/Math.PI,0,1)];
  }
  function samplePixelsAt(pixels,u,v){
    const x=u*pixels.width,y=clamp(v,0,1)*pixels.height;
    const x0=Math.floor(x),x1=(x0+1)%pixels.width,y0=Math.floor(y),y1=Math.min(y0+1,pixels.height-1);
    const dx=x-x0,dy=y-y0,data=pixels.data;
    const a=(y0*pixels.width+x0)*4,b=(y0*pixels.width+x1)*4,c=(y1*pixels.width+x0)*4,d=(y1*pixels.width+x1)*4;
    const r=mix(mix(data[a],data[b],dx),mix(data[c],data[d],dx),dy)|0;
    const g=mix(mix(data[a+1],data[b+1],dx),mix(data[c+1],data[d+1],dx),dy)|0;
    const bl=mix(mix(data[a+2],data[b+2],dx),mix(data[c+2],data[d+2],dx),dy)|0;
    return (r<<16)|(g<<8)|bl;
  }
  function sampleMapUV(key,body,uv,pixels=body.pixels){
    if(!pixels)return null;
    const packed=samplePixelsAt(pixels,uv[0],uv[1]);
    let r=(packed>>16)&255,g=(packed>>8)&255,bl=packed&255;
    if(body.aiImage)return [r,g,bl];
    if(key==='saturn'||key==='jupiter'){
      const luma=.29*r+.57*g+.14*bl,sat=key==='saturn'?.38:.72;
      r=mix(luma,r,sat)*1.09+9;g=mix(luma,g,sat)*1.05+8;bl=mix(luma,bl,sat)*1.03+10;
    }else if(key==='mars'){r=r*1.10+6;g*=.90;bl*=.81;}
    else if(key==='moon'){r=r*1.03+4;g=g*1.03+4;bl=bl*1.03+5;}
    return [r,g,bl];
  }
  function sampleMap(key,body,nx,ny,nz,phase=0,latitude=0){
    const uv=projectUV(body,nx,ny,nz,phase,latitude);return sampleMapUV(key,body,uv);
  }
  function sampleLayer(body,layer,nx,ny,nz,phase=0,latitude=0,live=false){
    const pixels=(live?body.liveLayers:body.layerPixels)?.[layer];if(!pixels)return null;
    const uv=projectUV(body,nx,ny,nz,phase,latitude);return samplePixelsAt(pixels,uv[0],uv[1]);
  }
  function sampleLayerUV(body,layer,uv,live=false){
    const pixels=(live?body.liveLayers:body.layerPixels)?.[layer];return pixels?samplePixelsAt(pixels,uv[0],uv[1]):null;
  }
  function maxChannel(packed){return Math.max((packed>>16)&255,(packed>>8)&255,packed&255);}
  function shadeSurface(key, body, rgb, x, y, z, time = 0, phase = 0, latitude = 0, tx = x, ty = y, tz = z, uv = null, live = false) {
    const rocky = !['earth', 'venus', 'jupiter', 'saturn', 'uranus', 'neptune'].includes(key);
    const gas = ['jupiter', 'saturn', 'uranus', 'neptune'].includes(key);
    const xx = x + .31 * z, yy = y - .22 * z;
    // Relief is procedural where no height map exists. It is deliberately subtle on
    // gas giants and stronger on airless rock, so every body gains shading without
    // pretending that an invented normal map is measured topography.
    const relief = rocky ? .30 : key === 'earth' ? .18 : .08;
    const bx = noise(xx * 39 + 11, yy * 43 - 7) - .5;
    const by = noise(xx * 47 - 5, yy * 37 + 13) - .5;
    let nx = x + bx * relief * (1 - .35 * z), ny = y + by * relief * (1 - .35 * z), nz = z;
    const nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl; ny /= nl; nz /= nl;
    let r = rgb[0], g = rgb[1], bl = rgb[2];
    if (key === 'earth' && !body.cloudsBaked) {
      const cloudRGB = uv ? sampleLayerUV(body, 'clouds', uv, live) : sampleLayer(body, 'clouds', tx, ty, tz, phase, latitude, live);
      let cloud;
      if (cloudRGB != null) cloud = clamp(maxChannel(cloudRGB) / 255 * 1.16, 0, 1);
      else {
        const c1 = noise(xx * 7.2 + phase * 2.7 + time * .010, yy * 11.4 - time * .006);
        const c2 = noise(xx * 19.5 - time * .018 + phase * 1.6, yy * 23.2 + time * .011);
        cloud = smooth(clamp((c1 * .62 + c2 * .38 - .54) * 4.8, 0, 1));
      }
      if (cloud > .01) { r = mix(r, 238, cloud * .78); g = mix(g, 243, cloud * .78); bl = mix(bl, 249, cloud * .78); }
    } else if (key === 'venus') {
      const veil = smooth(clamp((noise(xx * 5.6 + phase * 2, yy * 9.5 - time * .008) - .40) * 3.2, 0, 1));
      r = mix(r, 246, veil * .26); g = mix(g, 224, veil * .22); bl = mix(bl, 178, veil * .16);
    }
    const lx = .72, ly = -.27, lz = .64;
    const diffuse = Math.max(0, nx * lx + ny * ly + nz * lz);
    const ambient = .035 + .045 * z;
    const term = ambient + Math.pow(diffuse, .82) * 1.08;
    const limb = .69 + .31 * Math.pow(Math.max(0, z), .42);
    const lit = term * limb;
    r *= lit; g *= lit; bl *= lit;
    let spec = key === 'earth'
      ? (bl > r + 8 && bl > g - 2 ? .62 : bl > 150 ? .24 : .04)
      : gas ? .20 : rocky ? .025 : .34;
    if (key === 'earth') {
      const specMask = spec > .03 ? (uv ? sampleLayerUV(body, 'specular', uv, live) : sampleLayer(body, 'specular', tx, ty, tz, phase, latitude, live)) : null;
      if (specMask != null) spec *= clamp(maxChannel(specMask) / 255 * 1.35, 0, 1);
    }
    if (spec > .03) {
      const hx = lx, hy = ly, hz = lz + 1, hl = Math.hypot(hx, hy, hz);
      const highlight = Math.pow(Math.max(0, (nx * hx + ny * hy + nz * hz) / hl), 28) * spec * 255;
      r += highlight; g += highlight; bl += highlight;
    }
    if (key === 'earth' && diffuse < .18) {
      const night = uv ? sampleLayerUV(body, 'night', uv, live) : sampleLayer(body, 'night', tx, ty, tz, phase, latitude, live);
      if (night != null) {
        const lights = clamp(maxChannel(night) / 255, 0, 1);
        const dark = clamp((.18 - diffuse) * 5.4, 0, 1);
        r += lights * dark * 255 * .92;
        g += lights * dark * 255 * .68;
        bl += lights * dark * 255 * .34;
      }
    }
    return [r, g, bl];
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
    }else if(body.style==='spots'){
      const spots=clamp((noise(xx*9+seed,yy*9+seed)-.58)*9);
      base=[mix(base[0],92,spots*.7),mix(base[1],58,spots*.7),mix(base[2],34,spots*.7)];
      k=.82+.30*broad+.16*mid+.10*detail;
    }else if(body.style==='cracks'){
      const crack=clamp(1-Math.abs(noise(xx*7+seed,yy*7)-.5)*26+1-Math.abs(noise(xx*19-seed,yy*17+seed)-.5)*34,0,1);
      base=[mix(base[0],176,crack*.78),mix(base[1],158,crack*.78),mix(base[2],136,crack*.78)];
      k=.84+.18*broad+.10*mid+.08*detail;
    }else if(body.style==='ice'){
      const fracture=clamp(1-Math.abs(noise(xx*11+seed,yy*13-seed)-.5)*24,0,1);
      const mottle=noise(xx*5-seed,yy*6+seed);
      base=[mix(base[0],174,fracture*.34),mix(base[1],204,fracture*.42),mix(base[2],214,fracture*.46)];
      k=.86+.12*mottle+.07*mid+.05*detail;
    }else if(body.style==='haze'){
      const bands=.5+.5*Math.sin(y*13+seed+noise(xx*4+seed,yy*5)*2.6);
      const hood=clamp((Math.abs(y)-.55)*2.8,0,1);
      base=[mix(base[0],232,hood*.34),mix(base[1],194,hood*.26),mix(base[2],126,hood*.20)];
      k=.86+.10*bands+.05*broad+.03*detail;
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
    if(config.sun.pixels){
      const rgb=sampleMap('sun',config.sun,x,y,z,time*.034);
      const limb=.77+.23*Math.pow(z,.4);
      return rgb.map(channel=>channel*limb);
    }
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
      let rgb,uv=null;
      if(key==='sun')rgb=photosphere(x,y,z);
      else if(body.pixels){uv=projectUV(body,x,y,z);rgb=sampleMapUV(key,body,uv);}
      else rgb=generated(key,body,x,y,z);
      if(key!=='sun')rgb=shadeSurface(key,body,rgb,x,y,z,0,0,0,x,y,z,uv);
      data[offset]=rgb[0];data[offset+1]=rgb[1];data[offset+2]=rgb[2];data[offset+3]=255*clamp((1-Math.sqrt(d))*n*.5+.46);
    }
    g.putImageData(pixels,0,0);
    if((key==='mercury'||key==='moon'||body?.crater)&&!body?.pixels)craters(g,n,body.seed);
    levels.set(n,c);return c;
  }
  // Sidereal rotation periods in hours; negative means retrograde. The display speed
  // keeps the real ordering (Jupiter fast, Venus slow) but compresses the range with a
  // 0.6 power so every world shows perceptible rotation. Earth turns once per 18 s.
  const spinPeriod={mercury:1407.6,venus:-5832.5,earth:23.934,moon:655.7,mars:24.62,jupiter:9.925,saturn:10.66,uranus:-17.24,neptune:16.11,pluto:-153.3};
  function spinRate(key){
    const period=spinPeriod[key];
    if(!period)return .034;
    const sign=period<0?-1:1;
    const relative=Math.pow(23.934/Math.abs(period),.6);
    return sign*Math.max(.3,relative)*tau/18;
  }
  function spinPhase(key,t){return fx.on&&t>0?t*fx.speed*spinRate(key):0;}
  const live=new Map();
  const fx={on:true,speed:1,cap:168,hz:30,coronaSpin:true};
  function surfaceAt(key,n,phase,time,cap=fx.cap,latitude=0){
    const size=Math.min(n,cap),body=config[key];
    phase=Math.round(phase*512)/512;latitude=Math.round(latitude*512)/512;
    const stamp=fx.hz>0?Math.floor(time*fx.hz):0;
    const slot=live.get(key);
    if(slot&&slot.size===size&&slot.stamp===stamp&&slot.phase===phase&&slot.latitude===latitude)return slot.canvas;
    const c=slot&&slot.size===size?slot.canvas:canvas(size);
    const g=c.getContext('2d'),pixels=g.createImageData(size,size),data=pixels.data;
    const cs=Math.cos(phase),sn=Math.sin(phase),lc=Math.cos(latitude),ls=Math.sin(latitude);
    for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const x=(i+.5)*2/size-1,y=(j+.5)*2/size-1,d=x*x+y*y;
      if(d>=1)continue;
      const z=Math.sqrt(1-d),offset=(j*size+i)*4;
      let rgb,uv=null,wx=x,wy=y,wz=z;
      if(key==='sun')rgb=photosphere(x,y,z,time);
      else {
        const ry=y*lc+z*ls,rz=-y*ls+z*lc;
        wx=x*cs+rz*sn;wy=ry;wz=-x*sn+rz*cs;
        if(body.pixels){uv=projectUV(body,x,y,z,phase,latitude);rgb=sampleMapUV(key,body,uv,body.livePixels||body.pixels);}
        else rgb=generated(key,body,wx,wy,wz);
        rgb=shadeSurface(key,body,rgb,wx,wy,wz,time,phase,latitude,x,y,z,uv,true);
      }
      data[offset]=rgb[0];data[offset+1]=rgb[1];data[offset+2]=rgb[2];data[offset+3]=255*clamp((1-Math.sqrt(d))*size*.5+.46);
    }
    g.putImageData(pixels,0,0);
    if((key==='mercury'||key==='moon'||body?.crater)&&!body?.pixels){
      g.save();g.translate(size/2,size/2);g.rotate(-phase);g.translate(-size/2,-size/2);craters(g,size,body.seed);g.restore();
    }
    if(!live.has(key)&&live.size>=6)live.delete(live.keys().next().value);
    live.delete(key);live.set(key,{canvas:c,size,stamp,phase,latitude});
    return c;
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
  function faintRing(ctx,r,spec){
    if(!spec||!(r>2))return;
    ctx.save();ctx.rotate(spec.tilt||-.1);
    ctx.globalAlpha=spec.alpha??.12;
    ctx.strokeStyle=spec.color||'#b8c8d0';
    const bands=Math.max(1,spec.bands||3);
    for(let i=0;i<bands;i++){
      const t=bands===1?0:i/(bands-1);
      const rr=r*(spec.inner+(spec.outer-spec.inner)*t);
      ctx.lineWidth=Math.max(.35,r*.0055);
      ctx.beginPath();ctx.ellipse(0,0,rr,rr*(spec.open||.24),0,0,tau);ctx.stroke();
    }
    ctx.restore();
  }
  function drawMoons(ctx,key,x,y,r,sunAngle,timeSeconds,options){
    const body=config[key],list=options.moonList||body?.moons;
    if(!list?.length)return;
    if(!(r>3.5)&&!options.forceMoons)return;
    const tilt=body.moonTilt??-.2,open=options.moonOpen??body.moonOpen??.4;
    const ct=Math.cos(tilt),st=Math.sin(tilt);
    const showOrbits=options.orbits??(r>120);
    const showLabels=options.labels??(r>130);
    const moonScale=options.moonScale??1;
    const orbitR=options.orbitScale??r;
    ctx.save();
    if(showOrbits){
      ctx.strokeStyle='rgba(170,202,212,.13)';ctx.lineWidth=Math.max(.35,r*.004);
      ctx.save();ctx.translate(x,y);ctx.rotate(tilt);
      for(const moon of list){const orbit=orbitR*moon.orbit;ctx.beginPath();ctx.ellipse(0,0,orbit,orbit*open,0,0,tau);ctx.stroke();}
      ctx.restore();
    }
    for(const moon of list){
      const phase=(moon.phase||0)+(timeSeconds||0)/Math.max(4,moon.period||30)*tau;
      const ox=Math.cos(phase)*orbitR*moon.orbit,oy=Math.sin(phase)*orbitR*moon.orbit*open;
      const mx=x+ox*ct-oy*st,my=y+ox*st+oy*ct;
      const mr=Math.max(1.8*moonScale,r*moon.size*moonScale);
      if(moon.key&&Object.hasOwn(config,moon.key)){
        draw(ctx,moon.key,mx,my,mr,sunAngle,timeSeconds,{moons:false,hd:options.hd});
      }else{
        const g=ctx.createRadialGradient(mx-mr*.35,my-mr*.35,mr*.08,mx,my,mr*1.15);
        g.addColorStop(0,'#fff8ea');g.addColorStop(.30,moon.color||'#c9c2b5');g.addColorStop(.72,moon.color||'#9b9488');g.addColorStop(1,'#151a22');
        ctx.fillStyle=g;ctx.beginPath();ctx.arc(mx,my,mr,0,tau);ctx.fill();
      }
      options.onMoon?.({...moon,x:mx,y:my,r:mr});
      if(showLabels){
        const font='12px system-ui';
        ctx.font=font;ctx.textAlign='left';ctx.textBaseline='middle';
        ctx.lineWidth=3;ctx.strokeStyle='#07111de8';ctx.strokeText(moon.name,mx+mr+3,my-2);
        ctx.fillStyle='rgba(210,228,233,.9)';ctx.fillText(moon.name,mx+mr+3,my-2);
      }
    }
    ctx.restore();
  }
  function draw(ctx,key,x,y,r,sunAngle,timeSeconds,options={}){
    if(!ctx||!(r>0)||!Number.isFinite(r)||!Number.isFinite(x)||!Number.isFinite(y))return;
    if(key!=='sun'&&!Object.hasOwn(config,key))return;
    const icon=!options.hd&&r<=64?window.CelestialArt?.texture?.(artNames[key]||key,'thumbnail'):null;
    loadMap(key,options.hd||r>64);
    trimMaps(window.innerWidth<760?4:6,key);
    if(config[key]?.pixels&&(options.hd||r>32)){mapCache.delete(key);mapCache.set(key,true);}
    const n=tier(ctx,r),angle=Number.isFinite(sunAngle)?sunAngle:0,t=Number.isFinite(timeSeconds)?timeSeconds:0;
    ctx.save();ctx.translate(x,y);
    const anim=fx.on&&t>0;
    const orient=Number.isFinite(options.rotation)||Number.isFinite(options.latitude);
    const phase=(options.rotation||0)+(anim?spinPhase(key,t):0),clock=anim?t*fx.speed:0;
    if(key==='sun'){
      ctx.save();ctx.globalAlpha*=.965+.035*Math.sin(t*.48);
      if(anim&&fx.coronaSpin){
        ctx.rotate(clock*.021);ctx.drawImage(corona(n),-2.9*r,-2.9*r,5.8*r,5.8*r);
        ctx.rotate(-clock*.052);ctx.globalAlpha*=.42;ctx.drawImage(corona(n),-2.9*r,-2.9*r,5.8*r,5.8*r);
      }else ctx.drawImage(corona(n),-2.9*r,-2.9*r,5.8*r,5.8*r);
      ctx.restore();
      if(icon)ctx.drawImage(icon,-r*4/3,-r*4/3,r*8/3,r*8/3);
      else ctx.drawImage(anim?surfaceAt(key,n,0,clock):surface(key,n),-r,-r,2*r,2*r);
    }else{
      const air=config[key].air;
      if(air){
        ctx.save();ctx.rotate(angle);ctx.drawImage(atmosphere(air),-r*1.08,-r*1.08,r*2.16,r*2.16);ctx.restore();
      }
      const mobile=window.innerWidth<760;
      const hdCap=mobile?(r>260?512:r>170?384:r>110?256:192):(r>800?1024:r>560?768:r>300?512:r>200?384:256);
      if(icon)ctx.drawImage(icon,-r*4/3,-r*4/3,r*8/3,r*8/3);
      else ctx.drawImage(anim||orient?surfaceAt(key,n,phase,clock,options.hd?hdCap:fx.cap,options.latitude||0):surface(key,n),-r,-r,2*r,2*r);
      ctx.save();ctx.rotate(angle);
      if(air){
        ctx.lineWidth=Math.max(.35,r*.016);ctx.strokeStyle=air+'93';
        ctx.beginPath();ctx.arc(0,0,r*.993,-1.14,1.14);ctx.stroke();
      }
      ctx.restore();
      if(key==='saturn'&&options.ring!==false)ctx.drawImage(ringPlate(n,angle),-2.28*r,-2.28*r,4.56*r,4.56*r);
      else if(config[key]?.ring&&options.ring!==false)faintRing(ctx,r,config[key].ring);
    }
    if(options.moons!==false)drawMoons(ctx,key,0,0,r,angle,clock,options);
    ctx.restore();
    if(options.features===true){
      const marks=drawFeatures(ctx,key,x,y,r,t,options);
      if(marks.length)options.onFeature?.(marks);
    }
  }
  function drawCorona(ctx,x,y,r,t){
    ctx.save();ctx.globalAlpha*=.965+.035*Math.sin(t*.48);
    ctx.drawImage(corona(tier(ctx,r)),x-2.9*r,y-2.9*r,5.8*r,5.8*r);ctx.restore();
  }
  const names={太阳:'sun',水星:'mercury',金星:'venus',地球:'earth',月球:'moon',火星:'mars',木星:'jupiter',土星:'saturn',天王星:'uranus',海王星:'neptune',冥王星:'pluto'};
  const physical={moon:[1737.4,384400],phobos:[11.1,9376],deimos:[6.2,23463],io:[1821.6,421700],europa:[1560.8,671100],ganymede:[2634.1,1070400],callisto:[2410.3,1882700],enceladus:[252.1,237948],rhea:[763.8,527108],titan:[2574.7,1221870],iapetus:[734.5,3560820],miranda:[235.8,129900],ariel:[578.9,190900],umbriel:[584.7,266000],titania:[788.9,436300],oberon:[761.4,583500],triton:[1353.4,354759],proteus:[210,117647],nereid:[170,5513400],charon:[606,19596]};
  config.earth.moons=[{name:'月球',key:'moon',orbit:2.4,size:1737.4/6371,period:60,phase:1.1}];
  const parentRadius={mercury:2440,venus:6052,earth:6371,mars:3390,jupiter:69911,saturn:58232,uranus:25362,neptune:24622,pluto:1188};
  function system(key){
    const list=config[key]?.moons||[];
    return list.map(m=>{
      const p=physical[m.key], orbit=p?p[1]/parentRadius[key]:m.orbit;
      return {...m,orbit,distanceKm:p?p[1]:null,radiusKm:p?p[0]:null,far:orbit>65};
    });
  }
  const features={
    earth:[{name:'珠穆朗玛峰',lon:86.9,lat:28,note:'8,849 m'},{name:'大堡礁',lon:147.7,lat:-18.3,note:'南北约 2,300 km'}],
    moon:[{name:'静海',lon:31.4,lat:8.5,note:'阿波罗 11 号着陆区'},{name:'第谷坑',lon:-11.4,lat:-43.3,note:'直径约 85 km'}],
    mars:[{name:'奥林匹斯山',lon:226.2,lat:18.7,note:'高约 21.9 km'},{name:'水手谷',lon:301,lat:-14,note:'长约 4,000 km'}],
    jupiter:[{name:'大红斑',u:.37,v:.622,note:'约 16,000 km 宽'}],
    saturn:[{name:'北极六边形',lon:0,lat:78,note:'边长约 14,500 km'}],
    pluto:[{name:'斯普特尼克平原',lon:180,lat:20,note:'氮冰平原'}]
  };
  function featureUV(f){
    if(Number.isFinite(f.u)&&Number.isFinite(f.v))return [f.u,f.v];
    return [((f.lon+180)/360+1)%1,(90-f.lat)/180];
  }
  function drawFeatures(ctx,key,x,y,r,t,options){
    const list=features[key];
    if(!list?.length||r<32||options.features===false||config[key]?.aiImage)return [];
    const body=config[key],phase=(options.rotation||0)+spinPhase(key,t),latitude=options.latitude||0;
    const latT=(body.lat||0)+latitude,cn=Math.cos(latT),sn=Math.sin(latT);
    const ct=Math.cos(body.tilt||0),st=Math.sin(body.tilt||0);
    const out=[];
    for(let i=0;i<list.length;i++){
      const f=list[i],[u,v]=featureUV(f);
      const L=(u-.5)*tau-(body.lon||0)-phase,B=(.5-v)*Math.PI;
      const sinB=Math.sin(B),cosB=Math.cos(B);
      const q=cosB*Math.cos(L),east=cosB*Math.sin(L);
      const nz=q*cn+sinB*sn;
      if(nz<=.08)continue;
      const north=sinB*cn-q*sn,nx=east*ct+north*st,ny=east*st-north*ct;
      const mx=x+nx*r,my=y-ny*r;
      const size=Math.max(3,r*.028);
      ctx.save();ctx.lineWidth=Math.max(2.2,r*.012);ctx.strokeStyle='rgba(4,10,18,.82)';
      ctx.beginPath();ctx.arc(mx,my,size,0,tau);ctx.stroke();
      ctx.lineWidth=Math.max(1,r*.006);ctx.strokeStyle='rgba(255,211,155,.98)';
      ctx.beginPath();ctx.arc(mx,my,size,0,tau);ctx.stroke();
      ctx.fillStyle='rgba(255,211,155,.96)';ctx.beginPath();ctx.arc(mx,my,Math.max(1,size*.28),0,tau);ctx.fill();
      ctx.font='600 '+Math.max(9,Math.min(12,r*.042))+'px system-ui';ctx.textAlign='left';ctx.textBaseline='middle';
      ctx.lineWidth=3;ctx.strokeStyle='rgba(4,10,18,.82)';ctx.strokeText(String(i+1),mx+size+3,my);
      ctx.fillStyle='#ffe0b8';ctx.fillText(String(i+1),mx+size+3,my);ctx.restore();
      out.push({key,index:i,name:f.name,note:f.note,x:mx,y:my,r:size+2});
    }
    return out;
  }
  function featureCenter(key,index,t){
    const f=features[key]?.[index],body=config[key];
    if(!f||!body)return null;
    const [u,v]=featureUV(f);
    return {rotation:(u-.5)*tau-(body.lon||0)-spinPhase(key,t),latitude:(.5-v)*Math.PI-(body.lat||0),name:f.name,note:f.note};
  }
  function keyFor(name){const canonical=window.CelestialArt?.resolve?.(name)||name;return names[canonical]||Object.keys(artNames).find(key=>artNames[key]===canonical);}
  function children(key){return (config[key]?.moons||[]).map(m=>({name:m.name,kind:'moon',solarKey:m.key,radiusKm:physical[m.key]?.[0]||null,orbitKm:physical[m.key]?.[1]||null,fact:`${m.name}是行星的天然卫星；平均轨道半径约 ${physical[m.key]?.[1]?.toLocaleString('zh-CN')||'未知'} km。轨道按真实距离，动画速度在画面中压缩。`,sources:[{label:'NASA 太阳系观测资料',url:'https://science.nasa.gov/solar-system/'}]}));}
  window.SolarBodies={draw,drawCorona,fx,config,keyFor,children,mapInfo,system,features,featureCenter,spinPhase,period:key=>spinPeriod[key]};
  loadMap('earth');loadMap('moon');
})();
