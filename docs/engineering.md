# 星际手稿工程交接

本手册从项目根目录运行，使用 Node.js 20 或更新版本和浏览器。游戏使用原生 JavaScript、Canvas、WebGL 与 Node 内置模块，可直接运行。当前航线共 101 站（100 个巡游停靠站），时钟固定 1×；新船从地球出发，按一条设计好的向外螺旋飞行：先俯冲向太阳，再爬回太阳系外缘，深空按距离翻倍的同心环逐环向外。

## 先选运行入口

| 入口 | 谁计算飞行 | 如何确认 |
| --- | --- | --- |
| Node 服务的根路径 | `server.mjs` 为共享世界的每艘飞船推进 30 tick/s，所有浏览器订阅同一世界 | `GET /api/fleet/world` 返回 `world.pilots`、`physicsVersion: 8`、`timeScale: 1` |
| 直接打开 `index.html` | `practice-fleet.js` 按本机时间推进每艘飞船 | 在同一浏览器资料下刷新，机库、暂停状态和在途航程均可恢复 |
| OpenMotion Arcade 的 `/api/games/…/play/index.html` | 浏览器预览走本地练习。Arcade 的规则模拟器单独加载 `logic.js` | 预览用 `window.__omGame.getState()` 检查当前船，规则模拟用 `openmotion_game_simulate` |

`node server.mjs` 默认监听 `0.0.0.0:4173`。普通 HTTP 页面先探测同源服务，再尝试同主机 4173 端口。隔离验收用下面的独立 Node 服务，或直接打开本地文件。浏览器用临时资料目录。部署时让反向代理把静态资源和 `/api/fleet/` 交给同一服务，SSE 关闭响应缓冲。邀请链接优先使用服务端的 `ORBIT_PUBLIC_ORIGIN`。

## 改动应落在哪一层

| 问题 | 从这里读取 |
| --- | --- |
| 实际航线、推力、制动、ETA、里程与名次 | `logic.js` 是独立 ES 模块。`rules.js` 包装同一套声明，向浏览器和服务器 VM 提供 `globalThis.OrbitRules` |
| 实际飞的是哪一段 | `activeLeg(state)` 返回 `from/to` 索引、`unit`、`distanceKm`、`startKm`。终点无下一段。相对论积分按 km、km/s、秒推进，`acceleration` 单位 m/s²。用 `estimatedArrivalSeconds(state)`、`profileIndex(state)` 和 `compareTravel(a,b)` 复用实际规则 |
| 时钟、联网、持久化 | `server.mjs` 处理 HTTP、SSE、身份、动作、时钟和快照。`fleet.js` 负责重连、基线、操作队列与镜头追踪。`practice-fleet.js` 负责离线机库与跨标签页同步 |
| 手绘、精绘与装配 | `hangar.js` 的 `Hangar.stats(ship)` 将笔画换算为机型参数；服务端会校验笔迹并重新计算。`ai-art.mjs` 提供 `/api/fleet/art/` 的配置、生成、查询、图片与成品归属校验。精绘和原始几何的关系见[精绘说明](ai-art.md) |
| 界面、相机、地图 | `index.html` 给出脚本加载顺序。`client.js` 连接 HUD、机库、仪表、图鉴与操作，`cosmos.js` 负责目录、相机、点击与层级，`deep-data.js` 保存恒星系统/星系结构数据，`deep-system.js` 绘制系外行星轨道，`deep-view.js` 绘制聚焦层的星系/黑洞/中子星 3D 结构，`expedition-map.js` 绘制统一航图（距离半径、体积、线条、语义缩放、聚焦层），`solar-bodies.js` 绘制行星与卫星球面贴图。星体数据、画面与视角的硬约束见[星图设计约束](star-chart-design.md) |

航点名称同时作为持久标识。`index` 是实际出发站，`nextIndex` 是实际目的地。旧船可以跨站或逆向，用 `activeLeg(state)` 取段，用 `visitedIds` 取真实已访站。摄像机放大、外旋示意与飞船标记尺寸只改变显示。真实里程与近邻测量须使用物理数据。[动力学与数据出处](physics.md)

