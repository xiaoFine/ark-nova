# 方舟动物园 ARK NOVA — 2.5D 网页策略桌游

纯前端零后端依赖的《方舟动物园》(Ark Nova) 网页端 2.5D 策略桌游重制版，支持 PC 桌面浏览器与 iPad / 平板触屏畅玩。

![方舟动物园 2.5D 视觉概念](./assets/ui_redesign_concept.jpg)

## 核心特性

- **《文明 6》级 2.5D 连续六边形大世界沙盘**：统一黄金时刻斜射日照、多生物群系无缝地貌（林苑、湿地、珊瑚礁盘、峡谷、火山龙渊、禁林黑湖等）、单层原木围栏与按体型缩放的透明动物生态立绘。
- **《万智牌》风加粗分色双框实体卡牌**：支持顶部皮质收藏夹「等高缩略 / 完整阅读」一键切换，内置全套哑光鎏金纯矢量图标系统。
- **三大可插拔世界观与扩展模式**：
  - **现代自然方舟版**：还原双轨交汇计分、5 张行动卡滑轨、声望上限与 5 选 4 升级、放生野外、顺手牵羊、催眠、群居合住等完整官方机制。
  - **《海洋世界》扩展包**：新增珊瑚礁共振、海浪冲刷、水族馆、鲨袭、共生、洄游追踪与跨洋海洋生物繁育计划，支持按 1~4 人动态缩放牌库。
  - **霍格沃茨《神奇动物在哪里》全转换模式**：全套魔法奇兽、魔法支援机构与多姿态序列帧「魔法活画」卡面。
- **本地缓存优先 (Local-Cache-First) 离线架构**：
  - 基于 Service Worker (`sw.js`) 分层持久化缓存：`/assets/` 全部卡图、活画与 2.5D 贴图采用 `Cache-First`（本地 0 网络请求毫秒级读取），HTML/JS/CSS 采用 `Network-First`（发版即刻生效，断网自动回退离线可玩）。
  - 美术资源版本（`ART_ASSET_REV`）与代码版本彻底解耦，代码热更新绝不重置本地已缓存的数十 MB 图库；支持空闲低并发静默预热与右上角「系统设置 → 本地离线图库」一键全量预载。

## GitHub Pages 一键部署说明

仓库已内置 [`.github/workflows/deploy-pages.yml`](./.github/workflows/deploy-pages.yml) 自动发布流水线：

1. 将本仓库推送到你的 GitHub 公开仓库（`main` 分支）。
2. 打开 GitHub 仓库页面 → **Settings** → 左侧 **Pages**。
3. 在 **Build and deployment → Source** 下拉框中选择 **GitHub Actions**。
4. 每次推送到 `main` 分支（或在 **Actions** 标签页手动点击 `Run workflow`），GitHub Actions 会自动精简打包并在约 20 秒内发布到 `https://<你的用户名>.github.io/<仓库名>/`，同时自动注入适配 X (Twitter) / Open Graph 的大图分享卡片地址。

## 本地运行

任意静态文件服务器或 Docker 均可直接启动：

```bash
# 方式 1：Python 内置静态服务
python3 -m http.server 8765

# 方式 2：Docker / OrbStack Nginx
docker compose up -d ark-nova
# 浏览器访问 http://localhost:8765
```
