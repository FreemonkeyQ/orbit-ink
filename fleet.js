(function () {
  'use strict';
  const protocol = location.protocol;
  const networkPage = protocol === 'http:' || protocol === 'https:';
  // The shared airspace is opt-in: only a page served by the Node service carries this marker.
  // A statically hosted copy has none, so it never probes for a service and stays local.
  const networkAllowed = !!document.querySelector('meta[name="orbit-ink-network"][content="on"]');
  const previewPage = /\/api\/(?:openmotion\/)?games\/[^/]+\/play(?:\/|$)/i.test(location.pathname);
  const autoConnect = networkPage && networkAllowed && !previewPage;
  // Where a shared airspace is reachable from this page. A page served by the Node service
  // reaches it on the same origin. A file:// copy can still point at a local dev server. A
  // statically hosted copy has none at all, so it never shows an entry link.
  const roomURL = networkPage ? new URL('/', location.href) : new URL('http://localhost:4173/');
  const inviteable = !networkPage;
  let config, ui, connection, ownId = '', token = '', service = '', world = null, freshIdentity = false;
  let status = '', stream = null, lastEvent = 0, lastStreamAttempt = 0, failures = 0;
  let checking = false, watch = 0, retry = 0, reconnectDelay = 1500, redrawTimer = 0;
  let actionQueue = Promise.resolve(), openPulseBatch = null, controlledId = '';
  // Accounts and ships are separate, so a signed-in pilot may own no ship yet. Fall back to
  // the first ship they own, then to the account id.
  const currentId = () => controlledId
    || world?.pilots?.find(p => (p.ownerId||p.id) === ownId)?.id
    || ownId;
  let selected = '', zoom = 1, panX = 0, panY = 0;
  let inviteStatus = 0;
  const rows = new Map();
  const LEADERBOARD_KEY = 'orbit-ink.leaderboard.v1';
  const LEADERBOARD_VIEW_KEY = 'orbit-ink.leaderboard.view.v1';
  let leaderboard = null, leaderboardView = 'fleet';
  const leaderboardRows = new Map();
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const activeCam = () => ({ focus: selected || currentId(), zoom, panX, panY });
  const isOnline = () => status === 'online';
  const phases = { ready: '整备中', playing: '航行中', flying: '航行中', paused: '已暂停', won: '已完赛', win: '已完赛', finished: '已完赛', loss: '已超时', lost: '已超时', timeout: '已超时', idle: '整备中', returned: '已返航' };
  function element(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function button(text, cls, handler, label) {
    const node = element('button',cls,text);
    node.type = 'button'; node.onclick = handler;
    if (label) { node.setAttribute('aria-label',label); node.title = label; }
    return node;
  }
  function flightStat(cls, label) {
    const node = element('span',cls+' flight-stat');
    node.append(element('small','flight-stat-label',label),element('span','flight-stat-value'));
    return node;
  }
  function setFlightStats(pilot, distance, speed, duration) {
    const labels = window.OrbitRules.flightLabels(pilot);
    distance.lastElementChild.textContent = labels.distance;
    speed.lastElementChild.textContent = labels.speed;
    duration.lastElementChild.textContent = labels.duration;
    return '累计航程 '+labels.distance+'，速度 '+labels.speed+'，飞行时间 '+labels.duration;
  }
  function setCamera(change = {}) {
    if (Number.isFinite(change.zoom)) zoom = clamp(change.zoom,1e-22,64);
    if (Number.isFinite(change.panX)) panX = change.panX;
    if (Number.isFinite(change.panY)) panY = change.panY;
    const info = window.Cosmos?.cameraInfo?.(document.getElementById('space'));
    if (ui && info) {
      ui.scale.textContent=info.scaleText;
      ui.scale.title=info.mode==='expedition'?'统一航图的缩放倍率':info.mode==='solar'?'太阳系导航示意':'每个屏幕像素对应的投影距离';
      ui.cameraTitle.textContent=({solar:'太阳系全景',expedition:'远征全图',leg:'航段全景',near:'飞船近景',map:'星图浏览',body:'天体检视',leg3d:'三维航段',near3d:'三维近景'})[info.mode] || '星图浏览';
    }
    return activeCam();
  }
  function focus(id) {
    if (!world || !world.pilots.some(p => p.id === id)) return false;
    selected = id;
    window.Cosmos?.cameraCommand?.(document.getElementById('space'),'follow',id);
    setCamera({panX:0,panY:0}); draw(); return true;
  }
  function joinLink() {
    try {
      const url = new URL(world && world.joinUrl || roomURL.href);
      if (['https:','http:'].includes(url.protocol) && !url.username && !url.password) return url;
    } catch {}
    return roomURL;
  }
  async function invite() {
    const url = joinLink(), local = /^(localhost|127(?:\.\d+){3}|\[::1\])$/i.test(url.hostname);
    const suffix = local ? ' · 此链接仅本机可用' : '';
    clearTimeout(inviteStatus);
    let copied = false;
    // Expose the usable URL immediately, including when the browser waits for clipboard permission.
    ui.address.value = url.href; ui.address.hidden = false;
    ui.inviteNote.textContent = '邀请地址已就绪' + suffix;
    try { await navigator.clipboard.writeText(url.href); copied = true; } catch {
      ui.address.value = url.href; ui.address.hidden = false; ui.address.focus(); ui.address.select();
      try { copied = document.execCommand('copy'); } catch {}
    }
    if (copied) {
      ui.address.hidden = true; ui.copy.focus({preventScroll:true});
      ui.inviteNote.textContent = '已复制邀请链接' + suffix;
    } else ui.inviteNote.textContent = '请复制上方邀请链接' + suffix;
    inviteStatus = setTimeout(() => {ui.inviteNote.textContent = '';}, 5000);
  }
  function mountCamera() {
    const stage=document.getElementById('space');
    if(!stage || stage.parentElement.querySelector('.fk-viewport-controls'))return;
    const command=(mode,id)=>window.Cosmos?.cameraCommand?.(stage,mode,id);
    const minus = button('−','fk-zoom',()=>command('out'),'缩小星图');
    const plus = button('+','fk-zoom',()=>command('in'),'放大星图');
    const controls=element('div','fk-camera-controls fk-viewport-controls map-tools');
    controls.setAttribute('role','group');
    controls.setAttribute('aria-label','星图缩放');
    controls.append(minus,plus);
    stage?.parentElement.append(controls);
  }
  function mountLeaderboard() {
    if (leaderboard) return;
    const aside = document.getElementById('sky-leaderboard');
    if (!aside) return;
    const tab = element('button','lb-tab');
    tab.type = 'button';
    tab.innerHTML = window.inkIcon('rank') + '<span class="lb-tab-label">舰队排名</span><b class="lb-tab-rank" hidden></b>';
    tab.setAttribute('aria-expanded','false');
    tab.setAttribute('aria-controls','lb-panel');
    const panel = element('section','lb-panel'); panel.id = 'lb-panel';
    const head = element('header','lb-head'), heading = element('div','lb-heading');
    heading.innerHTML = window.inkIcon('rank') + '<div class="lb-titles"><h2>舰队排名</h2><small>LIVE FLEET</small></div>';
    const collapse = element('button','lb-collapse');
    collapse.type = 'button';
    collapse.innerHTML = window.inkIcon('collapse');
    collapse.setAttribute('aria-label','折叠排行榜'); collapse.title = '折叠排行榜';
    head.append(heading,collapse);
    const statusLine = element('p','lb-status','连接共享航线中…');
    const views = element('div','lb-views');
    views.setAttribute('role','group');
    views.setAttribute('aria-label','排行榜视图');
    const fleetView = button('舰队排名','lb-view',()=>setLeaderboardView('fleet'),'查看舰队排名');
    const mineView = button('我的舰队','lb-view',()=>setLeaderboardView('mine'),'查看我的飞船');
    fleetView.dataset.view='fleet'; mineView.dataset.view='mine';
    fleetView.setAttribute('aria-pressed','true'); mineView.setAttribute('aria-pressed','false');
    views.append(fleetView,mineView);
    const list = element('ol','lb-list'); list.setAttribute('aria-label','实时舰队排名，点击可追踪飞船');
    const empty = element('p','lb-empty','等待舰队数据…'); empty.hidden = true;
    const foot = element('footer','lb-foot'), count = element('span','lb-count','');
    const more = element('button','lb-more');
    more.type = 'button';
    more.innerHTML = '完整排名' + window.inkIcon('arrow');
    foot.append(count,more);
    panel.append(head,statusLine,views,list,empty,foot);
    aside.replaceChildren(tab,panel);
    aside.hidden = false;
    tab.onclick = () => setLeaderboardOpen(true);
    collapse.onclick = () => setLeaderboardOpen(false);
    more.onclick = () => document.getElementById('open-fleet')?.click();
    leaderboard = {aside,tab,panel,status:statusLine,list,empty,count,rank:tab.querySelector('.lb-tab-rank'),views:{fleet:fleetView,mine:mineView}};
    let stored = null, storedView = null;
    try { stored = localStorage.getItem(LEADERBOARD_KEY); storedView = localStorage.getItem(LEADERBOARD_VIEW_KEY); } catch {}
    if (storedView === 'mine' || storedView === 'fleet') setLeaderboardView(storedView, true);
    setLeaderboardOpen(stored === null ? matchMedia('(min-width: 731px)').matches : stored === 'true', true);
  }
  function setLeaderboardView(view, initial) {
    if (!leaderboard || !['fleet','mine'].includes(view)) return;
    leaderboardView = view;
    if (!initial) try { localStorage.setItem(LEADERBOARD_VIEW_KEY, view); } catch {}
    for (const [key, node] of Object.entries(leaderboard.views)) node.setAttribute('aria-pressed', String(key === view));
    draw();
  }
  function setLeaderboardOpen(open, initial) {
    if (!leaderboard) return;
    leaderboard.aside.dataset.open = String(open);
    leaderboard.tab.hidden = open;
    leaderboard.panel.hidden = !open;
    leaderboard.tab.setAttribute('aria-expanded', String(open));
    leaderboard.tab.setAttribute('aria-label', open ? '折叠舰队排行榜' : '展开舰队排行榜');
    if (initial) return;
    try { localStorage.setItem(LEADERBOARD_KEY,String(open)); } catch {}
    if (open) draw();
  }
  function mount() {
    mountCamera();
    mountLeaderboard();
    const panel = document.getElementById('fleet-panel');
    if (!panel || ui) return;
    panel.classList.add('fk-panel','panel');
    const head = element('div','fk-head'), heading = element('div','fk-heading');
    heading.append(element('span','fk-emblem','◎'), element('h2','','共享舰队'), element('span','fk-caption','LIVE FLEET'));
    const copy = button('复制邀请链接 ↗','fk-control fk-copy',invite);
    head.append(heading,copy);
    const statusLine = element('div','fk-statusline'), statusText = element('span','fk-status'), counts = element('span','fk-counts');
    const retryButton = button('重新连接','fk-link',() => {clearTimeout(retry); attempt();});
    const entry = element('a','fk-link fk-entry','进入共享空域 ↗'); entry.href = roomURL.href;
    statusLine.append(statusText,counts,retryButton,entry);
    const table = element('div','fk-board');
    const labels = element('div','fk-labels');
    const labelNames = ['排名','飞行器','累计航程','速度','飞行时间'];
    for (const label of labelNames) labels.append(element('span','',label));
    const list = element('div','fk-list'); list.setAttribute('aria-label','实时舰队排名，点击可追踪飞船');
    table.append(labels,list);
    const camera = element('div','fk-camera'), cameraTitle = element('span','fk-tracking');
    const scale = element('span','fk-scale','');
    camera.append(cameraTitle,scale);
    const address = element('input','fk-address'); address.readOnly = true; address.hidden = true; address.setAttribute('aria-label','邀请链接');
    const inviteNote = element('div','fk-invite-note'); inviteNote.setAttribute('aria-live','polite');
    panel.replaceChildren(head,statusLine,table,camera,address,inviteNote);
    ui = {panel,copy,statusText,counts,retryButton,entry,table,list,camera,cameraTitle,scale,address,inviteNote};
  }
  // Pilot-facing identity lives on the owner, not the vessel. Practice mode has one local user.
  const profileOf = pilot => world ? (world.profiles?.[pilot.ownerId] || null) : (config?.profile?.() || null);
  function draw() {
    if (!ui) return;
    const synced = isOnline(), haveSnapshot = world !== null;
    const pilots=world?.pilots || config?.practicePilots?.() || [];
    const controlled=haveSnapshot?currentId():config?.practiceId?.();
    const tracking=haveSnapshot?selected || controlled:config?.practiceFocus?.() || controlled;
    const me = pilots.find(p => p.id === controlled), observed = pilots.find(p => p.id === tracking);
    ui.panel.dataset.connection = status;
    const messages = {connecting:'连接共享航线中…',online:'实时同步',reconnecting:'重新连接中 · 排名待更新',offline:haveSnapshot?'共享航线离线 · 等待恢复':'本机试飞排名'};
    ui.statusText.textContent = messages[status] || '连接共享航线中…';
    ui.counts.textContent = synced ? new Set(pilots.filter(p => p.online).map(p => p.ownerId || p.id)).size + ' 人在线' + (me?.rank ? '　·　当前飞船第 '+me.rank+' 名' : '') : status==='offline' && !haveSnapshot ? pilots.length+' 艘飞船' : '';
    ui.retryButton.hidden = status !== 'offline' || !autoConnect;
    ui.entry.hidden = !inviteable || synced || status === 'connecting'; ui.table.hidden = !haveSnapshot && (status==='connecting' || !pilots.length); ui.copy.hidden = !synced;
    ui.camera.hidden = false; ui.cameraTitle.textContent = '追踪　' + (observed?.name || observed?.ship?.name || '我的飞船');
    const ids = new Set();
    const ordered = [...pilots].sort((a,b) => window.OrbitRules.compareTravel(a,b) || String(a.id).localeCompare(String(b.id)));
    drawLeaderboard(ordered, controlled, tracking, haveSnapshot, synced, me);
    ordered.forEach((pilot, i) => {
      ids.add(pilot.id);
      let row = rows.get(pilot.id);
      if (!row) {
        const node = button('','fk-row',() => {
          if (!world) {config?.onPracticeFocus?.(pilot.id);return;}
          if (focus(pilot.id)) document.querySelector('.viewport')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'center'});
        }), place=element('b','fk-place'), avatar=element('span','fk-avatar'), vessel=element('span','fk-vessel'),
          text=element('span','fk-vessel-text'), name=element('b','fk-name'), detail=element('small','fk-detail'),
          distance=flightStat('fk-distance','累计航程'), speed=flightStat('fk-speed','速度'), duration=flightStat('fk-duration','飞行时间');
        text.append(name,detail); vessel.append(avatar,text); node.append(place,vessel,distance,speed,duration);
        row={node,place,avatar,name,detail,distance,speed,duration,mark:null}; rows.set(pilot.id,row);
      }
      const {node,place,avatar,name,detail,distance,speed,duration}=row;
      const shipName = pilot.name || pilot.ship?.name || '无名飞行器';
      const owner = profileOf(pilot);
      const label = owner?.fleetName || (owner?.username ? owner.username+'舰队' : shipName);
      const username = owner?.username || '未设置用户名';
      const mark = owner ? owner.avatar : -1;
      if (mark !== row.mark) { row.mark = mark; avatar.innerHTML = owner ? window.OrbitAvatars.svg(owner.avatar) : ''; avatar.hidden = !owner; }
      place.textContent = pilot.rank ? String(pilot.rank).padStart(2,'0') : '—';
      name.textContent = label + (pilot.id === controlled ? ' · 当前' : !haveSnapshot || pilot.ownerId === ownId ? ' · 我的' : '');
      detail.textContent = username;
      const stats = setFlightStats(pilot,distance,speed,duration);
      node.setAttribute('aria-label','追踪'+label+'，第'+(pilot.rank || '—')+'名，'+stats);
      node.setAttribute('aria-pressed',String(pilot.id === tracking));
      if (ui.list.children[i] !== node) ui.list.insertBefore(node,ui.list.children[i] || null);
    });
    for (const [id,row] of rows) if (!ids.has(id)) {row.node.remove(); rows.delete(id);}
    setCamera();
  }
  function drawLeaderboard(ordered, controlled, tracking, haveSnapshot, synced, me) {
    if (!leaderboard) return;
    leaderboard.aside.dataset.connection = status;
    leaderboard.aside.dataset.view = leaderboardView;
    const messages = {connecting:'连接共享航线中…',online:'实时同步',reconnecting:'重新连接中 · 排名待更新',offline:haveSnapshot?'共享航线离线 · 等待恢复':'本机试飞排名'};
    leaderboard.status.textContent = messages[status] || '连接共享航线中…';
    const online = synced ? new Set(ordered.filter(p => p.online).map(p => p.ownerId || p.id)).size : 0;
    const mineOwner = world ? ownId : 'practice';
    const visible = leaderboardView === 'mine' ? ordered.filter(p => (p.ownerId || p.id) === mineOwner) : ordered;
    const rankNote = me?.rank ? '　·　当前飞船第 ' + me.rank + ' 名' : '';
    leaderboard.count.textContent = leaderboardView === 'mine' ? visible.length + ' 艘我的飞船' + rankNote
      : synced ? online + ' 人在线' + rankNote
      : status === 'offline' && !haveSnapshot ? ordered.length + ' 艘飞船' : '';
    leaderboard.rank.textContent = me?.rank ? '#' + me.rank : '';
    leaderboard.rank.hidden = !me?.rank;
    leaderboard.list.hidden = !visible.length;
    leaderboard.empty.hidden = !!visible.length;
    leaderboard.list.setAttribute('aria-label', leaderboardView === 'mine' ? '我的飞船列表，点击可追踪飞船' : '实时舰队排名，点击可追踪飞船');
    if (!visible.length) {
      leaderboard.empty.textContent = status === 'connecting' ? '连接共享航线中…' : leaderboardView === 'mine' ? '本账号暂无飞船' : '暂无其他飞船';
      return;
    }
    const ids = new Set();
    visible.forEach((pilot, i) => {
      ids.add(pilot.id);
      let row = leaderboardRows.get(pilot.id);
      if (!row) {
        const item = element('li','lb-item'), node = element('button','lb-row');
        node.type = 'button';
        const place = element('b','lb-place'), avatar = element('span','lb-avatar'),
          identity = element('span','lb-identity'), name = element('b','lb-name'),
          detail = element('small','lb-detail'), metrics = element('span','lb-metrics'),
          distance = flightStat('lb-distance','累计航程'), speed = flightStat('lb-speed','速度'), duration = flightStat('lb-duration','飞行时间');
        metrics.append(distance,speed,duration);
        identity.append(name,detail); node.append(place,avatar,identity,metrics); item.append(node);
        node.onclick = () => {
          if (!world) {config?.onPracticeFocus?.(pilot.id);return;}
          focus(pilot.id);
        };
        row = {item,node,place,avatar,name,detail,distance,speed,duration,mark:null}; leaderboardRows.set(pilot.id,row);
      }
      const {item,node,place,avatar,name,detail,distance,speed,duration} = row;
      const shipName = pilot.name || pilot.ship?.name || '无名飞行器';
      const owner = profileOf(pilot);
      const label = owner?.fleetName || (owner?.username ? owner.username+'舰队' : shipName);
      const username = owner?.username || '未设置用户名';
      const mark = owner ? owner.avatar : -1;
      if (mark !== row.mark) { row.mark = mark; avatar.innerHTML = owner ? window.OrbitAvatars.svg(owner.avatar) : ''; avatar.hidden = !owner; }
      place.textContent = pilot.rank ? String(pilot.rank).padStart(2,'0') : '—';
      name.textContent = label + (pilot.id === controlled ? ' · 当前' : leaderboardView === 'fleet' && (!haveSnapshot || pilot.ownerId === ownId) ? ' · 我的' : '');
      detail.textContent = username;
      const stats = setFlightStats(pilot,distance,speed,duration);
      node.setAttribute('aria-label','追踪' + label + '，第' + (pilot.rank || '—') + '名，' + stats);
      node.setAttribute('aria-pressed',String(pilot.id === tracking));
      node.dataset.self = String(pilot.id === controlled);
      if (leaderboard.list.children[i] !== item) leaderboard.list.insertBefore(item,leaderboard.list.children[i] || null);
    });
    for (const [id,row] of leaderboardRows) if (!ids.has(id)) {row.item.remove(); leaderboardRows.delete(id);}
  }
  function setStatus(value) {
    if (status === value) return;
    status=value; draw(); config?.onStatus?.(value);
    window.dispatchEvent(new Event('orbit-fleet-status'));
  }
  function consume(next) {
    if (!next || !Array.isArray(next.pilots)) return false;
    if (world && Number(next.now)<Number(world.now)) return true;
    if (next.base !== undefined) {
      // Full GET/action snapshots may overtake a stream event. They also cover
      // every design change at or before their own timestamp.
      if (!world || world.now < next.base) return false;
      const ships=new Map(world.pilots.map(pilot=>[pilot.id,pilot.ship]));
      const pilots=[];
      for (const row of next.pilots) {
        if (row.ship) pilots.push(row);
        else if (ships.has(row.id)) pilots.push({...row,ship:ships.get(row.id)});
        else return false;
      }
      const {base,...snapshot}=next;
      world={...snapshot,pilots};
    } else world=next;
    const owned=world.pilots.filter(p=>(p.ownerId||p.id)===ownId);
    if (!owned.some(p=>p.id===controlledId)) {
      let last;
      try {last=sessionStorage.getItem('orbit-ink.control.'+ownId) || localStorage.getItem('orbit-ink.control.'+ownId);} catch {}
      // A deleted ship must not leave control dangling on the account id when another
      // owned hull is still flying.
      controlledId=owned.find(p=>p.id===last)?.id || owned[0]?.id || ownId;
    }
    if (selected && !world.pilots.some(p=>p.id===selected)) {selected=currentId(); setCamera({panX:0,panY:0});}
    config.onWorld?.(world);
    if (!redrawTimer) redrawTimer=setTimeout(()=>{redrawTimer=0;draw();},180);
    return true;
  }
  function credential(base, value) {
    const key='orbit-ink.fleet.session.v1.'+base;
    for (const name of ['localStorage','sessionStorage']) {
      try {
        const storage=window[name];
        if (value !== undefined) storage.setItem(key,value);
        else {const stored=storage.getItem(key);if(stored)return stored;}
      } catch {}
    }
    return '';
  }
  async function json(base, path, body, auth = false, timeout = 4000) {
    const controller = new AbortController(), timer=setTimeout(()=>controller.abort(),timeout);
    const headers={Accept:'application/json'};
    if (body !== undefined) headers['Content-Type']='application/json';
    if (auth) headers.Authorization='Bearer '+token;
    try {
      const res=await fetch(base+'/api/fleet/'+path,{method:body===undefined?'GET':'POST',credentials:'include',headers,cache:'no-store',body:body===undefined?undefined:JSON.stringify(body),signal:controller.signal});
      if (!res.ok) {
        const body=await res.json().catch(()=>null);
        const error=new Error(body?.error || '共享空域暂时无法响应（'+res.status+'）');
        error.status=res.status;throw error;
      }
      return await res.json();
    } finally {clearTimeout(timer);}
  }
  function openStream() {
    if (!window.EventSource) return;
    stream?.close();
    lastStreamAttempt=Date.now();
    const source=new EventSource(service+'/api/fleet/events?compact=1',{withCredentials:true});stream=source;
    source.onmessage=e=>{
      if (source!==stream) return;
      try {
        const data=JSON.parse(e.data);
        if (!consume(data.world||data)) {
          // A disconnected stream or missing baseline needs a fresh complete first event.
          openStream();
          return;
        }
        lastEvent=Date.now();failures=0;setStatus('online');
      } catch {}
    };
    source.onerror=()=>{
      if (source!==stream) return;
      stream.close();stream=null;lastEvent=0;setStatus('reconnecting'); tick();
    };
  }
  async function tick() {
    if (checking || !service || !ownId || connection || Date.now()-lastEvent<7000) return;
    checking=true;
    try {
      const data=await json(service,'world',undefined,true);
      if (!consume(data.world||data)) throw new Error('缺少舰队数据');
      failures=0;setStatus('online');
      if (stream?.readyState === 1) lastEvent = Date.now();
      else if (Date.now()-lastStreamAttempt>10000) openStream();
    } catch {
      setStatus('reconnecting');
      if (++failures>=2) {
        clearInterval(watch);watch=0;stream?.close();stream=null;
        queueReconnect();
      }
    } finally {checking=false;}
  }
  function queueReconnect() {
    clearTimeout(retry);
    retry=setTimeout(attempt,reconnectDelay);
    reconnectDelay=Math.min(30000,reconnectDelay*2);
  }
  async function join(base) {
    async function request() {
      const prior=credential(base);
      let joined;
      try { joined=await json(base,'join',{token:prior || undefined,ship:config.ship},false,2500); }
      catch (err) {
        if (!prior || ![401,403].includes(err.status)) throw err;
        joined=await json(base,'join',{ship:config.ship},false,2500);
      }
      if (!joined.id || !joined.token || !Array.isArray(joined.world?.pilots)) throw new Error('缺少舰队身份');
      credential(base,joined.token);
      return joined;
    }
    return navigator.locks ? navigator.locks.request('orbit-ink.join.'+base,request) : request();
  }
  function attempt() {
    if (connection) return connection;
    clearTimeout(retry);clearInterval(watch);watch=0;
    if (!autoConnect) {setStatus('offline');return Promise.resolve(false);}
    const bases=service ? [service] : [location.origin];
    setStatus(ownId?'reconnecting':'connecting');
    connection=(async()=>{
      for (const base of bases) {
        let result;try {result=await join(base);}catch{continue;}
        if (!ownId) freshIdentity = result.created === true;
        service=base;ownId=result.id;token=result.token;failures=0;reconnectDelay=1500;
        stream?.close();stream=null;lastEvent=Date.now();
        consume(result.world);setStatus('online');openStream();
        watch=setInterval(tick,2200);return true;
      }
      setStatus('offline');
      // Only keep retrying a service that has worked before. A first probe that finds
      // nothing means this deployment has no shared airspace; stay in practice mode
      // instead of looping against a port that will never answer. The retry button and
      // returning to the tab both call attempt() again.
      if (ownId) queueReconnect();
      return false;
    })().finally(()=>{connection=null;});
    return connection;
  }
  function requestId() {
    return crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint8Array(16)), x=>x.toString(16).padStart(2,'0')).join('');
  }
  function control(id) {
    if (!world?.pilots.some(p=>p.id===id && (p.ownerId||p.id)===ownId)) return false;
    controlledId=id; selected=id;
    try {sessionStorage.setItem('orbit-ink.control.'+ownId,id);localStorage.setItem('orbit-ink.control.'+ownId,id);} catch {}
    config.onWorld?.(world);draw();
    const stage=document.getElementById('space');
    if(window.Cosmos.cameraInfo(stage)?.mode!=='solar')window.Cosmos.cameraCommand(stage,'follow',id);
    return true;
  }
  function enqueue(payload) {
    const owner=ownId, base=service;
    const work = actionQueue.then(async () => {
      if(openPulseBatch?.payload===payload)openPulseBatch=null;
      if (!isOnline() || ownId!==owner || service!==base) throw new Error('共享连接尚未恢复。');
      for(let attempt=0;;attempt++){
        try {
          const answer=await json(base,'action',payload,true);
          consume(answer.world);
          return answer;
        } catch(error){
          // Only retry a command that the host can identify and replay safely.
          if(!payload.clientRequestId || attempt>=2 || (error.status && error.status!==429 && error.status<500))throw error;
          await new Promise(resolve=>setTimeout(resolve,error.status===429?1500:150*(attempt+1)));
          if(ownId!==owner || service!==base)throw error;
        }
      }
    });
    actionQueue=work.catch(()=>{});
    return work;
  }
  function pulse() {
    const vesselId=currentId();
    if(openPulseBatch?.payload.vesselId===vesselId && openPulseBatch.payload.count<100){
      openPulseBatch.payload.count++;
      return openPulseBatch.result;
    }
    const payload={type:'boost',vesselId,clientRequestId:requestId(),count:1};
    const result=enqueue(payload).then(reply=>reply.boostReceipt);
    openPulseBatch={payload,result};
    return result;
  }
  async function action(type, ship) {
    if (!isOnline()) return false;
    if(type==='boost')return pulse();
    openPulseBatch=null;
    try {
      await enqueue({type,ship,vesselId:currentId()});
      return true;
    } catch {return false;}
  }
  async function createShip(ship, launch, clientRequestId) {
    if (!isOnline()) throw new Error('共享连接尚未恢复，请稍后重试。');
    openPulseBatch=null;
    const result=await enqueue({type:'createShip',ship,launch,clientRequestId});
    if(!control(result.vesselId))throw new Error('新船已保存，正在同步机库。');
    return result.vesselId;
  }
  async function remove(vesselId) {
    if (!isOnline()) throw new Error('共享连接尚未恢复，请稍后重试。');
    if (!world?.pilots.some(p=>p.id===vesselId && (p.ownerId||p.id)===ownId)) throw new Error('这架飞船不属于当前飞行员。');
    openPulseBatch=null;
    await enqueue({type:'deleteShip',vesselId});
    return true;
  }
  function connect(options) {
    config=options||{}; mount();
    if (!ownId && !watch) return attempt();
    if(world)config.onWorld?.(world);config.onStatus?.(status);
    return Promise.resolve(isOnline());
  }
  window.addEventListener('online',()=>{if(config&&!isOnline())attempt();});
  document.addEventListener('visibilitychange',()=>{if(config&&!document.hidden && autoConnect) {if(!watch)attempt();else tick();}});
  async function setProfile(profile) {
    if (!isOnline()) return false;
    try { await enqueue({type:'profile', ...profile}); return true; } catch { return false; }
  }
  window.Fleet={connect,action,requestId,createShip,remove,control,setProfile,refresh:draw,ownerId:()=>ownId,current:()=>world,available:isOnline,network:()=>networkAllowed,fresh:()=>freshIdentity,id:currentId,focusId:()=>selected||currentId(),focus,camera:activeCam,setCamera,leaderboard:()=>!!leaderboard&&!leaderboard.panel.hidden};
}());
