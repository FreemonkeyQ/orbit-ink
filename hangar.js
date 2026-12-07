(function () {
  'use strict';

  const BOARD_W = 640;
  const BOARD_H = 334;
  const colors = [
    ['月岩白', '#f4efdc'], ['日珥橙', '#ff8249'], ['星芒黄', '#ffd166'],
    ['冰川蓝', '#70c8ff'], ['极光青', '#79e1b5'], ['星云紫', '#bdabff']
  ];
  const geometryCache = new WeakMap();

  function defaultShip() {
    return { type: 'falcon', name: '游隼一号', strokes: [] };
  }

  function isCustom(ship) {
    return ship && ship.type === 'drawing' && Array.isArray(ship.strokes);
  }

  function bounds(strokes) {
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    for (const stroke of strokes) {
      const margin = stroke.width / 2;
      for (const [x, y] of stroke.points) {
        left = Math.min(left, x - margin);
        top = Math.min(top, y - margin);
        right = Math.max(right, x + margin);
        bottom = Math.max(bottom, y + margin);
      }
    }
    return { left, top, right, bottom, width: right - left, height: bottom - top };
  }

  // Rasterise a column profile so metrics depend on the outline, regardless of input sampling rate.
  // A ship has to be a closed hull. Rasterise the strokes, flood from the border, and any area
  // the fill cannot reach is enclosed. A single line or an open arc encloses nothing.
  function encloses(strokes, box) {
    const N = 64, span = Math.max(box.width, box.height) || 1, scale = N / span;
    const gw = Math.max(2, Math.round(box.width * scale)), gh = Math.max(2, Math.round(box.height * scale));
    const grid = new Uint8Array(gw * gh);
    const put = (x, y) => {
      const gx = Math.round((x - box.left) * scale), gy = Math.round((y - box.top) * scale);
      if (gx >= 0 && gy >= 0 && gx < gw && gy < gh) grid[gy * gw + gx] = 1;
    };
    for (const stroke of strokes) {
      const pts = stroke.points;
      for (let i = 0; i < pts.length; i++) {
        const [x, y] = pts[i], [px, py] = pts[Math.max(0, i - 1)];
        const steps = Math.max(1, Math.ceil(Math.hypot(x - px, y - py) * scale));
        for (let k = 0; k <= steps; k++) put(px + (x - px) * k / steps, py + (y - py) * k / steps);
      }
    }
    // Thicken the wall by one cell so diagonal segments do not leave a gap the fill can leak through.
    const wall = grid.slice();
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
      if (!grid[y * gw + x]) continue;
      if (x > 0) wall[y * gw + x - 1] = 1;
      if (x < gw - 1) wall[y * gw + x + 1] = 1;
      if (y > 0) wall[(y - 1) * gw + x] = 1;
      if (y < gh - 1) wall[(y + 1) * gw + x] = 1;
    }
    const seen = new Uint8Array(gw * gh), stack = [];
    const push = i => { if (!wall[i] && !seen[i]) { seen[i] = 1; stack.push(i); } };
    for (let x = 0; x < gw; x++) { push(x); push((gh - 1) * gw + x); }
    for (let y = 0; y < gh; y++) { push(y * gw); push(y * gw + gw - 1); }
    while (stack.length) {
      const i = stack.pop(), x = i % gw, y = (i - x) / gw;
      if (x > 0) push(i - 1);
      if (x < gw - 1) push(i + 1);
      if (y > 0) push(i - gw);
      if (y < gh - 1) push(i + gw);
    }
    let inside = 0;
    for (let i = 0; i < wall.length; i++) if (!wall[i] && !seen[i]) inside++;
    return inside >= Math.max(20, Math.round(gw * gh * .02));
  }
  function measure(strokes) {
    const box = bounds(strokes);
    if (!(box.width > 0 && box.height > 0)) return { box, valid: false };
    const upper = new Array(32).fill(Infinity);
    const lower = new Array(32).fill(-Infinity);
    let pathLength = 0;
    const column = x => Math.min(31, Math.max(0, Math.floor((x - box.left) * 32 / box.width)));
    for (const stroke of strokes) {
      for (let i = 0; i < stroke.points.length; i++) {
        const [x, y] = stroke.points[i];
        const [px, py] = stroke.points[Math.max(0, i - 1)];
        const samples = Math.max(1, Math.abs(column(x) - column(px)) * 2);
        pathLength += Math.hypot(x - px, y - py);
        for (let k = 0; k <= samples; k++) {
          const bin = column(px + (x - px) * k / samples);
          const row = py + (y - py) * k / samples;
          upper[bin] = Math.min(upper[bin], row - stroke.width / 2);
          lower[bin] = Math.max(lower[bin], row + stroke.width / 2);
        }
      }
    }
    const spans = upper.map((value, i) => Number.isFinite(value) ? lower[i] - value : 0);
    const area = spans.reduce((sum, v) => sum + v, 0);
    const fill = area / (32 * box.height);
    const centerY = (box.top + box.bottom) / 2;
    let imbalance = 0;
    for (let i = 0; i < spans.length; i++) {
      if (spans[i]) imbalance += spans[i] * Math.abs((lower[i] + upper[i]) / 2 - centerY);
    }
    const symmetry = Math.max(0, 1 - 2 * imbalance / (area * box.height || 1));
    const fineness = Math.min(1, box.width / box.height / 3.6);
    const mid = Math.max(...spans) || 1;
    const taper = Math.max(0, 1 - spans.slice(-5).reduce((a, b) => a + b, 0) / (5 * mid));
    const closed = encloses(strokes, box);
    const valid = pathLength >= 42 && box.width >= 20 && box.height >= 14 && fill > 0.075 && closed;
    return {
      box, valid,
      speed: Math.round((8 + 13 * fineness + 7 * taper) * 10) / 10,
      efficiency: Math.min(99, Math.round(36 + 30 * fineness + 19 * taper + 13 * (1 - fill))),
      stability: Math.min(99, Math.round(25 + 48 * symmetry + 22 * Math.min(1, fill * 1.8)))
    };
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
  const artPattern = /^(?:\/api\/fleet\/art\/assets\/[0-9a-f-]{36}\.(?:png|jpe?g)|data:image\/jpeg;base64,[a-z0-9+/=]+)$/i;
  // The Worker keeps no image store: the sketch is refined live and the finished JPEG stays in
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
              <button class="hg-mode-ai" type="button" aria-pressed="false">${icon('star')}AI 精绘</button>
              <button class="hg-mode-3d" type="button" aria-pressed="false">${icon('cube')}3D 预览</button>
            </div>
            <span class="hg-aspect-tip">机头朝右 →</span>
          </div>
          <div class="hg-stage">
            <div class="hg-board"><canvas tabindex="0" aria-label="飞船画板。方向键移动，空格落笔或收笔，按住 Shift 可大步移动。"></canvas><span class="hg-board-hint">落笔开始画自己的飞船</span></div>
            <div class="hg-model-view" hidden><canvas tabindex="0" aria-label="立体预览。拖动或按方向键旋转，滚轮缩放，Home 复位。"></canvas><button class="hg-model-reset" type="button">复位</button></div>
            <div class="hg-ai-view" hidden>
              <div class="hg-example"><span class="hg-example-tag">示例</span>
                <div class="hg-example-pair">
                  <figure><img loading="lazy" src="assets/refinement-sketch.png" alt="青焰燕的手绘轮廓"><figcaption>手绘原稿</figcaption></figure>
                  <figure><img loading="lazy" src="assets/refinement-example.png" alt="保留原稿轮廓与配色的青焰燕金属机身"><figcaption>AI 精绘</figcaption></figure>
                </div>
              </div>
              <div class="hg-ai-comparison" hidden>
                <button type="button" class="hg-use-drawing" aria-label="选择手绘原稿"><canvas class="hg-ai-sketch" aria-label="当前手稿"></canvas><span class="hg-choice-label">手绘原稿</span></button>
                <button type="button" class="hg-use-art" aria-label="选择精绘外观" hidden><img class="hg-variant" alt="根据你的草图生成的飞船"><span class="hg-choice-label">精绘外观</span></button>
              </div>
            </div>
          </div>
          <div class="hg-tools" role="group" aria-label="画笔工具">
            <div class="hg-palette" role="group" aria-label="画笔颜色"></div>
            <label class="hg-thickness">${icon('nib')}<select aria-label="画笔粗细"><option value="3">细笔</option><option value="6" selected>中笔</option><option value="12">粗笔</option></select></label>
            <div class="hg-tool-actions"><button class="hg-undo" type="button" title="撤销" aria-label="撤销">${icon('undo')}</button><button class="hg-clear" type="button" title="清空画板" aria-label="清空画板">${icon('trash')}</button></div>
          </div>
          <div class="hg-ai-controls" hidden>
            <div class="hg-ai-copy"><p class="hg-art-state" role="status"></p><small class="hg-provider" hidden></small></div>
            <div class="hg-ai-actions"><button type="button" class="hg-recover" hidden>恢复上次草图</button><button type="button" class="hg-go-draw">去画草图</button><button type="button" class="hg-generate" hidden>生成精绘</button></div>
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
          <button class="hg-save" type="submit" value="${creating ? 'launch' : 'equip'}">${creating ? '装配并发射' : '装配飞船'} ${icon('arrow')}</button>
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
    const save = query('.hg-save'), store = query('.hg-store');
    const artState = query('.hg-art-state');
    const provider = query('.hg-provider');
    const comparison = query('.hg-ai-comparison');
    const sketch = query('.hg-ai-sketch');
    const variant = query('.hg-variant');
    const handChoice = query('.hg-use-drawing');
    const artChoice = query('.hg-use-art');
    const goDraw = query('.hg-go-draw');
    const resumeDraft = query('.hg-recover');
    const artCache = () => 'orbit-ink.artwork.v1.' + (window.Fleet?.id() || 'local');
    let capability = null, job = null, original = null, appearance = null, referenceSource = null;
    let polling = 0, starting = false, closed = false, storedArt = null, artError = '';
    let autoTimer = 0, autoPending = false;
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
    const modeButtons = {draw: query('.hg-mode-draw'), ai: query('.hg-mode-ai'), model: query('.hg-mode-3d')};
    function setMode(next) {
      if (modeButtons[next].disabled) return;
      mode = next;
      output.textContent = '';
      for (const [key, button] of Object.entries(modeButtons)) button.setAttribute('aria-pressed', String(key === mode));
      query('.hg-board').hidden = query('.hg-tools').hidden = mode !== 'draw';
      query('.hg-ai-view').hidden = query('.hg-ai-controls').hidden = mode !== 'ai';
      query('.hg-model-view').hidden = mode !== 'model';
      query('.hg-aspect-tip').textContent = mode === 'draw' ? '机头朝右 →' : mode === 'model' ? '拖动旋转' : '';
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
    goDraw.onclick = () => {setMode('draw'); canvas.focus({preventScroll:true});};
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
    function artControls() {
      const exact = hasVersion();
      const ready = exact && job?.status === 'ready';
      const eligible = isCustom(draft) && geometry(draft).valid;
      const hasInk = isCustom(draft) && draft.strokes.length > 0;
      const busy = starting || job?.status === 'running';
      const failed = exact && job?.status === 'failed';
      query('.hg-example').hidden = hasInk;
      comparison.hidden = !hasInk;
      comparison.classList.toggle('has-pair', ready);
      handChoice.disabled = !ready;
      if (ready) {
        if (variant.getAttribute('src') !== job.artUrl) variant.src = job.artUrl;
        handChoice.setAttribute('aria-pressed', String(!appearance));
        artChoice.setAttribute('aria-pressed', String(!!appearance));
      } else {
        handChoice.removeAttribute('aria-pressed');
        artChoice.removeAttribute('aria-pressed');
      }
      artChoice.hidden = !ready;
      goDraw.hidden = eligible;
      gen.hidden = !eligible || ready;
      gen.disabled = !capability?.enabled || busy || ready;
      gen.textContent = busy ? '精绘中…' : failed || artError ? '重试精绘' : '生成精绘';
      gen.classList.toggle('is-busy', busy);
      resumeDraft.hidden = !storedArt?.ship || (exact && storedArt.job?.id === job?.id) || starting;
      provider.hidden = !eligible || ready || busy || !capability?.enabled;
      provider.textContent = capability?.provider === 'codex' ? '使用本机 Codex 额度'
        : capability?.provider === 'flux' ? '由 Cloudflare Workers AI 提供，免费额度内不计费' : '使用服务端图像 API，可能产生费用';
      let message;
      if (ready) message = '选择要装配的外观';
      else if (starting) message = '正在提交草图…';
      else if (artError) message = artError;
      else if (busy) message = exact ? '正在精绘，可先关闭设计台。' : '上一张草图正在精绘。';
      else if (!eligible) message = hasInk ? '再画几笔，补全机身轮廓。' : '画出你的飞船，就能生成精绘。';
      else if (failed) message = job.message || '生成未完成，可重试。';
      else if (!capability?.enabled) message = capability?.notice || '正在连接精绘服务…';
      else message = '';
      if (artState.textContent !== message) artState.textContent = message;
      artState.hidden = !message;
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
        if (!closed) render();
        return;
      }
      original = source;
      job = next;
      referenceSource = sameDesign(source, draft) ? draft : null;
      artError = '';
      rememberJob();
      if (job.status === 'ready') scheduleEquip();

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
    artChoice.onclick = () => {
      if (hasVersion() && job?.status === 'ready') {
        appearance = {artId:job.artId, artUrl:job.artUrl};
        render();
      }
    };
    handChoice.onclick = () => {appearance = null; render();};
    // Explicit guards rather than the button's own state: the auto flow runs before the AI
    // panel has been refreshed, so `gen.hidden` can still reflect the empty board.
    // Cloudflare mode refines in one request: render the board to a PNG, post it with a prompt,
    // and the model returns a JPEG that keeps the drawn outline.
    function sketchPng() {
      if (!isCustom(draft) || !draft.strokes.length) return null;
      const size = 1024, pad = 92;
      const board = document.createElement('canvas');
      board.width = board.height = size;
      const g = board.getContext('2d');
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, size, size);
      const scale = Math.min((size - pad * 2) / BOARD_W, (size - pad * 2) / BOARD_H);
      g.translate((size - BOARD_W * scale) / 2, (size - BOARD_H * scale) / 2);
      g.scale(scale, scale);
      for (const stroke of draft.strokes) paintStroke(g, stroke);
      return board;
    }
    function fluxPrompt(ship) {
      const palette = [];
      for (const stroke of ship.strokes) if (!palette.includes(stroke.color)) palette.push(stroke.color);
      return [
        'Turn this hand-drawn spacecraft sketch into a cinematic sci-fi hull.',
        'Keep the exact silhouette, proportions and wing placement of the drawing; the outline must not change.',
        'Fill the interior with detailed metal panels, engraved plating, engine glow and rim lighting.',
        'Top-down orthographic view, ship centered, dark space background.',
        'No text, no watermark, no extra objects, no crew.',
        palette.length ? 'Accent colours: ' + palette.slice(0, 4).join(', ') + '.' : '',
      ].filter(Boolean).join(' ');
    }
    // The model answers at 1024². Halving it keeps the hull crisp on the map and leaves six
    // figures of headroom in localStorage for the look cache.
    function shrinkLook(image) {
      return new Promise(resolve => {
        const fallback = 'data:image/jpeg;base64,' + image;
        const img = new Image();
        img.onload = () => {
          const size = Math.min(640, Math.max(img.naturalWidth, img.naturalHeight));
          const board = document.createElement('canvas');
          board.width = board.height = size;
          board.getContext('2d').drawImage(img, 0, 0, size, size);
          resolve(board.toDataURL('image/jpeg', .86));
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
        const body = new FormData();
        body.append('image', blob, 'sketch.png');
        body.append('prompt', fluxPrompt(copy));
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
    // Auto flow: once a sketch is valid and the pen rests, refine it, then equip and launch.
    // Refinement is skipped whenever the art service is unavailable, so the drawing still
    // ships as-is. Only applies to a new ship: editing an existing one keeps the manual path,
    // because equipping a ship that is already flying asks the player to confirm a return.
    // Refinement is started by the button. When it finishes the hull is equipped by itself,
    // whether the bench is open or was closed while it ran. An open bench shows the sketch and
    // the result side by side for a moment first.
    let equipTimer = 0;
    function scheduleEquip() {
      clearTimeout(equipTimer);
      if (job?.status !== 'ready' || !hasVersion()) return;
      const look = { artId: job.artId, artUrl: job.artUrl };
      if (closed) return equipNow(look);
      equipTimer = setTimeout(() => equipNow(look), 1500);
    }
    async function equipNow(look) {
      if (save.disabled) return;
      const result = { ...draft, name: name.value.trim() || '我的飞行器', ...(look && hasVersion() ? look : null) };
      if (!closed) output.textContent = '精绘完成，正在装配…';
      save.disabled = true;
      if (store) store.disabled = true;
      try {
        const saved = await onSave(result, {launch: creating});
        if (!closed && saved !== false) closeEditor();
        else if (!closed) output.textContent = '飞船未保存，请重试。';
      } catch (error) {
        if (!closed) output.textContent = error.message || '飞船保存失败，请重试。';
      } finally {
        save.disabled = false;
        if (store) store.disabled = false;
      }
    }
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
    function paintBoard() {
      const rect = sizeCanvas(canvas);
      if (!rect) return;
      const fit = boardFrame(rect);
      ctx.translate(fit.x, fit.y);
      ctx.scale(fit.scale, fit.scale);
      if (draft.type === 'falcon') draw(ctx, draft, BOARD_W / 2, BOARD_H / 2, 355, -.07);
      else for (const stroke of draft.strokes) paintStroke(ctx, stroke);
      if (keyboardCursor) {
        ctx.beginPath();
        ctx.arc(...keyboardPoint, 7, 0, Math.PI * 2);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    function paintPreview() {
      const rect = sizeCanvas(sketch);
      if (!rect) return;
      const box = geometry(draft).box;
      const width = Math.min(rect.width * .8, rect.height * .72 * Math.max(.95, box.width / box.height));
      draw(sketch.getContext('2d'), draft, rect.width / 2, rect.height / 2, width);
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
      query('.hg-board-hint').hidden = isCustom(draft) && draft.strokes.length > 0;
      if (mode === 'draw') paintBoard();
      else if (mode === 'model') refreshModel();
      else {
        artControls();
        if (!comparison.hidden) paintPreview();
      }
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
    query('form').addEventListener('submit', async e => {
      e.preventDefault();
      if (totalPoints > 12000 || draft.strokes.length > 500 || draft.strokes.some(stroke => stroke.points.length > 3000)) {
        output.textContent = '机型超过共享画板容量，请减少笔画或清空后重画。'; return;
      }
      if (isCustom(draft) && !geometry(draft).valid) {
        if (mode !== 'draw') setMode('draw');
        output.textContent = '请补全机身和机翼，再装配。';
        canvas.focus(); return;
      }
      if (!name.value.trim()) { output.textContent = '请先为这架飞行器命名。'; name.focus(); return; }
      if (capability?.enabled && !(hasVersion() && appearance)) { output.textContent = '先完成精绘，再装配。'; return; }
      const result = { ...draft, name: name.value.trim(), ...(hasVersion() ? appearance : null) };
      if (save.disabled) return;
      const launch = creating && e.submitter?.value === 'launch';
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
    });
    window.addEventListener('orbit-art-loaded',render);
    const resize = new ResizeObserver(render);
    resize.observe(canvas);
    resize.observe(sketch);
    window.addEventListener('orbit-fleet-status', updateCapability);
    function cleanUp() {
      if (closed) return;
      closed=true;window.removeEventListener('orbit-fleet-status',updateCapability);window.removeEventListener('orbit-art-loaded',render);modelViewer?.destroy();if (!(job && job.status === 'running')) clearTimeout(polling);clearTimeout(equipTimer);resize.disconnect(); cancelAnimationFrame(frame); dialog.remove();
    }
    dialog.addEventListener('close', cleanUp, { once: true });
    dialog.showModal();
    redraw();
    return dialog;
  }

  window.Hangar = { defaultShip, open, draw, stats };
}());
