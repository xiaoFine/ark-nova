# 《方舟动物园》(Ark Nova) 地图空间几何逆向分析、现行 7 图深度审计与自定义/数据地图架构方案

> **文档定位**：游戏系统策划与地图架构技术规范（只读分析与演进蓝图）  
> **适用代码基线**：`ark-nova`（`js/data.js`、`js/packs.js`、`js/engine.js`、`js/mapRenderer.js`、`js/ai.js`）  
> **编写角色**：地图策划师（Designer）  
> **核心目标**：  
> 1. 逆向拆解官方《方舟动物园》全系列地图（Maps A, 0, 1~8，及扩展包 Maps 9~10、Map Pack 2 Maps 11~14 与 BGA 平衡变体 1a~8a）的空间几何与博弈规律；  
> 2. 以图论与定量指标逐图审计本项目现行 7 张地图（`map_a`、`map_b`、`map_0`、`map_c`、`wiz_map_a`、`wiz_map_b`、`wiz_map_0`）与建图引擎规则，并输出 3 张霍格沃茨专属不规则轮廓的重构蓝图；  
> 3. 确立面向未来的**声明式自定义地图 JSON Schema v1.0**、**地图几何与数值自动校验器（Map Linter / Balance Evaluator）**及**真实世界数据地图（Data-Driven Map）自动生成管线**。

---

## 目录

