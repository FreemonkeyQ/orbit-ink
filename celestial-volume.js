(() => {
  'use strict';
  const volumes = new Map(), contexts = new WeakMap(), active = new Map(), references = new Map();
  const workerSource = new URL('celestial-volume-worker.js', document.currentScript?.src || document.baseURI).href;
  let manifest = {objects: {}}, revision = 0;
  const vertex = 'attribute vec2 position; varying vec2 uv; void main(){uv=position*.5+.5;gl_Position=vec4(position,0.,1.);}';
  const sampling = `vec4 layer(vec2 p,float z){vec2 cell=vec2(mod(z,tiles),floor(z/tiles));vec2 pixel=cell*grid.xy+p*(grid.xy-1.)+.5;return texture2D(atlas,pixel/(grid.xy*tiles));}
    vec4 sampleVolume(vec3 p){vec3 q=(p/box+1.)*.5;q.y=1.-q.y;if(any(lessThan(q,vec3(0.)))||any(greaterThan(q,vec3(1.))))return vec4(0.);float z=q.z*(grid.z-1.);return mix(layer(q.xy,floor(z)),layer(q.xy,min(grid.z-1.,floor(z)+1.)),fract(z));}
    vec4 sampleNearest(vec3 p){vec3 q=(p/box+1.)*.5;q.y=1.-q.y;if(any(lessThan(q,vec3(0.)))||any(greaterThan(q,vec3(1.))))return vec4(0.);return layer(q.xy,clamp(floor(q.z*(grid.z-1.)+.5),0.,grid.z-1.));}`;
  const fragment = `precision highp float;
    varying vec2 uv;uniform sampler2D atlas;uniform vec3 box;uniform mat3 inverseRotation;
    uniform vec3 grid;uniform float tiles,aspect,focal,referenceMode,physical,separated;uniform sampler2D referenceImage;uniform vec4 referenceRect;
    ${sampling}
    vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    float opticalEmission(vec3 p){if(referenceMode>1.5&&referenceMode<2.5&&abs(p.z)>.14)return 0.;vec4 value=sampleVolume(p);return max(value.r,max(value.g,value.b))*value.a;}
    // A single depth-anchored reference coordinate prevents smearing colour through thickness.
    vec4 referenceColour(vec3 origin,vec3 ray,float start,float step){
      if(referenceMode<.5)return vec4(1.);float peak=0.,distance=start+step*.5;
      for(int j=0;j<112;j++){float t=start+(float(j)+.5)*step;float light=opticalEmission(origin+ray*t);if(light>peak){peak=light;distance=t;}}
      if(peak<=0.)return vec4(1.);
      float left=opticalEmission(origin+ray*(distance-step)),right=opticalEmission(origin+ray*(distance+step)),curve=left-2.*peak+right;
      if(curve<-.000001)distance+=clamp(.5*(left-right)/curve,-.5,.5)*step;
      if(referenceMode>1.5&&referenceMode<2.5&&abs(ray.z)>.00001){float a=(-.14-origin.z)/ray.z,b=(.14-origin.z)/ray.z;distance=clamp(distance,min(a,b),max(a,b));}
      vec3 p=origin+ray*distance;vec2 q=(p.xy/box.xy+1.)*.5;q.y=1.-q.y;q=referenceRect.xy+q*referenceRect.zw;return texture2D(referenceImage,q);
    }
    vec4 detailed(vec3 p,vec4 value,vec4 color){if(referenceMode<.5||(referenceMode>1.5&&referenceMode<2.5&&abs(p.z)>.14))return value;if(referenceMode>2.5){value.rgb=color.rgb*color.a;return value;}value.rgb*=color.rgb*color.a;return value;}
    void main(){vec3 origin=inverseRotation*vec3(0.,0.,3.2);vec3 ray=inverseRotation*normalize(vec3((uv.x*2.-1.)*aspect,uv.y*2.-1.,-focal));
      vec3 safe=sign(ray+vec3(.00000001))*max(abs(ray),vec3(.00001));vec3 near=(-box-origin)/safe,far=(box-origin)/safe;
      vec3 lo=min(near,far),hi=max(near,far);float start=max(0.,max(lo.x,max(lo.y,lo.z))),end=min(hi.x,min(hi.y,hi.z));
      if(end<=start){gl_FragColor=vec4(0.);return;}vec4 result=vec4(0.);
      if(separated>.5){float step=(end-start)/96.;float peak=0.,peakDepth=start;
        for(int i=0;i<96;i++){vec3 point=origin+ray*(start+(float(i)+.5)*step);vec4 value=sampleNearest(point);float weight=(1.-result.a)*max(value.r,max(value.g,value.b));if(weight>peak){peak=weight;peakDepth=start+(float(i)+.5)*step;}float extinction=1.-exp(-value.a*step*12.);result.rgb+=(1.-result.a)*value.rgb*step*3.;result.a+=(1.-result.a)*extinction;if(result.a>.995)break;}
        if(referenceMode>3.5&&peak>0.){vec3 p=origin+ray*peakDepth;vec2 q=(p.xy/box.xy+1.)*.5;q.y=1.-q.y;q=referenceRect.xy+clamp(q,0.,1.)*referenceRect.zw;result.rgb=pow(texture2D(referenceImage,q).rgb,vec3(2.2))*result.a;}
        float coverage=max(result.a,clamp(max(result.rgb.r,max(result.rgb.g,result.rgb.b))*1.4,0.,1.));vec3 mapped=pow(vec3(aces(result.rgb*1.12)),vec3(1./2.2));gl_FragColor=vec4(mapped*coverage,coverage);return;
      }
      float step=(end-start)/112.;vec4 color=referenceColour(origin,ray,start,step);
      for(int i=0;i<112;i++){vec3 point=origin+ray*(start+(float(i)+.5)*step);vec4 value=detailed(point,sampleVolume(point),color);float opacity=1.-exp(-value.a*step*13.);if(physical>.5){result.rgb+=(1.-result.a)*value.rgb*value.a*step*13.;}else{result.rgb+=(1.-result.a)*value.rgb*opacity;}result.a+=(1.-result.a)*opacity;if(result.a>.995)break;}
      gl_FragColor=vec4(min(result.rgb*1.12,vec3(result.a)),result.a);
    }`;
  const starVertex = `attribute vec3 position,tint;attribute float size;uniform mat3 inverseRotation;uniform float focal,aspect,viewportHeight;varying vec3 point,color;
    void main(){point=position;color=tint;vec3 p=vec3(dot(inverseRotation[0],position),dot(inverseRotation[1],position),dot(inverseRotation[2],position));float depth=3.2-p.z;gl_Position=vec4(p.x*focal/(depth*aspect),p.y*focal/depth,0.,1.);gl_PointSize=clamp(size*focal/depth*viewportHeight,1.,10.);}`;
  const starFragment = `precision highp float;uniform sampler2D atlas;uniform vec3 box,grid;uniform float tiles;uniform mat3 inverseRotation;varying vec3 point,color;
    ${sampling}
    void main(){vec2 q=gl_PointCoord-.5;float r=dot(q,q);if(r>.25)discard;vec3 origin=inverseRotation*vec3(0.,0.,3.2);vec3 delta=point-origin;float distance=length(delta);vec3 ray=delta/distance;
      vec3 safe=sign(ray+vec3(.00000001))*max(abs(ray),vec3(.00001));vec3 a=(-box-origin)/safe,b=(box-origin)/safe,lo=min(a,b),hi=max(a,b);float start=max(0.,max(lo.x,max(lo.y,lo.z))),end=min(distance,min(hi.x,min(hi.y,hi.z))),step=max(0.,end-start)/32.,opticalDepth=0.;
      for(int i=0;i<32;i++)opticalDepth+=sampleVolume(origin+ray*(start+(float(i)+.5)*step)).a*step*13.;float opacity=.85*exp(-r*20.-opticalDepth);gl_FragColor=vec4(color*opacity,opacity);
    }`;
  const splitVertex = `#version 300 es
    in vec2 position;out vec2 uv;void main(){uv=position*.5+.5;gl_Position=vec4(position,0.,1.);}`;
  const splitFragment = `#version 300 es
    precision highp float;precision highp sampler3D;in vec2 uv;out vec4 result;uniform sampler3D volume;uniform sampler2D referenceImage;uniform vec3 box;uniform mat3 inverseRotation;uniform float aspect,focal,useReference;uniform vec4 referenceRect;
    vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec3 origin=inverseRotation*vec3(0.,0.,3.2);vec3 ray=inverseRotation*normalize(vec3((uv.x*2.-1.)*aspect,uv.y*2.-1.,-focal));
      vec3 safe=sign(ray+vec3(.00000001))*max(abs(ray),vec3(.00001));vec3 near=(-box-origin)/safe,far=(box-origin)/safe;
      vec3 lo=min(near,far),hi=max(near,far);float start=max(0.,max(lo.x,max(lo.y,lo.z))),end=min(hi.x,min(hi.y,hi.z));
      if(end<=start){result=vec4(0.);return;}
      float step=(end-start)/96.;vec3 color=vec3(0.);float trans=1.,peak=0.,peakDepth=start;
      for(int i=0;i<96;i++){vec3 p=origin+ray*(start+(float(i)+.5)*step);vec3 q=clamp((p/box+1.)*.5,0.,1.);q.y=1.-q.y;vec4 voxel=texture(volume,q);float weight=trans*max(voxel.r,max(voxel.g,voxel.b));if(weight>peak){peak=weight;peakDepth=start+(float(i)+.5)*step;}color+=trans*voxel.rgb*step*3.;trans*=exp(-voxel.a*step*12.);if(trans<.02)break;}
      if(useReference>.5&&peak>0.){vec3 p=origin+ray*peakDepth;vec2 q=(p.xy/box.xy+1.)*.5;q.y=1.-q.y;q=referenceRect.xy+clamp(q,0.,1.)*referenceRect.zw;color=pow(texture(referenceImage,q).rgb,vec3(2.2));}
      float coverage=max(1.-trans,clamp(max(color.r,max(color.g,color.b))*1.4,0.,1.));
      result=vec4(pow(aces(color*1.12),vec3(1./2.2))*coverage,coverage);
    }`;
  const splitStarVertex = `#version 300 es
    in vec3 position,tint;in float size;uniform mat3 inverseRotation;uniform float focal,aspect,viewportHeight;out vec3 color;
    void main(){color=tint;vec3 p=vec3(dot(inverseRotation[0],position),dot(inverseRotation[1],position),dot(inverseRotation[2],position));float depth=3.2-p.z;gl_Position=vec4(p.x*focal/(depth*aspect),p.y*focal/depth,0.,1.);gl_PointSize=clamp(size*focal/depth*viewportHeight,1.,10.);}`;
  const splitStarFragment = `#version 300 es
    precision highp float;in vec3 color;out vec4 result;
    void main(){vec2 d=gl_PointCoord-.5;float r=dot(d,d);if(r>.25)discard;float a=exp(-r*20.);result=vec4(color*a,a);}`;
  function changed() {revision++; window.CelestialUI?.invalidate?.();}
  function get(name) {return manifest.objects[name] || null;}
  function reference(entry) {
    if(entry.split) {if(!entry.source)return null;}
    else if(entry.colourMapping==='voxel-xyz')return null;
    if(!entry.split&&((entry.name!=='银河系中心'&&!['galaxy','nebula','cluster','region'].includes(entry.kind))||['奥尔特云','日球层顶'].includes(entry.name)))return null;
    const path=entry.colourReference||entry.source;if(!path)return null;
    let item=references.get(path);
    if(!item){const image=new Image();item={image,ready:false};references.set(path,item);image.decoding='async';image.onload=()=>{item.ready=true;changed();};image.onerror=()=>{item.failed=true;changed();};image.src=path;}
    references.delete(path);references.set(path,item);while(references.size>8)references.delete(references.keys().next().value);
    return item.ready?item.image:null;
  }
  function has(name) {return get(name)?.representation === 'volume';}
  function load(name, highEnergy = false) {
    const base = get(name);
    if (base?.representation !== 'volume') return null;
    const energy = highEnergy && !!base.highEnergy;
    const key = energy ? name + '::fermi' : name;
    const entry = energy ? {...base, ...base.highEnergy, highEnergyEnabled: true} : base;
    active.set(name, key);
    let volume = volumes.get(key);
    if (!volume) {
      volume = {key, entry, loading: true, data: null, error: null, version: 0, generated: false, fallback: false};
      volumes.set(key, volume);
      const loadFallback = () => fetch(entry.path).then(response => {
        if (!response.ok) throw Error('三维体积加载失败');
        return response.blob();
      }).then(async blob => {
        const stream = blob.stream().pipeThrough(new DecompressionStream('gzip'));
        const data = new Uint8Array(await new Response(stream).arrayBuffer());
        if (data.byteLength !== entry.byteLength) throw Error('三维体积数据长度不符');
        if (volume.generated) return;
        volume.data = data; volume.entry = {...entry, split: false}; volume.fallback = true; volume.loading = false; volume.version++; changed();
      }).catch(error => {if (!volume.generated) {volume.error = error.message; volume.loading = false; changed();}});
      if (entry.generator && !entry.hero && !entry.highEnergyEnabled && window.CelestialVolumeGenerator) {
        reference(entry);
        loadFallback();
        window.CelestialVolumeGenerator.generate(entry).then(result => {
          if (!result) return;
          volume.data = result.data;
          volume.entry = {...entry, source: result.referenceSource || entry.source, referenceSource: result.referenceSource || entry.source, geometryOrigin: result.geometryOrigin, grid: result.grid, bounds: result.bounds, byteLength: result.byteLength, physical: true, generated: true, split: !!result.split, stars: result.stars || entry.stars, referenceRect: result.referenceRect};
          volume.generated = true; volume.fallback = false; volume.loading = false; volume.error = null; volume.version++; changed();
        }).catch(error => {volume.generatedError = error.message;});
      } else {
        loadFallback();
      }
    }
    volumes.delete(key); volumes.set(key, volume);
    while (volumes.size > 3) {
      const old = [...volumes.keys()].find(other => other !== key && !volumes.get(other).loading);
      if (!old) break;
      volumes.delete(old);
    }
    return volume.data ? volume : null;
  }
  function rotation(yaw, pitch) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    return [[cy, sy * sp, sy * cp], [0, cp, -sp], [-sy, cy * sp, cy * cp]];
  }
  function inverse(matrix) {return matrix[0].map((_, i) => matrix.map(row => row[i]));}
  function init() {
    const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl', {alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true});
    if (!gl) return {canvas, gl: null, frames: new Map()};
    function shader(type, source) {
      const shader = gl.createShader(type); gl.shaderSource(shader, source); gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {const message = gl.getShaderInfoLog(shader); gl.deleteShader(shader); throw Error(message);}
      return shader;
    }
    const program = gl.createProgram(), vs = shader(gl.VERTEX_SHADER, vertex), fs = shader(gl.FRAGMENT_SHADER, fragment);
    gl.attachShader(program, vs); gl.attachShader(program, fs); gl.linkProgram(program);
    gl.deleteShader(vs); gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const attribute = gl.getAttribLocation(program, 'position'); gl.enableVertexAttribArray(attribute); gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0);
    const uniforms = Object.fromEntries(['atlas', 'box', 'inverseRotation', 'grid', 'tiles', 'aspect', 'focal', 'referenceImage', 'referenceMode', 'physical', 'separated', 'referenceRect'].map(name => [name, gl.getUniformLocation(program, name)]));
    const state = {canvas, gl, program, uniforms, buffer, attribute, textures: new Map(), colours: new Map(), stars: new Map(), frames: new Map()};
    state.initStars = () => {
      const program = gl.createProgram(), vs = shader(gl.VERTEX_SHADER, starVertex), fs = shader(gl.FRAGMENT_SHADER, starFragment);
      gl.attachShader(program, vs); gl.attachShader(program, fs); gl.linkProgram(program); gl.deleteShader(vs); gl.deleteShader(fs);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
      return {program, attributes: Object.fromEntries(['position', 'tint', 'size'].map(name => [name, gl.getAttribLocation(program, name)])),
        uniforms: Object.fromEntries(['atlas', 'box', 'grid', 'tiles', 'inverseRotation', 'focal', 'aspect', 'viewportHeight'].map(name => [name, gl.getUniformLocation(program, name)]))};
    };
    canvas.addEventListener('webglcontextlost', event => {event.preventDefault(); state.gl = null;});
    canvas.addEventListener('webglcontextrestored', () => {state.restore = true;});
    return state;
  }
  function initSplit() {
    const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', {alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true});
    if (!gl) return null;
    function compile(type, source) {
      const shader = gl.createShader(type); gl.shaderSource(shader, source); gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {const message = gl.getShaderInfoLog(shader); gl.deleteShader(shader); throw Error(message);}
      return shader;
    }
    const program = gl.createProgram(), vs = compile(gl.VERTEX_SHADER, splitVertex), fs = compile(gl.FRAGMENT_SHADER, splitFragment);
    gl.attachShader(program, vs); gl.attachShader(program, fs); gl.linkProgram(program); gl.deleteShader(vs); gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    return {canvas, gl, program, buffer, attribute: gl.getAttribLocation(program, 'position'), textures: new Map(), colours: new Map(), stars: new Map(), starProgram: null,
      uniforms: Object.fromEntries(['volume', 'referenceImage', 'referenceRect', 'useReference', 'box', 'inverseRotation', 'aspect', 'focal'].map(name => [name, gl.getUniformLocation(program, name)]))};
  }
  function initSplitStars(split) {
    const gl = split.gl;
    function compile(type, source) {
      const shader = gl.createShader(type); gl.shaderSource(shader, source); gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {const message = gl.getShaderInfoLog(shader); gl.deleteShader(shader); throw Error(message);}
      return shader;
    }
    const program = gl.createProgram(), vs = compile(gl.VERTEX_SHADER, splitStarVertex), fs = compile(gl.FRAGMENT_SHADER, splitStarFragment);
    gl.attachShader(program, vs); gl.attachShader(program, fs); gl.linkProgram(program); gl.deleteShader(vs); gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    return {program, attributes: Object.fromEntries(['position', 'tint', 'size'].map(name => [name, gl.getAttribLocation(program, name)])),
      uniforms: Object.fromEntries(['inverseRotation', 'focal', 'aspect', 'viewportHeight'].map(name => [name, gl.getUniformLocation(program, name)]))};
  }
  function upload3D(split, volume, key) {
    if (split.textures.has(key)) return split.textures.get(key);
    const gl = split.gl, [nx, ny, nz] = volume.entry.grid, texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_3D, texture); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, nx, ny, nz, 0, gl.RGBA, gl.UNSIGNED_BYTE, volume.data);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);
    if (gl.getError() !== gl.NO_ERROR) {gl.deleteTexture(texture); throw Error('三维纹理上传失败');}
    while (split.textures.size >= 2) {const old = split.textures.keys().next().value; gl.deleteTexture(split.textures.get(old)); split.textures.delete(old);}
    split.textures.set(key, texture); return texture;
  }
  function splitColourTexture(split, image) {
    if (split.colours.has(image)) return split.colours.get(image);
    const gl = split.gl, texture = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texture); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    while (split.colours.size >= 2) {const old = split.colours.keys().next().value; gl.deleteTexture(split.colours.get(old)); split.colours.delete(old);}
    split.colours.set(image, texture); return texture;
  }
  function renderSplit(split, volume, matrix, focal, aspect, width, height, colour) {
    const gl = split.gl, u = split.uniforms;
    if (split.canvas.width !== width) split.canvas.width = width;
    if (split.canvas.height !== height) split.canvas.height = height;
    gl.viewport(0, 0, width, height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    const texture = upload3D(split, volume, volume.key + ':' + (volume.version || 0));
    gl.useProgram(split.program); gl.bindBuffer(gl.ARRAY_BUFFER, split.buffer); gl.enableVertexAttribArray(split.attribute); gl.vertexAttribPointer(split.attribute, 2, gl.FLOAT, false, 0, 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_3D, texture);
    const referenceTexture = colour ? splitColourTexture(split, colour) : null;
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, referenceTexture);
    gl.uniform1i(u.volume, 0); gl.uniform1i(u.referenceImage, 1); gl.uniform1f(u.useReference, referenceTexture ? 1 : 0);
    gl.uniform4fv(u.referenceRect, volume.entry.referenceRect || [0, 0, 1, 1]); gl.uniform3fv(u.box, volume.entry.bounds); gl.uniform1f(u.aspect, aspect); gl.uniform1f(u.focal, focal);
    gl.uniformMatrix3fv(u.inverseRotation, false, new Float32Array(matrix[0].map((_, i) => matrix.map(row => row[i])).flat()));
    gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (volume.entry.stars?.length) {
      const stars = split.starProgram ||= initSplitStars(split), key = volume.key + ':' + (volume.version || 0);
      let buffer = split.stars.get(key);
      if (!buffer) {
        buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(volume.entry.stars.flat()), gl.STATIC_DRAW);
        while (split.stars.size >= 2) {const old = split.stars.keys().next().value; gl.deleteBuffer(split.stars.get(old)); split.stars.delete(old);}
        split.stars.set(key, buffer);
      }
      gl.useProgram(stars.program); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      for (const [name, size, offset] of [['position', 3, 0], ['tint', 3, 12], ['size', 1, 24]]) {
        const attribute = stars.attributes[name]; gl.enableVertexAttribArray(attribute); gl.vertexAttribPointer(attribute, size, gl.FLOAT, false, 28, offset);
      }
      gl.uniformMatrix3fv(stars.uniforms.inverseRotation, false, new Float32Array(matrix[0].map((_, i) => matrix.map(row => row[i])).flat()));
      gl.uniform1f(stars.uniforms.focal, focal); gl.uniform1f(stars.uniforms.aspect, aspect); gl.uniform1f(stars.uniforms.viewportHeight, height);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.POINTS, 0, volume.entry.stars.length); gl.disable(gl.BLEND);
    }
    if (gl.getError() !== gl.NO_ERROR) throw Error('WebGL2 体积绘制失败');
  }
  function upload(state, volume, name) {
    if (state.textures.has(name)) return state.textures.get(name);
    const gl = state.gl, [nx, ny, nz] = volume.entry.grid, tiles = Math.ceil(Math.sqrt(nz));
    const width = nx * tiles, height = ny * tiles, pixels = new Uint8Array(width * height * 4);
    for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) {
      const source = (z * ny + y) * nx * 4, target = ((Math.floor(z / tiles) * ny + y) * width + (z % tiles) * nx) * 4;
      pixels.set(volume.data.subarray(source, source + nx * 4), target);
    }
    const texture = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texture); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (gl.getError() !== gl.NO_ERROR) {gl.deleteTexture(texture); throw Error('三维纹理上传失败');}
    while (state.textures.size >= 3) {const old = state.textures.keys().next().value; gl.deleteTexture(state.textures.get(old)); state.textures.delete(old);}
    state.textures.set(name, texture); return texture;
  }
  function drawStars(state, volume, matrix, focal, aspect, height) {
    if (!volume.entry.stars?.length) return;
    const gl = state.gl, program = state.starProgram ||= state.initStars(), u = program.uniforms;
    let buffer = state.stars.get(volume.key + ':' + (volume.version || 0));
    if (!buffer) {
      buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(volume.entry.stars.flat()), gl.STATIC_DRAW);
      while (state.stars.size >= 3) {const old = state.stars.keys().next().value; gl.deleteBuffer(state.stars.get(old)); state.stars.delete(old);}
      state.stars.set(volume.key + ':' + (volume.version || 0), buffer);
    }
    gl.useProgram(program.program); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    for (const [name, size, offset] of [['position', 3, 0], ['tint', 3, 12], ['size', 1, 24]]) {
      const attribute = program.attributes[name]; gl.enableVertexAttribArray(attribute); gl.vertexAttribPointer(attribute, size, gl.FLOAT, false, 28, offset);
    }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, state.textures.get(volume.key + ':' + (volume.version || 0)));
    gl.uniform1i(u.atlas, 0); gl.uniform3fv(u.box, volume.entry.bounds); gl.uniform3fv(u.grid, volume.entry.grid);
    gl.uniform1f(u.tiles, Math.ceil(Math.sqrt(volume.entry.grid[2]))); gl.uniform1f(u.focal, focal); gl.uniform1f(u.aspect, aspect); gl.uniform1f(u.viewportHeight, height);
    gl.uniformMatrix3fv(u.inverseRotation, false, new Float32Array(matrix[0].map((_, i) => matrix.map(row => row[i])).flat()));
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.POINTS, 0, volume.entry.stars.length); gl.disable(gl.BLEND);
  }
  function colourTexture(state,image) {
    if(state.colours.has(image))return state.colours.get(image);
    const gl=state.gl,texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    if(gl.getError()!==gl.NO_ERROR){gl.deleteTexture(texture);throw Error('高清体积颜色上传失败');}
    while(state.colours.size>=3){const old=state.colours.keys().next().value;gl.deleteTexture(state.colours.get(old));state.colours.delete(old);}
    state.colours.set(image,texture);return texture;
  }
  function cacheFrame(state, key, width, height, pixels) {
    const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d'), image = ctx.createImageData(width, height);
    image.data.set(pixels); ctx.putImageData(image, 0, 0);
    while (state.frames.size >= 4) state.frames.delete(state.frames.keys().next().value);
    state.frames.set(key, canvas); return canvas;
  }
  function submitCPU(state, job) {
    state.busy = true;
    const message = {name: job.name, key: job.key, matrix: job.matrix, focal: job.focal, width: job.width, height: job.height};
    if (!state.sent.has(job.name)) message.field = {data: job.volume.data, entry: job.volume.entry};
    state.sent.delete(job.name); state.sent.set(job.name, true);
    while (state.sent.size > 3) state.sent.delete(state.sent.keys().next().value);
    state.worker.postMessage(message);
  }
  function cpu(state, volume, matrix, focal, width, height, key, name) {
    state.latest = {volume, matrix, focal, width, height, key, name};
    if (state.frames.has(key)) return state.frames.get(key);
    if (typeof Worker === 'function' && !state.workerFailed) {
      if (!state.worker) {
        try {
          state.worker = new Worker(workerSource); state.sent = new Map();
          state.worker.onmessage = event => {
            const result = event.data, firstFrame = !state.lastFrame; state.busy = false;
            if (result.needField) state.sent.delete(result.name);
            else {
              const canvas = cacheFrame(state, result.key, result.width, result.height, new Uint8ClampedArray(result.pixels));
              state.lastFrame = {name: result.name, canvas};
              const rendered = volumes.get(result.name); if (rendered) rendered.cpuMs = result.elapsedMs;
            }
            const next = state.latest;
            if (next && !state.frames.has(next.key)) submitCPU(state, next);
            if (firstFrame) changed();
          };
          state.worker.onerror = () => {state.worker.terminate(); state.worker = null; state.workerFailed = true; state.busy = false; changed();};
        } catch {state.workerFailed = true;}
      }
      if (state.worker) {
        if (!state.busy) submitCPU(state, state.latest);
        return state.lastFrame?.name === name ? state.lastFrame.canvas : null;
      }
    }
    const pixels = window.CelestialVolumeCPU.render(volume.data, volume.entry, matrix, focal, width, height);
    return cacheFrame(state, key, width, height, pixels);
  }
  function draw(ctx, s, bounds, record) {
    const name = record.artKey || record.name, volume = load(name, s.galaxyHighEnergy === true);
    if (!volume) return false;
    let state = contexts.get(ctx.canvas);
    if (!state || state.restore) {
      if (state?.worker) {state.worker.onmessage = null; state.worker.onerror = null; state.worker.terminate();}
      try {state = init();} catch (error) {volume.gpuError = error.message; state = {canvas: null, gl: null, frames: new Map()};}
      contexts.set(ctx.canvas, state);
    }
    const yaw = (s.yaw ?? .35) - .35, pitch = (s.pitch ?? 1.1) - 1.1;
    const matrix = inverse(rotation(yaw, pitch)), aspect = bounds.w / bounds.h, box = volume.entry.bounds;
    const focal = 3.2 * .78 / Math.max(box[1], box[0] / aspect) * Math.max(.2, s.deepZoom || 1);
    // A reference photograph is a projection from one observing direction.
    // Applying it after a large camera turn creates the familiar pasted-image
    // slab. Use it only near the recorded orientation; elsewhere show volume.
    const referenceView = Math.cos(yaw) * Math.cos(pitch) > .8;
    const colour=referenceView?reference(volume.entry):null,pose=[volume.key,yaw,pitch,focal,bounds.w,bounds.h,volume.version||0,colour?.src||''].join('/');
    const cap = state.gl || (volume.entry.split && !state.splitUnavailable) ? (window.innerWidth < 760 ? 1024 : 2048) : 112;
    const pixelRatio = state.gl || (volume.entry.split && !state.splitUnavailable) ? Math.min(2, window.devicePixelRatio || 1) : 1;
    const scale = Math.min(pixelRatio, cap / bounds.w, cap / bounds.h);
    let width = Math.max(24, Math.round(bounds.w * scale)), height = Math.max(24, Math.round(bounds.h * scale));
    let image;
    if (volume.entry.split && !state.splitUnavailable) {
      if (!state.split) {
        try {state.split = initSplit();} catch (error) {volume.gpuError = error.message;}
        if (!state.split) state.splitUnavailable = true;
        else state.splitFrame = null;
      }
      if (state.split) {
        try {
          const splitFrame = pose + '/' + width + '/' + height;
          if (state.splitFrame !== splitFrame) {renderSplit(state.split, volume, matrix, focal, aspect, width, height, colour); state.splitFrame = splitFrame;}
          image = state.split.canvas; volume.backend = 'WebGL2 3D volume raymarch'; volume.renderWidth = width; volume.referenceWidth = colour?.naturalWidth || 0;
        } catch (error) {volume.gpuError = error.message; state.splitUnavailable = true; state.split = null;}
      }
    }
    if (!image && state.gl) {
      try {
        const gl = state.gl, u = state.uniforms,frameKey=pose+'/'+width+'/'+height+'/'+(colour?.src||'');
        if(state.gpuFrame!==frameKey){
        if (state.canvas.width !== width) state.canvas.width = width;
        if (state.canvas.height !== height) state.canvas.height = height;
        gl.viewport(0, 0, width, height);
        gl.useProgram(state.program); gl.bindBuffer(gl.ARRAY_BUFFER, state.buffer); gl.enableVertexAttribArray(state.attribute); gl.vertexAttribPointer(state.attribute, 2, gl.FLOAT, false, 0, 0);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, upload(state, volume, volume.key + ':' + (volume.version || 0)));
        gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,colour?colourTexture(state,colour):state.textures.get(volume.key));
        gl.uniform1i(u.referenceImage,1);gl.uniform1f(u.referenceMode,volume.entry.split?(colour?4:0):(colour?(name==='银河系中心'?2:volume.entry.generated?3:1):0));gl.uniform1f(u.physical,volume.entry.physical?1:0);gl.uniform1f(u.separated,volume.entry.split?1:0);gl.uniform4fv(u.referenceRect,volume.entry.referenceRect||[0,0,1,1]);
        gl.uniform1i(u.atlas, 0); gl.uniform3fv(u.box, box); gl.uniform3fv(u.grid, volume.entry.grid);
        gl.uniform1f(u.tiles, Math.ceil(Math.sqrt(volume.entry.grid[2]))); gl.uniform1f(u.aspect, aspect); gl.uniform1f(u.focal, focal);
        gl.uniformMatrix3fv(u.inverseRotation, false, new Float32Array(matrix[0].map((_, i) => matrix.map(row => row[i])).flat()));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        drawStars(state, volume, matrix, focal, aspect, height);
        if (gl.getError() !== gl.NO_ERROR) throw Error('三维体积绘制失败');
        state.gpuFrame=frameKey;
        }
        image = state.canvas; volume.backend = 'WebGL volume raymarch';volume.renderWidth=width;volume.referenceWidth=colour?.naturalWidth||0;
      } catch (error) {state.gl = null; volume.gpuError = error.message;}
    }
    if (!image) {
      width = Math.min(typeof Worker === 'function' && !state.workerFailed ? 112 : 64, width); height = Math.max(24, Math.round(width / aspect));
      const key = [volume.key, Math.round(yaw / .045), Math.round(pitch / .045), Math.round(focal / .04), width, height].join('/');
      image = cpu(state, volume, matrix, focal, width, height, key, volume.key);
      if (!image) return false;
      volume.backend = state.worker ? 'Canvas volume raymarch worker' : 'Canvas volume raymarch';
    }
    ctx.save(); ctx.fillStyle = '#020406'; ctx.fillRect(bounds.x, bounds.y, bounds.w, bounds.h);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(image, bounds.x, bounds.y, bounds.w, bounds.h); ctx.restore();
    return true;
  }
  function project(name, s, bounds, point) {
    const entry=get(name);if(!entry)return null;
    const matrix=rotation((s.yaw??.35)-.35,(s.pitch??1.1)-1.1),p=matrix.map(row=>row[0]*point[0]+row[1]*point[1]+row[2]*point[2]);
    const aspect=bounds.w/bounds.h,focal=3.2*.78/Math.max(entry.bounds[1],entry.bounds[0]/aspect)*Math.max(.2,s.deepZoom||1),factor=focal/(3.2-p[2])*bounds.h/2;
    return {x:bounds.x+bounds.w/2+p[0]*factor,y:bounds.y+bounds.h/2-p[1]*factor,depth:p[2]};
  }
  function info(name) {
    const base = get(name), live = volumes.get(active.get(name) || name), entry = live?.entry || base, ref = entry?.source ? references.get(entry.source) : null;
    return entry ? {representation: entry.representation, reconstruction: entry.reconstruction || null, colourMapping: entry.colourMapping || 'reference-projection', physical: !!entry.physical, split: !!entry.split, generated: !!entry.generated, fallback: !!live?.fallback, stellarClumps: entry.stars?.length || 0, grid: entry.grid || null, bounds: entry.bounds || null, varianceXYZ: entry.varianceXYZ || null, geometryOrigin: entry.geometryOrigin, highEnergy: !!entry.highEnergyEnabled, backend: live?.backend || null, ready: entry.representation === 'volume' ? !!live?.data : true, error: live?.error || live?.generatedError || null, gpuError: live?.gpuError || null, referenceSource: entry.source || null, referenceReady: !!ref?.ready, referenceFailed: !!ref?.failed, cpuMs: live?.cpuMs || null, renderWidth:live?.renderWidth||0,referenceWidth:live?.referenceWidth||0,cacheSize: volumes.size} : null;
  }
  window.CelestialVolume = {get, has, load, draw, info, project, revision: () => revision, rotation};
  fetch('assets/celestial-volumes.json').then(response => {if (!response.ok) throw Error('三维目录不可用'); return response.json();}).then(data => {manifest = data; changed();}).catch(() => {changed();});
})();
