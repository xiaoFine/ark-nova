// ============================================================================
// 《方舟动物园》Ark Nova — 《文明 6》连续六边形大世界 2.5D 沙盘渲染与交互引擎
// 特性：
//   1. 全屏连续 600+ 格《文明 6》统一六边形世界网格 (动物园 50 格与城外荒野无缝咬合)
//   2. 锁死缩放下限 (0.88x) 与拖拽边界，任何视角四角 100% 铺满六边形，永不露世界边缘
//   3. 清晰明显的《文明 6》双层黑曜石鎏金领地隔离边界线 + 内暖明/外静谧光影对比
//   4. 统一左上 35° 黄金时刻方向光、真实斜射剪影长投影与高耸建筑智能半透明避让
//   5. 单层 3D 原木围栏 + 43 物种真实透明动物抠图 (按 animal.size 1~5 精确体型缩放)
// ============================================================================

import { getIconDataUrl } from './icons.js';

const ISO_Y = 0.60; // ~53° 文明6策略俯视角垂直压缩比
const BOARD_ROT = (-16 * Math.PI) / 180; // 斜向菱形等轴倾角，优雅避开四角悬浮 HUD
const BOARD_CENTER_Y_RATIO = 0.495; // 适配顶部居中六卡展示架与底部左右悬浮牌槽的黄金视觉中心
const COS_ROT = Math.cos(BOARD_ROT);
const SIN_ROT = Math.sin(BOARD_ROT);
const SQRT3 = Math.sqrt(3);

// 缩放硬上下限 (锁死 minZoom = 0.88，配合大世界网格与动态平移边界确保永不露地图尽头)
const MIN_ZOOM = 0.88;
const MAX_ZOOM = 1.75;

// 外围大世界六边形网格覆盖范围 (Axial odd-q: col ∈ [-20, 28], row ∈ [-17, 22] ≈ 1900+ 连续六边形，视口裁剪零性能压力)
const WORLD_COL_MIN = -20;
const WORLD_COL_MAX = 28;
const WORLD_ROW_MIN = -17;
const WORLD_ROW_MAX = 22;
// 安全视口半径保护阈值 (旋转后世界单位，留足宽裕缓冲，保证即便 2560×1440 缩至 0.88x 四角依然 100% 铺满六边形)
const WORLD_SAFE_HALF_RX = 26.0;
const WORLD_SAFE_HALF_RY = 23.0;

// 全局统一黄金时刻斜射太阳投影参数 (左上方 35° 光源 -> 向右下方投射长斜影)
const SUN_SHADOW_SKEW_X = -0.54; // local y < 0 (物体上方) -> +0.54*h 向右偏移
const SUN_SHADOW_SQUASH_Y = -0.25; // local y < 0 -> +0.25*h 向下偏移
const SUN_SHADOW_SLOPE_B = 0.06;

// Flat-top 六边形 6 条边对应的 Axial 邻居方向 (屏幕 y 向下顺时针: v0->v1 .. v5->v0)
const EDGE_NEIGHBORS = [
  [1, 0],   // Edge 0: v0 -> v1
  [0, 1],   // Edge 1: v1 -> v2
  [-1, 1],  // Edge 2: v2 -> v3
  [-1, 0],  // Edge 3: v3 -> v4
  [0, -1],  // Edge 4: v4 -> v5
  [1, -1]   // Edge 5: v5 -> v0
];

// 全部 5 座官方/霍格沃茨固定地图地标地形类型
const SPECIAL_TERRAINS = new Set(['tower', 'outdoor', 'restaurant', 'harbor', 'institute']);

// 古铜石刻浮雕奖励标定义 — 标准现实版 & 霍格沃茨魔法版双语全量词库（杜绝原版文字串入霍格沃茨！）
const BONUS_META = {
  coin5:     { label: '+5¤',     icon: 'coin',       accent: '#e6c680' },
  coin2:     { label: '+2¤',     icon: 'coin',       accent: '#d8e6c8' },
  rep1:      { label: '+1声望',  icon: 'reputation', accent: '#dcd3ae' },
  xtoken:    { label: '+1X',     icon: 'xtoken',     accent: '#e2ca92' },
  card1:     { label: '+1牌',    icon: 'cards',      accent: '#d6e3cc' },
  clever:    { label: '机敏',    icon: 'bolt',       accent: '#e8c48e' },
  appeal2:   { label: '+2魅力',  icon: 'appeal',     accent: '#e6c680' },
  dig:       { label: '挖掘',    icon: 'cards',      accent: '#a7f3d0' },
  hollywood: { label: '星光[H]', icon: 'appeal',     accent: '#fde047' },
  icecream:  { label: '冷饮摊',  icon: 'coin',       accent: '#fbcfe8' },
  ai_core:   { label: '智械核',  icon: 'bolt',       accent: '#7dd3fc' },
  cave:      { label: '溶洞',    icon: 'xtoken',     accent: '#fdba74' }
};

const WIZ_BONUS_META = {
  coin5:     { label: '+5加隆',  icon: 'coin',       accent: '#fde68a' },
  coin2:     { label: '+2加隆',  icon: 'coin',       accent: '#c4f1f9' },
  rep1:      { label: '+1部望',  icon: 'reputation', accent: '#e9d5ff' },
  xtoken:    { label: '+1沙粒',  icon: 'xtoken',     accent: '#fcd34d' },
  card1:     { label: '+1典籍',  icon: 'cards',      accent: '#bbf7d0' },
  clever:    { label: '灵动',    icon: 'bolt',       accent: '#fdba74' },
  appeal2:   { label: '+2奇观',  icon: 'appeal',     accent: '#fde68a' },
  dig:       { label: '寻踪',    icon: 'cards',      accent: '#6ee7b7' },
  hollywood: { label: '勋章[M]', icon: 'appeal',     accent: '#fef08a' },
  icecream:  { label: '糖果摊',  icon: 'coin',       accent: '#f9a8d4' },
  ai_core:   { label: '魔导核',  icon: 'bolt',       accent: '#a5f3fc' },
  cave:      { label: '藏宝窟',  icon: 'xtoken',     accent: '#fb923c' }
};

// Map 9 (五大洲 / 五大学院) 与 Map 13 (三规划区 / 活点地图三区) 柔和半透明分区色板
const MAP_ZONE_STYLES = {
  americas: { fill: 'rgba(239, 68, 68, 0.16)',   stroke: 'rgba(248, 113, 113, 0.62)', label: '美洲', wizLabel: '伊法魔尼' },
  africa:   { fill: 'rgba(245, 158, 11, 0.17)',  stroke: 'rgba(251, 191, 36, 0.64)',  label: '非洲', wizLabel: '布斯巴顿' },
  europe:   { fill: 'rgba(59, 130, 246, 0.17)',  stroke: 'rgba(96, 165, 250, 0.64)',  label: '欧洲', wizLabel: '霍格沃茨' },
  asia:     { fill: 'rgba(16, 185, 129, 0.17)',  stroke: 'rgba(52, 211, 153, 0.64)',  label: '亚洲', wizLabel: '魔法所' },
  oceania:  { fill: 'rgba(168, 85, 247, 0.17)',  stroke: 'rgba(192, 132, 252, 0.64)', label: '大洋', wizLabel: '德姆斯特朗' },
  sector_a: { fill: 'rgba(56, 189, 248, 0.14)',  stroke: 'rgba(125, 211, 252, 0.56)', label: '西区', wizLabel: '西翼密道' },
  sector_b: { fill: 'rgba(251, 191, 36, 0.14)',  stroke: 'rgba(253, 224, 71, 0.56)',  label: '中区', wizLabel: '中央礼堂' },
  sector_c: { fill: 'rgba(52, 211, 153, 0.14)',  stroke: 'rgba(110, 231, 183, 0.56)', label: '东区', wizLabel: '东翼塔楼' }
};

// 全量已验证 2.5D 写实风格化地形、建筑与自然装饰资产 (7 张地图各自独立生物群系贴图与 2.5D 道具)
const BASE_ISO_ASSETS = {
  // 优先加载全部地形无缝贴图，确保任意地图首帧 50ms 内即刻呈现完整地貌
  grass_tex: './assets/iso/grass_tex.jpg',
  water_tex: './assets/iso/water_tex.jpg',
  stone_tex: './assets/iso/stone_tex.jpg',
  path_sand_tex: './assets/iso/path_sand_tex.jpg',
  // 银湖湿地公园 (map_b) 专属无缝贴图
  wetland_grass_tex: './assets/iso/wetland_grass_tex.jpg',
  wetland_wild_tex: './assets/iso/wetland_wild_tex.jpg',
  wetland_water_tex: './assets/iso/wetland_water_tex.jpg',
  wetland_stone_tex: './assets/iso/wetland_stone_tex.jpg',
  // 阳光皇家林苑 (map_0) 专属无缝贴图
  royal_grass_tex: './assets/iso/royal_grass_tex.jpg',
  royal_marble_tex: './assets/iso/royal_marble_tex.jpg',
  royal_water_tex: './assets/iso/royal_water_tex.jpg',
  // 珊瑚海湾生态园 (map_c) 专属珊瑚礁无缝贴图
  marine_reef_outer_tex: './assets/iso/marine_reef_outer_tex.jpg',
  marine_coral_terrace_tex: './assets/iso/marine_coral_terrace_tex.jpg',
  marine_reef_water_tex: './assets/iso/marine_reef_water_tex.jpg',
  marine_ocean_outer_tex: './assets/iso/marine_ocean_outer_tex.jpg',
  marine_grass_tex: './assets/iso/marine_grass_tex.jpg',
  marine_water_tex: './assets/iso/marine_water_tex.jpg',
  marine_sand_tex: './assets/iso/marine_sand_tex.jpg',
  // 霍格沃茨黑曜火山龙渊 (wiz_map_a / wiz_map_b) 专属纯黑火山岩与熔岩无缝贴图
  volcano_outer_tex: './assets/iso/volcano_outer_tex.jpg',
  volcano_inner_tex: './assets/iso/volcano_inner_tex.jpg',
  volcano_lava_tex: './assets/iso/volcano_lava_tex.jpg',
  volcano_stone_tex: './assets/iso/volcano_stone_tex.jpg',
  wiz_wild_tex: './assets/iso/wiz_wild_tex.jpg',
  wiz_grass_tex: './assets/iso/wiz_grass_tex.jpg',
  wiz_water_tex: './assets/iso/wiz_water_tex.jpg',
  wiz_stone_tex: './assets/iso/wiz_stone_tex.jpg',
  // 禁林黑湖圣地 (wiz_map_b) 专属无缝贴图
  blacklake_outer_tex: './assets/iso/blacklake_outer_tex.jpg',
  blacklake_grass_tex: './assets/iso/blacklake_grass_tex.jpg',
  // 纽特的无痕伸展皮箱 (wiz_map_0) 专属无缝贴图
  newt_grass_tex: './assets/iso/newt_grass_tex.jpg',
  newt_wild_tex: './assets/iso/newt_wild_tex.jpg',
  newt_stone_tex: './assets/iso/newt_stone_tex.jpg',
  newt_water_tex: './assets/iso/newt_water_tex.jpg',
  // 峡谷砂岩 / 溶洞玄武岩 / 智械方舟石坪 / 商业海港石坪专属无缝贴图
  canyon_sand_tex: './assets/iso/canyon_sand_tex.jpg',
  cavern_basalt_tex: './assets/iso/cavern_basalt_tex.jpg',
  tech_slate_tex: './assets/iso/tech_slate_tex.jpg',
  harbor_quay_tex: './assets/iso/harbor_quay_tex.jpg',
  // 各生物群系 2.5D 岩礁、树丛、水岸桥景与核心地标建筑
  wetland_trees_1: './assets/iso/wetland_trees_1.png',
  wetland_trees_2: './assets/iso/wetland_trees_2.png',
  wetland_trees_3: './assets/iso/wetland_trees_3.png',
  wetland_rock_1: './assets/iso/wetland_rock_1.png',
  wetland_rock_2: './assets/iso/wetland_rock_2.png',
  royal_trees_1: './assets/iso/royal_trees_1.png',
  royal_trees_2: './assets/iso/royal_trees_2.png',
  royal_rock_1: './assets/iso/royal_rock_1.png',
  royal_rock_2: './assets/iso/royal_rock_2.png',
  royal_bridge: './assets/iso/royal_bridge.png',
  royal_pond_ornament: './assets/iso/royal_pond_ornament.png',
  coral_rock_1: './assets/iso/coral_rock_1.png',
  coral_rock_2: './assets/iso/coral_rock_2.png',
  coral_reef_prop_1: './assets/iso/coral_reef_prop_1.png',
  marine_bridge: './assets/iso/marine_bridge.png',
  marine_rock_1: './assets/iso/marine_rock_1.png',
  marine_rock_2: './assets/iso/marine_rock_2.png',
  marine_palms_1: './assets/iso/marine_palms_1.png',
  marine_palms_2: './assets/iso/marine_palms_2.png',
  aquarium_small: './assets/iso/aquarium_small.png',
  aquarium_dome: './assets/iso/aquarium_dome.png',
  volcano_rock_1: './assets/iso/volcano_rock_1.png',
  volcano_rock_2: './assets/iso/volcano_rock_2.png',
  volcano_prop_1: './assets/iso/volcano_prop_1.png',
  volcano_bridge: './assets/iso/volcano_bridge.png',
  wiz_rock_1: './assets/iso/wiz_rock_1.png',
  wiz_rock_2: './assets/iso/wiz_rock_2.png',
  wiz_trees_1: './assets/iso/wiz_trees_1.png',
  wiz_trees_2: './assets/iso/wiz_trees_2.png',
  blacklake_rock_1: './assets/iso/blacklake_rock_1.png',
  blacklake_rock_2: './assets/iso/blacklake_rock_2.png',
  blacklake_trees_1: './assets/iso/blacklake_trees_1.png',
  blacklake_reef_prop: './assets/iso/blacklake_reef_prop.png',
  newt_rock_1: './assets/iso/newt_rock_1.png',
  newt_rock_2: './assets/iso/newt_rock_2.png',
  newt_trees_1: './assets/iso/newt_trees_1.png',
  newt_trees_2: './assets/iso/newt_trees_2.png',
  newt_spring_prop: './assets/iso/newt_spring_prop.png',
  wiz_tower: './assets/iso/wiz_tower.png',
  wiz_aviary: './assets/iso/wiz_aviary.png',
  wiz_dragon_lair: './assets/iso/wiz_dragon_lair.png',
  wiz_hagrid_hut: './assets/iso/wiz_hagrid_hut.png',
  wiz_hogsmeade: './assets/iso/wiz_hogsmeade.png',
  wiz_pavilion: './assets/iso/wiz_pavilion.png',
  mountain_1: './assets/iso/mountain_1.png',
  mountain_2: './assets/iso/mountain_2.png',
  tower: './assets/iso/tower.png',
  landmark_harbor: './assets/iso/landmark_harbor.png',
  landmark_restaurant: './assets/iso/landmark_restaurant.png',
  landmark_institute: './assets/iso/landmark_institute.png',
  landmark_outdoor: './assets/iso/landmark_outdoor.png',
  aviary: './assets/iso/aviary.png',
  reptile_house: './assets/iso/reptile_house.png',
  pavilion: './assets/iso/pavilion.png',
  kiosk: './assets/iso/kiosk.png',
  petting_zoo: './assets/iso/petting_zoo.png',
  prop_trees_1: './assets/iso/prop_trees_1.png',
  prop_trees_2: './assets/iso/prop_trees_2.png',
  prop_savanna_scrub: './assets/iso/prop_savanna_scrub.png',
  prop_alpine_pines: './assets/iso/prop_alpine_pines.png',
  prop_bridge: './assets/iso/prop_bridge.png',
  prop_reeds: './assets/iso/prop_reeds.png'
};

export const BASE_ISO_ASSET_URLS = Object.values(BASE_ISO_ASSETS);

// 默认锚点表 (与 assets/iso/manifest.json v3.0.0 同步，异步加载 manifest 后热覆写)
const DEFAULT_ANCHORS = {
  tower:              { anchorX: 0.50, anchorY: 0.81 },
  landmark_harbor:    { anchorX: 0.50, anchorY: 0.74 },
  landmark_restaurant:{ anchorX: 0.50, anchorY: 0.74 },
  landmark_institute: { anchorX: 0.50, anchorY: 0.74 },
  landmark_outdoor:   { anchorX: 0.50, anchorY: 0.74 },
  pavilion:           { anchorX: 0.50, anchorY: 0.72 },
  kiosk:              { anchorX: 0.49, anchorY: 0.72 },
  petting_zoo:        { anchorX: 0.52, anchorY: 0.72 },
  reptile_house:      { anchorX: 0.50, anchorY: 0.73 },
  aviary:             { anchorX: 0.50, anchorY: 0.76 },
  aquarium_small:     { anchorX: 0.50, anchorY: 0.72 },
  aquarium_dome:      { anchorX: 0.50, anchorY: 0.75 },
  wiz_tower:          { anchorX: 0.50, anchorY: 0.80 },
  wiz_aviary:         { anchorX: 0.50, anchorY: 0.75 },
  wiz_dragon_lair:    { anchorX: 0.50, anchorY: 0.74 },
  wiz_hagrid_hut:     { anchorX: 0.50, anchorY: 0.73 },
  wiz_hogsmeade:      { anchorX: 0.50, anchorY: 0.73 },
  wiz_pavilion:       { anchorX: 0.50, anchorY: 0.73 },
  mountain_1:         { anchorX: 0.50, anchorY: 0.73 },
  mountain_2:         { anchorX: 0.49, anchorY: 0.77 },
  wetland_rock_1:     { anchorX: 0.50, anchorY: 0.74 },
  wetland_rock_2:     { anchorX: 0.50, anchorY: 0.75 },
  wetland_trees_1:    { anchorX: 0.50, anchorY: 0.77 },
  wetland_trees_2:    { anchorX: 0.50, anchorY: 0.75 },
  wetland_trees_3:    { anchorX: 0.50, anchorY: 0.73 },
  royal_rock_1:       { anchorX: 0.50, anchorY: 0.74 },
  royal_rock_2:       { anchorX: 0.50, anchorY: 0.74 },
  royal_trees_1:      { anchorX: 0.50, anchorY: 0.78 },
  royal_trees_2:      { anchorX: 0.50, anchorY: 0.78 },
  royal_bridge:       { anchorX: 0.50, anchorY: 0.56 },
  royal_pond_ornament:{ anchorX: 0.50, anchorY: 0.70 },
  coral_rock_1:       { anchorX: 0.50, anchorY: 0.76 },
  coral_rock_2:       { anchorX: 0.50, anchorY: 0.74 },
  coral_reef_prop_1:  { anchorX: 0.50, anchorY: 0.68 },
  marine_bridge:      { anchorX: 0.50, anchorY: 0.56 },
  marine_rock_1:      { anchorX: 0.50, anchorY: 0.72 },
  marine_rock_2:      { anchorX: 0.50, anchorY: 0.73 },
  marine_palms_1:     { anchorX: 0.50, anchorY: 0.78 },
  marine_palms_2:     { anchorX: 0.50, anchorY: 0.77 },
  volcano_rock_1:     { anchorX: 0.50, anchorY: 0.76 },
  volcano_rock_2:     { anchorX: 0.50, anchorY: 0.72 },
  volcano_prop_1:     { anchorX: 0.50, anchorY: 0.72 },
  volcano_bridge:     { anchorX: 0.50, anchorY: 0.56 },
  wiz_rock_1:         { anchorX: 0.50, anchorY: 0.72 },
  wiz_rock_2:         { anchorX: 0.50, anchorY: 0.74 },
  wiz_trees_1:        { anchorX: 0.50, anchorY: 0.78 },
  wiz_trees_2:        { anchorX: 0.50, anchorY: 0.78 },
  blacklake_rock_1:   { anchorX: 0.50, anchorY: 0.74 },
  blacklake_rock_2:   { anchorX: 0.50, anchorY: 0.74 },
  blacklake_trees_1:  { anchorX: 0.50, anchorY: 0.78 },
  blacklake_reef_prop:{ anchorX: 0.50, anchorY: 0.74 },
  newt_rock_1:        { anchorX: 0.50, anchorY: 0.74 },
  newt_rock_2:        { anchorX: 0.50, anchorY: 0.74 },
  newt_trees_1:       { anchorX: 0.50, anchorY: 0.78 },
  newt_trees_2:       { anchorX: 0.50, anchorY: 0.76 },
  newt_spring_prop:   { anchorX: 0.50, anchorY: 0.72 },
  prop_trees_1:       { anchorX: 0.50, anchorY: 0.76 },
  prop_trees_2:       { anchorX: 0.50, anchorY: 0.74 },
  prop_savanna_scrub: { anchorX: 0.50, anchorY: 0.74 },
  prop_alpine_pines:  { anchorX: 0.50, anchorY: 0.76 },
  prop_bridge:        { anchorX: 0.50, anchorY: 0.56 },
  prop_reeds:         { anchorX: 0.50, anchorY: 0.74 }
};

const TEXTURE_KEYS = new Set([
  'grass_tex', 'water_tex', 'stone_tex', 'path_sand_tex',
  'wetland_grass_tex', 'wetland_wild_tex', 'wetland_water_tex', 'wetland_stone_tex',
  'royal_grass_tex', 'royal_marble_tex', 'royal_water_tex',
  'marine_reef_outer_tex', 'marine_coral_terrace_tex', 'marine_reef_water_tex',
  'marine_grass_tex', 'marine_water_tex', 'marine_sand_tex', 'marine_ocean_outer_tex',
  'volcano_outer_tex', 'volcano_inner_tex', 'volcano_lava_tex', 'volcano_stone_tex',
  'wiz_grass_tex', 'wiz_water_tex', 'wiz_stone_tex', 'wiz_wild_tex',
  'blacklake_outer_tex', 'blacklake_grass_tex',
  'newt_grass_tex', 'newt_wild_tex', 'newt_stone_tex', 'newt_water_tex',
  'canyon_sand_tex', 'cavern_basalt_tex', 'tech_slate_tex', 'harbor_quay_tex'
]);

