# 更新日志 · Changelog

本项目遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 规范，并采用语义化版本号。

---

## [v3.3.0] - 2026-12-15

### Added (新增)
- **90/90/90 全世界观标准主牌库（60:30:10 配比）**：现代原版、海洋世界扩展版与霍格沃茨魔法世界主牌库统一扩充至 **90 张**，严格保持 **54 张动物/奇兽（60%）：27 张赞助商/魔法机构（30%）：9 张保护/保育计划（10%）** 官方比例。
- **9 张终局计分卡体系**：补全终局计分卡池至 **9 张**（含 `fin_08` 等终局计分卡），并支持侧边栏实时进度预测与终局自动结算。
- **81 张霍格沃茨动态魔法活画**：为魔法世界卡池全面实装轻量 4 帧 WebP 精灵表动态活画，新增 `.living-style-emerald`（翡翠秘光）与 `.living-style-arcane`（奥术紫辉）两种魔法光环氛围样式。
- **版本徽章与离线更新日志体系**：
  - 新增 `js/version.js` 导出 `APP_VERSION = 'v3.3.0'`、`RELEASE_DATE = '2026-12-15'` 与结构化离线日志 `CHANGELOG_RELEASES`。
  - 新增开局弹窗英雄图右上角版本徽章 `#btn-setup-version`、右上角 HUD 版本胶囊 `#btn-hud-version`、设置菜单 `#btn-changelog` 入口及黑曜石鎏金 `#changelog-modal` 弹窗（支持点击关闭按钮、遮罩与 `Escape` 键关闭）。

### Changed (变更)
- **《海洋世界与现代野化》Option B 牌库轮换**：启用海洋扩展时按等量配额对基础动物、赞助商与保护计划进行轮换替换，使主牌库容量锁定在 **90 张**，保证海浪刷新与珊瑚礁共振牌组密度与节奏平衡。
- **原著考据级神奇动物校准**：依据《神奇动物在哪里》原著设定逐一核对奇兽的英国魔法部 `X~XXXXX` 危险评级、物种分类、栖息地需求与专属能力，消除重复与设定偏差。
- **静态资源缓存刷新**：`index.html` 中 `./css/style.css?v=3.3.0` 与 `./js/main.js?v=3.3.0` 升级至新版本查询参数。

### Performance (性能)
- **缩略卡 GPU 动画门控修复**：为 `.ark-card.is-compact:not(:hover):not(.is-selected)` 补充 `.living-sprite-stage { opacity: 0; visibility: hidden; }` 与 `.living-magic-aura { animation-play-state: paused; }`，彻底消除未悬停缩略卡的后台合成与动画 GPU 泄漏。
- **手牌区活画选择器修正**：将失效的 `#hand-cards` / `.hand-cards-strip` 选择器更新为真实容器 `#hand-container`，确保扇形手牌、完整模式、弹窗与悬停/选中卡牌稳定激活活画。

### Fixed (修复)
- **终局计分卡实时预测同步**：修复 `js/main.js` `_renderRightSidebar` 中 `fc.evaluate(...)` 未传入 `pack: this.engine.getPack()` 的问题，使 `fin_08` 实时预测与 `finalizeGame()` 终局结算完全一致。
- **开局界面奇兽数量动态展示**：将 `js/main.js` 中硬编码的 `24 种魔法部 X~XXXXX 奇兽` 替换为动态读取 `${setupPack.animals.length} 种魔法部 X~XXXXX 奇兽`。

### Release Checklist (v3.3.0 发布核对清单)
- [x] R1：现代原版 / 海洋扩展 / 魔法世界主牌库均为 90 张（54 动物 + 27 赞助商 + 9 保护计划，60:30:10），终局计分卡共 9 张
- [x] R2：霍格沃茨奇兽危险评级与能力完成原著考据校准，海洋扩展采用 Option B 轮换维持 90 张上限
- [x] R3：81 张霍格沃茨动态活画资产与 `.living-style-emerald` / `.living-style-arcane` 就绪，缩略卡 GPU 门控生效
- [x] R4：`js/version.js`、`CHANGELOG.md`、UI 版本徽章、`#changelog-modal`、`?v=3.3.0` 缓存刷新与 `js/main.js` 同步修复完成

---

## [v3.2.0] - 2026-11-30

### Added (新增)
- **《海洋世界与现代野化》扩展包**：新增珊瑚礁水族馆、深海穹顶水族馆、珊瑚礁共振联动、海浪（Wave）展示区自动冲刷机制与珊瑚海湾地图 C。
- **《霍格沃茨 · 神奇动物在哪里》全转换模式**：内置纽特的无痕伸展箱（+1 围栏容量）、凤凰福克斯（1 号槽直推 5 号满蓄位）、五大魔法学院锦旗与 16 张霍格沃茨专属不规则六边形版图。
- **黑曜石哑光鎏金 HUD 与 2.5D 立体沙盘**：实装同心双轨计分仪、顶部皮质拉丝黄铜收藏夹（缩略/完整双模式）、左下 1~5 号滑轨行动卡、扇形大画幅手牌与全矢量零 Emoji 图标体系。
