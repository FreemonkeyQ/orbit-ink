(function () {
  'use strict';

  const BOARD_W = 640;
  const BOARD_H = 334;
  const colors = [
    ['月岩白', '#f4efdc'], ['日珥橙', '#ff8249'], ['星芒黄', '#ffd166'],
    ['冰川蓝', '#70c8ff'], ['极光青', '#79e1b5'], ['星云紫', '#bdabff']
  ];
  const geometryCache = new WeakMap();
  const { measure } = window.OrbitHull;

  function defaultShip() {
    return { type: 'falcon', name: '游隼一号', strokes: [] };
  }

  function isCustom(ship) {
    return ship && ship.type === 'drawing' && Array.isArray(ship.strokes);
  }

  function geometry(ship) {
    if (!geometryCache.has(ship)) geometryCache.set(ship, measure(ship.strokes));
    return geometryCache.get(ship);
  }

  function stats(ship) {
    if (!isCustom(ship)) return { speed: 21.6, efficiency: 84, stability: 91 };
    const { speed = 8, efficiency = 0, stability = 0 } = geometry(ship);
    return { speed, efficiency, stability };
  }

  function polygon(ctx, points, fill, edge, weight = 1.7) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const pt of points.slice(1)) ctx.lineTo(...pt);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (edge) { ctx.lineWidth = weight; ctx.strokeStyle = edge; ctx.stroke(); }
  }

  function line(ctx, points, color, width) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const pt of points.slice(1)) ctx.lineTo(...pt);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function falcon(ctx) {
    const ink = '#182336';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    // Far wing and the rear pair of ceramic nozzles.
    polygon(ctx, [[-99,-11],[-129,-62],[-113,-69],[-65,-56],[8,-16]], '#a6b2c3', ink, 2.3);
    polygon(ctx, [[-126,-62],[-113,-68],[-68,-56],[-49,-44],[-86,-50]], '#ff8a42');
    line(ctx, [[-105,-59],[-80,-47],[-54,-21]], '#eaece7', 2.4);
    polygon(ctx, [[-116,-22],[-135,-21],[-142,-13],[-142,-2],[-117,2]], '#536476', ink, 2);
    polygon(ctx, [[-120,-9],[-142,-6],[-146,4],[-143,13],[-118,10]], '#354454', ink, 2);
    line(ctx, [[-138,-16],[-140,-7]], '#f1b477', 3.8);
    line(ctx, [[-143,0],[-143,8]], '#ff9954', 3.1);
    // Main fuselage with a silver heat shield, bright upper surface and orange spine.
    const body = ctx.createLinearGradient(0, -22, 4, 22);
    body.addColorStop(0, '#ffffff'); body.addColorStop(.48, '#eee9da'); body.addColorStop(.7, '#c6cbd0'); body.addColorStop(1, '#8e9dae');
    polygon(ctx, [[-125,-17],[-104,-23],[-62,-25],[40,-22],[84,-16],[128,-6],[157,2],[160,5],[141,12],[64,19],[-26,21],[-104,16],[-123,8]], body, ink, 2.8);
    polygon(ctx, [[-119,4],[-67,8],[54,9],[115,5],[155,4],[138,11],[61,17],[-40,19],[-106,13]], '#8996a5');
    line(ctx, [[-103,4],[-43,6],[37,6],[119,2]], '#465365', 1.8);
    polygon(ctx, [[-107,-21],[-68,-24],[42,-21],[89,-14],[66,-11],[-52,-13],[-109,-12]], '#f58a43');
    line(ctx, [[-88,-19],[-28,-20],[32,-18]], '#ffd8a1', 1.5);
    // Cockpit glazing and separate panes.
    polygon(ctx, [[46,-18],[69,-15],[93,-9],[97,-5],[79,-5],[48,-11],[35,-13]], '#25354b', ink, 1.4);
    polygon(ctx, [[44,-14],[50,-16],[68,-14],[77,-11],[73,-8],[57,-11]], '#79b8c7');
    polygon(ctx, [[78,-11],[88,-9],[94,-6],[77,-7]], '#567c93');
    line(ctx, [[52,-15],[67,-13]], '#c7f7ed', 1.3);
    line(ctx, [[105,-5],[119,-2],[135,0]], '#fff7de', 1.6);
    // Near delta wing; lead edge and striped orange tip remain visible at small scale.
    polygon(ctx, [[-61,-1],[29,3],[-52,60],[-102,81],[-117,78],[-103,49],[-111,26],[-110,15]], '#e8e7dd', ink, 3);
    polygon(ctx, [[24,5],[-52,58],[-103,79],[-113,77],[-94,66],[-50,51]], '#adbac4');
    polygon(ctx, [[-92,44],[-58,46],[-42,40],[-48,53],[-103,77],[-113,75]], '#f5823b');
    line(ctx, [[-96,62],[-64,52]], '#fee0af', 2.8);
    line(ctx, [[-92,32],[-59,31],[-29,17]], '#a3adb3', 1.4);
    line(ctx, [[-77,39],[-59,36],[-49,31]], '#4d5a66', 1.6);
    // Raised dorsal rudder and rear engine fairing.
    polygon(ctx, [[-104,-14],[-113,-48],[-126,-77],[-118,-81],[-95,-75],[-69,-37],[-48,-17]], '#eceddf', ink, 2.2);
    polygon(ctx, [[-125,-76],[-118,-80],[-96,-74],[-88,-62],[-112,-66]], '#fa8642');
    polygon(ctx, [[-109,-61],[-97,-56],[-64,-22],[-72,-21]], '#96a4b1');
    polygon(ctx, [[-101,-10],[-91,-14],[-62,-13],[-39,-6],[-55,-2],[-94,-3]], '#c7cfd1', '#727f8c', 1.4);
    line(ctx, [[-91,-10],[-67,-9]], '#edf0e9', 2);
    for (let i = 0; i < 3; i++) line(ctx, [[-22+i*6,-9],[-25+i*6,-5]], '#485766', 1.7);
    line(ctx, [[14,-9],[21,-8]], '#dc6d35', 2.4);
  }

  function paintStroke(ctx, stroke) {
    const pts = stroke.points;
    if (!pts.length) return;
    ctx.lineWidth = stroke.width;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.strokeStyle = ctx.fillStyle = stroke.color;
    if (pts.length === 1) {
      ctx.beginPath(); ctx.arc(...pts[0], stroke.width / 2, 0, 2 * Math.PI); ctx.fill();
      return;
    }
    ctx.beginPath(); ctx.moveTo(...pts[0]);
    for (let i = 1; i < pts.length - 1; i++) {
      const [x, y] = pts[i], [nx, ny] = pts[i+1];
      ctx.quadraticCurveTo(x, y, (x+nx)/2, (y+ny)/2);
    }
    ctx.lineTo(...pts[pts.length-1]);
    if (pts.length >= 4 && Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]) < stroke.width * 2) {
      ctx.save(); ctx.globalAlpha *= .18; ctx.fill(); ctx.restore();
    }
    ctx.stroke();
  }

  const artImages = new Map();
  const artPattern = /^(?:\/api\/fleet\/art\/assets\/[0-9a-f-]{36}\.(?:png|jpe?g)|data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+)$/i;
  // The Worker keeps no image store: the sketch is refined live and the finished sprite stays in
  // this browser, keyed by the hull outline. Same strokes, same look, across reloads.
  const LOOKS_KEY = 'orbit-ink.looks.v1';
  function lookKey(ship) {
    if (ship?.type !== 'drawing' || !ship.strokes?.length) return '';
    const source = JSON.stringify(ship.strokes);
    let hash = 2166136261;
    for (let i = 0; i < source.length; i++) { hash ^= source.charCodeAt(i); hash = Math.imul(hash, 16777619); }
    return (hash >>> 0).toString(36) + ':' + source.length;
  }
  function lookCache() {
    try { return JSON.parse(localStorage.getItem(LOOKS_KEY)) || {}; } catch { return {}; }
  }
  function localLook(ship) {
    const key = lookKey(ship);
    if (!key) return null;
    const hit = lookCache()[key];
    return hit && hit.artId && artPattern.test(hit.artUrl) ? hit : null;
  }
  function rememberLook(ship, look) {
    const key = lookKey(ship);
    if (!key || !look) return;
    try {
      const all = lookCache();
      delete all[key];
      all[key] = { artId: look.artId, artUrl: look.artUrl };
      const keys = Object.keys(all);
      for (const stale of keys.slice(0, Math.max(0, keys.length - 24))) delete all[stale];
      localStorage.setItem(LOOKS_KEY, JSON.stringify(all));
    } catch {}
  }
  function polishedImage(ship) {
    const look = ship?.artId && artPattern.test(ship.artUrl) ? ship : localLook(ship);
    if (!look?.artId || !artPattern.test(look.artUrl) || typeof Image === 'undefined' || location.protocol === 'file:') return null;
    let img = artImages.get(look.artId);
    if (!img) {
      img = new Image(); artImages.set(look.artId,img);
      if (artImages.size > 120) artImages.delete(artImages.keys().next().value);
      img.onload = () => window.dispatchEvent(new Event('orbit-art-loaded'));
      img.src = look.artUrl;
    }
    return img.complete && img.naturalWidth ? img : null;
  }
  function draw(ctx, ship, x, y, width, angle = 0, opts = {}) {
    if (!(width > 0)) return;
    ctx.save();
    ctx.translate(x,y); ctx.rotate(angle);
    if (opts && opts.flame) {
      const power = Math.max(0.1, Math.min(1, Number(opts.flame)));
      const glow = ctx.createLinearGradient(-width*(.55+.43*power),0,-width*.45,0);
      glow.addColorStop(0, 'rgba(255,117,54,0)'); glow.addColorStop(.7, '#ff944d'); glow.addColorStop(1, '#ffffcf');
      polygon(ctx, [[-width*.45,-width*.034],[-width*(.55+.43*power),0],[-width*.45,width*.034]], glow);
    }
    const polished = polishedImage(ship);
    if (polished) {
      const factor = width / Math.max(polished.naturalWidth, polished.naturalHeight * .95);
      const sw = polished.naturalWidth * factor, sh = polished.naturalHeight * factor;
      ctx.drawImage(polished, -sw/2, -sh/2, sw, sh);
    } else if (isCustom(ship)) {
      const box = geometry(ship).box;
      if (box.width > 0) {
        // Preserve aspect ratio while keeping tall drawings within the ship's visual footprint.
        const scale = width / Math.max(box.width, box.height * .95);
        ctx.scale(scale, scale);
        ctx.translate(-(box.left + box.right) / 2, -(box.top + box.bottom) / 2);
        for (const stroke of ship.strokes) paintStroke(ctx, stroke);
      }
    } else {
      ctx.scale(width/306, width/306);
      ctx.translate(-7,0);
      falcon(ctx);
    }
    ctx.restore();
  }

  function open(ship, onSave, options = {}) {
    const creating = options.creating === true;
    // Onboarding can require a first ship: while `gate` reports true the bench cannot be
    // dismissed, so a new pilot cannot reach the game without designing something.
    const stillGated = () => options.gate?.() === true;
    if (document.querySelector('.hg-dialog[open]')) return;
    const initial = ship || defaultShip();
    let draft = isCustom(initial) ? { type: 'drawing', strokes: initial.strokes.slice() } : defaultShip();
    let ink = colors[0][1], penWidth = 6, active = null, frame = 0;
    const countPoints = () => draft.strokes.reduce((sum, stroke) => sum + stroke.points.length, 0);
    let totalPoints = countPoints();
    let keyboardPoint = [BOARD_W / 2, BOARD_H / 2];
    let keyboardCursor = false;
    const undo = [];
    const dialog = document.createElement('dialog');
    dialog.className = 'hg-dialog';
    dialog.classList.toggle('hg-creating', creating);
    dialog.setAttribute('aria-labelledby', 'hg-title');
    const icon = window.inkIcon;
    dialog.innerHTML = `
      <form class="hg-shell" method="dialog">
        <header class="hg-head">
          <div class="hg-title-group"><span class="hg-emblem">${icon('ship')}</span><h2 id="hg-title">飞船设计台</h2></div>
          <button class="hg-close" type="button" title="关闭" aria-label="关闭设计台">${icon('close')}</button>
        </header>
        <div class="hg-content">
          <div class="hg-modebar">
            <div class="hg-modes" role="group" aria-label="工作视图">
              <button class="hg-mode-draw" type="button" aria-pressed="true">${icon('pencil')}画板</button>
              <button class="hg-mode-3d" type="button" aria-pressed="false">${icon('cube')}3D 预览</button>
            </div>
            <span class="hg-aspect-tip">机头朝右 →</span>
          </div>
          <div class="hg-stage">
            <div class="hg-board"><canvas tabindex="0" aria-label="飞船画板。方向键移动，空格落笔或收笔，按住 Shift 可大步移动。"></canvas></div>
            <div class="hg-model-view" hidden><canvas tabindex="0" aria-label="立体预览。拖动或按方向键旋转，滚轮缩放，Home 复位。"></canvas><button class="hg-model-reset" type="button">复位</button></div>
            <div class="hg-stage-note" hidden>
              <p class="hg-art-state" role="status"></p>
              <small class="hg-provider" hidden></small>
              <div class="hg-art-links">
                <button type="button" class="hg-recover" hidden>恢复上次草图</button>
                <button type="button" class="hg-toggle-look" hidden>改用手绘</button>
              </div>
            </div>
          </div>
          <div class="hg-tools" role="group" aria-label="画笔工具">
            <div class="hg-palette" role="group" aria-label="画笔颜色"></div>
            <label class="hg-thickness">${icon('nib')}<select aria-label="画笔粗细"><option value="3">细笔</option><option value="6" selected>中笔</option><option value="12">粗笔</option></select></label>
            <div class="hg-tool-actions"><button class="hg-undo" type="button" title="撤销" aria-label="撤销">${icon('undo')}</button><button class="hg-clear" type="button" title="清空画板" aria-label="清空画板">${icon('trash')}</button></div>
          </div>
          <details class="hg-performance">
            <summary><span>${icon('speed')}飞行参数</span><span class="hg-summary-value"></span>${icon('chevron')}</summary>
            <div class="hg-comparison">
              <table><caption class="hg-route-caption"></caption><thead><tr><th scope="col">航段试算</th><th scope="col">当前机型</th><th scope="col">游隼一号</th></tr></thead><tbody>
                <tr><th scope="row">巡航速度 <small>km/s</small></th><td data-metric="cruiseSpeedKmS"></td><td data-ref="cruiseSpeedKmS"></td></tr>
                <tr><th scope="row" class="hg-arrival-label">首段用时</th><td data-metric="etaSeconds"></td><td data-ref="etaSeconds"></td></tr>
                <tr><th scope="row">起飞一小时里程 <small>km</small></th><td data-metric="distanceKm"></td><td data-ref="distanceKm"></td></tr>
                <tr><th scope="row">额定加速度 <small>g</small></th><td data-key="speed"></td><td data-base="speed"></td></tr>
                <tr><th scope="row">引擎能效 <small>/100</small></th><td data-key="efficiency"></td><td data-base="efficiency"></td></tr>
                <tr><th scope="row">飞行稳定性 <small>/100</small></th><td data-key="stability"></td><td data-base="stability"></td></tr>
              </tbody></table>
              <p class="hg-verdict"></p>
            </div>
          </details>
        </div>
        <footer class="hg-footer">
          <label class="hg-field"><span>船名</span><input maxlength="24" autocomplete="off" spellcheck="false" placeholder="给你的飞船命名"></label>
          <output aria-live="polite"></output>
          ${creating ? '<button class="hg-store" type="submit" value="store">存入机库</button>' : ''}
          <div class="hg-footer-actions">
            <button type="button" class="hg-generate" hidden>${icon('star')}<span class="hg-generate-label">AI 精绘</span></button>
            <button class="hg-save" type="submit" value="${creating ? 'launch' : 'equip'}">${creating ? '一键装配并发射' : '一键装配'} ${icon('arrow')}</button>
          </div>
        </footer>
      </form>`;
    document.body.appendChild(dialog);
    const query = selector => dialog.querySelector(selector);
    const canvas = query('canvas');
    const ctx = canvas.getContext('2d');
    const name = query('input');
    const output = query('output');
    let userNamed = false;
    name.value = initial.name || defaultShip().name;
    name.addEventListener('input', () => { userNamed = true; output.textContent = ''; });
    const gen = query('.hg-generate');
    const genLabel = query('.hg-generate-label');
    const save = query('.hg-save'), store = query('.hg-store');
    const note = query('.hg-stage-note');
    const artState = query('.hg-art-state');
    const provider = query('.hg-provider');
    const toggleLook = query('.hg-toggle-look');
    const resumeDraft = query('.hg-recover');
    const artCache = () => 'orbit-ink.artwork.v1.' + (window.Fleet?.id() || 'local');
    let capability = null, job = null, original = null, appearance = null, referenceSource = null;
    let polling = 0, starting = false, closed = false, storedArt = null, artError = '', pendingAssemble = false;
    let mode = 'draw', modelViewer = null, lastMeshDraft = null, lastAppearance = null;
    let lastPredictionKey = '';
    const [departure, firstStop] = OrbitRules.waypoints;
    query('.hg-route-caption').textContent = departure.name + ' → ' + firstStop.name + ' · 从静止出发，全程无脉冲';
    query('.hg-arrival-label').textContent = '抵达' + firstStop.name + '用时';
    const baseline = OrbitRules.designPreview(stats(defaultShip()), 3600, 0);
    function duration(seconds) {
      const mins = Math.max(0,Math.round(seconds/60)), hrs = Math.floor(mins/60);
      if (hrs>=24) return Math.floor(hrs/24)+'天'+(hrs%24)+'时'+(mins%60)+'分';
      return hrs ? hrs+'时'+(mins%60)+'分' : mins+'分';
    }
    function measureLabel(key,preview) {
      if (!preview) return '—';
      if (key==='etaSeconds') return duration(preview[key]);
      if (key==='distanceKm') return Math.round(preview[key]).toLocaleString('zh-CN');
      return preview[key].toFixed(3);
    }
    const standard = stats(defaultShip());
    function designLabel(key, design) {
      if (!design) return '—';
      return key === 'speed' ? (OrbitRules.nominalAcceleration(design) / OrbitRules.G).toFixed(2) : String(design[key]);
    }
    for (const cell of dialog.querySelectorAll('[data-ref]')) cell.textContent = measureLabel(cell.dataset.ref, baseline);
    for (const cell of dialog.querySelectorAll('[data-base]')) cell.textContent = designLabel(cell.dataset.base, standard);
    function compare(design) {
      const key = design ? [design.speed, design.efficiency, design.stability].join('/') : 'empty';
      if (key === lastPredictionKey) return;
      lastPredictionKey = key;
      const estimate = design ? OrbitRules.designPreview(design, 3600, 0) : null;
      query('.hg-summary-value').textContent = estimate ? '巡航 ' + measureLabel('cruiseSpeedKmS', estimate) + ' km/s' : '—';
      for (const cell of dialog.querySelectorAll('[data-metric]')) cell.textContent = measureLabel(cell.dataset.metric, estimate);
      for (const cell of dialog.querySelectorAll('[data-key]')) cell.textContent = designLabel(cell.dataset.key, design);
      const verdict=query('.hg-verdict');
      if (!estimate){verdict.textContent='画出机身和机翼后可比较航程。';verdict.dataset.sign='';return;}
      const gain=60*(Math.round(baseline.etaSeconds/60)-Math.round(estimate.etaSeconds/60));
      verdict.dataset.sign=gain>=30?'ahead':gain<=-30?'behind':'even';
      const distance=Math.round(estimate.distanceKm)-Math.round(baseline.distanceKm);
      const comparison = Math.abs(gain)<30?'预计同时抵达':(gain>0?'预计早到 ':'预计晚到 ')+duration(Math.abs(gain));
      verdict.textContent=distance ? comparison+' · 起飞一小时后'+(distance>0?'领先 ':'落后 ')+Math.abs(distance).toLocaleString('zh-CN')+' km' : comparison+' · 一小时里程相同';
    }
    const modelCanvas = query('.hg-model-view canvas');
    const modeButtons = {draw: query('.hg-mode-draw'), model: query('.hg-mode-3d')};
    function setMode(next) {
      if (modeButtons[next].disabled) return;
      mode = next;
      output.textContent = '';
      for (const [key, button] of Object.entries(modeButtons)) button.setAttribute('aria-pressed', String(key === mode));
      query('.hg-board').hidden = query('.hg-tools').hidden = mode !== 'draw';
      query('.hg-model-view').hidden = mode !== 'model';
      query('.hg-aspect-tip').textContent = mode === 'model' ? '拖动旋转' : '机头朝右 →';
      if (mode === 'model') {
        refreshModel();
        modelCanvas.focus({preventScroll:true});
      }
      render();
    }
    function refreshModel() {
      if (mode !== 'model' || (lastMeshDraft === draft && lastAppearance === appearance)) return;
      lastMeshDraft = draft;
      lastAppearance = appearance;
      const visual = hasVersion() && appearance ? {...draft, ...appearance} : draft;
      if (!modelViewer) modelViewer = window.OrbitCraft3D.inspector(modelCanvas, visual);
      else modelViewer.setShip(visual);
    }
    for (const [key, button] of Object.entries(modeButtons)) button.onclick = () => setMode(key);
    query('.hg-model-reset').onclick = () => {modelViewer?.reset(); modelCanvas.focus({preventScroll:true});};
    const sameDesign = (a,b) => isCustom(a) && isCustom(b) && JSON.stringify(a.strokes) === JSON.stringify(b.strokes);
    const hasVersion = () => referenceSource === draft;
    function stored() {
      try { return JSON.parse(localStorage.getItem(artCache())); } catch { return null; }
    }
    function rememberJob() {
      if (!job || !original) return;
      storedArt = {job,ship:original};
      try { localStorage.setItem(artCache(),JSON.stringify(storedArt)); } catch {}
    }
    // Refinement lives on the drawing board: the sketch is posted from here, and a finished
    // hull replaces the board's original automatically so "一键装配" saves the refined one.
    function artControls() {
      const exact = hasVersion();
      const ready = exact && job?.status === 'ready' && !!job.artUrl;
      const eligible = isCustom(draft) && geometry(draft).valid;
      const hasInk = isCustom(draft) && draft.strokes.length > 0;
      const busy = starting || job?.status === 'running';
      const failed = exact && job?.status === 'failed';
      const drawing = mode === 'draw';
      gen.hidden = !hasInk;
      gen.disabled = !eligible || !capability?.enabled || busy;
      gen.classList.toggle('is-busy', busy);
      gen.setAttribute('aria-busy', String(busy));
      genLabel.textContent = busy ? '精绘中…' : ready ? '重新精绘' : failed || artError ? '重试精绘' : 'AI 精绘';
      resumeDraft.hidden = !storedArt?.ship || (exact && storedArt.job?.id === job?.id) || starting;
      toggleLook.hidden = !ready;
      toggleLook.textContent = appearance ? '改用手绘' : '采用精绘';
      provider.hidden = !eligible || ready || busy || !capability?.enabled;
      provider.textContent = capability?.provider === 'codex' ? '使用本机 Codex 额度'
        : capability?.provider === 'flux' ? '由 Cloudflare Workers AI 提供，免费额度内不计费' : '使用服务端图像 API，可能产生费用';
      let message;
      if (!hasInk) message = '落笔开始画自己的飞船';
      else if (starting) message = '正在提交草图…';
      else if (artError) message = artError;
      else if (busy) message = exact ? '正在精绘，完成后自动替换原稿。' : '上一张草图正在精绘。';
      else if (ready) message = appearance ? '精绘外观已替换原稿，可直接装配。' : '当前使用手绘原稿。';
      else if (job?.status === 'ready') message = '上次精绘对应旧笔迹，重新精绘可生成新外观。';
      else if (!eligible) message = '再画几笔，补全机身轮廓。';
      else if (failed) message = job.message || '生成未完成，可重试。';
      else if (!capability?.enabled) message = capability?.notice || '正在连接精绘服务…';
      else message = '';
      if (artState.textContent !== message) artState.textContent = message;
      note.hidden = !drawing || (!message && provider.hidden);
    }
    async function api(suffix, data) {
      const res = await fetch('/api/fleet/art/'+suffix,{
        method:data===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',
        headers:data===undefined?{}:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)
      });
      const answer = await res.json();
      if (!res.ok) throw Object.assign(new Error(answer.error || answer.message || '图像服务暂时不可用。'), {status:res.status});
      return answer;
    }
    function loadJob(source, next) {
      if (!next || (next.status === 'ready' && !artPattern.test(next.artUrl))) {
        artError = '成品暂时无法加载，请重试。';
        job = null;
        pendingAssemble = false;
        if (!closed) render();
        return;
      }
      original = source;
      job = next;
      referenceSource = sameDesign(source, draft) ? draft : null;
      artError = '';
      if (job.status === 'ready' && job.artUrl && referenceSource) appearance = {artId: job.artId, artUrl: job.artUrl};
      rememberJob();

      if (!closed && pendingAssemble) {
        if (job.status === 'ready') {
          pendingAssemble = false;
          if (referenceSource) commit(false);
          else output.textContent = '笔迹已改变，本次精绘未用于装配。';
        } else if (job.status === 'failed') {
          pendingAssemble = false;
          output.textContent = '精绘未完成，未自动装配；再点「一键装配」可用手绘原稿。';
        }
      }
      if (!closed) render();
    }
    async function check() {
      if (!job?.id) return;
      const id = job.id;
      try {
        const response = await api('jobs/' + encodeURIComponent(id));
        if (id !== job?.id) return;
        loadJob(original, response.job);
        if (job?.status === 'running') polling = setTimeout(check, 2200);
      } catch (error) {
        if (id !== job?.id) return;
        if (error.status === 404) {
          loadJob(original, {...job, status:'failed', message:'上次生成记录已过期，可以重新生成。'});
        } else {
          artError = '暂时无法同步，正在重连…';
          if (!closed) render();
          polling = setTimeout(check, 5500);
        }
      }
    }
    resumeDraft.onclick = () => {
      if (!storedArt?.ship) return;
      const entry = storedArt;
      remember();
      active = null;
      draft = {type:'drawing', strokes:entry.ship.strokes.slice()};
      totalPoints = countPoints();
      name.value = entry.ship.name;
      userNamed = true;
      appearance = null;
      clearTimeout(polling);
      loadJob(entry.ship, entry.job);
      if (job?.status === 'running') check();
    };
    toggleLook.onclick = () => {
      if (!hasVersion() || job?.status !== 'ready') return;
      appearance = appearance ? null : {artId:job.artId, artUrl:job.artUrl};
      render();
    };
    // Cloudflare mode refines in one request: render the sketch, post it with a prompt, and
    // the model returns a JPEG. Workers AI only reads reference images named `input_image_0`
    // and below 512px, so crop to the drawing and cap the long edge.
    function sketchPng() {
      if (!isCustom(draft) || !draft.strokes.length) return null;
      const box = geometry(draft).box;
      if (!(box.width > 0 && box.height > 0)) return null;
      const margin = Math.max(box.width, box.height) * .06;
      const fullW = box.width + margin * 2, fullH = box.height + margin * 2;
      const scale = Math.min(504 / fullW, 504 / fullH);
      const board = document.createElement('canvas');
      board.width = Math.max(1, Math.round(fullW * scale));
      board.height = Math.max(1, Math.round(fullH * scale));
      const g = board.getContext('2d');
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, board.width, board.height);
      g.scale(scale, scale);
      g.translate(-box.left + margin, -box.top + margin);
      // The player may draw in near-white ink; the model needs a readable outline, so the
      // reference is always dark. Hue is passed in the prompt instead.
      for (const stroke of draft.strokes) paintStroke(g, {color:'#101318', width:stroke.width, points:stroke.points});
      return board;
    }
    function fluxPrompt(ship) {
      const palette = [];
      for (const stroke of ship.strokes) if (!palette.includes(stroke.color)) palette.push(stroke.color);
      return [
        'Edit image 0: a hand-drawn spacecraft. The dark outline on white is the exact hull you must paint inside.',
        'Do not rotate, mirror, simplify or replace its outline; keep every wing, fin and notch.',
        'Keep the exact silhouette, proportions and wing placement of the drawing; the outline must not change.',
        'Fill the interior with detailed metal panels, engraved plating, engine glow and rim lighting.',
        'Top-down orthographic view, ship centered.',
        'Perfectly flat bright chroma magenta #FF00FF background, no gradients, no shadows, no glow outside the hull.',
        'No text, no watermark, no extra objects, no crew. Avoid magenta on the ship.',
        palette.length ? 'Accent colours: ' + palette.slice(0, 4).join(', ') + '.' : '',
      ].filter(Boolean).join(' ');
    }
    // The mesh samples the art through the sketch's own bounds, so keep only the hull: the
    // prompt paints it on chroma magenta, key that colour out, trim the transparent margin and
    // save a WebP with alpha. A square canvas would stretch wide ships and let background
    // pixels bleed onto the wings. Capping the long edge keeps localStorage within its quota.
    function shrinkLook(image) {
      return new Promise(resolve => {
        const fallback = 'data:image/jpeg;base64,' + image;
        const img = new Image();
        img.onload = () => {
          const board = document.createElement('canvas');
          board.width = img.naturalWidth; board.height = img.naturalHeight;
          const g = board.getContext('2d', {willReadFrequently:true});
          g.drawImage(img, 0, 0);
          let left = board.width, top = board.height, right = -1, bottom = -1, keyed = 0;
          try {
            const pixels = g.getImageData(0, 0, board.width, board.height), data = pixels.data;
            for (let y = 0, p = 0; y < board.height; y++) for (let x = 0; x < board.width; x++, p += 4) {
              const r = data[p], green = data[p + 1], b = data[p + 2];
              if (r > 105 && b > 90 && Math.min(r, b) > green * 1.65 + 18) { data[p + 3] = 0; keyed++; continue; }
              if (data[p + 3] < 16) continue;
              if (x < left) left = x;
              if (x > right) right = x;
              if (y < top) top = y;
              if (y > bottom) bottom = y;
            }
            g.putImageData(pixels, 0, 0);
          } catch {}
          let sx = 0, sy = 0, sw = board.width, sh = board.height;
          if (keyed > board.width * board.height * .02 && right > left && bottom > top) {
            const pad = 2;
            sx = Math.max(0, left - pad); sy = Math.max(0, top - pad);
            sw = Math.min(board.width, right + 1 + pad) - sx;
            sh = Math.min(board.height, bottom + 1 + pad) - sy;
          }
          const scale = Math.min(1, 640 / Math.max(sw, sh));
          const out = document.createElement('canvas');
          out.width = Math.max(1, Math.round(sw * scale));
          out.height = Math.max(1, Math.round(sh * scale));
          out.getContext('2d').drawImage(board, sx, sy, sw, sh, 0, 0, out.width, out.height);
          resolve(out.toDataURL('image/webp', .92));
        };
        img.onerror = () => resolve(fallback);
        img.src = fallback;
      });
    }
    async function refineFlux(copy) {
      starting = true; artError = ''; artControls(); render();
      try {
        const board = sketchPng();
        if (!board) throw new Error('先画出飞船轮廓，再精绘。');
        const blob = await new Promise(resolve => board.toBlob(resolve, 'image/png'));
        // A square answer makes the model stretch wide hulls. Ask for the sketch's own aspect
        // ratio instead (multiples of 32, at most 1024px) so proportions survive the edit.
        const maxSide = 1024, unit = 32;
        const ratio = board.width / board.height;
        const size = ratio >= 1
          ? [maxSide, Math.max(256, Math.min(maxSide, Math.round(maxSide / ratio / unit) * unit))]
          : [Math.max(256, Math.min(maxSide, Math.round(maxSide * ratio / unit) * unit)), maxSide];
        const body = new FormData();
        body.append('image', blob, 'sketch.png');
        body.append('prompt', fluxPrompt(copy));
        body.append('width', String(size[0]));
        body.append('height', String(size[1]));
        const res = await fetch('/api/fleet/art/refine', {method:'POST', credentials:'same-origin', cache:'no-store', body});
        const answer = await res.json().catch(() => ({}));
        if (!res.ok || !answer.image) throw new Error(answer.error || '精绘服务暂时不可用，可以重试。');
        const artId = (crypto.randomUUID?.() || String(Date.now()) + '-' + Math.random().toString(16).slice(2)).toLowerCase();
        const look = {artId, artUrl:await shrinkLook(answer.image)};
        rememberLook(copy, look);
        starting = false;
        loadJob(copy, {id:artId, artId, artUrl:look.artUrl, status:'ready', message:''});
        return true;
      } catch (error) {
        starting = false;
        job = null;
        artError = error.message || '精绘失败，可以重试。';
        if (!closed) render();
        return false;
      }
    }
    async function submitArt() {
      if (starting || closed || !isCustom(draft) || !geometry(draft).valid) return false;
      appearance = null;
      const copy = {type:'drawing', name:name.value.trim() || '我的飞行器', strokes:JSON.parse(JSON.stringify(draft.strokes))};
      if (capability?.provider === 'flux') return refineFlux(copy);
      const retry = hasVersion() && job?.status === 'failed';
      starting = true;
      artError = '';
      artControls();
      try {
        const answer = await api('generate', {ship:copy, retry});
        starting = false;
        appearance = null;
        loadJob(copy, answer.job);
        if (!closed && job?.status === 'running') polling = setTimeout(check, 1800);
        return true;
      } catch (error) {
        starting = false;
        artError = error.message || '提交失败，可以重试。';
        if (!closed) render();
        return false;
      }
    }
    gen.onclick = () => { if (!gen.disabled && !gen.hidden) submitArt(); };
    // Refinement never equips or launches by itself: the player inspects the result, can refine
    // again, then presses the footer button. That keeps a poor generation from replacing the
    // drawing without consent.
    function restoreAppearance() {
      const look = initial.artId && artPattern.test(initial.artUrl) ? initial : localLook(initial);
      if (look && isCustom(initial)) {
        original = initial;
        job = {id:look.artId, artId:look.artId, artUrl:look.artUrl, status:'ready'};
        referenceSource = draft;
        appearance = {artId:job.id, artUrl:job.artUrl};
      }
      storedArt = stored();
      if (!job && storedArt?.job && sameDesign(storedArt.ship, draft)) {
        loadJob(storedArt.ship, storedArt.job);
        if (job?.status === 'running') check();
      }
    }
    let configRequest = 0;
    async function updateCapability() {
      const request = ++configRequest;
      if (!window.Fleet?.available()) {
        // A statically hosted copy has no service at all, so saying "connect to the shared
        // airspace" points at something that cannot be reached from here.
        capability = {enabled:false, notice: window.Fleet?.network?.()
          ? '共享空域连接已断开，正在重连…'
          : 'AI 精绘需要 Node 服务：在项目目录运行 node server.mjs，打开它打印的地址。'};
      } else {
        try {
          const result = await api('config');
          if (closed || request !== configRequest) return;
          capability = result;
          storedArt = stored();
        } catch {
          if (closed || request !== configRequest) return;
          capability = {enabled:false, notice:'精绘服务暂时无法连接。'};
        }
      }
      render();
    }
    restoreAppearance();
    updateCapability();
    function remember() {
      undo.push(draft);
      if (undo.length > 80) undo.shift();
    }
    function sizeCanvas(target) {
      const rect = target.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      const ratio = Math.min(window.devicePixelRatio || 1, 3);
      const width = Math.round(rect.width * ratio), height = Math.round(rect.height * ratio);
      if (target.width !== width) target.width = width;
      if (target.height !== height) target.height = height;
      const pen = target.getContext('2d');
      pen.setTransform(width / rect.width, 0, 0, height / rect.height, 0, 0);
      pen.clearRect(0, 0, rect.width, rect.height);
      return rect;
    }
    function boardFrame(rect) {
      const scale = Math.min(rect.width / BOARD_W, rect.height / BOARD_H);
      return {scale, x:(rect.width - BOARD_W * scale) / 2, y:(rect.height - BOARD_H * scale) / 2};
    }
    // A finished refinement that still matches the strokes is the working draft: the board
    // shows the hull itself, and one touch of the board returns to hand-drawn editing.
    function adoptedLook() {
      if (!hasVersion() || job?.status !== 'ready' || !appearance) return null;
      return polishedImage({type:'drawing', strokes:draft.strokes, artId:appearance.artId, artUrl:appearance.artUrl});
    }
    function paintBoard() {
      const rect = sizeCanvas(canvas);
      if (!rect) return;
      const fit = boardFrame(rect);
      ctx.translate(fit.x, fit.y);
      ctx.scale(fit.scale, fit.scale);
      const look = adoptedLook();
      if (look) {
        const scale = Math.min(BOARD_W * .78 / look.naturalWidth, BOARD_H * .78 / look.naturalHeight);
        const width = look.naturalWidth * scale, height = look.naturalHeight * scale;
        ctx.drawImage(look, (BOARD_W - width) / 2, (BOARD_H - height) / 2, width, height);
      } else if (draft.type === 'falcon') draw(ctx, draft, BOARD_W / 2, BOARD_H / 2, 355, -.07);
      else for (const stroke of draft.strokes) paintStroke(ctx, stroke);
      if (keyboardCursor) {
        ctx.beginPath();
        ctx.arc(...keyboardPoint, 7, 0, Math.PI * 2);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    function redraw() {
      frame = 0;
      if (closed) return;
      const measured = !isCustom(draft) || geometry(draft).valid ? stats(draft) : null;
      compare(measured);
      modeButtons.model.disabled = !window.OrbitCraft3D || !measured;
      // A keyboard undo can invalidate the model while it is being inspected.
      if (mode === 'model' && modeButtons.model.disabled) setMode('draw');
      query('.hg-undo').disabled = !undo.length;
      query('.hg-clear').disabled = isCustom(draft) && !draft.strokes.length;
      artControls();
      if (mode === 'draw') paintBoard();
      else if (mode === 'model') refreshModel();
    }
    function render() {
      if (!frame) frame = requestAnimationFrame(redraw);
    }
    function begin(pt, id) {
      if (active) return;
      if (totalPoints >= 12000) {
        output.textContent = '已达 12000 个绘图点，请先撤销一笔。'; return;
      }
      if (isCustom(draft) && draft.strokes.length >= 500) {
        output.textContent = '本机型已达 500 笔，请撤销部分笔画后继续。'; return;
      }
      remember();
      artError = '';
      const stroke = { color: ink, width: penWidth, points: [pt] };
      draft = { type: 'drawing', strokes: [...(isCustom(draft) ? draft.strokes : []), stroke] };
      active = { id, stroke }; totalPoints++;
      if (!userNamed && initial.type !== 'drawing') name.value = '我的飞行器';
      output.textContent = '';
      render();
    }
    function append(pt) {
      if (!active) return;
      if (totalPoints >= 12000) { output.textContent = '已达 12000 个绘图点，请先撤销一笔。'; return; }
      if (active.stroke.points.length >= 3000) { output.textContent = '单笔已达 3000 点，收笔后可继续绘制。'; return; }
      const last = active.stroke.points.at(-1);
      if (Math.hypot(pt[0]-last[0], pt[1]-last[1]) < 1.6) return;
      active.stroke.points.push(pt); totalPoints++;
      geometryCache.delete(draft);
      render();
    }
    function point(event) {
      const rect = canvas.getBoundingClientRect();
      const fit = boardFrame(rect);
      return [
        Math.round(Math.max(0, Math.min(BOARD_W, (event.clientX - rect.left - fit.x) / fit.scale))),
        Math.round(Math.max(0, Math.min(BOARD_H, (event.clientY - rect.top - fit.y) / fit.scale)))
      ];
    }
    canvas.addEventListener('pointerdown', e => {
      if (e.button !== 0 || active) return;
      keyboardCursor = false;
      canvas.setPointerCapture(e.pointerId);
      begin(point(e), e.pointerId);
    });
    canvas.addEventListener('pointermove', e => {
      if (active && e.pointerId === active.id) append(point(e));
    });
    canvas.addEventListener('pointerup', e => {
      if (!active || e.pointerId !== active.id) return;
      append(point(e)); active = null;
    });
    canvas.addEventListener('lostpointercapture', e => { if (active && e.pointerId === active.id) active = null; });
    canvas.addEventListener('keydown', e => {
      if (active && active.id !== 'keyboard') return;
      if (e.code === 'Space') {
        e.preventDefault(); if (e.repeat) return; keyboardCursor = true;
        if (active) active = null;
        else begin(keyboardPoint.slice(), 'keyboard');
        render(); return;
      }
      const dirs = { ArrowRight:[1,0], ArrowLeft:[-1,0], ArrowDown:[0,1], ArrowUp:[0,-1] };
      if (!dirs[e.key]) return;
      e.preventDefault(); keyboardCursor = true;
      const step = e.shiftKey ? 18 : 5;
      keyboardPoint = dirs[e.key].map((delta, i) => Math.max(0, Math.min(i ? BOARD_H : BOARD_W, keyboardPoint[i] + delta * step)));
      if (active) append(keyboardPoint.slice());
      render();
    });
    canvas.addEventListener('blur', () => {
      keyboardCursor = false;
      if (active && active.id === 'keyboard') active = null;
      render();
    });
    for (const [label, value] of colors) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'hg-swatch';
      button.title = label;
      button.setAttribute('aria-label', label);
      button.setAttribute('aria-pressed', String(ink === value));
      button.style.setProperty('--hg-ink',value);
      button.addEventListener('click', () => {
        ink = value;
        for (const b of query('.hg-palette').children) b.setAttribute('aria-pressed',String(b === button));
      });
      query('.hg-palette').appendChild(button);
    }
    query('select').addEventListener('change', e => { penWidth = Number(e.target.value); });
    function undoLast() {
      if (!undo.length) return;
      active = null;
      artError = '';
      draft = undo.pop(); totalPoints = countPoints();
      if(sameDesign(original,draft))referenceSource=draft;
      if (draft.type === 'falcon' && !userNamed) name.value = initial.name;
      output.textContent = '';
      render();
    }
    query('.hg-undo').addEventListener('click', undoLast);
    dialog.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && e.target !== name) {
        e.preventDefault(); undoLast();
      }
    });
    query('.hg-clear').addEventListener('click', () => {
      remember();
      artError = '';
      active = null; draft = { type: 'drawing', strokes: [] }; totalPoints = 0;
      output.textContent = ''; render();
    });
    function closeEditor() {
      if (stillGated()) { output.textContent = '先画出你的第一艘飞船。'; return; }
      dialog.close();
      cleanUp();
    }
    query('.hg-close').addEventListener('click', closeEditor);
    dialog.addEventListener('click', e => { if (e.target === dialog) closeEditor(); });
    dialog.addEventListener('cancel', e => { if (stillGated()) { e.preventDefault(); output.textContent = '先画出你的第一艘飞船。'; } });
    function validateForSave() {
      if (totalPoints > 12000 || draft.strokes.length > 500 || draft.strokes.some(stroke => stroke.points.length > 3000)) {
        output.textContent = '机型超过共享画板容量，请减少笔画或清空后重画。'; return false;
      }
      if (isCustom(draft) && !geometry(draft).valid) {
        if (mode !== 'draw') setMode('draw');
        output.textContent = '请补全机身和机翼，再装配。';
        canvas.focus(); return false;
      }
      if (!name.value.trim()) { output.textContent = '请先为这架飞行器命名。'; name.focus(); return false; }
      return true;
    }
    async function commit(storeOnly) {
      if (!validateForSave() || save.disabled) return;
      const result = { ...draft, name: name.value.trim(), ...(hasVersion() ? appearance : null) };
      const launch = creating && !storeOnly;
      save.disabled = true;
      if (store) store.disabled = true;
      try {
        const saved = await onSave(result, {launch});
        if (!closed && saved !== false) closeEditor();
        else if (!closed) output.textContent = '飞船未保存，请重试。';
      } catch (error) {
        output.textContent = error.message || '飞船保存失败，请重试。';
      } finally {
        save.disabled = false;
        if (store) store.disabled = false;
      }
    }
    // "一键装配" refines first when the service is available: one click posts the sketch,
    // waits for the finished hull, adopts it, then saves. "AI 精绘" still refines without
    // saving, and "存入机库" never refines.
    function refinedReady() {
      return !starting && hasVersion() && job?.status === 'ready' && !!job.artUrl;
    }
    async function assemble() {
      if (!validateForSave()) return;
      if (refinedReady()) return commit(false);
      if ((starting || job?.status === 'running') && hasVersion()) {
        pendingAssemble = true;
        output.textContent = '精绘中，完成后自动装配…';
        return;
      }
      // A failed generation keeps the sketch usable for the documented fallback.
      if (hasVersion() && job?.status === 'failed') return commit(false);
      if (capability === null) { output.textContent = '正在连接精绘服务，请稍候…'; return; }
      if (capability.enabled && isCustom(draft) && geometry(draft).valid) {
        pendingAssemble = true;
        output.textContent = '正在精绘，完成后自动装配…';
        const started = await submitArt();
        if (!started) pendingAssemble = false;
        return;
      }
      return commit(false);
    }
    query('form').addEventListener('submit', e => {
      e.preventDefault();
      if (e.submitter?.value === 'store') commit(true);
      else assemble();
    });
    window.addEventListener('orbit-art-loaded',render);
    const resize = new ResizeObserver(render);
    resize.observe(canvas);
    window.addEventListener('orbit-fleet-status', updateCapability);
    function cleanUp() {
      if (closed) return;
      closed=true;window.removeEventListener('orbit-fleet-status',updateCapability);window.removeEventListener('orbit-art-loaded',render);modelViewer?.destroy();if (!(job && job.status === 'running')) clearTimeout(polling);resize.disconnect(); cancelAnimationFrame(frame); dialog.remove();
    }
    dialog.addEventListener('close', cleanUp, { once: true });
    dialog.showModal();
    redraw();
    return dialog;
  }

  window.Hangar = { defaultShip, open, draw, stats };
}());
