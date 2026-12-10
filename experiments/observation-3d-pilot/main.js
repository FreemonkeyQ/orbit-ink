import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

const ROOT='../../',canvas=document.querySelector('#view'),status=document.querySelector('#render-status'),errorBox=document.querySelector('#error');
const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setClearColor(0x05080c,0);
const camera=new THREE.OrthographicCamera(-1,1,1,-1,.02,30);camera.zoom=1.3;camera.position.set(0,0,4.2);
const controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.dampingFactor=.07;controls.minDistance=1.2;controls.maxDistance=8;
const scene=new THREE.Scene(),renderScene=new THREE.Scene(),renderCamera=new THREE.OrthographicCamera(-1,1,1,-1,.1,10);renderCamera.position.z=1;
const uniforms={
  image:{value:null},bounds:{value:new THREE.Vector3(1,1,1)},origin:{value:new THREE.Vector3()},right:{value:new THREE.Vector3(1,0,0)},up:{value:new THREE.Vector3(0,1,0)},forward:{value:new THREE.Vector3(0,0,-1)},aspect:{value:1},orthoHalfHeight:{value:1/1.3},mode:{value:0}
};
const volumeShader=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms,toneMapped:false,
 vertexShader:`out vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 precision highp float;in vec2 vUv;out vec4 outColor;
 uniform sampler2D image;uniform vec3 bounds,origin,right,up,forward;uniform float aspect,orthoHalfHeight;uniform int mode;
 float hash31(vec3 p){p=fract(p*.1031);p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
 float noise3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=hash31(i),b=hash31(i+vec3(1,0,0)),c=hash31(i+vec3(0,1,0)),d=hash31(i+vec3(1,1,0));float e=hash31(i+vec3(0,0,1)),f1=hash31(i+vec3(1,0,1)),g=hash31(i+vec3(0,1,1)),h=hash31(i+vec3(1,1,1));return mix(mix(mix(a,b,f.x),mix(c,d,f.x),f.y),mix(mix(e,f1,f.x),mix(g,h,f.x),f.y),f.z);}
 vec2 boxHit(vec3 ro,vec3 rd,vec3 b){vec3 inv=1./rd;vec3 a=(-b-ro)*inv,c=(b-ro)*inv,lo=min(a,c),hi=max(a,c);return vec2(max(max(lo.x,lo.y),lo.z),min(min(hi.x,hi.y),hi.z));}
 float densityField(vec3 p){vec3 q=p/bounds;float n=noise3(p*34.);
   if(mode==0){float r=length(vec3(q.x,q.y*1.05,q.z*1.2));float halo=exp(-r*4.8);float core=exp(-dot(q.xy,q.xy)*24.-q.z*q.z*42.);float grain=pow(noise3(p*125.),9.);float shell=pow(max(noise3(p*68.)-.56,0.),2.);return halo*(.045+.16*n)+core*.88+grain*halo*.42+shell*halo*.32;}
   if(mode==1){float r=length(q.xy);float theta=atan(q.y,q.x);float warp=.035*sin(q.x*5.1)+.012*sin(q.x*12.);float z=q.z-warp;float disk=exp(-pow(z/.085,2.))*exp(-r*1.7);float arms=.45+.55*pow(.5+.5*cos(2.*theta-3.5*log(r+.06)),2.);float bulge=exp(-r*r*15.-q.z*q.z*24.);float halo=exp(-r*3.2-q.z*q.z*5.)*.08;float stars=pow(n,7.)*disk*1.4;return disk*arms*(.28+.42*n)+bulge*.95+halo+stars;}
   float rho=length(q.xy);float ring=exp(-pow((rho-.48)/.105,2.)-pow(q.z/.19,2.));float inner=exp(-pow((rho-.30)/.075,2.)-pow(q.z/.12,2.))*.48;float lobe=exp(-rho*rho*23.)*exp(-pow((abs(q.z)-.47)/.23,2.))*.65;float halo=exp(-pow((length(vec3(q.xy,q.z*.78))-.72)/.15,2.))*.12;float filaments=.38+.92*n;return max(0.,(ring+inner+lobe+halo)*filaments);
 }
 float dustField(vec3 p){vec3 q=p/bounds;if(mode==0){float lane=q.z-.48*q.x+.12*sin(q.x*5.);float filaments=noise3(vec3(q.x*72.,q.y*95.,q.z*22.));float edge=exp(-pow(lane/.026,2.))*exp(-q.x*q.x*1.5)*exp(-pow(q.y/.50,4.));return edge*(.42+.9*filaments);}if(mode==1){float lane=q.z-.03*sin(q.x*6.);return exp(-pow(lane/.025,2.))*exp(-pow(length(q.xy)/.68,4.))*.18;}return 0.;}
 vec3 sampleColour(vec3 p){vec2 q=clamp((p.xy/bounds.xy+1.)*.5,vec2(0),vec2(1));vec3 c=texture(image,q).rgb;return pow(max(c,vec3(.00001)),vec3(2.2));}
 void main(){vec2 screen=vUv*2.-1.;vec3 ro=origin+right*(screen.x*aspect*orthoHalfHeight)+up*(screen.y*orthoHalfHeight);vec3 rd=normalize(forward);vec2 hit=boxHit(ro,rd,bounds);float start=max(0.,hit.x),finish=hit.y;if(finish<=start){outColor=vec4(0);return;}
   float stepLen=(finish-start)/144.;float trans=1.;vec3 color=vec3(0);float coverage=0.;
   float imageConfidence=smoothstep(.18,.96,abs(forward.z));
   for(int i=0;i<144;i++){vec3 p=ro+rd*(start+(float(i)+.5)*stepLen);float d=densityField(p);float dust=dustField(p);vec3 c=sampleColour(p);float alpha=1.-exp(-d*stepLen*3.0);vec3 intrinsic=c*(.82+.34*clamp(d,0.,1.));float structure=noise3(p*72.);float clumps=noise3(p*155.);vec3 stellar=mix(vec3(.54,.68,.91),vec3(1.,.72,.46),smoothstep(.34,.77,clumps));stellar*=.72+.54*structure;stellar=mix(stellar,vec3(1.,.91,.76),smoothstep(.45,1.2,d)*.48);if(mode==0||mode==1)intrinsic=mix(stellar,c,.92*imageConfidence);if(mode==2){float q=length(p.xy/bounds.xy);vec3 nebulaTint=mix(vec3(.35,.82,1.),vec3(1.,.42,.20),smoothstep(.25,.75,q));vec3 gasColor=nebulaTint*(.55+.55*structure);intrinsic=mix(gasColor,c,.92*imageConfidence);}
     color+=trans*intrinsic*alpha;trans*=exp(-dust*stepLen*34.)*(1.-alpha);coverage=1.-trans;if(trans<.008)break;}
   vec3 mapped=1.-exp(-color*1.8);mapped=pow(mapped,vec3(1./2.2));float a=clamp(max(coverage,max(max(mapped.r,mapped.g),mapped.b)*.82),0.,1.);outColor=vec4(mapped*a,a);
 }`
});
renderScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),volumeShader));