### 同步物理双版本

先编辑 `logic.js`。Arcade 读取六个具名导出 `meta/setup/validateAction/applyAction/isGameOver/viewFor`，模拟器另读 `referenceRoute/summarize`。

```sh
npm run check
```

即 `scripts/check-rules-sync.mjs`：断言 `rules.js` 与从 `logic.js` 推导出的产物逐字节相等，再在两个引擎上分别验证静置 10 秒里程和内存构造的旧地月存档衔接。需要重建 `rules.js` 时运行 `ORBIT_SYNC_RULES=1 npm run check`，随后再以默认模式复核。

## 身份、命令和状态

| 调用 | 契约 |
| --- | --- |
| `POST /api/fleet/join` | JSON `{ship? , token?}` 返回 `{id,token,world}`。首次创建主船，其船 ID 同时是飞行员 ID；以后携原 token 恢复同一机库。服务端也可从同主机的会话 cookie 恢复。公开快照只提供飞船和飞行员的 ID |
| `POST /api/fleet/action` | 请求用 Bearer 身份、JSON `{type,vesselId?,…}`。省略 `vesselId` 操作主船。支持 `launch/design/boost/pause/resume/return/createShip`。服务端检查归属和状态 |
| `createShip` 与 `boost` | 建造传 `ship,launch,clientRequestId` 并读取返回的 `vesselId`。增推传 `count`（1–100）和可选 `clientRequestId`，读取 `boostReceipt.appliedCount/gainKmS`。网络重试应复用同一个请求 ID。创建索引按 owner 保存，增推收据按船保存，重启后也能重放。相同 ID 改变已提交的请求内容会返回 409 |
| `GET /api/fleet/world`、`GET /api/fleet/events` | GET 返回 `{world}`，SSE 的 `data` 是世界对象。默认发送完整机型。浏览器订阅 `?compact=1`，首帧完整，此后根据 `base` 复用已知船的 `ship`。按 `world.now` 忽略过期响应，基线有缺口或缺船时重新取完整快照 |

一名飞行员可有多艘船。公开的 `world.pilots[]` 每行代表一艘船，`id` 唯一，`ownerId` 可重复。统计飞行员人数按 owner 去重，按飞船计排名。相机的 `Fleet.focus(id)` 仅选择观察目标，机库的 `Fleet.control(id)` 切换本人的操控船，`Fleet.id()` 返回操控船 ID。追踪时可在页面控制台同时查看 `Fleet.id()`、`Fleet.focusId()`、`Cosmos.cameraInfo(document.querySelector('#space'))`。

每次有效增推增加至多 0.010 km/s 巡航额度，实际速度通过有限推力增长，制动和航段上限仍生效。该船返航、改装、重飞保留累计额度，新船从基础值开始。在途船按真实离线秒数续飞，手动暂停船保持原位。

## 存储和迁移

| 位置 | 当前格式和恢复范围 |
| --- | --- |
| `ORBIT_DATA_DIR/fleet.json` | 默认目录 `~/.orbit-ink`，外层版本 5，每船 `physicsVersion: 8`。服务端以临时文件加 rename 保存。备份时优先用 SIGTERM 或 Ctrl+C 正常停止后复制整个目录，连同 `ship-art/` 保留已采用的精绘 |
| 旧舰队档 | Node 服务支持磁盘版本 1–5。当前物理 8 版读取物理 7 版时，按原 92 个站名映射当前站/目标站并保留航段完成比例、暂停状态及增速，不重新整备。更早、不能映射到当前模型的物理档由 Node 服务保留 `legacyFlight` 及机体后重新整备；不承诺旧动力学的在途保真。`npm test` 会用独立 v7 磁盘夹具重启服务器验证迁移，不触碰默认数据 |
| 浏览器练习和偏好 | `orbit-ink.practice-fleet.v2.vessel.<id>` 按船存档，支持迁移旧 `practice-fleet.v1` 集合及更早的单船状态。`orbit-ink.practice-fleet.v2.selected` 以标签页选择优先。`orbit-ink.flight.v1` 保存机型、历史、以航点名保存的图鉴、音效和附近船显示数 |
| 浏览器共享身份 | `orbit-ink.fleet.session.v1.<服务来源>` 保存身份，`orbit-ink.control.<ownerId>` 保存操控船。精绘草稿与任务缓存在 `orbit-ink.artwork.v1.<船ID或local>`。交接源码及公开素材即可，身份值及用户存档留在本机 |