- [一、官方《方舟动物园》地图空间几何逆向分析](#一官方方舟动物园地图空间几何逆向分析)
  - [1.1 官方地图谱系正本清源与整体轮廓拓扑](#11-官方地图谱系正本清源与整体轮廓拓扑)
  - [1.2 边界、入口、首建与可达性核心拓扑规则](#12-边界入口首建与可达性核心拓扑规则)
  - [1.3 岩石与水域簇群的几何布局规律与 BGA 平衡教训](#13-岩石与水域簇群的几何布局规律与-bga-平衡教训)
  - [1.4 官方全谱系地标/初始建筑与核心动线拆解（Maps A, 0, 1~14）](#14-官方全谱系地标初始建筑与核心动线拆解maps-a-0-114)
  - [1.5 印刷奖励空间梯度与「建造 II」红色限建区的博弈几何](#15-印刷奖励空间梯度与建造-ii红色限建区的博弈几何)
- [二、现行 7 张地图与建图引擎的定量空间几何审计](#二现行-7-张地图与建图引擎的定量空间几何审计)
  - [2.1 全量定量指标对比总表](#21-全量定量指标对比总表)
  - [2.2 引擎层与规则层关键空间缺陷（4 项高危问题）](#22-引擎层与规则层关键空间缺陷4-项高危问题)
  - [2.3 现行 4 套原版/海洋地图逐图几何诊断（含 ASCII 拓扑图）](#23-现行-4-套原版海洋地图逐图几何诊断含-ascii-拓扑图)
  - [2.4 霍格沃茨 3 图 100% 几何雷同问题诊断与专属不规则重构蓝图](#24-霍格沃茨-3-图-100-几何雷同问题诊断与专属不规则重构蓝图)
  - [2.5 现行代码库 9×6 矩形硬编码解耦清单](#25-现行代码库-96-矩形硬编码解耦清单)
- [三、未来「自定义地图」与「数据地图」系统架构方案](#三未来自定义地图与数据地图系统架构方案)
  - [3.1 标准化声明式地图 JSON Schema v1.0](#31-标准化声明式地图-json-schema-v10)
  - [3.2 声明式被动规则钩子 DSL（Event-Condition-Effect 沙箱）](#32-声明式被动规则钩子-dslevent-condition-effect-沙箱)
  - [3.3 地图几何与数值自动校验器（Map Linter / Balance Evaluator）](#33-地图几何与数值自动校验器map-linter--balance-evaluator)
  - [3.4 可视化地图编辑器与社区分享码协议（ANMAP1）](#34-可视化地图编辑器与社区分享码协议anmap1)
  - [3.5 「数据地图（Data-Driven Map）」端到端自动生成管线](#35-数据地图data-driven-map端到端自动生成管线)
- [四、分阶段实施路线图与团队协作接口](#四分阶段实施路线图与团队协作接口)

---

## 一、官方《方舟动物园》地图空间几何逆向分析

### 1.1 官方地图谱系正本清源与整体轮廓拓扑

在逆向官方设计前，需先厘清《方舟动物园》官方扩展与地图编号的真实归属（避免常见误解）：

| 官方发行源 | 包含地图编号与名称 | 核心空间机制定位 |
| :--- | :--- | :--- |
| **基础版（Base Game）** | **Map A**（首局教学）、**Map 0**（标准入门）、**Maps 1~8**（8 张非对称进阶图） | 奠定“基础贴边扩张 + 岩水邻接 + 建造 II 限建区 + 单一核心地标/全局被动”的黄金范式 |
| **《海洋世界》（Marine Worlds）** | **不含**独立编号新图；新增 **2 格小型水族馆 / 5 格大型穹顶水族馆**（均需至少紧邻 1 格水域）及珊瑚礁联动 | 通过“强水邻接大型特殊场馆”大幅抬升现有地图的水域战略价值与大空间留白压力 |
| **《动物园地图包 1》（Zoo Map Pack 1）** | **Map 9（Geographical Zoo 地理分区园）**、**Map 10（Rescue Station 救助站）** | 引入**大洲区域分区（Zone Partitioning）**与**地形触发挖掘塞卡（Tucking）**，打破单一地标范式 |
| **《动物园地图包 2》（Zoo Map Pack 2）** | **Map 11（Caves 溶洞）**、**Map 12（Artificial Intelligence）**、**Map 13（Drawing Board 设计蓝图）**、**Map 14（Lagoon 泻湖）** + 背面 **Tournament Map 1（锦标赛图）** | 引入“多区块围合完形奖励（Area Completion）”、“洞穴存牌产钱”及面向竞技赛的对称无异能标准图 |
| **BGA 官方平衡版（Maps 1a~8a）** | 官方作者为 Board Game Arena 竞技环境推出的 **1a~8a** 重制地形 | 修正原版 1~8 中的死锁分割、边角考古学家刷钱漏洞、以及 5 格大鸟舍/爬行馆难落位问题 |

**整体几何轮廓与格数规律**：
1. **非对称有机六边形掩码（Flat-Top Staggered Hex Grid）**：官方每张个人版图均基于平顶错列六边形网格，但**绝非单调统一的矩形框**。通过外缘锯齿缺口、左上角保护项目奖励栏退让、右侧边角收束与海湾/山崖内凹，每张图形成独特轮廓，使其在物理视觉与拓扑手感上均能“一眼识别”。
2. **总格数与有效可建空间**：官方基础与扩展版图通常包含 **约 55~66 个网格总格位**（含不可建的自然岩石、水域与不可覆盖地标），扣除约 **12~16 格**自然岩水障碍后，**有效可建草地稳定落在 40~48 格**区间（少量偏紧凑地图接近 38~40 格，偏宽阔地图达 48~52 格）。
3. **满图闭环激励（Full-Map Completion）**：官方核心规则中，当玩家完全覆盖版图上所有可建格（不含岩水）时，立即获得 **+7 魅力（Appeal）**。这使“后期边角奇偶拼图（1 格售货亭/凉亭填缝 vs 2~5 格围栏规划）”成为极具深度的终局空间博弈。

### 1.2 边界、入口、首建与可达性核心拓扑规则

官方《方舟动物园》的扩张拓扑是一棵以**外缘边界为多源起点**的连通增长树（Growing Connected Subgraph）：

1. **首建贴外缘边界法则（Strict Outer-Edge Border Rule）**：
   - 玩家建造的**第 1 座建筑**，必须至少有 1 格落在版图的**外缘可建边界格（Border Space）**上。
   - **官方 FAQ 铁律**：印刷在地图外缘的**岩石格与水域格本身不是可建边界格，且紧邻内部或边缘岩水的草地格也绝不因此变成边界格！** 只有直接与“地图外部虚空”接壤的可建格（图论上即全图邻接度 $\deg_{\text{map}}(v) < 6$ 的草地格）才属于合法边界格。
   - 即使某外缘边界格印有「建造 II」限建标志，它在规则语义上仍被认定为边界格（只是在未升级建造 II 前不可落子）。
2. **后续紧邻连通法则（Contiguous Expansion）**：
   - 第 2 座及之后所有建筑（含免费奖励赠送的 2 格围栏、凉亭、售货亭），必须至少有一条边与园内已有建筑直接相邻。
   - **关键推论**：地图的可建草地子图 $G_{\text{grass}}$ 在建造 II 状态下必须严格**单连通**（$|\text{CC}(G_{\text{grass}})| = 1$）；在建造 I 状态下，若存在未解锁红区，主连通分量必须覆盖绝大部分早中期发展区，且任何被红区隔开的次区域必须作为明确的“中后期解锁高地”存在，而不能出现无法挽回的 1 格死角。
3. **售货亭间距约束（Independent Set Spacing）**：
   - 任意两座售货亭（Kiosk）之间不可直接相邻（Axial 距离 $d(k_1, k_2) \ge 2$）。售货亭在休息阶段按**相邻的独立已入驻围栏/特殊建筑/凉亭的数量**产钱（注意：**地标本身如 Observation Tower / Outdoor Areas / Park Restaurant 在官方规则中均不计入售货亭收益**）。
   - 这导致高价值建筑枢纽周围的“2 格间距棋盘格占位”成为中前期极其重要的空间算计。

### 1.3 岩石与水域簇群的几何布局规律与 BGA 平衡教训

在《方舟动物园》中，动物卡对地形的需求分为 **4 个层级**：单水（W1）、双水（W2，如河马、北极熊、尼罗鳄、大白鲨、虎鲸）、单岩（R1）、双岩（R2，如雪豹、匈牙利树蜂）以及**水岩双栖**（W1+R1，如《海洋世界》的大西洋海鹦、地中海僧海豹）。官方地图围绕这 4 类需求演化出三大空间原型：

| 布局原型 | 几何特征 | 策略收益与规划张力 | 风险与 BGA `a` 系列重平衡教训 |
| :--- | :--- | :--- | :--- |
| **1. 边角锚点簇（Corner Anchors）** | 2~3 格紧凑岩/水簇置于四角或浅外缘 | 保护地图中央大面积完整空地，方便后期放下 5 格大鸟舍/爬行馆/深海穹顶；早期贴边即可满足 W1/R1 需求 | 若四角全塞岩水、中央全空，则动线毫无波澜（趋向“碗状平坦沙盘”），且 W2/R2 凹角点过少 |
| **2. 内嵌楔入/中轴分割簇（Peninsular / Axial Split）** | 3~5 格相连水域或岩石斜向切入中腹（如原版 Map 1 瞭望塔湖泊、Map 3 银湖、Map 2 户外区） | 制造丰富的 **W2/R2 内凹黄金位**（一格草地同时贴 2 格水/岩），迫使玩家在“抢地形凹角”与“保留 5 格大建筑走廊”间痛苦权衡 | 原版 Map 1 的南北贯穿湖泊曾造成严重东西死锁；BGA **Map 1a/2a** 的核心改动是**打通湖泊两侧绕行走廊（Circumnavigation）**，允许玩家双向合围而非单行道憋死 |
| **3. 岩水对偶交汇点（Water-Rock Nexus）** | 岩石簇与水域簇仅隔 1~2 格草地对望，或直接相邻 | 催生全图最稀缺的 **“黄金双栖位”**（1 座 2~3 格围栏同时满足水+岩需求，并可兼顾大型水族馆） | 不可过多（控制在 1~4 格为佳），使其成为中盘必争的稀缺战术高地 |

**BGA 平衡版（1a~8a）总结出的 4 条现代地图几何铁律**：
1. **可环绕性（Circumnavigability）**：除有意为之的“瓶颈桥”外，核心障碍物（湖泊/岩脊）两侧应尽量保留至少一侧可通行通道，避免单点建造失误直接锁死半张地图。
2. **岩水空间去极化（Anti-Segregation）**：原版部分地图把所有水堆在左半边、所有岩堆在右半边，导致起手方向一旦选错就整局无法打出另一侧生态动物；BGA `a` 系列将岩水均衡分布于多象限，但维持**簇群形态差异**（例如西侧“细长双水岸” vs 东侧“紧凑岩石凹槽”）。
3. **5 格异形场馆适配度（Special Building Ergonomics）**：爬行馆（5 格梯形）、大鸟舍（5 格花簇）、深海穹顶水族馆（5 格花簇 + 邻水）形状笨重，优秀地图必须在至少 **2~3 个不同象限**保留可完整容纳 5 格块而不切断主干道的腹地。
4. **反首回合边缘刷钱（Anti-Edge-Cheese）**：原版 Map 3（Silver Lake）将银湖和大量 `+2💰` 格贴在最西边外缘，导致首回合直接沿着西边缘连吃 2~3 格高额奖励（叠加考古学家卡更是一骑绝尘）；BGA **Map 3a** 将银湖整体**内移至地图中腹**，迫使玩家必须付出 1~2 步修建过渡建筑的成本才能触达核心高收益环带！

### 1.4 官方全谱系地标/初始建筑与核心动线拆解（Maps A, 0, 1~14）

官方地图之所以耐玩，根本原因在于**每一张图的“预设建筑/地标 + 空间位置”直接重写了全场的空间动线（Spatial Flow）**：

| 地图 | 预设建筑 / 核心地标 | 地标空间锚点 | 官方精确规则机制 | 塑造的核心空间动线 |
| :--- | :--- | :--- | :--- | :--- |
| **Map A** | 预建 1 座 3 格空围栏 + 1 座售货亭 | 左下角边角 | 教学友好起手；无需考虑首建选址，直接沿着预建围栏与售货亭向外展开 | **单点辐射扇形扩张**：降低新手决策瘫痪，立即体验售货亭邻接产钱 |
| **Map 0** | 无预设建筑（全开放入门） | 无固定地标 | 开放开阔版图，额外提供温和的早期金钱/声望/抽牌节奏与保护轨辅助 | **自由贴边选点**：训练玩家根据起手 4 张动物卡的岩水需求自主挑选落点 |
| **Map 1 · Observation Tower** | 瞭望塔（1 格，嵌于 4 格岩石簇中） | 原版偏中/西，1a 东移 | **相邻标准围栏翻面入驻动物时 +2 魅力**（对特殊场馆无效；塔本身不算售货亭邻接建筑） | **高地向心聚拢**：因塔嵌在岩簇内，仅有 3~4 格开放邻位，逼迫玩家把多个 1~3 格高频周转标准围栏紧贴塔周（释放野化后再入驻可重复触发！） |
| **Map 2 · Outdoor Areas** | 户外区（1 格，嵌于 5 格水域簇中） | 中腹水岸枢纽 | **相邻标准围栏视作容量 +2**（1 格装 3 格兽、3 格装 5 格巨兽；对特殊场馆无效） | **以小博大省地引擎**：将 1~2 格迷你围栏围绕户外区紧密排列，极大压缩前期建造成本与占地 |
| **Map 3 · Silver Lake** | 银湖（大型相连水域 + 11 格 `+2💰` 湖岸环） | 原版偏西，3a 居中 | 覆盖湖岸 `+2💰` 格立即返现，等于所有湖岸建设每格折价至 0~1 金币 | **环湖现金流引擎**：围绕中央湖泊一圈圈铺开高密度小/中围栏，利用早期流动性滚雪球 |
| **Map 4 · Commercial Harbor** | 商业港口（外缘连通节点） | 左下外缘 | **任意建筑贴临即激活**（首建可直接贴临）：每回合限 1 次，弃 1 张手牌换 +3 金币 | **港口直连启动**：强诱导玩家首步即落子于港口附近，换取极早期稳定变现，再向地图深处辐射 |
| **Map 5 · Park Restaurant** | 园区餐厅（中央枢纽节点） | 版图正中腹地 | 每次休息，**餐厅周围每有 1 格被建筑覆盖即产 +1 金币**（按格计而非按建筑计，无论围栏是否入驻；本身不算售货亭邻接） | **中央向心合围**：首步从外缘切入中腹，用大型围栏“环抱”餐厅尽量占满全部 6 个邻格，直接转化为稳定 6💰/轮永动收入 |
| **Map 6 · Research Institute** | 研究所（外缘连通节点） | 左下/边角外缘 | **任意建筑贴临即激活**：打出动物卡时可**无视 1 项前置条件**（不可无视岩/水/围栏尺寸/费用） | **快速连通跳科技**：首建贴靠研究所立即解锁高阶动物跳条件能力，彻底改变选牌与协会优先级 |
| **Map 7 · Ice Cream Parlors** | 3 处冰淇淋/售货亭奖励节点 | 分散于三象限 | 覆盖全部指定售货亭奖励格后，每次休息**全园每座售货亭额外 +1 金币** | **跨象限远程拉线**：迫使玩家从一端修长链路跨图连通三个遥远节点，同时沿途精心错落布置售货亭独立集 |
| **Map 8 · Hollywood Hills** | 3 处 `[H]` 标识格（不计入常规放置奖励） | 高地分散分布 | 每覆盖 1 个 `[H]` 翻牌库检索第 1 张赞助商入库；**覆盖全部 3 个后，所有赞助商等级永久 -1** | **赞助商定向淘金路线**：构建连接三处高地的细长走廊，加速高阶赞助商体系成型 |
| **Map 9 · Geographical Zoo** | 5 大洲色块分区（每区恰好 6 格） | 全图 5 板块拼接 | 动物入驻围栏只要有 ≥1 格落于对应大洲区，即移除该洲标记并领 5 选 1 奖励；全清 5 洲再得 **+1 保护点** | **跨界拼图最大化**：故意把大鸟舍/爬行馆/大围栏**横跨 2~3 个大洲交界线**，实现一馆触发多洲标记！ |
| **Map 10 · Rescue Station** | 多处「挖掘 Dig」地形图标 + 顶部 3 槽位 | 散布中腹与边缘 | 覆盖挖掘格时执行 Dig 1；若弃掉非爱宠动物卡，可**塞入版图顶部卡槽永久保留其全部图标** | **以建代抽补图标**：通过建造路径节奏精准触发挖掘，把卡手的高费动物直接转化为廉价的保护项目/前置图标 |
| **Map 11~14（Map Pack 2）** | 溶洞存牌 / AI 行动强度阶梯 / 4 区块完形奖励 / 人物赞助泻湖 | 分区/阶梯/水域多态 | 将空间扩张与手牌保护（Map 11）、行动卡强力化（Map 12）、完整区块永动收益（Map 13）深度绑定 | 从“点状奖励”进化为“面状区块完形 + 长期轨道解锁”的高维空间策略 |

### 1.5 印刷奖励空间梯度与「建造 II」红色限建区的博弈几何

官方地图的节奏掌控，精髓在于**“印刷奖励的价值梯度（Reward Gradient）”**与**“建造 II 限建区（Build II Restriction）”**的协同配合：

1. **印刷奖励的完整类型与等价金币估值（EV 基准）**：
   - **低阶润滑剂（EV ≈ 2.0 ~ 3.5💰）**：`+2💰`（银湖环）、`抽 1 牌 (card1)`、`+1 声望 (rep1)`、`+1 X标记 (xtoken)`、`免费凉亭 (free_pavilion)`、`免费售货亭 (free_kiosk)`。
   - **中阶节奏爆发（EV ≈ 4.5 ~ 6.0💰）**：`+5💰 (coin5)`、`机敏 (clever)`、`+2 声望 (rep2)`、`直接拿取展示区牌 (snap)`、`免费 2 格围栏 (free_enc2)`。
   - **高阶战略跃迁（EV ≈ 7.0 ~ 10.0💰）**：`免费合作动物园`、`免费合作大学`、`额外协会员工（Map 0）`、`挖掘塞卡槽位（Map 10）`。
2. **三层空间距离梯度法则（Distance-EV Gradient）**：
   - **第 0 圈（外缘边界，BFS 距离 $d = 0$）**：只放低阶润滑剂（EV ≤ 3.5，如 `card1`/`xtoken`/`coin2`），严禁将 `coin5`、`clever`、`rep2` 或多枚高价奖励成簇暴露在首回合可一网打尽的外缘！
   - **第 1~2 圈（中层过渡带，$d = 1\sim 2$）**：投放中阶节奏爆发点（`coin5`、`clever`、`free_enc2`、`snap`），要求玩家在**第 2~3 次建造**时通过精巧旋转 3~4 格围栏才可串烧吃下。
   - **第 3+ 圈或红区封锁带（深腹/锁区）**：投放最高价值奖励、双岩/双水核心地形点、以及免费合作园/大学等战略跃迁格，形成“**是否优先升级建造 II**”的核心策略分岔！
3. **「建造 II」红色限建区的 4 大黄金位置规则**：
   - **规则 A（反首回合直冲封锁）**：绝不把 6 格红区当作“装饰壁纸”全贴在荒芜的最左/最右外墙，而是嵌入**高价值奖励点本身**或其**必经走廊咽喉**上。
   - **规则 B（有效锁价值比 30% ~ 55%）**：全图红区所直接覆盖或拓扑封锁的印刷奖励 EV，应占全图总奖励 EV 的 **30% ~ 55%**；若低于 15%，玩家几乎永远不会为了地图扩张而升级建造 II（失去设计意义）。
   - **规则 C（软阻塞而非硬死锁）**：在建造 I 阶段，红区应当**抬高绕路成本**（例如把通往中央地标的直线距离从 1 步拉长到 3 步），或者**锁住地标一半的黄金邻格**（如瞭望塔 3 个开放邻格中锁住 2 个），但仍保持建造 I 主连通分量完整，不令未升建造 II 的流派直接窒息。
   - **规则 D（中后期 5 格大场馆解封区）**：将一片连续 3~5 格的红区与相邻草地拼合成“升级建造 II 后恰好可落大鸟舍/爬行馆/深海穹顶的黄金腹地”，与建造 II 本身解锁 5 格特殊场馆的能力形成完美共振！

---

## 二、现行 7 张地图与建图引擎的定量空间几何审计

本节通过对 [js/data.js](file:///Volumes/Extreme%20SSD/code/game/ark-nova/js/data.js)、[js/packs.js](file:///Volumes/Extreme%20SSD/code/game/ark-nova/js/packs.js)、[js/engine.js](file:///Volumes/Extreme%20SSD/code/game/ark-nova/js/engine.js) 及 [js/mapRenderer.js](file:///Volumes/Extreme%20SSD/code/game/ark-nova/js/mapRenderer.js) 的逐行代码审查与图论仿真脚本计算，给出全部 7 张现行地图的精确量化审计结果。

### 2.1 全量定量指标对比总表

> **估值口径**：`coin5 = 5.0`、`clever = 4.5`、`rep1 = 3.5`、`xtoken = 3.5`、`card1 = 3.0`。  
> **边界双口径**：`真边界 (True)` 指严格外缘草地（$\deg_{\text{map}} < 6$）；`引擎边界 (Engine)` 指现行 [engine.js:319-326](file:///Volumes/Extreme%20SSD/code/game/ark-nova/js/engine.js#L319-L326) 将紧邻岩/水草地一并算作首建边界后的结果。

| 指标维度 | `map_a` 瞭望塔 | `map_b` 银湖 | `map_0` 皇家林苑 | `map_c` 珊瑚海湾 | `wiz_map_a` 天文塔 | `wiz_map_b` 黑湖 | `wiz_map_0` 皮箱 | 官方建议健康区间 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **网格轮廓与总格数** | 9×6 矩形 (50) | 9×6 矩形 (50) | 9×6 矩形 (50) | 9×6 矩形 (50) | **与 map_a 100% 雷同** | **与 map_b 100% 雷同** | **与 map_0 100% 雷同** | 非对称轮廓 (50~62) |
| **地形构成 (草/水/岩/塔)** | 37 / 6 / 6 / 1 | 40 / 5 / 5 / 0 | 40 / 5 / 5 / 0 | 38 / 8 / 4 / 0 | 37 / 6 / 6 / 1 | 40 / 5 / 5 / 0 | 40 / 5 / 5 / 0 | 草 40~48，岩水 10~15 |
| **建造 II 红区格数 (占比)** | 6 (16.2%) | 6 (15.0%) | 6 (15.0%) | 6 (15.8%) | 6 (16.2%) | 6 (15.0%) | 6 (15.0%) | 6~9 (14%~20%) |
| **建造 I / II 连通分量** | `[31]` / `[37]` | `[34]` / `[40]` | `[34]` / `[40]` (含割点 `7,2`) | `[32]` / `[38]` | `[31]` / `[37]` | `[34]` / `[40]` | `[34]` / `[40]` (含割点 `7,2`) | 单连通，无 1 格死口袋 |
| **真边界 L1 / 引擎边界 L1** | 9 / **16** (+7泄漏) | 14 / **26** (+12泄漏) | 11 / **22** (+11泄漏) | 9 / **17** (+8泄漏) | 9 / **16** | 14 / **26** | 11 / **22** | 0 内部泄漏 |
| **水邻接草地 (≥1 / ≥2)** | 8 / 3 | 12 / 4 | 9 / 2 | 12 / 3 | 8 / 3 | 12 / 4 | 9 / 2 | 按卡池校准（见 3.3） |
| **岩邻接草地 (≥1 / ≥2)** | 8 / 2 | 8 / 2 | 10 / 3 | 7 / **1** | 8 / 2 | 8 / 2 | 10 / 3 | ≥2 处双岩位 |
| **单格水岩双栖 (W≥1∧R≥1)** | **0** ❌ | **0** ❌ | **0** ❌ | **0** ❌ | **0** ❌ | **0** ❌ | **0** ❌ | ≥ 1~3 格 |
| **5 格大场馆总落位数** | 86 (L1: 64) | 80 (L1: 54) | 101 (L1: 77) | 112 (L1: 90) | 86 | 80 | 101 | ≥ 45 处（多象限） |
| **3 格双岩 / 2 格水岩落位** | 14 / **1** | 9 / **2** | 15 / 3 | **7** / 5 | 14 / 1 | **9** / 2 | 15 / 3 | ≥10 / ≥4 |
| **奖励格数 & 总 EV** | 9 格 (34.5) | 9 格 (34.5) | 9 格 (34.5) | 9 格 (34.5) | 9 格 (34.5) | 9 格 (34.5) | 9 格 (34.5) | 8~12 格 (30~42) |
| **红区锁定奖励数 (EV占比)** | 2 格 (20.3%) | **0 格 (0.0%)** ❌ | **1 格 (8.7%)** ❌ | **0 格 (0.0%)** ❌ | 2 格 (20.3%) | **0 格 (0.0%)** ❌ | **1 格 (8.7%)** ❌ | 3~5 格 (30%~55%) |
| **首建贴边直达 EV (真/引擎)** | 11.0 / **24.5** | 15.0 / **34.5 (100%!)** | 7.0 / **15.0** | 6.5 / **11.5** | 11.0 / **24.5** | 15.0 / **34.5** | 7.0 / **15.0** | ≤ 10.0（且单格 ≤ 3.5） |
| **奖励平均距边界步数 (真/引擎)** | 0.86 / **0.14** | 0.78 / **0.00** ❌ | 1.00 / 0.50 | 1.44 / 0.67 | 0.86 / 0.14 | 0.78 / **0.00** | 1.00 / 0.50 | ≥ 1.00（梯次递增） |
| **首回合单建筑极限 EV (sz1/sz3/sz5)** | 5.0 / **9.5** / 9.5 | 5.0 / 8.0 / **11.5** | 4.5 / 8.0 / **11.5** | 5.0 / 8.5 / **11.5** | 5.0 / 9.5 / 9.5 | 5.0 / 8.0 / **11.5** | 4.5 / 8.0 / **11.5** | sz1≤3.5, sz3≤7.0, sz5≤8.5 |

### 2.2 引擎层与规则层关键空间缺陷（4 项高危问题）

#### 缺陷 1：`engine.js` `isBorderCell()` 的“内部岩水边界泄漏”与“9×6 硬编码”
查看 [js/engine.js:319-326](file:///Volumes/Extreme%20SSD/code/game/ark-nova/js/engine.js#L319-L326)：
```js
  isBorderCell(map, cell) {
    if (cell.col === 0 || cell.col === 8 || cell.row === 0) return true;
    const maxRow = cell.col % 2 === 0 ? 5 : 4;
    if (cell.row === maxRow) return true;
    const nbs = this.getNeighbors(map, cell);
    if (nbs.length < 6) return true;
    return nbs.some(n => n.terrain === 'rock' || n.terrain === 'water'); // ← 严重空间破坏！
  }
```
- **直接后果**：最后一行将所有**紧邻岩石或水域的内部草地**全部合法化为首步建图起点！在拥有中央湖泊的 `map_b` 与 `wiz_map_b` 上，凭空泄漏了 **12 个中腹起点**，导致全图 **9 个印刷奖励中 9 个（100% EV = 34.5）全部变成首回合 1 格建筑零距离直达格**（`meanDist = 0.00`）！在 `map_a` 上亦导致 71% 奖励 EV 零距离直达，彻底摧毁了《方舟动物园》“从外缘向核心艰难推进”的全部空间纵深！
- **扩展阻断**：前 3 行硬编码了 `col === 8` 与 `maxRow = col % 2 === 0 ? 5 : 4`。实际上在任意不规则有限六边形网格中，`nbs.length < 6` 本身即是完备且精确的拓扑边界定义，前 3 行不仅多余，还会导致任意非 9×6 自定义地图的边界判定全面崩溃。

#### 缺陷 2：地标/地图被动触发时机错误引发的“空 1 格围栏白嫖魅力”漏洞
查看 [js/engine.js:1171-1182](file:///Volumes/Extreme%20SSD/code/game/ark-nova/js/engine.js#L1171-L1182) 与 [js/engine.js:967-970](file:///Volumes/Extreme%20SSD/code/game/ark-nova/js/engine.js#L967-L970)：
- **`map_a` / `wiz_map_a`（`observation_tower`）**：中央瞭望塔 `(4,2)` 孤悬于空地中央，拥有全部 **6 格开放邻位**（而非官方嵌在岩石簇里的 3~4 格），且被动在**建造空围栏时**即刻给予 `+2 魅力`（而非官方“入驻动物翻面时”触发），甚至对特殊场馆也生效，同时售货亭把塔本身算作 1 座产钱建筑（违反官方 FAQ）。玩家只需花 `6 × 2 = 12💰`（叠加建造成本 -2 赞助商甚至 **0💰**！）在塔周铺满 6 个空的 `enc_1`，不养一只动物即可凭空暴涨 **+12 魅力**（远超观景凉亭 2💰 换 +1 魅力的基准线 200%！）。
- **`map_c`（`coral_cove`）**：同样在建造空围栏触水时立即给 `+1 魅力`，全图有 12 格触水草地，1 格空 `enc_1` 全面上位替代观景凉亭。
- **`map_b`（`silver_lake`）判定失准与上限过低**：[engine.js:1188](file:///Volumes/Extreme%20SSD/code/game/ark-nova/js/engine.js#L1188) 检查的是整座建筑是否触水（`adjWaterSet.size > 0`），而非被覆盖的奖励格本身是否临水；导致大围栏一端擦边摸水、另一端覆盖非水岸奖励格也照拿 `+2💰`。同时，相比官方银湖 11 格专属 `+2💰` 返现格，本版仅绑定 6 个印刷奖励，全局限死 +12💰 后被动彻底失效；而 `wiz_map_b`（`black_lake`）却改为“任何邻水围栏直接 +2💰”，在 12 格邻水草地上又过于泛滥。

#### 缺陷 3：红区（建造 II）沦为“左右外墙空壁纸”，完全丧失策略封锁力
现行 7 张地图全部硬凑恰好 **6 格**建造 II 限建区，且无一例外地以两条对称竖条贴在 **`col 0`（最左墙）** 与 **`col 8`（最右墙）**。定量审计表明：
- **`map_b`、`wiz_map_b`、`map_c` 锁定的奖励格数为 0 格（0.0% EV）！** 玩家整局不升建造 II、不碰左右外墙，依然能轻松拿走全图 100% 印刷奖励与 100% 地标红利！
- **`map_0`、`wiz_map_0`** 仅锁住 1 个边角 `card1`（8.7% EV），还顺带把 `(8,3)` 挤压成仅靠唯一割点 `(7,2)` 连接的 1 格死角口袋。
- **根本症结**：建造 II 红区应当封锁**中腹走廊、高价值 `coin5`/`clever` 核心格、双岩/双水极品位或地标半环**，绝不应贴在无人在意的最外侧空墙。

#### 缺陷 4：奖励模板极度同质化 + 缺失满图奖励 + 首回合超级连吃
- **7 图完全共享同一组 9 枚奖励配方**：每张图都是 `{coin5 ×2, rep1 ×2, xtoken ×2, card1 ×2, clever ×1}`，总 EV 全部锁死 34.5；[js/mapRenderer.js:55](file:///Volumes/Extreme%20SSD/code/game/ark-nova/js/mapRenderer.js#L55) 已声明 `appeal2` 但 7 图未用且 [engine.js:1201-1224](file:///Volumes/Extreme%20SSD/code/game/ark-nova/js/engine.js#L1201-L1224) 未实现；官方极具辨识度的 `free_enc2`（免费 2 格围栏）、`free_pavilion`（免费凉亭）、`free_kiosk`（免费售货亭）、`snap`（直接拿取展示牌）、`coin2`（银湖密集返现格）全部缺席。
- **首回合 2~3 连吃超模**：即便修复 `isBorderCell` 仅限真外缘，现行地图仍允许首回合 5 格围栏在 `map_b`/`map_0`/`map_c` 一步吃满 **3 枚奖励（EV = 11.5）**，在 `map_a` 首回合 3 格围栏一步双吃 `clever + coin5`（EV = 9.5），严重扭曲开局节奏。
- **缺失“满图 +7 魅力”终局结算**：引擎中未检测 `occupiedHexKeys.size === buildableCount` 时的全图完成奖励，导致后期边角填缝策略价值偏低。

---

### 2.3 现行 4 套原版/海洋地图逐图几何诊断（含 ASCII 拓扑图）

> 图例：`R` = 岩石，`W` = 水域，`T` = 地标塔，`.` = 普通草地，`2` = 建造 II 红区；`$5` = +5金币，`Rp` = +1声望，`+X` = +1X标记，`+C` = 抽1牌，`Cl` = 机敏。

#### ① `map_a` · 瞭望塔生态园（及雷同克隆 `wiz_map_a`）
```text
[ R  ]      [.+X ]      [.+C ]      [ .  ]      [ W  ]
            [ R  ]      [ .  ]      [ .  ]      [ W  ]
[ R  ]      [ .  ]      [ .  ]      [.$5 ]      [ W  ]
            [ .  ]      [ .  ]      [ .  ]      [ .  ]
[2Rp ]      [ .  ]      [ T  ]      [ .  ]      [2+X ]
            [ .  ]      [ .  ]      [ .  ]      [.+C ]
[ 2  ]      [ .  ]      [ .  ]      [ .  ]      [ 2  ]
            [ 2  ]      [ .  ]      [ .  ]      [ .  ]
[ 2  ]      [.$5 ]      [ .  ]      [.Rp ]      [ R  ]
            [ W  ]      [ .  ]      [ .  ]      [ R  ]
[ W  ]      [ W  ]      [.Cl ]      [ .  ]      [ R  ]
```
- **优点**：四角岩水对角镜像对称（NW/SE 岩各 3、SW/NE 水各 3），中央开放度高（86 处 5 格落位），是 4 图中唯一在红区里塞了 2 枚奖励（`0,2`、`8,2`）的图。
- **致命问题**：
  1. **塔位设计失衡**：`(4,2)` 孤悬中央享 6 格全开放邻位 + 建造空箱即加魅力，彻底破坏“围塔抢位”的稀缺性（官方 Map 1 塔嵌于岩簇中，仅 3~4 格邻位且需入驻才触发）。
  2. **南缘首回合暴冲**：`(4,5)` 直接把全图最强节奏格 `clever` 放在底边真边界上；首回合 3 格围栏 `4,5 -> 3,4 -> 2,4` 一步连吃 `clever + coin5`（EV = 9.5），且同时吃进 2 格水邻接。
  3. **水岩完全隔离**：四角岩水彼此远离，全图 `both_water_rock = 0`，`enc_2(w1r1)` 仅 **1** 处合法位，叠加《海洋世界》时大西洋海鹦几乎无处可放。

#### ② `map_b` · 银湖湿地公园（及雷同克隆 `wiz_map_b`）
```text
[ R  ]      [ .  ]      [ .  ]      [ .  ]      [ R  ]
            [.$5 ]      [ .  ]      [ .  ]      [.Rp ]
[ R  ]      [ .  ]      [ .  ]      [ .  ]      [ R  ]
            [ .  ]      [.+C ]      [.+X ]      [ .  ]
[ 2  ]      [.Rp ]      [ W  ]      [.Cl ]      [ 2  ]
            [ .  ]      [ W  ]      [ W  ]      [ .  ]
[ 2  ]      [ .  ]      [ W  ]      [ .  ]      [ 2  ]
            [ .  ]      [ .  ]      [.$5 ]      [ .  ]
[ 2  ]      [ .  ]      [ .  ]      [ .  ]      [ 2  ]
            [.+X ]      [ .  ]      [ .  ]      [.+C ]
[ R  ]      [ .  ]      [ .  ]      [ .  ]      [ W  ]
```
- **优点**：4 格中央银湖（`3,2 / 4,2 / 4,3 / 5,2`）是现行 4 图中**唯一形成真实内部地形环绕结构**的地图，提供 12 格水邻接与 4 格双水凹角，且南北东西均可绕行（符合 BGA 3a 理念）。
- **致命问题**：
  1. **全图最严重的边界泄漏受害者**：因中央 4 格水触发 `engine.js:325`，环湖一圈 12 格内陆草地全部变成首建起点，导致全图 **9/9 奖励格首回合 0 步直达（meanDist = 0.00）**！
  2. **空壁纸红区**：`col 0` 与 `col 8` 的 6 格红区（`0,2~0,4` 与 `8,2~8,4`）**锁定 0 枚奖励、0 处咽喉、0 处核心地形**，整局完全透明。
  3. **北部外缘暴富线**：`1,0 (coin5)` 直接暴露在顶边真边界，首回合 5 格从 `1,0` 切入湖岸 `2,2 (rep1)` + `3,1 (card1)` 一手连吃 3 枚奖励（EV = 11.5 + 银湖返现），滚雪球过猛。
  4. **单格孤立边角杂点**：`(0,5)` 孤立 1 格岩石与 `(8,5)` 孤立 1 格水域既无视觉成簇感，也缺乏生态布局逻辑。

#### ③ `map_0` · 阳光皇家林苑（及雷同克隆 `wiz_map_0`）
```text
[ W  ]      [.+X ]      [ R  ]      [ .  ]      [ 2  ]
            [ W  ]      [ .  ]      [ R  ]      [ .  ]
[ W  ]      [ .  ]      [ .  ]      [ .  ]      [ 2  ]
            [ .  ]      [ .  ]      [ .  ]      [.$5 ]
[ .  ]      [ .  ]      [ .  ]      [ .  ]      [2+C ]
            [.$5 ]      [.+C ]      [.Rp ]      [ .  ]
[ 2  ]      [ .  ]      [ .  ]      [ .  ]      [ .  ]
            [ .  ]      [ .  ]      [ .  ]      [ R  ]
[ 2  ]      [.Rp ]      [ .  ]      [.Cl ]      [ R  ]
            [ .  ]      [ W  ]      [.+X ]      [ .  ]
[ 2  ]      [ .  ]      [ W  ]      [ .  ]      [ R  ]
```
- **优点**：作为新手入门图，中腹极度宽敞（`enc_5` 高达 **101** 处合法摆位），水岩 5/5 均分，双岩单格位（3 格）为 4 图最高。
- **致命问题**：
  1. **意外造出 1 格死角割点**：东侧 `8,0/8,1/8,2` 红区与 `7,3/8,4/8,5` 岩石把 `(8,3)` 夹成一个仅由 `(7,2)` 单点相连的 **1 格死胡同口袋**（`AP_L1 = ['7,2']`），极易让新手意外堵死边角。
  2. **与 `park_resort` 被动叠加导致首回合数值爆炸**：首回合 2 格围栏 `5,4 (xtoken) + 6,4 (clever)` 花 4💰 直接拿 `xtoken + clever + 2 魅力`（净收益超 13💰 等价！）；5 格围栏可连吃 3 格奖励 + 3 魅力！
  3. **皇家林苑无空间叙事**：名为“皇家林苑”，但版图上既无中轴喷泉/花园广场、也无预设迎宾凉亭或对称林荫几何，完全看不出园林骨架。

#### ④ `map_c` · 珊瑚海湾生态园（海洋世界扩展专属图）
```text
[ W  ]      [ .  ]      [ R  ]      [ .  ]      [ W  ]
            [ W  ]      [.+C ]      [ .  ]      [ W  ]
[ W  ]      [ .  ]      [ .  ]      [ .  ]      [ W  ]
            [.$5 ]      [ .  ]      [.Cl ]      [ .  ]
[ 2  ]      [.Rp ]      [.+X ]      [ .  ]      [ 2  ]
            [ .  ]      [ .  ]      [ .  ]      [.+C ]
[ 2  ]      [ .  ]      [ .  ]      [.Rp ]      [ 2  ]
            [ 2  ]      [ .  ]      [ .  ]      [ .  ]
[ 2  ]      [ .  ]      [.$5 ]      [ .  ]      [ R  ]
            [ W  ]      [.+X ]      [ .  ]      [ R  ]
[ W  ]      [ .  ]      [ .  ]      [ .  ]      [ R  ]
```
- **优点**：8 格水域提供 53 处 5 格深海穹顶水族馆落位，中腹 112 处 5 格空间宽裕，奖励平均距真边界 1.44 步是现行 4 图中纵深感最好的。
- **致命问题**：
  1. **名不副实的“复制粘贴外壳”**：轮廓与四角贴边框架几乎原样照搬 `map_a`（连 `lvl2` 数组 `['0,2','0,3','0,4','1,3','8,2','8,3']` 都一字未改！），既没有内凹的“珊瑚海湾”轮廓，也没有伸入园内的潮汐泻湖；且复制 `map_a` 红区后没把奖励放进红区，导致 **6 格红区 0/9 锁奖**！
  2. **水岩双栖与双岩生态失衡**：尽管专为《海洋世界》设计，但单格 `both_water_rock = 0`；岩石被缩减至 4 格（其中 `4,0` 是孤立单岩），导致双岩单格仅 **1** 格、`enc_3(r>=2)` 仅 **7** 处，抽到雪豹极度坐牢。
  3. **水岸奖励严重稀缺**：虽然叫珊瑚海湾，全图 9 个奖励里竟然只有 **1** 个（`1,1 coin5`）紧邻水域！玩家去水岸建水族馆几乎吃不到奖励，去内陆吃奖励又触发不了 `coral_cove` 邻水被动，形成“水岸与奖励割裂”的反向体验。

---

### 2.4 霍格沃茨 3 图 100% 几何雷同问题诊断与专属不规则重构蓝图

#### 2.4.1 现状诊断：字节级复制与奇兽卡池需求错配

经脚本逐格比对（[js/data.js:235-315](file:///Volumes/Extreme%20SSD/code/game/ark-nova/js/data.js#L235-L315) vs [js/packs.js:591-649](file:///Volumes/Extreme%20SSD/code/game/ark-nova/js/packs.js#L591-L649)）：
- `wiz_map_a` === `map_a`（地形、奖励、红区 **100.0% 完全相同**）
- `wiz_map_b` === `map_b`（地形、奖励、红区 **100.0% 完全相同**）
- `wiz_map_0` === `map_0`（地形、奖励、红区 **100.0% 完全相同**）

更深层的系统失配在于**霍格沃茨奇兽卡池与原版动物卡池的地形需求结构截然不同**：

| 卡池 | 总物种数 | 水需求 W1 / W2+ | 岩需求 R1 / R2+ | 水岩双栖 W1+R1 | 4~5 格巨兽占比 | 地形供需结论 |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **原版基础 (`ani_*`)** | 43 | 7 / 3 (共 23.3%) | 9 / 1 (共 23.3%) | 0 | 13 / 43 (30.2%) | 岩水需求大致 1:1 平衡 |
| **海洋扩展叠加 (`ani+mar`)** | 61 | 21 / 6 (**44.3%**) | 11 / 1 (19.7%) | **2** (海鹦/僧海豹) | 17 / 61 (27.9%) | **重水需求 + 刚需水岩双栖** |
| **霍格沃茨 (`wiz_*`)** | 24 | 2 / 1 (仅 **12.5%**) | 5 / **2** (**29.2%**) | 0 | **10 / 24 (41.7%!)** | **重岩需求（火龙/巨螺兽双岩！）+ 极高大箱占比！** |

可以看到，霍格沃茨卡池有 **41.7%** 是 4~5 格顶级火龙/巨兽（如 5 格双岩`匈牙利树蜂`、4 格双岩`巨螺兽`、5 格单岩`中国火球龙`/`驺吾`、4 格单岩`挪威脊背龙`/`雷鸟`/`毒角兽`），岩石需求是水域需求的 **2.33 倍**！直接照搬 `map_b` 的水多岩少结构给 `wiz_map_b`，直接导致奇兽对局中岩石位极度紧缺而水岸严重过剩。

#### 2.4.2 霍格沃茨 3 图专属不规则轮廓重构蓝图（均已通过 Linter 数学验证）

配合美术组按 `map.id` 驱动的专属生物群系（`hogwarts_highlands`、`black_lake_sanctuary`、`newt_amber_suitcase`），以下 3 套重构方案彻底打破 9×6 矩形，实现**“轮廓即世界观、地形即卡池、红区即战略纵深”**：

##### 重构方案 1：`wiz_map_a` · 霍格沃茨天文塔与禁林（苏格兰高地悬崖楔形轮廓 · 51 格）
- **轮廓叙事**：不再是规整矩形，而是西侧收窄为禁林入林口、东北角向外伸出 10 列高地山脊（`col 0..9` 锯齿悬崖岬角）的非对称高地版图。
- **地标与地形重构**：
  - 将**霍格沃茨天文塔**从死板中心移至东北崖巅 `(6,1)`，并嵌入 3 格北崖岩脊 `(5,0),(6,0),(7,0)`（复刻官方 Map 1 精髓！），使天文塔仅有 **3 个黄金可建邻格**，且其中 2 格（`6,2 clever`、`7,1 coin5`）由建造 II 红区把守！
  - 西侧增设 3 格火龙岩崖 `(1,1),(2,1),(1,2)` + 东侧孤岩 `(8,3)`（共 7 岩，精准服务匈牙利树蜂/巨螺兽）；南侧保留 3 格禁林溪流 `(2,4),(3,4),(4,5)`，并与岩崖形成 **2 格水岩交汇位**。
  - **被动规则修正**：将天文塔被动升级为官方同款——**每当相邻标准生态箱入驻奇兽时获得 +2 奇观度**（彻底根治空箱白嫖漏洞），且若奇兽为飞翼奇禽额外 +1 部望。
- **验证数据（已跑 Linter 验证）**：总 51 格 / 可建 40 格（L1=33, L2=7 [17.5%]）；L1/L2 均严格单连通；`r1=22, r2=3, w1=7, w2=3, w&r=2`；`enc5_all=63, enc5_r2=21, enc4_r2=13, enc4_w2=8`；红区锁奖 **3/9（42.0% EV）**；首回合极限 EV 严格受控 `{sz1: 3.5, sz2: 3.5, sz3: 3.5, sz4: 7.0, sz5: 7.0}`！

##### 重构方案 2：`wiz_map_b` · 禁林黑湖圣地（月牙港湾马蹄轮廓 · 52 格）
- **轮廓叙事**：南缘正中 `(4,5)` 真实向内挖空形成月牙港湾缺口，外围大世界月夜黑湖水面顺势灌入园内 5 格深水黑湖 `(3,3),(4,3),(4,4),(5,3),(4,2)`，园区宛如怀抱黑湖的半月形湖岸圣地。
- **地形与红区重构**：
  - 保留 5 格深邃黑湖服务马形水怪（4 格 W2）、格林迪洛与河童，同时在西岸 `(0,1),(1,1),(0,2)` 与东岸 `(6,3),(7,2)` 布置 5 格古石巨岩（兼顾火龙/巨螺兽双岩需求与 **2 格水岩双栖位**）。
  - 6 格红区（`5,2 / 4,1 / 6,2 / 2,3 / 3,1 / 7,3`）沿湖岸内环梯次锁住 `coin5 ×2`、`clever`、`xtoken`（锁奖 **4/9，52.2% EV**），但特意留出北岸通道与西岸通道，保证建造 I 单连通且可环湖扩张！
  - **被动规则重构**：改为类似官方 Map 3 银湖的定向湖岸激励——环黑湖内岸指定 **6~8 格月光岸格**自带一次性 `+2 加隆` 返现（覆盖即发），而非全图无限刷钱，既呼应“黑湖水岸圣地”主题又平衡经济。
- **验证数据（已跑 Linter 验证）**：总 52 格 / 可建 42 格（L1=36, L2=6 [14.3%]）；L1/L2 均严格单连通；`w1=10, w2=4, r1=13, r2=4, w&r=2`；`enc5_all=55, enc5_r2=26, enc4_r2=15, enc4_w2=6`；首回合极限 EV 严格受控 `{sz1: 3.5, sz2: 6.5, sz3: 6.5, sz4: 6.5, sz5: 6.5}`！

##### 重构方案 3：`wiz_map_0` · 纽特的无痕伸展皮箱（双翼蝴蝶扣手提箱轮廓 · 52 格）
- **轮廓叙事**：上下中轴 `(4,0)` 与 `(4,5)` 对称内凹为**黄铜箱扣缺口**，左右两翼向外展翼至 `col -1` 与 `col 9` 形成精致的**双舱手提箱轮廓**！左舱为“亚利桑那雷鸟岩漠区（5 岩）”，右舱为“秘境绿洲水泽区（5 水）”，中轴腰部保留 4 格宽阔通道衔接双舱（`4,1` 岩 + `4,4` 水遥相呼应，中间 `4,2 / 4,3` 畅通无阻）。
- **地形、分区与被动重构**：
  - 结合官方 **Map 9 / Map 13 区域分区理念**：定义 `west_wing`（岩漠舱）与 `east_wing`（水泽舱）两个 `zones`。当玩家在**东西双舱各自至少建成 2 座已入驻奇兽生态箱**时，激活“无痕空间共振”——永久解锁全箱 +1 奇观度/后续生态箱或一次性奖励 `+1 保育评级 + 4 加隆`！
  - 6 格红区（`3,1 / 5,1 / 3,3 / 5,3 / 2,2 / 6,2`）作为皮箱深处的“暗格秘匣”，锁住两枚 `coin5` 与 `rep1`/`xtoken`（锁奖 **4/9，49.3% EV**），而外缘仅在左右把手 `-1,2` 与 `9,2` 放两枚低阶 `card1`。
- **验证数据（已跑 Linter 验证）**：总 52 格 / 可建 40 格（L1=34, L2=6 [15.0%]）；L1/L2 均严格单连通；`w1=15, w2=2, r1=14, r2=2, w&r=1`；`enc5_all=86, enc5_r2=27, enc4_r2=13, enc4_w2=16`；首回合极限 EV 封死在 `{sz1: 3.0, sz2: 3.5, sz3: 3.5, sz4: 3.0, sz5: 3.0}`（零首回合暴冲！）。

---

### 2.5 现行代码库 9×6 矩形硬编码解耦清单

为支持上述不规则轮廓与未来自定义地图，需对现行代码中的 **6 处隐式 9×6 假设**实施解耦（供后续程序员迭代参考，本文档不修改源码）：

| 文件位置 | 现行硬编码逻辑 | 解耦改造方向 |
| :--- | :--- | :--- |
| [js/data.js:210-233](file:///Volumes/Extreme%20SSD/code/game/ark-nova/js/data.js#L210-L233) & [js/packs.js:24-43](file:///Volumes/Extreme%20SSD/code/game/ark-nova/js/packs.js#L24-L43) | `for (col = 0; col < 9)` + `maxRow = col % 2 === 0 ? 6 : 5` | 统一替换为 `compileMapDefinition(mapJson)`，支持从任意 `(q, r)` 坐标集或行列掩码动态生成 `cells` 数组 |
| [js/engine.js:319-326](file:///Volumes/Extreme%20SSD/code/game/ark-nova/js/engine.js#L319-L326) | `col === 0 \|\| col === 8 \|\| row === 0 \|\| row === maxRow` 且 `nbs.some(rock/water)` | **删除硬编码边界与岩水泄漏行**！改为纯拓扑判定：`cell.terrain === 'grass' && (cell.explicitBorder === true \|\| (cell.explicitBorder !== false && getNeighbors(map, cell).length < 6))` |
| [js/mapRenderer.js:694-699](file:///Volumes/Extreme%20SSD/code/game/ark-nova/js/mapRenderer.js#L694-L699) | `ux = 1.5 * q - 6.0`，`uy = SQRT3 * (r + q * 0.5 - 2.5)` 写死 9×6 几何质心 | 在 `_getMapGeometry(map)` 中动态计算 `map.cells` 的包围盒中心 `(centerUx, centerUy)` 及外接半径，实现任意尺寸/形状地图自动完美居中与自适应缩放 `baseHexRadius` |
| [js/mapRenderer.js:1425-1428](file:///Volumes/Extreme%20SSD/code/game/ark-nova/js/mapRenderer.js#L1425-L1428) | 城外大世界生成写死 `WORLD_COL_MIN..MAX` | 改为以当前地图 `minQ/maxQ/minR/maxR` 动态外扩 ±20 格生成外围世界，确保超大自定义图也不会露出网格边缘 |
| [js/mapRenderer.js:2405-2406](file:///Volumes/Extreme%20SSD/code/game/ark-nova/js/mapRenderer.js#L2405-L2406) | 园路入口写死 `col === 4 && row === 5` | 读取地图 JSON 中的 `entrances[]` 坐标列表（若未声明则回退至最南端真边界中点） |
| [js/mapRenderer.js:1670-1676](file:///Volumes/Extreme%20SSD/code/game/ark-nova/js/mapRenderer.js#L1670-L1676) | `_getMapThemeMode()` 仅区分 3 套主题 | 改为读取 `map.biomeId`（及可选 `map.biomeOverrides`），查表 `MAP_BIOME_PROFILES[biomeId]` 渲染对应地貌、围墙、湖泊与光照 |

---

## 三、未来「自定义地图」与「数据地图」系统架构方案

```mermaid
flowchart LR
    subgraph Authoring["地图生产源"]
        A1["官方/主题手绘地图<br/>(data.js / packs.js)"]
        A2["可视化地图编辑器<br/>(玩家创作 / 社区分享码)"]
        A3["数据地图生成管线<br/>(GeoJSON + DEM + 气候 + IUCN)"]
    end

    subgraph Spec["统一声明式中间表示"]
        S["ArkNovaMapSpec v1.0<br/>(JSON Schema)"]
    end

    subgraph Quality["质量门禁与仿真"]
        L["Map Linter<br/>硬性拓扑校验"]
        B["Balance Evaluator<br/>卡池适配 & 数值均衡评分"]
        C["ANMAP1 编解码器<br/>Deflate + Base64URL + CRC32"]
    end

    subgraph Runtime["游戏运行时引擎"]
        E["ArkNovaEngine<br/>规则引擎 + Passive DSL 解释器"]
        R["ZooMapRenderer<br/>动态质心 + biomeId 渲染"]
        AI["ArkNovaAI<br/>通用空间启发式规划"]
    end

    A1 --> S
    A2 --> S
    A3 --> S
    S --> L --> B
    B -- "未通过 / 自动微调" --> A3
    B -- "通过认证" --> C
    S --> E
    S --> R
    S --> AI
```

### 3.1 标准化声明式地图 JSON Schema v1.0

为同时支持**任意不规则六边形掩码**、**官方 Maps A/0/1~14 全部机制**、**预设初始建筑**、**区域分区**、**声明式被动规则**以及**按 `biomeId` 解耦视觉表现**，我们采用 **Axial 坐标系 `(q, r)`** 为底层唯一真理（可选兼容 `odd-q` 编辑器导出），定义如下 **JSON Schema (Draft 2020-12)**：

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://ark-nova.local/schemas/map-spec.v1.json",
  "title": "ArkNovaMapSpecV1",
  "type": "object",
  "required": ["schemaVersion", "id", "meta", "biomeId", "grid", "cells"],
  "properties": {
    "schemaVersion": { "const": "1.0.0" },
    "id": { "type": "string", "pattern": "^[a-z0-9_-]{3,48}$" },
    "meta": {
      "type": "object",
      "required": ["name", "subtitle"],
      "properties": {
        "name": { "type": "string", "minLength": 1, "maxLength": 40 },
        "subtitle": { "type": "string", "maxLength": 160 },
        "author": { "type": "string", "maxLength": 40 },
        "difficulty": { "enum": ["beginner", "standard", "advanced", "expert"] },
        "recommendedPacks": {
          "type": "array",
          "items": { "enum": ["real_world", "marine", "wizarding"] }
        },
        "tags": { "type": "array", "items": { "type": "string" }, "maxItems": 8 },
        "sourceAttribution": {
          "type": "object",
          "description": "数据地图专用：记录真实地理坐标框、数据源与生成种子",
          "properties": {
            "regionName": { "type": "string" },
            "bbox": { "type": "array", "items": { "type": "number" }, "minItems": 4, "maxItems": 4 },
            "datasets": { "type": "array", "items": { "type": "string" } },
            "seed": { "type": "integer" }
          }
        }
      }
    },
    "biomeId": {
      "type": "string",
      "description": "视觉生物群系配置表主键（对接 mapRenderer.js MAP_BIOME_PROFILES）",
      "enum": [
        "alpine_meadow", "silver_wetland", "royal_autumn_garden", "coral_cove_lagoon",
        "hogwarts_highlands", "black_lake_sanctuary", "newt_amber_suitcase",
        "african_savanna", "bamboo_highland", "polar_tundra", "amazon_rainforest", "desert_canyon"
      ]
    },
    "biomeOverrides": {
      "type": "object",
      "description": "可选视觉微调（仅影响渲染，不改变玩法平衡）",
      "properties": {
        "sunAngleDeg": { "type": "number", "minimum": -180, "maximum": 180 },
        "waterTint": { "type": "string", "pattern": "^#[0-9a-fA-F]{6}$" },
        "borderAccent": { "type": "string", "pattern": "^#[0-9a-fA-F]{6}$" },
        "wildernessDensity": { "type": "number", "minimum": 0, "maximum": 1.5 }
      }
    },
    "grid": {
      "type": "object",
      "required": ["orientation", "coordSystem"],
      "properties": {
        "orientation": { "enum": ["flat_top", "pointy_top"], "default": "flat_top" },
        "coordSystem": { "enum": ["axial", "odd_q"], "default": "axial" },
        "borderMode": {
          "enum": ["strict_outer_edge", "explicit_only", "hybrid"],
          "default": "strict_outer_edge",
          "description": "strict_outer_edge = 仅 deg(map)<6 的草地可首建，永不把内部岩水算边界"
        },
        "entrances": {
          "type": "array",
          "description": "视觉正门/园路起点坐标，亦可用于入口出发类特殊模式",
          "items": { "$ref": "#/$defs/axialCoord" }
        },
        "completionBonus": {
          "type": "object",
          "description": "满图完成奖励（默认遵循官方 +7 魅力）",
          "properties": {
            "appeal": { "type": "integer", "default": 7 },
            "conservation": { "type": "integer", "default": 0 }
          }
        }
      }
    },
    "cells": {
      "type": "array",
      "minItems": 30,
      "maxItems": 90,
      "description": "稀疏掩码格列表：仅列出属于本园区轮廓的六边形，天然支持任意不规则多边形、内凹港湾、中空环岛",
      "items": {
        "type": "object",
        "required": ["q", "r", "terrain"],
        "properties": {
          "q": { "type": "integer" },
          "r": { "type": "integer" },
          "terrain": {
            "enum": ["grass", "water", "rock", "landmark", "blocked"]
          },
          "reqBuild2": { "type": "boolean", "default": false },
          "explicitBorder": { "type": ["boolean", "null"], "default": null },
          "zoneId": { "type": ["string", "null"], "default": null },
          "elevation": { "type": "integer", "minimum": -2, "maximum": 3, "default": 0 },
          "bonus": {
            "type": ["object", "null"],
            "properties": {
              "type": {
                "enum": [
                  "coin2", "coin3", "coin5", "rep1", "rep2", "xtoken", "card1",
                  "snap", "clever", "appeal2", "free_kiosk", "free_pavilion",
                  "free_enc2", "dig1", "partner_zoo", "university", "custom_mark"
                ]
              },
              "tag": { "type": "string", "description": "特殊标记如 'H' / 'kiosk_parlor' / 'lake_ring'" },
              "countsAsPlacementBonus": { "type": "boolean", "default": true }
            },
            "required": ["type"]
          }
        }
      }
    },
    "landmarks": {
      "type": "array",
      "description": "地标节点定义（支持单格/多格，如瞭望塔、户外区、餐厅、商业港口、研究所、天文塔）",
      "items": {
        "type": "object",
        "required": ["id", "kind", "cells"],
        "properties": {
          "id": { "type": "string" },
          "kind": {
            "enum": ["observation_tower", "outdoor_area", "park_restaurant", "commercial_harbor", "research_institute", "custom_monument"]
          },
          "name": { "type": "string" },
          "spriteKey": { "type": "string" },
          "cells": { "type": "array", "items": { "$ref": "#/$defs/axialCoord" }, "minItems": 1 },
          "countsForKiosk": { "type": "boolean", "default": false },
          "blocksBuilding": { "type": "boolean", "default": true },
          "providesTerrainTag": { "enum": ["none", "rock", "water"], "default": "none" }
        }
      }
    },
    "presetBuildings": {
      "type": "array",
      "description": "开局预建建筑（如官方 Map A 初始 3 格空围栏 + 1 售货亭）",
      "items": {
        "type": "object",
        "required": ["buildingType", "cells"],
        "properties": {
          "buildingType": { "type": "string" },
          "cells": { "type": "array", "items": { "$ref": "#/$defs/axialCoord" }, "minItems": 1 },
          "locked": { "type": "boolean", "default": true },
          "triggerBonusesOnSetup": { "type": "boolean", "default": false }
        }
      }
    },
    "zones": {
      "type": "array",
      "description": "功能分区定义（支撑 Map 9 地理分区园、Map 13 区块完形、纽特双翼皮箱共振）",
      "items": {
        "type": "object",
        "required": ["id", "name", "color"],
        "properties": {
          "id": { "type": "string" },
          "name": { "type": "string" },
          "color": { "type": "string" },
          "continentTag": { "type": ["string", "null"], "default": null }
        }
      }
    },
    "passiveRules": {
      "type": "array",
      "description": "声明式安全规则钩子 DSL（禁止脚本代码，全部由白名单触发器+条件+效果解释执行）",
      "items": { "$ref": "#/$defs/passiveRuleHook" }
    }
  },
  "$defs": {
    "axialCoord": {
      "type": "object",
      "required": ["q", "r"],
      "properties": { "q": { "type": "integer" }, "r": { "type": "integer" } }
    },
    "passiveRuleHook": {
      "type": "object",
      "required": ["id", "trigger", "effects"],
      "properties": {
        "id": { "type": "string" },
        "label": { "type": "string" },
        "trigger": {
          "enum": [
            "on_game_start",
            "on_building_placed",
            "on_enclosure_occupied",
            "on_bonus_covered",
            "on_break_income",
            "on_animal_prereq_check",
            "on_sponsor_level_check",
            "on_zone_completed",
            "on_landmark_connected",
            "active_once_per_turn"
          ]
        },
        "oncePerGame": { "type": "boolean", "default": false },
        "oncePerTurn": { "type": "boolean", "default": false },
        "conditions": {
          "type": "array",
          "items": {
            "type": "object",
            "required": ["op"],
            "properties": {
              "op": {
                "enum": [
                  "adjacent_to_landmark",
                  "adjacent_to_terrain",
                  "building_is_standard_enclosure",
                  "building_has_capacity",
                  "covered_bonus_has_tag",
                  "all_tagged_spaces_covered",
                  "landmark_is_connected",
                  "enclosure_in_zone",
                  "zone_occupied_enclosures_gte",
                  "animal_has_tag"
                ]
              },
              "target": { "type": "string" },
              "minCount": { "type": "integer", "default": 1 }
            }
          }
        },
        "effects": {
          "type": "array",
          "items": {
            "type": "object",
            "required": ["op"],
            "properties": {
              "op": {
                "enum": [
                  "gain_coins", "gain_appeal", "gain_reputation", "gain_conservation",
                  "gain_xtoken", "draw_cards", "enclosure_size_bonus",
                  "ignore_animal_prereqs", "sponsor_level_delta",
                  "kiosk_income_delta", "coins_per_adjacent_occupied_hex",
                  "discard_hand_for_coins", "reveal_until_card_type"
                ]
              },
              "value": { "type": "number" },
              "target": { "type": "string" }
            }
          }
        }
      }
    }
  }
}
```

### 3.2 声明式被动规则钩子 DSL（Event-Condition-Effect 沙箱）

为何坚持采用 **纯声明式 DSL** 而非社区地图内嵌 JavaScript 函数？
1. **绝对安全**：社区分享码可直接导入并在浏览器端执行，零 XSS / 原型污染 / 死循环风险；
2. **可被 Balance Evaluator 静态估值**：校验器可直接遍历 `passiveRules` AST，自动估算地图被动在整局（按 4 次休息、8~10 座围栏、12 只动物基准）中的**金币等价 EV（Passive EV）**，防止玩家制作“建一格给 50 币”的数值崩坏图；
3. **AI 原生理解**：`ArkNovaAI._findBestBuildPlacement()` 可读取 `passiveRules` 中的 `adjacent_to_landmark`、`adjacent_to_terrain`、`covered_bonus_has_tag` 自动赋予落点启发式权重，无需为每张自定义地图手写 AI 特判代码！

**DSL 表达力实证（覆盖全部官方经典机制）**：

```json
{
  "examples": {
    "official_map1_observation_tower": {
      "id": "tower_occupy_appeal",
      "trigger": "on_enclosure_occupied",
      "conditions": [
        { "op": "building_is_standard_enclosure" },
        { "op": "adjacent_to_landmark", "target": "lm_obs_tower" }
      ],
      "effects": [{ "op": "gain_appeal", "value": 2 }]
    },
    "official_map5_park_restaurant": {
      "id": "restaurant_break_income",
      "trigger": "on_break_income",
      "conditions": [],
      "effects": [
        { "op": "coins_per_adjacent_occupied_hex", "target": "lm_restaurant", "value": 1 }
      ]
    },
    "official_map6_research_institute": {
      "id": "research_ignore_cond",
      "trigger": "on_animal_prereq_check",
      "conditions": [{ "op": "landmark_is_connected", "target": "lm_research" }],
      "effects": [{ "op": "ignore_animal_prereqs", "value": 1 }]
    },
    "official_map8_hollywood_hills_complete": {
      "id": "hollywood_sponsor_discount",
      "trigger": "on_sponsor_level_check",
      "conditions": [{ "op": "all_tagged_spaces_covered", "target": "H" }],
      "effects": [{ "op": "sponsor_level_delta", "value": -1 }]
    },
    "redesigned_wiz_map_0_dual_wing": {
      "id": "suitcase_dual_wing_resonance",
      "trigger": "on_enclosure_occupied",
      "oncePerGame": true,
      "conditions": [
        { "op": "zone_occupied_enclosures_gte", "target": "west_wing", "minCount": 2 },
        { "op": "zone_occupied_enclosures_gte", "target": "east_wing", "minCount": 2 }
      ],
      "effects": [
        { "op": "gain_conservation", "value": 1 },
        { "op": "gain_coins", "value": 4 }
      ]
    }
  }
}
```

### 3.3 地图几何与数值自动校验器（Map Linter / Balance Evaluator）

在可视化地图编辑器保存、社区分享码导入、以及数据地图自动生成闭环中，所有地图必须通过双层校验流水线：**硬性合规门禁（Errors，任一失败禁止标为“标准竞技可用”）** + **均衡度量化评估（Warnings + 0~100 综合平衡分）**。

#### 3.3.1 硬性合规门禁（Linter Errors）

| 编号 | 规则名称 | 数学定义与检测算法 | 判定标准 |
| :--- | :--- | :--- | :--- |
| **E01** | **无重复坐标与合法结构** | 所有 `cells` 的 `(q, r)` 键唯一；`landmarks`/`presetBuildings` 引用坐标均存在于 `cells` 且不冲突 | 0 冲突 |
| **E02** | **建造 II 全局单连通** | 诱导子图 $G_{L2} = \{v \in \text{cells} \mid v.\text{terrain} = \text{grass}\}$ 的连通分量数 $|\text{CC}(G_{L2})|$ | 必须 `== 1` |
| **E03** | **建造 I 主连通与无不可达孤岛** | $G_{L1} = \{v \in G_{L2} \mid \neg v.\text{reqBuild2}\}$ 中，最大连通分量占比 $\ge 85\%$，且每个次分量必须与红区接壤（升级后可连通） | 无死孤岛 |
| **E04** | **首建贴边起点充分性** | 真外缘建造 I 边界格数 $|B_{L1}| = |\{v \in G_{L1} \mid \deg_{\text{map}}(v) < 6\}|$（若存在 `presetBuildings` 则为与其相邻的 L1 格数） | $\ge 6$ 格 |
| **E05** | **可建面积下限与上限** | 可建草地总格数 $N_{\text{build}} = |G_{L2}|$（含预设建筑所占格） | $34 \le N_{\text{build}} \le 56$ |
| **E06** | **核心大场馆可落位性** | 枚举 `aviary`、`reptile_house`、`enc_5` 在 $G_{L2}$ 的合法摆位数；若标注兼容海洋包，另校验 `aquarium_dome(w>=1)` 与 `aquarium_small(w>=1)` | 各类均 $\ge 4$ 处，且至少存在 1 组 3 场馆不重叠共存解 |
| **E07** | **岩水关键物种存活校验** | 依据 `recommendedPacks` 卡池：存在合法 `enc_4/5(w>=2)`、`enc_3/4/5(r>=2)`；海洋包额外要求存在 `enc_2(w>=1, r>=1)` | 全部目标卡池物种均有 $\ge 2$ 处合法摆位 |
| **E08** | **红区不挂死物** | 任何 `reqBuild2 = true` 的格子必须满足 `terrain === 'grass'`，且不得位于 `presetBuildings` 上 | 0 违规 |

#### 3.3.2 数值均衡评估指标（Balance Evaluator — 6 大维度雷达分）

校验器针对目标卡池（`real_world` / `marine` / `wizarding`）计算 6 项核心连续指标，按高斯/梯形容忍函数映射至 `[0, 100]` 分，并输出可读诊断建议：

| 评估维度 | 核心数学指标 | 理想健康区间（目标均值） | 告警触发条件与调优建议 |
| :--- | :--- | :--- | :--- |
| **1. 空间流通与拓扑健康** | 平均草地度 $\bar{d}$；建造 I 割点数 $|AP_{L1}|$；1 格死胡同数 $N_{\text{dead}}$ | $\bar{d} \in [3.8, 4.7]$；$N_{\text{dead}} = 0$；$|AP_{L1}| \le 1$ | $\bar{d} < 3.5$ 提示“走廊过窄易堵死”；$\bar{d} > 4.9$ 提示“中腹过于空旷缺乏地形权衡” |
| **2. 水岩热力与卡池匹配度** | 单水格 $W_1$、双水格 $W_2$、单岩格 $R_1$、双岩格 $R_2$、水岩交汇 $WR$；与卡池需求向量 $\mathbf{q}_{\text{pack}}$ 的余弦相似度 | • 原版：$W_1, R_1 \in [8,14]$，$W_2, R_2 \in [2,5]$<br>• 海洋：$W_1 \in [12,18]$，$W_2 \ge 3$，$WR \ge 1$<br>• 霍格沃茨：$R_1 \in [12,22]$，$R_2 \ge 3$，$W_1 \in [7,14]$ | 若某卡池关键物种合法摆位 `< 6` 处发出 Warning，并标红缺失地形热区 |
| **3. 首回合防暴冲安全度** | 真外缘首建单格/3格/5格最大可一次性吃到的奖励总 EV：$E_1^{(1)}, E_1^{(3)}, E_1^{(5)}$ | $E_1^{(1)} \le 3.5$，$E_1^{(3)} \le 7.5$，$E_1^{(5)} \le 9.0$ | 超阈即标红“首回合奖励暴冲风险”，高亮导致连吃的具体坐标组合 |
| **4. 奖励距离梯度与 EV 总预算** | 全图印刷奖励总 EV $E_{\text{bonus}}$ + 静态估算被动总 EV $E_{\text{passive}}$；奖励 EV 与距真边界最短步数 $d(v)$ 的 Spearman 相关系数 $\rho(d, \text{EV})$ | $E_{\text{bonus}} \in [30, 40]$；$E_{\text{bonus}} + E_{\text{passive}} \in [42, 56]$；$\rho(d, \text{EV}) \ge +0.35$；平均距离 $\bar{d}_{\text{bonus}} \ge 1.0$ | $\rho < 0$ 说明“外缘比内陆更富”，提示将高价值 `coin5`/`clever` 向内陆或红区迁移 |
| **5. 建造 II 红区策略效力** | 红区面积比 $r_{L2} = |G_{L2}\setminus G_{L1}| / N_{\text{build}}$；**有效锁价值比** $V_{L2} = \text{EV}(\text{L2 覆盖或拓扑封锁格}) / E_{\text{bonus}}$ | $r_{L2} \in [12\%, 22\%]$；$V_{L2} \in [30\%, 55\%]$ | $V_{L2} < 20\%$ 报“装饰性空壁纸红区告警”；$V_{L2} > 65\%$ 报“未升建造 II 前期过旱告警” |
| **6. 售货亭间距势能** | $G_{L2}$ 上满足 $d_{\text{hex}} \ge 2$ 的最大独立集近似上界（贪心/精确最大售货亭容积）与核心枢纽邻接度方差 | 可容纳 $\ge 8$ 座不冲突售货亭，且存在 $\ge 3$ 个邻接度 $\ge 5$ 的“商业黄金十字路口” | 提示地形过碎导致售货亭缺乏 4~5 邻接黄金位 |

**综合均衡评级输出**：
- `S (90~100)`：竞技级平衡（可入选官方推荐/锦标赛池）；
- `A (75~89)`：标准可玩（推荐社区分享）；
- `B (60~74)`：娱乐/主题特色图（标注具体偏科提示，如“偏重水域”、“红区偏弱”）；
- `F (<60 或含任一 Error)`：阻断发布至标准匹配池，仅限沙盒本地试玩。

### 3.4 可视化地图编辑器与社区分享码协议（ANMAP1）

1. **编辑器交互层设计（复用 `ZooMapRenderer`）**：
   - **画笔模式**：轮廓增删笔（直接点选 13×10 隐式六边形画布雕刻任意轮廓）、地形笔（草/水/岩/地标）、红区笔（建造 II）、奖励印章笔、区域分区刷（Zone）、预设建筑笔。
   - **实时 Linter 侧边仪表盘**：每次落笔防抖 120ms 异步重算 Linter，直接在画布上支持 **3 种热力覆盖层切换**：① 岩水双邻接热力层（高亮 W2 / R2 / W&R 格）；② 距外缘 BFS 等高线层；③ 首回合极限连吃预警路径高亮。
   - **被动规则积木面板**：基于 3.2 节 DSL 提供“触发器 + 条件 + 效果”下拉拼装卡片，自动实时预估 `Passive EV`。
2. **紧凑分享码协议（`ANMAP1:<payload>`）**：
   - 为便于微信/Discord/论坛一键复制分享，不直接暴露冗长 JSON，而是定义二进制紧凑帧：
     1. 坐标归一化平移至 `(minQ = 0, minR = 0)`；
     2. 每个 Cell 压缩为 **3 字节定长记录**（`dq:6bit | dr:6bit | terrain:3bit | reqBuild2:1bit | bonusType:5bit | zoneIdx:3bit`），55 格地图地形+奖励+红区本体仅 **165 字节**；
     3. 合并精简元数据 + DSL 枚举码 -> `DeflateRaw` 压缩（浏览器原生 `CompressionStream` API，零第三方依赖） -> 附加 4 字节 `CRC32` 校验 -> `Base64URL` 编码并冠以前缀 `ANMAP1:`；
     4. 一张完整自定义地图的分享码总长仅 **约 180~320 字符**，导入时先验 CRC32、再跑 JSON Schema + Map Linter 校验，安全无缝加载进对局选图列表。

---

### 3.5 「数据地图（Data-Driven Map）」端到端自动生成管线

所谓**「数据地图（Data-Driven Map）」**，是指将**真实世界的地理空间与生态监测数据**（如国家公园/自然保护区边界、海拔高程 DEM、水系/海岸线矢量、土地覆被 Land Cover、Köppen 气候带、IUCN 濒危物种分布热力），通过算法管线自动转化为**“地理神似 + 机制平衡 + 可玩性通过 Map Linter S/A 级认证”**的《方舟动物园》专属六边形版图！

```mermaid
flowchart TD
    P1["Stage 1 · 真实地理数据接入<br/>GeoJSON 保护区边界 / SRTM DEM / OSM 水系 / ESA 土地覆被 / IUCN 物种密度"]
    P2["Stage 2 · 空间归一化与六边形采样 (Hex Binning)<br/>等面积投影 → 主轴旋转对齐 → 自适应孔径 H 采样 48~56 格轮廓"]
    P3["Stage 3 · 语义地形分类与 biomeId 推断<br/>水域占比→water / 坡度&岩裸露→rock / 最高点或科考站→landmark / 气候→biomeId"]
    P4["Stage 4 · 玩法拓扑约束修复 (Topology Repair)<br/>消除孤岛与 1 格死胡同 / 补足单连通 / 校准岩水占比与 5 格场馆腹地"]
    P5["Stage 5 · 生态数据驱动的奖励梯度与红区投放<br/>物种多样性/生态脆弱度热力 → 映射奖励 EV 梯度 & 建造 II 高保区红区"]
    P6["Stage 6 · Map Linter 闭环与模拟退火微调<br/>最小改动扰动 (Swap/Shift) 最大化平衡分 + 地理保真度双目标"]
    OUT["输出 ArkNovaMapSpecV1 JSON + 来源归属铭牌 + ANMAP1 分享码"]

    P1 --> P2 --> P3 --> P4 --> P5 --> P6 --> OUT
    P6 -- "平衡分 < 85 且迭代 < N" --> P4
```

#### 六阶段核心算法详述

- **Stage 1 · 多源数据接入与标准化（Ingest）**：
  - 支持输入任意保护区/城市/岛屿的多边形边界 `Polygon/MultiPolygon GeoJSON`、30m~90m 数字高程模型（SRTM/Copernicus DEM）、水体掩膜（OSM / HydroSHEDS）、土地覆被（ESA WorldCover）、气候分类（Köppen-Geiger）及生物多样性/濒危等级栅格（GBIF / IUCN Red List 摘要）。
  - 可离线预烘焙为轻量地理特征包（每地标 `< 20 KB`），亦可在 Web 端接入公开 GeoJSON/Tile API 实时生成！
- **Stage 2 · 主轴对齐与自适应孔径六边形光栅化（PCA + Hex Binning）**：
  - 对保护区多边形做等面积投影（Albers / Lambert Azimuthal），通过 **PCA 主成分分析**求出长轴方向，自动旋转使长轴对齐游戏水平轴（适配横屏 16:9 与 -16° 等轴倾角最佳观感）。
  - 二分搜索六边形外接圆半径 $H$，使多边形内部覆盖率 $\ge 40\%$ 的六边形总数精准收敛至目标规模 $N \in [48, 56]$ 格；若保护区含多座离散岛屿，保留最大主岛或用 1~2 格浅滩陆桥连通，确保满足 `E02`。
- **Stage 3 · 地形语义映射与视觉群系自动匹配**：
  - 对落入每格六边形内的栅格像素统计特征向量 `(waterRatio, rockSlopeIndex, forestRatio, bioRichness, humanDisturbance)`：
    - `waterRatio >= τ_w`（自适应分位数，控总水格在 4~9 格） $\rightarrow$ `terrain: "water"`；
    - `rockSlopeIndex >= τ_r`（高海拔/陡坡/裸岩分位数，控总岩格在 4~8 格） $\rightarrow$ `terrain: "rock"`；
    - 真实保护区的标志性地标（如保护区观景台、海洋科考站、核心科研基地、著名港口）落入格 $\rightarrow$ 映射为对应 `landmark`；
    - 结合主导气候带 + 土地覆被自动查表绑定 `biomeId`（如热带稀树草原 $\rightarrow$ `african_savanna`，亚热带高山竹林 $\rightarrow$ `bamboo_highland`，热带珊瑚海 $\rightarrow$ `coral_cove_lagoon`，极地冰原 $\rightarrow$ `polar_tundra`）。
- **Stage 4 · 拓扑与可玩性约束修复（Geometry Repair）**：
  - 真实地理往往出现“河道一刀切开两岸”或“山脊孤立 1 格孤岛”的问题。此阶段执行最小地理失真修复：
    1. 若水域将草地切成 2 个分量，优先在水流最窄且高程最高处把 1 格 `water` 降级为 `grass`（视作天然浅滩/桥梁）；
    2. 若某 5 格大场馆合法位 `< 20`，识别阻挡面积最大的孤立单岩/单水格，向边缘微移 1 格以腾出大场馆腹地；
    3. 若 `both_water_rock == 0` 且目标支持海洋扩展，尝试在岩水距离为 2 的过渡处微调 1 格以创造水岩交汇点。
- **Stage 5 · 生态热力驱动的奖励梯度与「建造 II」保护区映射**：
  - **高生态保护价值区 $\equiv$ 「建造 II」红区**：在真实保护区中，核心禁入区/高海拔生态脆弱区天然对应游戏中的**「建造 II」高阶保护施工区**！选出距边界 $d \ge 1$ 且生态脆弱度（或物种濒危指数）排名前 15%~18% 的连续/半连续草地设为 `reqBuild2 = true`（确保不割裂 L1 主连通分量）。
  - **生物多样性/经济价值热力 $\equiv$ 印刷奖励投放**：计算每格综合得分 $S(v) = 0.55 \cdot \text{norm}(d_{\text{border}}(v)) + 0.30 \cdot \text{bioRichness}(v) + 0.15 \cdot \mathbb{I}(v.\text{reqBuild2})$，采用**最小间距贪心（任意两枚奖励格间隔 $\ge 2$ 格，杜绝 2 格围栏连吃暴冲）**，按得分从高到低依次分配 `clever / coin5 / free_enc2 / rep1 / xtoken / card1`，天然形成严格递增的距离-EV 梯度！
- **Stage 6 · Map Linter 闭环与多目标模拟退火微调（Simulated Annealing Polish）**：
  - 定义联合目标函数：
    $$J(M) = 0.65 \cdot \text{BalanceScore}(M) + 0.35 \cdot \text{GeoFidelity}(M) - 1000 \cdot \text{ErrorCount}(M)$$
    其中 $\text{GeoFidelity}(M)$ 衡量微调后的水/岩分布与原始真实地理栅格的 IoU 重合度。
  - 执行约 200~500 步轻量局部邻域扰动（移动 1 格红区 / 交换 2 枚奖励格 / 微移 1 格边缘岩水），在 `< 300ms`（浏览器前端即可实时运行！）内输出 **0 Error、BalanceScore ≥ 90、且肉眼一眼可辨真实地理轮廓**的高品质数据地图！

#### 三个真实世界数据地图落地案例推演

| 真实地理原型 | 自动提取轮廓与 `biomeId` | 真实数据 $\rightarrow$ 玩法地形与地标映射 | 自动生成的专属被动规则（DSL） |
| :--- | :--- | :--- | :--- |
| **1. 坦桑尼亚 · 塞伦盖蒂国家公园 (Serengeti)** | 狭长楔形草原走廊（53 格）；`african_savanna` | 马拉河季风河道斜穿北翼（5 格水，留双渡口）；中部花岗岩孤丘 Kopjes 成 3 处紧凑双岩簇（6 格岩）；高生态核心区设 7 格红区 | **大迁徙走廊**：当你建成的围栏同时连通北翼河岸与中部草原区，或入驻非洲食草动物时，额外 +1 魅力并获得 +2 金币 |
| **2. 中国 · 四川卧龙大熊猫国家公园 (Wolong)** | 纵深峡谷梯田轮廓（51 格）；`bamboo_highland` | 岷江支流贴东谷穿行（4 格水）；西侧高山雪峰形成 7 格强岩脊（绝佳匹配雪豹/金丝猴/大熊猫）；山腰设「卧龙科研保护站」地标（类 Map 6） | **高山竹林保育**：连接保护站后，亚洲/熊科/灵长类动物入驻可无视 1 项前置标识，且海拔最高的红区暗藏免费合作大学/高额保护助力 |
| **3. 澳大利亚 · 大堡礁海洋公园 (Great Barrier Reef)** | 弧形外礁岛链 + 内凹珊瑚泻湖（54 格）；`coral_cove_lagoon` | 外缘与中腹嵌入 9 格深浅海珊瑚礁水体 + 4 格大陆架礁岩（刻意构造 3 格黄金 W+R 双栖位）；海岬设「海洋科考港口」（类 Map 4） | **潮汐珊瑚共振**：专为《海洋世界》校准，深海穹顶水族馆拥有 60+ 落位，连接港口后每次触发珊瑚礁共振额外返还 +1 金币 |

---

## 四、分阶段实施路线图与团队协作接口

为将本策划案平稳落地且避免与当前视觉/UI 改造冲突，建议按 4 个里程碑推进：

| 阶段 | 牵头角色 | 核心交付物与改动范围 | 验收标准 |
| :--- | :--- | :--- | :--- |
| **Phase 1：引擎规则止血与去硬编码** | 引擎程序 (`coder`) | 1. 修复 [engine.js:319](file:///Volumes/Extreme%20SSD/code/game/ark-nova/js/engine.js#L319) `isBorderCell` 内部岩水泄漏与 9×6 硬编码；<br>2. 修正 `observation_tower`/`coral_cove` 空箱白嫖漏洞与 `silver_lake` 判定；<br>3. 实装 `appeal2`、`free_pavilion`、`free_kiosk`、`free_enc2`、`snap` 奖励与满图 `+7 魅力`；<br>4. [mapRenderer.js](file:///Volumes/Extreme%20SSD/code/game/ark-nova/js/mapRenderer.js) 动态质心计算与 `biomeId` 查表渲染 | 现有 7 图在 `isBorderCell` 修复后 0 内部边界泄漏；任意不规则 `(q, r)` 掩码可正常渲染与交互 |
| **Phase 2：全 7 图几何升级与霍格沃茨重构** | 策划 (`designer`) + 美术 (`artist`) + 程序 | 1. 落地本文 2.4 节 3 张霍格沃茨不规则轮廓新图；<br>2. 优化 `map_a`/`map_b`/`map_0`/`map_c` 的红区锁奖位置、水岩双栖位与首回合防暴冲梯度；<br>3. 全 7 图接入 `ArkNovaMapSpecV1` 编译格式 | 全 7 图通过 Map Linter 0 Error，且综合 BalanceScore 均 $\ge 85$，霍格沃茨 3 图 0 雷同 |
| **Phase 3：Map Linter + 可视化地图编辑器 + 分享码** | 前端程序 + 策划 | 1. 独立模块 `js/mapLinter.js` 与 `js/mapCodec.js`（`ANMAP1:`）；<br>2. 复用 `ZooMapRenderer` 推出内置地图编辑器（轮廓/地形/奖励/红区/被动 DSL 积木 + 实时热力层）；<br>3. 对局大厅支持导入/导出社区分享码 | 玩家可在 2 分钟内创作并分享自定义平衡图，分享码 `< 350` 字符，导入安全沙箱化 |
| **Phase 4：数据地图生成管线** | 算法/数据工具 + 前端 | 1. 编写离线/在线 `GeoJSON+DEM -> ArkNovaMapSpecV1` 转换与退火平衡器；<br>2. 首批上线 3~6 张真实世界国家公园/海洋保护区数据地图（塞伦盖蒂、卧龙、大堡礁、黄石、加拉帕戈斯、亚马逊）；<br>3. 支持玩家上传任意区域 GeoJSON 一键生成可玩六边形地图 | 任意输入合法保护区 GeoJSON，`< 500ms` 内产出 Linter 0 Error、BalanceScore $\ge 85$ 且地理轮廓高度辨识的可玩版图 |