const details={
 '半人马座 A':{subtitle:'NGC 5128 · 椭圆星系与尘埃带',obs:'assets/observations/centaurus-a-optical.jpg',renderObs:'assets/observations/centaurus-a-render.webp',band:'ESO/WFI B、V、I 可见光',caption:'ESO WFI · 3612 × 3531 px · B/V/I 观测合成',evidence:'正视细节取自 ESO/WFI B、V、I 可见光观测；椭球星晕、中央核球和倾斜尘埃带以独立三维密度层渲染。ALMA/电离气体速度场可约束气体盘，当前展示的体厚与星晕深度仍是参数化推断。',url:'https://www.eso.org/public/images/eso0315a/',bounds:[1,.88,.62],mode:0,geometry:'椭球星晕 · 核球 · 翘曲消光尘带'},
 '仙女座星系':{subtitle:'M31 · 倾斜螺旋星系',obs:'assets/observations/andromeda.webp',band:'GALEX 紫外 + Spitzer 红外',caption:'NASA/JPL-Caltech · 多波段合成，不是自然色照片',evidence:'源图色彩采样到真实薄盘尺度；三维密度由盘、旋臂、核球和星晕分别生成。盘厚、旋臂深度和翘曲外推是模型参数，尚未读入原始 HI 速度立方体。',url:'https://science.nasa.gov/asset/hubble/andromeda-galaxy/',bounds:[1,.324,.34],mode:1,geometry:'薄盘 · 双旋臂密度 · 核球 · 星晕'},
 '环状星云':{subtitle:'M57 / NGC 6720 · 行星状星云',obs:'assets/observations/ring.webp',band:'Hubble 可见光 + 地面红外',caption:'NASA/ESA · Hubble 与大双筒望远镜组合观测',evidence:'连续发射体积由主环、内层、双极瓣和外晕组成，并加入三维细丝密度；颜色参考 Hubble/LBT 组合图。其主环与双极外流符合公开三维模型，局部细丝深度仍为推断。',url:'https://science.nasa.gov/asset/webb/ring-nebula-nircam-image/',bounds:[.82,.79,.68],mode:2,geometry:'多层环壳 · 双极瓣 · 外晕 · 细丝体积'}
};
const views={front:[0,0,4.2],oblique:[2.45,1.5,3.15],side:[4.2,.06,.02]};
let activeName='',activeTexture=null;
function applyView(name){const p=views[name]||views.front;camera.position.set(...p);camera.up.set(0,1,0);controls.target.set(0,0,0);controls.update();document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===name)));}
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>applyView(b.dataset.view)));
document.querySelector('#auto-rotate').addEventListener('click',event=>{controls.autoRotate=!controls.autoRotate;event.currentTarget.setAttribute('aria-pressed',String(controls.autoRotate));});
document.querySelectorAll('[data-object]').forEach(b=>b.addEventListener('click',()=>selectObject(b.dataset.object)));