## 在空白环境验收

在仓库根目录运行：

```sh
npm test
```

即 `scripts/integration.mjs`。它选择空闲端口和独立临时舰队，验证两个账号的归属、重复脉冲、暂停、删除权限与存档；随后用单独的物理 v7 磁盘夹具重启 Node 服务，断言船 ID、父站/目标站、暂停、50% 航段进度及永久增速都保留。**不触碰默认 `~/.orbit-ink` 或正在运行的开发服务。** `npm run verify` 另包含 `scripts/celestial-test.mjs`，验证 70 份档案、8 个系统、13 类模型、35 张影像、科学未知值与缓存/像素预算。

要看真实界面，用 `HOST=127.0.0.1 PORT=0 ORBIT_ART_PROVIDER=off ORBIT_DATA_DIR="$(mktemp -d)" node server.mjs`，让两个独立浏览器资料访问打印地址。为其中一人建造并发射两架船，先追踪另一位玩家，再回到自己并暂停其中一船。预计另外在途的船继续移动，刷新能恢复所选船。以同一**测试**目录重启，暂停船的里程应一致，飞行船按停服间隔推进。用新资料直接打开 `index.html` 重复建造与刷新，可单独覆盖本机练习。

## 复核 OpenMotion 原生副本

绑定的 Arcade GameCard 标题为「星际手稿 · 深空飞行」，ID 为 `d820dd5f-9413-422c-8fbc-bc7216d1284f`。在连接该工作区的 OpenMotion 中，先用 `openmotion_game_get({id})` 核对标题、`source: mine`、`multiplayer: false`、`maxPlayers: 1` 和文件清单。原生播放路径为 `/api/games/d820dd5f-9413-422c-8fbc-bc7216d1284f/play/index.html`。2026-12-04 交接时状态为 `ready`；已逐字对比原生与本地的 HTML、两个物理入口、客户端、练习机库、星图和相机脚本。

1. 本地源码与原生 GameCard 各保存一份。读取原生文本用 `openmotion_game_read_file({id,path})`。发布修订前把变动的 UTF-8 文本按原相对路径通过 `openmotion_game_write_files({id,files:[{path,content}]})` 同步并读回比对。该接口每批支持 1–100 个文本文件、最多 8 MiB。图片单独核对 GameCard 清单和预览加载结果。
2. 运行 `openmotion_game_validate({id})`，再分别运行 `openmotion_game_simulate({id,players:1,maxTicks:300,scripts:"idle"})` 和 `scripts:"reference"`。当前版本两次都应仍为 `playing`、第 0 段、参考钟 10 秒。实测静置 0.4903325 km；参考输入累计 300 次脉冲、1.1722292 km。
3. 用 `openmotion_game_playtest` 传 `clients:1`、`durationMs:6000`、`expectedPhase:"playing"`、`movementThreshold:0.01`，例如 `scripts:[[{type:"key",event:"press",key:"ArrowUp"},{type:"wait",ms:1500}]]`。核对位移、浏览器错误、请求、390×844 布局与实际截图。正常的 Play URL 会禁用自动连接共享 Node 服务，联机验收使用上节的两个浏览器资料。
4. 若本次写文件使状态变为 `building`，完成上述检查后用 `openmotion_game_set_status({id,status:"ready"})` 恢复交付状态，再读一次 GameCard。原生截图验收会在游戏内新增 `assets/playtests/` 文件；规则模拟只读取源文件。历史版本的 155 秒超时及压缩倍率不适用于物理 4 版。[素材清单](assets.csv)
