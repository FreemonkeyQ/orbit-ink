// Bilingual UI. The source strings are Chinese, so they double as the lookup keys: t('发射飞船')
// returns the English entry when the UI language is English and falls back to the Chinese source
// when a translation is missing. That keeps extraction mechanical and makes an incomplete
// dictionary degrade to Chinese instead of showing raw keys.
//
// Language resolves from ?lang=, then localStorage, then navigator.language. Switching is
// persisted. apply() walks the DOM and translates text nodes plus aria-label/title/placeholder,
// and a MutationObserver keeps dynamic content translated.
(function () {
  'use strict';

  const EN = {
    // Document and chrome
    '星际手稿 · Orbit Ink': 'Orbit Ink · Star Manuscript',
    '星际手稿': 'Star Manuscript',
    '星际手稿 · 2.5D 共享星图': 'Orbit Ink · shared 2.5D star chart',
    '接入空域': 'Joining airspace',
    '飞行操作': 'Flight controls',
    '菜单': 'Menu',
    '关闭': 'Close',
    '返回': 'Back',
    '返回上一视角（Esc）': 'Back to previous view (Esc)',
    '搜索天体': 'Search celestial bodies',
    '搜索天体，例如 半人马座 A': 'Search celestial bodies, e.g. Centaurus A',
    '天体搜索结果': 'Celestial body search results',
    '没有匹配的天体': 'No matching celestial bodies',
    '恒星': 'Star',
    '行星': 'Planet',
    '卫星': 'Moon',
    '矮行星': 'Dwarf planet',
    '小行星': 'Asteroid',
    '彗星': 'Comet',
    '探测器': 'Probe',
    '星系': 'Galaxy',
    '星云': 'Nebula',
    '星团': 'Star cluster',
    '黑洞': 'Black hole',
    '中子星': 'Neutron star',
    '类星体': 'Quasar',
    '区域': 'Region',
    '系外行星': 'Exoplanet',
    '天体': 'Celestial body',
    '关闭影像': 'Close image',
    'AI 主体重建': 'AI subject reconstruction',
    '三维重建': '3D reconstruction',
    '费米气泡（γ射线）': 'Fermi bubbles (gamma rays)',
    '累计航程': 'Distance flown',
    '飞行时间': 'Flight time',
    '太阳至银河系中心': 'Sun to Galactic Center',
    '银河恒星盘参考直径': 'Reference stellar-disk diameter',
    '费米气泡高度': 'Fermi bubble height',
    '棒旋星系': 'Barred spiral galaxy',
    '三维表示': '3D representation',
    '正面': 'Front',
    '背面': 'Back',
    'XYZ 密度体 · 光线步进': 'XYZ density volume · ray marching',
    '真实球体 · 球面材质': 'True sphere · spherical material',
    '实体三角网格': 'Solid triangle mesh',
    'AI 颜色与形态参考 · 二维图片': 'AI color and morphology reference · 2D image',
    '立体模型采用真实体积或网格；未观测深度为艺术推断。': 'The 3D model uses real volumes or meshes; unobserved depths are artistic inferences.',
    'AI 艺术重建 · 非直接观测': 'AI artistic reconstruction · not a direct observation',
    '纹理、颜色与未观测部分为艺术表达；科学参数见档案。': 'Textures, colors and unobserved regions are artistic interpretations; see the dossier for scientific parameters.',
    'AI 艺术重建 · 非观测原图，非实测三维几何': 'AI artistic reconstruction · not an observed image or measured 3D geometry',
    '关闭机库': 'Close hangar',

    // Hangar and design bench
    '我的机库': 'My hangar',
    '新建飞船': 'New ship',
    '编辑当前飞船': 'Edit current ship',
    '机库还没有飞船。点「新建飞船」，画出属于你的第一艘。': 'Your hangar has no ships yet. Choose “New ship” to draw your first one.',
    '这艘飞船已不在机库，请新建一艘。': 'This ship is no longer in the hangar. Create a new one.',
    '飞船设计台': 'Ship design bench',
    '关闭设计台': 'Close design bench',
    '装配飞船': 'Equip ship',
    '装配并发射': 'Equip and launch',
    '存入机库': 'Store in hangar',
    '船名': 'Ship name',
    '给你的飞船命名': 'Name your ship',
    '机头朝右 →': 'Nose to the right →',
    '落笔开始画自己的飞船': 'Start drawing your own ship',
    '画板': 'Sketch',
    'AI 精绘': 'AI refine',
    '3D 预览': '3D preview',
    '飞行参数': 'Flight parameters',
    '撤销': 'Undo',
    '清空画板': 'Clear board',
    '画笔颜色': 'Ink colour',
    '画笔粗细': 'Ink width',
    '生成精绘': 'Generate refinement',
    '重新精绘': 'Refine again',
    '重试精绘': 'Retry refinement',
    '精绘中…': 'Refining…',
    '恢复上次草图': 'Restore last sketch',
    '去画草图': 'Go draw a sketch',
    '手绘原稿': 'Hand-drawn original',
    '精绘外观': 'Refined look',
    '精绘完成。满意就点下方按钮装配，不满意可重新精绘。': 'Refinement ready. Use the button below to equip, or refine again if it does not match.',

    // Flight menu
    '飞行菜单': 'Flight menu',
    '舰队排名': 'Fleet ranking',
    '飞行仪表': 'Flight instruments',
    '星际图鉴': 'Star atlas',
    '航行记录': 'Flight log',
    '飞行指南': 'Flight guide',
    '切换至 3D 环绕': 'Switch to 3D orbit',
    '切换至 2.5D': 'Switch to 2.5D',
    '开启音效': 'Enable sound',
    '关闭音效': 'Mute sound',
    '隐藏界面': 'Hide interface',
    '显示界面': 'Show interface',
    '共享空域排行榜': 'Shared airspace leaderboard',
    '排行榜': 'Leaderboard',
    '完整排名': 'Full ranking',
    '展开舰队排行榜': 'Expand fleet leaderboard',
    '折叠舰队排行榜': 'Collapse fleet leaderboard',
    '折叠排行榜': 'Collapse leaderboard',
    '排行榜视图': 'Leaderboard view',
    '查看舰队排名': 'Show fleet ranking',
    '查看我的飞船': 'Show my ships',
    '我的舰队': 'My fleet',
    '我的飞船列表，点击可追踪飞船': 'My ships, click to track',
    '本账号暂无飞船': 'No ships on this account',
    '等待舰队数据…': 'Waiting for fleet data…',
    '实时同步': 'Live',
    '重新连接中 · 排名待更新': 'Reconnecting · ranking updating',
    '共享航线离线 · 等待恢复': 'Shared route offline · waiting to recover',
    '本机试飞排名': 'Local practice ranking',

    // HUD
    '我的航速': 'My speed',
    '发射飞船': 'Launch ship',
    '全程巡游': 'Grand tour',
    '停止全程巡游': 'Stop the grand tour',
    '停止巡游': 'Stop tour',
    '从地球自动巡游到可观测宇宙边缘': 'Fly the whole route from Earth to the edge of the observable universe',
    '巡游中': 'On tour',
    '自动巡游': 'Auto tour',
    '全程巡游已停止': 'Grand tour stopped',
    '起飞后测速': 'Speed test after launch',
    '回到我的飞船': 'Back to my ship',
    '暂停或继续': 'Pause or resume',
    '暂停或继续（P）': 'Pause or resume (P)',
    '我的航速与并排测速': 'My speed and side-by-side test',
    '查看速度差、并排测速与到达时间': 'See speed difference, side-by-side test and arrival time',
    '航行星图。拖动平移，滚轮或双指捏合缩放': 'Flight chart. Drag to pan, wheel or pinch to zoom',
    '太阳系日心星图。拖动平移，滚轮缩放，按住 Shift 拖动可旋转。也可在天体列表中定位。': 'Heliocentric chart. Drag to pan, wheel to zoom, Shift-drag to rotate. You can also pick a body from the list.',
    '在太阳系中定位天体': 'Locate a body in the solar system',
    '查看固定历元的真实天体方位': 'Show true body positions at the fixed epoch',
    '航线示意 · 天体与间距非等比': 'Route sketch · bodies and spacing not to scale',
    '固定历元星位 · 距离压缩': 'Fixed-epoch positions · compressed distances',
    '星位图': 'Position map',
    '航线图': 'Route map',
    '太阳系': 'Solar system',
    '太阳系全景': 'Solar system overview',
    '当前航段': 'Current leg',
    '飞船近景': 'Ship close-up',
    '星图浏览': 'Chart browsing',
    '天体检视': 'Body inspection',
    '三维航段': '3D leg',
    '三维近景': '3D close-up',
    '远征全图': 'Full expedition map',
    '视角': 'View',
    '星图': 'Star chart',
    '观测影像': 'Observed image',
    '结构重建': 'Structure model',
    '航图尺度镜头': 'Chart scale lens',
    '航图尺度与视角': 'Chart scale and view',
    '尺度镜头': 'Scale lens',
    '飞船': 'Ship',
    '航段': 'Leg',
    '俯视': 'Top view',
    '全航程': 'Full route',
    '内太阳系': 'Inner system',
    '外行星': 'Outer planets',
    '邻星': 'Nearby stars',
    '银河系': 'Milky Way',
    '本星系群': 'Local Group',
    '宇宙网': 'Cosmic web',
    '远征航图。真实方向与压缩距离；拖动旋转，Shift 拖动平移，双击回到俯视，滚轮缩放；点击天体查看档案。': 'Expedition chart. Real directions and compressed distances; drag to orbit, Shift-drag to pan, double-click to reset the top view, wheel to zoom, click a body for its dossier.',
    '飞船近景。镜头位于飞船处，拖动可 3D 环绕；周围天体按真实位置与尺寸随航行移动，滚轮缩放。': 'Ship close-up. The camera sits at the ship; drag to orbit in 3D, wheel to zoom. Surrounding bodies keep their real positions and sizes as they pass by.',

    // Instruments
    '飞行概况': 'Flight overview',
    '当前航速': 'Current speed',
    '整备待发': 'Standing by',
    '永久增速': 'Permanent boost',
    '已加速 0 次': 'Boosted 0 times',
    '下一站': 'Next stop',
    '剩余距离': 'Remaining distance',
    '预计剩余航时': 'Estimated time remaining',
    '从': 'From',
    '已飞': 'flown',
    '全长': 'Total',
    '附近飞船': 'Nearby ships',
    '显示上限': 'Show at most',
    '0 艘': '0 ships',
    '1 艘': '1 ship',
    '3 艘': '3 ships',
    '5 艘': '5 ships',
    '8 艘': '8 ships',
    '等待附近飞船的位置…': 'Waiting for nearby ship positions…',
    '附近暂无其他飞船': 'No other ships nearby',
    '已隐藏附近飞船': 'Nearby ships hidden',
    '同航段测速': 'Same-leg speed test',
    '重新取样': 'Resample',
    '我的飞船': 'My ship',
    '我的飞船外观': 'My ship exterior',
    '货运参考机': 'Cargo reference ship',
    '航行参数': 'Flight parameters',
    '机型巡航设定': 'Cruise setting',
    '固有加速度': 'Proper acceleration',
    '参考系经过时间': 'Reference frame time',
    '船上经过时间': 'Onboard time',
    '时钟速率': 'Clock rate',
    '引擎能量': 'Engine energy',
    '已抵达航点': 'Waypoints reached',
    '舰队排名': 'Fleet ranking',
    '物理模型': 'Physics model',
    '航点目录': 'Waypoint directory',
    '航行数据保存在本机': 'Flight data is stored on this device',
    '舰队实时同步 · 航行记录保存在本机': 'Fleet synced live · flight log stored on this device',
    '共享空域在线': 'Shared airspace online',
    '正在重连共享空域': 'Reconnecting to shared airspace',
    '单人试飞': 'Solo test flight',

    // Profile
    '设置飞行员资料': 'Set up pilot profile',
    '我的设置': 'My settings',
    '舰队名称': 'Fleet name',
    '保存设置': 'Save settings',
    '（未命名舰队）': '(unnamed fleet)',
    '未设置用户名': 'Username not set',
    '请填写舰队名称，或点「随机」。': 'Enter a fleet name, or press Random.',
    '其他飞行员看到的身份': 'How other pilots see you',
    '用户名': 'Username',
    '随机': 'Random',
    '头像': 'Avatar',
    '选择头像': 'Choose an avatar',
    '跳过': 'Skip',
    '完成': 'Done',
    '1 至 24 字': '1 to 24 characters',
    '（未命名）': '(unnamed)',
    '请填写用户名，或点「随机」。': 'Enter a username, or press Random.',
    '保存失败，请重试。': 'Could not save. Try again.',

    // Waypoints. The Chinese names stay the persistence keys; these are display only.
    '太阳': 'Sun',
    '水星': 'Mercury',
    '金星': 'Venus',
    '月球': 'Moon',
    '地球': 'Earth',
    '火星': 'Mars',
    '灶神星': 'Vesta',
    '小行星带': 'Asteroid belt',
    '谷神星': 'Ceres',
    '木星': 'Jupiter',
    '土星': 'Saturn',
    '天王星': 'Uranus',
    '海王星': 'Neptune',
    '哈雷彗星': "Halley's Comet",
    '冥王星': 'Pluto',
    '柯伊伯带': 'Kuiper belt',
    '日球层顶': 'Heliopause',
    '奥尔特云': 'Oort cloud',
    '比邻星': 'Proxima Centauri',
    '天狼星': 'Sirius',
    '猎户座大星云': 'Orion Nebula',
    '银河系边缘': 'Milky Way edge',
    '大麦哲伦云': 'Large Magellanic Cloud',
    '仙女座星系': 'Andromeda galaxy',
    '三角座星系': 'Triangulum galaxy',
    '本星系群边缘': 'Local Group edge',
    'M81 星系群': 'M81 group',
    '半人马座 A 星系群': 'Centaurus A group',
    '室女座星系团': 'Virgo Cluster',
  };

  // Composed strings the UI builds at runtime. Exact keys cannot cover these, so a small set of
  // patterns handles the recurring shapes. Anything unmatched falls back to Chinese.
  const PATTERNS = [
    [/^脉冲 \+(\d+(?:\.\d+)?) m\/s$/, m => `Pulse +${m[1]} m/s`],
    [/^观察 (.+)$/, m => `Watching ${t(m[1])}`],
    [/^(\d+) 人在线$/, m => `${m[1]} online`],
    [/^(\d+) 人在线　·　当前飞船第 (\d+) 名$/, m => `${m[1]} online · your ship is #${m[2]}`],
    [/^当前飞船第 (\d+) 名$/, m => `Your ship is #${m[1]}`],
    [/^(\d+) 艘飞船$/, m => `${m[1]} ships`],
    [/^已加速 (\d+) 次$/, m => `Boosted ${m[1]} times`],
    [/^本航次 (\d+) 次$/, m => `${m[1]} this flight`],
    [/^巡航 (.+)$/, m => `Cruise ${m[1]}`],
    [/^第 (\d+) 名$/, m => `Rank ${m[1]}`],
    [/^前往(.+)$/, m => `Bound for ${t(m[1])}`],
    [/^飞往 (.+)$/, m => `Bound for ${t(m[1])}`],
    [/^剩余 (.+)　·　约 (.+)$/, m => `${m[1]} left · about ${m[2]}`],
    [/^从 (.+) 已飞 (.+)$/, m => `From ${t(m[1])}, flown ${m[2]}`],
    [/^全长 (.+)$/, m => `Total ${m[1]}`],
    [/^(.+) · 航速$/, m => `${t(m[1])} · speed`],
    [/^(.+) · 飞行仪表$/, m => `${t(m[1])} · flight instruments`],
    [/^当前飞船：(.+) · 巡航永久加成 \+(.+)$/, m => `Current ship: ${t(m[1])} · permanent cruise boost +${m[2]}`],
    [/^比(.+)快 (.+)$/, m => `${m[2]} faster than ${t(m[1])}`],
    [/^比(.+)慢 (.+)$/, m => `${m[2]} slower than ${t(m[1])}`],
    [/^与(.+)同速$/, m => `Same speed as ${t(m[1])}`],
    [/^预计与(.+)相比，(.+)$/, m => `Compared with ${t(m[1])}, ${m[2]}`],
    [/^预计与(.+)(.+)$/, m => `Expected ${m[2]} with ${t(m[1])}`],
    [/^追踪　(.+)$/, m => `Tracking ${t(m[1])}`],
    [/^已复制邀请链接(.*)$/, m => `Invite link copied${m[1]}`],
    [/^邀请地址已就绪(.*)$/, m => `Invite link ready${m[1]}`],
    [/^请复制上方邀请链接$/, () => 'Copy the invite link above'],
    [/^此链接仅本机可用$/, () => ' · this link only works on this machine'],
    [/^航行中$/, () => 'In flight'],
    [/^整备中$/, () => 'Standing by'],
    [/^已暂停$/, () => 'Paused'],
    [/^已抵达$/, () => 'Arrived'],
    [/^全程巡游完成 · (\d+) 站$/, m => 'Grand tour complete · ' + m[1] + ' stops'],
    [/^全程巡游 · \d+\/\d+( · 暂停)?$/, () => 'Grand tour'],
    [/^全程巡游  \/  \d+$/, () => 'Grand tour'],
    [/^已结束$/, () => 'Finished'],
    [/^自主航行$/, () => 'Flying unattended'],
    [/^离线$/, () => 'Offline'],
    [/^在航线上$/, () => 'On the route'],
    [/^(\d+) 天 (\d+) 小时$/, m => `${m[1]} d ${m[2]} h`],
    [/^(\d+) 小时 (\d+) 分$/, m => `${m[1]} h ${m[2]} m`],
    [/^(\d+) 天$/, m => `${m[1]} d`],
    [/^(\d+) 小时$/, m => `${m[1]} h`],
    [/^(\d+)天(\d+)时(\d+)分$/, m => `${m[1]}d ${m[2]}h ${m[3]}m`],
    [/^(\d+)时(\d+)分$/, m => `${m[1]}h ${m[2]}m`],
    [/^(\d+)分$/, m => `${m[1]}m`],
    [/^预计早到 (.+)$/, m => `Expected to arrive ${m[1]} earlier`],
    [/^预计晚到 (.+)$/, m => `Expected to arrive ${m[1]} later`],
    [/^预计同时抵达$/, () => 'Expected to arrive together'],
    [/^起飞一小时后领先 (.+)$/, m => `${m[1]} ahead after one hour`],
    [/^起飞一小时后落后 (.+)$/, m => `${m[1]} behind after one hour`],
    [/^一小时里程相同$/, () => 'Same distance in one hour'],
    [/^画出机身和机翼后可比较航程。$/, () => 'Draw a hull and wings to compare range.'],
    [/^再画几笔，补全机身轮廓。$/, () => 'Add a few strokes to complete the outline.'],
    [/^画出你的飞船，就能生成精绘。$/, () => 'Draw your ship to generate a refinement.'],
    [/^连接共享空域后可使用精绘。$/, () => 'Join the shared airspace to use refinement.'],
    [/^共享空域连接已断开，正在重连…$/, () => 'Shared airspace connection dropped, reconnecting…'],
    [/^AI 精绘需要 Node 服务：在项目目录运行 node server\.mjs，打开它打印的地址。$/, () => 'AI refinement needs the Node service: run node server.mjs in the project directory and open the address it prints.'],
    [/^精绘服务暂时无法连接。$/, () => 'The refinement service is unreachable.'],
    [/^正在连接精绘服务…$/, () => 'Connecting to the refinement service…'],
    [/^本服务已关闭 AI 精绘。$/, () => 'AI refinement is disabled on this service.'],
    [/^使用本机 Codex 额度$/, () => 'Uses this machine’s Codex quota'],
    [/^使用服务端图像 API，可能产生费用$/, () => 'Uses the server image API and may cost money'],
    [/^正在提交草图…$/, () => 'Submitting sketch…'],
    [/^正在精绘，可先关闭设计台。$/, () => 'Refining. You can close the bench.'],
    [/^上一张草图正在精绘。$/, () => 'The previous sketch is still refining.'],
    [/^生成未完成，可重试。$/, () => 'Generation did not finish. Retry.'],
    [/^请补全机身和机翼，再装配。$/, () => 'Complete the hull and wings before equipping.'],
    [/^先完成精绘，再装配。$/, () => 'Finish the refinement before equipping.'],
    [/^请先为这架飞行器命名。$/, () => 'Name this ship first.'],
    [/^机型超过共享画板容量，请减少笔画或清空后重画。$/, () => 'This design exceeds the shared board capacity. Reduce strokes or clear and redraw.'],
    [/^先画出你的第一艘飞船。$/, () => 'Draw your first ship first.'],
    [/^飞船未保存，请重试。$/, () => 'The ship was not saved. Try again.'],
    [/^飞船保存失败，请重试。$/, () => 'Saving the ship failed. Try again.'],
    [/^引擎点火 · (.+)$/, m => `Engine ignition · ${t(m[1])}`],
    [/^当前操控 · (.+)$/, m => `Now piloting · ${t(m[1])}`],
    [/^新船已发射 · (.+)$/, m => `New ship launched · ${t(m[1])}`],
    [/^已存入机库 · (.+)$/, m => `Stored in hangar · ${t(m[1])}`],
    [/^装配完成 · (.+)$/, m => `Equipped · ${t(m[1])}`],
    [/^抵达 (.+) · 航点已记录$/, m => `Arrived at ${t(m[1])} · waypoint recorded`],
    [/^巡航永久加成 \+(.+)$/, m => `Permanent cruise boost +${m[1]}`],
    [/^信号中断 · 正在重连共享空域$/, () => 'Signal lost · reconnecting to the shared airspace'],
    [/^正在接入共享空域$/, () => 'Joining the shared airspace'],
    [/^连接共享航线中…$/, () => 'Connecting to the shared route…'],
    [/^重新连接$/, () => 'Reconnect'],
  ];

  const KEY = 'orbit-ink.lang';
  const ATTRS = ['aria-label', 'title', 'placeholder'];
  const originals = new WeakMap();
  let lang = 'zh';

  function resolve(text, depth = 0) {
    if (lang !== 'en' || depth > 3) return text;
    if (EN[text] !== undefined) return EN[text];
    for (const [pattern, build] of PATTERNS) {
      const m = text.match(pattern);
      if (!m) continue;
      // Captured groups can themselves be translatable, e.g. a duration inside an ETA line.
      const groups = m.slice(1).map(g => (g === undefined ? g : resolve(g, depth + 1)));
      return build([m[0], ...groups]);
    }
    return text;
  }

  function detect() {
    try {
      const q = new URLSearchParams(location.search).get('lang');
      if (q === 'zh' || q === 'en') return q;
    } catch {}
    try {
      const saved = localStorage.getItem(KEY);
      if (saved === 'zh' || saved === 'en') return saved;
    } catch {}
    return /^zh\b/i.test(navigator.language || '') ? 'zh' : 'en';
  }

  function t(source) { return lang === 'en' ? (EN[source] ?? source) : source; }

  function translateText(node) {
    const current = node.nodeValue;
    let record = originals.get(node);
    if (!record) record = { source: current, output: null };
    // The page replaced this text itself: treat the new value as a fresh source string.
    else if (current !== record.output) record.source = current;
    originals.set(node, record);
    const trimmed = record.source.trim();
    if (!trimmed) { record.output = current; return; }
    const value = record.source.replace(trimmed, resolve(trimmed));
    record.output = value;
    if (current !== value) node.nodeValue = value;
  }

  function translateElement(el) {
    for (const name of ATTRS) {
      if (!el.hasAttribute(name)) continue;
      const key = name + '\u0000';
      let store = originals.get(el);
      if (!store) { store = {}; originals.set(el, store); }
      const current = el.getAttribute(name);
      let record = store[key];
      if (!record) record = store[key] = { source: current, output: null };
      // The page updated the attribute itself (sound toggle, camera view): re-read the source.
      else if (current !== record.output) record.source = current;
      const next = resolve(record.source);
      record.output = next;
      if (current !== next) el.setAttribute(name, next);
    }
  }

  let originalTitle = null;
  function translateTitle() {
    if (originalTitle === null) originalTitle = document.title;
    const next = resolve(originalTitle);
    if (document.title !== next) document.title = next;
  }

  function apply(root) {
    const scope = root && root.nodeType ? root : document.body;
    if (!scope) return;
    const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let n = walker.currentNode; n; n = walker.nextNode()) {
      if (n.nodeType === Node.TEXT_NODE) {
        const parent = n.parentElement;
        if (parent && !/^(SCRIPT|STYLE|TEXTAREA)$/.test(parent.tagName)) translateText(n);
      } else if (n.nodeType === Node.ELEMENT_NODE) translateElement(n);
    }
  }

  function setLang(next) {
    if (next !== 'zh' && next !== 'en') return;
    lang = next;
    document.documentElement.lang = next === 'en' ? 'en' : 'zh-CN';
    try { localStorage.setItem(KEY, next); } catch {}
    translateTitle();
    apply(document.body);
    window.dispatchEvent(new Event('orbit-lang'));
  }

  lang = detect();
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';

  let scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => { scheduled = false; apply(document.body); });
  }

  window.I18n = { t, apply, setLang, get lang() { return lang; }, en: EN };
  window.addEventListener('DOMContentLoaded', () => {
    translateTitle();
    apply(document.body);
    new MutationObserver(schedule).observe(document.body, {
      childList: true, subtree: true, characterData: true,
      attributes: true, attributeFilter: ATTRS,
    });
  });
}());