// ============================================================================
// 全部 7 张地图专属生物群系配置表 (按 map.id 精准驱动，确保大地图 1,900 格与园内 50 格 100% 同源一体、顾名思义！)
// ============================================================================
const MAP_BIOME_PROFILES = {
  // 1. 地图 A · 瞭望塔生态园：欧陆阿尔卑斯高山松林谷地 + 黄金时刻暖阳草甸 + 瞭望塔
  map_a: {
    id: 'map_a',
    themeGroup: 'classic',
    wildMode: 'alpine',
    terrainLabel: '空草坪',
    outerTex: 'grass_tex',
    outerTexFallback: 'grass_tex',
    outerTexScale: 4.2,
    outerFallbackColor: '#5c7f3b',
    outerDimOverlay: 'rgba(14, 34, 22, 0.25)',
    vignetteMid: 'rgba(10, 24, 16, 0.12)',
    vignetteEdge: 'rgba(6, 16, 12, 0.40)',
    wildHexLight: [220, 224, 168, 0.045],
    wildHexDark: [12, 34, 18, 0.055],
    wildHexDimRgb: '12, 32, 18',
    wildHexStroke: 'rgba(18, 34, 16, 0.36)',
    wildHexBevel: 'rgba(224, 232, 188, 0.16)',
    wildPondScale: 0.62,
    wildPondRim: 'rgba(196, 236, 240, 0.35)',
    stepRatio: 0.17,
    shoreHalo: null,
    plateauShadow: 'rgba(6, 16, 8, 0.45)',
    wallTex: 'stone_tex',
    wallTexFallback: 'stone_tex',
    wallFallbackColor: '#8b7e66',
    wallShadeLeft: 'rgba(255, 240, 192, 0.18)',
    wallShadeMid: 'rgba(24, 22, 16, 0.24)',
    wallShadeRight: 'rgba(10, 18, 16, 0.44)',
    wallEdgeStroke: 'rgba(24, 20, 14, 0.52)',
    innerGrassTex: 'grass_tex',
    innerGrassFallback: 'grass_tex',
    innerGrassFallbackColor: '#799f42',
    innerSunWash: 'rgba(255, 246, 200, 0.10)',
    innerTriLight: 'rgba(252, 240, 166, 0.068)',
    innerTriDark: 'rgba(18, 44, 20, 0.064)',
    innerHexStroke: 'rgba(24, 38, 16, 0.46)',
    innerBevelLight: 'rgba(252, 244, 204, 0.48)',
    innerBevelDark: 'rgba(18, 34, 16, 0.36)',
    innerSunGrad: ['rgba(255, 242, 186, 0.15)', 'rgba(255, 242, 198, 0.02)', 'rgba(18, 34, 22, 0.12)'],
    waterTex: 'water_tex',
    waterTexFallback: 'water_tex',
    bankTex: 'path_sand_tex',
    bankTexFallback: 'path_sand_tex',
    lakeOuterStroke: 'rgba(42, 54, 26, 0.44)',
    lakeBankFallback: '#c2b28e',
    lakeBankFillFallback: '#a29474',
    lakeBankTint: 'rgba(64, 54, 38, 0.20)',
    lakeFallbackGrad: ['#3da0ae', '#258096', '#18586c'],
    lakeDepthGrad: ['rgba(14, 64, 82, 0.24)', 'rgba(32, 128, 144, 0.10)', 'rgba(154, 224, 218, 0.28)'],
    lakeRimStroke: 'rgba(224, 248, 252, 0.50)',
    lakeWaveStroke: 'rgba(238, 250, 255, 0.38)',
    lakeWaveStyle: 'alpine',
    lakeBridge: 'prop_bridge',
    lakeShoreProp: 'prop_reeds',
    lakeShoreScale: 0.86,
    rockFoothillEnabled: true,
    pathTex: 'path_sand_tex',
    pathTexFallback: 'path_sand_tex',
    pathShadowStroke: 'rgba(48, 56, 30, 0.32)',
    pathFallbackColor: '#c6b99a',
    pathHighlightStroke: 'rgba(248, 240, 216, 0.34)',
    border: {
      innerBand: 'rgba(246, 204, 92, 0.28)',
      outerStroke: 'rgba(14, 20, 14, 0.92)',
      mainLine: '#f5c85b',
      highlightLine: 'rgba(255, 249, 214, 0.72)',
      glowColor: 'rgba(245, 200, 91, 0.42)',
      decor: null
    },
    fence: { railLight: '#c28f56', railDark: '#734a24', postColor: '#4f3016', capColor: '#e6c086' },
    props: {
      forest: ['prop_trees_1', 'prop_trees_1'],
      pine: ['prop_alpine_pines', 'prop_trees_1'],
      shrub: ['prop_trees_2', 'prop_trees_2'],
      accent: ['prop_trees_2', 'prop_trees_2'],
      rocks: ['mountain_1', 'mountain_2'],
      rockFallbacks: ['mountain_1', 'mountain_2'],
      foothill: ['prop_alpine_pines', 'prop_trees_2'],
      foothillFallbacks: ['prop_alpine_pines', 'prop_trees_2']
    },
    atmosphere: {
      tintOverlay: null,
      beamCenter: [0.12, 0.08, 0.24, 0.22],
      beamStops: ['rgba(255, 226, 152, 0.14)', 'rgba(255, 214, 132, 0.05)', 'rgba(255, 210, 120, 0)'],
      motes: null
    }
  },

  // 2. 地图 B · 银湖湿地公园：清润翠绿湿地水草甸 + 银青芦苇沼泽浅滩 + 湿地白桦垂柳 + 柔和银青水岸石阶
  map_b: {
    id: 'map_b',
    themeGroup: 'classic',
    wildMode: 'wetland',
    terrainLabel: '湿地草甸',
    outerTex: 'wetland_wild_tex',
    outerTexFallback: 'wetland_grass_tex',
    outerTexScale: 4.3,
    outerFallbackColor: '#3f6e5c',
    outerDimOverlay: 'rgba(12, 38, 42, 0.22)',
    vignetteMid: 'rgba(10, 32, 36, 0.12)',
    vignetteEdge: 'rgba(6, 20, 26, 0.40)',
    wildHexLight: [184, 234, 224, 0.055],
    wildHexDark: [10, 40, 44, 0.06],
    wildHexDimRgb: '10, 36, 40',
    wildHexStroke: 'rgba(18, 48, 46, 0.36)',
    wildHexBevel: 'rgba(204, 244, 238, 0.18)',
    wildPondScale: 0.78,
    wildPondRim: 'rgba(220, 248, 246, 0.48)',
    stepRatio: 0.155,
    shoreHalo: {
      outerColor: 'rgba(125, 211, 200, 0.20)',
      outerWidthRatio: 0.44,
      innerColor: 'rgba(224, 247, 245, 0.26)',
      innerWidthRatio: 0.14
    },
    plateauShadow: 'rgba(8, 28, 30, 0.42)',
    wallTex: 'wetland_stone_tex',
    wallTexFallback: 'stone_tex',
    wallFallbackColor: '#7b8b8a',
    wallShadeLeft: 'rgba(224, 244, 242, 0.20)',
    wallShadeMid: 'rgba(24, 40, 44, 0.22)',
    wallShadeRight: 'rgba(10, 28, 32, 0.42)',
    wallEdgeStroke: 'rgba(18, 36, 38, 0.50)',
    innerGrassTex: 'wetland_grass_tex',
    innerGrassFallback: 'grass_tex',
    innerGrassFallbackColor: '#568d70',
    innerSunWash: 'rgba(216, 248, 242, 0.09)',
    innerTriLight: 'rgba(206, 246, 238, 0.065)',
    innerTriDark: 'rgba(14, 52, 48, 0.064)',
    innerHexStroke: 'rgba(20, 50, 48, 0.44)',
    innerBevelLight: 'rgba(224, 250, 246, 0.48)',
    innerBevelDark: 'rgba(14, 40, 42, 0.36)',
    innerSunGrad: ['rgba(226, 250, 246, 0.15)', 'rgba(167, 234, 226, 0.04)', 'rgba(14, 46, 52, 0.14)'],
    waterTex: 'wetland_water_tex',
    waterTexFallback: 'water_tex',
    bankTex: 'wetland_stone_tex',
    bankTexFallback: 'path_sand_tex',
    lakeOuterStroke: 'rgba(24, 58, 56, 0.44)',
    lakeBankFallback: '#a8b7b4',
    lakeBankFillFallback: '#889b99',
    lakeBankTint: 'rgba(32, 62, 64, 0.18)',
    lakeFallbackGrad: ['#78b7bd', '#4f919c', '#2c6472'],
    lakeDepthGrad: ['rgba(20, 66, 78, 0.20)', 'rgba(110, 188, 194, 0.14)', 'rgba(224, 248, 248, 0.34)'],
    lakeRimStroke: 'rgba(232, 252, 252, 0.62)',
    lakeWaveStroke: 'rgba(240, 253, 255, 0.52)',
    lakeWaveStyle: 'lotus',
    lakeBridge: 'wetland_trees_3',
    lakeShoreProp: 'wetland_trees_2',
    lakeShoreScale: 0.92,
    rockFoothillEnabled: true,
    pathTex: 'wetland_stone_tex',
    pathTexFallback: 'stone_tex',
    pathShadowStroke: 'rgba(24, 48, 48, 0.34)',
    pathFallbackColor: '#aebcb8',
    pathHighlightStroke: 'rgba(236, 252, 250, 0.40)',
    border: {
      innerBand: 'rgba(104, 224, 212, 0.28)',
      outerStroke: 'rgba(10, 32, 36, 0.94)',
      mainLine: '#6ee7d8',
      highlightLine: 'rgba(236, 254, 255, 0.88)',
      glowColor: 'rgba(110, 231, 216, 0.50)',
      decor: null
    },
    fence: { railLight: '#c8d8d4', railDark: '#2e6064', postColor: '#475c58', capColor: '#e6f6f3' },
    props: {
      forest: ['wetland_trees_1', 'prop_trees_1'],
      pine: ['wetland_trees_2', 'prop_reeds'],
      shrub: ['wetland_trees_2', 'prop_trees_2'],
      accent: ['wetland_trees_3', 'prop_reeds'],
      rocks: ['wetland_rock_1', 'wetland_rock_2'],
      rockFallbacks: ['mountain_1', 'mountain_2'],
      foothill: ['wetland_trees_1', 'wetland_trees_2'],
      foothillFallbacks: ['prop_reeds', 'prop_trees_2']
    },
    atmosphere: {
      tintOverlay: 'rgba(186, 228, 232, 0.045)',
      beamCenter: [0.14, 0.09, 0.28, 0.24],
      beamStops: ['rgba(238, 252, 250, 0.16)', 'rgba(148, 226, 222, 0.07)', 'rgba(120, 200, 204, 0)'],
      motes: { count: 12, coreColor: 'rgba(236, 254, 255, 0.48)', glowColor: 'rgba(125, 228, 218, 0.16)', seedOffset: 17.3 }
    }
  },

  // 3. 地图 0 · 阳光皇家林苑：阳光金秋皇家园林 + 修剪暖阳草坪 + 金黄橡树柏树 + 米白雕花大理石台阶与园路
  map_0: {
    id: 'map_0',
    themeGroup: 'classic',
    wildMode: 'royal',
    terrainLabel: '皇家草坪',
    outerTex: 'royal_grass_tex',
    outerTexFallback: 'grass_tex',
    outerTexScale: 4.2,
    outerFallbackColor: '#6d943c',
    outerDimOverlay: 'rgba(26, 40, 14, 0.18)',
    vignetteMid: 'rgba(24, 30, 12, 0.10)',
    vignetteEdge: 'rgba(14, 20, 8, 0.34)',
    wildHexLight: [255, 240, 174, 0.055],
    wildHexDark: [26, 46, 16, 0.048],
    wildHexDimRgb: '22, 38, 14',
    wildHexStroke: 'rgba(38, 52, 20, 0.30)',
    wildHexBevel: 'rgba(255, 246, 204, 0.20)',
    wildPondScale: 0.60,
    wildPondRim: 'rgba(254, 245, 212, 0.50)',
    stepRatio: 0.19,
    shoreHalo: null,
    plateauShadow: 'rgba(20, 26, 10, 0.40)',
    wallTex: 'royal_marble_tex',
    wallTexFallback: 'stone_tex',
    wallFallbackColor: '#e6dcc8',
    wallShadeLeft: 'rgba(255, 252, 236, 0.24)',
    wallShadeMid: 'rgba(64, 54, 34, 0.16)',
    wallShadeRight: 'rgba(34, 28, 18, 0.34)',
    wallEdgeStroke: 'rgba(96, 82, 54, 0.48)',
    innerGrassTex: 'royal_grass_tex',
    innerGrassFallback: 'grass_tex',
    innerGrassFallbackColor: '#86ab46',
    innerSunWash: 'rgba(255, 246, 194, 0.13)',
    innerTriLight: 'rgba(255, 244, 178, 0.080)',
    innerTriDark: 'rgba(34, 62, 20, 0.052)',
    innerHexStroke: 'rgba(46, 60, 24, 0.38)',
    innerBevelLight: 'rgba(255, 250, 218, 0.56)',
    innerBevelDark: 'rgba(36, 52, 20, 0.30)',
    innerSunGrad: ['rgba(255, 244, 182, 0.20)', 'rgba(255, 232, 162, 0.05)', 'rgba(28, 44, 18, 0.10)'],
    waterTex: 'royal_water_tex',
    waterTexFallback: 'water_tex',
    bankTex: 'royal_marble_tex',
    bankTexFallback: 'stone_tex',
    lakeOuterStroke: 'rgba(128, 108, 66, 0.52)',
    lakeBankFallback: '#f4ecdc',
    lakeBankFillFallback: '#e6dbc2',
    lakeBankTint: 'rgba(255, 250, 232, 0.22)',
    lakeFallbackGrad: ['#46b5c4', '#2c93a8', '#1d6b80'],
    lakeDepthGrad: ['rgba(18, 86, 112, 0.14)', 'rgba(56, 178, 196, 0.08)', 'rgba(255, 248, 214, 0.28)'],
    lakeRimStroke: 'rgba(255, 250, 224, 0.78)',
    lakeWaveStroke: 'rgba(255, 248, 214, 0.56)',
    lakeWaveStyle: 'royal',
    lakeBridge: 'royal_bridge',
    lakeShoreProp: 'royal_pond_ornament',
    lakeShoreScale: 0.78,
    rockFoothillEnabled: true,
    pathTex: 'royal_marble_tex',
    pathTexFallback: 'path_sand_tex',
    pathShadowStroke: 'rgba(66, 58, 34, 0.30)',
    pathFallbackColor: '#e7dec9',
    pathHighlightStroke: 'rgba(255, 252, 240, 0.48)',
    border: {
      innerBand: 'rgba(251, 191, 36, 0.30)',
      outerStroke: 'rgba(22, 34, 18, 0.94)',
      mainLine: '#fbbf24',
      highlightLine: 'rgba(255, 252, 230, 0.92)',
      glowColor: 'rgba(251, 191, 36, 0.54)',
      decor: null
    },
    fence: { railLight: '#edd492', railDark: '#8c6d3f', postColor: '#d4cab6', capColor: '#fffbeb' },
    props: {
      forest: ['royal_trees_1', 'prop_trees_1'],
      pine: ['royal_trees_2', 'prop_trees_1'],
      shrub: ['prop_trees_2', 'prop_trees_2'],
      accent: ['royal_trees_1', 'prop_trees_2'],
      rocks: ['royal_rock_1', 'royal_rock_2'],
      rockFallbacks: ['mountain_1', 'mountain_2'],
      foothill: ['royal_trees_2', 'royal_trees_1'],
      foothillFallbacks: ['prop_trees_2', 'prop_trees_1']
    },
    atmosphere: {
      tintOverlay: null,
      beamCenter: [0.11, 0.07, 0.26, 0.22],
      beamStops: ['rgba(255, 234, 156, 0.20)', 'rgba(251, 204, 112, 0.08)', 'rgba(255, 210, 120, 0)'],
      motes: { count: 12, coreColor: 'rgba(255, 248, 206, 0.56)', glowColor: 'rgba(251, 191, 36, 0.20)', seedOffset: 31.7 }
    }
  },

  // 4. 地图 C · 珊瑚海湾生态园：阳光浅海活体珊瑚礁环礁 + 暖白珊瑚沙礁盘园区 + 彩色鹿角珊瑚岩礁 + 珊瑚泻湖与漂白木栈桥
  map_c: {
    id: 'map_c',
    themeGroup: 'marine',
    wildMode: 'ocean',
    terrainLabel: '珊瑚礁盘',
    outerTex: 'marine_reef_outer_tex',
    outerTexFallback: 'marine_ocean_outer_tex',
    outerTexScale: 5.0,
    outerFallbackColor: '#0e7490',
    outerDimOverlay: 'rgba(4, 34, 48, 0.08)',
    vignetteMid: 'rgba(4, 30, 46, 0.08)',
    vignetteEdge: 'rgba(3, 20, 34, 0.34)',
    wildHexNearColor: 'rgba(94, 234, 212, 0.20)',
    wildHexLight: [165, 243, 252, 0.065],
    wildHexDark: [6, 48, 66, 0.055],
    wildHexDimRgb: '6, 44, 62',
    wildHexStroke: 'rgba(14, 86, 108, 0.34)',
    wildHexBevel: 'rgba(207, 250, 254, 0.26)',
    wildPondScale: 0.72,
    wildPondRim: 'rgba(204, 251, 241, 0.56)',
    stepRatio: 0.19,
    shoreHalo: {
      outerColor: 'rgba(45, 212, 191, 0.36)',
      outerWidthRatio: 0.62,
      innerColor: 'rgba(236, 254, 255, 0.52)',
      innerWidthRatio: 0.22
    },
    plateauShadow: 'rgba(4, 42, 58, 0.42)',
    wallTex: 'marine_sand_tex',
    wallTexFallback: 'stone_tex',
    wallFallbackColor: '#e6d8ba',
    wallShadeLeft: 'rgba(255, 250, 224, 0.24)',
    wallShadeMid: 'rgba(46, 42, 32, 0.16)',
    wallShadeRight: 'rgba(12, 46, 56, 0.32)',
    wallEdgeStroke: 'rgba(56, 78, 84, 0.40)',
    innerGrassTex: 'marine_coral_terrace_tex',
    innerGrassFallback: 'marine_sand_tex',
    innerGrassFallbackColor: '#e8dfc6',
    innerSunWash: 'rgba(255, 250, 224, 0.08)',
    innerTriLight: 'rgba(255, 252, 232, 0.085)',
    innerTriDark: 'rgba(14, 116, 144, 0.045)',
    innerHexStroke: 'rgba(42, 102, 112, 0.36)',
    innerBevelLight: 'rgba(255, 254, 240, 0.64)',
    innerBevelDark: 'rgba(32, 92, 104, 0.26)',
    innerSunGrad: ['rgba(255, 250, 220, 0.18)', 'rgba(165, 243, 252, 0.06)', 'rgba(14, 116, 144, 0.10)'],
    waterTex: 'marine_reef_water_tex',
    waterTexFallback: 'marine_water_tex',
    bankTex: 'marine_sand_tex',
    bankTexFallback: 'path_sand_tex',
    lakeOuterStroke: 'rgba(14, 116, 144, 0.38)',
    lakeBankFallback: '#f5ebd6',
    lakeBankFillFallback: '#e9dcc0',
    lakeBankTint: 'rgba(255, 246, 224, 0.18)',
    lakeFallbackGrad: ['#5eead4', '#22d3ee', '#0284c7'],
    lakeDepthGrad: ['rgba(6, 94, 122, 0.08)', 'rgba(45, 212, 191, 0.10)', 'rgba(224, 254, 252, 0.32)'],
    lakeRimStroke: 'rgba(236, 254, 255, 0.72)',
    lakeWaveStroke: 'rgba(240, 253, 255, 0.56)',
    lakeWaveStyle: 'coral',
    lakeBridge: 'marine_bridge',
    lakeShoreProp: 'coral_reef_prop_1',
    lakeShoreScale: 0.90,
    rockFoothillEnabled: true,
    pathTex: 'marine_sand_tex',
    pathTexFallback: 'path_sand_tex',
    pathShadowStroke: 'rgba(84, 96, 86, 0.26)',
    pathFallbackColor: '#efe2c4',
    pathHighlightStroke: 'rgba(255, 252, 240, 0.56)',
    border: {
      innerBand: 'rgba(45, 212, 191, 0.34)',
      outerStroke: 'rgba(6, 38, 56, 0.92)',
      mainLine: '#2dd4bf',
      highlightLine: 'rgba(236, 254, 255, 0.92)',
      glowColor: 'rgba(45, 212, 191, 0.58)',
      decor: null
    },
    fence: { railLight: '#f2e8d0', railDark: '#0e7490', postColor: '#9c8b6e', capColor: '#a5f3fc' },
    props: {
      forest: ['coral_reef_prop_1', 'marine_palms_1'],
      pine: ['marine_palms_1', 'marine_palms_2'],
      shrub: ['coral_reef_prop_1', 'marine_palms_2'],
      accent: ['coral_reef_prop_1', 'marine_palms_1'],
      rocks: ['coral_rock_1', 'coral_rock_2'],
      rockFallbacks: ['marine_rock_1', 'marine_rock_2'],
      foothill: ['coral_reef_prop_1', 'marine_palms_2'],
      foothillFallbacks: ['marine_palms_2', 'marine_palms_1']
    },
    atmosphere: {
      tintOverlay: null,
      beamCenter: [0.12, 0.08, 0.28, 0.24],
      beamStops: ['rgba(255, 248, 206, 0.18)', 'rgba(94, 234, 212, 0.09)', 'rgba(45, 212, 191, 0)'],
      motes: null
    }
  },

  // 5. 黑曜龙渊 · 霍格沃茨天文塔 (wiz_map_a)：纯黑火山玄武岩与炽热熔岩裂谷 + 熔岩湖与黑曜石哥特石桥 + 无古树无绿斑！
  wiz_map_a: {
    id: 'wiz_map_a',
    themeGroup: 'wizarding',
    wildMode: 'volcano',
    terrainLabel: '熔岩黑曜岩',
    outerTex: 'volcano_outer_tex',
    outerTexFallback: 'volcano_inner_tex',
    outerTexScale: 4.4,
    outerFallbackColor: '#121318',
    outerDimOverlay: 'rgba(6, 4, 8, 0.14)',
    vignetteMid: 'rgba(8, 4, 10, 0.16)',
    vignetteEdge: 'rgba(4, 2, 6, 0.54)',
    wildHexLight: [255, 138, 42, 0.042],
    wildHexDark: [4, 4, 8, 0.09],
    wildHexDimRgb: '6, 5, 10',
    wildHexStroke: 'rgba(8, 7, 12, 0.56)',
    wildHexBevel: 'rgba(255, 168, 76, 0.16)',
    wildPondScale: 0.66,
    wildPondRim: 'rgba(255, 168, 56, 0.62)',
    stepRatio: 0.20,
    shoreHalo: {
      outerColor: 'rgba(255, 92, 24, 0.24)',
      outerWidthRatio: 0.50,
      innerColor: 'rgba(255, 196, 76, 0.30)',
      innerWidthRatio: 0.16
    },
    plateauShadow: 'rgba(2, 2, 4, 0.74)',
    wallTex: 'volcano_stone_tex',
    wallTexFallback: 'wiz_stone_tex',
    wallFallbackColor: '#24262e',
    wallShadeLeft: 'rgba(255, 180, 96, 0.18)',
    wallShadeMid: 'rgba(14, 14, 18, 0.30)',
    wallShadeRight: 'rgba(4, 4, 8, 0.58)',
    wallEdgeStroke: 'rgba(8, 7, 10, 0.72)',
    innerGrassTex: 'volcano_inner_tex',
    innerGrassFallback: 'volcano_stone_tex',
    innerGrassFallbackColor: '#1f222a',
    innerSunWash: 'rgba(255, 174, 84, 0.04)',
    innerTriLight: 'rgba(255, 198, 120, 0.048)',
    innerTriDark: 'rgba(6, 6, 10, 0.12)',
    innerHexStroke: 'rgba(8, 9, 14, 0.66)',
    innerBevelLight: 'rgba(255, 196, 118, 0.28)',
    innerBevelDark: 'rgba(4, 4, 8, 0.56)',
    innerSunGrad: ['rgba(255, 168, 74, 0.14)', 'rgba(255, 92, 24, 0.04)', 'rgba(6, 5, 10, 0.24)'],
    waterTex: 'volcano_lava_tex',
    waterTexFallback: 'volcano_outer_tex',
    bankTex: 'volcano_stone_tex',
    bankTexFallback: 'wiz_stone_tex',
    lakeOuterStroke: 'rgba(10, 8, 10, 0.78)',
    lakeBankFallback: '#282a32',
    lakeBankFillFallback: '#1c1e24',
    lakeBankTint: 'rgba(255, 92, 24, 0.14)',
    lakeFallbackGrad: ['#fef08a', '#f97316', '#b91c1c'],
    lakeDepthGrad: ['rgba(255, 224, 112, 0.24)', 'rgba(249, 115, 22, 0.12)', 'rgba(127, 29, 29, 0.30)'],
    lakeRimStroke: 'rgba(255, 186, 68, 0.74)',
    lakeWaveStroke: 'rgba(254, 240, 138, 0.72)',
    lakeWaveStyle: 'magma',
    lakeBridge: 'volcano_bridge',
    lakeShoreProp: 'volcano_prop_1',
    lakeShoreScale: 0.88,
    rockFoothillEnabled: false,
    pathTex: 'volcano_stone_tex',
    pathTexFallback: 'wiz_stone_tex',
    pathShadowStroke: 'rgba(6, 6, 10, 0.60)',
    pathFallbackColor: '#363942',
    pathHighlightStroke: 'rgba(255, 196, 112, 0.32)',
    border: {
      innerBand: 'rgba(249, 115, 22, 0.30)',
      outerStroke: 'rgba(12, 6, 4, 0.98)',
      mainLine: '#ff8c24',
      highlightLine: 'rgba(254, 243, 199, 0.90)',
      glowColor: 'rgba(255, 115, 24, 0.64)',
      decor: null
    },
    fence: { railLight: '#a89f94', railDark: '#26242a', postColor: '#1b1a20', capColor: '#fbbf24' },
    props: {
      forest: ['volcano_prop_1', 'volcano_rock_2'],
      pine: ['volcano_prop_1', 'volcano_rock_1'],
      shrub: ['volcano_prop_1', 'volcano_prop_1'],
      accent: ['volcano_prop_1', 'volcano_rock_2'],
      rocks: ['volcano_rock_1', 'volcano_rock_2'],
      rockFallbacks: ['blacklake_rock_1', 'wiz_rock_1'],
      foothill: ['volcano_prop_1', 'volcano_prop_1'],
      foothillFallbacks: ['volcano_prop_1', 'volcano_prop_1']
    },
    atmosphere: {
      tintOverlay: 'rgba(24, 10, 6, 0.08)',
      beamCenter: [0.16, 0.10, 0.30, 0.24],
      beamStops: ['rgba(255, 168, 68, 0.16)', 'rgba(234, 88, 12, 0.08)', 'rgba(185, 28, 28, 0)'],
      motes: { count: 24, coreColor: 'rgba(254, 224, 120, 0.85)', glowColor: 'rgba(249, 115, 22, 0.36)', seedOffset: 9.7 }
    }
  },

  // 6. 黑曜火山黑湖圣地 (wiz_map_b)：纯黑玄武岩孤岛 + 月夜发光黑湖水域 + 黑曜石哥特石桥与冰晶岩礁（零古树零脏绿！）
  wiz_map_b: {
    id: 'wiz_map_b',
    themeGroup: 'wizarding',
    wildMode: 'black_lake',
    terrainLabel: '黑曜岩台地',
    outerTex: 'blacklake_outer_tex',
    outerTexFallback: 'wiz_water_tex',
    outerTexScale: 4.8,
    outerFallbackColor: '#0c1d2e',
    outerDimOverlay: 'rgba(4, 12, 26, 0.18)',
    vignetteMid: 'rgba(4, 12, 26, 0.14)',
    vignetteEdge: 'rgba(2, 7, 18, 0.54)',
    wildHexNearColor: 'rgba(103, 232, 249, 0.14)',
    wildHexLight: [148, 224, 244, 0.048],
    wildHexDark: [4, 12, 26, 0.085],
    wildHexDimRgb: '4, 12, 26',
    wildHexStroke: 'rgba(12, 30, 48, 0.46)',
    wildHexBevel: 'rgba(165, 232, 248, 0.18)',
    wildPondScale: 0.64,
    wildPondRim: 'rgba(165, 243, 252, 0.42)',
    stepRatio: 0.21,
    shoreHalo: {
      outerColor: 'rgba(56, 189, 248, 0.24)',
      outerWidthRatio: 0.58,
      innerColor: 'rgba(207, 250, 254, 0.32)',
      innerWidthRatio: 0.18
    },
    plateauShadow: 'rgba(2, 8, 20, 0.72)',
    wallTex: 'volcano_stone_tex',
    wallTexFallback: 'wiz_stone_tex',
    wallFallbackColor: '#252b36',
    wallShadeLeft: 'rgba(186, 232, 248, 0.18)',
    wallShadeMid: 'rgba(12, 18, 30, 0.28)',
    wallShadeRight: 'rgba(4, 10, 22, 0.54)',
    wallEdgeStroke: 'rgba(10, 16, 28, 0.68)',
    innerGrassTex: 'volcano_inner_tex',
    innerGrassFallback: 'volcano_stone_tex',
    innerGrassFallbackColor: '#1f2530',
    innerSunWash: 'rgba(148, 224, 252, 0.06)',
    innerTriLight: 'rgba(186, 240, 255, 0.055)',
    innerTriDark: 'rgba(6, 14, 28, 0.11)',
    innerHexStroke: 'rgba(8, 16, 28, 0.62)',
    innerBevelLight: 'rgba(186, 238, 252, 0.34)',
    innerBevelDark: 'rgba(4, 10, 22, 0.54)',
    innerSunGrad: ['rgba(186, 238, 255, 0.14)', 'rgba(56, 189, 248, 0.05)', 'rgba(4, 12, 26, 0.24)'],
    waterTex: 'blacklake_outer_tex',
    waterTexFallback: 'wiz_water_tex',
    bankTex: 'volcano_stone_tex',
    bankTexFallback: 'wiz_stone_tex',
    lakeOuterStroke: 'rgba(8, 18, 30, 0.68)',
    lakeBankFallback: '#2e3846',
    lakeBankFillFallback: '#202834',
    lakeBankTint: 'rgba(16, 40, 62, 0.24)',
    lakeFallbackGrad: ['#164e63', '#0e2c42', '#061322'],
    lakeDepthGrad: ['rgba(4, 12, 24, 0.26)', 'rgba(16, 72, 98, 0.18)', 'rgba(165, 243, 252, 0.34)'],
    lakeRimStroke: 'rgba(186, 244, 255, 0.56)',
    lakeWaveStroke: 'rgba(207, 250, 254, 0.50)',
    lakeWaveStyle: 'moonlit',
    lakeBridge: 'volcano_bridge',
    lakeShoreProp: 'blacklake_reef_prop',
    lakeShoreScale: 0.86,
    rockFoothillEnabled: false,
    pathTex: 'volcano_stone_tex',
    pathTexFallback: 'wiz_stone_tex',
    pathShadowStroke: 'rgba(8, 14, 24, 0.54)',
    pathFallbackColor: '#3a4554',
    pathHighlightStroke: 'rgba(207, 244, 255, 0.34)',
    border: {
      innerBand: 'rgba(56, 189, 248, 0.28)',
      outerStroke: 'rgba(6, 16, 30, 0.96)',
      mainLine: '#67e8f9',
      highlightLine: 'rgba(236, 254, 255, 0.90)',
      glowColor: 'rgba(103, 232, 249, 0.58)',
      decor: null
    },
    fence: { railLight: '#8ea8c2', railDark: '#172536', postColor: '#253042', capColor: '#cffafe' },
    props: {
      forest: ['blacklake_reef_prop', 'blacklake_rock_1'],
      pine: ['blacklake_reef_prop', 'blacklake_rock_2'],
      shrub: ['blacklake_reef_prop', 'blacklake_rock_1'],
      accent: ['blacklake_reef_prop', 'blacklake_rock_2'],
      rocks: ['blacklake_rock_1', 'blacklake_rock_2'],
      rockFallbacks: ['volcano_rock_1', 'volcano_rock_2'],
      foothill: ['blacklake_reef_prop', 'blacklake_reef_prop'],
      foothillFallbacks: ['blacklake_reef_prop', 'blacklake_reef_prop']
    },
    atmosphere: {
      tintOverlay: 'rgba(6, 16, 34, 0.14)',
      beamCenter: [0.16, 0.08, 0.30, 0.24],
      beamStops: ['rgba(207, 246, 255, 0.18)', 'rgba(56, 189, 248, 0.09)', 'rgba(14, 116, 144, 0)'],
      motes: { count: 22, coreColor: 'rgba(224, 250, 255, 0.72)', glowColor: 'rgba(103, 232, 249, 0.26)', seedOffset: 43.1 }
    }
  },

  // 7. 纽特的无痕伸展皮箱 (wiz_map_0)：奇幻琥珀烛光秋日秘境 + 暖砂岩发光魔石晶簇 + 琥珀鎏金皮箱魔纹边框
  wiz_map_0: {
    id: 'wiz_map_0',
    themeGroup: 'wizarding',
    wildMode: 'newt_suitcase',
    terrainLabel: '秘境草甸',
    outerTex: 'newt_wild_tex',
    outerTexFallback: 'newt_grass_tex',
    outerTexScale: 4.2,
    outerFallbackColor: '#7a5a2c',
    outerDimOverlay: 'rgba(46, 22, 6, 0.22)',
    vignetteMid: 'rgba(38, 18, 6, 0.14)',
    vignetteEdge: 'rgba(24, 10, 3, 0.46)',
    wildHexLight: [255, 224, 148, 0.060],
    wildHexDark: [44, 20, 6, 0.068],
    wildHexDimRgb: '42, 20, 6',
    wildHexStroke: 'rgba(58, 28, 10, 0.38)',
    wildHexBevel: 'rgba(255, 232, 168, 0.20)',
    wildPondScale: 0.62,
    wildPondRim: 'rgba(254, 240, 176, 0.44)',
    stepRatio: 0.19,
    shoreHalo: {
      outerColor: 'rgba(245, 158, 11, 0.20)',
      outerWidthRatio: 0.40,
      innerColor: 'rgba(254, 243, 199, 0.24)',
      innerWidthRatio: 0.12
    },
    plateauShadow: 'rgba(32, 14, 4, 0.50)',
    wallTex: 'newt_stone_tex',
    wallTexFallback: 'stone_tex',
    wallFallbackColor: '#b87644',
    wallShadeLeft: 'rgba(255, 232, 164, 0.22)',
    wallShadeMid: 'rgba(56, 28, 12, 0.22)',
    wallShadeRight: 'rgba(32, 14, 6, 0.44)',
    wallEdgeStroke: 'rgba(56, 26, 10, 0.58)',
    innerGrassTex: 'newt_grass_tex',
    innerGrassFallback: 'grass_tex',
    innerGrassFallbackColor: '#96983e',
    innerSunWash: 'rgba(255, 230, 156, 0.13)',
    innerTriLight: 'rgba(255, 234, 148, 0.078)',
    innerTriDark: 'rgba(64, 34, 10, 0.062)',
    innerHexStroke: 'rgba(62, 34, 14, 0.44)',
    innerBevelLight: 'rgba(255, 242, 184, 0.52)',
    innerBevelDark: 'rgba(54, 28, 10, 0.36)',
    innerSunGrad: ['rgba(255, 224, 138, 0.22)', 'rgba(245, 158, 11, 0.06)', 'rgba(46, 22, 8, 0.14)'],
    waterTex: 'newt_water_tex',
    waterTexFallback: 'water_tex',
    bankTex: 'newt_stone_tex',
    bankTexFallback: 'path_sand_tex',
    lakeOuterStroke: 'rgba(84, 46, 18, 0.46)',
    lakeBankFallback: '#cf9562',
    lakeBankFillFallback: '#b27848',
    lakeBankTint: 'rgba(255, 214, 142, 0.14)',
    lakeFallbackGrad: ['#34b89a', '#1d8a74', '#125c52'],
    lakeDepthGrad: ['rgba(14, 66, 58, 0.20)', 'rgba(52, 178, 144, 0.12)', 'rgba(254, 240, 176, 0.30)'],
    lakeRimStroke: 'rgba(254, 243, 199, 0.58)',
    lakeWaveStroke: 'rgba(255, 246, 204, 0.46)',
    lakeWaveStyle: 'enchanted',
    lakeBridge: 'royal_bridge',
    lakeShoreProp: 'newt_spring_prop',
    lakeShoreScale: 0.84,
    rockFoothillEnabled: true,
    pathTex: 'newt_stone_tex',
    pathTexFallback: 'path_sand_tex',
    pathShadowStroke: 'rgba(68, 36, 14, 0.36)',
    pathFallbackColor: '#cf9864',
    pathHighlightStroke: 'rgba(255, 240, 192, 0.42)',
    border: {
      innerBand: 'rgba(245, 158, 11, 0.30)',
      outerStroke: 'rgba(38, 17, 5, 0.96)',
      mainLine: '#f59e0b',
      highlightLine: 'rgba(255, 248, 214, 0.92)',
      glowColor: 'rgba(245, 158, 11, 0.58)',
      decor: 'suitcase_rivets'
    },
    fence: { railLight: '#eab348', railDark: '#9a551c', postColor: '#4c240e', capColor: '#fde68a' },
    props: {
      forest: ['newt_trees_1', 'prop_trees_1'],
      pine: ['newt_trees_2', 'prop_trees_2'],
      shrub: ['prop_savanna_scrub', 'prop_trees_2'],
      accent: ['newt_trees_2', 'prop_savanna_scrub'],
      rocks: ['newt_rock_1', 'newt_rock_2'],
      rockFallbacks: ['mountain_1', 'mountain_2'],
      foothill: ['newt_trees_1', 'newt_trees_2'],
      foothillFallbacks: ['prop_savanna_scrub', 'prop_trees_2']
    },
    atmosphere: {
      tintOverlay: 'rgba(42, 20, 4, 0.04)',
      beamCenter: [0.13, 0.08, 0.28, 0.24],
      beamStops: ['rgba(255, 218, 128, 0.22)', 'rgba(245, 158, 11, 0.10)', 'rgba(217, 119, 6, 0)'],
      motes: { count: 24, coreColor: 'rgba(255, 244, 186, 0.78)', glowColor: 'rgba(245, 158, 11, 0.30)', seedOffset: 71.5 }
    }
  },

  // 8. 峡谷砂岩 (map_canyon)：加州好莱坞山丘与荒漠峡谷暖红赭砂岩台地 + 旱地灌木与红岩群峰（零绿松树林）
  map_canyon: {
    id: 'map_canyon',
    themeGroup: 'classic',
    wildMode: 'canyon',
    terrainLabel: '峡谷砂岩',
    outerTex: 'canyon_sand_tex',
    outerTexFallback: 'path_sand_tex',
    outerTexScale: 4.3,
    outerFallbackColor: '#b57242',
    outerDimOverlay: 'rgba(54, 24, 8, 0.22)',
    vignetteMid: 'rgba(46, 20, 8, 0.14)',
    vignetteEdge: 'rgba(28, 12, 4, 0.44)',
    wildHexLight: [255, 216, 152, 0.062],
    wildHexDark: [66, 28, 10, 0.068],
    wildHexDimRgb: '56, 24, 8',
    wildHexStroke: 'rgba(72, 34, 14, 0.38)',
    wildHexBevel: 'rgba(255, 226, 174, 0.22)',
    wildPondScale: 0.60,
    wildPondRim: 'rgba(248, 224, 174, 0.48)',
    stepRatio: 0.20,
    shoreHalo: {
      outerColor: 'rgba(245, 158, 11, 0.18)',
      outerWidthRatio: 0.38,
      innerColor: 'rgba(254, 240, 199, 0.24)',
      innerWidthRatio: 0.12
    },
    plateauShadow: 'rgba(42, 18, 6, 0.52)',
    wallTex: 'newt_stone_tex',
    wallTexFallback: 'stone_tex',
    wallFallbackColor: '#b26c3d',
    wallShadeLeft: 'rgba(255, 226, 168, 0.24)',
    wallShadeMid: 'rgba(64, 30, 12, 0.22)',
    wallShadeRight: 'rgba(38, 16, 6, 0.44)',
    wallEdgeStroke: 'rgba(66, 30, 12, 0.58)',
    innerGrassTex: 'canyon_sand_tex',
    innerGrassFallback: 'path_sand_tex',
    innerGrassFallbackColor: '#cf8c54',
    innerSunWash: 'rgba(255, 218, 148, 0.14)',
    innerTriLight: 'rgba(255, 228, 168, 0.082)',
    innerTriDark: 'rgba(78, 36, 14, 0.064)',
    innerHexStroke: 'rgba(76, 38, 16, 0.44)',
    innerBevelLight: 'rgba(255, 236, 188, 0.54)',
    innerBevelDark: 'rgba(68, 32, 12, 0.36)',
    innerSunGrad: ['rgba(255, 224, 152, 0.22)', 'rgba(245, 158, 11, 0.06)', 'rgba(54, 24, 8, 0.14)'],
    waterTex: 'water_tex',
    waterTexFallback: 'water_tex',
    bankTex: 'path_sand_tex',
    bankTexFallback: 'newt_stone_tex',
    lakeOuterStroke: 'rgba(84, 44, 18, 0.46)',
    lakeBankFallback: '#d9a46c',
    lakeBankFillFallback: '#bf874e',
    lakeBankTint: 'rgba(245, 178, 96, 0.16)',
    lakeFallbackGrad: ['#38a8b4', '#218094', '#16586b'],
    lakeDepthGrad: ['rgba(14, 62, 78, 0.22)', 'rgba(36, 134, 148, 0.10)', 'rgba(254, 238, 186, 0.28)'],
    lakeRimStroke: 'rgba(254, 243, 199, 0.56)',
    lakeWaveStroke: 'rgba(255, 248, 216, 0.44)',
    lakeWaveStyle: 'alpine',
    lakeBridge: 'prop_bridge',
    lakeShoreProp: 'prop_savanna_scrub',
    lakeShoreScale: 0.84,
    rockFoothillEnabled: true,
    pathTex: 'path_sand_tex',
    pathTexFallback: 'newt_stone_tex',
    pathShadowStroke: 'rgba(74, 38, 14, 0.36)',
    pathFallbackColor: '#d9b17e',
    pathHighlightStroke: 'rgba(255, 242, 206, 0.44)',
    border: {
      innerBand: 'rgba(245, 158, 11, 0.30)',
      outerStroke: 'rgba(42, 18, 6, 0.94)',
      mainLine: '#f59e0b',
      highlightLine: 'rgba(255, 248, 214, 0.90)',
      glowColor: 'rgba(245, 158, 11, 0.56)',
      decor: null
    },
    fence: { railLight: '#deb06c', railDark: '#87481c', postColor: '#522910', capColor: '#fde68a' },
    props: {
      forest: ['prop_savanna_scrub', 'prop_savanna_scrub'],
      pine: ['prop_savanna_scrub', 'prop_savanna_scrub'],
      shrub: ['prop_savanna_scrub', 'prop_savanna_scrub'],
      accent: ['prop_savanna_scrub', 'prop_savanna_scrub'],
      rocks: ['newt_rock_1', 'newt_rock_2'],
      rockFallbacks: ['mountain_1', 'mountain_2'],
      foothill: ['prop_savanna_scrub', 'prop_savanna_scrub'],
      foothillFallbacks: ['prop_savanna_scrub', 'prop_savanna_scrub']
    },
    atmosphere: {
      tintOverlay: 'rgba(56, 24, 6, 0.04)',
      beamCenter: [0.12, 0.08, 0.28, 0.24],
      beamStops: ['rgba(255, 222, 144, 0.22)', 'rgba(245, 158, 11, 0.09)', 'rgba(217, 119, 6, 0)'],
      motes: { count: 14, coreColor: 'rgba(255, 238, 178, 0.60)', glowColor: 'rgba(245, 158, 11, 0.22)', seedOffset: 53.1 }
    }
  },

  // 9. 溶洞玄武岩 (map_cavern)：地下喀斯特溶洞深黑玄武岩与地热熔岩裂谷（零绿草、零绿树）
  map_cavern: {
    id: 'map_cavern',
    themeGroup: 'classic',
    wildMode: 'cavern',
    terrainLabel: '溶洞玄武岩',
    outerTex: 'volcano_outer_tex',
    outerTexFallback: 'volcano_inner_tex',
    outerTexScale: 4.4,
    outerFallbackColor: '#15171e',
    outerDimOverlay: 'rgba(6, 5, 10, 0.16)',
    vignetteMid: 'rgba(8, 5, 12, 0.18)',
    vignetteEdge: 'rgba(4, 2, 8, 0.56)',
    wildHexLight: [251, 146, 60, 0.046],
    wildHexDark: [5, 5, 10, 0.095],
    wildHexDimRgb: '6, 6, 12',
    wildHexStroke: 'rgba(10, 8, 14, 0.58)',
    wildHexBevel: 'rgba(251, 168, 92, 0.16)',
    wildPondScale: 0.65,
    wildPondRim: 'rgba(251, 146, 60, 0.62)',
    stepRatio: 0.20,
    shoreHalo: {
      outerColor: 'rgba(251, 146, 60, 0.22)',
      outerWidthRatio: 0.48,
      innerColor: 'rgba(254, 215, 170, 0.26)',
      innerWidthRatio: 0.14
    },
    plateauShadow: 'rgba(2, 2, 6, 0.74)',
    wallTex: 'volcano_stone_tex',
    wallTexFallback: 'stone_tex',
    wallFallbackColor: '#272a33',
    wallShadeLeft: 'rgba(251, 186, 116, 0.18)',
    wallShadeMid: 'rgba(16, 16, 22, 0.30)',
    wallShadeRight: 'rgba(5, 5, 10, 0.58)',
    wallEdgeStroke: 'rgba(10, 8, 12, 0.72)',
    innerGrassTex: 'cavern_basalt_tex',
    innerGrassFallback: 'volcano_inner_tex',
    innerGrassFallbackColor: '#20232c',
    innerSunWash: 'rgba(251, 176, 98, 0.05)',
    innerTriLight: 'rgba(253, 206, 146, 0.050)',
    innerTriDark: 'rgba(6, 6, 12, 0.12)',
    innerHexStroke: 'rgba(9, 10, 16, 0.66)',
    innerBevelLight: 'rgba(253, 198, 134, 0.28)',
    innerBevelDark: 'rgba(4, 4, 10, 0.56)',
    innerSunGrad: ['rgba(251, 174, 96, 0.14)', 'rgba(249, 115, 22, 0.04)', 'rgba(6, 6, 12, 0.24)'],
    waterTex: 'volcano_lava_tex',
    waterTexFallback: 'volcano_outer_tex',
    bankTex: 'volcano_stone_tex',
    bankTexFallback: 'stone_tex',
    lakeOuterStroke: 'rgba(10, 8, 12, 0.78)',
    lakeBankFallback: '#2b2d36',
    lakeBankFillFallback: '#1e2028',
    lakeBankTint: 'rgba(251, 116, 46, 0.14)',
    lakeFallbackGrad: ['#fed7aa', '#fb923c', '#c2410c'],
    lakeDepthGrad: ['rgba(254, 224, 138, 0.24)', 'rgba(251, 146, 60, 0.12)', 'rgba(124, 45, 18, 0.30)'],
    lakeRimStroke: 'rgba(251, 176, 86, 0.72)',
    lakeWaveStroke: 'rgba(254, 240, 152, 0.70)',
    lakeWaveStyle: 'magma',
    lakeBridge: 'volcano_bridge',
    lakeShoreProp: 'volcano_prop_1',
    lakeShoreScale: 0.86,
    rockFoothillEnabled: false,
    pathTex: 'volcano_stone_tex',
    pathTexFallback: 'stone_tex',
    pathShadowStroke: 'rgba(6, 6, 12, 0.60)',
    pathFallbackColor: '#393d48',
    pathHighlightStroke: 'rgba(253, 206, 142, 0.32)',
    border: {
      innerBand: 'rgba(251, 146, 60, 0.30)',
      outerStroke: 'rgba(14, 7, 4, 0.98)',
      mainLine: '#fb923c',
      highlightLine: 'rgba(255, 237, 213, 0.92)',
      glowColor: 'rgba(251, 146, 60, 0.64)',
      decor: null
    },
    fence: { railLight: '#b3a396', railDark: '#2b262d', postColor: '#1d1b22', capColor: '#fdba74' },
    props: {
      forest: ['volcano_prop_1', 'volcano_rock_2'],
      pine: ['volcano_prop_1', 'volcano_rock_1'],
      shrub: ['volcano_prop_1', 'volcano_prop_1'],
      accent: ['volcano_prop_1', 'volcano_rock_2'],
      rocks: ['volcano_rock_1', 'volcano_rock_2'],
      rockFallbacks: ['mountain_1', 'mountain_2'],
      foothill: ['volcano_prop_1', 'volcano_prop_1'],
      foothillFallbacks: ['volcano_prop_1', 'volcano_prop_1']
    },
    atmosphere: {
      tintOverlay: 'rgba(22, 11, 8, 0.08)',
      beamCenter: [0.16, 0.10, 0.30, 0.24],
      beamStops: ['rgba(253, 186, 116, 0.16)', 'rgba(251, 146, 60, 0.08)', 'rgba(194, 65, 12, 0)'],
      motes: { count: 20, coreColor: 'rgba(254, 230, 152, 0.80)', glowColor: 'rgba(251, 146, 60, 0.34)', seedOffset: 61.3 }
    }
  },

  // 10. 海港石坪 (map_harbor)：商业海港阳光暖砂石堤台地 + 深蓝港湾海域 + 海岸岩礁与热带棕榈
  map_harbor: {
    id: 'map_harbor',
    themeGroup: 'marine',
    wildMode: 'harbor',
    terrainLabel: '海港石坪',
    outerTex: 'marine_ocean_outer_tex',
    outerTexFallback: 'marine_reef_outer_tex',
    outerTexScale: 5.0,
    outerFallbackColor: '#0c5c7a',
    outerDimOverlay: 'rgba(6, 30, 48, 0.12)',
    vignetteMid: 'rgba(5, 24, 42, 0.10)',
    vignetteEdge: 'rgba(3, 16, 30, 0.38)',
    wildHexNearColor: 'rgba(125, 211, 252, 0.18)',
    wildHexLight: [186, 230, 253, 0.062],
    wildHexDark: [6, 40, 62, 0.062],
    wildHexDimRgb: '6, 38, 58',
    wildHexStroke: 'rgba(14, 74, 104, 0.36)',
    wildHexBevel: 'rgba(224, 242, 254, 0.24)',
    wildPondScale: 0.68,
    wildPondRim: 'rgba(224, 242, 254, 0.54)',
    stepRatio: 0.20,
    shoreHalo: {
      outerColor: 'rgba(56, 189, 248, 0.34)',
      outerWidthRatio: 0.58,
      innerColor: 'rgba(224, 242, 254, 0.48)',
      innerWidthRatio: 0.20
    },
    plateauShadow: 'rgba(4, 32, 52, 0.48)',
    wallTex: 'wetland_stone_tex',
    wallTexFallback: 'stone_tex',
    wallFallbackColor: '#8d999b',
    wallShadeLeft: 'rgba(236, 246, 252, 0.24)',
    wallShadeMid: 'rgba(28, 42, 52, 0.20)',
    wallShadeRight: 'rgba(10, 28, 42, 0.40)',
    wallEdgeStroke: 'rgba(24, 46, 62, 0.48)',
    innerGrassTex: 'harbor_quay_tex',
    innerGrassFallback: 'marine_sand_tex',
    innerGrassFallbackColor: '#d4cab6',
    innerSunWash: 'rgba(255, 246, 224, 0.09)',
    innerTriLight: 'rgba(255, 250, 232, 0.075)',
    innerTriDark: 'rgba(18, 66, 92, 0.052)',
    innerHexStroke: 'rgba(34, 72, 92, 0.40)',
    innerBevelLight: 'rgba(248, 250, 252, 0.58)',
    innerBevelDark: 'rgba(22, 58, 78, 0.32)',
    innerSunGrad: ['rgba(255, 248, 224, 0.18)', 'rgba(186, 230, 253, 0.06)', 'rgba(12, 74, 110, 0.12)'],
    waterTex: 'marine_water_tex',
    waterTexFallback: 'water_tex',
    bankTex: 'wetland_stone_tex',
    bankTexFallback: 'marine_sand_tex',
    lakeOuterStroke: 'rgba(16, 68, 96, 0.42)',
    lakeBankFallback: '#c8d0d0',
    lakeBankFillFallback: '#aeb8ba',
    lakeBankTint: 'rgba(224, 242, 254, 0.16)',
    lakeFallbackGrad: ['#38bdf8', '#0284c7', '#075985'],
    lakeDepthGrad: ['rgba(7, 89, 133, 0.12)', 'rgba(56, 189, 248, 0.10)', 'rgba(224, 242, 254, 0.32)'],
    lakeRimStroke: 'rgba(224, 242, 254, 0.68)',
    lakeWaveStroke: 'rgba(240, 249, 255, 0.54)',
    lakeWaveStyle: 'coral',
    lakeBridge: 'marine_bridge',
    lakeShoreProp: 'marine_palms_2',
    lakeShoreScale: 0.86,
    rockFoothillEnabled: true,
    pathTex: 'wetland_stone_tex',
    pathTexFallback: 'marine_sand_tex',
    pathShadowStroke: 'rgba(28, 52, 68, 0.32)',
    pathFallbackColor: '#c2ccce',
    pathHighlightStroke: 'rgba(240, 249, 255, 0.48)',
    border: {
      innerBand: 'rgba(56, 189, 248, 0.32)',
      outerStroke: 'rgba(8, 30, 50, 0.94)',
      mainLine: '#38bdf8',
      highlightLine: 'rgba(240, 249, 255, 0.92)',
      glowColor: 'rgba(56, 189, 248, 0.56)',
      decor: null
    },
    fence: { railLight: '#e2dcd0', railDark: '#0369a1', postColor: '#5c6b74', capColor: '#bae6fd' },
    props: {
      forest: ['marine_palms_1', 'marine_palms_2'],
      pine: ['marine_palms_2', 'marine_palms_1'],
      shrub: ['marine_palms_2', 'marine_rock_1'],
      accent: ['marine_palms_1', 'marine_rock_2'],
      rocks: ['marine_rock_1', 'marine_rock_2'],
      rockFallbacks: ['coral_rock_1', 'coral_rock_2'],
      foothill: ['marine_palms_2', 'marine_palms_1'],
      foothillFallbacks: ['marine_palms_1', 'marine_palms_2']
    },
    atmosphere: {
      tintOverlay: null,
      beamCenter: [0.12, 0.08, 0.28, 0.24],
      beamStops: ['rgba(255, 246, 206, 0.18)', 'rgba(125, 211, 252, 0.09)', 'rgba(56, 189, 248, 0)'],
      motes: null
    }
  },

  // 11. 方舟石坪 (map_tech)：现代智械方舟与蓝图规划园深石墨钙华石板广场 + 天青镜水池
  map_tech: {
    id: 'map_tech',
    themeGroup: 'classic',
    wildMode: 'tech',
    terrainLabel: '方舟石坪',
    outerTex: 'tech_slate_tex',
    outerTexFallback: 'wetland_stone_tex',
    outerTexScale: 4.2,
    outerFallbackColor: '#2d3744',
    outerDimOverlay: 'rgba(10, 18, 28, 0.26)',
    vignetteMid: 'rgba(8, 16, 26, 0.14)',
    vignetteEdge: 'rgba(4, 10, 18, 0.48)',
    wildHexLight: [186, 230, 253, 0.056],
    wildHexDark: [8, 16, 28, 0.078],
    wildHexDimRgb: '10, 18, 28',
    wildHexStroke: 'rgba(14, 28, 44, 0.46)',
    wildHexBevel: 'rgba(186, 230, 253, 0.22)',
    wildPondScale: 0.62,
    wildPondRim: 'rgba(186, 230, 253, 0.56)',
    stepRatio: 0.19,
    shoreHalo: {
      outerColor: 'rgba(56, 189, 248, 0.22)',
      outerWidthRatio: 0.44,
      innerColor: 'rgba(224, 242, 254, 0.28)',
      innerWidthRatio: 0.14
    },
    plateauShadow: 'rgba(4, 10, 20, 0.60)',
    wallTex: 'wetland_stone_tex',
    wallTexFallback: 'stone_tex',
    wallFallbackColor: '#566474',
    wallShadeLeft: 'rgba(224, 242, 254, 0.22)',
    wallShadeMid: 'rgba(18, 28, 40, 0.26)',
    wallShadeRight: 'rgba(8, 14, 24, 0.50)',
    wallEdgeStroke: 'rgba(14, 24, 36, 0.62)',
    innerGrassTex: 'tech_slate_tex',
    innerGrassFallback: 'royal_marble_tex',
    innerGrassFallbackColor: '#3c4858',
    innerSunWash: 'rgba(224, 242, 254, 0.06)',
    innerTriLight: 'rgba(224, 242, 254, 0.065)',
    innerTriDark: 'rgba(10, 18, 30, 0.095)',
    innerHexStroke: 'rgba(14, 26, 40, 0.56)',
    innerBevelLight: 'rgba(224, 242, 254, 0.42)',
    innerBevelDark: 'rgba(8, 16, 28, 0.44)',
    innerSunGrad: ['rgba(224, 242, 254, 0.16)', 'rgba(56, 189, 248, 0.05)', 'rgba(8, 16, 28, 0.18)'],
    waterTex: 'royal_water_tex',
    waterTexFallback: 'water_tex',
    bankTex: 'royal_marble_tex',
    bankTexFallback: 'wetland_stone_tex',
    lakeOuterStroke: 'rgba(24, 52, 74, 0.52)',
    lakeBankFallback: '#d8e0e6',
    lakeBankFillFallback: '#bac6d0',
    lakeBankTint: 'rgba(224, 242, 254, 0.20)',
    lakeFallbackGrad: ['#38bdf8', '#0284c7', '#0c4a6e'],
    lakeDepthGrad: ['rgba(12, 74, 110, 0.16)', 'rgba(56, 189, 248, 0.10)', 'rgba(224, 242, 254, 0.34)'],
    lakeRimStroke: 'rgba(224, 242, 254, 0.78)',
    lakeWaveStroke: 'rgba(240, 249, 255, 0.58)',
    lakeWaveStyle: 'royal',
    lakeBridge: 'royal_bridge',
    lakeShoreProp: 'royal_pond_ornament',
    lakeShoreScale: 0.78,
    rockFoothillEnabled: false,
    pathTex: 'royal_marble_tex',
    pathTexFallback: 'wetland_stone_tex',
    pathShadowStroke: 'rgba(12, 24, 38, 0.44)',
    pathFallbackColor: '#cbd5e1',
    pathHighlightStroke: 'rgba(240, 249, 255, 0.52)',
    border: {
      innerBand: 'rgba(56, 189, 248, 0.30)',
      outerStroke: 'rgba(8, 20, 34, 0.96)',
      mainLine: '#38bdf8',
      highlightLine: 'rgba(240, 249, 255, 0.94)',
      glowColor: 'rgba(56, 189, 248, 0.58)',
      decor: null
    },
    fence: { railLight: '#cbd5e1', railDark: '#0369a1', postColor: '#334155', capColor: '#e0f2fe' },
    props: {
      forest: ['royal_trees_2', 'royal_trees_1'],
      pine: ['royal_trees_2', 'royal_trees_2'],
      shrub: ['royal_pond_ornament', 'royal_rock_2'],
      accent: ['royal_pond_ornament', 'royal_rock_1'],
      rocks: ['royal_rock_1', 'royal_rock_2'],
      rockFallbacks: ['wetland_rock_1', 'wetland_rock_2'],
      foothill: ['royal_pond_ornament', 'royal_rock_2'],
      foothillFallbacks: ['royal_rock_1', 'royal_rock_2']
    },
    atmosphere: {
      tintOverlay: 'rgba(14, 26, 42, 0.05)',
      beamCenter: [0.13, 0.08, 0.28, 0.24],
      beamStops: ['rgba(224, 242, 254, 0.18)', 'rgba(56, 189, 248, 0.08)', 'rgba(14, 165, 233, 0)'],
      motes: { count: 16, coreColor: 'rgba(224, 242, 254, 0.72)', glowColor: 'rgba(56, 189, 248, 0.26)', seedOffset: 83.7 }
    }
  },

  // 12. 霍格沃茨高地苔原 (wiz_highland)：苏格兰魔法高地苍翠苔原 + 古石阵岩峰 + 紫金魔纹边界
  wiz_highland: {
    id: 'wiz_highland',
    themeGroup: 'wizarding',
    wildMode: 'highland',
    terrainLabel: '高地苔原',
    outerTex: 'wiz_wild_tex',
    outerTexFallback: 'wiz_grass_tex',
    outerTexScale: 4.3,
    outerFallbackColor: '#2d3f3c',
    outerDimOverlay: 'rgba(18, 12, 34, 0.24)',
    vignetteMid: 'rgba(16, 10, 30, 0.14)',
    vignetteEdge: 'rgba(10, 6, 22, 0.50)',
    wildHexLight: [216, 180, 254, 0.052],
    wildHexDark: [16, 10, 32, 0.075],
    wildHexDimRgb: '16, 12, 30',
    wildHexStroke: 'rgba(24, 18, 42, 0.44)',
    wildHexBevel: 'rgba(233, 213, 255, 0.20)',
    wildPondScale: 0.64,
    wildPondRim: 'rgba(233, 213, 255, 0.46)',
    stepRatio: 0.19,
    shoreHalo: {
      outerColor: 'rgba(192, 132, 252, 0.22)',
      outerWidthRatio: 0.44,
      innerColor: 'rgba(243, 232, 255, 0.26)',
      innerWidthRatio: 0.14
    },
    plateauShadow: 'rgba(10, 6, 22, 0.58)',
    wallTex: 'wiz_stone_tex',
    wallTexFallback: 'stone_tex',
    wallFallbackColor: '#4c495e',
    wallShadeLeft: 'rgba(233, 213, 255, 0.20)',
    wallShadeMid: 'rgba(26, 20, 42, 0.26)',
    wallShadeRight: 'rgba(12, 8, 24, 0.50)',
    wallEdgeStroke: 'rgba(22, 16, 38, 0.62)',
    innerGrassTex: 'wiz_grass_tex',
    innerGrassFallback: 'wiz_wild_tex',
    innerGrassFallbackColor: '#3d564c',
    innerSunWash: 'rgba(233, 213, 255, 0.07)',
    innerTriLight: 'rgba(233, 213, 255, 0.064)',
    innerTriDark: 'rgba(18, 12, 36, 0.082)',
    innerHexStroke: 'rgba(24, 18, 42, 0.50)',
    innerBevelLight: 'rgba(243, 232, 255, 0.42)',
    innerBevelDark: 'rgba(16, 10, 32, 0.42)',
    innerSunGrad: ['rgba(233, 213, 255, 0.16)', 'rgba(192, 132, 252, 0.05)', 'rgba(16, 10, 32, 0.18)'],
    waterTex: 'wiz_water_tex',
    waterTexFallback: 'water_tex',
    bankTex: 'wiz_stone_tex',
    bankTexFallback: 'stone_tex',
    lakeOuterStroke: 'rgba(28, 20, 48, 0.56)',
    lakeBankFallback: '#6d6982',
    lakeBankFillFallback: '#534f66',
    lakeBankTint: 'rgba(192, 132, 252, 0.14)',
    lakeFallbackGrad: ['#60a5fa', '#3b5998', '#1e294e'],
    lakeDepthGrad: ['rgba(22, 24, 58, 0.24)', 'rgba(139, 92, 246, 0.12)', 'rgba(233, 213, 255, 0.30)'],
    lakeRimStroke: 'rgba(233, 213, 255, 0.58)',
    lakeWaveStroke: 'rgba(243, 232, 255, 0.48)',
    lakeWaveStyle: 'enchanted',
    lakeBridge: 'volcano_bridge',
    lakeShoreProp: 'wiz_trees_2',
    lakeShoreScale: 0.86,
    rockFoothillEnabled: true,
    pathTex: 'wiz_stone_tex',
    pathTexFallback: 'stone_tex',
    pathShadowStroke: 'rgba(20, 14, 36, 0.44)',
    pathFallbackColor: '#78738e',
    pathHighlightStroke: 'rgba(243, 232, 255, 0.38)',
    border: {
      innerBand: 'rgba(192, 132, 252, 0.30)',
      outerStroke: 'rgba(18, 10, 34, 0.96)',
      mainLine: '#c084fc',
      highlightLine: 'rgba(254, 243, 199, 0.90)',
      glowColor: 'rgba(192, 132, 252, 0.60)',
      decor: null
    },
    fence: { railLight: '#d8b4fe', railDark: '#581c87', postColor: '#2e1065', capColor: '#fde68a' },
    props: {
      forest: ['wiz_trees_1', 'prop_trees_1'],
      pine: ['wiz_trees_2', 'prop_alpine_pines'],
      shrub: ['wiz_trees_2', 'prop_trees_2'],
      accent: ['wiz_trees_1', 'wiz_trees_2'],
      rocks: ['wiz_rock_1', 'wiz_rock_2'],
      rockFallbacks: ['mountain_1', 'mountain_2'],
      foothill: ['wiz_trees_1', 'wiz_trees_2'],
      foothillFallbacks: ['prop_trees_1', 'prop_trees_2']
    },
    atmosphere: {
      tintOverlay: 'rgba(24, 12, 42, 0.07)',
      beamCenter: [0.14, 0.08, 0.28, 0.24],
      beamStops: ['rgba(233, 213, 255, 0.18)', 'rgba(192, 132, 252, 0.09)', 'rgba(126, 34, 206, 0)'],
      motes: { count: 22, coreColor: 'rgba(243, 232, 255, 0.76)', glowColor: 'rgba(192, 132, 252, 0.30)', seedOffset: 91.2 }
    }
  }
};

