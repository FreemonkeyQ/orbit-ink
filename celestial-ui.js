(() => {
  'use strict';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const number = v => Number.isFinite(v) ? v.toLocaleString('zh-CN', {maximumSignificantDigits: 5}) : '未知';
  const typeName={star:'恒星',planet:'行星',moon:'天然卫星',cluster:'星团 / 星系群',galaxy:'星系',nebula:'星云',blackhole:'黑洞',neutronstar:'中子星',region:'空间结构',quasar:'类星体'};
  const statusName={confirmed:'已确认',candidate:'候选',disputed:'存在争议'};
  const images = new Map();
  let manifest = {
    '地球':{path:'assets/earth.jpg',title:'阿波罗 17 号拍摄的地球',credit:'NASA Johnson Space Center / Apollo 17 crew',source:'https://www.nasa.gov/image-article/blue-marble-view-from-apollo-17/',license:'NASA media guidelines',kind:'observation',wavelength:'可见光',width:1000,height:1000},
    '月球':{path:'assets/moon.jpg',title:'LRO 月球观测拼图',credit:'NASA GSFC / Arizona State University',source:'https://science.nasa.gov/resource/lunar-near-side/',license:'NASA media guidelines',kind:'observation',wavelength:'可见光',width:560,height:560}
  }, revision = 0, key = '';
  fetch('assets/celestial-media.json').then(r => {if (!r.ok) throw Error('观测图清单不可用'); return r.json();}).then(data => {manifest = {...manifest,...data}; revision++;}).catch(() => {revision++;});
  function metadata(name) {return manifest[name] || (name==='M87'&&manifest['室女座星系团']?.title.includes('M87')?manifest['室女座星系团']:null);}
  function texture(name) {
    const entry = metadata(name); if (!entry) return null;
    if (!images.has(name)) {
      if (images.size >= 6) images.delete(images.keys().next().value);
      const img = new Image(); img.decoding = 'async'; img.onload = () => {revision++;}; img.onerror = () => {revision++;}; img.src = entry.path;
      images.set(name, img);
    }
    const img = images.get(name);
    return img.complete && img.naturalWidth > 0 ? img : null;
  }
  window.CelestialMedia = {get: metadata, texture, info: () => ({count: Object.keys(manifest).length, cacheSize: images.size, revision})};
  function links(list = []) {
    return list.map(source => typeof source === 'string' ? {url: source, label: '资料来源'} : source).filter(source => /^https?:\/\//.test(source.url || '')).map(source => `<a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.label || source.instrument || '资料来源')}</a>`).join('');
  }
  function members(record) {
    const structure = record.structure || window.DeepData?.structures?.[record.name];
    const children = structure?.members || structure?.satellites || [];
    if (record.solarKey && window.SolarBodies?.children) return window.SolarBodies.children(record.solarKey);
    const solarKey = window.SolarBodies?.keyFor?.(record.name);
    return solarKey && window.SolarBodies?.children ? window.SolarBodies.children(solarKey) : children;
  }
  function photoHTML(record) {
    const entry = metadata(record.name);
    if (!entry) return '<p class="celestial-note">暂无获许可的独立观测影像；当前为结构示意，不代表直接拍摄的地表。</p>';
    return `<figure class="celestial-photo"><button type="button" data-photo="${esc(record.name)}" aria-label="放大${esc(record.name)}观测影像"><img src="${esc(entry.path)}" alt="${esc(entry.title)}" loading="lazy" decoding="async" width="${entry.width}" height="${entry.height}"></button><figcaption>${esc(entry.kind === 'artist-concept' ? '艺术家重建' : '观测影像')} · ${esc(entry.wavelength || '公开影像')}<br>${esc(entry.credit)}</figcaption></figure>`;
  }
  function artHTML(record) {
    const key = record.artKey || record.name, entry = window.CelestialArt?.get?.(key), image = entry?.assets?.subject;
    if (!image) return '';
    return `<figure class="celestial-photo"><button type="button" data-art="${esc(key)}" aria-label="放大${esc(record.name)}二维颜色参考"><img src="${esc(image.path)}" alt="${esc(record.name)} · AI 艺术重建" loading="lazy" decoding="async" width="${image.width}" height="${image.height}"></button><figcaption>AI 颜色与形态参考 · 二维图片<br>立体模型采用真实体积或网格；未观测深度为艺术推断。</figcaption></figure>`;
  }
  function showArt(name) {
    const entry = window.CelestialArt?.get?.(name), image = entry?.assets?.subject;
    if (!image) return;
    const dialog = document.getElementById('celestial-image-dialog'), img = dialog.querySelector('img');
    img.src = image.path; img.alt = entry.name + ' · AI 艺术重建';
    dialog.querySelector('h2').textContent = entry.name + ' · 二维颜色参考';
    dialog.querySelector('figcaption').innerHTML = 'AI 二维颜色参考 · 立体模型请在主画布环绕查看<br>' + links(entry.sources || []);
    if (!dialog.open) dialog.showModal();
  }
  function content(record, planet = null, scene = null) {
    const galactic=!!scene?.galaxyLens&&record.name==='银河系中心'&&!planet;
    const dossier = window.DeepData?.dossiers?.[record.name] || {};
    const sys = record.system || window.DeepData?.systems?.[record.name];
    const structure = record.structure || window.DeepData?.structures?.[record.name];
    const wp = window.OrbitRules?.waypoints?.find(p => p.name === record.name);
    const distanceLy = wp ? Math.hypot(wp.x, wp.y, wp.z) / window.OrbitRules.LY : null;
    const rows = [];
    if (planet) {
      rows.push(['半径 / 地球', number(planet.radiusEarth) + (planet.radiusOrigin === 'estimated' ? '（估算）' : '')], ['质量 / 地球', number(planet.massEarth) + (planet.massKind === 'minimum' ? '（下限）' : '')], ['半长轴', number(planet.au) + ' AU'], ['公转周期', number(planet.days) + ' 天'], ['温度', Number.isFinite(planet.temp) ? number(planet.temp) + (planet.tempKind === 'effective' ? ' K（模型有效温度，非地表温度）' : ' K（平衡温度估算）') : '未知'], ['发现', String(planet.year ?? '未知')], ['状态', planet.status === 'confirmed' ? '已确认' : planet.status === 'disputed' ? '存在争议' : '候选/待确认']);
    } else {
      if (dossier.distanceKind === 'lookback-time-not-distance' && Number.isFinite(dossier.lookbackYears)) rows.push(['光传播回望时间',number(dossier.lookbackYears)+' 年（不是当前距离）']);
      else if (Number.isFinite(sys?.distanceLy)) rows.push(['宿主距离',number(sys.distanceLy)+' 光年']);
      else if (distanceLy != null) rows.push([galactic?'太阳至银河系中心':'路线参考距离',number(distanceLy)+' 光年（参考数量级）']);
      if (sys) rows.push(['恒星温度', number(sys.star.temp) + ' K'], ['恒星半径', number(sys.star.radiusSolar) + ' R☉'], ['行星目录', sys.planets.length + ' 颗（状态见各行星）']);
      if(galactic)rows.push(['银河恒星盘参考直径',number(structure.diameterLy)+' 光年（边界依定义）'],['费米气泡高度','银盘上下各约25,000光年 · γ射线结构示意']);
      else if (record.radiusKm > 0) rows.push([['galaxy','nebula','cluster','region'].includes(record.kind) ? '代表尺度 / 半径' : '半径', number(record.radiusKm) + ' km']);
      if (structure?.massSolar) rows.push(['质量', number(structure.massSolar) + ' M☉']);
      if (structure?.periodSeconds) rows.push(['实际自转周期', number(structure.periodSeconds) + ' 秒（动画降速示意）']);
      if (record.name === '地球' || record.name === '月球') rows.push(['地月平均距离', '384,400 km · 约 30.1 个地球直径'], ['地月直径比', '3.67 : 1 · 卫星轨道按真实距离']);
    }
    const heading = planet ? `${record.name} ${planet.key}` : galactic ? '银河系' : record.name;
    const geometry = window.CelestialVolume?.get?.(planet ? heading : record.artKey || record.name);
    if (geometry) rows.push(['三维表示', {volume: 'XYZ 密度体 · 光线步进', sphere: '真实球体 · 球面材质', mesh: '实体三角网格'}[geometry.representation]]);
    const fact = planet ? `${planet.type}。地表、云层、海洋均为艺术家构想，宜居带不等于已发现生命或海洋。` : record.fact;
    const features = dossier.features || [];
    const observations = dossier.observations || [];
    const children = sys ? [] : members(record);
    let html = `<h2>${esc(heading)}</h2><p class="celestial-type">${esc(galactic ? '棒旋星系' : planet ? statusName[planet.status] || '系外行星' : record.type || typeName[record.kind] || record.kind)}${galactic ? ' · Milky Way' : record.en ? ' · ' + esc(record.en) : ''}</p><p class="celestial-fact">${esc(fact)}</p><dl class="celestial-metrics">${rows.map(([label,value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;
    if (features.length) html += `<details open><summary>已知结构与发现</summary><ul>${features.map(f => `<li>${esc(typeof f === 'string' ? f : f.text || f.name)}</li>`).join('')}</ul></details>`;
    if (sys && !planet) html += `<details open><summary>行星 · 点击检视</summary><div class="celestial-members">${sys.planets.map((p,i) => `<button type="button" data-planet="${i}"><strong>${esc(record.name)} ${esc(p.key)}</strong><span>${esc(p.type)} · ${p.status === 'confirmed' ? '已确认' : p.status === 'disputed' ? '争议' : '候选'} · ${number(p.au)} AU</span></button>`).join('')}</div></details>`;
    if (children.length && !planet) html += `<details open><summary>${record.kind === 'cluster' ? '代表性成员（非完整成员星表）' : '成员与子结构'}</summary><div class="celestial-members">${children.map((member,i) => `<button type="button" data-member="${i}"><strong>${esc(member.name)}</strong><span>${esc(typeName[member.kind] || '子结构')}${member.foreground ? ' · 前景，不属于同一距离群' : ''}</span></button>`).join('')}</div></details>`;
    if (observations.length) html += `<details><summary>人类观测史 · ${observations.length} 项</summary><ol class="celestial-observations">${observations.map(o => `<li><strong>${esc(o.instrument || '仪器详情见来源')}${o.year ? ' · ' + esc(o.year) : ''}</strong><p>${esc(o.result)}</p>${o.wavelength ? '<small>' + esc(o.wavelength) + '</small>' : ''}</li>`).join('')}</ol></details>`;
    else if (record.missions?.length) html += `<details><summary>人类探测任务</summary><ul>${record.missions.map(m => `<li>${esc(m)}</li>`).join('')}</ul></details>`;
    const solarKey=record.solarKey||window.SolarBodies?.keyFor?.(record.name);
    const material=solarKey?window.SolarBodies?.mapInfo?.(solarKey):null;
    if(material?.credit&&!planet)html+=`<p class="celestial-note">球面纹理：${esc(material.credit)}。${material.ready?'已加载全球拼接/重建纹理；颜色与缺测区域可能有增强或补绘，不是实时影像。':material.loading?'全球纹理加载中，暂显示程序化表面。':'暂用程序化表面，不冒充实测地表。'}</p>`;
    html += artHTML(planet ? {name: heading} : record);
    html += photoHTML(planet ? {name: heading} : record);
    if (dossier.uncertainty || structure?.layoutKind || planet) html += `<p class="celestial-note">${esc(planet ? '未测参数显示未知；未测半径的图标只用于辨识，不是半径测量。' : dossier.uncertainty || '成员位置与尺寸为压缩布局，不是实测三维全图。')}</p>`;
    const sources = [...(planet?.sources || []), ...(sys?.sources || []), ...(record.sources || []), ...(dossier.sources || [])];
    html += `<details class="celestial-sources"><summary>来源与核对日期${dossier.checkedAt ? ' · ' + esc(dossier.checkedAt) : ''}</summary><div>${links(sources)}${dossier.sourceAccess ? '<p class="celestial-note">'+esc(dossier.sourceAccess)+'</p>' : ''}</div></details>`;
    return html;
  }
  function showPhoto(name) {
    const entry = metadata(name); if (!entry) return;
    const dialog = document.getElementById('celestial-image-dialog');
    const img = dialog.querySelector('img'); img.src = entry.path; img.alt = entry.title;
    dialog.querySelector('h2').textContent = name;
    dialog.querySelector('figcaption').innerHTML = `${esc(entry.title)}<br>${esc(entry.credit)} · ${esc(entry.wavelength || '')}<br>${links([{url: entry.source, label: '原始发布与许可'}])}`;
    if (!dialog.open) dialog.showModal();
  }
  function mount(container, record, scene = null) {
    const sys = record.system || window.DeepData?.systems?.[record.name];
    const planet = scene && Number.isInteger(scene.deepSelection) ? sys?.planets[scene.deepSelection] : null;
    const focusWithin=container.contains(document.activeElement);
    container.innerHTML = content(record, planet, scene);
    container.scrollTop=0;
    if(focusWithin){const heading=container.querySelector('h2');heading.tabIndex=-1;heading.focus({preventScroll:true});}
    container.querySelectorAll('[data-planet]').forEach(button => {button.onclick = () => {
      const canvas = document.getElementById('space');
      if (!scene) {const i = window.Cosmos.route.indexOf(record); window.Cosmos.cameraCommand(canvas, 'body', i);}
      window.Cosmos.cameraCommand(canvas, 'planet', Number(button.dataset.planet));
      const utility = document.getElementById('utility-dialog'); if (utility.open) utility.close();
    };});
    container.querySelectorAll('[data-member]').forEach(button => {button.onclick = () => {
      const member = members(record)[Number(button.dataset.member)];
      window.Cosmos.cameraCommand(document.getElementById('space'), 'member', member);
      const utility = document.getElementById('utility-dialog'); if (utility.open) utility.close();
    };});
    container.querySelectorAll('[data-photo]').forEach(button => {button.onclick = () => showPhoto(button.dataset.photo);});
    container.querySelectorAll('[data-art]').forEach(button => {button.onclick = () => showArt(button.dataset.art);});
  }
  function update(s) {
    const panel = document.getElementById('celestial-dossier'); if (!panel) return;
    const focus = s.mode === 'body' ? s.body : s.mode === 'expedition' && ['planet','body'].includes(s.expedition?.stage) ? s.expedition.subject : null;
    const inspect = Number.isInteger(focus) || s.mode === 'body' && !!s.deepObject;
    document.body.classList.toggle('celestial-inspection', inspect);
    panel.hidden = !inspect;
    if (!inspect) {key = ''; s.deepBounds = null; return;}
    const record = s.deepObject || window.Cosmos.route[focus];
    const mobile = s.w < 760;
    const panelWidth = mobile ? s.w - 24 : Math.min(360, s.w * .32);
    const panelHeight = mobile ? Math.min(s.h * .35, 330) : s.h - 156;
    s.deepBounds = mobile ? {x: 12, y: 112, w: s.w - 24, h: Math.max(130, s.h - panelHeight - 174)} : {x: 16, y: 96, w: s.w - panelWidth - 56, h: s.h - 156};
    if(document.body.classList.contains('ui-hidden'))s.deepBounds={x:16,y:16,w:s.w-32,h:s.h-32};
    const next = `${record.name}/${s.deepSelection ?? ''}/${s.galaxyLens?1:0}/${revision}`;
    if (next !== key) {key = next; mount(panel, record, s);}
  }
  const photoDialog = document.getElementById('celestial-image-dialog');
  if (photoDialog) {
    photoDialog.querySelector('[data-close]').onclick = () => photoDialog.close();
    photoDialog.addEventListener('click', e => {if (e.target === photoDialog) photoDialog.close();});
  }
  function timelineHTML() {
    const entries = window.DeepData?.timeline || [];
    return `<details class="celestial-timeline"><summary>人类观测里程碑 · ${entries.length} 项</summary><ol>${entries.map((entry,i) => `<li><button type="button" data-milestone="${i}">${esc(entry.year)} · ${esc(entry.title || entry.event || entry.label)}</button></li>`).join('')}</ol></details>`;
  }
  function bindTimeline(container) {
    container.querySelectorAll('[data-milestone]').forEach(button => {button.onclick = () => {
      const entry = window.DeepData.timeline[Number(button.dataset.milestone)];
      const index = window.Cosmos.route.findIndex(record => record.name === entry.routeName);
      if (index >= 0) window.Cosmos.cameraCommand(document.getElementById('space'), 'chart-body', index);
      document.getElementById('utility-dialog').close();
    };});
  }
  window.CelestialUI = {update, mount, content, photoHTML, artHTML, showPhoto, showArt, timelineHTML, bindTimeline, members,invalidate:()=>{revision++;}};
})();