async function selectObject(name){if(activeName===name)return;activeName=name;status.textContent='正在加载高分辨率观测纹理…';errorBox.hidden=true;const d=details[name];
  document.querySelectorAll('[data-object]').forEach(b=>b.classList.toggle('selected',b.dataset.object===name));document.querySelector('#object-title').textContent=name==='环状星云'?'环状星云 M57':name;document.querySelector('#object-subtitle').textContent=d.subtitle;document.querySelector('#reference-image').src=ROOT+d.obs;document.querySelector('#reference-image').alt=d.caption;document.querySelector('#reference-caption').textContent=d.caption;document.querySelector('#reference-band').textContent=d.band;document.querySelector('#evidence').textContent=d.evidence;document.querySelector('#source-link').href=d.url;
  try{const response=await fetch(ROOT+(d.renderObs||d.obs));if(!response.ok)throw Error(`读取图像失败：${response.status}`);const bitmap=await createImageBitmap(await response.blob());const texture=new THREE.Texture(bitmap);texture.colorSpace=THREE.SRGBColorSpace;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;texture.generateMipmaps=true;texture.needsUpdate=true;if(activeName!==name){texture.dispose();bitmap.close?.();return;}if(activeTexture){activeTexture.image?.close?.();activeTexture.dispose();}activeTexture=texture;uniforms.image.value=texture;uniforms.bounds.value.set(...d.bounds);uniforms.mode.value=d.mode;camera.position.set(0,0,Math.max(...d.bounds)*2.8);controls.target.set(0,0,0);controls.update();document.querySelector('#model-info').textContent=`高分辨率纹理 · ${d.geometry}`;status.textContent='连续三维发射/吸收体积 · 可旋转查看';}
  catch(error){status.textContent='体积载入失败';errorBox.textContent=error.message;errorBox.hidden=false;}}

function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.left=-w/Math.max(1,h);camera.right=w/Math.max(1,h);camera.top=1;camera.bottom=-1;camera.updateProjectionMatrix();uniforms.aspect.value=w/Math.max(1,h);uniforms.orthoHalfHeight.value=1/camera.zoom;}window.addEventListener('resize',resize);resize();
function animate(){requestAnimationFrame(animate);controls.update();camera.updateMatrixWorld();const q=camera.quaternion;uniforms.origin.value.copy(camera.position);uniforms.right.value.set(1,0,0).applyQuaternion(q);uniforms.up.value.set(0,1,0).applyQuaternion(q);uniforms.forward.value.set(0,0,-1).applyQuaternion(q);uniforms.orthoHalfHeight.value=1/camera.zoom;renderer.render(renderScene,renderCamera);}animate();const params=new URLSearchParams(location.search);const initialObject=params.get('object');selectObject(details[initialObject]?initialObject:'半人马座 A').then(()=>{const view=params.get('view');if(view in views)applyView(view);});
