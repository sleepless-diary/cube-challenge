# 立方体挑战 · 本地复刻（Cube Challenge Local）

> 本目录 = **工具项目**，不是学习练习。用户在用别的东西练球、练画；这个工具只管「能出题、能评分、能看消失点」。

## 0. 为什么有这个东西

- 原站两个入口：`https://daromeon.com/`（页内点 `Load the Game`）与 `https://daromeon.itch.io/cube`（点 `Run game`）。都是**网页游戏，官方没有下载版**。
- 2026-09-17 实测：本机 `fetch` 这两个域全部 `TypeError: fetch failed`（同一时刻 `https://example.com` 返回 200）⇒ **用户打不开原站**，这就是本项目存在的唯一理由。
- 用户原话：「这是工具，主要是那个网站我也打不开，你新建一个工作区吧，顺便把要求发给在这个工作区里面的会话，我到时候继续开发，我现在先硬画」
- 决策：**自写单文件 HTML 离线版**。玩法规则与几何数学不受版权保护；**不得扒原站代码与素材**（原站 itch.io 页面自报 AI Assisted，本来也不是人类从零手写的工程参考）。

## 1. 使用者与使用场景

- 大一（海洋技术），入门级编程水平（Pygame Zero 小球系列 v1→v4，刚做完球球重叠检测），**透视零基础**。
- 用途：每日 21:30 的「透视 10 min」档 —— 阶段 2（透视体块）第一步，替代已毕业的线条阶段。
- 节奏硬约束：**一局 ≈ 5 min；10 分钟档最多两局**；每晚 22:40 前收工。
- 他不写这个工具的代码（工具≠练习），但**会读、会想改**；界面文案必须说人话，别堆术语。

## 2. 与原站对齐的玩法事实（口径别改）

| 项 | 事实 |
|---|---|
| 题目 | 只给出立方体的**一个面**，凭它推出其余部分，把 12 条棱画完 |
| Normal | 练习 2 轮 + **正式 6 轮，每轮 30 秒** |
| Study（学习模式） | **时间无限、不计分**；判定后**显示消失点与透视线** |
| Endless | 每轮时限递减、及格线递增 |
| Daily | 每天同一题，一天最多 3 次 |
| 评分理念 | 看**方向家族是否收敛一致** —— 12 条棱 = 宽 4 + 高 4 + 深 4 三个方向家族 |
| 官方 FAQ 里的低分原因 | 深处的棱指向不同消失点 / 远面没变小反而变大 / 角点接不上 |
| 存档 | 原站不保存笔迹、分数、进度（本地即焚）⇒ 我们本地用 `localStorage` 存，但**截图必须能截得好看** |
| 原站口碑 | itch.io 4.8/5（95 个评分），Genre = Educational |

## 3. v1 范围（这一版做完就算完成）

1. **出题**：随机立方体姿态（yaw / pitch / roll + 视距或焦距），渲染可见的那一个面，其余隐藏。必须保证题目「有唯一合理答案」——过滤掉近退化视角（某个方向家族在屏幕上几乎缩成一点）。
2. **手绘**：鼠标与触摸拖拽画线；`撤销`（去掉上一笔）、`清空`；端点吸附（半径 ~12px，可关）。
3. **计时**：Normal = 练习 2 + 正式 6，每轮 30 秒倒计时；时间到自动判定。
4. **评分三项（分开显示，再给总分）**：
   - **家族收敛分**：把用户线段按方向聚成 3 组，每组拟合消失点，与标准答案的三个消失点比角度偏差
   - **远面比例分**：远端四边形面积 / 近端四边形面积，与标准比值比
   - **角点闭合分**：用户线端点两两接近程度
5. **Study 模式**：不计时；判定后画出三个消失点 + 全部 12 条透视线，并标出**偏差最大的那条线**。
6. **结果卡**：总分 + 三项分 + **一句最该修的错**（从固定句库按最低分项选，如「深处的棱散开了」「远面太大」「角点接不上」）。

## 4. 明确不做（v1 之外）

排行榜 / 联机 / 笔迹回放 / Endless 模式 / 日文界面 / 账号系统。

## 5. 工程约束

- **单文件 `index.html`，零依赖**：不引 three.js、不联网、不用构建工具；投影自己用 canvas 2D 写。
- 离线可用；**手机竖屏与电脑宽屏都要自适应**，触屏必须能画。
- 评分逻辑写成**纯函数** `score(strokes, cube, opts) -> {total, family, farFace, closure, worst}`，这样没有浏览器也能用 node 单测。
- **不要改**与本项目无关的目录。
- **别用 shell 文本管道碰 `index.html`**：`(Get-Content -Raw) ... | Set-Content` 在本机（Windows PowerShell 5.1 + cp936 默认编码）会把 UTF-8 文件按 GBK 解一遍再编回去，吃掉换行、写出 U+FFFD（§21 记了完整事故）。改这个文件一律用编辑工具的定点替换。
- UI 全中文。

## 6. 验收（v1 done 的定义）

- [ ] 双击 `index.html` 直接能玩，控制台无报错
- [ ] 手机浏览器能打开且能用手指画
- [ ] 一局 = 练习 2 + 正式 6 × 30s，结束给出三项分与总分
- [ ] Study 模式能画出消失点与透视线
- [ ] 固定种子能复现同一题（Daily 依赖它）
- [ ] `score()` 至少 3 个单测样例：完美作答 ≈ 满分、深处棱乱指显著低分、远面画大扣分

## 7. 参考（本地知识库文件，可直接读）

- `F:/knowledge-base/tech-notes/painting/daromeon-cube-challenge.md` —— 原站四种模式、评分理念、官方建议、URL、AI Disclosure 的原文归档（82 行）
- `F:/knowledge-base/college/learning-path-cs-art.md:127` —— Drawabox 250 box 挑战 + Darameon 立方体挑战练透视打分（KB 有档）
- `F:/knowledge-base/college/learning-path-cs-art.md:339` —— 透视训练笔记的指向
- `F:/knowledge-base/art/art-journey.md:308` —— 阶段 1（线条）结课 → **阶段 2：透视体块**
- `F:/knowledge-base/art/line-practice-drawabox-l1.md:124` —— 线条阶段毕业判据（数字端、无抖动修正、多方向）
- `F:/knowledge-base/tasks/2026-09-17.md:31` —— 21:30 透视档原始排法：Study 热身 2–3 题 → Normal 一局 → 截图记分；**一局就是当天的量，别超两局**

## 8. 几何备忘（省得重新推）

- 投影链：世界点 → 相机空间（yaw/pitch/roll 旋转 + 平移）→ 透视除法 `s = f / z` → 屏幕 `X = cx + x*s`、`Y = cy - y*s`；`z <= 0` 的点要裁掉。
- 立方体 8 个顶点 = `(±1, ±1, ±1)`；12 条棱 = 3 个方向家族 × 4 条。
- 一个家族的屏幕消失点 = 同族 4 条棱两两交点的**稳定解**（数值上取中位数或最小二乘），**别用单对交点**。
- 「只显示一个面」= 6 个面里法线最朝向相机的那个（z 最大者），填充 + 描边。
- 评分比的是**方向单位向量的夹角**，不要比线段端点 —— 端点差会被平移误差污染。
- 线的分组建议：先按角度做 3 类（k-means 或按最接近的标准方向就近归类），再按空间邻近校验。

## 9. 下一步（给这个工作区的第一个会话）—— **已全部完成（2026-09-18）**

1. ~~落 `index.html` 骨架~~ ✔ 单文件零依赖离线版，五种模式（Study / Normal / Daily / 自由 / 我的记录）
2. ~~把 `score()` 抽成纯函数 + node 单测~~ ✔ `node test/score.test.js` 60 项 · `node test/free.test.js` 34 项 · `node test/smoke.test.js` 76 项（无头浏览器真跑）
3. ~~补 Study 模式与结果卡~~ ✔ 三消失点 + 透视线 + 黄框标出偏差最大的一笔 + 中文人话评语
4. ~~加 Daily + localStorage 最近 30 次~~ ✔ 每天同题、一天 3 次锁住
5. ~~每步保持「双击即能玩」~~ ✔

自测命令（四条都要过）：`node test/score.test.js`（60 项）、`node test/free.test.js`（34 项）、`node test/dragline.test.js`（115 项）、`node test/smoke.test.js`（138 项）

## 9.5 用户 2026-09-18 追加的五项需求 —— **已全部实现**

用户原话（当作验收标准）：「能不能直接显示答案在我的图上面（虚化显示），其他信息你找个位置放」/「画完我要看答案才能知道我错哪里了」/「再加上训练日志的功能」/「能不能不用直线工具，计算可以直接用直线，但是画显示的时候要自由笔迹」/「打分时顺便给线直不直也打上分」。

1. **答案虚化叠在自己的图上** —— 12 条棱以半透明（`globalAlpha = 0.52`、线宽 2.0/1.5）叠在你的笔画之上，你的白线仍看得见，可以一条一条对着比。黄框「最该修的一笔」现在沿**手绘轨迹**描，不再是一条理想直线。
2. **信息换位置，不遮图** —— 结果卡从「全屏覆盖层」改成**停靠在画布下方的信息板**：`#stage.dock` 用 CSS 变量 `--dock:52%`，`#stage.dock canvas{height:calc(100% - var(--dock))}`，面板与画布读同一个值所以严丝合缝。面板带「收起/展开」（`#dockToggle`，收起后 `--dock:44px`，画布拿回全高看图）。**改 `#stage` 尺寸不会触发 window 的 resize 事件，所以 setDock 里必须手动调一次 `layout()`。**
3. **训练日志** —— 菜单「我的记录」改名**训练日志**：最近 20 局的分数柱状趋势图（`.trend`，柱高 = 总分、颜色 = `barColor`、自由模式虚框）+ 平均/最高/最低 + 每条可展开的明细（`.log` = `details`：日期时间 / 模式 / 总分 / 线条干净 / 最该修的一处；展开后有家族、远面、闭合、形状契合、题号）。
4. **手绘轨迹显示、直线参与计算** —— 落笔时笔迹多挂一个 `trail`（手绘路径，归一化坐标）；`drawStrokes()` 画 `trail` 折线，而 `screenSegs()` 只把 `x1..y2` 交给内核（`cleanSegs` 本来就只读这四个字段，多挂字段安全）。**验收不变量：`score(带 trail 的笔迹).total === score(抹掉 trail 的).total`**（冒烟测试已断言）。稳定器开关决定显示：开 = 显示拉直后的线，关（默认）= 显示真实手指轨迹。
5. **线条干净度单独计分，不进总分** —— `lineStraightness(segs, opts) -> {ok, score, meanRel, n, perLine}`：逐条算「平均点到拟合直线的垂距 / 线长」，`HAND_FREE = 0.008` 以内不扣分、`HAND_SPAN = 0.072` 记 0 分、`HAND_OK = 80`。无 `trail`（或 <3 点、<12px）的笔迹记 `null` 不参与统计。结果卡用 `.row.muted` 单列一行「线条干净」并标注「不计入总分」；分数低时评语换成 `ADVICE.hand`（「方向都对，就是线有点毛」），**且只在透视三项都没问题时才聊手抖**（`lo >= 90` 才可能进 `hand` 分支）。

## 10. v2 候选：自由起线模式 —— **已实现（口径有出入，见下）**

用户 2026-09-17 晚的硬画方法（原话）：「我现在是任意画两条相交的直线，然后补出剩下的部分」——这是**从角点起步**的经典建盒法。

**已实现的部分**（用户后来直接点名要的：「可以加入另一个模式，自适应调整最匹配的方块并计算分数吗（无基准面）」）：

- 菜单里的「🎲 自由模式」：不给任何面，空白画布上自己画一个立方体（12 条棱），交卷后系统**反推最接近你画法的那个立方体**并打分
- 打分口径 = **自洽性**（没有标准答案，所以「对错」无从定义）：形状契合 0.45 + 家族收敛 0.25 + 远面比例 0.15 + 角点闭合 0.15
- 反推出来的立方体会在「看答案」时叠加画出来（彩线），并给出反推姿态（左右/俯仰/倾斜角、视距约几倍半棱长）
- **已实测验收**：无噪声的完美立方体反推后 min 97 / 平均 99.3；端点抖动 σ=5px 时 min 88 / 平均 91.1，与「拿标准答案打分」的 oracle（90.3）基本持平

**尚未实现的部分**（原设想里的另一半，留着以后做）：
- **实时逐条报警**：原验收标准是「能在画到第 3–4 条线时就开始报警，而不是等 12 条棱画完」。现在是一次性交卷判定，中途不给提示
- 分族 + 延长到消失点的实时可视化（Study 模式是画完整题后才显示消失点）
- 若要做：连线结束时跑一次 `fitVP` + 十字核对（两水平族 VP 是否共地平线），只报「最新这条线属于哪族、跟本族其它线是否同向」，别等 12 条

## 11. 工程教训（踩过的坑，别再犯）

- **`judge()` 里必须先评分、再 `setDock(true)` 摆布局。** 反过来（先 setDock 再评分）会让画布从全高压到一半（590px → 283px），`f` 跟着缩水 ⇒ 评分被做在被压矮的坐标系里：自由模式的反推质量下降（总分 97 → **88**）、测试里按旧 `f` 换算的「平移 30px」实际只移了 ~14px（闭合分没被催垮，`worst` 落到 `farFace` 上，卡片因此没点名「给定面」）。正解 = 「按用户实际作画的尺寸评分，再摆布局」；而 `layout()` 会用 pose 把自由模式的反推立方体重建到新尺寸，所以 `setDock(true)` 必须排在 `S.lastRes` 赋值之后。
- **改 `#stage` 尺寸不会触发 window 的 resize 事件** ⇒ `setDock()` 与 `#dockToggle` 里都要手动调一次 `layout()`，否则笔迹/题目几何与新画布尺寸对不上（笔迹存归一化坐标，所以重排不会丢，只会错位）。
- **测试自己的断言也会错（三条都真踩过）**：① `lineStraightness` 的 `perLine` 元素是 `null` 或 `{rel, len}` **对象**，不是分数 —— 量单笔要单独调 `lineStraightness([seg]).score`；② 「不计入总分」写在 `title` 属性里，`textContent` 取不到；③ 答案叠画的像素对比**必须在同一布局下做 A/B**，否则拿「判定前的满画布」比「判定后的矮画布」，会得出「答案反而更少」的假结论。
- **探针自己也会有单位 bug**：`C.idealStrokes(cube)` 返回的是**屏幕 px**，在屏幕空间平移就直接 `+30`，别写成 `+30 / cube.f`（≈0.06px，当时三项仍 100/100/100，差点误判成评分回归）。
- **`test/smoke.test.js` 的断言脚本是模板字符串，里面绝不能出现反引号** —— 在 `//` 注释里写反引号会直接终结模板字符串，整个文件变语法错误、node 报 Module 加载失败（`at Module._load`）。而且模板字符串里的 `/\d+$/` 会被吃掉反斜杠变成 `/d+$/`（断言永远失败），字符类要写成 `[0-9]`。
- **`layout()` 里重建答案立方体必须用「归一化 pose」而不是 `res.pose`**：笔迹存归一化坐标（重排后随新画布的 `f` 缩放），而 `pose.A/ox/oy` 是**旧画布的绝对像素**。用 `res.pose` 时交卷把画布压矮（590→283）⇒ 手画的线缩一半、答案原地不动，实测包围盒比 **2.08x**（理想 1.0）、中心偏 **149px**，用户一眼看出「匹配出的立方体和画的不一样」。修法 = CORE 新增互逆的 `poseToNorm(pose, f, cx, cy)` / `poseFromNorm(np, f, cx, cy)`，`S.poseNorm` 存归一化副本，`layout()` 里 `C.buildCubePose(C.poseFromNorm(S.poseNorm, S.core.f, S.core.cx, S.core.cy), w, h)`（**必须排在 `S.core = C.buildCube(...)` 之后**，归一化基准就是 `S.core` 的 f/cx/cy）。修后实测 1.00x / 0.28px。

## 12. 训练日志导出到电脑（2026-09-18 追加，已实现并真机跑通）

用户原话：「训练记录要发送到电脑，主要是给你分析用」+「不要用adb，我以后tailscale会常开的，直接传吧」⇒ **走 Tailscale/HTTP，不经 adb**。

- **`log-server.js`**（零依赖，`node log-server.js`）：HTTP 监听 `0.0.0.0:8765`（`PORT` env 可改）；`POST /*` 存 `logs/cube-log-<YYYYMMDD-HHMMSS>.json` 并追加 `logs/all.jsonl`；`GET /` 纯文本状态页；CORS `*`；8MB 上限；启动时打印本机可用地址（含 `(Tailscale)` / `(以太网)` 标注）。
- **页面侧**：训练日志页有上传框（`#upAddr` 预填 `DEFAULT_UP = '127.0.0.1:8765'` + `#upSend` + `#upMsg`）；`uploadLog()` 把 `{app, v, at, ua, records, daily}` 以 **`Content-Type: text/plain;charset=UTF-8`**（**避开 CORS 预检**）POST 到 `http://<addr>/log`，`AbortController` 8s 超时；地址存进 store 的 `st.upload`。失败提示会点名三件事（log-server 没跑 / 地址不对 / 两边 Tailscale 没开）。
- **Android 侧三处必需改动**：`AndroidManifest.xml` 加 `INTERNET` 权限 + `android:usesCleartextTraffic="true"`（Android 9+ 默认禁明文 HTTP）；`MainActivity.java` 加 `s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW)`（页面在 `https://appassets.local/` 安全源下，POST 到 http:// 会被 WebView 当混合内容拦掉）。
- **日志里存什么**（为了让复盘真的可分析）：`ts / mode / total / family / farFace / closure / straight / worst / adv / seed`，加 **`segs`（归一化笔迹 `[x1,y1,x2,y2]` 四位小数）+ `wh`（画布尺寸）+ `k`（自由模式反推视距的倒数）** ⇒ 配合 seed 能在电脑上原样重画这一局。
- **`log-report.js`**（零依赖，`node log-report.js [文件]`）：抽 index.html 的 CORE 进 vm，读 `logs/*.json` 输出总览/毛病统计+「下一阶段只修一处」/前半后半趋势/逐局明细；Normal/Daily 会用 `C.makeParams(seed,w,h)` + `C.buildCube` 重建题面并算三族方向偏差与最歪一笔。
- **口径注意**：每次「传过去」发的是**全部记录的完整快照**（不是增量）⇒ 多份日志之间会重复，`log-report.js` 按 `ts|seed` 去重且**后传的版本覆盖先前的**（后传的带 `segs`）。换电脑跑 `log-server.js` 后地址会变，平板地址框要跟着改。

## 13. 用户 2026-09-18 追加的五项需求（答案不新开页 / 左侧面板 / 稳定器显示 / 焦距可调 / 正方体锁定）—— **已全部实现**

用户原话（当作验收标准）：「显示答案时能不能不要新开一页显示，就在当前页面显示，不要变太多，分数等信息放在屏幕左侧的一个面板上，还有稳定无论开不开后面都是自由曲线，没有直线，话说焦距什么的可以设置吗，还是随机定，非自由模式有时候我画出来的不是长方体，能不能再加个开关，就是是否强制锁定为正方体这种功能，没开就是匹配到最接近的立方体（自由模式也是一样），没开的时候出现的那一个面也不一定是正方形」

**已拍板口径（用户答题确认，不再问）**：① 形状开关 = 关时**允许长方体**（给的那个面可以是长方形）、开时严格正方体，**同一个开关也管自由模式反推**；② 透视强度三档「弱/中/强」，默认「中」= 原随机行为；③ 左侧面板只为宽屏（平板/电脑）做，窄屏沿用下方面板（用户原话「我画画不在手机上，手机用不了焦点笔」）。

### ① 答案画在当前画布上，画布一个像素都不动 / ② 信息面板悬浮在左侧

用户 2026-09-18 二次澄清（推翻了第一版做法）：「其实我想要的是当前画布不动，查看答案就是在当前画布上绘制正确的答案，不动其他的任何东西，分数和解析从左侧弹出一个悬浮面板来代替（可以挡住部分画布，不放右侧是因为我的手在右侧）」。

- **第一版做错了**：当时给 `#stage` 加 `padding-left` 把画布**挤窄**，canvas 取内容盒 100% 宽高 ⇒ 宽度变小 ⇒ `layout()` 里 `S.core = buildCube(params, w, h)` 按新尺寸重建、`f` 跟着变 ⇒ **整张图缩放、位置也变**。视觉上「画面重排了」，与「不动其他任何东西」相反。窄屏那套下方面板（`--dock` + `canvas{height:calc(100% - var(--dock))}`）同理。
- **现在的做法**：画布区域**完全不碰**。`#stage` 不加 padding、canvas 尺寸不变；`#ovResult` 在 `.dock` 时变成一块**悬浮卡片**：
  `inset:10px auto 10px 10px; width:min(380px, 82vw)` + `background:transparent; backdrop-filter:none; pointer-events:none`，卡片本身 `.card{background:rgba(27,32,43,.96); backdrop-filter:blur(6px); box-shadow:...; pointer-events:auto; max-height:100%; overflow:auto}`。面板浮在画布上、允许挡住左边一条，**右手那侧完全空着**。
- **`setDock()` 里绝对不能调 `layout()`** —— layout 会按新尺寸重建 `S.core`/`S.answer`、重算投影，图就动了。现在 `setDock` 只切一个 class。收起/展开同理（只是加/去 `.collapsed`），面板收起后缩成一颗「展开」小胶囊。
- **删掉了整套 `fitDock()` / `dockNeed` / `MutationObserver` / `--dock` / `--dockw`** —— 那套是为了「按卡片内容算面板高度」，悬浮面板不需要，也正好避开了它自己的量高循环依赖。
- **底栏在结算时故意留着**（`showOverlay(id, keepBar)`，`judge()` 传 `keepBar = true`）：底栏一藏 `#stage` 就变高、canvas 盒子跟着变，图会被拉伸/错位。代价是结算页还能看到那排工具按钮（它们的 handler 都被 `S.screen === 'play'` 挡着，点了没反应）—— 用「画布绝对不动」换的，值。主菜单 / 训练日志 / 每日锁住仍然照旧隐藏底栏。
- **验收断言（冒烟测试）**：交卷后 `cv.clientWidth === wBefore && cv.clientHeight === hBefore`（分两条测）；面板 `left >= canvas.left` 且 `right < canvas.left + canvas.width * 0.75`；收起/展开后画布尺寸**依然不变**。

### 面板位置：默认贴左上角 + 可拖动（2026-09-18 追加）

用户原话：「悬浮面板能不能在往左边靠一点，而且做成可拖动的」。

- **默认位置**从 `left:10px; top:10px` 改成 **`left:4px; top:4px`**（相对 `#stage`）；位置本身由 JS 的行内 `left/top` 接管（CSS 里写 `inset:auto` 再给一个默认值）。
- **拖动**：面板左上角新增一颗 **`#dockGrip`（「⠿ 拖动」）**，和「收起」并排放在 `#dockBar` 里。
  - `pointerdown` 记录「按下点相对面板左上角的偏移 `dx/dy`」+ `setPointerCapture`（手指移出面板也还跟着）；`pointermove` 里 `placeDock(e.clientX - stageLeft - dx, e.clientY - stageTop - dy)`；`pointerup` 存盘。
  - `placeDock(x, y)` 的夹取**故意放得很松**：面板可以拖出画布右/下边缘、也可以往左/上顶出去，只保证**至少 `DOCK_KEEP = 44` px 留在画布内**（`DOCK_KEEP - panelW ≤ x ≤ stageW - DOCK_KEEP`，y 同理）。
    - 用户原话：「我就说怎么拖不出去，原来是你写了限制，能不能拖动范围不做限制啊」—— 第一版是 `0 ≤ x ≤ stageW - panelW`（面板必须整个在画布内），确实太紧了。
    - 保留这 44px 是**保险而不是功能限制**：全放开的话一甩就能把面板拖到屏幕外，再也抓不回来（`body{overflow:hidden}`，拖出视口的部分不可见也点不到）。真要连这个也去掉，把 `DOCK_KEEP` 改成 0（或者加个「长按把手复位到左上角」）。
  - 收起状态下不响应拖动（`placeDock` 直接 return null）。
- **持久化**：存进 `store.opts.dockXY = {x, y}`，**存的是归一化比例**（相对 `#stage` 宽高），所以换尺寸/旋转后用 `repositionDock()` 乘回当前尺寸还在「相对同一个地方」；默认 `{0,0}`。
  - `resize` 处理器里也调 `repositionDock()`（重新按比例摆 + 重新夹边界）。
- **卡片高度上限**从 `max-height:100%` 改成 **`max-height:calc(100dvh - 150px)`**：`#ovResult` 现在是 `height:auto`（跟着内容走），百分比 max-height 在父级高度 auto 时会失效成 none，卡片就不再滚动了。
- **不碰画布**：拖动只改面板自己的行内 `left/top`，**绝不调 `layout()`**（调了图就重排了）。
- **验收断言（新增 6 条）**：`#dockGrip` 存在；面板默认贴画布左上角（`|panel.left - canvas.left| < 6`）；拖 `+100,+50` 后位置确实跟着走（误差 < 4px）；拖动**不影响画布尺寸**；`dockXY` 真的落进 localStorage；能拖回左上角（证明被夹在画布范围内）。测试跑完会把 `dockXY` 拖回 `{0,0}`，免得影响下一次运行。

### ③ 稳定器显示 bug（真 bug，已修）

- 症状：稳定器开关开不开，看到的都只有自由曲线。
- 根因：`drawStrokes()` 里 `if (s.trail && s.trail.length >= 2)` **无条件优先画手绘轨迹**，而稳定器只改了逻辑端点 `x1y1/x2y2` ⇒ 永远看不到拉直后的线。
- 修法：笔迹对象加 `stab: !!seg.stab`（落笔那一刻稳定器是否真生效），分支改成 `if (s.trail && s.trail.length >= 2 && !s.stab)`。