// 按动物所需空间 (animal.size 0~5) 严格区分体型比例 (相对于六边形半径 R)
// size 4/5 适度收敛 ~10% 高度上限，保持鲜明体型梯度的同时大幅减少密集围栏遮挡
const ANIMAL_SIZE_SCALE = {
  0: 0.78, // 爱宠动物园小动物 (羊驼/矮马/山羊/荷兰猪)
  1: 0.82, // 1格小型动物 (耳廓狐/松鼠猴/金刚鹦鹉/笑翠鸟/变色龙)
  2: 1.02, // 2格中小动物 (考拉/小熊猫/环尾狐猴/大火烈鸟/袋獾)
  3: 1.24, // 3格中型动物 (大熊猫/雪豹/美洲豹/红大袋鼠/金雕/科莫多巨蜥)
  4: 1.42, // 4格大型动物 (西伯利亚虎/非洲狮/长颈鹿/河马/大猩猩/美洲野牛)
  5: 1.68  // 5格巨兽 (非洲草原象/北极熊/南方白犀牛)
};

// 围栏纯净风格化生态地表调色板 (单层围栏内部，无双层外框、无烤死动物)
const BIOME_GROUND_PALETTE = {
  empty:      { baseTex: 'path_sand_tex', wash: 'rgba(186, 158, 102, 0.38)', core: 'rgba(218, 192, 134, 0.42)', edge: 'rgba(72, 58, 30, 0.34)' },
  savanna:    { baseTex: 'grass_tex',     wash: 'rgba(216, 174, 74, 0.44)',  core: 'rgba(235, 198, 108, 0.46)', edge: 'rgba(108, 78, 28, 0.34)' },
  bamboo:     { baseTex: 'grass_tex',     wash: 'rgba(66, 132, 48, 0.30)',   core: 'rgba(104, 168, 68, 0.32)',  edge: 'rgba(32, 68, 24, 0.36)' },
  alpine:     { baseTex: 'grass_tex',     wash: 'rgba(108, 124, 104, 0.36)', core: 'rgba(148, 156, 138, 0.34)', edge: 'rgba(46, 56, 44, 0.38)' },
  wetland:    { baseTex: 'grass_tex',     wash: 'rgba(56, 124, 102, 0.34)',  core: 'rgba(68, 146, 132, 0.32)',  edge: 'rgba(28, 66, 54, 0.36)' },
  rainforest: { baseTex: 'grass_tex',     wash: 'rgba(38, 108, 48, 0.36)',   core: 'rgba(62, 136, 62, 0.34)',   edge: 'rgba(20, 56, 26, 0.40)' },
  polar:      { baseTex: 'stone_tex',     wash: 'rgba(196, 224, 240, 0.56)', core: 'rgba(232, 246, 254, 0.62)', edge: 'rgba(76, 114, 138, 0.36)' },
  outback:    { baseTex: 'path_sand_tex', wash: 'rgba(198, 114, 62, 0.46)',  core: 'rgba(218, 138, 82, 0.46)',  edge: 'rgba(108, 54, 26, 0.36)' }
};

