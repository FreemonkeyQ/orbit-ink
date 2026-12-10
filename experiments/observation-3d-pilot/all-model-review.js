(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const canvas = $('view'), ctx = canvas.getContext('2d', {alpha: false});
  const picker = $('object');
  const labels = {planet:'行星',moon:'卫星',star:'恒星',neutronstar:'中子星',nebula:'星云',galaxy:'星系',cluster:'星团',region:'星区',probe:'探测器',blackhole:'黑洞',quasar:'类星体',belt:'碎屑盘',comet:'彗星',dwarf:'矮星系',asteroid:'小行星'};
  let manifest, sources = new Map(), record, yaw = .35, pitch = 1.1, zoom = 1, frame = 0, dragging = null;
  const nebulaTurnLimit=.24, clamp=(n,min,max)=>Math.max(min,Math.min(max,n));

  function select(name) {
    record = manifest?.objects?.[name];
    if (!record) return;
    yaw = .35; pitch = 1.1; zoom = record.representation === 'volume' ? 3.8 : 1;
    $('name').textContent = name;
    $('kind').textContent = labels[record.kind] || record.kind;
    $('geometry').textContent = `三维表示：${record.representation === 'volume' ? '体积密度场' : record.representation === 'sphere' ? '球面' : '三角网格'} · 深度为结构推断${['nebula','region','galaxy'].includes(record.kind)?' · 旋转限幅 ±14°':''}`;
    const info = window.CelestialVolume?.info?.(name);
    const reference = info?.referenceSource || record.source;
    $('source').textContent = reference ? `当前颜色 / 形态参考：${reference}` : '当前结构依据：任务公开结构资料与简化模型';
    const items = sources.get(name) || [];
    $('citations').innerHTML = items.length ? `<p>公开来源</p><ul>${items.map(item => `<li><a href="${item.url}" target="_blank" rel="noreferrer">${item.label}</a></li>`).join('')}</ul>` : '';
    $('state').textContent = '加载模型…';
  }

  function resize() {
    const rect = canvas.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.max(1, Math.round(rect.width * dpr)), height = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== width || canvas.height !== height) {canvas.width = width; canvas.height = height;}
  }

  function render() {
    frame = requestAnimationFrame(render);
    if (!record) return;
    resize();
    const w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#02060b'; ctx.fillRect(0, 0, w, h);
    const bounds = {x:0,y:0,w,h}, state = {yaw,pitch,deepZoom:zoom,w,h};
    let drawn = false;
    if (record.representation === 'volume') drawn = window.CelestialVolume?.draw(ctx,state,bounds,record) || false;
    else drawn = window.Universe3D?.drawFocused(ctx,state,record,bounds,performance.now()/1000) || false;
    const info = window.CelestialVolume?.info?.(record.name);
    if (drawn) {
      const origin = info?.geometryOrigin || record.geometryOrigin;
      const sourceType = origin?.startsWith('observation') ? '公开观测图约束 · 推断深度' : 'AI / 程序化参考 · 推断深度';
      $('state').textContent = `${sourceType}${info?.backend ? ' · ' + info.backend : ''}`;
      const reference = info?.referenceSource || record.source;
      $('source').textContent = reference ? `当前颜色 / 形态参考：${reference}${info?.grid ? ` · ${info.grid.join(' × ')} 体素` : ''}` : '当前结构依据：任务公开结构资料与简化模型';
    } else $('state').textContent = '正在读取三维数据…';
  }

  picker.addEventListener('change', () => select(picker.value));
  $('reset').addEventListener('click', () => {yaw=.35;pitch=1.1;zoom=record?.representation==='volume'?3.8:1;});
  canvas.addEventListener('pointerdown', event => {dragging={x:event.clientX,y:event.clientY};canvas.setPointerCapture(event.pointerId);});
  canvas.addEventListener('pointermove', event => {
    if (!dragging) return;
    const dx=event.clientX-dragging.x,dy=event.clientY-dragging.y;dragging={x:event.clientX,y:event.clientY};
    if(['nebula','region','galaxy'].includes(record?.kind)){
      yaw=clamp(yaw+dx*.008,.35-nebulaTurnLimit,.35+nebulaTurnLimit);
      pitch=clamp(pitch+dy*.008,1.1-nebulaTurnLimit,1.1+nebulaTurnLimit);
    }else{yaw+=dx*.008;pitch=clamp(pitch+dy*.008,.1,3.04);}
  });
  canvas.addEventListener('pointerup', () => {dragging=null;});
  canvas.addEventListener('pointercancel', () => {dragging=null;});
  canvas.addEventListener('wheel', event => {event.preventDefault();zoom=Math.max(.25,Math.min(5,zoom*Math.exp(-event.deltaY*.001)));},{passive:false});
  window.addEventListener('resize',resize);

  Promise.all([
    fetch('assets/celestial-volumes.json').then(response => response.json()),
    fetch('assets/reconstructions-v1/catalog.json').then(response => response.json())
  ]).then(([data,catalog]) => {
    manifest=data;
    sources=new Map(catalog.objects.map(item=>[item.key,item.sources||[]]));
    for (const [name,entry] of Object.entries(manifest.objects)) {
      const option=document.createElement('option');option.value=name;option.textContent=`${name} · ${labels[entry.kind]||entry.kind}`;picker.append(option);
    }
    picker.value='环状星云' in manifest.objects?'环状星云':picker.options[0]?.value;
    select(picker.value);resize();render();
  }).catch(error => {$('state').textContent=`模型目录加载失败：${error.message}`;});
})();
