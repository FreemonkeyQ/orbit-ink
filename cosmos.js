// Celestial plates, parallax sky and route chart. All visitor-facing distances are compressed by the game.
(() => {
  'use strict';
  const records = [
    ['地球','Earth','行星','#70bfff','从低轨道望去，舷窗下的薄蓝光弧来自地球的大气层。'],
    ['月球','Moon','卫星','#cec3b5','月球与地球潮汐锁定。每次抬头，你看见的几乎都是它的同一面。'],
    ['小行星带','Asteroid Belt','小天体带','#bea78e','主带位于火星与木星的轨道之间，沿途散布着岩质小天体。'],
    ['火星','Mars','行星','#e29069','火星表面的氧化铁让它呈现红色，稀薄大气以二氧化碳为主；火卫一和火卫二两颗小卫星绕它运行。'],
    ['金星','Venus','行星','#e8bd87','金星厚重的大气产生强烈的温室效应，使它成为太阳系最热的行星。'],
    ['水星','Mercury','行星','#bcb5ae','水星表面遍布撞击坑。它只需约 88 个地球日就能绕太阳一周。'],
    ['灶神星','Vesta','小行星','#b3a99c','灶神星南极的巨大撞击盆地几乎横跨整个星体。'],
    ['谷神星','Ceres','矮行星','#b0b4ae','谷神星是主小行星带中最大的天体。它的奥卡托坑中留有明亮盐斑。'],
    ['哈雷彗星','Halley','彗星','#9edeea','哈雷彗星每隔约 76 年回到太阳附近。日照使彗核释放气体和尘埃。'],
    ['木星','Jupiter','行星','#d4a788','木星的大红斑是一场长期持续的巨大风暴，被浅色云带和深色云带环绕；伊奥、欧罗巴、盖尼米德和卡利斯托四颗伽利略卫星围绕它运行。'],
    ['土星','Saturn','行星','#dfc484','土星环由大量独立绕行的冰粒和岩屑组成；泰坦、瑞亚、恩克拉多斯和伊阿珀托斯等卫星在环外运行。'],
    ['天王星','Uranus','行星','#96d8d9','天王星的自转轴几乎躺在公转轨道面上，季节变化格外极端；它有一组暗淡的环和米兰达、艾瑞尔、泰坦尼亚等主要卫星。'],
    ['海王星','Neptune','行星','#829ee5','海王星位于八大行星轨道的最外侧，太阳光到这里需要约四小时；海卫一逆行绕行，另有普罗透斯和涅瑞伊得等卫星。'],
    ['冥王星','Pluto','矮行星','#c8a08a','冥王星的心形明亮区域名叫汤博区，其中一侧铺有广阔的氮冰平原；它最大的卫星卡戎与它潮汐锁定。'],
    ['柯伊伯带','Kuiper Belt','小天体带','#99c8d8','海王星轨道之外有大量冰质小天体，冥王星也是其中的一员。'],
    ['日球层顶','Heliopause','日球层边界','#8dc9dd','太阳风与星际介质在此相遇。旅行者 1 号于 2012 年穿过了日球层顶。'],
    ['奥尔特云','Oort Cloud','假设中的冰体云','#b6cdd5','天文学家推测长周期彗星来自遥远的球状冰体储库。'],
    ['比邻星','Proxima Centauri','恒星','#ef9363','比邻星是一颗红矮星，距太阳约 4.24 光年，是最近的恒星邻居。'],
    ['天狼星','Sirius','恒星系统','#c4e1ff','地球夜空中最明亮的恒星天狼星，拥有一颗白矮星伴星。'],
    ['猎户座大星云','Orion Nebula','恒星形成区','#d5a1ca','恒星在猎户座大星云的尘埃与气体中诞生。年轻恒星照亮了周围的物质。'],
    ['银河系边缘','Milky Way Rim','银河系外盘','#adc5ff','飞越恒星稀疏的外盘。继续向外，银河系的恒星晕仍延伸很远。'],
    ['大麦哲伦云','Large Magellanic Cloud','卫星星系','#a6c7e1','大麦哲伦云是银河系的卫星星系，位于南天，拥有著名的蜘蛛星云。'],
    ['仙女座星系','Andromeda','旋涡星系','#eabe99','约 250 万光年之外，仙女座星系与银河系同属本星系群。'],
    ['三角座星系','Triangulum','旋涡星系','#a6c1e8','三角座星系也叫 M33。它的旋臂中有巨大的恒星形成区 NGC 604。'],
    ['本星系群边缘','Local Group','星系群','#c9abb0','银河系、仙女座星系、三角座星系和许多矮星系共同组成了本星系群。'],
    ['M81 星系群','M81 Group','星系群','#e1c09d','M81 与邻近的雪茄星系 M82 受到彼此的引力牵动，留下了气体潮汐结构。'],
    ['半人马座 A 星系群','Centaurus A Group','星系群','#d4a480','半人马座 A 中心有活跃的超大质量黑洞，尘埃带贯穿它的星光。'],
    ['室女座星系团','Virgo Cluster','星系团','#c5c9fe','室女座星系团距地球约 5,350 万光年，包含上千个星系；巨大椭圆星系 M87 的中心黑洞曾被事件视界望远镜成像。'],
    ['太阳','Sun','恒星','#ffbc70','太阳以核聚变释放能量，光球上方的日冕一直向太阳风过渡。']
  ];
  const durations = [5,4,5,4,4,4,4,4,5,5,5,5,4,4,5,6,6,5,6,6,6,7,6,6,7,7,7,0];
  // Facts, physical scale and atlas metadata. Radii are in kilometres; a display
  // size is the base icon radius used by the expedition chart.
  const solarMeta={
    '太阳':{kind:'star',radiusKm:695700,display:26,region:'太阳系'},
    '水星':{kind:'planet',radiusKm:2439.7,region:'太阳系',missions:['信使号 · NASA · 2011–2015','贝皮科伦坡 · ESA/JAXA · 2026 入轨']},
    '金星':{kind:'planet',radiusKm:6051.8,region:'太阳系',missions:['金星 7 号 · 苏联 · 1970','麦哲伦号 · NASA · 1990–1994','拂晓号 · JAXA · 2015–']},
    '地球':{kind:'planet',radiusKm:6371,region:'太阳系',missions:['东方红一号 · 中国 · 1970','国际空间站 · 多国 · 1998–','天宫空间站 · 中国 · 2022–','哈勃空间望远镜 · NASA/ESA · 1990–','詹姆斯·韦布空间望远镜 · NASA/ESA/CSA · 2021–']},
    '月球':{kind:'moon',radiusKm:1737.4,region:'太阳系',missions:['月球 2 号 · 苏联 · 1959','阿波罗 11 号 · 美国 · 1969','嫦娥五号 · 中国 · 2020','嫦娥六号 · 中国 · 2024','月船 3 号 · 印度 · 2023','SLIM · 日本 · 2024']},
    '火星':{kind:'planet',radiusKm:3389.5,region:'太阳系',missions:['海盗 1 号 · 美国 · 1976','好奇号 · 美国 · 2012–','毅力号与机智号 · 美国 · 2021–','天问一号／祝融号 · 中国 · 2021','希望号 · 阿联酋 · 2021–','曼加里安号 · 印度 · 2013–']},
    '小行星带':{kind:'belt',region:'太阳系'},
    '谷神星':{kind:'dwarf',radiusKm:470,region:'太阳系',missions:['黎明号 · NASA · 2015–2018']},
    '灶神星':{kind:'asteroid',radiusKm:263,region:'太阳系',missions:['黎明号 · NASA · 2011–2012']},
    '哈雷彗星':{kind:'comet',radiusKm:5.5,region:'太阳系',missions:['乔托号 · ESA · 1986','织女星 1／2 号 · 苏联 · 1986','彗星 1 号 · 日本 · 1986']},
    '木星':{kind:'planet',radiusKm:69911,region:'太阳系',missions:['旅行者 1／2 号 · NASA · 1979','伽利略号 · NASA · 1995–2003','朱诺号 · NASA · 2016–','木星冰卫星探测器 · ESA · 2031 抵达','欧罗巴快船 · NASA · 2030 抵达']},
    '土星':{kind:'planet',radiusKm:58232,region:'太阳系',missions:['旅行者 1／2 号 · NASA · 1980／1981','卡西尼-惠更斯号 · NASA/ESA/ASI · 2004–2017']},
    '天王星':{kind:'planet',radiusKm:25362,region:'太阳系',missions:['旅行者 2 号 · NASA · 1986']},
    '海王星':{kind:'planet',radiusKm:24622,region:'太阳系',missions:['旅行者 2 号 · NASA · 1989']},
    '冥王星':{kind:'dwarf',radiusKm:1188,region:'太阳系',missions:['新视野号 · NASA · 2015']},
    '柯伊伯带':{kind:'belt',region:'太阳系'},
    '日球层顶':{kind:'region',display:6,region:'太阳系'},
    '奥尔特云':{kind:'region',display:6,region:'太阳系'},
    '比邻星':{kind:'star',shape:'dwarf',radiusKm:107000,display:5,region:'银河系'},
    '天狼星':{kind:'star',shape:'binary',radiusKm:1190000,display:6,region:'银河系'},
    '猎户座大星云':{kind:'nebula',shape:'orion',radiusKm:1.135e14,display:8,region:'银河系'},
    '银河系边缘':{kind:'region',display:7,region:'银河系'},
    '大麦哲伦云':{kind:'galaxy',shape:'irregular',radiusKm:6.6e16,display:10,region:'银河系晕'},
    '仙女座星系':{kind:'galaxy',shape:'spiral',radiusKm:1.04e18,display:16,region:'本星系群'},
    '三角座星系':{kind:'galaxy',shape:'spiral',radiusKm:2.8e17,display:12,region:'本星系群'},
    '本星系群边缘':{kind:'region',display:7,region:'本星系群'},
    'M81 星系群':{kind:'cluster',display:10,region:'近邻星系群'},
    '半人马座 A 星系群':{kind:'cluster',display:10,region:'近邻星系群'},
    '室女座星系团':{kind:'cluster',radiusKm:7.1e19,display:14,region:'室女座超星系团'}
  };
  const probeRecords=[
    ['帕克太阳探测器','Parker Solar Probe','太阳探测器','#ffd27a','2018 年发射的 NASA 日冕探测器；2024 年以约 69 万公里/小时掠过日面，成为迄今最快的人造物体。',{kind:'probe',radiusKm:2000,display:3.2,region:'太阳系',missions:['NASA · 2018 年发射']}],
    ['贝皮科伦坡','BepiColombo','水星探测器','#d9c49a','ESA 与 JAXA 联合的水星任务，由两个轨道器组成，计划在 2026 年进入水星轨道。',{kind:'probe',radiusKm:2500,display:3.2,region:'太阳系',missions:['ESA / JAXA · 2018 年发射']}],
    ['嫦娥五号','Chang\u0027e 5','月球采样返回','#e6c9a2','中国 2020 年的月球采样返回任务，带回 1,731 克月壤，是人类自 1976 年以来首批新的月球样本。',{kind:'probe',radiusKm:2000,display:3.2,region:'太阳系',missions:['中国 · 2020 年']}],
    ['天问一号','Tianwen-1','火星探测器','#e0a77f','中国首次自主火星探测任务，由轨道器、着陆器和祝融号火星车组成；2021 年成功着陆乌托邦平原。',{kind:'probe',radiusKm:3000,display:3.4,region:'太阳系',missions:['中国 · 2020 年发射']}],
    ['朱诺号','Juno','木星探测器','#e2c6a1','NASA 的木星极轨探测器，2016 年入轨，正在测量木星内部结构、磁场和极区风暴。',{kind:'probe',radiusKm:4000,display:3.6,region:'太阳系',missions:['NASA · 2011 年发射']}],
    ['卡西尼号','Cassini–Huygens','土星探测器','#d9bd92','NASA/ESA/ASI 的土星系统探测器，环绕土星 13 年；惠更斯号于 2005 年降落在土卫六表面。',{kind:'probe',radiusKm:6000,display:3.8,region:'太阳系',missions:['NASA / ESA / ASI · 1997–2017']}],
    ['罗塞塔号','Rosetta','彗星探测器','#b9c9d4','ESA 的彗星任务，2014 年抵达 67P/丘留莫夫-格拉西缅科彗星，菲莱着陆器随后尝试着陆。',{kind:'probe',radiusKm:3000,display:3.4,region:'太阳系',missions:['ESA · 2004–2016']}],
    ['隼鸟2号','Hayabusa2','小行星探测器','#d5c3a4','JAXA 的小行星采样任务，2018 年抵达龙宫，2020 年把样本送回地球。',{kind:'probe',radiusKm:2000,display:3.2,region:'太阳系',missions:['JAXA · 2014–2020']}],
    ['新视野号','New Horizons','柯伊伯带探测器','#c9d8e6','NASA 的冥王星飞掠器，2015 年首次近距离拍摄冥王星，2019 年飞掠阿罗科斯，现约 66 AU。',{kind:'probe',radiusKm:3000,display:3.4,region:'太阳系',missions:['NASA · 2006 年发射']}],
    ['旅行者1号','Voyager 1','星际探测器','#e7d3aa','NASA 的旅行者 1 号于 2012 年进入星际空间，是目前离地球最远的人造物体，约 175 AU。',{kind:'probe',radiusKm:3000,display:3.4,region:'星际空间',missions:['NASA · 1977 年发射']}],
    ['旅行者2号','Voyager 2','星际探测器','#c8d5e4','NASA 的旅行者 2 号先后飞掠木星、土星、天王星和海王星，2018 年进入星际空间。',{kind:'probe',radiusKm:3000,display:3.4,region:'星际空间',missions:['NASA · 1977 年发射']}],
    ['先驱者10号','Pioneer 10','星际探测器','#d6c29b','NASA 的先驱者 10 号在 1973 年首次飞掠木星，2003 年失联，现约 143 AU。',{kind:'probe',radiusKm:3000,display:3.4,region:'星际空间',missions:['NASA · 1972 年发射']}],
    ['先驱者11号','Pioneer 11','星际探测器','#c9c3b4','NASA 的先驱者 11 号在 1979 年首次飞掠土星，1995 年失联，现约 130 AU。',{kind:'probe',radiusKm:3000,display:3.4,region:'星际空间',missions:['NASA · 1973 年发射']}]
  ];
  const starRecords=[
    ['南门二','Alpha Centauri','三合星系统','#f0b06c','南门二由两颗类太阳恒星和比邻星组成，是离太阳最近的恒星系统，距地球约 4.37 光年。',{kind:'star',shape:'binary',radiusKm:850000,display:6,region:'银河系'}],
    ['巴纳德星','Barnard\u0027s Star','红矮星','#e58d68','巴纳德星距地球约 5.96 光年，是已知自行最快的恒星之一，每年在天球上移动约 10 角秒。',{kind:'star',shape:'dwarf',radiusKm:137000,display:5,region:'银河系'}],
    ['织女星','Vega','主序星','#c9dcff','织女星距地球约 25 光年，自转极快，周围有尘埃盘，是研究行星系统形成的经典目标。',{kind:'star',shape:'main',radiusKm:1640000,display:6,region:'银河系'}],
    ['参宿四','Betelgeuse','红超巨星','#f08a5c','参宿四距地球约 548 光年，是猎户座的红色巨肩；2019–2020 年的亮度骤降来自表面尘埃喷发。',{kind:'star',shape:'supergiant',radiusKm:5.3e8,display:10,region:'银河系'}],
    ['参宿七','Rigel','蓝超巨星','#bcd6ff','参宿七距地球约 860 光年，是猎户座最亮的恒星，光度约为太阳的 12 万倍。',{kind:'star',shape:'supergiant',radiusKm:5.5e7,display:8,region:'银河系'}],
    ['海山二','Eta Carinae','高光度蓝变星','#f3a06b','海山二位于船底座星云，1843 年的大爆发抛出了双极的侏儒星云；它可能是一对相互绕行的巨星。',{kind:'star',shape:'supergiant',radiusKm:1.4e8,display:9,region:'银河系'}],
    ['UY Scuti','UY Scuti','红超巨星','#ec8a62','盾牌座 UY 距地球约 5,100 光年，半径约 1,700 倍太阳半径，曾长期被视为已知最大恒星。',{kind:'star',shape:'supergiant',radiusKm:1.19e9,display:11,region:'银河系'}],
    ['WOH G64','WOH G64','红特超巨星','#e57b5e','WOH G64 位于大麦哲伦云，距地球约 16.3 万光年，半径约 1,540 倍太阳半径，被厚重的尘埃包层包围。',{kind:'star',shape:'supergiant',radiusKm:1.07e9,display:11,region:'大麦哲伦云'}],
    ['史蒂文森 2-18','Stephenson 2-18','红特超巨星','#f08f6a','远征途中的红特超巨星，距地球约 18,900 光年。早期估算半径约 2,150 倍太阳半径，2026 年的新观测把候选值下修到约 1,840 倍；无论采用哪组数据，它都位于已知最大恒星之列。若放在太阳位置，边缘会逼近土星轨道。',{kind:'star',shape:'supergiant',radiusKm:1.5e9,display:12,region:'银河系'}]
  ];
  const nebulaRecords=[
    ['马头星云','Horsehead Nebula','暗星云','#b9786c','猎户座的马头星云是一团被年轻恒星紫外线雕刻的冷暗尘埃云，在 IC 434 的红色背景前呈现马头剪影。',{kind:'nebula',shape:'horsehead',radiusKm:3.31e13,display:7,region:'银河系'}],
    ['昴星团','Pleiades','疏散星团','#a9c8f2','昴星团距地球约 444 光年，数百颗年轻恒星被蓝色反射星云包裹，是北天最容易用肉眼看到的星团之一。',{kind:'cluster',radiusKm:7.57e13,display:8,region:'银河系'}],
    ['礁湖星云','Lagoon Nebula','发射星云','#d58aa8','礁湖星云位于人马座，距地球约 4,100 光年，内部有活跃的恒星形成区和暗尘埃通道。',{kind:'nebula',shape:'lagoon',radiusKm:5.2e14,display:8,region:'银河系'}],
    ['创生柱','Pillars of Creation','星云 · 恒星形成区','#c9a6c8','创生柱位于鹰状星云 M16，距地球约 7,000 光年；三根气柱高约 4–5 光年，哈勃 1995 年与韦布 2022 年的照片让它成为最著名的宇宙地标之一。',{kind:'nebula',shape:'pillars',radiusKm:4.73e13,display:9,region:'银河系'}],
    ['蟹状星云','Crab Nebula','超新星遗迹','#d7a06e','蟹状星云是 1054 年超新星的遗迹，距地球约 6,500 光年；中心有一颗每秒自转约 30 次的脉冲星。',{kind:'nebula',shape:'crab',radiusKm:5.2e13,display:8,region:'银河系'}],
    ['环状星云','Ring Nebula','行星状星云','#a8d6b8','环状星云位于天琴座，距地球约 2,570 光年，是一颗类太阳恒星抛出的外层气体，中心留下白矮星。',{kind:'nebula',shape:'ring',radiusKm:1.23e13,display:7,region:'银河系'}],
    ['螺旋星云','Helix Nebula','行星状星云','#7fc9cf','螺旋星云距地球约 655 光年，是最近的明亮行星状星云之一，常被称为“上帝之眼”。',{kind:'nebula',shape:'helix',radiusKm:2.74e13,display:8,region:'银河系'}],
    ['猫眼星云','Cat\u0027s Eye Nebula','行星状星云','#9bc6d6','猫眼星云距地球约 3,300 光年，多层同心壳层记录了中心恒星数次周期性物质抛射。',{kind:'nebula',shape:'catseye',radiusKm:4.73e12,display:6,region:'银河系'}],
    ['蝴蝶星云','Butterfly Nebula','双极行星状星云','#c99bd0','蝴蝶星云 NGC 6302 距地球约 3,400 光年，中心恒星表面温度超过 20 万摄氏度，喷流把气体塑成蝴蝶双翼。',{kind:'nebula',shape:'butterfly',radiusKm:1.42e13,display:7,region:'银河系'}],
    ['船底座星云','Carina Nebula','发射星云','#d08aa0','船底座星云距地球约 7,500 光年，是银河系中最活跃的恒星形成区之一；韦布拍摄的“宇宙悬崖”只是它的西缘。',{kind:'nebula',shape:'carina',radiusKm:2.18e15,display:10,region:'银河系'}],
    ['蜘蛛星云','Tarantula Nebula','恒星形成区','#cf8ba6','蜘蛛星云位于大麦哲伦云，距地球约 16.1 万光年，是本星系群中最活跃的恒星形成区，内部聚集了大量年轻大质量恒星。',{kind:'nebula',shape:'tarantula',radiusKm:6.15e15,display:10,region:'大麦哲伦云'}],
    ['银河系中心','Sagittarius A*','超大质量黑洞','#d8b07a','银河系中心的人马座 A* 距地球约 26,700 光年，质量约 400 万倍太阳；事件视界望远镜在 2022 年公布了它的阴影图像。',{kind:'blackhole',radiusKm:1.2e7,display:7,region:'银河系'}]
  ];
  const satelliteRecords=[
    ['小麦哲伦云','Small Magellanic Cloud','不规则矮星系','#a9c9e2','小麦哲伦云距地球约 20 万光年，直径约 7,000 光年，被银河系与大小麦哲伦云的引力拉成扭曲的形状。',{kind:'galaxy',shape:'irregular',radiusKm:3.3e16,display:8,region:'银河系晕'}],
    ['人马座矮椭球星系','Sagittarius Dwarf','矮椭球星系','#b9b6a4','人马座矮椭球星系距地球约 7 万光年，正被银河系潮汐力撕成环绕银盘的星流。',{kind:'galaxy',shape:'dwarf',radiusKm:4.7e16,display:7,region:'银河系晕'}],
    ['大犬座矮星系','Canis Major Dwarf','矮星系','#c7b7a0','大犬座矮星系距太阳约 2.5 万光年，被认为是最接近银河系中心的卫星星系之一，但它的独立性仍有争议。',{kind:'galaxy',shape:'dwarf',radiusKm:2.4e16,display:6,region:'银河系晕'}],
    ['天炉座矮星系','Fornax Dwarf','矮椭球星系','#b8b3a5','天炉座矮星系距地球约 46 万光年，包含多个球状星团，是研究暗物质与星系形成的经典矮星系。',{kind:'galaxy',shape:'dwarf',radiusKm:9.5e15,display:6,region:'银河系晕'}],
    ['玉夫座矮星系','Sculptor Dwarf','矮椭球星系','#b3b2a8','玉夫座矮星系距地球约 29 万光年，是最早被发现的银河系矮椭球星系之一。',{kind:'galaxy',shape:'dwarf',radiusKm:1.1e16,display:6,region:'银河系晕'}],
    ['天龙座矮星系','Draco Dwarf','矮椭球星系','#adafa9','天龙座矮星系距地球约 26 万光年，恒星分布稀薄，是银河系卫星中暗物质占比较高的天体。',{kind:'galaxy',shape:'dwarf',radiusKm:9.5e15,display:5,region:'银河系晕'}],
    ['狮子 I 矮星系','Leo I Dwarf','矮椭球星系','#c0b7a4','狮子 I 距地球约 82 万光年，是银河系较远的卫星星系之一，中心可能有中等质量黑洞。',{kind:'galaxy',shape:'dwarf',radiusKm:1.4e16,display:5,region:'银河系晕'}],
    ['NGC 6822','Barnard\u0027s Galaxy','不规则星系','#a8c2d8','NGC 6822 又称巴纳德星系，距地球约 163 万光年，是本星系群中一个孤立的不规则矮星系。',{kind:'galaxy',shape:'irregular',radiusKm:3.3e16,display:8,region:'本星系群'}],
    ['WLM','Wolf–Lundmark–Melotte','不规则矮星系','#aec6cf','WLM 距地球约 304 万光年，位于本星系群边缘，长期孤立演化，是研究矮星系的天然实验室。',{kind:'galaxy',shape:'irregular',radiusKm:3.8e16,display:7,region:'本星系群'}]
  ];
  const galaxyRecords=[
    ['M32','Messier 32','椭圆星系','#d8c6a8','M32 是仙女座星系身边的紧凑椭圆矮星系，距地球约 249 万光年；它的中心恒星密度极高。',{kind:'galaxy',shape:'elliptical',radiusKm:3.3e16,display:6,region:'本星系群'}],
    ['M110','Messier 110','椭圆星系','#cbb99f','M110 是仙女座星系的另一颗椭圆矮卫星，距地球约 269 万光年，内部有年轻的蓝色星团。',{kind:'galaxy',shape:'elliptical',radiusKm:7.6e16,display:6,region:'本星系群'}],
    ['玉夫座星系','Sculptor Galaxy','棒旋星系','#b6c3d8','玉夫座星系 NGC 253 距地球约 1,140 万光年，是玉夫座星系群中最亮的成员，正在经历强烈的恒星爆发。',{kind:'galaxy',shape:'spiral',radiusKm:4.3e17,display:12,region:'玉夫座星系群'}],
    ['半人马座 A','Centaurus A','椭圆星系','#c79b7f','半人马座 A 距地球约 1,200 万光年，中心超大质量黑洞喷出的射电喷流和横贯星系的尘埃带是它的标志。',{kind:'galaxy',shape:'elliptical',radiusKm:2.8e17,display:12,region:'半人马座 A 星系群'}],
    ['雪茄星系','Cigar Galaxy','星暴星系','#d1a28a','雪茄星系 M82 距地球约 1,200 万光年，与 M81 的引力相互作用触发了大规模恒星形成，并吹出炽热的超级风。',{kind:'galaxy',shape:'starburst',radiusKm:1.9e17,display:11,region:'M81 星系群'}],
    ['波德星系','Bode\u0027s Galaxy','大设计旋涡星系','#c5c9d8','波德星系 M81 距地球约 1,180 万光年，是北天最明亮的旋涡星系之一，与 M82 组成了著名的相互作用星系对。',{kind:'galaxy',shape:'spiral',radiusKm:4.3e17,display:12,region:'M81 星系群'}],
    ['南风车星系','Southern Pinwheel','棒旋星系','#b8c8de','南风车星系 M83 距地球约 1,500 万光年，拥有明亮的旋臂和极高的超新星爆发率。',{kind:'galaxy',shape:'spiral',radiusKm:5.2e17,display:12,region:'半人马座 A 星系群'}],
    ['黑眼星系','Black Eye Galaxy','旋涡星系','#c0b6a8','黑眼星系 M64 距地球约 1,700 万光年，一条浓密的暗尘埃带横过明亮核心，像一只黑色的眼睛。',{kind:'galaxy',shape:'spiral',radiusKm:2.4e17,display:10,region:'近邻星系群'}],
    ['涡状星系','Whirlpool Galaxy','相互作用旋涡星系','#c8c6d9','涡状星系 M51 距地球约 2,300 万光年，正与伴星系 NGC 5195 相互作用，旋臂上的恒星形成清晰可见。',{kind:'galaxy',shape:'spiral',radiusKm:3.6e17,display:12,region:'近邻星系群'}],
    ['草帽星系','Sombrero Galaxy','旋涡星系','#d6c4a4','草帽星系 M104 距地球约 3,100 万光年，侧向的尘埃带与巨大核球组成了草帽轮廓，中心黑洞质量约十亿倍太阳。',{kind:'galaxy',shape:'spiral',radiusKm:2.4e17,display:10,region:'室女座超星系团'}],
    ['触须星系','Antennae Galaxies','碰撞星系','#c9a7a0','触须星系是 NGC 4038 与 NGC 4039 的碰撞残骸，距地球约 4,500 万光年；潮汐甩出的气体形成了长长的“触须”。',{kind:'galaxy',shape:'interacting',radiusKm:4.7e17,display:11,region:'近邻星系群'}],
    ['天炉座星系团','Fornax Cluster','星系团','#c3c6d4','天炉座星系团距地球约 6,200 万光年，是南天最富集的星系团之一，中心是巨型椭圆星系 NGC 1399。',{kind:'cluster',radiusKm:2.8e19,display:12,region:'天炉座星系团'}],
    ['后发座星系团','Coma Cluster','星系团','#c9c8d8','后发座星系团距地球约 3.21 亿光年，包含上千个星系，是研究暗物质和星系团动力学的重要目标。',{kind:'cluster',radiusKm:9.5e19,display:12,region:'后发座超星系团'}],
    ['英仙座星系团','Perseus Cluster','星系团','#c6c4d6','英仙座星系团距地球约 2.4 亿光年，炽热的团内气体在 X 射线波段极为明亮，并拥有复杂的射电尾结构。',{kind:'cluster',radiusKm:7.6e19,display:12,region:'英仙-双鱼超星系团'}],
    ['大引力源','Great Attractor','引力异常区','#b7b2c8','大引力源位于矩尺座方向，距地球约 2.5 亿光年；它巨大的质量正在牵引本星系群和周围星系团运动。',{kind:'region',radiusKm:9.5e20,display:10,region:'拉尼亚凯亚超星系团'}],
    ['斯蒂芬五重星系','Stephan\u0027s Quintet','紧凑星系群','#c8b7a8','斯蒂芬五重星系距地球约 2.9 亿光年，五个星系在引力作用下彼此纠缠；韦布望远镜曾拍摄它的细节。',{kind:'galaxy',shape:'interacting',radiusKm:9.5e17,display:10,region:'飞马座方向'}],
    ['车轮星系','Cartwheel Galaxy','环状星系','#bcc8dc','车轮星系距地球约 5 亿光年，一个较小星系穿过它的盘面，激发出向外扩散的恒星形成环。',{kind:'galaxy',shape:'ring',radiusKm:7.1e17,display:10,region:'玉夫座方向'}],
    ['拉尼亚凯亚超星系团','Laniakea Supercluster','超星系团','#b7b6cc','拉尼亚凯亚包含约 10 万个星系，直径约 5.2 亿光年；银河系只是它边缘的一条细流。',{kind:'region',radiusKm:2.4e21,display:14,region:'拉尼亚凯亚超星系团'}]
  ];
  const quasarRecords=[
    ['3C 273','3C 273','类星体','#a9c9ff','3C 273 是第一个被确认的类星体，距地球约 24.4 亿光年；它中心的超大质量黑洞驱动着一条明亮的相对论喷流。',{kind:'quasar',radiusKm:9.5e12,display:8,region:'可观测宇宙'}],
    ['TON 618','TON 618','类星体','#9fbcff','TON 618 距地球约 104 亿光年，中心黑洞质量估计达 660 亿倍太阳，是已知最重的黑洞之一。',{kind:'quasar',radiusKm:1.4e13,display:9,region:'可观测宇宙'}],
    ['J0529-4351','J0529-4351','类星体','#b3c8ff','J0529-4351 距地球约 120 亿光年，中心黑洞每年吞噬约 370 倍太阳质量的物质，是已知增长最快的黑洞。',{kind:'quasar',radiusKm:1.4e13,display:9,region:'可观测宇宙'}],
    ['GN-z11','GN-z11','早期星系','#aebdf0','GN-z11 的光行距离约 134 亿年，来自宇宙大爆炸后约 4 亿年；韦布望远镜正在揭示它内部的年轻恒星。',{kind:'galaxy',shape:'irregular',radiusKm:4.7e16,display:7,region:'可观测宇宙'}]
  ];
  const frontierRecords=[
    ['TRAPPIST-1','TRAPPIST-1','恒星系统','#e97854','距地球约 40.7 光年，七颗地球大小行星围绕一颗超冷红矮星；e、f、g 位于宜居带，是 JWST 重点观测目标。',{kind:'star',shape:'dwarf',radiusKm:84000,display:6,region:'银河系'}],
    ['飞马座51','51 Pegasi','恒星系统','#ffe0b0','距地球约 50.9 光年；1995 年在这里发现首颗绕类太阳恒星的系外行星 51 Peg b，2019 年获诺贝尔物理学奖。',{kind:'star',shape:'main',radiusKm:772000,display:7,region:'银河系'}],
    ['巨蟹座55','55 Cancri','恒星系统','#ffe2b4','距地球约 41 光年，已知 5 颗行星；e 是熔岩超级地球，JWST 曾探测到其可能的大气信号。',{kind:'star',shape:'main',radiusKm:800000,display:7,region:'银河系'}],
    ['波江座ε','Epsilon Eridani','恒星系统','#ffd59a','距地球约 10.5 光年；一颗确认巨行星与两条尘埃带，年轻恒星系统，是研究行星形成早期的近邻实验室。',{kind:'star',shape:'main',radiusKm:584000,display:6,region:'银河系'}],
    ['开普勒-90','Kepler-90','恒星系统','#fff0c8','距地球约 2,545 光年，已知 8 颗行星；2017 年用机器学习在开普勒档案中发现第 8 颗 i。',{kind:'star',shape:'main',radiusKm:835000,display:7,region:'银河系'}],
    ['PDS 70','PDS 70','原行星系统','#ffd29a','距地球约 370 光年；b、c 是首批被直接成像的正在形成原行星，c 周围已探测到行星周盘。',{kind:'star',shape:'main',radiusKm:529000,display:6,region:'银河系'}],
    ['PSR B1919+21','PSR B1919+21','脉冲星','#a9c9ff','距地球约 2,283 光年；1967 年由乔丝琳·贝尔发现，是人类第一颗脉冲星，自转周期 1.337 秒。',{kind:'neutronstar',radiusKm:11.5,display:4,region:'银河系'}],
    ['Gaia BH1','Gaia BH1','黑洞双星','#c9b8ff','距地球约 1,560 光年，目前已知最近的黑洞；与一颗类太阳恒星以约 186 天周期互绕。',{kind:'blackhole',radiusKm:30,display:4,region:'银河系'}],
    ['天鹅座 X-1','Cygnus X-1','黑洞双星','#b7c8ff','距地球约 7,000 光年；首个被广泛接受的黑洞候选体，X 射线双星中的黑洞正在吸积伴星物质。',{kind:'blackhole',radiusKm:40,display:4,region:'银河系'}]
  ];

  const newRecords=[...probeRecords,...starRecords,...nebulaRecords,...satelliteRecords,...galaxyRecords,...quasarRecords,...frontierRecords];
  const recordsAll=[...records,...newRecords];
  const catalog=recordsAll.map(([name,en,type,color,fact,meta],artId)=>({
    name,en,type,color,fact,artId,duration:durations[artId]??5,
    ...solarMeta[name],...meta,
    system:window.DeepData?.systems?.[name],
    structure:window.DeepData?.structures?.[name],
    compact:window.DeepData?.compact?.[name],
    fact:(window.DeepData?.dossiers?.[name]?.features?.slice(0,2).join(' ')||fact)+(meta?.kind==='probe'?' 任务纪念航标：图中位置与距离为参考示意，非实时遥测。':''),
    radiusKm:window.DeepData?.compact?.[name]?window.DeepData.compact[name].radiusKm:window.DeepData?.systems?.[name]?.star.radiusSolar?window.DeepData.systems[name].star.radiusSolar*695700:(meta?.kind==='probe'?null:(meta?.radiusKm??solarMeta[name]?.radiusKm)),
    radiusOrigin:window.DeepData?.compact?.[name]?.radiusOrigin||(window.DeepData?.dossiers?.[name]?'estimated':'reference')
  }));
  const byName=new Map(catalog.map(body=>[body.name,body]));
  const route=window.OrbitRules.waypoints.map(p=>byName.get(p.name));
  const sunArt=byName.get('太阳').artId;
  const tau = Math.PI * 2;
  function randomSequence(seed) {
    return () => { seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; };
  }
  const clamp = (n,min,max) => Math.min(max,Math.max(min,n));
  const smooth = n => n*n*(3-2*n);
  const mix = (a,b,p) => a+(b-a)*p;
  const tex = {};
  const plates = new Map();
  const waitingThumbs = new Map();
  function newCanvas(size) {
    const c=document.createElement('canvas');
    c.width=c.height=size;
    return c;
  }
  function rgba(hex,alpha) {
    const n=parseInt(hex.slice(1),16);
    return 'rgba('+[(n>>16)&255,(n>>8)&255,n&255,alpha].join(',')+')';
  }
  function disk(c,x,y,r,fill) {
    if (r<=0) return;
    c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  function glow(c,x,y,r,color,alpha) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,rgba(color,alpha));g.addColorStop(.35,rgba(color,alpha*.4));g.addColorStop(1,rgba(color,0));
    disk(c,x,y,r,g);
  }
  // Sample a seeded three-dimensional noise field on the visible hemisphere. This makes
  // terrain, eddies and cloud bands foreshorten around the limb of each body.
  const lattice = new Float32Array(256*256);
  const nr = randomSequence(25279);
  for(let i=0;i<lattice.length;i++) lattice[i]=nr();
  function noise(x,y,z) {
    const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z);
    const id=(ix+iy*101+iz*761)&65535;
    const fx=smooth(x-ix),fy=smooth(y-iy),fz=smooth(z-iz);
    const at=off=>lattice[(id+off)&65535];
    const first=mix(mix(at(0),at(1),fx),mix(at(101),at(102),fx),fy);
    const second=mix(mix(at(761),at(762),fx),mix(at(862),at(863),fx),fy);
    return mix(first,second,fz);
  }
  function planetarySurface(c,index,rad) {
    const s=Math.ceil(rad*2),tile=newCanvas(s),ctx=tile.getContext('2d');
    const image=ctx.createImageData(s,s),pix=image.data;
    const tint=parseInt(catalog[index].color.slice(1),16);
    const color=[tint>>16,(tint>>8)&255,tint&255];
    const atmos=[4,9,10,11,12].includes(index);
    for(let iy=0;iy<s;iy++) for(let ix=0;ix<s;ix++){
      const x=(ix+.5)/s*2-1,y=(iy+.5)/s*2-1;
      const z2=1-x*x-y*y;
      if(z2<0)continue;
      const z=Math.sqrt(z2);
      const n=noise(x*3+index,y*3,z*3);
      const m=noise(x*9+n*4,y*9+n*3,z*9);
      const f=noise(x*25+m*3,y*25,z*25);
      const fine=noise(x*70+index,y*70,z*70);
      let v=n*.33+m*.17+f*.10+fine*.08+.32,lightness=[1,1,1];
      if(atmos){
        const latitude=y+.105*(z-.65)+x*.075;
        const stripe=latitude+(m-.5)*.039+(n-.5)*.075;
        const bands=.55*Math.sin(stripe*31)+.21*Math.sin(stripe*62+1.3)+.13*Math.sin(stripe*116);
        if(index===9){
          const t=clamp(.50+bands*.71+(n-.5)*.73+(m-.5)*.46,0,1);
          lightness=[mix(.77,1.12,t),mix(.57,1.27,t),mix(.48,1.37,t)];
          const spot=Math.hypot((x-.29)/.22,(y-.33-.16*(x-.29))/.088);
          if(spot<1.1) {
            const storm=clamp((1.1-spot)*4,0,1);
            const eddy=.12*Math.cos(spot*21+m*3);
            lightness=lightness.map((ch,k)=>mix(ch,[.99+eddy,.58+eddy,.41+eddy][k],storm));
          }
          v=.94+(f-.5)*.15;
        }else if(index===4){
          v=.82+.13*Math.sin(stripe*18+Math.sin(x*4+z*11)+m*4)+.15*(m-.5)+.06*fine;
        }else{
          const depth=index===10?.15:index===12?.14:.055;
          v=.89+bands*depth+(m-.5)*depth*.5+f*.03;
        }
      }else{
        // Fine relief and a sharper albedo boundary suggest volcanic plains on Mars.
        if(index===3)v+=(n>.55?-.11:.12)+.08*Math.sin(m*10);
        if(index===13)v+=.14*Math.sin(m*7);
        if(index===7 && Math.hypot((x+.19)*1.2,y-.15)<.048)v+=.38;
      }
      const offset=(iy*s+ix)*4;
      for(let k=0;k<3;k++)pix[offset+k]=color[k]*v*lightness[k];
      pix[offset+3]=255;
    }
    ctx.putImageData(image,0,0);
    c.drawImage(tile,-rad,-rad,rad*2,rad*2);
  }
  function rocky(c,index,r,rand) {
    planetarySurface(c,index,r);
    for(let j=0;j<420;j++){
      const x=(rand()*2-1)*r,y=(rand()*2-1)*r;
      const radius=(.002+rand()**5*.045)*r;
      c.fillStyle=j%3===0?'rgba(245,222,188,.13)':'rgba(32,25,32,.14)';
      c.beginPath();c.ellipse(x,y,radius*Math.max(.2,Math.sqrt(Math.max(0,1-x*x/(r*r)))),radius,.2*x/r,0,tau);c.fill();
      if(j%7===0) disk(c,x-radius*.2,y-radius*.25,radius*.8,'rgba(29,29,35,.14)');
    }
  }
  function ring(c,r,front){
    c.save();c.rotate(-.23);
    for(let j=0;j<26;j++){
      const a=1.36+j*.021;
      c.strokeStyle='rgba(220,205,168,'+(.27+.28*Math.sin(j*1.92)**2)+')';
      c.lineWidth=r*(j===20?.004:.018);
      c.beginPath();c.ellipse(0,0,r*a,r*a*.216,0,front?0:Math.PI,front?Math.PI:tau);c.stroke();
    }c.restore();
  }
  function starPlate(c,body,r,rand){
    const color=body.color,shape=body.shape||'main';
    for(let i=0;i<6;i++)glow(c,0,0,r*(1-i*.13),color,.13);
    if(shape==='supergiant'){
      const g=c.createRadialGradient(0,0,r*.06,0,0,r*.92);
      g.addColorStop(0,'rgba(255,246,218,.98)');g.addColorStop(.23,rgba(color,.96));
      g.addColorStop(.61,rgba(color,.34));g.addColorStop(1,rgba(color,0));
      disk(c,0,0,r*.92,g);
      c.globalCompositeOperation='lighter';
      for(let i=0;i<110;i++){
        const a=rand()*tau,d=Math.pow(rand(),.58)*r*.58;
        glow(c,Math.cos(a)*d,Math.sin(a)*d*.92,r*(.035+rand()*.15),i%5===0?'#ffe0ae':color,.045);
      }
      c.globalCompositeOperation='source-over';
      c.globalAlpha=.32;c.strokeStyle=rgba('#ffd6a2',.35);c.lineWidth=r*.008;
      for(let i=0;i<18;i++){
        const a=rand()*tau,d=r*(.28+rand()*.42);
        c.beginPath();c.arc(Math.cos(a)*d*.24,Math.sin(a)*d*.24,d*.36,a,a+.35+rand());c.stroke();
      }
      c.globalAlpha=1;
    }else if(shape==='binary'){
      for(const [x,y,rr,col] of [[-r*.28,r*.06,r*.26,'#ffe7bb'],[r*.30,-r*.10,r*.17,color]]){
        glow(c,x,y,rr*3.1,col,.5);disk(c,x,y,rr,col);disk(c,x,y,rr*.6,'#fff8ea');
      }
    }else if(shape==='dwarf'){
      glow(c,0,0,r*.52,color,.78);disk(c,0,0,r*.24,color);disk(c,0,0,r*.12,'#ffe5c8');
    }else{
      glow(c,0,0,r*.43,'#fff4d6',1);disk(c,0,0,r*.20,'#fffdf4');
      if(body.name==='天狼星')glow(c,r*.45,-r*.28,r*.12,'#e6f7ff',.9);
    }
    c.globalCompositeOperation='lighter';
    for(const [x,y,len] of [[1,0,1],[-1,0,.8],[0,1,.72],[0,-1,.9]]){
      const g=c.createLinearGradient(0,0,x*r*len,y*r*len);
      g.addColorStop(0,rgba('#fff3d0',.52));g.addColorStop(1,rgba('#fff3d0',0));
      c.strokeStyle=g;c.lineWidth=r*.018;c.beginPath();c.moveTo(0,0);c.lineTo(x*r*len,y*r*len);c.stroke();
    }
    c.globalCompositeOperation='source-over';
  }
  function nebulaPlate(c,body,r,rand){
    const color=body.color,shape=body.shape||'cloud';
    c.globalCompositeOperation='lighter';
    for(let i=0;i<42;i++){
      const a=rand()*tau,d=Math.pow(rand(),.7)*r*.72;
      glow(c,Math.cos(a)*d,Math.sin(a)*d*.8,r*(.05+rand()*.2),i%4===0?'#ffd5b5':color,.055);
    }
    c.globalCompositeOperation='source-over';
    if(shape==='pillars'){
      for(const [x,w,h,lean] of [[-.40,.19,.92,-.045],[.02,.24,1.06,.04],[.38,.15,.78,.085]]){
        const base=r*.92,top=base-r*h*1.48;
        c.beginPath();c.moveTo(x*r-w*r,base);
        c.bezierCurveTo(x*r-w*r*1.08,base*.42,x*r+lean*r-w*r*.52,top*.55,x*r+lean*r,top);
        c.bezierCurveTo(x*r+lean*r+w*r*.72,top*.55,x*r+w*r*1.08,base*.42,x*r+w*r,base);
        c.closePath();
        const g=c.createLinearGradient(0,base,0,top);
        g.addColorStop(0,'rgba(24,14,22,.92)');g.addColorStop(.6,'rgba(38,24,34,.88)');g.addColorStop(1,'rgba(95,62,64,.72)');
        c.fillStyle=g;c.fill();
        c.strokeStyle=rgba('#ffd8ae',.42);c.lineWidth=r*.010;c.stroke();
        glow(c,x*r+lean*r,top,r*.11,'#ffd2a0',.5);
      }
    }else if(shape==='horsehead'){
      glow(c,-r*.08,r*.05,r*.72,'#c65f58',.34);
      c.fillStyle='rgba(20,12,18,.95)';
      c.beginPath();
      c.moveTo(-r*.14,r*.78);c.bezierCurveTo(-r*.54,r*.42,-r*.55,-r*.06,-r*.30,-r*.30);
      c.bezierCurveTo(-r*.14,-r*.48,r*.13,-r*.42,r*.18,-r*.18);
      c.bezierCurveTo(r*.23,r*.04,r*.04,r*.06,-r*.02,r*.22);
      c.bezierCurveTo(-r*.06,r*.38,r*.10,r*.44,r*.12,r*.62);
      c.bezierCurveTo(r*.10,r*.72,-r*.02,r*.72,-r*.14,r*.78);c.fill();
      c.strokeStyle=rgba('#e8977f',.32);c.lineWidth=r*.012;c.stroke();
    }else if(shape==='orbit'||shape==='ring'){
      const g=c.createRadialGradient(0,0,r*.30,0,0,r*.82);
      g.addColorStop(0,rgba(color,0));g.addColorStop(.55,rgba(color,.18));g.addColorStop(.74,rgba(color,.72));g.addColorStop(.86,rgba(color,.20));g.addColorStop(1,rgba(color,0));
      disk(c,0,0,r*.85,g);
      glow(c,0,0,r*.12,'#e9fbff',.98);
    }else if(shape==='helix'){
      for(const [rx,ry,a] of [[.62,.42,.72],[.40,.27,.45],[.19,.13,.8]]){
        c.strokeStyle=rgba(color,a);c.lineWidth=r*.075;
        c.beginPath();c.ellipse(0,0,r*rx,r*ry,.18,0,tau);c.stroke();
      }
      glow(c,0,0,r*.11,'#e9ffff',.96);
    }else if(shape==='catseye'){
      for(let i=0;i<8;i++){
        c.strokeStyle=rgba(i%2?'#b9e0ee':'#7fb8d0',.42-i*.035);c.lineWidth=r*(.028-i*.002);
        c.beginPath();c.ellipse(0,0,r*(.67-i*.065),r*(.50-i*.050),.12,0,tau);c.stroke();
      }
      glow(c,0,0,r*.13,'#e9fbff',.98);
    }else if(shape==='butterfly'){
      c.save();c.rotate(-.42);
      for(const s of [-1,1]){
        c.beginPath();c.moveTo(0,0);
        c.bezierCurveTo(s*r*.72,-r*.18,s*r*.82,-r*.62,s*r*.44,-r*.82);
        c.bezierCurveTo(s*r*.24,-r*.55,s*r*.10,-r*.22,0,0);
        const g=c.createLinearGradient(0,0,s*r*.7,-r*.6);
        g.addColorStop(0,rgba(color,.10));g.addColorStop(.7,rgba(color,.54));g.addColorStop(1,rgba(color,.03));
        c.fillStyle=g;c.fill();
      }c.restore();
      glow(c,0,0,r*.13,'#fff1e0',.94);
    }else if(shape==='carina'){
      c.fillStyle='rgba(15,14,22,.86)';
      c.beginPath();c.moveTo(-r*.92,r*.86);
      c.lineTo(-r*.62,r*.18);c.lineTo(-r*.36,r*.42);c.lineTo(-r*.08,-r*.30);
      c.lineTo(r*.16,r*.24);c.lineTo(r*.42,-r*.10);c.lineTo(r*.88,r*.86);c.closePath();c.fill();
      c.strokeStyle=rgba('#ffd0b0',.34);c.lineWidth=r*.012;c.stroke();
      for(let i=0;i<26;i++)glow(c,(rand()*2-1)*r*.8,-r*.6+rand()*r*.6,r*(.015+rand()*.05),i%3?'#ffd9c2':'#b8d6ff',.35);
    }else if(shape==='tarantula'){
      c.save();c.rotate(.2);
      for(let i=0;i<150;i++){
        const a=rand()*tau,d=Math.pow(rand(),.55)*r*.72;
        const x=Math.cos(a)*d,y=Math.sin(a)*d*.7;
        c.strokeStyle=rgba(i%3?'#e4a8b4':color,.14);c.lineWidth=r*(.003+rand()*.007);
        c.beginPath();c.moveTo(x*.24,y*.18);c.lineTo(x,y);c.stroke();
      }c.restore();
      for(let i=0;i<30;i++)glow(c,(rand()*2-1)*r*.55,(rand()*2-1)*r*.4,r*(.02+rand()*.06),'#d9ecff',.5);
    }else if(shape==='lagoon'){
      glow(c,-r*.2,-r*.1,r*.5,'#d26f96',.48);
      c.fillStyle='rgba(14,10,18,.78)';
      c.beginPath();c.moveTo(-r*.75,r*.12);c.bezierCurveTo(-r*.3,r*.0,r*.1,r*.25,r*.72,r*.06);
      c.lineTo(r*.72,r*.20);c.bezierCurveTo(r*.1,r*.4,-r*.3,r*.15,-r*.75,r*.28);c.closePath();c.fill();
    }else if(shape==='crab'){
      c.save();c.rotate(-.32);
      for(let i=0;i<70;i++){
        const a=rand()*tau,d=Math.pow(rand(),.64)*r*.60;
        c.strokeStyle=rgba(i%2?'#f0c08c':color,.18);c.lineWidth=r*(.003+rand()*.008);
        c.beginPath();c.ellipse(Math.cos(a)*d*.36,Math.sin(a)*d*.22,d*.5,d*.28,a,0,tau);c.stroke();
      }c.restore();
      glow(c,0,0,r*.10,'#e9fbff',.94);
    }else{
      for(let i=0;i<18;i++)glow(c,(rand()*2-1)*r*.5,(rand()*2-1)*r*.4,r*(.08+rand()*.22),i%3?'#d9a9c8':'#9fc2d6',.09);
      glow(c,0,0,r*.2,'#ffe8d6',.7);
    }
    for(let i=0;i<24;i++)disk(c,(rand()*2-1)*r*.75,(rand()*2-1)*r*.6,r*.004,rgba('#e9f6ff',.55));
  }
  function starClusterPlate(c,body,r,rand){
    const galaxies=/星系团|星系群/.test(body.type);
    glow(c,0,0,r*.52,body.color,.42);
    if(galaxies){
      for(let i=0;i<34;i++){
        const a=rand()*tau,d=Math.sqrt(rand())*r*.72;
        c.save();c.translate(Math.cos(a)*d,Math.sin(a)*d*.8);c.rotate(rand()*tau);
        c.fillStyle=rgba(i%4===0?'#f0d6b4':body.color,.25+rand()*.45);
        c.beginPath();c.ellipse(0,0,r*(.012+rand()*.042),r*(.006+rand()*.024),0,0,tau);c.fill();c.restore();
      }
      glow(c,0,0,r*.16,'#fff1d0',.75);
    }else{
      for(let i=0;i<120;i++){
        const a=rand()*tau,d=Math.pow(rand(),.62)*r*.66;
        glow(c,Math.cos(a)*d,Math.sin(a)*d*.8,r*(.012+rand()*.035),i%5===0?'#ffffff':body.color,.58);
      }
      for(let i=0;i<20;i++)glow(c,(rand()*2-1)*r*.6,(rand()*2-1)*r*.5,r*(.02+rand()*.08),'#a9c8ff',.16);
    }
  }
  function galaxyPlate(c,body,r,rand){
    const color=body.color,shape=body.shape||'spiral';
    const star=(x,y,size,col,alpha)=>disk(c,x,y,size,rgba(col,alpha));
    function spiral(x,y,scale,rot,ratio,col,count){
      c.save();c.translate(x,y);c.rotate(rot);c.scale(scale,scale*ratio);
      glow(c,0,0,r*.92,col,.38);
      for(let j=0;j<count;j++){
        const d=Math.pow(rand(),.66)*r;
        const angle=d/r*4.5+(j%2)*Math.PI+(rand()-.5)*(.55+d/r*.85);
        star(Math.cos(angle)*d,Math.sin(angle)*d,.002+rand()*.010,j%7===0?'#f6e0c9':col,(1-d/r)*.76+.12);
      }
      glow(c,0,0,r*.27,'#f4d1b3',.62);glow(c,0,0,r*.08,'#fff1d5',.95);c.restore();
    }
    if(shape==='elliptical'||shape==='dwarf'){
      const g=c.createRadialGradient(0,0,r*.03,0,0,r*.82);
      g.addColorStop(0,'#fff1d8');g.addColorStop(.16,rgba(color,.92));
      g.addColorStop(.52,rgba(color,.36));g.addColorStop(1,rgba(color,0));
      disk(c,0,0,r*.86,g);
      for(let i=0;i<(shape==='dwarf'?55:180);i++){
        const a=rand()*tau,d=Math.pow(rand(),.72)*r*.76;
        star(Math.cos(a)*d,Math.sin(a)*d*.72,.001+rand()*.005,i%5===0?'#fff0cf':color,.2+rand()*.5);
      }
    }else if(shape==='irregular'){
      for(let i=0;i<9;i++){
        const a=rand()*tau,d=Math.pow(rand(),.7)*r*.46;
        glow(c,Math.cos(a)*d,Math.sin(a)*d*.72,r*(.14+rand()*.22),i%3?'#9fc8e8':color,.22);
      }
      for(let i=0;i<190;i++){
        const a=rand()*tau,d=Math.pow(rand(),.62)*r*.66;
        star(Math.cos(a)*d,Math.sin(a)*d*.66,.0015+rand()*.007,i%6===0?'#fff0d8':color,.22+rand()*.55);
      }
    }else if(shape==='starburst'){
      const g=c.createRadialGradient(0,0,r*.04,0,0,r*.7);
      g.addColorStop(0,'#ffe6c0');g.addColorStop(.28,rgba(color,.88));g.addColorStop(.8,rgba(color,.18));g.addColorStop(1,rgba(color,0));
      disk(c,0,0,r*.78,g);
      c.fillStyle='rgba(18,11,20,.82)';
      c.beginPath();c.moveTo(-r*.72,-r*.18);c.bezierCurveTo(-r*.22,-r*.04,r*.24,r*.04,r*.72,r*.20);
      c.lineTo(r*.72,r*.31);c.bezierCurveTo(r*.24,r*.16,-r*.22,r*.08,-r*.72,-r*.05);c.closePath();c.fill();
      glow(c,-r*.34,0,r*.22,'#f8c58c',.62);glow(c,r*.34,0,r*.20,'#f8c58c',.58);
      for(let i=0;i<220;i++){
        const a=rand()*tau,d=Math.pow(rand(),.6)*r*.72;
        star(Math.cos(a)*d,Math.sin(a)*d*.5,.002+rand()*.008,i%4===0?'#ffd0a0':color,.25+rand()*.5);
      }
    }else if(shape==='interacting'){
      spiral(-r*.25,r*.06,.52,-.5,.55,color,900);
      spiral(r*.31,-r*.12,.36,.7,.48,'#d8c2b0',500);
      c.strokeStyle=rgba(color,.24);c.lineWidth=r*.012;
      for(const s of [-1,1]){
        c.beginPath();c.moveTo(s*r*.46,-r*.20);
        c.bezierCurveTo(s*r*.82,-r*.52,s*r*.86,r*.42,s*r*.48,r*.62);c.stroke();
      }
    }else if(shape==='ring'){
      c.save();c.rotate(-.18);
      glow(c,0,0,r*.2,'#ffe6c2',.78);
      for(let i=0;i<360;i++){
        const a=rand()*tau,band=.44+rand()*.26;
        star(Math.cos(a)*r*band,Math.sin(a)*r*band*.72,.002+rand()*.008,i%3?'#a9d4ff':color,.25+rand()*.55);
      }
      c.strokeStyle=rgba(color,.16);c.lineWidth=r*.13;
      c.beginPath();c.ellipse(0,0,r*.58,r*.42,0,0,tau);c.stroke();c.restore();
    }else{
      spiral(0,0,1,-.34,.41,color,2400);
    }
  }
  function quasarPlate(c,body,r,rand){
    c.save();c.rotate(-.35);
    glow(c,r*.12,r*.42,r*.42,'#9fbcff',.22);
    const g=c.createLinearGradient(-r*.9,0,r*.9,0);
    g.addColorStop(0,rgba('#7fa4e8',0));g.addColorStop(.5,rgba('#cfe0ff',.38));g.addColorStop(1,rgba('#7fa4e8',0));
    c.fillStyle=g;c.beginPath();c.moveTo(-r*.9,0);c.lineTo(r*.9,0);c.lineTo(r*.9,r*.035);c.lineTo(-r*.9,r*.035);c.fill();
    glow(c,0,0,r*.62,'#a9c9ff',.45);
    glow(c,0,0,r*.20,'#fffdf0',1);disk(c,0,0,r*.09,'#ffffff');
    for(const s of [-1,1]){
      const j=c.createLinearGradient(0,0,0,s*r*.82);
      j.addColorStop(0,rgba('#dbe9ff',.55));j.addColorStop(1,rgba('#dbe9ff',0));
      c.strokeStyle=j;c.lineWidth=r*.035;c.beginPath();c.moveTo(0,0);c.lineTo(s*r*.16,s*r*.82);c.stroke();
    }
    c.restore();
    for(let i=0;i<40;i++)glow(c,(rand()*2-1)*r*.55,(rand()*2-1)*r*.4,r*(.01+rand()*.04),'#bcd4ff',.18);
  }
  function blackholePlate(c,body,r,rand){
    c.save();c.rotate(-.25);
    const g=c.createLinearGradient(-r*.9,0,r*.9,0);
    g.addColorStop(0,rgba('#e3a15f',0));g.addColorStop(.5,rgba('#ffd49a',.72));g.addColorStop(1,rgba('#e3a15f',0));
    c.fillStyle=g;c.beginPath();c.ellipse(0,0,r*.9,r*.18,0,0,tau);c.fill();
    disk(c,0,0,r*.38,'#02040a');
    c.strokeStyle='rgba(255,211,146,.9)';c.lineWidth=r*.022;
    c.beginPath();c.arc(0,0,r*.40,0,tau);c.stroke();
    c.strokeStyle='rgba(255,239,205,.55)';c.lineWidth=r*.008;
    c.beginPath();c.arc(0,0,r*.46,0,tau);c.stroke();
    c.restore();
    for(let i=0;i<70;i++){
      const a=rand()*tau,d=r*(.55+rand()*.3);
      disk(c,Math.cos(a)*d,Math.sin(a)*d*.2,r*(.004+rand()*.012),rgba('#ffcf8e',.20+rand()*.4));
    }
  }
  function probePlate(c,body,r,rand){
    c.save();c.rotate(-.22);
    const panel=(sx)=>{
      c.fillStyle='#27476b';c.fillRect(sx*r*.18,-r*.10,sx*r*.52,r*.20);
      c.strokeStyle='rgba(140,196,230,.65)';c.lineWidth=r*.006;
      for(let i=1;i<4;i++){c.beginPath();c.moveTo(sx*r*(.18+.13*i),-r*.10);c.lineTo(sx*r*(.18+.13*i),r*.10);c.stroke();}
      c.beginPath();c.moveTo(sx*r*.18,0);c.lineTo(sx*r*.70,0);c.stroke();
    };
    panel(-1);panel(1);
    c.fillStyle='#d8c7a4';c.fillRect(-r*.10,-r*.13,r*.20,r*.28);
    c.fillStyle='#b79d72';c.fillRect(-r*.10,r*.09,r*.20,r*.07);
    c.strokeStyle='#e7efe9';c.lineWidth=r*.018;
    c.beginPath();c.moveTo(0,-r*.13);c.lineTo(0,-r*.38);c.stroke();
    c.fillStyle='#eef7ff';c.beginPath();c.arc(0,-r*.40,r*.12,0,Math.PI);c.fill();
    c.strokeStyle='rgba(240,250,255,.8)';c.lineWidth=r*.007;
    c.beginPath();c.arc(0,-r*.40,r*.055,0,Math.PI);c.stroke();
    c.fillStyle='#8c7b5f';c.beginPath();c.arc(r*.14,r*.10,r*.045,0,tau);c.fill();
    c.restore();
  }
  function regionPlate(c,body,r,rand){
    const color=body.color;
    if(body.name==='日球层顶'){
      glow(c,0,0,r*.9,'#8dc9dd',.20);
      c.strokeStyle='rgba(141,201,221,.55)';c.lineWidth=r*.012;
      c.beginPath();c.arc(0,0,r*.60,0,tau);c.stroke();
      c.strokeStyle='rgba(141,201,221,.28)';c.lineWidth=r*.007;
      c.beginPath();c.ellipse(0,0,r*.72,r*.48,.2,0,tau);c.stroke();
    }else if(body.name==='奥尔特云'){
      for(let i=0;i<220;i++){
        const a=rand()*tau,ph=Math.acos(rand()*2-1),d=r*(.30+rand()*.60);
        disk(c,Math.cos(a)*Math.sin(ph)*d,Math.sin(a)*Math.sin(ph)*d*.8,r*(.003+rand()*.007),rgba('#b6cdd5',.15+rand()*.35));
      }
      glow(c,0,0,r*.72,color,.12);
    }else if(body.name==='本星系群边缘'){
      c.strokeStyle=rgba(color,.40);c.lineWidth=r*.010;
      for(const [sx,sy,rr] of [[-.2,0,.64],[.3,.12,.52]]){
        c.beginPath();c.arc(sx*r,sy*r,rr*r,.2,4.4);c.stroke();
      }
      for(let i=0;i<60;i++){
        const a=rand()*tau,d=r*(.44+rand()*.28);
        disk(c,Math.cos(a)*d,Math.sin(a)*d*.74,r*(.002+rand()*.005),rgba(color,.2+rand()*.4));
      }
    }else if(body.name==='银河系边缘'){
      c.save();c.rotate(-.42);
      for(let i=0;i<260;i++){
        const x=(rand()*2-1)*r*.86,y=(rand()*2-1)*r*.24;
        disk(c,x,y,r*(.002+rand()*.006),rgba(i%4?'#adc5ff':'#ffd8b0',.25+rand()*.5));
      }
      c.restore();glow(c,0,0,r*.8,color,.12);
    }else if(body.name==='大引力源'||body.name==='拉尼亚凯亚超星系团'){
      glow(c,0,0,r*.86,color,.20);
      for(let i=0;i<90;i++){
        const a=rand()*tau,d=Math.pow(rand(),.6)*r*.8;
        const x=Math.cos(a)*d,y=Math.sin(a)*d*.6;
        c.strokeStyle=rgba(color,.08+rand()*.16);c.lineWidth=r*.004;
        c.beginPath();c.moveTo(x*.35,y*.35);c.lineTo(x,y);c.stroke();
      }
      for(let i=0;i<22;i++)glow(c,(rand()*2-1)*r*.6,(rand()*2-1)*r*.4,r*(.03+rand()*.08),'#d8cdf0',.18);
    }else{
      glow(c,0,0,r*.82,color,.22);
      for(let i=0;i<80;i++)disk(c,(rand()*2-1)*r*.7,(rand()*2-1)*r*.55,r*(.002+rand()*.006),rgba(color,.2+rand()*.4));
    }
  }
  function belt(c,index,r,rand){
    c.save();c.rotate(-.3);
    for(let j=0;j<170;j++){
      const a=rand()*tau,d=Math.sqrt(rand())*r;
      const x=Math.cos(a)*d,y=Math.sin(a)*d*.62,rr=(.002+rand()**4*.041)*r;
      disk(c,x,y,rr,rgba(catalog[index].color,.21+rand()*.7));
      disk(c,x+rr*.23,y+rr*.23,rr*.84,'rgba(5,10,19,.46)');
    }
    c.restore();
  }
  function plate(index,hd){
    const key=index+':'+(hd?900:index===0?900:index===1?520:340);
    if(plates.has(key))return plates.get(key);
    const body=catalog[index],kind=body.kind||'planet';
    const size=hd?900:index===0?900:index===1?520:340;
    const canvas=newCanvas(size),c=canvas.getContext('2d'),r=size*.435;
    const rand=randomSequence(49271+index*19),color=body.color;
    c.translate(size/2,size/2);
    if(kind==='galaxy')galaxyPlate(c,body,r,rand);
    else if(kind==='nebula')nebulaPlate(c,body,r,rand);
    else if(kind==='cluster')starClusterPlate(c,body,r,rand);
    else if(kind==='quasar')quasarPlate(c,body,r,rand);
    else if(kind==='blackhole')blackholePlate(c,body,r,rand);
    else if(kind==='probe')probePlate(c,body,r,rand);
    else if(kind==='star'||kind==='neutronstar')starPlate(c,body,r,rand);
    else if(kind==='region')regionPlate(c,body,r,rand);
    else if(kind==='belt')belt(c,index,r,rand);
    else if(kind==='comet'){
      c.rotate(-.38);
      const g=c.createLinearGradient(-r*1.04,0,r*.40,0);g.addColorStop(0,'rgba(103,182,222,0)');g.addColorStop(.67,'rgba(123,200,220,.22)');g.addColorStop(1,'#d7ffff');
      c.fillStyle=g;c.beginPath();c.moveTo(r*.36,0);c.bezierCurveTo(0,-r*.12,-r*.8,-r*.10,-r*1.04,-r*.32);c.quadraticCurveTo(-r*.64,r*.17,r*.36,0);c.fill();
      glow(c,r*.32,0,r*.25,color,.85);disk(c,r*.32,0,r*.052,'#edfcff');
    }else{
      const rad=index===10?r*.55:r;
      if(index===10)ring(c,rad,false);
      c.save();c.beginPath();c.arc(0,0,rad,0,tau);c.clip();
      const photo=index===0?tex.earth:index===1?tex.moon:null;
      if(photo)c.drawImage(photo,-rad,-rad,rad*2,rad*2);
      else {
        if([4,9,10,11,12].includes(index))planetarySurface(c,index,rad);else rocky(c,index,rad,rand);
        const g=c.createLinearGradient(-rad,-rad*.6,rad,rad*.62);
        g.addColorStop(0,'rgba(255,231,209,.30)');g.addColorStop(.40,'rgba(44,40,50,.03)');g.addColorStop(.61,'rgba(13,18,29,.34)');g.addColorStop(.84,'rgba(3,9,19,.94)');g.addColorStop(1,'#080e1a');
        c.fillStyle=g;c.fillRect(-rad,-rad,rad*2,rad*2);
      }
      c.restore();if(index===10)ring(c,rad,true);
    }
    plates.set(key,canvas);return canvas;
  }
  // Planet art ids the solar chart renderer also knows. Delegating gives these bodies a true
  // sphere-mapped surface plus the shared rotation animation in the leg and near views.
  const PLANET_KEYS={0:'earth',1:'moon',3:'mars',4:'venus',5:'mercury',9:'jupiter',10:'saturn',11:'uranus',12:'neptune',13:'pluto'};
  function body(c,index,x,y,r,t=0,hd=false,options) {
    if(index===sunArt){window.SolarBodies.draw(c,'sun',x,y,r,0,t,options);return;}
    const key=PLANET_KEYS[index];
    if(key&&window.SolarBodies){window.SolarBodies.draw(c,key,x,y,r,0,t,hd?{...options,hd:true}:options);return;}
    const art=window.CelestialArt?.texture?.(catalog[index]?.name,hd?'subject':'thumbnail');
    if(art){
      const size=r*2.3,ratio=art.naturalHeight/art.naturalWidth;
      c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
      c.drawImage(art,x-size/2,y-size*ratio/2,size,size*ratio);c.restore();return;
    }
    // The image plate has transparent margins so ring systems and edge light fit inside.
    if(index===0){
      const g=c.createRadialGradient(x,y,r*.96,x,y,r*1.13);
      g.addColorStop(0,'rgba(83,162,255,0)');g.addColorStop(.22,'rgba(95,181,255,.7)');g.addColorStop(.32,'rgba(56,141,238,.45)');g.addColorStop(.50,'rgba(40,95,175,.17)');g.addColorStop(1,'rgba(34,82,152,0)');
      disk(c,x,y,r*1.13,g);
    }
    const side=r/.435;c.drawImage(plate(index,hd),x-side*.5,y-side*.5,side,side);
  }
  function setup(c){
    const rect=c.getBoundingClientRect();
    const w=Math.round(rect.width||c.clientWidth||c.width||40),h=Math.round(rect.height||c.clientHeight||c.height||40);
    const ratio=clamp(window.devicePixelRatio||1,1,2);
    const pw=Math.max(1,Math.round(w*ratio)),ph=Math.max(1,Math.round(h*ratio));
    if(c.width!==pw||c.height!==ph){c.width=pw;c.height=ph;}
    const ctx=c.getContext('2d');ctx.setTransform(ratio,0,0,ratio,0,0);return [ctx,w,h];
  }
  function thumbnail(canvas,index){
    waitingThumbs.delete(canvas);
    index=clamp(Math.round(index)||0,0,route.length-1);
    const [c,w,h]=setup(canvas);
    c.clearRect(0,0,w,h);
    const artId=route[index].artId;
    body(c,artId,w/2,h/2,Math.min(w,h)*(artId===sunArt?.31:.43));
    if((artId===0&&!tex.earth)||(artId===1&&!tex.moon)||(window.CelestialArt&&!window.CelestialArt.texture(route[index].name,'thumbnail')))waitingThumbs.set(canvas,index);
  }
  const seed=randomSequence(64255);
  const stars=Array.from({length:115},()=>({x:seed(),y:seed(),r:.45+seed()**4*1.01,phase:seed()*tau,layer:.18+seed()*.78,warm:seed()>.65}));
  // While a ship is flying the sky streams past opposite its heading. `drift` carries the
  // accumulated offset in px plus the current velocity, which also sets the streak length.
  const driftMax=110,streakGain=.2,streakMax=28,driftFloor=.45;
  function driftRate(speedKmS){
    // Perceptual, not literal: 10 m/s already reads as motion, 17 km/s reads as full cruise.
    const mps=Math.max(0,(speedKmS||0)*1000);
    return clamp(Math.log10(1+mps/10)/Math.log10(1701),0,1.35);
  }
  function updateDrift(s,t,dirX,dirY,flying){
    const dt=s.driftTime==null?0:clamp(t-s.driftTime,0,.1);s.driftTime=t;
    // Real acceleration takes ~29 min to reach cruise, so a flying ship always gets the
    // floor: the sky must move the moment it launches, then keep growing with speed.
    const goal=flying?driftFloor+(1-driftFloor)*Math.min(1,driftRate(s.target?.pilot?.speed)):0;
    const ease=dt>0?1-Math.exp(-dt*4.5):0;
    s.driftVX=mix(s.driftVX||0,-dirX*driftMax*goal,ease);
    s.driftVY=mix(s.driftVY||0,-dirY*driftMax*goal,ease);
    s.driftX=(s.driftX||0)+s.driftVX*dt;s.driftY=(s.driftY||0)+s.driftVY*dt;
    s.drift={x:s.driftX,y:s.driftY,vx:s.driftVX,vy:s.driftVY};
  }
  function starField(c,w,h,time,offsetX=0,offsetY=0,drift=null){
    const dx=drift?drift.x:0,dy=drift?drift.y:0,speed=drift?Math.hypot(drift.vx,drift.vy):0;
    for (const s of stars){
      const x=((s.x*w+(offsetX+dx)*s.layer) % w+w)%w,y=((s.y*h+(offsetY+dy)*s.layer)%h+h)%h;
      const color=s.warm?'#ffdbad':'#c4e0fa';
      const shine=.36+s.r*.27+.13*Math.sin(time*.75+s.phase);
      const len=speed>1?Math.min(streakMax,speed*s.layer*streakGain):0;
      if(len>1.2){
        const ux=drift.vx/speed,uy=drift.vy/speed;
        const tail=c.createLinearGradient(x,y,x-ux*len,y-uy*len);
        tail.addColorStop(0,rgba(color,shine*.85));tail.addColorStop(1,rgba(color,0));
        c.strokeStyle=tail;c.lineWidth=Math.max(.8,s.r*.95);c.lineCap='round';
        c.beginPath();c.moveTo(x,y);c.lineTo(x-ux*len,y-uy*len);c.stroke();
      }
      disk(c,x,y,s.r*.80,rgba(color,shine));
      if(s.r>1.15){glow(c,x,y,s.r*4,color,.22);c.strokeStyle=rgba(color,.23);c.lineWidth=.6;c.beginPath();c.moveTo(x-3.2*s.r,y);c.lineTo(x+3.2*s.r,y);c.moveTo(x,y-3.2*s.r);c.lineTo(x,y+3.2*s.r);c.stroke();}
    }
  }
  function field(c,w,h,time,offsetX=0,offsetY=0,drift=null,withStars=true){
    c.fillStyle='#071020';c.fillRect(0,0,w,h);
    if(tex.sky){
      c.save();
      const source=tex.sky,scale=Math.max(w/source.naturalWidth,h/source.naturalHeight)*1.035;
      const sw=w/scale,sh=h/scale,marginX=source.naturalWidth-sw,marginY=source.naturalHeight-sh;
      const sx=marginX*(.52+.15*Math.sin(offsetX/500)),sy=marginY*(.50+.15*Math.sin(offsetY/500));
      c.drawImage(source,sx,sy,sw,sh,0,0,w,h);c.restore();
    }
    if(withStars)starField(c,w,h,time,offsetX,offsetY,drift);
  }
  function jet(c,x,y,size,angle,time,boost,output=1) {
    c.save();c.translate(x,y);c.rotate(angle);c.translate(-size*.34,0);c.scale(size,size);
    const length=output*(1.16+boost*.68)*(.94+Math.sin(time*13)*.06);
    const trail=(len,half,colors) => {
      const g=c.createLinearGradient(-len,0,0,0);
      colors.forEach(([t,col])=>g.addColorStop(t,col));
      c.fillStyle=g;c.beginPath();c.moveTo(0,-half);
      c.bezierCurveTo(-len*.20,-half*.92,-len*.72,-half*.10,-len,half*.12);
      c.bezierCurveTo(-len*.59,half*.5,-len*.23,half*.98,0,half);c.fill();
    };
    c.globalCompositeOperation='lighter';
    trail(length*1.29,.12,[[0,'rgba(247,104,46,0)'],[.72,'rgba(252,119,36,.08)'],[1,'rgba(255,151,58,.42)']]);
    trail(length,.053,[[0,'rgba(245,91,39,0)'],[.43,'rgba(253,114,36,.41)'],[.86,'#ffab51'],[1,'#ffefbb']]);
    trail(length*.67,.025,[[0,'rgba(255,147,53,0)'],[.70,'#ffbd6e'],[1,'#fff6d6']]);
    c.restore();
  }
  const scenes=new WeakMap(),au=149597870.7,ly=9460730472580.8;
  const radii=[6371,1737.4,0,3389.5,6051.8,2439.7,263,470,5.5,69911,58232,25362,24622,1188];
  const I=[[1,0,0],[0,1,0],[0,0,1]],model={};
  const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,n)=>a.map(v=>v*n);
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>mul(a,1/(Math.hypot(...a)||1));
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const mv=(m,p)=>m.map(a=>dot(a,p)),transpose=m=>m[0].map((_,i)=>m.map(row=>row[i]));
  const product=(a,b)=>transpose(transpose(b).map(col=>mv(a,col)));
  function turn(yaw,pitch,roll){
    const a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(pitch),d=Math.sin(pitch),e=Math.cos(roll),f=Math.sin(roll);
    return product([[e,-f,0],[f,e,0],[0,0,1]],product([[1,0,0],[0,c,d],[0,-d,c]],[[a,0,b],[0,1,0],[-b,0,a]]));
  }
  // Compensated world coordinates keep kilometre offsets distinct at galactic distances.
  const pt=v=>({hi:v,lo:[0,0,0]});
  function shift(p,delta){
    const hi=add(p.hi,delta);
    const lo=hi.map((sum,i)=>{const b=sum-p.hi[i];return p.lo[i]+(p.hi[i]-(sum-b))+(delta[i]-b);});
    const hi2=add(hi,lo);
    return {hi:hi2,lo:lo.map((low,i)=>(hi[i]-hi2[i])+low)};
  }
  const diff=(a,b)=>add(sub(a.hi,b.hi),sub(a.lo,b.lo));
  function readModel(){
    const source=window.OrbitRules?.waypoints;if(!source?.length)return false;
    if(source===model.source)return true;
    model.source=source;model.points=source.map(p=>pt([p.x,p.y,p.z]));model.legs=window.OrbitRules.legs;
    // Top-down chart: look straight down the ecliptic pole so the solar system reads
    // as a true orbital-plane map. Rotate the flat chart to the one heading that makes
    // the expedition's bounding box square, so the whole route stays legible.
    const eps=23.4393*Math.PI/180,ce=Math.cos(eps),se=Math.sin(eps);
    const flat=source.map(p=>[p.x,p.y*ce+p.z*se]);
    let bestDeg=0,bestAspect=Infinity;
    for(let deg=0;deg<180;deg+=1){
      const t=deg*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
      let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
      for(const [x,y] of flat){const u=x*c+y*s,v=y*c-x*s;if(u<minX)minX=u;if(u>maxX)maxX=u;if(v<minY)minY=v;if(v>maxY)maxY=v;}
      const aspect=Math.max((maxX-minX)/(maxY-minY||1),(maxY-minY)/(maxX-minX||1));
      if(aspect<bestAspect){bestAspect=aspect;bestDeg=deg;}
    }
    const t=bestDeg*Math.PI/180,c=Math.cos(t),s=Math.sin(t),eq=(x,y)=>[x,y*ce,y*se];
    model.chart=[eq(c,s),eq(-s,c),[0,-se,ce]];return true;
  }
  function legBasis(leg){const x=leg.unit,y=unit(cross(Math.abs(x[2])>.9?[0,1,0]:[0,0,1],x));return [x,y,cross(x,y)];}
  function activeLeg(p){
    return window.OrbitRules.activeLeg?.(p)||model.legs[clamp(Math.floor(p.index)||0,0,model.legs.length-1)];
  }
  function where(p){
    const i=clamp(Math.floor(p.index)||0,0,model.points.length-1);if(i===model.points.length-1)return model.points[i];
    const leg=activeLeg(p);
    const d=clamp(p.legTravelKm??leg.distanceKm*(p.progress||0),0,leg.distanceKm);
    return d>leg.distanceKm/2?shift(model.points[leg.to],mul(leg.unit,-(p.remainingKm??leg.distanceKm-d))):shift(model.points[leg.from],mul(leg.unit,d));
  }
  function physicalPosition(p){
    const at=p.positionKm,hasPoint=at&&[at.x,at.y,at.z].every(Number.isFinite);
    const onRoute=model.points&&Number.isInteger(p.index)&&p.index>=0&&p.index<model.points.length;
    if(!onRoute)return hasPoint?pt([at.x,at.y,at.z]):null;
    // Rebuild the position from this chart's own waypoints. Absolute telemetry is
    // integrated against whichever ephemeris epoch the host loaded, so a shared
    // airspace and the browser can differ by millions of kilometres; the route
    // offsets (leg travel and remaining distance) are the same in both frames.
    return where(p);
  }
  const displayLimit=value=>Number.isFinite(value)?clamp(Math.floor(value),0,8):3;
  const byRank=(a,b)=>(a.rank||Infinity)-(b.rank||Infinity)||String(a.id).localeCompare(String(b.id));
  function nearby(pilots,anchorId,limit=3){
    readModel();
    const list=Array.isArray(pilots)?pilots:Object.values(pilots||{});
    const anchor=list.find(p=>p.id===anchorId),point=anchor&&physicalPosition(anchor),count=displayLimit(limit);
    if(!point||!count)return [];
    const ret=[],nearer=(a,b)=>a.distanceKm-b.distanceKm||byRank(a,b);
    for(const p of list){
      // Presence belongs to the owner. The flight server keeps moving a ship
      // in the playing phase after its owner leaves the airspace.
      if(p.id===anchorId||(p.online===false&&p.phase!=='playing'))continue;
      const other=physicalPosition(p);if(!other)continue;
      const distanceKm=Math.hypot(...diff(other,point));
      const row={pilot:p,id:p.id,name:p.name||p.ship?.name||'飞船',rank:p.rank,speed:p.speed||0,distanceKm};
      if(ret.length===count&&nearer(row,ret[count-1])>=0)continue;
      const at=ret.findIndex(entry=>nearer(row,entry)<0);
      ret.splice(at<0?ret.length:at,0,row);if(ret.length>count)ret.pop();
    }
    return ret;
  }
  function observedFleet(s,pilots,focus,limit){
    const anchor=pilots.find(p=>p.id===focus)||pilots.find(p=>p.id===s.selfId)||pilots[0];
    if(!anchor)return [];
    const source=s.fleet?.localSimulation?null:s.fleet?.pilots,old=s.selection;
    if(source&&old?.source===source&&old.anchor===anchor.id&&old.self===s.selfId&&old.limit===limit)return old.items;
    const items=[{pilot:anchor,distanceKm:0}];
    const self=pilots.find(p=>p.id===s.selfId);
    if(self&&self!==anchor){
      const a=physicalPosition(anchor),b=physicalPosition(self);
      items.push({pilot:self,distanceKm:a&&b?Math.hypot(...diff(a,b)):0});
    }
    const slots=Math.max(0,limit-(items.length-1));
    if(slots&&pilots.length>1){
      const closest=nearby(pilots,anchor.id,limit).filter(m=>m.id!==s.selfId).slice(0,slots);
      // Keep layout priority stable when selected ships overtake one another.
      closest.sort(byRank);items.push(...closest);
    }
    s.selection={source,anchor:anchor.id,self:s.selfId,limit,items};return items;
  }
  function formatLength(km){
    const [factor,un]=km>=ly*1e9?[ly*1e9,'Gly']:km>=ly*1e6?[ly*1e6,'Mly']:km>=ly*1e3?[ly*1e3,'kly']:km>=ly*.05?[ly,'ly']:km>=au*.09?[au,'AU']:[1,'km'];
    const n=km/factor;
    return n.toLocaleString('zh-CN',{maximumSignificantDigits:3})+' '+un;
  }
  // The near camera is a physical rig. Planets keep the original sub-kilometre
  // scale, while stars, nebulae, galaxies and probes are framed by their real size.
  const nearScale=(leg,s)=>{
    const a=route[leg.from],b=route[leg.to];
    if(a.artId+b.artId===1)return .012;
    const planetlike=k=>k.artId<=13||k.artId===sunArt;
    if(planetlike(a)&&planetlike(b))return .12;
    const size=Math.max(a.radiusKm||0,b.radiusKm||0)||1200;
    return size/(Math.min(s?.w||1200,s?.h||700)*.36);
  };
  // The ship close-up scale is set by the nearest end of the current leg: that body
  // sits about half a screen away, so the hull is the subject and the planet or star
  // keeps its real size while the camera travels.
  function nearReference(s){
    const p=s.target?.position, leg=s.flightLeg;
    if(!p)return {reference:1200,radius:600};
    if(!leg){
      const b=route[s.target?.pilot?.index], radius=b?.radiusKm||(b?.artId===sunArt?695700:radii[b?.artId])||1200;
      return {reference:Math.max(radius*2.2,1000),radius};
    }
    const a=model.points[leg.from], b=model.points[leg.to];
    const da=Math.hypot(...diff(a,p)), db=Math.hypot(...diff(b,p));
    const body=route[da<=db?leg.from:leg.to], radius=body?.radiusKm||(body?.artId===sunArt?695700:radii[body?.artId])||1200;
    return {reference:Math.max(Math.min(da,db),radius*2.2,1000),radius};
  }
  function nearViewScale(s){
    const min=Math.min(s.w||1200,s.h||700);
    return nearReference(s).reference/(min*.46);
  }
  function nearLength(km){
    return km<1?(km*1000).toLocaleString('zh-CN',{maximumSignificantDigits:3})+' m':formatLength(km);
  }
  const camPoint=(s,p)=>mul(mv(s.matrix,diff(p,s.center)),1/s.scale);
  function project(s,v){
    if(!s.threeD)return {x:s.ox+v[0],y:s.oy+v[1],z:v[2],f:1,front:true};
    const z=s.focal-v[2],f=s.focal/Math.max(s.focal*.001,z);
    return {x:s.ox+v[0]*f,y:s.oy+v[1]*f,z:v[2],f,front:z>s.focal*.005};
  }
  const onScreen=(s,p,pad=10)=>p.front&&p.x>=-pad&&p.y>=-pad&&p.x<=s.w+pad&&p.y<=s.h+pad;
  function displayMatrix(s){
    s.matrix=product(turn(s.yaw,s.pitch,0),s.base);
  }
  function fit(s,points){
    s.mode='map';s.threeD=false;s.free=true;s.isFit=points===model.points;s.base=model.chart;s.yaw=s.pitch=0;displayMatrix(s);
    const pivot=points[0],lo=[0,0,0],hi=[0,0,0];
    for(const p of points){const q=mv(s.base,diff(p,pivot));q.forEach((v,i)=>{lo[i]=Math.min(lo[i],v);hi[i]=Math.max(hi[i],v);});}
    const mid=mul(add(lo,hi),.5);
    s.center=shift(pivot,mv(transpose(s.base),mid));
    s.scale=Math.max((hi[0]-lo[0])/(s.w*.73),(hi[1]-lo[1])/(s.h*.55),1);
    // Account for perspective when fitting a galaxy closer to the camera.
    for(let n=0;n<3;n++){
      let factor=1;
      for(const p of points){const v=camPoint(s,p),q=project(s,v);
        factor=Math.max(factor,Math.abs(q.x-s.ox)/(s.w*.39),Math.abs(q.y-s.oy)/(s.h*.29));}
      if(factor<=1.001)break;s.scale*=factor;
    }
  }
  function legPose(s){
    const p=s.target?.pilot||{},leg=activeLeg(p);
    if(!leg){
      s.flightLeg=null;
      if(s.mode==='near'){
        s.center=s.target?.position||model.points[p.index]||pt([0,0,0]);
        s.scale=nearViewScale(s)/(s.nearZoom||1);
        s.base=model.chart;
      }
      return;
    }
    const i=leg.from,last=p.index>=model.points.length-1;
    const progress=last?1:clamp(p.legTravelKm!=null?p.legTravelKm/leg.distanceKm:p.progress||0,0,1);
    s.leg=i;s.next=leg.to;s.flightLeg=leg;s.progress=progress;
    if(s.free)return;
    const basis=legBasis(leg);
    if(!s.threeD){
      // A side-on view preserves linear flight distances. Scale the body illustrations
      // independently so the lunar destination stays visible beyond Earth's limb.
      const dx=s.w*.36,dy=-Math.min(s.h*.23,s.w*.34);
      s.base=product(turn(0,0,Math.atan2(dy,dx)),basis);
      s.legScale=leg.distanceKm/Math.hypot(dx,dy);
      if(s.mode==='near'){
        s.center=s.target?.position||model.points[i];s.scale=nearViewScale(s)/(s.nearZoom||1);
      }else{
        const pinX=s.w*(.47-.15*progress),pinY=s.h*(.49+.10*progress);
        s.scale=s.legScale;
        s.center=shift(model.points[i],mv(transpose(s.base),[(s.ox-pinX)*s.scale,(s.oy-pinY)*s.scale,0]));
      }
      return;
    }
    const slope=-Math.atan2(s.h*.21,s.w*.44);
    s.base=product(turn(-.09,.12,slope),basis);
    if(s.mode==='near'){
      s.center=s.target?.position||model.points[i];s.scale=nearViewScale(s)/(s.nearZoom||1);
    }else if(s.mode==='leg'){
      s.center=shift(model.points[i],mul(leg.unit,leg.distanceKm*(.34+.30*progress)));
      s.scale=leg.distanceKm/Math.hypot(s.w*.44,s.h*.21);
    }
  }
  function snapshotCamera(s){
    return {
      mode:s.mode,view:s.view,threeD:s.threeD,free:s.free,isFit:s.isFit,
      center:{hi:s.center.hi.slice(),lo:s.center.lo.slice()},scale:s.scale,
      base:s.base.map(row=>row.slice()),yaw:s.yaw,pitch:s.pitch,
      body:s.body,bodySize:s.bodySize,leg:s.leg,next:s.next,flightLeg:s.flightLeg,progress:s.progress,
      deepObject:s.deepObject,deepSelection:s.deepSelection,deepZoom:s.deepZoom,observationOverride:s.observationOverride,observationTarget:s.observationTarget,galaxyLens:!!s.galaxyLens,galaxyHighEnergy:!!s.galaxyHighEnergy
    };
  }
  function rememberBody(s){const stack=s.bodyStack||=[];if(stack.length>=12)stack.shift();stack.push(snapshotCamera(s));}
  function deepTarget(s){return s.deepObject || route[s.body];}
  function isDeepScene(s){return s.mode==='body'&&(s.deepObject||window.CelestialVolume?.get?.(deepTarget(s)?.artKey||deepTarget(s)?.name)||window.DeepSystem?.has(deepTarget(s)?.name)||window.DeepView?.has(deepTarget(s)?.name));}
  const diffuseTurnLimit=10*Math.PI/180;
  // Constrain diffuse structures whose reverse side is only inferred. Solid
  // spheres (stars and neutron stars included) remain freely rotatable.
  function isBoundedDeepTarget(s){return isDeepScene(s)&&['nebula','region','galaxy','cluster','blackhole','quasar'].includes(String(deepTarget(s)?.kind||'').toLowerCase());}
  function boundedRotationBase(s){return window.DeepSystem?.has(deepTarget(s)?.name)?{yaw:.28,pitch:1.22}:{yaw:.35,pitch:1.1};}
  function rotateDeep(s,dx,dy){
    if(isBoundedDeepTarget(s)){
      const base=boundedRotationBase(s);
      const yawStep=2*diffuseTurnLimit/Math.max(1,s.w),pitchStep=2*diffuseTurnLimit/Math.max(1,s.h);
      s.yaw=clamp(s.yaw+dx*yawStep,base.yaw-diffuseTurnLimit,base.yaw+diffuseTurnLimit);
      s.pitch=clamp(s.pitch-dy*pitchStep,base.pitch-diffuseTurnLimit,base.pitch+diffuseTurnLimit);
      return;
    }
    const deep=isDeepScene(s);
    s.yaw=(s.yaw+dx*.006)%tau;
    s.pitch=clamp(s.pitch-dy*.006,deep?-Math.PI:-1.48,deep?Math.PI:1.48);
  }
  function solarBodyStage(s){
    const ep=s.expedition;
    return s.mode==='expedition'&&ep&&(ep.stage==='planet'||ep.stage==='body')&&Number.isInteger(ep.subject)&&ep.subject<=(window.OrbitRules?.solarTourEnd??-1);
  }
  function chartScaleState(s){
    const mode=s.threeD&&s.mode!=='body'?s.mode+'3d':s.mode;
    if(s.mode==='body'&&s.galaxyLens)return 'galaxy';
    if(s.mode==='near')return 'ship';
    if(mode==='near'||mode==='near3d'||s.view==='near'||mode==='leg'||mode==='leg3d'||s.view==='leg'||(s.mode==='expedition'&&s.expedition?.stage==='leg'))return 'leg';
    const lens=s.expedition?.lens||'full';
    return lens==='near'?'stars':lens;
  }
  function restoreCamera(s){
    if(s.mode==='body'&&Number.isInteger(s.deepSelection)){beginFade(s);s.deepSelection=null;s.deepZoom=1;return;}
    const nested=!!s.bodyStack?.length;
    const snap=nested?s.bodyStack.pop():s.beforeBody;
    if(!snap){
      if(s.mode!=='expedition')beginFade(s);
      s.camera=null;s.mode='expedition';s.view='expedition';s.threeD=false;s.isFit=false;s.free=false;
      s.center=pt([0,0,0]);s.scale=1;return;
    }
    beginFade(s);s.camera=null;
    s.mode=snap.mode;s.view=snap.view;s.threeD=snap.threeD;s.free=snap.free;s.isFit=snap.isFit;
    s.center=snap.center;s.scale=snap.scale;s.base=snap.base;s.yaw=snap.yaw;s.pitch=snap.pitch;
    s.body=snap.body;s.bodySize=snap.bodySize;s.leg=snap.leg;s.next=snap.next;
    s.flightLeg=snap.flightLeg;s.progress=snap.progress;
    s.deepObject=snap.deepObject||null;s.deepSelection=snap.deepSelection??null;s.deepZoom=snap.deepZoom||1;s.observationOverride=snap.observationOverride??null;s.observationTarget=snap.observationTarget??deepTarget(s)?.name;s.galaxyLens=!!snap.galaxyLens;s.galaxyHighEnergy=!!snap.galaxyHighEnergy;
    if(!nested)s.beforeBody=null;
  }
  function inspect(s,i){
    s.mode='body';s.threeD=true;s.body=clamp(Math.floor(i)||0,0,route.length-1);s.free=true;
    s.center=model.points[s.body];s.base=I;s.deepZoom=1;s.deepObject=null;s.deepSelection=null;s.deepHits=[];
    const body=route[s.body],name=body?.name;
    if(window.DeepSystem?.has(name)){s.yaw=.28;s.pitch=1.22;}
    else if(window.DeepView?.has(name)){s.yaw=.35;s.pitch=1.10;}
    else {s.yaw=.43;s.pitch=-.20;}
    s.bodySize=body.radiusKm||radii[body.artId]||Math.max(1,model.legs[Math.min(s.body,model.legs.length-1)].distanceKm*.025);
    s.scale=s.bodySize/Math.min(s.w*.29,s.h*.30);
  }
  function report(s){
    const data=s.mode==='solar'?{mode:'solar',dimensionality:'2.5D',zoom:s.solar.zoom,kmPerPixel:null,panX:s.solar.panX,panY:s.solar.panY}:
      s.mode==='expedition'?{mode:'expedition',dimensionality:'2.5D',zoom:s.expedition.zoom,kmPerPixel:null,panX:s.expedition.panX,panY:s.expedition.panY}:
      {mode:s.threeD&&s.mode!=='body'?s.mode+'3d':s.mode,dimensionality:s.threeD?'3D':'2.5D',zoom:s.near/s.scale,kmPerPixel:s.scale,panX:0,panY:0};
    if(s.fleet?.onCameraChange)s.fleet.onCameraChange(data);else window.Fleet?.setCamera(data);
  }
  function cameraCommand(canvas,command,id,options){
    const s=scenes.get(canvas);if(!s?.center)return false;
    if(command==='galaxy'){
      const index=route.findIndex(body=>body.name==='银河系中心');
      if(index<0)return false;
      if(s.mode==='body'&&s.body===index&&!s.deepObject&&!s.galaxyLens)rememberBody(s);
      if(!cameraCommand(canvas,'body',index))return false;
      s.galaxyLens=true;s.galaxyHighEnergy=false;s.observationOverride='structure';s.yaw=.85;s.pitch=.75;s.deepZoom=1;
      window.CelestialVolume?.load?.('银河系中心',true);window.CelestialVolume?.load?.('银河系中心',false);
      displayMatrix(s);updateCameraUI(canvas,s);report(s);return true;
    }
    if(command==='back'){
      restoreCamera(s);
    }else if(command==='planet'){
      const sys=window.DeepData?.systems?.[route[s.body]?.name];
      if(!sys?.planets?.[id])return false;
      beginFade(s);s.deepSelection=Number(id);s.deepZoom=1;
    }else if(command==='member'){
      if(!id||typeof id!=='object')return false;
      const index=route.findIndex(record=>record.name===(id.routeName||id.name));
      if(index>=0&&!id.solarKey)return cameraCommand(canvas,'body',index);
      if(s.mode!=='body'){s.beforeBody=snapshotCamera(s);s.bodyStack=[];}
      else rememberBody(s);
      const parent=s.deepObject?.artKey||s.deepObject?.name||route[s.body]?.name;
      const artKey=window.CelestialArt?.resolve?.(id.name,parent)||id.name;
      beginFade(s);s.mode='body';s.view='body';s.deepObject={...id,artKey,structure:id.structure||window.DeepData?.structures?.[id.name]};
      s.deepSelection=null;s.deepZoom=1;s.yaw=.35;s.pitch=1.1;s.threeD=true;s.camera=null;
    }else if(command==='body'){
      const wasBody=s.mode==='body';
      if(!wasBody){s.beforeBody=snapshotCamera(s);s.bodyStack=[];}
      else if(s.body!==id||s.deepObject)rememberBody(s);
      beginFade(s);
      s.camera=null;s.view='body';inspect(s,id);s.requested=s.focusId;
    }else if(command==='chart-system'||command==='chart-body'){
      const i=clamp(Math.floor(id)||0,0,route.length-1);
      const name=route[i]?.name;
      if(command==='chart-body'&&(window.DeepSystem?.has(name)||window.DeepView?.has(name)||(window.CelestialVolume?.get?.(name)&&!window.SolarBodies?.keyFor?.(name))))return cameraCommand(canvas,'body',i);
      const same=s.expedition.subject===i&&(s.expedition.stage==='planet'||s.expedition.stage==='body');
      const target=same?(s.expedition.stage==='planet'?{body:i}:{system:i}):(command==='chart-body'?{body:i}:{system:i});
      if(s.mode!=='expedition')beginFade(s);
      s.camera=null;s.mode='expedition';s.threeD=false;s.isFit=false;s.free=false;
      s.deepObject=null;s.deepSelection=null;s.bodyStack=[];
      s.center=pt([0,0,0]);s.scale=1;
      window.ExpeditionMap.focus(s.expedition,target,s.w,s.h);
      s.view=s.expedition.stage==='planet'?'planet':'body';
      s.requested=s.focusId;
    }else if(command==='out'||command==='in'){zoomAt(s,s.ox,s.oy,command==='out'?2:.5);return true;}
    else if(['expedition','fit','reset','system','solar','solar-route','solar-body','leg','near','follow','leg3d','near3d'].includes(command)){
      if(id!=null)s.focusId=id;
      s.target=s.members.find(m=>m.pilot.id===s.focusId);
      if(!s.target&&s.fleet?.pilots){
        const pilot=Object.values(s.fleet.pilots).find(p=>p.id===s.focusId);
        if(pilot)s.target={pilot,position:physicalPosition(pilot)||where(pilot),distanceKm:0};
      }
      s.target||=s.members[0];
      const pilot=s.target?.pilot;
      if(pilot){const leg=activeLeg(pilot);s.flightLeg=leg||null;
        if(leg){s.leg=leg.from;s.next=leg.to;
          s.progress=clamp(pilot.legTravelKm!=null?pilot.legTravelKm/leg.distanceKm:pilot.progress||0,0,1);}
        else{s.leg=s.next=null;s.progress=0;}}
      // Following a hull leaves the chart for a physical near camera at the ship:
      // the hull fills the frame and the leg's bodies move past at their real
      // positions and sizes, so this is a viewpoint change, not a magnified icon.
      if(command==='follow'&&pilot){
        if(s.mode!=='near')beginFade(s);
        s.camera=null;s.mode='near';s.view='near';s.threeD=false;s.isFit=false;s.free=false;
        s.yaw=s.pitch=0;s.nearZoom=1;
        s.deepObject=null;s.deepSelection=null;s.bodyStack=[];s.beforeBody=null;
        s.center=s.target?.position||pt([0,0,0]);
        legPose(s);
        s.requested=s.focusId;
        displayMatrix(s);updateCameraUI(canvas,s);report(s);return true;
      }
      let view='expedition';
      if(['system','solar','solar-route','solar-body'].includes(command))view='system';
      else if(command==='leg'||command==='leg3d'||command==='follow')view='leg';
      else if(command==='near'||command==='near3d')view='near';
      if(s.mode!=='expedition')beginFade(s);
      s.camera=null;s.mode='expedition';s.view=view;s.threeD=false;s.isFit=false;s.free=false;
      s.deepObject=null;s.deepSelection=null;s.bodyStack=[];s.beforeBody=null;
      s.center=pt([0,0,0]);s.scale=1;
      if(view==='system')window.ExpeditionMap.focus(s.expedition,'solar',s.w,s.h,1.12);
      else if(view==='leg'||view==='near'){
        const leg=s.leg!=null&&s.next!=null?{from:s.leg,to:s.next}:null;
        window.ExpeditionMap.focus(s.expedition,leg,s.w,s.h,view==='near'?1.7:1);
      }else window.ExpeditionMap.focus(s.expedition,'all',s.w,s.h);
      s.requested=s.focusId;
    }else return false;
    if(s.mode!=='body'||deepTarget(s)?.name!=='银河系中心')s.galaxyLens=false;
    displayMatrix(s);updateCameraUI(canvas,s);report(s);return true;
  }
  function hostChain(hostName){
    const chain=[];
    let name=hostName,host=route.findIndex(body=>body.name===name),seen=new Set();
    while(host<0&&name&&!seen.has(name)){
      seen.add(name);
      let member=null,parent=null;
      for(const [owner,structure] of Object.entries(window.DeepData?.structures||{})){
        const found=(structure.members||[]).find(item=>item.name===name);
        if(found){member=found;parent=owner;break;}
      }
      if(!member)return null;
      chain.unshift(member);name=parent;host=route.findIndex(body=>body.name===parent);
    }
    return host<0?null:{host,chain};
  }
  function objectTarget(name,hostName){
    if(hostName){
      const host=hostChain(hostName);
      if(host){
        const system=window.DeepData?.systems?.[hostName],planet=system?.planets?.findIndex(item=>`${hostName} ${item.key}`===name);
        if(planet>=0)return {type:'planet',host:host.host,planet,chain:host.chain};
        const member=window.DeepData?.structures?.[hostName]?.members?.find(item=>item.name===name);
        if(member)return {type:'member',host:host.host,chain:[...host.chain,member]};
        const key=window.SolarBodies?.keyFor?.(hostName),moon=key&&window.SolarBodies?.children?.(key).find(item=>item.name===name);
        if(moon)return {type:'solar',host:host.host,chain:[...host.chain,moon]};
      }
    }
    const index=route.findIndex(body=>body.name===name);
    return index>=0?{type:'body',index}:null;
  }
  function focusObject(name,hostName){
    const target=objectTarget(name,hostName),canvas=document.getElementById('space');
    if(!target||!scenes.get(canvas))return false;
    if(target.type==='body')return cameraCommand(canvas,'body',target.index);
    let result=cameraCommand(canvas,'body',target.host);
    for(const member of target.chain)result=cameraCommand(canvas,'member',member);
    if(target.type==='planet')result=cameraCommand(canvas,'planet',target.planet);
    return result;
  }
  function pan(s,dx,dy){
    if(isDeepScene(s))return;
    if(s.mode==='near')return;
    if(s.mode==='solar'){s.solar.panX+=dx;s.solar.panY+=dy;return;}
    if(s.mode==='expedition'){window.ExpeditionMap.pan(s.expedition,dx,dy);return;}
    if(s.camera)return;
    s.view=null;s.isFit=false;s.center=shift(s.center,mv(transpose(s.matrix),[-dx*s.scale,-dy*s.scale,0]));s.free=true;}
  function legFitScale(s){
    if(!s.flightLeg)return 1;
    return s.flightLeg.distanceKm/(s.threeD?Math.hypot(s.w*.44,s.h*.21):Math.hypot(s.w*.36,Math.min(s.h*.23,s.w*.34)));
  }
  function poseOf(s){
    return {scale:s.scale,center:s.center,base:s.base.map(row=>row.slice()),yaw:s.yaw,pitch:s.pitch};
  }
  // Rotations are interpolated as quaternions so a leg basis and the route chart can
  // turn through any angle without the linear blend collapsing to a zero vector.
  function basisQuat(m){
    const [r11,r12,r13]=m[0],[r21,r22,r23]=m[1],[r31,r32,r33]=m[2],tr=r11+r22+r33;
    if(tr>0){const k=Math.sqrt(tr+1)*2;return [(r32-r23)/k,(r13-r31)/k,(r21-r12)/k,k*.25];}
    if(r11>r22&&r11>r33){const k=Math.sqrt(1+r11-r22-r33)*2;return [k*.25,(r12+r21)/k,(r13+r31)/k,(r32-r23)/k];}
    if(r22>r33){const k=Math.sqrt(1+r22-r11-r33)*2;return [(r12+r21)/k,k*.25,(r23+r32)/k,(r13-r31)/k];}
    const k=Math.sqrt(1+r33-r11-r22)*2;
    return [(r13+r31)/k,(r23+r32)/k,k*.25,(r21-r12)/k];
  }
  function quatBasis([x,y,z,w]){
    return [
      [1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],
      [2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],
      [2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]
    ];
  }
  function slerpBasis(a,b,e){
    const qa=basisQuat(a);let qb=basisQuat(b);
    let d=qa[0]*qb[0]+qa[1]*qb[1]+qa[2]*qb[2]+qa[3]*qb[3];
    if(d<0){qb=qb.map(v=>-v);d=-d;}
    let ta,tb;
    if(d>.9995){ta=1-e;tb=e;}
    else{const th=Math.acos(Math.min(1,d)),sn=Math.sin(th);ta=Math.sin((1-e)*th)/sn;tb=Math.sin(e*th)/sn;}
    return quatBasis(qa.map((v,i)=>v*ta+qb[i]*tb));
  }
  // Dissolve from the last painted frame while the new view draws underneath. The
  // schematic chart and the physical route have no shared projection, so a dissolve is
  // the only seam that does not snap; the physical presets instead fly one camera.
  function beginFade(s){
    if(s.reduced||!s.canvas)return;
    try{
      const snap=document.createElement('canvas');
      snap.width=s.canvas.width;snap.height=s.canvas.height;
      snap.getContext('2d').drawImage(s.canvas,0,0);
      s.fade={image:snap,start:performance.now(),duration:420};
    }catch{s.fade=null;}
  }
  function solarPoints(){
    // The inner planetary system: a closer stop between a leg and the full chart.
    const end=route.findIndex(p=>p.name==='火星');
    return model.points.slice(0,end>=0?end+1:model.points.length);
  }
  // Every preset is the same physical chart seen from a different height. Only the
  // schematic star chart is a different projection, so it alone needs a dissolve.
  function presetPose(s,view){
    s.mode='map';s.threeD=false;s.base=model.chart;s.yaw=0;s.pitch=0;
    if(view==='fit'){fit(s,model.points);return;}
    if(view==='system'){fit(s,solarPoints());return;}
    if(view==='leg'){fit(s,s.flightLeg?[model.points[s.flightLeg.from],model.points[s.flightLeg.to]]:model.points);return;}
    const p=s.target?.pilot;
    s.center=s.target?.position||(p?physicalPosition(p)||where(p):model.points[0]);
    s.scale=nearScale(s.flightLeg||activeLeg(p||{}),s);
    s.free=false;
  }
  function startCameraTween(s,view,fade=true){
    if(view==='solar')return;
    if(s.mode==='solar'||s.reduced||!s.canvas){
      beginFade(s);s.camera=null;
      s.threeD=false;s.free=false;s.yaw=s.pitch=0;
      presetPose(s,view);s.view=view;report(s);return;
    }
    const from=poseOf(s);
    if(fade)beginFade(s);else s.fade=null;
    s.threeD=false;s.free=false;s.yaw=0;s.pitch=0;
    presetPose(s,view);s.view=view;
    s.camera={from,to:poseOf(s),start:performance.now(),duration:420};
  }
  function applyCameraTween(s){
    const tw=s.camera;if(!tw)return;
    const k=clamp((performance.now()-tw.start)/tw.duration,0,1),e=smooth(k),a=tw.from,b=tw.to;
    s.scale=Math.exp(mix(Math.log(Math.max(1e-30,a.scale)),Math.log(Math.max(1e-30,b.scale)),e));
    s.center=shift(a.center,mul(diff(b.center,a.center),e));
    s.base=slerpBasis(a.base,b.base,e);
    s.yaw=mix(a.yaw,b.yaw,e);s.pitch=mix(a.pitch,b.pitch,e);
    if(k>=1)s.camera=null;
    report(s);
  }
  function zoomAt(s,x,y,multiple){
    if(s.mode==='solar'){window.SolarMap.zoomAt(s.solar,x,y,1/multiple);report(s);return;}
    if(s.mode==='expedition'){window.ExpeditionMap.zoomAt(s.expedition,x,y,1/multiple);report(s);return;}
    // The ship close-up keeps the hull centred and moves the world around it.
    if(s.mode==='near'){
      s.camera=null;s.view='near';s.isFit=false;s.free=false;
      s.nearZoom=clamp((s.nearZoom||1)/multiple,.4,2.2);
      s.center=s.target?.position||s.center;
      report(s);return;
    }
    if(s.mode==='body'){
      if(isDeepScene(s)){
        const next=clamp((s.deepZoom||1)/multiple,.55,4);
        s.deepZoom=next;
        report(s);return;
      }
    }
    // One continuous camera: the wheel takes over from any running preset fly-to.
    s.camera=null;s.view=null;s.isFit=false;
    const prev=s.scale,min=s.mode==='body'?s.bodySize/(s.focal*.76):.00012;
    s.scale=clamp(prev*multiple,min,1e21);
    s.center=shift(s.center,mv(transpose(s.matrix),[(x-s.ox)*(prev-s.scale),(y-s.oy)*(prev-s.scale),0]));
    s.free=true;report(s);
  }
  function bind(canvas,s){
    canvas.style.touchAction='none';canvas.tabIndex=0;
    canvas.addEventListener('keydown',e=>{
      if(!isDeepScene(s))return;
      if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
        e.preventDefault();e.stopPropagation();
        if(isBoundedDeepTarget(s)){
          const base=boundedRotationBase(s);
          const step=diffuseTurnLimit/5;
          s.yaw=clamp(s.yaw+(e.key==='ArrowLeft'?step:e.key==='ArrowRight'?-step:0),base.yaw-diffuseTurnLimit,base.yaw+diffuseTurnLimit);
          s.pitch=clamp(s.pitch+(e.key==='ArrowUp'?step:e.key==='ArrowDown'?-step:0),base.pitch-diffuseTurnLimit,base.pitch+diffuseTurnLimit);
        }else{
          s.yaw+=e.key==='ArrowLeft'?-.08:e.key==='ArrowRight'?.08:0;
          s.pitch=clamp(s.pitch+(e.key==='ArrowUp'?.08:e.key==='ArrowDown'?-.08:0),-Math.PI,Math.PI);
        }
        displayMatrix(s);
      }else if(['+','-','='].includes(e.key)){e.preventDefault();e.stopPropagation();zoomAt(s,s.ox,s.oy,e.key==='-'?1.2:1/1.2);}
    });
    const pointers=new Map();let start=null,moved=false,isPan=false;
    const at=e=>{const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};};
    canvas.addEventListener('contextmenu',e=>e.preventDefault());
    for(const el of document.querySelectorAll('#deep-presets [data-view]'))el.onclick=()=>{
      const v=el.dataset.view;
      if(s.mode==='body'){
        s.observationOverride='structure';
        const target=deepTarget(s),reconstructed=!!window.CelestialVolume?.get?.(target?.artKey||target?.name);
        if(isBoundedDeepTarget(s)){
          const base=boundedRotationBase(s),offset=v==='oblique'?diffuseTurnLimit:0;
          s.pitch=base.pitch-offset;s.yaw=base.yaw+offset;
        }else if(reconstructed){s.pitch=v==='top'?1.1+Math.PI/2:v==='oblique'?.7:1.1;s.yaw=.35+(v==='side'?Math.PI/2:v==='back'?Math.PI:v==='oblique'?.5:0);}
        else{s.pitch=v==='top'?1.48:v==='side'?.12:.86;s.yaw=v==='top'?.35:.55;}
        displayMatrix(s);report(s);updateCameraUI(canvas,s);
      }else if(solarBodyStage(s)){
        const ep=s.expedition;
        ep.feature=null;ep.featureMarks=[];ep.bodyYaw=0;
        ep.bodyPitch=v==='top'?1.1:v==='side'?0:.55;
        updateCameraUI(canvas,s);
      }
    };
    const galaxyEnergy=document.querySelector('#deep-presets [data-galaxy-energy]');
    if(galaxyEnergy)galaxyEnergy.onclick=()=>{
      if(s.mode!=='body'||deepTarget(s)?.name!=='银河系中心')return;
      s.galaxyHighEnergy=!s.galaxyHighEnergy;updateCameraUI(canvas,s);window.CelestialUI?.invalidate?.();report(s);
    };
    for(const el of document.querySelectorAll('#deep-presets [data-observation]'))el.onclick=()=>{
      if(s.mode!=='body')return;
      const target=deepTarget(s);
      if(!target||!window.CelestialMedia?.get?.(target.name))return;
      const art=window.CelestialArt?.get?.(target.artKey||target.name);
      s.observationOverride=(s.observationOverride||(art?'structure':'image'))==='image'?'structure':'image';
      updateCameraUI(canvas,s);
    };
    canvas.addEventListener('wheel',e=>{if(!s.center)return;e.preventDefault();const p=at(e);
      zoomAt(s,p.x,p.y,Math.exp(clamp(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?s.h:1)*.006,-3,3)));
    },{passive:false});
    canvas.addEventListener('dblclick',()=>{
      if(s.mode==='near'){s.yaw=0;s.pitch=0;displayMatrix(s);updateCameraUI(canvas,s);return;}
      if(s.mode==='expedition'&&!solarBodyStage(s)&&s.expedition){s.expedition.camYaw=0;s.expedition.camPitch=0;updateCameraUI(canvas,s);}
    });
    canvas.addEventListener('pointerdown',e=>{
      if(!s.center)return;const p=at(e);pointers.set(e.pointerId,p);canvas.setPointerCapture(e.pointerId);
      if(pointers.size===1){start=p;moved=false;isPan=e.shiftKey||e.button===2||e.button===1;}else moved=true;
    });
    canvas.addEventListener('pointermove',e=>{
      const old=pointers.get(e.pointerId);
      if(!old){
        if(solarBodyStage(s)&&e.pointerType==='mouse'){
          canvas.classList.add('cursor-move');canvas.classList.remove('cursor-hit');
        }else if((s.mode==='solar'||s.mode==='expedition') && e.pointerType==='mouse'){
          const atCursor=at(e);
          canvas.classList.toggle('cursor-hit',s.hits.some(hit=>atCursor.x>=hit.x0&&atCursor.x<=hit.x1&&atCursor.y>=hit.y0&&atCursor.y<=hit.y1));
          canvas.classList.remove('cursor-move');
        }
        return;
      }
      const p=at(e);if(!moved&&Math.hypot(p.x-start.x,p.y-start.y)<4)return;
      moved=true;pointers.set(e.pointerId,p);const dx=p.x-old.x,dy=p.y-old.y;
      if(pointers.size>1){
        const other=Array.from(pointers.entries()).find(([k])=>k!==e.pointerId)[1];
        const a=Math.max(1,Math.hypot(old.x-other.x,old.y-other.y)),b=Math.max(1,Math.hypot(p.x-other.x,p.y-other.y));
        if(s.mode==='solar')s.solar.bearing+=Math.atan2(p.y-other.y,p.x-other.x)-Math.atan2(old.y-other.y,old.x-other.x);
        zoomAt(s,(old.x+other.x)/2,(old.y+other.y)/2,a/b);pan(s,dx/2,dy/2);
      }else if(s.mode==='solar' && (isPan||e.shiftKey)){s.solar.bearing+=dx*.009;}
      else if(solarBodyStage(s)&&!isPan&&!e.shiftKey){
        const ep=s.expedition;
        if(ep.feature){ep.bodyYaw=ep.lastBodyYaw||ep.bodyYaw;ep.bodyPitch=ep.lastBodyPitch||ep.bodyPitch;}
        ep.feature=null;ep.featureMarks=[];
        ep.bodyYaw=(ep.bodyYaw+dx*.006)%tau;
        ep.bodyPitch=clamp(ep.bodyPitch-dy*.006,-1.2,1.2);
        updateCameraUI(canvas,s);
      }
      else if(s.mode==='near'&&!isPan&&!e.shiftKey){
        // Orbit the close camera around the hull; the leg's bodies swing with it.
        s.yaw=(s.yaw+dx*.006)%tau;
        s.pitch=clamp(s.pitch-dy*.006,-1.2,1.2);
        displayMatrix(s);
      }
      else if(s.mode==='expedition'&&!isPan&&!e.shiftKey){
        const ep=s.expedition;
        ep.camYaw=(ep.camYaw+dx*.006)%tau;
        ep.camPitch=clamp(ep.camPitch-dy*.006,-1.52,1.52);
        updateCameraUI(canvas,s);
      }
      else if(!s.threeD||isPan||e.shiftKey){pan(s,dx,dy);}
      else{
        rotateDeep(s,dx,dy);displayMatrix(s);
      }
      report(s);
    });
    const end=e=>{
      if(!pointers.delete(e.pointerId)||e.type!=='pointerup'||pointers.size||moved||isPan)return;
      const p=at(e);
      if(s.mode==='body'){
        const hit=s.deepHits?.find(a=>p.x>=a.x0&&p.x<=a.x1&&p.y>=a.y0&&p.y<=a.y1);
        if(hit?.photo){window.CelestialUI?.showPhoto?.(hit.photo);return;}
        if(hit?.member){cameraCommand(canvas,'member',hit.member);return;}
        if(Number.isInteger(hit?.planetIndex)){cameraCommand(canvas,'planet',hit.planetIndex);return;}
      }
      const hits=s.hits.filter(a=>p.x>=a.x0&&p.x<=a.x1&&p.y>=a.y0&&p.y<=a.y1);
      const backHit=hits.find(a=>a.featureBack);
      if(backHit){if(window.ExpeditionMap?.clearFeature)window.ExpeditionMap.clearFeature(s.expedition);return;}
      const featureHit=hits.find(a=>a.feature);
      if(featureHit){if(window.ExpeditionMap?.selectFeature)window.ExpeditionMap.selectFeature(s.expedition,featureHit.feature.key,featureHit.feature.index);return;}
      if(!hits.length){if(s.expedition?.feature&&window.ExpeditionMap?.clearFeature)window.ExpeditionMap.clearFeature(s.expedition);return;}
      // A probe or belt can share a pixel with its planet. Prefer fleet
      // badges, then the solar badge, then real bodies, then other objects.
      const score=h=>h.id!=null?5:h.solarId!=null?4:h.solarMember?3.5:h.expeditionSolar?3:(h.indices?.length?(route[h.indices[0]]?.kind==='moon'?1.5:['planet','dwarf','asteroid','star'].includes(route[h.indices[0]]?.kind)?2:1):0);
      const hit=hits.reduce((a,b)=>score(b)>score(a)?b:a);
      if(hit.solarMember){cameraCommand(canvas,'member',hit.solarMember);}
      else if(hit.expeditionSolar){cameraCommand(canvas,'solar');}
      else if(hit.solarId!=null){window.SolarMap.select(s.solar,hit.solarId,false);updateCameraUI(canvas,s);}
      else if(hit.id!=null){if(s.fleet?.onSelect)s.fleet.onSelect(hit.id);else cameraCommand(canvas,'follow',hit.id);}
      else if(hit.indices){const i=hit.indices[0],kind=route[i]?.kind;cameraCommand(canvas,['planet','moon','dwarf','asteroid'].includes(kind)?'chart-system':'chart-body',i);}
    };
    for(const k of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(k,end);
  }
  function currentTrack(t,now){
    const a=clamp((now-t.start)/t.duration,0,1);return a>=1?t.to:shift(t.from,mul(diff(t.to,t.from),a));
  }
  function nearPosition(s,p,v,now,elapsed){
    // Physics runs at 30 Hz and a network packet may cover seven or eight ticks.
    // Interpolate on the simulation clock so packet timing cannot change tick speed.
    let t=s.tracks.get(p.id),reset=!t?.samples||t.index!==p.index;
    if(!reset){
      const last=t.samples.at(-1);
      reset=elapsed<last.time||(elapsed!==last.time&&Math.abs(elapsed-(t.epoch+(now-t.start)*.001))>1);
    }
    if(reset){
      t={samples:[{time:elapsed,v}],epoch:elapsed,start:now,index:p.index};
      s.tracks.set(p.id,t);
    }else if(elapsed>t.samples.at(-1).time)t.samples.push({time:elapsed,v});
    const time=t.epoch+(now-t.start)*.001-(s.fleet&&!s.fleet.localSimulation ? .30 : .055);
    while(t.samples.length>1&&t.samples[1].time<=time)t.samples.shift();
    const [a,b]=t.samples;
    if(!b||time<=a.time)return a.v;
    return shift(a.v,mul(diff(b.v,a.v),(time-a.time)/(b.time-a.time)));
  }
  function track(s,p,now){
    const v=physicalPosition(p)||where(p);
    const elapsed=p.simElapsed??p.elapsed;
    if(!s.threeD&&s.mode==='near'&&!s.reduced&&p.phase==='playing'&&Number.isFinite(elapsed))return nearPosition(s,p,v,now,elapsed);
    if(!s.fleet||s.fleet.localSimulation||s.reduced||p.phase!=='playing'){s.tracks.delete(p.id);return v;}
    let t=s.tracks.get(p.id);
    if(!t?.to||t.index!==p.index){t={sample:p,index:p.index,from:v,to:v,start:now,duration:1};s.tracks.set(p.id,t);}
    else if(t.sample!==p){const from=currentTrack(t,now);
      Object.assign(t,{from,to:v,sample:p,duration:clamp(now-t.start,65,350),start:now});}
    return currentTrack(t,now);
  }
  function scene(canvas,w,h,state){
    let s=scenes.get(canvas);
    if(!s){s={canvas,mode:'expedition',view:'expedition',positioned:true,solar:window.SolarMap.create(),expedition:window.ExpeditionMap?.create(),center:pt([0,0,0]),scale:1,threeD:false,free:false,base:I,matrix:I,yaw:0,pitch:0,tracks:new Map(),members:[],hits:[],camera:null,fade:null,beforeBody:null};scenes.set(canvas,s);bind(canvas,s);}if(s.expedition)s.expedition.owner=s;
    const resized=s.w!==w||s.h!==h;
    s.w=w;s.h=h;s.focal=Math.max(h*.95,180);s.ox=w*.50;s.oy=h*.47;s.near=6371/Math.min(w*.48,h*.72);
    s.fleet=state.fleet;s.reduced=state.reducedMotion;s.selfId=s.fleet?.selfId??'local';s.ownerId=s.fleet?.ownerId;
    const roster=s.fleet?.pilots;
    const pilots=Array.isArray(roster)?roster:roster?Object.values(roster):[{...state,id:'local',name:state.ship?.name||'我的飞船',rank:state.rank||1}];
    const focus=s.fleet?.focusId||s.fleet?.focus||s.selfId;
    const firstScene=s.requested===undefined;
    const focusChanged=s.requested!==focus;
    if(focusChanged){s.requested=focus;s.focusId=focus;}
    const now=performance.now(),visible=observedFleet(s,pilots,s.focusId,displayLimit(state.nearbyLimit));
    s.members=visible.map(m=>({pilot:m.pilot,distanceKm:m.distanceKm,position:track(s,m.pilot,now)}));
    const ids=new Set(s.members.map(m=>m.pilot.id));for(const k of s.tracks.keys())if(!ids.has(k))s.tracks.delete(k);
    s.target=s.members[0];s.shown=[];
    const pilot=s.target?.pilot;
    if(pilot){const leg=activeLeg(pilot);s.flightLeg=leg||null;
      if(leg){s.leg=leg.from;s.next=leg.to;
        s.progress=clamp(pilot.legTravelKm!=null?pilot.legTravelKm/leg.distanceKm:pilot.progress||0,0,1);}
      else{s.leg=s.next=null;s.progress=0;}}
    if(s.mode==='near'&&s.free&&s.previousPilot===s.target?.pilot.id&&s.previousPosition&&s.target){
      s.center=shift(s.center,diff(s.target.position,s.previousPosition));
    }
    s.previousPilot=s.target?.pilot.id;s.previousPosition=s.target?.position;
    // Only a controlled-ship change while already following a leg re-frames to the new
    // leg. Overview views stay put, and the first load opens on the solar-system chart.
    if(focusChanged&&!firstScene&&s.view==='leg'&&s.mode!=='expedition'&&!s.camera)startCameraTween(s,'leg');
    else if(s.mode==='leg'||s.mode==='near')legPose(s);
    else if(s.mode==='map'){
      // Open on the top-down ecliptic overview so every planet is in frame; the other
      // presets are static fits, re-fit when the viewport changes.
      if(!s.positioned){s.positioned=true;fit(s,model.points);}
      else if(s.view==='near'&&!s.free&&s.target){s.center=s.target.position;s.scale=nearScale(s.flightLeg||activeLeg(s.target.pilot),s);}
      else if(resized&&(s.isFit||s.view==='system'||s.view==='fit'))fit(s,s.view==='system'?solarPoints():model.points);
    }
    applyCameraTween(s);
    displayMatrix(s);s.hits=[];return s;
  }
  function line(c,a,b,color,width=1,dash=[]){
    c.save();c.lineWidth=width;c.strokeStyle=color;c.setLineDash(dash);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();c.restore();
  }
  function label(c,text,x,y,color='#d5e1e7',font='12px system-ui'){
    c.font=font;c.textBaseline='middle';c.textAlign='left';c.lineWidth=3.1;c.strokeStyle='#07111de8';
    c.strokeText(text,x,y);c.fillStyle=color;c.fillText(text,x,y);
  }
  function group(items,limit){
    const groups=[];
    for(const item of items){let g=groups.find(a=>Math.hypot(a[0].x-item.x,a[0].y-item.y)<limit);
      if(!g){g=[];groups.push(g);}g.push(item);}
    return groups;
  }
  function routeLines(c,s){
    if(!s.threeD && s.mode==='near')return;
    const segments=s.mode==='leg'||s.mode==='near'?[s.flightLeg]:s.mode==='body'?[]:model.legs;
    for(const leg of segments){
      const i=leg.from;
      let a=camPoint(s,model.points[i]),b=camPoint(s,model.points[leg.to]);const near=s.focal*.98;
      if(s.threeD && a[2]>=near&&b[2]>=near)continue;
      if(s.threeD && a[2]>=near)a=add(b,mul(sub(a,b),(near-b[2])/(a[2]-b[2])));
      if(s.threeD && b[2]>=near)b=add(a,mul(sub(b,a),(near-a[2])/(b[2]-a[2])));
      const l=project(s,a),r=project(s,b);
      if(Math.max(...[l.x,l.y,r.x,r.y].map(Math.abs))>1e8)continue;
      line(c,l,r,i===s.leg?'#ffc18cb3':'#8fbccd7a',i===s.leg?1.25:1,[3,5]);
    }
  }
  function setPiece(s,i,p,r){
    // A globe's pose lives in the world frame. Orbiting and inspecting expose its far side.
    const basis=product(s.matrix,product(turn(.26+i*.83,-.25,.15),[[1,0,0],[0,-1,0],[0,0,1]]));
    return {id:route[i].artId,p,r,m:basis,color:route[i].color,kind:route[i].kind,shape:route[i].shape};
  }
  function stageBodies(s){
    const objects=[],labels=[];
    if(s.mode==='body'){
      const p=camPoint(s,model.points[s.body]),o=setPiece(s,s.body,p,s.bodySize/s.scale);
      objects.push(o);const q=project(s,p);labels.push({i:s.body,x:q.x,y:q.y+Math.min(o.r*q.f,s.h*.34)+24,r:0,inspect:true});
      return {objects,labels};
    }
    if(s.mode==='leg'){
      const leg=s.flightLeg,basis=legBasis(leg),reach=Math.min(s.w*.26,s.h*.35),f=s.progress;
      for(const end of [0,1]){
        const i=end?s.next:s.leg,pin=camPoint(s,model.points[i]),side=end?1:-1;
        let r=end?reach*(.27+.39*f):reach*(1-.56*f);
        if(route[i].artId===1)r*=.80;if(route[i].artId===10)r*=.74;
        // Use enlarged globe markers that touch the real rendezvous coordinate at their limb.
        const separation=r*1.10+clamp(s.w*.065,29,86);
        const localOffset=mv(transpose(basis),[side*separation*.91,-side*separation*.36,-r*.76]);
        const p=add(pin,mv(s.matrix,localOffset));
        const item=setPiece(s,i,p,r);objects.push(item);
        const q=project(s,p),at=project(s,pin);
        labels.push({i,x:q.x,y:q.y,r:r*q.f,pin:at,end,front:q.front});
      }
      return {objects,labels};
    }
    if(s.mode==='near'){
      // A close spacecraft inspection uses a kilometre-scale physical camera rig.
      // At this scale the actual orbital clearance exceeds the camera's orbit.
      for(const i of [s.leg,s.next]){
        const id=route[i].artId,r=route[i].radiusKm||(id===sunArt?695700:radii[id]);if(!r)continue;
        const clearance=id===0?400:id===1?100:Math.max(12,r*.04);
        const center=shift(model.points[i],mul(unit([-.78,.63,-.09]),r+clearance));
        const v=camPoint(s,center),distance=Math.hypot(v[0],v[1],s.focal-v[2]);
        if(distance>(r/s.scale)*300 || v[2]-r/s.scale>s.focal)continue;
        objects.push(setPiece(s,i,v,r/s.scale));
      }
      return {objects,labels};
    }
    // One continuous chart. Every body is drawn at its true relative radius: the
    // largest planet is anchored to the zoom-derived size and the rest follow real
    // ratios, so Jupiter dwarfs Mercury and Earth dwarfs the Moon at any zoom.
    const fit=legFitScale(s),grow=clamp(Math.pow(fit/s.scale,.32),.3,140),base=s.w<500?70:110;
    const anchor=base*grow,jupiter=69911;
    const physical=i=>{const b=route[i];return b?.radiusKm||(b?.artId===sunArt?695700:radii[b?.artId]||1200);};
    const distant=i=>{
      const b=route[i];
      if(!b||b.artId===sunArt)return false;
      return ['star','nebula','cluster','galaxy','quasar','blackhole','probe','region'].includes(b.kind);
    };
    const stations=model.points.map((p,i)=>({i,p:camPoint(s,p),...project(s,camPoint(s,p))})).filter(p=>onScreen(s,p,30));
    for(const cluster of group(stations,22)){
      const a=cluster[0];
      // Solar bodies keep true relative radii. Deep-sky objects use their catalog
      // display size so a galaxy, a nebula and a probe all stay legible on one chart.
      const r=distant(a.i)
        ? clamp((route[a.i].display||8)*clamp(Math.pow(fit/s.scale,.20),.35,8),1.4,Math.max(s.w,s.h)*.7)
        : clamp(anchor*Math.min(physical(a.i),2*jupiter)/jupiter,s.w<500?.6:.9,Math.max(s.w,s.h)*1.2);
      objects.push(setPiece(s,a.i,a.p,r/a.f));
      labels.push({...a,r,cluster:cluster.map(p=>p.i)});
    }
    return {objects,labels};
  }
  function labelBodies(c,s,labels){
    const occupied=[];
    for(const l of labels){
      if(l.front===false)continue;
      const active=s.mode==='leg';
      let title=route[l.i].name;
      if(l.cluster?.length>1)title+='等 '+l.cluster.length+' 站 ⊕';
      const font=active||l.inspect?'600 '+(s.w<500?13:16)+'px system-ui':'11px system-ui';
      c.font=font;const tw=c.measureText(title).width;
      let x=clamp(l.x-tw/2,13,s.w-tw-13);
      let y=active?l.y+(l.end?1:-1)*(l.r+.025*s.h)+2:l.inspect?l.y:l.y-l.r-10;
      if(active)y=clamp(y,Math.min(130,s.h*.22),s.h-(s.h>550?139:76));
      if(!active)y=clamp(y,98,s.h-24);
      for(let k=0;k<3&&occupied.some(a=>x<a.x+a.w+6&&x+tw>a.x&&Math.abs(a.y-y)<19);k++)y+=18;
      occupied.push({x,y,w:tw});
      label(c,title,x,y,active?'#e9edf0':'#bacbd5',font);
      if(active){
        const text=(l.end?'目的地':'出发地')+'  /  '+route[l.i].en.toUpperCase();
        const font2=(s.w<500?'9':'10')+'px ui-monospace,monospace';
        c.font=font2;const ww=c.measureText(text).width;
        label(c,text,clamp(x,10,s.w-ww-10),y+16,l.end?'#f5be8e':'#a5bdca',font2);
      }
      const ids=l.cluster||[l.i];
      s.hits.push({x0:x-6,x1:x+tw+6,y0:y-13,y1:y+(active?24:11),indices:ids});
      if(l.r>0){const rr=Math.min(l.r*.7,65);s.hits.push({x0:l.x-rr,x1:l.x+rr,y0:l.y-rr,y1:l.y+rr,indices:ids});}
    }
  }
  function primaryContact(s){
    if(!s.target)return null;
    const p=camPoint(s,s.target.position),m={...s.target,p,...project(s,p)};
    return onScreen(s,m,8)?m:null;
  }
  function shipEntity(s,m,displaySize){
    const p=m.pilot,leg=activeLeg(p),basis=legBasis(leg);
    const size=displaySize??(s.mode==='leg'?clamp(s.w*.115,49,143):s.mode==='near'?clamp(s.w*.39,125,380)*.002/s.scale*m.f:s.mode==='body'?24:20);
    const reverse=p.drivePhase==='brake'?-1:1;
    const orient=product(transpose(basis),product([[reverse,0,0],[0,-1,0],[0,0,reverse]],turn(0,-.31,.05)));
    m.size=size;
    const ship=p.artUrl&&p.artUrl!==p.ship?.artUrl?{...p.ship,artUrl:p.artUrl}:p.ship||window.Hangar.defaultShip();
    return {ship,p:m.p,r:size*.50/m.f,m:product(s.matrix,orient),color:'#fff',alpha:p.online===false?.55:1};
  }
  function speedText(speed){
    const v=Math.max(0,Number(speed)||0);
    return v<1?Math.round(v*1000)+' m/s':v.toLocaleString('zh-CN',{maximumSignificantDigits:3})+' km/s';
  }
  function pilotProfile(s,p){return s.fleet?.profiles?.[p.ownerId]||s.fleet?.profile||null;}
  function pilotFleetName(s,p){
    const profile=pilotProfile(s,p);
    return profile?.fleetName||(profile?.username?profile.username+'舰队':p.name||p.ship?.name||'飞船');
  }
  function pilotUsername(s,p){return pilotProfile(s,p)?.username||'未设置用户名';}
  function callSign(s,p){
    const name=Array.from(pilotFleetName(s,p)).slice(0,s.w<510?5:8).join('');
    const owner=s.ownerId!=null&&p.ownerId===s.ownerId;
    const prefix=p.id===s.selfId?'我·':owner?'我的·':'';
    return (p.id===s.focusId&&p.id!==s.selfId?'◎ ':'')+prefix+name+'  #'+(p.rank||'—');
  }
  function contactBounds(s){
    return {left:6,right:s.w-6,top:Math.min(s.h*.20,s.w<510?145:109),bottom:s.h-Math.min(s.h*.20,s.w<510?132:115)};
  }
  function badgePosition(pin,w,h,blocks,area,prev){
    let best,score=Infinity;
    function test(x,y){
      x=clamp(x,area.left,Math.max(area.left,area.right-w));y=clamp(y,area.top,Math.max(area.top,area.bottom-h));
      const dx=pin.x-clamp(pin.x,x,x+w),dy=pin.y-clamp(pin.y,y,y+h);
      let cost=Math.hypot(dx,dy);
      for(const b of blocks){
        const iw=Math.min(x+w,b.x+b.w+2)-Math.max(x,b.x-2),ih=Math.min(y+h,b.y+b.h+2)-Math.max(y,b.y-2);
        if(iw>0&&ih>0)cost+=iw*ih*(b.hard?500:2)+20;
      }
      // Hysteresis. Candidates around a pin are often near-tied, so a ship drifting by a pixel
      // would flip the label between two slots every few frames. Moving costs extra, which
      // keeps a label still until a genuinely better slot exists.
      if(prev)cost+=Math.hypot(x-prev.x,y-prev.y)*.35;
      if(cost<score){best={x,y,w,h,hard:true};score=cost;}
    }
    for(const gap of [8,34,66,110]){
      for(const [dx,dy] of [[1,-1],[-1,-1],[1,1],[-1,1],[1,0],[-1,0],[0,-1],[0,1]]){
        test(pin.x+dx*gap+(dx<0?-w:dx===0?-w/2:0),pin.y+dy*gap+(dy<0?-h:dy===0?-h/2:0));
      }
      if(score<90)break;
    }
    // At a crowded rendezvous, search a few display rows for readable labels.
    if(score>=1000){
      for(let y=area.top;y<=area.bottom-h;y+=h+4)
        for(let x=area.left;x<=area.right-w+1;x+=Math.max(24,w/2))test(x,y);
    }
    return best;
  }
  function planBadges(c,s,items,blocks=[]){
    const area=contactBounds(s),cards=[],glyph=s.w<510?27:35;
    const previous=s.badgeBoxes||new Map(),next=new Map();
    const titleFont='600 11px system-ui',dataFont='10px ui-monospace,monospace';
    for(const item of items){
      if(item.lensExcluded)continue;
      const {member}=item,p=member.pilot;
      let pin=item.pin,arrow='';
      const offscreen=!!(item.deep||!pin.front||pin.x<area.left||pin.x>area.right||pin.y<area.top||pin.y>area.bottom);
      if(offscreen){
        const cx=s.w*.5,cy=(area.top+area.bottom)/2,dx=pin.x-cx,dy=pin.y-cy;
        arrow=['→','↘','↓','↙','←','↖','↑','↗'][(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8]+' ';
        const scale=Math.min((area.right-cx)/Math.max(.01,Math.abs(dx)),(area.bottom-cy)/Math.max(.01,Math.abs(dy)),1);
        pin={x:clamp(cx+dx*scale,area.left,area.right),y:clamp(cy+dy*scale,area.top,area.bottom)};
      }
      const distance=member.distanceKm||0,title=callSign(s,p);
      const range=distance<.001?'同位':nearLength(distance);
      const status=p.online===false?' · 离线':'';
      const metrics=window.OrbitRules.flightLabels(p),flight=window.OrbitRules.flightMetrics(p);
      const detail=pilotUsername(s,p);
      const speedLine=metrics.speed+status+(item.deep?' · 深空':p.id===s.focusId?'':' · '+arrow+range);
      const distanceLine='已航行 '+metrics.distance,timeLine='用时 '+metrics.duration;
      c.font=titleFont;let textWidth=c.measureText(title).width;c.font=dataFont;for(const text of [detail,speedLine,distanceLine,timeLine])textWidth=Math.max(textWidth,c.measureText(text).width);
      const box=badgePosition(pin,Math.ceil(textWidth)+glyph+14,70,blocks,area,previous.get(p.id));
      next.set(p.id,box);
      const card={...item,pin,offscreen,box,glyph,title,detail,speedLine,distanceLine,timeLine,flight,titleFont,dataFont,cx:box.x+glyph*.5+3,cy:box.y+box.h*.5};
      cards.push(card);blocks.push(box);
      s.shown.push({id:p.id,x:item.pin.x,y:item.pin.y,viewX:card.cx,viewY:card.cy,box,distanceKm:distance,speed:p.speed||0,rank:p.rank,flightDistanceKm:flight.distanceKm,flightElapsedSeconds:flight.elapsedSeconds,offscreen,count:1});
    }
    s.badgeBoxes=next;
    return cards;
  }
  function drawBadges(c,s,cards,meshIcons=false){
    for(const {member,pin,box,deep} of cards){
      const mine=member.pilot.id===s.selfId;
      const end={x:clamp(pin.x,box.x,box.x+box.w),y:clamp(pin.y,box.y,box.y+box.h)};
      if(!deep){
        line(c,pin,end,mine?'#edbb86a8':'#92bec8a8',.85);
        disk(c,pin.x,pin.y,1.9,mine?'#ffbf83':'#aad7df');
      }
    }
    for(const card of cards){
      const {box,glyph,member,title,detail,speedLine,distanceLine,timeLine,cx,cy}=card,p=member.pilot;
      const mine=p.id===s.selfId,owned=mine||(s.ownerId!=null&&p.ownerId===s.ownerId);
      const color=mine?'#ffbc81':owned?'#c9b9ef':'#b0dfe4',left=meshIcons?box.x+glyph+3:box.x;
      c.save();c.fillStyle='#091420ef';c.strokeStyle=mine?'#a277528c':owned?'#9383ab8a':'#648c988c';c.lineWidth=.8;
      c.beginPath();c.roundRect(left,box.y,box.x+box.w-left,box.h,4);c.fill();c.stroke();
      if(!meshIcons){
        const ship=p.artUrl&&p.ship?.artUrl!==p.artUrl?{...p.ship,artUrl:p.artUrl}:p.ship||window.Hangar.defaultShip();
        window.Hangar.draw(c,ship,cx,cy,glyph*.88,card.angle??-.19);
      }
      label(c,title,box.x+glyph+7,box.y+9,color,card.titleFont);
      label(c,detail,box.x+glyph+7,box.y+22,'#b8c9d0',card.dataFont);
      label(c,speedLine,box.x+glyph+7,box.y+35,'#b8c9d0',card.dataFont);
      label(c,distanceLine,box.x+glyph+7,box.y+48,'#b8c9d0',card.dataFont);
      label(c,timeLine,box.x+glyph+7,box.y+61,'#b8c9d0',card.dataFont);
      c.restore();s.hits.push({id:p.id,x0:box.x,x1:box.x+box.w,y0:box.y,y1:box.y+box.h});
    }
  }
  function otherCards(c,s,lead){
    const blocks=lead?[{x:lead.x-lead.size*.56,y:lead.y-lead.size*.35,w:lead.size*1.12,h:lead.size*.79+27,hard:true}]:[];
    const items=s.members.filter(m=>m.pilot.id!==lead?.pilot.id).map(member=>{
      const p=camPoint(s,member.position),pin=project(s,p);
      const dir=mv(s.matrix,activeLeg(member.pilot).unit);
      return {member,pin,angle:Math.atan2(dir[1],dir[0])};
    });
    return planBadges(c,s,items,blocks);
  }
  function shipTag(c,s,m){
    if(!m)return;
    const pilot=m.pilot,mine=pilot.id===s.selfId;
    const text=callSign(s,pilot)+(pilot.online===false?' · 离线':''),metrics=window.OrbitRules.flightLabels(pilot),flight=window.OrbitRules.flightMetrics(pilot);
    const lines=['航速 '+metrics.speed,'已航行 '+metrics.distance,'用时 '+metrics.duration];
    const username=pilotUsername(s,pilot);
    c.font='600 11px system-ui';let textWidth=c.measureText(text).width;c.font='10px system-ui';textWidth=Math.max(textWidth,c.measureText(username).width);c.font='10px ui-monospace,monospace';for(const value of lines)textWidth=Math.max(textWidth,c.measureText(value).width);
    const width=textWidth+16,x=clamp(m.x-width/2,3,s.w-width-3),y=clamp(m.y+m.size*.41+11,20,s.h-71);
    c.fillStyle=mine?'#281c15ee':'#0b1924ed';c.fillRect(x,y-9,width,70);
    c.fillStyle=mine?'#ffb781':'#cce2ed';c.fillRect(x,y-9,2,70);label(c,text,x+8,y,c.fillStyle,'600 11px system-ui');
    label(c,username,x+8,y+13,'#b8c9d0','10px system-ui');
    lines.forEach((value,i)=>label(c,value,x+8,y+26+13*i,'#b8c9d0','10px ui-monospace,monospace'));
    s.hits.push({x0:x,x1:x+width,y0:y-9,y1:y+61,id:pilot.id},
      {x0:m.x-m.size*.5,x1:m.x+m.size*.5,y0:m.y-m.size*.30,y1:m.y+m.size*.30,id:pilot.id});
    s.shown.unshift({id:pilot.id,x:m.x,y:m.y,viewX:m.x,viewY:m.y,speed:pilot.speed||0,rank:pilot.rank,distanceKm:m.distanceKm||0,flightDistanceKm:flight.distanceKm,flightElapsedSeconds:flight.elapsedSeconds,offscreen:false,count:1});
  }
  function scaleBar(c,s){
    const desired=s.scale*(s.w<500?65:95),u=desired>=ly*.05?ly:desired>=au*.09?au:1;
    const power=10**Math.floor(Math.log10(desired/u)),f=desired/(u*power);
    const ruler=!s.threeD?s.ruler:null;
    const nice=ruler?.step??(f>=5?5:f>=2?2:1)*power*u,x=clamp(s.w*.027,15,46),y=s.w<500?81:87;
    const right=x+nice/s.scale;
    label(c,ruler?nearLength(nice):formatLength(nice),x,y-9,'#d9e9ef','10px monospace');line(c,{x,y},{x:right,y},'#b2c8d2');line(c,{x,y:y-3},{x,y:y+1},'#b2c8d2');
    if(ruler)line(c,{x:right,y:y-3},{x:right,y:y+1},'#b2c8d2');
    label(c,ruler?'航迹刻度 · 每大格':s.threeD?'焦平面尺度 · 天体与飞船图示放大':'投影比例尺 · 图标放大',x,y+12,'#9eafba','10px system-ui');
  }
  // The near camera is inside the leg, so the two rendezvous bodies keep their real
  // size and position. As the ship advances they slide past instead of staying pinned
  // to the frame, which is what makes the close-up read as a viewpoint change.
  function nearLandmarks(c,s,t){
    const leg=s.flightLeg;
    if(!leg)return;
    for(const i of [s.leg,s.next]){
      if(!Number.isInteger(i)||!route[i])continue;
      const b=route[i],radiusKm=b.radiusKm||(b.artId===sunArt?695700:radii[b.artId]);
      if(!radiusKm)continue;
      const world=model.points[i],at=project(s,camPoint(s,world));
      const r=radiusKm/s.scale,rr=Math.min(r,Math.max(s.w,s.h)*1.8);
      if(!Number.isFinite(rr)||rr<.6)continue;
      if(at.x+rr<0||at.x-rr>s.w||at.y+rr<0||at.y-rr>s.h)continue;
      body(c,b.artId,at.x,at.y,rr,t,true);
      if(at.x>-40&&at.x<s.w+40&&at.y>-40&&at.y<s.h+40){
        const distance=Math.hypot(...diff(world,s.target?.position||s.center));
        const text=b.name+' · '+nearLength(distance);
        c.font='600 12px system-ui';
        const tw=c.measureText(text).width;
        const lx=clamp(at.x-tw/2,12,s.w-tw-12),ly=clamp(at.y-rr-18,104,s.h-30);
        label(c,text,lx,ly,'#ffd39b','600 12px system-ui');
      }
    }
    if(Number.isInteger(s.next)){
      const at=project(s,camPoint(s,model.points[s.next]));
      const off=s.target?.pilot?nearLeadOffset(s,s.target.pilot,t):{x:0,y:0};
      if(Number.isFinite(at.x)&&Number.isFinite(at.y))line(c,{x:s.ox+off.x,y:s.oy+off.y},at,'#ffc18c55',1,[3,6]);
    }
  }
  function filmLandmarks(c,s,t){
    if(s.mode==='near'){nearLandmarks(c,s,t);return;}
    if(s.mode==='map'){
      const layer=stageBodies(s);
      for(const o of layer.objects){const q=project(s,o.p);body(c,o.id,q.x,q.y,o.r*q.f,t);}
      labelBodies(c,s,layer.labels);return;
    }
    const zoom=clamp(s.legScale/s.scale,.05,7),w=s.w,h=s.h,p=s.progress;
    for(const end of [0,1]){
      const i=end?s.next:s.leg,art=route[i].artId,at=project(s,camPoint(s,model.points[i]));
      const kind=route[i]?.kind;
      const region=!!kind&&!['planet','moon','dwarf','asteroid','probe'].includes(kind);
      let r,x,y;
      if(end===0){
        const horizon=art===0?Math.min(w*(w<h?.88:.51),h*.83):
          region?Math.min(w*.32,h*.38):Math.min(w*.46,h*.61);
        r=horizon*(1-.66*p)*zoom;
        x=at.x-r*(region?.68:.83);y=at.y+r*(region?.19:.666);
      }else{
        r=Math.min(w*(region?.16:.108),h*(region?.18:.104))*(1+1.29*p)*zoom;
        x=at.x+r*(.12+.52*p);y=at.y-r*(.13+.42*p);
      }
      if(!onScreen(s,{x,y,front:true},r*1.13))continue;
      if(region)glow(c,x,y,r*1.15,route[i].color,.14);
      body(c,art,x,y,r,t);
      // The horizon already identifies Earth's launch orbit in the HUD. A small
      // callout names the far target without drawing over the ship or the controls.
      const lower=y+r*(region?.64:1);
      const top=y-r*(region?.62:1);
      if(end===0 && art===0 && r>w*.23){
        s.hits.push({x0:Math.max(0,x-r*.55),x1:Math.min(w,x+r*.55),y0:Math.max(92,y-r*.55),y1:Math.min(h-97,y+r*.4),indices:[i]});
        continue;
      }
      const title=route[i].name,cFont=(w<500?'600 12px':'600 14px')+' system-ui';
      c.font=cFont;const textW=c.measureText(title).width;
      const lx=clamp(x-textW/2,12,w-textW-12),ly=clamp(end?lower+15:top-13,Math.min(119,h*.29),h-(h>550?125:67));
      label(c,title,lx,ly,end?'#ead8c2':'#c3d6e4',cFont);
      const hit=Math.max(12,Math.min(r*.65,65));
      s.hits.push({x0:x-hit,x1:x+hit,y0:y-hit,y1:y+hit,indices:[i]},{x0:lx-6,x1:lx+textW+6,y0:ly-10,y1:ly+10,indices:[i]});
    }
  }
  function recordWake(s){
    const m=s.target;if(!m)return;
    const p=m.pilot,elapsed=p.simElapsed??p.elapsed;
    if(!Number.isFinite(elapsed)||!Number.isFinite(p.legTravelKm))return;
    if(!s.wake||s.wake.id!==p.id||s.wake.i!==p.index||elapsed<s.wake.last){
      s.wake={id:p.id,i:p.index,last:-1,points:[]};
    }
    const bag=s.wake;
    if(p.phase==='playing' && (bag.last<0||elapsed-bag.last>=1)){
      bag.points.push({t:elapsed,position:where(p)});
      bag.last=elapsed;
      bag.points=bag.points.filter(v=>elapsed-v.t<=12);
    }
  }
  function trackMarks(c,s){
    const wake=s.wake,p=s.target?.pilot;
    if(!wake || !p || p.phase!=='playing' || s.scale>legFitScale(s)*4)return;
    const now=p.simElapsed??p.elapsed,ship=project(s,camPoint(s,s.target.position));
    let closest=ship;
    for(let j=wake.points.length-1;j>=0;j--){
      const point=wake.points[j],age=now-point.t;
      if(age>.15 && age<=12){
        const at=project(s,camPoint(s,point.position));
        // Sub-pixel travel stays sub-pixel, even at an intergalactic scale.
        if(!onScreen(s,at,2)||Math.hypot(at.x-closest.x,at.y-closest.y)<7)continue;
        disk(c,at.x,at.y,1.5,rgba('#a6d7df',Math.max(.2,.78-age*.042)));
        closest=at;
      }
    }
  }
  function localRuler(c,s){
    const p=s.target?.pilot,leg=s.flightLeg;if(!p||!leg)return;
    // The major marks share the physical interval shown in the scale bar.
    const view=mv(s.matrix,leg.unit),angle=Math.atan2(view[1],view[0]),projected=Math.hypot(view[0],view[1]);
    if(projected<.01)return;
    const targetDistance=s.scale*84/projected,power=10**Math.floor(Math.log10(targetDistance)),ratio=targetDistance/power;
    const step=(ratio<1.42?1:ratio<3.16?2:ratio<7.07?5:10)*power;
    const spacing=step*projected/s.scale,at=project(s,camPoint(s,s.target.position));
    if(s.mode==='near'){const off=nearLeadOffset(s,p,0);at.x+=off.x;at.y+=off.y;}
    // Take the small offset from the position being drawn, then add its phase
    // to the latest measured anchor. This keeps the rail in sync between packets.
    const sampled=clamp(p.legTravelKm??(p.progress||0)*leg.distanceKm,0,leg.distanceKm);
    const sampledPhase=p.index>s.leg?leg.distanceKm%step:
      sampled>leg.distanceKm/2?leg.distanceKm%step-(p.remainingKm??leg.distanceKm-sampled)%step:sampled%step;
    const correction=dot(diff(s.target.position,where(p)),leg.unit);
    const phase=((sampledPhase+correction)%step+step)%step;
    s.ruler={step};
    c.save();c.translate(at.x,at.y);c.rotate(angle);
    const length=Math.hypot(s.w,s.h),origin=-phase*projected/s.scale;
    const offset=clamp(Math.min(s.w*.39,380)*.34,34,112);
    c.translate(0,offset);c.strokeStyle='#83b7c051';c.lineWidth=.9;c.beginPath();c.moveTo(-length,0);c.lineTo(length,0);c.stroke();
    c.strokeStyle='#a6d9e19c';c.beginPath();
    for(let x=origin-Math.ceil(length/spacing)*spacing;x<=length;x+=spacing){
      c.moveTo(x,-5);c.lineTo(x,5);c.moveTo(x+spacing*.5,-2);c.lineTo(x+spacing*.5,2);
    }
    c.stroke();c.restore();
  }
  // Screen-space lead used by both the near hull and its route line, so the ship
  // and the line to its destination never separate while the camera bobs.
  function nearLeadOffset(s,pilot,t){
    const leg=activeLeg(pilot);
    const dir=leg?mv(s.matrix,leg.unit):[1,0,0];
    const len=Math.hypot(dir[0],dir[1])||1,ux=dir[0]/len,uy=dir[1]/len;
    const speed=Number(pilot?.speed)||0,cruise=Math.max(.1,pilot?.cruiseSpeedKmS||2);
    const speedF=clamp(speed/cruise,0,1.2),reach=Math.min(s.w,s.h);
    const lead=reach*(.010+.026*speedF)+reach*.14*clamp((s.progress||0)-.5,-.5,.5);
    const bob=Math.sin(t*1.7+((pilot?.id?.length||0)%11))*(1+1.8*speedF);
    return {x:ux*lead,y:uy*lead+bob};
  }
  function flightSprite(c,s,m,t){
    const pilot=m.pilot,leg=activeLeg(pilot);
    const dir=leg?mv(s.matrix,leg.unit):[1,0,0];
    const speed=Number(pilot.speed)||0,cruise=Math.max(.1,pilot.cruiseSpeedKmS||2);
    const speedF=clamp(speed/cruise,0,1.2);
    const zoomF=s.mode==='near'?clamp(s.nearZoom||1,.4,2.2):1;
    const nearFit=s.mode==='near'?(()=>{const r=nearReference(s);return clamp((2.2*r.radius)/r.reference,.35,1);})():1;
    let angle=Math.atan2(dir[1],dir[0])+(leg&&pilot.drivePhase==='brake'?Math.PI:0);
    if(s.mode==='near')angle+=Math.sin(t*.9+(pilot.id?.length||0))* .025*speedF;
    const base=s.mode==='near'?clamp(Math.min(s.w,s.h)*.09,42,105)*zoomF*nearFit:s.mode==='map'?clamp(200*Math.pow(legFitScale(s)/s.scale,.28),18,Math.min(s.w,s.h)*.92):clamp(s.w*.136,57,153)*clamp((s.legScale/s.scale)**.30,.6,2.1);
    m.size=Math.min(base,Math.max(s.w,s.h)*1.8);
    // The near camera leads a fast ship and lets it bob against the bodies, so
    // the hull is not a pinned decal while the world moves underneath it.
    if(s.mode==='near'){
      const off=nearLeadOffset(s,pilot,t);
      m.x+=off.x;m.y+=off.y;
    }
    const ship=pilot.artUrl&&pilot.ship?.artUrl!==pilot.artUrl?{...pilot.ship,artUrl:pilot.artUrl}:pilot.ship||window.Hangar.defaultShip();
    c.save();if(pilot.online===false)c.globalAlpha=.54;
    if(pilot.phase==='playing' && pilot.speed>0 && ['thrust','brake'].includes(pilot.drivePhase)){
      const relative=clamp((pilot.speed||0)/Math.max(.1,pilot.cruiseSpeedKmS||2),0,1.2);
      const power=.42+.68*Math.sqrt(relative);
      jet(c,m.x,m.y,m.size,angle,t,clamp(pilot.boost||0,0,1),power);
    }else if(pilot.phase==='ready' && s.mode!=='map'){
      c.save();c.translate(m.x,m.y);c.rotate(angle);
      glow(c,-m.size*.43,0,m.size*.064,'#ffb767',.6);c.restore();
    }
    window.Hangar.draw(c,ship,m.x,m.y,m.size,angle);
    if((pilot.id===s.selfId||pilot.id===s.focusId)&&s.mode!=='map'){
      c.strokeStyle=pilot.id===s.selfId?'#ffad7173':'#a9d9e17d';c.lineWidth=.7;c.setLineDash([2.5,4]);
      c.strokeRect(m.x-m.size*.56,m.y-m.size*.32,m.size*1.12,m.size*.64);
    }
    c.restore();
  }
  function film(c,s,t){
    s.backend='Canvas 2.5D';
    // Leave the distant sky at rest as the near camera follows the ship.
    const anchor=s.mode==='near'&&s.target?diff(s.center,s.target.position):null;
    const same=s.filmMode===s.mode&&s.filmFocus===s.focusId;
    const change=!same?[0,0,0]:anchor&&s.filmAnchor?sub(anchor,s.filmAnchor):s.filmCenter?diff(s.center,s.filmCenter):[0,0,0];
    const delta=mv(s.matrix,change);
    s.skyPanX=(s.skyPanX||0)-clamp(delta[0]/s.scale,-s.w,s.w)*.055;
    s.skyPanY=(s.skyPanY||0)-clamp(delta[1]/s.scale,-s.h,s.h)*.055;
    s.filmMode=s.mode;s.filmFocus=s.focusId;s.filmAnchor=anchor;s.filmCenter=s.center;
    const pilot=s.target?.pilot;
    if(pilot){
      const dir=mv(s.matrix,activeLeg(pilot).unit),n=Math.hypot(dir[0],dir[1])||1;
      updateDrift(s,t,dir[0]/n,dir[1]/n,pilot.phase==='playing'&&!s.reduced);
    }else updateDrift(s,t,1,0,false);
    field(c,s.w,s.h,t,s.skyPanX,s.skyPanY,s.drift);
    routeLines(c,s);filmLandmarks(c,s,t);
    const fit=legFitScale(s);
    s.ruler=null;
    if(s.scale<fit*1.5)localRuler(c,s);
    recordWake(s);trackMarks(c,s);
    const lead=primaryContact(s);
    if(lead)flightSprite(c,s,lead,t);
    shipTag(c,s,lead);
    const cards=otherCards(c,s,lead),badge=clamp((Math.log10(Math.max(1e-30,s.scale))-Math.log10(Math.max(1e-30,fit)))/1.3,0,1);
    if(cards.length&&badge>.02){c.save();c.globalAlpha=badge;drawBadges(c,s,cards);c.restore();}
    scaleBar(c,s);
  }
  function updateCameraUI(canvas,s) {
    if(canvas.id!=='space')return;
    const mode=s.threeD && s.mode!=='body'?s.mode+'3d':s.mode;
    const selected=s.solar.selected, show=s.solar.showRoute;
    const key=mode+'/'+selected+'/'+show+'/'+(s.view||'')+'/'+(s.expedition?.stage||'')+'/'+(s.expedition?.lens||'')+'/'+(s.expedition?.bodyPitch?.toFixed(2)||'')+'/'+(mode==='body'?Math.round((s.pitch||0)*10):'')+'/'+(deepTarget(s)?.name||'')+'/'+(s.deepSelection??'')+'/'+(s.observationOverride||'')+'/'+(window.CelestialMedia?.info?.().revision||0)+'/'+(window.CelestialArt?.revision?.()||0)+'/'+(window.CelestialVolume?.revision?.()||0)+'/'+(s.galaxyLens?1:0)+'/'+(s.galaxyHighEnergy?1:0);
    if(key===s.uiKey)return;
    s.uiKey=key;
    const solar=mode==='solar',expedition=mode==='expedition';
    canvas.classList.toggle('cursor-move', s.mode==='near'||!!solarBodyStage(s));
    if(!solar&&!expedition)canvas.classList.remove('cursor-hit');
    canvas.setAttribute('aria-label',solar?'太阳系日心星图。拖动平移，滚轮缩放，按住 Shift 拖动可旋转。也可在天体列表中定位。':s.mode==='near'?'飞船近景。镜头位于飞船处，拖动可 3D 环绕；周围天体按真实位置与尺寸随航行移动，滚轮缩放。':expedition?'远征航图。真实方向与压缩距离；拖动旋转，Shift 拖动平移，双击回到俯视，滚轮缩放；点击天体查看档案。':'航行星图。拖动观察，滚轮或双指捏合缩放。');
    const lensBar=document.getElementById('chart-lenses');
    if(lensBar){
      if(!lensBar.dataset.wired){
        lensBar.dataset.wired='1';
        lensBar.onclick=e=>{
          const btn=e.target.closest('[data-scale]');
          if(!btn)return;
          const scale=btn.dataset.scale;
          if(scale==='galaxy'){cameraCommand(canvas,'galaxy');return;}
          if(scale==='ship'){cameraCommand(canvas,'follow',s.fleet?.focusId||s.selfId);return;}
          if(scale==='leg'){cameraCommand(canvas,'leg');return;}
          if(s.mode!=='expedition'||s.expedition?.stage!=='expedition')cameraCommand(canvas,'expedition');
          const key=scale==='stars'?'near':scale;
          if(s.expedition&&window.ExpeditionMap?.setLens)window.ExpeditionMap.setLens(s.expedition,key);
        };
      }
      const active=chartScaleState(s);
      for(const b of lensBar.querySelectorAll('[data-scale]'))b.setAttribute('aria-pressed',String(b.dataset.scale===active));
      const activeBtn=active?lensBar.querySelector(`[data-scale="${active}"]`):null;
      if(activeBtn&&lensBar.scrollWidth>lensBar.clientWidth+1){
        const target=activeBtn.offsetLeft-(lensBar.clientWidth-activeBtn.offsetWidth)/2;
        lensBar.scrollLeft=Math.max(0,Math.min(lensBar.scrollWidth-lensBar.clientWidth,target));
      }
    }
    if(mode==='body')canvas.setAttribute('aria-label',`${s.galaxyLens?'银河系整体结构':deepTarget(s)?.name||'天体'}检视。拖动或方向键旋转，滚轮或加减键缩放；成员与观测资料可在档案中操作。`);
    if(document.body.classList.contains('celestial-inspection'))canvas.setAttribute('aria-describedby','celestial-dossier');else canvas.removeAttribute('aria-describedby');
    document.body.classList.toggle('solar-view',solar);
    const back=document.getElementById('body-back');if(back)back.hidden=mode!=='body';
    const presets=document.getElementById('deep-presets');
    if(presets){
      const deep=isDeepScene(s)&&!s.deepObject?.solarKey;
      const solarBody=solarBodyStage(s)&&s.expedition.stage==='body';
      const target=deepTarget(s);
      const media=deep&&target&&window.CelestialMedia?.get?.(target.name);
      const art=window.CelestialArt?.get?.(target?.artKey||target?.name);
      const imageMode=!!media&&(s.observationOverride||(art?'structure':'image'))==='image';
      presets.hidden=!(deep||solarBody);
      const bodyPitch=s.expedition?.bodyPitch||0;
      const reconstructed=deep&&!!window.CelestialVolume?.get?.(target?.artKey||target?.name);
      const boundedDeep=deep&&isBoundedDeepTarget(s);
      const base=boundedDeep?boundedRotationBase(s):{yaw:.35,pitch:1.1};
      const deltaYaw=(s.yaw||0)-base.yaw,deltaPitch=(s.pitch||0)-base.pitch;
      const actualView=Math.abs(Math.cos(deltaPitch))<.15?'top':Math.abs(Math.cos(deltaYaw))<.15?'side':Math.cos(deltaYaw)<-.9&&Math.abs(deltaPitch)<.15?'back':Math.cos(deltaYaw)>.98&&Math.abs(deltaPitch)<.08?'front':'oblique';
      const view=reconstructed?actualView:deep?(s.pitch>1.25?'top':s.pitch<.35?'side':'oblique'):(bodyPitch>.8?'top':bodyPitch<.25?'side':'oblique');
      for(const el of presets.querySelectorAll('[data-view]')){
        el.hidden=imageMode||(!reconstructed&&['front','back'].includes(el.dataset.view))||(boundedDeep&&['top','side','back'].includes(el.dataset.view));
        el.setAttribute('aria-pressed',String(el.dataset.view===view));
      }
      const energy=presets.querySelector('[data-galaxy-energy]');
      if(energy){energy.hidden=!(deep&&target?.name==='银河系中心'&&window.CelestialVolume?.get?.(target.artKey||target.name)?.highEnergy);energy.setAttribute('aria-pressed',String(!!s.galaxyHighEnergy));}
      const observation=presets.querySelector('[data-observation]');
      if(observation){
        observation.hidden=!(deep&&media);
        observation.setAttribute('aria-pressed',String(imageMode));
        observation.textContent=imageMode?(window.CelestialVolume?.get?.(target?.artKey||target?.name)?'三维重建':'结构重建'):'观测影像';
      }
    }
    const caption=document.querySelector('.solar-caption');
    if(caption){
      caption.hidden=!solar;
      const subject=caption.querySelector('#solar-object');
      if(subject.options.length===1){
        for(const node of window.SolarGeometry.nodes){
          const name=route[node.id].name;
          subject.add(new Option(name,name==='太阳'?'sun':String(node.id)));
        }
        subject.onchange=()=>cameraCommand(canvas,'solar-body',subject.value);
        caption.querySelector('#solar-route').onclick=()=>cameraCommand(canvas,'solar-route');
      }
      subject.value=selected;
      const meta=caption.querySelector('#solar-meta'),button=caption.querySelector('#solar-route');
      const node=selected==='sun'?window.SolarGeometry.nodes[0]:window.SolarGeometry.nodes[Number(selected)];
      const probeCount=(window.OrbitRules.solarTourEnd??0)-(window.OrbitRules.solarChartEnd??0);
      const view=show?(probeCount?'航线示意 · '+probeCount+' 艘探测器见星位图':'航线示意 · 天体与间距非等比'):'固定历元星位 · 距离压缩';
      meta.textContent=node?view.split(' · ')[0]+' · '+(selected==='sun'?'日心原点':'距日 '+node.rAU.toLocaleString('zh-CN',{maximumFractionDigits:2})+' AU'):view;
      meta.title=show?'沿航程从太阳向外排列，飞船位置按当前航段完成比例显示':'固定星历 2026-12-04 · 天体放大，地月间距局部放大';
      button.querySelector('span').textContent=show?'星位图':'航线图';
      button.title=show?'查看固定历元的真实天体方位':'查看从太阳向外展开的航程示意';
      button.setAttribute('aria-pressed',String(!show));
    }
  }
  function paint(c,s,t){
    if(s.mode==='solar'){
      s.backend='Canvas 2.5D';
      window.SolarMap.draw(c,s,t,field,route,planBadges,drawBadges,starField,updateDrift);return;
    }
    if(s.mode==='expedition'){
      s.backend='Canvas 2.5D';
      window.ExpeditionMap.draw(c,s,t,field,planBadges,drawBadges,starField,updateDrift);return;
    }
    // Deep targets keep their dedicated reconstruction layer. Solar planets and
    // the Moon use the perspective WebGL globe so 4K materials stay sharp.
    if(s.mode==='body'){
      s.deepHits=[];s.deepLabels=[];
      const target=deepTarget(s),name=target?.name;
      if(s.deepObject?.solarKey){
        field(c,s.w,s.h,t,0,0);
        const b=s.deepBounds||{x:0,y:80,w:s.w,h:s.h-160};
        const radius=Math.min(b.w,b.h)*.32*(s.deepZoom||1);
        c.save();c.beginPath();c.rect(b.x,b.y,b.w,b.h);c.clip();
        window.SolarBodies.draw(c,target.solarKey,b.x+b.w/2,b.y+b.h/2,radius,0,0,{moons:false,hd:true,rotation:s.yaw,latitude:s.pitch-1.1});
        c.restore();s.threeD=true;s.backend='Canvas 球面';return;
      }
      if(s.deepObject?.kind==='planet'){
        field(c,s.w,s.h,t,0,0);const b=s.deepBounds||{x:0,y:0,w:s.w,h:s.h};c.save();c.beginPath();c.rect(b.x,b.y,b.w,b.h);c.clip();window.DeepSystem.drawObject(c,s);c.restore();s.backend='Canvas 球面';s.threeD=true;return;
      }
      if(!s.deepObject&&window.DeepSystem?.has(name)){
        s.backend='Canvas 3D';s.threeD=true;
        field(c,s.w,s.h,t,0,0);
        c.save();const b=s.deepBounds||{x:0,y:0,w:s.w,h:s.h};c.beginPath();c.rect(b.x,b.y,b.w,b.h);c.clip();
        window.DeepSystem.draw(c,s,t);c.restore();return;
      }
      if(s.deepObject||window.DeepView?.has(name)){
        s.backend='Canvas 3D';s.threeD=true;
        field(c,s.w,s.h,t,0,0);
        window.DeepView.draw(c,s,t);return;
      }
      if(!s.threeD||!Object.hasOwn(PLANET_KEYS,target?.artId)){
        s.backend='Canvas 2.5D';s.threeD=false;
        field(c,s.w,s.h,t,s.yaw*s.w*.26,s.pitch*s.h*.20);
        const {objects,labels}=stageBodies(s);
        for(const o of objects){const q=project(s,o.p);body(c,o.id,q.x,q.y,o.r*q.f,t,!!PLANET_KEYS[o.id]);}
        labelBodies(c,s,labels);scaleBar(c,s);window.CelestialUI?.update(s);return;
      }
    }
    if(!s.threeD){film(c,s,t);return;}
    const w=s.w,h=s.h;
    field(c,w,h,t,s.yaw*w*.26,s.pitch*h*.20);
    routeLines(c,s);
    const {objects,labels}=stageBodies(s),lead=primaryContact(s);
    if(lead){
      const m=lead,ship=shipEntity(s,m),q=project(s,ship.p);
      if(m.pilot.phase==='playing'&&m.pilot.speed>0&&['thrust','brake'].includes(m.pilot.drivePhase)){
        const axis=mv(ship.m,[1,0,0]);jet(c,q.x,q.y,m.size,Math.atan2(axis[1],axis[0]),t,m.pilot.boost||0);
      }objects.push(ship);
    }
    const cards=otherCards(c,s,lead);
    for(const card of cards){
      // Separate drawing proxies from their world anchors. Each labelled proxy
      // keeps its own 3D hull; the leader terminates at the physical projection.
      const marker={pilot:card.member.pilot,p:[card.cx-s.ox,card.cy-s.oy,0],f:1};
      objects.push(shipEntity(s,marker,card.glyph*.88));
    }
    for(const o of objects)if(o.id===sunArt&&!o.ship){
      const q=project(s,o.p),r=o.r*q.f;
      if(q.front&&r>.5&&r<Math.max(w,h)*4)window.SolarBodies.drawCorona(c,q.x,q.y,r,t);
    }
    if(window.Universe3D)s.backend=window.Universe3D.draw(c,s,objects,(ctx,i,x,y,r)=>body(ctx,i,x,y,r,t,s.mode==='body'&&!!PLANET_KEYS[i]));
    else for(const o of objects){const q=project(s,o.p);if(o.ship)window.Hangar.draw(c,o.ship,q.x,q.y,o.r*2*q.f,-.28);else body(c,o.id,q.x,q.y,q.f*o.r,t,s.mode==='body'&&!!PLANET_KEYS[o.id]);}
    labelBodies(c,s,labels);shipTag(c,s,lead);drawBadges(c,s,cards,true);scaleBar(c,s);
  }
  function render(canvas,state={}){
    const [c,w,h]=setup(canvas);if(w<2||h<2)return;const t=state.reducedMotion?0:state.time||0;
    if(!readModel()){field(c,w,h,t);return;}
    const s=scene(canvas,w,h,state);
    window.CelestialUI?.update(s);
    updateCameraUI(canvas,s);
    paint(c,s,t);
    if(s.fade){
      const k=clamp((performance.now()-s.fade.start)/s.fade.duration,0,1);
      c.save();c.globalAlpha=1-smooth(k);c.drawImage(s.fade.image,0,0,w,h);c.restore();
      if(k>=1)s.fade=null;
    }
  }
  function cameraInfo(canvas){
    const s=scenes.get(canvas);if(!s?.center)return null;
    const p=s.center;
    if(s.mode==='solar'){
      const m=s.solar;
      return {mode:'solar',dimensionality:'2.5D',backend:s.backend,focusId:s.focusId,leg:s.target?.pilot.index,
        zoom:m.zoom,panX:m.panX,panY:m.panY,bearing:m.bearing,selected:m.selected,showRoute:m.showRoute,kmPerPixel:null,
        chartType:m.showRoute?'route':'positions',scaleText:(m.showRoute?'航线示意':'星位图')+' · '+m.zoom.toFixed(2)+'×',points:m.points,labels:m.labels,fleet:m.fleet};
    }
    if(s.mode==='expedition'){
      const m=s.expedition;
      return {mode:'expedition',dimensionality:'2.5D',backend:s.backend,focusId:s.focusId,leg:s.target?.pilot.index,
        zoom:m.zoom,panX:m.panX,panY:m.panY,kmPerPixel:null,chartType:'expedition',view:s.view,stage:m.stage,subject:m.subject,deepBounds:s.deepBounds,
        lens:m.lens,planetFocus:m.planetFocus,camYaw:m.camYaw,camPitch:m.camPitch,feature:m.feature,bodyYaw:m.bodyYaw,bodyPitch:m.bodyPitch,lastBodyYaw:m.lastBodyYaw,lastBodyPitch:m.lastBodyPitch,featureMarks:(m.featureMarks||[]).map(mark=>({name:mark.name,note:mark.note,index:mark.index,x:mark.x,y:mark.y,r:mark.r})),featureHits:(s.hits||[]).filter(h=>h.feature).map(h=>({...h.feature,x0:h.x0,y0:h.y0,x1:h.x1,y1:h.y1})),solarMemberHits:(s.hits||[]).filter(h=>h.solarMember).map(h=>({name:h.solarMember.name,x0:h.x0,y0:h.y0,x1:h.x1,y1:h.y1})),
        scaleText:'统一航图 · 距离环 · '+m.zoom.toFixed(2)+'×',points:m.points,labels:m.labels,fleet:m.fleet};
    }
    return {kmPerPixel:s.scale,mode:s.threeD&&s.mode!=='body'?s.mode+'3d':s.mode,dimensionality:s.threeD?'3D':'2.5D',focusId:s.focusId,leg:s.leg,nextIndex:s.next,body:s.mode==='body'?s.body:undefined,backend:s.backend,fleet:s.shown,
      yaw:s.yaw,pitch:s.pitch,deepZoom:s.deepZoom,scaleLens:chartScaleState(s),galaxyOverview:!!s.galaxyLens,galaxyHighEnergy:!!s.galaxyHighEnergy,selectedPlanet:s.deepSelection??null,targetName:deepTarget(s)?.name,transitioning:!!s.fade,
      deepHits:s.deepHits||[],deepLabels:s.deepLabels||[],deepBounds:s.deepBounds,bodyHistory:s.bodyStack?.length||0,
      rendererInfo:s.mode==='body'?(s.deepObject?window.DeepView?.info?.(s):window.DeepSystem?.has(route[s.body]?.name)?window.DeepSystem.info(s):window.DeepView?.info?.(s)):null,
      projectedCenter:{x:p.hi[0],rx:p.lo[0],y:p.hi[1],ry:p.lo[1],z:p.hi[2],rz:p.lo[2]},
      scaleText:(!s.threeD&&s.mode==='near'?nearLength(s.scale):formatLength(s.scale))+'/px'};
  }
  window.Cosmos={route,render,thumbnail,cameraCommand,cameraInfo,focusObject,objectTarget,nearby,drawBody:body,beginFade,rotateDeep};
  window.CelestialArt?.onChange?.(name=>{
    for(const [canvas,index] of [...waitingThumbs])if(!name||route[index]?.name===name)thumbnail(canvas,index);
    window.CelestialUI?.invalidate?.();
  });
  for(const [key,file] of [['earth','earth.jpg'],['moon','moon.jpg'],['sky','deep-field.jpg']]){
    const img=new Image();
    img.onload=()=>{
      tex[key]=img;
      if(key==='sky'){const live=scenes.get(document.getElementById('space'));if(live?.solar)live.solar.sky=null;return;}
      const idx=key==='earth'?0:1;
      for(const key of [...plates.keys()])if(String(key).startsWith(idx+':'))plates.delete(key);
      for(const [canvas,i] of [...waitingThumbs]){if(route[i]?.artId===idx){waitingThumbs.delete(canvas);thumbnail(canvas,i);}}
    };
    img.src='assets/'+file;
  }
})();