function hash2D(a, b) {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export class ZooMapRenderer {
  constructor(canvas, engine, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.engine = engine;
    this.callbacks = callbacks;

    this.viewingPlayerId = null;
    this.baseHexRadius = 48;
    this._camZoom = 1.0;
    this.camPanX = 0;
    this.camPanY = 0;

    this.hoveredCellKey = null;
    this.hoveredBuildingId = null;
    this.hoveredTowerKey = null;
    this.buildPreview = null;
    this.selectableEnclosureIds = new Set();
    this.selectedEnclosureId = null;

    this._images = {};
    this._svgIcons = {};
    this._animalCutouts = {};
    this._animalCutoutMeta = {};
    this._animalCutoutLoading = new Set();
    this._cardFallbackImages = {};
    this._shadowCanvasCache = new Map();
    this._manifestMeta = {};
    this._patterns = {};
    this._mapGeomCache = new Map();
    this._propAlphas = new Map();
    this._renderedAnimalHits = [];
    this._wavePhase = 0.6;

    // 高性能离屏静态缓存与按需 rAF 渲染调度 (空闲时 0 次/秒重绘，杜绝卡牌悬浮掉帧)
    this._assetVersion = 0;
    this._terrainCacheCanvas = null;
    this._terrainCacheKey = null;
    this._fullStaticCacheCanvas = null;
    this._fullStaticCacheKey = null;
    this._rafId = null;
    this._needsFadeFrame = false;

    this._preloadIsoAssets();
    this._preloadSvgBadges();
    this._loadAnimalCutoutManifest();

    this._isDragging = false;
    this._dragMoved = false;
    this._isDraggingBlueprint = false;
    this._blueprintDragOffset = { dq: 0, dr: 0 };
    this._dragStart = { x: 0, y: 0, panX: 0, panY: 0 };

    // 原生触屏状态 (iPad Safari 单指拖蓝图/拖图 + 双指捏合缩放)
    this._touchMode = null; // null | 'blueprint' | 'pan' | 'pinch'
    this._touchMoved = false;
    this._touchStart = { x: 0, y: 0, lx: 0, ly: 0, panX: 0, panY: 0 };
    this._pinchStart = { dist: 1, midX: 0, midY: 0, zoom: 1, panX: 0, panY: 0 };
    this._lastTouchTime = 0;

    this._bindEvents();
    window.addEventListener('resize', () => this.resize());
  }

  _invalidateStaticCaches() {
    this._terrainCacheKey = null;
    this._fullStaticCacheKey = null;
  }

  _scheduleRender(invalidateCache = false) {
    if (invalidateCache) this._invalidateStaticCaches();
    if (this._rafId !== null) return;
    if (typeof requestAnimationFrame === 'function') {
      this._rafId = requestAnimationFrame(() => {
        this._rafId = null;
        this.render();
      });
    } else {
      this.render();
    }
  }

  // camZoom 属性读写器：兼容 main.js 的直接赋值，同时自动锁紧 [MIN_ZOOM, MAX_ZOOM] 并约束平移边界
  get camZoom() {
    return this._camZoom;
  }

  set camZoom(val) {
    const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(val) || 1.0));
    if (clamped !== this._camZoom) {
      this._camZoom = clamped;
      this._clampCameraPan();
      this._invalidateStaticCaches();
      this._notifyBlueprintViewportChange();
    }
  }

  // --------------------------------------------------------------------------
  // 资产清单加载 (ISO 风格化地形/建筑 + 真实动物透明抠图清单)
  // --------------------------------------------------------------------------
  _preloadIsoAssets() {
    Object.entries(BASE_ISO_ASSETS).forEach(([key, src]) => {
      this._loadImageAsset(key, src);
    });
    this._loadIsoManifest();
  }

  async _loadIsoManifest() {
    try {
      const resp = await fetch('./assets/iso/manifest.json', { cache: 'no-cache' });
      if (!resp.ok) return;
      const data = await resp.json();
      const entries = this._flattenManifestEntries(data);
      for (const { key, path, meta } of entries) {
        if (!path || key.startsWith('hab_') || key === 'forest_bg') continue; // 跳过废弃方块与旧低清背景
        const resolved = this._resolveAssetPath(path, './assets/iso/');
        this._manifestMeta[key] = meta;
        if (!this._images[key] || this._images[key].datasetSrc !== resolved) {
          this._loadImageAsset(key, resolved);
        }
      }
    } catch {
      // 离线打开时直接沿用 BASE_ISO_ASSETS
    }
  }

  async _loadAnimalCutoutManifest() {
    try {
      const resp = await fetch('./assets/animals_cutout/manifest.json', { cache: 'no-cache' });
      if (!resp.ok) return;
      const data = await resp.json();
      const entries = this._flattenManifestEntries(data, ['animals', 'cutouts', 'items', 'entries', 'sprites']);
      for (const { key, path, meta } of entries) {
        const cleanId = key.replace(/\.png$/i, '');
        const resolved = this._resolveAssetPath(path || `${cleanId}.png`, './assets/animals_cutout/');
        this._animalCutoutMeta[cleanId] = { ...meta, resolvedPath: resolved };
      }
      this._assetVersion++;
      this._scheduleRender(true);
    } catch {
      // 尚未生成 manifest 时按需优雅回退
    }
  }

  _getAnimalCutoutImage(animal) {
    if (!animal || (!animal.id && !animal.cutoutId)) return null;
    const id = animal.cutoutId || animal.id;
    if (this._animalCutouts[id]) return this._animalCutouts[id];

    const meta = this._animalCutoutMeta[id];
    const isKnownCutout = id.startsWith('ani_') || id.startsWith('mar_') || id.startsWith('wiz_');
    const srcPath = (meta && meta.resolvedPath) || (isKnownCutout ? `./assets/animals_cutout/${id}.png` : '');
    if (srcPath && !this._animalCutoutLoading.has(id)) {
      this._animalCutoutLoading.add(id);
      const img = new Image();
      img.onload = () => {
        this._animalCutouts[id] = img;
        this._shadowCanvasCache.delete(`cutout_${id}`);
        this._assetVersion++;
        this._scheduleRender(true);
      };
      img.onerror = () => {
        this._animalCutoutLoading.delete(id);
      };
      img.src = srcPath;
    }

    // 抠图加载瞬态异步预加载对应物种卡图作兜底
    if (animal.photoUrl && !this._cardFallbackImages[id]) {
      const fb = new Image();
      fb.onload = () => {
        this._cardFallbackImages[id] = fb;
        this._assetVersion++;
        this._scheduleRender(true);
      };
      fb.src = animal.photoUrl;
    }
    return null;
  }

  _flattenManifestEntries(data, extraGroups = []) {
    const out = [];
    if (!data || typeof data !== 'object') return out;

    const pushEntry = (key, val) => {
      if (typeof val === 'string') {
        out.push({ key, path: val, meta: {} });
      } else if (val && typeof val === 'object') {
        const p = val.path || val.src || val.file || val.url;
        out.push({ key, path: p || '', meta: val });
      }
    };

    const groups = ['backgrounds', 'textures', 'props', 'buildings', 'terrain', 'assets', ...extraGroups];
    let foundGroup = false;
    for (const g of groups) {
      const bucket = data[g];
      if (!bucket) continue;
      foundGroup = true;
      if (Array.isArray(bucket)) {
        for (const item of bucket) {
          if (item && (item.id || item.key || item.name)) {
            pushEntry(item.id || item.key || item.name, item);
          }
        }
      } else if (typeof bucket === 'object') {
        for (const [k, v] of Object.entries(bucket)) {
          pushEntry(k, v);
        }
      }
    }

    if (!foundGroup) {
      const skip = new Set(['version', 'description', 'generatedAt', 'notes', 'artDirection', 'biomeMappingHints', 'count', 'method']);
      for (const [k, v] of Object.entries(data)) {
        if (skip.has(k)) continue;
        pushEntry(k, v);
      }
    }
    return out;
  }

  _resolveAssetPath(rawPath, defaultPrefix = './assets/iso/') {
    if (!rawPath) return '';
    if (rawPath.startsWith('./') || rawPath.startsWith('/') || rawPath.startsWith('http')) {
      return rawPath;
    }
    if (rawPath.startsWith('assets/')) {
      return `./${rawPath}`;
    }
    return `${defaultPrefix}${rawPath}`;
  }

  _loadImageAsset(key, src) {
    const img = new Image();
    img.datasetSrc = src;
    img.onload = () => {
      this._images[key] = img;
      this._shadowCanvasCache.delete(`iso_${key}`);
      if (TEXTURE_KEYS.has(key)) {
        this._patterns[key] = this.ctx.createPattern(img, 'repeat');
      }
      this._assetVersion++;
      this._scheduleRender(true);
    };
    img.src = src;
  }

  _preloadSvgBadges() {
    const badgeDefs = [
      ['coin', '#e4c57e'],
      ['reputation', '#ddd3aa'],
      ['xtoken', '#e2ca90'],
      ['cards', '#d6e3cc'],
      ['bolt', '#e8c48e'],
      ['appeal', '#e8ca7a'],
      ['lock', '#eabca8']
    ];
    for (const [name, color] of badgeDefs) {
      const img = new Image();
      img.onload = () => {
        this._svgIcons[name] = img;
        this._assetVersion++;
        this._scheduleRender(true);
      };
      img.src = getIconDataUrl(name, color, 32);
    }
  }

  _getSpriteAnchor(key) {
    const meta = this._manifestMeta[key];
    const def = DEFAULT_ANCHORS[key] || { anchorX: 0.5, anchorY: 0.74 };
    return {
      anchorX: meta && typeof meta.anchorX === 'number' ? meta.anchorX : def.anchorX,
      anchorY: meta && typeof meta.anchorY === 'number' ? meta.anchorY : def.anchorY
    };
  }

  _getTransformedPattern(key, tileWorldPx, offsetX = 0, offsetY = 0, verticalWall = false) {
    const pat = this._patterns[key];
    const img = this._images[key];
    if (!pat || !img || !img.naturalWidth) return null;
    if (typeof DOMMatrix !== 'undefined' && typeof pat.setTransform === 'function') {
      const scale = tileWorldPx / img.naturalWidth;
      const cx = (this.width || 1280) * 0.5 + this.camPanX + offsetX;
      const cy = (this.height || 800) * BOARD_CENTER_Y_RATIO + this.camPanY + offsetY;
      const scaleY = verticalWall ? scale * 0.85 : scale * ISO_Y;
      const m = new DOMMatrix().translate(cx, cy).scale(scale, scaleY);
      pat.setTransform(m);
    }
    return pat;
  }

  // 生成并缓存任意透明 PNG 的深林冷棕剪影画布，供黄金时刻斜射长投影高速复用
  _getSilhouetteCanvas(cacheKey, img) {
    if (!img || !img.naturalWidth || !img.naturalHeight) return null;
    if (this._shadowCanvasCache.has(cacheKey)) {
      return this._shadowCanvasCache.get(cacheKey);
    }
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
      return null;
    }
    const maxDim = 180;
    const ratio = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
    const sw = Math.max(8, Math.round(img.naturalWidth * ratio));
    const sh = Math.max(8, Math.round(img.naturalHeight * ratio));
    const off = document.createElement('canvas');
    off.width = sw;
    off.height = sh;
    const octx = off.getContext('2d');
    if (!octx) return null;

    octx.drawImage(img, 0, 0, sw, sh);
    octx.globalCompositeOperation = 'source-in';
    octx.fillStyle = '#0e1d11'; // 黄金时刻阳光下的冷深绿棕阴影色，杜绝纯黑发脏
    octx.fillRect(0, 0, sw, sh);

    this._shadowCanvasCache.set(cacheKey, off);
    return off;
  }

  // 绘制由左上 35° 太阳投向右下方地面的真实斜射剪影长投影
  _drawObliqueSilhouetteShadow(ctx, cacheKey, img, x, y, w, h, anchorX, anchorY, alpha = 0.34, groundDrop = 0.45) {
    const sil = this._getSilhouetteCanvas(cacheKey, img);
    // 贴脚柔和接地 AO 影 (让物体牢牢扎根地面)
    this._drawSpriteShadow(ctx, x + w * 0.06, y + h * (1 - anchorY) * 0.35, w * 0.36, w * 0.24 * ISO_Y, alpha * 0.62);
    if (!sil) return;

    const footY = y + h * (1 - anchorY) * groundDrop;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, footY);
    ctx.transform(1, SUN_SHADOW_SLOPE_B, SUN_SHADOW_SKEW_X, SUN_SHADOW_SQUASH_Y, 0, 0);
    ctx.drawImage(sil, -w * anchorX, -h, w, h);
    ctx.restore();
  }

  // --------------------------------------------------------------------------
  // 世界相机平移边界硬约束：严格依据大世界安全覆盖半径计算，保证任意缩放/分辨率下四角 100% 铺满六边形
  // --------------------------------------------------------------------------
  _clampCameraPan() {
    if (!this.width || !this.height) return;
    const R = this.baseHexRadius * this._camZoom;
    const safeMaxX = Math.max(0, WORLD_SAFE_HALF_RX * R - this.width * 0.5);
    const safeMaxY = Math.max(0, WORLD_SAFE_HALF_RY * R * ISO_Y - this.height * 0.55);
    const maxPanX = Math.min(this.width * 0.36 * this._camZoom, safeMaxX);
    const maxPanY = Math.min(this.height * 0.32 * this._camZoom, safeMaxY);
    this.camPanX = Math.max(-maxPanX, Math.min(maxPanX, this.camPanX));
    this.camPanY = Math.max(-maxPanY, Math.min(maxPanY, this.camPanY));
  }

  // --------------------------------------------------------------------------
  // 对外公共接口 (100% 兼容 main.js + 新增原位确认条坐标联动与外部菜单拖入契约)
  // --------------------------------------------------------------------------
  resetCamera() {
    this._camZoom = 1.0;
    this.camPanX = 0;
    this.camPanY = 0;
    this._invalidateStaticCaches();
    this.render();
    this._notifyBlueprintViewportChange();
  }

  setViewingPlayer(playerId) {
    if (this.viewingPlayerId !== playerId) {
      this.viewingPlayerId = playerId;
      this._invalidateStaticCaches();
    }
    this._scheduleRender();
  }

  setBuildPreview(preview) {
    this.buildPreview = preview;
    if (!preview) {
      this._isDraggingBlueprint = false;
      if (this._touchMode === 'blueprint') this._touchMode = null;
    }
    this._updateCanvasCursor();
    this._scheduleRender();
    this._notifyBlueprintViewportChange();
  }

  // 返回当前 stagedAnchorKey 蓝图在画布与视口上的精确像素包围盒，供地图上原位确认条贴合锚定
  getStagedBlueprintAnchorScreen() {
    if (!this.buildPreview || !this.buildPreview.stagedAnchorKey) return null;
    const player = this._getTargetPlayer();
    if (!player) return null;
    const map = this.engine.getMap(player);
    const cells = this._getStagedBlueprintCells(map);
    if (!cells || !cells.length) return null;

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let sumX = 0;
    let sumY = 0;
    for (const c of cells) {
      const p = this.cellToScreen(c.q, c.r);
      sumX += p.x;
      sumY += p.y;
      const verts = this.getIsoHexVertices(p.x, p.y, 1.0);
      for (const v of verts) {
        if (v.x < minX) minX = v.x;
        if (v.x > maxX) maxX = v.x;
        if (v.y < minY) minY = v.y;
        if (v.y > maxY) maxY = v.y;
      }
    }
    const cx = sumX / cells.length;
    const cy = sumY / cells.length;
    const rect = this.canvas && typeof this.canvas.getBoundingClientRect === 'function'
      ? this.canvas.getBoundingClientRect()
      : { left: 0, top: 0 };

    return {
      cx: Math.round(cx),
      cy: Math.round(cy),
      topY: Math.round(minY),
      bottomY: Math.round(maxY),
      leftX: Math.round(minX),
      rightX: Math.round(maxX),
      clientX: Math.round(rect.left + cx),
      clientY: Math.round(rect.top + cy),
      clientTopY: Math.round(rect.top + minY),
      clientBottomY: Math.round(rect.top + maxY)
    };
  }

  _notifyBlueprintViewportChange() {
    if (this.callbacks.onBlueprintViewportChange) {
      this.callbacks.onBlueprintViewportChange(this.getStagedBlueprintAnchorScreen());
    }
  }

  // 供 main.js 在玩家从建造菜单按住建筑卡片拖向地图时实时将蓝图磁吸到手指/鼠标位置
  moveBlueprintToClientPoint(clientX, clientY) {
    if (!this.buildPreview) return null;
    const player = this._getTargetPlayer();
    if (!player) return null;
    const map = this.engine.getMap(player);
    const rect = this.canvas.getBoundingClientRect();
    const lx = clientX - rect.left;
    const ly = clientY - rect.top;

    // 先精确命中六边形，若手指略偏边界则宽容吸附至最近园区格
    let cell = this.screenToCell(lx, ly);
    if (!cell) {
      const R = this.baseHexRadius * this._camZoom;
      let bestD = R * 1.95;
      for (const c of map.cells) {
        const p = this.cellToScreen(c.q, c.r);
        const d = Math.hypot(lx - p.x, (ly - p.y) / ISO_Y);
        if (d < bestD) {
          bestD = d;
          cell = c;
        }
      }
    }
    if (!cell) return null;

    this._isDraggingBlueprint = true;
    const changed = this.buildPreview.stagedAnchorKey !== cell.key;
    this.buildPreview.stagedAnchorKey = cell.key;
    if (changed && this.callbacks.onBuildStageChange) {
      this.callbacks.onBuildStageChange(cell.key);
    }
    this._updateCanvasCursor();
    this._notifyBlueprintViewportChange();
    this._scheduleRender(false);
    return cell.key;
  }

  endExternalBlueprintDrag() {
    this._isDraggingBlueprint = false;
    this._updateCanvasCursor();
    this._notifyBlueprintViewportChange();
    this._scheduleRender(false);
  }

  setSelectableEnclosures(ids = [], selectedId = null) {
    this.selectableEnclosureIds = new Set(ids);
    this.selectedEnclosureId = selectedId;
    this._fullStaticCacheKey = null;
    this._scheduleRender();
  }

  focusBuildingInView(bld) {
    if (!bld || !Array.isArray(bld.cells) || !bld.cells.length || !this.width || !this.height) return;
    const player = this._getTargetPlayer();
    const map = player ? this.engine.getMap(player) : null;
    if (!map) return;

    let sx = 0;
    let sy = 0;
    let count = 0;
    for (const k of bld.cells) {
      const c = this.engine.getMapCell(map, k);
      if (!c) continue;
      const p = this.cellToScreen(c.q, c.r);
      sx += p.x;
      sy += p.y;
      count++;
    }
    if (!count) return;

    const cx = sx / count;
    const cy = sy / count;
    const safeLeft = Math.min(this.width * 0.24, 155);
    const safeRight = Math.max(safeLeft + 120, this.width - 215);
    const safeTop = Math.min(this.height * 0.26, 168);
    const safeBottom = Math.max(safeTop + 120, this.height - 270);

    if (cx < safeLeft || cx > safeRight || cy < safeTop || cy > safeBottom) {
      const targetX = (safeLeft + safeRight) * 0.5;
      const targetY = (safeTop + safeBottom) * 0.5;
      this.camPanX += (targetX - cx);
      this.camPanY += (targetY - cy);
      this._clampCameraPan();
      this._invalidateStaticCaches();
      this._scheduleRender();
    }
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const nextW = Math.floor(rect.width * dpr);
    const nextH = Math.floor(rect.height * dpr);
    const sizeChanged = this.width !== rect.width || this.height !== rect.height || this.canvas.width !== nextW || this.canvas.height !== nextH;

    this._dpr = dpr;
    this.width = rect.width;
    this.height = rect.height;
    if (sizeChanged) {
      this.canvas.width = nextW;
      this.canvas.height = nextH;
      this._invalidateStaticCaches();
    }
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const safeW = this.width * 0.80;
    const safeH = this.height * 0.67;
    this.baseHexRadius = Math.max(26, Math.min(safeW / 16.4, safeH / 9.5, 58));
    this._clampCameraPan();

    this.render();
    this._notifyBlueprintViewportChange();
  }

  // --------------------------------------------------------------------------
  // 斜向菱形等轴坐标正/逆变换 (世界平面 -> 旋转 -16° -> 垂直压缩 ISO_Y -> 屏幕)
  // --------------------------------------------------------------------------
  _cellWorldCenter(q, r) {
    return {
      ux: 1.5 * q - 6.0,
      uy: SQRT3 * (r + q * 0.5 - 2.5)
    };
  }

  worldToScreen(ux, uy) {
    const R = this.baseHexRadius * this._camZoom;
    const rx = ux * COS_ROT - uy * SIN_ROT;
    const ry = ux * SIN_ROT + uy * COS_ROT;
    return {
      x: this.width * 0.5 + this.camPanX + rx * R,
      y: this.height * BOARD_CENTER_Y_RATIO + this.camPanY + ry * R * ISO_Y
    };
  }

  screenToWorld(px, py) {
    const R = this.baseHexRadius * this._camZoom;
    const rx = (px - this.width * 0.5 - this.camPanX) / R;
    const ry = (py - this.height * BOARD_CENTER_Y_RATIO - this.camPanY) / (R * ISO_Y);
    return {
      ux: rx * COS_ROT + ry * SIN_ROT,
      uy: -rx * SIN_ROT + ry * COS_ROT
    };
  }

  cellToScreen(q, r) {
    const { ux, uy } = this._cellWorldCenter(q, r);
    return this.worldToScreen(ux, uy);
  }

  getCellWorldVertices(q, r, scale = 1.0) {
    const { ux, uy } = this._cellWorldCenter(q, r);
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const rad = (Math.PI / 3) * i;
      pts.push({
        ux: ux + scale * Math.cos(rad),
        uy: uy + scale * Math.sin(rad)
      });
    }
    return pts;
  }

  getIsoHexVertices(cx, cy, scale = 1.0) {
    const R = this.baseHexRadius * this._camZoom * scale;
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const rad = (Math.PI / 3) * i + BOARD_ROT;
      pts.push({
        x: cx + R * Math.cos(rad),
        y: cy + R * ISO_Y * Math.sin(rad)
      });
    }
    return pts;
  }

  screenToCell(px, py) {
    const player = this._getTargetPlayer();
    if (!player) return null;
    const map = this.engine.getMap(player);
    const { ux, uy } = this.screenToWorld(px, py);

    let closest = null;
    let bestDist = 0.96;
    for (const c of map.cells) {
      const w = this._cellWorldCenter(c.q, c.r);
      const dx = Math.abs(ux - w.ux);
      const dy = Math.abs(uy - w.uy);
      if (dy <= SQRT3 * 0.505 && (SQRT3 * 0.5 * dx + 0.5 * dy) <= SQRT3 * 0.505) {
        const d = Math.hypot(dx, dy);
        if (d < bestDist) {
          bestDist = d;
          closest = c;
        }
      }
    }
    return closest;
  }

  _getTargetPlayer() {
    if (!this.engine.state) return null;
    if (this.viewingPlayerId) {
      const p = this.engine.getPlayer(this.viewingPlayerId);
      if (p) return p;
    }
    return this.engine.getActivePlayer();
  }

  _syncHoverState(cell, lx = null, ly = null) {
    let newKey = cell ? cell.key : null;
    let newBldId = null;
    let newTowerKey = null;

    // 非建造模式下：优先按从前到后精确命中动物抠图主体包围盒，解决密集重叠动物悬停与点选冲突
    if (!this.buildPreview && lx !== null && ly !== null && this._renderedAnimalHits.length > 0) {
      for (let i = this._renderedAnimalHits.length - 1; i >= 0; i--) {
        const hit = this._renderedAnimalHits[i];
        if (lx >= hit.x - 4 && lx <= hit.x + hit.w + 4 && ly >= hit.y - 4 && ly <= hit.y + hit.h + 4) {
          newBldId = hit.bld.id;
          if (!newKey && hit.bld.cells && hit.bld.cells.length) {
            newKey = hit.bld.cells[0];
          }
          break;
        }
      }
    }

    if (!newBldId && cell) {
      const player = this._getTargetPlayer();
      if (player) {
        const bld = player.buildings.find(b => b.cells.includes(cell.key));
        if (bld) newBldId = bld.id;
      }
      if (!newBldId && SPECIAL_TERRAINS.has(cell.terrain)) {
        newTowerKey = cell.key;
      }
    }

    const changed =
      newKey !== this.hoveredCellKey ||
      newBldId !== this.hoveredBuildingId ||
      newTowerKey !== this.hoveredTowerKey;

    this.hoveredCellKey = newKey;
    this.hoveredBuildingId = newBldId;
    this.hoveredTowerKey = newTowerKey;
    this._updateCanvasCursor();
    return changed;
  }

  _getStagedBlueprintCells(map) {
    if (!this.buildPreview || !this.buildPreview.stagedAnchorKey || !map) return null;
    const { buildingType, shapeVariant, rotation, stagedAnchorKey } = this.buildPreview;
    const fp = this.engine.getFootprint(map, stagedAnchorKey, buildingType, shapeVariant, rotation);
    if (fp && fp.length) return fp;
    const anchor = this.engine.getMapCell(map, stagedAnchorKey);
    return anchor ? [anchor] : null;
  }

  _isCellInStagedBlueprint(map, cellKey) {
    if (!cellKey || !this.buildPreview || !this.buildPreview.stagedAnchorKey) return false;
    if (cellKey === this.buildPreview.stagedAnchorKey) return true;
    const cells = this._getStagedBlueprintCells(map);
    return Boolean(cells && cells.some(c => c.key === cellKey));
  }

  // 带扩展触控热区的蓝图命中检测 (iPad 手指支持外扩 +28px 容错，短按即拖绝不误判为拖地图！)
  _hitTestStagedBlueprint(map, lx, ly, extraPadPx = 0) {
    if (!map || !this.buildPreview || !this.buildPreview.stagedAnchorKey) return null;
    const exactCell = this.screenToCell(lx, ly);
    if (exactCell && this._isCellInStagedBlueprint(map, exactCell.key)) {
      return exactCell;
    }
    if (extraPadPx <= 0) return null;

    const cells = this._getStagedBlueprintCells(map);
    if (!cells || !cells.length) return null;
    const R = this.baseHexRadius * this._camZoom;
    const rx = R + extraPadPx;
    const ry = R * ISO_Y + extraPadPx;

    let bestCell = null;
    let bestNorm = 1.0;
    for (const c of cells) {
      const p = this.cellToScreen(c.q, c.r);
      const norm = Math.hypot((lx - p.x) / rx, (ly - p.y) / ry);
      if (norm <= bestNorm) {
        bestNorm = norm;
        bestCell = c;
      }
    }
    return bestCell;
  }

  _beginBlueprintDrag(map, grabCell) {
    if (!this.buildPreview || !this.buildPreview.stagedAnchorKey || !grabCell) return false;
    const anchorCell = this.engine.getMapCell(map, this.buildPreview.stagedAnchorKey);
    if (anchorCell) {
      this._blueprintDragOffset = {
        dq: anchorCell.q - grabCell.q,
        dr: anchorCell.r - grabCell.r
      };
    } else {
      this._blueprintDragOffset = { dq: 0, dr: 0 };
    }
    this._isDraggingBlueprint = true;
    this._updateCanvasCursor();
    return true;
  }

  _moveBlueprintByDragCell(map, curCell) {
    if (!this.buildPreview || !curCell) return;
    const { dq, dr } = this._blueprintDragOffset;
    const shifted = this.engine.getMapCellByAxial(map, curCell.q + dq, curCell.r + dr);
    const target = shifted || curCell;
    if (target.key !== this.buildPreview.stagedAnchorKey) {
      this.buildPreview.stagedAnchorKey = target.key;
      if (this.callbacks.onBuildStageChange) {
        this.callbacks.onBuildStageChange(target.key);
      }
      this._notifyBlueprintViewportChange();
      this._scheduleRender(false);
    }
  }

  // 密集动物精准点选：逆序 sortY 优先命中前景动物主体包围盒，并收集 56px 重叠区/同围栏全部候选动物
  _resolveAnimalInspectHit(player, lx, ly, cell) {
    const seenIds = new Set();
    const candidates = [];
    const addCandidate = ani => {
      if (!ani || seenIds.has(ani.id)) return;
      seenIds.add(ani.id);
      candidates.push(ani);
    };

    let primaryHit = null;
    const nearbyHits = [];
    for (let i = this._renderedAnimalHits.length - 1; i >= 0; i--) {
      const hit = this._renderedAnimalHits[i];
      const inside = lx >= hit.x - 6 && lx <= hit.x + hit.w + 6 && ly >= hit.y - 6 && ly <= hit.y + hit.h + 6;
      const nearDist = Math.hypot(lx - hit.cx, ly - hit.cy);
      if (inside && !primaryHit) {
        primaryHit = hit;
      }
      if (inside || nearDist <= 56) {
        nearbyHits.push({ hit, inside, nearDist });
      }
    }

    if (primaryHit) {
      addCandidate(primaryHit.animal);
      if (primaryHit.bld && primaryHit.bld.occupants) {
        primaryHit.bld.occupants.forEach(addCandidate);
      }
      nearbyHits.forEach(n => addCandidate(n.hit.animal));
      return { bld: primaryHit.bld, clickedAnimal: primaryHit.animal, candidates };
    }

    if (cell && player) {
      const bld = player.buildings.find(b => b.cells.includes(cell.key));
      if (bld && bld.occupants && bld.occupants.length > 0) {
        bld.occupants.forEach(addCandidate);
        nearbyHits.forEach(n => addCandidate(n.hit.animal));
        return { bld, clickedAnimal: bld.occupants[0], candidates };
      }
    }
    return null;
  }

  _handleCellTap(lx, ly) {
    const cell = this.screenToCell(lx, ly);

    // 建造模式下：点击任意园区格直接落位/瞬移蓝图，不立即扣费落子
    if (this.buildPreview) {
      if (!cell) return;
      this.buildPreview.stagedAnchorKey = cell.key;
      if (this.callbacks.onBuildStageChange) {
        this.callbacks.onBuildStageChange(cell.key);
      } else if (this.callbacks.onHexClick) {
        this.callbacks.onHexClick(cell);
      }
      this._updateCanvasCursor();
      this._notifyBlueprintViewportChange();
      this._scheduleRender(false);
      return;
    }

    const player = this._getTargetPlayer();
    if (player) {
      // 选围栏入驻模式优先响应围栏点选
      if (cell) {
        const bld = player.buildings.find(b => b.cells.includes(cell.key));
        if (bld && this.selectableEnclosureIds.has(bld.id) && this.callbacks.onBuildingClick) {
          this.callbacks.onBuildingClick(bld);
          return;
        }
      }

      // 非选围栏入驻模式下：优先按动物主体包围盒精准点选，并传出 candidateAnimals 支持密集区一键切换
      if (this.selectableEnclosureIds.size === 0 && this.callbacks.onBuildingInspect) {
        const inspectTarget = this._resolveAnimalInspectHit(player, lx, ly, cell);
        if (inspectTarget) {
          this.callbacks.onBuildingInspect(
            inspectTarget.bld,
            inspectTarget.clickedAnimal,
            inspectTarget.candidates
          );
          return;
        }
      }
    }
    if (cell && this.callbacks.onHexClick) {
      this.callbacks.onHexClick(cell);
    }
  }

  _updateCanvasCursor() {
    if (!this.canvas || !this.canvas.style) return;
    if (this._isDraggingBlueprint || (this._isDragging && this._dragMoved)) {
      this.canvas.style.cursor = 'grabbing';
      return;
    }
    if (this.buildPreview && this.buildPreview.stagedAnchorKey && this.hoveredCellKey) {
      const player = this._getTargetPlayer();
      const map = player ? this.engine.getMap(player) : null;
      if (map && this._isCellInStagedBlueprint(map, this.hoveredCellKey)) {
        this.canvas.style.cursor = 'move';
        return;
      }
    }
    if (this.hoveredCellKey) {
      this.canvas.style.cursor = 'pointer';
      return;
    }
    this.canvas.style.cursor = 'grab';
  }

  // --------------------------------------------------------------------------
  // 交互事件绑定 (PC 鼠标 + iPad Safari 原生触屏：拖蓝图 / 1指拖图 / 2指捏合缩放 / 点选检视)
  // --------------------------------------------------------------------------
  _bindEvents() {
    // --- PC 鼠标交互 ---
    this.canvas.addEventListener('mousedown', e => {
      if (Date.now() - this._lastTouchTime < 450) return;
      if (e.button !== 0 && e.button !== 1) return;

      const rect = this.canvas.getBoundingClientRect();
      const lx = e.clientX - rect.left;
      const ly = e.clientY - rect.top;

      // 若按在已落位建造蓝图 (含 +14px 鼠标宽容热区) 上，直接进入蓝图拖拽模式（绝不平移相机！）
      if (e.button === 0 && this.buildPreview && this.buildPreview.stagedAnchorKey) {
        const player = this._getTargetPlayer();
        const map = player ? this.engine.getMap(player) : null;
        const grabCell = map ? this._hitTestStagedBlueprint(map, lx, ly, 14) : null;
        if (grabCell) {
          this._beginBlueprintDrag(map, grabCell);
          this._dragMoved = false;
          return;
        }
      }

      this._isDragging = true;
      this._dragMoved = false;
      this._dragStart = {
        x: e.clientX,
        y: e.clientY,
        panX: this.camPanX,
        panY: this.camPanY
      };
    });

    window.addEventListener('mousemove', e => {
      if (Date.now() - this._lastTouchTime < 450) return;
      if (this._isDraggingBlueprint) {
        const player = this._getTargetPlayer();
        const map = player ? this.engine.getMap(player) : null;
        if (!map) return;
        const rect = this.canvas.getBoundingClientRect();
        const cell = this.screenToCell(e.clientX - rect.left, e.clientY - rect.top);
        if (cell) {
          this._dragMoved = true;
          this._moveBlueprintByDragCell(map, cell);
        }
        return;
      }

      if (this._isDragging) {
        const dx = e.clientX - this._dragStart.x;
        const dy = e.clientY - this._dragStart.y;
        if (Math.hypot(dx, dy) > 6) {
          this._dragMoved = true;
          this.camPanX = this._dragStart.panX + dx;
          this.camPanY = this._dragStart.panY + dy;
          this._clampCameraPan();
          this._updateCanvasCursor();
          this._notifyBlueprintViewportChange();
          this._scheduleRender(true);
          return;
        }
      }
    });

    window.addEventListener('mouseup', () => {
      if (this._isDraggingBlueprint) {
        this._isDraggingBlueprint = false;
        this._updateCanvasCursor();
        this._notifyBlueprintViewportChange();
        this._scheduleRender(false);
      }
      if (this._isDragging) {
        this._isDragging = false;
        this._updateCanvasCursor();
      }
    });

    this.canvas.addEventListener('mousemove', e => {
      if (Date.now() - this._lastTouchTime < 450) return;
      if (this._isDraggingBlueprint || (this._isDragging && this._dragMoved)) return;
      const rect = this.canvas.getBoundingClientRect();
      const lx = e.clientX - rect.left;
      const ly = e.clientY - rect.top;
      const cell = this.screenToCell(lx, ly);
      const changed = this._syncHoverState(cell, lx, ly);
      if (changed) {
        if (this.callbacks.onHexHover) this.callbacks.onHexHover(cell);
        this._scheduleRender(false);
      }
    });

    this.canvas.addEventListener('mouseleave', () => {
      if (this._syncHoverState(null)) {
        if (this.callbacks.onHexHover) this.callbacks.onHexHover(null);
        this._scheduleRender(false);
      }
    });

    this.canvas.addEventListener('wheel', e => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.09 : 0.92;
      const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, this._camZoom * factor));
      if (nextZoom === this._camZoom) return;

      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left - this.width * 0.5 - this.camPanX;
      const my = e.clientY - rect.top - this.height * BOARD_CENTER_Y_RATIO - this.camPanY;
      const ratio = nextZoom / this._camZoom;
      this.camPanX -= mx * (ratio - 1);
      this.camPanY -= my * (ratio - 1);
      this._camZoom = nextZoom;
      this._clampCameraPan();
      this._notifyBlueprintViewportChange();
      this._scheduleRender(true);
    }, { passive: false });

    this.canvas.addEventListener('click', e => {
      if (Date.now() - this._lastTouchTime < 450) return;
      if (this._dragMoved) {
        this._dragMoved = false;
        return;
      }
      const rect = this.canvas.getBoundingClientRect();
      this._handleCellTap(e.clientX - rect.left, e.clientY - rect.top);
    });

    this.canvas.addEventListener('contextmenu', e => {
      if (this.buildPreview && this.callbacks.onRightClickRotate) {
        e.preventDefault();
        this.callbacks.onRightClickRotate();
      }
    });

    // --- iPad / 移动端原生触屏手势 (单指拖蓝图 / 单指拖图 / 双指捏合缩放 / 短按落位检视) ---
    const initPinch = touches => {
      const rect = this.canvas.getBoundingClientRect();
      const t0 = touches[0];
      const t1 = touches[1];
      const dist = Math.max(10, Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY));
      const midX = (t0.clientX + t1.clientX) * 0.5 - rect.left;
      const midY = (t0.clientY + t1.clientY) * 0.5 - rect.top;
      this._touchMode = 'pinch';
      this._touchMoved = true;
      this._isDraggingBlueprint = false;
      this._pinchStart = {
        dist,
        midX,
        midY,
        zoom: this._camZoom,
        panX: this.camPanX,
        panY: this.camPanY
      };
    };

    this.canvas.addEventListener('touchstart', e => {
      e.preventDefault();
      this._lastTouchTime = Date.now();

      if (e.touches.length >= 2) {
        initPinch(e.touches);
        return;
      }

      if (e.touches.length === 1) {
        const t = e.touches[0];
        const rect = this.canvas.getBoundingClientRect();
        const lx = t.clientX - rect.left;
        const ly = t.clientY - rect.top;

        if (this.buildPreview && this.buildPreview.stagedAnchorKey) {
          const player = this._getTargetPlayer();
          const map = player ? this.engine.getMap(player) : null;
          // iPad 手指触控扩展 +28px 宽容热区：短按即刻进入蓝图拖拽，彻底根治误判为拖地图！
          const grabCell = map ? this._hitTestStagedBlueprint(map, lx, ly, 28) : null;
          if (grabCell) {
            this._touchMode = 'blueprint';
            this._touchMoved = false;
            this._beginBlueprintDrag(map, grabCell);
            return;
          }
        }

        this._touchMode = 'pan';
        this._touchMoved = false;
        this._touchStart = {
          x: t.clientX,
          y: t.clientY,
          lx,
          ly,
          panX: this.camPanX,
          panY: this.camPanY
        };
      }
    }, { passive: false });

    // window 级 touchmove / touchend / touchcancel 监听，防止 iPad 手指快速划出画布边缘丢事件
    const handleTouchMove = e => {
      if (!this._touchMode) return;
      e.preventDefault();
      this._lastTouchTime = Date.now();

      if (e.touches.length >= 2) {
        if (this._touchMode !== 'pinch') {
          initPinch(e.touches);
          return;
        }
        const rect = this.canvas.getBoundingClientRect();
        const t0 = e.touches[0];
        const t1 = e.touches[1];
        const dist = Math.max(10, Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY));
        const midX = (t0.clientX + t1.clientX) * 0.5 - rect.left;
        const midY = (t0.clientY + t1.clientY) * 0.5 - rect.top;

        const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, this._pinchStart.zoom * (dist / this._pinchStart.dist)));
        const ratio = nextZoom / this._pinchStart.zoom;
        const startMx = this._pinchStart.midX - this.width * 0.5 - this._pinchStart.panX;
        const startMy = this._pinchStart.midY - this.height * BOARD_CENTER_Y_RATIO - this._pinchStart.panY;

        this.camPanX = this._pinchStart.panX + (midX - this._pinchStart.midX) - startMx * (ratio - 1);
        this.camPanY = this._pinchStart.panY + (midY - this._pinchStart.midY) - startMy * (ratio - 1);
        this._camZoom = nextZoom;
        this._clampCameraPan();
        this._notifyBlueprintViewportChange();
        this._scheduleRender(true);
        return;
      }

      if (e.touches.length === 1) {
        const t = e.touches[0];
        if (this._touchMode === 'blueprint') {
          const player = this._getTargetPlayer();
          const map = player ? this.engine.getMap(player) : null;
          if (!map) return;
          const rect = this.canvas.getBoundingClientRect();
          const lx = t.clientX - rect.left;
          const ly = t.clientY - rect.top;
          let cell = this.screenToCell(lx, ly);
          if (!cell) {
            const R = this.baseHexRadius * this._camZoom;
            let bestD = R * 1.85;
            for (const c of map.cells) {
              const p = this.cellToScreen(c.q, c.r);
              const d = Math.hypot(lx - p.x, (ly - p.y) / ISO_Y);
              if (d < bestD) {
                bestD = d;
                cell = c;
              }
            }
          }
          if (cell) {
            this._touchMoved = true;
            this._moveBlueprintByDragCell(map, cell);
          }
          return;
        }

        if (this._touchMode === 'pan') {
          const dx = t.clientX - this._touchStart.x;
          const dy = t.clientY - this._touchStart.y;
          if (this._touchMoved || Math.hypot(dx, dy) > 8) {
            this._touchMoved = true;
            this.camPanX = this._touchStart.panX + dx;
            this.camPanY = this._touchStart.panY + dy;
            this._clampCameraPan();
            this._notifyBlueprintViewportChange();
            this._scheduleRender(true);
          }
        }
      }
    };

    const finishTouch = e => {
      if (!this._touchMode) return;
      e.preventDefault();
      this._lastTouchTime = Date.now();

      if (e.touches.length === 0) {
        if (this._touchMode === 'pan' && !this._touchMoved) {
          this._handleCellTap(this._touchStart.lx, this._touchStart.ly);
        }
        this._touchMode = null;
        this._touchMoved = false;
        if (this._isDraggingBlueprint) {
          this._isDraggingBlueprint = false;
          this._notifyBlueprintViewportChange();
          this._scheduleRender(false);
        }
      } else if (e.touches.length === 1 && this._touchMode === 'pinch') {
        const t = e.touches[0];
        const rect = this.canvas.getBoundingClientRect();
        this._touchMode = 'pan';
        this._touchMoved = true; // 防止双指抬起一指误触短按
        this._touchStart = {
          x: t.clientX,
          y: t.clientY,
          lx: t.clientX - rect.left,
          ly: t.clientY - rect.top,
          panX: this.camPanX,
          panY: this.camPanY
        };
      }
    };

    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', finishTouch, { passive: false });
    window.addEventListener('touchcancel', finishTouch, { passive: false });
  }

  // --------------------------------------------------------------------------
  // 静态地图几何缓存 (岛屿轮廓、相连有机湖泊、茂密林缘融合带)
  // --------------------------------------------------------------------------
  _getMapGeometry(map) {
    const mapId = this._getMapBiomeId(map);
    const cacheKey = `${map.id}|${mapId}`;
    if (this._mapGeomCache.has(cacheKey)) {
      return this._mapGeomCache.get(cacheKey);
    }

    const cellByKey = new Map();
    const cellByAxial = new Map();
    for (const c of map.cells) {
      cellByKey.set(c.key, c);
      cellByAxial.set(`${c.q},${c.r}`, c);
    }

    // 1. 整个岛屿外轮廓
    const allKeySet = new Set(map.cells.map(c => c.key));
    const islandLoops = this._traceCellGroupBoundary(map.cells, allKeySet, cellByAxial);

    // 2. 相连水域聚类 -> 有机平滑湖泊轮廓 + 芦苇/木桥锚点
    const visitedWater = new Set();
    const waterLakes = [];
    for (const c of map.cells) {
      if (c.terrain !== 'water' || visitedWater.has(c.key)) continue;
      const cluster = [];
      const queue = [c];
      visitedWater.add(c.key);
      while (queue.length) {
        const cur = queue.shift();
        cluster.push(cur);
        for (const [dq, dr] of EDGE_NEIGHBORS) {
          const nb = cellByAxial.get(`${cur.q + dq},${cur.r + dr}`);
          if (nb && nb.terrain === 'water' && !visitedWater.has(nb.key)) {
            visitedWater.add(nb.key);
            queue.push(nb);
          }
        }
      }
      const clusterKeys = new Set(cluster.map(x => x.key));
      const rawLoops = this._traceCellGroupBoundary(cluster, clusterKeys, cellByAxial);
      const smoothLoops = rawLoops.map(loop => this._organicSmoothLoop(loop, 0.145, 2));

      let sumX = 0;
      let sumY = 0;
      for (const wc of cluster) {
        const w = this._cellWorldCenter(wc.q, wc.r);
        sumX += w.ux;
        sumY += w.uy;
      }
      const centroid = { ux: sumX / cluster.length, uy: sumY / cluster.length };

      const reeds = [];
      const primary = smoothLoops[0] || [];
      if (primary.length >= 8) {
        const count = Math.min(4, Math.max(2, cluster.length + 1));
        const step = Math.floor(primary.length / count);
        for (let i = 0; i < count; i++) {
          const idx = (i * step + Math.floor(hash2D(cluster[0].col, i) * 3)) % primary.length;
          const pt = primary[idx];
          const vx = pt.ux - centroid.ux;
          const vy = pt.uy - centroid.uy;
          const len = Math.hypot(vx, vy) || 1;
          reeds.push({
            ux: pt.ux + (vx / len) * 0.08,
            uy: pt.uy + (vy / len) * 0.08,
            scale: 0.78 + hash2D(i, cluster[0].row) * 0.26,
            flip: i % 2 === 1
          });
        }
      }

      let bridge = null;
      if (cluster.length >= 2) {
        let bestEdge = null;
        for (const wc of cluster) {
          for (let e = 0; e < 6; e++) {
            const [dq, dr] = EDGE_NEIGHBORS[e];
            const nb = cellByAxial.get(`${wc.q + dq},${wc.r + dr}`);
            if (nb && nb.terrain === 'grass') {
              const w1 = this._cellWorldCenter(wc.q, wc.r);
              const w2 = this._cellWorldCenter(nb.q, nb.r);
              const mx = w1.ux * 0.62 + w2.ux * 0.38;
              const my = w1.uy * 0.62 + w2.uy * 0.38;
              const score = -Math.abs(mx) * 0.3 + my * 0.25;
              if (!bestEdge || score > bestEdge.score) {
                bestEdge = { ux: mx, uy: my, score };
              }
            }
          }
        }
        if (bestEdge) {
          bridge = { ux: bestEdge.ux, uy: bestEdge.uy };
        }
      }

      waterLakes.push({ cluster, smoothLoops, centroid, reeds, bridge });
    }

    // 3. 构建《文明 6》超大无缝连续外围六边形大世界网格 (col ∈ [-14, 22], row ∈ [-13, 18], 1100+ 格)
    //    与动物园 50 格完全共享同一套 (q, r) Axial 坐标系，无缝咬合铺满屏幕之外！
    const wildCellByAxial = new Map();
    const wildCells = [];
    for (let col = WORLD_COL_MIN; col <= WORLD_COL_MAX; col++) {
      for (let row = WORLD_ROW_MIN; row <= WORLD_ROW_MAX; row++) {
        const q = col;
        const r = row - Math.floor(col / 2);
        const axKey = `${q},${r}`;
        if (cellByAxial.has(axKey)) continue; // 动物园领地内部格

        const w = this._cellWorldCenter(q, r);
        const wc = {
          col,
          row,
          q,
          r,
          axKey,
          ux: w.ux,
          uy: w.uy,
          ringDist: 99,
          terrain: 'grass', // 'grass' | 'forest' | 'pine' | 'shrub' | 'mountain' | 'pond'
          propScale: 1.0,
          flip: false
        };
        wildCellByAxial.set(axKey, wc);
        wildCells.push(wc);
      }
    }

    // 多源 BFS 精确计算每个外围野外六边形到动物园领地的环层距离 (ringDist = 1, 2, 3...)
    const bfsQueue = [];
    for (const c of map.cells) {
      for (const [dq, dr] of EDGE_NEIGHBORS) {
        const nb = wildCellByAxial.get(`${c.q + dq},${c.r + dr}`);
        if (nb && nb.ringDist > 1) {
          nb.ringDist = 1;
          bfsQueue.push(nb);
        }
      }
    }
    let head = 0;
    while (head < bfsQueue.length) {
      const cur = bfsQueue[head++];
      if (cur.ringDist >= 22) continue;
      for (const [dq, dr] of EDGE_NEIGHBORS) {
        const nb = wildCellByAxial.get(`${cur.q + dq},${cur.r + dr}`);
        if (nb && nb.ringDist > cur.ringDist + 1) {
          nb.ringDist = cur.ringDist + 1;
          bfsQueue.push(nb);
        }
      }
    }

    // 为外围野外六边形分配“顾名思义”的专属生态地貌 (按 biomeId 精准驱动，兼容全部 33 张官方与霍格沃茨版图！)
    const wildMountainSet = new Set();
    for (const wc of wildCells) {
      const h1 = hash2D(wc.q * 3.7 + 19.3, wc.r * 5.1 + 7.7);
      const h2 = hash2D(wc.r * 4.3 + 11.1, wc.q * 2.9 + 23.5);
      const h3 = hash2D(wc.q * 7.1 + 3.3, wc.r * 2.3 + 17.9);
      wc.flip = h2 > 0.5;

      if (mapId === 'map_b') {
        // 银湖湿地公园：流畅蜿蜒的银光湿地浅沼溪带 (~24%) + 湿地白桦/垂柳/芦苇丛 + 偶见水岸木栈道与青苔湿岩
        const marshWave = Math.sin(wc.q * 0.42 + wc.r * 0.25 + 0.8) * 0.55
          + Math.cos(wc.r * 0.48 - wc.q * 0.29) * 0.45;
        if (wc.ringDist === 1) {
          if (marshWave > 0.54 && h1 < 0.55) {
            wc.terrain = 'pond';
            wc.hasReeds = h3 > 0.48;
          } else if (h1 > 0.82) {
            wc.terrain = 'shrub';
            wc.propScale = 0.66 + h2 * 0.16;
          }
        } else if (wc.ringDist === 2) {
          if (marshWave > 0.44 || h1 < 0.08) {
            wc.terrain = 'pond';
            wc.hasPier = h3 > 0.87;
            wc.hasReeds = !wc.hasPier && h3 > 0.42;
          } else if (h1 < 0.34) {
            wc.terrain = 'forest';
            wc.propScale = 0.90 + h2 * 0.22;
          } else if (h1 < 0.52) {
            wc.terrain = 'shrub';
            wc.propScale = 0.80 + h2 * 0.18;
          } else if (h1 < 0.58) {
            wc.terrain = 'accent';
            wc.propScale = 0.86 + h2 * 0.16;
          }
        } else {
          const adjMountain = EDGE_NEIGHBORS.some(([dq, dr]) => wildMountainSet.has(`${wc.q + dq},${wc.r + dr}`));
          if (marshWave > 0.40 || h1 < 0.09) {
            wc.terrain = 'pond';
            wc.hasPier = h3 > 0.88;
            wc.hasReeds = !wc.hasPier && h3 > 0.45;
          } else if (!adjMountain && h1 < 0.15) {
            wc.terrain = 'mountain';
            wc.propScale = 0.88 + h2 * 0.18;
            wildMountainSet.add(wc.axKey);
          } else if (h1 < 0.46) {
            wc.terrain = 'forest';
            wc.propScale = 0.98 + h2 * 0.24;
          } else if (h1 < 0.68) {
            wc.terrain = 'shrub';
            wc.propScale = 0.88 + h2 * 0.22;
          } else if (h1 < 0.74) {
            wc.terrain = 'accent';
            wc.propScale = 0.92 + h2 * 0.20;
          }
        }
      } else if (mapId === 'map_0') {
        // 阳光皇家林苑：舒朗优雅的欧式皇家草坪庭园 + 金秋古橡树/意式柏树群 + 古典大理石喷泉假山与镜池
        if (wc.ringDist === 1) {
          if (h1 > 0.88) {
            wc.terrain = 'shrub';
            wc.propScale = 0.62 + h2 * 0.14;
          }
        } else if (wc.ringDist === 2) {
          if (h1 < 0.045) {
            wc.terrain = 'pond';
          } else if (h1 < 0.23) {
            wc.terrain = 'forest';
            wc.propScale = 0.92 + h2 * 0.20;
          } else if (h1 < 0.39) {
            wc.terrain = 'pine';
            wc.propScale = 0.90 + h2 * 0.20;
          } else if (h1 < 0.48) {
            wc.terrain = 'shrub';
            wc.propScale = 0.76 + h2 * 0.18;
          }
        } else {
          const adjMountain = EDGE_NEIGHBORS.some(([dq, dr]) => wildMountainSet.has(`${wc.q + dq},${wc.r + dr}`));
          if (wc.ringDist >= 3 && !adjMountain && h1 < 0.052) {
            wc.terrain = 'mountain';
            wc.propScale = 0.90 + h2 * 0.18;
            wildMountainSet.add(wc.axKey);
          } else if (h1 < 0.095) {
            wc.terrain = 'pond';
          } else if (h1 < 0.37) {
            wc.terrain = 'forest';
            wc.propScale = 1.00 + h2 * 0.24;
          } else if (h1 < 0.61) {
            wc.terrain = 'pine';
            wc.propScale = 0.98 + h2 * 0.24;
          } else if (h1 < 0.71) {
            wc.terrain = 'shrub';
            wc.propScale = 0.82 + h2 * 0.20;
          }
        }
      } else if (mapId === 'wiz_map_b') {
        // 黑曜火山黑湖圣地：辽阔月夜黑湖水域 (~84% 开阔月光深湖面) + 纯黑玄武岩孤礁/古石码头 + 发光青晶暗礁（零古树！）
        if (wc.ringDist === 1) {
          // 近岸 1 环留出开阔黑湖月影水面，凸显银青圣地边界
        } else if (wc.ringDist === 2) {
          const adjMountain = EDGE_NEIGHBORS.some(([dq, dr]) => wildMountainSet.has(`${wc.q + dq},${wc.r + dr}`));
          if (!adjMountain && h1 < 0.036) {
            wc.terrain = 'mountain';
            wc.propScale = 0.88 + h2 * 0.16;
            wildMountainSet.add(wc.axKey);
          } else if (h1 < 0.088) {
            wc.terrain = 'pond';
          }
        } else {
          const adjMountain = EDGE_NEIGHBORS.some(([dq, dr]) => wildMountainSet.has(`${wc.q + dq},${wc.r + dr}`));
          if (!adjMountain && h1 < 0.056) {
            wc.terrain = 'mountain';
            wc.propScale = 0.94 + h2 * 0.20;
            wildMountainSet.add(wc.axKey);
          } else if (h1 < 0.135) {
            wc.terrain = 'pond';
          }
        }
      } else if (mapId === 'wiz_map_a' || mapId === 'map_cavern') {
        // 黑曜龙渊 / 奇岩溶洞：纯黑火山玄武岩与炽热地热熔岩裂谷（零绿草、零古树！）
        if (wc.ringDist === 1) {
          if (h1 < 0.09) {
            wc.terrain = 'pond';
          } else if (h1 > 0.88) {
            wc.terrain = 'shrub';
            wc.propScale = 0.72 + h2 * 0.16;
          }
        } else if (wc.ringDist === 2) {
          const adjMountain = EDGE_NEIGHBORS.some(([dq, dr]) => wildMountainSet.has(`${wc.q + dq},${wc.r + dr}`));
          if (!adjMountain && h1 < 0.068) {
            wc.terrain = 'mountain';
            wc.propScale = 0.88 + h2 * 0.18;
            wildMountainSet.add(wc.axKey);
          } else if (h1 < 0.145) {
            wc.terrain = 'pond';
          } else if (h1 < 0.26) {
            wc.terrain = 'shrub';
            wc.propScale = 0.80 + h2 * 0.20;
          }
        } else {
          const adjMountain = EDGE_NEIGHBORS.some(([dq, dr]) => wildMountainSet.has(`${wc.q + dq},${wc.r + dr}`));
          if (!adjMountain && h1 < 0.098) {
            wc.terrain = 'mountain';
            wc.propScale = 0.96 + h2 * 0.24;
            wildMountainSet.add(wc.axKey);
          } else if (h1 < 0.18) {
            wc.terrain = 'pond';
          } else if (h1 < 0.33) {
            wc.terrain = 'shrub';
            wc.propScale = 0.86 + h2 * 0.24;
          }
        }
      } else if (mapId === 'map_canyon') {
        // 峡谷砂岩 (好莱坞山丘 / 野生救助站)：暖红赭砂岩台地 + 红岩峰群 + 旱地荒漠灌木 + 偶见峡谷绿洲（零绿松树林）
        if (wc.ringDist === 1) {
          if (h1 > 0.86) {
            wc.terrain = 'shrub';
            wc.propScale = 0.68 + h2 * 0.16;
          }
        } else if (wc.ringDist === 2) {
          const adjMountain = EDGE_NEIGHBORS.some(([dq, dr]) => wildMountainSet.has(`${wc.q + dq},${wc.r + dr}`));
          if (!adjMountain && h1 < 0.065) {
            wc.terrain = 'mountain';
            wc.propScale = 0.88 + h2 * 0.18;
            wildMountainSet.add(wc.axKey);
          } else if (h1 < 0.09) {
            wc.terrain = 'pond';
          } else if (h1 < 0.30) {
            wc.terrain = 'shrub';
            wc.propScale = 0.78 + h2 * 0.20;
          }
        } else {
          const adjMountain = EDGE_NEIGHBORS.some(([dq, dr]) => wildMountainSet.has(`${wc.q + dq},${wc.r + dr}`));
          if (!adjMountain && h1 < 0.095) {
            wc.terrain = 'mountain';
            wc.propScale = 0.96 + h2 * 0.22;
            wildMountainSet.add(wc.axKey);
          } else if (h1 < 0.125) {
            wc.terrain = 'pond';
          } else if (h1 < 0.42) {
            wc.terrain = 'shrub';
            wc.propScale = 0.84 + h2 * 0.22;
          }
        }
      } else if (mapId === 'map_harbor') {
        // 商业海港 (map_4)：开阔碧蓝港湾海域 + 海岸礁岩 + 远处热带棕榈沙屿
        if (wc.ringDist === 1) {
          if (h1 < 0.08) {
            wc.terrain = 'pond';
            wc.propScale = 0.70 + h2 * 0.16;
          }
        } else if (wc.ringDist === 2) {
          const adjMountain = EDGE_NEIGHBORS.some(([dq, dr]) => wildMountainSet.has(`${wc.q + dq},${wc.r + dr}`));
          if (!adjMountain && h1 < 0.048) {
            wc.terrain = 'mountain';
            wc.propScale = 0.88 + h2 * 0.16;
            wildMountainSet.add(wc.axKey);
          } else if (h1 < 0.12) {
            wc.terrain = 'pond';
            wc.propScale = 0.78 + h2 * 0.18;
          }
        } else {
          const adjMountain = EDGE_NEIGHBORS.some(([dq, dr]) => wildMountainSet.has(`${wc.q + dq},${wc.r + dr}`));
          if (!adjMountain && h1 < 0.068) {
            wc.terrain = 'mountain';
            wc.propScale = 0.94 + h2 * 0.20;
            wildMountainSet.add(wc.axKey);
          } else if (h1 < 0.15) {
            wc.terrain = 'pond';
            wc.propScale = 0.82 + h2 * 0.20;
          } else if (h1 < 0.22) {
            wc.terrain = 'forest';
            wc.propScale = 0.86 + h2 * 0.20;
          }
        }
      } else if (mapId === 'map_tech') {
        // 智械方舟 / 蓝图规划园：现代石墨钙华石板广场 + 几何镜水池 + 稀疏雕塑假山与园景树
        if (wc.ringDist === 1) {
          if (h1 < 0.04) {
            wc.terrain = 'pond';
          }
        } else if (wc.ringDist === 2) {
          if (h1 < 0.065) {
            wc.terrain = 'pond';
          } else if (h1 < 0.15) {
            wc.terrain = 'shrub';
            wc.propScale = 0.74 + h2 * 0.16;
          }
        } else {
          const adjMountain = EDGE_NEIGHBORS.some(([dq, dr]) => wildMountainSet.has(`${wc.q + dq},${wc.r + dr}`));
          if (!adjMountain && h1 < 0.042) {
            wc.terrain = 'mountain';
            wc.propScale = 0.86 + h2 * 0.16;
            wildMountainSet.add(wc.axKey);
          } else if (h1 < 0.11) {
            wc.terrain = 'pond';
          } else if (h1 < 0.21) {
            wc.terrain = 'shrub';
            wc.propScale = 0.80 + h2 * 0.18;
          } else if (h1 < 0.28) {
            wc.terrain = 'pine';
            wc.propScale = 0.84 + h2 * 0.18;
          }
        }
      } else if (mapId === 'wiz_highland') {
        // 霍格沃茨高地苔原：苍翠苏格兰魔法高地 + 古林密丛 + 高地石峰与秘湖
        if (wc.ringDist === 1) {
          if (h1 > 0.82) {
            wc.terrain = 'shrub';
            wc.propScale = 0.66 + h2 * 0.16;
          }
        } else if (wc.ringDist === 2) {
          if (h1 < 0.05) {
            wc.terrain = 'pond';
          } else if (h1 < 0.27) {
            wc.terrain = 'forest';
            wc.propScale = 0.90 + h2 * 0.22;
          } else if (h1 < 0.45) {
            wc.terrain = 'pine';
            wc.propScale = 0.88 + h2 * 0.20;
          } else if (h1 < 0.54) {
            wc.terrain = 'shrub';
            wc.propScale = 0.78 + h2 * 0.18;
          }
        } else {
          const adjMountain = EDGE_NEIGHBORS.some(([dq, dr]) => wildMountainSet.has(`${wc.q + dq},${wc.r + dr}`));
          if (wc.ringDist >= 3 && !adjMountain && h1 < 0.068) {
            wc.terrain = 'mountain';
            wc.propScale = 0.94 + h2 * 0.20;
            wildMountainSet.add(wc.axKey);
          } else if (h1 < 0.115) {
            wc.terrain = 'pond';
          } else if (h1 < 0.42) {
            wc.terrain = 'forest';
            wc.propScale = 1.00 + h2 * 0.24;
          } else if (h1 < 0.68) {
            wc.terrain = 'pine';
            wc.propScale = 0.96 + h2 * 0.24;
          } else if (h1 < 0.78) {
            wc.terrain = 'shrub';
            wc.propScale = 0.84 + h2 * 0.20;
          }
        }
      } else if (mapId === 'map_c') {
        // 珊瑚海湾生态园：阳光浅海活体珊瑚礁世界，错落分布彩色珊瑚浅滩、珊瑚礁尖塔与稀疏热带椰林沙屿
        if (wc.ringDist === 1) {
          if (h1 < 0.12) {
            wc.terrain = 'pond';
            wc.propScale = 0.72 + h2 * 0.18;
          }
        } else if (wc.ringDist === 2) {
          const adjMountain = EDGE_NEIGHBORS.some(([dq, dr]) => wildMountainSet.has(`${wc.q + dq},${wc.r + dr}`));
          if (!adjMountain && h1 < 0.048) {
            wc.terrain = 'mountain';
            wc.propScale = 0.88 + h2 * 0.16;
            wildMountainSet.add(wc.axKey);
          } else if (h1 < 0.175) {
            wc.terrain = 'pond';
            wc.propScale = 0.80 + h2 * 0.20;
          }
        } else {
          const adjMountain = EDGE_NEIGHBORS.some(([dq, dr]) => wildMountainSet.has(`${wc.q + dq},${wc.r + dr}`));
          if (!adjMountain && h1 < 0.068) {
            wc.terrain = 'mountain';
            wc.propScale = 0.94 + h2 * 0.20;
            wildMountainSet.add(wc.axKey);
          } else if (h1 < 0.21) {
            wc.terrain = 'pond';
            wc.propScale = 0.84 + h2 * 0.22;
          } else if (h1 < 0.285) {
            wc.terrain = 'forest';
            wc.propScale = 0.88 + h2 * 0.20;
          }
        }
      } else if (mapId === 'wiz_map_0') {
        // 纽特的无痕伸展皮箱：暖琥珀秋日奇幻秘境无限延展，金秋枫树、魔法温室花棚、暖砂岩晶簇与翡翠泉池
        if (wc.ringDist === 1) {
          if (h1 > 0.84) {
            wc.terrain = 'shrub';
            wc.propScale = 0.64 + h2 * 0.16;
          }
        } else if (wc.ringDist === 2) {
          if (h1 < 0.05) {
            wc.terrain = 'pond';
          } else if (h1 < 0.26) {
            wc.terrain = 'forest';
            wc.propScale = 0.90 + h2 * 0.22;
          } else if (h1 < 0.42) {
            wc.terrain = 'pine';
            wc.propScale = 0.86 + h2 * 0.20;
          } else if (h1 < 0.52) {
            wc.terrain = 'shrub';
            wc.propScale = 0.76 + h2 * 0.18;
          }
        } else {
          const adjMountain = EDGE_NEIGHBORS.some(([dq, dr]) => wildMountainSet.has(`${wc.q + dq},${wc.r + dr}`));
          if (wc.ringDist >= 3 && !adjMountain && h1 < 0.062) {
            wc.terrain = 'mountain';
            wc.propScale = 0.90 + h2 * 0.20;
            wildMountainSet.add(wc.axKey);
          } else if (h1 < 0.115) {
            wc.terrain = 'pond';
          } else if (h1 < 0.40) {
            wc.terrain = 'forest';
            wc.propScale = 1.00 + h2 * 0.26;
          } else if (h1 < 0.63) {
            wc.terrain = 'pine';
            wc.propScale = 0.96 + h2 * 0.24;
          } else if (h1 < 0.75) {
            wc.terrain = 'shrub';
            wc.propScale = 0.84 + h2 * 0.20;
          }
        }
      } else {
        // map_a (瞭望塔高山松林) / map_c (珊瑚海湾远洋) / wiz_map_a (霍格沃茨禁林)
        if (wc.ringDist === 1) {
          if (h1 > 0.80) {
            wc.terrain = 'shrub';
            wc.propScale = 0.64 + h2 * 0.16;
          }
        } else if (wc.ringDist === 2) {
          if (h1 < 0.035) {
            wc.terrain = 'pond';
          } else if (h1 < 0.24) {
            wc.terrain = 'forest';
            wc.propScale = 0.88 + h2 * 0.22;
          } else if (h1 < 0.42) {
            wc.terrain = 'shrub';
            wc.propScale = 0.78 + h2 * 0.20;
          } else if (h1 < 0.54) {
            wc.terrain = 'pine';
            wc.propScale = 0.86 + h2 * 0.20;
          }
        } else {
          const adjMountain = EDGE_NEIGHBORS.some(([dq, dr]) => wildMountainSet.has(`${wc.q + dq},${wc.r + dr}`));
          if (wc.ringDist >= 3 && !adjMountain && h1 < 0.055) {
            wc.terrain = 'mountain';
            wc.propScale = 0.90 + h2 * 0.18;
            wildMountainSet.add(wc.axKey);
          } else if (h1 < 0.088) {
            wc.terrain = 'pond';
          } else if (h1 < 0.40) {
            wc.terrain = 'forest';
            wc.propScale = 1.00 + h2 * 0.26;
          } else if (h1 < 0.66) {
            wc.terrain = 'pine';
            wc.propScale = 0.98 + h2 * 0.28;
          } else if (h1 < 0.78) {
            wc.terrain = 'shrub';
            wc.propScale = 0.86 + h2 * 0.22;
          }
        }
      }
    }

    // 4. 园区内部山脚微缩松柏点缀
    const rockFoothillTrees = [];
    for (const c of map.cells) {
      if (c.terrain === 'rock') {
        const w = this._cellWorldCenter(c.q, c.r);
        const side = hash2D(c.col, c.row) > 0.5 ? 1 : -1;
        rockFoothillTrees.push({
          ux: w.ux + side * 0.64,
          uy: w.uy + 0.26,
          sprite: (c.col + c.row) % 2 === 0 ? 'prop_alpine_pines' : 'prop_trees_2',
          scale: 0.68 + hash2D(c.row, c.col) * 0.18
        });
      }
    }

    const geom = {
      islandLoops,
      waterLakes,
      wildCells,
      rockFoothillTrees,
      cellByKey,
      cellByAxial
    };
    this._mapGeomCache.set(cacheKey, geom);
    return geom;
  }

  _traceCellGroupBoundary(cells, cellKeySet, cellByAxial) {
    const quant = (x, y) => `${Math.round(x * 1000)},${Math.round(y * 1000)}`;
    const edgeMap = new Map();
    const allEdges = [];

    for (const c of cells) {
      const verts = this.getCellWorldVertices(c.q, c.r, 1.0);
      for (let e = 0; e < 6; e++) {
        const [dq, dr] = EDGE_NEIGHBORS[e];
        const nb = cellByAxial.get(`${c.q + dq},${c.r + dr}`);
        if (nb && cellKeySet.has(nb.key)) continue;

        const p1 = verts[e];
        const p2 = verts[(e + 1) % 6];
        const k1 = quant(p1.ux, p1.uy);
        const k2 = quant(p2.ux, p2.uy);
        const edgeObj = { k1, k2, p1, p2, used: false };
        allEdges.push(edgeObj);
        if (!edgeMap.has(k1)) edgeMap.set(k1, []);
        edgeMap.get(k1).push(edgeObj);
      }
    }

    const loops = [];
    for (const startEdge of allEdges) {
      if (startEdge.used) continue;
      const loop = [];
      let cur = startEdge;
      let guard = 0;
      while (cur && !cur.used && guard < 600) {
        guard++;
        cur.used = true;
        loop.push(cur.p1);
        const candidates = edgeMap.get(cur.k2) || [];
        cur = candidates.find(e => !e.used) || null;
      }
      if (loop.length >= 3) {
        loops.push(loop);
      }
    }
    return loops;
  }

  _organicSmoothLoop(rawLoop, insetAmount = 0.14, iterations = 2) {
    const n = rawLoop.length;
    if (n < 3) return rawLoop;

    let pts = [];
    for (let i = 0; i < n; i++) {
      const prev = rawLoop[(i - 1 + n) % n];
      const curr = rawLoop[i];
      const next = rawLoop[(i + 1) % n];

      const dx1 = curr.ux - prev.ux;
      const dy1 = curr.uy - prev.uy;
      const len1 = Math.hypot(dx1, dy1) || 1;
      const nx1 = -dy1 / len1;
      const ny1 = dx1 / len1;

      const dx2 = next.ux - curr.ux;
      const dy2 = next.uy - curr.uy;
      const len2 = Math.hypot(dx2, dy2) || 1;
      const nx2 = -dy2 / len2;
      const ny2 = dx2 / len2;

      let nx = nx1 + nx2;
      let ny = ny1 + ny2;
      const nlen = Math.hypot(nx, ny) || 1;
      nx /= nlen;
      ny /= nlen;

      const cross = dx1 * dy2 - dy1 * dx2;
      const cornerFactor = cross > 0 ? 1.18 : 0.65;
      const wobble = (hash2D(curr.ux * 3.1, curr.uy * 3.7) - 0.5) * 0.07;
      const dist = Math.max(0.04, insetAmount * cornerFactor + wobble);

      pts.push({
        ux: curr.ux + nx * dist,
        uy: curr.uy + ny * dist
      });
    }

    for (let it = 0; it < iterations; it++) {
      const nextPts = [];
      const m = pts.length;
      for (let i = 0; i < m; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % m];
        nextPts.push({ ux: a.ux * 0.74 + b.ux * 0.26, uy: a.uy * 0.74 + b.uy * 0.26 });
        nextPts.push({ ux: a.ux * 0.26 + b.ux * 0.74, uy: a.uy * 0.26 + b.uy * 0.74 });
      }
      pts = nextPts;
    }
    return pts;
  }

  // --------------------------------------------------------------------------
  // 离屏静态世界缓存辅助 (地形底板缓存 + 完整静止态缓存，悬停单帧 < 1.5ms!)
  // --------------------------------------------------------------------------
  _ensureCacheCanvas(propName) {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
      return null;
    }
    const targetW = this.canvas.width || Math.floor((this.width || 1280) * (this._dpr || 1));
    const targetH = this.canvas.height || Math.floor((this.height || 800) * (this._dpr || 1));
    if (targetW <= 0 || targetH <= 0) return null;

    let c = this[propName];
    if (!c) {
      c = document.createElement('canvas');
      this[propName] = c;
    }
    if (c.width !== targetW || c.height !== targetH) {
      c.width = targetW;
      c.height = targetH;
    }
    return c;
  }

  _getMapBiomeId(map = null) {
    let resolvedMap = map;
    if (!resolvedMap && this.engine && this.engine.state) {
      const p = this._getTargetPlayer();
      if (p) resolvedMap = this.engine.getMap(p);
    }
    if (resolvedMap && resolvedMap.biomeId && MAP_BIOME_PROFILES[resolvedMap.biomeId]) {
      return resolvedMap.biomeId;
    }
    const mapId = resolvedMap && resolvedMap.id ? resolvedMap.id : null;
    if (mapId && MAP_BIOME_PROFILES[mapId]) return mapId;
    if (this.engine && this.engine.state) {
      if (this.engine.state.themeId === 'wizarding') return 'wiz_map_a';
      if (this.engine.state.marineExpansion) return 'map_c';
    }
    return 'map_a';
  }

  _getBiomeProfile(map = null) {
    const id = this._getMapBiomeId(map);
    return MAP_BIOME_PROFILES[id] || MAP_BIOME_PROFILES.map_a;
  }

  getTerrainLabel(map = null) {
    const b = this._getBiomeProfile(map);
    return (b && b.terrainLabel) || '空草坪';
  }

  _getMapThemeMode(map = null) {
    return this._getBiomeProfile(map).themeGroup;
  }

  _resolveImageKey(preferredKey, fallbackKey) {
    if (preferredKey && this._images[preferredKey]) return preferredKey;
    if (fallbackKey && this._images[fallbackKey]) return fallbackKey;
    return preferredKey || fallbackKey;
  }

  _getBiomePattern(preferredKey, fallbackKey, tileWorldPx, offsetX = 0, offsetY = 0, verticalWall = false) {
    return this._getTransformedPattern(preferredKey, tileWorldPx, offsetX, offsetY, verticalWall)
      || (fallbackKey ? this._getTransformedPattern(fallbackKey, tileWorldPx, offsetX, offsetY, verticalWall) : null);
  }

  _computeCacheKeys(player, map) {
    const dpr = this._dpr || 1;
    const biomeId = this._getMapBiomeId(map);
    const camPart = `${this.width}x${this.height}@${dpr}|${this._camZoom.toFixed(4)}|${this.camPanX.toFixed(1)},${this.camPanY.toFixed(1)}|${biomeId}|${map.id}|a${this._assetVersion}`;
    const bldSig = player.buildings
      .map(b => `${b.id}:${b.cells.length}:${(b.occupants || []).map(o => o.id).join(',')}`)
      .join(';');
    const buildUp = this.engine.isActionUpgraded(player, 'build') ? 1 : 0;
    const selSig = `${[...this.selectableEnclosureIds].sort().join(',')}|${this.selectedEnclosureId || ''}`;
    return {
      terrainKey: `${camPart}|p${player.id}|u${buildUp}|occ${player.occupiedHexKeys.size}|b${player.buildings.length}`,
      fullKey: `${camPart}|p${player.id}|u${buildUp}|${bldSig}|s:${selSig}`
    };
  }

  _renderStaticTerrainTo(targetCtx, map, geom, player, renderCells, visibleWildCells, R) {
    const biome = this._getBiomeProfile(map);
    // 1. 铺满全屏同源高清无缝大世界底面 (与园内 50 格地貌 100% 一致)
    this._drawForestWorldBackdrop(targetCtx, R, biome);
    // 2. 视口内外围野外/远洋/黑湖/湿地六边形网格
    this._drawWildernessHexGrid(targetCtx, visibleWildCells, R, biome);
    // 3. 动物园领地微抬升石阶 + 专属草甸地表与清晰刻槽六边形网格
    this._drawZooTerritorySurface(targetCtx, map, geom, renderCells, R, biome);
    // 4. 园区内有机曲线湖泊
    this._drawOrganicLakes(targetCtx, geom, R, biome);
    // 5. 蜿蜒园路网络
    this._drawWindingCobblePaths(targetCtx, map, player, R, biome);
    // 6. 《文明 6》经典双层领地隔离边界线 (7 图专属色调与皮箱铆钉细节)
    this._drawZooTerritoryBorder(targetCtx, geom, R, biome);
    // 7. 园区内古铜石刻浮雕奖励标 & 建造II限建区低调标识
    this._drawTerrainPlaquesAndRestrictions(targetCtx, player, renderCells, R);
  }

  _renderDynamicEntitiesTo(targetCtx, map, geom, player, renderCells, visibleWildCells, R) {
    const biome = this._getBiomeProfile(map);
    this._renderedAnimalHits = [];
    // 8. 已建多连围栏的纯净风格化生态地表 + 后侧 3D 围栏
    for (const bld of player.buildings) {
      this._drawBuildingGroundAndBackFence(targetCtx, map, geom, player, bld, R, biome);
    }
    // 9. 统一 Y 轴混合深度排序绘制全图立体元素 (含动物主体包围盒收集与前排大动物遮挡智能避让)
    const props3D = this._collectSorted3DProps(map, geom, player, renderCells, visibleWildCells, R, biome);
    for (const prop of props3D) {
      this._draw3DProp(targetCtx, map, player, prop, R, biome);
    }
    // 10. 多连围栏【朝向镜头的前侧 3D 围栏】 + 极克制黑曜石鎏金铭牌
    for (const bld of player.buildings) {
      this._drawBuildingFrontFence(targetCtx, map, bld, R, biome);
    }
    this._drawBuildingNameplates(targetCtx, map, player, renderCells, R);
    // 11. 专属生物群系方向光照与微粒氛围层
    this._drawGoldenHourSunAtmosphere(targetCtx, biome);
  }

  _hasTallOcclusionInteraction(map, player, R) {
    // 若任意高耸物体当前仍处于淡出态 (未回归常驻态)，保持动态路径直至收敛
    for (const alpha of this._propAlphas.values()) {
      if (alpha < 0.65) return true;
    }
    const focusKey = (this.buildPreview && this.buildPreview.stagedAnchorKey) || this.hoveredCellKey;
    if (!focusKey) return false;
    const hc = this.engine.getMapCell(map, focusKey);
    if (!hc) return false;
    const hp = this.cellToScreen(hc.q, hc.r);
    // 仅检测高耸地标 (5 座固定地标 / rock / aviary / reptile_house) 后方约 2.8*R 区域，耗时 < 0.02ms
    for (const c of map.cells) {
      if (!SPECIAL_TERRAINS.has(c.terrain) && c.terrain !== 'rock') continue;
      if (c.key === hc.key) continue;
      const p = this.cellToScreen(c.q, c.r);
      if (hp.y < p.y && Math.abs(hp.x - p.x) < R * 1.85 && p.y - hp.y < R * 2.85) {
        return true;
      }
    }
    for (const bld of player.buildings) {
      if (bld.type !== 'aviary' && bld.type !== 'reptile_house' && bld.type !== 'aquarium_dome') continue;
      const c0 = this.engine.getMapCell(map, bld.cells[0]);
      if (!c0) continue;
      const p = this.cellToScreen(c0.q, c0.r);
      if (hp.y < p.y + R * 0.5 && Math.abs(hp.x - p.x) < R * 2.8 && p.y - hp.y < R * 3.0) {
        return true;
      }
    }
    return false;
  }

  // --------------------------------------------------------------------------
  // 主渲染管线 (双层离屏静态缓存 + 按需事件驱动渲染，悬停响应 < 1.5ms / 空闲 0 占用!)
  // --------------------------------------------------------------------------
  render() {
    const ctx = this.ctx;
    if (!this.width || !this.height) return;
    this._needsFadeFrame = false;

    const player = this._getTargetPlayer();
    const R = this.baseHexRadius * this._camZoom;
    if (!player) {
      ctx.clearRect(0, 0, this.width, this.height);
      this._drawForestWorldBackdrop(ctx, R);
      return;
    }

    const map = this.engine.getMap(player);
    const geom = this._getMapGeometry(map);
    const dpr = this._dpr || 1;
    const { terrainKey, fullKey } = this._computeCacheKeys(player, map);

    // 1. 静态地形底层缓存命中检查 (Layers 1~7: 世界底图、1910 格野外网格、园区草坪、有机湖泊、园路、鎏金国界线、古铜奖励标)
    let terrainCache = this._ensureCacheCanvas('_terrainCacheCanvas');
    let visibleWildCells = null;
    let renderCells = null;

    const ensureCellLists = () => {
      if (renderCells) return;
      const cullPadX = R * 2.2;
      const cullPadY = R * 2.4;
      visibleWildCells = [];
      for (const wc of geom.wildCells) {
        const p = this.worldToScreen(wc.ux, wc.uy);
        if (p.x < -cullPadX || p.x > this.width + cullPadX || p.y < -cullPadY || p.y > this.height + cullPadY) {
          continue;
        }
        visibleWildCells.push({ cell: wc, x: p.x, y: p.y });
      }
      renderCells = map.cells.map(c => {
        const pos = this.cellToScreen(c.q, c.r);
        return { cell: c, x: pos.x, y: pos.y };
      });
      renderCells.sort((a, b) => a.y - b.y);
    };

    if (terrainCache && this._terrainCacheKey !== terrainKey) {
      ensureCellLists();
      const tctx = terrainCache.getContext('2d');
      if (tctx) {
        tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        tctx.clearRect(0, 0, this.width, this.height);
        this._renderStaticTerrainTo(tctx, map, geom, player, renderCells, visibleWildCells, R);
        this._terrainCacheKey = terrainKey;
        this._fullStaticCacheKey = null; // 底层变更同步失效完整静态缓存
      }
    }

    // 2. 极速路径：无建筑/瞭望塔悬停且未触发高耸物体后方遮挡时，直接 1 次 drawImage 贴出完整静止世界 (< 0.4ms!)
    const hasInteractiveEntityHover = Boolean(!this.buildPreview && (this.hoveredBuildingId || this.hoveredTowerKey));
    const mayTriggerTallOcclusion = this._hasTallOcclusionInteraction(map, player, R);
    const fullCache = this._ensureCacheCanvas('_fullStaticCacheCanvas');

    if (!hasInteractiveEntityHover && !mayTriggerTallOcclusion && fullCache) {
      if (this._fullStaticCacheKey !== fullKey) {
        ensureCellLists();
        const fctx = fullCache.getContext('2d');
        if (fctx) {
          fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          fctx.clearRect(0, 0, this.width, this.height);
          if (terrainCache) {
            fctx.drawImage(terrainCache, 0, 0, this.width, this.height);
          } else {
            this._renderStaticTerrainTo(fctx, map, geom, player, renderCells, visibleWildCells, R);
          }
          this._renderDynamicEntitiesTo(fctx, map, geom, player, renderCells, visibleWildCells, R);
          this._fullStaticCacheKey = fullKey;
        }
      }
      ctx.clearRect(0, 0, this.width, this.height);
      ctx.drawImage(fullCache, 0, 0, this.width, this.height);
    } else {
      // 动态交互路径：1 次 drawImage 贴出静态地形缓存 + 仅重绘立体物体与悬停反馈 (< 1.8ms!)
      ensureCellLists();
      ctx.clearRect(0, 0, this.width, this.height);
      if (terrainCache) {
        ctx.drawImage(terrainCache, 0, 0, this.width, this.height);
      } else {
        this._renderStaticTerrainTo(ctx, map, geom, player, renderCells, visibleWildCells, R);
      }
      this._renderDynamicEntitiesTo(ctx, map, geom, player, renderCells, visibleWildCells, R);
    }

    // 3. 最顶层交互反馈层 (建造常驻蓝图/悬停预览幽灵 / 空草坪暖金双层格框 / 建筑黑曜石鎏金悬浮详情浮卡)
    if (this.buildPreview && (this.buildPreview.stagedAnchorKey || this.hoveredCellKey)) {
      this._drawIsoBuildGhost(ctx, map, geom, player, R);
    } else if (this.hoveredCellKey) {
      if (!this.hoveredBuildingId && !this.hoveredTowerKey) {
        const hc = this.engine.getMapCell(map, this.hoveredCellKey);
        if (hc) {
          this._drawEmptyHexHoverGlow(ctx, hc, R, false, map, player);
        }
      }
      if (this.hoveredBuildingId || this.hoveredTowerKey) {
        this._drawHoveredStructureTooltip(ctx, map, player, R);
      }
    }

    // 若高耸建筑智能遮挡透明度仍在渐变过渡中，仅安排下一帧 rAF，收敛后立即停止至 0 占用
    if (this._needsFadeFrame) {
      this._scheduleRender(false);
    }
  }

  // --------------------------------------------------------------------------
  // Layer 1: 7 张地图各自专属连续高清无缝大世界底面 (与园内 50 格同源一体，绝不割裂)
  // --------------------------------------------------------------------------
  _drawForestWorldBackdrop(ctx, R, biome = null) {
    const b = biome || this._getBiomeProfile();
    const isNonGrass = b.wildMode === 'volcano' || b.wildMode === 'cavern' || b.wildMode === 'black_lake'
      || b.wildMode === 'ocean' || b.wildMode === 'harbor' || b.wildMode === 'canyon' || b.wildMode === 'tech';
    const outerPat = this._getBiomePattern(b.outerTex, b.outerTexFallback, R * (b.outerTexScale || 4.2))
      || (isNonGrass ? null : this._getTransformedPattern('grass_tex', R * 4.2));

    ctx.save();
    if (outerPat) {
      ctx.fillStyle = outerPat;
      ctx.fillRect(0, 0, this.width, this.height);
    } else {
      ctx.fillStyle = b.outerFallbackColor || '#5c7f3b';
      ctx.fillRect(0, 0, this.width, this.height);
    }

    // 城外荒野/远洋/黑湖/秘境基调压暗层 (保持同源风格同时让中央领地更明朗突出)
    if (b.outerDimOverlay) {
      ctx.fillStyle = b.outerDimOverlay;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    // 画面四角电影级暗角，衬托四周悬浮 HUD 与中央园区焦点
    const vig = ctx.createRadialGradient(
      this.width * 0.5, this.height * 0.46, Math.min(this.width, this.height) * 0.34,
      this.width * 0.5, this.height * 0.46, Math.max(this.width, this.height) * 0.82
    );
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(0.62, b.vignetteMid || 'rgba(10, 24, 16, 0.12)');
    vig.addColorStop(1, b.vignetteEdge || 'rgba(6, 16, 12, 0.40)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.restore();
  }

  // --------------------------------------------------------------------------
  // Layer 2: 视口内全部外围野外/湿地/皇苑/远洋/黑湖/皮箱秘境六边形网格
  // --------------------------------------------------------------------------
  _drawWildernessHexGrid(ctx, visibleWildCells, R, biome = null) {
    const b = biome || this._getBiomeProfile();
    const isWaterWorld = b.wildMode === 'ocean' || b.wildMode === 'black_lake' || b.wildMode === 'harbor';
    const isWetland = b.wildMode === 'wetland';
    const waterPat = this._getBiomePattern(b.waterTex, b.waterTexFallback, R * 3.2)
      || this._getTransformedPattern('water_tex', R * 3.2);
    const bankPat = this._getBiomePattern(b.bankTex, b.bankTexFallback, R * 1.9)
      || this._getTransformedPattern('path_sand_tex', R * 1.9);

    const [lr, lg, lb, la] = b.wildHexLight;
    const [dr, dg, db, da] = b.wildHexDark;

    ctx.save();
    ctx.lineJoin = 'round';
    for (const rc of visibleWildCells) {
      const wc = rc.cell;
      const pts = this.getIsoHexVertices(rc.x, rc.y, 1.0);
      const triTone = ((wc.q - wc.r) % 3 + 3) % 3;

      ctx.beginPath();
      pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();

      const distDim = Math.min(0.11, Math.max(0, (wc.ringDist - 2) * 0.018));
      if (isWaterWorld && wc.ringDist <= 1 && b.wildHexNearColor) {
        // 珊瑚海湾 / 黑湖圣地：近岸 1 环柔和浅水/薄雾水光辉晕
        ctx.fillStyle = b.wildHexNearColor;
        ctx.fill();
      } else if (triTone === 0) {
        ctx.fillStyle = `rgba(${lr}, ${lg}, ${lb}, ${Math.max(0.01, la - distDim * 0.30)})`;
        ctx.fill();
      } else if (triTone === 2) {
        ctx.fillStyle = `rgba(${dr}, ${dg}, ${db}, ${da + distDim})`;
        ctx.fill();
      } else if (distDim > 0 && !isWaterWorld) {
        ctx.fillStyle = `rgba(${b.wildHexDimRgb || '12, 32, 18'}, ${distDim * 0.72})`;
        ctx.fill();
      }

      ctx.strokeStyle = b.wildHexStroke;
      ctx.lineWidth = Math.max(1.05, R * 0.025);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(pts[3].x, pts[3].y);
      ctx.lineTo(pts[4].x, pts[4].y);
      ctx.lineTo(pts[5].x, pts[5].y);
      ctx.strokeStyle = b.wildHexBevel;
      ctx.lineWidth = 0.85;
      ctx.stroke();

      // 外围水塘 / 银湖有机荷花浅沼 / 珊瑚浅海礁盘 / 黑湖青晶暗礁 / 火山熔岩裂池
      if (wc.terrain === 'pond' && (!isWaterWorld || wc.ringDist >= 1)) {
        const prx = R * (b.wildPondScale || 0.62);
        const pry = prx * ISO_Y * 0.94;
        if (b.wildMode === 'ocean' || b.wildMode === 'harbor') {
          // 珊瑚海湾 / 商业海港外围：柔和发亮浅海礁盘光晕（告别生硬圆饼！）
          const g = ctx.createRadialGradient(rc.x, rc.y, prx * 0.12, rc.x, rc.y, prx * 1.18);
          if (b.wildMode === 'harbor') {
            g.addColorStop(0, 'rgba(125, 211, 252, 0.30)');
            g.addColorStop(0.58, 'rgba(56, 189, 248, 0.14)');
            g.addColorStop(1, 'rgba(14, 165, 233, 0)');
          } else {
            g.addColorStop(0, 'rgba(94, 234, 212, 0.34)');
            g.addColorStop(0.58, 'rgba(45, 212, 191, 0.16)');
            g.addColorStop(1, 'rgba(45, 212, 191, 0)');
          }
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(rc.x, rc.y, prx * 1.18, pry * 1.18, BOARD_ROT * 0.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (b.wildMode === 'black_lake') {
          // 黑曜黑湖外围：幽冷月光青辉晕（衬托黑曜石发光青晶暗礁，无生硬灰圆盘）
          const g = ctx.createRadialGradient(rc.x, rc.y, prx * 0.1, rc.x, rc.y, prx * 1.16);
          g.addColorStop(0, 'rgba(103, 232, 249, 0.24)');
          g.addColorStop(0.55, 'rgba(56, 189, 248, 0.10)');
          g.addColorStop(1, 'rgba(14, 116, 144, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(rc.x, rc.y, prx * 1.16, pry * 1.16, BOARD_ROT * 0.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (b.wildMode === 'volcano' || b.wildMode === 'cavern') {
          // 黑曜龙渊外围：自然羽化的炽热熔岩裂池 + 暗黑冷却岩缘 + 炙热橙红辉光（告别生硬细椭圆框）
          const glow = ctx.createRadialGradient(rc.x, rc.y, prx * 0.16, rc.x, rc.y, prx * 1.44);
          glow.addColorStop(0, 'rgba(255, 142, 28, 0.48)');
          glow.addColorStop(0.54, 'rgba(220, 38, 38, 0.22)');
          glow.addColorStop(1, 'rgba(185, 28, 28, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.ellipse(rc.x, rc.y, prx * 1.44, pry * 1.44, BOARD_ROT * 0.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.beginPath();
          ctx.ellipse(rc.x, rc.y, prx * 1.02, pry * 0.96, BOARD_ROT * 0.5, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(16, 15, 20, 0.92)';
          ctx.fill();

          ctx.beginPath();
          ctx.ellipse(rc.x, rc.y + 1.0, prx * 0.80, pry * 0.76, BOARD_ROT * 0.5, 0, Math.PI * 2);
          ctx.fillStyle = waterPat || '#f97316';
          ctx.fill();
          // 柔和内部岩浆高光核
          const core = ctx.createRadialGradient(rc.x - prx * 0.12, rc.y, 1, rc.x, rc.y, prx * 0.80);
          core.addColorStop(0, 'rgba(254, 240, 138, 0.34)');
          core.addColorStop(0.65, 'rgba(249, 115, 22, 0.06)');
          core.addColorStop(1, 'rgba(127, 29, 29, 0.42)');
          ctx.fillStyle = core;
          ctx.fill();
        } else if (isWetland) {
          // 银湖湿地外围：自然柔和湿地荷塘 + 翠绿浮莲叶与粉白睡莲（独立子路径，零割线伪影！）
          const hAng = (hash2D(wc.q * 5.3, wc.r * 3.7) - 0.5) * 0.5;
          ctx.beginPath();
          ctx.ellipse(rc.x, rc.y, prx * 1.06, pry * 1.02, hAng, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(48, 92, 82, 0.38)';
          ctx.fill();

          ctx.beginPath();
          ctx.ellipse(rc.x - prx * 0.08, rc.y + 1.0, prx * 0.88, pry * 0.80, hAng, 0, Math.PI * 2);
          ctx.fillStyle = waterPat || '#5ea1aa';
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(rc.x + prx * 0.24, rc.y + 2.2, prx * 0.56, pry * 0.52, -hAng, 0, Math.PI * 2);
          ctx.fillStyle = waterPat || '#5ea1aa';
          ctx.fill();

          // 柔和月银浅水边缘高光（单椭圆外框，无内部弦线）
          ctx.beginPath();
          ctx.ellipse(rc.x - prx * 0.04, rc.y + 1.2, prx * 0.90, pry * 0.82, hAng, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(218, 248, 246, 0.34)';
          ctx.lineWidth = 1.0;
          ctx.stroke();

          // 3 片微缩翠绿莲叶与一朵粉白睡莲
          for (let li = 0; li < 3; li++) {
            const lx = rc.x + (hash2D(wc.q + li * 3.1, wc.r) - 0.5) * prx * 1.02;
            const ly = rc.y + (hash2D(wc.r + li * 2.7, wc.q) - 0.5) * pry * 0.82;
            ctx.beginPath();
            ctx.ellipse(lx, ly, R * 0.09, R * 0.058, li * 0.9, 0.3, Math.PI * 1.92);
            ctx.fillStyle = li % 2 === 0 ? 'rgba(64, 150, 100, 0.90)' : 'rgba(84, 166, 114, 0.86)';
            ctx.fill();
            if (li === 0) {
              ctx.beginPath();
              ctx.arc(lx, ly - 0.6, R * 0.036, 0, Math.PI * 2);
              ctx.fillStyle = 'rgba(255, 240, 246, 0.96)';
              ctx.fill();
            }
          }
        } else {
          // 高山林间野塘 / 皇家大理石镜池 / 皮箱秘境碧玉泉池
          ctx.beginPath();
          ctx.ellipse(rc.x, rc.y, prx * 1.12, pry * 1.12, BOARD_ROT * 0.5, 0, Math.PI * 2);
          ctx.fillStyle = bankPat || b.lakeBankFillFallback || '#9b9072';
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(rc.x, rc.y + 1.5, prx, pry, BOARD_ROT * 0.5, 0, Math.PI * 2);
          ctx.fillStyle = waterPat || b.lakeFallbackGrad[1] || '#237586';
          ctx.fill();
          ctx.strokeStyle = b.wildPondRim || 'rgba(196, 236, 240, 0.35)';
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  // --------------------------------------------------------------------------
  // Layer 3: 领地台地微抬升石阶 + 专属草甸地表 + 清晰立体刻槽六边形网格
  // --------------------------------------------------------------------------
  _drawZooTerritorySurface(ctx, map, geom, renderCells, R, biome = null) {
    const b = biome || this._getBiomeProfile(map);
    const stepH = Math.max(6, R * (b.stepRatio || 0.17));

    // 水岸/秘境领地专属柔和外缘光晕 (珊瑚海湾白沫 / 黑湖银青薄雾 / 银湖湿地水汽 / 皮箱暖琥珀魔晕)
    if (b.shoreHalo) {
      ctx.save();
      this._traceWorldLoopsPath(ctx, geom.islandLoops);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = b.shoreHalo.outerColor;
      ctx.lineWidth = Math.max(16, R * b.shoreHalo.outerWidthRatio);
      ctx.stroke();
      ctx.strokeStyle = b.shoreHalo.innerColor;
      ctx.lineWidth = Math.max(6, R * b.shoreHalo.innerWidthRatio);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.shadowColor = b.plateauShadow || 'rgba(6, 16, 8, 0.45)';
    ctx.shadowBlur = Math.max(12, R * 0.30);
    ctx.shadowOffsetX = R * 0.16;
    ctx.shadowOffsetY = stepH + R * 0.08;
    ctx.fillStyle = 'rgba(10, 20, 12, 0.36)';
    this._traceWorldLoopsPath(ctx, geom.islandLoops);
    ctx.fill();
    ctx.restore();

    const stonePat = this._getBiomePattern(b.wallTex, b.wallTexFallback, R * 2.2, 0, 0, true)
      || this._getTransformedPattern('stone_tex', R * 2.2, 0, 0, true);
    for (const rc of renderCells) {
      const pts = this.getIsoHexVertices(rc.x, rc.y, 1.0);
      for (let e = 0; e < 6; e++) {
        const [dq, dr] = EDGE_NEIGHBORS[e];
        if (geom.cellByAxial.has(`${rc.cell.q + dq},${rc.cell.r + dr}`)) continue;
        const p1 = pts[e];
        const p2 = pts[(e + 1) % 6];
        if (p1.x - p2.x <= 0.5) continue;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.lineTo(p2.x, p2.y + stepH);
        ctx.lineTo(p1.x, p1.y + stepH);
        ctx.closePath();
        ctx.fillStyle = stonePat || b.wallFallbackColor || '#8b7e66';
        ctx.fill();
        ctx.fillStyle = e === 2 ? b.wallShadeLeft : e === 1 ? b.wallShadeMid : b.wallShadeRight;
        ctx.fill();
        ctx.strokeStyle = b.wallEdgeStroke || 'rgba(24, 20, 14, 0.52)';
        ctx.lineWidth = 0.9;
        ctx.stroke();
        ctx.restore();
      }
    }

    // 2. 剪裁至领地内部：专属草甸/砂岩/玄武岩/石坪底纹 + 清晰立体刻槽六边形格子
    const isNonGrass = b.wildMode === 'volcano' || b.wildMode === 'cavern' || b.wildMode === 'black_lake'
      || b.wildMode === 'ocean' || b.wildMode === 'harbor' || b.wildMode === 'canyon' || b.wildMode === 'tech';
    const grassPat = this._getBiomePattern(b.innerGrassTex, b.innerGrassFallback, R * 4.2)
      || (isNonGrass ? null : this._getTransformedPattern('grass_tex', R * 4.2));
    ctx.save();
    this._traceWorldLoopsPath(ctx, geom.islandLoops);
    ctx.clip();

    if (grassPat) {
      ctx.fillStyle = grassPat;
      ctx.fillRect(0, 0, this.width, this.height);
    } else {
      ctx.fillStyle = b.innerGrassFallbackColor || '#799f42';
      ctx.fillRect(0, 0, this.width, this.height);
    }

    if (b.innerSunWash) {
      ctx.fillStyle = b.innerSunWash;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    for (const rc of renderCells) {
      if (rc.cell.terrain === 'water') continue;
      const pts = this.getIsoHexVertices(rc.x, rc.y, 1.0);
      const innerPts = this.getIsoHexVertices(rc.x, rc.y, 0.962);

      const triTone = ((rc.cell.q - rc.cell.r) % 3 + 3) % 3;
      ctx.beginPath();
      pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();

      if (triTone === 0) {
        ctx.fillStyle = b.innerTriLight;
        ctx.fill();
      } else if (triTone === 2) {
        ctx.fillStyle = b.innerTriDark;
        ctx.fill();
      }

      ctx.strokeStyle = b.innerHexStroke;
      ctx.lineWidth = Math.max(1.35, R * 0.032);
      ctx.lineJoin = 'round';
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(innerPts[3].x, innerPts[3].y);
      ctx.lineTo(innerPts[4].x, innerPts[4].y);
      ctx.lineTo(innerPts[5].x, innerPts[5].y);
      ctx.strokeStyle = b.innerBevelLight;
      ctx.lineWidth = Math.max(1.15, R * 0.026);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(innerPts[0].x, innerPts[0].y);
      ctx.lineTo(innerPts[1].x, innerPts[1].y);
      ctx.lineTo(innerPts[2].x, innerPts[2].y);
      ctx.strokeStyle = b.innerBevelDark;
      ctx.lineWidth = Math.max(1.1, R * 0.024);
      ctx.stroke();
    }

    const sunGrad = ctx.createLinearGradient(
      this.width * 0.14, this.height * 0.12,
      this.width * 0.86, this.height * 0.84
    );
    sunGrad.addColorStop(0, b.innerSunGrad[0]);
    sunGrad.addColorStop(0.5, b.innerSunGrad[1]);
    sunGrad.addColorStop(1, b.innerSunGrad[2]);
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.restore();
  }

  // --------------------------------------------------------------------------
  // Layer 6: 《文明 6》经典双层领地隔离边界线 (7 图专属质感 + 纽特皮箱琥珀鎏金铆钉细节)
  // --------------------------------------------------------------------------
  _drawZooTerritoryBorder(ctx, geom, R, biome = null) {
    const b = biome || this._getBiomeProfile();
    const bd = b.border;

    ctx.save();
    this._traceWorldLoopsPath(ctx, geom.islandLoops);
    ctx.clip();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = bd.innerBand;
    ctx.lineWidth = Math.max(12, R * 0.30);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    this._traceWorldLoopsPath(ctx, geom.islandLoops);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    ctx.shadowColor = bd.glowColor;
    ctx.shadowBlur = Math.max(6, R * 0.16);
    ctx.strokeStyle = bd.outerStroke;
    ctx.lineWidth = Math.max(5.6, R * 0.125);
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = bd.mainLine;
    ctx.lineWidth = Math.max(3.2, R * 0.072);
    ctx.stroke();

    ctx.strokeStyle = bd.highlightLine;
    ctx.lineWidth = Math.max(1.0, R * 0.022);
    ctx.stroke();

    // 纽特的无痕伸展皮箱专属：在领地外框折点缀以复古黄铜箱角铆钉与细腻金线针脚
    if (bd.decor === 'suitcase_rivets') {
      ctx.strokeStyle = 'rgba(255, 245, 200, 0.72)';
      ctx.lineWidth = Math.max(1.0, R * 0.024);
      ctx.setLineDash([Math.max(4, R * 0.12), Math.max(5, R * 0.15)]);
      ctx.stroke();
      ctx.setLineDash([]);

      const rivetRad = Math.max(2.0, R * 0.052);
      for (const loop of geom.islandLoops) {
        for (let i = 0; i < loop.length; i += 2) {
          const p = this.worldToScreen(loop[i].ux, loop[i].uy);
          ctx.beginPath();
          ctx.arc(p.x, p.y, rivetRad, 0, Math.PI * 2);
          ctx.fillStyle = '#3b1c08';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(p.x, p.y, rivetRad * 0.66, 0, Math.PI * 2);
          ctx.fillStyle = '#fde68a';
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  // --------------------------------------------------------------------------
  // Layer 4: 有机弯曲自然湖泊 / 银湖湿地镜湖 / 皇苑大理石池 / 珊瑚泻湖 / 月夜黑湖 / 皮箱碧玉泉
  // --------------------------------------------------------------------------
  _drawOrganicLakes(ctx, geom, R, biome = null) {
    const b = biome || this._getBiomeProfile();
    const sink = Math.max(4.5, R * 0.12);
    const driftX = Math.sin(this._wavePhase * 0.6) * (R * 0.08);
    const driftY = Math.cos(this._wavePhase * 0.45) * (R * 0.05);
    const waterPat = this._getBiomePattern(b.waterTex, b.waterTexFallback, R * 3.2, driftX, driftY)
      || this._getTransformedPattern('water_tex', R * 3.2, driftX, driftY);
    const bankPat = this._getBiomePattern(b.bankTex, b.bankTexFallback, R * 1.9)
      || this._getTransformedPattern('path_sand_tex', R * 1.9);

    for (const lake of geom.waterLakes) {
      if (!lake.smoothLoops.length) continue;

      ctx.save();
      this._traceWorldLoopsPath(ctx, lake.smoothLoops);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = b.lakeOuterStroke;
      ctx.lineWidth = Math.max(7.5, R * 0.23);
      ctx.stroke();

      ctx.strokeStyle = bankPat || b.lakeBankFallback;
      ctx.lineWidth = Math.max(4.6, R * 0.14);
      ctx.stroke();
      ctx.fillStyle = bankPat || b.lakeBankFillFallback;
      ctx.fill();
      ctx.fillStyle = b.lakeBankTint;
      ctx.fill();
      ctx.restore();

      ctx.save();
      this._traceWorldLoopsPath(ctx, lake.smoothLoops);
      ctx.clip();

      ctx.save();
      ctx.translate(0, sink);
      this._traceWorldLoopsPath(ctx, lake.smoothLoops);

      if (waterPat) {
        ctx.fillStyle = waterPat;
        ctx.fill();
      } else {
        const cScreen = this.worldToScreen(lake.centroid.ux, lake.centroid.uy);
        const rad = Math.max(R * 1.4, R * Math.sqrt(lake.cluster.length) * 1.1);
        const wg = ctx.createRadialGradient(cScreen.x - rad * 0.15, cScreen.y - rad * 0.1, rad * 0.1, cScreen.x, cScreen.y, rad);
        wg.addColorStop(0, b.lakeFallbackGrad[0]);
        wg.addColorStop(0.55, b.lakeFallbackGrad[1]);
        wg.addColorStop(1, b.lakeFallbackGrad[2]);
        ctx.fillStyle = wg;
        ctx.fill();
      }

      const cScreen = this.worldToScreen(lake.centroid.ux, lake.centroid.uy);
      const rad = Math.max(R * 1.35, R * Math.sqrt(lake.cluster.length) * 1.15);
      const depthGrad = ctx.createRadialGradient(
        cScreen.x - rad * 0.18, cScreen.y - rad * 0.12, rad * 0.08,
        cScreen.x, cScreen.y, rad * 1.05
      );
      depthGrad.addColorStop(0, b.lakeDepthGrad[0]);
      depthGrad.addColorStop(0.55, b.lakeDepthGrad[1]);
      depthGrad.addColorStop(1, b.lakeDepthGrad[2]);
      ctx.fillStyle = depthGrad;
      ctx.fill();

      ctx.strokeStyle = b.lakeRimStroke;
      ctx.lineWidth = Math.max(1.8, R * 0.055);
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = b.lakeWaveStyle === 'magma' ? 'rgba(255, 132, 24, 0.55)' : 'rgba(20, 34, 28, 0.34)';
      ctx.lineWidth = Math.max(3.2, R * 0.085);
      this._traceWorldLoopsPath(ctx, lake.smoothLoops);
      ctx.stroke();

      // 7 张地图专属水面/熔岩表层纹理点缀（杜绝所有地图千篇一律的白波纹！）
      const waveStyle = b.lakeWaveStyle || 'alpine';
      if (waveStyle === 'magma') {
        // 火山熔岩池：炽热金橙岩浆涌流与飞溅火星
        ctx.strokeStyle = b.lakeWaveStroke;
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        for (const wc of lake.cluster) {
          const p = this.cellToScreen(wc.q, wc.r);
          for (let i = -1; i <= 1; i++) {
            const wy = p.y + sink * 0.4 + i * (R * ISO_Y * 0.30);
            const shift = Math.sin(this._wavePhase + wc.col * 1.7 + i * 2.1) * (R * 0.12);
            const halfLen = R * (0.20 + (i === 0 ? 0.14 : 0));
            ctx.beginPath();
            ctx.moveTo(p.x - halfLen + shift, wy);
            ctx.quadraticCurveTo(p.x + shift, wy - 2.4, p.x + halfLen + shift, wy);
            ctx.stroke();
          }
          // 炽白熔岩亮点
          ctx.fillStyle = 'rgba(255, 248, 196, 0.75)';
          ctx.beginPath();
          ctx.arc(p.x + (hash2D(wc.col, wc.row) - 0.5) * R * 0.5, p.y + sink * 0.3, Math.max(1.8, R * 0.045), 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (waveStyle === 'lotus') {
        // 银湖湿地：柔银涟漪 + 翠绿浮莲叶 + 粉白绽放睡莲
        ctx.strokeStyle = b.lakeWaveStroke;
        ctx.lineWidth = 1.05;
        ctx.lineCap = 'round';
        for (const wc of lake.cluster) {
          const p = this.cellToScreen(wc.q, wc.r);
          for (let i = 0; i < 4; i++) {
            const ox = (hash2D(wc.col * 3.1 + i, wc.row * 2.3) - 0.5) * R * 0.92;
            const oy = (hash2D(wc.row * 4.7 + i, wc.col * 1.9) - 0.5) * R * ISO_Y * 0.72 + sink * 0.35;
            const lr = R * (0.095 + hash2D(i, wc.col + wc.row) * 0.055);
            ctx.beginPath();
            ctx.ellipse(p.x + ox, p.y + oy, lr, lr * 0.65, i * 0.8, 0.28, Math.PI * 1.92);
            ctx.fillStyle = i % 2 === 0 ? 'rgba(68, 152, 102, 0.88)' : 'rgba(92, 168, 118, 0.84)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(32, 82, 58, 0.45)';
            ctx.lineWidth = 0.7;
            ctx.stroke();
            if (i === 0 || i === 2) {
              ctx.beginPath();
              ctx.arc(p.x + ox, p.y + oy - 0.8, lr * 0.40, 0, Math.PI * 2);
              ctx.fillStyle = i === 0 ? 'rgba(255, 240, 246, 0.96)' : 'rgba(252, 186, 212, 0.94)';
              ctx.fill();
            }
          }
        }
      } else if (waveStyle === 'coral') {
        // 珊瑚泻湖：璀璨日光焦散涟漪 + 浅水珊瑚彩点
        ctx.strokeStyle = b.lakeWaveStroke;
        ctx.lineWidth = 1.15;
        for (const wc of lake.cluster) {
          const p = this.cellToScreen(wc.q, wc.r);
          ctx.beginPath();
          ctx.ellipse(p.x, p.y + sink * 0.35, R * 0.34, R * ISO_Y * 0.24, 0.25, 0, Math.PI * 2);
          ctx.stroke();
          // 水下微光星辉
          ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
          ctx.beginPath();
          ctx.arc(p.x - R * 0.16, p.y + sink * 0.25, Math.max(1.5, R * 0.036), 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (waveStyle === 'royal') {
        // 皇家镜池：雅致暖金水光星芒（保留大理石池底纹路清晰可见）
        ctx.strokeStyle = b.lakeWaveStroke;
        ctx.lineWidth = 1.1;
        for (const wc of lake.cluster) {
          const p = this.cellToScreen(wc.q, wc.r);
          const sx = p.x + (hash2D(wc.col, wc.row) - 0.5) * R * 0.45;
          const sy = p.y + sink * 0.35 + (hash2D(wc.row, wc.col) - 0.5) * R * 0.22;
          const sr = Math.max(3.2, R * 0.09);
          ctx.beginPath();
          ctx.moveTo(sx - sr, sy);
          ctx.lineTo(sx + sr, sy);
          ctx.moveTo(sx, sy - sr * 0.7);
          ctx.lineTo(sx, sy + sr * 0.7);
          ctx.stroke();
        }
      } else if (waveStyle === 'moonlit' || waveStyle === 'enchanted') {
        // 黑湖月光 / 纽特翡翠泉：柔和荧光波圈与悬浮魔光点
        ctx.strokeStyle = b.lakeWaveStroke;
        ctx.lineWidth = 1.1;
        for (const wc of lake.cluster) {
          const p = this.cellToScreen(wc.q, wc.r);
          ctx.beginPath();
          ctx.ellipse(p.x, p.y + sink * 0.4, R * 0.30, R * ISO_Y * 0.20, 0, 0.2, Math.PI * 1.4);
          ctx.stroke();
          ctx.fillStyle = waveStyle === 'enchanted' ? 'rgba(254, 240, 168, 0.78)' : 'rgba(186, 246, 255, 0.72)';
          ctx.beginPath();
          ctx.arc(p.x + R * 0.18, p.y + sink * 0.25, Math.max(1.5, R * 0.038), 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // 地图 A 阿尔卑斯清湖：明快清澈溪水波纹
        ctx.strokeStyle = b.lakeWaveStroke;
        ctx.lineWidth = 1.15;
        ctx.lineCap = 'round';
        for (const wc of lake.cluster) {
          const p = this.cellToScreen(wc.q, wc.r);
          for (let i = -1; i <= 1; i++) {
            const wy = p.y + sink * 0.45 + i * (R * ISO_Y * 0.28);
            const shift = Math.sin(this._wavePhase + wc.col * 1.4 + wc.row * 0.9 + i * 1.7) * (R * 0.10);
            const halfLen = R * (0.24 + (i === 0 ? 0.12 : 0));
            ctx.beginPath();
            ctx.moveTo(p.x - halfLen + shift, wy);
            ctx.quadraticCurveTo(p.x + shift, wy - 1.6, p.x + halfLen + shift, wy);
            ctx.stroke();
          }
        }
      }

      ctx.restore();
    }
  }

  // --------------------------------------------------------------------------
  // Layer 5: 蜿蜒鹅卵石园路 / 银湖湿石步道 / 皇家大理石园道 / 珊瑚木栈道 / 古堡石板路 / 秘境暖砂岩步道
  // --------------------------------------------------------------------------
  _drawWindingCobblePaths(ctx, map, player, R, biome = null) {
    const b = biome || this._getBiomeProfile(map);
    const stonePat = this._getBiomePattern(b.pathTex, b.pathTexFallback, R * 1.65)
      || this._getTransformedPattern('path_sand_tex', R * 1.65)
      || this._getTransformedPattern('stone_tex', R * 2.1);
    const hubs = [];

    const landmarkCells = map.cells.filter(c => SPECIAL_TERRAINS.has(c.terrain));
    for (const lc of landmarkCells) {
      const p = this.cellToScreen(lc.q, lc.r);
      hubs.push({ x: p.x, y: p.y + R * ISO_Y * 0.35, cell: lc, kind: lc.terrain });
    }

    const entryCell = map.cells.find(c => c.col === 4 && c.row === 5 && c.terrain === 'grass')
      || map.cells.find(c => c.col === 4 && c.row === 4 && c.terrain === 'grass');

    for (const bld of player.buildings) {
      const cellObjs = bld.cells.map(k => this.engine.getMapCell(map, k)).filter(Boolean);
      if (!cellObjs.length) continue;
      let cx = 0;
      let cy = 0;
      for (const c of cellObjs) {
        const p = this.cellToScreen(c.q, c.r);
        cx += p.x;
        cy += p.y;
      }
      hubs.push({
        x: cx / cellObjs.length,
        y: cy / cellObjs.length,
        cell: cellObjs[0],
        kind: bld.type
      });
    }

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const lc of landmarkCells) {
      const tp = this.cellToScreen(lc.q, lc.r);
      ctx.beginPath();
      ctx.ellipse(tp.x, tp.y + R * ISO_Y * 0.08, R * 0.94, R * ISO_Y * 0.94, BOARD_ROT, 0, Math.PI * 2);
      ctx.strokeStyle = b.pathShadowStroke;
      ctx.lineWidth = Math.max(7, R * 0.18);
      ctx.stroke();
      ctx.strokeStyle = stonePat || b.pathFallbackColor;
      ctx.lineWidth = Math.max(4.5, R * 0.12);
      ctx.stroke();
      ctx.strokeStyle = b.pathHighlightStroke;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    const segments = [];
    for (let i = 0; i < hubs.length; i++) {
      for (let j = i + 1; j < hubs.length; j++) {
        const a = hubs[i];
        const bHub = hubs[j];
        const dq = a.cell.q - bHub.cell.q;
        const dr = a.cell.r - bHub.cell.r;
        const hexDist = (Math.abs(dq) + Math.abs(dq + dr) + Math.abs(dr)) / 2;
        if (hexDist <= 3.1) {
          segments.push([a, bHub, i * 17 + j * 31]);
        }
      }
    }

    if (entryCell && hubs.length > 0) {
      const ep = this.cellToScreen(entryCell.q, entryCell.r);
      let nearest = null;
      let bestD = Infinity;
      for (const h of hubs) {
        const d = Math.hypot(h.x - ep.x, h.y - ep.y);
        if (d < bestD) {
          bestD = d;
          nearest = h;
        }
      }
      if (nearest && bestD < R * 5.8) {
        segments.push([nearest, { x: ep.x, y: ep.y + R * ISO_Y * 0.55 }, 99]);
      }
    }

    for (const [a, bHub, seed] of segments) {
      const mx = (a.x + bHub.x) * 0.5;
      const my = (a.y + bHub.y) * 0.5;
      const dx = bHub.x - a.x;
      const dy = bHub.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const bend = (hash2D(seed, 5) - 0.5) * Math.min(R * 0.55, len * 0.25);
      const ctrlX = mx - (dy / len) * bend;
      const ctrlY = my + (dx / len) * bend;

      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(ctrlX, ctrlY, bHub.x, bHub.y);

      ctx.strokeStyle = b.pathShadowStroke;
      ctx.lineWidth = Math.max(7, R * 0.19);
      ctx.stroke();

      ctx.strokeStyle = stonePat || b.pathFallbackColor;
      ctx.lineWidth = Math.max(4.4, R * 0.125);
      ctx.stroke();

      ctx.strokeStyle = b.pathHighlightStroke;
      ctx.lineWidth = Math.max(1.5, R * 0.045);
      ctx.setLineDash([Math.max(2, R * 0.06), Math.max(3, R * 0.08)]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  }

  // --------------------------------------------------------------------------
  // Layer 6: 低调古铜/黑曜紫金石刻奖励标 & 建造II/施法II 限建区 & 地理/蓝图分区色块
  // --------------------------------------------------------------------------
  _drawTerrainPlaquesAndRestrictions(ctx, player, renderCells, R) {
    const buildUpgraded = this.engine.isActionUpgraded(player, 'build');
    const isWiz = Boolean(this.engine.state && this.engine.state.themeId === 'wizarding');
    const bonusDict = isWiz ? WIZ_BONUS_META : BONUS_META;

    for (const rc of renderCells) {
      const cell = rc.cell;
      if (cell.terrain !== 'grass') continue;

      // Map 9 (五大洲/五大学院) & Map 13 (三规划区/活点地图) 柔和色块底纹
      if (cell.zone && MAP_ZONE_STYLES[cell.zone]) {
        const zs = MAP_ZONE_STYLES[cell.zone];
        const pts = this.getIsoHexVertices(rc.x, rc.y, 0.94);
        ctx.save();
        ctx.beginPath();
        pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.closePath();
        ctx.fillStyle = zs.fill;
        ctx.fill();
        ctx.strokeStyle = zs.stroke;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();
      }

      if (player.occupiedHexKeys.has(cell.key)) continue;

      const hasBuild2 = Boolean(cell.reqBuild2 && !buildUpgraded);
      const bm = cell.bonus && bonusDict[cell.bonus] ? bonusDict[cell.bonus] : null;

      if (hasBuild2) {
        this._strokeIsoHex(ctx, rc.x, rc.y, 0.87, isWiz ? 'rgba(192, 132, 252, 0.68)' : 'rgba(178, 68, 62, 0.62)', 1.5, [4, 3]);
      }

      let plaqueCy = rc.y;
      let plaqueRy = 0;
      if (bm) {
        const rx = R * (hasBuild2 ? 0.46 : 0.50);
        const ry = rx * ISO_Y * (hasBuild2 ? 1.04 : 1.14);
        plaqueCy = rc.y + (hasBuild2 ? R * ISO_Y * 0.24 : 0);
        plaqueRy = ry;

        ctx.save();
        ctx.fillStyle = isWiz ? 'rgba(8, 4, 18, 0.54)' : 'rgba(14, 20, 10, 0.40)';
        ctx.beginPath();
        ctx.ellipse(rc.x + 1.4, plaqueCy + 2.4, rx + 1.4, ry + 1.4, BOARD_ROT * 0.35, 0, Math.PI * 2);
        ctx.fill();

        const bg = ctx.createLinearGradient(rc.x - rx, plaqueCy - ry, rc.x + rx, plaqueCy + ry);
        if (isWiz) {
          bg.addColorStop(0, '#2e2046');
          bg.addColorStop(0.5, '#1d1430');
          bg.addColorStop(1, '#120c20');
        } else {
          bg.addColorStop(0, '#3d3629');
          bg.addColorStop(0.5, '#28241c');
          bg.addColorStop(1, '#1c1813');
        }
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.ellipse(rc.x, plaqueCy, rx, ry, BOARD_ROT * 0.35, 0, Math.PI * 2);
        ctx.fill();

        const rim = ctx.createLinearGradient(rc.x - rx, plaqueCy - ry, rc.x + rx, plaqueCy + ry);
        if (isWiz) {
          rim.addColorStop(0, '#fde68a');
          rim.addColorStop(0.55, '#c084fc');
          rim.addColorStop(1, '#6d28d9');
        } else {
          rim.addColorStop(0, '#dfc588');
          rim.addColorStop(0.55, '#a1864d');
          rim.addColorStop(1, '#614f2c');
        }
        ctx.strokeStyle = rim;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(rc.x, plaqueCy, rx * 0.84, ry * 0.84, BOARD_ROT * 0.35, 0, Math.PI * 2);
        ctx.strokeStyle = isWiz ? 'rgba(233, 213, 255, 0.28)' : 'rgba(220, 194, 134, 0.24)';
        ctx.lineWidth = 0.7;
        ctx.stroke();

        const fontSize = Math.max(8.5, Math.round(R * 0.18));
        ctx.font = `700 ${fontSize}px "Noto Sans SC", serif`;
        const iconImg = this._svgIcons[bm.icon];
        const iconSz = iconImg ? Math.max(8.5, Math.round(R * 0.19)) : 0;
        const gap = iconImg ? 2 : 0;
        const textW = ctx.measureText(bm.label).width;
        const totalW = iconSz + gap + textW;
        const startX = rc.x - totalW * 0.5;

        if (iconImg) {
          ctx.drawImage(iconImg, startX, plaqueCy - iconSz * 0.52, iconSz, iconSz);
        }
        ctx.fillStyle = bm.accent;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(bm.label, startX + iconSz + gap, plaqueCy + 0.5);
        ctx.restore();
      } else if (cell.zone && MAP_ZONE_STYLES[cell.zone] && !hasBuild2) {
        // 无奖分区格：低调小字标示所属大洲/学院/规划区
        const zs = MAP_ZONE_STYLES[cell.zone];
        ctx.save();
        ctx.font = `700 ${Math.max(8, Math.round(R * 0.155))}px "Noto Sans SC", sans-serif`;
        ctx.fillStyle = zs.stroke;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isWiz ? zs.wizLabel : zs.label, rc.x, rc.y);
        ctx.restore();
      }

      if (hasBuild2) {
        ctx.save();
        const tagW = Math.max(34, R * 0.70);
        const tagH = 12.5;
        const ty = bm ? plaqueCy - plaqueRy - tagH * 0.5 - 3 : rc.y;
        ctx.fillStyle = isWiz ? 'rgba(46, 18, 66, 0.90)' : 'rgba(54, 22, 22, 0.88)';
        this._roundRect(ctx, rc.x - tagW * 0.5, ty - tagH * 0.5, tagW, tagH, 4);
        ctx.fill();
        ctx.strokeStyle = isWiz ? 'rgba(216, 180, 254, 0.82)' : 'rgba(210, 140, 108, 0.72)';
        ctx.lineWidth = 0.9;
        ctx.stroke();
        ctx.fillStyle = isWiz ? '#f5d0fe' : '#f2d4c2';
        ctx.font = `700 ${Math.max(8.5, Math.round(R * 0.165))}px "Noto Sans SC", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isWiz ? '施法II' : '建造II', rc.x, ty + 0.5);
        ctx.restore();
      }
    }
  }

  // --------------------------------------------------------------------------
  // Layer 7: 纯净生态地表 + 统一单层 3D 原木立柱双横梁围栏 (后侧)
  // --------------------------------------------------------------------------
  _resolveBiomeType(bld) {
    if (!bld.occupants || bld.occupants.length === 0) return 'empty';
    const ani = bld.occupants[0];
    if (!ani) return 'empty';

    if (ani.id === 'ani_412' || ani.id === 'ani_444') return 'polar';
    if ((ani.water || 0) >= 2 || ani.id === 'ani_443' || ani.id === 'ani_454' || ani.id === 'ani_428') {
      return 'wetland';
    }
    if (ani.continent === 'asia' && (ani.id === 'ani_411' || ani.id === 'ani_415' || ani.id === 'ani_435' || ani.id === 'ani_401')) {
      return 'bamboo';
    }
    if (ani.continent === 'australia') return 'outback';
    if (
      ani.id === 'ani_403' ||
      ani.id === 'ani_441' ||
      ani.id === 'ani_442' ||
      ani.id === 'ani_426' ||
      ani.id === 'ani_413' ||
      ani.id === 'ani_405' ||
      (ani.continent === 'europe' && (ani.rock || 0) > 0)
    ) {
      return 'alpine';
    }
    if (
      (ani.continent === 'americas' && ani.id !== 'ani_424')
      || ani.category === 'primate'
      || ani.category === 'reptile'
    ) {
      return 'rainforest';
    }
    return 'savanna';
  }

  _drawBuildingGroundAndBackFence(ctx, map, geom, player, bld, R, biome = null) {
    const b = biome || this._getBiomeProfile(map);
    const cellSet = new Set(bld.cells);
    const cellObjs = bld.cells.map(k => this.engine.getMapCell(map, k)).filter(Boolean);
    if (!cellObjs.length) return;

    const loops = this._traceCellGroupBoundary(cellObjs, cellSet, geom.cellByAxial);
    const isSelectable = this.selectableEnclosureIds.has(bld.id);
    const isSelected = this.selectedEnclosureId === bld.id;
    const isHovered = !this.buildPreview && this.hoveredBuildingId === bld.id;

    // 计算围栏中心
    let cx = 0;
    let cy = 0;
    for (const c of cellObjs) {
      const p = this.cellToScreen(c.q, c.r);
      cx += p.x;
      cy += p.y;
    }
    cx /= cellObjs.length;
    cy /= cellObjs.length;

    // 1. 无缝融合多连建筑内部风格化生态地表 (彻底无双层围栏框、无内部格缝！)
    ctx.save();
    this._traceWorldLoopsPath(ctx, loops);
    ctx.clip();

    const isVolcanic = b.wildMode === 'volcano' || b.wildMode === 'cavern';
    const isNonGrassBiome = isVolcanic
      || b.wildMode === 'black_lake'
      || b.wildMode === 'ocean'
      || b.wildMode === 'harbor'
      || b.wildMode === 'canyon'
      || b.wildMode === 'tech';
    const stonePat = this._getBiomePattern(b.wallTex, b.wallTexFallback, R * 2.4)
      || this._getTransformedPattern('stone_tex', R * 2.4);
    const sandPat = this._getBiomePattern(b.pathTex, b.pathTexFallback, R * 2.1)
      || this._getTransformedPattern('path_sand_tex', R * 2.1);
    const grassPat = this._getBiomePattern(b.innerGrassTex, b.innerGrassFallback, R * 3.8)
      || (isNonGrassBiome ? (stonePat || sandPat) : this._getTransformedPattern('grass_tex', R * 3.8));

    if (bld.type === 'kiosk' || bld.type === 'pavilion') {
      if (sandPat || stonePat) {
        ctx.fillStyle = sandPat || stonePat;
        ctx.fillRect(0, 0, this.width, this.height);
      }
      ctx.fillStyle = isVolcanic
        ? 'rgba(42, 34, 38, 0.34)'
        : b.wildMode === 'black_lake'
          ? 'rgba(26, 36, 52, 0.32)'
          : 'rgba(186, 174, 146, 0.24)';
      ctx.fillRect(0, 0, this.width, this.height);
    } else if (bld.type === 'aquarium_small' || bld.type === 'aquarium_dome') {
      const waterPat = this._getBiomePattern(b.waterTex, b.waterTexFallback, R * 3.0)
        || this._getTransformedPattern('water_tex', R * 3.0);
      if (waterPat) {
        ctx.fillStyle = waterPat;
        ctx.fillRect(0, 0, this.width, this.height);
      }
      ctx.fillStyle = isVolcanic ? 'rgba(234, 88, 12, 0.24)' : 'rgba(14, 165, 233, 0.28)';
      ctx.fillRect(0, 0, this.width, this.height);
    } else if (bld.type === 'aviary' || bld.type === 'reptile_house') {
      const aviaryBase = isVolcanic ? (grassPat || stonePat) : (grassPat || sandPat || stonePat);
      if (aviaryBase) {
        ctx.fillStyle = aviaryBase;
        ctx.fillRect(0, 0, this.width, this.height);
      }
      ctx.fillStyle = isVolcanic
        ? 'rgba(38, 22, 18, 0.28)'
        : b.wildMode === 'black_lake'
          ? 'rgba(18, 28, 42, 0.28)'
          : (b.wildMode === 'ocean' || b.wildMode === 'harbor')
            ? 'rgba(224, 246, 248, 0.16)'
            : b.wildMode === 'canyon'
              ? 'rgba(196, 126, 66, 0.22)'
              : b.wildMode === 'tech'
                ? 'rgba(46, 86, 118, 0.18)'
                : 'rgba(72, 112, 48, 0.20)';
      ctx.fillRect(0, 0, this.width, this.height);
    } else {
      const encBiome = bld.type === 'petting_zoo' ? 'empty' : this._resolveBiomeType(bld);
      let pal = BIOME_GROUND_PALETTE[encBiome] || BIOME_GROUND_PALETTE.empty;
      let basePat = null;

      if (isVolcanic) {
        // 火山 / 溶洞群系：全围栏严禁使用绿色 grass_tex 或绿色洗色，统一使用玄武岩/矿物/熔岩/冷岩底纹
        const volcanicPalMap = {
          empty:      { wash: 'rgba(34, 28, 36, 0.42)', core: 'rgba(92, 62, 46, 0.34)', edge: 'rgba(10, 8, 14, 0.58)' },
          polar:      { wash: 'rgba(142, 174, 202, 0.36)', core: 'rgba(196, 220, 240, 0.40)', edge: 'rgba(24, 34, 48, 0.56)' },
          wetland:    { wash: 'rgba(154, 68, 28, 0.32)', core: 'rgba(226, 118, 46, 0.30)', edge: 'rgba(24, 12, 10, 0.58)' },
          savanna:    { wash: 'rgba(156, 82, 38, 0.36)', core: 'rgba(214, 122, 58, 0.34)', edge: 'rgba(28, 14, 10, 0.56)' },
          outback:    { wash: 'rgba(164, 72, 34, 0.38)', core: 'rgba(224, 112, 54, 0.36)', edge: 'rgba(32, 14, 10, 0.56)' },
          alpine:     { wash: 'rgba(66, 60, 68, 0.38)', core: 'rgba(116, 104, 112, 0.34)', edge: 'rgba(14, 12, 18, 0.58)' },
          bamboo:     { wash: 'rgba(78, 60, 48, 0.38)', core: 'rgba(136, 98, 66, 0.34)', edge: 'rgba(16, 12, 14, 0.58)' },
          rainforest: { wash: 'rgba(68, 48, 44, 0.40)', core: 'rgba(124, 84, 58, 0.34)', edge: 'rgba(16, 10, 14, 0.58)' }
        };
        pal = volcanicPalMap[encBiome] || volcanicPalMap.empty;
        basePat = (encBiome === 'empty' || encBiome === 'alpine' || encBiome === 'polar')
          ? (stonePat || grassPat)
          : (grassPat || stonePat);
      } else if (b.wildMode === 'black_lake') {
        const blackLakePalMap = {
          empty:      { wash: 'rgba(24, 32, 46, 0.44)', core: 'rgba(72, 102, 128, 0.32)', edge: 'rgba(8, 14, 24, 0.58)' },
          polar:      { wash: 'rgba(148, 198, 224, 0.40)', core: 'rgba(208, 238, 252, 0.44)', edge: 'rgba(16, 36, 54, 0.54)' },
          wetland:    { wash: 'rgba(28, 86, 112, 0.36)', core: 'rgba(68, 152, 178, 0.32)', edge: 'rgba(10, 26, 40, 0.56)' },
          savanna:    { wash: 'rgba(118, 98, 68, 0.34)', core: 'rgba(176, 146, 98, 0.32)', edge: 'rgba(18, 22, 32, 0.54)' },
          outback:    { wash: 'rgba(134, 78, 52, 0.36)', core: 'rgba(186, 114, 76, 0.32)', edge: 'rgba(20, 18, 28, 0.54)' }
        };
        pal = blackLakePalMap[encBiome] || { wash: 'rgba(34, 56, 76, 0.38)', core: 'rgba(84, 124, 148, 0.32)', edge: 'rgba(10, 18, 30, 0.56)' };
        basePat = (encBiome === 'empty' || encBiome === 'polar') ? (stonePat || grassPat) : (grassPat || stonePat);
      } else if (b.wildMode === 'ocean' || b.wildMode === 'harbor') {
        const coastalPalMap = {
          empty:      { wash: 'rgba(226, 214, 184, 0.32)', core: 'rgba(248, 240, 216, 0.40)', edge: 'rgba(14, 96, 124, 0.32)' },
          wetland:    { wash: 'rgba(56, 156, 168, 0.28)', core: 'rgba(124, 214, 222, 0.32)', edge: 'rgba(14, 102, 126, 0.34)' },
          polar:      { wash: 'rgba(196, 230, 246, 0.46)', core: 'rgba(234, 248, 255, 0.52)', edge: 'rgba(36, 96, 128, 0.34)' },
          savanna:    { wash: 'rgba(218, 184, 116, 0.34)', core: 'rgba(242, 214, 152, 0.38)', edge: 'rgba(92, 84, 52, 0.32)' },
          outback:    { wash: 'rgba(206, 134, 86, 0.36)', core: 'rgba(232, 168, 118, 0.36)', edge: 'rgba(96, 62, 42, 0.34)' }
        };
        pal = coastalPalMap[encBiome] || { wash: 'rgba(192, 198, 174, 0.26)', core: 'rgba(226, 232, 206, 0.32)', edge: 'rgba(24, 92, 112, 0.32)' };
        basePat = (encBiome === 'empty' || encBiome === 'outback') ? (grassPat || sandPat) : (grassPat || stonePat || sandPat);
      } else if (b.wildMode === 'canyon') {
        const canyonPalMap = {
          empty:      { wash: 'rgba(204, 138, 76, 0.34)', core: 'rgba(236, 182, 116, 0.38)', edge: 'rgba(92, 44, 18, 0.38)' },
          polar:      { wash: 'rgba(192, 214, 228, 0.44)', core: 'rgba(230, 242, 250, 0.48)', edge: 'rgba(72, 92, 108, 0.36)' },
          wetland:    { wash: 'rgba(78, 138, 128, 0.30)', core: 'rgba(128, 184, 168, 0.30)', edge: 'rgba(54, 66, 48, 0.38)' },
          outback:    { wash: 'rgba(198, 106, 56, 0.40)', core: 'rgba(228, 140, 82, 0.40)', edge: 'rgba(104, 46, 20, 0.40)' },
          savanna:    { wash: 'rgba(218, 162, 74, 0.36)', core: 'rgba(242, 196, 108, 0.38)', edge: 'rgba(106, 62, 22, 0.36)' }
        };
        pal = canyonPalMap[encBiome] || { wash: 'rgba(176, 126, 68, 0.32)', core: 'rgba(214, 164, 98, 0.34)', edge: 'rgba(84, 46, 20, 0.38)' };
        basePat = (encBiome === 'polar') ? (stonePat || grassPat) : (grassPat || sandPat);
      } else if (b.wildMode === 'tech') {
        const techPalMap = {
          empty:      { wash: 'rgba(62, 78, 96, 0.34)', core: 'rgba(116, 146, 174, 0.32)', edge: 'rgba(14, 24, 38, 0.48)' },
          polar:      { wash: 'rgba(182, 218, 240, 0.46)', core: 'rgba(226, 244, 255, 0.50)', edge: 'rgba(34, 68, 96, 0.42)' },
          wetland:    { wash: 'rgba(42, 128, 152, 0.32)', core: 'rgba(92, 182, 204, 0.32)', edge: 'rgba(16, 46, 66, 0.44)' },
          savanna:    { wash: 'rgba(166, 142, 92, 0.30)', core: 'rgba(208, 182, 124, 0.32)', edge: 'rgba(34, 42, 52, 0.44)' },
          outback:    { wash: 'rgba(168, 108, 72, 0.32)', core: 'rgba(206, 144, 102, 0.32)', edge: 'rgba(38, 34, 44, 0.44)' }
        };
        pal = techPalMap[encBiome] || { wash: 'rgba(74, 106, 118, 0.30)', core: 'rgba(126, 162, 172, 0.30)', edge: 'rgba(18, 32, 48, 0.46)' };
        basePat = (encBiome === 'empty' || encBiome === 'polar') ? (grassPat || stonePat) : (grassPat || sandPat || stonePat);
      } else {
        basePat = pal.baseTex === 'path_sand_tex'
          ? (sandPat || grassPat)
          : pal.baseTex === 'stone_tex'
            ? (stonePat || grassPat)
            : grassPat;
      }

      if (basePat) {
        ctx.fillStyle = basePat;
        ctx.fillRect(0, 0, this.width, this.height);
      }
      ctx.fillStyle = pal.wash;
      ctx.fillRect(0, 0, this.width, this.height);

      // 围栏中心暖阳开阔地表焦点 (让围栏里的真动物主体更加醒目通透)
      const rad = R * (0.95 + Math.sqrt(cellObjs.length) * 0.56);
      const coreG = ctx.createRadialGradient(cx - rad * 0.1, cy - rad * 0.1, rad * 0.1, cx, cy, rad);
      coreG.addColorStop(0, pal.core);
      coreG.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = coreG;
      ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);

      const firstAni = bld.occupants && bld.occupants[0];
      // 空围栏轻量点缀 (火山/溶洞用玄武岩石槽与矿岩，草地用干草卷与木水槽)
      if (bld.type.startsWith('enc_') && !firstAni) {
        this._drawEmptyPaddockAccents(ctx, cx, cy, R, cellObjs.length, b);
      }

      // 水域需求 / 湿地 / 极地围栏内部：一汪柔和自然的微缩生态饮水潭 (火山/溶洞改用地热熔岩池底纹)
      if (firstAni && ((firstAni.water || 0) > 0 || encBiome === 'wetland' || encBiome === 'polar')) {
        this._drawEnclosureMiniPond(ctx, cx + R * 0.36, cy + R * ISO_Y * 0.18, R * (0.34 + Math.min(0.18, cellObjs.length * 0.04)), encBiome === 'polar', b);
      }

      // 岩石需求 / 高山 / 草原围栏内部：几块柔和暖阳苔石/玄武岩块
      if (firstAni && ((firstAni.rock || 0) > 0 || encBiome === 'alpine' || encBiome === 'savanna' || encBiome === 'outback')) {
        this._drawEnclosureRocks(ctx, cx - R * 0.42, cy - R * ISO_Y * 0.22, R * 0.22, encBiome === 'outback' || b.wildMode === 'canyon', b);
      }

      // 围栏内壁柔和 AO 阴影
      this._traceWorldLoopsPath(ctx, loops);
      ctx.strokeStyle = pal.edge;
      ctx.lineWidth = Math.max(6, R * 0.16);
      ctx.stroke();
    }

    // 入驻选择高亮光晕 / 鼠标悬停整座建筑暖金内部提亮
    if (isSelected || isSelectable) {
      this._traceWorldLoopsPath(ctx, loops);
      ctx.fillStyle = isSelected ? 'rgba(245, 208, 96, 0.28)' : 'rgba(74, 222, 128, 0.22)';
      ctx.fill();
      ctx.strokeStyle = isSelected ? 'rgba(253, 224, 71, 0.92)' : 'rgba(134, 239, 172, 0.88)';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (isHovered) {
      this._traceWorldLoopsPath(ctx, loops);
      ctx.fillStyle = 'rgba(253, 224, 71, 0.17)';
      ctx.fill();
    }

    ctx.restore();

    // 鼠标悬停整座建筑/多连围栏时，在轮廓外围绘制醒目暖金色外发光边界
    if (isHovered) {
      ctx.save();
      this._traceWorldLoopsPath(ctx, loops);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.shadowColor = 'rgba(253, 224, 71, 0.92)';
      ctx.shadowBlur = Math.max(12, R * 0.30);
      ctx.strokeStyle = 'rgba(245, 196, 66, 0.92)';
      ctx.lineWidth = Math.max(3.4, R * 0.075);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = Math.max(1.6, R * 0.036);
      ctx.stroke();
      ctx.restore();
    }

    // 2. 全部标准围栏 (enc_1 ~ enc_5) 与爱宠园统一绘制【单层后侧 3D 围栏】
    if (bld.type.startsWith('enc_') || bld.type === 'petting_zoo') {
      this._draw3DWoodFencePass(ctx, map, bld, cellObjs, cellSet, false, R, b);
    }
  }

  _drawEmptyPaddockAccents(ctx, cx, cy, R, size, biome = null) {
    const b = biome || this._getBiomeProfile();
    const isVolcanic = b.wildMode === 'volcano' || b.wildMode === 'cavern';
    const isStonePlaza = b.wildMode === 'black_lake' || b.wildMode === 'tech';
    ctx.save();
    if (isVolcanic || isStonePlaza) {
      // 火山 / 溶洞 / 黑湖 / 智械方舟：玄武岩/石雕矿岩与雕石饮水槽（杜绝违和黄色干草卷！）
      const hx = cx - R * (size >= 3 ? 0.30 : 0.18);
      const hy = cy - R * ISO_Y * 0.14;
      const hr = Math.max(5.5, R * 0.13);
      ctx.fillStyle = 'rgba(4, 6, 10, 0.42)';
      ctx.beginPath();
      ctx.ellipse(hx + hr * 0.5, hy + hr * 0.25, hr * 1.05, hr * 0.62, 0.15, 0, Math.PI * 2);
      ctx.fill();

      const rg = ctx.createLinearGradient(hx - hr, hy - hr, hx + hr, hy + hr * 0.5);
      if (isVolcanic) {
        rg.addColorStop(0, '#5a535e');
        rg.addColorStop(0.55, '#33303a');
        rg.addColorStop(1, '#18161e');
      } else {
        rg.addColorStop(0, '#8596a8');
        rg.addColorStop(0.55, '#526172');
        rg.addColorStop(1, '#2b3542');
      }
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.ellipse(hx, hy, hr, hr * 0.66, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isVolcanic ? 'rgba(251, 146, 60, 0.42)' : 'rgba(186, 230, 253, 0.36)';
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // 玄武岩/石雕饮水槽
      const tx = cx + R * (size >= 3 ? 0.26 : 0.16);
      const ty = cy + R * ISO_Y * 0.12;
      const tw = Math.max(10, R * 0.26);
      const th = Math.max(5, R * 0.11);
      ctx.fillStyle = 'rgba(4, 6, 10, 0.40)';
      ctx.fillRect(tx - tw * 0.5 + 3, ty - th * 0.5 + 2.5, tw, th);
      ctx.fillStyle = isVolcanic ? '#2e2b34' : '#475569';
      ctx.fillRect(tx - tw * 0.5, ty - th * 0.5, tw, th);
      ctx.fillStyle = isVolcanic ? '#ea580c' : '#38bdf8';
      ctx.fillRect(tx - tw * 0.4, ty - th * 0.3, tw * 0.8, th * 0.52);
      ctx.restore();
      return;
    }

    // 1. 精致小干草垛 (带右下斜影)
    const hx = cx - R * (size >= 3 ? 0.32 : 0.18);
    const hy = cy - R * ISO_Y * 0.14;
    const hr = Math.max(5.5, R * 0.13);
    ctx.fillStyle = 'rgba(16, 26, 12, 0.28)';
    ctx.beginPath();
    ctx.ellipse(hx + hr * 0.55, hy + hr * 0.28, hr * 1.05, hr * 0.62, 0.15, 0, Math.PI * 2);
    ctx.fill();

    const hg = ctx.createLinearGradient(hx - hr, hy - hr, hx + hr, hy + hr * 0.5);
    hg.addColorStop(0, '#ebd07e');
    hg.addColorStop(0.6, '#cfa44c');
    hg.addColorStop(1, '#9e762c');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.ellipse(hx, hy, hr, hr * 0.65, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(114, 82, 28, 0.55)';
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // 2. 小木饮水槽
    const tx = cx + R * (size >= 3 ? 0.26 : 0.16);
    const ty = cy + R * ISO_Y * 0.12;
    const tw = Math.max(10, R * 0.26);
    const th = Math.max(5, R * 0.11);
    ctx.fillStyle = 'rgba(16, 26, 12, 0.26)';
    ctx.fillRect(tx - tw * 0.5 + 3, ty - th * 0.5 + 2.5, tw, th);
    ctx.fillStyle = '#6f4824';
    ctx.fillRect(tx - tw * 0.5, ty - th * 0.5, tw, th);
    ctx.fillStyle = '#4fa7b8';
    ctx.fillRect(tx - tw * 0.4, ty - th * 0.3, tw * 0.8, th * 0.52);
    ctx.restore();
  }

  _drawEnclosureMiniPond(ctx, cx, cy, rad, isPolar = false, biome = null) {
    const b = biome || this._getBiomeProfile();
    const isVolcanic = b.wildMode === 'volcano' || b.wildMode === 'cavern';
    const waterPat = this._getBiomePattern(b.waterTex, b.waterTexFallback, rad * 4.5)
      || (isVolcanic ? null : this._getTransformedPattern('water_tex', rad * 4.5));
    ctx.save();
    if (isVolcanic) {
      // 火山 / 溶洞围栏内小水潭：暗黑冷却玄武岩缘 + 地热熔岩池纹理，绝不现蓝色常规水潭！
      ctx.beginPath();
      ctx.ellipse(cx, cy, rad * 1.18, rad * ISO_Y * 1.08, -0.22, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(22, 18, 24, 0.86)';
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(cx, cy + 1.5, rad, rad * ISO_Y * 0.9, -0.22, 0, Math.PI * 2);
      ctx.fillStyle = waterPat || '#f97316';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 186, 76, 0.68)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
      return;
    }

    // 浅沙/冰岩/黑湖岸缘
    ctx.beginPath();
    ctx.ellipse(cx, cy, rad * 1.15, rad * ISO_Y * 1.06, -0.22, 0, Math.PI * 2);
    ctx.fillStyle = isPolar
      ? 'rgba(222, 240, 250, 0.72)'
      : b.wildMode === 'black_lake'
        ? 'rgba(42, 56, 74, 0.76)'
        : 'rgba(196, 178, 136, 0.62)';
    ctx.fill();

    // 湖面
    ctx.beginPath();
    ctx.ellipse(cx, cy + 1.5, rad, rad * ISO_Y * 0.9, -0.22, 0, Math.PI * 2);
    ctx.fillStyle = waterPat || (isPolar ? '#58b4d6' : (b.lakeFallbackGrad ? b.lakeFallbackGrad[1] : '#2c8fa0'));
    ctx.fill();
    ctx.strokeStyle = b.lakeRimStroke || 'rgba(226, 248, 255, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();
  }

  _drawEnclosureRocks(ctx, cx, cy, rad, isRedRock = false, biome = null) {
    const b = biome || this._getBiomeProfile();
    const isDarkBasalt = b.wildMode === 'volcano' || b.wildMode === 'cavern' || b.wildMode === 'black_lake';
    ctx.save();
    const rocks = [
      { ox: 0, oy: 0, s: 1.0 },
      { ox: rad * 0.85, oy: rad * 0.35, s: 0.68 }
    ];
    for (const rk of rocks) {
      const rx = cx + rk.ox;
      const ry = cy + rk.oy;
      const rr = rad * rk.s;
      // 斜射投影
      ctx.fillStyle = isDarkBasalt ? 'rgba(4, 6, 12, 0.42)' : 'rgba(14, 24, 12, 0.30)';
      ctx.beginPath();
      ctx.ellipse(rx + rr * 0.55, ry + rr * 0.25, rr * 0.95, rr * 0.55, 0.15, 0, Math.PI * 2);
      ctx.fill();
      // 岩块渐变
      const g = ctx.createLinearGradient(rx - rr, ry - rr, rx + rr, ry + rr * 0.5);
      if (isDarkBasalt) {
        g.addColorStop(0, '#5d5b68');
        g.addColorStop(0.55, '#35343f');
        g.addColorStop(1, '#18171e');
      } else {
        g.addColorStop(0, isRedRock ? '#d48454' : '#b8b2a2');
        g.addColorStop(0.55, isRedRock ? '#a85a34' : '#858074');
        g.addColorStop(1, isRedRock ? '#6b361e' : '#57534a');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(rx, ry, rr, rr * 0.68, -0.18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawBuildingFrontFence(ctx, map, bld, R, biome = null) {
    if (!bld.type.startsWith('enc_') && bld.type !== 'petting_zoo') return;
    const cellSet = new Set(bld.cells);
    const cellObjs = bld.cells.map(k => this.engine.getMapCell(map, k)).filter(Boolean);
    this._draw3DWoodFencePass(ctx, map, bld, cellObjs, cellSet, true, R, biome);
  }

  // 绘制真 3D 透视围栏 (7 张地图专属材质：原木 / 银杉水岸 / 皇家石柱鎏金 / 海岸白橡缆绳 / 古堡铸铁 / 月银黑石 / 纽特复古红木黄铜)
  _draw3DWoodFencePass(ctx, map, bld, cellObjs, cellSet, frontPass, R, biome = null) {
    const b = biome || this._getBiomeProfile(map);
    const fenceH = Math.max(8, R * 0.24);
    const isSelectable = this.selectableEnclosureIds.has(bld.id);
    const isSelected = this.selectedEnclosureId === bld.id;
    const isHovered = !this.buildPreview && this.hoveredBuildingId === bld.id;

    let railLight = isSelected ? '#facc15' : isSelectable ? '#6ee7b7' : isHovered ? '#fef08a' : b.fence.railLight;
    let railDark  = isSelected ? '#b45309' : isSelectable ? '#15803d' : isHovered ? '#c48628' : b.fence.railDark;
    let postColor = isHovered ? '#6e431c' : b.fence.postColor;
    let capColor  = b.fence.capColor;

    // 木柱斜射长影向量 (匹配左上 35° 光源 -> 右下方投影)
    const shX = fenceH * 0.56;
    const shY = fenceH * 0.26;

    ctx.save();
    for (const c of cellObjs) {
      const { x, y } = this.cellToScreen(c.q, c.r);
      const pts = this.getIsoHexVertices(x, y, 0.94);

      for (let e = 0; e < 6; e++) {
        const [dq, dr] = EDGE_NEIGHBORS[e];
        const nb = this.engine.getMapCellByAxial(map, c.q + dq, c.r + dr);
        if (nb && cellSet.has(nb.key)) continue;

        const p1 = pts[e];
        const p2 = pts[(e + 1) % 6];
        const isFront = (p1.x - p2.x) > 0;
        if (isFront !== frontPass) continue;

        const mx = (p1.x + p2.x) * 0.5;
        const my = (p1.y + p2.y) * 0.5;

        // 1. 栅栏横梁与立柱的真实斜射地面投影
        ctx.strokeStyle = 'rgba(14, 24, 12, 0.30)';
        ctx.lineCap = 'round';
        ctx.lineWidth = Math.max(2.2, R * 0.052);
        ctx.beginPath();
        ctx.moveTo(p1.x + shX * 0.85, p1.y + shY * 0.85);
        ctx.lineTo(p2.x + shX * 0.85, p2.y + shY * 0.85);
        for (const pt of [p1, { x: mx, y: my }, p2]) {
          ctx.moveTo(pt.x, pt.y);
          ctx.lineTo(pt.x + shX, pt.y + shY);
        }
        ctx.stroke();

        // 2. 下横梁 & 上横梁
        ctx.strokeStyle = railDark;
        ctx.lineWidth = Math.max(2.0, R * 0.048);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y - fenceH * 0.42);
        ctx.lineTo(p2.x, p2.y - fenceH * 0.42);
        ctx.stroke();

        ctx.strokeStyle = railLight;
        ctx.lineWidth = isSelectable || isSelected ? Math.max(2.8, R * 0.065) : Math.max(2.3, R * 0.052);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y - fenceH * 0.86);
        ctx.lineTo(p2.x, p2.y - fenceH * 0.86);
        ctx.stroke();

        // 3. 三根 3D 原木立柱 + 顶面暖阳高光
        for (const pt of [p1, { x: mx, y: my }, p2]) {
          ctx.strokeStyle = postColor;
          ctx.lineWidth = Math.max(2.2, R * 0.055);
          ctx.beginPath();
          ctx.moveTo(pt.x, pt.y + 0.8);
          ctx.lineTo(pt.x, pt.y - fenceH);
          ctx.stroke();

          ctx.fillStyle = capColor;
          ctx.beginPath();
          ctx.arc(pt.x - 0.3, pt.y - fenceH, Math.max(1.2, R * 0.026), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  // --------------------------------------------------------------------------
  // Layer 8: Y 轴深度排序采集 + 高耸建筑智能半透明避让 + 真动物透明抠图渲染
  // --------------------------------------------------------------------------
  _collectSorted3DProps(map, geom, player, renderCells, visibleWildCells, R, biome = null) {
    const props3D = [];
    const b = biome || this._getBiomeProfile(map);
    const pCfg = b.props;
    const isWaterWorld = b.wildMode === 'ocean' || b.wildMode === 'black_lake' || b.wildMode === 'harbor';

    // 0. 视口内外围野外/湿地/皇苑/珊瑚海/商业海港/峡谷/溶洞/智械/高地六边形上的自然地貌
    for (const rc of visibleWildCells) {
      const wc = rc.cell;
      if (isWaterWorld) {
        // 珊瑚海湾 (map_c) / 商业海港 (map_harbor) / 黑曜火山黑湖 (wiz_map_b)：开阔水面点缀岩礁/珊瑚/棕榈沙屿
        const even = Math.abs(wc.q + wc.r) % 2 === 0;
        if (wc.terrain === 'mountain' && wc.ringDist >= 2) {
          const rockKey = this._resolveImageKey(
            even ? pCfg.rocks[0] : pCfg.rocks[1],
            even ? pCfg.rockFallbacks[0] : pCfg.rockFallbacks[1]
          );
          props3D.push({
            sortY: rc.y + R * ISO_Y * 0.24,
            kind: 'wild_mountain',
            variant: rockKey,
            x: rc.x,
            y: rc.y,
            scale: wc.propScale * 0.96
          });
        } else if (b.wildMode === 'ocean' && wc.terrain === 'pond' && wc.ringDist >= 1) {
          const reefKey = this._resolveImageKey('coral_reef_prop_1', pCfg.rocks[0]);
          props3D.push({
            sortY: rc.y + R * ISO_Y * 0.14,
            kind: 'wild_tree',
            sprite: reefKey,
            x: rc.x,
            y: rc.y + R * ISO_Y * 0.04,
            scale: (wc.propScale || 0.82) * 0.96,
            flip: wc.flip
          });
        } else if ((b.wildMode === 'ocean' || b.wildMode === 'harbor') && wc.terrain === 'forest' && wc.ringDist >= 3) {
          const sp = this._resolveImageKey(even ? 'marine_palms_1' : 'marine_palms_2', pCfg.pine[0]);
          props3D.push({
            sortY: rc.y + R * ISO_Y * 0.16,
            kind: 'wild_tree',
            sprite: sp,
            x: rc.x,
            y: rc.y + R * ISO_Y * 0.04,
            scale: wc.propScale * 0.88,
            flip: wc.flip
          });
        } else if (b.wildMode === 'black_lake' && wc.terrain === 'pond' && wc.ringDist >= 2) {
          // 黑湖外围：发光青晶黑曜岩尖礁（彻底移除漂浮古树与通用绿芦苇！）
          const lakeKey = this._resolveImageKey('blacklake_reef_prop', pCfg.rocks[0]);
          props3D.push({
            sortY: rc.y + R * ISO_Y * 0.16,
            kind: 'wild_tree',
            sprite: lakeKey,
            x: rc.x,
            y: rc.y + R * ISO_Y * 0.04,
            scale: 0.84,
            flip: wc.flip
          });
        }
        continue;
      }

      if (b.wildMode === 'volcano' || b.wildMode === 'cavern') {
        // 黑曜龙渊 (wiz_map_a)：纯黑火山岩峰 + 玄武岩熔岩晶柱（零古树！）
        const even = Math.abs(wc.q + wc.r) % 2 === 0;
        if (wc.terrain === 'mountain') {
          const mv = this._resolveImageKey(
            even ? pCfg.rocks[0] : pCfg.rocks[1],
            even ? pCfg.rockFallbacks[0] : pCfg.rockFallbacks[1]
          );
          props3D.push({
            sortY: rc.y + R * ISO_Y * 0.24,
            kind: 'wild_mountain',
            variant: mv,
            x: rc.x,
            y: rc.y,
            scale: wc.propScale
          });
        } else if (wc.terrain === 'shrub') {
          const sp = this._resolveImageKey('volcano_prop_1', pCfg.rocks[1]);
          props3D.push({
            sortY: rc.y + R * ISO_Y * 0.16,
            kind: 'wild_tree',
            sprite: sp,
            x: rc.x,
            y: rc.y + R * ISO_Y * 0.06,
            scale: wc.propScale * 0.94,
            flip: wc.flip
          });
        } else if (wc.terrain === 'pond' && hash2D(wc.q * 2.1, wc.r * 3.9) > 0.55) {
          const sp = this._resolveImageKey('volcano_prop_1', pCfg.rocks[1]);
          props3D.push({
            sortY: rc.y + R * ISO_Y * 0.14,
            kind: 'wild_tree',
            sprite: sp,
            x: rc.x + (wc.flip ? -R * 0.30 : R * 0.30),
            y: rc.y - R * ISO_Y * 0.10,
            scale: 0.66,
            flip: wc.flip
          });
        }
        continue;
      }

      if (wc.terrain === 'forest' || wc.terrain === 'pine' || wc.terrain === 'shrub' || wc.terrain === 'accent') {
        const pair = pCfg[wc.terrain] || pCfg.forest;
        const sprite = this._resolveImageKey(pair[0], pair[1]);
        props3D.push({
          sortY: rc.y + R * ISO_Y * 0.16,
          kind: 'wild_tree',
          sprite,
          x: rc.x,
          y: rc.y + R * ISO_Y * 0.06,
          scale: wc.propScale,
          flip: wc.flip
        });
      } else if (wc.terrain === 'mountain') {
        const even = Math.abs(wc.q + wc.r) % 2 === 0;
        const mv = this._resolveImageKey(
          even ? pCfg.rocks[0] : pCfg.rocks[1],
          even ? pCfg.rockFallbacks[0] : pCfg.rockFallbacks[1]
        );
        props3D.push({
          sortY: rc.y + R * ISO_Y * 0.24,
          kind: 'wild_mountain',
          variant: mv,
          x: rc.x,
          y: rc.y,
          scale: wc.propScale
        });
      } else if (wc.terrain === 'pond') {
        if (b.wildMode === 'wetland' && wc.hasPier) {
          // 银湖湿地公园专属：湿地浅沼间偶见银木观景栈道与白莲芦苇
          const pierKey = this._resolveImageKey(pCfg.accent[0], pCfg.accent[1]);
          props3D.push({
            sortY: rc.y + R * ISO_Y * 0.14,
            kind: 'wild_tree',
            sprite: pierKey,
            x: rc.x,
            y: rc.y + R * ISO_Y * 0.04,
            scale: 0.88,
            flip: wc.flip
          });
        } else if (b.wildMode !== 'wetland' || wc.hasReeds !== false) {
          props3D.push({
            sortY: rc.y + R * ISO_Y * 0.12,
            kind: 'reeds',
            x: rc.x + (wc.flip ? -R * 0.28 : R * 0.28),
            y: rc.y - R * ISO_Y * 0.12,
            scale: b.wildMode === 'wetland' ? 0.82 : 0.72,
            flip: wc.flip
          });
        }
      }
    }

    // A. 园区内山峰 & 全部官方固定地标 (tower / outdoor / restaurant / harbor / institute)
    for (const rc of renderCells) {
      if (rc.cell.terrain === 'rock') {
        props3D.push({
          id: `rock_${rc.cell.key}`,
          sortY: rc.y + R * ISO_Y * 0.24,
          kind: 'mountain',
          cell: rc.cell,
          x: rc.x,
          y: rc.y
        });
      } else if (SPECIAL_TERRAINS.has(rc.cell.terrain)) {
        props3D.push({
          id: `tower_${rc.cell.key}`,
          sortY: rc.y + R * ISO_Y * 0.28,
          kind: 'tower',
          cell: rc.cell,
          x: rc.x,
          y: rc.y
        });
      }
    }

    // B. 湖岸芦苇丛 & 跨湾小木桥
    for (const lake of geom.waterLakes) {
      for (const reed of lake.reeds) {
        const p = this.worldToScreen(reed.ux, reed.uy);
        props3D.push({
          sortY: p.y + R * ISO_Y * 0.08,
          kind: 'reeds',
          x: p.x,
          y: p.y,
          scale: b.wildMode === 'wetland' ? reed.scale * 1.08 : reed.scale,
          flip: reed.flip
        });
      }
      if (lake.bridge) {
        const bp = this.worldToScreen(lake.bridge.ux, lake.bridge.uy);
        props3D.push({
          sortY: bp.y + R * ISO_Y * 0.14,
          kind: 'bridge',
          x: bp.x,
          y: bp.y
        });
      }
    }

    // C. 台地内山脚微缩景观点缀 (火山/黑湖关闭松树，珊瑚海改用活体珊瑚簇)
    if (b.rockFoothillEnabled !== false) {
      for (const tr of geom.rockFoothillTrees) {
        const p = this.worldToScreen(tr.ux, tr.uy);
        const isA = tr.sprite === 'prop_alpine_pines' || tr.sprite === 'prop_trees_1';
        const sp = this._resolveImageKey(
          isA ? pCfg.foothill[0] : pCfg.foothill[1],
          isA ? pCfg.foothillFallbacks[0] : pCfg.foothillFallbacks[1]
        );
        props3D.push({
          sortY: p.y + R * ISO_Y * 0.12,
          kind: 'tree',
          sprite: sp,
          x: p.x,
          y: p.y,
          scale: tr.scale
        });
      }
    }

    // D. 全部已建建筑 (3D 地标场馆 + 围栏内生态树石点缀 + 真实动物透明抠图!)
    for (const bld of player.buildings) {
      const cellObjs = bld.cells.map(k => this.engine.getMapCell(map, k)).filter(Boolean);
      if (!cellObjs.length) continue;

      let cx = 0;
      let cy = 0;
      let backCell = cellObjs[0];
      let backY = Infinity;
      for (const c of cellObjs) {
        const p = this.cellToScreen(c.q, c.r);
        cx += p.x;
        cy += p.y;
        if (p.y < backY) {
          backY = p.y;
          backCell = c;
        }
      }
      cx /= cellObjs.length;
      cy /= cellObjs.length;

      const isLandmark = ['aviary', 'reptile_house', 'petting_zoo', 'pavilion', 'kiosk', 'aquarium_small', 'aquarium_dome'].includes(bld.type);
      if (isLandmark) {
        // 爱宠动物园 / 水族馆有入驻生物时，主体略偏后上方，前院/池面展示真实生物抠图！
        const showYardAnimals = (bld.type === 'petting_zoo' || bld.type === 'aquarium_small') && bld.occupants && bld.occupants.length > 0;
        const bx = showYardAnimals ? this.cellToScreen(backCell.q, backCell.r).x : cx;
        const by = showYardAnimals ? this.cellToScreen(backCell.q, backCell.r).y : cy;

        props3D.push({
          id: `bld_${bld.id}`,
          sortY: by + R * ISO_Y * 0.22,
          kind: 'landmark',
          bld,
          cellObjs,
          x: bx,
          y: by
        });

        if (showYardAnimals) {
          bld.occupants.forEach((ani, idx) => {
            const c = cellObjs[(idx + 1) % cellObjs.length];
            const p = this.cellToScreen(c.q, c.r);
            const spread = (idx - (bld.occupants.length - 1) * 0.5) * R * 0.46;
            const ax = bld.occupants.length > 1 ? cx + spread : p.x;
            const ay = cy + R * ISO_Y * 0.28;
            props3D.push({
              sortY: ay + R * ISO_Y * 0.26,
              kind: 'animal_cutout',
              animal: ani,
              bld,
              x: ax,
              y: ay
            });
          });
        }
        continue;
      }

      // 标准围栏 (enc_1..enc_5)：
      // 1) 若已入驻，在围栏后侧边角轻点缀 1 簇生态灌木/芦苇 (绝不遮挡前中部的真动物)
      const isOccupied = bld.occupants && bld.occupants.length > 0;
      if (isOccupied) {
        const encBiome = this._resolveBiomeType(bld);
        if (cellObjs.length >= 2) {
          const bp = this.cellToScreen(backCell.q, backCell.r);
          let propSprite;
          if (b.wildMode === 'volcano' || b.wildMode === 'cavern') {
            propSprite = cellObjs.length % 2 === 0 ? 'volcano_prop_1' : 'volcano_rock_2';
          } else if (b.wildMode === 'black_lake') {
            propSprite = 'blacklake_reef_prop';
          } else if (b.wildMode === 'ocean' || b.wildMode === 'harbor') {
            propSprite = encBiome === 'wetland' ? 'coral_reef_prop_1' : 'marine_palms_2';
          } else if (b.wildMode === 'canyon') {
            propSprite = 'prop_savanna_scrub';
          } else if (b.wildMode === 'tech') {
            propSprite = encBiome === 'alpine' ? 'royal_rock_2' : 'royal_trees_2';
          } else if (b.wildMode === 'highland') {
            propSprite = encBiome === 'wetland' ? 'wiz_trees_2' : 'wiz_trees_1';
          } else {
            propSprite = encBiome === 'wetland'
              ? 'prop_reeds'
              : encBiome === 'alpine'
                ? 'prop_alpine_pines'
                : (encBiome === 'savanna' || encBiome === 'outback')
                  ? 'prop_savanna_scrub'
                  : (encBiome === 'rainforest' || encBiome === 'bamboo')
                    ? 'prop_trees_1'
                    : 'prop_trees_2';
          }
          props3D.push({
            sortY: bp.y - R * ISO_Y * 0.14,
            kind: 'enclosure_prop',
            sprite: propSprite,
            x: bp.x - R * 0.34,
            y: bp.y - R * ISO_Y * 0.12,
            scale: cellObjs.length >= 4 ? 0.72 : 0.58
          });
        }

        // 2) 渲染每只入驻动物的【真实物种透明主体抠图】，按 animal.size 精确区分大小！
        const ani = bld.occupants[0];
        props3D.push({
          sortY: cy + R * ISO_Y * 0.22,
          kind: 'animal_cutout',
          animal: ani,
          bld,
          x: cx,
          y: cy + R * ISO_Y * 0.16
        });
      }
    }

    props3D.sort((a, b) => a.sortY - b.sortY);
    return props3D;
  }

  // 智能遮挡半透明避让计算：高耸建筑 (tower / mountain / aviary / reptile_house) 后方有悬停或已建建筑时优雅淡出
  _computeSmartOcclusionAlpha(propId, map, player, selfCellKeys, x, y, w, h, anchorX, anchorY, R) {
    // 计算高耸建筑向上延伸的屏幕遮挡包围盒 (仅检查高于自身锚点的上半部立面)
    const boxLeft = x - w * anchorX * 0.82;
    const boxRight = x + w * (1 - anchorX) * 0.82;
    const boxTop = y - h * anchorY - R * 0.20;
    const boxBottom = y - R * ISO_Y * 0.08;

    const hitsBox = (px, py, padX = R * 0.42, padY = R * ISO_Y * 0.48) =>
      py < y - 3
      && px + padX >= boxLeft
      && px - padX <= boxRight
      && py + padY >= boxTop
      && py - padY <= boxBottom;

    let targetAlpha = 1.0;

    // 1. 鼠标悬停或建造蓝图(悬停/已落位)落在高耸建筑后方 -> 强避让半透明 (0.36)
    const activeAnchorKey = (this.buildPreview && this.buildPreview.stagedAnchorKey) || this.hoveredCellKey;
    if (activeAnchorKey && !selfCellKeys.has(activeAnchorKey)) {
      const hc = this.engine.getMapCell(map, activeAnchorKey);
      if (hc) {
        const hp = this.cellToScreen(hc.q, hc.r);
        if (hitsBox(hp.x, hp.y)) {
          targetAlpha = 0.36;
        }
      }
      if (targetAlpha > 0.36 && this.buildPreview) {
        const { buildingType, shapeVariant, rotation } = this.buildPreview;
        const fp = this.engine.getFootprint(map, activeAnchorKey, buildingType, shapeVariant, rotation);
        if (fp) {
          for (const fc of fp) {
            if (selfCellKeys.has(fc.key)) continue;
            const fpPos = this.cellToScreen(fc.q, fc.r);
            if (hitsBox(fpPos.x, fpPos.y)) {
              targetAlpha = 0.36;
              break;
            }
          }
        }
      }
    }

    // 2. 玩家已有建筑/围栏位于高耸建筑正后方被遮挡 -> 轻柔常驻半透明 (0.70)
    if (targetAlpha === 1.0) {
      for (const bld of player.buildings) {
        if (bld.cells.some(k => selfCellKeys.has(k))) continue;
        for (const k of bld.cells) {
          const bc = this.engine.getMapCell(map, k);
          if (!bc) continue;
          const bp = this.cellToScreen(bc.q, bc.r);
          if (hitsBox(bp.x, bp.y, R * 0.36, R * ISO_Y * 0.44)) {
            targetAlpha = 0.70;
            break;
          }
        }
        if (targetAlpha < 1.0) break;
      }
    }

    // 平滑插值过渡透明度，并仅在收敛前按需续订 rAF，稳态后彻底停止重绘 (0% 占用)
    const prev = this._propAlphas.has(propId) ? this._propAlphas.get(propId) : targetAlpha;
    const diff = targetAlpha - prev;
    const next = Math.abs(diff) < 0.025 ? targetAlpha : prev + diff * 0.42;
    if (next !== targetAlpha) {
      this._needsFadeFrame = true;
    }
    this._propAlphas.set(propId, next);
    return next;
  }

  _draw3DProp(ctx, map, player, prop, R, biome = null) {
    if (prop.kind === 'wild_mountain') {
      const img = this._images[prop.variant];
      if (!img) return;
      const { anchorX, anchorY } = this._getSpriteAnchor(prop.variant);
      const w = R * 1.98 * prop.scale;
      const h = w * (img.naturalHeight / img.naturalWidth);
      ctx.save();
      ctx.globalAlpha = 0.90; // 远山/孤礁略融大气，衬托园区主体
      this._drawObliqueSilhouetteShadow(ctx, `iso_${prop.variant}`, img, prop.x, prop.y, w, h, anchorX, anchorY, 0.30, 0.40);
      ctx.drawImage(img, prop.x - w * anchorX, prop.y - h * anchorY, w, h);
      ctx.restore();
      return;
    }

    if (prop.kind === 'wild_tree') {
      const key = this._images[prop.sprite] ? prop.sprite : (this._images.prop_trees_1 ? 'prop_trees_1' : 'prop_trees_2');
      const img = this._images[key];
      if (!img) return;
      const { anchorX, anchorY } = this._getSpriteAnchor(key);
      const w = R * 1.24 * prop.scale;
      const h = w * (img.naturalHeight / img.naturalWidth);
      ctx.save();
      ctx.globalAlpha = 0.92;
      this._drawObliqueSilhouetteShadow(ctx, `iso_${key}`, img, prop.x, prop.y, w, h, anchorX, anchorY, 0.32, 0.36);
      ctx.translate(prop.x, prop.y);
      if (prop.flip) ctx.scale(-1, 1);
      ctx.drawImage(img, -w * anchorX, -h * anchorY, w, h);
      ctx.restore();
      return;
    }

    if (prop.kind === 'mountain') {
      const b = biome || this._getBiomeProfile(map);
      const even = (prop.cell.col + prop.cell.row) % 2 === 0;
      const prefKey = even ? b.props.rocks[0] : b.props.rocks[1];
      const fbKey = even ? b.props.rockFallbacks[0] : b.props.rockFallbacks[1];
      const key = this._resolveImageKey(prefKey, fbKey);
      const img = this._images[key];
      if (!img) return;
      const { anchorX, anchorY } = this._getSpriteAnchor(key);
      const w = R * 2.10;
      const h = w * (img.naturalHeight / img.naturalWidth);
      const alpha = this._computeSmartOcclusionAlpha(
        prop.id, map, player, new Set([prop.cell.key]), prop.x, prop.y, w, h, anchorX, anchorY, R
      );

      ctx.save();
      ctx.globalAlpha = alpha;
      this._drawObliqueSilhouetteShadow(ctx, `iso_${key}`, img, prop.x, prop.y, w, h, anchorX, anchorY, 0.34, 0.42);
      ctx.drawImage(img, prop.x - w * anchorX, prop.y - h * anchorY, w, h);
      ctx.restore();
      return;
    }

    if (prop.kind === 'tower') {
      const b = biome || this._getBiomeProfile(map);
      const pack = this.engine.getPack ? this.engine.getPack() : null;
      const isWiz = Boolean((pack && pack.themeId === 'wizarding') || (this.engine.state && this.engine.state.themeId === 'wizarding'));
      const overrides = (pack && pack.preset && pack.preset.buildingSpriteOverrides) || {};
      const specialSpecs = isWiz
        ? {
            tower:      { pref: (overrides.tower && this._images[overrides.tower]) ? overrides.tower : 'wiz_tower', fallback: 'tower', scale: 1.88 },
            outdoor:    { pref: 'wiz_pavilion',     fallback: 'pavilion', scale: 1.72 },
            restaurant: { pref: 'wiz_hogsmeade',    fallback: 'kiosk',    scale: 1.74 },
            harbor:     { pref: 'blacklake_rock_2', fallback: 'tower',    scale: 1.66 },
            institute:  { pref: 'wiz_tower',        fallback: 'tower',    scale: 1.82 }
          }
        : {
            tower:      { pref: (overrides.tower && this._images[overrides.tower]) ? overrides.tower : 'tower', fallback: 'tower', scale: 1.68 },
            outdoor:    { pref: 'landmark_outdoor',    fallback: 'pavilion',        scale: 1.74 },
            restaurant: { pref: 'landmark_restaurant', fallback: 'pavilion',        scale: 1.76 },
            harbor:     { pref: 'landmark_harbor',     fallback: 'wetland_trees_3', scale: 1.78 },
            institute:  { pref: 'landmark_institute',  fallback: 'aviary',          scale: 1.76 }
          };
      const spec = specialSpecs[prop.cell.terrain] || specialSpecs.tower;
      const towerKey = this._images[spec.pref]
        ? spec.pref
        : (this._images[spec.fallback] ? spec.fallback : 'tower');
      const img = this._images[towerKey];
      if (!img) return;
      const { anchorX, anchorY } = this._getSpriteAnchor(towerKey);
      const isHovered = !this.buildPreview && this.hoveredTowerKey === prop.cell.key;
      const liftY = isHovered ? 3.5 : 0;
      const w = R * (towerKey === 'aviary' ? 2.15 : spec.scale);
      const h = w * (img.naturalHeight / img.naturalWidth);
      const alpha = isHovered
        ? 1.0
        : this._computeSmartOcclusionAlpha(
            prop.id, map, player, new Set([prop.cell.key]), prop.x, prop.y, w, h, anchorX, anchorY, R
          );

      if (isHovered) {
        this._drawEmptyHexHoverGlow(ctx, prop.cell, R, true, map, player);
      }

      ctx.save();
      ctx.globalAlpha = alpha;
      // 固定地图地标统一石质基座圈，强化地标锚定感与建筑体量
      const plinthRx = R * 0.74;
      const plinthRy = plinthRx * ISO_Y * 0.96;
      ctx.beginPath();
      ctx.ellipse(prop.x + 1.5, prop.y + R * ISO_Y * 0.10, plinthRx * 1.06, plinthRy * 1.06, BOARD_ROT * 0.25, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(8, 12, 16, 0.42)';
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(prop.x, prop.y + R * ISO_Y * 0.06, plinthRx, plinthRy, BOARD_ROT * 0.25, 0, Math.PI * 2);
      ctx.fillStyle = b.wallFallbackColor || '#7d786a';
      ctx.fill();
      ctx.strokeStyle = isHovered ? '#fde047' : (b.border && b.border.mainLine) || 'rgba(232, 204, 132, 0.78)';
      ctx.lineWidth = isHovered ? 2.0 : 1.35;
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(prop.x, prop.y + R * ISO_Y * 0.05, plinthRx * 0.84, plinthRy * 0.84, BOARD_ROT * 0.25, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 248, 224, 0.34)';
      ctx.lineWidth = 0.85;
      ctx.stroke();

      this._drawObliqueSilhouetteShadow(ctx, `iso_${towerKey}`, img, prop.x + (isHovered ? 1.5 : 0), prop.y, w, h, anchorX, anchorY, 0.36, 0.40);
      ctx.drawImage(img, prop.x - w * anchorX, prop.y - liftY - h * anchorY, w, h);
      ctx.restore();
      return;
    }

    if (prop.kind === 'reeds') {
      const b = biome || this._getBiomeProfile(map);
      const key = this._resolveImageKey(b.lakeShoreProp || 'prop_reeds', 'prop_reeds');
      const img = this._images[key];
      if (!img) return;
      const { anchorX, anchorY } = this._getSpriteAnchor(key);
      const w = R * (b.lakeShoreScale || 0.86) * prop.scale;
      const h = w * (img.naturalHeight / img.naturalWidth);
      ctx.save();
      this._drawObliqueSilhouetteShadow(ctx, `iso_${key}`, img, prop.x, prop.y, w, h, anchorX, anchorY, 0.24, 0.30);
      ctx.translate(prop.x, prop.y);
      if (prop.flip) ctx.scale(-1, 1);
      ctx.drawImage(img, -w * anchorX, -h * anchorY, w, h);
      ctx.restore();
      return;
    }

    if (prop.kind === 'bridge') {
      const b = biome || this._getBiomeProfile(map);
      const key = this._resolveImageKey(b.lakeBridge || 'prop_bridge', 'prop_bridge');
      const img = this._images[key];
      if (!img) return;
      const { anchorX, anchorY } = this._getSpriteAnchor(key);
      const w = R * (key === 'prop_bridge' ? 1.28 : 1.38);
      const h = w * (img.naturalHeight / img.naturalWidth);
      this._drawObliqueSilhouetteShadow(ctx, `iso_${key}`, img, prop.x, prop.y, w, h, anchorX, anchorY, 0.30, 0.45);
      ctx.drawImage(img, prop.x - w * anchorX, prop.y - h * anchorY, w, h);
      return;
    }

    if (prop.kind === 'tree' || prop.kind === 'enclosure_prop') {
      const b = biome || this._getBiomeProfile(map);
      const safeFallback = (b.wildMode === 'volcano' || b.wildMode === 'cavern')
        ? (this._images.volcano_prop_1 ? 'volcano_prop_1' : 'volcano_rock_2')
        : (this._images.prop_trees_1 ? 'prop_trees_1' : 'prop_trees_2');
      const key = this._images[prop.sprite] ? prop.sprite : safeFallback;
      const img = this._images[key];
      if (!img) return;
      const { anchorX, anchorY } = this._getSpriteAnchor(key);
      const w = R * 1.18 * prop.scale;
      const h = w * (img.naturalHeight / img.naturalWidth);
      this._drawObliqueSilhouetteShadow(ctx, `iso_${key}`, img, prop.x, prop.y, w, h, anchorX, anchorY, 0.32, 0.38);
      ctx.drawImage(img, prop.x - w * anchorX, prop.y - h * anchorY, w, h);
      return;
    }

    if (prop.kind === 'landmark') {
      this._drawLandmarkBuilding(ctx, map, player, prop, R);
      return;
    }

    if (prop.kind === 'animal_cutout') {
      this._drawRealAnimalInEnclosure(ctx, map, player, prop, R);
    }
  }

  _drawLandmarkBuilding(ctx, map, player, prop, R) {
    const { bld, x, y } = prop;
    const pack = this.engine.getPack ? this.engine.getPack() : null;
    const overrides = (pack && pack.preset && pack.preset.buildingSpriteOverrides) || {};
    const landmarkSpecs = {
      aviary:         { key: 'aviary',         scale: 3.15, tall: true },
      reptile_house:  { key: 'reptile_house',  scale: 3.10, tall: true },
      aquarium_dome:  { key: 'aquarium_dome',  scale: 3.12, tall: true },
      aquarium_small: { key: 'aquarium_small', scale: 2.28, tall: false },
      petting_zoo:    { key: 'petting_zoo',    scale: 1.98, tall: false },
      pavilion:       { key: 'pavilion',       scale: 1.72, tall: false },
      kiosk:          { key: 'kiosk',          scale: 1.66, tall: false }
    };

    const spec = landmarkSpecs[bld.type];
    if (!spec) return;
    const spriteKey = (overrides[bld.type] && this._images[overrides[bld.type]]) ? overrides[bld.type] : spec.key;
    const img = this._images[spriteKey];
    if (!img) return;

    const { anchorX, anchorY } = this._getSpriteAnchor(spriteKey);
    const w = R * spec.scale;
    const h = w * (img.naturalHeight / img.naturalWidth);
    const isHovered = !this.buildPreview && this.hoveredBuildingId === bld.id;
    const liftY = isHovered ? 3.5 : 0;

    const alpha = isHovered
      ? 1.0
      : spec.tall
        ? this._computeSmartOcclusionAlpha(prop.id, map, player, new Set(bld.cells), x, y, w, h, anchorX, anchorY, R)
        : 1.0;

    ctx.save();
    ctx.globalAlpha = alpha;
    this._drawObliqueSilhouetteShadow(ctx, `iso_${spriteKey}`, img, x + (isHovered ? 1.5 : 0), y, w, h, anchorX, anchorY, 0.36, 0.42);
    ctx.drawImage(img, x - w * anchorX, y - liftY - h * anchorY, w, h);
    ctx.restore();
  }

  // 在单层围栏内部渲染【真正对应物种的透明动物主体抠图】，记录精确命中包围盒 + 前排大动物遮挡后排悬停围栏智能柔淡
  _drawRealAnimalInEnclosure(ctx, map, player, prop, R) {
    const { animal, bld, x, y } = prop;
    const cutout = this._getAnimalCutoutImage(animal);
    const szKey = Math.max(0, Math.min(5, Number(animal.size) || 0));
    const encBonus = bld && bld.size > szKey ? Math.min(0.08, (bld.size - szKey) * 0.03) : 0;
    const targetSpan = R * ((ANIMAL_SIZE_SCALE[szKey] || 1.05) + encBonus);
    const isHovered = !this.buildPreview && bld && this.hoveredBuildingId === bld.id;
    const liftY = isHovered ? 3.5 : 0;

    // 检测当前前排大动物是否遮挡了玩家正在悬停的后排围栏/格位 -> 若遮挡则优雅柔淡至 alpha = 0.45
    const computeAnimalAlpha = (drawLeft, drawTop, drawW, drawH) => {
      if (isHovered || !bld) return 1.0;
      const focusBld = this.hoveredBuildingId && this.hoveredBuildingId !== bld.id
        ? player.buildings.find(b => b.id === this.hoveredBuildingId)
        : null;
      let targetAlpha = 1.0;
      const checkPtBehind = (px, py) =>
        py < y - 4 &&
        px + R * 0.42 >= drawLeft &&
        px - R * 0.42 <= drawLeft + drawW &&
        py + R * ISO_Y * 0.45 >= drawTop &&
        py - R * ISO_Y * 0.45 <= drawTop + drawH;

      if (focusBld) {
        for (const k of focusBld.cells) {
          const c = this.engine.getMapCell(map, k);
          if (!c) continue;
          const p = this.cellToScreen(c.q, c.r);
          if (checkPtBehind(p.x, p.y)) {
            targetAlpha = 0.45;
            break;
          }
        }
      } else if (this.hoveredCellKey && !bld.cells.includes(this.hoveredCellKey)) {
        const hc = this.engine.getMapCell(map, this.hoveredCellKey);
        if (hc) {
          const hp = this.cellToScreen(hc.q, hc.r);
          if (checkPtBehind(hp.x, hp.y)) {
            targetAlpha = 0.45;
          }
        }
      }

      const key = `ani_${bld.id}_${animal.id}`;
      const prev = this._propAlphas.has(key) ? this._propAlphas.get(key) : targetAlpha;
      const diff = targetAlpha - prev;
      const next = Math.abs(diff) < 0.025 ? targetAlpha : prev + diff * 0.45;
      if (next !== targetAlpha) this._needsFadeFrame = true;
      this._propAlphas.set(key, next);
      return next;
    };

    if (cutout && cutout.naturalWidth && cutout.naturalHeight) {
      const meta = this._animalCutoutMeta[animal.id] || {};
      const anchorX = typeof meta.anchorX === 'number' ? meta.anchorX : 0.5;
      const anchorY = typeof meta.anchorY === 'number' ? meta.anchorY : 0.92;
      const aspect = cutout.naturalWidth / cutout.naturalHeight;

      let drawW;
      let drawH;
      if (aspect >= 1) {
        drawW = targetSpan * Math.min(1.16, Math.pow(aspect, 0.34));
        drawH = drawW / aspect;
      } else {
        drawH = targetSpan * Math.min(1.14, Math.pow(1 / aspect, 0.32));
        drawW = drawH * aspect;
      }

      const drawLeft = x - drawW * anchorX;
      const drawTop = y - liftY - drawH * anchorY;
      const alpha = computeAnimalAlpha(drawLeft, drawTop, drawW, drawH);

      // 记录精确动物主体屏幕包围盒，供密集区域逆序精准点选
      this._renderedAnimalHits.push({
        animal,
        bld,
        x: drawLeft,
        y: drawTop,
        w: drawW,
        h: drawH,
        cx: drawLeft + drawW * 0.5,
        cy: drawTop + drawH * 0.52,
        sortY: prop.sortY
      });

      ctx.save();
      ctx.globalAlpha = alpha;
      this._drawObliqueSilhouetteShadow(
        ctx,
        `cutout_${animal.id}`,
        cutout,
        x + (isHovered ? 1.5 : 0),
        y + (isHovered ? 0.8 : 0),
        drawW,
        drawH,
        anchorX,
        anchorY,
        isHovered ? 0.32 : 0.38,
        0.15
      );
      if (isHovered) {
        ctx.shadowColor = 'rgba(254, 240, 138, 0.45)';
        ctx.shadowBlur = 10;
      }
      ctx.drawImage(cutout, drawLeft, drawTop, drawW, drawH);
      ctx.restore();
      return;
    }

    // 抠图加载瞬态兜底：柔和椭圆形无缝羽化过渡卡图
    const fb = this._cardFallbackImages[animal.id];
    if (fb && fb.naturalWidth) {
      const rx = targetSpan * 0.46;
      const ry = targetSpan * 0.36;
      const drawLeft = x - rx;
      const drawTop = y - liftY - ry * 1.72;
      this._renderedAnimalHits.push({
        animal,
        bld,
        x: drawLeft,
        y: drawTop,
        w: rx * 2,
        h: ry * 2,
        cx: x,
        cy: y - ry * 0.72,
        sortY: prop.sortY
      });
      this._drawSpriteShadow(ctx, x + rx * 0.3, y + ry * 0.2, rx * 0.9, ry * 0.5, 0.34);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(x, y - liftY - ry * 0.72, rx, ry, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(fb, drawLeft, drawTop, rx * 2, ry * 2);
      ctx.restore();
    }
  }

  // --------------------------------------------------------------------------
  // Layer 9B: 极克制精致的黑曜石鎏金小铭牌
  // --------------------------------------------------------------------------
  _drawBuildingNameplates(ctx, map, player, renderCells, R) {
    const isWizarding = Boolean(this.engine.state && this.engine.state.themeId === 'wizarding');
    const landmarkLabels = {
      tower:      isWizarding ? '天文塔 · +2奇观' : '瞭望塔 · +2魅力',
      outdoor:    isWizarding ? '水泽秘境 · 容量+2' : '户外区 · 容量+2',
      restaurant: isWizarding ? '三把扫帚 · 邻建+1加隆' : '中心餐厅 · 邻建+1¤',
      harbor:     isWizarding ? '对角巷港 · 贸易变现' : '商业港口 · 贸易变现',
      institute:  isWizarding ? '神秘事务司 · 免1条件' : '研究所 · 免1条件'
    };
    for (const rc of renderCells) {
      if (landmarkLabels[rc.cell.terrain]) {
        this._drawObsidianGoldPlaque(ctx, rc.x, rc.y + R * ISO_Y * 0.72, landmarkLabels[rc.cell.terrain], '#e8cf8a', false);
      }
    }

    for (const bld of player.buildings) {
      if (bld.type === 'kiosk' || bld.type === 'pavilion') continue;

      const cellObjs = bld.cells.map(k => this.engine.getMapCell(map, k)).filter(Boolean);
      if (!cellObjs.length) continue;

      let cx = 0;
      let maxY = -Infinity;
      for (const c of cellObjs) {
        const p = this.cellToScreen(c.q, c.r);
        cx += p.x;
        if (p.y > maxY) maxY = p.y;
      }
      cx /= cellObjs.length;
      const plateY = maxY + R * ISO_Y * 0.66;

      const isSpecial = ['aviary', 'reptile_house', 'petting_zoo', 'aquarium_small', 'aquarium_dome'].includes(bld.type);
      const hasOccupants = bld.occupants && bld.occupants.length > 0;
      const isSelected = this.selectedEnclosureId === bld.id;
      const isSelectable = this.selectableEnclosureIds.has(bld.id);

      let label = '';
      let textColor = '#d6ccb4';
      let emphasized = false;
      let trailingIcon = null;

      if (hasOccupants) {
        if (isSpecial) {
          const used = bld.usedSlots || bld.occupants.length;
          label = `${bld.name} · ${used}/${bld.capacity}`;
          textColor = '#f2dfa6';
          emphasized = true;
        } else {
          const ani = bld.occupants[0];
          const cleanName = ani.name.replace(/\s*\([^)]*\)/g, '');
          const shortName = cleanName.length > 6 ? cleanName.slice(0, 6) : cleanName;
          label = `${shortName} · ${ani.appeal || 0}`;
          textColor = '#f4e1a8';
          emphasized = true;
          trailingIcon = 'appeal';
        }
      } else {
        const tags = [];
        if (bld.waterAdj > 0) tags.push(`水${bld.waterAdj}`);
        if (bld.rockAdj > 0) tags.push(`岩${bld.rockAdj}`);
        label = isSpecial
          ? `${bld.name} · 0/${bld.capacity}`
          : `${bld.size}格围栏${tags.length ? ' · ' + tags.join(' ') : ''}`;
      }

      if (isSelected) {
        label = `✓ 入驻 · ${label}`;
        textColor = '#fef08a';
        emphasized = true;
      } else if (isSelectable) {
        label = `可选 · ${label}`;
        textColor = '#bbf7d0';
        emphasized = true;
      }

      this._drawObsidianGoldPlaque(ctx, cx, plateY, label, textColor, emphasized, trailingIcon);
    }
  }

  _drawObsidianGoldPlaque(ctx, cx, cy, text, textColor = '#f4e1a8', emphasized = false, trailingIcon = null) {
    ctx.save();
    ctx.font = '600 10px "Noto Sans SC", serif';
    const iconImg = trailingIcon ? this._svgIcons[trailingIcon] : null;
    const iconSz = iconImg ? 11 : 0;
    const iconGap = iconImg ? 3 : 0;
    const textW = ctx.measureText(text).width;
    const contentW = textW + iconGap + iconSz;
    const w = Math.max(46, contentW + 18);
    const h = 16;

    ctx.fillStyle = 'rgba(6, 10, 8, 0.55)';
    this._roundRect(ctx, cx - w * 0.5 + 1, cy - h * 0.5 + 1.5, w, h, 4);
    ctx.fill();

    const bg = ctx.createLinearGradient(cx, cy - h * 0.5, cx, cy + h * 0.5);
    bg.addColorStop(0, 'rgba(22, 31, 27, 0.92)');
    bg.addColorStop(1, 'rgba(11, 17, 15, 0.94)');
    ctx.fillStyle = bg;
    this._roundRect(ctx, cx - w * 0.5, cy - h * 0.5, w, h, 4);
    ctx.fill();

    ctx.strokeStyle = emphasized ? 'rgba(226, 192, 114, 0.88)' : 'rgba(186, 156, 94, 0.58)';
    ctx.lineWidth = emphasized ? 1.25 : 0.95;
    ctx.stroke();

    ctx.fillStyle = 'rgba(218, 184, 108, 0.72)';
    ctx.beginPath();
    ctx.arc(cx - w * 0.5 + 4.5, cy, 1.05, 0, Math.PI * 2);
    ctx.arc(cx + w * 0.5 - 4.5, cy, 1.05, 0, Math.PI * 2);
    ctx.fill();

    const startX = cx - contentW * 0.5;
    ctx.fillStyle = textColor;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, startX, cy + 0.4);
    if (iconImg) {
      ctx.drawImage(iconImg, startX + textW + iconGap, cy - iconSz * 0.52, iconSz, iconSz);
    }
    ctx.restore();
  }

  // --------------------------------------------------------------------------
  // Layer 10: 7 张地图专属方向光照与大气微粒氛围层 (暖阳 / 湿地薄雾 / 金秋皇光 / 海风 / 暮紫 / 月夜黑湖 / 纽特暖琥珀烛光)
  // --------------------------------------------------------------------------
  _drawGoldenHourSunAtmosphere(ctx, biome = null) {
    const b = biome || this._getBiomeProfile();
    const atm = b.atmosphere;
    if (!atm) return;

    ctx.save();
    if (atm.tintOverlay) {
      ctx.fillStyle = atm.tintOverlay;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    ctx.globalCompositeOperation = 'screen';
    const [x0, y0, x1, y1] = atm.beamCenter || [0.12, 0.08, 0.24, 0.22];
    const beam = ctx.createRadialGradient(
      this.width * x0, this.height * y0, 12,
      this.width * x1, this.height * y1, Math.max(this.width, this.height) * 0.74
    );
    beam.addColorStop(0, atm.beamStops[0]);
    beam.addColorStop(0.45, atm.beamStops[1]);
    beam.addColorStop(1, atm.beamStops[2]);
    ctx.fillStyle = beam;
    ctx.fillRect(0, 0, this.width, this.height);

    // 确定性悬浮光尘/萤火/湖雾磷光微粒 (0 闪烁、完全缓存于离屏画布，60FPS 零开销)
    if (atm.motes && atm.motes.count > 0) {
      const seed = atm.motes.seedOffset || 1.9;
      for (let i = 0; i < atm.motes.count; i++) {
        const fx = (0.12 + hash2D(i * 3.7, seed) * 0.76) * this.width;
        const fy = (0.15 + hash2D(i * 5.3, seed + 6.2) * 0.68) * this.height;
        const rad = 1.6 + hash2D(i, seed + 2.3) * 2.3;
        const fg = ctx.createRadialGradient(fx, fy, 0, fx, fy, rad * 3.6);
        fg.addColorStop(0, atm.motes.coreColor);
        fg.addColorStop(0.5, atm.motes.glowColor);
        fg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(fx, fy, rad * 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // --------------------------------------------------------------------------
  // Layer 12: 空草坪双层鎏金悬停高亮 & 建筑/围栏/瞭望塔黑曜石鎏金悬浮信息浮卡
  // --------------------------------------------------------------------------
  _drawEmptyHexHoverGlow(ctx, cell, R, emphasized = false, map = null, player = null) {
    const { x, y } = this.cellToScreen(cell.q, cell.r);
    const pts = this.getIsoHexVertices(x, y, 0.97);
    const innerPts = this.getIsoHexVertices(x, y, 0.90);

    ctx.save();
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();

    // 柔和暖阳光晕提亮填充
    ctx.fillStyle = emphasized ? 'rgba(253, 224, 71, 0.22)' : 'rgba(253, 224, 71, 0.16)';
    ctx.fill();

    // 外层暖鎏金发光外框
    ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(253, 224, 71, 0.78)';
    ctx.shadowBlur = emphasized ? 12 : 8;
    ctx.strokeStyle = 'rgba(245, 200, 91, 0.85)';
    ctx.lineWidth = emphasized ? 3.2 : 2.6;
    ctx.stroke();

    // 内层精致香槟金细线
    ctx.shadowBlur = 0;
    ctx.beginPath();
    innerPts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.strokeStyle = 'rgba(254, 249, 195, 0.75)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();

    // 空地/水域/山岩悬停时显示精致地形铭牌（地形名动态读取当前群系 b.terrainLabel || '空草坪'）
    if (!emphasized && map) {
      const b = this._getBiomeProfile(map);
      const isWiz = Boolean(this.engine.state && this.engine.state.themeId === 'wizarding');
      const bonusDict = isWiz ? WIZ_BONUS_META : BONUS_META;
      let label = b.terrainLabel || '空草坪';
      if (cell.terrain === 'water') {
        label = (b.wildMode === 'volcano' || b.wildMode === 'cavern')
          ? '地热熔岩池'
          : b.wildMode === 'black_lake'
            ? '黑湖水域'
            : '自然水域';
      } else if (cell.terrain === 'rock') {
        label = (b.wildMode === 'volcano' || b.wildMode === 'cavern')
          ? '玄武岩峰'
          : b.wildMode === 'ocean'
            ? '珊瑚礁岩'
            : '天然山岩';
      } else if (cell.terrain === 'grass') {
        const parts = [b.terrainLabel || '空草坪'];
        if (cell.bonus && bonusDict[cell.bonus]) {
          parts.push(bonusDict[cell.bonus].label);
        }
        const buildUp = player && this.engine.isActionUpgraded ? this.engine.isActionUpgraded(player, 'build') : false;
        if (cell.reqBuild2 && !buildUp) {
          parts.push(isWiz ? '需施法II' : '需建造II');
        }
        label = parts.join(' · ');
      }
      this._drawObsidianGoldPlaque(ctx, x, y - R * ISO_Y * 0.96, label, '#f3e3b4', false);
    }
  }

  _computeKioskIncome(map, player, kioskBld) {
    const kCell = this.engine.getMapCell(map, kioskBld.cells[0]);
    if (!kCell) return 0;
    const nbs = this.engine.getNeighbors(map, kCell);
    const counted = new Set();
    let adjCount = 0;
    for (const nb of nbs) {
      if (nb.terrain === 'tower') {
        adjCount += 1;
        continue;
      }
      const bld = player.buildings.find(b => b.id !== kioskBld.id && b.cells.includes(nb.key));
      if (bld && !counted.has(bld.id)) {
        if (bld.type === 'pavilion' || (bld.occupants && bld.occupants.length > 0)) {
          counted.add(bld.id);
          adjCount += 1;
        }
      }
    }
    const boost = this.engine.hasSponsorPassive(player, 'kiosk_boost') ? 1 : 0;
    return adjCount + (adjCount > 0 ? boost : 0);
  }

  _drawHoveredStructureTooltip(ctx, map, player, R) {
    let anchorX = 0;
    let anchorY = 0;
    let title = '';
    let subtitle = '';
    let badgeText = '';
    let badgeIcon = null;

    const isWizarding = Boolean(this.engine.state && this.engine.state.themeId === 'wizarding');
    const pack = this.engine.getPack ? this.engine.getPack() : null;
    const terms = (pack && pack.preset && pack.preset.terms) || { appeal: '魅力', conservation: '保护', coin: '金币', breakName: '休息' };

    if (this.hoveredTowerKey) {
      const tc = this.engine.getMapCell(map, this.hoveredTowerKey);
      if (!tc) return;
      const p = this.cellToScreen(tc.q, tc.r);
      anchorX = p.x;
      anchorY = p.y - R * 1.85;
      const landmarkTooltips = {
        tower: isWizarding
          ? { title: '霍格沃茨天文塔', subtitle: `紧邻天文塔的标准生态箱入驻奇兽时额外 +2 ${terms.appeal}`, badgeText: '+2', badgeIcon: 'appeal' }
          : { title: '全景瞭望塔', subtitle: `紧邻瞭望塔的标准围栏入驻动物时额外 +2 ${terms.appeal}`, badgeText: '+2', badgeIcon: 'appeal' },
        outdoor: isWizarding
          ? { title: '隐秘水泽秘境', subtitle: '紧邻的标准生态箱逻辑容量 +2（1格箱可安放3格奇兽）', badgeText: '容量+2', badgeIcon: null }
          : { title: '户外栖息区', subtitle: '紧邻的标准围栏逻辑容量 +2（1格可装3格兽，3格可装5格巨兽）', badgeText: '容量+2', badgeIcon: null },
        restaurant: isWizarding
          ? { title: '三把扫帚酒馆', subtitle: `每次${terms.breakName}阶段，周围每有 1 格被建筑覆盖产 +1 ${terms.coin}（最高 +6）`, badgeText: '+1/邻格', badgeIcon: 'coin' }
          : { title: '中心园区餐厅', subtitle: `每次${terms.breakName}阶段，周围每有 1 格被建筑覆盖产 +1¤（合围 6 格 +6¤）`, badgeText: '+1¤/邻格', badgeIcon: 'coin' },
        harbor: isWizarding
          ? { title: '对角巷商贸港', subtitle: `紧邻建造后激活：魔法集市贸易红利，弃牌可变现 +3 ${terms.coin}`, badgeText: '+3', badgeIcon: 'coin' }
          : { title: '商业港口', subtitle: '紧邻建造后激活：商港贸易红利，弃牌可变现 +3¤', badgeText: '+3¤', badgeIcon: 'coin' },
        institute: isWizarding
          ? { title: '神秘事务司研究所', subtitle: '紧邻建造后激活：召唤奇兽时自动无视 1 项前置条件（标识/学院/奇兽II）', badgeText: '免1条件', badgeIcon: 'reputation' }
          : { title: '自然研究所', subtitle: '紧邻建造后激活：打出动物牌时自动无视 1 项前置条件（标识/合作园/动物II）', badgeText: '免1条件', badgeIcon: 'reputation' }
      };
      const tip = landmarkTooltips[tc.terrain] || landmarkTooltips.tower;
      title = tip.title;
      subtitle = tip.subtitle;
      badgeText = tip.badgeText;
      badgeIcon = tip.badgeIcon;
    } else if (this.hoveredBuildingId) {
      const bld = player.buildings.find(b => b.id === this.hoveredBuildingId);
      if (!bld) return;
      const cellObjs = bld.cells.map(k => this.engine.getMapCell(map, k)).filter(Boolean);
      if (!cellObjs.length) return;

      let sumX = 0;
      let minY = Infinity;
      for (const c of cellObjs) {
        const p = this.cellToScreen(c.q, c.r);
        sumX += p.x;
        if (p.y < minY) minY = p.y;
      }
      anchorX = sumX / cellObjs.length;
      anchorY = minY - R * (['aviary', 'reptile_house', 'aquarium_dome'].includes(bld.type) ? 1.85 : 1.15);

      const hasOccupants = bld.occupants && bld.occupants.length > 0;
      if (bld.type === 'pavilion') {
        title = bld.name || '观景凉亭';
        subtitle = `园区景观设施 · 建成${terms.appeal} +1`;
        badgeText = '+1';
        badgeIcon = 'appeal';
      } else if (bld.type === 'kiosk') {
        const inc = this._computeKioskIncome(map, player, bld);
        title = bld.name || '售货亭';
        subtitle = `${terms.breakName}收入 +${inc}¤ · 相邻已入驻建筑各 +1¤`;
        badgeText = `+${inc}¤`;
        badgeIcon = 'coin';
      } else if (['aviary', 'reptile_house', 'petting_zoo', 'aquarium_small', 'aquarium_dome'].includes(bld.type)) {
        const used = bld.usedSlots || bld.occupants.length;
        title = `${bld.name} (${used}/${bld.capacity})`;
        if (hasOccupants) {
          const names = bld.occupants.map(a => a.name.replace(/\s*\([^)]*\)/g, '')).slice(0, 3).join('、');
          subtitle = `${names} · 点击检视详情`;
          badgeText = `${used}/${bld.capacity}`;
        } else {
          subtitle = `空置特殊场馆 · 容量 ${bld.capacity} 格`;
        }
      } else if (hasOccupants) {
        const ani = bld.occupants[0];
        const cleanName = ani.name.replace(/\s*\([^)]*\)/g, '');
        title = `${cleanName} · ${bld.size}格${isWizarding ? '生态箱' : '围栏'}`;
        const consPart = ani.conservation ? ` · ${terms.conservation} +${ani.conservation}` : '';
        subtitle = `${terms.appeal} +${ani.appeal || 0}${consPart} · 点击检视卡图`;
        badgeText = `+${ani.appeal || 0}`;
        badgeIcon = 'appeal';
      } else {
        const ext = this.engine.hasSponsorPassive(player, 'extension_charm') ? ' (无痕伸展+1)' : '';
        title = `空置 ${bld.size} 格${isWizarding ? '生态箱' : '围栏'}${ext}`;
        subtitle = `水邻接 ${bld.waterAdj || 0} / 岩邻接 ${bld.rockAdj || 0} · 可入驻尺寸 ≤ ${bld.size + (ext ? 1 : 0)}`;
      }
    }

    if (!title) return;

    ctx.save();
    ctx.font = '700 12.5px "Noto Sans SC", serif';
    const titleW = ctx.measureText(title).width;
    ctx.font = '500 10.8px "Noto Sans SC", sans-serif';
    const subW = ctx.measureText(subtitle).width;

    const badgeIconImg = badgeIcon ? this._svgIcons[badgeIcon] : null;
    const badgeW = badgeText
      ? ctx.measureText(badgeText).width + (badgeIconImg ? 18 : 10) + 8
      : 0;

    const padX = 13;
    const padY = 8;
    const boxW = Math.max(156, Math.max(titleW + (badgeW ? badgeW + 10 : 0), subW) + padX * 2);
    const boxH = 44;

    // 防止浮卡超出画布边界或压入顶部 HUD
    const clampedX = Math.max(boxW * 0.5 + 12, Math.min(this.width - boxW * 0.5 - 12, anchorX));
    const clampedY = Math.max(boxH + 66, Math.min(this.height - 24, anchorY));
    const left = clampedX - boxW * 0.5;
    const top = clampedY - boxH;

    // 浮卡柔和立体投影
    ctx.shadowColor = 'rgba(4, 9, 7, 0.68)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;

    const bg = ctx.createLinearGradient(left, top, left, top + boxH);
    bg.addColorStop(0, 'rgba(18, 28, 24, 0.96)');
    bg.addColorStop(1, 'rgba(10, 16, 14, 0.97)');
    ctx.fillStyle = bg;
    this._roundRect(ctx, left, top, boxW, boxH, 8);
    ctx.fill();

    // 哑光鎏金双层边框
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    const borderGrad = ctx.createLinearGradient(left, top, left + boxW, top + boxH);
    borderGrad.addColorStop(0, '#f3d482');
    borderGrad.addColorStop(0.5, '#b89248');
    borderGrad.addColorStop(1, '#e4c171');
    ctx.strokeStyle = borderGrad;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // 底部居中指向小三角
    const triX = Math.max(left + 14, Math.min(left + boxW - 14, anchorX));
    ctx.beginPath();
    ctx.moveTo(triX - 6, top + boxH - 0.5);
    ctx.lineTo(triX + 6, top + boxH - 0.5);
    ctx.lineTo(triX, top + boxH + 6);
    ctx.closePath();
    ctx.fillStyle = 'rgba(11, 17, 15, 0.97)';
    ctx.fill();
    ctx.strokeStyle = '#c49d52';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // 标题行
    ctx.font = '700 12.5px "Noto Sans SC", serif';
    ctx.fillStyle = '#fae6a8';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, left + padX, top + padY + 7);

    // 右上鎏金数值微章
    if (badgeText) {
      const bx = left + boxW - padX - badgeW;
      const by = top + padY - 1;
      const bh = 17;
      ctx.fillStyle = 'rgba(218, 178, 88, 0.16)';
      this._roundRect(ctx, bx, by, badgeW, bh, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(226, 192, 114, 0.55)';
      ctx.lineWidth = 0.9;
      ctx.stroke();

      let tx = bx + 6;
      if (badgeIconImg) {
        ctx.drawImage(badgeIconImg, tx, by + 2.5, 12, 12);
        tx += 14;
      }
      ctx.font = '700 10.5px "Noto Sans SC", sans-serif';
      ctx.fillStyle = '#fde68a';
      ctx.fillText(badgeText, tx, by + bh * 0.5 + 0.5);
    }

    // 副标题行
    ctx.font = '500 10.8px "Noto Sans SC", sans-serif';
    ctx.fillStyle = '#d8dfd4';
    ctx.fillText(subtitle, left + padX, top + boxH - padY - 4);
    ctx.restore();
  }

  // --------------------------------------------------------------------------
  // Layer 11B: 建造蓝图常驻预览 / 可拖拽落位蓝图 / PC 悬停幽灵
  // --------------------------------------------------------------------------
  _drawIsoBuildGhost(ctx, map, geom, player, R) {
    const { buildingType, shapeVariant, rotation, maxStrength, stagedAnchorKey, isFree } = this.buildPreview;
    const isStaged = Boolean(stagedAnchorKey);
    const anchorKey = isStaged ? stagedAnchorKey : this.hoveredCellKey;
    if (!anchorKey) return;

    // 若已有落位蓝图且 PC 鼠标悬停在其他园区格上，给目标格画一圈轻柔淡虚线提示“点击可移至此格”
    if (isStaged && !this._isDraggingBlueprint && this.hoveredCellKey && !this._isCellInStagedBlueprint(map, this.hoveredCellKey)) {
      const hovCell = this.engine.getMapCell(map, this.hoveredCellKey);
      if (hovCell) {
        const hp = this.cellToScreen(hovCell.q, hovCell.r);
        this._strokeIsoHex(ctx, hp.x, hp.y, 0.94, 'rgba(254, 240, 138, 0.52)', 1.6, [5, 4]);
      }
    }

    const rawCells = this.engine.getFootprint(map, anchorKey, buildingType, shapeVariant, rotation);
    const check = this.engine.validateBuild(
      player,
      buildingType,
      anchorKey,
      shapeVariant,
      rotation,
      maxStrength,
      isFree ? { isFree: true } : {}
    );

    if (!rawCells) {
      const hc = this.engine.getMapCell(map, anchorKey);
      if (hc) {
        const { x, y } = this.cellToScreen(hc.q, hc.r);
        this._fillIsoHex(ctx, x, y, 0.96, 'rgba(220, 48, 48, 0.44)', '#fca5a5');
        if (isStaged) {
          this._drawBlueprintDragHandle(ctx, x, y, false, R);
        }
        this._drawObsidianGoldPlaque(ctx, x, y - R * ISO_Y - 12, `✕ ${check.reason || '超出园区边界'}`, '#fecaca', true);
      }
      return;
    }

    const fill = check.ok
      ? (isStaged ? 'rgba(34, 197, 94, 0.36)' : 'rgba(52, 198, 112, 0.24)')
      : (isStaged ? 'rgba(220, 38, 38, 0.42)' : 'rgba(220, 68, 68, 0.28)');
    const stroke = check.ok
      ? (isStaged ? '#bbf7d0' : 'rgba(167, 243, 208, 0.80)')
      : (isStaged ? '#fecaca' : 'rgba(252, 165, 165, 0.80)');

    let sx = 0;
    let sy = 0;
    let minY = Infinity;
    for (const c of rawCells) {
      const { x, y } = this.cellToScreen(c.q, c.r);
      sx += x;
      sy += y;
      if (y < minY) minY = y;
      this._fillIsoHex(ctx, x, y, 0.96, fill, stroke);
    }

    // 常驻蓝图：沿多连整体外轮廓绘制醒目发光虚实边线 (合法翠绿光晕 / 非法警示红光晕)
    if (isStaged) {
      const cellSet = new Set(rawCells.map(c => c.key));
      const loops = this._traceCellGroupBoundary(rawCells, cellSet, geom.cellByAxial);
      ctx.save();
      this._traceWorldLoopsPath(ctx, loops);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.shadowColor = check.ok ? 'rgba(74, 222, 128, 0.92)' : 'rgba(248, 113, 113, 0.92)';
      ctx.shadowBlur = this._isDraggingBlueprint ? 18 : 12;
      ctx.strokeStyle = check.ok ? '#4ade80' : '#f87171';
      ctx.lineWidth = this._isDraggingBlueprint ? 4.0 : 3.2;
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.setLineDash([7, 4]);
      ctx.strokeStyle = check.ok ? '#f0fdf4' : '#fef2f2';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    const cx = sx / rawCells.length;
    const cy = sy / rawCells.length;

    // 常驻蓝图中心：精致拖拽十字手柄微章，直觉提示 PC/iPad 均可按住直接拖动！
    if (isStaged) {
      this._drawBlueprintDragHandle(ctx, cx, cy, check.ok, R);
    }

    const msg = check.ok
      ? (isStaged
        ? (isFree
          ? (this._isDraggingBlueprint ? '✥ 拖动落位中 (免费)' : '✥ 拖动微调 · 确认免费建造')
          : (this._isDraggingBlueprint ? `✥ 拖动落位中 (-${check.cost}¤)` : `✥ 拖动微调 · 确认建造 (-${check.cost}¤)`))
        : (isFree ? '点击落位预览 (免费)' : `点击落位预览 (-${check.cost}¤)`))
      : `✕ ${check.reason}`;
    this._drawObsidianGoldPlaque(ctx, cx, minY - R * ISO_Y - 12, msg, check.ok ? '#bbf7d0' : '#fecaca', true);
  }

  _drawBlueprintDragHandle(ctx, cx, cy, isValid, R) {
    const rad = Math.max(10, Math.min(15, R * 0.26));
    ctx.save();
    ctx.fillStyle = 'rgba(10, 18, 15, 0.88)';
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isValid ? '#86efac' : '#fca5a5';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = isValid ? '#dcfce7' : '#fee2e2';
    ctx.font = `700 ${Math.round(rad * 1.15)}px "Noto Sans SC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✥', cx, cy + 0.5);
    ctx.restore();
  }

  // --------------------------------------------------------------------------
  // 基础绘图工具函数
  // --------------------------------------------------------------------------
  _traceWorldLoopsPath(ctx, loops) {
    ctx.beginPath();
    for (const loop of loops) {
      if (!loop || loop.length < 3) continue;
      for (let i = 0; i < loop.length; i++) {
        const p = this.worldToScreen(loop[i].ux, loop[i].uy);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
    }
  }

  _drawSpriteShadow(ctx, x, y, rx, ry, alpha = 0.36) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, Math.max(0.2, ry / Math.max(1, rx)));
    const g = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
    g.addColorStop(0, `rgba(12, 22, 10, ${alpha})`);
    g.addColorStop(0.65, `rgba(12, 22, 10, ${alpha * 0.42})`);
    g.addColorStop(1, 'rgba(12, 22, 10, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _fillIsoHex(ctx, cx, cy, scale, fill, stroke) {
    const pts = this.getIsoHexVertices(cx, cy, scale);
    ctx.save();
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.0;
    ctx.stroke();
    ctx.restore();
  }

  _strokeIsoHex(ctx, cx, cy, scale, stroke, lw = 1.8, dash = []) {
    const pts = this.getIsoHexVertices(cx, cy, scale);
    ctx.save();
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.setLineDash(dash);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
    ctx.restore();
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}