### ④ 透视强度三档（焦距现在可以调了）

- `PERSP_LEVELS = { weak: { lo: 9.0, hi: 13.0, farMax: 0.90 }, mid: { lo: 4.2, hi: 8.8, farMax: 0.80 }, strong: { lo: 2.5, hi: 4.2, farMax: 0.80 } }`（`mid` 与历史行为逐位一致）。
- `makeParams(seed, w, h, opts)` 接 `opts.distRange` / `opts.farMax`，`dist = dr[0] + rnd()*(dr[1]-dr[0])`；`buildCube` 的退化过滤从硬编码 `> 0.80` 改成 `> num(params.farMax, 0.80)`。**「弱」档必须放宽 farMax 到 0.90** —— 实测 dist 摇到 10 以上时近/远面积比仍被 0.80 卡在 0.78，跟「中」几乎没区别。
- 三档实测（seed 20260918）：weak dist 8.78、strong dist 3.90 / 近远比 0.594。

### ⑤ 强制锁定正方体 / 允许长方体

- **出题侧**：`buildCube(params, w, h)` 读 `params.edges`（缺省 `[1,1,1]`），cam 顶点从 `rot(p)` 改成 `rot([p[0]*E[0], p[1]*E[1], p[2]*E[2]])`。**camDirs 仍用单位轴旋转** —— 把轴拉长不改变方向，所以消失点/家族归类/评分口径完全不受影响。
- `makeParams` 在 `opts.cubeLock === false` 时多消费 3 个随机数摇棱长，`p.edges = [e0,e1,e2] / max`。**比例夹在 0.62~1**（早期写的 0.58~1.55 会摇出 0.42 的板子，探针实测那种形状反推直接失败 `resid = Infinity`）。副作用：开了长方体后同一种子的题会变（多消费随机数），同一设置下同种子仍同题。
- **自由模式侧**：`freeShape` / `buildCubePose` 走新增的 `freeScale(p, pose)`（`[p[0]*sx, p[1]*sy, p[2]]`，**sz 恒为 1 当尺度规范**，整体缩放由 A 吸收）；`poseToNorm`/`poseFromNorm` 一并搬运 `sx/sy`；`fitCube` 读 `opts.cubeLock === false` 得到 `cuboid`，在 `descend()` 的块坐标下降里把 `sx/sy` 加进 `keys`（初始步长 **0.25**、stall 上限 **6**，边界 `CUBOID_MIN = 0.40` / `CUBOID_MAX = 2.50`）。`scoreFree` 本来就 `fitCube(strokes, w, h, opts)`，`opts.cubeLock` 自动透传。
- **粗扫网格（4 维、1920 候选）故意不加 sx/sy** —— 再乘两维会直接爆掉；从正方体出发的连续下降足够覆盖 [0.4, 2.5] 的棱长比。
- **自由模式的隐藏 core 永远用正方体**（`makeParams(..., cubeLock: S.free ? true : S.cubeLock)`）：那个 core 只当 `toNorm/toScreen` 的坐标系用、用户根本看不到（自由模式画布是空的）；用户画成什么形状，由 `fitCube` 按 `S.cubeLock` 去反推。**顺带修掉一个冒烟回归**：隐藏 core 也变成长方体后，测试画的「完美立方体」其实是长方体，反推不出来，自由模式总分从 97 掉到 **52**。
- **探针实测（`probe_cuboid.js`，用完已删）**：正方体笔迹下放开 sx/sy **不会**让拟合变差（6 个种子 total 98~99，与锁定档持平）；长方体笔迹下放开明显更好（73→77 / 89→100 / 78→86），反推出的 `sx/sy` 与真棱长比大体对得上。

### 设置持久化

- `S.persp = 'mid'` / `S.cubeLock = false`；新增 `loadOpts()` / `saveOpts()` / `syncOpts()`，存进同一个 store（`LS_KEY = 'cube-challenge/v1'` 的 `opts` 字段；老数据没这个字段时兜默认值）；boot 时 `loadOpts(); syncOpts();`。地址框那套 `st.upload` 的写法照旧。
- 菜单卡片里新增设置行：透视强度三个 `.seg[data-persp]`（弱 / 中 / 强）+ `#optLock` 形状开关（文案「不限 · 可以画成长方体」/「锁定为正方体」）。

### 测试与产物

- `node test/score.test.js` **60** · `test/free.test.js` **34** · `test/dragline.test.js` **115** · `test/smoke.test.js` **138**（127 → 138）。新增 11 项：三档按钮存在 / 默认「中」/ 形状默认「不限」/ 点「强」生效 / 点形状开关生效 / 两项都落进 localStorage / 锁定时 `params.edges` 为空 / 「强」档 `dist` 落在 3.5~4.3 / 调回默认后复原 / 不锁定时 `edges` 真的不全等 1；另有三条停靠布局断言从「画布变矮、面板在下方」改成「画布变窄、面板在左侧、高度基本不变」。
- APK 已重建：`dist/cube-challenge.apk` **64.8 KB**（`assets/index.html` 127.2 KB），签名 v2/v3 通过。
- ⚠️ **仍未在真机上验这一版**：左侧面板在平板横屏下的实际观感、两项开关在触屏上的点选手感、以及「弱」档在真机上消失点跑到很远时好不好画。

## 14. 稳定器的语义修正 + 手势与键盘（2026-09-18 追加，已实现并真机验过）

用户原话：「稳定开不开还是没区别，还有我希望自由线模式下不用显示直线，直接显示我画下的线，直线预览是画直线用的，而且我希望能用双指撤回和三指重做，还能接收键盘快捷键」。追问后用户界定：「稳定不是打开了就拿来画直线用的吗，就是直线模式，关掉就是自由线模式」；预览口径用户选的是「画我手指的真实轨迹」。

### ★ 真 bug：直线模式被「吸附」吃掉（这就是「开不开没区别」的根因）

- 旧 `dragSegment(d)`：`if (end.hit) return { a: a, b: end.p, stab: false };` —— **手指端点一旦吸到角点/线头就先返回 `stab:false`**，而 `drawStrokes()` 只在 `s.stab` 为真时画直线。于是「吸到角点」的那些线全退回手绘曲线 ⇒ 开关看起来完全没生效（用户实测）。
- 修法：把「有没有吸到」和「是不是直线模式」彻底分开。新 `dragSegment` 返回 `{a, b, straight}`，`straight = S.stab`：
  - 直线模式（`S.stab` 开）：先 `fitDragLine(a, d.pts)` 拟一条直线，**拟成功就直接返回直线**（端点再 `snapInfo(fit).p` 吸一次以便接角）；只有拟合退化失败才退回原始点。
  - 自由线模式：`b = snapInfo(d.raw).p`（吸附照旧优先），`straight: false`。
- 笔迹对象字段从 `stab` 的语义改成「这笔落笔时是不是直线模式」（`stab: !!seg.straight`），`drawStrokes()` 的门没变：`if (s.trail && s.trail.length >= 2 && !s.stab)` 画手绘轨迹，否则画直线。

### 显示口径（按用户选择）

- **自由线模式（默认）**：拖动过程中**画手指真实轨迹**（原来是起点→当前点的虚线直线），落笔后也画轨迹 —— 所见即所得，没有任何"直预览线"。
- **直线模式**：拖动时画那条虚线直线，另外用 `rgba(255,255,255,.20)` 淡淡补一层手指轨迹（看得见"手去了哪、线落在哪"）。
- 两种模式下**评分用的都是拟合直线**（`x1y1x2y2`），区别只在显示。
- 按钮文案 `稳定 开/关` → **`直线 开/关`**（用户就是这么理解的，写着"稳定"反而看不出是模式开关）。

### 撤销 / 重做

- 原来只有撤销（`S.strokes.pop()`），**没有重做**。新增 `S.undone` 栈 + `doUndo()` / `doRedo()`（都做 `S.screen === 'play' && !S.showAnswer` 守卫）；底栏加 `#btnRedo 重做`。
- **画新的一笔会清空 `S.undone`**（`endDrag` 里 push 之后 `S.undone = []`）；「清空」按钮也清空重做栈；`beginRound` / `backToMenu` 重置 `S.undone`。

### 手势：双指轻点撤销 / 三指轻点重做

- 监听 `touchstart` / `touchmove` / `touchend` / `touchcancel`（都 `{passive:true}`），用 `S.gest = {n, x, y, t0}` 记状态，用 `S.touchN` 记当前几根手指。
- **要求「轻点」而不是「手指一落下就触发」**：位移 < `GEST_MOVE`、时间 < `GEST_MS`。理由 —— 画线时手掌/另一根手指很容易蹭到屏幕，一落下就撤销会把刚画的那笔弄丢。
- **阈值从 36px / 700ms 放宽到 `GEST_MOVE = 72` / `GEST_MS = 1200`**（用户报「有时候双指检测不灵敏」）。放宽的依据：真机上两根手指是**先后**落下的（差几十毫秒），先落那根早就开始漂了，**两指中点随便就飘 30~50px**；而且慢慢按的两指轻点轻松超过 0.7 秒。旧阈值会把这些全判成「滑动」→ 静默不响应。
- **监听挂在 `window` 上而不是 canvas 上**：手指落在画布边缘外一点点、或停在底栏上时，canvas 根本不触发 touch 事件，手势就漏掉了。
- 判定时机改成「**手指一少就判定**」（`e.touches.length < S.gest.n`），不再死等全部抬起 —— 抬手快慢不一的时候响应更干脆。
- `pointerdown` 加守卫 `if (S.gest || S.touchN >= 2) return;` —— **第二根手指也会发 pointerdown**，不挡住的话两指滑动会悄悄生成一条线。
- 第二根手指落下的瞬间 `S.drag = null`：取消正在画的那一笔，免得留下半截线。
- **手势生效时闪一个「撤销 / 重做」小提示**（`#toast`，700ms）：不然动作发生了人也不知道，「没反应」和「撤销了但看不出来」完全是两回事。

### 键盘（桌面 / 平板蓝牙键盘）

`Ctrl+Z` 撤销 · `Ctrl+Shift+Z` 或 `Ctrl+Y` 重做 · `Enter` 交卷 · `Esc` 回主菜单 · 主菜单下 `1-5` 切模式（5 = 训练日志）。原来只有 `Ctrl+Z` / `Enter` / `1-4`。

### 测试与产物

- `node test/score.test.js` **60** · `test/free.test.js` **34** · `test/dragline.test.js` **115** · `test/smoke.test.js` **155**（138 → 151 → 155）。新增 17 项：直线/自由线两种模式各自的 `dragSegment` 行为、**「直线模式下端点吸到目标也照样给直线」**（专门钉住上面那个 bug）、双指轻点撤销 / 三指轻点重做 / **双指「滑动」不算轻点**（不撤销）、**多指按着时 pointerdown 起不了笔**、**抖 28px + 按 0.9 秒仍算轻点**（钉住放宽后的阈值）、手势提示 toast、画新笔清空重做栈、`Ctrl+Z` / `Ctrl+Shift+Z` / `Ctrl+Y` / `Esc` / `5`。
- 踩到的测试坑：合成 `pointerdown` + 原地 `pointerup` **不会落笔**（`endDrag` 有 `>= 6px` 的落笔门槛），要先 `pointermove` 一段再抬手。
- APK 已重建：`dist/cube-challenge.apk` **64.8 KB**（`assets/index.html` 131.3 KB），签名 v2/v3 通过，**已 `adb install -r` 装到 Xiaomi Pad 7 并点开验过**：底栏 `撤销/重做/清空/吸附 开/直线 关` 都在，「直线」点一下变绿「直线 开」，两种模式各画一笔都正常、logcat 无崩溃。
  - ⚠️ 触屏**多指**手势和键盘这两项**在真机上没法用 adb 验**（`input swipe`/`input tap` 只能合成单指，也没有外接键盘），只在无头浏览器里用合成的 touch 事件验过。

## 15. ★ 笔迹相对手指偏移十几像素 —— 位图尺寸与 CSS 盒子不一致（2026-09-18，真机反馈，已修）

用户原话：「笔的位置偏离，在我手指正上方十几像素处」。

- **根因**：`cv.width/height`（位图）只在 boot 和 window `resize` 里由 `layout()` 设置。但 `#bottom` 底栏一显一隐，`#stage` 高度就变（654 ↔ 590），**window 的 resize 事件不会因为 DOM 内部尺寸变化而触发**。于是位图还是按主菜单那版（stage 高）画的，CSS 盒子已经变成题目那版 ⇒ 浏览器把整张位图**拉伸**着填进盒子 ⇒ 位图坐标 ≠ CSS 坐标。
  - 具体到这条路径：主菜单底栏**藏**着（stage 高 654，位图 654 高）→ 点「学习模式」→ `hideOverlays()` 让底栏**出现**（stage 缩到 590）→ 位图没重建 ⇒ y 方向整体乘 `590/654 ≈ 0.902`。手指在 y=150，线画在 135（差 15px）；越往下差得越多。与用户描述的「正上方十几像素」完全对得上。
- **修法（两层）**：
  1. `showOverlay(id, keepBar)` 末尾**同步**调一次 `layout()` —— 这是确定性的、可测的那一层；
  2. 外加一个 `new ResizeObserver(function () { layout(); }).observe(cv)` 兜底（旋转、软键盘、其它任何让 canvas 盒子变化的因素）。
  - **为什么两层都要**：无头浏览器里 `ResizeObserver` 和 `requestAnimationFrame` 一样**根本不跑**，只靠它这个 bug 就测不出来。canvas 的 CSS 是 `width:100%;height:100%`，由父容器决定，所以改位图不会反过来触发 observer，没有反馈环。
- **验收（`test/smoke.test.js` 两条新断言）**：
  - `位图与 CSS 盒子同比例` —— 实测 `位图 840x590 / CSS 840x590 ⇒ 1.000 vs 1.000`（被拉伸时两个比值会不等）。
  - `手指按在哪、线就落在哪` —— 合成 pointerdown(200,150) → pointerup(400,300)，断言 `screenSegs()` 最后一条的端点就是这两点；实测 `(200,150)→(400,300)` 一点不差。
  - **真机复验**：`adb shell input swipe 1600 1000 2200 1400`（先关吸附），截图里那条线正好落在预览图 (489,306)→(672,428)，即物理 (1600,1000)→(2200,1400) —— 修复前会落在 y≈276/386。
- **教训**：**画布类应用里，「位图尺寸」和「CSS 盒子尺寸」必须永远一致**，而改 DOM 显隐导致的尺寸变化**不会**触发 window resize。以后任何会改变 `#stage` 尺寸的改动，都要确保 `layout()` 被同步调用（或者依赖 ResizeObserver，但别指望无头测试能覆盖）。

## 16. 无限画布 + 多指浏览 + 小键盘快捷键（2026-09-18 追加，已实现并通过 393 项测试）

用户原话：「这个软件不支持撤回和重做的快捷键，你去kb里面看一下我那个16键小键盘用的是什么快捷键，然后把撤回和重做的快捷键加进去（不用做成按钮），还有当前消失点被限制在屏幕内，和正确的位置不一样，能不能做成无限画布的形式，还有能不能做出板绘中双指控制画布大小，旋转，位置的功能（注意和撤回的手势不要打架），做成无限画布可能很多要重构，但是尽量保留当前功能，还有我想要直线开的时候不仅有直线指示器，画出来的也是直线」。

### ★ 快捷键不生效的真凶：WebView 没有焦点（不在页面里）

- 键位早就对了。KB `F:\knowledge-base\tech-notes\painting\hipaint-shortcuts.md:70-71` —— 16 键宏键盘 **键1 = `Ctrl+Z` 撤回、键2 = `Ctrl+Shift+Z` 重做**（与 HiPaint 官方一致），页面里也一直有这两个 handler。
- **根因**：`WebView` 默认不是「可获焦」的 View，触摸模式下更不会自己去要焦点；而**硬件按键事件只派发给当前有焦点的那个 View**。没焦点 ⇒ 事件连 WebView 都进不去 ⇒ 挂在 window/document 上的 `keydown` 永远不会被调用。
- **修法（`F:\Projects\cube-challenge\android\src\com\cubechallenge\app\MainActivity.java`）**：`setContentView(web)` 之后补三行 —— `web.setFocusable(true)` + `web.setFocusableInTouchMode(true)` + `web.requestFocus()`；再加一个 `onWindowFocusChanged(boolean)` 覆写，每次窗口重新拿到焦点都补要一次。
- **页面侧兜底**：`canvas` CSS 加 `outline:none`、`<canvas id="cv" tabindex="0">`、boot 和每次 `pointerdown` 里各 `cv.focus()` 一次（鼠标点过页面之后键盘就能用）。
- **监听改挂 `window` + 捕获阶段**（`window.addEventListener('keydown', fn, true)`）：捕获阶段先于冒泡，能抢在 WebView 自带的 `Ctrl+Z` 处理之前拦下来；挂 `window` 而不是 `document`，是为了 `window.dispatchEvent(new KeyboardEvent(...))` 这种合成事件也命中（**自动化测试就是这么验快捷键的** —— 挂 document 时 6 条测试直接红）。
- 新增 `Ctrl+0` / `0`（画图状态下）复位视角。

### ★ 消失点「和正确位置不一样」：不是消失点被夹了，是画布出不去

- `buildCube`/`assembleCube` 里消失点**从来没被夹过**：`vp = { x: cx + f * dv[0] / dv[2], y: cy - f * dv[1] / dv[2] }`，本来就可能落在画布外几千像素。被夹的是**显示**（`clipToCanvas` 把十字标记搬到边上了）。用户之前报的「被限制在屏幕内」就是这个。
- 正解不是把消失点拉回来，而是**让画布能推过去**。加一层视图变换 `S.view = { k, rot, dx, dy }`：`viewOf(p) = o + k·R(rot)·(p−o) + (dx,dy)`，`baseOf` 是其逆，`o = {W()/2, H()/2}`。恒等时与旧行为逐位一致。
- **两层坐标必须分清**：
  - **基准层 base** = `S.core` 的屏幕系（`cx + f·x`）—— 立方体、消失点、笔迹的归一化坐标都活在这一层；
  - **视图层 view** = 眼睛看到 / 手指摸到的像素 —— 渲染与命中判定用这一层。
  - `toScreen(p) = viewOf(baseFromNorm(p))`；`toNorm(x,y) = normFromBase(baseOf({x,y}))`。这两条是唯二的桥，所以下游（吸附、拖拽预览、命中、绘制）自动跟着走。
- **打分必须在基准层做**：新增 `baseSegs()`（归一化 → 基准，带 `stab`/`trail`），`judge()` 改用它；`__cube.scoreNow/scoreFreeNow` 也改成 `baseSegs()`。`C.score` 拿 `S.core` 比、`C.scoreFree` 在 `W×H` 视口里反推，**两者都只认基准层** —— 喂进被平移缩放旋转过的屏幕坐标，判分就会随「你看答案时把画面转了多少」而变。
- **验收不变量**：缩放 1.7x → 2.4x → 0.35x + 旋转 2.1 rad + 平移 900px，`scoreNow().total` 六位小数完全相同；改视角不会改动 `S.strokes` 一个字节。
- 其余要过 `viewOf` 的地方：`nearCorners()`、`drawAnswer()` 里的 `c` / `vp` / `cube.screen[e.i]` / `cube.screen[e.j]`。
- **视野离开原位时**新增 `#viewChip`（右上角「视角已移动 · 点此复位」胶囊，`viewIsHome()` 为真就隐藏）+ 复位后画一帧不再画点阵。`resetView()` / `paintViewChip()`。
- 点阵地面 `drawGrid()`：锚在**基准层**、步长 64px、`rgba(255,255,255,.085)`、单条 path 批量 `ctx.rect` 一次 `fill`；`viewIsHome()` 时不画，视野跨度过大（> 42 步）也不画 —— 否则缩到很小时会糊成噪点。

### 双指浏览 vs 双指轻点撤销：靠「动没动」区分，绝不打架

- 双指有两种意思：**轻点不动 = 撤销**；**动起来 = 平移/缩放/旋转**。手指落下时先假定是轻点，一旦超过阈值就**升级**成浏览手势，并 `S.gest = null` —— 清掉之后 `touchend` 那套轻点判定彻底不会触发，撤销不可能误伤。
- **阈值必须比「轻点」的容差更宽**，否则真机上两指先后落下的自然漂移会被当成平移（实测：两指轻点漂 28px 是常态，最初取 `NAV_MOVE = 12` 时那两条测试直接红）。最终 `NAV_MOVE = 56`（夹在「抖动上限」和 `GEST_MOVE = 72` 之间）、`NAV_SPREAD = 20`（**绝对像素**，不是百分比 —— 两指轻点时刻距也在抖，百分比会一碰就触发）、`NAV_ROT = 8°`、`ZOOM_MIN = 0.22`、`ZOOM_MAX = 9`。
- 更新公式（增量，避免慢慢拖久了积累漂移）：`M' = prevMid + z·R(dr)·(M − prevMid) + (curMid − prevMid)`，其中 `M = o + (dx,dy)` 是视图对中心的映射点；`nk = clamp(k · d/pd)` 且 `z = nk / k`（**夹到上下限之后用实际生效的 z**，不这么写贴边时画面会漂）。
- **`touchstart` 去掉了 `S.showAnswer` 的早退** —— 看完答案正是最需要把画面推过去看消失点的时候。
- **★ 又是坐标系的坑（真 bug，测试抓出来的）**：`touch2Info` 原先直接用 `clientX/clientY`，而视图变换（`viewOf`/`baseOf`/`oCenter`）全活在**画布局部坐标**里。平移只看增量、原点怎么定都无所谓（所以平移那条测试一直是绿的）；但缩放和旋转是**绕两指中点**做的，中点带不带 rect 偏移会差出整整一个 `(left, top)` —— 表现为「一捏就顺手把画面平移了几十像素」。修法 = 和 `evPos` 用同一套换算，减掉 `cv.getBoundingClientRect()`。
- 三指轻点重做不受影响（浏览手势只对「恰好两根手指」生效）。

### 直线模式（这一条上一轮已修，本轮回归确认）

`screenSegs()` 必须把 `stab` 一起拷过去（漏掉它 ⇒ `!s.stab` 恒真 ⇒ 永远画手绘轨迹 ⇒「预览是直线、落笔变回曲线」）；`dragSegment()` 在 `S.stab` 时 `var fit = fitDragLine(a, d.pts) || d.raw;` —— **拟合退化就用「起点 → 落点」这条弦兜底，直线模式的承诺是永远给你直线**。

### 测试与产物

- `node test/score.test.js` **60** · `test/free.test.js` **34** · `test/dragline.test.js` **115** · `test/smoke.test.js` **184**（155 → 184，新增 29 项）。
- 新增的 15 条视图断言：默认视角是原位 / `viewOf ∘ baseOf = 恒等`（含画布外的点）/ 四千像素外的点能精确带回来 / **三个极端视角下 `scoreNow().total` 完全不变** / 改视角不动笔迹 / 双指拖动 = 平移且**绝不撤销** / 平移量 = 中点位移 (+120,+80) / 手指中点底下的点一直跟着中点 / 双指张开 2 倍是**绕两指中点**放大 / 双指转动 −45° 绕中点 / 狂放有上限 9 / 狂缩有下限 0.22 / 视角离开原位时胶囊出现 / 复位后胶囊收起且能画一帧。
- APK 重建见 §17。

### 看答案时也要能推画布（2026-09-19 追加，用户实测反馈，已修）

用户原话：「看答案时就无法移动画布了，把查看答案时双指移动加回来，并且单指滑动改为移动画布」。

- **根因**：`judge()` 里有一句 `S.screen = 'result';`（把状态从 play 切走），而 `touchstart` 与 `pointerdown` 的守卫都写成 `if (S.screen !== 'play') return;` ⇒ **交卷之后双指、单指全都推不动**。看答案恰恰是最需要推的时候（真机实测见过消失点在 **2999px** 外）。
- **修法**：新增 `canPan()` = `!!S.core && (S.screen === 'play' || S.screen === 'result')`，两处守卫改用它。主菜单 / 训练日志 / 整局总结页仍然不给推。
- **单指平移（只在看答案时）**：这时候反正画不了线（`S.showAnswer` 已经挡住落笔），单指是空闲的。新增 `S.pan = { id, x, y }`：`pointerdown` 里 `if (S.showAnswer)` 就走平移分支（`setPointerCapture` + 记起点）；`pointermove` 里 `S.view.dx += mp.x - S.pan.x`（**平移分量在缩放/旋转之后才生效，所以手指移多少画面就移多少，与当前 k / rot 无关**）；`pointerup` / `pointercancel` 清 `S.pan`。
- **优先级**：第二根手指落下时 `S.pan = null`，让位给双指浏览手势；画图阶段单指**仍然画线**（有反面对照测试钉住）。
- **真机验证**：学习模式 → 画一笔 → 看答案 → `adb shell input swipe 2400 900 2850 1300 500`（单指）⇒ 立方体、12 条棱、虚线消失点射线、「最该修的一笔」标签**整体一起移动**，右上角冒出「视角已移动 · 点此复位」胶囊，左侧面板不动，**没有多画出一笔**。
- 新增 8 条测试（184 → **192**）：交卷后进入 result 且 `canPan()` 为真 / 看答案时双指拖动平移 (+60,+40) / 看答案时单指拖动平移 (+140,+100) / 单指拖动不会画出新笔 / pan 状态清干净 / **画图阶段单指依然是画线且视角没动**。

### ★ 构造线原来是从「画布正中心」发出去的（2026-09-19 追加，用户提问后已改）

用户原话：「三条消失点连线中心的那个点和立方体的角没对准，是你故意设计的还是bug」。

