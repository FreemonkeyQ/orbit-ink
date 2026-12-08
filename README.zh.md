# 星际手稿 · Orbit Ink

**画一艘飞船，从太阳飞往室女座星系团 —— 按真实时间，在同一片星空里。**

[**▶ 在浏览器里直接玩**](https://freemonkeyq.github.io/orbit-ink/) · [English](README.md)

[![CI](https://github.com/FreemonkeyQ/orbit-ink/actions/workflows/ci.yml/badge.svg)](https://github.com/FreemonkeyQ/orbit-ink/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

![Orbit Ink — 画船、发射、星空流动](docs/orbit-ink-demo.gif)

> 如果觉得有意思，给个 star 能让更多人找到它。

![Orbit Ink — 太阳系航线图](docs/screenshots/flight-deck-desktop.webp)

## 这是什么

你亲手画一艘船，轮廓决定它飞多快。发射之后它就一直飞 —— 按真实时间，飞上几天 —— 从地球
和月球出发，沿途经过 13 艘人类探测器、邻近恒星、猎户座大星云与创生柱、大小麦哲伦云、仙女座
与本星系群、室女座星系团和遥远类星体，终点是可观测宇宙边缘附近的 GN-z11。巨大红超巨星史蒂文森 2-18（尺寸与排名仍有不确定性）会在飞离银河系时顺路经过，不再返航。全程
101 个航点。整条航线是一条设计好的向外螺旋：先从地球俯冲向太阳，再爬回太阳系外缘，之后按距离翻倍的同心环一路向外，先走访同环内的近邻，再跨到下一个数量级。连上同一个服务器
的人在同一片星空里飞行，共用一份排名。太阳系与深空共用同一张航图：默认仍是俯视，但可以 3D 环绕——拖动旋转（水平 360°、可到侧视），Shift 拖动平移，双击回到俯视。距离按对数连续展开，图标大小按真实半径的对数压缩，同时保留每个航点的真实天球方向与黄道高度；滚轮以鼠标位置为中心缩放；向内时，只有鼠标确实压在天体图标或名称上才进入该天体，空处会一直放大到上限；向外自动逐级退回。主画布使用准星/目标/旋转三态自定义鼠标。一条常驻的尺度镜头梯——当前航段、内太阳系、外行星、邻星、银河系、本星系群、宇宙网、全航程——就是全部的取景入口；飞船近景由“回到我的飞船”承担。主页面上的「全程巡游」会自动从地球飞到终点，
可以随时暂停或停止，不影响你自己的飞船。太阳系星图和近景里，木星、天王星、海王星的暗环以及火星、木星、土星、天王星、海王星、冥王星的主要卫星都会显示出来。

图鉴提供 70 个精选深空航点的观测档案、8 个恒星系统、31 个确认/争议行星条目和 40 张本地观测影像。有授权影像的星系/星云/星系团默认先显示二维观测图，点图可看原图，并可切回三维结构重建；没有授权影像的对象明确保留为结构示意。行星、卫星与星系团成员均可单独检视，并追溯原始出处；未测数据保留“未知”，宜居带不代表已发现海洋或生命。它是游戏与科普展示，而不是穷尽人类全部观测的科学数据库。

第一段「地球 → 月球」约 40 万 km，按阿波罗实测的巡航速度大约需要 **3 天**。明天再回来，你的船
已经走了一段。

## 怎么玩

**立刻体验：** 打开[线上演示](https://freemonkeyq.github.io/orbit-ink/)，无需安装。你会得到一个
存在浏览器里的本地练习机库。

**和朋友一起：** 运行服务，把邀请链接发到局域网。

```sh
node server.mjs        # Node.js 20+，无需安装任何依赖
```

打开终端打印的地址即可进入同一片空域：实时排名、附近飞船，每位飞行员有自己的机库，关闭标签后
在途的船继续飞。

## 特性

- **你的画就是这艘船。** 轮廓几何决定推力和巡航速度；细长尖头的船比方头的先到。
- **真实距离，真实时间。** 位置取自 JPL Horizons 的固定历元，速度以阿波罗和旅行者任务校准。
- **共享星空。** 每艘船按已飞里程排名。每次脉冲为当前操控的船永久增加 10 m/s 巡航加成。
- **一人多船。** 第一艘还在飞的时候可以发射第二艘、第三艘，随时切换操控对象。
- **会动的星空。** 行星自转、太阳表面流动，飞行时星空向后流动。镜头可平移、缩放、旋转、3D 环绕。
- **可选的 AI 船体精绘。** 把草图变成成品船体。默认关闭，部署不会无意间消耗模型额度。
- **中英双语。** 飞行菜单里可切换。
- **零依赖，无构建步骤。** 原生 JavaScript、Canvas、WebGL 加 Node 内置模块。

| 设计台 | 飞行仪表 | 手机 |
| --- | --- | --- |
| ![设计台](docs/screenshots/design-bench.webp) | ![仪表](docs/screenshots/flight-instruments.webp) | <img src="docs/screenshots/flight-route-mobile.webp" width="180"> |

## 运行与验证

```sh
node server.mjs        # 或 npm start
npm run verify         # 物理双版本校验 + 隔离的端到端验收
```

提交合并请求前 `npm run verify` 必须通过。它不会触碰默认存档目录，也不会干扰正在运行的服务。

| 设置 | 用途 |
| --- | --- |
| `HOST`、`PORT` | 默认监听 `0.0.0.0:4173` |
| `ORBIT_DATA_DIR` | 存档目录，默认 `~/.orbit-ink` |
| `ORBIT_PUBLIC_ORIGIN` | 已部署站点的完整来源地址，用于邀请链接 |
| `ORBIT_ART_PROVIDER` | `off`（默认）、`codex` 或 `openai`，见 [docs/ai-art.md](docs/ai-art.md) |

## 部署

**GitHub Pages（静态）。** Settings → Pages → Deploy from a branch，分支 `main`，目录 `/ (root)`，
无需构建。静态托管的副本运行在本地练习模式，不会寻找服务；共享空域是显式开启的。

**Cloudflare Workers（共享空域）。** 一个 Worker 提供游戏与 API，一个 Durable Object 承载世界：

```sh
npm run worker:dev      # 本地运行，无需账号
npm run worker:deploy
```

注意 `*.workers.dev` 在中国大陆不可达，所以 Pages 副本保留为可访问入口，Worker 用作联机后端。
Worker 在配置 `CF_AI_TOKEN` 后用 Workers AI 精绘，其余功能（含物理）与 Node 服务一致。见 [docs/cloudflare.md](docs/cloudflare.md)。

## 文档

| 文档 | 内容 |
| --- | --- |
| [docs/star-chart-design.md](docs/star-chart-design.md) | 星体数据、画面、视角与语义缩放的硬约束 |
| [docs/physics.md](docs/physics.md) | 星历、单位、飞行模型与数据来源 |
| [docs/engineering.md](docs/engineering.md) | 架构、物理双文件规则、存档、隔离测试 |
| [docs/ai-art.md](docs/ai-art.md) | AI 精绘工作流、供应商与额度 |
| [docs/assets.csv](docs/assets.csv) | 素材出处与许可 |
| [docs/cloudflare.md](docs/cloudflare.md) | 在 Cloudflare Workers 上运行共享空域 |

## 参与贡献

欢迎提 issue 和合并请求，见 [CONTRIBUTING.md](CONTRIBUTING.md)。项目遵循[行为准则](CODE_OF_CONDUCT.md)，
变更记录在 [CHANGELOG.md](CHANGELOG.md)。

## 许可

MIT，见 [LICENSE](LICENSE)。`assets/` 中的 NASA 与 JPL 图像**不在 MIT 覆盖范围内**，各自遵循其
使用条款，署名见 [NOTICE](NOTICE)。`logic.js` / `rules.js` 实现的是
[nexu-io/opengame](https://github.com/nexu-io/opengame) arcade-2d starter 定义的游戏契约接口，
未包含其源码。
