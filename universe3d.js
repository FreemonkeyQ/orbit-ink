// Perspective rasterizer for bodies, rings, gas clouds and spacecraft. Coordinates
// supplied by the chart are relative to the camera target, in focus-plane pixels.
(() => {
  'use strict';
  const TAU=Math.PI*2, geometries=new Map(),images={},failed=new WeakSet();
  const smoothstep=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
  const textures=['earth-clouds-baked.jpg','moon-map.jpg',null,'mars-hd-map.jpg','venus-map.jpg','mercury-map.jpg',null,null,null,'jupiter-hd-map.jpg','saturn-hd-map.jpg','uranus-map.jpg','neptune-map.jpg','pluto-map.jpg'];
  for(const [i,file] of textures.entries()){
    if(file){const im=new Image();im.onload=()=>images[i]=im;im.src='assets/'+file;}
  }
  const originalNames=['地球','月球',null,'火星','金星','水星',null,null,null,'木星','土星','天王星','海王星','冥王星'];
  let catalogRoute=null,catalogNames=new Map();
  function artName(o){
    const route=window.Cosmos?.route;
    if(route!==catalogRoute){catalogRoute=route;catalogNames=new Map((route||[]).map(body=>[body.artId,body.name]));}
    const name=o.artKey||o.name||catalogNames.get(o.id)||originalNames[o.id]||(o.id===28?'太阳':null);
    return name?(window.CelestialArt?.resolve?.(name,o.parent?.name||o.parent)||name):null;
  }
  function generatedImage(o,role){const name=artName(o);return name?window.CelestialArt?.texture?.(name,role)||null:null;}
  function surfaceImage(o){
    if(o.kind===0){
      if(images[o.id])return images[o.id];
      const observed=observationSurfaceImage(o);
      return observed||generatedImage(o,'surface')||null;
    }
    // Stars use a continuous procedural photosphere. A face-on photo pinned to
    // the sphere drags its black sky and its own dark centre onto the silhouette
    // at grazing angles, so the flat image stays in the dossier instead.
    return null;
  }
  const projectedImages=new WeakMap();
  function observationSurfaceImage(o){
    const name=artName(o),media=window.CelestialMedia?.get?.(name);
    return media?.kind==='observation'?projectedSphereImage(window.CelestialMedia?.texture?.(name),generatedImage(o,'surface')):null;
  }
  function projectedSphereImage(source,backSource=null){
    if(!source)return null;
    let variants=projectedImages.get(source);if(!variants){variants=new Map();projectedImages.set(source,variants);}
    const cacheKey=backSource||null;if(variants.has(cacheKey))return variants.get(cacheKey);
    const width=source.naturalWidth||source.width,height=source.naturalHeight||source.height;
    if(!width||!height)return null;
    const scale=Math.min(1,1200/Math.max(width,height)),w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale));
    const input=document.createElement('canvas');input.width=w;input.height=h;
    const read=input.getContext('2d',{willReadFrequently:true});read.drawImage(source,0,0,w,h);
    let pixels;
    try{pixels=read.getImageData(0,0,w,h).data;}catch{return source;}
    let x0=w,y0=h,x1=-1,y1=-1;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,l=pixels[i]*.2126+pixels[i+1]*.7152+pixels[i+2]*.0722;if(pixels[i+3]>12&&l>10){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}}
    const side=Math.max(1,Math.ceil(Math.max(x1>=x0?x1-x0+1:Math.min(w,h),y1>=y0?y1-y0+1:Math.min(w,h))*1.025));
    const cx=x1>=x0?(x0+x1+1)/2:w/2,cy=y1>=y0?(y0+y1+1)/2:h/2;
    const square=document.createElement('canvas');square.width=square.height=512;
    const squareCtx=square.getContext('2d',{willReadFrequently:true});
    squareCtx.drawImage(input,cx-side/2,cy-side/2,side,side,0,0,512,512);
    const sourcePixels=squareCtx.getImageData(0,0,512,512).data,sourceAt=(x,y,k)=>{
      const px=Math.max(0,Math.min(511,x*511)),py=Math.max(0,Math.min(511,y*511)),x0=Math.floor(px),y0=Math.floor(py),x1=Math.min(511,x0+1),y1=Math.min(511,y0+1),fx=px-x0,fy=py-y0;
      const a=sourcePixels[(y0*512+x0)*4+k],b=sourcePixels[(y0*512+x1)*4+k],c=sourcePixels[(y1*512+x0)*4+k],d=sourcePixels[(y1*512+x1)*4+k];
      return (a+(b-a)*fx)*(1-fy)+(c+(d-c)*fx)*fy;
    };
    // The source is composed with its own light fading into pure black sky.
    // Measure where that light ends so the sphere samples the last bright ring
    // instead of the background, then extend the ring outward over the limb.
    const bins=64,ringSum=new Float64Array(bins),ringCount=new Float64Array(bins);
    for(let y=0;y<512;y+=4)for(let x=0;x<512;x+=4){
      const dx=(x+.5-256)/256,dy=(y+.5-256)/256,r=Math.hypot(dx,dy);if(r>=1)continue;
      const b=Math.min(bins-1,Math.floor(r*bins)),i=(y*512+x)*4;
      ringSum[b]+=sourcePixels[i]*.2126+sourcePixels[i+1]*.7152+sourcePixels[i+2]*.0722;ringCount[b]++;
    }
    const ringMean=Array.from(ringSum,(v,i)=>ringCount[i]?v/ringCount[i]:0);
    const core=Math.max(8,[...ringMean.slice(0,10)].sort((a,b)=>a-b)[5]||0),threshold=core*.42;
    let discR=.86;
    for(let b=0;b<bins;b++)if(ringMean[b]>=threshold)discR=Math.min(.98,(b+1)/bins);
    discR=Math.max(.5,discR);
    const limbStart=Math.min(.55,discR*.62);
    // One side of a composed image is often darker than the other. The limb must
    // read as the star's own photosphere all the way round, so collect the bright
    // ring tone and let the outermost band resolve toward it.
    let lr=0,lg=0,lb=0,lw=0;
    for(let y=0;y<512;y+=2)for(let x=0;x<512;x+=2){
      const dx=(x+.5-256)/256,dy=(y+.5-256)/256;if(Math.abs(Math.hypot(dx,dy)-limbStart)>.035)continue;
      const i=(y*512+x)*4,l=sourcePixels[i]*.2126+sourcePixels[i+1]*.7152+sourcePixels[i+2]*.0722,w=l*l+1;
      lr+=sourcePixels[i]*w;lg+=sourcePixels[i+1]*w;lb+=sourcePixels[i+2]*w;lw+=w;
    }
    const limbTone=lw?[lr/lw,lg/lw,lb/lw]:null;
    // Convert the face-on image into an equirectangular sphere map. The visible
    // hemisphere reproduces the image; the far hemisphere is a mirrored inference.
    const mw=1024,mh=512,map=document.createElement('canvas');map.width=mw;map.height=mh;
    const mapCtx=map.getContext('2d',{willReadFrequently:true}),out=mapCtx.createImageData(mw,mh),data=out.data;
    let backPixels=null;
    if(backSource){const base=document.createElement('canvas');base.width=mw;base.height=mh;base.getContext('2d').drawImage(backSource,0,0,mw,mh);try{backPixels=base.getContext('2d',{willReadFrequently:true}).getImageData(0,0,mw,mh).data;}catch{backPixels=null;}}
    for(let y=0;y<mh;y++){
      const latitude=(.5-y/(mh-1))*Math.PI,cosLat=Math.cos(latitude),qy=Math.sin(latitude);
      for(let x=0;x<mw;x++){
        // globe() stores longitude zero on +X; the face-on camera is at +Z.
        const longitude=x/mw*Math.PI*2,qx=Math.cos(longitude)*cosLat,qz=Math.sin(longitude)*cosLat,index=(y*mw+x)*4;
        const photoWeight=backPixels?smoothstep((qz+.12)/.34):1;
        const radius=Math.hypot(qx,qy),limb=smoothstep((radius-limbStart)/Math.max(.001,1-limbStart));
        const sampleR=radius>.0001?Math.min(radius,discR):0,sampleScale=radius>.0001?sampleR/radius:1;
        const ringScale=radius>.0001?limbStart/radius:1;
        const px=.5+qx*sampleScale*.5,py=.5-qy*sampleScale*.5,rx=.5+qx*ringScale*.5,ry=.5-qy*ringScale*.5;
        const tone=smoothstep((radius-.45)/.55),edge=[0,0,0];
        for(let channel=0;channel<3;channel++){
          const front=sourceAt(px,py,channel),ring=sourceAt(rx,ry,channel);
          const rim=limbTone?ring+(limbTone[channel]-ring)*tone:ring;
          edge[channel]=front+(rim-front)*limb;
        }
        // The composed image carries its own fade to black; keep the photosphere
        // continuous by lifting only the regions far below the star's core light.
        const floor=core*.80,edgeLum=edge[0]*.2126+edge[1]*.7152+edge[2]*.0722;
        if(limbTone&&edgeLum<floor){
          const w=.90*smoothstep((floor-edgeLum)/Math.max(1,floor*.55));
          for(let channel=0;channel<3;channel++)edge[channel]+=(limbTone[channel]-edge[channel])*w;
        }
        for(let channel=0;channel<3;channel++){
          const back=backPixels?backPixels[index+channel]:edge[channel];
          data[index+channel]=back+(edge[channel]-back)*photoWeight;
        }
        data[index+3]=255;
      }
    }
    mapCtx.putImageData(out,0,0);variants.set(cacheKey,map);return map;
  }
  function starColor(record){
    if(record.color)return tint(record.color);
    const spectral=String(record.spectral||record.spectralType||'').trim().toUpperCase();
    return tint(({O:'#9bbcff',B:'#b4ceff',A:'#dce7ff',F:'#fff0d4',G:'#ffe0a3',K:'#ffbd80',M:'#ff8c66'})[spectral[0]]||'#ffe0a3');
  }
  const unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n);};
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const tint=hex=>[16,8,0].map(n=>((parseInt(hex.slice(1),16)>>n)&255)/255);
  const map3=(m,p)=>[dot(m[0],p),dot(m[1],p),dot(m[2],p)];
  const matrix=(m)=>new Float32Array([m[0][0],m[1][0],m[2][0],m[0][1],m[1][1],m[2][1],m[0][2],m[1][2],m[2][2]]);
  const empty=()=>({positions:[],colors:[],normals:[],uvs:[]});
  function vertex(g,p,color,normal,uv=[-1,-1]){
    g.positions.push(...p);g.colors.push(...color);g.normals.push(...normal);g.uvs.push(...uv);
  }
  function triangle(g,a,b,c,color){
    const n=unit(cross(b.map((v,i)=>v-a[i]),c.map((v,i)=>v-a[i])));
    for(const p of [a,b,c])vertex(g,p,color,n);
  }
  function globe(){
    const g=empty(),lon=128,lat=64;
    function uv(i,j){const u=i/lon,v=j/lat,phi=u*TAU,theta=(v-.5)*Math.PI;
      const p=[Math.cos(theta)*Math.cos(phi),Math.sin(theta),Math.cos(theta)*Math.sin(phi)];
      vertex(g,p,[1,1,1],p,[u,v]);}
    for(let j=0;j<lat;j++)for(let i=0;i<lon;i++){
      uv(i,j);uv(i,j+1);uv(i+1,j+1);uv(i,j);uv(i+1,j+1);uv(i+1,j);
    }return g;
  }
  function random(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
  function rings(){
    const g=empty(),segments=110;
    for(let k=0;k<23;k++){
      if(k===16 || k===17)continue;
      const a=1.27+k*.045,b=a+.047,color=[.90,.83,.65].map(v=>v*(.78+.17*Math.sin(k*4)));
      const at=(r,t)=>[Math.cos(t)*r,Math.sin(t)*r*.27,Math.sin(t)*r*.96];
      for(let i=0;i<segments;i++){const t=i/segments*TAU,u=(i+1)/segments*TAU;
        triangle(g,at(a,t),at(b,t),at(b,u),color);triangle(g,at(a,t),at(b,u),at(a,u),color);}
    }return g;
  }
  function formation(id,color,kind,shape){
    const r=random(31217+id),g=empty(),rgb=tint(color);
    const rock=kind==='belt',comet=kind==='comet',nebula=kind==='nebula',region=kind==='region';
    const quasar=kind==='quasar',blackhole=kind==='blackhole',cluster=kind==='cluster';
    const count=rock?210:comet?600:nebula?2400:region?900:quasar?900:blackhole?1800:cluster?4600:4600;
    g.points=!rock;
    for(let i=0;i<count;i++){
      const a=r()*TAU,d=Math.pow(r(),.67),spin=d*5.5+(i%2)*Math.PI+(r()-.5)*.72;
      let p;
      if(rock)p=[Math.cos(a)*d,(r()-.5)*.48,Math.sin(a)*d*.63];
      else if(comet)p=[.43-d*1.6,(r()-.5)*d*.34+Math.sin(d*3)*.065,(r()-.5)*d*.29];
      else if(nebula){
        if(shape==='pillars'){
          const col=Math.floor(r()*3)-1,y=-.62+r()*1.18,taper=.055+.16*(1-(y+.62)/1.18);
          p=[col*.32+(r()-.5)*taper,y,(r()-.5)*.18];
        }else p=[Math.cos(a)*d,(Math.sin(a*2)*d+r()*.30)*.55,(r()-.5)*d];
      }else if(region){
        const rr=Math.pow(r(),.55)*.9,az=r()*TAU,el=Math.acos(r()*2-1);
        p=[Math.cos(az)*Math.sin(el)*rr,Math.sin(az)*Math.sin(el)*rr*.55,Math.cos(el)*rr*.85];
      }else if(quasar){
        if(r()<.45){const dd=Math.pow(r(),2)*.12;p=[(r()*2-1)*dd,(r()*2-1)*dd,(r()*2-1)*dd];}
        else{const side=r()<.5?-1:1,along=r()*.9,spread=(r()-.5)*.06;p=[spread,side*along,spread];}
      }else if(blackhole){
        const rr=.28+Math.pow(r(),.7)*.72;p=[Math.cos(a)*rr,(r()-.5)*.05,Math.sin(a)*rr];
      }else if(cluster){
        p=[Math.cos(spin)*d,Math.sin(spin)*d*.39+(r()-.5)*.035,Math.sin(spin)*d*.86];
        const k=r()<.50?0:1+Math.floor(r()*16),az=k*2.399,rr=Math.sqrt(k/17)*.92,scale=k===0?.48:.07+.046*(k%3);
        const spheroid=k%3===1;
        if(spheroid||r()<.29){
          const rr2=r()**1.85*scale,az2=r()*TAU,el=Math.acos(r()*2-1);
          p=[Math.cos(az2)*Math.sin(el)*rr2,Math.sin(az2)*Math.sin(el)*rr2*.63,Math.cos(el)*rr2*.85];
        }else{const angle=k*1.23,px=p[0],py=p[1];p=[Math.cos(angle)*px-Math.sin(angle)*py,Math.sin(angle)*px+Math.cos(angle)*py,p[2]].map(v=>v*scale);}
        p[0]+=Math.cos(az)*rr;p[1]+=Math.sin(az)*rr*.67;p[2]+=Math.sin(az*3)*rr*.51;
      }else{
        p=[Math.cos(spin)*d,Math.sin(spin)*d*.39+(r()-.5)*.035,Math.sin(spin)*d*.86];
      }
      const sz=(.004+r()**4*.071),light=.57+r()*.49;
      const col=rgb.map((v,k)=>Math.min(1,v*light+(i%8===0?(k===2?.14:.10):0)));
      if(!rock){vertex(g,p,col,[0,0,1],[sz,1-d]);continue;}
      const pts=[[sz,0,0],[-sz,0,0],[0,sz*.64,0],[0,-sz*.68,0],[0,0,sz*.82],[0,0,-sz*.94]].map(v=>v.map((n,k)=>n+p[k]));
      for(const [a,b,c] of [[0,2,4],[2,1,4],[1,3,4],[3,0,4],[0,5,2],[2,5,1],[1,5,3],[3,5,0]])triangle(g,pts[a],pts[b],pts[c],col);
    }return g;
  }
  function prism(g,cx,cy,cz,hx,hy,hz,color){
    const v=[[-hx,-hy,-hz],[hx,-hy,-hz],[hx,hy,-hz],[-hx,hy,-hz],[-hx,-hy,hz],[hx,-hy,hz],[hx,hy,hz],[-hx,hy,hz]].map(([x,y,z])=>[cx+x,cy+y,cz+z]);
    const faces=[[0,1,2],[0,2,3],[4,6,5],[4,7,6],[0,4,5],[0,5,1],[1,5,6],[1,6,2],[2,6,7],[2,7,3],[3,7,4],[3,4,0]];
    for(const [a,b,c] of faces)triangle(g,v[a],v[c],v[b],color);
  }
  const materials={gold:[.83,.63,.25],pale:[.87,.89,.86],panel:[.07,.19,.39],frame:[.43,.48,.52],dark:[.12,.14,.16]};
  // Closed axial solids: both end caps and every side have actual triangles.
  function cylinder(g,a,b,r,color,segments=24,endRadius=r){
    const axis=unit(b.map((v,i)=>v-a[i])),u=unit(cross(axis,Math.abs(axis[1])<.9?[0,1,0]:[1,0,0])),v=cross(axis,u);
    const at=(p,r,t)=>p.map((x,k)=>x+r*(u[k]*Math.cos(t)+v[k]*Math.sin(t)));
    for(let i=0;i<segments;i++){
      const t=i/segments*TAU,t1=(i+1)/segments*TAU,A=at(a,r,t),B=at(a,r,t1),C=at(b,endRadius,t),D=at(b,endRadius,t1);
      triangle(g,A,B,D,color);triangle(g,A,D,C,color);
      triangle(g,a,B,A,color);triangle(g,b,C,D,color);
    }
  }
  const boom=(g,a,b,r=.018)=>cylinder(g,a,b,r,materials.frame,10);
  function dish(g,center,r,depth){
    // A paraboloid SHELL, not a disk: concave face, offset convex back and rim.
    const rings=10,segments=48,thickness=r*.045;
    const at=(j,i,back=false)=>{const q=j/rings,t=i/segments*TAU;return [center[0]+r*q*Math.cos(t),center[1]+r*q*Math.sin(t),center[2]+depth*q*q-(back?thickness:0)];};
    for(let j=0;j<rings;j++)for(let i=0;i<segments;i++)for(const back of [false,true]){
      const a=at(j,i,back),b=at(j+1,i,back),c=at(j+1,i+1,back),d=at(j,i+1,back),col=back?materials.frame:materials.pale;
      if(back){triangle(g,a,c,b,col);if(j)triangle(g,a,d,c,col);}
      else{triangle(g,a,b,c,col);if(j)triangle(g,a,c,d,col);}
    }
    for(let i=0;i<segments;i++){
      const a=at(rings,i),b=at(rings,i+1),c=at(rings,i+1,true),d=at(rings,i,true);
      triangle(g,a,c,b,materials.pale);triangle(g,a,d,c,materials.pale);
    }
    const feed=[center[0],center[1],center[2]+depth+r*.42];
    cylinder(g,feed,feed.map((v,i)=>v+(i===2?r*.12:0)),r*.055,materials.pale,12);
    for(let i=0;i<3;i++)boom(g,at(rings,i*segments/3),feed,r*.012);
  }
  function solarWing(g,start,length,width,angle=0,sections=4){
    const wing=empty();
    // Metal frame, blue cells on the front and a distinct structural back.
    prism(wing,start+length/2,0,0,length/2,width/2,.025,materials.frame);
    for(let i=0;i<sections;i++)prism(wing,start+length*(i+.5)/sections,0,.028,length/sections*.475,width*.46,.008,materials.panel);
    for(let i=0;i<wing.positions.length;i+=3){
      const x=wing.positions[i],y=wing.positions[i+1];wing.positions[i]=x*Math.cos(angle)-y*Math.sin(angle);wing.positions[i+1]=x*Math.sin(angle)+y*Math.cos(angle);
      const nx=wing.normals[i],ny=wing.normals[i+1];wing.normals[i]=nx*Math.cos(angle)-ny*Math.sin(angle);wing.normals[i+1]=nx*Math.sin(angle)+ny*Math.cos(angle);
    }
    for(const key of ['positions','normals','colors','uvs'])g[key].push(...wing[key]);
    g.hardware.solarWings++;
  }
  function rtg(g,a,b,r=.11){
    cylinder(g,a,b,r,materials.dark,20);g.hardware.rtgs++;
    for(let i=1;i<=7;i++){
      const p=a.map((v,k)=>v+(b[k]-v)*i/8),q=p.map((v,k)=>v+(b[k]-a[k])*.025);
      cylinder(g,p,q,r*1.27,materials.frame,20);
    }
  }
  function probeFamily(name){
    const n=String(name).toLowerCase();
    for(const [family,re] of [['juno',/juno|朱诺/],['parker',/parker|帕克/],['bepi',/bepi|贝皮/],['change',/chang|嫦娥/],['tianwen',/tianwen|天问/],['hayabusa',/hayabusa|隼鸟/],['rosetta',/rosetta|罗塞塔/],['cassini',/cassini|卡西尼/],['newhorizons',/new\s*horizons|新视野/],['voyager',/voyager|旅行者/],['pioneer',/pioneer|先驱者|先锋/]])if(re.test(n))return family;
    return 'generic';
  }
  function probeMesh(name){
    const family=probeFamily(name);
    return geo('probe/'+family,()=>{
      const g=empty(),{gold,pale,frame}=materials;
      g.hardware={family,solarWings:0,rtgs:0};
      const bus=(x,y,z,hx,hy,hz)=>prism(g,x,y,z,hx,hy,hz,gold);
      if(family==='juno'){
        cylinder(g,[0,0,-.18],[0,0,.18],.28,gold,6);
        for(let i=0;i<3;i++)solarWing(g,.30,1.55,.37,i*TAU/3,4);
        dish(g,[0,0,.22],.24,.075);
      }else if(family==='parker'){
        bus(0,0,-.12,.20,.20,.30);
        cylinder(g,[0,0,.22],[0,0,.34],.43,pale,64);
        solarWing(g,.24,.48,.22,0,2);solarWing(g,.24,.48,.22,Math.PI,2);
        for(const x of [-.16,.16])boom(g,[x,0,-.4],[x,-.45,-.72],.014);
      }else if(family==='bepi'){
        bus(0,0,-.30,.27,.23,.26);bus(0,0,.16,.22,.20,.18);
        cylinder(g,[0,0,.36],[0,0,.60],.25,frame,8);
        solarWing(g,.32,1.65,.40,0,5);solarWing(g,.32,1.65,.40,Math.PI,5);
        dish(g,[.14,0,.64],.20,.065);
      }else if(['change','tianwen','hayabusa','rosetta','generic'].includes(family)){
        bus(0,0,0,.25,.23,.24);
        const length=family==='rosetta'?1.85:family==='tianwen'?1.12:.90,width=family==='rosetta'?.70:.38;
        solarWing(g,.30,length,width,0,family==='rosetta'?5:3);solarWing(g,.30,length,width,Math.PI,family==='rosetta'?5:3);
        dish(g,[0,.03,.28],family==='tianwen'?.32:.23,.10);
        if(family==='change'){
          // Return capsule atop the orbiter and sampling hardware below it.
          cylinder(g,[0,-.09,.47],[0,-.09,.66],.16,pale,32,.09);
          boom(g,[.16,-.16,-.24],[.30,-.38,-.56],.022);
          cylinder(g,[.30,-.38,-.56],[.30,-.38,-.67],.05,frame,12);
        }
        if(family==='hayabusa')cylinder(g,[0,0,-.24],[0,0,-.63],.06,frame,16,.10);
        if(family==='rosetta'){
          bus(.12,-.35,-.04,.10,.09,.09);g.hardware.lander='Philae';
          for(let i=0;i<3;i++){const a=i*TAU/3;boom(g,[.12,-.35,-.12],[.12+.22*Math.cos(a),-.35+.22*Math.sin(a),-.25],.012);}
        }
      }else if(family==='cassini'){
        cylinder(g,[0,0,-.68],[0,0,.30],.24,gold,12);
        bus(0,0,-.53,.28,.24,.18);dish(g,[0,0,.35],.49,.15);
        for(let i=0;i<3;i++){const a=i*TAU/3,x=.36*Math.cos(a),y=.36*Math.sin(a);boom(g,[0,0,-.40],[x,y,-.50]);rtg(g,[x,y,-.60],[x,y,-.25],.085);}
        cylinder(g,[0,-.29,-.02],[0,-.45,-.02],.22,pale,32,.17);g.hardware.lander='Huygens';
        boom(g,[.18,0,-.50],[.78,0,-.88],.017);
      }else if(family==='newhorizons'){
        // The compact triangular bus is a closed triangular prism.
        const a=[[-.38,-.25],[.38,-.25],[.25,.34]],lo=a.map(p=>[...p,-.18]),hi=a.map(p=>[...p,.18]);
        triangle(g,...hi,gold);triangle(g,lo[0],lo[2],lo[1],gold);
        for(let i=0;i<3;i++){const j=(i+1)%3;triangle(g,lo[i],lo[j],hi[j],gold);triangle(g,lo[i],hi[j],hi[i],gold);}
        dish(g,[0,0,.22],.43,.13);boom(g,[-.30,0,-.06],[-.58,0,-.06]);rtg(g,[-.65,-.23,-.06],[-.65,.23,-.06],.12);
      }else if(family==='voyager'){
        cylinder(g,[0,0,-.31],[0,0,-.09],.28,gold,10);dish(g,[0,0,0],.60,.19);
        boom(g,[-.20,0,-.23],[-1.05,0,-.32],.025);
        for(let i=0;i<3;i++)rtg(g,[-.91-i*.20,0,-.32],[-1.08-i*.20,0,-.32],.10);
        boom(g,[.22,0,-.24],[1.05,.22,-.30],.018);bus(1.05,.22,-.30,.13,.10,.10);
        boom(g,[.12,.16,-.20],[.25,1.72,-.55],.011);
        for(const sign of [-1,1])boom(g,[0,0,-.20],[sign*.90,-1.12,-.24],.008);
      }else if(family==='pioneer'){
        cylinder(g,[0,0,-.34],[0,0,-.10],.26,gold,6);dish(g,[0,0,0],.55,.17);
        for(const sign of [-1,1]){
          boom(g,[sign*.20,0,-.27],[sign*.97,0,-.36],.022);
          for(const y of [-.14,.14])rtg(g,[sign*.97,y,-.48],[sign*.97,y,-.24],.08);
        }
        boom(g,[0,.17,-.24],[.10,1.35,-.45],.012);
      }
      // Keep each factual model centered and inside a unit bounding sphere.
      const box=geometryBounds(g),mid=box.min.map((v,k)=>(v+box.max[k])/2);
      let radius=0;
      for(let i=0;i<g.positions.length;i+=3)radius=Math.max(radius,Math.hypot(...g.positions.slice(i,i+3).map((v,k)=>v-mid[k])));
      for(let i=0;i<g.positions.length;i++)g.positions[i]=(g.positions[i]-mid[i%3])/radius;
      return g;
    });
  }
  function geometryBounds(g){
    const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
    for(let i=0;i<g.positions.length;i++){const k=i%3;min[k]=Math.min(min[k],g.positions[i]);max[k]=Math.max(max[k],g.positions[i]);}
    return {min,max,extent:max.map((v,k)=>v-min[k])};
  }
  function meshInfo(name){const g=probeMesh(name);return {triangles:g.positions.length/9,...geometryBounds(g),...g.hardware};}
  function kindOf(id){
    if(id===28||(id>=17&&id<=18))return 'star';
    if(id===19)return 'nebula';
    if(id===15||id===24)return 'region';
    if([2,14,16].includes(id))return 'belt';
    if(id===8)return 'comet';
    if(id>=20&&id<=23)return 'galaxy';
    if(id>=25&&id<=27)return 'cluster';
    return 'planet';
  }
  const vert=`attribute vec3 pos,col,norm;attribute vec2 uv;
  uniform vec3 center;uniform mat3 basis;uniform float radius,focal,dpr,kind;
  uniform vec2 viewport,origin;varying vec3 vcolor,vn,vlocal,vcam;varying vec2 vt;
  void main(){vec3 cam=center+basis*pos*radius;float z=focal-cam.z;
    float near=max(.04,focal*.001),far=focal*1.e6;
    gl_Position=vec4(2.*focal*cam.x/viewport.x+(origin.x/viewport.x*2.-1.)*z,
      -2.*focal*cam.y/viewport.y+(1.-origin.y/viewport.y*2.)*z,
      (far+near)/(far-near)*z-2.*far*near/(far-near),z);
    gl_PointSize=clamp((.8+uv.x*radius*.13)*dpr*focal/max(z,1.),1.,12.*dpr);
    vcolor=col;vn=basis*norm;vlocal=pos;vt=uv;vcam=cam;
  }`;
  const frag=`precision mediump float;uniform vec3 base;uniform float texMode,kind,worldId,alpha;uniform sampler2D atlas;
  varying vec3 vcolor,vn,vlocal,vcam;varying vec2 vt;
  float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*4375.5453);}
  float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1)),f.x),f.y),f.z);}
  void main(){if(kind>2.5){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(vcolor*(1.15-d*.55),exp(-d*d*3.)*.36*alpha);return;}
    vec3 n=normalize(vn);float l=dot(n,normalize(vec3(-.60,-.59,.66)));
    float diffuse=.125+.91*max(l,0.);vec3 color=base*vcolor;
    if(worldId==28. && kind<.5){
      if(texMode>.5){gl_FragColor=vec4(texture2D(atlas,vt).rgb*(.77+.23*pow(abs(n.z),.4)),alpha);return;}
      float granules=noise(vlocal*100.)*.49+noise(vlocal*34.)*.37+noise(vlocal*9.)*.14;
      float exposure=.77+.23*pow(abs(n.z),.4);
      gl_FragColor=vec4(mix(vec3(1.,.43,.12),vec3(1.,.86,.48),granules)*exposure,alpha);return;
    }
    if(texMode>.5 && vt.x>=0.){vec4 t=texture2D(atlas,vt);color=mix(color,t.rgb,t.a);}
    else if(kind<.5){float n1=noise(vlocal*4.+worldId),n2=noise(vlocal*13.+n1*3.),n3=noise(vlocal*47.+n2*3.);
      if(worldId==9.||worldId==10.||worldId==11.||worldId==12.||worldId==4.){
       float y=vlocal.y+n2*.027+n1*.045,b=.5+.5*sin(48.*y+.5*sin(y*127.));float factor=worldId==9.?.39:worldId==11.?.07:.18;
       color*=1.+factor*(b*2.-1.)+.12*n2;
       if(worldId==9.){float spot=length((vt-vec2(.69,.42))*vec2(16.,32.));color=mix(vec3(.80,.37,.21)*(1.+.10*cos(spot*26.)),color,smoothstep(.64,1.,spot));}
      }else color*=.58+.55*n1+.19*n2+.13*n3;
    }
    if(kind>1.5){float limb=.62+.38*pow(abs(n.z),.42);
      float g1=noise(vlocal*17.+worldId*2.7),g2=noise(vlocal*61.-worldId*1.9),g3=noise(vlocal*6.+worldId*4.3);
      float granules=.84+.10*g1+.05*g2+.04*g3;
      vec3 tone=mix(color*vec3(.97,1.,1.02),color*vec3(1.03,.99,.94),g1);
      gl_FragColor=vec4(tone*granules*limb,alpha);return;}
    if(kind>.5)diffuse=.46+.56*abs(l);
    color*=pow(diffuse,.78);
    if(worldId==0.)color+=vec3(.08,.35,.77)*pow(1.-abs(n.z),3.8)*(.30+.70*max(0.,l));
    gl_FragColor=vec4(color,alpha);
  }`;
  const contexts=new WeakMap();
  function init(canvas){
    const element=document.createElement('canvas'),gl=element.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false,preserveDrawingBuffer:true});
    if(!gl)return {element:null,gl:null};
    function shader(type,source){const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;}
    const prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,vert));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,frag));gl.linkProgram(prog);
    if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);const u={},a={};
    for(const key of ['center','basis','radius','focal','dpr','kind','viewport','origin','base','texMode','worldId','alpha','atlas'])u[key]=gl.getUniformLocation(prog,key);
    for(const key of ['pos','norm','uv','col'])a[key]=gl.getAttribLocation(prog,key);
    const white=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,white);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
    gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
    const resources={element,gl,u,a,buffers:new Map(),maps:new Map(),art:new Map(),white};
    element.addEventListener('webglcontextlost',e=>{e.preventDefault();resources.gl=null;});
    element.addEventListener('webglcontextrestored',()=>contexts.delete(canvas));return resources;
  }
  function geo(key,make){
    if(!geometries.has(key))geometries.set(key,make());return geometries.get(key);
  }
  const sphere=()=>geo('sphere',globe);
  function shipMesh(ship){
    const custom=window.OrbitCraft3D?.mesh(ship);
    if(custom?.positions?.length)return custom;
    return geo('shuttle',()=>{const g=empty(),nose=[1,0,0],aft=[-.75,0,0],top=[-.25,.13,.22],wing=[-.87,-.57,0],far=[-.87,.57,0];
      for(const [a,b,c,col] of [[nose,wing,top,[.94,.91,.84]],[nose,top,far,[.77,.86,.89]],[top,wing,aft,[.97,.41,.08]],[top,aft,far,[.8,.4,.15]]])triangle(g,a,b,c,col);
      return g;});
  }
  function objects(items,s){
    const list=[];
    for(const o of items){
      if(o.ship){list.push({...o,g:shipMesh(o.ship),kind:1,id:-1,color:[1,1,1],art:o.ship.artUrl});continue;}
      const kind=o.kind||kindOf(o.id),shape=o.shape||'',rgb=tint(o.color||'#a5b0b5');
      if(kind==='blackhole'){
        list.push({...o,g:sphere(),kind:0,color:[.015,.017,.025]});
        list.push({...o,g:geo('formation'+o.id,()=>formation(o.id,o.color,kind,shape)),kind:3,color:[1,1,1]});
      }else if(kind==='probe'){
        list.push({...o,g:probeMesh(o.name||artName(o)),kind:1,color:[1,1,1]});
      }else if(['nebula','galaxy','cluster','quasar','region','belt','comet'].includes(kind)){
        list.push({...o,g:geo('formation'+o.id,()=>formation(o.id,o.color,kind,shape)),kind:kind==='belt'?1:3,color:[1,1,1]});
      }else{
        const emissive=(kind==='star'||kind==='neutronstar')&&o.id!==28;
        list.push({...o,g:sphere(),kind:emissive?2:0,color:emissive?starColor(o):(o.id===0||o.id===1)?[1,1,1]:rgb});
        if(o.id===10)list.push({...o,g:geo('ring',rings),kind:1,color:[1,1,1]});
      }
    }return list;
  }
  function createBuffers(r,g){
    if(r.buffers.has(g))return r.buffers.get(g);
    const gl=r.gl,b={count:g.positions.length/3};
    let normals=g.normals;
    if(!normals?.length){normals=[];for(let i=0;i<g.positions.length;i+=9){
      const v=Array.from(g.positions.slice(i,i+9));
      const n=unit(cross(v.slice(3,6).map((a,k)=>a-v[k]),v.slice(6).map((a,k)=>a-v[k])));normals.push(...n,...n,...n);
    }}
    for(const [key,values] of [['pos',g.positions],['norm',normals],['col',g.colors],['uv',g.uvs]]){
      if(!values?.length)continue;
      const handle=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,handle);gl.bufferData(gl.ARRAY_BUFFER,values instanceof Float32Array?values:new Float32Array(values),gl.STATIC_DRAW);b[key]=handle;
    }
    r.buffers.set(g,b);return b;
  }
  function gpuTexture(r,im){
    if(!im||failed.has(im))return null;
    if(r.maps.has(im)){const tex=r.maps.get(im);r.maps.delete(im);r.maps.set(im,tex);return tex;}
    const gl=r.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);}catch{failed.add(im);gl.deleteTexture(t);return null;}
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
    for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
    while(r.maps.size>=24){const oldest=r.maps.keys().next().value;gl.deleteTexture(r.maps.get(oldest));r.maps.delete(oldest);}
    r.maps.set(im,t);return t;
  }
  function artImage(r,url){
    if(!url)return null;
    if(!r.art.has(url)){while(r.art.size>=24)r.art.delete(r.art.keys().next().value);const im=new Image();im.src=url;r.art.set(url,im);}
    const im=r.art.get(url);return im.complete&&im.naturalWidth?im:null;
  }
  function drawGPU(c,s,r,list){
    const gl=r.gl,u=r.u,a=r.a,element=r.element,dpr=Math.min(2,Math.max(1,window.devicePixelRatio||1));
    const w=Math.round(s.w*dpr),h=Math.round(s.h*dpr);
    if(element.width!==w||element.height!==h){element.width=w;element.height=h;}
    gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(u.focal,s.focal);gl.uniform1f(u.dpr,dpr);gl.uniform2f(u.viewport,s.w,s.h);gl.uniform2f(u.origin,s.ox,s.oy);
    // Share one depth attachment across surfaces, rings, flight meshes and nebula particles.
    const active=new Set();
    list.sort((o,p)=>(o.kind>=3)-(p.kind>=3)||(o.kind>=3?o.p[2]-p.p[2]:0));
    for(const o of list){
      const b=createBuffers(r,o.g);active.add(o.g);
      for(const [key,len] of [['pos',3],['col',3],['norm',3],['uv',2]]){
        if(b[key]){gl.bindBuffer(gl.ARRAY_BUFFER,b[key]);gl.enableVertexAttribArray(a[key]);gl.vertexAttribPointer(a[key],len,gl.FLOAT,false,0,0);}
        else{gl.disableVertexAttribArray(a[key]);if(key==='uv')gl.vertexAttrib2f(a[key],-1,-1);else gl.vertexAttrib3f(a[key],1,1,1);}
      }
      const im=o.art?artImage(r,o.art):surfaceImage(o);
      const tex=gpuTexture(r,im)||(o.kind===0?gpuTexture(r,images[o.id]):null);
      gl.bindTexture(gl.TEXTURE_2D,tex||r.white);gl.uniform1f(u.texMode,tex?1:0);gl.uniform1i(u.atlas,0);
      gl.uniformMatrix3fv(u.basis,false,matrix(o.m));gl.uniform3fv(u.center,o.p);gl.uniform1f(u.radius,o.r);
      gl.uniform1f(u.kind,o.kind);gl.uniform1f(u.worldId,o.id);gl.uniform1f(u.alpha,o.alpha??1);gl.uniform3fv(u.base,tex&&(o.kind===0||o.kind===2)?[1,1,1]:o.color);
      if(o.kind>=3){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.depthMask(false);}
      else {gl.disable(gl.BLEND);gl.depthMask(true);}
      gl.drawArrays(o.kind===3?gl.POINTS:gl.TRIANGLES,0,b.count);
    }
    gl.depthMask(true);gl.disable(gl.BLEND);
    // A room may replace designs many times during one session. Release old GPU buffers.
    if(r.buffers.size>active.size+40){for(const [g,b] of r.buffers)if(!active.has(g)){for(const k of ['pos','norm','col','uv'])if(b[k])gl.deleteBuffer(b[k]);r.buffers.delete(g);}}
    c.drawImage(element,0,0,s.w,s.h);
  }
  const sampled=new Map(),sphereCache=new Map(),imageIds=new WeakMap();
  let nextImageId=1;
  function imageId(image){if(!image)return 0;if(!imageIds.has(image))imageIds.set(image,nextImageId++);return imageIds.get(image);}
  function imageSamples(im){
    if(!im)return null;if(sampled.has(im)){const data=sampled.get(im);sampled.delete(im);sampled.set(im,data);return data;}
    const iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height,tile=document.createElement('canvas');tile.width=Math.min(1400,iw);tile.height=Math.round(tile.width*ih/iw);
    const ctx=tile.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0,tile.width,tile.height);
    let data=null;try{data=ctx.getImageData(0,0,tile.width,tile.height);}catch{/* file: images may only be drawn, not read */}
    while(sampled.size>=8)sampled.delete(sampled.keys().next().value);
    sampled.set(im,data);return data;
  }
  // For a file: origin that forbids pixel reads, project each texture triangle
  // directly in Canvas. The source still wraps through 360 degrees of longitude.
  function imageSphere(ctx,im,o,size){
    const nx=44,ny=26,r=size*.50;
    function sample(i,j){const u=i/nx,v=j/ny,lat=(v-.5)*Math.PI,lon=u*TAU;
      const p=map3(o.m,[Math.cos(lon)*Math.cos(lat),Math.sin(lat),Math.sin(lon)*Math.cos(lat)]);
      return [r+r*p[0],r+r*p[1],p[2],u*im.naturalWidth,(1-v)*im.naturalHeight];}
    function patch(a,b,c){
      if(a[2]+b[2]+c[2]<0)return;
      const u=b[3]-a[3],v=b[4]-a[4],uu=c[3]-a[3],vv=c[4]-a[4],d=u*vv-uu*v;
      if(Math.abs(d)<.001)return;
      const x=b[0]-a[0],y=b[1]-a[1],xx=c[0]-a[0],yy=c[1]-a[1];
      const A=(x*vv-xx*v)/d,B=(y*vv-yy*v)/d,C=(xx*u-x*uu)/d,D=(yy*u-y*uu)/d;
      const cx=(a[0]+b[0]+c[0])/3,cy=(a[1]+b[1]+c[1])/3;
      ctx.save();ctx.beginPath();for(const [i,p] of [a,b,c].entries()){const dx=p[0]-cx,dy=p[1]-cy,k=.52/(Math.hypot(dx,dy)||1);if(i)ctx.lineTo(p[0]+dx*k,p[1]+dy*k);else ctx.moveTo(p[0]+dx*k,p[1]+dy*k);}ctx.closePath();ctx.clip();
      ctx.setTransform(A,B,C,D,a[0]-A*a[3]-C*a[4],a[1]-B*a[3]-D*a[4]);ctx.drawImage(im,0,0);ctx.restore();
    }
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const a=sample(i,j),b=sample(i+1,j),c=sample(i,j+1),d=sample(i+1,j+1);patch(a,b,c);patch(b,d,c);
    }
    if(o.kind===2)return;
    ctx.globalCompositeOperation='source-atop';
    const light=o.id===28?ctx.createRadialGradient(r,r,0,r,r,r):ctx.createLinearGradient(0,0,size,size*.8);
    if(o.id===28){light.addColorStop(0,'#00000000');light.addColorStop(.7,'#00000008');light.addColorStop(1,'#0000003b');}
    else{light.addColorStop(0,'#10243c00');light.addColorStop(.45,'#0a192a14');light.addColorStop(.75,'#041221bd');light.addColorStop(1,'#020812e3');}
    ctx.fillStyle=light;ctx.fillRect(0,0,size,size);ctx.globalCompositeOperation='source-over';
  }
  function softSphere(o,pixels){
    const size=pixels<25?40:pixels<110?128:320,im=surfaceImage(o);
    const signature=artName(o)+'/'+o.id+'/'+o.kind+'/'+o.color.join(',')+'/'+size+'/'+imageId(im)+'/'+o.m.flat().map(v=>Math.round(v*26)).join(',');
    if(sphereCache.has(signature))return sphereCache.get(signature);
    const tile=document.createElement('canvas');tile.width=tile.height=size;const ctx=tile.getContext('2d');
    const data=imageSamples(im);
    if(im&&!data)imageSphere(ctx,im,o,size);
    else{
      const buf=ctx.createImageData(size,size),pix=buf.data,r=size/2;
      const band=[4,9,10,11,12].includes(o.id);
      for(let y=0;y<size;y++)for(let x=0;x<size;x++){
        const nx=(x+.5-r)/r,ny=(y+.5-r)/r,t=1-nx*nx-ny*ny;if(t<0)continue;
        const nz=Math.sqrt(t),m=o.m;
        const qx=m[0][0]*nx+m[1][0]*ny+m[2][0]*nz,qy=m[0][1]*nx+m[1][1]*ny+m[2][1]*nz,qz=m[0][2]*nx+m[1][2]*ny+m[2][2]*nz;
        const u=(Math.atan2(qz,qx)/TAU+1)%1,v=.5-Math.asin(Math.max(-1,Math.min(1,qy)))/Math.PI;
        const exposure=o.id===28?.77+.23*nz**.4:o.kind===2?.66+.34*nz**.38:.17+.95*Math.max(0,-nx*.56-ny*.49+nz*.68);
        const grain=band?.9+.11*Math.sin(qy*61+Math.sin(qz*15))+.08*Math.sin(qy*27):
          .8+.15*Math.sin(qx*14+Math.sin(qy*13)*2)+.09*Math.sin(qz*29+qy*31);
        const src=data?(Math.min(data.height-1,Math.floor(v*data.height))*data.width+Math.min(data.width-1,Math.floor(u*data.width)))*4:0;
        const i=(y*size+x)*4;
        if(o.id===28&&!data){
          const cell=.52+.15*Math.sin(qx*79+Math.sin(qy*94)*1.7)+.13*Math.sin(qz*164-qy*71)+.12*Math.cos(qx*22+qz*19);
          const limb=.77+.23*nz**.4;
          pix[i]=255*limb;pix[i+1]=(113+103*cell)*limb;pix[i+2]=(30+92*cell)*limb;
        }else for(let k=0;k<3;k++)pix[i+k]=(data?data.data[src+k]:o.color[k]*255*grain)*exposure+(o.id===0?[12,46,85][k]*(1-nz)**4:0);
        pix[i+3]=Math.min(255,t*r*255);
      }ctx.putImageData(buf,0,0);
    }
    if(sphereCache.size>=64)sphereCache.delete(sphereCache.keys().next().value);
    sphereCache.set(signature,tile);return tile;
  }
  const solidTiles=new WeakMap();
  function drawSolidSoftware(c,s,list){
    // Rasterize the SAME triangles as WebGL, with reciprocal-depth testing.
    // This handles intersecting dishes, bus walls and booms, not a painter's sort.
    const b=s.solidBounds,scale=Math.min(1,1024/Math.max(b.w,b.h));
    const w=Math.max(1,Math.ceil(b.w*scale)),h=Math.max(1,Math.ceil(b.h*scale));
    let tile=solidTiles.get(c.canvas);
    if(!tile){tile=document.createElement('canvas');solidTiles.set(c.canvas,tile);}
    tile.width=w;tile.height=h;
    const ctx=tile.getContext('2d'),image=ctx.createImageData(w,h),pixels=image.data,depth=new Float32Array(w*h);
    const edge=(a,b,x,y)=>(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);
    const light=unit([-.60,-.59,.66]);
    for(const o of list){
      const g=o.g,vertices=[];
      for(let i=0;i<g.positions.length;i+=3){
        const q=map3(o.m,g.positions.slice(i,i+3)).map((v,k)=>o.p[k]+v*o.r),d=s.focal-q[2];
        vertices.push([(s.ox+q[0]*s.focal/d-b.x)*scale,(s.oy+q[1]*s.focal/d-b.y)*scale,1/d]);
      }
      for(let i=0;i<vertices.length;i+=3){
        const [a,b0,c0]=vertices.slice(i,i+3);if(a[2]<=0||b0[2]<=0||c0[2]<=0)continue;
        const area=edge(a,b0,c0[0],c0[1]);if(Math.abs(area)<1.e-8)continue;
        const x0=Math.max(0,Math.floor(Math.min(a[0],b0[0],c0[0]))),x1=Math.min(w-1,Math.ceil(Math.max(a[0],b0[0],c0[0])));
        const y0=Math.max(0,Math.floor(Math.min(a[1],b0[1],c0[1]))),y1=Math.min(h-1,Math.ceil(Math.max(a[1],b0[1],c0[1])));
        const n=map3(o.m,g.normals.slice(i*3,i*3+3)),l=.46+.56*Math.abs(dot(n,light));
        const color=g.colors.slice(i*3,i*3+3).map((v,k)=>Math.min(255,255*v*o.color[k]*Math.pow(l,.78)));
        for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
          const u=edge(b0,c0,x+.5,y+.5)/area,v=edge(c0,a,x+.5,y+.5)/area,t=1-u-v;
          if(u<0||v<0||t<0)continue;
          const z=u*a[2]+v*b0[2]+t*c0[2],index=y*w+x;if(z<=depth[index])continue;
          depth[index]=z;const k=index*4;pixels[k]=color[0];pixels[k+1]=color[1];pixels[k+2]=color[2];pixels[k+3]=Math.round(255*(o.alpha??1));
        }
      }
    }
    ctx.putImageData(image,0,0);c.drawImage(tile,b.x,b.y,b.w,b.h);
  }
  function drawSoftware(c,s,list){
    if(s.solidBounds&&list.every(o=>o.kind===1&&!o.ship)){drawSolidSoftware(c,s,list);return;}
    const faces=[];
    for(const o of list){
      const z=s.focal-o.p[2],f=s.focal/Math.max(1,z),x=s.ox+o.p[0]*f,y=s.oy+o.p[1]*f;
      if(o.kind===0||o.kind===2){
        if(z<=0)continue;
        const rr=o.r*f;if(rr<.4||rr>Math.max(s.w,s.h)*25)continue;
        const tile=softSphere(o,rr);
        faces.push({depth:o.p[2]+o.r*.46,draw:()=>{c.save();c.globalAlpha*=o.alpha??1;c.drawImage(tile,x-rr,y-rr,2*rr,2*rr);c.restore();}});continue;
      }
      const v=o.g.positions,cols=o.ship?(window.OrbitCraft3D?.canvasColors?.(o.g)||o.g.colors):o.g.colors;
      if(o.kind===3){
        if(z<=0)continue;
        faces.push({depth:o.p[2],draw:()=>{
          c.save();c.globalCompositeOperation='lighter';
          for(let i=0;i<v.length;i+=3){const q=map3(o.m,[v[i],v[i+1],v[i+2]]).map((a,k)=>o.p[k]+a*o.r),dd=s.focal-q[2];if(dd<1)continue;
            const sf=s.focal/dd,rr=Math.min(4,Math.max(.7,o.r*.006*sf));
            c.fillStyle='rgba('+[0,1,2].map(k=>Math.round(cols[i+k]*190)).join(',')+',.30)';c.fillRect(s.ox+q[0]*sf,s.oy+q[1]*sf,rr,rr);}
          c.restore();
        }});continue;
      }
      for(let i=0;i<v.length;i+=9){
        const pts=[];let depth=0,behind=false;
        for(let j=i;j<i+9;j+=3){const q=map3(o.m,[v[j],v[j+1],v[j+2]]).map((a,k)=>o.p[k]+a*o.r);
          const dd=s.focal-q[2];if(dd<1){behind=true;break;}pts.push([s.ox+q[0]*s.focal/dd,s.oy+q[1]*s.focal/dd]);depth+=q[2];}
        if(behind)continue;
        const color=cols?Array.from(cols.slice(i,i+3)).map(a=>Math.round(245*a)):[210,215,227];
        faces.push({depth:depth/3,draw:()=>{c.fillStyle='rgb('+color.join(',')+')';c.beginPath();pts.forEach(([a,b],k)=>k?c.lineTo(a,b):c.moveTo(a,b));c.closePath();c.fill();}});
      }
    }
    for(const face of faces.sort((a,b)=>a.depth-b.depth))face.draw();
  }
  function draw(c,s,items,fallback){
    let r=contexts.get(c.canvas);
    if(!r){try{r=init(c.canvas);}catch(e){console.warn('3D renderer:',e.message);r={gl:null};}contexts.set(c.canvas,r);}
    const list=objects(items,s);
    if(r.gl && !r.software){
      // Local static files may be drawn in Canvas but rejected as WebGL textures.
      if(images[0] && !gpuTexture(r,images[0]))r.software=true;
      if(!r.software){drawGPU(c,s,r,list);return 'WebGL';}
    }
    drawSoftware(c,s,list);return 'Canvas';
  }
  // A textured star ends at the sphere silhouette; a soft atmospheric halo
  // carries the limb into the sky instead of leaving a cut-out edge.
  function starHalo(ctx,scene,record,radius,p,focal){
    const hex=/^#[0-9a-f]{6}$/i.test(record.color||'')?record.color:'#ffcf9b',c=tint(hex).map(v=>Math.round(v*255)).join(',');
    const f=focal/Math.max(1,focal-p[2]),cx=scene.ox+p[0]*f,cy=scene.oy+p[1]*f,R=Math.max(1,radius*f);
    const g=ctx.createRadialGradient(cx,cy,R*.82,cx,cy,R*1.55);
    g.addColorStop(0,`rgba(${c},.28)`);g.addColorStop(.45,`rgba(${c},.09)`);g.addColorStop(1,`rgba(${c},0)`);
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,R*1.55,0,TAU);ctx.fill();ctx.restore();
  }
  function drawFocused(ctx,s,record,bounds,t=0){
    if(!record||!bounds||bounds.w<=0||bounds.h<=0)return null;
    const yaw=(Number.isFinite(s.yaw)?s.yaw:.35)-.35,pitch=(Number.isFinite(s.pitch)?s.pitch:1.1)-1.1;
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
    const m=[[cy,sy*sp,sy*cp],[0,-cp,sp],[-sy,cy*sp,cy*cp]];
    const name=record.name||record.artKey||'',solarIndex=originalNames.indexOf(name);
    const id=/^(太阳|sun)$/i.test(name)?28:record.artId??record.id??(solarIndex>=0?solarIndex:-2);
    const kind=record.kind||'planet',g=kind==='probe'?probeMesh(name):sphere();
    const fitPositions=id===10?geo('saturn-fit',()=>({positions:[...g.positions,...geo('ring',rings).positions]})).positions:g.positions;
    const rotated=[];
    for(let i=0;i<fitPositions.length;i+=3)rotated.push(...map3(m,fitPositions.slice(i,i+3)));
    const box=geometryBounds({positions:rotated}),mid=box.min.map((v,k)=>(v+box.max[k])/2);
    const focal=Math.max(s.w||bounds.w,s.h||bounds.h,bounds.w,bounds.h)*4;
    const padding=Math.max(0,Math.min(.45,bounds.padding??.08)),hw=bounds.w*(.5-padding),hh=bounds.h*(.5-padding);
    let radius=Infinity;
    for(let i=0;i<rotated.length;i+=3){
      const x=rotated[i]-mid[0],y=rotated[i+1]-mid[1],z=rotated[i+2]-mid[2];
      for(const [v,half] of [[x,hw],[y,hh]]){const d=focal*Math.abs(v)+half*z;if(d>0)radius=Math.min(radius,half*focal/d);}
    }
    const zoom=Math.max(.2,Math.min(5,Number.isFinite(s.deepZoom)?s.deepZoom:1));
    radius=Math.min(radius*zoom,focal*.8/Math.max(.001,box.max[2]-mid[2]));
    const p=mid.map(v=>-v*radius);
    // Perspective can shift an asymmetric model's screen-space bounds. Recenter
    // the projected bbox, not just its world-space origin or its largest part.
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    for(let i=0;i<rotated.length;i+=3){const f=focal/(focal-p[2]-rotated[i+2]*radius),x=(p[0]+rotated[i]*radius)*f,y=(p[1]+rotated[i+1]*radius)*f;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
    const scene={w:s.w||bounds.x+bounds.w,h:s.h||bounds.y+bounds.h,focal,
      ox:bounds.x+bounds.w/2-(x0+x1)/2,oy:bounds.y+bounds.h/2-(y0+y1)/2,solidBounds:bounds};
    ctx.save();ctx.globalCompositeOperation='source-over';ctx.beginPath();ctx.rect(bounds.x,bounds.y,bounds.w,bounds.h);ctx.clip();
    try{
      if(kind==='star'||kind==='neutronstar')starHalo(ctx,scene,record,radius,p,focal);
      return draw(ctx,scene,[{...record,id,kind,name,p,r:radius,m,color:record.color||((kind==='star'||kind==='neutronstar')?null:'#a5b0b5')}]);
    }
    finally{ctx.restore();}
  }
  window.Universe3D={draw,drawFocused,meshInfo,probeGeometry:probeMesh};
})();