- **不是画错，是设计错了。** 旧代码 `drawAnswer()` 里是 `var c = viewOf({ x: cube.cx, y: cube.cy });`，而 `buildCube` 里 `cx = w / 2; cy = h / 2` —— 那是**画布正中心**，跟立方体没有任何几何关系。三条虚线从那儿发散出去，那个「扇心」看着就像该对准立方体的某个角。消失点的定义是「这一族所有棱**延长后**交于一点」，从画布中心拉线在几何上毫无意义。
- **改成逐棱延长**：对每一族 `i`，遍历 `cube.edges` 里 `e.family === i` 的那 4 条棱，取「离消失点更近的那一端」作为起点，朝 `vp` 画虚线（`onScreen` 时直接画到 vp，否则用 `clipToCanvas(from, vp)` 截到画布边缘）。四条同族的棱于是实打实地收拢到同一个十字上。虚线改成 `COLOR[i] + '70'`、`lineWidth = 1.2`（12 条比原来的 3 条密，得压淡一点）。
- **标签落点**改用**8 个投影顶点的 2D 重心 `cen`**（`clipToCanvas(cen, vp)`）与到 `cen` 的距离 —— 至少是立方体自己的点。原来用的是画布正中心，那个 `cube.cx/cy` 从此在 `drawAnswer` 里彻底不再出现。
- **新增几何断言**（钉住的正是消失点的定义）：对全部 12 条棱，算「本族消失点到该棱所在直线的垂距」（叉积 ÷ 棱长），实测 **maxPerp < 0.5px**。这条断言保证「逐棱延长」画出来的方向真的会收在十字上。
- 测试 192 → **193**。

### 缩放下限改成按题计算 + 每轮自动复位（2026-09-19 追加，用户实测反馈）

用户原话：「可缩放范围再扩大一点（至少要包括同时看到三个消失点的倍率），还有开始绘制时视角自动复位」。

- **旧的 `ZOOM_MIN = 0.22` 是拍脑袋的常数**，有些题缩到底也看不全三个消失点（真机实测见过 2999px 外的消失点）。
- **新做法：`zoomFloor()` 按当前这一题算**，不是常数 —— 取「8 个顶点 + 3 个消失点」的外接圆（以质心为心，`R = max|p − 质心|`），把半径 `R` 的圆塞进画布**较窄的那条边**所需的倍率就是下限：`fit = min(W, H) / (2R) × 0.92`。
  - **用外接圆而不是轴对齐包围盒**：圆与旋转无关，所以「转着看也装得下」。
  - 返回值 `max(0.005, min(ZOOM_FLOOR_CAP=0.05, fit))` —— 即最多允许缩到 0.05（比原来的 0.22 宽 4.4 倍，够用了），题目更极端时按算出来的 `fit` 走，**永远刚好装得下**。
  - 于是「一定能同时看到三个消失点」是**算出来的保证**，不是靠把常数调小碰运气。
  - `navApply` 里的夹取从 `Math.max(ZOOM_MIN, …)` 改成 `Math.max(zoomFloor(), …)`。
- **缩放上限 `ZOOM_MAX` 从 9 放宽到 16**，方便凑近看某一个角、某一条棱差了多少。
- **每轮开始自动复位**：`beginRound()` 里调 `resetView()`。不然上一轮为了看消失点把画面推到很远/缩得很小，下一轮一出题就是那个怪视角，连题目在哪儿都找不到。`resetView()` 顺带清 `S.nav` 与 `S.pan`。
- **新增 4 条测试**（193 → **197**）：狂放上限 = 16 / 狂缩停在 `zoomFloor()` 上 / **缩到下限、把质心挪到画布中心后，11 个点全在画面内（0/11 出界，`k = 0.05`，画布 840×590）** —— 这条断言就是「至少能同时看到三个消失点」本身 / **开新题时视角自动复位**。
- **真机验证**：学习模式 → 看答案 → 单指把画面推走（出现「复位」胶囊）→ 点「换一题」⇒ 新的一题**居中在原位**出现，胶囊消失。
- 同时把一处陈旧断言修正：`「视角离开原位时冒出复位胶囊」` 原来依赖前面测试残留的状态，现在自己先 `setView` 推走再断言（自带前置，不看别人脸色）。

## 25. ★ 电脑版手感三件事：画布放大 + 空格拖拽平移 + Ctrl 滚轮旋转（用户 2026-09 提的，已做）

### 用户原话
> 画布大小调一下，现在太小了，还有移动用空格拖拽，缩放用滚轮，旋转用ctrl滚轮

### ① 画布太小 —— 根因就一个数字
- `#app{…max-width:860px;margin:0 auto}`：不管窗口多大，整个应用死卡在 **860px** 宽（1080p 显示器上只占中间一条；平板逻辑视口约 1230px 也只占七成，截图里两侧那两条黑边就是它）。
- 改成 **1400px**：手机/平板本来就比 1400 窄 ⇒ **只对宽屏生效**；`#stage` 是 `flex:1` 会跟着变宽，`layout()` 按新尺寸重算 canvas，投影 `f = FILL·min(w,h)/span` 随之变大（宽度不再是限制边时立方体还额外放大约 10%）。
- 加了一条断言（`test/smoke.test.js`）：「宽屏下画布能铺开（`#app` 宽度上限 >= 1200px）」—— 防止以后又改回 860。

### ② 平移 = 空格 + 左键拖动
- `pointerdown` 的平移判据从 `S.showAnswer || e.button === 1 || e.button === 2` 变成再加一条 **`S.spaceDown`**。
- `S` 新增字段 `spaceDown`，由 `keydown` 里 `k === ' ' || e.code === 'Space'` 置真、`keyup` 置假；**播放中按空格 `preventDefault()`**（否则页面/菜单会跟着滚）。松开空格时顺手 `S.pan = null`：正拖着也当场停住，不留半截状态。
- ★ **必须有 `window.addEventListener('blur', …)` 复位**：Alt+Tab / 点别的窗口时 `keyup` 收不到，切回来还当「按着空格」，左键一拖就成平移 —— 用户会以为「怎么画不了线了」。
- 光标反馈 `paintCursor()`：按着空格 `grab`、拖的时候 `grabbing`、平时落回 CSS 的 `crosshair`。这不是装饰 —— 一眼能分出「这一拖是移动画面还是画线」。
- 中键/右键拖动**继续保留**（§18 的老写法；给没看说明的人留条后路）。

### ③ 旋转 = Ctrl + 滚轮
- `wheel` 里 `if (e.shiftKey)` → `if (e.ctrlKey || e.metaKey || e.shiftKey)`：Ctrl 是用户指定的，**Shift 留作别名**（§18 那版就是 Shift，旧肌肉记忆和旧说明书都还能用）。
- `{ passive: false }` + `preventDefault()` 必须留着：否则 Ctrl+滚轮会触发**浏览器自己的页面缩放**（那本来是它的默认用途）。
- 已知副作用：macOS 触控板双指捏合会伪装成 `ctrlKey: true` 的 wheel ⇒ 在 Mac 上捏合变成旋转（Windows 上无此问题；本项目交付的就是 Windows 电脑版，先不为它加分支）。

### 测试
- `test/smoke.test.js` **261 → 270**（+9）：画布上限 / Ctrl+滚轮旋转 / Ctrl+滚轮只旋转不缩放 / Shift 别名仍可用 / 空格进入平移模式 + 光标 grab→grabbing / 空格拖动平移 (+80,+80) 且不画线 / 松开空格退出 / 松开后左键立刻恢复画线 / window blur 复位。
- **反向验证**：把这三处改回去（`max-width:860px`、去掉 `S.spaceDown` 判据、wheel 只认 shift），冒烟 **265 通过 / 5 失败** —— 挂的正是这 5 条（画布上限 1 条、Ctrl 旋转 2 条、空格平移 2 条）✓
- 全量：`score` 60 · `perfect` 23 · `free` 34 · `dragline` 115 · `flash` 13 · `smoke` **270**。

### 产物（本次）
- `dist\cube-challenge.apk` 100.8 KB、`dist\cube-challenge-desktop.zip` **83.5 KB**、`dist\cube-challenge-desktop-friend.zip` **83.4 KB**（朋友版照旧只差 `UPLOAD_ON` 那一行）。
- 自己版本三份 html 逐字节一致 = `FBFF330101D370DAC4B71614441B7928B9E4C615B411C2D9D539FBA5A9829D56`（230049 字节）。
- 桌面已更新：`D:\Desktop\立方体挑战.html`（自己的版本）+ `D:\Desktop\立方体挑战-给朋友.zip`（朋友版）。
- 说明书 `desktop-src\使用说明.txt` 的「操作（鼠标）」同步成新键位（Ctrl+滚轮 / 空格+左键拖动），并已重打进两个 zip。

## 24. ★ 「发给朋友的版本」：一个开关删掉成绩上传，自己的版本留着（已做）

### 用户原话
> 对了，成绩上传关了
> （我问「要怎么处理」后他选）给朋友的版本删了，我的要留着

### 口径
- 「训练日志 → 📤 传到电脑」POST 的是**我自己电脑**上跑的 `log-server.js`（内置默认 `100.x.x.x:8765`）。服务器已经关了 ⇒ 别人拿到这个包，界面上留一个永远连不上的框只会让人困惑。
- 但**我自己的版本要留着**（以后服务器再开还用得上）⇒ 不删功能、不 fork，改成**一个开关**：`F:\Projects\cube-challenge\index.html:3653` 的 `var UPLOAD_ON = true;`。
- `upBoxHtml(st)` 第一行 `if (!UPLOAD_ON) return '';` —— 上传那一整块 DOM 根本不产生；接线同时改成 `var upBtn = $('#upSend'); if (upBtn) upBtn.onclick = uploadLog;`（**不判空的话朋友版会当场 TypeError**，因为按钮不存在）。成绩记录、趋势图、导出全在本机，一概不受影响。

