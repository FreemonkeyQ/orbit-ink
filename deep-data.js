// Curated astronomy showcase, not an exhaustive scientific archive.
// Original Chinese summaries; linked institutions/authors retain source attribution.
// Units: light-years, AU, days, kelvin, Earth/solar radii and masses, kilometres.
(() => {
  'use strict';
  const checkedAt = '2026-12-08';
  const source = (label, url) => ({label, url});
  const wiki = title => source(`Wikipedia · ${title.replaceAll('_', ' ')}`, `https://en.wikipedia.org/wiki/${encodeURIComponent(title)}`);
  const eso = id => source(`ESO · ${id}`, `https://www.eso.org/public/news/${id}/`);
  const ads = code => source(`研究论文 · ${code}`, `https://ui.adsabs.harvard.edu/abs/${code}/abstract`);
  const tap = host => source(`NASA Exoplanet Archive · pscomppars · ${host}`, 'https://exoplanetarchive.ipac.caltech.edu/TAP/sync?query=' + encodeURIComponent(`select * from pscomppars where hostname='${host.replaceAll("'", "''")}'`) + '&format=json');
  const proximaPaper = source('Suárez Mascareño 等 · NIRPS · 2025', 'https://arxiv.org/html/2507.21751v1');
  const quintetSource = source('NASA · Webb 星系相互作用 · 2022', 'https://science.nasa.gov/missions/webb/nasas-webb-sheds-light-on-galaxy-evolution-black-holes/');
  const atmosphereSource = source('NASA/STScI · 55 Cancri e · 2024', 'https://webbtelescope.org/contents/news-releases/2024/news-2024-102');
  const obs = (instrument, year, result, wavelength, sources = []) => ({instrument, year, result, wavelength, sources});
  const artNote = '艺术家构想：颜色、纹理、示意尺寸与布局不是实测地表或三维位置。';
  const hzNote = '宜居带是依赖气候模型的辐照范围，不代表海洋、生命或宜居环境；平衡温度不是地表温度。';
  const palettes = {lava: ['#2b1a18', '#8d3b25', '#ff7a32', '#ffd27a'], desert: ['#4a3022', '#b06d45', '#d9aa72', '#fff0c2'], temperate: ['#343943', '#687c88', '#a5a6a0', '#e8e4ce'], gas: ['#5c3a2e', '#b87952', '#e5b378', '#ffe8c6'], ice: ['#384a5a', '#7897a8', '#b7d2dd', '#f4fbff']};
  // Nulls are scientific unknowns. Display fallbacks never overwrite science fields.
  function planet(key, radiusEarth, massEarth, au, days, temp, year, style, extra = {}) {
    return {key, radiusEarth, massEarth, au, days, temp, year, status: 'confirmed', radiusOrigin: radiusEarth === null ? 'unknown' : 'measured', massKind: 'mass', tempKind: temp === null ? null : 'equilibrium', hz: false, type: '系外行星（组成未定）', style, palette: palettes[style], display: {kind: 'artistic', radiusEarth: style === 'gas' ? 11 : 1, note: artNote}, uncertainty: hzNote, ...extra};
  }
  function system(host, name, distancePc, temp, radiusSolar, massSolar, spectral, color, planets, sources, note, observations) {
    return {archiveHost: host, distanceLy: Number((distancePc * 3.26156).toFixed(3)), hzBand: null, hzNote, star: {name, temp, tempKind: 'effective', radiusSolar, massSolar, spectral, color}, planets, sources: [tap(host), ...sources], checkedAt, note, uncertainty: 'NASA 综合表各列可能来自不同论文，中央值不等于无误差或统一轨道解。' + hzNote, observations, display: {kind: 'artistic', note: artNote}};
  }
  const systems = {
    'TRAPPIST-1': system('TRAPPIST-1', 'TRAPPIST-1', 12.42988881, 2566, .1192, .0898, 'M8V', '#e97854', [
      planet('b', 1.116, 1.374, .01154, 1.510826, 397.6, 2016, 'lava'),
      planet('c', 1.097, 1.308, .0158, 2.421937, 339.7, 2016, 'desert'),
      planet('d', .788, .388, .02227, 4.049219, 286.2, 2017, 'temperate'),
      planet('e', .920, .692, .02925, 6.101013, 249.7, 2017, 'temperate', {hz: true}),
      planet('f', 1.045, 1.039, .03849, 9.20754, 217.7, 2017, 'temperate', {hz: true}),
      planet('g', 1.129, 1.321, .04683, 12.352446, 197.3, 2017, 'temperate', {hz: true}),
      planet('h', .755, .326, .06189, 18.772866, 171.7, 2017, 'ice')
    ], [ads('2021PSJ.....2....1A'), eso('eso1706')], '七颗凌日行星；半径来自凌日，质量来自凌日计时动力学。e/f/g 常列入模型宜居带，未证实海洋。', [obs('TRAPPIST / Spitzer', 2017, '联合凌日观测建立七行星系统。', '可见光 / 红外')]),
    '比邻星': system('Proxima Cen', '比邻星', 1.30119, 2900, .141, .1221, 'M5.5V', '#d9654e', [
      planet('d', null, .260, .02881, 5.12338, 282, 2025, 'desert', {massKind: 'minimum', proposedYear: 2022, confirmedYear: 2025}),
      planet('b', null, 1.055, .04848, 11.18465, 218, 2016, 'temperate', {massKind: 'minimum', hz: true}),
      planet('c', null, null, null, null, null, 2020, 'ice', {status: 'disputed', massKind: 'minimum', proposed: {days: 1900, massEarth: 5.8, massKind: 'minimum', sources: [proximaPaper]}, display: {kind: 'artistic', radiusEarth: 1, au: 1.5, note: '仅作历史候选轨道示意，不是确认轨道。'}, uncertainty: '2020 年提出；2025 年联合数据对约 1900 天信号证据不确定，未确认，也不等于严格排除。'})
    ], [eso('eso1629'), eso('eso2202'), proximaPaper], 'b 已确认；d 在 2022 年是候选，2025 年联合 NIRPS/HARPS/档案数据确认；c 仍有争议。三者均无凌日半径测量。', [obs('HARPS / UVES', 2016, '发现约 11 天的 b。', '可见光'), obs('ESPRESSO', 2022, '提出五天周期的候选 d。', '可见光'), obs('NIRPS / HARPS / ESPRESSO / UVES', 2025, '确认 d；c 信号证据不确定。', '近红外 / 可见光', [proximaPaper])]),
    '巴纳德星': system("Barnard's star", '巴纳德星', 1.82655, 3195, .185, .162, 'M4V', '#d87058', [
      planet('d', null, .263, .0188, 2.3402, 483, 2025, 'lava', {massKind: 'minimum'}),
      planet('b', null, .299, .0229, 3.1542, 438, 2024, 'lava', {massKind: 'minimum'}),
      planet('c', null, .335, .0274, 4.1244, 400, 2025, 'desert', {massKind: 'minimum'}),
      planet('e', null, .193, .0381, 6.7392, 340, 2025, 'desert', {massKind: 'minimum'})
    ], [ads('2025ApJ...982L...1B'), eso('eso2414')], '四颗短周期亚地球最低质量行星；2018 年的长周期候选并非当前 Barnard b。未测半径，不能断言表面组成。', [obs('ESPRESSO', 2024, '发现短周期 b，并报告其他候选信号。', '可见光'), obs('MAROON-X / ESPRESSO', 2025, '联合径向速度分析支持四颗行星。', '可见光')]),
    '飞马座51': system('51 Peg', '飞马座51', 15.4614, 5761, 1.19, 1.07, 'G型', '#ffe0b0', [
      planet('b', null, 193.87532827, .052, 4.2307966, 1328.93, 1995, 'gas', {type: '热木星', massOrigin: '光谱动力学估计'})
    ], [ads('2026A&A...710A.345C'), wiki('51_Pegasi_b')], '1995 年发现首颗绕类太阳主序星的系外行星；并非人类发现的第一颗系外行星。非凌日，未测半径。', [obs('ELODIE', 1995, '检测 4.23 天径向速度周期。', '可见光')]),
    '巨蟹座55': system('55 Cnc', '巨蟹座55 A', 12.5855, 5198, .98, 1.015, 'G8V', '#ffe2b4', [
      planet('e', 1.875, 7.99, .01544, .7365474, 1958, 2004, 'lava', {type: '炙热超级地球'}),
      planet('b', null, 276, .118, 14.651552, 700, 1996, 'gas', {massKind: 'minimum'}),
      planet('c', null, 56.6, .247, 44.3936, 499.27, 2004, 'gas', {massKind: 'minimum'}),
      planet('f', null, 48.5, .802, 260.58, 277.07, 2007, 'gas', {massKind: 'minimum'}),
      planet('d', null, 1214.10451474, 5.6, 4799, 104.85, 2002, 'gas', {massKind: 'minimum'})
    ], [ads('2018A&A...619A...1B'), ads('2026A&A...705A.190M'), atmosphereSource], '五颗确认行星；仅 e 测得凌日半径。其余使用 NASA pl_msinie 最低质量而非假定真实质量；JWST 支持 e 的次生大气解释，不是生命证据。', [obs('JWST NIRCam / MIRI', 2024, '热辐射与光谱提供次生大气证据。', '近红外 / 中红外', [atmosphereSource])]),
    '波江座ε': system('eps Eri', '波江座ε', 3.2026, 5020.38, .759106, .82, 'K2V', '#ffd59a', [
      planet('b', null, 317.828407, 3.53, 2680, 112.26, 2000, 'gas', {massOrigin: '联合动力学估计'})
    ], [ads('2025AJ....170..301T'), wiki('Epsilon_Eridani')], '确认巨行星与碎屑盘；盘中的结构不是额外行星的直接确认。非凌日行星半径未知。', [obs(null, 2000, '径向速度发现巨行星信号；仪器细节见来源。', '可见光')]),
    '开普勒-90': system('KOI-351', '开普勒-90', 848.254, 6080, 1.2, 1.2, 'G型', '#fff0c8', [
      planet('b', 1.31, null, .074, 7.008151, 1062, 2013, 'lava'),
      planet('c', 1.19, null, .089, 8.719375, 987, 2013, 'desert'),
      planet('i', 1.32, null, .1201380843, 14.44912, 709, 2017, 'desert'),
      planet('d', 2.87, null, .32, 59.73667, 520, 2013, 'temperate'),
      planet('e', 2.66, null, .42, 91.93913, 450, 2013, 'temperate'),
      planet('f', 2.88, null, .48, 124.9144, 407, 2013, 'temperate'),
      planet('g', 7.718, 15, .71704, 210.73514, 342, 2013, 'gas'),
      planet('h', 11.252, 203, .97062, 331.60296, 294, 2013, 'gas')
    ], [ads('2014ApJ...781...18C'), ads('2018AJ....155...94S'), ads('2024ApJS..270....8W'), ads('2025AJ....170..146S')], '八颗凌日行星；b/c/i/d/e/f 的综合表质量是质量—半径关系计算值，本展示不当作测量质量。g/h 采用 2025 年质量结果。', [obs('Kepler', 2013, '凌日信号揭示紧凑多行星系统。', '可见光'), obs('Kepler 档案 / 机器学习', 2017, '识别第八颗行星 i。', '可见光')]),
    'PDS 70': system('PDS 70', 'PDS 70', 113.064, 4109, 1.26, .982, 'K7型', '#ffd29a', [
      planet('b', 21.97, 1017, 20.8, 43500, 1392, 2018, 'gas', {radiusOrigin: 'estimated', massOrigin: '演化/光谱模型估计', tempKind: 'effective', effectiveTempK: 1392, type: '正在形成的巨行星'}),
      planet('c', 22.19, 2384, 34.3, null, 1054, 2019, 'gas', {radiusOrigin: 'estimated', massOrigin: '演化/光谱模型估计', tempKind: 'effective', effectiveTempK: 1054, type: '正在形成的巨行星'})
    ], [ads('2021AJ....161..148W'), eso('eso1821'), eso('eso2111')], 'b/c 直接成像，c 的行星周盘由 ALMA 分辨。质量、半径、温度依赖年轻行星模型；热辐射温度不能称为恒星照射平衡温度。c 的周期未知。', [obs('VLT SPHERE', 2018, '直接成像 b。', '近红外'), obs('VLT MUSE', 2019, '探测 c 的吸积相关 Hα 发射。', '可见光 Hα'), obs('ALMA', 2021, '分辨 c 的行星周尘埃盘，未直接发现卫星。', '毫米 / 亚毫米', [eso('eso2111')])])
  };
  systems['比邻星'].hzBand = [.03731, .088];
  systems['比邻星'].hzOrigin = '2025 论文气候模型估计';
  for (const s of Object.values(systems)) for (const p of s.planets) {
    p.sources = p.sources || s.sources;
    if (p.massEarth === null) p.massOrigin = 'unknown';
    if (p.radiusEarth === null) p.uncertainty += ' 半径未测；图标大小仅为艺术示意。';
  }
  const structures = {};
  const compact = {};
  // Object-specific reference rows. Null instrument/year means not verified here,
  // not that the object has never been observed. Wikipedia access was unavailable.
  const referenceRows = [
    ['南门二', 'star', 'star', 'Alpha_Centauri', 'A/B 是互绕双星，比邻星是更远的第三成员。', '最近的恒星系统不是三颗星彼此紧挨的示意图。', null, null, '可见光', '成员距离与轨道尺度不同；示意偏移不代表真实星间距。'],
    ['天狼星', 'star', 'star', 'Sirius', '天狼星 A 是夜空视亮度最高的恒星。', '伴星天狼星 B 是白矮星，不是黑洞。', '折射望远镜 · Alvan Clark', 1862, '可见光', '视亮度排名不能等同于本征光度排名。'],
    ['织女星', 'star', 'star', 'Vega', '快速自转，地球视线接近其自转极方向。', '红外过量来自碎屑尘埃，不等于已发现行星。', 'IRAS', 1983, '红外', '旋转使恒星扁平、表面温度随纬度变化；单一球半径是近似。'],
    ['参宿四', 'star', 'star', 'Betelgeuse', '猎户座红超巨星，亮度与外层结构会变化。', '2019–2020 年大变暗与冷却及尘埃遮挡有关。', 'VLT SPHERE', 2021, '可见光', '2021 是结果发表年；距离、半径有明显误差，不能预测确切爆炸日期。'],
    ['参宿七', 'star', 'star', 'Rigel', '猎户座蓝超巨星，属于多星系统。', '蓝色主要反映高光球温度。', null, null, '可见光光谱', '光度和半径依赖距离及恒星大气模型。'],
    ['海山二', 'star', 'star', 'Eta_Carinae', '大质量双星，19 世纪大爆发形成侏儒星云。', '双极外流来自抛出的物质，而非恒星本体双翼。', 'Hubble', null, '可见光', '恒星风遮蔽光球；不能给出单一精确表面半径或爆炸时间。'],
    ['UY Scuti', 'star', 'star', 'UY_Scuti', '盾牌座红超巨星，是变星。', '常见巨大半径估计依赖角直径、温度与距离。', 'VLTI AMBER', 2012, '近红外', '约 1700 太阳半径的历史估计不是确定排名，也不能与另一距离值无条件拼接。'],
    ['WOH G64', 'star', 'star', 'WOH_G64', '位于大麦哲伦云，周围有大量抛出的尘埃。', '2024 年干涉成像分辨出非球形星周包层。', 'VLTI GRAVITY', 2024, '近红外', '成像亮斑包含星周物质，不是清晰裸光球；演化状态及半径依赖模型。'],
    ['史蒂文森 2-18', 'star', 'star', 'Stephenson_2-18', '盾牌座方向的红超巨星，与 Stephenson 2 星团的关联存在不确定性。', '约 2150 太阳半径是依赖距离和温度的估计，不能宣称确定最大。', null, null, '红外光度 / 光谱', '没有直接精确半径；不采用未核实的“2026 年 1840 倍”更新，距离及成员身份影响尺寸。'],
    ['猎户座大星云', 'nebula', 'nebula', 'Orion_Nebula', 'M42 是年轻恒星与电离气体构成的恒星形成区。', '中心梯形星团的年轻大质量恒星照亮周围气体。', 'Hubble', 2006, '可见光 / 近红外', '图像只显示特定波段；云内深度和消光不能由二维图直接恢复。'],
    ['马头星云', 'nebula', 'nebula', 'Horsehead_Nebula', 'Barnard 33 的暗尘埃遮挡背景 IC 434。', '红外能揭示可见光暗区的边缘和部分嵌入源。', 'JWST NIRCam / MIRI', 2024, '近红外 / 中红外', '马头轮廓是投影；背景发射区不等于尘埃云本体。'],
    ['昴星团', 'cluster', 'cluster', 'Pleiades', 'M45 是年轻疏散星团。', '蓝色反射星云来自尘埃散射恒星光。', null, null, '可见光', '反射尘埃不能简单当作星团诞生残云；成员目录和质量范围依选择而变。'],
    ['礁湖星云', 'nebula', 'nebula', 'Lagoon_Nebula', 'M8 含有电离气体、尘埃与年轻恒星。', 'NGC 6530 星团和 Herschel 36 是代表性内部天体。', 'Hubble', 2018, '可见光 / 红外', '图像波段改变尘埃可见度；恒星形成区没有清晰固定外边界。'],
    ['创生柱', 'nebula', 'nebula', 'Pillars_of_Creation', '位于鹰状星云 M16，气体尘埃柱受紫外线雕刻。', '近红外可见嵌入的年轻恒星；中红外突出尘埃。', 'Hubble / JWST NIRCam / MIRI', 2022, '可见光 / 近红外 / 中红外', '1995 年哈勃与 2022 年韦布图像不是同一波段；柱体是否存续不能靠未经证实的传播时间推断。'],
    ['蟹状星云', 'nebula', 'nebula', 'Crab_Nebula', 'M1 是与 1054 年客星记录关联的超新星遗迹。', '中心蟹状脉冲星驱动脉冲星风星云，自转周期约 33 毫秒。', null, 1054, '历史可见光记录', '1054 是历史观测年份，不是现代仪器成像年份；脉冲星周期随时间变化。'],
    ['环状星云', 'nebula', 'nebula', 'Ring_Nebula', 'M57 是恒星抛出外层气体形成的行星状星云。', '中心热恒星照亮环状气体，环形是三维结构的投影。', 'JWST NIRCam / MIRI', 2023, '近红外 / 中红外', '行星状星云与行星无关；不能把二维环当作平面圆环。'],
    ['螺旋星云', 'nebula', 'nebula', 'Helix_Nebula', 'NGC 7293 是较近的行星状星云。', '气体中有被辐射塑造的彗状结，中心是白矮星。', null, null, '可见光 / 红外', '彗状结不是独立彗星；“眼睛”仅为形状昵称。'],
    ['猫眼星云', 'nebula', 'nebula', "Cat's_Eye_Nebula", 'NGC 6543 的内层气体复杂且具有多个壳层。', '周围较淡同心弧记录了不同阶段的质量抛射。', 'Hubble', 2004, '可见光', '多次抛射的机制与伴星作用不是完全确定的解释。'],
    ['蝴蝶星云', 'nebula', 'nebula', 'NGC_6302', 'NGC 6302 是双极行星状星云。', '致密尘埃带遮蔽非常热的中心恒星。', 'Hubble WFC3', 2009, '可见光', '中心温度依光电离模型推断；双翼是气体而不是恒星表面。'],
    ['船底座星云', 'nebula', 'nebula', 'Carina_Nebula', '含多个年轻大质量星团与海山二。', '韦布的宇宙悬崖位于其中的 NGC 3324 区域。', 'JWST NIRCam / MIRI', 2022, '近红外 / 中红外', '宇宙悬崖只覆盖大星云的一部分，不代表整体外形。'],
    ['蜘蛛星云', 'nebula', 'nebula', 'Tarantula_Nebula', '30 Doradus 位于大麦哲伦云。', '中心 R136 星团有年轻大质量恒星，是强烈恒星形成区。', 'JWST NIRCam / NIRSpec / MIRI', 2022, '近红外 / 中红外', '大质量恒星参数依大气与双星模型，不把图像亮度直接转换成质量。'],
    ['银河系中心', 'blackhole', 'milkyway', 'Sagittarius_A*', '人马座 A* 的质量约四百万太阳质量。', '恒星轨道与事件视界望远镜成像提供互补证据。', 'Event Horizon Telescope', 2022, '毫米射电', '2022 是图像发布年，数据主要采于 2017；图像是辐射环而不是实体表面。'],
    ['银河系边缘', 'region', 'region', 'Milky_Way', '银河系恒星盘外仍有恒星晕、气体与暗物质晕。', '外盘存在翘曲，银河系没有锋利的壳状边界。', null, null, '可见光 / 射电', '这是路线标记，不是一个实测边界天体；路线位置为展示约定。'],
    ['大犬座矮星系', 'galaxy', 'irregular', 'Canis_Major_Overdensity', '大犬座方向的恒星过密区曾被解释为矮星系。', '银河盘翘曲等替代解释使独立星系身份有争议。', '2MASS', 2003, '近红外', '独立矮星系不是已确认事实；名称保留为路线兼容标识。'],
    ['人马座矮椭球星系', 'galaxy', 'elliptical', 'Sagittarius_Dwarf_Spheroidal_Galaxy', '银河系卫星星系，正在经历强烈潮汐剥离。', '人马座星流与其物质损失有关，M54 位于中心区域。', null, 1994, '可见光', '星流范围不是当前矮星系本体的固定直径。'],
    ['大麦哲伦云', 'galaxy', 'irregular', 'Large_Magellanic_Cloud', '银河系近邻卫星星系，具有棒状结构。', '含蜘蛛星云、R136 与 SN 1987A 遗迹。', null, 1987, '可见光 / 多波段', '1987 为超新星观测年份；不是整个星系的发现年。'],
    ['小麦哲伦云', 'galaxy', 'irregular', 'Small_Magellanic_Cloud', '低金属丰度的不规则矮星系。', 'NGC 346 是其中著名的恒星形成区。', 'JWST NIRCam', 2023, '近红外', '形态受投影和潮汐作用影响；图中明亮前景星不全是成员。'],
    ['天炉座矮星系', 'galaxy', 'elliptical', 'Fornax_Dwarf', '银河系矮椭球卫星，拥有多颗球状星团。', '与远处天炉座星系团是不同尺度的对象。', null, 1938, '可见光', '暗物质结论来自动力学模型，不是直接拍到暗物质。'],
    ['玉夫座矮星系', 'galaxy', 'elliptical', 'Sculptor_Dwarf', '银河系矮椭球卫星，以老年恒星为主。', '与 NGC 253 玉夫座星系不是同一个对象。', null, 1938, '可见光', '恒星运动解释依赖动力学平衡与轨道分布假设。'],
    ['天龙座矮星系', 'galaxy', 'elliptical', 'Draco_Dwarf', '低表面亮度的银河系矮椭球卫星。', '较高动力学质光比支持存在不可见质量。', null, 1954, '可见光', '质光比不是直接测出的暗物质粒子性质。'],
    ['狮子 I 矮星系', 'galaxy', 'elliptical', 'Leo_I_(dwarf_galaxy)', '银河系较远的矮椭球卫星。', '天空上靠近轩辕十四，亮前景星会影响观测。', null, 1950, '可见光', '中心黑洞的动力学推断存在模型依赖，不在此作为确认黑洞列出。'],
    ['NGC 6822', 'galaxy', 'irregular', 'NGC_6822', '又称巴纳德星系，是本星系群不规则矮星系。', '含 Hubble V、Hubble X 等电离氢区域。', 'JWST NIRCam / MIRI', 2023, '近红外 / 中红外', '它不是巴纳德星；低金属丰度不意味着完全没有重元素。'],
    ['WLM', 'galaxy', 'irregular', 'Wolf–Lundmark–Melotte', '本星系群外围较孤立的不规则矮星系。', '低金属丰度恒星可用于研究早期星系化学演化。', 'JWST NIRCam', 2022, '近红外', '孤立是相对环境描述，不表示完全不受引力影响。'],
    ['仙女座星系', 'galaxy', 'spiral', 'Andromeda_Galaxy', 'M31 与银河系同属本星系群。', 'M32、M110 是代表性卫星，盘内有显著尘埃结构。', 'Hooker 100 英寸望远镜', 1923, '可见光', '造父变星结果建立河外尺度；星系边界、直径和未来相遇情景均依定义或模型。'],
    ['三角座星系', 'galaxy', 'spiral', 'Triangulum_Galaxy', 'M33 是本星系群旋涡星系。', '盘内 NGC 604 是大型电离氢及恒星形成区。', null, null, '可见光 / 红外', '它与仙女座的动力学关联及轨道历史有不确定性。'],
    ['M32', 'galaxy', 'elliptical', 'Messier_32', '仙女座附近的紧凑椭圆星系。', '核区恒星密度高，结构与潮汐历史有关。', null, null, '可见光', '不能仅用投影距离推断与仙女座的真实三维间距。'],
    ['M110', 'galaxy', 'elliptical', 'Messier_110', '仙女座的矮椭圆卫星星系，又名 NGC 205。', '内部仍含尘埃和一些较年轻恒星。', null, null, '可见光 / 红外', '椭圆形态不意味着所有恒星同龄或完全没有尘埃。'],
    ['本星系群边缘', 'region', 'cluster', 'Local_Group', '银河系、仙女座、三角座与许多矮星系组成近邻星系群。', '成员归属综合距离和运动判断。', null, null, '多波段 / 天体测量', '“边缘”是路线标记；本星系群没有统一锐利边界，列表只取代表成员。']
  ];
  referenceRows.push(
    ['玉夫座星系', 'galaxy', 'barred', 'Sculptor_Galaxy', 'NGC 253 是近邻棒旋及星暴星系。', '中心旺盛恒星形成驱动气体外流。', null, null, '可见光 / 红外 / 射电', '中心外流不应全部归因于一个已确认活跃黑洞。'],
    ['半人马座 A', 'galaxy', 'elliptical', 'Centaurus_A', 'NGC 5128 有显著尘埃带和活跃星系核。', '射电喷流与大尺度射电瓣来自中心吸积活动。', null, null, '射电 / 可见光 / X射线', '射电瓣远大于可见光星系；不同波段直径不能混用。'],
    ['雪茄星系', 'galaxy', 'irregular', 'Messier_82', 'M82 的星暴形成大量年轻大质量恒星。', '与 M81 的相互作用和气体超级风有关。', 'Hubble', 2006, '可见光', '星暴不表示整个星系同时形成；红色外流是气体发射。'],
    ['波德星系', 'galaxy', 'spiral', 'Messier_81', 'M81 是近邻大设计旋涡星系。', '与 M82、NGC 3077 的相互作用留下氢气潮汐结构。', null, null, '可见光 / 21厘米射电', 'M81 星系群代表成员不等于完整成员普查。'],
    ['南风车星系', 'galaxy', 'barred', 'Messier_83', 'M83 是棒旋星系，旋臂有明亮恒星形成区。', '多次记录到超新星爆发。', null, null, '可见光 / 紫外', '已记录事件数不等于稳定、确定的超新星发生率。'],
    ['黑眼星系', 'galaxy', 'spiral', 'Messier_64', 'M64 的核区前方有显著暗尘埃带。', '外层气体与内层气体呈反向旋转。', null, null, '可见光 / 气体光谱', '“黑眼”不是黑洞图像；反向气体不等于全部恒星反向旋转。'],
    ['涡状星系', 'galaxy', 'spiral', 'Whirlpool_Galaxy', 'M51 的主旋涡星系为 NGC 5194。', '伴星系 NGC 5195 的相互作用影响旋臂结构。', 'Hubble', 2005, '可见光', '照片中的相邻位置不直接给出三维轨道。'],
    ['草帽星系', 'galaxy', 'spiral', 'Sombrero_Galaxy', 'M104 有巨大明亮核球和近侧向尘埃盘。', '拥有丰富球状星团系统。', 'JWST MIRI', 2024, '中红外', '形态分类与组件尺度依波段；尘埃环不是黑洞事件视界。'],
    ['触须星系', 'galaxy', 'interacting', 'Antennae_Galaxies', 'NGC 4038 与 NGC 4039 正在合并。', '长潮汐尾和年轻星团是相互作用的标志。', null, null, '可见光 / 红外', '星系碰撞主要改变引力与气体，恒星直接相撞并非常态。'],
    ['天炉座星系团', 'cluster', 'cluster', 'Fornax_Cluster', '中心区域包括 NGC 1399 和 NGC 1404。', 'NGC 1365 是其中著名的棒旋星系。', null, null, '可见光 / X射线', '代表成员按目录归属选择，不是同距离、同一平面的天体。'],
    ['室女座星系团', 'cluster', 'cluster', 'Virgo_Cluster', '包含 M87、M49、M84、M86 等代表星系。', 'M87 的中心黑洞由 EHT 在 2019 年公布成像。', 'Event Horizon Telescope', 2019, '毫米射电', '2019 是发布年，数据采于 2017；星系团的深度、子结构与成员数依样本定义。'],
    ['后发座星系团', 'cluster', 'cluster', 'Coma_Cluster', '中心区域有巨型椭圆星系 NGC 4874 与 NGC 4889。', '星系速度弥散与发光物质质量的差异推动暗物质研究。', null, 1933, '可见光光谱', '1933 是 Zwicky 的分析年；暗物质不是直接可见的灰色填充。'],
    ['英仙座星系团', 'cluster', 'cluster', 'Perseus_Cluster', '中心 NGC 1275 是活跃星系。', '热团内气体中的空腔与中心喷流反馈有关。', 'Chandra', null, 'X射线', '热气体图像不是星系成员分布；声波可视化不是人耳在真空中能听到的声音。'],
    ['大引力源', 'region', 'region', 'Great_Attractor', '附近宇宙的星系特殊速度指向一个质量集中区域。', '银河遮挡带使其可见光研究困难。', null, null, '星系红移 / 特殊速度', '不是单一黑洞或实体天体；引力流动也受更大尺度结构影响。'],
    ['斯蒂芬五重星系', 'galaxy', 'interacting', "Stephan's_Quintet", '视觉五重组合包括四个遥远相互作用星系。', 'NGC 7320 是较近的前景星系，不属于同一物理组合。', 'JWST NIRCam / MIRI / NIRSpec', 2022, '近红外 / 中红外', '必须区分视觉五成员与物理群；约 4000 万与 2.9 亿光年的对象不是同距离。'],
    ['车轮星系', 'galaxy', 'ring', 'Cartwheel_Galaxy', '碰撞引发向外传播的恒星形成环。', '近红外与中红外分别突出恒星及尘埃组件。', 'JWST NIRCam / MIRI', 2022, '近红外 / 中红外', '环是碰撞演化结构，具体碰撞者和三维轨道依模型。'],
    ['拉尼亚凯亚超星系团', 'region', 'region', 'Laniakea_Supercluster', '2014 年按星系特殊速度流域定义的超星系团。', '包含银河系所在的流域，尺度达数亿光年。', 'Cosmicflows 特殊速度样本', 2014, '距离指标 / 红移', '是动力学流域定义，不是整体引力束缚的硬壳；约 5.2 亿光年描述尺度而非地球到中心距离。'],
    ['3C 273', 'quasar', 'blackhole', '3C_273', '1963 年红移解释确立其类星体性质。', '吸积活动和喷流使其异常明亮。', 'Palomar Hale 望远镜', 1963, '可见光光谱 / 射电', '红移、回望时间和今天的距离是不同量；黑洞质量依估计方法。'],
    ['TON 618', 'quasar', 'blackhole', 'TON_618', '高红移高光度类星体，中心黑洞质量很大。', '常见数百亿太阳质量来自宽发射线等模型估计。', null, null, '可见光 / 红外光谱', '约 660 亿太阳质量并非直接称量，也不是无误差确定最大；路线数值不代表当前共动距离。'],
    ['J0529-4351', 'quasar', 'blackhole', 'J0529-4351', '高红移类星体，2024 年研究报告极高光度。', '吸积率估计约每天一太阳质量，依辐射效率模型。', 'VLT X-shooter', 2024, '可见光 / 近红外', '“增长最快”限于论文比较样本与方法；吸积率不等于直接看见每天吞下一颗恒星。'],
    ['GN-z11', 'galaxy', 'irregular', 'GN-z11', '韦布光谱给出红移约 10.6，来自宇宙很早的时期。', '约 134 亿年是光传播的回望时间，不是当前距离。', 'JWST NIRSpec', 2023, '近红外', '路线把回望时间数值映射为展示坐标，不是科学三维位置；宇宙学距离依模型，未宣称最遥远。'],
    ['PSR B1919+21', 'neutronstar', 'pulsar', 'PSR_B1919+21', '1967 年 Jocelyn Bell Burnell 识别的首颗脉冲星。', '射电脉冲周期约 1.3373 秒。', 'Cambridge 射电阵列', 1967, '射电', '这颗脉冲星的质量与半径未在这里得到对象级测量；典型中子星参数不能充当测量。'],
    ['Gaia BH1', 'blackhole', 'blackhole', 'Gaia_BH1', '通过伴星运动发现的休眠黑洞双星。', '轨道周期约 186 天，黑洞质量约 9.62 太阳质量。', 'Gaia / Gemini GMOS', 2022, '可见光天体测量 / 光谱', '质量来自动力学模型；最近黑洞的说法限于已发现并确认的样本。'],
    ['天鹅座 X-1', 'blackhole', 'blackhole', 'Cygnus_X-1', '黑洞与大质量恒星组成吸积 X射线双星。', '2021 年更新研究给出约 21 太阳质量。', 'VLBA', 2021, '射电天体测量', '现代黑洞证据不能与历史候选措辞混淆；尺度与质量依距离及双星模型。']
  );
  const dossiers = {};
  for (const [name, kind, model, title, first, second, instrument, year, wavelength, uncertainty] of referenceRows) {
    const sources = [wiki(title)];
    dossiers[name] = {name, routeName: name, kind, status: name === '大犬座矮星系' ? 'disputed' : 'confirmed', sources, observations: [obs(instrument, year, first + second, wavelength, sources)], features: [first, second], checkedAt, uncertainty, scope: '代表性科普摘编，非完整观测档案', sourceAccess: 'Wikipedia 链接供追溯，本次页面访问失败；已核对的一手来源另列'};
    structures[name] = {model, kind, layoutKind: 'schematic', layoutNote: '无量纲示意偏移，不是实测三维几何。', members: [], sources, checkedAt, status: dossiers[name].status, note: first + second, uncertainty, display: {kind: 'artistic', note: artNote}};
  }
  for (const [name, s] of Object.entries(systems)) {
    dossiers[name] = {name, routeName: name, kind: 'star', status: 'confirmed', sources: s.sources, observations: s.observations, features: [s.note, hzNote], checkedAt, uncertainty: s.uncertainty, scope: '八宿主系统的代表行星目录，不含未列出的所有候选', sourceAccess: 'NASA TAP 已访问；额外来源见各条目'};
    structures[name] = {model: 'star', kind: 'star', layoutKind: 'schematic', members: [], sources: s.sources, checkedAt, note: s.note, uncertainty: s.uncertainty, display: s.display};
  }
  // Augment the highest-risk facts with primary institutional/paper references.
  function attach(name, sources) {
    dossiers[name].sources.push(...sources);
    dossiers[name].sourceAccess = '一手出处及参考目录；不是全部论文或全部最新结果的核验声明';
    structures[name].sources = dossiers[name].sources;
  }
  attach('斯蒂芬五重星系', [quintetSource]);
  attach('WOH G64', [eso('eso2417')]);
  attach('参宿四', [eso('eso2109')]);
  attach('银河系中心', [eso('eso2208')]);
  attach('室女座星系团', [eso('eso1907')]);
  attach('J0529-4351', [eso('eso2402')]);
  attach('拉尼亚凯亚超星系团', [ads('2014Natur.513...71T')]);
  attach('Gaia BH1', [ads('2023MNRAS.518.1057E')]);
  attach('天鹅座 X-1', [ads('2021Sci...371.1046M')]);
  attach('史蒂文森 2-18', [ads('2007ApJ...671..781D')]);
  attach('GN-z11', [ads('2023A&A...677A..88B')]);
  const messier = number => source(`NASA/Hubble · M${number}`, `https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-${number}/`);
  for (const [name, number] of [['蟹状星云', 1], ['礁湖星云', 8], ['创生柱', 16], ['仙女座星系', 31], ['M32', 32], ['三角座星系', 33], ['昴星团', 45], ['涡状星系', 51], ['环状星云', 57], ['黑眼星系', 64], ['波德星系', 81], ['雪茄星系', 82], ['南风车星系', 83], ['草帽星系', 104], ['M110', 110]]) {
    attach(name, [messier(number)]);
    dossiers[name].sourceAccess = 'NASA/Hubble 对象页面已访问；Wikipedia 仅供追加追溯';
  }
  attach('室女座星系团', [messier(49), messier(84), messier(86), messier(87)]);
  attach('本星系群边缘', [messier(31), messier(33), messier(110)]);
  attach('礁湖星云', [eso('eso0936')]);
  attach('螺旋星云', [eso('eso1205')]);
  dossiers['螺旋星云'].observations.push(obs('VISTA', 2012, '红外图像揭示可见光下较难看到的气体尘埃细节。', '近红外', [eso('eso1205')]));
  attach('船底座星云', [source('NASA · Cosmic Cliffs 三维可视化', 'https://science.nasa.gov/svs/exploring-the-cosmic-cliffs-in-3d/')]);
  attach('PSR B1919+21', [source('NASA/Hubble · 脉冲星发现史', 'https://science.nasa.gov/mission/hubble/science/science-behind-the-discoveries/hubble-pulsars/')]);
  attach('大麦哲伦云', [eso('eso1032')]);
  dossiers['大麦哲伦云'].observations.push(obs('VLT SINFONI', 2010, '光谱重建 SN 1987A 内部抛射物的三维分布。', '近红外', [eso('eso1032')]));
  // These NASA article bodies were read through the public WordPress API.
  const nasaRows = [
    ['南门二', 'image-article/apod-2025-january-1-alpha-centauri-the-closest-star-system/'],
    ['天狼星', 'image-article/apod-2026-january-12-meteor-dust/'],
    ['织女星', 'solar-system/skywatching/night-sky-network/summer-triangle-corner-vega/'],
    ['参宿七', 'image-article/apod-2024-october-31-rigel-and-the-witch-head-nebula/'],
    ['海山二', '3d-resources/eta-carinae-homunculus-nebula/'],
    ['猎户座大星云', 'image-article/apod/2026-october-26-m42-the-great-nebula-in-orion/'],
    ['马头星云', 'image-article/apod-2025-december-10-the-horsehead-nebula/'],
    ['猫眼星云', 'svs/hubbles-inside-the-image-cats-eye-nebula-2/'],
    ['蝴蝶星云', 'image-article/apod-2022-november-21-the-butterfly-nebula-from-hubble/'],
    ['蜘蛛星云', 'missions/hubble/hubble-captures-a-tarantula/'],
    ['银河系边缘', 'image-article/apod-2025-may-12-gaia-reconstructs-a-side-view-of-our-galaxy/'],
    ['人马座矮椭球星系', 'missions/hubble/hubble-solves-merger-mystery-from-milky-ways-early-years/'],
    ['小麦哲伦云', '3d-resources/ngc602/'],
    ['天炉座矮星系', 'missions/hubble/hubble-digs-up-galactic-time-capsule/'],
    ['玉夫座矮星系', 'missions/hubble/nasas-hubble-traces-dark-matter-in-dwarf-galaxy-using-stellar-motions/'],
    ['天龙座矮星系', 'missions/hubble/nasas-hubble-traces-dark-matter-in-dwarf-galaxy-using-stellar-motions/'],
    ['狮子 I 矮星系', 'image-article/apod-2024-april-26-regulus-and-the-dwarf-galaxy/'],
    ['NGC 6822', 'image-article/apod-2021-december-2-ngc-6822-barnards-galaxy/'],
    ['WLM', 'blogs/webb/2022/11/09/beneath-the-night-sky-in-a-galaxy-not-too-far-away/'],
    ['玉夫座星系', 'image-article/apod-2024-february-15-ngc-253-dusty-island-universe/'],
    ['半人马座 A', 'image-article/apod-2026-march-30-peculiar-elliptical-galaxy-centaurus-a/'],
    ['触须星系', 'svs/hubbles-inside-the-image-antennae-galaxies/'],
    ['天炉座星系团', 'image-article/apod-2023-november-2-the-fornax-cluster-of-galaxies/'],
    ['后发座星系团', 'image-article/apod-2024-march-27-the-coma-cluster-of-galaxies/'],
    ['英仙座星系团', 'image-article/apod-2026-february-5-ngc-1275-in-the-perseus-cluster/'],
    ['大引力源', 'missions/hubble/hubble-focuses-on-the-great-attractor/'],
    ['车轮星系', 'image-article/apod-2022-august-24-the-cartwheel-galaxy-from-webb/'],
    ['拉尼亚凯亚超星系团', 'universe/galaxies/large-scale-structures/'],
    ['3C 273', 'missions/hubble/nasas-hubble-takes-the-closest-ever-look-at-a-quasar/'],
    ['TON 618', 'svs/nasa-animation-sizes-up-the-universes-biggest-black-holes/'],
    ['GN-z11', 'missions/webb/webb-unlocks-secrets-of-one-of-the-most-distant-galaxies-ever-seen/'],
    ['天鹅座 X-1', 'image-article/apod-2024-august-28-tulip-nebula-and-black-hole-cygnus-x-1/']
  ];
  for (const [name, path] of nasaRows) {
    attach(name, [source(`NASA · ${name}`, `https://science.nasa.gov/${path}`)]);
    dossiers[name].sourceAccess = 'NASA 对象文章正文已访问；不是对每项历史细节或全部最新论文的穷尽核验';
  }
  dossiers['GN-z11'].lookbackYears = 13.4e9;
  dossiers['GN-z11'].distanceLy = null;
  dossiers['GN-z11'].distanceKind = 'lookback-time-not-distance';
  structures['GN-z11'].distanceKind = 'schematic-route-coordinate';
  structures['银河系边缘'].boundaryOrigin = 'schematic';
  dossiers['银河系边缘'].statusNote = '确认的是银河系外盘区域；路线边界为示意定义，不是候选天体。';
  dossiers['本星系群边缘'].statusNote = '确认的是本星系群，路线“边缘”没有实测硬边界。';
  // Preserve legacy Milky Way and Andromeda rendering properties, with caveats.
  Object.assign(structures['银河系中心'], {
    model: 'milkyway', diameterLy: 100000, sunRadiusLy: 26000, barAngle: .72,
    geometryOrigin: 'illustrative-model', sizeNote: '直径约为恒星盘的代表尺度，不含整个暗物质晕；棒角是艺术布局参数。',
    arms: [{name: '英仙臂', en: 'Perseus', i: 0}, {name: '人马-船底臂', en: 'Sagittarius–Carina', i: 1}, {name: '矩尺臂', en: 'Norma', i: 2}, {name: '盾牌-半人马臂', en: 'Scutum–Centaurus', i: 3}],
    satellites: [{name: '大麦哲伦云', en: 'LMC', distanceLy: 163000, diameterLy: 14000, status: 'confirmed'}, {name: '小麦哲伦云', en: 'SMC', distanceLy: 200000, diameterLy: 7000, status: 'confirmed'}, {name: '人马座矮椭球星系', en: 'Sagittarius Dwarf', distanceLy: 70000, diameterLy: 10000, status: 'confirmed'}, {name: '大犬座矮星系', en: 'Canis Major Overdensity', distanceLy: null, diameterLy: null, status: 'disputed'}],
    note: '太阳位于本地臂附近；旋臂、棒、盘与卫星的排布仅为示意，卫星目录不穷尽。'
  });
  const milkyWayMap = source('NASA/JPL-Caltech/R. Hurt · 银河系棒旋结构重建', 'https://science.nasa.gov/resource/the-milky-way-galaxy/');
  const fermiBubbles = source('NASA Fermi · 银河系伽马射线气泡', 'https://science.nasa.gov/universe/stories/quick-reads/blowing-bubbles-in-the-gamma-ray-sky/');
  attach('银河系中心', [milkyWayMap, fermiBubbles]);
  structures['银河系中心'].fermiBubbles = {heightEachLy: 25000, totalHeightLy: 50000, wavelength: 'gamma-ray', appearance: 'false-color', widthOrigin: 'artistic', currentVisibleJet: false, cause: 'uncertain', sources: [fermiBubbles], checkedAt: '2026-12-09'};
  dossiers['银河系中心'].features.push('银河系整体俯视图为观测约束下的棒旋结构重建，并非从星系外拍摄的照片；旋臂的显著程度依恒星、气体等示踪方法而异。', '费米气泡延伸至银盘上下各约 25,000 光年，主要在伽马射线中显现，肉眼不可见；过去黑洞活动或集中恒星形成等起源仍在研究。');
  dossiers['银河系中心'].observations.push(obs('Fermi LAT', 2010, '发现银心上下的大尺度伽马射线气泡；不等同当下可见光喷流。', '伽马射线', [fermiBubbles]));
  Object.assign(structures['仙女座星系'], {
    model: 'spiral', diameterLy: 220000, inclinationDeg: 77, positionAngleDeg: 38,
    geometryOrigin: 'approximate-projected-model', sizeNote: '直径依采用的盘边缘定义；非包含所有恒星晕的确定尺寸。',
    arms: [{name: '主旋臂', en: 'main arms', i: 0}],
    satellites: [{name: 'M32', en: 'M32', distanceLy: 2490000, diameterLy: 6500}, {name: 'M110', en: 'M110', distanceLy: 2690000, diameterLy: 8300}],
    note: 'M31 是本星系群大型旋涡星系；M32/M110 仅为代表卫星，不宣称总数 14。'
  });
  // Offsets in normalized display coordinates; deterministic label layout only.
  function members(name, rows) {
    const parent = structures[name];
    parent.members = rows.map(([memberName, kind, fact, title, routeName, foreground = false], i) => {
      const angle = i * 2.399963, radius = .35 + .12 * i;
      return {name: memberName, kind, fact, relative: [Number((Math.cos(angle) * radius).toFixed(3)), Number((Math.sin(i * 1.71) * .35).toFixed(3)), Number((Math.sin(angle) * radius).toFixed(3))], layoutKind: 'schematic', sources: [...parent.sources, wiki(title)], ...(routeName ? {routeName} : {}), ...(foreground ? {foreground: true, membership: 'foreground-not-group', status: 'confirmed'} : {membership: 'representative', status: 'confirmed'})};
    });
    parent.membershipNote = '仅选代表成员或物理子结构；relative 无量纲，不是光年位置；前景对象另标，不算物理群成员。';
  }
  members('南门二', [['南门二 A', 'star', '类太阳主序星，与 B 互绕。', 'Alpha_Centauri'], ['南门二 B', 'star', 'K型主序伴星。', 'Alpha_Centauri'], ['比邻星', 'star', '更远的第三颗红矮星成员。', 'Proxima_Centauri', '比邻星']]);
  const alphaCandidateSource = source('NASA · Alpha Centauri A 候选巨行星 · 2025', 'https://science.nasa.gov/missions/webb/nasas-webb-finds-new-evidence-for-planet-around-closest-solar-twin/');
  attach('南门二', [alphaCandidateSource]);
  dossiers['南门二'].features.push('2025 年 JWST MIRI 研究报告 A 周围候选巨行星，仍需追加观测确认。');
  dossiers['南门二'].observations.push(obs('JWST MIRI', 2025, '2024 年冠状仪数据发现候选信号；2025 年发表，尚非确认行星。', '中红外', [alphaCandidateSource]));
  structures['南门二'].members.push({name: '南门二 A 候选巨行星', kind: 'planet', fact: 'MIRI 候选信号，需后续观测；未采用精确质量、半径或完整轨道。', relative: [.3, -.3, 0], sources: [alphaCandidateSource], status: 'candidate', radiusOrigin: 'unknown', radiusEarth: null, massEarth: null, massKind: 'mass', layoutKind: 'schematic', membership: 'candidate'});
  members('天狼星', [['天狼星 A', 'star', '明亮的 A型主序星。', 'Sirius'], ['天狼星 B', 'star', '确认白矮星伴星。', 'Sirius_B']]);
  members('海山二', [['海山二 A', 'star', '大质量恒星及致密恒星风。', 'Eta_Carinae'], ['海山二 B', 'star', '热大质量伴星，恒星风相撞。', 'Eta_Carinae'], ['侏儒星云', 'nebula', '19 世纪大爆发抛出的双极物质。', 'Homunculus_Nebula']]);
  members('猎户座大星云', [['梯形星团', 'cluster', '中心年轻恒星群，电离周围气体。', 'Trapezium_Cluster'], ['猎户座 θ¹ C', 'star', '梯形星团主要电离源之一。', 'Theta1_Orionis_C'], ['M43', 'nebula', '邻接 M42 的电离氢区域。', 'Messier_43']]);
  members('马头星云', [['Barnard 33', 'nebula', '产生马头暗轮廓的尘埃云。', 'Horsehead_Nebula'], ['IC 434', 'nebula', '暗云背后的发射星云背景。', 'IC_434']]);
  members('昴星团', [['昴宿六 · Alcyone', 'star', '昴星团明亮恒星。', 'Alcyone_(star)'], ['昴宿七 · Atlas', 'star', '昴星团明亮成员及双星。', 'Atlas_(star)'], ['昴宿五 · Merope', 'star', '附近有著名反射星云。', 'Merope_(star)']]);
  members('礁湖星云', [['NGC 6530', 'cluster', '年轻疏散星团。', 'NGC_6530'], ['Herschel 36', 'star', '沙漏区域附近的大质量多星系统。', 'Herschel_36'], ['沙漏星云', 'nebula', 'M8 内明亮电离气体区，并非独立行星状沙漏星云。', 'Lagoon_Nebula']]);
  members('创生柱', [['鹰状星云 · M16', 'nebula', '创生柱所属的更大恒星形成区。', 'Eagle_Nebula'], ['NGC 6611', 'cluster', '照亮并雕刻周围云体的年轻星团。', 'NGC_6611'], ['创生柱气体', 'nebula', '内部有尘埃及嵌入年轻恒星，轮廓为投影。', 'Pillars_of_Creation']]);
  members('蟹状星云', [['蟹状脉冲星 · PSR B0531+21', 'neutronstar', '约 33 毫秒脉冲，驱动风星云。', 'Crab_Pulsar'], ['脉冲星风星云', 'nebula', '相对论粒子发出同步辐射。', 'Crab_Nebula'], ['超新星丝状物', 'nebula', '超新星抛出的电离气体。', 'Crab_Nebula']]);
  for (const name of ['环状星云', '螺旋星云', '猫眼星云', '蝴蝶星云']) members(name, [['中心残余恒星', 'star', '热的恒星残余电离周围已抛出气体。', referenceRows.find(row => row[0] === name)[3]], ['抛射气体壳', 'nebula', '恒星演化抛出的气体结构，非行星轨道。', referenceRows.find(row => row[0] === name)[3]]]);
  members('船底座星云', [['海山二', 'star', '著名的大质量双星与星周外流。', 'Eta_Carinae', '海山二'], ['Trumpler 14', 'cluster', '年轻大质量疏散星团。', 'Trumpler_14'], ['Trumpler 16', 'cluster', '包含海山二方向的大质量恒星群。', 'Trumpler_16'], ['NGC 3324', 'nebula', '宇宙悬崖成像所在的恒星形成区。', 'NGC_3324']]);
  members('蜘蛛星云', [['R136', 'cluster', '中心年轻大质量星团。', 'R136'], ['R136a1', 'star', '极大质量恒星，质量依恒星模型估计。', 'R136a1'], ['Hodge 301', 'cluster', '较老星团，已有恒星经历超新星阶段。', 'Hodge_301']]);
  members('银河系中心', [['人马座 A*', 'blackhole', '约四百万太阳质量中心黑洞。', 'Sagittarius_A*'], ['本地臂', 'region', '太阳系所在的本地旋臂结构。', 'Orion_Arm'], ['大麦哲伦云', 'galaxy', '银河系代表卫星。', 'Large_Magellanic_Cloud', '大麦哲伦云'], ['小麦哲伦云', 'galaxy', '银河系代表卫星。', 'Small_Magellanic_Cloud', '小麦哲伦云'], ['人马座矮椭球星系', 'galaxy', '正在经历潮汐剥离的卫星。', 'Sagittarius_Dwarf_Spheroidal_Galaxy', '人马座矮椭球星系']]);
  members('银河系边缘', [['翘曲外盘', 'region', '恒星与气体盘偏离单一平面。', 'Milky_Way'], ['恒星晕', 'region', '盘外仍分布恒星及球状星团。', 'Galactic_halo']]);
  members('人马座矮椭球星系', [['M54', 'cluster', '位于矮星系核区的球状星团。', 'Messier_54'], ['人马座星流', 'region', '潮汐剥离恒星形成的星流。', 'Sagittarius_Stream']]);
  members('大麦哲伦云', [['蜘蛛星云', 'nebula', '30 Doradus 大型恒星形成区。', 'Tarantula_Nebula', '蜘蛛星云'], ['WOH G64', 'star', '周围有厚重尘埃的巨大恒星。', 'WOH_G64', 'WOH G64'], ['SN 1987A 遗迹', 'nebula', '1987 年超新星留下的遗迹。', 'SN_1987A']]);
  members('小麦哲伦云', [['NGC 346', 'cluster', '含年轻恒星的星团及周围形成区。', 'NGC_346'], ['NGC 602', 'cluster', '年轻星团及周围电离气体。', 'NGC_602']]);
  members('天炉座矮星系', [['Fornax 1', 'cluster', '矮星系的代表球状星团。', 'Fornax_1'], ['Fornax 3', 'cluster', '又名 NGC 1049 的球状星团。', 'NGC_1049']]);
  members('NGC 6822', [['Hubble V', 'nebula', '明亮电离氢区域。', 'Hubble_V'], ['Hubble X', 'nebula', '另一处年轻恒星电离气体区。', 'Hubble_X']]);
  members('仙女座星系', [['M32', 'galaxy', '紧凑椭圆卫星。', 'Messier_32', 'M32'], ['M110', 'galaxy', '矮椭圆卫星。', 'Messier_110', 'M110'], ['NGC 206', 'cluster', '盘内年轻恒星协会，不是独立星系。', 'NGC_206']]);
  members('三角座星系', [['NGC 604', 'nebula', '大型电离氢及恒星形成区。', 'NGC_604'], ['NGC 595', 'nebula', '盘内电离氢区域。', 'NGC_595']]);
  members('本星系群边缘', [['银河系', 'galaxy', '太阳所在的棒旋星系。', 'Milky_Way', '银河系中心'], ['仙女座星系', 'galaxy', 'M31，大型旋涡成员。', 'Andromeda_Galaxy', '仙女座星系'], ['三角座星系', 'galaxy', 'M33，近邻旋涡成员。', 'Triangulum_Galaxy', '三角座星系'], ['大麦哲伦云', 'galaxy', '银河系卫星。', 'Large_Magellanic_Cloud', '大麦哲伦云'], ['小麦哲伦云', 'galaxy', '银河系卫星。', 'Small_Magellanic_Cloud', '小麦哲伦云'], ['NGC 6822', 'galaxy', '不规则矮星系成员。', 'NGC_6822', 'NGC 6822'], ['WLM', 'galaxy', '外围不规则矮星系。', 'Wolf–Lundmark–Melotte', 'WLM']]);
  const m81Rows = [['M81 · 波德星系', 'galaxy', '近邻旋涡星系及群中主要成员。', 'Messier_81', '波德星系'], ['M82 · 雪茄星系', 'galaxy', '受相互作用影响的星暴星系。', 'Messier_82', '雪茄星系'], ['NGC 3077', 'galaxy', '相互作用留下潮汐气体。', 'NGC_3077']];
  members('波德星系', m81Rows);
  members('雪茄星系', m81Rows);
  members('涡状星系', [['NGC 5194', 'galaxy', 'M51 主旋涡星系。', 'Whirlpool_Galaxy'], ['NGC 5195', 'galaxy', '相互作用伴星系。', 'NGC_5195']]);
  members('触须星系', [['NGC 4038', 'galaxy', '合并中的一个星系。', 'NGC_4038'], ['NGC 4039', 'galaxy', '合并中的另一个星系。', 'NGC_4039'], ['潮汐尾', 'region', '相互作用甩出的恒星及气体。', 'Antennae_Galaxies']]);
  members('天炉座星系团', [['NGC 1399', 'galaxy', '中心巨型椭圆星系。', 'NGC_1399'], ['NGC 1404', 'galaxy', '中心附近椭圆星系，气体受冲压影响。', 'NGC_1404'], ['NGC 1365', 'galaxy', '著名棒旋成员。', 'NGC_1365'], ['NGC 1380', 'galaxy', '透镜状代表成员。', 'NGC_1380']]);
  members('室女座星系团', [['M87', 'galaxy', '巨型椭圆星系，中心黑洞被 EHT 成像。', 'Messier_87'], ['M49', 'galaxy', '明亮巨型椭圆成员。', 'Messier_49'], ['M84', 'galaxy', '马卡良链区域的成员。', 'Messier_84'], ['M86', 'galaxy', '中心区域明亮成员。', 'Messier_86'], ['M60', 'galaxy', '巨型椭圆成员。', 'Messier_60']]);
  members('后发座星系团', [['NGC 4874', 'galaxy', '中心巨型椭圆星系。', 'NGC_4874'], ['NGC 4889', 'galaxy', '中心另一巨型椭圆星系。', 'NGC_4889'], ['NGC 4839', 'galaxy', '相关子群中的主要星系。', 'NGC_4839']]);
  members('英仙座星系团', [['NGC 1275', 'galaxy', '中心活跃星系，与 Perseus A 射电源关联。', 'NGC_1275'], ['NGC 1272', 'galaxy', '中心附近大型椭圆成员。', 'NGC_1272'], ['团内热气体', 'region', 'X射线明亮，包含反馈空腔。', 'Perseus_Cluster']]);
  members('斯蒂芬五重星系', [['NGC 7317', 'galaxy', '远方物理组合成员。', 'NGC_7317'], ['NGC 7318A', 'galaxy', '相互作用组合成员。', 'NGC_7318A'], ['NGC 7318B', 'galaxy', '运动与群气体相互作用产生激波。', 'NGC_7318B'], ['NGC 7319', 'galaxy', '含活跃星系核的远方成员。', 'NGC_7319'], ['NGC 7320', 'galaxy', '较近前景星系，非同一物理群成员。', 'NGC_7320', null, true]]);
  members('大引力源', [['矩尺座星系团 · Abell 3627', 'cluster', '大引力源区域重要质量集中处。', 'Norma_Cluster']]);
  members('拉尼亚凯亚超星系团', [['本星系群', 'cluster', '银河系所在的近邻星系群。', 'Local_Group', '本星系群边缘'], ['室女座星系团', 'cluster', '本流域的重要近邻星系团。', 'Virgo_Cluster', '室女座星系团'], ['大引力源区域', 'region', '特殊速度流场的重要质量集中区域。', 'Great_Attractor', '大引力源']]);
  members('Gaia BH1', [['黑洞', 'blackhole', '约 9.62 太阳质量的动力学黑洞。', 'Gaia_BH1'], ['类太阳伴星', 'star', '测量其运动揭示不可见伴星。', 'Gaia_BH1']]);
  members('天鹅座 X-1', [['黑洞', 'blackhole', '吸积双星的致密成员。', 'Cygnus_X-1'], ['HDE 226868', 'star', '提供恒星风的大质量伴星。', 'HDE_226868']]);
  for (const [name, s] of Object.entries(systems)) {
    // A proposed orbit is kept separately; no null scientific AU is fabricated.
    structures[name].members = s.planets.map((p, i) => ({name: `${name} ${p.key}`, kind: 'planet', fact: `${p.type}；${p.status === 'confirmed' ? '已确认' : '存在争议'}；半径${p.radiusOrigin === 'unknown' ? '未知' : p.radiusOrigin === 'estimated' ? '依模型估计' : '有观测约束'}。`, relative: [.25 + i * .12, (i % 2 ? -1 : 1) * .2, 0], layoutKind: 'schematic', sources: p.sources, status: p.status, radiusOrigin: p.radiusOrigin}));
  }
  Object.assign(compact, {
    'PSR B1919+21': {kind: 'neutronstar', radiusKm: null, radiusOrigin: 'unknown', massSolar: null, massKind: 'mass', periodSeconds: 1.3373, fact: dossiers['PSR B1919+21'].features.join(''), sources: dossiers['PSR B1919+21'].sources, checkedAt, uncertainty: '1.4 太阳质量及 11.5 km 是常见典型值，非此对象实测，故只留展示回退。', display: {kind: 'artistic', radiusKm: 11.5, massSolar: 1.4, note: artNote}},
    'Gaia BH1': {kind: 'blackhole', radiusKm: null, radiusOrigin: 'unknown', massSolar: 9.62, massKind: 'mass', periodDays: 185.6, schwarzschildRadiusKm: 28.4, radiusDefinition: '质量推得的非旋转史瓦西半径，仅供尺度参考', fact: dossiers['Gaia BH1'].features.join(''), sources: dossiers['Gaia BH1'].sources, checkedAt, uncertainty: '质量来自动力学；实际事件视界与自转相关，不是测得实体半径。', display: {kind: 'artistic', radiusKm: 30, note: artNote}},
    '天鹅座 X-1': {kind: 'blackhole', radiusKm: null, radiusOrigin: 'unknown', massSolar: 21.2, massKind: 'mass', schwarzschildRadiusKm: 62.6, radiusDefinition: '非旋转等效尺度，非实际视界测量', fact: dossiers['天鹅座 X-1'].features.join(''), sources: dossiers['天鹅座 X-1'].sources, checkedAt, uncertainty: '质量与高自转结果依模型；旧 40 km 不作科学半径。', display: {kind: 'artistic', radiusKm: 40, note: artNote}}
  });
  Object.assign(structures['PSR B1919+21'], {periodSeconds: compact['PSR B1919+21'].periodSeconds, massSolar: null});
  structures['Gaia BH1'].massSolar = 9.62;
  structures['天鹅座 X-1'].massSolar = 21.2;
  structures['M87']={model:'elliptical',layoutKind:'schematic',members:[{name:'M87*',kind:'blackhole',relative:[0,0,0],fact:'EHT 在 2019 年公布辐射环成像；质量约 65 亿太阳质量，依质量与距离模型。',sources:[messier(87)]}],sources:[messier(87)]};
  structures['M87*']={model:'blackhole',massSolar:6.5e9,accretion:true,jets:true,layoutKind:'schematic',sources:[messier(87)]};
  structures['仙女座星系'].members.push({name:'M31*',kind:'blackhole',relative:[0,0,0],fact:'仙女座核区恒星运动支持中心超大质量黑洞；这是动力学推断，不是裸视界照片。',sources:[messier(31)]});
  structures['M31*']={model:'blackhole',layoutKind:'schematic',sources:[messier(31)]};
  structures['人马座 A*']={model:'blackhole',massSolar:4e6,accretion:true,jets:false,layoutKind:'schematic',sources:[eso('eso2208')]};
  structures['蟹状脉冲星 · PSR B0531+21']={model:'pulsar',periodSeconds:.033,layoutKind:'schematic',sources:[messier(1)]};
  structures['银河系中心'].members[0].relative=[0,0,0];
  structures['蟹状星云'].members[0].relative=[0,0,0];
  structures['Gaia BH1'].members[0].relative=[0,0,0];
  structures['天鹅座 X-1'].members[0].relative=[0,0,0];
  const timeline = [
    [1054, '记录蟹状客星', '蟹状星云', '历史客星记录与现代超新星遗迹关联。', wiki('SN_1054')],
    [1862, '发现天狼星 B', '天狼星', 'Clark 分辨出后来确认为白矮星的伴星。', wiki('Sirius_B')],
    [1923, '仙女座的造父变星', '仙女座星系', 'Hubble 识别造父变星，奠定河外距离证据。', wiki('V1_(M31)')],
    [1933, '后发座的缺失质量', '后发座星系团', 'Zwicky 对星系团动力学质量的分析。', wiki('Coma_Cluster')],
    [1963, '确立类星体红移', '3C 273', 'Schmidt 解释 3C 273 的光谱红移。', wiki('3C_273')],
    [1967, '发现第一颗脉冲星', 'PSR B1919+21', 'Bell Burnell 识别规律射电脉冲。', wiki('PSR_B1919+21')],
    [1995, '类太阳恒星的热木星', '飞马座51', 'ELODIE 发现 51 Peg b，不是第一颗所有类型的系外行星。', wiki('51_Pegasi_b')],
    [2016, '发现比邻星 b', '比邻星', '径向速度发现近邻宜居带行星，未确认生命。', eso('eso1629')],
    [2017, '七颗 TRAPPIST-1 行星', 'TRAPPIST-1', '地面与 Spitzer 凌日观测建立七行星系统。', eso('eso1706')],
    [2021, '分辨行星周盘', 'PDS 70', 'ALMA 分辨 c 的尘埃盘，不是已发现卫星。', eso('eso2111')],
    [2022, '银河系中心的辐射环', '银河系中心', 'EHT 发布人马座 A* 图像，主要数据采于 2017。', eso('eso2208')],
    [2025, '确认比邻星 d', '比邻星', '联合 NIRPS、HARPS 与档案确认 d；c 仍不确定。', proximaPaper]
  ].map(([year, title, routeName, result, ref]) => ({year, title, routeName, result, sources: [ref], url: ref.url, checkedAt, uncertainty: '年份为发现、分析或结果发布年，非一律为采集日期。'}));
  window.DeepData = {systems, structures, compact, dossiers, timeline};
})();
