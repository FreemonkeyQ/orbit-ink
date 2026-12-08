// Perspective rasterizer for bodies, rings, gas clouds and spacecraft. Coordinates
// supplied by the chart are relative to the camera target, in focus-plane pixels.
(() => {
  'use strict';
  const TAU=Math.PI*2, geometries=new Map(),images={},failed=new Set();
  const textures=['earth-clouds-baked.jpg','moon-map.jpg',null,'mars-hd-map.jpg','venus-map.jpg','mercury-map.jpg',null,null,null,'jupiter-hd-map.jpg','saturn-hd-map.jpg','uranus-map.jpg','neptune-map.jpg','pluto-map.jpg'];
  for(const [i,file] of textures.entries()){
    if(file){const im=new Image();im.onload=()=>images[i]=im;im.src='assets/'+file;}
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
    for(const [a,b,c] of faces)triangle(g,v[a],v[b],v[c],color);
  }
  function probeMesh(){
    return geo('probe',()=>{
      const g=empty();
      prism(g,0,0,0,.15,.10,.12,[.74,.70,.58]);
      prism(g,-.38,0,0,.26,.018,.13,[.17,.30,.45]);
      prism(g,.38,0,0,.26,.018,.13,[.17,.30,.45]);
      prism(g,0,.19,.06,.10,.014,.10,[.82,.87,.88]);
      return g;
    });
  }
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
    if(kind>1.5){gl_FragColor=vec4(color*1.13,alpha);return;}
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
  function objects(items){
    const list=[];
    for(const o of items){
      if(o.ship){list.push({...o,g:shipMesh(o.ship),kind:1,id:-1,color:[1,1,1],art:o.ship.artUrl});continue;}
      const kind=o.kind||kindOf(o.id),shape=o.shape||'',rgb=tint(o.color);
      if(kind==='blackhole'){
        list.push({...o,g:sphere(),kind:0,color:[.015,.017,.025]});
        list.push({...o,g:geo('formation'+o.id,()=>formation(o.id,o.color,kind,shape)),kind:3,color:[1,1,1]});
      }else if(kind==='probe'){
        list.push({...o,g:probeMesh(),kind:1,color:rgb});
      }else if(['nebula','galaxy','cluster','quasar','region','belt','comet'].includes(kind)){
        list.push({...o,g:geo('formation'+o.id,()=>formation(o.id,o.color,kind,shape)),kind:kind==='belt'?1:3,color:[1,1,1]});
      }else{
        list.push({...o,g:sphere(),kind:kind==='star'&&o.id!==28?2:0,color:(o.id===0||o.id===1)?[1,1,1]:rgb});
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
    if(!im||failed.has(im.src))return null;
    if(r.maps.has(im))return r.maps.get(im);
    const gl=r.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);}catch{failed.add(im.src);gl.deleteTexture(t);return null;}
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
    for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
    r.maps.set(im,t);return t;
  }
  function artImage(r,url){
    if(!url)return null;
    if(!r.art.has(url)){const im=new Image();im.src=url;r.art.set(url,im);}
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
    list.sort((o,p)=>(o.kind===3)-(p.kind===3));
    for(const o of list){
      const b=createBuffers(r,o.g);active.add(o.g);
      for(const [key,len] of [['pos',3],['col',3],['norm',3],['uv',2]]){
        if(b[key]){gl.bindBuffer(gl.ARRAY_BUFFER,b[key]);gl.enableVertexAttribArray(a[key]);gl.vertexAttribPointer(a[key],len,gl.FLOAT,false,0,0);}
        else{gl.disableVertexAttribArray(a[key]);if(key==='uv')gl.vertexAttrib2f(a[key],-1,-1);else gl.vertexAttrib3f(a[key],1,1,1);}
      }
      const im=o.art?artImage(r,o.art):o.kind===0?images[o.id]:null;
      const tex=gpuTexture(r,im);
      gl.bindTexture(gl.TEXTURE_2D,tex||r.white);gl.uniform1f(u.texMode,tex?1:0);gl.uniform1i(u.atlas,0);
      gl.uniformMatrix3fv(u.basis,false,matrix(o.m));gl.uniform3fv(u.center,o.p);gl.uniform1f(u.radius,o.r);
      gl.uniform1f(u.kind,o.kind);gl.uniform1f(u.worldId,o.id);gl.uniform1f(u.alpha,o.alpha??1);gl.uniform3fv(u.base,o.color);
      if(o.kind===3){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.depthMask(false);}
      else {gl.disable(gl.BLEND);gl.depthMask(true);}
      gl.drawArrays(o.kind===3?gl.POINTS:gl.TRIANGLES,0,b.count);
    }
    gl.depthMask(true);gl.disable(gl.BLEND);
    // A room may replace designs many times during one session. Release old GPU buffers.
    if(r.buffers.size>active.size+40){for(const [g,b] of r.buffers)if(!active.has(g)){for(const k of ['pos','norm','col','uv'])if(b[k])gl.deleteBuffer(b[k]);r.buffers.delete(g);}}
    c.drawImage(element,0,0,s.w,s.h);
  }
  const sampled=new WeakMap(),sphereCache=new Map();
  function imageSamples(im){
    if(!im)return null;if(sampled.has(im))return sampled.get(im);
    const tile=document.createElement('canvas');tile.width=Math.min(1400,im.naturalWidth);tile.height=Math.round(tile.width*im.naturalHeight/im.naturalWidth);
    const ctx=tile.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0,tile.width,tile.height);
    let data=null;try{data=ctx.getImageData(0,0,tile.width,tile.height);}catch{/* file: images may only be drawn, not read */}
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
    ctx.globalCompositeOperation='source-atop';
    const light=ctx.createLinearGradient(0,0,size,size*.8);light.addColorStop(0,'#10243c00');light.addColorStop(.45,'#0a192a14');light.addColorStop(.75,'#041221bd');light.addColorStop(1,'#020812e3');
    ctx.fillStyle=light;ctx.fillRect(0,0,size,size);ctx.globalCompositeOperation='source-over';
  }
  function softSphere(o,pixels){
    const size=pixels<25?40:pixels<110?128:320,im=o.kind===0?images[o.id]:null;
    const signature=o.id+'/'+size+'/'+(im?1:0)+'/'+o.m.flat().map(v=>Math.round(v*26)).join(',');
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
        const exposure=o.kind===2?1:.17+.95*Math.max(0,-nx*.56-ny*.49+nz*.68);
        const grain=band?.9+.11*Math.sin(qy*61+Math.sin(qz*15))+.08*Math.sin(qy*27):
          .8+.15*Math.sin(qx*14+Math.sin(qy*13)*2)+.09*Math.sin(qz*29+qy*31);
        const src=data?(Math.min(data.height-1,Math.floor(v*data.height))*data.width+Math.floor(u*data.width))*4:0;
        const i=(y*size+x)*4;
        if(o.id===28){
          const cell=.52+.15*Math.sin(qx*79+Math.sin(qy*94)*1.7)+.13*Math.sin(qz*164-qy*71)+.12*Math.cos(qx*22+qz*19);
          const limb=.77+.23*nz**.4;
          pix[i]=255*limb;pix[i+1]=(113+103*cell)*limb;pix[i+2]=(30+92*cell)*limb;
        }else for(let k=0;k<3;k++)pix[i+k]=(data?data.data[src+k]:o.color[k]*255*grain)*exposure+(o.id===0?[12,46,85][k]*(1-nz)**4:0);
        pix[i+3]=Math.min(255,t*r*255);
      }ctx.putImageData(buf,0,0);
    }
    if(sphereCache.size>64)sphereCache.delete(sphereCache.keys().next().value);
    sphereCache.set(signature,tile);return tile;
  }
  function drawSoftware(c,s,list){
    const faces=[];
    for(const o of list){
      const z=s.focal-o.p[2],f=s.focal/Math.max(1,z),x=s.ox+o.p[0]*f,y=s.oy+o.p[1]*f;
      if(o.kind===0||o.kind===2){
        if(z<=0)continue;
        const rr=o.r*f;if(rr<.4||rr>Math.max(s.w,s.h)*25)continue;
        const tile=softSphere(o,rr);
        faces.push({depth:o.p[2]+o.r*.46,draw:()=>c.drawImage(tile,x-rr,y-rr,2*rr,2*rr)});continue;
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
    const list=objects(items);
    if(r.gl && !r.software){
      // Local static files may be drawn in Canvas but rejected as WebGL textures.
      if(images[0] && !gpuTexture(r,images[0]))r.software=true;
      if(!r.software){drawGPU(c,s,r,list);return 'WebGL';}
    }
    drawSoftware(c,s,list);return 'Canvas';
  }
  window.Universe3D={draw};
})();