### 怎么打包（不 fork、不复制代码）
- 新增 `F:\Projects\cube-challenge\make-friend.js`：对**打包出来的副本**做两件事 —— ① 把 `var UPLOAD_ON = true;` 换成 false（**必须恰好命中 1 处**，命中 0 或 2 处直接失败、拒绝出包）；② 把说明书里那段上传说明换成「训练日志只存在你自己的浏览器里 —— 这个版本不联网、不上传任何数据。」。任何一步对不上就 `exit 1`。
- `.\build-desktop.ps1 -Friend` → 产物改成 `dist\desktop-friend\` 与 `dist\cube-challenge-desktop-friend.zip`；脚本在打包后还会 `Select-String` 自检副本里确实是 `UPLOAD_ON = false`，否则不出包（免得把一个「看着像朋友版、其实还带上传框」的包发出去）。
- **实测差异**：朋友版 html 与根 `index.html` **只差 1 行**（3653 行 `true` → `false`）—— 这就是「同一份文件、不是第二套实现」的证据。

### 测试：一份测试跑两种版本
- `test/smoke.test.js` 里上传相关断言全挂在 `HAS_UP = !!(#upAddr && #upSend)` 上：**有框就照旧跑那 5 条**（有框有按钮 / 预填地址 / 空地址给人话提示 / 边输边存 / 「默认」按钮），**没框就反过来验「它真的不在」**（框、按钮、『传到电脑』『传过去』文案一个都不许有）。两种版本都算绿。
- 实测：自己的版本 **261 项 ✓**（与改动前逐条一致）；朋友版 html 本体（`CUBE_HTML=dist\desktop-friend\立方体挑战.html node test\smoke.test.js`）**257 项 ✓**（差的 4 条正是「5 条换成 1 条」）。
- 其余五套与上传无关：`score` 60 · `perfect` 23 · `free` 34 · `dragline` 115 · `flash` 13 —— 全绿。

### ⚠️ 踩坑：用编辑工具改带中文的 `.ps1`，UTF-8 BOM 会丢
- 症状：改完 `build-desktop.ps1` 再跑，PS 5.1 报一堆 `Unexpected token '}'` / `The string is missing the terminator`，报错行里的中文是 `瀹屾垚锛?` 这种乱码 ⇒ **BOM 没了、脚本被按 GBK 解码**（和 §5 那次 Get-Content/Set-Content 事故同源）。
- 修法（改完 `.ps1` 一律执行一次，或至少先做语法自检）：
  ```powershell
  $p='build-desktop.ps1'
  $t=[System.IO.File]::ReadAllText($p,[System.Text.Encoding]::UTF8)
  [System.IO.File]::WriteAllText($p,$t,(New-Object System.Text.UTF8Encoding($true)))
  ```
- 判断法：`.ps1` 头 3 字节必须是 `239,187,191`；心里没底就先 `[System.Management.Automation.Language.Parser]::ParseFile` 自检语法（本机跑出来「解析通过，0 处错误」再执行）。

### 产物（本次）
- `dist\cube-challenge.apk` **100.8 KB**；`dist\cube-challenge-desktop.zip` **82.5 KB**（自己的版本，带上传）；`dist\cube-challenge-desktop-friend.zip` **82.4 KB**（朋友版）。
- 自己的版本三份 html 逐字节一致 = `D47FEAE7C3E2523F22FCFAA10C2B033255F7027962FC9D9762510D2810AC11CF`（227803 字节）；朋友版与它只差 3653 行那一处开关。
- 桌面交付：`D:\Desktop\立方体挑战.html`（自己的版本，`UPLOAD_ON = true`，实测确认）+ `D:\Desktop\立方体挑战-给朋友.zip`（朋友版，压缩包内实测 `UPLOAD_ON = false`）。旧的 `D:\Desktop\立方体挑战-电脑版.zip` 已删，免得发错成带上传的那份。

## 23. ★ 界面两处修复：主菜单能滚了 + 闪现模式的「换一题」不再掉进学习模式（2026-09-21，已做）

### 用户原话
> 主界面功能过多，需要加入上下滚动，而且闪现模式再来一局会到正常模式

### ① 主菜单滚不动（真 bug，原因很隐蔽）
- 症状：功能越加越多（5 个模式 + 4 行设置 + 大段说明），手机上早就超过一屏；往下滑能看到下面几行，**但顶部被吃掉的部分永远滚不回来**（标题、学习模式那一行直接不见）。
- 根因不在 `overflow`（`.overlay` 一直是 `overflow:auto`），而在**垂直居中的写法**：`.overlay{display:flex;align-items:center}`。内容比容器高时，flex 把子项往**上**溢出，而滚动区只能从 0 开始 ⇒ 溢到 0 以上的那截没有任何 `scrollTop` 能到。
- 修法：容器改 `align-items:flex-start`，卡片自己 `margin:auto` —— 装得下照样居中，装不下就自然地变成「顶部对齐 + 往下滚」。顺带给 `.overlay` 加 `overscroll-behavior:contain`（滚到底不再把整页带着滚）。
- **反向验证**：把这两行改回 `align-items:center` / 去掉 `margin:auto`（临时副本 `_mut.html`），冒烟测试 **261 → 259 通过 / 1 失败**，挂的正是「滚到顶能看到标题（第一行没被裁到滚动区上方）」✓
- 顺手加了窄屏保险（**不是修 bug，是防以后加长文案时炸**）：`.card{min-width:0;overflow-wrap:anywhere}` + `.mode>span{min-width:0}`。flex 子项默认 `min-width:auto`，长串（`Ctrl+Shift+Z` 这种不可断的）算出的 min-content 一旦超过容器，卡片就不肯缩、直接横向溢出；注意 `overflow-wrap:break-word` **不参与** min-content 计算，只有 `anywhere` 才真能把下限降下来。
  - ⚠️ 记一笔排查教训：headless 截图里我一度以为「模式行的说明文字被切在屏幕外」，其实是 **`--window-size=390` 只决定输出图尺寸、不改布局视口**（布局仍是 484px，PNG 从 484 裁到 390）⇒ 看着像溢出。真判据是「元素右边界 vs **卡片内容区**右边界」，不是截图边缘。实测修前/修后在 380px 窄屏下都不溢出，所以那段 CSS 只能算保险（另留一条 300px 窄卡守卫在冒烟里）。
- 证据：`dist/screenshots/phone-menu-{1-top,2-scrolled}.png`（390×844 手机尺寸：顶部能看到标题、能滚到底看见小键盘设置与全部说明）、平板上同样滚得动（`tablet-menu-{1-top,2-scrolled}.png`）。

### ② 闪现模式「换一题」变成正常模式（真 bug）
- 根因在 `#rcNext` 的分支里：`free` 之后是通用 `else`，里面**写死了** `S.plan[0] = { …, study: true }` ⇒ 闪现模式点「换一题」直接换成学习模式（学习模式给一个面，看着就像「正常模式」）。`#rcRetry`「重画这题」本来就走 `beginRound()` 保留 plan，没这个问题。
- 修法：给 `flash` 单独一条分支 `S.plan[0] = { …, flash: true }`。
- 冒烟新增 4 条：换一题后 `S.mode === 'flash' && plan[0].flash && S.flash && S.flashOn`、seed 真的换了、重画这题仍是闪现模式且同一题、Esc 回菜单（滚动测试的前置）。
- 提示：他那台平板上的「形状」当时是**锁定为正方体**（可能自己点到的）。这个设置下闪现模式照旧吸收位置/大小/角度，但纵深要严格比；「不限」才走 §21 的纵深最优匹配。

### 测试与产物
- `test/smoke.test.js` **253 → 261**（+4 闪现按钮与模式保持、+1 回菜单前置、+2 滚动、+1 窄屏守卫）；全量：`score` 60 · `perfect` 23 · `free` 34 · `dragline` 115 · `flash` 13 · `smoke` 261。
- `dist/cube-challenge.apk` **100.8 KB**、`dist/cube-challenge-desktop.zip` **81.9 KB**；`index.html` / `android/assets/index.html` / `dist/desktop/立方体挑战.html` 三份 SHA-256 一致 = `DBB99FD8FE76553F726A06F9BE9F8884CD489F2AF100D316400F7F2D9A30E1CC`（227223 字节）。

### ★ 真机复验（2026-09-21，平板 Xiaomi Pad 7 / Android 16，Tailscale adb `100.x.x.x:42587`，`install -r dist\cube-challenge.apk`）
- **滚动**：菜单一打开就能看见标题「立方体挑战」与「学习模式」那一行（不再被裁到滚动区上方）；往上滑到底能看到 透视强度 / 形状 / 闪现时长 / 小键盘 / 整段操作说明 ⇒ 修好了 ✓
- **换一题保持闪现**：画两笔 → 看答案，结果卡右上角胶囊写的就是 **「闪现模式 · 凭第一印象」**；点「换一题」后**立刻**抓屏 = 胶囊仍是闪现模式 + 提示「记住它 —— 3 秒后就消失，然后凭第一印象画出来」+ 12 棱同色同粗的立方体；等闪完再抓 = 空画布 + 提示「凭第一印象画出来 —— 画在哪、多大、什么角度都行（这些都不算错位）」⇒ **没掉进学习模式** ✓
- **重画这题**：抓屏与「换一题」的抓屏**逐字节相同**（SHA-256 都是 `9AD8EB223F7F7444…`）⇒ 既证明它是「同一题重放」，也证明它一样重放闪体、保持在闪现模式 ✓
- 顺带确认：`install -r` 覆盖安装 + 冷启动之后，上一轮学到的 **撤回键：Z / 重做键：X** 还在（说明安装没清掉 WebView 的 localStorage）✓
- `logcat -d -s AndroidRuntime:E chromium:E libc:F` 无输出 ✓
- 截图：`dist/screenshots/tablet-fix-{1-menu,2-flash,3-blank,4-drawn,5-result,6-next-flashing,7-next-after,8-redraw-flashing,9-redraw-after,10-menu-top,11-menu-scrolled}.png`

## 22. ★ 闪现模式：闪一个立方体 → 凭第一印象画 → 位置随意（2026-09-21 用户加的，已做 + 真机验过）

### 需求（用户原话）
> 再加一个模式：快速闪一个立方体，然后我根据第一印象画出来，位置随意。

确认下来的口径（用户选的那一版）：**「位置随意」= 画在哪、多大、什么角度都不算错位**，只有透视本身算分（消失点各自收拢 / 远面缩小比例 / 角点闭合）；**答案叠加也落在「你自己画的位置」上**（打分与答案都按最优对齐）。「锁定为正方体」时深纵深照旧严格比；任务里还要求「记得更新电脑版」。

### 口径
- 开「不限 · 可以画成长方体」（`S.cubeLock === false`，界面默认）时：对齐吸收**平移 + 缩放 + 旋转**，纵深长度随意（走 §21 的 depthFit）。
- 开「锁定为正方体」时：对齐照样吸收（位置随意是这个模式的前提），纵深严格比。
- 闪的阶段**不许落笔** —— 否则「看一眼就描」，这个模式就没意义了。
- 闪现时长三档（快 0.8s / 中 1.5s / 慢 3s，存 `opts.flashMs`）；画图时间不限（和自由/学习一样按钮是「看答案」）。
- 闪的那个立方体 **12 条棱同色同粗，不画消失点、不画构造线** —— 否则等于把答案直接写在屏幕上。
- 入口：菜单第 2 行「⚡ 闪现模式 Flash」，快捷键 **6**（1-5 的老编号不动）。

### 实现（都在 `index.html` 的 CORE 里）
- `flashFit(cube, pts)`：ICP（迭代最近点）把「用户画的 8 个角」配到题面立方体的 8 个投影角。
  - 起点 = 重心对齐 + RMS 半径比，并且**多起点** `SEED_SCALES = [0.45, 0.7, 1.0, 1.45, 2.1]` 各跑一遍 —— 单起点在 strong 档会把最近邻锁错：实测残差 4.66px、角度差 1.14°、满分作答只给 96。
  - `flashRefine(tgt, pts, fr0, 40)` 每轮：「每个端点找最近角点 → `simFromPairs(src, dst)` 重解最小二乘相似变换」，残差最小者胜。
  - 判定「这确实是一个立方体」：8 个角至少 6 个被认领 **且** 残差 ≤ 用户图形 RMS 半径的 22%。
- `scoreFlash(segs, cube, opts)`：先对齐，再把笔迹按**逆变换**折回题面坐标系，然后照常 `score()` —— 三项口径与其它模式逐字一致。三个候选对齐取总分最高者：
  1. ICP 对齐；
  2. **近面二次校准**：拿 `score()` 自己找到的「用户近面 4 个角」（CORE 新增 `out.fitNear`）重解一次相似变换再复合上去。**这条是必需的**：ICP 的目标是「24 个端点平均最近」，而**深盒子**那 8 个被压扁的远角会把整幅画带偏 7% —— 实测纵深 2.2 倍时残差 0.19、角度差 2.2°、闭合分从 100 掉到 30、总分只有 81；近面那 4 个角不受纵深影响，拿它们对齐立刻回到 100。
  3. 保底「原位」：两条对齐都不如「我本来就画在题面位置上」解释得通时（总分 < 90 才试）不硬搬。
- `simCube(cube, fr)`（画答案用）：把 `screen[]`、`nearFace.quad`、`farFace.quad`（面积 ×s²）、`families[].vp` 一起搬；**故意不动 `f/cx/cy`** —— 那描述的是「画布」，答案叠加只用得到点。
- 配套小函数：`simFromPairs`（n 对点的最小二乘相似变换）、`simInvert`、`simCompose`（复合 a∘b）、`flashMapInv`（把笔迹整体搬一遍）。
- 界面：`S.flashNorm = {s, th, dx, dy}`（`dx/dy` 是**除以 `cube.f`** 的归一化偏移）⇒ `layout()` 在收面板 / 重排之后能按新 `f` 重建答案，永远和笔迹贴合 —— 和自由模式的 `poseNorm` 一个套路。「闪完了」抽成唯一的 `endFlash()`，真定时器与冒烟测试钩子共用同一条路径。

### 踩过的坑（都已钉进测试）
1. 单起点 ICP 在 strong 档锁错最近邻 ⇒ 多起点（见上）。
2. 「24 个端点平均最近」会被深盒子带偏 ⇒ 近面 4 角二次校准（见上）。判据不能只看总分：闭合分从 100 掉到 30 是最刺眼的信号。
3. **测试假阳**：`flashEnd()` 一开始没走真定时器那条路径，于是「闪完提示语换了没有」这条断言恒真（它比对的是旧文案里也有的「第一印象」）。修法 = 把「闪完了」抽成唯一的 `endFlash()`。教训与 §14「同一个语义只写一次」同源。
4. 顺手修掉上一版遗留的小瑕疵：训练日志的评语列会把原始键名 `farFaceFit` 直接打出来（`ADV_CN` 漏了这一条），已补成「远面不像长方体的远面」。

### 验收数字
- 新增 `test/flash.test.js` **13 项**：三档 × {锁定/不限} × 90 题 × 5 种挪法（挪到右下 +210/+160、放大 1.7 倍、转 15°、挪出画布外 −600/+420、缩小 0.55 倍 + 转 −22° + 挪 +120/−90）—— 对齐的尺度/角度误差 **0.0000**、分数全是 **100.00**；60 组随机乱线 **0 组**被当成「对齐好的立方体」；远面放大 1.8 倍最高 **44 分**；纵深画成 2.2 倍在长方体模式下 **100**、锁成正方体时最高 **93**；`simCube` 恒等不动点 / 放大 2 倍面积 ×4 / 消失点随动。
- `test/smoke.test.js` **236 → 253**（菜单入口 + 文案 / 时长三档且当场存盘 / 按 **6** 进模式 / 闪的时候提示「记住它…消失」+ 轮次标签 + 不限时 / **闪的阶段落笔被挡住（strokes = 0）** / 闪完可以画、提示换文案 / 整幅挪 (+200,+140) 画一遍仍满分 / **交卷后答案顶点与笔迹顶点重合** / 结果卡写明「搬到你画的位置上」且三项口径没变）。
- 全量：`score` 60 · `perfect` 23 · `free` 34 · `dragline` 115 · `flash` 13 · `smoke` 253。

### 产物与真机验证
- `dist/cube-challenge.apk` **96.8 KB**、`dist/cube-challenge-desktop.zip` **81.2 KB**；`index.html` / `android/assets/index.html` / `dist/desktop/立方体挑战.html` 三份 SHA-256 一致 = `120DB86E27EC05DF0EC7151BB92CCE3A7D9A09FE640D40D3CEDE8D5843361ECD`（225590 字节）。
  - 真机验完之后又补了上面第 4 条那个日志评语映射（`ADV_CN.farFaceFit`），所以产物重出了一次、并重装复验：训练日志里那两行原来显示的 `farFaceFit` 已经变成「**远面不像长方体的远面**」（截图 `tablet-flash-7-log-fixed.png`）。哈希以本行为准。
- 真机（Xiaomi Pad 7 / Android 16，Tailscale adb `100.x.x.x:37727`）：`install -r` 后主菜单多出「闪现模式」与「闪现时长」三档；选「慢 3s」进模式 → 先闪 3 秒（提示「记住它 —— 3 秒后就消失」，右上角计时是 ∞）→ 闪完画布**全空**、提示换成「凭第一印象画出来 —— 画在哪、多大、什么角度都行（这些都不算错位）」；用 `adb shell input swipe` 照闪体形状**整体偏移 (+350,+230)** 画 12 笔 →「看答案」后**答案整体落在笔迹上**（卡片写着「放大 1.00× · 转 0°」），得分 **99**（家族收敛 99 / 远面形状 97 / 角点闭合 100 / 线条干净 100），评语「这一遍：挑不出毛病」；训练日志里这一局记成「**闪现**」；`logcat -s AndroidRuntime:E chromium:E libc:F` 无输出。
- 证据截图：`dist/screenshots/tablet-flash-{1-menu,2-flash,3-blank,4-drawn,5-answer,6-log,7-log-fixed}.png`。
- 冷启动时 `logcat` 里会出现一条 WebView 自己的告警 `E chromium: [ERROR:android_webview/browser/variations/variations_seed_loader.cc:39] Seed missing signature.` —— 那是 WebView 的 variations 种子校验，与页面代码无关，**不是**本项目的报错。

## 20. ★ 满分答案偶尔只给 79 分 —— 纵深棱用了绝对阈值（2026-09-19，已修 + 已钉回归测试）

### 症状与定位
冒烟测试偶发红：`完美作答 ≈ 满分 [total=78]`、`三项分都高 [100/13/100]` —— 中间那一项是 **远面比例**。
- 第一步探针 `probe_perfect.js`（扫 seed，拿**标准答案自己的 12 条棱**去打分，必然满分才对）：
  - 传 `cubeLock: true`（严格正方体）时 20000 道**全满分** —— 复现不出来。原因：界面默认是「允许长方体」(`cubeLock:false`)，我探针传错了。
  - 改对之后：`weak`/`mid` 干净，**`strong` 档 20000 道里 113 道（0.56%）中招，最差 75 分**。
- 修完后用更大样本量出更狠的数字：`strong` + 允许长方体，**6000 道里 482 道（8%）**标准答案不满分，`far=0.0`、`depthCount=5`。

### 根因
`score()` 里找「纵深棱」用的是**绝对阈值**：
```js
var CTOL = num(opts.cornerTol, 34);
var atA = minDistTo(端点A, 近面角点) <= CTOL, atB = ... ;
if (atA !== atB) { 算作纵深棱 }
```
透视最强时（strong 档 dist≈2.5～2.7）**投影出来的纵深棱本身可能只有几十像素**，于是**远面角点也落进了近面角点的 34px 圈**里 ⇒ 那条纵深棱被判成「两端都在近面」而丢掉 ⇒ `depthCount` 从 4 掉到 3（远面分被乘 `clamp(depthCount/4)`），同时 `back` 少点、远面四边形面积也错。

### 第一次修法（两处）—— 只修好了标准答案，平移抖动还在
1. **端点归属改成相对裁决**：`endKind(dn, df)` —— 先要求「确实贴着角点」（`dn<=CTOL || df<=CTOL`，不贴的返回 `'?'` 直接跳过），贴上了之后**离近面角点集更近算 N、离远面角点集更近算 F**。尺度无关，深纵深浅纵深都成立。
2. **远面补上一一配对**：近面那边早就有「4 个给定角点各配一个最近笔迹端点（全局最近优先）」的逻辑，远面漏了，原来是把 `back` 整堆丢给 `orderByAngle`。现在 `matchQuad(back, farPts)` 做同样的配对，少于 3 个配上才退回原做法。

### 第一次验证（`test/perfect.test.js`，当时 7 项）
- 三档 × 锁定/不限长方体 × 6000 道 = **36000 道标准答案全部满分，最差 100.00 分**。
- 400 组「同一个立方体画在大画布 vs 小画布」的 `farFace` 分**完全一致（最大差 0.000）** —— 钉住「尺度无关」这条性质。
- 原始代码下这个测试是**红的**（strong 档 482 道不满分），修完才绿 —— 是真回归测试，不是走过场。

### ★ 第二次修正（2026-09-19，已做）：纵深棱的配对复用近面结果 + 两道守卫

上面「修法（两处）」只修掉了「标准答案被扣分」，**平移抖动还在**（30 轮里 4 轮、按 1500 题扫实测 5.4%）。第二次修正把 `endKind` 整个换掉，改成**配对优先**，分三步：

1. **近面一一配对提到最前面**（`pairEnds(targets, taken)`：穷举 targets×endPts、按距离排序、全局最近优先、一一对应）。近面那边本来就有这套逻辑，只是位置在纵深棱判定之后 —— 现在它是纵深棱判定的**输入**。
2. **远面配对也只认「配对」**：`farPts` 的 4 个角配到近面没用掉、且**不坐在近面角点上**的端点。这条守卫（容差 = 两个面之间最近的那条纵深棱的一半，纯几何量）是必需的：一个角上有 3 条棱交汇，**同一位置躺着 3 个端点副本**，只排除「被近面配对选中的那一个」是不够的。实测真凶就是它：透视强时某个给定远角离一个近面顶点副本只有 **26.7px**、离自己的真实远端点反而 **30px**，于是远面配对抓走近面副本 ⇒ 判据参照系被污染 ⇒ 丢一条纵深棱（`depthCount` 4→5）、`back` 混进近面点 ⇒ 远面分被冤枉。
   - 为什么这个容差不会误伤真的远端点：平移对两个面是同一个量，所以「用户画的远端点」到「用户画的近面角点」的距离 ≡ 给定远角到给定近角的距离 ≥ 该容差的两倍。
3. **形状自检 + 交换修复**（纯距离配对的最后一个坑，实测占残留失败的 **100%**）：透视强时给定近角与给定远角可能只差三十几像素（实测最近 34.8px），而整幅画平移了 30px ⇒ 那个**远**端点反而更靠近给定近角（4.8px vs 30px），纯最近优先会把这一对角**整个对调** —— 对调后的距离和只有 9.6px，比正确答案的 60px 还小，**距离本身判不出来**。于是再补一层：以最近优先为起点，对 8 个目标（4 近 + 4 远）做「两两交换 / 改派到空端点」的局部搜索，判据 = **近面残差 + 远面残差优先、距离和次之**。残差 = 最小二乘相似变换（旋转 + 等比缩放 + 平移）的 RMS，依据是「用户画的近面/远面四边形各自都是给定四边形的一个相似像」—— 他描的就是同一个立方体，等比缩放自由（画大画小不算错）。

### 验证（第二次修正后）

- `node test/perfect.test.js` **13 项**（7 → 13），全绿：三档 × 锁定/不限 × 6000 道标准答案仍全部满分；400 组大小画布 `farFace` 仍完全一致；新增 6 条**抗平移**断言 —— 三档 × 两种 cubeLock × 1500 道 = **9000 道「整体平移 30px 的满分作答」全部拿满远面分且点名「闭合」**（最低远面 100.0）。
- 临时探针扫描（用完已删）：平移 30px / 平移 (−24,−18) 各 1500 题，**0 道**被冤枉成「远面」（改前 5.4%~13%）；三档 × 锁定/不限 × 800 题 × {不平移, 平移(30,0), 平移(−24,−18), 整体放大 8%, 绕中心转 8°} 全部 0 异常。
- 冒烟测试那条 `整幅没贴住给定面 → 卡片点名「给定的面」，不冤枉方向` 从「4/30 概率翻车」变成稳定通过。
- 全量回归：`score.test.js` 60 · `perfect.test.js` 13 · `free.test.js` 34 · `dragline.test.js` 115 · `smoke.test.js` 218，五套全绿。
- **产物已重出并真机验证**（2026-09-20）：`dist/cube-challenge.apk` **84.8 KB**（assets/index.html 173.2 KB，签名 v2/v3 通过）+ `dist/cube-challenge-desktop.zip` **65.5 KB**。构建后校验了 `android/assets/index.html` 与根 `index.html` 的 SHA-256 **逐字节一致**（`370331964F426A91E9BC1A49236FCE2A6FCF3A5F1C9FA2FBC41DFEBE722FA5E2`）—— 免得装上去的还是旧代码。
- 真机（Xiaomi Pad 7，这次走 **Tailscale adb**：`adb connect 100.x.x.x:34535`）`install -r` 后实测：主菜单/设置齐全、学习模式排题、`input swipe` 画的线落在手指位置（§15 那条位图-CSS 一致性没回归）、点「看答案」结果卡正常（5/100：家族 10 / 远面 0 / 闭合 0，只画了两条乱线，合理）、三个消失点与 12 条透视线、黄框最歪一笔、左侧悬浮面板都在，`logcat -s AndroidRuntime:E chromium:E` 全程**无 FATAL、无 chromium 错误**。截图存 `dist/screenshots/tablet-pairing-{menu,draw,answer}.png`。

**教训**：同一份「谁在近面、谁在远面」的判断被写了两遍（近面一套、远面一套）之后，就会各自长出自己的近似 —— 第二次修正的做法是让**一次配对**同时决定两边，再补一个全局的形状判据。纯「各角点取最近的端点」在几何上不够用：`最近` 只在「两个面上的点分得开」时等价于「配对正确」。


## 21. ★ 长方体模式下「纵深画多长」不该扣分 —— 纵深最优匹配（2026-09-19，已做 + 真机验过）

用户原话：「还有一件事，普通模式下纵深长度可能和我画的不一样，长方体模式下要做最优匹配」，并追加「记得更新电脑版」。

### 口径（用户选的方案 A：打分 + 答案都按最优匹配）

- 形状「**不限 · 可以画成长方体**」时：先按笔迹反推一个**纵深长度最合适**的长方体，答案叠加按它画；远面分判「你的远面是不是一个合法长方体的远面」，**不再**拿题面那一版纵深去比。
- 「锁定为正方体」时照旧严格比面积比 —— 那种口径下纵深没有自由度。
- 实现开关是 `opts.depthFit`：**只有界面在 `S.cubeLock === false` 时传 true**，不传就逐位走老路径（实测三档 × 150 题总分差 **0**）。

### CORE 新增（`function score` 之前那一整片）

- **`depthCube(cube, t)`**：只把**远面 4 个顶点**沿 `camDirs[nearFace.axis]` 平移 `k = -sign*E[axis]*(t-1)`，用同一个 f/cx/cy 重投影；近面一个像素不动。t=1 与题面逐位相同；t 越大盒子越深、远面越小；顶点跑到相机后（`nZ <= 0.05`）返回 null。**t > 0 时远面恒比近面远** ⇒「远面没缩小反而变大」这种画法在拟合空间里根本不存在，必然扣分。
- **`fitDepthFrame(cube, near4)`**：四点最小二乘相似变换 T（`m = (A + iB)/P`）把**题面近面**映到**用户近面** —— 整幅平移/缩放/旋转全被它吸收。
- **`fitDepthWith(cube, fr, endPts, farList, opts)`**：在 T 的坐标系里，让题面远面（随 t 变）去贴用户的远面端点。t ∈ [0.08, 4] 先扫 **36 点对数网格**定住全局，再黄金分割细化 36 步；`opts.coarse` = 只扫网格（迭代中间轮用）。
- **`fitDepthBest(cube, endPts, nearCands, farSeed, pairFn, opts)`**：**配对与纵深一起挑**。近面候选 = 调用方给的 2 组 + 「把端点并成『角』后全局穷举 4 个角的有序组合、按**相似变换残差优先 / 距离和作平局**取前 3」；每个近面候选先算「射线配对」和「老管线那组」的完整残差，残差差不太多的帧（≤ 最优×2 + 3px）都进第二轮；第二轮用 **E 步**（4 个远角槽 ← 角簇的**全局最优**一一配对，穷举 ≤ 8·7·6·5）/ **M 步**（拟合 t）交替迭代，从 t = 0.5 / 1 / 2 / 3.2 四条链各跑 3 轮，取残差最小的一版。额外有一条**与纵深无关**的判据：远角必然落在「用户自己的近角 → 纵深家族消失点」那条射线上（消失点也随 fr 一起变换），所以 `rayMetric` 可以在不知道纵深的情况下先配一次。
- **远面分**：`100 * clamp(1 - rms/(FAR_FIT_TOL * nearRms), 0, 1) * clamp(n/4, 0, 1)`；`FAR_FIT_TOL = 0.30`，`nearRms` = 用户近面四点的 RMS 半径（尺度归一）。
- 导出：`depthCube / fitDepthFrame / fitDepthWith / fitDepthBest / FAR_FIT_TOL`。

### 踩到的四个坑（全是实测出来的，别再犯）

1. **老配对在纵深画长之后会散**：把题面远角当靶子的那套「最近优先 + 形状自检交换」，t ≥ 1.25 时配对会散成 5~8 条纵深棱、`attach` 跟着掉 —— 一幅**完美**的深盒子只能拿 85 分（t=1.25/1.6/2.2 在 weak 档分别有 5/30/39 道）。
2. **近角重复端点必须排除，但半径要远小于 tau**：一个角有 3 条棱 ⇒ 同一位置躺着 3 个端点；不排除的话 t=3 时 25% 的题会把「给定远角」配到近角副本上。可老管线那个 `depthSpan*0.5` 的守卫又会误伤**真远角** —— 实测 t=2.5 时某个真远角在屏幕上距另一个近角只有 **4.6px**。现在只掐「几乎完全重合」（`min(tau, 2.5)`）。
3. **近面配对自己也会掉坑**：纵深画深时，远面那四点跟近面**形状很像、只差一个缩放**，局部搜索（最近优先 + 两两交换）会整组坐进错误解。实测 `strong seed=28、整体平移(40,−25)`：np0 = `[3,7,15,1]`、真值 `[3,7,15,13]`（最后一个槽被一个**远**端点抢走，47.2px 输给 37.7px）⇒ 相似变换帧就错了 ⇒ 远面分 0。修法 = 全局穷举角簇组合（判据同上）。
4. **判「哪个近面帧说得通」不能用粗网格**：36 点网格量纵深本身能差好几像素，排序会排反；换成完整拟合，并且残差相近的帧要**都**进第二轮，不能只留一个（只留一个时每 650 道冤 1 道）。

### 验证

- `node test/perfect.test.js` **23 项**（13 → 23）全绿，新增：
  - 三档 × 130 题 × {纵深 0.5 / 0.8 / 1.0 / 1.5 / 2.5 倍} = **1950 道「纵深画成别的长度」的满分作答，远面分最低 100.0**、反推纵深偏差 >2% 的 0 道；
  - strong 档 60 题 × {纵深 1.6 倍 + 整幅平移(40,−25) / 整体放大 8% / 绕中心旋转 8°} = **180 道全部 100.0**、纵深全部反推正确；
  - 三档 × 40 题「远面放大 1.8 倍」→ 远面分最高 **13.0**（纵深自由 ≠ 远面随便画）；
  - `depthCube(cube,1)` 与题面 **8 个顶点逐位一致**；`depthCube(cube,2)` 近面 4 点一像素不动、远面 26809 → 19905。
- 临时探针（用完已删）：三档 × 150 题 × 8 种纵深（0.4 ~ 3.0）= **3600 道里 3599 道远面 100.0**，剩 1 道（mid / t=1.25）97.9（反推纵深差 0.45%）；`depthCount` 全部 4。三档 × 150 题 × {原版 / 平移 30 / 放大 1.08 / 旋转 8°} = 1800 道全 100.0。手抖 σ=2px → 远面 ≥94.1、σ=6px → ≥84.8（`FAR_FIT_TOL=0.30` 就是把「几像素手抖」放进免罚区）。远面画错：放大 1.8× → 0.0、缩小 0.7× → 0~28.9、整体下移 20px → 46~69（部分分）。锁定正方体时纵深 0.6×/1.6× 仍被扣到 91.2/86.1（口径没放松）。
- 全量回归：`score.test.js` 60 · `perfect.test.js` 23 · `free.test.js` 34 · `dragline.test.js` 115 · `smoke.test.js` **225**（218 → 225：新增「形状不限时这一项叫远面形状、并说明纵深是按你画的匹配」+ 4b 段 6 条 —— 纵深 1.8 倍远面分 ≥99、反推纵深 ≈1.8、答案叠加用反推那一版、卡片说明、消失点仍在）。
- 性能：`score(..., {depthFit:true})` 约 **6.4ms/次**（老路径 0.33ms）。只在点「看答案」时算一次，界面无感。

### 界面接线

- `judge()` 传 `{ depthFit: S.cubeLock === false }`（`window.__cube.scoreNow` 同步）；`S.depthT` = 反推出来的倍数，**必须在 showOverlay 之前设**（showOverlay 末尾会 layout()）；`S.answer = C.depthCube(S.core, S.depthT)`。
- `layout()` 的非自由分支按 `S.depthT` 重建答案立方体（尺寸/旋转变了也不会跟笔迹错开）；`beginRound()` / `backToMenu()` 清 `S.depthT`。
- `drawAnswer()`：`var cube = S.free ? S.answer : (S.answer || S.core);`
- 结果卡：命中拟合时那一行叫「**远面形状**」（tip：按你的笔迹反推一个最合适的长方体后，你的远面离它有多远），并加一行 `.kbd` 说明匹配到多少倍纵深（`1.00 = 正好是题面那一版`）；`adviceFor` 新增 `farFaceFit` 句库 —— 不然会拿旧的「远面画大了」去解释一件已经不是这个原因的事。
- 新测试钩子：`window.__cube.depthIdealNorm(t)` = 把题面立方体按 t 倍纵深重画一遍的归一化理想笔迹（冒烟测试用）。

### ★ 事故与教训：`index.html` 绝不能用 PowerShell 的 Get-Content/Set-Content 过一遍

改 `DEPTH_T_GRID = 72 → 36` 时图快写了句 `(Get-Content index.html -Raw) -replace ... | Set-Content -NoNewline index.html`。本机是 **Windows PowerShell 5.1 + cp936 默认编码**：整个文件被按 GBK 解一遍再编回去，**吃掉约 1000 个换行、1352 处字节变成 U+FFFD**（3569 行 → 3090 行，文件反而变大）。修法：从 `android/assets/index.html`（上一版产物里的逐字节副本，SHA-256 `370331964F426A91E9BC1A49236FCE2A6FCF3A5F1C9FA2FBC41DFEBE722FA5E2`）整份还原，再把当天的改动逐条重新贴回去（五套测试全绿 = 还原干净）。**以后一律用编辑工具的定点替换，不用 shell 文本管道碰这个文件**；同理 `.ps1` 里凡有中文必须存成 UTF-8 with BOM（§18 已记）。

### 产物（已重出 + 真机验过）

- `dist/cube-challenge.apk` **92.8 KB**、`dist/cube-challenge-desktop.zip` **74.2 KB**；`index.html` / `android/assets/index.html` / `dist/desktop/立方体挑战.html` 三者 SHA-256 **逐字节一致**：`F398DC5F33866EBB7C717F07B5534B930821D0FDD68BC5FF504404360F801EE9`（199.2 KB）。
  ⚠️ 2026-09-21 又改过一轮（快捷键组合键 + `saveOpts` 抹键的真 bug + 地址边输边存，见 §19 末尾），三份副本的 SHA-256 变成 `FCE306E1273107CD93A2A0510F491714CA010E73C0997E611E429A68197ABFD0`（207265 字节 / 桌面 zip 75.4 KB）。
- 真机（Xiaomi Pad 7，本次走 Tailscale adb `adb connect 100.x.x.x:38251`）`install -r` 后：主菜单形状显示「不限 · 可以画成长方体」、学习模式排题、12 笔手绘（`input swipe` 合成）判定正常；结果卡出现新行「**远面形状**」+ 纵深说明行（匹配到 0.08 倍纵深）+ 新评语「纵深画多长都行，但要四个角一起定…」（这一幅是故意按错的方向画的：远面四点不落同一组深度线上 ⇒ 远面形状 0 分，判得对）；三个消失点标签、最歪一笔黄框、左侧面板收起/展开都正常；`logcat -s AndroidRuntime:E chromium:E libc:F` 全程无输出。截图：`dist/screenshots/tablet-depthfit-{menu,study,answer,draw,result,cube}.png`。

## 19. ★ 键盘撤回的真相：键码在 Android 层，且「小键盘回车」必须在 Android 拦（2026-09-19）

用户原话：「100.x.x.x:345351111 还是不能用键盘撤回」（地址里多打了几个数字，真实端口是 `34535`）。

### 用 getevent 抓到了真凭实据

`adb shell getevent -lt`（先扫全部设备、再单独盯小键盘）：

```
add device 22: /dev/input/event17          ← 小键盘（抓取中途才开机连上）
[326692.805912] /dev/input/event17: EV_MSC  MSC_SCAN  00070058
[326692.805912] /dev/input/event17: EV_KEY  KEY_KPENTER  DOWN
[326692.956965] /dev/input/event17: EV_KEY  KEY_KPENTER  UP
```

**那把 16 键宏键盘的 键1 发的是 `KEY_KPENTER`（小键盘回车，HID 0x58），根本不是 `Ctrl+Z`。**
KB `hipaint-shortcuts.md:70-71` 里记的「键1 = Ctrl+Z」是它在 **HiPaint 里的映射**，不是它出厂发出的东西 —— 这条记错方向了，真正的原始键码要问设备，不能问文档。

### 更关键的一层：页面里根本区分不开这个键

单独用 `adb shell input keyevent 96`（KEYCODE_NUMPAD_ENTER）合成一次，得到的却是**普通 Enter 的行为**（直接交卷了）。也就是说 **Chromium 把 Android 的 `KEYCODE_NUMPAD_ENTER` 转成 DOM 事件时，和主键盘回车长得一模一样**（`key=Enter / code=Enter / location=0`）。页面里写 `code === 'NumpadEnter'` 永远匹配不上；而按 `Enter` 去认，又会把「交卷」一起吃掉。

**所以判定只能放在 Android 层** —— 那里 `getKeyCode()` 给的是 `96`(NUMPAD_ENTER) vs `66`(ENTER)，分得清清楚楚：

- `MainActivity.dispatchKeyEvent(KeyEvent)` 新增：
  - `KEYCODE_NUMPAD_ENTER` → `sendShortcut("undo")`，`return true`（吃掉，不让 Chromium 当 Enter 交卷）
  - `Ctrl+Z` / `Ctrl+Shift+Z` / `Ctrl+Y` → undo/redo，同样吃掉（在 Android 层拦，免疫 Chromium 的编辑器命令抢占）
  - **每一次按键都打 logcat（`tag=CubeKeys`，含 keyCode/meta/ctrl/shift/deviceId）** —— 以后想知道某个键到底发什么，让用户按一下、`adb logcat -s CubeKeys` 一看就知道，不用再猜。
- `sendShortcut(action)` 用 `web.evaluateJavascript("window.__cube.shortcut('undo')")` 调页面。
- 页面侧新增 `window.__cube.shortcut(name)`（`index.html` 的 `__cube` 好里）：`undo` / `redo` / `reset`。

### 顺带做成「可学习」，不硬编码某一款键盘

各家宏键盘默认键位五花八门（小键盘回车 / F13 / 媒体键…），硬编码某一款的键码只会让下一个换键盘的人再踩一次。菜单里新增一行 **「小键盘」**：

- 两颗按钮「撤回键：小键盘回车」「重做键：未设置」；点一下进入学习态（按钮变「请按一下那个键…」），下一个 `keydown` 就被记下来，存进 `localStorage` 的 `store.opts.undoKey/redoKey`。
- 比对**以 `event.code` 为主**（与键盘布局/输入法无关），必要时退回 `event.key + event.location`。
  **`location` 必须一起存**：主键盘回车和小键盘回车的 `key` 都是 `"Enter"`，而主键盘回车是「交卷」，绝不能被撤回键抢走（默认值因此是 `{code:'NumpadEnter', key:'Enter', loc:3}`，只认小键盘那个）。
- 再按一次同一个键 = 清除该绑定（`undoKey=''` 表示「明确不要」，`undefined` 表示「用出厂默认」——两者必须分开，否则「清除」会诡异地退回默认值）。
- 默认撤回键 = 小键盘回车（实测值），重做键 = 未设置。

### 真机验证

```
I CubeKeys: keyCode=8   meta=0 ctrl=false     ← 按 "1" 进学习模式（也顺带证明普通按键能到页面）
I CubeKeys: keyCode=96  meta=0 ctrl=false     ← ★ 键1 被 Android 层拦到了
```

按下之后**画的那一笔确实消失了**（截图里只剩给定面 + 答案叠加，面板显示空图的 2/100、「线条干净 100」）。
注：`adb input keyevent 96` 会额外带一个 `keyCode=23`(DPAD_CENTER)，那是合成注入的副作用；真机抓包显示键盘只发 `EV_KEY KEY_KPENTER`，不会带 23。

### 测试与产物

- `test/smoke.test.js` **218**（204 → 218）。新增 14 条：默认撤回键是小键盘回车 / **主键盘回车（location 0）不匹配小键盘回车** / 小键盘回车（location 3）匹配 / 按小键盘回车真的撤销 / 学按键按一下就记下并退出学习态 / 学到的 F13 立刻生效 / 再学同一个键 = 清除 / 清除后不再撤销 / 菜单两颗按钮存在 / 恢复出厂默认 / **外壳入口 `__cube.shortcut('undo'|'redo')` 能撤销重做、未知动作返回 false**。
- APK 重建 **80.8 KB**（引入 `KeyEvent`/`Log` 后体积涨了 4 KB），已装到平板验证。
- ⚠️ **键2 / 键3 的键码还不知道** —— 但不用猜了：让用户按一下 键2、键3，`adb logcat -s CubeKeys` 就会把 `keyCode=` 打出来，照着加进 `dispatchKeyEvent` 即可。

- ⚠️ **键2 / 键3 在实测里完全不发信号**。第二轮抓取改在**平板本地落盘**（`nohup getevent -lt > /sdcard/keys.txt`，不受前台是哪个 app 影响 —— 第一轮失败就是因为平板上前台是「网易UU远程」`com.netease.uuremote`，按键全被它接走了），结果整份 2121 行日志里：
  - `event22` 2069 行（罗技鼠标的移动噪音）
  - `event17` **只有 6 行**，其中唯一的按键是 **1 次 `KEY_KPENTER`**（DOWN+UP）
  ⇒ 用户按了 键1/键2/键3 各两三次，但内核只看到 **一次** 按键。**不是没抓到，是 键2/键3 真的什么都没发。**
  这类廉价宏键盘（设备名 `EK810 BT KB 5.0`）出厂通常只映射了部分键，其余要靠它的配置软件或模式切换层才有输出。
- 所以现状是：**键1（小键盘回车）= 撤回，已实现并真机验证**；重做暂时没有可用的实体键，两条出路：① 在键盘上找一个真能发信号的键，用菜单「小键盘 → 重做键」现学；② 直接用 `Ctrl+Shift+Z`（`dispatchKeyEvent` 里已拦，不走 Chromium）。

### ★ 2026-09-21 追加：快捷键支持组合键 + 日志地址边输边存

用户原话：「我才发现之前测试小键盘的时候我其实没开机，所以是能用的，但是你自定义快捷键不支持同时输入多个键，而且退出回来就回到默认值172.26.x.x:46197」。
他随后补的一句把两件事都定死了：**「这个是我手机无限调试的端口，你可以通过这个端口 adb，回到默认值的是快捷键」** —— ① `172.26.x.x:46197` 是他**手机的无线调试（adb）端口**，跟本项目的地址框没关系；② 会「回到默认值」的东西是**快捷键**（不是地址框）。

先澄清第一句：他上一轮报「学到的键不生效」是因为那把宏键盘**没开机** —— 学习功能本身一直是好的。

**① 组合键的真 bug**（`finishLearn` / `keyMatches` / `prettyKey`）：原实现只存 `{code, key, loc}`，**修饰键（ctrl/shift/alt/meta）全丢**；`keyMatches` 也只看 code/key/location。于是学习时按 `Ctrl+Z`，记下来的是**光秃秃的 `KeyZ`** ⇒ 之后**单按 z 也会撤销**（他「不支持同时输入多个键」说的就是这个现象）。`keydown` 里那句 `if (k === 'control' || ...) return;` 只是不把修饰键本身当成答案，并没有把「当时按着 Ctrl」记下来。
修法：`finishLearn` 存 `ctrl/shift/alt/meta` 四个布尔位（`!!ev.ctrlKey` / `!!ev.shiftKey` / `!!ev.altKey` / `!!ev.metaKey`）；`keyMatches` **先比这四个位**再比 code/key/loc；`prettyKey` 前缀拼 `Ctrl+Shift+Alt+Win`；`key` 那条退路比较改成**不分大小写**（同一个键按住 Shift 时 `ev.key` 会变成大写 `Z`）。
向后兼容：老记录没有修饰位字段 ⇒ 一律按「这一位没按」算（`!!undefined === false`），**不需要迁移** —— 原来光按那个键仍然生效，而按住 Ctrl 不会再误触发它；默认值 `{code:'NumpadEnter', key:'Enter', loc:3}` 不受影响。
界面：学习态按钮文案改成「请按一下那个键…（可加 Ctrl/Shift）」，菜单 `.kbd` 帮助行补「组合键也行：按住 Ctrl 再按 Z，就学成 Ctrl+Z」。`window.__cube` 新增导出 `prettyKey` / `defaultUp`（给冒烟测试断言用）。

**② 「退出回来快捷键又变回默认」的真 bug —— `saveOpts()` 把整个 `opts` 覆盖掉了**：它原来只有一行 `st.opts = { persp: S.persp, cubeLock: S.cubeLock };` —— **整个 `opts` 换成一个新对象**，而学来的 `undoKey`/`redoKey` 恰恰存在同一个 `opts` 里。于是他只要点过菜单里的「透视强度」或「形状」（`#optLock`，两个 `onclick` 都调 `saveOpts()`），学好的键就被抹掉；重开时 `learnedKeys()` 见 `o.undoKey === undefined`，**回落到出厂默认「小键盘回车」** ⇒ 他看到的「回到默认值」。
旁证（也是定位的关键）：同一个 `opts` 里的悬浮面板位置 `dockXY` 走的是**读-改-写**（`saveDockHome`：`s.opts = s.opts || {}; s.opts.dockXY = …`），所以从来没丢过 —— **只有快捷键会莫名复位**，正好对上「别的设置都记得，就它变回去」。
修法：`saveOpts()` 改成读-改-写（`st.opts = st.opts || {}; st.opts.persp = S.persp; st.opts.cubeLock = S.cubeLock;`）。**规矩：凡是往 store 里加字段的存储函数都必须读-改-写，不许整体覆盖。**
反向验证（回归测试算数的证据）：把 `_mut.html` 里那一行改回整体覆盖 ⇒ `CUBE_HTML=_mut.html node test/smoke.test.js` **失败 2 项**，报错正是 `before=F13 after=NumpadEnter`（学到的 F13 变回默认的小键盘回车）；改回读-改-写 ⇒ 236 项全过。

**③ 顺手加固：日志地址框边输边存**（同一类隐患，但**不是**他说的那个）：`uploadLog()` 原来**只在点「传过去」时**才写 `st.upload = { url: addr }`，输完直接离开日志页这一趟就白输了。现在 `showRecords()` 给 `#upAddr` 挂 `input` + `blur` → 立刻 `saveStore`；清空输入框 = 存空串 ⇒ `upBoxHtml` 里 `(st.upload && st.upload.url) || DEFAULT_UP` 回落到内置默认，所以「清空」也有意义。另加一颗 `#upReset`「默认」按钮（恢复内置默认并记住它），提示行写明「内置默认是 `127.0.0.1:8765`；你填进去的地址会当场记住，不点「传过去」也记得」—— 用户才分得清「默认」和自己填的。

⚠️ 关于那个地址：它在项目里任何文件都不存在（三份 `index.html` / `README.md` / `使用说明.txt` 全 grep 过 `172\.26` 与 `46197`，零命中），本机也没有 172.26.x.x 网段（Tailscale `100.x.x.x` + 以太网 `192.168.x.x`），`log-server.js` 端口写死 8765（要改得 `set PORT=`）。既然他确认那是**手机的无线调试端口**，我也试了 `adb connect 172.26.x.x:46197` —— **连不上**（`10060` 超时：本机到 172.26.x.x 没有路由）。平板那条 Tailscale adb（`100.x.x.x:38251`）本轮也掉线了（同样 10060），**所以本轮的界面改动只过了无头浏览器，没能装到真机上验**。

### 测试与产物（2026-09-21）

- `test/smoke.test.js` **236**（225 → 236，+11 条）：学组合键 Ctrl+Z 连修饰键一起记下 / 按钮显示 `Ctrl+Z` / **单按 z 不再撤销** / Ctrl+Z 撤销生效 / 老数据无修饰位时「光按仍生效、带 Ctrl 不触发」 / **改「透视强度 / 形状」不会把学到的键抹掉（saveOpts 不许整体覆盖 opts）** / 菜单按钮上还写着学到的那个键 / 回主菜单后还能再进日志页 / **地址边输边存：离开再回来还是我填的那一行** / 「默认」按钮恢复内置默认 / 测试自己把设置还原（护着后面的小节）。
- 五套全绿：`score` 60 · `perfect` 23 · `free` 34 · `dragline` 115 · `smoke` **236**；打包出的桌面 html 本体（`CUBE_HTML=_ship.html`）再跑一遍 smoke = **236** ✓。
- 反向验证：`_mut.html`（只把 `saveOpts()` 改回整体覆盖这一处）跑 smoke = **236 通过 / 2 失败**，失败项正是上面加粗那两条（`before=F13 after=NumpadEnter`）—— 回归测试确实咬得住这个 bug。
- 产物：`dist/cube-challenge.apk` **92.8 KB**、`dist/cube-challenge-desktop.zip` **75.4 KB**；`index.html` / `android/assets/index.html` / `dist/desktop/立方体挑战.html` 三份 SHA-256 逐字节一致 = `FCE306E1273107CD93A2A0510F491714CA010E73C0997E611E429A68197ABFD0`（207265 字节）。
- ✅ **真机验证（Xiaomi Pad 7，`adb connect 100.x.x.x:46197`，2026-09-21）**：装上 `dist/cube-challenge.apk` 后逐条走过 —— WebView 的 DOM **不进 uiautomator 树**（dump 出来只有一个 `android.webkit.WebView` 节点），所以改成「截图定位坐标 + `input tap` 驱动 + 读屏幕上的字验收」：
  1. 菜单里存着的正是**旧代码留下的**记录：`撤回键：Z` / `重做键：X`（他当初想学 Ctrl+Z，被旧代码记成了光秃秃的 Z —— 现场物证）。
  2. 点「撤回键」→ 按钮变成「请按一下那个键…（可加 Ctrl/Shift）」（新文案，等于build 指纹）→ 再点一下取消 ✓。
  3. **点「形状」**（这一下必调 `saveOpts()`）→ 「撤回键：Z」**纹丝不动** ✓ —— 正是他报的那条，旧版在这里会变回「小键盘回车」。
  4. `am force-stop` + 重开 → 「撤回键：Z」「重做键：X」仍在 ✓（「退出回来」这一半也钉住了）。
  5. 组合键在位：`input text 'X'` 合成的是 `KEYCODE_SHIFT_LEFT` + `X`（`logcat -s CubeKeys`：`keyCode=59 meta=65 ctrl=false shift=true` 紧接 `keyCode=52`），学下来按钮显示 **「撤回键：Shift+X」** ✓（旧代码只会显示「X」）。
  6. 地址框（真 WebView）：点进去打一个 `X` → 点空白失焦 → Esc 回主菜单 → 再进训练日志，框里**还是** `100.x.x.x:8765X` ✓（全程没点过「传过去」）；点「默认」→ 变回 `100.x.x.x:8765` 并提示「已恢复成内置默认…」 ✓。
  7. `logcat -s AndroidRuntime:E chromium:E libc:F` 全程无输出。
- 顺带用 `WebView.setWebContentsDebuggingEnabled(true)`（`MainActivity.java:58`）+ `adb forward tcp:9222 localabstract:webview_devtools_remote_<pid>` 经 devtools 协议 dump 了真机的 `localStorage['cube-challenge/v1']`，**新旧两种格式同屏可见**：
  `"undoKey":{"code":"","key":"z","loc":0,"ctrl":false,"shift":false,"alt":false,"meta":false},"redoKey":{"code":"KeyX","key":"x","loc":0}`
  —— `redoKey` 是他原来那条（**没有修饰位字段 = 旧格式，走的就是向后兼容分支**），`undoKey` 是新代码写的（**四个修饰位都在**；`code` 存成空串是因为 adb 合成的按键没有 scanCode）。验证完已把 `undoKey` 恢复成 `{code:'KeyZ',key:'z',loc:0}`（与旧格式逐字段一致，标签回到「撤回键：Z」），原位如初。
- ⚠️ 两个真机上的新事实：① `MainActivity.dispatchKeyEvent` 里 `if (ctrl && code == KeyEvent.KEYCODE_Z) return true;` —— **Ctrl+Z 在 Android 层就被拦走了，永远到不了页面**，所以「学 Ctrl+Z」在平板上其实学不到（也不需要，原生已支持）；要在页面上验证修饰键，得用 Android 不拦的组合（Shift+X 实测可行）。② `adb shell input` 合成的按键 `event.code` 是空的，只有物理键盘（他那把宏键盘）才带 `KeyZ` 这种 code —— 写测试和写文档时别把两者混为一谈（本轮就因此把标签从大写的 `Z` 学成了小写 `z`，已用 devtools 改回）。
- 截图证据（`F:\Projects\cube-challenge\dist\screenshots\`）：`tablet-keyfix-1-learn-prompt.png` · `tablet-keyfix-2-shape-tapped-key-survives.png` · `tablet-keyfix-3-after-app-restart.png` · `tablet-keyfix-4-shift-x-learned.png` · `tablet-keyfix-5-restored-original.png` · `tablet-addr-{1-new-ui,2-typed-persisted,3-default-button}.png`。

## 18. 电脑版 / 发给朋友（2026-09-19 追加）

用户原话：「帮我准备一份电脑版，以防万一的朋友也要用」。

### 核心决定：不 fork，还是那一份 index.html

电脑版和手机版是**同一个文件**，不复制代码、不做分支、不搞第二套实现 —— 这条必须守住，否则以后每改一处都要改两遍，迟早分叉。区别只在「怎么送到对方手上」：手机走 APK，电脑走 `dist/cube-challenge-desktop.zip`。打包脚本 `F:\Projects\cube-challenge\build-desktop.ps1` 只是复制 + 改名 + 加说明。

### ★ 桌面端真正缺的那块：鼠标没法平移/缩放/旋转

触摸手势（双指捏合、三指轻点）笔记本上一个都没有，而**鼠标滚轮根本没接过任何监听** —— 换句话说，在这之前「电脑版」只能拖拽画线，**没法把画面推过去看消失点**（而那正是这个工具最近几轮的核心功能）。所以桌面版不是「能打开就算」，是真加了一层输入：

- **`navAbout(anchor, z, dr, ddx, ddy)`** —— 新抽出的唯一实现，把「绕 anchor 缩放 z 倍、旋转 dr 弧度、再平移」叠到视图上（`M' = anchor + z·R(dr)·(M − anchor) + delta`）。**双指手势和鼠标滚轮共用它**，两条路径数学完全一样，手感才一致；顺便把 `navApply` 里原来那份内联数学删了（消除重复）。
- **滚轮 = 以光标为中心缩放**：`navAbout(evPos(e), Math.exp(-deltaY * unit * 0.0018), 0, 0, 0)`。指数映射（每滚一格是固定比例而非固定像素）—— 放大 10 倍和缩小 10 倍对称，触控板双指搓出的小 deltaY 也天然平滑。`deltaMode === 1`（Firefox 行模式）换算成像素；监听器 `{ passive: false }` 才能 `preventDefault`（否则页面跟着滚）。
- **Shift + 滚轮 = 旋转**（`e.deltaY * 0.0016`）。
- **中键 / 右键拖动 = 平移**：`pointerdown` 里 `if (S.showAnswer || e.button === 1 || e.button === 2)` 走 `S.pan` 分支。左键在画图阶段必须留给画线，所以平移得换个键；加上 `cv.addEventListener('contextmenu', preventDefault)` 免得右键拖动弹菜单。
- 菜单里的 `.kbd` 帮助行重写成「鼠标 / 触摸 / 键盘」三段，鼠标那一行加粗。

### 交付物

- `F:\Projects\cube-challenge\dist\cube-challenge-desktop.zip` **59.5 KB**，内含 `立方体挑战.html`（157 KB）、`使用说明.txt`、`启动.bat`。
- `启动.bat` **故意纯 ASCII + 通配符**（`for %%f in ("%~dp0*.html")`）：.bat 里写中文路径在控制台代码页不对时会乱码，所以脚本里根本不出现中文文件名。
- 打包用 `[System.IO.Compression.ZipFile]::CreateFromDirectory` 而不是 `Compress-Archive`（PS 5.1 的后者会把中文文件名写坏），脚本末尾会列出压缩包内的实际条目名做校验。`.ps1` 里有中文 ⇒ 必须存成 **UTF-8 with BOM**（`Set-Content -Encoding UTF8`）。
- `dist/` 里之前散着约 40 张历史截图，已移到 `dist/screenshots/`（移动而非删除）。
- ★ 更新（用户要发给朋友那次）：`dist/cube-challenge-desktop.zip` 现为 **82.2 KB**（内含 `立方体挑战.html` 221.9 KB / `使用说明.txt` 3.5 KB / `启动.bat` 0.7 KB），html 与根 `index.html` 逐字节一致（SHA-256 `DBB99FD8FE76553F726A06F9BE9F8884CD489F2AF100D316400F7F2D9A30E1CC`）。
  - **`desktop-src\使用说明.txt` 是说明书的唯一源文件**（`build-desktop.ps1` 第 29-35 行读它、以 UTF8 重写成 `dist/desktop/使用说明.txt`）。这次把内容同步到了现状：**五种模式 → 六种**（补「闪现模式」的玩法与「点『重画这题』同一题会再闪一次」）、快捷键 `1 2 3 4 5` → `1 2 3 4 5 6`、新增「形状」两个选项（不限/锁定为正方体）对纵深的要求、以及闪现模式画图位置/大小/角度随意。
  - 记住这条链路：**改说明书只改 `desktop-src\使用说明.txt`，改完必须重跑 `build-desktop.ps1` 才进压缩包** —— 之前的说明书一直停在「五种模式」，就是因为加了闪现模式只改了 html、没改这个源文件。
  - 交付给用户的形式：`D:\Desktop\立方体挑战.html`（单文件，双击即玩，直接发这一个最省事）+ `D:\Desktop\立方体挑战-电脑版.zip`（含说明书与启动器，走「文件」发给朋友）。

### ★ 交付物本身也要跑测试

`test/smoke.test.js` 新增 `CUBE_HTML` 环境变量：

```js
const SRC = process.env.CUBE_HTML ? path.resolve(process.env.CUBE_HTML) : path.join(ROOT, 'index.html');
```

于是**打包出去的那个 html 本身**能跑全部断言，而不是只测源码 —— 打包脚本抄错文件、漏拷、编码写坏这类事故才拦得住。实测：

```
CUBE_HTML=_ship.html node test/smoke.test.js   →   全部通过：204 项 ✓
```

（`_ship.html` 是 `dist/desktop/立方体挑战.html` 的逐字节副本，改名只是为了绕开 cmd 的代码页问题。）

### `file://` 能不能存记录？—— 能，已实测

桌面版就是双击打开的（`file://`），而成绩/每日进度/面板位置/两项设置全在 localStorage 里。手机版当初改 `loadDataWithBaseURL` 给虚拟 https 源是 **Android WebView 特有的限制**，桌面浏览器没有。证据：冒烟测试本身就是用 `file:///` + 临时 profile 跑 `--dump-dom`，而其中「dockXY 真的落进 localStorage」「设置重开还在」「全程控制台无报错」几条都过了 —— 那几条一旦 localStorage 抛错就会红。

### 测试与产物

- `node test/score.test.js` 60 · `test/free.test.js` 34 · `test/dragline.test.js` 115 · `test/smoke.test.js` **204**（197 → 204）。
- 新增 7 条鼠标断言：滚轮放大且**以光标为中心**（光标底下那个基准点必须不动）/ 滚轮往回转能精确回到原倍率（指数映射来去对称）/ Shift+滚轮旋转 / 中键拖动平移且不画线 / 中键平移后 `S.pan` 清干净 / 右键拖动平移 / **反面对照：画图阶段左键仍然是画线、视角不动**。
- 踩到的测试坑：`WheelEvent`/`MouseEvent` 的 `clientX/clientY` **按规范是整数**，页面收到的是四舍五入后的值。第一次断言差了 0.16px，是因为拿「我想要的 500,300」去比「页面实际收到的 500,299.7」—— 测的是测试自己的舍入。改成先算 `Math.round(rc.left + 500) - rc.left` 再断言，两边都精确到 1e-6。

## 17. 本版产物

- `dist/cube-challenge.apk` **72.8 KB**（包名 `com.cubechallenge.app`，应用名「立方体挑战」），签名 v2/v3 通过，`&\ .\build-apk.ps1 -SkipIcon` 构建成功。
- `MainActivity.java` 新增 WebView 焦点三行 + `onWindowFocusChanged` 覆写（见 §16）。
- ⚠️ **仍未在真机上验**：宏键盘 键1/键2 是否真的撤回/重做（这一版的核心修复，但真机验证需要外接那把 16 键键盘）；双指平移/缩放/旋转的实际手感；`NAV_MOVE = 56` 在真机上会不会显得「推不动」。`adb` 只能合成单指事件，多指手势和键盘都只能靠无头浏览器里合成的 touch/key 事件覆盖。

## 26. ★ 2026-12-14：界面精简 + 角度难度 + 自由模式「自洽分」

### 用户原话（当作验收标准）
> 「我想重构这个项目，主要优化UI，还有角度感觉很难出现那种很难画的角度，以及你有没有其他想法」
> 「emm，我想要简洁一点的设计，但是也不能摸不着头脑，这种要怎么做出来啊」
> 「短说明就不需要了，AI味就很重」
> 「自由模式下明明画的更不贴合，但是比学习模式分数还高，这种要怎么办啊」
> 「都行，你决定吧」

### ① UI：从「一张卡片堆」改成「一列清单 + 两个抽屉」
- 主菜单不再按模式配 emoji 和一句介绍；只留模式名 + `1–6` 数字角标，分成「练习」（学习 / 普通 / 每日）和「更多」（自由 / 训练日志 / 闪现）。顺序顺便和原键盘 `1–6` 对齐，不再出现「菜单第二行是闪现、快捷键却是 6」。
- 设置和操作说明收进两个 `<details>`：`#optDrawer` 的摘要行始终显示当前状态（`透视 中 · 角度 混合 · 形状 不限`）；`#optSummary` 由 `syncOpts()` 现算。收起不代表看不见，点开才铺开全部选项。
- 视觉收敛到一套：深灰蓝底 + 偏暖文字 + 一个黄铜色强调；主按钮、选中态、小角标统一。顶栏的「模式 / 时间」胶囊只在画图与看答案时显示（`showOverlay` 给 `#app` 切 `.in-game`），菜单和记录页不再露两个 `—`。
- 交卷后顶部操作提示自动收起，避免和消失点标签抢位置；结果面板画布不动/左上悬浮/可拖/收起成胶囊这些老约束全部保留。
- 手机底栏改成「工具一排、操作一排」：工具按钮 `flex:0 0 auto`，不再把「直线」挤到中间行或把「撤销」两个字竖着断行；窄屏下日志地址框独占一行，「传过去 / 默认」不再断字。
- 结果/日志卡片上的 `btnrow` 真的 sticky 吸底了（之前要求里写了，但 CSS 没有；面板内容高时按钮会被滚出可视区）。

### ② 角度难度：常规 / 混合 / 刁钻
- 内核新增 `ANGLE_LEVELS` 与 `HARD_ANGLE`：
  - `std`：与旧版 `makeParams` 相同的 yaw/pitch/roll 范围，**不额外消费随机数**，老种子逐位不变题。
  - `hard`：pitch 48–66°、roll 32–58°（实测这两个区间仍有约 4–5% 的候选能通过全部合法性过滤，反而比旧范围更稳地出题）。
  - `mix`：**每道题只掷一次** 45% 决定走常规还是刁钻，然后在该档内摇到合法为止。⚠️ 不能每次尝试都重新掷 —— 常规候选更容易过过滤，会把混合档几乎全变成常规（第一版实测只剩 6.8% 刁钻）。
- `makeParams` 新增 `opts.angle`，参数对象带 `angle` 字段；`S.angle` 默认 `mix`、进 store 的 `opts.angle`；`beginRound()` 传 `angle: S.angle`；菜单三颗 `.seg[data-angle]` 当场存盘；摘要行即时更新。
- 角度难度和透视强度互不干扰：前者只改出题姿态，后者只改 `dist` 区间 / `farMax`。刁钻档的题已经用「标准答案自己考自己」验过：3 档透视 × 正方体/长方体 × 80 题 = 480 题全部 100 分。

### ③ 自由模式：别再和「有标准答案的分数」混在一起
- 口径事实：自由模式没有标准答案，系统会反推一个最接近你笔迹的立方体；你画得越歪，它越能找一个同样歪的立方体来配你。所以自由模式量的是**自洽性**，不是「画对没有」。把它的分和学习/普通/每日放同一个 0–100 里比，本身就是误导。
- 这次的修法：
  - 结果卡标题改成「**自由模式 · 自洽分**」，说明改成「系统按你的笔迹反推一个最接近的立方体，再量你的线离它多远。只和自由模式自己比。」（顺手修掉旧文案里真的会显示出来的 `**自洽性**` 字样）。
  - `showRecords()` 把记录分成两段：**有标准答案的模式**（普通/每日/闪现）和**自由模式 · 自洽分**。两段各有自己的趋势图和平均/最高/最低；自由模式不再混进主平均，训练日志列表也分开展示。
  - 每条新记录额外存 `persp / angle / cubeLock`；`log-report.js` 读日志时用这些设置重建题面（老日志没有这些字段就走默认），报告里的平均/趋势也把自由模式单独列。
- **没有硬调 `FREE_TOL`（7.5%）或自由模式权重**：那是手抖容差，硬压低只会误伤正常抖动；自由模式根本没有绝对参照，再严也不能变成「和学习模式可比」。先把话说清、日志分开。等有具体一局「更不贴合却高分」的截图/日志，再拿真实笔迹校准。

### 测试与产物
- 新增 `test/angle.test.js` **13 项**：常规档与不传 angle 逐位一致 / 混合与刁钻确定性 / 800 道刁钻题全部合法且 pitch/roll 在规定范围 / 混合约 45% / 480 道刁钻题完美答案仍满分。
- `test/smoke.test.js` **270 → 282**（+12）：角度三档存在 / 默认混合 / 摘要显示当前值 / 设置默认折叠 / 点刁钻后状态+高亮+摘要+localStorage / 刁钻题 pitch 48–66 与 roll 32–58 / 调回混合；自由结果卡写着「自洽分」和「只和自由模式自己比」；训练日志里自由模式独立成区、主趋势只数非自由模式、自由模式自己的柱状图在独立容器。
- 全量：`score` 60 · `perfect` 23 · `free` 34 · `dragline` 115 · `flash` 13 · `angle` 13 · `smoke` **282**。朋友版 smoke **278**（少的 4 条就是上传框相关的 5 换 1）。
- 产物：`dist\cube-challenge.apk` **107360 字节**（assets/index.html 242434 字节）· `dist\cube-challenge-desktop.zip` **91504 字节** · `dist\cube-challenge-desktop-friend.zip` **91402 字节**。
- 三份自己的 html 逐字节一致 = `A3CB066CDC7CB64190AC9292D4D29341CD33467812AC17BA33FB258C348E3C8A`（242434 字节）；朋友版只差 `UPLOAD_ON` 那一行。
- 顺手刷新了 `dist\立方体挑战.html` 和 `dist\立方体挑战-给朋友.zip` 这两份旧副本（原来还停在 9-28 的版本）。
- 无头浏览器（Chromium）实跑桌面 1440×900 / 平板 1280×800 / 手机 390×844，控制台无报错；截图在 `dist/screenshots/ui-v4-*` 与 `ui-v5-*`。
- ⚠️ 本机没有连着实机（`adb devices` 为空），所以这一版只过了无头浏览器与脚本回归，**没有在平板上装包验手感**。

## 27. 2026-12-15：主菜单从「弹窗」改成「全屏首页」（第一版，已被 §28 取代）

### 用户原话
> 「看起来好素，感觉像一个弹窗」

### 做法
- 主菜单阶段给 `#app` 加 `.in-menu`：顶栏 `display:none`、`#stage` 边距归零、`#ovMenu` 去掉圆角，整个窗口都是首页；进入画图/看答案时 `showOverlay()` 会把 `.in-menu` 去掉，顶栏和画布边距照旧回来。顶栏显隐会改变 `#stage` 高度，所以这里同样靠 `showOverlay()` 末尾的同步 `layout()` 兜住（§15 的硬规矩）。
- HTML 增加 `.home-hero`（大标题 + `home-art` 内联 SVG）与 `.home-menu`（原来的模式清单 / 两个折叠抽屉）。SVG 只描述题目本身：一个只画了近面的立方体、三个方向的构造线、三个消失点十字；没有加说明文案。
- 首页铺满后去掉卡片边框/阴影：右栏模式行改成「数字角标 + 名字 + 右箭头」的列表；设置与操作说明继续折叠，`#optSummary` 仍显示当前档位。没有新增任何模式介绍文案（用户 2026-12-14 说短说明 AI 味重）。
- 手机/窄屏（≤960px）自动变单列；≤560px 标题、线稿、模式行一起缩小；桌面 1440×900 与 1280×800 是左右两栏。菜单滚动仍是旧的「容器顶对齐 + 卡片 margin:auto」，矮屏装不下时能滚到头。
- `test/smoke.test.js` 新增两条：**首屏主菜单是全屏首页（顶栏收起）** / **进画图后顶栏回来、`.in-menu` 退出**；`test/smoke.test.js` 282 → **284**（朋友版 **280**）。
- 全量：`score` 60 · `perfect` 23 · `free` 34 · `dragline` 115 · `flash` 13 · `angle` 13 · `smoke` 284。

### 产物
- `dist\cube-challenge.apk` **107360 字节** · `dist\cube-challenge-desktop.zip` **93534 字节** · `dist\cube-challenge-desktop-friend.zip` **93433 字节**。
- 自己的 html（`index.html` / `android/assets/index.html` / `dist/desktop/立方体挑战.html` / `dist/立方体挑战.html`）逐字节一致 = `4F81F2172212FA9B617C26CDF0FB1DC988D2D9A00B3D9E4104C426B8CCC3BCC7`（250670 字节）；朋友版 = `4D33F7C57E217C10EEEAE688DD75C099732CA77689F3C4F9745DB02AC7675B12`（250671 字节，只差 `UPLOAD_ON` 一行）。
- 无头浏览器实跑桌面 1440×900 / 平板 1280×800 / 手机 390×844 / 900×700，控制台无报错；截图 `dist/screenshots/ui-home-desktop-menu.png`、`ui-home-desktop-settings.png`、`ui-home-tablet-menu.png`、`ui-home-phone-menu.png`、`ui-home-small-menu.png`。
- 仍未连真机。

## 28. 2026-12-15 晚：用设计 skill 做了方向稿，用户选 A「夜里的巨构」

### 用户原话
> 「还是不太ok，emm，你能去找一点设计相关的skill吗」
> 「a吧，看起来很不错」

### 过程
- 重新加载本机的 `frontend-design` 与 `ui-ux-pro-max`。前者负责视觉方向、字体/配色/构图和自检；后者负责触控/对比度/状态等 UX 规则。
- 上一版被判定为仍然像 AI 默认模板：暗底 + 单强调色 + 大标题 + 细线列表，只是把卡片换成整页，没有真正的视觉主角。于是没有继续在旧页面上叠样式，先做了两张 1440×900 方向稿：
  - `dist/design/direction-a.html` / `.png` —— 夜里的巨构：暗场里一块只亮出给定面的巨大立方体，左边衬线标题 + 模式清单。
  - `dist/design/direction-b.html` / `.png` —— 画室的纸：冷灰纸、黑色大字、红铅笔、底部墨色模式栏。
- 用户选了 A。

### 实现
- `index.html` 的 `<style id="ui-home">` 整段替换为方向 A；首页 HTML 改为 `h2.home-title` + `.home-art`（内联 SVG，viewBox 600×900 裁切）+ `.home-menu` 三块，用 CSS Grid 摆「标题/菜单 左、立方体 右」。
- 立方体用 `makeParams(33, 800, 600, {distRange:[4.2,8.8], cubeLock:true, angle:'std'})` 的投影坐标固定成插画；只亮近面，两个暗面用不同深度的绿色渐变，远端的 3 条棱用虚线，其余可见棱用冷灰线。它只是首页插画，不参与出题。
- 首页仍是全屏首页：菜单阶段 `#app.in-menu` 隐藏顶栏、`#stage` 边距归零、`#ovMenu` 无圆角；进入画图时 `showOverlay()` 退出 `.in-menu` 并调用 `layout()`。
- 桌面 >1180px 两栏：左边宽 460、标题用 `Noto Serif SC` 800 级（回退 Songti/SimSun），右边立方体高度 `min(820px, 100dvh - 80px)`。≤1180px 改「标题 → 立方体 → 模式」单列；≤560px 标题 46px、立方体 240px 高。设置/操作说明继续折叠，摘要仍显示当前档位。
- 全站配色跟着方向 A 改为绿黑 + 橙色：`--bg/#080d0e`、`--panel/#101819`、`--accent/#f06b3d`；主按钮、选中态、会话胶囊、画布底色、结果卡、训练日志的卡片背景一起换；`canvas` 背景从蓝灰换成绿黑径向渐变。画布上的红/绿/蓝家族色与给定面的蓝色保持不变。
- 没有新模式介绍文案；模式和数字键/自洽分/角度难度等逻辑都没动。菜单抽屉的打开状态、顶部胶囊显隐、画布尺寸/笔迹一致性的既有约束都保留。
- 测试：没有新增断言，`test/smoke.test.js` 仍 284 项（朋友版 280），`score` 60 · `perfect` 23 · `free` 34 · `dragline` 115 · `flash` 13 · `angle` 13。无头浏览器检查了 1440×900 / 1280×800 / 390×844 / 900×700。

### 产物
- `index.html` **254011 字节**，SHA-256 `5F90F1C02004F235AE162ECF91D10377A1842BF01E4429FE61988A15442C4AC6`；`android/assets/index.html` / `dist/desktop/立方体挑战.html` / `dist/立方体挑战.html` 逐字节一致。朋友版 = `E2F1188B46F5E7C723B7F7097475959FB63A3B1114F7DA927C1ADAEB994C5B0C`（254012 字节，只差 `UPLOAD_ON` 一行）。
- `dist\cube-challenge.apk` **111456 字节**（assets/index.html 254011 字节）· `dist\cube-challenge-desktop.zip` **94336 字节** · `dist\cube-challenge-desktop-friend.zip` **94235 字节**；`dist\立方体挑战-给朋友.zip` 同步成 94235 字节。
- 最新截图：`dist/screenshots/ui-final-desktop-menu.png`、`ui-final-desktop-settings.png`、`ui-final-tablet-menu.png`、`ui-final-phone-menu.png`、`ui-final-phone-settings.png`、`ui-final-desktop-play.png`、`ui-final-desktop-result.png`、`ui-final-desktop-records.png`。
- 仍未连真机（本机 adb 无设备），这一版没有在平板上装包验证。

## 29. 2026-12-15 夜：应用图标 + 换屏动效

### 用户原话
> 「图标也由你设计一下，还有动效也需要，也就是不能出现硬切，动画可以快，但是要有」

### 图标
- 继续用方向 A 的主题：暗场里一块只照亮给定面的立方体。设计成 512×512 的 `android/icon/ic_launcher.svg`：墨绿黑圆角底、米白近面（径向暖光）、两块深绿侧脸、橙色四角点；同一个几何也是首页插画和顶栏小标的来源。
- 用 Chromium 把 SVG 按 48 / 72 / 96 / 144 / 192（以及 512 预览）直接渲染成带透明圆角的 PNG。`build-apk.ps1` 的 Step 2 改为从 `android/icon/` 拷这些 PNG，不再用 `System.Drawing` 临时画三色线框；脚本保持 UTF-8 BOM。
- 页面 `<link rel="icon">` 内嵌同一张 SVG 的 base64（单文件仍不依赖外部资源）；游戏顶栏 `<span class="top-mark">` 放 24px 的同构图小标（深色圆角底 + 立方体），首页仍由大立方体本身当视觉主角。
- 本机 `ui-ux-pro-max` 的数据库搜索脚本没装（只有技能说明），这次实际用的是它的规则清单 + `frontend-design` 的克制/动效原则，没有伪造搜索结果。

### 动效
- 遮罩：`#ovMenu` / `#ovResult` 的隐藏不再 `display:none` 瞬间切，改成 `.overlay` 的 opacity + visibility 过渡（出 .16s、进 .24s）；这条覆盖同时保留 `showOverlay()` 原有的同步状态切换，所以测试和画布尺寸不受影响。
- 首页：标题、立方体、模式清单依次 short rise（.44–.58s），立方体上的柔光 7s 呼吸。进入游戏时顶栏/底栏分别上浮入场（.24/.26s）。
- 抽屉：设置 / 操作说明用 WAAPI 做高度 + 透明度展开收起（.19/.16s），不用原生 `<details>` 的瞬间开关；减少动态效果或没有 `Element.animate` 时直接走原生切换。
- 结果面板：收起时 overlay 宽度仍立刻变小（`smoke` 的 <200px 判定保持），但卡片在 .16s 内淡出/下移；展开反过来淡入。拖拽位置与画布尺寸都不受影响。
- `#viewChip`、提示、toast、顶部 chips 继续走 opacity；`prefers-reduced-motion` 下动画统一关闭。
- 没有新增布局高度依赖或改变 canvas 尺寸的动画。

### 测试与产物
- `test/smoke.test.js` 284 → **288**（朋友版 **284**），+4：favicon 内嵌 / 顶栏小图标 / 首页入场动画 / 换屏遮罩过渡。其余全量：`score` 60 · `perfect` 23 · `free` 34 · `dragline` 115 · `flash` 13 · `angle` 13。
- `index.html` **264311 字节**，SHA-256 `258F0275D8ECD0DF3C0B7EFAA8433438C3E3AE142F9E86619CB5168094CB15B7`；`android/assets/index.html` / `dist/desktop/立方体挑战.html` / `dist/立方体挑战.html` 逐字节一致。朋友版 = `BB36571513684B23127AB959E210AE8C1AD8D5CB1A396834AEE17999381012B5`（264312 字节，只差 `UPLOAD_ON` 一行）。
- `dist\cube-challenge.apk` **185184 字节**（assets/index.html 264311 字节，图标已替换）· `dist\cube-challenge-desktop.zip` **97939 字节** · `dist\cube-challenge-desktop-friend.zip` **97838 字节**；`dist\立方体挑战-给朋友.zip` 同步为 97838。
- 图标预览 `android/icon/ic_launcher_512.png`；动效录屏 `dist/screenshots/ui-motion.gif`（及 `.webm`）；最终界面截图仍可用 `dist/screenshots/ui-final-*.png`。
- 仍未连真机（本机 adb 无设备），这一版没有在平板上装包验证。

## 30. 2026-12-15 夜：给的那个面可以是任意矩形

### 用户原话
> 「能不能不仅有正方形，所提供的平面可以是任意矩形」

### 根因
- 现有「不限 · 可以画成长方体」其实已经会让盒子的三条棱不等，但三条棱都是在 `0.62~1` 里各摇一个数，再做整体缩放；两个近面边长的比值通常只有 1.00~1.35，看起来仍然像正方形。不是不能画长方体，是**近面的长宽比抽得太窄**。
- 形状开关和自由模式反推共用 `cubeLock`；日志重建题面靠 `persp / angle / cubeLock`。直接改默认长方体采样会让旧日志里所有 `cubeLock:false` 的题面变样，不能这么改。

### 做法
- 核心新增 `NEAR_RECT_ASPECT_MAX = 2.5`，以及 `nearFaceAxisOf(p)`：按 `assembleCube` 的同一规则（三个轴里 |camDir.z| 最大的那条就是正对相机的轴）先找近面。打开 `opts.faceRect` 时，近面的两条边一条取 1、一条取 `1/aspect`，`aspect` 在 `1~2.5` 均匀抽；哪条边更长也随机；纵深棱仍沿用旧版 `0.62~1`。三条棱都 ≤1，不破坏距离/相机前提。
- `faceRect` **缺省为 false**，旧调用路径保持原样（旧种子、旧日志都能按原样重建）。App 在 `beginRound` 里只在「普通/每日/闪光/学习 + 不锁正方体」时传 `faceRect:true`；自由模式的隐藏 core 仍固定正方体。
- 新记录增加 `faceRect` 字段（`!S.free && !S.cubeLock`）；`log-report.js` 只有 `r.faceRect === true` 才按新路径重建，旧记录缺字段走旧路径。`log-report.js`、`makeParams` 的旧路径都不消费额外随机数。
- UI 文案：「形状」按钮变成「不限 · 给的面可为任意矩形」；`desktop-src/使用说明.txt` 同步。设置摘要仍显示「形状 不限」。
- 自由模式这次专门没有动：`fitCube` 的 `CUBOID_MIN/MAX` 仍是 0.40/2.50。这一条只改「题目给的近面」，避免把已有的自由反推稳定性一起搅进来。

### 测试与产物
- 新增 `test/shape.test.js` **11 项**：
  - 旧路径 seed 42 / 20261215 的三条棱与改前逐位一致（旧日志可重建）；
  - `faceRect:false` 与不传逐位一致；
  - 800 道新题近面长宽比落在 `1:1~1:2.5`（实测 1.000~2.499），>2:1 有 252 道，长边方向三个轴都会出现；
  - 新路径同种子可复现、锁定正方体时 `faceRect` 不生效；
  - 三档透视各 1000 道新近面标准答案全部 100；
  - 新近面 120 道闪现对齐全部 100。
- `test/smoke.test.js` 288 → **289**（朋友版 **285**）：新增新日志带 `faceRect` 标记；形状按钮文案同时检查「矩形」。全量：`score` 60 · `perfect` 23 · `free` 34 · `dragline` 115 · `flash` 13 · `angle` 13 · `shape` 11 · `smoke` 289。
- `index.html` **266724 字节**，SHA-256 `BBBF148E6133646F41421F042FC918B5C28A1BF043BC1BF01E4CB2CA2B0A6427`；`android/assets/index.html` / `dist/desktop/立方体挑战.html` / `dist/立方体挑战.html` 逐字节一致。朋友版 = `C9D32646CF0CDF3250B6ABCC8C744B2C00CA13D7DEBFCFCA73ADC9238A83A9ED`（266725 字节，只差 `UPLOAD_ON` 一行）。
- `dist\cube-challenge.apk` **185184 字节** · `dist\cube-challenge-desktop.zip` **98964 字节** · `dist\cube-challenge-desktop-friend.zip` **98864 字节**；`dist\立方体挑战-给朋友.zip` 同步为 98864。
- 视觉示例：`dist/screenshots/ui-shape-rect-face.png`（一次 2.29:1 的近面）。
- 仍未连真机（本机 adb 无设备），这一版没有在平板上装包验证。


## 31. 2026-12-16 夜：练习集合壳（固定主题轮盘）+ 透视接入

### 用户决定
- 顶层是练习空间，不是透视内部的模式：**透视 / 光影 / 色彩**；轮盘十格循环重复三个空间。
- **切换轮盘不换大主题插画**；主题固定为方向 A「夜里的巨构」立方体。只换左侧标题、练习清单和当前选中的空间内容。
- 光影、色彩的主题美术先停；先把集合壳和轮盘做出来。光影那间小房间的 blockout 仍留在 `dist/design/`，不在线上。
- 训练设计（先记录，尚未实现）：
  - 光影：**外轮廓由系统提供**；四类分区 受光 / 背光 / 投影 / 高光；给 3D 场景和光向；必须覆盖曲面、多物体遮挡与相互投影；四类笔刷直接记录区域类别，不靠颜色浓度。离屏面光源可以是圆盘 / 矩形 / 条形，用来形成面状高光，**光源本身不进入视图、不加第五类**。噪声面先不做基础，高频噪声会打碎四类和投影；进阶再讨论。不做明暗层次和场景临摹（缺素材）。
  - 色彩：只做**干扰取色**——在多种颜色干扰中取画面实际显示的 RGB；先在色盘上取单目标，多目标/固有色以后。不做混色、参考临摹、笔刷练习。
  - 后续小型笔刷引擎：只有**硬圆**和**柳叶**两种笔尖；可调参数只有**大小**；无透明度/硬度/流量/颜色/压感/角度；柳叶方向跟运笔；撤销/清空是画布操作，不算笔刷参数；色彩空间不用这个笔刷。
  - 四类标签评分互斥，优先级暂定 高光 > 投影 > 受光 > 背光；生成时避免把投影落在本身背光处的模糊区域。

### 实现
- 首页改成集合入口：
  - 10 格十边形轮盘（36°/格），中心保持窗外偏移；初始停在第 3 格。几何十格与内容三周期独立：转 3 格（108°）是同一个空间；转 10 格几何回原位但内容按 `10 mod 3 = 1` 错一格；转 30 格才重新对齐。视觉上可见 3 个空间，图标箭头/内容独立于十边形。
  - 初始：西格透视、上格光影、下格色彩。每格图标带当前/相邻缩放与透明度；图标随轮盘转但保持正向；轮盘线、面、选中暖色边和菱形固定。角标同时代表镜头轮盘和内容选择。
  - 交互：拖动（指针捕获，角度增量）、惯性、吸附到 36°；点可见图标切到该空间；相邻图标可点；`↑` / `↓` 在主菜单切换空间；`prefers-reduced-motion` 下无惯性直接吸附。
  - 大主题插画 `.home-cube` 固定；只切换 `#spaceTitle`、当前菜单和轮盘内容。切换光影/色彩时左侧用对应占位菜单（标题 + 禁用模式 + 制作中），透视的六种模式和设置原样保留。
  - 透视游戏仍从原模式进入；`startMode` 与主菜单 1–6 快捷键在非透视空间下不再误开透视模式。回到主菜单时仍回到集合首页。
  - 桌面用 `min-height:509px` 保持左栏高度，避免切到占位空间时大标题上下跳；移动端保持顶部对齐。
  - 首页左上角新增「练习集」品牌小标；页面标题改为「练习集 · 离线版」。
  - 轮盘实现为集合脚本，不改原透视核心/评分/题面/日志；历史 289 项冒烟断言保留，新增 11 项集合壳断言，共 300 项。
- 文档：`desktop-src/使用说明.txt` 增加「练习集首页」说明；`README.md` 顶部加集合壳说明并把 smoke 计数从 289 更新到 300。
- 设计/美术文件不计入交付：`dist/design/` 里的轮盘、树、房间、苹果等仍是过程稿。

### 测试与产物
- 全部通过：`score` 60 · `perfect` 23 · `free` 34 · `flash` 13 · `angle` 13 · `dragline` 115 · `shape` 11 · `smoke` **300**（打包后的桌面 HTML 也是 300）。
- 浏览器验证（Playwright，Chromium）：1440×900 和 390×844 都无 console error；实际点图标切光影/色彩、主菜单 ↑↓、切到光影后故意按 `1` 不会开透视、进入透视后回集合首页；截图见 `dist/design/collection-home-final-desktop.png`、`collection-home-final-mobile.png`、`collection-home-final-light.png`。
- `index.html` **288857 字节**，SHA-256 `80AB91DD87D34CDC450FF523B3D5AE7390F0F6EFE3F05417DCD7B116AE61F5A8`；`android/assets/index.html` / `dist/desktop/立方体挑战.html` / `dist/立方体挑战.html` 同哈希；朋友版 `A30A0BF792B592A4E320AA2A93EF3F7A1464C1AB59E4E573C6F8B5D506973F74`（288858 字节，只差 `UPLOAD_ON` 一行）。
- 产物：`dist/cube-challenge.apk` **189280 字节** · `dist/cube-challenge-desktop.zip` **105239 字节** · `dist/cube-challenge-desktop-friend.zip` / `dist/立方体挑战-给朋友.zip` **105143 字节**。
- 仍未连真机（本机 adb 无设备）；移动端已用 Chromium 390×844 验证。
## 32. 2026-12-16 夜：色彩空间第一版——单目标「干扰取色」

> 干扰场视觉已在 §33 改为多层渐变 + 彩色噪声 + 纯色罩染；本节保留首版记录，计分/流程/UI 仍适用。

### 用户决定
- 先做色彩，不做光影；色彩先做**单个目标**，多目标以后。
- 只做干扰取色：目标取**画面实际显示的 RGB**；不做混色、吸管、参考临摹、笔刷练习。
- 轮盘视觉样式问题（用户反馈和 V4 稿不一样）先放着，不在这轮改；色彩做完后再回头处理。

### 实现
- 首页「色彩」里的「干扰取色」从制作中改成可点入口，按 `1` 也能开始；光影仍是占位。
- 新增全屏色彩练习层（`.color-practice`，固定在页面上，独立于透视画布）：
  - 标题「色彩 · 干扰取色」；右上角「第 n 题 / 平均分」；「← 练习集」返回；Esc 和安卓返回也会走回练习集。
  - 左侧是干扰色场：一个不透明目标圆 + 奶油色圆环目标标；背景由 60 多个彩色圆、色带、弧环和小色片构成，颜色取目标补色 + 多色相；目标最后绘制，保证目标实际显示 RGB 不被任何半透明层或暗角改变。圆环带深色垫底和四个小角标。
  - 右侧是取色区：**自绘色相/饱和度色盘**（HSV 色盘，红在上，顺时针黄→绿→青→蓝→品红绕一圈）、**明度条**、当前色块和 RGB 读数；没有吸管、没有 mixer、没有笔刷。
  - 提交前只显示「你选的」RGB，不显示目标 RGB；提交后显示目标实际 RGB、你选的 RGB、`ΔRGB` 和「匹配」分。按钮变成「下一题」。
  - 每轮一个随机目标，目标 HSV 覆盖低饱和灰到高饱和色、明度 0.30–0.92；每次从固定的中性初始蓝开始，不提前泄露。目标位置随机在画面中部。
- 计分：RGB 欧氏距离 `d = sqrt(ΔR²+ΔG²+ΔB²)`；`匹配 = max(0, min(100, round(100 × (1 - d/255))))`；`ΔRGB` 显示四舍五入的 d。该轮匹配计入当次进入的练习平均；退出再进重置本次统计。
  - 这一版**没有**把色彩成绩写进训练日志/本地历史，也没有多目标模式、色彩主题美术或光影训练。
- 代码入口：
  - `#colorPractice` 独立层，`#cpField` / `#cpWheel` / `#cpValue` 三个 canvas；`window.__colorPractice` 提供 `open / close / isOpen / submit / next / aimAtTarget / setPick / sampleTarget / getState`，测试用。
  - `window.__cube` 补了 `backToMenu`；`backToMenu` 会先关闭色彩层（安卓返回键走 `#btnBack` 时不会留下遮罩）。
  - 目标中心用 `sampleTarget()` 直接读画布像素；冒烟验证读出的 RGB 与题目目标逐位一致，确保「实际显示」不是只存了变量。
- 文档：顶部 README 把烟雾计数 300 → 310 并加色彩说明；`desktop-src/使用说明.txt` 加「色彩 · 干扰取色」操作说明。

### 测试与产物
- 全部通过：`score` 60 · `perfect` 23 · `free` 34 · `flash` 13 · `angle` 13 · `dragline` 115 · `shape` 11 · `smoke` **310**（打包后的桌面 HTML 也是 310）。
- 新增 10 项色彩断言：入口可点、进入后只有目标未作答、目标像素 RGB 逐位一致、对准目标提交 100 分/ΔRGB 0、结果卡与「下一题」、下一题题号、返回集合、色彩主菜单按 1 再进、返回后不残留遮罩。
- 浏览器实测（Chromium）1440×900 / 390×844 无 console error；鼠标点色盘、触摸点色盘、触摸明度条、提交反馈、返回、Esc 都通过。截图：`dist/design/color-practice-first.png`、`color-practice-mobile.png`、`color-practice-answered.png`。
- `index.html` **320221 字节**，SHA-256 `1C92729B64D235874A7B5FDBA0AF1470DA9E02C6588D8BA30A6E3D4EA133C81E`；`android/assets/index.html` / `dist/desktop/立方体挑战.html` / `dist/立方体挑战.html` 同哈希；朋友版 `C07945DCFCB4C1CD0664395483B9068520645FB800608645F46F376994CF1FD9`（320222 字节，只差 `UPLOAD_ON` 一行）。
- 产物：`dist/cube-challenge.apk` **197472 字节** · `dist/cube-challenge-desktop.zip` **113766 字节** · `dist/cube-challenge-desktop-friend.zip` / `dist/立方体挑战-给朋友.zip` **113668 字节**。
- 仍未连真机（本机 adb 无设备）；色彩练习尚未在 Android WebView 真机上验证。目标颜色、色盘、明度条、提交/下一题、触摸输入已在 Chromium 390×844 验证。
## 33. 2026-12-17 夜：色彩干扰场改为多层渐变 + 彩色噪声 + 纯色罩染

> 目标做法已在 §34 改为「不填色的局部色场 + 很淡的位置圈」；本节保留那版记录。

### 用户反馈
> 这个色彩有点简单了吧，而且好乱，我推荐用渐变和不同渐变叠加为主，或者一张彩色噪声图叠加上一个纯色图层调整色彩倾向
> 算了，先别管这个，先做其他的。

### 实现
- 删掉 §32 的 60 多个随机圆/色带/弧环/小色片，干扰场不再用几何形状堆叠；目标圆仍是目标。
- 新的色场按「渐变为主、噪声为辅、纯色罩染统一色彩倾向」重做：
  - 一条六段多色斜向线性渐变做底。
  - 4 个大半径 + 2 个小半径径向渐变，分别用 `screen` / `soft-light` / `overlay` 叠加。
  - 2 条不同角度的渐变光带（透明 → 颜色 → 透明）。
  - 一张 192×108 的彩色噪声图：7×4 随机颜色网格双线性插值 + 细颗粒；用 `overlay`、0.58 透明度叠在渐变上。
  - 暗角；
  - 先画目标的纯色底圆，然后整张画面（包括目标）压一层随机纯色罩染，alpha 0.18–0.31；
  - 罩染后用画布上目标中心真实采样出来的 RGB 作为目标 RGB，并反推目标的 HSV；圆环最后画在罩染层之上。
  - 调色板色相以目标底色的补色为轴均匀铺开；罩染色相由独立随机决定，不跟目标固定互补。
- 计分/流程/UI 不变：单目标、色盘 + 明度条、ΔRGB、匹配分、本次平均；不混色、不吸管、不笔刷。目标仍是纯色圆，不是渐变/噪声洞。
- 测试：仍是 8 组测试，`smoke` 310 项全过；目标像素采样、对准目标得 100、下一题/返回等旧断言保持。Playwright 1440×900 与 390×844 视觉检查无 console error。
- 新截图：`dist/design/color-gradient-final-1.png`、`color-gradient-final-2.png`、`color-gradient-final-3.png`、`color-gradient-final-mobile.png`；旧随机形状版截图 `color-practice-*.png` 留作过程稿。
- 轮盘视觉样式问题仍未动，按用户要求先放着。
- `index.html` **324349 字节**，SHA-256 `1D3CCDA53F4FA78CF386A974BD53D962B93D61DA6446103F70FFE529740DA5C5`；`android/assets/index.html` / `dist/desktop/立方体挑战.html` / `dist/立方体挑战.html` 同哈希；朋友版 `A02B3236C199629032C7BCE970B3A0FEC7D2E1D0D7FBE776B047C366E1E143C2`（324350 字节，只差 `UPLOAD_ON` 一行）。
- 产物：`dist/cube-challenge.apk` **201568 字节** · `dist/cube-challenge-desktop.zip` **115164 字节** · `dist/cube-challenge-desktop-friend.zip` / `dist/立方体挑战-给朋友.zip` **115067 字节**。
- 仍未连真机（本机 adb 无设备）；色彩场在 Android WebView 真机上的渐变/混合性能尚未验证。
## 34. 2026-12-18 凌晨：目标不再填色，只留很淡的位置圈

### 用户反馈
> 目标不需要画圈强调，或者说这个圈不要这么显眼，这个地方的颜色直接按他所在地方的颜色，现在对比度太高有点简单

### 实现
- 删掉目标的纯色底圆；目标区域不再填任何独立颜色，直接就是该位置的渐变/噪声/罩染色场。取色目标 = 画布上圈中心那一个点的最终像素 RGB（罩染之后）；目标的 HSV 也从该像素反推。
- 位置提示改成很淡的环：
  - 半径 = 画面短边 × 0.070；
  - 深色垫底 `rgba(5,9,9,.18)`，宽约 `0.06r`；奶油细线 `rgba(255,247,230,.46)`，宽约 `0.032r`；
  - 去掉粗白环、粗黑垫底和四个角标。
- 纯色罩染现在直接压在整张色场上，然后再采样目标中心；没有「先填目标、再罩染」的独立色块。
- 文案同步：头部「看圈中心那一点，选它实际显示的 RGB」，色场下方「取圈中心那一点的实际 RGB，不被周围颜色带偏」。
- `makeTarget()` 只作为调色板色相引导；`state.target` 先放引导色占位，`drawField()` 从画布采样后更新为最终目标。目标居中采样、`sampleTarget()`、`aimAtTarget()` 和 310 项冒烟保持工作。
- 测试/流程/计分未变：8 组测试，smoke 310 项全过；视觉检查 Chromium 1440×900 / 390×844 无 console error。
- 新截图：`dist/design/color-subtle-final-1.png`、`color-subtle-final-2.png`、`color-subtle-final-mobile.png`。
- `index.html` **323384 字节**，SHA-256 `03DC07BCDB968026CE4BC055361AC1188C7B52857F944FB561B463EC8A1AAA43`；`android/assets/index.html` / `dist/desktop/立方体挑战.html` / `dist/立方体挑战.html` 同哈希；朋友版 `633F5B8E9EB18FB74688A754DAC803983AE4A60D5947CC229E0311BE48DCF721`（323385 字节，只差 `UPLOAD_ON` 一行）。
- 产物：`dist/cube-challenge.apk` **201568 字节** · `dist/cube-challenge-desktop.zip` **115012 字节** · `dist/cube-challenge-desktop-friend.zip` / `dist/立方体挑战-给朋友.zip` **114914 字节**。
- 仍未连真机（本机 adb 无设备）。
## 35. 2026-12-18 凌晨：色彩主模式改为「用户图片 + 可拖动取色环」

### 用户反馈
> 我觉得这个可以当成主模式，然后可以加入一些辅助选项，如目标色填充取色环这样子的

### 实现
- 色彩练习的主路径改成**上传图片**：
  - 色场上方新工具条：`用我的图片`（加载后变成 `换张图`）、来源（`我的图片` / `合成色场`）、辅助开关 `目标色填圈`。
  - 选图走 `<input type=file accept=image/*>`；文件只在本机读成 Object URL，不上传；换图时释放旧 URL。
  - 图片按比例完整显示（contain），不裁切；超出部分留深色底。
  - 上传/换图后重置本次题号/平均分，立即在图片内随机取一个点；`下一题` 在同一张图里重新随机点。
  - 没有上传图片时仍保留原来的合成色场（渐变 + 噪声 + 纯色罩染）作 fallback。
  - 图片模式下不再压纯色罩染；目标颜色就是图片最终显示像素。图片状态在本次页面会话里保留（关掉色彩层再进仍在）；不写 localStorage。
- 取色环：
  - canvas 上的目标不再填独立色块；图片/色场直接透出。
  - 环仍是很淡的细线（半径 0.07 短边，深底 0.18、奶油线 0.46）。
  - 环上方加了透明 DOM 拖动把手（`.cp-ring-hit`）；在图片或合成色场上抓住环拖动，目标中心实时移动并重新采色；图片模式下把中心限制在图片可见区域内。提交后（answered）停止响应拖动。
  - 辅助项 `目标色填圈` 默认关；打开后用目标实际 RGB 填充环内，方便看清目标（也用在实际操作里，synthetic 模式同样生效）。
- Android 外壳补了文件选择器：
  - `MainActivity` 设置 `WebChromeClient.onShowFileChooser`，用 `ACTION_GET_CONTENT` + `image/*` 调系统选图器；`onActivityResult` 回传 `Uri[]`；不需要存储权限。
  - 产物 APK 重新编译，含 `MainActivity$2`（WebChromeClient 匿名类）。
- 仍保留的边界：
  - 目标仍是「圈中心一个点」而不是小范围平均；图片噪点/压缩重时由用户拖到更平滑的位置。
  - 图片只做 contain，不做铺满/裁切；竖图会留暗边（后面可加辅助开关）。
  - 辅助项目前只有 `目标色填圈`；没有混色、吸管、笔刷、多目标或训练日志。
  - 色彩统计仍只算当次进入的平均，退出再进重置。
- 测试：`smoke` 310 → **315**（新增 5 条：上传/填圈/把手存在、填圈默认关、图片模式切换、上传图目标像素一致、填圈开关）；其余 7 组不变。Playwright 实测了桌面/手机文件上传、拖动取色环、目标色填圈、提交/下一题，且无 console error。
- 浏览器截图：`dist/design/color-upload-test.png`、`color-upload-fill-test.png`、`color-upload-mobile-test.png`；合成色场等旧版截图保留。
- `index.html` **332176 字节**，SHA-256 `0ACB1F87E085FC48F0A4CD075B6DD61F20234B24E5CF456649202DD119356D5A`；`android/assets/index.html` / `dist/desktop/立方体挑战.html` / `dist/立方体挑战.html` 同哈希；朋友版 `0CA9507747EF2020C81979FB4E687B4DD490E261D6535F9471C99EC11CFB457A`（332177 字节，只差 `UPLOAD_ON` 一行）。
- 产物：`dist/cube-challenge.apk` **201568 字节** · `dist/cube-challenge-desktop.zip` **117400 字节** · `dist/cube-challenge-desktop-friend.zip` / `dist/立方体挑战-给朋友.zip` **117303 字节**。
- 仍未连真机（本机 adb 无设备）；Android 文件选择器只做了编译验证，未在真机走通选图流程。
## 36. 2026-12-18 凌晨：取色器改成色相环/横条 + 圆形/方形/三角形 S/V 取色器 + HSV/RGB 滑杆

### 用户反馈
> 色盘能不能加上色环，现在这个取色器应该是把明度提取出来了吧，改成外面一圈色环，有圆形取色器，方形取色器和三角形取色器，色环可以设置成水平条，切换取色器的形状用一个按钮，这个按钮在取色器右下角，比如现在是圆形取色器，点一下这个正方形标志就换成方形取色器，同时这个标志变成三角形，再点一下就三角形取色器，然后标志变成圆形，你能理解我的表述吗，还有取色器下面还能单独调整hsv值或者rgb值
>
> 对，就这个差不多

### 实现
- 取色器整体重做，旧 `#cpWheel` 色盘 + `#cpValue` 独立明度条已删除；现在是 `#cpPicker` 单画布：
  - 外圈色相环：H 在环上，红在上、顺时针；cache 为 512×512 透明中心位图。
  - 内部形状取色器：三种形状共用同一块 S/V 区域（可用尺寸 0.285 短边）：
    - 圆形：S/V 圆盘映射（Procreate / Infinite Painter 风格，不是把方形裁圆），上白、右纯色、下黑、左黑；
    - 方形：S 横向 0→1，V 纵向 0→1（左上白、右上纯色、下方黑）；
    - 三角形：白在顶点、纯色在右下、黑在左下；指针用重心坐标，颜色按 S/V 反馈。
  - 形状切换按钮 `#cpShapeBtn` 在取色器画布右下角；按钮 icon 显示**下一个**形状，循环 `圆形 → 方形 → 三角形 → 圆形`；当前圆形时显示方形，当前方形显示三角形，当前三角形显示圆形。
  - 色相环/水平条：卡片右上角 `#cpHueMode` 按钮切换；色环模式画外环，横条模式在取色器上方画 0–360 水平色相条，内部形状不换。默认色环。
  - 形状/色环/通道选择在页面会话里保持，不写 localStorage；关闭色彩层再打开仍在。
- 取色器下方新增通道面板：
  - `HSV | RGB` 标签切换；每边三根滑杆 + 数值显示。
  - HSV：H 0–359°、S/V 0–100%；RGB：R/G/B 0–255。
  - 滑杆与上面的形状、色相、色块、结果行实时同步；H 改变时重建形状位图（256×256，缓存按 hue+shape），S/V 只移动游标；三角形/圆形/方形指针均按实际几何计算。
  - 颜色验证：HSV/RGB 互相转换使用已有 `hsvFloat` / `rgbToHsv` 口径；RGB 输入 12/34/56 后状态是 h=210,s=.786,v=.2196，切换回 HSV 显示 210/79/22。
- 交互：
  - `#cpPicker` 上 pointerdown/move/up：点/拖色相环或色相条改 H，点/拖形状改 S/V；使用 pointer capture；提交后（answered）不再响应取色器拖动。
  - 形状命中各留 4–5px 边缘容差；拖出圆形/方形会 clamp，拖出三角形会 clamp 重心权重。
  - 目标色填圈、上传图片、拖动取色环、计分规则全部不动。
- 测试：`smoke` **315 → 322**。新增 7 条：新结构存在且旧明度条消失、默认圆形/色环/HSV + 按钮下一形状、形状循环、色环横条切换、RGB 面板同步、RGB 滑杆调色并切回 HSV、色相环/圆形取色器指针改色。全部 8 组通过：score 60 / perfect 23 / free 34 / flash 13 / angle 13 / dragline 115 / shape 11 / smoke 322。
- Playwright 实测（Chromium，1280×900 与 390×844 手机触摸）：
  - 桌面：默认圆盘、三种形状、色环/横条、HSV/RGB 切换、指针点击与拖动、RGB 滑杆、答案后禁拖；无 pageerror。
  - 手机：触摸点中心、形状按钮、色相模式按钮；无 pageerror。截图为 `dist/design/picker-new-desktop.png`、`picker-new-square.png`、`picker-new-triangle.png`、`picker-new-bar.png`、`picker-new-mobile.png`。
  - 性能（无头 Chromium 1280×900，连续 60 次改色）：圆形约 45ms、方形约 36ms、三角形约 59ms（含建位图与重绘）。手机上略慢，但单个改色仍可用。
- 仍保留的边界：
  - 圆形 S/V 映射采用 Procreate/Infinite Painter 风格（不是简单圆形裁切）；三角形方向为白上、纯色右下、黑左下；如果用户想要不同朝向，需再确认。
  - 形状按钮放在整个取色器画布右下角（不是内形状的右下角）。
  - 滑杆选的是圆形半径 12px 的自绘 thumb，未做 44px 触控目标级别。
  - 仍未连 Android 真机；这次新取色器只在 Playwright Chromium（含移动触摸）验证。Android 文件选择器/旧取色器真机也仍未验。
- 产物：
  - `index.html` **347519 字节**，SHA-256 `DA9B34757E1C87183070675CBCF4067EDB9E43F7F1385ED7AC6842F3B472EC40`；`android/assets/index.html`、`dist/desktop/立方体挑战.html`、`dist/立方体挑战.html` 同哈希；朋友版 `347520` 字节，SHA-256 `73BC433D43F4DF21920D8EF437737E44A593CB93A6E4C41D0E661217319B00A2`。
  - APK `dist/cube-challenge.apk` **205664 字节**，SHA-256 `9C20D22EDEBE751350E4239AF3853777E98284FC3CD7312654FC1B815CCE6EA6`。
  - 桌面包 `dist/cube-challenge-desktop.zip` **121386 字节**；朋友包 `dist/cube-challenge-desktop-friend.zip` / `dist/立方体挑战-给朋友.zip` **121291 字节**。
  - README 自测项改 322；`desktop-src/使用说明.txt` 的色彩操作段改为新取色器说明。

## 37. 2026-12-18 凌晨：圆形取色器提精度 + 边缘抗锯齿

### 用户反馈
> 这个圆的精度好像有点低，边缘锯齿好像有点强

### 修复
- 原因：形状取色器位图原来只有 256×256，圆形边缘是硬 alpha；外圈色相环位图也只有 512×512，在 2x DPR 屏上被放大后发糊/锯齿。
- 改动：
  - 色相环位图 512 → **1024×1024**（静态缓存，只生成一次）。
  - 形状取色器位图 256 → **512×512**，缓存仍按 hue+shape。
  - 圆形：边缘按到圆心的距离计算覆盖 alpha（`clamp((1-d)*Rpx+0.5,0,1)`），不再硬切。
  - 三角形：按重心权重到三条边的像素距离算覆盖 alpha（`min(w)*1.5*Rpx+0.5`），同样抗锯齿；方形保持原样（本身是直线边）。
  - 颜色仍用同一套 S/V 映射，不改变颜色/取色规则；边缘颜色在 alpha 覆盖下平滑过渡。
- 性能（无头 Chromium 1280×900，连续 60 次改色，含重建位图）：
  - 圆形 ~307ms、方形 ~128ms、三角形 ~133ms；平均每次改色约 2–5ms。手机上可能更慢，但 S/V 拖动只移动游标，不重建位图；只有改 H 才重建。
- 验证：`smoke` 仍 **322 项**全部通过（行为/API 未变）；`dist/design/picker-crisp.png` 是 2x DPR 的取色器局部截图，圆边和色相环边缘已平滑，无 pageerror。仍只在 Chromium/Playwright 验证，未连 Android 真机。
- 产物：
  - `index.html` **347694 字节**，SHA-256 `720D435BDDFF2C8EBEF94B0686496F3A51D769958F2ABBA446A6AA8ED898C1C2`；`android/assets/index.html`、`dist/desktop/立方体挑战.html`、`dist/立方体挑战.html` 同哈希；朋友版 `347695` 字节，SHA-256 `BC7C181AF4781A94318E08D3D4557E464D6B8866923610B3D40498B0F1555370`。
  - `dist/cube-challenge.apk` **205664 字节**，SHA-256 `21272BD3D4F9C384808AB6966818AD52B9B1FCC138E468058794807D5D88FD91`。
  - `dist/cube-challenge-desktop.zip` **121404 字节**；朋友包 **121309 字节**。
## 38. 2026-12-18 凌晨：三角形可选「饱和点对准色相」

### 用户反馈
> 要不要加一个三角形模式下三角形饱和点对准色相取点的可选设定

### 实现
- 三角形模式下，取色器下面出现可选勾选 `#cpTriAlign`（label `#cpTriOpt`）：`三角饱和点对准色相`。默认**关**；圆形/方形模式隐藏；切到三角形才显示。
- 打开后，三角形的纯色顶点跟随当前色相环的取点旋转：
  - 原三角形纯色顶点在右下（相对顶部顺时针 120°）；旋转角 = `(H - 120°)`，所以纯色顶点方向 = 色相 H（红上、顺时针）。
  - 整个三角形随之旋转，白/黑顶点也一起转；S/V 语义不变（纯色顶点仍是 S=1,V=1）。
  - 三角形位图仍按原方向缓存，绘制时绕中心旋转；指针命中/重心坐标/游标/轮廓都用旋转后的顶点，拖色方向跟着转。
  - `triAlignHue` 存在页面会话里，关掉色彩层再进仍在；不写 localStorage。
- 水平色相条模式没有环上取点方向：此时该勾选置灰（`title` 说明「水平色相条没有环上取点方向；切回色环后可用」），三角形回到固定方向；切回色环后恢复勾选并继续生效。
- 默认关时三角形方向与之前完全一致；其他形状、色相模式、HSV/RGB 滑杆、取色/上传/目标环/计分规则未动。
- 测试：`smoke` **322 → 324**。新增 2 条：三角形模式才显示选项且默认关；打开后纯色顶点转到当前色相方向、横条模式下勾选禁用。全部 8 组通过：score 60 / perfect 23 / free 34 / flash 13 / angle 13 / dragline 115 / shape 11 / smoke 324。
- Playwright 实测（Chromium 1280×900，2x DPR）：
  - 切到三角形 → 勾选 → 设 H=30 → 点纯色顶点位置，读回 `s≈0.988, v≈0.988`；色相环上 30° 的取点与三角形橙色顶点对齐。截图 `dist/design/picker-tri-align.png`、`picker-tri-option-aside.png`、`picker-tri-option-card.png`。
  - 切色相横条后勾选 `disabled`；切回色环后恢复 enabled；无 pageerror。
  - 手机 390×844 也验证：切三角形后选项出现、勾选正常、卡片无横向溢出；截图 `dist/design/picker-tri-option-mobile.png`。
- 仍未连 Android 真机；只在 Chromium/Playwright 验证。
- 产物：
  - `index.html` **349610 字节**，SHA-256 `161D043DBB397806E5BE794D6D5312E3E46B7F6EAEAE3D43C96DE88E90018A44`；`android/assets/index.html`、`dist/desktop/立方体挑战.html`、`dist/立方体挑战.html` 同哈希；朋友版 `349611` 字节，SHA-256 `A65C0EB08AA639821963DCFAA9E2DB20C154E091F40399F30A5DEAA6E06EAC6E`。
  - `dist/cube-challenge.apk` **205664 字节**，SHA-256 `2C987964332A67399CA05CA6A27E2D818F76142633921500E448F2173CD3AF4C`。
  - `dist/cube-challenge-desktop.zip` **121998 字节**；朋友包 **121902 字节**。

## 39. 2026-12-18 凌晨：色环紧贴正方形/三角形外接；对齐勾选缩成「对准色相」挪到顶部

### 用户反馈
> 那要不要这个色环直接做成正方形和三角形的外接（圆要留一点缝隙），然后对齐选项放切换取色器形状上面，简短一点

### 实现
- 色环/形状关系改为按形状取外接半径（只改几何，色相环本体的外半径/厚度不变）：
  - 方形：半边长 = `ringInner / √2`，四个角正好落在色环内圈（外接）。
  - 三角形：外接半径 = `ringInner`，三个顶点正好落在色环内圈。
  - 圆形：半径 = `ringInner - min*0.022`，与色环内圈留约 2.2% 短边的缝（桌面 300px 约 6.6px）。
  - 色相横条模式没有色环，仍维持原来的 0.285 短边形状尺寸，选项禁用。
  - 因形状边角现在贴到色环内圈，指针命中改成**先判形状再判色环**，避免点角/顶点被当成拖动色相环。
- 对齐选项：
  - 标签从「三角饱和点对准色相」缩成短标签 **「对准色相」**。
  - 从取色器下方挪到卡片顶部，放在「色环」按钮左侧（即整个取色器/形状按钮上方）；仍然只在三角形模式显示，默认关；横条模式置灰。
  - 逻辑不变：打开后三角形纯色顶点跟随色相环取点旋转，整个三角一起转。
- 测试：`smoke` 仍 **324 项**全部通过（标签断言改为 `对准色相`；纯色顶点测试坐标改到新的外接半径 0.415）。其余 7 组不变。
- Playwright 实测（Chromium 1280×900 2x、390×844 触摸）：
  - 圆形/方形/三角形三种外接关系和顶部短勾选都可见，无 pageerror；手机卡片无横向溢出。
  - 截图：`picker-ring-circle-aside.png`、`picker-ring-square-aside.png`、`picker-ring-triangle-aside.png`、`picker-ring-triangle-align-aside.png`、`picker-ring-triangle-align-mobile.png`。
- 产物：
  - `index.html` **350077 字节**，SHA-256 `F39715B08DE23E1D8DA200437DFC210B612BF4EA184C422C3665B138D8F428F3`；`android/assets/index.html`、`dist/desktop/立方体挑战.html`、`dist/立方体挑战.html` 同哈希；朋友版 `350078` 字节，SHA-256 `D866776154C3B277FDAB6F405622C3CA62D1A951612BB3A71056AACCC83054BD`。
  - `dist/cube-challenge.apk` **205664 字节**，SHA-256 `2FE829616D5A09EF72F3B04DF2935B2E47E0ABD44DA69C071F7CD07DD9E12A82`。
  - `dist/cube-challenge-desktop.zip` **122127 字节**；朋友包 **122030 字节**。
## 40. 2026-12-18 凌晨：自主继续开发——上传图可选「铺满」显示

> 用户睡前说「接下来你继续开发吧，我睡觉了，小决定你可以自己决定」。这轮补上了 §35 里明确留着的竖图/铺满问题。

### 实现
- 上传图现在有两种显示方式：
  - 默认 `contain`：完整显示，不裁切（竖图会留暗边）。
  - 勾选「铺满」`cover`：按短边铺满色场、超出部分裁切；更适合竖图主模式。
- UI：图片区工具条右侧「辅助」组新增勾选 `铺满`（`#cpFitWrap` / `#cpFitToggle`）；只有上传图片后出现，没图时隐藏。`辅助` 提升为组标题，和 `目标色填圈` 平级。
- 目标/取色环逻辑跟随可见图片：
  - 新增 `imageBounds()`（图片实际可见区域与色场的交集），`placeRandomImageTarget()` 在可见区域里随机落点；cover 时落点范围是整块色场。
  - 拖动目标环、切显示方式时，目标中心都 clamp 在 `imageBounds()` 内；竖图 cover→contain 若目标落在新暗边，会夹回图片内。
  - 切换显示方式后 `drawField()` 重新从目标中心采色，`state.target.rgb` 与屏幕像素一致（只影响当前未交卷的题）。
- 交卷后「铺满」开关锁定（`disabled`，标题说明「下一题再调」）；`newQuestion()` / 重新进入后解锁。
- 状态 `imageFit` 随页面会话保留，换图沿用当前铺满/完整偏好；不写 localStorage。其他取色器、计分、上传/目标色填圈规则不动。
- 测试：`smoke` **324 → 326**。新增 2 条：上传图后出现铺满开关且默认完整；铺满后目标采样仍等于题目色。原「无图时隐藏」并入上传/辅助断言。
- Playwright 实测（Chromium 1280×900 2x、390×844 触摸）：上传 180×320 竖图，contain 留暗边；勾铺满后铺满色场，目标像素与目标 RGB 逐位一致；交卷后开关 disabled、下一题恢复 enabled；手机工具条无横向溢出；无 pageerror。截图：`dist/design/fit-final-contain.png`、`fit-final-cover.png`、`fit-group.png`、`fit-mobile.png`。
- 仍未连 Android 真机。
- 产物：
  - `index.html` **352396 字节**，SHA-256 `494B19D9ACFD2E4F287388725FE616DC89EDDBF551B15D3B6E3526443793C5EF`；`android/assets/index.html`、`dist/desktop/立方体挑战.html`、`dist/立方体挑战.html` 同哈希；朋友版 `352397` 字节，SHA-256 `A5F9B129A6205CE0DDF690E36B11D9F5B35A33F457AC684FDF73383359E9A5E3`。
  - `dist/cube-challenge.apk` **209760 字节**，SHA-256 `853BB66CE24C67A9740655AD2DC441A8D26FDBE9B7095997E923CE29863A3AA5`。
  - `dist/cube-challenge-desktop.zip` **122787 字节**；朋友包 **122691 字节**。
## 41. 2026-12-18 中午：光影空间第一版——四类光影分区

### 用户决定
> 我建议先做光影，因为感觉光影模式好像很难做

### 第一版范围
- 新增独立全屏层 `#lightPractice`，从光影空间菜单点「四类光影分区」或按 `1` 进入。
- 一个可玩的题目：
  - 3D 场景：球体（曲面）+ 方块（直线面）＋地面；球体在左前、方块在右后并互相遮挡，球体投影落在方块和地面。
  - 每题随机方向光（方位 ±30–60°、仰角 36–54°，从前方照来）；显示光源方向箭头（箭头指向光源）。
  - 光线追踪在页面内用 Canvas 2D 离线算 800×500 的轮廓/明暗参考/真值标签；不依赖 three.js，不联网。
  - 真值标签四类互斥，优先级 **高光 > 投影 > 受光 > 背光**；只对受光面判断投影，背光面不误判成投影。
  - 默认只给外轮廓（球体 + 方块 + 地面），提供可选勾选「显示明暗参考」查看同一场景的打光渲染。
- 操作：
  - 四类笔刷 `受光 / 背光 / 投影 / 高光`，直接写入区域类别；互斥，后涂覆盖前涂。
  - 笔刷大小 3–60；撤回一笔（最多 24 步）；清空。
  - `交卷` 后按四类 IoU 平均分（0–100），结果面板显示总分和四类 IoU；`看答案` 在用户涂色/真值色块间切换；`下一题` 换光向。
  - 交卷后锁定笔刷/撤回/清空；光源参考开关仍可切换。
  - 键盘：`1–4` 选笔刷；`Enter` 交卷/下一题；`Ctrl+Z` 撤回；`Esc` 回练习集。
- 接入：光影菜单按钮启用；`S.screen` 使用 `light`；`backToMenu` 同时关闭光影层；主键盘处理在 `light` 屏幕让位给光影脚本自己的按键处理。
- 测试：`smoke` **326 → 334**。新增 8 条：光影入口/覆盖层、四类真值都存在、四类笔刷/参考/大小/结果元素、选笔刷与参考开关、涂满真值交卷 100 与四类 IoU 全 100、答案切换、下一题清空、返回不残留。原「光影数字键不偷开透视」改成「数字键开光影且不偷开透视」。
- Playwright 实测（Chromium 1280×900 2x、390×844 触摸）：
  - 轮廓模式、明暗参考模式、笔刷涂抹、撤回、交卷、看答案、下一题；无 pageerror；手机无横向溢出。
  - 光追 + 轮廓生成同步约 68ms（800×500）；连续 12 个随机种子四类标签都非空。
  - 截图：`dist/design/light-outline-2.png`、`light-reference-2.png`、`light-result.png`、`light-user-paint.png`、`light-mobile.png`。
- 第一版局限（后续）：
  - 场景固定（球体+方块+地面），只随机光向；没有更多布局/多球/圆柱。
  - 只用方向光，尚未做离屏面光源（圆盘/矩形/条形）的面状高光；高频噪声面、更多物体未做。
  - 没有把光影成绩写入训练日志/本机历史；只有当前进入的平均分。
  - 轮廓模式默认不显示明暗；若用户觉得太难，可把「显示明暗参考」改成默认开或在题目里提供更浅的形状提示。
  - 仍未连 Android 真机。
- 产物：
  - `index.html` **385160 字节**，SHA-256 `614A6DAF37613E43F4169EF396E073A4DB97386637DF8D5A0AEC4FD96C7AB804`；`android/assets/index.html`、`dist/desktop/立方体挑战.html`、`dist/立方体挑战.html` 同哈希；朋友版 `385161` 字节，SHA-256 `F41E66C3F9B386657F32A936870F4ACC547AF9AB50B2C8573E308286F10FC1E6`。
  - `dist/cube-challenge.apk` **213856 字节**，SHA-256 `1F14813F17F97CDB9835802C0C317D3F2245C0A425137057E434F23F6C3367A3`。
  - `dist/cube-challenge-desktop.zip` **130547 字节**；朋友包 **130448 字节**。
- 文档：README 顶部的「光影占位」改为已接入，并加光影第一版说明；`desktop-src/使用说明.txt` 新增「光影 · 四类光影分区（第一版）」；自测项改 334。
## 42. 2026-12-18 下午：光影场景改无色灰阶 + 轮廓 3x 抗锯齿

### 用户反馈
> 我建议不要加色彩倾向，全无色场景，这个描边锯齿很强

### 修复
- 去色：
  - 光影渲染的材质基色、光照、环境光、阴影、高光、背景全部改纯灰阶；不再有暖光/冷光、橙色/绿色材质倾向。
  - 轮廓模式的填充和描边也改灰阶：背景 10、地面 20、球体 36、方块 42、线 235；四类涂色标签仍保留颜色，只用来区分类别，不属于场景渲染。
  - 光源方向箭头也改成中性浅色，不再用强调橙。
- 描边抗锯齿：
  - 场景光追从 800×500 提升到 2400×1500（3 倍），再交给浏览器缩小显示；轮廓由 1px 二进制边改为中心 2–3px 的描边后按下采样，边缘明显平滑。
  - 真值/用户涂色仍为 800×500；真值从 3x 场景按 3×3 多数票下采样（平票按 高光 > 投影 > 受光 > 背光）。
  - 场景画布 2400×1500，涂色画布 800×500；轮廓开关/参考开关/评分/交互不变。
- 性能：800×500 → 3x 场景后，单题渲染同步约 327ms（无头 Chromium 1280×900）；涂色仍是 800×500，不受影响。连续 12 个种子四类真值仍都有像素。
- 测试：`smoke` 仍 **334 项**全过；其他 7 组不变。
- 验证：Playwright 2x DPR 截图 `dist/design/light-gray3-outline.png`、`light-gray3-reference.png`；轮廓和参考均无彩色倾向，圆边/方棱/地面线更平滑；无 pageerror。仍只做了 Chromium/Playwright，未连真机。
- 产物：
  - `index.html` **386341 字节**，SHA-256 `468E967F6E703D429CCCB00FA90A387E68FFF7A9B9BABDC4BF2BEC7C3327FE67`；`android/assets/index.html`、`dist/desktop/立方体挑战.html`、`dist/立方体挑战.html` 同哈希；朋友版 `386342` 字节，SHA-256 `837B26F95A62E7CBD66F0C0B2969CD0C486FD0127FD5EBE141735DA7394F57B4`。
  - `dist/cube-challenge.apk` **213856 字节**，SHA-256 `40D5E35995558E1379BFF1DEBFC1A023F1F204A5FE3BBB5EA07C5EE8BDD006CA`。
  - `dist/cube-challenge-desktop.zip` **131043 字节**；朋友包 **130949 字节**。
## 43. 2026-12-19 凌晨：光影改成亮度打分 + 模糊工具（撤掉四类区域）

### 用户反馈
> 嘶，等等，我突然想起来，光影好像不止这些，要是我们到时候直接按区域打分，那投影区域和暗面区域重叠，这部分要怎么打分，要不直接做亮度打分吧，就不记区域了，然后加一个模糊工具这样子

### 调整
- **不再记录四类区域**：
  - 撤掉 受光/背光/投影/高光 四个笔刷、四类标签、四类 IoU 结果面板；菜单项从「四类光影分区」改为「光影明暗」。
  - 场景只保留两个用途：外轮廓（顶部独立 `#lpLines` 线稿层）+ 一个 800×500 的亮度真值/场景蒙版。内部仍由 3D 光追生成，但不再给用户看类别。
- **亮度笔刷**：
  - 面板改为 `画笔 / 模糊` 两个工具 + 亮度滑杆 0–255 + 当前灰度色块。
  - 画笔直接把 `state.shade` 写入 800×500 的用户亮度图；未涂像素保持空白（透明），交卷时按 0 计。
  - 顶部线稿层始终盖在涂色层上，所以涂黑/涂灰不会把轮廓盖掉。
  - 初始为**空白底**（不是中灰底）；「清空」回到空白。
  - 撤销改为同时快照亮度图和 painted 掩码；最多 24 步。
- **模糊工具**：
  - 选中「模糊」后，用当前笔刷大小拖动；对已涂像素做 3×3 邻域平均，只揉已画区域，不把未涂区域卷进来。
  - 每次指针事件取一次亮度快照，避免边算边改；拖多遍会继续变软。键盘 `1`=画笔、`2`=模糊。
- **亮度打分**：
  - 交卷在场景像素上算 user 与真值亮度的平均绝对误差 `MAE`（0–255）。
  - 匹配 = `clamp(1 - MAE/96, 0, 1) * 100` 四舍五入；结果面板显示「亮度匹配」和「平均亮度误差」；`看答案` 切到真值灰度明暗。
  - 不再有四类 IoU/分区结果。
- **保留**：
  - 纯灰阶场景、随机方向光、光源方向箭头、球体+方块+地面、3x 轮廓抗锯齿。
  - 「显示明暗参考」和「色调分离（4 阶）」；参考默认色调分离，取消可看平滑参考。
  - 平均分、下一题、返回、手机触摸布局。
- 测试：`smoke` 仍 **334 项**（旧四类断言改为亮度/工具/误差断言；计数不变）。全部 8 组通过。
- 手动验证（Chromium 1280×900）：
  - 空白提交：match≈1、error≈94.8；`paintTruth` 后 match=100、error 0；`看答案` 正常。
  - 画笔涂 70/190 两段，模糊后边界像素出现中间值（实测 142）；撤回/清空/下一题正常；无 pageerror。
  - 截图：`dist/design/light-brightness-paint.png`、`light-brightness-truth.png`、`light-brightness-result.png`。
- 第一版边界：
  - 初始空白底，未涂=0；从纯黑开始对亮面可能比较费劲。若后续需要，可加「铺中灰底/铺当前亮度」快捷。
  - 模糊只作用于已涂像素；不做压力/流量/纹理。参考仍只是灰度渲染，不做区域标注。
  - 光影成绩尚未写入训练日志；仍未连 Android 真机。
- 产物：
  - `index.html` **391191 字节**，SHA-256 `C23A85C050364CBA710F6B48CA8A7A83B3CD1CC687A2524AD2FC6C3377CA2C65`；`android/assets/index.html`、`dist/desktop/立方体挑战.html`、`dist/立方体挑战.html` 同哈希；朋友版 `391192` 字节，SHA-256 `587FF238ED7B779AFBCED7E5AD21FA1DC191ECEB45A8AD530F2F60C7388EF5C9`。
  - `dist/cube-challenge.apk` **217952 字节**，SHA-256 `4F14E840F5CDA911E3AF7A4C9E740B7059030DE205FD84E24FA651D9935E7376`。
  - `dist/cube-challenge-desktop.zip` **131878 字节**；朋友包 **131781 字节**。
- README 光影条目、`desktop-src/使用说明.txt` 光影段改为亮度/模糊/误差口径。
## 44. 2026-12-27 下午：亮度打分下色调分离默认关

### 用户反馈
> 这个图像要不要做色调分离啊

### 决定
- 亮度打分模式下，**默认不做色调分离**：
  - 评分真值 `state.truthBright` 始终是平滑连续灰度；没有改成 4 阶。
  - 参考图仍保留可选「色调分离（4 阶）」，但默认不勾选；想看分阶可手动开启。
  - 原因：色调分离是离散 4 档，和「每像素连续亮度误差」打分相冲突；分离后参考只剩几档，反而更难对上平滑明暗。它更适合之前的四类区域标注。
- 改动：
  - `#lpPosterize` 去掉默认 `checked`；state.posterize 默认 false。
  - 参考模式默认走 `refImg`（平滑）；勾色调分离才走 `refPostImg`；评分仍用 `truthBright`。
  - README / 使用说明改成「可选，默认关」。
  - smoke：默认断言由 posterize=true 改为 false；切色调分离仍验证 on/off 双向可用。334 项全过。
- 产物：
  - `index.html` **391184 字节**，SHA-256 `DD01F2AF901B8C635D22B02ADCA82622302A4FD94E3A566257AF431EDD09F67A`；`android/assets/index.html`、`dist/desktop/立方体挑战.html`、`dist/立方体挑战.html` 同哈希；朋友版 `391185` 字节，SHA-256 `8391BB5D464CCF795B7C4D335F9170DB5FD8266248CB45BA42AF1F20F5E6805F`。
  - `dist/cube-challenge.apk` **217952 字节**，SHA-256 `56AA60CDB295A4666632C605550A80A5158C7038860DBFA9048A77A07C320CE6`。
  - `dist/cube-challenge-desktop.zip` **131878 字节**；朋友包 **131781 字节**。
## 45. 2026-12-27 下午：光影明暗增加可旋转 3D 参考浮窗

### 用户反馈
> 那就这样，emm，该练习模式下我觉得需要加一个浮窗，用来查看3d视图和理解相对位置什么的，你觉得怎么样

### 实现
- 光影面板新增 `3D 参考` 按钮；点击打开**可移动浮窗**，默认收起，不挡画画。
- 浮窗：
  - 标题栏可拖动，带 `复位` / `×`；复用当前场景 `SPH` / `BOX` / 地面 / 方向光，显示灰模、同光向和投影。
  - 窗口内拖动旋转（az / el），滚轮缩放（4.5–9），`复位` 回到初始 3/4 视角；视口 260×180，CSS 220 宽，移动端 184 宽。
  - 浮窗左上角保留光源方向箭头，随视角旋转；地面带网格，方便读相对位置。
  - 浮窗固定在视口内并限制边界；窗口尺寸变化时自动夹回屏幕。
- 渲染：独立低分辨率 3D 光追（`renderViewer`），只做灰阶明暗，不显示答案标注；与主画布、亮度真值、评分、模糊、参考/色调分离互不干扰。新题时若浮窗开着会按新光向重绘。
- 交互：`window.__lightPractice.getState()` 增加 `viewerOpen / viewAz / viewEl / viewDist`。
- 文档：README、`desktop-src/使用说明.txt` 增加 3D 参考浮窗说明。
- 测试：smoke 增加 2 项（打开并拖动旋转、收起），**336 项**全过；桌面 1280×900 与移动 390×844 实测均无 pageerror；移动端浮窗 184×160，不超出视口。
  - 截图：`dist/design/light-viewer-final.png`（桌面）、`light-viewer-mobile.png`（移动端）、`light-viewer-canvas.png`。
- 产物：
  - `index.html` **402645 字节**，SHA-256 `1C74BF4EF584E4B805FC5270BA8F56CDB78C1FE0458A2A91AE0BB8ED8D611BE8`；`android/assets/index.html`、`dist/desktop/立方体挑战.html`、`dist/立方体挑战.html` 同哈希；朋友版 `402646` 字节，SHA-256 `4218E678D74FC0DE9B64EBB8204093D2E0EEF7717AE1278DA4CBCE1872FE1B5A`。
  - `dist/cube-challenge.apk` **217952 字节**，SHA-256 `6F5CEB092DAC73702DB51C97FBBD246CFBCB5EEA2EDC68BFD892AE271405A7A4`。
  - `dist/cube-challenge-desktop.zip` **134332 字节**；朋友包 **134236 字节**。
## 46. 2026-12-27 下午：3D 浮窗改线框灰模 + 移动端手势

### 用户反馈
> emm，浮窗里面的渲染方式要想一想，主要是要能看出体积和相对位置，又不能出现光影
> 呃，对了，这个是移动端软件，所以浮窗里面需要手势操作

### 渲染
- 浮窗彻底去掉方向光、投影、高光/镜面，不再调用 `blocked` / `baseAndSpec`；视口里也不再放光源箭头。
- 改为**线框灰模**：
  - 球体：经纬线（约 30° / 22.5° 间隔）+ 轮廓；
  - 方块：六面网格（0.3 间距）+ 面交界线；
  - 地面：网格；物体/地面之间用 ID 变化和方块面变化补轮廓线；
  - 平涂灰阶区分物体（地面 44 / 球 120 / 方块 144），线条 78 / 192 / 216 / 232；无渐变、无阴影、无高光。
- 体积靠线框曲率、轮廓和遮挡；相对位置靠地面网格与深度遮挡；保留可旋转/缩放。
- 视口背景压暗，浮窗标题栏提示「线框灰模」。

### 手势
- 单指在 3D 画布拖动旋转（az / el）。
- 双指捏合缩放 `viewDist`（4.5–9），双指期间不旋转；抬起一指后自动把旋转锚点切到剩余手指，不跳视角。
- 桌面鼠标拖拽旋转、滚轮缩放仍保留。
- 标题栏拖动窗口；`复位` / `×` 按钮触控面积加大到 30×30；窗口固定定位 + 边界夹取。
- 画布/窗口 `touch-action:none`，不会带着页面滚动/缩放。

### 测试
- smoke 新增双指捏合断言，并检查浮窗无光源箭头；**337 项**全过。
- 手动：桌面 1280×900、移动 390×844 打开浮窗，线框灰模正常、无 pageerror；截图 `dist/design/light-viewer-wireframe.png`、`light-viewer-wireframe-mobile.png`、`light-viewer-wireframe-canvas.png`。
- 文档：README / 使用说明改为「线框灰模、无光影、单指转双指缩放」。
- 产物：
  - `index.html` **404187 字节**，SHA-256 `9671CE462152FD445BEE6D747B4474C56D256C0CAD7D8D324ADC4F4CDE7F82FF`；`android/assets/index.html`、`dist/desktop/立方体挑战.html`、`dist/立方体挑战.html` 同哈希；朋友版 `404188` 字节，SHA-256 `AD01688E64DA5D1BEA6CBA876EAB2BFB4786F1002D5133C0C263E0F6323034BF`。
  - `dist/cube-challenge.apk` **217952 字节**，SHA-256 `DE5A933C8DFBA864F394203E6A49FC47CA383803925BC500BB82D9A3E55A3900`。
  - `dist/cube-challenge-desktop.zip` **134966 字节**；朋友包 **134867 字节**。
## 47. 2026-12-27 下午：3D 浮窗角落固定光向投影箭头

### 用户反馈
> 那要不这样，固定一个箭头在角落，箭头的方向就是光方向在镜头下的投影

### 实现
- 在 3D 浮窗画布左上角固定一枚小箭头 + 「光」字，位置不随视角移动；箭头本体只旋转。
- 箭头方向 = 平行光方向 `state.light` 在当前 3D 浮窗相机 right/up 轴上的投影：
  `dx = dot(L, right)`、`dy = dot(L, up)`、`angle = atan2(dx, dy)`；与主画面光源方向箭头同一约定（指向光来的方向）。
- 旋转浮窗视角时角度实时更新；双指缩放只改距离，不改变方向。
- 该箭头只是方向指示，不参与线框灰模的照明/投影/高光；浮窗渲染仍为纯线框灰模。
- 文档：README / 使用说明补充「左上角固定光向箭头，方向是当前镜头投影」。
- 测试：smoke 的浮窗断言更新为「箭头存在且视角变化后角度变化」，并保留双指捏合断言；**337 项**全过。
  - 截图：`dist/design/light-viewer-arrow.png`、`light-viewer-arrow-canvas.png`。
- 产物：
  - `index.html` **405346 字节**，SHA-256 `FD2B05B0A686D5AB812687D5B11EFEC3421E95B4B1B3C6B08214A851066FC119`；`android/assets/index.html`、`dist/desktop/立方体挑战.html`、`dist/立方体挑战.html` 同哈希；朋友版 `405347` 字节，SHA-256 `9A0C071BF955259441B842B0479BED2B574820037D12E651AAF2D7932A2B664B`。
  - `dist/cube-challenge.apk` **217952 字节**，SHA-256 `6BDE4DA5C65BF3D69D44141C6B034C71081A5F70A2947E2BA9C6C23BAE05A1CF`。
  - `dist/cube-challenge-desktop.zip` **135233 字节**；朋友包 **135136 字节**。
## 48. 2026-12-27 下午：光向箭头改为光线传播方向

### 用户反馈
> 方向好像反了，现在你这个箭头指向左上

### 处理
- 之前箭头方向使用的是 `L`（指向光源）；用户要的是光线传播方向，改为 `-L`。
- 主画面左上角光向箭头、3D 浮窗左上角固定箭头一起翻转，保持同一约定；箭头均指向**光线传播方向（从光源到场景）**。
- 主画面箭头去掉太阳精灵图标，标签从「光源方向」改为「光向」；tooltip 改为「箭头指向光线传播方向」。
- 浮窗仍然只做方向指示，不参与线框灰模的照明/投影/高光；双指缩放不改变箭头方向，旋转视角会更新投影。
- 文档：README / 使用说明统一为「光线传播方向（从光源指向场景）」。
- 测试：smoke **337 项**全过；截图 `dist/design/light-arrow-flipped.png`、`light-arrow-flipped-viewer.png`（光从左上来时，箭头指向右下）。
- 产物：
  - `index.html` **405204 字节**，SHA-256 `14C24DE0D2F89F471434A2018B87B5BD0622872DAD3583CF2C6522983BDCD0D7`；`android/assets/index.html`、`dist/desktop/立方体挑战.html`、`dist/立方体挑战.html` 同哈希；朋友版 `405205` 字节，SHA-256 `2F1E6ADFC2508695B553F042C987040D88FE7A5A3797F4333FA9213C1759DA58`。
  - `dist/cube-challenge.apk` **217952 字节**，SHA-256 `6D523BBDEE99FF107E19714BB0C3E4A69F932CEC8ADC2E55BB74012374A25E8D`。
  - `dist/cube-challenge-desktop.zip` **135200 字节**；朋友包 **135102 字节**。
## 49. 2026-12-28 中午：平板反馈三连——清晰度、快捷键、首页布局

### 用户反馈
> 分辨率过低，而且不能用快捷键撤回和重做，笔刷大小和颜色也做快捷键绑定吧，而且这个主界面是不是不太对，练习选项不是在左侧吗，旁边这个轮盘不应该贴着右侧边缘吗

### 修复
- **3D 浮窗清晰度**：内部渲染从 260×180 提到 **600×416**（CSS 220 宽，平板 2.75 DPR 下基本 1:1）；线宽随分辨率补偿（`LS = VW/260`），轮廓改 2×2 描边。平板实测单次旋转重绘 17–35ms，仍可用。
- **撤回/重做**：
  - 光影补 `redo` 栈 + 面板「重做一笔」按钮；撤回/重做都带 24 步上限；新笔画/清空会清掉 redo。
  - 键盘监听从冒泡改成**捕获阶段**，避免 WebView/浏览器先吃掉 Ctrl+Z。
  - 支持 Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y，以及单键 Z 撤回 / X 重做（适配小键盘宏）。
  - 状态导出加 `undoCount` / `redoCount`；smoke 用合成键盘事件验证了 Ctrl+Z 与 Ctrl+Shift+Z。
- **笔刷大小/亮度快捷键**：
  - `[` / `]`：笔刷大小 ±1；按住 Shift 一次 ±4（3–60）。
  - `-` / `=`（含 `_` / `+`）：亮度 ±8（0–255）。
  - 面板加一行快捷键提示；键盘监听同样走捕获。
  - "颜色"按光影里的亮度处理；色彩空间本身没有画笔尺寸。
- **首页布局**：
  - 主菜单宽屏断点从 1180 下调到 **900 CSS px**；平板横屏实测 CSS 宽 1163，原来刚好掉进窄屏堆叠，现在恢复为**练习清单在左、轮盘/插画在右并贴右边缘**。手机 390 仍走堆叠布局。
  - 同步把 `home-brand` / `home-title` 的同档 1180 规则和 `min-width:1181` 改到 901；窄屏断点 900 / 560 不变。
- **真机验证**（Xiaomi Pad 7，Tailscale adb `100.x.x.x:45037`）：
  - `adb install -r --no-incremental` 成功；实测首页宽屏布局、光影快捷键（`]` / `=` / Ctrl+Z / Ctrl+Shift+Z）、3D 浮窗 600 像素宽渲染、浮窗线框清晰；`pageerror` 0。
  - 截图：`dist/design/tablet-home-new.png`（首页）、`tablet-viewer-hires.png`（3D 浮窗）、`home-tablet-layout.png`、`viewer-hi-res.png`。
  - 仍未接实体蓝牙小键盘做物理按键测试；CDP 键盘事件已过，真实键盘需用户按一下。
- **测试**：smoke **337 → 339**（+「键盘调大小/亮度」+「Ctrl+Z / Ctrl+Shift+Z 撤回重做」）；同时把 3D 画布宽度 600、重做按钮加入控件断言；全部 8 组通过。
- 产物：
  - `index.html` **407397 字节**，SHA-256 `365DBCC3458C29B8BDE9B10069DAFF29368CCE817020C40CBCFD22E3E55A1122`；`android/assets/index.html`、`dist/desktop/立方体挑战.html`、`dist/立方体挑战.html` 同哈希；朋友版 `407398` 字节，SHA-256 `5DE6BFA240C3908468A28FAC9B8B766001DA93AB097F43486A433576E1629696`。
  - `dist/cube-challenge.apk` **222048 字节**，SHA-256 `66BC13FCAADC2DE8CBA821E6770A864ED10988E8120EFCBDD04DAE781C0B8A09`。
  - `dist/cube-challenge-desktop.zip` **135726 字节**；朋友包 **135627 字节**。