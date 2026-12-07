# 从 Draw a Fish 到手绘飞行

核查日期为 2026 年 12 月 4 日。

## 对应的 GitHub 项目

作者 Alden Hallak 的前端仓库是 `aldenhallak/fishes`。README 链接至游戏，仓库的 CNAME 文件也将 GitHub Pages 自定义域名指向 `drawafish.com`。作者在发布帖中说明了静态前端与云端后端的分工。[前端仓库](https://github.com/aldenhallak/fishes) · [域名配置](https://github.com/aldenhallak/fishes/blob/main/CNAME) · [作者发布帖](https://news.ycombinator.com/item?id=44719222)

绘图分类器的训练代码另见 `fish-trainer`。前端 README 还列出负责图片上传的 `fish-be`，此次匿名访问该后端仓库的 GitHub API 返回 404。前端根目录未见 LICENSE，GitHub 仓库元数据的 `license` 字段为 `null`。本项目独立实现绘制、分析与动画。[训练仓库](https://github.com/aldenhallak/fish-trainer) · [前端元数据](https://api.github.com/repos/aldenhallak/fishes) · [前端文件清单](https://api.github.com/repos/aldenhallak/fishes/contents/)

## 一幅画怎样游起来

1. **落笔时就有回应。** 页面只给出一个方向约束，让鱼朝右。鼠标和触屏都能画，支持撤销。每一笔结束后，前端把画布缩放并预处理，再用浏览器里的 ONNX 模型判断它有多像鱼，以颜色反馈结果。[绘图页](https://drawafish.com/) · [绘图与推理代码](https://github.com/aldenhallak/fishes/blob/main/src/js/app.js)
2. **鱼在游动时仍然像原画。** 鱼缸程序裁掉图像空白，保持比例缩放。渲染时按像素列读取原图，以正弦函数移动鱼尾部分，越靠近尾尖位移越大。玩家画的鳍、轮廓和歪斜的眼睛都能在动画里认出来。[鱼缸动画代码](https://github.com/aldenhallak/fishes/blob/main/src/js/tank.js)
3. **完成绘图后还有事可做。** 玩家能在公共鱼缸中找回自己的作品，投下食物吸引鱼群。排名页按热度、得分、日期或随机顺序呈现社区作品，收藏功能让玩家组织自己的鱼缸。[鱼缸](https://drawafish.com/tank.html) · [排名](https://drawafish.com/rank.html) · [收藏说明](https://github.com/aldenhallak/fishes#readme)

## 对飞行游戏的影响

- **让修改有可观察的结果。** 飞行器可以长得像箭头、茶壶或一张侧脸。玩家修改轮廓后，应立即看到新的游戏参数，并能通过下一次飞行感受差异。形状分析采用可重复计算的几何特征，方便玩家用不同设计进行对照。
- **画布和太空共用同一架飞行器。** 机身保留笔迹与颜色。飞行速度通过尾焰、背景相对移动和仪表读数共同表达。点击加速要同时改变飞行表现和实际进度。
- **给远行一个可以比较的结果。** 以太阳为起点，按日心距离组织太阳系内的里程碑，让玩家可以一眼找到下一站。用同一起点的预计抵达时间和起飞一小时里程比较手稿，再通过航行记录查看实际表现。原作有社区投票，新游戏的飞行成绩应清楚标出比较范围。
