// Ship-local basis: +X nose, +Y toward the top of the sketch, +Z dorsal.
(function () {
  'use strict';
  const cache=new WeakMap(), library=new Map();
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const hex=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255);
  const mix=(a,b,t)=>a.map((v,i)=>v*(1-t)+b[i]*t);
  const scale=(c,s)=>c.map(v=>clamp(v*s,0,1));
  const steel=[.56,.62,.68], dark=[.15,.19,.25], orange=[1,.44,.15], blue=[.19,.53,.66];
  function builder() {
    const positions=[],colors=[],normals=[],uvs=[];
    function triangle(a,b,c,color,uv) {
      const u=b.map((q,i)=>q-a[i]),v=c.map((q,i)=>q-a[i]);
      const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...n);
      if(len<1e-9)return;
      const normal=n.map(q=>q/len);
      for(const p of [a,b,c]){
        positions.push(...p);colors.push(...color);normals.push(...normal);uvs.push(...(uv?uv(p):[-1,-1]));
      }
    }
    function quad(a,b,c,d,color,uv){triangle(a,b,c,color,uv);triangle(a,c,d,color,uv);}
    function finish(artUrl){return {positions:new Float32Array(positions),colors:new Float32Array(colors),normals:new Float32Array(normals),uvs:new Float32Array(uvs),artUrl:artUrl||null};}
    return {triangle,quad,finish};
  }
  // Loft a set of rings around the thrust axis. The profile can taper at either end.
  function barrel(b,stations,palette,sectors=8) {
    const rings=stations.map(([x,y,z,ry,rz])=>Array.from({length:sectors},(_,i)=>{
      const a=i*2*Math.PI/sectors;return [x,y+Math.cos(a)*ry,z+Math.sin(a)*rz];
    }));
    for(let s=1;s<rings.length;s++)for(let i=0;i<sectors;i++){
      const j=(i+1)%sectors,col=typeof palette==='function'?palette(s-1,i,sectors):palette;
      b.quad(rings[s-1][i],rings[s-1][j],rings[s][j],rings[s][i],col);
    }
    for(const [idx,flip] of [[0,true],[rings.length-1,false]]){
      const r=rings[idx],ct=stations[idx].slice(0,3);
      for(let i=0;i<sectors;i++){
        const j=(i+1)%sectors,col=typeof palette==='function'?palette(idx?idx-1:0,i,sectors):palette;
        b.triangle(ct,flip?r[j]:r[i],flip?r[i]:r[j],col);
      }
    }
  }
  function fin(b,pts,color,depth=.03) {
    const area=pts.reduce((v,p,i)=>{const n=pts[(i+1)%pts.length];return v+p[0]*n[1]-n[0]*p[1];},0);
    const top=area<0?[...pts].reverse():pts,bottom=top.map(([x,y,z])=>[x,y,z-depth]);
    // All plates passed here are convex; winding is counterclockwise on their upper surface.
    for(let i=1;i<top.length-1;i++){b.triangle(top[0],top[i],top[i+1],color);b.triangle(bottom[0],bottom[i+1],bottom[i],scale(color,.55));}
    for(let i=0;i<top.length;i++){const j=(i+1)%top.length;b.quad(top[i],bottom[i],bottom[j],top[j],scale(color,.67));}
  }
  function engine(b,x,y,z,ry,rz,length) {
    const body=[[-.09,1.08],[-.02,1.02],[.05,.94],[.22,1.15],[.75,.9],[1,.7]].map(([dx,r])=>[x+dx*length,y,z,ry*r,rz*r]);
    barrel(b,body,(j,i)=>j===1?orange:j===2?dark:scale(steel,.59+.13*((i+j)%3)),10);
    const flame=[[-.135,.6],[-.11,.78],[-.085,.72]].map(([dx,r])=>[x+dx*length,y,z,ry*r,rz*r]);
    barrel(b,flame,(j)=>j?[1,.69,.28]:[1,.88,.57],10);
  }
  function falcon() {
    const b=builder(),white=[.94,.93,.86];
    const stations=[[-.81,0,0,.095,.06],[-.65,0,.005,.128,.083],[-.26,0,.012,.158,.106],[.31,0,.01,.128,.091],[.68,0,0,.087,.064],[.91,0,-.01,.044,.035],[1,0,-.018,.005,.006]];
    barrel(b,stations,(j,i)=>i===1 && j<4 ? orange : i>=4&&i<=6 ? scale(steel,.79) : i===2?white:scale(white,.91+.03*(i%3)),8);
    for(const sign of [-1,1]){
      const map=pts=>pts.map(([x,y,z])=>[x,sign*y,z]);
      fin(b,map([[-.69,.064,-.006],[.32,.09,.019],[-.39,.45,.032],[-.71,.53,.032],[-.62,.26,.008]]),white,.037);
      fin(b,map([[-.47,.394,.035],[-.26,.36,.034],[-.395,.45,.037],[-.702,.521,.036],[-.63,.456,.035]]),orange,.009);
      fin(b,map([[-.39,.173,.024],[.08,.131,.024],[-.19,.22,.027],[-.49,.29,.031]]),scale(steel,1.16),.006);
      engine(b,-.86,sign*.079,-.014,.063,.065,.34);
    }
    // Vertical tail with two distinct faces and a swept orange cap.
    const tail=[[-.72,0,.04],[-.31,0,.068],[-.68,0,.345],[-.81,0,.37]];
    for(const side of [-1,1]){
      const pts=tail.map(([x,,z])=>[x,side*.018,z]);if(side>0)pts.reverse();
      b.quad(...pts,white);
      b.triangle([-.8,side*.020,.361],[-.675,side*.020,.338],[-.63,side*.020,.29],orange);
    }
    b.quad([-.81,-.018,.37],[-.81,.018,.37],[-.68,.018,.345],[-.68,-.018,.345],orange);
    barrel(b,[[.28,0,.086,.021,.012],[.43,0,.082,.069,.048],[.58,0,.057,.06,.052],[.72,0,.041,.017,.015]],(j,i)=>i===2?mix(blue,[.8,1,.96],.48):i>3?dark:blue,8);
    return b.finish();
  }
  const signedArea=pts=>pts.reduce((a,p,i)=>{const q=pts[(i+1)%pts.length];return a+p[0]*q[1]-q[0]*p[1];},0)/2;
  function sketch(ship) {
    const b=builder(),strokes=ship.strokes;
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    for(const s of strokes)for(const [x,y] of s.points){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
    const w=x1-x0,h=y1-y0;
    if(!(w>1&&h>1))return falcon();
    const k=2/Math.max(w,h),ox=(x0+x1)/2,oy=(y0+y1)/2;
    const pens=strokes.filter(s=>s.points.length>1).map(s=>({pts:s.points.map(([x,y])=>[(x-ox)*k,(oy-y)*k]),color:hex(s.color),radius:s.width*k/2}));
    const closed=pens.filter(s=>s.pts.length>3&&Math.hypot(s.pts[0][0]-s.pts.at(-1)[0],s.pts[0][1]-s.pts.at(-1)[1])<Math.max(.08,4*s.radius)).sort((a,b)=>Math.abs(signedArea(b.pts))-Math.abs(signedArea(a.pts)));
    const outer=closed.find(s=>Math.abs(signedArea(s.pts))>w*h*k*k*.16);
    const outlines=outer?[outer]:pens;
    const ribs=[],count=42,left=-w*k/2,right=w*k/2,span=right-left,ylo=-h*k/2,yhi=h*k/2;
    for(let i=0;i<=count;i++){
      const x=left+span*i/count,cut=x+((i===0)?.00001:(i===count)?-.00001:0);
      let lo=Infinity,hi=-Infinity;
      for(const s of outlines){
        const pts=s.pts,end=outer?pts.length:pts.length-1;
        for(let j=0;j<end;j++){
          const a=pts[j],c=pts[(j+1)%pts.length];if(cut<Math.min(a[0],c[0])||cut>Math.max(a[0],c[0]))continue;
          const t=Math.abs(c[0]-a[0])<1e-7?.5:(cut-a[0])/(c[0]-a[0]),v=a[1]+(c[1]-a[1])*t;
          lo=Math.min(lo,v-s.radius*.65);hi=Math.max(hi,v+s.radius*.65);
        }
      }
      ribs.push(Number.isFinite(lo)?{x,lo,hi}:null);
    }
    // Gaps between disconnected sketch strokes become a narrow connecting fuselage.
    const valid=ribs.map((r,i)=>r?i:-1).filter(i=>i>=0);if(valid.length<2)return falcon();
    for(let i=0;i<=count;i++)if(!ribs[i]){
      const l=valid.filter(j=>j<i).at(-1)??valid[0],r=valid.find(j=>j>i)??valid.at(-1);
      const t=l===r?0:(i-l)/(r-l),a=ribs[l],c=ribs[r],cy=(a.lo+a.hi)*(1-t)/2+(c.lo+c.hi)*t/2;
      ribs[i]={x:left+span*i/count,lo:cy-.018,hi:cy+.018};
    }
    const sample=x=>{const pos=clamp((x-left)/span*count,0,count),i=Math.floor(pos),f=pos-i,a=ribs[i],c=ribs[Math.min(count,i+1)];return {x,lo:a.lo*(1-f)+c.lo*f,hi:a.hi*(1-f)+c.hi*f};};
    const baseColor=mix(outer?.color||pens[0]?.color||steel,steel,.40),thickness=Math.max(.052,Math.min(.205,span*.12,h*k*.19));
    function surface(r,y,top) {
      const u=clamp((r.x-left)/span,0,1),m=(r.lo+r.hi)/2,hw=Math.max(.01,(r.hi-r.lo)*.5);
      const core=Math.max(0,1-Math.abs(y-m)/hw)**1.25;
      const z=(.014+thickness*(.18+.82*Math.sin(Math.PI*u)**.67)*(.11+.89*core))*Math.min(1,.3+hw*7);
      return [r.x,y,top?z:-z*.64];
    }
    const texture=ship.artUrl?p=>[clamp((p[0]-left)/span,0,1),clamp((p[1]-ylo)/(yhi-ylo),0,1)]:null;
    const steps=[0,.17,.34,.48,.56,.68,.83,1];
    function section(r,lo,hi) {
      return steps.map(v=>{const y=lo+(hi-lo)*v;return [surface(r,y,true),surface(r,y,false)];});
    }
    function plate(a,c) {
      for(let i=0;i<steps.length-1;i++){
        const color=scale(baseColor,.94+.07*Math.cos((i+.5)*.87));
        b.quad(a[i][0],c[i][0],c[i+1][0],a[i+1][0],color,texture);
        b.quad(a[i+1][1],c[i+1][1],c[i][1],a[i][1],scale(mix(baseColor,dark,.48),.88));
      }
    }
    const edge=mix(baseColor,steel,.35);
    if(outer) {
      // Decompose a closed silhouette at its vertex X coordinates. Each slab may
      // contain multiple filled spans (e.g. separate swept wing tips and tail).
      const pts=outer.pts.filter((p,i,arr)=>i===0||i===arr.length-1||Math.hypot(p[0]-arr[i-1][0],p[1]-arr[i-1][1])>.002);
      const simplified=[pts[0]];
      function reduce(first,last) {
        if(last<=first+1)return;
        const a=pts[first],c=pts[last],dx=c[0]-a[0],dy=c[1]-a[1],den=dx*dx+dy*dy;
        let max=.004,index=0;
        for(let i=first+1;i<last;i++){const p=pts[i],t=den?clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/den,0,1):0,d=Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);if(d>max){max=d;index=i;}}
        if(index){reduce(first,index);simplified.push(pts[index]);reduce(index,last);}
      }
      reduce(0,pts.length-1);simplified.push(pts.at(-1));
      const stride=Math.max(1,Math.ceil(simplified.length/144));
      const polygon=simplified.filter((_,i)=>i%stride===0||i===simplified.length-1);
      const cuts=[...new Set([...ribs.map(r=>r.x),...polygon.map(p=>p[0])])].sort((a,c)=>a-c);
      function crossings(x){
        const ys=[];
        for(let i=0;i<polygon.length;i++){
          const a=polygon[i],c=polygon[(i+1)%polygon.length];if((a[0]>x)===(c[0]>x))continue;
          ys.push(a[1]+(c[1]-a[1])*(x-a[0])/(c[0]-a[0]));
        }
        return ys.sort((a,c)=>a-c);
      }
      for(let i=1;i<cuts.length;i++){
        const x0=cuts[i-1],x1=cuts[i],gap=x1-x0;if(gap<.00001)continue;
        const a=crossings(x0+gap*1e-5),c=crossings(x1-gap*1e-5),r0=sample(x0),r1=sample(x1);
        for(let j=0;j+1<Math.min(a.length,c.length);j+=2)plate(section(r0,a[j],a[j+1]),section(r1,c[j],c[j+1]));
      }
      const winding=signedArea(polygon)>0;
      for(let i=0;i<polygon.length;i++){
        const a=polygon[i],c=polygon[(i+1)%polygon.length],r0=sample(a[0]),r1=sample(c[0]);
        const wall=[surface(r0,a[1],false),surface(r1,c[1],false),surface(r1,c[1],true),surface(r0,a[1],true)];
        b.quad(...(winding?wall:wall.reverse()),edge);
      }
    }else{
      const rings=ribs.map(r=>section(r,r.lo,r.hi));
      for(let j=1;j<rings.length;j++){
        const a=rings[j-1],c=rings[j],z=a.length-1;plate(a,c);
        b.quad(a[0][1],c[0][1],c[0][0],a[0][0],edge);
        b.quad(a[z][0],c[z][0],c[z][1],a[z][1],edge);
      }
      for(const j of [0,rings.length-1]){
        const r=rings[j];for(let i=0;i<steps.length-1;i++){
          if(j===0)b.quad(r[i][0],r[i+1][0],r[i+1][1],r[i][1],dark);
          else b.quad(r[i][1],r[i+1][1],r[i+1][0],r[i][0],scale(baseColor,.8));
        }
      }
    }
    // Paint the player's original pen paths as raised strips on unrefined craft.
    if(!texture){
      const total=pens.reduce((sum,s)=>sum+s.pts.length,0),stride=Math.max(1,Math.ceil(total/820));
      for(const pen of pens){for(let j=0;j<pen.pts.length-1;j+=stride){
        const a=pen.pts[j],c=pen.pts[Math.min(j+stride,pen.pts.length-1)],dx=c[0]-a[0],dy=c[1]-a[1],len=Math.hypot(dx,dy);if(len<.002)continue;
        const n=[-dy/len*pen.radius,dx/len*pen.radius];
        const pt=(v,s)=>{const x=v[0]+s*n[0],y=v[1]+s*n[1],p=surface(sample(x),y,true);p[2]+=.008;return p;};
        b.quad(pt(a,-1),pt(c,-1),pt(c,1),pt(a,1),pen.color);
      }}
    }
    const tail=sample(left+span*.08),cy=(tail.lo+tail.hi)/2,ry=clamp((tail.hi-tail.lo)*.22,.018,.09);
    if(tail.hi-tail.lo>.29){for(const sign of [-1,1])engine(b,left+.01,cy+sign*ry*1.13,-.004,ry,thickness*.34,span*.16);}
    else engine(b,left+.007,cy,-.004,ry*1.15,thickness*.38,span*.15);
    if(!texture){
      const dome=[[.58,.13,.015],[.64,1,.045],[.72,.74,.043],[.79,.12,.009]].map(([u,f,d])=>{
        const r=sample(left+u*span),yy=(r.hi+r.lo)/2;return[r.x,yy,surface(r,yy,true)[2]-.006,Math.max(.006,Math.min(.075,(r.hi-r.lo)*.23)*f),d];
      });
      barrel(b,dome,(j,i)=>i===2?mix(blue,[.7,.93,1],.48):i<4?blue:dark);
    }
    return b.finish(ship.artUrl);
  }
  function mesh(ship) {
    if(ship&&cache.has(ship))return cache.get(ship);
    const key=ship?.type==='drawing'?JSON.stringify([ship.strokes,ship.artUrl||'']):'falcon';
    let model=library.get(key);
    if(!model){model=ship?.type==='drawing'?sketch(ship):falcon();library.set(key,model);if(library.size>28)library.delete(library.keys().next().value);}
    if(ship)cache.set(ship,model);
    return model;
  }
  const flatPaint=new WeakMap();
  function canvasColors(model) {
    const url=model.artUrl;
    if(!url||!/^\/api\/fleet\/art\/assets\/[0-9a-f-]{36}\.png$/i.test(url)||location.protocol==='file:')return model.colors;
    if(flatPaint.has(model))return flatPaint.get(model);
    flatPaint.set(model,model.colors);
    const img=new Image();
    img.onload=()=>{
      const atlas=document.createElement('canvas');atlas.width=atlas.height=128;
      const c=atlas.getContext('2d');c.drawImage(img,0,0,128,128);
      const pixels=c.getImageData(0,0,128,128).data,colors=new Float32Array(model.colors),uv=model.uvs;
      for(let i=0;i<colors.length;i+=9){
        const j=i/3*2;if(uv[j]<0)continue;
        const x=clamp(Math.floor((uv[j]+uv[j+2]+uv[j+4])*128/3),0,127),y=clamp(127-Math.floor((uv[j+1]+uv[j+3]+uv[j+5])*128/3),0,127),t=(y*128+x)*4;
        for(let v=0;v<9;v++)colors[i+v]=colors[i+v]*(1-pixels[t+3]/255)+(pixels[t+v%3]/255)*(pixels[t+3]/255);
      }
      flatPaint.set(model,colors);window.dispatchEvent(new Event('orbit-art-loaded'));
    };
    img.src=url;return model.colors;
  }
  function inspector(canvas,initial) {
    let ship=initial,model=mesh(ship),pitch=-.54,yaw=.32,roll=.14,zoom=1,frame=0,drag=null,disposed=false,image=null,swatch=null;
    const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});
    let g=null,program,buffer,texture,loc;
    if(gl){
      function compile(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('3D preview shader');return s;}
      const vs=compile(gl.VERTEX_SHADER,`attribute vec3 aPos,aColor,aNormal;
        attribute vec2 aUV;uniform mat3 uRot;uniform vec2 uScale;varying vec3 col,nm;varying vec2 uv;
        void main(){vec3 p=uRot*aPos;float perspective=3.8/(3.8-p.z);gl_Position=vec4(p.xy*uScale*perspective,-p.z*.35,1.0);col=aColor;nm=uRot*aNormal;uv=aUV;}`);
      const fs=compile(gl.FRAGMENT_SHADER,`precision mediump float;varying vec3 col,nm;varying vec2 uv;uniform sampler2D skin;uniform float textured;
        void main(){vec3 n=normalize(nm);float light=.50+.53*max(0.,dot(n,normalize(vec3(-.38,.63,.82))));vec3 paint=col;if(textured>.5&&uv.x>=0.){vec4 s=texture2D(skin,uv);paint=mix(paint,s.rgb,s.a);}float spec=pow(max(dot(n,normalize(vec3(-.22,.30,.95))),0.),18.)*.13;gl_FragColor=vec4(paint*light+vec3(spec),1.);}`);
      program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
      gl.useProgram(program);gl.enable(gl.DEPTH_TEST);buffer=gl.createBuffer();texture=gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
      loc={rot:gl.getUniformLocation(program,'uRot'),scale:gl.getUniformLocation(program,'uScale'),textured:gl.getUniformLocation(program,'textured')};
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      for(const [name,n,offset] of [['aPos',3,0],['aColor',3,3],['aNormal',3,6],['aUV',2,9]]){
        const id=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,n,gl.FLOAT,false,44,4*offset);
      }
    }else g=canvas.getContext('2d');
    function upload(){
      if(!gl)return;
      const data=new Float32Array(model.positions.length/3*11);
      for(let i=0;i<model.positions.length/3;i++){
        data.set(model.positions.subarray(3*i,3*i+3),i*11);data.set(model.colors.subarray(3*i,3*i+3),i*11+3);
        data.set(model.normals.subarray(3*i,3*i+3),i*11+6);data.set(model.uvs.subarray(2*i,2*i+2),i*11+9);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    }
    function skin() {
      image=swatch=null;const url=model.artUrl;
      if(!url||!/^\/api\/fleet\/art\/assets\/[0-9a-f-]{36}\.png$/i.test(url)||location.protocol==='file:')return;
      const img=new Image();
      img.onload=()=>{if(disposed||model.artUrl!==url)return;image=img;
        if(gl){gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);}
        else{const atlas=document.createElement('canvas');atlas.width=atlas.height=96;const c=atlas.getContext('2d');c.drawImage(img,0,0,96,96);swatch=c.getImageData(0,0,96,96).data;}
        schedule();
      };
      img.src=url;
    }
    function rotation(){
      const sx=Math.sin(pitch),cx=Math.cos(pitch),sy=Math.sin(yaw),cy=Math.cos(yaw),sz=Math.sin(roll),cz=Math.cos(roll);
      function rotate(x,y,z){const a=x*cy+z*sy,b=z*cy-x*sy,t=y*cx-b*sx;return [a*cz-t*sz,a*sz+t*cz,y*sx+b*cx];}
      return [...rotate(1,0,0),...rotate(0,1,0),...rotate(0,0,1)];
    }
    function raster(w,h,m,unit) {
      g.clearRect(0,0,w,h);const tris=[];
      const vector=(a,i)=>[0,1,2].map(j=>a[i]*m[j]+a[i+1]*m[3+j]+a[i+2]*m[6+j]);
      for(let i=0;i<model.positions.length;i+=9){
        const a=vector(model.positions,i),b=vector(model.positions,i+3),c=vector(model.positions,i+6);
        if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])<0)continue;
        const n=vector(model.normals,i),light=.50+.53*Math.max(0,-.38*n[0]+.63*n[1]+.82*n[2]);
        let rgb=Array.from(model.colors.subarray(i,i+3));
        if(swatch){const j=i/3*2,u=model.uvs;if(u[j]>=0){
          const x=clamp(Math.floor((u[j]+u[j+2]+u[j+4])*32),0,95),y=clamp(95-Math.floor((u[j+1]+u[j+3]+u[j+5])*32),0,95),at=(y*96+x)*4;
          rgb=mix(rgb,[swatch[at]/255,swatch[at+1]/255,swatch[at+2]/255],swatch[at+3]/255);
        }}
        tris.push({z:a[2]+b[2]+c[2],color:'rgb('+rgb.map(v=>Math.round(clamp(v*light,0,1)*255)).join(',')+')',
          p:[a,b,c].map(([x,y,z])=>[w/2+x*unit*3.8/(3.8-z),h/2-y*unit*3.8/(3.8-z)])});
      }
      tris.sort((a,b)=>a.z-b.z);
      for(const t of tris){g.fillStyle=g.strokeStyle=t.color;g.lineWidth=.45;g.beginPath();g.moveTo(...t.p[0]);g.lineTo(...t.p[1]);g.lineTo(...t.p[2]);g.closePath();g.fill();g.stroke();}
    }
    function render(){
      frame=0;if(disposed)return;const rect=canvas.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);
      const w=Math.round(rect.width*dpr),h=Math.round(rect.height*dpr);if(!w||!h)return;
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      const m=rotation(),unit=Math.min(w*.4,h*.65)*zoom;
      if(gl){gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniformMatrix3fv(loc.rot,false,new Float32Array(m));
        gl.uniform2f(loc.scale,2*unit/w,2*unit/h);gl.uniform1f(loc.textured,image?1:0);gl.drawArrays(gl.TRIANGLES,0,model.positions.length/3);}
      else if(g)raster(w,h,m,unit);
    }
    function schedule(){if(!frame&&!disposed)frame=requestAnimationFrame(render);}
    const events=new AbortController(),listen=(t,f,opts={})=>canvas.addEventListener(t,f,{...opts,signal:events.signal});
    function reset(){pitch=-.54;yaw=.32;roll=.14;zoom=1;schedule();}
    listen('pointerdown',e=>{if(e.button!==0 || drag)return;e.preventDefault();canvas.focus({preventScroll:true});drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});
    listen('pointermove',e=>{if(drag?.id!==e.pointerId)return;yaw+=(e.clientX-drag.x)*.012;pitch+=(e.clientY-drag.y)*.012;drag.x=e.clientX;drag.y=e.clientY;schedule();});
    listen('lostpointercapture',()=>{drag=null;});listen('pointerup',()=>{drag=null;});
    listen('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0013),.48,2.4);schedule();},{passive:false});
    listen('keydown',e=>{const changes={ArrowLeft:[-.15,0],ArrowRight:[.15,0],ArrowUp:[0,-.15],ArrowDown:[0,.15]};if(changes[e.key]){e.preventDefault();yaw+=changes[e.key][0];pitch+=changes[e.key][1];schedule();}if(e.key==='Home'){e.preventDefault();reset();}});
    listen('dblclick',reset);const resize=new ResizeObserver(schedule);resize.observe(canvas);upload();skin();schedule();
    return {setShip(next){ship=next;model=mesh(ship);upload();skin();schedule();},reset,destroy(){disposed=true;cancelAnimationFrame(frame);resize.disconnect();events.abort();if(gl){gl.deleteTexture(texture);gl.deleteBuffer(buffer);gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext();}}};
  }
  window.OrbitCraft3D={mesh,inspector,canvasColors};
}());
